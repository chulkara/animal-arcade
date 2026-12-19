// Check the re-skinned PAID moose (tools/blender/premium_moose.py) in three.js r180 - the game's own
// loader path - against the free pack moose: every free moose clip, frame for frame, plus close-ups.
// PRIVATE: every render shows the paid model, so output goes only to $PREMIUM_MOOSE_DIR/sheets/
// (default /home/claude/private-assets/premium-moose/wildmesh-moose/sheets/); it refuses the repo.
//
//   node tools/premium-moose-three/check.mjs [all|Clip1,Clip2] [frames=5] [--close]
//
// Serves a scratch folder OUTSIDE the repo ($PREMIUM_MOOSE_WWW, default /tmp/premium-moose-www: this
// page + symlinks to the private build and the free moose assets) on port $PORT (4198), drives headless
// Chrome (SwiftShader) via /home/claude/rig/harness.mjs, and stops the server at the end.
// Sheets: three-<Clip>.png (row 1 paid left / free right, row 2 paid neck+jaw, row 3 paid legs),
// close-body.png (shoulders, hips, hooves, head in six clips), close-jaw.png (RigJaw1 at 0/.12/.24 rad).
// Also prints the worst bone-position difference between the two skeletons in three.js (must be 0).
import fs from 'node:fs';import path from 'node:path';import {spawn,execFileSync} from 'node:child_process';
const HERE=path.dirname(new URL(import.meta.url).pathname),REPO=fs.realpathSync(path.join(HERE,'..','..'));
const DIR=fs.realpathSync(process.env.PREMIUM_MOOSE_DIR||'/home/claude/private-assets/premium-moose/wildmesh-moose');
const OUT=path.join(DIR,'sheets');
if((OUT+path.sep).startsWith(REPO+path.sep))throw Error('renders of the paid model stay outside the repo');
const WWW=process.env.PREMIUM_MOOSE_WWW||'/tmp/premium-moose-www',PORT=+(process.env.PORT||4198);
if((path.resolve(WWW)+path.sep).startsWith(REPO+path.sep))throw Error('serve folder must be outside the repo');
fs.mkdirSync(WWW,{recursive:true});fs.mkdirSync(OUT+'/three',{recursive:true});fs.mkdirSync(OUT+'/close',{recursive:true});
fs.copyFileSync(path.join(HERE,'view.html'),path.join(WWW,'view.html'));
for(const [n,t] of [['paid',DIR],['free',path.join(REPO,'assets/models/moose')]]){try{fs.unlinkSync(path.join(WWW,n));}catch{} fs.symlinkSync(t,path.join(WWW,n));}
const server=spawn('python3',['-m','http.server',String(PORT)],{cwd:WWW,stdio:'ignore'});
await new Promise(r=>setTimeout(r,800));
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),CLOSE=process.argv.includes('--close');
try{
  const {open}=await import('/home/claude/rig/harness.mjs');
  const {browser,page}=await open({base:'http://localhost:'+PORT,w:640,h:420,query:'view.html'});
  await page.waitForFunction(()=>window.ready);
  const PT=(o,m)=>/antler/i.test(m)?'paid/T_Moose_Antler.png':'paid/T_Moose_Body_2k.png';
  await page.evaluate(PT=>loadModel('paid/SK_Moose_Ark.fbx',eval(PT),-1.3),PT.toString());
  await page.evaluate(()=>loadModel('free/Moose%20Animated.fbx',(o,m)=>/chifre/i.test(m+o)?'free/Moose%20Horn.png':'free/Moose%20Body.png',1.3));
  await page.evaluate(()=>setupMixers());
  const clips=(args[0]&&args[0]!=='all')?args[0].split(','):fs.readdirSync(path.join(WWW,'free/clips')).filter(f=>/\.fbx$/i.test(f)).map(f=>f.slice(0,-4)).sort();
  const N=+(args[1]||5);let worst=0;
  for(const c of clips){
    const dur=await page.evaluate(u=>loadClip(u),'free/clips/'+c+'.FBX');
    for(let i=0;i<N;i++){
      await page.evaluate(t=>at(t),dur*i/(N-1)*.999);
      worst=Math.max(worst,await page.evaluate(()=>{let w=0;window['M1.3'].traverse(b=>{if(!b.isBone)return;const p=bone('M-1.3',b.name),q=bone('M1.3',b.name);
        w=Math.max(w,Math.hypot(p[0]+2.6-q[0],p[1]-q[1],p[2]-q[2]));});return w;}));
      const p=await page.evaluate(()=>bone('M-1.3','RigPelvis')),q=await page.evaluate(()=>bone('M1.3','RigPelvis'));
      const cx=(p[0]+q[0])/2,cz=(p[2]+q[2])/2;
      await page.evaluate(([cx,cz,py])=>shot(cx+3.2,py<.8?4.2:2.3,cz+10.5,cx,py<.8?.4:.95,cz+.2),[cx,cz,p[1]]);
      await page.screenshot({path:`${OUT}/three/${c}_${i}_both.png`});
      const h=await page.evaluate(()=>bone('M-1.3','RigHead'));
      await page.evaluate(([x,y,z])=>shot(x+1.5,y+.35+(y<.9?.9:0),z+1.9,x,y-.15,z-.15),h);
      await page.screenshot({path:`${OUT}/three/${c}_${i}_neck.png`});
      await page.evaluate(([x,y,z])=>shot(x+2.6,y<.8?2.2:.8,z+1.8,x,y<.8?.2:.45,z),p);
      await page.screenshot({path:`${OUT}/three/${c}_${i}_legs.png`});
    }
    console.log(c,dur.toFixed(2)+' s');
  }
  console.log('worst bone difference paid vs free skeleton: %s m',worst.toFixed(5));
  if(CLOSE){
    const jobs=[['Stand_Idle_01',0],['Charge_Antler',.55],['Rear_Stomp',.6],['Leap_Drive',.5],['Splay',0],['Recoil',0]];
    for(const [c,u] of jobs){
      const d=await page.evaluate(x=>loadClip(x),'free/clips/'+c+'.FBX');await page.evaluate(t=>at(t),d*u);
      const P=n=>page.evaluate(n=>bone('M-1.3',n),n);
      const ch=await P('RigChest'),pe=await P('RigPelvis'),h=await P('RigHead'),fh=await P('RigLFLegAnkle'),bh=await P('RigLBLegAnkle');
      const views={shoulder:[ch[0]+1.9,ch[1]+.1,ch[2]+.9,ch[0],ch[1]-.25,ch[2]],hips:[pe[0]+1.9,pe[1],pe[2]-.6,pe[0],pe[1]-.3,pe[2]],
        hoofF:[fh[0]+.9,fh[1]+.25,fh[2]+.7,...fh],hoofB:[bh[0]+.9,bh[1]+.25,bh[2]-.5,...bh],
        headSide:[h[0]+1.6,h[1]+.1,h[2]+.2,h[0],h[1]-.2,h[2]+.2],headFront:[h[0]+.3,h[1]+.1,h[2]+1.8,h[0],h[1]-.1,h[2]]};
      for(const [k,v] of Object.entries(views)){await page.evaluate(v=>shot(...v),v);await page.screenshot({path:`${OUT}/close/${c}_${k}.png`});}
    }
    for(const a of [0,.12,.24]){
      await page.evaluate(x=>loadClip(x),'free/clips/Stand_Idle_01.FBX');await page.evaluate(()=>at(0));
      await page.evaluate(a=>{window['M-1.3'].getObjectByName('RigJaw1').rotateX(a);window['M-1.3'].updateMatrixWorld(true);},a);
      const h=await page.evaluate(()=>bone('M-1.3','RigHead'));
      await page.evaluate(h=>shot(h[0]+.95,h[1]-.15,h[2]+.55,h[0],h[1]-.3,h[2]+.38),h);
      await page.screenshot({path:`${OUT}/close/jaw_${a}.png`});
    }
  }
  await browser.close();
  execFileSync('python3',[path.join(HERE,'sheet.py'),OUT],{stdio:'inherit'});
}finally{server.kill();}
