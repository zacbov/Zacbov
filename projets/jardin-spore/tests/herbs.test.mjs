import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { float } from 'three/tsl';
import { createHerbs } from '../vegetal.js';
import { FICHES } from '../fiches.js';
import { PJ_IDS, PJM } from '../plantes-json.js';
import { DETAIL } from '../detail.js';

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

test('every Plantes.json plant builds finite geometry of a plausible size and has a fiche',async()=>{
  const out=await build();let slow=[];
  for(const id of PJ_IDS){
    assert.ok(out[id]&&out[id].length>=1,`${id}: aucune géométrie`);
    for(const g of out[id]){let tris=0;
      g.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;tris+=p.count/3;assert.ok(p.array.every(Number.isFinite),`${id}: position non finie`);assert.ok(o.geometry.attributes.color.array.every(Number.isFinite),`${id}: couleur non finie`)});
      assert.ok(tris>40,`${id} (${PJM[id].a}): trop peu de triangles (${tris})`);
      const b=new THREE.Box3().setFromObject(g),h=b.max.y;
      assert.ok(h>(DETAIL[id]?.008:.02)&&h<4.6,`${id} (${PJM[id].a}): hauteur ${h.toFixed(3)} m hors plage`);   // les couvre-sol détaillés (menthe de Corse, ~1 cm) sont vraiment très bas
      assert.ok(b.min.y>-.08,`${id}: sous le sol (${b.min.y.toFixed(3)})`);
      const w=Math.max(b.max.x-b.min.x,b.max.z-b.min.z);assert.ok(w<3.5,`${id} (${PJM[id].a}): largeur ${w.toFixed(2)} m trop grande`)}
    assert.ok(FICHES[id]&&FICHES[id].nom&&FICHES[id].latin,`${id}: fiche manquante`);
  }
});

import { BEDS, ROUTE } from '../layout.js';
test('every plant listed in a bed exists; beds do not overlap each other or the mouse route',async()=>{
  const out=await build(),MUSH=['amanita','coprinus','morchella','inocybe','ganoderma','lycoperdon'];
  for(const b of BEDS)for(const [id] of b.items)assert.ok(MUSH.includes(id)||out[id],`carré « ${b.label} » : plante inconnue ${id}`);
  const seen=new Set();for(const b of BEDS)for(const [id] of b.items){if(MUSH.includes(id))continue;assert.ok(!seen.has(id),`${id} apparaît dans deux carrés`);seen.add(id)}
  for(let i=0;i<BEDS.length;i++)for(let j=i+1;j<BEDS.length;j++){const a=BEDS[i],c=BEDS[j];
    assert.ok(Math.abs(a.cx-c.cx)>=(a.w+c.w)/2+.6||Math.abs(a.cz-c.cz)>=(a.d+c.d)/2+.6,`carrés « ${a.label} » et « ${c.label} » trop proches`)}
  for(const b of BEDS)for(const [x,z] of ROUTE)assert.ok(Math.abs(x-b.cx)>b.w/2+1||Math.abs(z-b.cz)>b.d/2+1,`la route de la souris traverse « ${b.label} »`);
});

test('every detailed model (detail.js) replaces an archetype, has two variants and stays under the triangle budget',async()=>{
  const out=await build();
  for(const id of Object.keys(DETAIL)){
    assert.ok(PJM[id],`${id}: absent de plantes-json.js`);assert.equal(out[id].length,2,`${id}: deux variantes attendues`);
    for(const g of out[id]){let tris=0;g.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3});
      assert.ok(tris>1500,`${id}: modèle détaillé trop pauvre (${tris} triangles)`);assert.ok(tris<130000,`${id}: trop lourd (${tris} triangles)`)}
  }
});
