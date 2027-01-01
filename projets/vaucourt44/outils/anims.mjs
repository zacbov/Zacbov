// Reporte les animations Quaternius (CC0) sur le squelette de 18 os de la Fabrique
import * as THREE from 'three'; import fs from 'fs'; import vm from 'vm';
const D='/tmp/w/gltf-universal-animation-library/glTF/'; const g=JSON.parse(fs.readFileSync(D+'AnimationLibrary_Godot_Standard.gltf')); const bin=fs.readFileSync(D+g.buffers[0].uri);
const acc=i=>{const a=g.accessors[i],b=g.bufferViews[a.bufferView],n={SCALAR:1,VEC3:3,VEC4:4}[a.type];return new Float32Array(bin.buffer.slice(bin.byteOffset+(b.byteOffset||0)+(a.byteOffset||0),bin.byteOffset+(b.byteOffset||0)+(a.byteOffset||0)+a.count*n*4))};
const N=g.nodes.map(n=>{const o=new THREE.Object3D();o.name=n.name;if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale);return o}); g.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>N[i].add(N[c])));
const racine=new THREE.Group(); g.scenes[0].nodes.forEach(i=>racine.add(N[i])); const B={}; N.forEach(n=>B[n.name]=n);
vm.runInThisContext(fs.readFileSync(new URL('../src/fabrique.js',import.meta.url),'utf8')); const fab=globalThis.FAB.creer(THREE); const p=fab.objet('homme'); p.updateMatrixWorld(true); const os=p.userData.os;
const M=[['bassin','DEF-hips'],['colonne','DEF-spine.002'],['poitrine','DEF-spine.003'],['cou','DEF-neck'],['tete','DEF-head']];
for(const[a,b]of[['g','L'],['d','R']])M.push(['bras_'+a,'DEF-upper_arm.'+b,'avant_bras_'+a,'DEF-forearm.'+b],['avant_bras_'+a,'DEF-forearm.'+b,'main_'+a,'DEF-hand.'+b],['main_'+a,'DEF-hand.'+b],['cuisse_'+a,'DEF-thigh.'+b,'jambe_'+a,'DEF-shin.'+b],['jambe_'+a,'DEF-shin.'+b,'pied_'+a,'DEF-foot.'+b],['pied_'+a,'DEF-foot.'+b]);
racine.updateMatrixWorld(true); const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(); const rest={},A={};
for(const m of M){rest[m[0]]=B[m[1]].getWorldQuaternion(Q()).invert(); A[m[0]]=Q(); if(m[2]){const s=B[m[3]].getWorldPosition(V()).sub(B[m[1]].getWorldPosition(V())).normalize(),t=os[m[2]].getWorldPosition(V()).sub(os[m[0]].getWorldPosition(V())).normalize();A[m[0]].setFromUnitVectors(t,s)}}
for(const c of['g','d'])A['main_'+c].copy(A['avant_bras_'+c]);
const h0=B['DEF-hips'].getWorldPosition(V()); const pied=B['DEF-foot.L'].getWorldPosition(V()); console.log('hanche',h0.toArray(),'pied',pied.toArray(),'main g',B['DEF-hand.L'].getWorldPosition(V()).toArray()); const ech=os.bassin.getWorldPosition(V()).y/h0.y;
const ORD=M.map(m=>m[0]); const out={ordre:ORD,clips:{}}; const parts=[];let off=0;
const CL={repos:'Idle_Loop',marche:'Walk_Loop',trot:'Jog_Fwd_Loop',sprint:'Sprint_Loop',accroupi:'Crouch_Idle_Loop',acmarche:'Crouch_Fwd_Loop',mort:'Death01',touche:'Hit_Chest',saut:'Jump_Loop',genou:'Fixing_Kneeling'};
for(const[k,nom]of Object.entries(CL)){const an=g.animations.find(a=>a.name===nom);let T=0;const ch=an.channels.map(c=>{const s=an.samplers[c.sampler],t=acc(s.input);T=Math.max(T,t[t.length-1]);return{n:N[c.target.node],p:c.target.path,t,v:acc(s.output),st:s.interpolation}});
 const fps=24,n=Math.round(T*fps)+1,buf=new Int16Array(n*(3+ORD.length*4));let o=0;
 for(let f=0;f<n;f++){const t=Math.min(T,f/fps);for(const c of ch){let i=0;while(i<c.t.length-2&&c.t[i+1]<t)i++;const d=c.t.length>1?c.t[i+1]-c.t[i]:1,u=c.t.length>1?Math.max(0,Math.min(1,(t-c.t[i])/d)):0,w=c.p==='rotation'?4:3,j=c.t.length>1?i+1:i;
   if(w===4){const a=Q().fromArray(c.v,i*4),b=Q().fromArray(c.v,j*4);c.n.quaternion.copy(a.slerp(b,c.st==='STEP'?0:u))}else{const a=V().fromArray(c.v,i*3).lerp(V().fromArray(c.v,j*3),u);c.n[c.p==='translation'?'position':'scale'].copy(a)}}
  racine.updateMatrixWorld(true);const h=B['DEF-hips'].getWorldPosition(V()).multiplyScalar(ech);for(const x of[h.x,h.y,h.z])buf[o++]=Math.round(x*8000);
  const W={};for(const m of M)W[m[0]]=B[m[1]].getWorldQuaternion(Q()).multiply(rest[m[0]]).multiply(A[m[0]]);
  for(const nm of ORD){const par=os[nm].parent.name,l=W[par]?W[par].clone().invert().multiply(W[nm]):W[nm].clone();if(l.w<0)l.set(-l.x,-l.y,-l.z,-l.w);for(const x of l.toArray())buf[o++]=Math.round(x*32767)}}
 out.clips[k]={n,fps,off};off+=buf.length;parts.push(Buffer.from(buf.buffer));console.log(k,T.toFixed(2),n)}
fs.writeFileSync('res/anims.bin',Buffer.concat(parts));fs.writeFileSync('res/anims.json',JSON.stringify(out));console.log('octets',off*2);
