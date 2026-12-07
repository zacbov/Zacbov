import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { createHerbs } from '../vegetal.js';
import { FICHES } from '../fiches.js';

const NEW=['camomille','menthe','sauge','ortie','plantain','millepertuis','souci','belladone','consoude','valeriane'];
let herbs;
const build=async()=>herbs||(herbs=await createHerbs(float(1),float(1),[],null));

test('every new herb builds finite, non-empty geometry (two variants) of a plausible height',async()=>{
  const out=await build();
  for(const id of NEW){
    assert.ok(out[id]&&out[id].length===2,`${id}: two variants expected`);
    for(const g of out[id]){
      let tris=0;
      g.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;tris+=o.geometry.index?o.geometry.index.count/3:p.count/3;assert.ok(p.array.every(Number.isFinite),`${id}: nonfinite position`);assert.ok(o.geometry.attributes.color.array.every(Number.isFinite),`${id}: nonfinite color`)});
      assert.ok(tris>200,`${id}: too few triangles (${tris})`);
      const b=new THREE.Box3().setFromObject(g),h=b.max.y;
      assert.ok(h>.15&&h<2.5,`${id}: height ${h.toFixed(2)} m out of range`);
      assert.ok(b.min.y>-.05,`${id}: goes underground (${b.min.y.toFixed(3)})`);
    }
  }
});

test('every herb has a fiche with the required fields',async()=>{
  const out=await build();
  for(const id of Object.keys(out)){const f=FICHES[id];assert.ok(f,`${id}: fiche manquante`);for(const k of ['nom','latin','famille'])assert.ok(f[k],`${id}: ${k} manquant`)}
});
