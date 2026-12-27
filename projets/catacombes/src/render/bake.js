/* Fonte des modèles : un objet de la Fabrique compte 7 à 13 matériaux, donc autant
   d'appels de dessin. On le fond en UNE géométrie dont chaque sommet porte sa couleur,
   sa rugosité, son métal, son émission et son occlusion : un corps = un appel. */
import * as THREE from 'three';
import {MODE} from '../engine/config.js';
/* même habillage de shader sur un matériau complet ou léger */
export function matiere(o){ if(!MODE.simple) return new THREE.MeshStandardMaterial(o); const p={...o}; for(const k of ['roughness','metalness','envMapIntensity']) delete p[k]; return new THREE.MeshLambertMaterial(p); }
export const cle=k=>k+(MODE.simple?'S':'');
const v=new THREE.Vector3(), nm=new THREE.Matrix3(), M=new THREE.Matrix4();
export class Fonte{
  constructor(){ this.p=[];this.n=[];this.c=[];this.m=[];this.si=[];this.sw=[];this.i=[]; this.skin=false; }
  add(g,mat4,mt,bone=0,own){            // mt : {c:[r,g,b],r,m,e}
    const P=g.attributes.position,Nn=g.attributes.normal,A=g.attributes.aFab,base=this.p.length/3; nm.getNormalMatrix(mat4);
    const neg=mat4.determinant()<0;
    for(let i=0;i<P.count;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(mat4); this.p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(Nn,i).applyMatrix3(nm).normalize(); this.n.push(v.x,v.y,v.z);
      const ed=A?A.getX(i):0, oc=A?A.getY(i):0, k=1+ed*(mt.m>.4?.9:.45);
      this.c.push(mt.c[0]*k,mt.c[1]*k,mt.c[2]*k); this.m.push(Math.max(.06,mt.r-ed*(mt.m>.4?.18:0)),mt.m,mt.e||0,1-oc*.65);
      if(own){ this.si.push(own.i.getX(i),own.i.getY(i),0,0); this.sw.push(own.w.getX(i),own.w.getY(i),0,0); }
      else { this.si.push(bone,0,0,0); this.sw.push(1,0,0,0); } }
    const I=g.index; const n=I?I.count:P.count;
    for(let i=0;i<n;i+=3){ const a=I?I.getX(i):i,b=I?I.getX(i+1):i+1,c=I?I.getX(i+2):i+2; neg?this.i.push(base+a,base+c,base+b):this.i.push(base+a,base+b,base+c); }
    return this; }
  addBaked(b,mat4,tint){ const g=b.geometry||b,P=g.attributes.position,Nn=g.attributes.normal,C=g.attributes.color,A=g.attributes.aMat,base=this.p.length/3; nm.getNormalMatrix(mat4);
    for(let i=0;i<P.count;i++){ v.fromBufferAttribute(P,i).applyMatrix4(mat4); this.p.push(v.x,v.y,v.z); v.fromBufferAttribute(Nn,i).applyMatrix3(nm).normalize(); this.n.push(v.x,v.y,v.z);
      const t=tint||1; this.c.push(C.getX(i)*t,C.getY(i)*t,C.getZ(i)*t); this.m.push(A.getX(i),A.getY(i),A.getZ(i),A.getW(i)); }
    const I=g.index; for(let i=0;i<I.count;i++) this.i.push(base+I.getX(i)); return this; }
  fin(skin){ const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.BufferAttribute(new Float32Array(a),n);
    g.setAttribute('position',F(this.p,3)); g.setAttribute('normal',F(this.n,3)); g.setAttribute('color',F(this.c,3)); g.setAttribute('aMat',F(this.m,4));
    if(skin){ g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint16Array(this.si),4)); g.setAttribute('skinWeight',F(this.sw,4)); }
    g.setIndex(this.p.length/3>65535?new THREE.BufferAttribute(new Uint32Array(this.i),1):new THREE.BufferAttribute(new Uint16Array(this.i),1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
const ROUGH={bois:.78,pierre:.88,organique:.66,toile:.93,polymere:.6,acier:.38,laiton:.3,verre:.08,eau:.05,ecorce:.95,peinture:.55,galva:.45,rouille:.9,lueur:.6};
function matOf(m,tint){ const f=m.userData.fabFamille,p=m.userData.fabParams||{}; let c=[m.color.r,m.color.g,m.color.b];
  const et=p.etat===undefined?.5:p.etat, sale=(p.salete||0)*et; c=c.map(x=>x*(1-sale*.45));
  if(f==='acier'||f==='laiton') c=c.map(x=>x*.8+.02); if(tint) c=tint(c,f,p);
  return {c,r:f in ROUGH?ROUGH[f]:m.roughness,m:f==='acier'||f==='galva'?.92:f==='laiton'?.95:f==='rouille'?.4:0,e:f==='lueur'?Math.min(6,(p.intensite||2)*1.1):0}; }
function rel(o,stop){ const m=new THREE.Matrix4(); while(o&&o!==stop){ o.updateMatrix(); m.premultiply(o.matrix); o=o.parent; } return m; }
/* fondre(groupe) -> {geometry, os:[{name,parent,p}], inv:[Matrix4], perso, skinned} */
export function fondre(G,tint){
  const F=new Fonte(), sk=G.userData.squelette, R={perso:G.userData.perso,skinned:false,os:[],inv:[]}; let bones=[];
  if(sk){ bones=sk.bones; R.inv=sk.boneInverses.map(m=>m.clone()); const w=R.inv.map(m=>m.clone().invert());
    R.os=bones.map((b,i)=>{ const pi=bones.indexOf(b.parent), a=new THREE.Vector3().setFromMatrixPosition(w[i]), q=pi>=0?new THREE.Vector3().setFromMatrixPosition(w[pi]):new THREE.Vector3(); return {name:b.name,parent:pi,p:a.sub(q)}; }); R.skinned=true; }
  else { const pts=[]; G.traverse(o=>{ if(o.userData.axe) pts.push(o); });
    if(pts.length){ R.skinned=true; bones=[G,...pts]; R.os=[{name:'racine',parent:-1,p:new THREE.Vector3()}]; R.inv=[new THREE.Matrix4()];
      for(const o of pts){ let par=o.parent; while(par&&bones.indexOf(par)<0) par=par.parent; const wp=new THREE.Vector3().setFromMatrixPosition(rel(o,G)), pw=par===G?new THREE.Vector3():new THREE.Vector3().setFromMatrixPosition(rel(par,G)); R.os.push({name:o.name,parent:bones.indexOf(par),p:wp.clone().sub(pw)}); R.inv.push(new THREE.Matrix4().makeTranslation(-wp.x,-wp.y,-wp.z)); } } }
  G.traverse(o=>{ if(!o.isMesh||!o.geometry||!o.material||!o.material.isMeshStandardMaterial||!o.material.userData.fabFamille) return;
    const g=o.geometry, mt=matOf(o.material,tint); if(!mt.c) return;
    if(o.isSkinnedMesh){ F.add(g,new THREE.Matrix4(),mt,0,{i:g.attributes.skinIndex,w:g.attributes.skinWeight}); return; }
    let b=o,bi=-1; while(b&&(bi=bones.indexOf(b))<0) b=b.parent; if(bi<0){ F.add(g,rel(o,G),mt,0); return; }
    const m=rel(o,bones[bi]); if(R.skinned) m.premultiply(R.inv[bi].clone().invert()); F.add(g,m,mt,bi); });
  R.geometry=F.fin(R.skinned); return R;
}
/* petit rig fait main : parts=[{g,p,r,s,c,...}] sur des os nommés */
export function rig(os,parts){ const F=new Fonte(), idx={}, w=[]; const R={skinned:true,os:[],inv:[],perso:null};
  os.forEach(([n,par,x,y,z],i)=>{ idx[n]=i; const pw=par?w[idx[par]]:new THREE.Vector3(); w.push(new THREE.Vector3(x,y,z)); R.os.push({name:n,parent:par?idx[par]:-1,p:new THREE.Vector3(x,y,z).sub(pw)}); R.inv.push(new THREE.Matrix4().makeTranslation(-x,-y,-z)); });
  const q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3(),c=new THREE.Color();
  for(const a of parts){ e.set(...(a.r||[0,0,0])); q.setFromEuler(e); const sc=a.s===undefined?1:a.s; s.set(...(Array.isArray(sc)?sc:[sc,sc,sc])); p.set(...(a.p||[0,0,0])); c.set(a.c||'#888');
    F.add(a.g,M.compose(p,q,s),{c:[c.r,c.g,c.b],r:a.ro===undefined?.75:a.ro,m:a.me||0,e:a.em||0},idx[a.o]||0); }
  R.geometry=F.fin(true); return R; }

/* ------------------------------------------------------------------ matériau des corps */
export const SH={noise:{value:null},time:{value:0},rim:{value:1}};
const VS_D=`attribute vec4 aMat; varying vec4 vMt; varying vec3 vOp;`, VS_M=`vMt=aMat; vOp=position;`;
const FS_D=`varying vec4 vMt; varying vec3 vOp; uniform sampler2D uNoise; uniform float uFlash,uDis,uEmi,uExpo; uniform vec3 uRim,uTint,uDisC; float gDet;`;
export function corpsMat(o={}){
  const u={uFlash:{value:0},uDis:{value:0},uEmi:{value:1},uRim:{value:new THREE.Color(o.rim||'#000')},uTint:{value:new THREE.Color(o.tint||'#fff')},uDisC:{value:new THREE.Color(o.dis||'#ff7a2a')},uExpo:{value:o.expo||1}};
  const m=matiere({vertexColors:true,roughness:1,metalness:1,transparent:!!o.ghost,depthWrite:!o.ghost,envMapIntensity:1}); m.userData.u=u;
  if(o.ghost) m.defines={...(m.defines||{}),GHOST:''};
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,{uNoise:SH.noise});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VS_D).replace('#include <begin_vertex>','#include <begin_vertex>\n'+VS_M);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+FS_D)
     .replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 q=vOp*2.3; float a=texture2D(uNoise,q.xy).g, b=texture2D(uNoise,q.zy*1.7+.3).b; gDet=a*.6+b*.4;
        diffuseColor.rgb*=uTint*(.62+.76*gDet)*mix(.55,1.,vMt.w);
        float dn=texture2D(uNoise,vOp.xy*1.4+vOp.z).r; if(uDis>0.&&dn<uDis*1.15-.05) discard; }`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vMt.x+(gDet-.5)*.3,.05,1.);')
     .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMt.y;')
     .replace('#include <emissivemap_fragment>',`
      { float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);
        totalEmissiveRadiance+=vColor*vMt.z*uEmi+uRim*fr*(.35+.65*clamp(normal.y,0.,1.)); totalEmissiveRadiance=mix(totalEmissiveRadiance,vec3(2.6,2.3,2.),uFlash);
        if(uDis>0.){ float dn=texture2D(uNoise,vOp.xy*1.4+vOp.z).r; totalEmissiveRadiance+=uDisC*5.*smoothstep(.13,0.,dn-uDis*1.15+.05); }
        #ifdef GHOST
          diffuseColor.a=clamp(.18+fr*1.1,0.,.9)*smoothstep(-.05,.55,vOp.y); totalEmissiveRadiance+=uRim*(.35+gDet*.5);
        #endif
      }`)
     .replace('#include <aomap_fragment>','reflectedLight.directDiffuse*=uExpo; reflectedLight.directSpecular*=uExpo; reflectedLight.indirectDiffuse*=vMt.w; reflectedLight.indirectSpecular*=vMt.w;'); };
  m.customProgramCacheKey=()=>cle('corps'+(o.ghost?'G':'')); return m;
}
export function instancier(R,mat){
  if(!R.skinned){ const me=new THREE.Mesh(R.geometry,mat); me.userData.os={}; return me; }
  const bs=R.os.map(o=>{ const b=new THREE.Bone(); b.name=o.name; b.position.copy(o.p); return b; }); const os={};
  R.os.forEach((o,i)=>{ os[o.name]=bs[i]; bs[i].userData.p0=o.p.clone(); if(o.parent>=0) bs[o.parent].add(bs[i]); });
  const me=new THREE.SkinnedMesh(R.geometry,mat); R.os.forEach((o,i)=>{ if(o.parent<0) me.add(bs[i]); });
  me.bind(new THREE.Skeleton(bs,R.inv),new THREE.Matrix4()); me.frustumCulled=false; me.userData.os=os; me.userData.perso=R.perso; me.userData.bones=bs; return me;
}
