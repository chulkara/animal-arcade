import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const c=require('../src/combat-cinematics-core.js');
// Round-flow pass (2026-12-22): everything in a round outside the attack film.
// The wide side shot is checked by projecting the two marks through the
// camera() the runtime uses (film camera: 28° vertical fov, 16:9 stage).
const FOV=28,ASPECT=16/9;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);};
function ndc(cam,p){
  const C=[cam.x,cam.y,cam.z],f=norm(sub([cam.targetX,cam.targetY,cam.targetZ||0],C)),r=norm(cross(f,[0,1,0])),u=cross(r,f);
  const v=sub(p,C),zc=dot(v,f),t=Math.tan(FOV/2*Math.PI/180)/(cam.zoom||1);
  return {x:dot(v,r)/zc/(t*ASPECT),y:dot(v,u)/zc/t,d:zc};
}
const hit={film:true,attacker:0,defender:1,attackerId:'bear',defenderId:'moose',move:'P',damage:30,key:'rf'};
const read=f=>fs.readFileSync(new URL('../src/'+f,import.meta.url),'utf8');

test('the wide looks down on the animals from close in (arcade 9.8 s / 19-22.5 s / 32.4 s)',()=>{
  const W=c.WIDE_CAM;
  const pitch=Math.atan2(W.y-W.targetY,W.z)*180/Math.PI;
  assert.ok(pitch>=12&&pitch<=20,'pitched down so the ground fills the frame behind them: '+pitch.toFixed(1));
  assert.ok(W.z<10.6&&W.z>=7.5,'closer than the old 10.6, not a close-up');
  const cam={x:0,y:W.y,z:W.z,targetX:0,targetY:W.targetY,zoom:1};
  // the marks sit out toward the edges, the middle third is free for the coin and the plates
  const l=ndc(cam,[-2.02,0,0]),r=ndc(cam,[2.02,0,0]);
  assert.ok(l.x<-.38&&l.x>-.62&&r.x>.38&&r.x<.62,'marks at '+l.x.toFixed(2)+' / '+r.x.toFixed(2));
  // feet below the middle of the frame, above the reels
  assert.ok(l.y<-.15&&l.y>-.5,'feet line at '+l.y.toFixed(2));
  // the horizon is a thin strip at the very top (under the HUD)
  assert.ok(ndc(cam,[0,0,-500]).y>.7,'horizon near the top');
});

test('one wide for the clash and the return cut; the film\'s own shots are untouched',()=>{
  const W=c.WIDE_CAM,T=c.duration(hit,3000);
  const clash=c.camera(hit,c.CLASH_MS.slam,3000);
  assert.equal(clash.shot,'clash');
  assert.deepEqual([clash.x,clash.y,clash.z,clash.targetY],[0,W.y,W.z,W.targetY]);
  const back=c.camera(hit,T.returnAt+50,3000);
  assert.equal(back.shot,'returnWide');
  assert.deepEqual([back.y,back.z,back.targetY],[W.y,W.z,W.targetY]);
  assert.notEqual(c.camera(hit,T.titleIn+400,3000).z,W.z,'the title is not the wide');
});

test('wideCam: a dev override merges over the default and never changes it',()=>{
  assert.deepEqual(c.wideCam(),c.WIDE_CAM);
  globalThis.window={__arkWide:{z:7}};
  try{assert.deepEqual(c.wideCam(),{...c.WIDE_CAM,z:7});}
  finally{delete globalThis.window;}
  assert.equal(c.WIDE_CAM.z,c.wideCam().z);
});

test('the return holds on the wide before the reels come back; the victory is the winner alone, close',()=>{
  // arcade: cut back 32.2 s, reels slide in 33.1-33.4 s, FIGHT! 33.6 s
  assert.ok(c.SOLO_MS.ret>=800&&c.SOLO_MS.ret<=1200);
  const T=c.duration(hit,3000);
  assert.equal(c.shot(hit,T.returnAt+c.SOLO_MS.ret-20,3000).shot,'returnWide');
  const ko={...hit,finished:true,knockout:true,key:'rfko'},K=c.duration(ko,3000);
  const v0=c.camera(ko,K.victoryStart+50,3000),v1=c.camera(ko,K.victoryStart+3000,3000);
  assert.equal(v0.beat,'VICTORY');
  const d=v=>Math.hypot(v.x-v.targetX,v.z-(v.targetZ||0));
  assert.ok(d(v0)<5.6&&d(v0)>4.2,'bear: starts about 5 m in front: '+d(v0).toFixed(2));
  assert.ok(d(v1)<d(v0),'and eases in');
  assert.match(read('arena3d-runtime.js'),/if\(victor&&defender\)defender\.pivot\.visible=false;/);
});

test('runtime + UI wiring of the round flow (source checks: no rigs in CI)',()=>{
  const rt=read('arena3d-runtime.js'),ui=read('combat-ui.js'),arena=read('forest-arena.js'),skin=read('arcade-skin.css');
  // the default wide and the tie clash use the shared camera
  assert.match(rt,/function wideOf\(\)\{return cinematics\?\.wideCam\?\.\(\)/);
  assert.doesNotMatch(rt,/y:2\.3,z:12\.4/);
  // the lens-side key is on in the wide / spin / watch shots only
  assert.match(rt,/wideKey=new THREE\.DirectionalLight/);
  assert.match(rt,/wants\.shot==='returnWide'\|\|wants\.shot==='clashIntro'\|\|wants\.shot==='watch'[^;]*wants\.beat==='SPIN'/);
  // one close-up each, then the wide; the UI holds a quick lock until both have played
  assert.match(rt,/if\(!hold&&t>=2\*SPIN\)return null;/);
  assert.match(rt,/spinLeft:\(\)=>/);
  assert.match(ui,/function commitSoon\(\)/);
  assert.match(ui,/!\(s\.tieCharge>0\)&&!reducedMotion\(\)\?Number\(window\.NoahsArena3D\?\.spinLeft\?\.\(\)\)\|\|0:0/);
  // the drift is off under reduced motion and in films
  assert.match(rt,/const drift=!wants&&!reduced\(\)/);
  // the plain is lifted toward the arcade's khaki; the old dashed rail is gone;
  // the coin waits for FIGHT! (and not under reduced motion)
  assert.match(arena,/const GROUND_LIFT=\[/);
  assert.match(skin,/\.combat-controls:before\{content:none\}/);
  assert.match(skin,/ark-after-fight \.25s \.95s both/);
  assert.match(skin,/\.game\.reduce-motion [^{]*\.fight-countdown[^{]*\{animation:none\}/);
});
