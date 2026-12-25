import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const c=require('../src/combat-cinematics-core.js');
// Framing of the far-crash / distant-explosion aftermath and the paid Bear's
// leap (2026-12-18 framing pass), checked by projecting points through the
// camera() the runtime uses (film camera: 28° vertical fov, 16:10 stage).
const FOV=28,ASPECT=1.6;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);};
function ndc(cam,p){
  const C=[cam.x,cam.y,cam.z],f=norm(sub([cam.targetX,cam.targetY,cam.targetZ||0],C)),r=norm(cross(f,[0,1,0])),u=cross(r,f);
  const v=sub(p,C),zc=dot(v,f),t=Math.tan(FOV/2*Math.PI/180)/(cam.zoom||1);
  return {x:dot(v,r)/zc/(t*ASPECT),y:dot(v,u)/zc/t,d:zc};
}
const inFrame=q=>q.d>0&&Math.abs(q.x)<=1&&Math.abs(q.y)<=1;
const ALL=Object.keys(c.PREMIUM_CLIP_MS.bear);
// (rebuild:false: the shared stand / watch cameras, on the Bear's pre-rebuild rows; its rebuilt
// films have their own framings, tests/bear-rebuild.test.mjs)
const ev=(attackerId,defenderId,attacker,move,extra={rebuild:false})=>({attackerId,defenderId,attacker,defender:1-attacker,move,key:attackerId+move+attacker,...extra});
const X=s=>s===0?-2.02:2.02;

test('framing: the Bear\'s leap (Technique, a script film since the rebuild) shrinks fast into the sky, then grows coming down at the lens',()=>{
  for(const prem of [true,false]){
    c.setPremium('bear',prem?ALL:null);
    try{
      for(const slot of [0,1]){
        const e=ev('bear','moose',slot,'T',{}),t=c.duration(e,4000),f=slot===0?1:-1,at={};
        let a=t.comboAt;for(const b of t.comboBeats){at[b.name]=[a,a+b.ms];a+=b.ms;}
        // its size on screen from below = its body length
        const bear=ms=>{const v=c.soloView(e,ms,4000).combo,cam=c.camera(e,ms,4000),bx=X(slot)+f*v.aX;
          const p=ndc(cam,[bx-1.2,v.aY+1,0]),q=ndc(cam,[bx+1.2,v.aY+1,0]);
          return {shot:cam.shot,frac:Math.hypot((p.x-q.x)*ASPECT,p.y-q.y)/2,p,q};};
        const up=[.03,.35,.7,.98].map(k=>bear(at.up[0]+(at.up[1]-at.up[0])*k));
        for(const b of up){assert.equal(b.shot,'comboUp');assert.ok(inFrame(b.p)&&inFrame(b.q),'the leaping bear stays in the frame');}
        for(let i=1;i<up.length;i++)assert.ok(up[i].frac<up[i-1].frac,'it keeps shrinking as it rises');
        assert.ok(up[0].frac>.2,'a good part of the frame as it leaves the ground ('+up[0].frac.toFixed(2)+')');
        assert.ok(up.at(-1).frac<=.12,'small at the top ('+up.at(-1).frac.toFixed(2)+')');
        const dn=[.03,.5,.98].map(k=>bear(at.drop[0]+(at.drop[1]-at.drop[0])*k));
        for(const b of dn)assert.equal(b.shot,'comboDrop');
        assert.ok(dn[0].frac<.2&&dn[1].frac>dn[0].frac&&dn[2].frac>.9,'it grows until it fills the lens');
      }
    }finally{c.setPremium('bear',null);}
  }
});

test('framing: after the distant explosion the attacker stands at one edge, the blast fills the rest',()=>{
  for(const prem of [true,false])for(const [a,d] of [['bear','moose'],['moose','bear']])for(const slot of [0,1]){
    c.setPremium('bear',prem?ALL:null);
    try{
      const e=ev(a,d,slot,'P'),t=c.duration(e,4000);
      if(t.crashKind!=='boom')continue;
      const f=slot===0?1:-1,sx=X(1-slot)+f*c.BOOM_AT.far,sz=c.BOOM_AT.side;
      for(const ms of [t.watchAt+40,t.returnAt-40]){
        const cam=c.camera(e,ms,4000);assert.equal(cam.shot,'stand');
        const me=ndc(cam,[X(slot),1,0]),blast=ndc(cam,[sx,2,sz]);
        assert.ok(Math.sign(me.x)===-f&&Math.abs(me.x)>.4&&Math.abs(me.x)<.85,`${a} slot ${slot}: the attacker off to its edge (${me.x.toFixed(2)})`);
        assert.ok(inFrame(blast)&&Math.sign(blast.x)===f&&Math.abs(blast.x)<.65,`the blast well inside the other side (${blast.x.toFixed(2)})`);
        assert.ok(me.d>8,'far enough back that the attacker stays a small part of the frame');
      }
    }finally{c.setPremium('bear',null);}
  }
});

test('framing: the over-the-shoulder watch puts the head at the edge and the spot in the open frame',()=>{
  // far crash: Bear G, Moose T; quake: Bear T
  for(const [a,d,move] of [['bear','moose','G'],['moose','bear','T'],['bear','moose','T']])for(const slot of [0,1]){
    const e=ev(a,d,slot,move),t=c.duration(e,4000);
    if(t.watchAt==null)continue;
    const f=slot===0?1:-1,H=c.SOLO_SCALE[a];
    for(const ms of [t.watchAt+40,t.returnAt-40]){
      const cam=c.camera(e,ms,4000);assert.equal(cam.shot,'watch');
      const crash=c.soloView(e,ms,4000).crash,ox=X(1-slot)+f*crash.far,oz=crash.side;
      const head=ndc(cam,[X(slot)+f*1.2*H,1.3*H,0]),spot=ndc(cam,[ox,.5,oz]);
      assert.ok(Math.sign(head.x)===-f&&Math.abs(head.x)>.45&&Math.abs(head.x)<.9,`${a} ${move} slot ${slot}: head at the edge (${head.x.toFixed(2)})`);
      assert.ok(head.d>4,'not the back filling the frame');
      assert.ok(spot.d>0&&Math.abs(spot.x)<.6&&spot.y>-1,`the spot in the open frame (${spot.x.toFixed(2)},${spot.y.toFixed(2)})`);
      assert.ok((spot.x-head.x)*f>.4,'the spot clear of the head');
    }
  }
});
