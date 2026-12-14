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
  for(const f of ['Charge_Antler','Antler_Sweep','Rear_Stomp','Leap_Drive','Recoil'])
    assert.ok(core.packedFiles('moose').some(u=>u.endsWith(f+'.FBX')),f);
  assert.ok(core.packedFiles('bear').some(u=>u.endsWith('Recoil.FBX')));
  // the Bear's keyed strikes take T and S when packed
  assert.deepEqual({...core.AUTHORED_MOVES.bear},{G:'Bull_Rush.FBX',T:'Claw_Swipe.FBX',S:'Twin_Maul.FBX'});
  for(const f of ['Bull_Rush','Claw_Swipe','Twin_Maul'])
    assert.ok(core.packedFiles('bear').some(u=>u.endsWith(f+'.FBX')),f);
  assert.deepEqual([core.OPTIONAL.moose.sweep,core.OPTIONAL.moose.stomp,core.OPTIONAL.moose.leap],
    ['Antler_Sweep.FBX','Rear_Stomp.FBX','Leap_Drive.FBX']);
});
