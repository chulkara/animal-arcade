import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const net=require('../src/netplay-core.js');
const flow=require('../src/engine/match-state-machine.js');

const DECKS=[
  {animal:'animal:bear',strong:null,miracle:null},
  {animal:'animal:moose',strong:null,miracle:null}
];
// A random but reproducible input log: each step, each seat stops on some index.
function makeLog(seed,steps=400){
  const pick=net.makeRng('log|'+seed),log=[];
  for(let i=0;i<steps;i++)log.push({stops:[Math.floor(pick()*8),Math.floor(pick()*8)]});
  return log;
}
// Index logs don't know the strip lengths ahead of time (a Miracle card adds a
// face); clamp to the live strip like a client's reel would.
function fit(setup,log){
  const d=net.createDuel(setup),out=[];
  for(const e of log){
    if(d.getState().session.complete)break;
    const s=d.getState(),ph=s.phase==='ATTACK'?'ATTACK':'POWER';
    const stops=[0,1].map(p=>e.stops[p]%d.reel(p,ph).length);
    out.push({key:d.stepKey(),stops});d.play(stops);d.advance();
  }
  return out;
}

test('sha256 matches node:crypto (ASCII, UTF-8, multi-block)',()=>{
  for(const s of ['','abc','✦ GOLD CHANGE','x'.repeat(200),'noahs|1:2:POWER:0|1|3|abcdef0123456789'])
    assert.equal(net.sha256(s),createHash('sha256').update(s,'utf8').digest('hex'));
});

test('seeded rng is reproducible and the seed needs both halves',()=>{
  const a=net.makeRng('s1'),b=net.makeRng('s1');
  for(let i=0;i<50;i++){const x=a();assert.equal(x,b());assert.ok(x>=0&&x<1);}
  const h1=net.sha256('one'),h2=net.sha256('two');
  assert.equal(net.seedFrom(h1,h2),net.seedFrom(h2,h1));
  assert.notEqual(net.seedFrom(h1,h2),net.seedFrom(h1,net.sha256('three')));
});

test('commit-reveal: the reveal must match the committed stop',()=>{
  const salt='0123456789abcdef0123';
  const h=net.commitHash('1:1:POWER:0',0,4,salt);
  assert.ok(net.verifyReveal(h,'1:1:POWER:0',0,4,salt));
  assert.ok(!net.verifyReveal(h,'1:1:POWER:0',0,2,salt),'a changed index fails');
  assert.ok(!net.verifyReveal(h,'1:1:POWER:0',1,4,salt),'the other seat cannot replay it');
  assert.ok(!net.verifyReveal(h,'1:2:POWER:0',0,4,salt),'nor can it be reused next round');
});

test('two independent replays of one input log give the same fight',()=>{
  const setup={picks:['bear','moose'],decks:DECKS,seed:net.seedFrom(net.sha256('a'),net.sha256('b'))};
  const log=fit(setup,makeLog(1));
  const r1=net.replay(setup,log),r2=net.replay(setup,log);
  assert.ok(r1.state.session.complete,'the log plays a whole duel');
  assert.equal(r1.hash,r2.hash);
  assert.deepEqual(r1.steps,r2.steps);
  assert.deepEqual(r1.state.animals,r2.state.animals);
  assert.ok(r1.steps.some(s=>s.event?.kind==='HIT'));
});

test('a replay in a separate Node process agrees (no hidden process state)',()=>{
  const setup={picks:['shark','bear'],decks:[{animal:'animal:shark'},{animal:'animal:bear'}],seed:net.sha256('proc')};
  const log=fit(setup,makeLog(7));
  const here=net.replay(setup,log).steps.map(s=>s.hash);
  const src=`const n=require(${JSON.stringify(require.resolve('../src/netplay-core.js'))});
    const [setup,log]=JSON.parse(process.argv[1]);
    process.stdout.write(JSON.stringify(n.replay(setup,log).steps.map(s=>s.hash)));`;
  const there=JSON.parse(execFileSync(process.execPath,['-e',src,JSON.stringify([setup,log])],{encoding:'utf8'}));
  assert.deepEqual(there,here);
});

test('the seed matters: the CHANCE spins come from the shared seed',()=>{
  const setup=seed=>({picks:['bear','moose'],decks:DECKS,seed});
  const log=fit(setup(net.sha256('x')),makeLog(3));
  // chance flags at every ATTACK step of a whole duel, per seed
  const chances=seed=>{const d=net.createDuel(setup(seed)),out=[];
    for(const e of fit(setup(seed),log)){if(d.getState().phase==='ATTACK')out.push(d.getState().chance.join());d.play(e.stops);d.advance();}
    return out.join('|');};
  const seen=new Set(['a','b','c','d','e','f'].map(k=>chances(net.sha256(k))));
  assert.ok(seen.size>1,'different seeds roll different chance spins');
  assert.equal(chances(net.sha256('a')),chances(net.sha256('a')));
});

test('a desync shows in the state hash the same step',()=>{
  const setup={picks:['bear','moose'],decks:DECKS,seed:net.sha256('d')};
  const log=fit(setup,makeLog(5));
  const good=net.replay(setup,log);
  // one client sees a different stop on the first power step
  const at=log.findIndex(e=>e.key.includes('POWER'));
  const bad=log.map((e,i)=>i===at?{...e,stops:[(e.stops[0]+1)%8,e.stops[1]]}:e);
  let r;try{r=net.replay(setup,bad);}catch{r=null;}
  if(r)assert.notEqual(r.steps[at].hash,good.steps[at].hash);
  assert.equal(net.replay(setup,log).steps[at-1].hash,good.steps[at-1].hash,'steps before it agree');
});

test('stop indices map onto the seat\'s own strip; off-strip indices are refused',()=>{
  const d=net.createDuel({picks:['bear','moose'],decks:DECKS,seed:net.sha256('v')});
  assert.equal(d.valueAt(0,0),d.reel(0,'ATTACK')[0]);
  assert.throws(()=>d.valueAt(0,99),/off the strip/);
  assert.throws(()=>d.valueAt(0,-1),/off the strip/);
  assert.throws(()=>d.valueAt(0,1.5),/off the strip/);
});

test('autoIndex = what NoahsMatchFlow auto-locks at 5 s',()=>{
  const d=net.createDuel({picks:['bear','moose'],decks:DECKS,seed:net.sha256('t')});
  for(let k=0;k<12&&!d.getState().session.complete;k++){
    const s=d.getState(),ph=s.phase==='ATTACK'?'ATTACK':'POWER',phase=ph==='ATTACK'?'TYPE_SPIN':'NUMBER_SPIN';
    const strips=[d.reel(0,ph),d.reel(1,ph)];
    const stepMs=[0,1].map(p=>flow.stepFor(phase,{tie:s.tieCharge>0,jammed:d.reelInfo(p,ph).jammed}));
    let f=flow.start({mode:'DUEL',phase,seed:s.round*3+s.tieCharge,stepMs});
    f=flow.tick(f,flow.LIMIT_MS+40,strips);
    assert.ok(f.timedOut&&f.ready);
    for(const p of [0,1])assert.equal(strips[p][d.autoIndex(p)],f.locks[p]);
    d.play([d.autoIndex(0),d.autoIndex(1)]);d.advance();
  }
});

test('decks are card ids checked against the catalogue',()=>{
  const m=net.deckModifiers({animal:'animal:bear'},'bear');
  assert.equal(m.animalType,'HEAVY');
  assert.throws(()=>net.deckModifiers({animal:'animal:moose'},'bear'),/does not match/);
  assert.throws(()=>net.deckModifiers({animal:'animal:bear',strong:'animal:moose'},'bear'),/Unknown strong/);
  assert.throws(()=>net.deckModifiers({animal:'animal:bear',miracle:'miracle:nope'},'bear'),/Unknown miracle/);
  assert.throws(()=>net.deckModifiers({},'tiger'),/Unknown animal/);
});

test('room messages are validated',()=>{
  const base={room:'K7QX2',seat:0};
  const salt='00ff00ff00ff00ff';
  assert.ok(net.validateMessage({...base,t:'hello',protocol:net.PROTOCOL,rules:net.RULES_VERSION}).ok);
  assert.ok(net.validateMessage({...base,t:'commit',key:'1:3:POWER:1',hash:net.sha256('x')}).ok);
  assert.ok(net.validateMessage({...base,t:'reveal',key:'1:3:POWER:1',index:4,salt}).ok);
  assert.ok(net.validateMessage({...base,t:'deck',animal:'bear',cards:{animal:'animal:bear'},finish:null}).ok);
  assert.ok(!net.validateMessage({...base,t:'reveal',key:'1:3:POWER:1',index:4,salt,value:50}).ok,'no raw faces');
  assert.ok(!net.validateMessage({...base,t:'reveal',key:'1:3:POWER:1',index:-1,salt}).ok);
  assert.ok(!net.validateMessage({...base,seat:2,t:'ready',key:'1:1:ATTACK:0'}).ok);
  assert.ok(!net.validateMessage({...base,room:'K7QO2',t:'ready',key:'1:1:ATTACK:0'}).ok);
  assert.ok(!net.validateMessage({...base,t:'deck',animal:'bear',cards:{strong:'card:fake'}}).ok);
  assert.ok(!net.validateMessage({...base,t:'shout'}).ok);
});
