import fs from 'fs'; import * as THREE from 'three';
globalThis.window=globalThis; globalThis.self=globalThis; globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const {FBXLoader}=await import('three/examples/jsm/loaders/FBXLoader.js');
export function charge(p){ const b=fs.readFileSync(p); return new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''); }
if(process.argv[1].endsWith('fbx.mjs')&&process.argv[2]){ for(const f of process.argv.slice(2)){ const g=charge(f); console.log('==',f.split('/').pop(),g.children.length,'scale',g.scale.x); g.traverse(o=>{ if(o.isMesh) console.log(o.type,o.name,'v',o.geometry.attributes.position.count,'bones',o.skeleton?.bones.length,'mat',[].concat(o.material).map(m=>m.name).join(),'groups',o.geometry.groups.length,'bbox',(o.geometry.computeBoundingBox(),JSON.stringify(o.geometry.boundingBox))); });
  const B=[]; g.traverse(o=>{ if(o.isBone) B.push(o.name+'<'+(o.parent?.name)); }); console.log(B.length,B.join(' ').slice(0,3500)); for(const a of g.animations) console.log('anim',a.name,a.duration,a.tracks.length); } }
