// 2026-12-18 reference pass (docs/arcade-shot-log.md "Reference pass: victims
// never flail"): the arcade victim never moves its limbs. It cowers, squashes
// under a blow, flies as ONE rigid pose turning slowly, lies still.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const director=require('../src/combat-cinematics-core.js');

const ids=['bear','moose','shark'];
const films=[];
for(const a of ids)for(const d of ids)if(a!==d)for(const move of ['G','T','P','S']){
  const e={rebuild:false,key:a+d+move,film:true,attacker:0,defender:1,attackerId:a,defenderId:d,move,damage:30,
    hits:[10,20],knockout:false,finished:false,miracleName:null};
  films.push(e,{...e,attacker:1,defender:0},{...e,knockout:true,finished:true},{...e,resurrected:true},
    {...e,through:false},{...e,combo:false},{...e,special:true,goldChange:true});
  if(move==='S')films.push({...e,special:true,miracleName:'FALLING STAR',miracleBonus:10});
}

test('no film ever asks the victim to stagger',()=>{
  for(const e of films){
    const t=director.duration(e,3000);
    for(let ms=0;ms<t.total;ms+=20)
      assert.notEqual(director.victimReaction(e,ms,3000).pose,'stagger',e.key+' @'+ms);
  }
});

test('a thrown victim turns slowly about one axis: bounded rate, no yaw spin',()=>{
  const rate=director.LAUNCH_TURN.rate,step=10;
  assert.ok(rate<=2.1,'≤ ~120°/s');
  for(const e of films){
    const t=director.duration(e,3000);
    let prev=null;
    for(let ms=0;ms<t.total;ms+=step){
      const l=director.soloView(e,ms,3000).launch,shot=director.shot(e,ms,3000).shot;
      const cur=l&&!l.landed?{spin:l.spin,shot,combo:l.combo||null}:null;
      if(cur){
        assert.equal(cur&&l.yaw,0,e.key+' no yaw spin in the air @'+ms);
        if(prev&&prev.shot===cur.shot)
          assert.ok(Math.abs(cur.spin-prev.spin)<=rate*step/1000+1e-6,
            e.key+' turns '+((cur.spin-prev.spin)/step*1000).toFixed(2)+' rad/s in '+shot+' @'+ms);
      }
      prev=cur;
    }
  }
});

test('the flight is seen small against the sky with its speed lines (no Miracle)',()=>{
  const e={rebuild:false,key:'p',film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',damage:30,
    hits:[10],knockout:false,finished:false,miracleName:null};
  const t=director.duration(e,3000),mid=(t.launchAt+t.landAt)/2;
  const v=director.soloView(e,mid,3000),c=director.camera(e,mid,3000),F=director.FLIGHT_CAM;
  assert.ok(v.flight>.9);
  const H=director.SOLO_SCALE.moose,dx=c.targetX-c.x,dy=c.targetY-c.y,dz=0-c.z;
  assert.ok(Math.hypot(dx,dy,dz)>=F.dist*H*.95,'far off: the victim small in the frame');
  assert.ok(c.y<c.targetY,'from below, against the sky');
  assert.equal(director.soloView(e,t.landAt+400,3000).flight,0,'gone once it lies far off');
  assert.equal(director.soloView(e,t.launchAt-50,3000).flight,0);
});

test('runtime: no tuck blend where a Splay exists; no bone twitch over the held poses',()=>{
  const src=readFileSync(new URL('../src/arena3d-runtime.js',import.meta.url),'utf8');
  assert.match(src,/if\(key==='tumble'&&asset\.clips\.splay\)key='splay';/);
  assert.match(src,/const HELD_POSES=\[[^\]]*'splay'[^\]]*\]/);
  for(const k of ['brace','recoil','stagger','down'])assert.ok(new RegExp("HELD_POSES=\\[[^\\]]*'"+k+"'").test(src),k);
  // the flinch, hit twitch and look-up layers stand down under them
  assert.ok((src.match(/HELD_POSES\.includes\(actor\.currentKey\)/g)||[]).length>=3);
});
