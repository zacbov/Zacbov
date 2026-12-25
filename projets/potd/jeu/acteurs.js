// =====================================================================
//  LES INFECTÉS — silhouettes, squelettes et animations
// =====================================================================
const ACT=NUIT.act, NOS=22, CLIPS={}; for(const c of ACT.h.clips) CLIPS[c.nom]={...c,Q:new Int16Array(ACT.b,ACT.o+c.q,c.n*NOS*4),P:new Int16Array(ACT.b,ACT.o+c.p,c.n*4)};
const OSI=Object.fromEntries(ACT.h.os.map((n,i)=>[n,i]));
const SILH={}; await Promise.all(ACT.h.avatars.map(async a=>{
  const A=(T,o,n)=>new T(ACT.b,ACT.o+o,n), g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A(Int16Array,a.p,a.n*4),4),3,0,true)); g.setAttribute("normal",new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A(Int8Array,a.nr,a.n*4),4),3,0,true));
  g.setAttribute("uv",new THREE.BufferAttribute(A(Uint16Array,a.uv,a.n*2),2,true)); g.setAttribute("skinIndex",new THREE.BufferAttribute(A(Uint8Array,a.bi,a.n*4),4)); g.setAttribute("skinWeight",new THREE.BufferAttribute(A(Uint8Array,a.bw,a.n*4),4,true)); g.setIndex(new THREE.BufferAttribute(A(Uint16Array,a.i,a.t*3),1)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5/a.e*.9,0),1.6/a.e);
  const [c,n]=await Promise.all([tex("z_"+a.nom+"_c.webp",true,false,4),tex("z_"+a.nom+"_n.webp",false,false,4)]);
  // les positions sont stockées entre -1 et 1 : l'échelle est remise par la matrice de liaison
  const ech=new THREE.Matrix4().makeScale(a.e,a.e,a.e), rp=a.repos.map(r=>new THREE.Matrix4().compose(new THREE.Vector3(r[0],r[1],r[2]),new THREE.Quaternion(r[3],r[4],r[5],r[6]),new THREE.Vector3(1,1,1))), inv=rp.map(m=>m.clone().invert()), loc=rp.map((m,i)=>{ const q=ACT.h.par[i]<0?m.clone():inv[ACT.h.par[i]].clone().multiply(m), p=new THREE.Vector3(); p.setFromMatrixPosition(q); return p; });
  SILH[a.nom]={g,c,n,ech,inv,loc,hb:a.repos[0][1]}; }));
function matInfecte(s,teinte){
  const m=new THREE.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:.5}), U=m.userData.U={tC:{value:s.c},tN:{value:s.n},uAmb:{value:new THREE.Vector3(.02,.03,.04)},uTeinte:{value:new THREE.Color(teinte||0xffffff)},uYeux:{value:1},uChoc:{value:0},uDis:{value:0}};
  m.onBeforeCompile=q=>{ Object.assign(q.uniforms,U,U_TORCHE,{tB:{value:NUIT.t.bruit},uEclair,tEnv:uEnv});
    q.vertexShader=q.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vU;varying vec3 vWp;varying vec3 vLoc;").replace("#include <project_vertex>","#include <project_vertex>\nvU=uv;vWp=(modelMatrix*vec4(transformed,1.)).xyz;vLoc=position;");
    q.fragmentShader=q.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vU;varying vec3 vWp;varying vec3 vLoc;uniform sampler2D tC,tN,tB;uniform vec3 uAmb,uTeinte;uniform float uYeux,uChoc,uDis,uEclair;"+GLSL_ENV+GLSL_TBN+GLSL_TORCHE)
      .replace("#include <map_fragment>","vec3 nT=texture2D(tN,vU).xyz;float mou=clamp(nT.z*2.,0.,1.)*step(nT.z,.56),emi=smoothstep(.6,1.,nT.z);if(uDis>0.){float b=texture2D(tB,vLoc.xy*.9+vLoc.z*.4).r;if(b<uDis*1.05-.02)discard;}diffuseColor.rgb=texture2D(tC,vU).rgb*mix(uTeinte,vec3(1.),step(.5,vU.x)); { float g=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),sa=texture2D(tB,vLoc.xy*.7+vLoc.z*.3).g; diffuseColor.rgb=mix(vec3(g),diffuseColor.rgb,.72)*mix(vec3(1.),vec3(.62,.54,.42),smoothstep(.42,.7,sa)*.7); }")
      .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.80,.22,mou);")
      .replace("#include <normal_fragment_maps>","{vec2 q=(nT.xy*2.-1.)*.85;normal=normalize(repere(-vViewPosition,normal,vU)*vec3(q,1.));}")
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=vec3(.80,.88,.62)*emi*emi*uYeux*.16+vec3(.55,.30,.22)*uChoc*.10;")
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\n"+GLSL_DIRECT+"\nfloat nh=inverseTransformDirection(normal,viewMatrix).y*.5+.5;iblIrradiance=PI*(uAmb*mix(.55,1.15,nh)+vec3(.62,.75,1.)*uEclair*.07);irradiance=vec3(0.);radiance*=.6;")
      .replace("#include <dithering_fragment>","#include <dithering_fragment>\nif(!(dot(gl_FragColor.rgb,vec3(1.))<1e5)) gl_FragColor.rgb=vec3(0.);"); };
  m.customProgramCacheKey=()=>"infecte"; return m; }
const _q1=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_q3=new THREE.Quaternion(),_p1=new THREE.Vector3(),_m1=new THREE.Matrix4(),_e1=new THREE.Euler();
class Acteur{
  constructor(nom,teinte){ const s=this.s=SILH[nom]; this.nom=nom; this.os=ACT.h.os.map(()=>new THREE.Bone()); ACT.h.par.forEach((p,i)=>{ if(p>=0) this.os[p].add(this.os[i]); this.os[i].position.copy(s.loc[i]); });
    this.mat=matInfecte(s,teinte); const m=this.maille=new THREE.SkinnedMesh(s.g,this.mat); this.racine=new THREE.Group(); this.racine.add(this.os[0]); this.racine.add(m); m.bind(new THREE.Skeleton(this.os,s.inv),s.ech); m.bindMode="attached"; m.frustumCulled=false; m.layers.enable(C_OMBRE); ACTEURS_OMBRE.add(m); this.racine.rotation.order="YXZ";
    this.a={c:CLIPS.attente,t:Math.random()*3,v:1}; this.b=null; this.f=1; this.tete=[0,0]; this.choc=[0,0,0]; this.fini=false; scene.add(this.racine); this._q=new Float32Array(NOS*4); }
  // passe à une autre animation en fondu
  joue(nom,fondu=.22,v=1,t0=null){ const c=CLIPS[nom]; if(this.a.c===c&&c.boucle){ this.a.v=v; return; } this.b=this.a; this.f=0; this.df=1/Math.max(.01,fondu); this.a={c,t:t0??(c.boucle?Math.random()*c.n/30:0),v}; this.fini=false; }
  lire(a,k,q){ const c=a.c, n=c.n, x=a.t*30, i=c.boucle?Math.floor(x)%n:Math.min(n-1,Math.floor(x)), j=c.boucle?(i+1)%n:Math.min(n-1,i+1), u=x-Math.floor(x), o=(i*NOS+k)*4,o2=(j*NOS+k)*4,Q=c.Q; let d=Q[o]*Q[o2]+Q[o+1]*Q[o2+1]+Q[o+2]*Q[o2+2]+Q[o+3]*Q[o2+3]; const s=d<0?-u:u, r=1-u; return q.set(Q[o]*r+Q[o2]*s,Q[o+1]*r+Q[o2+1]*s,Q[o+2]*r+Q[o2+2]*s,Q[o+3]*r+Q[o2+3]*s).normalize(); }
  bassin(a,p){ const c=a.c,n=c.n,x=a.t*30,i=c.boucle?Math.floor(x)%n:Math.min(n-1,Math.floor(x)),j=c.boucle?(i+1)%n:Math.min(n-1,i+1),u=x-Math.floor(x),P=c.P,k=this.s.hb/.9/8000; return p.set((P[i*4]*(1-u)+P[j*4]*u)*k,(P[i*4+1]*(1-u)+P[j*4+1]*u)*k,(P[i*4+2]*(1-u)+P[j*4+2]*u)*k); }
  anime(dt){ const A=this.a,B=this.b; A.t+=dt*A.v; if(!A.c.boucle&&A.t*30>=A.c.n-1){ A.t=(A.c.n-1)/30; this.fini=true; } if(B){ B.t+=dt*B.v; this.f=Math.min(1,this.f+dt*this.df); if(this.f>=1) this.b=null; } const f=this.f*this.f*(3-2*this.f);
    for(let k=0;k<NOS;k++){ this.lire(A,k,_q1); if(this.b){ this.lire(this.b,k,_q2); _q1.slerp(_q2,1-f); } this.os[k].quaternion.copy(_q1); }
    this.bassin(A,_p1); if(this.b){ const p=this.bassin(this.b,new THREE.Vector3()); _p1.lerp(p,1-f); } this.os[0].position.copy(_p1);
    // regard vers le joueur et secousses des impacts, ajoutés par-dessus (axes du personnage)
    if(this.tete[0]||this.tete[1]){ this.ajoute("Neck",this.tete[1]*.4,this.tete[0]*.45,0); this.ajoute("Head",this.tete[1]*.6,this.tete[0]*.55,0); }
    const c=this.choc; if(Math.abs(c[0])+Math.abs(c[1])>.002){ this.ajoute("Spine1",c[0],c[1],c[2]); this.ajoute("Head",c[0]*1.2,c[1]*.8,0); const k=Math.exp(-dt*9); c[0]*=k;c[1]*=k;c[2]*=k; }
    this.racine.updateMatrixWorld(true); }
  ajoute(os,x,y,z){ const o=this.os[OSI[os]]; o.updateWorldMatrix(true,false); o.parent.getWorldQuaternion(_q2); this.racine.getWorldQuaternion(_q3); _q2.premultiply(_q3.invert()); _q1.setFromEuler(_e1.set(x,y,z)); o.quaternion.premultiply(_q3.copy(_q2).invert().multiply(_q1).multiply(_q2)); }
  position(os,v){ return v.setFromMatrixPosition(this.os[OSI[os]].matrixWorld); }
  retire(){ scene.remove(this.racine); ACTEURS_OMBRE.delete(this.maille); this.maille.skeleton.dispose(); this.mat.dispose(); }
}
