import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const core=require('../src/arena3d-core.js');
const mats=require('../src/bear-material-core.js');
// The paid WildMesh Bear lives only in the git-ignored private-assets folder
// (Standard License: no redistribution). Without its manifest the free Bear loads.
const manifest={id:'bear',base:'SK_Bear_Ark.fbx',mouth:'native',
  textures:{body:'T_Bear_Body.png',furMask:'Ark_Fur_Strands.png'},
  materials:{'MI_MAT-Bear_01':{role:'body',map:'body'},
    'MI_MAT-Bear_Fur_01':{role:'fur',map:'body',alphaMap:'furMask',alphaUv:1,alphaTest:.5,doubleSide:true}},
  clips:{roarQuad:'clips/WM_Performance_Roar.FBX',knockDown:'clips/WM_Attack_KnockDownELITE.FBX',
    G:'clips/evil.FBX',roar:'clips/also_taken.FBX',nope:'clips/unknown_key.FBX',jumpDown:'../../escape.FBX'}};
test('premium manifest -> plan, extra clips only add keys',()=>{
  const p=core.premiumPlan('bear',manifest);
  assert.ok(p);
  assert.equal(p.dir,'./private-assets/wildmesh/bear/');
  assert.equal(p.mouth,'native');
  // a premium clip never takes a move's or a reaction's place; unknown keys and unsafe paths drop
  assert.deepEqual({...p.clips},{roarQuad:'clips/WM_Performance_Roar.FBX',knockDown:'clips/WM_Attack_KnockDownELITE.FBX'});
  for(const bad of [null,{},{...manifest,id:'moose'},{...manifest,base:'../x.fbx'},{...manifest,base:'x.png'},
    {...manifest,textures:{}},{...manifest,textures:{body:'https://evil/x.png'}}])
    assert.equal(core.premiumPlan('bear',bad),null);
  assert.equal(core.premiumPlan('moose',{...manifest,id:'moose'}),null);
});
test('packed files: premium base + textures + every free clip + the extra clips; free otherwise',()=>{
  const p=core.premiumPlan('bear',manifest),free=core.packedFiles('bear'),prem=core.packedFiles('bear',p);
  assert.equal(prem[0],'./private-assets/wildmesh/bear/SK_Bear_Ark.fbx');
  assert.ok(prem.includes('./private-assets/wildmesh/bear/T_Bear_Body.png'));
  assert.ok(prem.includes('./private-assets/wildmesh/bear/clips/WM_Performance_Roar.FBX'));
  for(const u of free.filter(u=>/\/clips\//.test(u)))assert.ok(prem.includes(u),u);
  assert.ok(!prem.some(u=>/Bear Animated\.fbx|Bear Body 2\.png/.test(u)));
  assert.ok(free[0].endsWith('assets/models/bear/Bear Animated.fbx'));
  assert.ok(!free.some(u=>/private-assets/.test(u)));
  assert.deepEqual(core.packedFiles('moose',p),core.packedFiles('moose'));
});
test('planFiles takes the premium base, textures and extra clips by name',()=>{
  const p=core.premiumPlan('bear',manifest);
  const file=n=>({name:n,size:10});
  const names=[...core.packedFiles('bear',p)].map(u=>u.split('/').pop());
  const plan=core.planFiles('bear',names.map(file),p);
  assert.equal(plan.ready,true,plan.missing.join(','));
  assert.equal(plan.model.name,'SK_Bear_Ark.fbx');
  assert.deepEqual(Object.keys(plan.textures).sort(),['body','furMask']);
  assert.equal(plan.clips.roarQuad.name,'WM_Performance_Roar.FBX');
  assert.equal(plan.clips.idle.name,'Stand_Idle_01.FBX');
  // a missing extra clip is simply absent; a missing premium texture is missing
  const lean=core.planFiles('bear',names.filter(n=>!/^WM_|Ark_Fur/.test(n)).map(file),p);
  assert.equal(lean.clips.roarQuad,undefined);
  assert.deepEqual(lean.missing,['Ark_Fur_Strands.png']);
  // the free plan is unchanged
  const freePlan=core.planFiles('bear',core.packedFiles('bear').map(u=>file(u.split('/').pop())));
  assert.equal(freePlan.ready,true);assert.equal(freePlan.model.name,'Bear Animated.fbx');
});
test('premium material binding: body, and fur cards cut out on UV 1',()=>{
  const fur=mats.premiumBinding('MI_MAT-Bear_Fur_01',manifest.materials);
  assert.equal(fur.role,'fur');assert.equal(fur.alphaMap,'furMask');assert.equal(fur.alphaUv,1);
  assert.equal(fur.doubleSide,true);assert.equal(fur.alphaTest,.5);
  assert.equal(mats.premiumBinding('MI_MAT-Bear_01',manifest.materials).role,'body');
  assert.equal(mats.premiumBinding('Something_Fur',{}).role,'fur');
  assert.equal(mats.premiumBinding('Something',{}).alphaMap,undefined);
  // the free bear's mapping is untouched
  assert.equal(mats.materialRole('Material_002',0),'teeth');
});
test('no paid file is tracked outside private-assets',()=>{
  const gi=fs.readFileSync(new URL('../.gitignore',import.meta.url),'utf8');
  assert.match(gi,/^private-assets\/?$/m);
  assert.ok(core.PREMIUM.bear.dir.startsWith('./private-assets/'));
});
