import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const core=require('../src/arena3d-core.js');
// Clips keyed in Blender on the pack rigs (2026-12-11) ship with the game.
test('our Blender-keyed clips are packed and listed',()=>{
  assert.equal(core.OPTIONAL.bear.roar,'Roar_Quad.FBX');
  assert.equal(core.OPTIONAL.moose.charge,'Charge_Antler.FBX');
  assert.ok(!/standhind|upright|rear/i.test(core.OPTIONAL.bear.roar),'the victory only takes a four-paw roar');
  for(const id of ['bear','moose']){
    for(const url of core.packedFiles(id))
      assert.ok(fs.existsSync(new URL('../'+url.replace(/^\.\//,''),import.meta.url)),url);
  }
  assert.ok(core.packedFiles('bear').some(u=>u.endsWith('Roar_Quad.FBX')));
  assert.ok(core.packedFiles('moose').some(u=>u.endsWith('Charge_Antler.FBX')));
});
