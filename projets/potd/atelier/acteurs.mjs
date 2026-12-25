// Personnages : 8 silhouettes Microsoft Rocketbox (MIT) ramenées à 22 os, mâchoire ouverte et doigts crispés ; animations 100STYLE « Zombie » (CC BY 4.0) et Rocketbox
import fs from 'fs'; import * as THREE from 'three'; import {charge} from './fbx.mjs'; import {MeshoptSimplifier} from 'meshoptimizer';
await MeshoptSimplifier.ready; console.warn=()=>{}; 
const S='/tmp/claude-0/s/242061180331/scratchpad/', RB=S+'dl/rb/Assets/';
export const OS=['Pelvis','Spine','Spine1','Spine2','Neck','Head','L_Clavicle','L_UpperArm','L_Forearm','L_Hand','R_Clavicle','R_UpperArm','R_Forearm','R_Hand','L_Thigh','L_Calf','L_Foot','L_Toe0','R_Thigh','R_Calf','R_Foot','R_Toe0'];
export const PAR=[-1,0,1,2,3,4,4,6,7,8,4,10,11,12,1,14,15,16,1,18,19,20];
const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4; const RC=new Q();
const nom=b=>b.name.replace('Bip01_','');
function reposDe(sk){ const R={}; sk.bones.forEach((b,i)=>{ const m=sk.boneInverses[i].clone().invert(), p=new V(),q=new Q(),s=new V(); m.decompose(p,q,s); R[nom(b)]={p:p.applyQuaternion(RC).multiplyScalar(.01),q:RC.clone().multiply(q)}; }); return R; }
export function avatar(chemin){
  const g=charge(chemin); let me=null; g.traverse(o=>{ if(o.isSkinnedMesh&&(!me||o.geometry.attributes.position.count>me.geometry.attributes.position.count)) me=o; }); const geo=me.geometry, sk=me.skeleton, R=reposDe(sk), noms=sk.bones.map(nom), par=sk.bones.map(b=>b.parent&&b.parent.isBone?nom(b.parent):null);
  // pose de base modifiée : mâchoire et doigts
  const P={}; for(const n of noms) P[n]={p:R[n].p.clone(),q:R[n].q.clone()};
  const enf=n=>noms.filter((k,i)=>par[i]===n), tourne=(n,ax,a,piv)=>{ const q=new Q().setFromAxisAngle(ax,a), f=k=>{ P[k].p.sub(piv).applyQuaternion(q).add(piv); P[k].q.premultiply(q); enf(k).forEach(f); }; f(n); };
  if(P.MJaw) tourne('MJaw',new V(1,0,0),.34,P.MJaw.p.clone());
  for(const c of 'LR') for(const d of '1234'){ const main=P[c+'_Hand'].p, a=P[c+'_Finger'+d].p, dir=a.clone().sub(main).normalize(), hx=P[c+'_Finger1'].p.clone().sub(P[c+'_Finger4'].p).normalize(), ax=hx.clone().multiplyScalar(c==='L'?-1:1); for(const [s,an] of [['',.42],['1',.75],['2',.55]]){ const k=c+'_Finger'+d+s; if(P[k]) tourne(k,ax,an*(d==='1'?.8:1),P[k].p.clone()); } }
  const pos=geo.attributes.position,nor=geo.attributes.normal,uv=geo.attributes.uv,si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,N=pos.count, D=noms.map(n=>{ const a=new M().compose(R[n].p,R[n].q,new V(1,1,1)).invert(), b=new M().compose(P[n].p,P[n].q,new V(1,1,1)); return b.multiply(a); });
  // regroupement des petits os (doigts, visage) sur la main et la tête
  const vers=noms.map(n=>{ let k=n; while(k&&!OS.includes(k)) k=par[noms.indexOf(k)]; return OS.indexOf(k||'Pelvis'); });
  const mats=[].concat(me.material).map(m=>m.name), grp=new Int8Array(N).fill(-1); for(const q of geo.groups) for(let i=q.start;i<q.start+q.count;i++) grp[i]=/head/.test(mats[q.materialIndex])?1:/stetos|opacity/.test(mats[q.materialIndex])?2:0; if(!geo.groups.length) grp.fill(/head/.test(mats[0])?1:0);
  const vt=new Map(), VP=[],VN=[],VU=[],VI=[],VW=[],IDX=[]; const v=new V(),n=new V(),t=new V(),o=new V(), BM=me.bindMatrix, BN=new THREE.Matrix3().getNormalMatrix(BM);
  for(let i=0;i<N;i++){ if(grp[i]===2) continue; v.fromBufferAttribute(pos,i).applyMatrix4(BM).multiplyScalar(.01); n.fromBufferAttribute(nor,i).applyMatrix3(BN).normalize(); o.set(0,0,0); const on=new V(); const W={};
    for(let k=0;k<4;k++){ const w=sw.getComponent(i,k), b=si.getComponent(i,k); if(w<=0) continue; o.addScaledVector(t.copy(v).applyMatrix4(D[b]),w); on.addScaledVector(t.copy(n).transformDirection(D[b]),w); W[vers[b]]=(W[vers[b]]||0)+w; }
    on.normalize(); const L=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,3), s=L.reduce((a,b)=>a+b[1],0)||1; let u=uv.getX(i),w=uv.getY(i); u-=Math.floor(u); w-=Math.floor(w);
    const g1=grp[i]===1, U=g1?.5+u*.5:u*.5; const cle=[o.x,o.y,o.z].map(x=>Math.round(x*2000)).join()+'|'+Math.round(U*4096)+','+Math.round(w*4096)+'|'+[on.x,on.y,on.z].map(x=>Math.round(x*6)).join();
    let id=vt.get(cle); if(id===undefined){ id=VP.length/3; vt.set(cle,id); VP.push(o.x,o.y,o.z);VN.push(on.x,on.y,on.z);VU.push(U,w); const I=[0,0,0,0],X=[0,0,0,0]; L.forEach(([b,q],k)=>{I[k]=+b;X[k]=q/s;}); VI.push(...I);VW.push(...X); } IDX.push(id); }
  let I=[]; for(let i=0;i<IDX.length;i+=3) if(IDX[i]!==IDX[i+1]&&IDX[i+1]!==IDX[i+2]&&IDX[i]!==IDX[i+2]) I.push(IDX[i],IDX[i+1],IDX[i+2]);
  const FP=new Float32Array(VP), at=new Float32Array(VP.length/3*5); for(let i=0;i<VP.length/3;i++){ at.set(VN.slice(i*3,i*3+3),i*5); at[i*5+3]=VU[i*2];at[i*5+4]=VU[i*2+1]; }
  const [J,err]=MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I),FP,3,at,5,[.25,.25,.25,1.2,1.2],null,Math.floor(5200)*3,.02,[]);
  const us=[...new Set(J)], re=new Map(us.map((a,i)=>[a,i])); const pick=(A,k)=>us.flatMap(a=>A.slice(a*k,a*k+k));
  const repos=OS.map(k=>P[k]); return {n:us.length,t:J.length/3,p:pick(VP,3),nr:pick(VN,3),uv:pick(VU,2),bi:pick(VI,4),bw:pick(VW,4),i:Array.from(J,a=>re.get(a)),repos,err,avant:I.length/3};
}
// ------------------------------------------------ animations Rocketbox : orientation des os dans le monde, image par image
export function animRB(f){ const g=charge(f), c=g.animations[0], mx=new THREE.AnimationMixer(g); mx.clipAction(c).play(); const B={}; g.traverse(o=>{ if(o.name.startsWith('Bip01_')) B[nom(o)]=o; }); const n=Math.round(c.duration*30), F=[]; for(let i=0;i<=n;i++){ mx.setTime(Math.min(c.duration-1e-4,i/30)); g.updateMatrixWorld(true); const p=new V(),q=new Q(),s=new V(); F.push({q:OS.map(k=>{ B[k].matrixWorld.decompose(p,q,s); return RC.clone().multiply(q); }),p:(B.Pelvis.matrixWorld.decompose(p,q,s),p.clone().applyQuaternion(RC).multiplyScalar(.01))}); } return F; }
// ------------------------------------------------ animations 100STYLE : squelette source en T, orientations absolues reportées sur le nôtre
const S2T={Hips:'Pelvis',Chest:'Spine',Chest2:'Spine1',Chest4:'Spine2',Neck:'Neck',Head:'Head',LeftCollar:'L_Clavicle',LeftShoulder:'L_UpperArm',LeftElbow:'L_Forearm',LeftWrist:'L_Hand',RightCollar:'R_Clavicle',RightShoulder:'R_UpperArm',RightElbow:'R_Forearm',RightWrist:'R_Hand',LeftHip:'L_Thigh',LeftKnee:'L_Calf',LeftAnkle:'L_Foot',LeftToe:'L_Toe0',RightHip:'R_Thigh',RightKnee:'R_Calf',RightAnkle:'R_Foot',RightToe:'R_Toe0'};
export function glb(f){ const b=fs.readFileSync(f), n=b.readUInt32LE(12), j=JSON.parse(b.slice(20,20+n)), o=20+n+8, acc=i=>{ const a=j.accessors[i],v=j.bufferViews[a.bufferView],k={SCALAR:1,VEC3:3,VEC4:4}[a.type]; const T={5126:Float32Array,5122:Int16Array}[a.componentType]; const s=o+(v.byteOffset||0)+(a.byteOffset||0); const x=new T(b.buffer.slice(b.byteOffset+s,b.byteOffset+s+a.count*k*T.BYTES_PER_ELEMENT)); return a.normalized?Float32Array.from(x,q=>Math.max(-1,q/32767)):x; }; return {j,acc}; }
export function anim100(f,ref){
  const {j,acc}=glb(f), nodes=j.nodes, parent={}; nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parent[c]=i)); const A=j.animations[0], tr={}; for(const c of A.channels){ const s=A.samplers[c.sampler]; (tr[c.target.node]||(tr[c.target.node]={}))[c.target.path]={t:acc(s.input),v:acc(s.output)}; }
  const T=Math.max(...Object.values(tr).map(x=>Object.values(x)[0].t.at(-1))), ordre=[]; const f0=i=>{ordre.push(i);(nodes[i].children||[]).forEach(f0);}; j.scenes[0].nodes.forEach(f0);
  // repos de la source : tous les os à l'identité (T), directions tirées des décalages
  const rp={}; for(const i of ordre){ const p=new V(...(nodes[i].translation||[0,0,0])); rp[i]=parent[i]!==undefined?rp[parent[i]].clone().add(p):p; } const id=Object.fromEntries(nodes.map((n,i)=>[n.name,i]));
  const dirS=n=>{ const i=id[n], c=(nodes[i].children||[])[n==='Chest4'?0:0]; return n==='Hips'||/Chest/.test(n)?new V(0,1,0):rp[c].clone().sub(rp[i]).normalize(); };
  const suiv={L_Clavicle:'L_UpperArm',L_UpperArm:'L_Forearm',L_Forearm:'L_Hand',R_Clavicle:'R_UpperArm',R_UpperArm:'R_Forearm',R_Forearm:'R_Hand',L_Thigh:'L_Calf',L_Calf:'L_Foot',L_Foot:'L_Toe0',R_Thigh:'R_Calf',R_Calf:'R_Foot',R_Foot:'R_Toe0'};
  const cal={}; for(const [s,t] of Object.entries(S2T)){ const k=OS.indexOf(t), q=ref[k].q.clone(); if(suiv[t]&&!/Foot/.test(t)){ const d=ref[OS.indexOf(suiv[t])].p.clone().sub(ref[k].p).normalize(); q.premultiply(new Q().setFromUnitVectors(d,dirS(s))); } cal[t]=q; } for(const c of 'LR'){ const a=OS.indexOf(c+'_Forearm'), d=ref[OS.indexOf(c+'_Hand')].p.clone().sub(ref[a].p).normalize(); cal[c+'_Hand']=ref[OS.indexOf(c+'_Hand')].q.clone().premultiply(new Q().setFromUnitVectors(d,dirS(c==='L'?'LeftElbow':'RightElbow'))); }
  const ech=(x,t,k)=>{ const n=x.t.length; let a=Math.min(n-1,Math.max(0,Math.floor(t/T*(n-1)))); while(a<n-1&&x.t[a+1]<=t) a++; while(a>0&&x.t[a]>t) a--; const b=Math.min(n-1,a+1), u=b>a?(t-x.t[a])/(x.t[b]-x.t[a]):0; return [Array.from(x.v.slice(a*k,a*k+k)),Array.from(x.v.slice(b*k,b*k+k)),Math.min(1,Math.max(0,u))]; };
  const hS=rp[id.Hips].y-Math.min(...ordre.map(i=>rp[i].y)); const F=[]; for(let i=0;i<=Math.floor(T*30);i++){ const t=i/30, q={},p={}; for(const k of ordre){ const r=tr[k]?.rotation, l=r?(()=>{const[a,b,u]=ech(r,t,4);return new Q(...a).slerp(new Q(...b),u);})():new Q(...(nodes[k].rotation||[0,0,0,1])); q[k]=parent[k]!==undefined?q[parent[k]].clone().multiply(l):l; const x=tr[k]?.translation; const tp=x?(()=>{const[a,b,u]=ech(x,t,3);return new V(...a).lerp(new V(...b),u);})():new V(...(nodes[k].translation||[0,0,0])); p[k]=parent[k]!==undefined?tp.applyQuaternion(q[parent[k]]).add(p[parent[k]]):tp; }
    F.push({q:OS.map(o=>{ const s=Object.keys(S2T).find(x=>S2T[x]===o); return q[id[s]].clone().multiply(cal[o]); }),p:p[id.Hips].clone().divideScalar(hS)}); }
  return F;
}
if(process.argv[1].endsWith('acteurs.mjs')&&process.argv[2]==='info'){ const a=avatar(RB+'Avatars/Professions/Medical_Male_03/Export/Medical_Male_03.fbx'); console.log(a.n,a.t,'avant',a.avant,a.err); a.repos.forEach((r,i)=>console.log(OS[i],r.p.toArray().map(x=>x.toFixed(2)).join(' '),r.q.toArray().map(x=>x.toFixed(2)).join(' ')));
  const w=animRB(RB+'Animations/all_animations_max_motextr_xy/m_walk_drunk.max.fbx'); console.log('RB',w.length,w[0].p,w.at(-1).p,w[0].q[1].toArray(),w[0].q[14].toArray());
  const z=anim100(S+'dl/Zombie_FW.glb',a.repos); {const e=[1e9,-1e9];for(let i=1;i<a.p.length;i+=3){e[0]=Math.min(e[0],a.p[i]);e[1]=Math.max(e[1],a.p[i]);}console.log('hauteur',e);} console.log('100',z.length,z[100].p,z[200].p,z[100].q[1].toArray(),z[100].q[14].toArray()); }
