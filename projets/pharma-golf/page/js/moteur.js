// MOTEUR — tiré de Pharma Kart (décembre 2026) : décor cuit dans Blender, sols mouillés, reflets, halos, étalonnage.
// Les réglages faciles à modifier sont dans reglages.js. Ici, rien n'est à changer pour jouer.
import * as THREE from "three";
import { REGLAGES, PARCOURS, NUM_PARCOURS } from "./reglages.js";
export { THREE };
const MOBILE=false, LETTRES=PARCOURS[NUM_PARCOURS].lettres, LETTRE=LETTRES[0], PAQUET="DEF".includes(LETTRE);
const FICHE={decor:PARCOURS[NUM_PARCOURS].decor, sol:PARCOURS[NUM_PARCOURS].sol};
export const LIEU={lettre:LETTRE};                     // circuit d'origine du trou en cours : choisit les cordons et les objets affichés
export const K=4.26;                                   // unités du moteur par mètre réel
const canvas=document.getElementById("c");
export const renderer=new THREE.WebGLRenderer({canvas,antialias:false,depth:false,stencil:false,powerPreference:"high-performance"});
export const scene=new THREE.Scene();

// ---------------------------------------------------------------- niveaux de qualité
// def : définition de l'image (1 = celle de l'écran, plafonnée) ; ref : définition des reflets ; aa : lissage des bords
const NIVEAUX=[
  {nom:"basse",      def:.62, ref:.25, aa:2, halo:4},
  {nom:"moyenne -",  def:.75, ref:.33, aa:2, halo:4},
  {nom:"moyenne",    def:.88, ref:.42, aa:2, halo:5},
  {nom:"haute",      def:1.0, ref:.50, aa:4, halo:5},
  {nom:"très haute", def:1.35,ref:.60, aa:4, halo:6}];
// Téléphone : mêmes réglages, plus légers. ref:0 = sol sans miroir. def se rapporte à une image d'au plus 2 pixels par point
if(MOBILE) NIVEAUX.splice(0,5,
  {nom:"téléphone 1", def:.46, ref:0,   aa:0, halo:3},
  {nom:"téléphone 2", def:.58, ref:0,   aa:0, halo:3},
  {nom:"téléphone 3", def:.70, ref:0,   aa:2, halo:4},
  {nom:"téléphone 4", def:.80, ref:.25, aa:2, halo:4},
  {nom:"téléphone 5", def:1.0, ref:.33, aa:2, halo:4});
let niveau={basse:0,moyenne:2,haute:3}[REGLAGES.qualite]??(MOBILE?1:3);

renderer.shadowMap.enabled=false; renderer.toneMapping=THREE.NoToneMapping; renderer.info.autoReset=false; renderer.autoClear=true;
renderer.setClearColor(0x000000,1);
scene.fog=new THREE.FogExp2(new THREE.Color(...REGLAGES.couleurBrume),REGLAGES.brume);
export const C_REFLET=2;                                   // couche visible dans le miroir de la route
export const uTemps={value:0}, uBrume={value:new THREE.Vector4(...REGLAGES.couleurBrume,REGLAGES.brume)};
const LMAX=4.0;

// ---------------------------------------------------------------- chargement des ressources
const LEGER=new Set(MOBILE&&REGLAGES.mobile.texturesLegeres?["amb_c","amb_n","amb_p","atlas_c","atlas_e","ciel","sol_lum","sol_D","sol_E","sol_F","veh_c","veh_e","veh_n","veh_p"].map(n=>n+".webp"):[]);      // images réduites, dossier « leger »
const res=n=>LEGER.has(n)&&window.__RES&&window.__RES["leger/"+n]?window.__RES["leger/"+n]:LEGER.has(n)&&(!window.__RES||(/^sol_[DEF]/.test(n)&&!window.__RES[n]))?"leger/"+n:(window.__RES&&window.__RES[n])||((/\.jpg$/.test(n)?"tableaux/":"nuit/")+n);
async function lireBin(n){
  let b; if(window.__RES&&window.__RES[n]) b=Uint8Array.from(atob(window.__RES[n].split(",")[1]),c=>c.charCodeAt(0)).buffer;   // version en un seul fichier
  else { const r=await fetch(res(n)); if(!r.ok) throw new Error(n+" : "+r.status); b=await r.arrayBuffer(); } const u=new Uint8Array(b);
  if(u[0]===0x1f&&u[1]===0x8b) b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n0=new DataView(b).getUint32(0,true), h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n0))); return {b,h,o:4+n0};
}
const _TL=new THREE.TextureLoader();
async function tex(n,srgb,rep=true,an=8){
  const t=await _TL.loadAsync(res(n)); if(srgb) t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; t.anisotropy=MOBILE?Math.min(an,4):an; return t;
}
function geoDe(B,m){
  const g=new THREE.BufferGeometry(), A=(T,o,n)=>new T(B.b,B.o+o,n);
  g.setAttribute("position",new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A(Uint16Array,m.p,m.n*4),4),3,0,true));
  g.setAttribute("normal",new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(A(m.n16?Int16Array:Int8Array,m.nr,m.n*4),4),3,0,true));
  if(m.uv!==undefined){ const q=A(Uint16Array,m.uv,m.n*2), f=new Float32Array(m.n*2); for(let i=0;i<m.n;i++){f[i*2]=q[i*2]/65535*m.uvs+m.uvo[0];f[i*2+1]=q[i*2+1]/65535*m.uvs+m.uvo[1];} g.setAttribute("uv",new THREE.BufferAttribute(f,2)); }
  if(m.c!==undefined) g.setAttribute("aT",new THREE.BufferAttribute(A(Uint8Array,m.c,m.n*4),4,true));
  if(m.l!==undefined) g.setAttribute("aL",new THREE.BufferAttribute(A(Uint8Array,m.l,m.n*4),4,true));
  if(m.e!==undefined) g.setAttribute("aE",new THREE.BufferAttribute(A(Uint8Array,m.e,m.n*4),4,true));
  g.setIndex(new THREE.BufferAttribute(A(m.iw===16?Uint16Array:Uint32Array,m.i,m.t*3),1));
  g.boundingBox=new THREE.Box3(new THREE.Vector3(0,0,0),new THREE.Vector3(1,1,1)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(.5,.5,.5),.87);
  return g;
}
export function mailleDe(B,m,mat){ const o=new THREE.Mesh(geoDe(B,m),mat); o.position.set(...m.o); o.scale.setScalar(m.s); return o; }

// ---------------------------------------------------------------- matières
const GLSL_TBN=`
mat3 repere(vec3 p,vec3 n,vec2 uv){ vec3 dx=dFdx(p),dy=dFdy(p); vec2 a=dFdx(uv),b=dFdy(uv); vec3 q1=cross(dy,n),q0=cross(n,dx); vec3 T=q1*a.x+q0*b.x,B=q1*a.y+q0*b.y; float d=max(dot(T,T),dot(B,B)); float s=d==0.?0.:inversesqrt(d); return mat3(T*s,B*s,n); }
float lum3(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}`;
// phares des véhicules sur le décor (parking). PORTEE_PHARES : 0.002 = très loin, 0.006 = conseillé, 0.02 = court ; FORCE_PHARES : 0 = éteints, 1.5 = conseillé, 3 = très forts
const PORTEE_PHARES=.006, FORCE_PHARES=1.5;
const GLSL_PHARES=`varying vec3 vWq,vNq;uniform vec4 uKp[8];uniform vec4 uKc[8];uniform vec4 uKs[8];uniform float uKy[8];
  vec3 phares(){ vec3 L=vec3(0.),n=normalize(vNq); for(int i=0;i<${MOBILE?4:8};i++){ if(uKy[i]<-90.) continue; vec3 d=vec3(vWq.x-uKp[i].x,vWq.y-uKy[i]-.75,vWq.z-uKp[i].y); float l2=dot(d,d); if(l2>5200.) continue; float l=sqrt(l2); vec3 u=d/l; float c=dot(u,normalize(vec3(uKp[i].z,.02,uKp[i].w))), nd=clamp(-dot(n,u)*.85+.15,0.,1.);
    L+=vec3(1.,.90,.74)*uKc[i].a*(smoothstep(.72,.97,c)+.10*smoothstep(.1,.8,c))*nd/(1.+l2*${PORTEE_PHARES.toFixed(4)})*${FORCE_PHARES.toFixed(2)}; L+=vec3(1.,.03,.015)*uKs[i].w*smoothstep(.35,.95,-c)*nd/(1.+l2*.05)*.8; } return L; }`;
// matière dont la lumière a été calculée d'avance dans Blender (lumière stockée sur chaque sommet)
function matCuite(o){
  const m=new THREE.MeshStandardMaterial({roughness:o.r??.9,metalness:o.m??0,side:o.double?THREE.DoubleSide:THREE.FrontSide,envMapIntensity:o.env??1});
  const PH=LETTRE==="F"; const D=(PH?"#define T_PH\n":"")+(o.c?"#define T_C\n":"")+(o.n?"#define T_N\n":"")+(o.e?"#define T_E\n":"")+(o.a?"#define T_A\n":"");
  if(o.a) m.alphaToCoverage=true;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{tC:{value:o.c||null},tN:{value:o.n||null},tE:{value:o.e||null},uK:{value:new THREE.Vector4(o.gain??1,o.relief??1,o.eclat??3,1)}}); if(PH) Object.assign(s.uniforms,{uKp:uKarts.p,uKc:uKarts.c,uKs:uKarts.s,uKy:uKarts.y});
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aT;attribute vec4 aL;varying vec4 vT;varying vec3 vLu;varying vec2 vU;"+(PH?"varying vec3 vWq,vNq;":""))
      .replace("#include <begin_vertex>",`#include <begin_vertex>\n${PH?"vWq=(modelMatrix*vec4(position,1.)).xyz;vNq=normal;":""}vT=vec4(aT.rgb*aT.rgb,aT.a);vLu=aL.rgb*aL.rgb*${LMAX.toFixed(1)};vU=uv;`);
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\n"+D+"uniform sampler2D tC,tN,tE;uniform vec4 uK;varying vec4 vT;varying vec3 vLu;varying vec2 vU;"+(PH?GLSL_PHARES:"")+GLSL_TBN)
      .replace("#include <map_fragment>",`
        vec3 nT=vec3(.5,.5,1.);
        #ifdef T_N
          nT=texture2D(tN,vU).xyz;
        #endif
        #ifdef T_A
          float al=texture2D(tC,vU).r; al=clamp((al-.42)/max(fwidth(al),.0001)+.5,0.,1.); if(al<.02) discard; diffuseColor=vec4(vT.rgb,al);
        #else
          diffuseColor.rgb=max(vT.rgb,0.)*uK.x;
          #ifdef T_C
            diffuseColor.rgb*=texture2D(tC,vU).rgb;
          #endif
        #endif`)
      .replace("#include <roughnessmap_fragment>",o.n?"float roughnessFactor=clamp(roughness*nT.z*1.15,.05,1.);":"float roughnessFactor=roughness;")
      .replace("#include <normal_fragment_maps>",o.n?"{vec2 q=(nT.xy*2.-1.)*uK.y;normal=normalize(repere(-vViewPosition,normal,vU)*vec3(q,1.));}":"")
      .replace("#include <emissivemap_fragment>",o.e?"totalEmissiveRadiance+=texture2D(tE,vU).rgb*vT.a*uK.z;":"")
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\nvec3 vLp=max(vLu,0.);\n#ifdef T_PH\nvLp+=phares();\n#endif\niblIrradiance=PI*vLp;irradiance=vec3(0.);radiance*=mix(.12,1.,clamp(lum3(vLp)*3.5,0.,1.));");
  };
  m.customProgramCacheKey=()=>"cuite"+D; return m;
}
// tubes lumineux, lanternes, écrans : pure lumière
const matNeon=new THREE.ShaderMaterial({uniforms:{uT:uTemps,uB:uBrume},vertexShader:`attribute vec4 aT;varying vec3 vC;varying float vZ;uniform float uT;
  void main(){vec4 w=modelMatrix*vec4(position,1.);float i=aT.a*12.;vC=aT.rgb*aT.rgb*i*i;
  vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:`varying vec3 vC;varying float vZ;uniform vec4 uB;void main(){float f=exp(-uB.a*uB.a*vZ*vZ);gl_FragColor=vec4(mix(uB.rgb,vC,f),1.);}`});
// matière unique des objets mobiles et du décor simple : couleur, rugosité, métal et lumière sont dans les sommets
export function matUni(statique,o={}){
  const m=new THREE.MeshStandardMaterial({transparent:!!o.verre,opacity:o.verre?.5:1,side:o.double?THREE.DoubleSide:THREE.FrontSide,depthWrite:!o.verre});
  const U=m.userData.U={uL:{value:[0,1,2].map(()=>new THREE.Vector3(0,99,0))},uLC:{value:[0,1,2].map(()=>new THREE.Vector3())},uEm:{value:new THREE.Vector3(1,1,1)},uAmb:{value:1}};
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aT;attribute vec4 aE;"+(statique?"attribute vec3 aLu;varying vec3 vLu;":"")+"varying vec4 vT;varying vec4 vE;varying vec3 vWp;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvT=vec4(aT.rgb*aT.rgb,aT.a);vE=vec4(aE.rgb*aE.rgb,aE.a);vWp=(modelMatrix*vec4(position,1.)).xyz;"+(statique?"vLu=aLu;":""));
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec4 vT;varying vec4 vE;varying vec3 vWp;uniform vec3 uL[3];uniform vec3 uLC[3];uniform vec3 uEm;uniform float uAmb;"+(statique?"varying vec3 vLu;":""))
      .replace("#include <map_fragment>","diffuseColor.rgb=vT.rgb;").replace("#include <roughnessmap_fragment>","float roughnessFactor=max(vT.a,.04);").replace("#include <metalnessmap_fragment>","float metalnessFactor=vE.a;")
      .replace("#include <emissivemap_fragment>","totalEmissiveRadiance+=vE.rgb*uEm*34.;")
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\niblIrradiance*=uAmb;radiance*=uAmb;"+(statique?"iblIrradiance+=PI*vLu;":GLSL_LAMPES)); };
  m.customProgramCacheKey=()=>"uni"+(statique?1:0); return m;
}
const GLSL_LAMPES=`
  for(int i=0;i<3;i++){ vec3 d=uL[i]-vWp; float d2=dot(d,d); IncidentLight l; l.color=uLC[i]/(d2+.6); l.direction=normalize((viewMatrix*vec4(d,0.)).xyz); l.visible=true;
    RE_Direct(l,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); }`;
// ---------------------------------------------------------------- ciel : voûte photographique, lune et étoiles
function creerCiel(){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{t:{value:NUIT.t.ciel},uB:uBrume,uF:{value:1}},
    vertexShader:"varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
    // la lune est dans l’axe du hall d’honneur, au-dessus du jardin
    fragmentShader:`varying vec3 d;uniform sampler2D t;uniform vec4 uB;void main(){vec3 n0=normalize(d);vec3 n=vec3(n0.z,n0.y,-n0.x);float e=asin(clamp(n.y,-1.,1.))/1.5708;float u=fract(-atan(n.x,n.z)/6.28318+.2018);
      vec3 c=textureGrad(t,vec2(u,clamp(e,.004,.996)),vec2(.0008,0.),vec2(0.,.003)).rgb; c=min(c,vec3(.50,.56,.72))*.24; float ml=dot(n,normalize(vec3(.1668,.2790,.9457))); c+=vec3(1.,.95,.86)*(smoothstep(.99984,.99990,ml)*8.+pow(max(ml,0.),900.)*.35+pow(max(ml,0.),60.)*.045);
      vec3 h=uB.rgb; c=mix(h,c,smoothstep(.0,.20,e)); if(n.y<0.) c=h; gl_FragColor=vec4(c,1.);}`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),m); o.frustumCulled=false; o.renderOrder=-100; o.layers.enable(C_REFLET); scene.add(o); return o;
}

// ---------------------------------------------------------------- sol : asphalte mouillé, flaques, marquages, reflets
export const uTrou={value:new THREE.Vector4(0,-999,0,1)}, uTrouC={value:new THREE.Vector3(.15,1.6,.75)}, uChamp={value:null}, uCHG={value:new THREE.Vector4(0,0,1,1)};
export const NK=8, uKarts={d:{value:[]},p:{value:[]},c:{value:[]},s:{value:[]},y:{value:new Float32Array(NK)}};
for(let i=0;i<NK;i++){uKarts.p.value.push(new THREE.Vector4(0,0,0,1));uKarts.c.value.push(new THREE.Vector4());uKarts.s.value.push(new THREE.Vector4());uKarts.y.value[i]=-99;uKarts.d.value.push(new THREE.Vector3(.78,1.78,.72));}
const uMiroir={M:{value:new THREE.Matrix4()},t:{value:null},ok:{value:0},y:{value:.02},px:{value:new THREE.Vector2(1/800,1/450)}};
// t : "int" dalles polies à cabochons, "ext" dallage mouillé, "gazon" pelouse et piste de stabilisé, "bois" planches, "eau" bassin
function matSol(t){
  const T=NUIT.t, D={[t.toUpperCase()]:1}, [a,n]={int:[T.platre_c,T.dalle_n],ext:[T.dalle_c,T.dalle_n],gazon:[T.gazon_c,T.gazon_n],bois:[T.planche_c,T.planche_n],eau:[T.marbre_c,T.dalle_n],acier:[T.marbre_c,T.dalle_n],tapis:[T.platre_c,T.dalle_n],parquet:[T.planche_c,T.planche_n],carrel:[T.platre_c,T.dalle_n],matelas:[T.platre_c,T.dalle_n],beton:[T.beton_c,T.beton_n],gradin:[T.planche_c,T.planche_n]}[t], F=FI.F;
  return new THREE.ShaderMaterial({defines:D,
    uniforms:{tC:{value:a},tN:{value:n},tG:{value:T.gravier_c},tGn:{value:T.gravier_n},tB:{value:T.bruit},tL:{value:T.sol_lum},tS:uChamp,tR:uMiroir.t,uRM:uMiroir.M,uOk:uMiroir.ok,uPY:uMiroir.y,uPx:uMiroir.px,uB:uBrume,uT:uTemps,uR:{value:new THREE.Vector2(REGLAGES.flaques,REGLAGES.reflets)},
      uM:{value:new THREE.Vector4(1/K,1/FI.U,FI.OX,FI.OZ)},uF:{value:new THREE.Vector4(F[0],F[1],1/(F[2]-F[0]),1/(F[3]-F[1]))},uG:uCHG,uTr:uTrou,uTc:uTrouC,uKp:uKarts.p,uKc:uKarts.c,uKs:uKarts.s,uKy:uKarts.y,uKd:uKarts.d},
    vertexShader:"attribute vec2 aLm;varying vec2 vLm;varying vec3 vP;varying vec3 vN;varying float vZ;void main(){vLm=aLm;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}",
    fragmentShader:`varying vec2 vLm;varying vec3 vP;varying vec3 vN;varying float vZ;
      uniform sampler2D tC,tN,tG,tGn,tB,tL,tS,tR;uniform mat4 uRM;uniform float uOk,uPY,uT;uniform vec4 uB,uM,uF,uG;uniform vec2 uPx,uR;uniform vec4 uKp[${NK}];uniform vec4 uKc[${NK}];uniform vec4 uKs[${NK}];uniform float uKy[${NK}];uniform vec3 uKd[${NK}];uniform vec4 uTr;uniform vec3 uTc;
      vec3 mir(vec2 u,float l){return textureLod(tR,u,l).rgb;}
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 w=vP.xz, m=w*uM.x, px=m*uM.y+uM.zw;                                                  // unités, mètres réels, pixels du plan
        vec2 cs=(px-uG.xy)/uG.zw; vec2 ch=texture2D(tS,cs).rg; float bord=ch.r*255./40.-1.5, ligne=ch.g*255./80.; if(cs.x<0.||cs.x>1.||cs.y<0.||cs.y>1.) {bord=-1.5;ligne=3.;}
        vec3 b1=texture2D(tB,m*.062,1.5).rgb,b2=texture2D(tB,m*.27+.37,.5).rgb,b3=texture2D(tB,m*.15+.11,2.).rgb;
        vec3 alb=vec3(.3); vec2 rn=vec2(0.); float rug=.3,rel=1.,eau=0.,poli=0.,F0=.021,refl=1.; float dl=abs(ligne-.23), gom=smoothstep(.13,.02,dl)*(.25+.75*b2.r)*step(0.,bord);   // passage des roues
        #ifdef INT
          // dalles rectangulaires de calcaire poli : beige, gris rosé, posées à joints décalés ; grandes dalles claires dans l'espace Gromaire
          float gr=step(px.x,3338.)*step(1400.,px.y); vec2 ta=mix(vec2(.62,.42),vec2(1.05,.70),gr); vec2 p=m/ta; float rg=floor(p.y); p.x+=mix(.5*mod(rg,2.),fract(rg*.37),gr); vec2 c=floor(p), f=fract(p)-.5; vec2 aa=fwidth(p); vec2 dj=(.5-abs(f))*ta; float ew=max(aa.x*ta.x,aa.y*ta.y); float jt=1.-smoothstep(.0015,.0025+ew*1.1,min(dj.x,dj.y)); jt*=.45+.55*(1.-smoothstep(.01,.05,ew));
          float h=h21(c), h2=h21(c+17.3); vec3 v=texture2D(tC,m*.55+h*7.3).rgb*1.12; float ve=abs(texture2D(tB,m*vec2(.13,.30)+h*3.1).r-texture2D(tB,m*vec2(.20,.41)+h*5.7).g); v*=1.-.13*smoothstep(.06,.0,ve); vec3 be=mix(vec3(.47,.405,.315),vec3(.52,.47,.395),h), ro=mix(vec3(.44,.375,.335),vec3(.40,.37,.34),h); vec3 pi=mix(be,ro,smoothstep(.55,.75,h2)); pi=mix(pi,mix(vec3(.55,.52,.46),vec3(.60,.565,.50),h),gr);
          alb=pi*v*1.33*(.90+.2*b1.g)*(.93+.14*h2); alb*=1.-.42*jt; rug=.085+.08*b1.r+.10*jt; rug+=smoothstep(.45,.85,b2.g)*.05; alb*=1.-.20*gom; rug+=.05*gom; poli=1.; F0=.045;
          rn=(vec2(h21(c+3.7),h21(c+9.1))-.5)*.011+(b3.rg-.5)*.010; rel=1.;                       // chaque dalle est posée très légèrement de travers
          float mo=smoothstep(3300.,3330.,px.x)*smoothstep(3850.,3400.,px.x)*step(px.y,1000.)*smoothstep(.62,.30,ligne+b2.b*.25-.1); alb*=1.-.35*mo; rug=mix(rug,.05,mo*.8);        // traces mouillées en rentrant du jardin
        #endif
        #ifdef EXT
          float abri=smoothstep(4194.,4186.,px.x)*step(4096.,px.x)*step(880.,px.y), cour=step(4200.,px.x)*step(896.,px.y)*step(-.5,vP.y*uM.x)*(1.-abri);
          vec2 u=m*.42; vec3 c=texture2D(tC,u).rgb,n=texture2D(tN,u).xyz; alb=c*vec3(.30,.29,.27)*(.75+.5*b1.g); rn=n.xy*2.-1.; rug=.30; float creux=b1.r*.55+b3.g*.45-n.z*.10*(1.-cour)+.06;
          if(cour>.5){ // allée claire et sableuse de la cour d'honneur, détrempée
            vec2 g=m*.9; vec3 gc=texture2D(tG,g).rgb,gn=texture2D(tGn,g).xyz; float lo=smoothstep(.02,.004,vZ*.0004); alb=mix(vec3(.62),gc,.55*lo+.25)*vec3(.46,.425,.36)*(.85+.30*b1.g); rn=(gn.xy*2.-1.)*.45; rug=.34; creux-=.055; }
          if(abri>.01){ // granito gris clair des arcades : éclats, longs joints, quelques fissures
            vec3 e1=texture2D(tG,m*1.9).rgb, e2=texture2D(tG,m*3.7+.4).rgb; float dz=clamp(1.-vZ*.030,0.,1.); vec3 te=vec3(.262,.258,.240)*(.86+.28*b1.g); te*=1.+dz*((e1.g-.45)*.9+smoothstep(.55,.75,e2.g)*.40-smoothstep(.40,.22,e2.g)*.42); vec2 jo=vec2(abs(fract(px.x/51.5-.02)-.5)*51.5/uM.y,abs(fract(m.y/1.75)-.5)*1.75); float ew=fwidth(m.x)+fwidth(m.y); float j2=1.-smoothstep(.003,.004+ew,min(.5*51.5/uM.y-jo.x,.875-jo.y)); float fi=1.-smoothstep(.0,.010+ew*1.5,abs(texture2D(tB,m*.11+.3).r-.5+.12*(b2.g-.5))); fi*=smoothstep(.55,.70,b3.r); te*=1.-.40*j2-.45*fi*(1.-smoothstep(.01,.06,ew));
            alb=mix(alb,te,abri); rn=mix(rn,(b3.rg-.5)*.012,abri); rug=mix(rug,.13+.10*b1.r,abri); poli=max(poli,abri*.8); F0=mix(F0,.04,abri); creux-=.10*abri; }
          float seuil=mix(1.02,.42,uR.x)+abri*.16; eau=smoothstep(seuil,seuil+.05,creux+(b2.g-.5)*.04); float film=smoothstep(seuil-.34,seuil+.02,creux)*(1.-.3*abri); alb*=mix(1.,mix(.55,.72,cour),film); rug=mix(rug*mix(1.1,.55,film),.035,eau); rel=mix(1.,.05,eau)*.9; alb*=1.-.25*gom;
        #endif
        #ifdef GAZON
          float bb=bord+(b2.g-.5)*.16; float pi=smoothstep(-.03,.06,bb);
          vec2 u=m*.55; vec3 c=texture2D(tC,u).rgb,n=texture2D(tN,u).xyz; vec3 he=c*mix(vec3(.050,.085,.022),vec3(.085,.105,.035),b1.b)*mix(1.25,2.1,step(4200.,px.x)); vec2 g=m*1.1; vec3 gc=texture2D(tG,g).rgb,gn=texture2D(tGn,g).xyz; vec3 st=gc*vec3(.23,.175,.115)*(.7+.6*b1.g);
          float cx=b1.r*.5+b3.g*.5+smoothstep(.16,.02,dl)*.14; float seuil=mix(1.,.44,uR.x); eau=smoothstep(seuil,seuil+.045,cx+(b2.g-.5)*.05)*pi; float film=smoothstep(seuil-.30,seuil,cx)*pi; st*=mix(1.,.50,film)*(1.-.30*gom); st=mix(st,st*.6,eau);
          alb=mix(he,st,pi); alb*=1.-.45*smoothstep(.10,.0,abs(bb-.02)); rn=mix((n.xy*2.-1.)*1.3,(gn.xy*2.-1.)*.9,pi); rug=mix(.62,mix(.42,.20,film),pi); rug=mix(rug,.03,eau); rel=mix(1.,.05,eau); refl=mix(.22,1.,pi);
        #endif
        #ifdef BETON
          // béton : enrobé détrempé dehors, dalle cirée et lignes jaunes dedans
          float dh=smoothstep(2524.,2512.,px.x); vec3 c=texture2D(tC,m*.35).rgb, c2=texture2D(tC,m*1.3+.3).rgb; vec2 n=texture2D(tN,m*.8).xy*2.-1.; alb=c*c2*mix(vec3(.62,.64,.62),vec3(.40,.40,.41),dh)*(.75+.5*b1.g);
          vec2 jo=abs(fract(m/vec2(5.,4.)+.5)-.5)*vec2(5.,4.); float ew=fwidth(m.x)+fwidth(m.y); alb*=1.-.5*(1.-smoothstep(.006,.008+ew,min(jo.x,jo.y))); float ta=smoothstep(.60,.80,b2.r*.5+b3.b*.55); alb*=1.-.45*ta*(1.-dh);
          float li=smoothstep(.035+ew,.035,abs(bord-.16))*(.35+.65*smoothstep(.30,.55,b2.g)); alb=mix(alb,vec3(.72,.46,.05),li*.85*(1.-dh)); alb=mix(alb,vec3(.55,.55,.52),smoothstep(.04+ew,.04,abs(bord-.12))*.55*dh*smoothstep(.35,.6,b2.g));
          float cx=b1.r*.55+b3.g*.45+.04, seuil=mix(1.02,.44,uR.x); eau=smoothstep(seuil,seuil+.05,cx+(b2.g-.5)*.04)*dh; float film=smoothstep(seuil-.34,seuil+.02,cx)*dh; alb*=mix(1.,.55,film); alb*=1.-.35*gom;
          rug=mix(mix(.15+.12*b1.r,.30,dh),mix(.16,.035,eau),max(film*dh,eau)); rug+=.12*ta*(1.-dh); rn=n*mix(.10,.6,dh)*(1.-eau)+(b3.rg-.5)*.012; rel=mix(1.,.05,eau); poli=(1.-dh)*.75; F0=mix(.045,.021,dh);
        #endif
        #ifdef GRADIN
          // marches : pierre et tapis rouge dans l'espace Gromaire, chêne à nez de laiton dans les amphis
          float gm=step(px.x,3036.), pas=mix(.42,.315,gm), n0=m.x/pas, s=fract(n0), w1=fwidth(n0), fl=clamp(1.-w1*1.6,0.,1.); float nez=smoothstep(.12+w1,.12-w1,s)*fl, ombre=smoothstep(.55,1.,s)*fl; vec3 bo=texture2D(tC,m.yx*vec2(.62,.62)+floor(n0)*.37).rgb*vec3(.44,.215,.085)*(.8+.4*b1.g);
          float ay=px.y<1570.?abs(px.y-1475.5):abs(px.y-1648.5), ta=smoothstep(26.+fwidth(px.y),26.,ay), ga=smoothstep(1.6,1.0,abs(ay-23.)); vec3 pie=vec3(.42,.37,.29)*(.85+.3*b1.g), ro=mix(vec3(.30,.016,.016)*(.75+.5*b2.g),vec3(.62,.40,.12),ga); alb=mix(bo,mix(pie,ro,ta),gm); alb=mix(alb,vec3(.70,.50,.20),nez*(1.-gm*.9)*.75); alb*=1.-.55*ombre; alb*=1.-.18*gom;
          rug=mix(mix(.24,.14,b1.r),mix(.22,.85,ta),gm); refl=mix(.8,mix(.7,.12,ta),gm); poli=.5*(1.-ta*gm); rn=vec2((s-.5)*.06*fl,0.); F0=.045;
        #endif
        #ifdef BOIS
          vec2 u=(abs(vN.x)>abs(vN.z)?m.yx:m)*.62; vec3 c=texture2D(tC,u).rgb,n=texture2D(tN,u).xyz; alb=c*vec3(.42,.25,.125)*(.8+.4*b1.g)*(1.-.4*gom); rn=n.xy*2.-1.; float film=smoothstep(.45,.75,b1.r*.6+b2.g*.4); alb*=1.-.35*film; rug=mix(.42,.16,film);
        #endif
        #ifdef EAU
          vec2 o=vec2(sin(m.x*3.1+uT*1.1+b1.r*5.)+sin(m.y*4.3-uT*.9),cos(m.x*2.7-uT*.8)+cos(m.y*3.7+uT*1.2+b1.g*4.)); rn=o*.035+(texture2D(tB,m*.4+uT*.02).rg-.5)*.12; rel=1.; rug=.03; eau=1.; alb=vec3(.01,.035,.035); float ca=pow(1.-abs(texture2D(tB,m*.23+vec2(uT*.013,uT*.009)).r-texture2D(tB,m*.21-vec2(uT*.011,-uT*.012)+.4).g),9.);
        #endif
        #ifdef ACIER
          // marches métalliques : caillebotis, nez de marche peint, contremarche dans l'ombre
          float n0=m.y/.285, s=fract(n0), w1=fwidth(n0); float nez=smoothstep(.80-w1,.80+w1,s), ombre=smoothstep(.34+w1,.0,s); vec2 g=abs(fract(m*vec2(22.,22.))-.5); float gr=mix(smoothstep(.12,.30,max(g.x,g.y)),.62,clamp(fwidth(m.x)*30.,0.,1.));
          alb=vec3(.085,.105,.115)*(.7+.6*b1.g)*mix(.45,1.15,gr); alb=mix(alb,vec3(.62,.40,.05)*(.6+.5*b2.g),nez*.85); alb*=1.-.72*ombre; rug=mix(.30,.18,b1.r); F0=mix(.24,.05,nez); rel=.35; rn=vec2(0.,(s-.5)*.10); poli=.4;
        #endif
        #ifdef TAPIS
          // tapis d'escalier rouge à galons dorés entre deux bandes de marbre, une marche tous les 30 cm
          float cx=(px.x-(px.x>4095.?4144.:4045.))/46., ax=abs(cx), wa=fwidth(cx); float n0=m.y/.30, s=fract(px.x>4095.?n0:-n0), w1=fwidth(n0); float ta=smoothstep(.70+wa,.70-wa,ax), ga=smoothstep(.030+wa,.030-wa,abs(ax-.63)); float ombre=smoothstep(.30+w1,.0,s), nez=smoothstep(.84-w1,.90+w1,s);
          vec3 ma=texture2D(tC,m*.55).rgb*vec3(.52,.47,.39); vec2 q=fract(vec2(cx*7.,m.y*3.4))-.5; float mo=smoothstep(.16,.13,abs(length(q)-.24))*.5+smoothstep(.10,.07,length(q)); vec3 ro=mix(vec3(.34,.018,.016),vec3(.52,.24,.05),mo*.55*step(ax,.56))*(.75+.5*b2.g); ro=mix(ro,vec3(.62,.40,.12),ga);
          alb=mix(ma,ro,ta)*(1.-.62*ombre)*(1.+.35*nez)*(1.-.18*gom); rug=mix(.20,.85,ta); refl=mix(.8,.12,ta); poli=1.-ta; rn=vec2(0.,(s-.5)*.05); F0=.04;
        #endif
        #ifdef PARQUET
          // sol de la bibliothèque : grands carreaux souples beige, cirés
          vec2 p=m/.61, c=floor(p), f=fract(p)-.5; vec2 aa=fwidth(p); float ew=max(aa.x,aa.y); float jt=(1.-smoothstep(.002,.004+ew*1.1,min(.5-abs(f.x),.5-abs(f.y))))*(1.-smoothstep(.02,.12,ew)*.7); float h=h21(c); float ma=texture2D(tB,m*.8+h*3.).g*.6+texture2D(tB,m*2.1+h).r*.4; alb=mix(vec3(.50,.425,.315),vec3(.56,.49,.375),h)*(.86+.28*ma)*(.90+.2*b1.g)*.80; alb*=1.-.35*jt; alb*=1.-.20*gom; rug=.10+.10*b1.r+.08*jt; poli=1.; F0=.045; rn=(vec2(h21(c+3.7),h21(c+9.1))-.5)*.010+(b3.rg-.5)*.014;
        #endif
        #ifdef CARREL
          // carrelage de réfectoire : damier crème et sauge
          vec2 p=m/.40, c=floor(p), f=fract(p)-.5; float aa=fwidth(p.x)+fwidth(p.y); float jt=1.-smoothstep(.006,.008+aa*1.1,min(.5-abs(f.x),.5-abs(f.y))); float da=mod(c.x+c.y,2.), h=h21(c); vec3 v=texture2D(tC,m*.5+h*7.).rgb; alb=mix(vec3(.60,.55,.45),vec3(.30,.40,.32),da)*v*(.92+.16*h); alb*=1.-.45*jt; alb*=1.-.18*gom; rug=.11+.10*b1.r+.12*jt; poli=1.; F0=.045; rn=(vec2(h21(c+3.7),h21(c+9.1))-.5)*.013+(b3.rg-.5)*.009;
        #endif
        #ifdef MATELAS
          vec2 p=m/vec2(1.42,1.2), f=fract(p)-.5; float bo=max(abs(f.x),abs(f.y)), aa=fwidth(p.x)+fwidth(p.y); float co=smoothstep(.485-aa,.49,bo); alb=vec3(.045,.17,.46)*(.85+.3*b1.g); float ga=smoothstep(.02+aa,.02,abs(bo-.43)); alb=mix(alb,vec3(.70,.70,.66),ga*.7); alb*=1.-.75*co; rug=.42; rel=.5; rn=f*smoothstep(.30,.5,bo)*.8; refl=.8;
        #endif
        rel*=1./(1.+vZ*.022); vec3 N=normalize(vN+vec3(rn.x,0.,-rn.y)*rel*.55);
        vec3 lq=texture2D(tL,vLm).rgb; vec3 L=lq*lq*${LMAX.toFixed(1)};
        vec3 Lk=vec3(0.); float om=1.;
        for(int i=0;i<${NK};i++){ if(abs(uKy[i]-vP.y)>3.) continue; vec2 d=w-uKp[i].xy; float r2=dot(d,d); if(r2>1600.) continue;
          vec2 f=uKp[i].zw; float av=dot(d,f), la=dot(d,vec2(-f.y,f.x)); float sol=smoothstep(2.2,.0,uKy[i]-vP.y);
          vec2 bx=max(abs(vec2(la,av))-uKd[i].xy,0.); om*=mix(1.,mix(.05,1.,smoothstep(-.12*uKd[i].z,1.25*uKd[i].z,length(bx))),sol);
          vec2 d3=d-uKs[i].xy; bx=max(abs(vec2(dot(d3,vec2(-f.y,f.x)),dot(d3,f)))-uKd[i].xy*vec2(.58,.67),0.); om*=1.-uKs[i].z*sol*(1.-smoothstep(0.,1.7*uKd[i].z,length(bx)));
          if(av>1.2){float x=av-1.6,wd=.55+.19*x; float ph=exp(-pow(abs(la)/wd,2.)*1.4)*smoothstep(.0,3.2,x)/(1.+x*x*.0075)*exp(-x*.045); Lk+=vec3(1.,.90,.74)*ph*uKc[i].a*.62;}
          else {float x=av+2.9; Lk+=vec3(1.,.03,.015)*exp(-la*la*.55-x*x*.42)*uKs[i].w;}
          Lk+=uKc[i].rgb/(1.+r2*.10); }
        #ifdef BETON
        Lk*=2.2;
        #endif
        L=L*om+Lk*mix(om,1.,.5); vec3 col=alb*L;
        #ifdef EAU
          col=vec3(.005,.10,.095)*(.35+ca*5.);
        #endif
        vec3 V=normalize(cameraPosition-vP); float nv=max(dot(N,V),0.); float F=F0+(1.-F0)*pow(1.-nv,5.);
        vec4 pr=uRM*vec4(vP,1.); vec2 ur=pr.xy/pr.w*.5+.5; vec3 dn=(viewMatrix*vec4(N-normalize(vN),0.)).xyz;ur+=dn.xy*vec2(.16,.30)*(1.-eau*.6); ur+=(b3.rb-.5)*.010*eau;
        float etal=mix(.006,.17,smoothstep(.05,.34,rug)), nl=mix(.0,3.6,smoothstep(.05,.34,rug)); vec3 R=vec3(0.); float tw=0.; float ji=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*.6-.3;
        for(int i=0;i<7;i++){float t=(float(i)-3.+ji*.9)/3.; float p=exp(-t*t*1.7); vec2 o=vec2(t*etal*.045,t*etal); R+=min(mir(ur+o,nl),vec3(40.))*p; tw+=p;}
        R/=tw; float vis=uOk*smoothstep(.9,.15,abs(vP.y-uPY)); vec3 ci=L*.10+uB.rgb+vec3(.004,.006,.010); R=mix(ci,R,vis);
        float occ=mix(om,1.,.14); col+=R*F*mix(mix(.52,1.45,poli),.92,eau)*uR.y*refl*occ;
         // le trou : disque noir, paroi éclairée, anneau lumineux
        if(abs(uTr.y-vP.y)<1.2){ vec2 dT=w-uTr.xz; float rT=length(dT)/uTr.w; if(rT<9.){ float aa=fwidth(rT)+.01; float dans=1.-smoothstep(1.-aa,1.,rT); vec3 vd=normalize(vP-cameraPosition); vec2 fd=dT/uTr.w+vd.xz/max(-vd.y,.12)*1.1; float paroi=smoothstep(1.0,1.7,length(fd));
          col=mix(col,mix(vec3(.004),uTc*.07+vec3(.015),paroi*.8),dans); float an=smoothstep(1.-aa,1.,rT)*(1.-smoothstep(1.13,1.13+aa,rT)); col=mix(col,vec3(1.6,1.6,1.5),an*.9); float on=fract(uT*.45); col+=uTc*(1.-dans)*(.55*exp(-(rT-1.)*1.1)+.5*(1.-on)*smoothstep(.35+aa,.0,abs(rT-1.-on*5.))); } }
        float br=exp(-uB.a*uB.a*vZ*vZ); gl_FragColor=vec4(mix(uB.rgb,col,br),1.);
      }`});
}
// ruban de route (hors secteur) : lumière des lampadaires calculée une fois au chargement
export const LAMPES=[];      // {p:Vector3, c:[r,v,b]·intensité} : sert à éclairer karts, route et décor
function lumiereEn(x,y,z,nx,ny,nz){
  let r=0,g=0,b=0; for(const l of LAMPES){ const dx=l.p.x-x,dy=l.p.y-y,dz=l.p.z-z,d2=dx*dx+dy*dy+dz*dz; if(d2>900) continue; const c=Math.max(0,(dx*nx+dy*ny+dz*nz))/Math.sqrt(d2); if(c<=0) continue; const k=c/(Math.PI*(d2+.6)); r+=l.c.x*k;g+=l.c.y*k;b+=l.c.z*k; }
  return [r+.0045,g+.0070,b+.0135];
}

// ---------------------------------------------------------------- points lumineux et projections (dessinés en un seul appel chacun)
export function nuee(max,additif){
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  const p=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4), c=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); g.setAttribute("iP",p);g.setAttribute("iC",c); g.instanceCount=0;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additif?THREE.CustomBlending:THREE.NormalBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uB:uBrume,uH:uHaut},
    vertexShader:`attribute vec4 iP;attribute vec4 iC;varying vec2 u;varying vec4 c;uniform vec4 uB;uniform float uH;void main(){u=position.xy;vec4 v=viewMatrix*vec4(iP.xyz,1.);float z=max(-v.z,.01);float r=iP.w,mn=1.05*z/(uH*projectionMatrix[1][1]*.5);float R=max(r,mn);c=iC;c.rgb*=${additif?"(r*r)/(R*R)*exp(-uB.a*uB.a*z*z)":"1."};${additif?"":"c.a*=smoothstep(2.6,7.5,z);"}v.xy+=position.xy*R;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 u;varying vec4 c;void main(){float d=dot(u,u);if(d>1.)discard;float k=1.-d;${additif?"float g=c.a>.5?exp(-d*7.)*k:smoothstep(0.,.7,k);gl_FragColor=vec4(c.rgb*g,1.);":"gl_FragColor=vec4(c.rgb,c.a*k*k);"}}`});
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.renderOrder=additif?20:19; o.layers.enable(C_REFLET); scene.add(o); return {o,g,p,c,max};
}
const uHaut={value:450};

// ---------------------------------------------------------------- chargement
export const NUIT={t:{},ok:false,secteur:false,S0:0,S1:0};

{ const T={bruit:0,ciel:1,pierre_c:1,pierre_n:0,taille_c:1,taille_n:0,platre_c:1,platre_n:0,beton_c:1,beton_n:0,toit_c:1,toit_n:0,ecorce_c:1,ecorce_n:0,bois_c:1,bois_n:0,planche_c:1,planche_n:0,dalle_c:1,dalle_n:0,gazon_c:1,gazon_n:0,gravier_c:1,gravier_n:0,marbre_c:1,atlas_c:1,atlas_e:1,[FICHE.sol]:0};
  let fait=0; const tot=Object.keys(T).length+2, pas=()=>{fait++;const e=document.getElementById("_pc");if(e)e.textContent=Math.round(100*fait/tot)+" %";};
  await Promise.all([...Object.entries(T).map(async([n,s])=>{NUIT.t[n]=await tex(n+".webp",!!s,!["atlas_c","atlas_e",FICHE.sol,"amb_c","amb_p","amb_e","amb_n","veh_c","veh_p","veh_e","veh_n"].includes(n),/^(dalle|gazon|gravier|marbre|planche)/.test(n)?12:6);pas();}),lireBin(MOBILE&&REGLAGES.mobile.decorSimplifie&&(!window.__RES||window.__RES[FICHE.decor+"_mobile.bin"]||(PAQUET&&!window.__RES[FICHE.decor+".bin"]))?FICHE.decor+"_mobile.bin":FICHE.decor+".bin").then(b=>{NUIT.sec=b;pas();}),lireBin("objets.bin").then(b=>{NUIT.obj=b;pas();})]);
  // tableaux : pour les remplacer, déposer une image du même nom dans le dossier « tableaux » (cadrage automatique)
  const D=NUIT.sec.h.info.tableaux, c=document.createElement("canvas"); c.width=c.height=MOBILE?1024:2048; const x=c.getContext("2d"); x.scale(c.width/2048,c.width/2048); x.fillStyle="#1a1510"; x.fillRect(0,0,2048,2048);
  await Promise.all(Object.entries(D).map(async([n,[X,Y,W,H]])=>{ try{ const im=(await _TL.loadAsync(res(n+".jpg"))).image, r=Math.max(W/im.width,H/im.height), w=W/r,h=H/r; x.drawImage(im,(im.width-w)/2,(im.height-h)/2,w,h,X,Y,W,H); }catch(e){ console.warn("tableau absent : "+n); } }));
  const tb=new THREE.CanvasTexture(c); tb.colorSpace=THREE.SRGBColorSpace; tb.anisotropy=8; NUIT.t.tableaux=tb;
  NUIT.t.sol_lum=NUIT.t[FICHE.sol]; NUIT.t.ciel.generateMipmaps=true; NUIT.ok=true; NUIT.t.sol_lum.wrapS=NUIT.t.sol_lum.wrapT=THREE.ClampToEdgeWrapping;
}
// ---------------------------------------------------------------- repères de la faculté : pixels du plan 3D <-> unités du jeu
export const FI=NUIT.sec.h.info, H1=FI.H1*K;
export const pxDe=x=>x/K/FI.U+FI.OX, pyDe=z=>z/K/FI.U+FI.OZ, xDe=p=>(p-FI.OX)*FI.U*K, zDe=p=>(p-FI.OZ)*FI.U*K;

// carte des bords de chaque circuit (dessin des allées sur le sol)
const CHAMPS={}; for(const L of LETTRES){ const N=FI.circuits.find(c=>c.id===L).nappes.map(n=>({...n,c:new Uint8Array(NUIT.sec.b,NUIT.sec.o+n.p,n.w*n.h*2)}));
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const n of N){x0=Math.min(x0,n.o[0]);y0=Math.min(y0,n.o[1]);x1=Math.max(x1,n.o[0]+n.w*2);y1=Math.max(y1,n.o[1]+n.h*2);} const w=(x1-x0)>>1,h=(y1-y0)>>1,C=new Uint8Array(w*h*2); for(let i=0;i<w*h;i++) C[i*2+1]=255;
  for(const n of N){ const a=(n.o[0]-x0)>>1,b=(n.o[1]-y0)>>1; for(let j=0;j<n.h;j++) for(let i=0;i<n.w;i++){ const s=(j*n.w+i)*2,d=((j+b)*w+i+a)*2; if(n.c[s]>C[d]) C[d]=n.c[s]; if(n.c[s+1]<C[d+1]) C[d+1]=n.c[s+1]; } }
  const t=new THREE.DataTexture(C,w,h,THREE.RGFormat,THREE.UnsignedByteType); t.minFilter=t.magFilter=THREE.LinearFilter; t.needsUpdate=true; CHAMPS[L]={t,g:[x0,y0,w*2,h*2]}; }
export function choisirLieu(L){ LIEU.lettre=L; uChamp.value=CHAMPS[L].t; uCHG.value.set(...CHAMPS[L].g); }
choisirLieu(LETTRE);

creerCiel();
const MONDE=new THREE.Group(); MONDE.scale.setScalar(K); scene.add(MONDE); const ZN=[...new Set(FI.zones.map(n=>n.split("@")[0]))];      // « zone@AC » : décor présent seulement sur les circuits A et C
const MC={}; { const t=NUIT.t; Object.assign(MC,{
  taille:matCuite({c:t.taille_c,n:t.taille_n,r:.95,gain:1.53,relief:.8,env:.55}),
  platre:matCuite({c:t.platre_c,n:t.platre_n,r:.80,gain:1.95,relief:.5,env:.55}), pierre:matCuite({c:t.pierre_c,n:t.pierre_n,r:.92,gain:1.55,relief:.7,env:.6}), beton:matCuite({c:t.beton_c,n:t.beton_n,r:.6,gain:.85}),
  marbre:matCuite({r:.20,env:1}), dore:matCuite({r:.26,m:1,env:2.2}), metal:matCuite({r:.36,m:.25}), plast:matCuite({r:.32}), tissu:matCuite({r:.95,env:.3}), terre:matCuite({r:.9,env:.4}), feuille:matCuite({r:.55,double:true,env:.6}), ecorce:matCuite({c:t.ecorce_c,n:t.ecorce_n,r:.7,gain:.75}),
  bois:matCuite({c:t.bois_c,n:t.bois_n,r:.42,gain:2.3}), planche:matCuite({c:t.planche_c,n:t.planche_n,r:.62,gain:2.2}), toit:matCuite({c:t.toit_c,n:t.toit_n,r:.42,gain:1.5}), zinc:matCuite({r:.38,m:.5,gain:.9}),
  vitre:matCuite({c:t.atlas_c,e:t.atlas_e,r:.10,eclat:2.4,env:1.1}), enseigne:matCuite({c:t.atlas_c,e:t.atlas_e,r:.28,eclat:3.2}), livre:matCuite({c:t.atlas_c,r:.62,gain:1.15,env:.5}), tableau:matCuite({c:t.tableaux,r:.38,env:.8}), neon:matNeon, verre:matVerre(.10), verriere:matVerre(.26)}); }
function matVerre(a){ return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uB:uBrume},vertexShader:`attribute vec4 aT;attribute vec4 aL;varying vec3 l,n,v;void main(){l=aL.rgb*aL.rgb*${LMAX.toFixed(1)}*aT.rgb*aT.rgb;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`varying vec3 l,n,v;uniform vec4 uB;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),4.);float a=${a.toFixed(2)}+f*.45;vec3 c=l*${(a*1.1).toFixed(2)}+f*vec3(.030,.038,.055);float z=length(v),b=exp(-uB.a*uB.a*z*z);gl_FragColor=vec4(mix(uB.rgb*a,c,b),a);}`}); }
// ce que l'on peut voir depuis chaque zone (les autres ne sont pas dessinées)
const VUES={hall:"hall gromaire perron jardin arcN arcS cour loin bussy",gromaire:"hall gromaire perron jardin arcN cour resto",perron:"hall gromaire perron jardin terrO terrE resto",jardin:"gromaire perron jardin terrO terrE resto",terrO:"perron jardin terrO terrE hallN resto",terrE:"perron jardin terrO terrE hallN galerie entree resto",hallN:"terrO terrE hallN galerie entree arcN loin",galerie:"terrE hallN galerie entree arcN cour loin esc escH bussy",entree:"hallN galerie entree arcN arcS cour loin esc escH bussy",arcN:"hall gromaire galerie entree arcN arcS cour loin esc escH",arcS:"hall gromaire entree arcN arcS cour loin esc",cour:"entree arcN arcS cour loin hall bussy",bussy:"bussy cour loin entree arcN",resto:"resto gromaire terrE terrO perron",esc:"esc escH galerie entree arcN biblio",escH:"escH esc biblio",biblio:"biblio escH cour arcS arcN loin bussy"};
// circuits D, E et F : zones propres à chaque décor
if(PAQUET){ for(const k in VUES) delete VUES[k]; Object.assign(VUES,{
  D:{terrO:"terrO terrE jardin serres plantes perron",terrE:"terrO terrE jardin serres plantes perron",jardin:"terrO terrE jardin serres plantes perron",serres:"serres plantes jardin terrO perron"},
  E:{gromaire:"gromaire hall amN amS hautN hautS",amN:"amN hautN gromaire amS",amS:"amS hautS gromaire amN",hautN:"hautN hautS amN gromaire",hautS:"hautN hautS amS gromaire"},
  F:{rue:"rue rampe",rampe:"rue rampe gal",gal:"gal rampe park",park:"park gal"}}[LETTRE]); }
// intérieur des serres (pixels du plan) : passages vitrés compris
const DANS_SERRE=(p,q)=>(p>1674&&p<1936&&q>1392&&q<1532)||(p>1674&&p<1911&&q>1161&&q<1359)||(p>1563&&p<=1674&&q>1131&&q<1531)||(p>1332&&p<=1563&&q>1176&&q<1359)||(p>1302&&p<=1563&&q>1359&&q<1532);
function zonePaquet(p,q,h){
  if(LETTRE==="D") return q>1085?(DANS_SERRE(p,q)?"serres":"jardin"):p<2560?"terrO":"terrE";
  if(LETTRE==="E") return h>2.9&&p<2950?(q<1570?"hautN":"hautS"):q<1430?"amN":q>1710?"amS":"gromaire";
  return h<FI.H1-4.8?"park":p>2520?"gal":q>1470?"rue":"rampe"; }
const VUE_IDX=Object.fromEntries(Object.entries(VUES).map(([k,v])=>[k,new Set(v.split(" ").map(z=>ZN.indexOf(z)))]));
function zoneDe(x,z,y=0){ const p=pxDe(x),q=pyDe(z),h=y/K; if(PAQUET) return zonePaquet(p,q,h); if(h>13.4&&q<905) return p<4198?"escH":"biblio"; if(q<806&&p>3994&&p<4196) return h<3.2?"esc":"escH"; if(p>4720&&q>=902&&q<1424&&h<4) return "bussy"; if(p>=2565&&p<=2815&&q>943&&q<1484) return "resto"; if(p>4213&&q>=903) return "cour"; if(p>=4094) return q<900?"entree":q<1580?"arcN":"arcS"; if(q>1425&&p>2584) return p<3340?"gromaire":"hall"; if(q>1425&&p>2436) return "perron"; if(q>1085) return "jardin"; if(p>=3538) return "galerie"; if(p>=3344) return "hallN"; if(q>940) return "jardin"; return p<2560?"terrO":"terrE"; }
const DECOR=[], SOLS=[]; const REFLETES=new Set(["platre","taille","pierre","beton","bois","marbre","dore","vitre","enseigne","tableau","neon","tissu","planche","verriere","plast"]);
for(const m of NUIT.sec.h.m){ const [zb,zc]=FI.zones[m.zone].split("@"); if(zc&&![...LETTRES].some(l=>zc.includes(l))) continue; const o=mailleDe(NUIT.sec,m,MC[m.mat]); if(REFLETES.has(m.mat)) o.layers.enable(C_REFLET); if(m.mat==="verre") o.renderOrder=9; if(m.mat==="verriere") o.renderOrder=6; o.userData.nuit=1; MONDE.add(o); DECOR.push({o,z:ZN.indexOf(zb),zc}); }
// sols : une dalle par rectangle du plan, lumière lue dans la carte cuite
{ const G={}, [LW,LH]=FI.LM;
  for(const [t,x0,y0,x1,y1,h0,h1,axe,u0,v0,u1,v1] of FI.sols){ const haut=Math.max(h0,h1)>1&&!PAQUET?1:0, g=G[t+haut]||(G[t+haut]={t,haut,P:[],N:[],L:[],I:[]}), nx=Math.max(1,Math.round((x1-x0)/260)),ny=Math.max(1,Math.round((y1-y0)/260)),b=g.P.length/3, dh=h1-h0, ln=axe==="x"?(x1-x0)*FI.U:(y1-y0)*FI.U, n=axe==="x"?[-dh/ln,1,0]:[0,1,dh/ln], l=Math.hypot(...n);
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){ const x=x0+(x1-x0)*i/nx,y=y0+(y1-y0)*j/ny, f=axe==="x"?i/nx:1-j/ny; g.P.push(xDe(x),(h0+dh*f)*K+.02,zDe(y)); g.N.push(n[0]/l,n[1]/l,n[2]/l); g.L.push((u0+(u1-u0)*i/nx)/LW,1-(v0+(v1-v0)*j/ny)/LH); }
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){ const a=b+j*(nx+1)+i; g.I.push(a,a+nx+2,a+1,a,a+nx+1,a+nx+2); } }
  for(const g of Object.values(G)){ const q=new THREE.BufferGeometry(); q.setAttribute("position",new THREE.Float32BufferAttribute(g.P,3));q.setAttribute("normal",new THREE.Float32BufferAttribute(g.N,3));q.setAttribute("aLm",new THREE.Float32BufferAttribute(g.L,2)); q.setIndex(g.I); const o=new THREE.Mesh(q,matSol(g.t)); o.frustumCulled=false; scene.add(o); SOLS.push({o,haut:g.haut}); } }
// herbe : touffes en relief au bord de la piste
{ const h=NUIT.sec.h.herbe, a=new Float32Array(NUIT.sec.b,NUIT.sec.o+h.o,h.n*4), P=[],T=[],I=[]; for(let i=0;i<7;i++){ const an=i*2.4+.3,r=.05+.05*((i*37)%10)/10,x=Math.cos(an)*r,z=Math.sin(an)*r,t=an+1.2,w=.008,H=.075+.075*((i*53)%10)/10,ox=Math.cos(an)*H*.35,oz=Math.sin(an)*H*.35,b=P.length/3; P.push(x-Math.cos(t)*w,0,z-Math.sin(t)*w,x+Math.cos(t)*w,0,z+Math.sin(t)*w,x+ox*.35-Math.cos(t)*w*.7,H*.6,z+oz*.35-Math.sin(t)*w*.7,x+ox*.35+Math.cos(t)*w*.7,H*.6,z+oz*.35+Math.sin(t)*w*.7,x+ox,H,z+oz); T.push(0,0,.6,.6,1); I.push(b,b+1,b+3,b,b+3,b+2,b+2,b+3,b+4); }
  const F=FI.F, m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{tL:{value:NUIT.t.sol_lum},uB:uBrume,uT:uTemps,uF:{value:new THREE.Vector4(F[0],F[1],1/(F[2]-F[0]),FI.LM[2]/FI.LM[1]/(F[3]-F[1]))},uM:{value:new THREE.Vector3(1/FI.U,FI.OX,FI.OZ)},uK:{value:K}},
    vertexShader:"attribute vec4 iP;attribute float t;varying vec3 c;varying float z;uniform sampler2D tL;uniform vec4 uB,uF;uniform vec3 uM;uniform float uT,uK;void main(){float a=iP.w*6.283,s=.75+fract(iP.w*17.3)*.75;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 p=position*s;p.xz=r*p.xz;p.xz+=vec2(sin(uT*1.3+iP.x*2.),cos(uT*1.1+iP.z*2.))*.012*t*t;vec2 px=iP.xz*uM.x+uM.yz;vec3 q=texture2D(tL,vec2((px.x-uF.x)*uF.z,1.-(px.y-uF.y)*uF.w)).rgb;vec3 l=q*q*4.;c=mix(vec3(.016,.028,.008),mix(vec3(.075,.14,.03),vec3(.13,.15,.05),fract(iP.w*7.7)),t)*l*(.35+.9*t);vec4 v=viewMatrix*vec4((iP.xyz+p)*uK,1.);z=-v.z;gl_Position=projectionMatrix*v;}",
    fragmentShader:"varying vec3 c;varying float z;uniform vec4 uB;void main(){float f=exp(-uB.a*uB.a*z*z);gl_FragColor=vec4(mix(uB.rgb,c,f),1.);}"});
  for(const [d,n] of h.lots){ const g=new THREE.InstancedBufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("t",new THREE.Float32BufferAttribute(T,1));g.setIndex(I);g.setAttribute("iP",new THREE.InstancedBufferAttribute(a.slice(d*4,(d+n)*4),4));g.instanceCount=MOBILE?Math.round(n*REGLAGES.mobile.herbe):n; let cx=0,cz=0,cy=0; for(let i=d;i<d+n;i++){cx+=a[i*4]/n;cy+=a[i*4+1]/n;cz+=a[i*4+2]/n;} let R=0; for(let i=d;i<d+n;i++)R=Math.max(R,Math.hypot(a[i*4]-cx,a[i*4+2]-cz)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(cx*K,cy*K,cz*K),(R+.5)*K); const o=new THREE.Mesh(g,m); scene.add(o); DECOR.push({o,z:ZN.indexOf(PAQUET?zoneDe(cx*K,cz*K,cy*K):cy<-1?"jardin":cx<(2560-FI.OX)*FI.U?"terrO":"terrE"),herbe:new THREE.Vector3(cx*K,cy*K,cz*K),r:R*K}); } }
// lampes : éclairent les véhicules et l'eau projetée
for(const l of FI.lum){ if(l.t!=="point"&&l.t!=="spot") continue; const k=l.w/(4*Math.PI)*K*K*(l.t==="spot"?.8:1); LAMPES.push({p:new THREE.Vector3(...l.p).multiplyScalar(K),c:new THREE.Vector3(...l.c).multiplyScalar(k),t:l.t}); }
// ampoules et halos : celles du grand escalier et de la bibliothèque forment un groupe à part, caché quand on est ailleurs
const AMP_HAUT=(()=>{ const h=NUIT.sec.h.amp,a=new Float32Array(NUIT.sec.b,NUIT.sec.o+h.o,h.n*4), L=[[],[]], etage=(x,y,z)=>{const p=x/FI.U+FI.OX,q=z/FI.U+FI.OZ; return PAQUET?0:y>6||(p>3996&&p<4192&&q>582&&q<806)?1:0;};
  for(let i=0;i<h.n;i++){ const [x,y,z,w]=a.subarray(i*4,i*4+4), v=(.7+.6*((i*7919)%97)/97)*w; L[etage(x,y,z)].push([[x*K,y*K,z*K,.022*K],[8*v,4.2*v,1.6*v,0]]); }
  for(const l of FI.lum) if(l.t==="point"&&l.r>=.14&&l.r<=.22) L[etage(...l.p)].push([[l.p[0]*K,l.p[1]*K,l.p[2]*K,.75*K],[l.c[0]*.20,l.c[1]*.20,l.c[2]*.20,1]]);
  return L.map(T=>{ const n=nuee(T.length,true); T.forEach(([p,c],i)=>{n.p.array.set(p,i*4);n.c.array.set(c,i*4);}); n.g.instanceCount=T.length; return n; })[1].o; })();

const LUEUR_PARKING=20;
export function eclairerObjet(U,x,y,z,fx=0,fz=0){ const l=eclairerObjet0(U,x,y,z); if(LETTRE==="F"&&y<(FI.H1-5)*K){ U.uL.value[2].set(x-fx*6.5,y+4.5,z-fz*6.5); U.uLC.value[2].set(LUEUR_PARKING*.85,LUEUR_PARKING*.95,LUEUR_PARKING*1.2); } return l; }
function eclairerObjet0(U,x,y,z){                                       // les 3 lampadaires qui comptent le plus
  const B=[null,null,null],S=[0,0,0]; for(const l of LAMPES){const d=(l.p.x-x)**2+(l.p.y-y)**2+(l.p.z-z)**2; if(d>2600) continue; const s=(l.c.x+l.c.y+l.c.z)/(d+4); if(s>S[0]){S[2]=S[1];B[2]=B[1];S[1]=S[0];B[1]=B[0];S[0]=s;B[0]=l;}else if(s>S[1]){S[2]=S[1];B[2]=B[1];S[1]=s;B[1]=l;}else if(s>S[2]){S[2]=s;B[2]=l;}}
  for(let i=0;i<3;i++){ if(B[i]){U.uL.value[i].copy(B[i].p);U.uLC.value[i].copy(B[i].c).multiplyScalar(i===2?Math.max(0,1-S[2]*0):1);} else U.uLC.value[i].set(0,0,0); } return B[0]; }

const HF=THREE.HalfFloatType, _fsC=new THREE.OrthographicCamera(-1,1,1,-1,0,1), _fsS=new THREE.Scene(), _fsG=new THREE.BufferGeometry(); _fsG.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)); const _fsM=new THREE.Mesh(_fsG); _fsM.frustumCulled=false; _fsS.add(_fsM);
const VS="varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", plein=(fs,un,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,...o});
const mBas=plein(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;vec3 s(vec2 o){vec3 c=textureLod(t,u+o*p,0.).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=min(c,vec3(60.));return k>.5?c/(1.+max(c.r,max(c.g,c.b))):c;}
  void main(){vec3 a=s(vec2(0.))*.125+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125;if(k>.5)a/=max(1.-max(a.r,max(a.g,a.b)),.02);gl_FragColor=vec4(a,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},k:{value:0}});
const mHaut=plein(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 a=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;a+=textureLod(t,u+vec2(x,y)*p,0.).rgb*w;}gl_FragColor=vec4(a*k,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const mFin=plein(`varying vec2 u;uniform sampler2D t,h;uniform vec4 a,b;uniform float g,uT,fd;uniform vec2 p;uniform vec4 bu;
  float hB(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*45758.5453);}
  // gouttes : grille de cellules, une goutte au hasard dans chacune, certaines glissent ; rend le décalage de l'image, et la netteté sous la goutte
  vec3 gouttes(vec2 u,float k){ vec3 o=vec3(0.); for(int j=0;j<3;j++){ float n=j==0?7.:j==1?13.:24.; vec2 q=vec2(u.x*bu.z,u.y)*n; float gl=j==0?1.:0.; q.y+=gl*uT*(.10+.25*hB(vec2(floor(q.x),3.))); vec2 c=floor(q); float r=hB(c+float(j)*17.); if(r>k*(j==2?.55:.42)) continue; vec2 e=q-c-vec2(.3+.4*hB(c+5.1),.3+.4*hB(c+9.7)); e.y*=gl>0.?.72:.9; float ra=.10+.17*hB(c+2.3),d=length(e)/ra; if(d<1.){float m=smoothstep(1.,.72,d); o=vec3(-e/ra*.055*m,max(o.z,m));} } return o; }
  vec3 agx(vec3 c){const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859),B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
    const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
    c=A*(R*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;return c;}
  vec3 agxFin(vec3 c){const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);c=B*c;c=pow(max(c,vec3(0.)),vec3(2.2));return clamp(Q*c,0.,1.);}
  void main(){ vec2 q=u-.5; float r2=dot(q,q); vec3 c; float f=b.w*smoothstep(.02,.32,r2);
    if(f>.001){c=vec3(0.);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<7;i++){float k=1.-f*.060*(float(i)+n)/7.;vec2 z=(u-vec2(.5,.46))*k+vec2(.5,.46);float ca=f*.0011;c+=vec3(texture2D(t,z*(1.)+q*ca).r,texture2D(t,z).g,texture2D(t,z-q*ca).b);}c/=7.;}
    else {c=texture2D(t,u).rgb; if(b.z>0.){vec3 m=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25; vec3 lo=min(c,m)*.7,hi=max(c,m)*1.3; c=clamp(c+(c-m)*b.z,lo,hi);}}
    if(bu.x>.004||bu.y>.004){ vec3 go=gouttes(u,bu.y); float v=bu.x*(.42+.9*smoothstep(.02,.45,r2))*(1.-go.z); vec3 fl=textureLod(h,u,0.).rgb*.26; c=mix(c,fl+vec3(.010,.014,.012),clamp(v,0.,.80)); if(go.z>0.){ vec3 q2=texture2D(t,clamp(u+go.xy,.002,.998)).rgb; c=mix(c,q2*1.08+vec3(.02)*smoothstep(.02,.05,go.y),go.z); } } vec3 hl=texture2D(h,u).rgb; c=mix(c,hl,a.y); c*=a.x; c*=1.-a.w*smoothstep(.10,.62,r2)*1.15;
    vec3 x=agx(c); x=clamp((x-.5)*a.z+.5,0.,1.); float l=dot(x,vec3(.2126,.7152,.0722)); x=l+(x-l)*b.x; x+=mix(vec3(-.010,.000,.014),vec3(.012,.003,-.010),smoothstep(.1,.75,l)); x=agxFin(x);
    x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x)); float gr=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; x+=gr*(b.y*(1.-l*.6)+.004); gl_FragColor=vec4(x*fd,1.); }`,
  {t:{value:null},h:{value:null},a:{value:new THREE.Vector4()},b:{value:new THREE.Vector4()},g:{value:0},uT:uTemps,fd:{value:1},p:{value:new THREE.Vector2()},bu:{value:new THREE.Vector4()}});
function passe(m,cible){ _fsM.material=m; renderer.setRenderTarget(cible); renderer.render(_fsS,_fsC); }
let RT=null, _cle="";
export function cibles(w,h){ const N=NIVEAUX[niveau]; w=Math.max(64,Math.round(w*N.def));h=Math.max(64,Math.round(h*N.def)); const k=w+"x"+h+"_"+niveau; if(k===_cle) return; _cle=k; if(RT) [RT.m,RT.r,...RT.b].forEach(t=>t.dispose());
  const m=new THREE.WebGLRenderTarget(w,h,{type:HF,samples:N.aa,generateMipmaps:false}), rw=Math.max(32,Math.round(w*N.ref)),rh=Math.max(32,Math.round(h*N.ref)); const r=new THREE.WebGLRenderTarget(rw,rh,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}); const b=[]; let x=w,y=h; for(let i=0;i<N.halo;i++){x=Math.max(4,x>>1);y=Math.max(4,y>>1);b.push(new THREE.WebGLRenderTarget(x,y,{type:HF,depthBuffer:false}));} RT={m,r,b,w,h}; uMiroir.t.value=r.texture; uMiroir.px.value.set(1/rw,1/rh); }
const _v=new THREE.Vector3(),_w=new THREE.Vector3(); const camMir=new THREE.PerspectiveCamera(); camMir.layers.set(C_REFLET); const _pl=new THREE.Plane(), _haut=new THREE.Vector3(0,1,0);
export function vue(cam,x,y,w,h,flou,yPlan,fondu=1){
  cam.aspect=w/h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); uHaut.value=RT.h; const cp=cam.position, zc=zoneDe(cp.x,cp.z,cp.y), VI=VUE_IDX[zc], etage=zc==="escH"||zc==="biblio"; for(const d of DECOR) d.o.visible=VI.has(d.z)&&(!d.zc||d.zc.includes(LIEU.lettre))&&(!d.herbe||d.herbe.distanceTo(cp)<d.r+26*K/3.3); for(const s of SOLS) s.o.visible=PAQUET||(s.haut?etage||zc==="esc":zc!=="escH"); AMP_HAUT.visible=etage||zc==="esc"||zc==="entree"||zc==="galerie"; scene.environment=sondeProche(cp.x,cp.y,cp.z);
  const PL=yPlan+.02, ok=NIVEAUX[niveau].ref>0&&cp.y>PL+.05; uMiroir.ok.value=ok?1:0; uMiroir.y.value=PL;
  if(ok){ cam.getWorldDirection(_v); _w.set(0,1,0).applyQuaternion(cam.quaternion); camMir.position.set(cp.x,2*PL-cp.y,cp.z); camMir.up.set(-_w.x,_w.y,-_w.z); camMir.lookAt(cp.x+_v.x,2*PL-cp.y-_v.y,cp.z+_v.z); camMir.projectionMatrix.copy(cam.projectionMatrix); camMir.updateMatrixWorld(); camMir.matrixWorldInverse.copy(camMir.matrixWorld).invert(); uMiroir.M.value.multiplyMatrices(camMir.projectionMatrix,camMir.matrixWorldInverse);
    _pl.set(_haut,-(PL-.06)).applyMatrix4(camMir.matrixWorldInverse); const e=camMir.projectionMatrix.elements, qx=(Math.sign(_pl.normal.x)+e[8])/e[0], qy=(Math.sign(_pl.normal.y)+e[9])/e[5], qw=(1+e[10])/e[14], k=2/(_pl.normal.x*qx+_pl.normal.y*qy-_pl.normal.z+_pl.constant*qw); e[2]=_pl.normal.x*k;e[6]=_pl.normal.y*k;e[10]=_pl.normal.z*k+1;e[14]=_pl.constant*k; camMir.projectionMatrixInverse.copy(camMir.projectionMatrix).invert();
    uHaut.value=RT.r.height; renderer.setRenderTarget(RT.r); renderer.render(scene,camMir); uHaut.value=RT.h; }
  renderer.setRenderTarget(RT.m); renderer.render(scene,cam);
  let s=RT.m; RT.b.forEach((b,i)=>{mBas.uniforms.t.value=s.texture;mBas.uniforms.p.value.set(1/s.width,1/s.height);mBas.uniforms.k.value=i?0:1;passe(mBas,b);s=b;}); renderer.autoClear=false; for(let i=RT.b.length-1;i>0;i--){mHaut.uniforms.t.value=RT.b[i].texture;mHaut.uniforms.p.value.set(1/RT.b[i].width,1/RT.b[i].height);mHaut.uniforms.k.value=.85;passe(mHaut,RT.b[i-1]);} renderer.autoClear=true;
  { // dans les serres : bouffée de buée en entrant, puis voile léger et gouttes ; dehors tout sèche en quelques secondes
    const t=uTemps.value, dt=Math.min(.1,Math.max(0,t-(cam._bt??t))); cam._bt=t; const s=LETTRE==="D"&&zc==="serres"; if(s&&!cam._bs) cam._bv=1; cam._bs=s; cam._bv=Math.max(0,(cam._bv||0)-dt*.45); const v=(s?.15+.65*cam._bv:0)*REGLAGES.buee, g=(s?1:0)*REGLAGES.gouttes;
    cam._b0=(cam._b0||0)+(v-(cam._b0||0))*Math.min(1,dt*(s?5:.9)); cam._b1=(cam._b1||0)+(g-(cam._b1||0))*Math.min(1,dt*(s?1.2:.35)); mFin.uniforms.bu.value.set(cam._b0,cam._b1,w/h,0); }
  const U=mFin.uniforms,R=REGLAGES; U.t.value=RT.m.texture;U.h.value=RT.b[0].texture;U.a.value.set(R.exposition,R.halo*.30,R.contraste,R.vignettage);U.b.value.set(R.saturation,R.grain,NIVEAUX[niveau].def<1?.55:.22,flou*R.flouVitesse);U.fd.value=fondu;U.p.value.set(1/RT.w,1/RT.h);
  renderer.setRenderTarget(null); renderer.setViewport(x,y,w,h); renderer.setScissor(x,y,w,h); renderer.setScissorTest(true); passe(mFin,null); renderer.setScissorTest(false);
}
// environnement reflété par les carrosseries et les vitrines : photographié dans la scène elle-même
const MOBILES=[]; export const mobile=o=>{ MOBILES.push(o); return o; };      // objets à cacher pendant les photos d'environnement
function photographier(x,y,z){ const rt=new THREE.WebGLCubeRenderTarget(256,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}), c=new THREE.CubeCamera(.3,900,rt), v=MOBILES.map(k=>k.visible); MOBILES.forEach(k=>k.visible=false); uMiroir.ok.value=0; c.position.set(x,y,z); scene.add(c); c.update(renderer,scene); scene.remove(c); MOBILES.forEach((k,i)=>k.visible=v[i]); const g=new THREE.PMREMGenerator(renderer), r=g.fromCubemap(rt.texture); rt.dispose(); g.dispose(); return r; }
const SONDES=[];
// reflets des objets : quelques photos prises le long du trou, remplacées à chaque trou. P : points [x,y,z] en unités du moteur
export function installerSondes(P){ for(const s of SONDES) s.r.dispose(); SONDES.length=0; scene.environment=null; for(const s of SOLS) s.o.visible=true; for(const [x,y,z] of P){ const VI=VUE_IDX[zoneDe(x,z,y)]; DECOR.forEach(d=>d.o.visible=VI.has(d.z)&&(!d.zc||d.zc.includes(LIEU.lettre))); const r=photographier(x,y,z); SONDES.push({x,y,z,r,e:r.texture}); } scene.environment=SONDES[0].e; }
function sondeProche(x,y,z){ let b=SONDES[0],d=1e9; for(const s of SONDES){const q=(s.x-x)**2+(s.z-z)**2+((s.y-y)*2)**2;if(q<d){d=q;b=s;}} return b?b.e:null; }


const _qa={t:[],der:0,mauvais:9,quand:0};
export function adapterQualite(now){ if(REGLAGES.qualite!=="auto"||document.hidden){_qa.t.length=0;return;} const T=_qa.t; if(T.length&&now-T[T.length-1]>250) T.length=0; T.push(now); if(T.length>50) T.shift(); if(T.length<50||now-_qa.der<1500) return; const dt=(now-T[0])/49, vise=1000/REGLAGES.imagesParSeconde; let n=niveau; if(dt>vise*1.22&&n>0){n--;_qa.mauvais=niveau;_qa.quand=now;} else if(dt<vise*1.06&&n<NIVEAUX.length-1&&(n+1<_qa.mauvais||now-_qa.quand>45000)) n++; if(n!==niveau){niveau=n;_qa.der=now;T.length=0;} }
export const etatQualite=()=>NIVEAUX[niveau].nom+" "+(RT?RT.w+"x"+RT.h:"");
