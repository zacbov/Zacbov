import * as THREE from 'three'
import { construireAppartement } from '../client/appartement.js'
const r=new THREE.WebGLRenderer(); const q=new URLSearchParams(location.search).get('q')||'haute'
const a=construireAppartement(r,{qualite:q}); a.scene.updateMatrixWorld(true)
const l=[];const G=new Map();a.scene.traverse(o=>{if(!o.isMesh)return;let v=true;for(let p=o;p;p=p.parent)v&&=p.visible;let P=o;while(P.parent&&P.parent!==a.scene)P=P.parent;const m=o.material;G.set(o.geometry,(G.get(o.geometry)||0)+1)
 l.push([P.name||'?',o.name,o.isInstancedMesh?'INST':'',v?'':'cache',m.type,m.defines?.FAB_F??'-',m.transparent?'T':'',m.map?'map':'',o.geometry.attributes.position.count,o.geometry.index?.count/3|0,m.side].join(' ')) })
let h=0;a.scene.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position.array;for(let i=0;i<p.length;i+=7)h=(Math.imul(h,31)+Math.round(p[i]*1e4))|0}})
window.__s={l,partages:[...G.values()].filter(x=>x>1).length,h}
