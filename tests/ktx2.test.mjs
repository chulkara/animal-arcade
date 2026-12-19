// KTX2 textures (H2): which packed textures load as KTX2, fallbacks, premium untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const core=require('../src/arena3d-core.js');
const src=readFileSync('src/arena3d-loader.js','utf8');
const sandbox={window:{},console};
vm.runInNewContext(src,sandbox);
const K=sandbox.window.NoahsArena3DKTX2;
const name=u=>u.split('/').pop();

test('the loader exposes the KTX2 plan',()=>{
  assert.ok(K&&typeof K.plan==='function');
  assert.match(K.PATH,/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.180\.0\/examples\/jsm\/libs\/basis\/$/);
  assert.match(readFileSync('index.html','utf8'),/three@0\.180\.0/,'transcoder path must match the import map three version');
});

test('free packed coats load as KTX2; the bear head, FBX and clips stay as they are',()=>{
  const bear=K.plan('bear',core.packedFiles('bear'));
  const ktx=bear.filter(e=>e.ktx2).map(e=>name(e.ktx2)).sort();
  assert.deepEqual(ktx,['Bear Body 2.ktx2','Bear Teef.ktx2']);
  assert.equal(bear.find(e=>name(e.url)==='Bear Head 2.png').ktx2,null,'lip paint reads the head PNG top-down');
  assert.ok(bear.filter(e=>/\.fbx$/i.test(e.url)).every(e=>e.ktx2===null));
  assert.deepEqual(bear.map(e=>e.url),core.packedFiles('bear'),'urls and order unchanged');
  const moose=K.plan('moose',core.packedFiles('moose'));
  assert.deepEqual(moose.filter(e=>e.ktx2).map(e=>name(e.ktx2)).sort(),['Moose Body.ktx2','Moose Head.ktx2','Moose Horn.ktx2']);
  assert.ok(K.plan('shark',['./assets/models/shark/x.png']).every(e=>e.ktx2===null));
});

test('premium path and __arkNoKTX2 never use KTX2',()=>{
  const premium=core.premiumPlan('bear',{id:'bear',base:'SK_Bear_Ark.fbx',textures:{body:'T_Bear_Body.png',head:'Bear Body 2.png'},
    materials:{M:{map:'body'}},clips:{}});
  assert.ok(premium);
  const urls=core.packedFiles('bear',premium);
  assert.ok(K.plan('bear',urls,{premium}).every(e=>e.ktx2===null),'a premium load is untouched');
  assert.ok(K.plan('bear',core.packedFiles('bear'),{disabled:true}).every(e=>e.ktx2===null));
  assert.match(src,/KTX2\.plan\(id,urls,\{premium:options\?\.premium\|\|null,disabled:Boolean\(window\.__arkNoKTX2\)\}\)/);
});

test('every planned .ktx2 ships next to its PNG: ETC1S, mipmapped, sRGB, same size',()=>{
  for(const id of ['bear','moose'])for(const e of K.plan(id,core.packedFiles(id)).filter(e=>e.ktx2)){
    const png=e.url.replace(/^\.\//,''),ktx=e.ktx2.replace(/^\.\//,'');
    assert.ok(existsSync(png),png+' (fallback) must stay');
    const b=readFileSync(ktx),p=readFileSync(png);
    assert.equal(b.subarray(0,12).toString('latin1'),'\xABKTX 20\xBB\r\n\x1A\n',ktx+' is KTX2');
    assert.equal(b.readUInt32LE(12),0,'vkFormat UNDEFINED = Basis Universal');
    assert.equal(b.readUInt32LE(20),p.readUInt32BE(16),'width');
    assert.equal(b.readUInt32LE(24),p.readUInt32BE(20),'height');
    assert.ok(b.readUInt32LE(40)>1,'mipmaps');
    assert.equal(b.readUInt32LE(44),1,'BasisLZ (ETC1S)');
    const dfd=b.readUInt32LE(48);
    assert.equal(b[dfd+4+8+2],2,'sRGB transfer function');
  }
});

test('only real compressed formats count as support; pixel copy level',()=>{
  assert.equal(K.support([]),null);
  assert.equal(K.support(['WEBGL_compressed_texture_pvrtc']),null,'PVRTC needs power-of-two (1536 is not)');
  assert.equal(K.support(['WEBGL_compressed_texture_s3tc']),null,'BC1 without its sRGB extension would decode the coat as linear');
  assert.equal(K.support(['WEBGL_compressed_texture_etc1']),null,'ETC1 has no sRGB form');
  const bc=K.support(['WEBGL_compressed_texture_s3tc','WEBGL_compressed_texture_s3tc_srgb','EXT_texture_compression_bptc']);
  assert.equal(bc.dxtSupported,true);
  assert.equal(bc.bptcSupported,false,'4-bit BC1 preferred over 8-bit BC7 for ETC1S');
  assert.equal(K.support(['EXT_texture_compression_bptc']).bptcSupported,true,'BC7 when it is all there is');
  assert.equal(K.support(['WEBGL_compressed_texture_astc']).astcSupported,true);
  assert.equal(K.support(['WEBGL_compressed_texture_etc']).etc2Supported,true);
  assert.equal(K.pixelLevel(1536,1536,11),0);
  assert.equal(K.pixelLevel(2048,2048,12),1);
  assert.equal(K.pixelLevel(2560,2560,12),1);
  assert.equal(K.pixelLevel(256,256,9),0);
  assert.equal(K.pixelLevel(2048,2048,1),0);
});
