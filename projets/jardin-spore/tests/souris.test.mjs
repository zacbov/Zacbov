import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three/webgpu';
import { uniform } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createMouse } from '../souris.js';
import { ROUTE } from '../layout.js';

const buf=fs.readFileSync(new URL('../assets/souris.glb',import.meta.url));
const model=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
const night=uniform(1);

test('le modèle contient deux maillages rigés (pelage et yeux) et un squelette de 20 os',()=>{
  const names=[];model.scene.traverse(o=>{if(o.isMesh)names.push(o.name)});
  assert.deepEqual(names.sort(),['eyes','fur']);
  assert.equal(model.parser.json.extras.bones.length,20);
  for(const o of model.scene.children){const a=o.geometry.attributes;assert.ok(a.skinIndex&&a.skinWeight&&a.color&&a.position,`${o.name}: attributs`);
    for(let i=0;i<a.skinWeight.count;i+=97){const w=a.skinWeight.getX(i)+a.skinWeight.getY(i)+a.skinWeight.getZ(i)+a.skinWeight.getW(i);assert.ok(Math.abs(w-1)<.02,`${o.name}: poids ${w}`)}}
});

test('la souris marche : os animés, peau finie, taille raisonnable, pattes au sol',async()=>{
  const mouse=await createMouse({route:ROUTE,groundHeight:()=>0,night,model});
  let t=0;for(let i=0;i<240;i++){t+=1/60;mouse.update(1/60,t)}
  mouse.group.updateMatrixWorld(true);
  const box=new THREE.Box3(),v=new THREE.Vector3();let n=0;
  mouse.group.traverse(o=>{if(!o.isSkinnedMesh)return;o.skeleton.update();for(let i=0;i<o.geometry.attributes.position.count;i+=7){o.getVertexPosition(i,v);assert.ok(Number.isFinite(v.x+v.y+v.z),`${o.name} sommet ${i}`);box.expandByPoint(v);n++}});
  assert.ok(n>10000);
  const size=box.getSize(new THREE.Vector3());
  assert.ok(size.y>.3&&size.y<1.2,`hauteur ${size.y.toFixed(2)}`);assert.ok(size.z>2&&size.z<6,`longueur ${size.z.toFixed(2)}`);
  assert.ok(box.min.y>-.2&&box.min.y<.3,`pieds à y=${box.min.y.toFixed(2)} (le sol est à ${mouse.position.y})`);
});
