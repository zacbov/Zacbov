// =====================================================================
//  LA FACULTÉ, DE NUIT APRÈS LA PLUIE — réglages faciles à modifier
// =====================================================================
const REGLAGES={
  // Largeur réelle qu'occupe une ambulance dans le bâtiment, en mètres. Plus la valeur est petite, plus la faculté paraît grande.
  // 0.50 = conseillé (petits véhicules, courses plus longues), 0.64 = moyens, 0.80 = gros véhicules (aussi par l'adresse : ?taille=0.64)
  // Les escaliers et la bibliothèque sont prévus pour 0.50 ; au-delà de 0.60 les virages des paliers deviennent très serrés
  tailleVehicule: 0.50,
  // Nombre de tours proposés dans le menu, et choix par défaut
  toursProposes: [3,5,7], tours: 3,
  // Vitesse générale du jeu. 0.7 = tranquille, 1 = conseillé, 1.2 = rapide
  vitesse: 1.0,
  // Luminosité générale de l'image. 1.5 = sombre, 2.1 = conseillé, 3.5 = clair (utile sur un vidéoprojecteur)
  exposition: 2.1,
  // Force des halos autour des lumières. 0 = aucun, 0.09 = conseillé, 0.2 = très diffus
  halo: 0.09,
  // Quantité de flaques dehors. 0 = sol simplement humide, 0.5 = conseillé, 1 = presque inondé
  flaques: 0.5,
  // Intensité des reflets au sol, dedans et dehors. 0 = mat, 1 = conseillé, 1.6 = miroir très marqué
  reflets: 1.0,
  // Saturation des couleurs. 1 = neutre, 1.12 = conseillé, 1.4 = très coloré
  saturation: 1.12,
  // Contraste de l'image. 1 = doux, 1.08 = conseillé, 1.25 = dur
  contraste: 1.08,
  // Assombrissement des coins. 0 = aucun, 0.32 = conseillé, 0.7 = très marqué
  vignettage: 0.32,
  // Grain de pellicule. 0 = aucun, 0.022 = conseillé, 0.06 = très visible
  grain: 0.022,
  // Flou de vitesse sur les bords de l'image. 0 = aucun, 1 = conseillé, 2 = très fort
  flouVitesse: 1.0,
  // Brume de l'air. 0.001 = air pur, 0.0032 = conseillé, 0.012 = brouillard
  brume: 0.0032,
  // Couleur de la brume (rouge, vert, bleu entre 0 et 1, valeurs très sombres conseillées)
  couleurBrume: [0.017,0.021,0.034],
  // Projections d'eau derrière les roues. 0 = aucune, 1 = conseillé, 2 = abondantes
  eau: 1.0,
  // Caméra de course : distance derrière le kart (m), hauteur (m), champ de vision (degrés)
  cameraDistance: 7.4, cameraHauteur: 2.9, cameraChamp: 62,
  // Qualité : "auto" s'adapte à la carte graphique ; sinon "haute", "moyenne" ou "basse" (aussi par l'adresse : ?qualite=haute)
  qualite: "auto",
  // Images par seconde visées par la qualité automatique
  imagesParSeconde: 60
};
const _Q=new URLSearchParams(location.search);
if(_Q.get("qualite")) REGLAGES.qualite=_Q.get("qualite");
{ const t=parseFloat(_Q.get("taille")); if(t>=.35&&t<=1.1) REGLAGES.tailleVehicule=t; }
const K=2.13/REGLAGES.tailleVehicule;                 // unités du jeu par mètre réel

// ---------------------------------------------------------------- niveaux de qualité
// def : définition de l'image (1 = celle de l'écran, plafonnée) ; ref : définition des reflets ; aa : lissage des bords
const NIVEAUX=[
  {nom:"basse",      def:.62, ref:.25, aa:2, halo:4},
  {nom:"moyenne -",  def:.75, ref:.33, aa:2, halo:4},
  {nom:"moyenne",    def:.88, ref:.42, aa:2, halo:5},
  {nom:"haute",      def:1.0, ref:.50, aa:4, halo:5},
  {nom:"très haute", def:1.35,ref:.60, aa:4, halo:6}];
let niveau={basse:0,moyenne:2,haute:3}[REGLAGES.qualite]??3;

renderer.shadowMap.enabled=false; renderer.toneMapping=THREE.NoToneMapping; renderer.info.autoReset=false; renderer.autoClear=true;
renderer.setClearColor(0x000000,1);
scene.fog=new THREE.FogExp2(new THREE.Color(...REGLAGES.couleurBrume),REGLAGES.brume);
const C_REFLET=2;                                   // couche visible dans le miroir de la route
const uTemps={value:0}, uBrume={value:new THREE.Vector4(...REGLAGES.couleurBrume,REGLAGES.brume)};
const LMAX=4.0;

// ---------------------------------------------------------------- chargement des ressources
const res=n=>(window.__RES&&window.__RES[n])||((/\.jpg$/.test(n)?"tableaux/":"nuit/")+n);
async function lireBin(n){
  let b; if(window.__RES&&window.__RES[n]) b=Uint8Array.from(atob(window.__RES[n].split(",")[1]),c=>c.charCodeAt(0)).buffer;   // version en un seul fichier
  else { const r=await fetch(res(n)); if(!r.ok) throw new Error(n+" : "+r.status); b=await r.arrayBuffer(); } const u=new Uint8Array(b);
  if(u[0]===0x1f&&u[1]===0x8b) b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n0=new DataView(b).getUint32(0,true), h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n0))); return {b,h,o:4+n0};
}
const _TL=new THREE.TextureLoader();
async function tex(n,srgb,rep=true,an=8){
  const t=await _TL.loadAsync(res(n)); if(srgb) t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; t.anisotropy=an; return t;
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
function mailleDe(B,m,mat){ const o=new THREE.Mesh(geoDe(B,m),mat); o.position.set(...m.o); o.scale.setScalar(m.s); return o; }

// ---------------------------------------------------------------- matières
const GLSL_TBN=`
mat3 repere(vec3 p,vec3 n,vec2 uv){ vec3 dx=dFdx(p),dy=dFdy(p); vec2 a=dFdx(uv),b=dFdy(uv); vec3 q1=cross(dy,n),q0=cross(n,dx); vec3 T=q1*a.x+q0*b.x,B=q1*a.y+q0*b.y; float d=max(dot(T,T),dot(B,B)); float s=d==0.?0.:inversesqrt(d); return mat3(T*s,B*s,n); }
float lum3(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}`;
// matière dont la lumière a été calculée d'avance dans Blender (lumière stockée sur chaque sommet)
function matCuite(o){
  const m=new THREE.MeshStandardMaterial({roughness:o.r??.9,metalness:o.m??0,side:o.double?THREE.DoubleSide:THREE.FrontSide,envMapIntensity:o.env??1});
  const D=(o.c?"#define T_C\n":"")+(o.n?"#define T_N\n":"")+(o.e?"#define T_E\n":"")+(o.a?"#define T_A\n":"");
  if(o.a) m.alphaToCoverage=true;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{tC:{value:o.c||null},tN:{value:o.n||null},tE:{value:o.e||null},uK:{value:new THREE.Vector4(o.gain??1,o.relief??1,o.eclat??3,1)}});
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aT;attribute vec4 aL;varying vec4 vT;varying vec3 vLu;varying vec2 vU;")
      .replace("#include <begin_vertex>",`#include <begin_vertex>\nvT=vec4(aT.rgb*aT.rgb,aT.a);vLu=aL.rgb*aL.rgb*${LMAX.toFixed(1)};vU=uv;`);
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\n"+D+"uniform sampler2D tC,tN,tE;uniform vec4 uK;varying vec4 vT;varying vec3 vLu;varying vec2 vU;"+GLSL_TBN)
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
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\nvec3 vLp=max(vLu,0.);iblIrradiance=PI*vLp;irradiance=vec3(0.);radiance*=mix(.12,1.,clamp(lum3(vLp)*3.5,0.,1.));");
  };
  m.customProgramCacheKey=()=>"cuite"+D; return m;
}
// tubes lumineux, lanternes, écrans : pure lumière
const matNeon=new THREE.ShaderMaterial({uniforms:{uT:uTemps,uB:uBrume},vertexShader:`attribute vec4 aT;varying vec3 vC;varying float vZ;uniform float uT;
  void main(){vec4 w=modelMatrix*vec4(position,1.);float i=aT.a*12.;vC=aT.rgb*aT.rgb*i*i;
  vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:`varying vec3 vC;varying float vZ;uniform vec4 uB;void main(){float f=exp(-uB.a*uB.a*vZ*vZ);gl_FragColor=vec4(mix(uB.rgb,vC,f),1.);}`});
// matière unique des objets mobiles et du décor simple : couleur, rugosité, métal et lumière sont dans les sommets
function matUni(statique,o={}){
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
// carrosserie de l'ambulance : peinture vernie, habillage, feux
function matAmbulance(accent,pl="amb"){
  const m=new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.04});
  const U=m.userData.U={uL:{value:[0,1,2].map(()=>new THREE.Vector3(0,99,0))},uLC:{value:[0,1,2].map(()=>new THREE.Vector3())},uEm:{value:new THREE.Vector3(1,1,0)},uAmb:{value:1},uAcc:{value:new THREE.Color(accent)},tC:{value:NUIT.t[pl+"_c"]},tN:{value:NUIT.t[pl+"_n"]},tP:{value:NUIT.t[pl+"_p"]},tE:{value:NUIT.t[pl+"_e"]}};
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vU;varying vec3 vWp;varying float vH;").replace("#include <begin_vertex>","#include <begin_vertex>\nvU=uv;vH=position.y;vWp=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vU;varying vec3 vWp;varying float vH;uniform vec3 uL[3];uniform vec3 uLC[3];uniform vec3 uEm,uAcc;uniform float uAmb;uniform sampler2D tC,tN,tP,tE;"+GLSL_TBN)
      .replace("#include <map_fragment>","vec3 pP=texture2D(tP,vU).rgb;diffuseColor.rgb=mix(texture2D(tC,vU).rgb,uAcc,pP.r);float sal=smoothstep(.30,.02,vH);diffuseColor.rgb*=mix(.80,.30,sal);pP.g=mix(pP.g,.6,sal*.7);").replace("#include <roughnessmap_fragment>","float roughnessFactor=max(pP.g,.05);").replace("#include <metalnessmap_fragment>","float metalnessFactor=pP.b;")
      .replace("#include <normal_fragment_maps>","{vec2 q=texture2D(tN,vU).xy*2.-1.;normal=normalize(repere(-vViewPosition,normal,vU)*vec3(q*.9,1.));}")
      .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-smoothstep(.42,.54,pP.g);")
      .replace("#include <emissivemap_fragment>","{vec3 e=texture2D(tE,vU).rgb;totalEmissiveRadiance+=e.r*vec3(1.,.02,.01)*uEm.x+e.g*vec3(1.,.93,.80)*uEm.y+e.b*vec3(1.,.4,.02)*uEm.z;}")
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\nfloat occ=mix(.30,1.,smoothstep(.0,.42,vH));iblIrradiance*=uAmb*occ;radiance*=uAmb*occ;clearcoatRadiance*=uAmb*mix(.5,1.,occ);"+GLSL_LAMPES); };
  m.customProgramCacheKey=()=>"ambulance"; return m;
}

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
const NK=8, uKarts={d:{value:[]},p:{value:[]},c:{value:[]},s:{value:[]},y:{value:new Float32Array(NK)}};
for(let i=0;i<NK;i++){uKarts.p.value.push(new THREE.Vector4(0,0,0,1));uKarts.c.value.push(new THREE.Vector4());uKarts.s.value.push(new THREE.Vector4());uKarts.y.value[i]=-99;uKarts.d.value.push(new THREE.Vector3(.78,1.78,.72));}
const uMiroir={M:{value:new THREE.Matrix4()},t:{value:null},ok:{value:0},y:{value:.02},px:{value:new THREE.Vector2(1/800,1/450)}};
// t : "int" dalles polies à cabochons, "ext" dallage mouillé, "gazon" pelouse et piste de stabilisé, "bois" planches, "eau" bassin
function matSol(t){
  const T=NUIT.t, D={[t.toUpperCase()]:1}, [a,n]={int:[T.platre_c,T.dalle_n],ext:[T.dalle_c,T.dalle_n],gazon:[T.gazon_c,T.gazon_n],bois:[T.planche_c,T.planche_n],eau:[T.marbre_c,T.dalle_n],acier:[T.marbre_c,T.dalle_n],tapis:[T.platre_c,T.dalle_n],parquet:[T.planche_c,T.planche_n],carrel:[T.platre_c,T.dalle_n],matelas:[T.platre_c,T.dalle_n]}[t], F=FI.F;
  return new THREE.ShaderMaterial({defines:D,
    uniforms:{tC:{value:a},tN:{value:n},tG:{value:T.gravier_c},tGn:{value:T.gravier_n},tB:{value:T.bruit},tL:{value:T.sol_lum},tS:{value:T.champ},tR:uMiroir.t,uRM:uMiroir.M,uOk:uMiroir.ok,uPY:uMiroir.y,uPx:uMiroir.px,uB:uBrume,uT:uTemps,uR:{value:new THREE.Vector2(REGLAGES.flaques,REGLAGES.reflets)},
      uM:{value:new THREE.Vector4(1/K,1/FI.U,FI.OX,FI.OZ)},uF:{value:new THREE.Vector4(F[0],F[1],1/(F[2]-F[0]),1/(F[3]-F[1]))},uG:{value:new THREE.Vector4(...CHG)},uKp:uKarts.p,uKc:uKarts.c,uKs:uKarts.s,uKy:uKarts.y,uKd:uKarts.d},
    vertexShader:"attribute vec2 aLm;varying vec2 vLm;varying vec3 vP;varying vec3 vN;varying float vZ;void main(){vLm=aLm;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normal;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}",
    fragmentShader:`varying vec2 vLm;varying vec3 vP;varying vec3 vN;varying float vZ;
      uniform sampler2D tC,tN,tG,tGn,tB,tL,tS,tR;uniform mat4 uRM;uniform float uOk,uPY,uT;uniform vec4 uB,uM,uF,uG;uniform vec2 uPx,uR;uniform vec4 uKp[${NK}];uniform vec4 uKc[${NK}];uniform vec4 uKs[${NK}];uniform float uKy[${NK}];uniform vec3 uKd[${NK}];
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
          vec2 bx=max(abs(vec2(la,av))-uKd[i].xy,0.); om*=mix(1.,mix(.05,1.,smoothstep(-.12,1.25,length(bx))),sol);
          vec2 d3=d-uKs[i].xy; bx=max(abs(vec2(dot(d3,vec2(-f.y,f.x)),dot(d3,f)))-uKd[i].xy*vec2(.58,.67),0.); om*=1.-uKs[i].z*sol*(1.-smoothstep(0.,1.7,length(bx)));
          if(av>1.2){float x=av-1.6,wd=.55+.19*x; float ph=exp(-pow(abs(abs(la)-uKd[i].z)/wd,2.)*1.4)*smoothstep(.0,3.2,x)/(1.+x*x*.0075)*exp(-x*.045); Lk+=vec3(1.,.90,.74)*ph*uKc[i].a*.62;}
          else {float x=av+2.9; Lk+=vec3(1.,.03,.015)*exp(-la*la*.55-x*x*.42)*uKs[i].w;}
          Lk+=uKc[i].rgb/(1.+r2*.10); }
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
        float br=exp(-uB.a*uB.a*vZ*vZ); gl_FragColor=vec4(mix(uB.rgb,col,br),1.);
      }`});
}
// ruban de route (hors secteur) : lumière des lampadaires calculée une fois au chargement
const LAMPES=[];      // {p:Vector3, c:[r,v,b]·intensité} : sert à éclairer karts, route et décor
function lumiereEn(x,y,z,nx,ny,nz){
  let r=0,g=0,b=0; for(const l of LAMPES){ const dx=l.p.x-x,dy=l.p.y-y,dz=l.p.z-z,d2=dx*dx+dy*dy+dz*dz; if(d2>900) continue; const c=Math.max(0,(dx*nx+dy*ny+dz*nz))/Math.sqrt(d2); if(c<=0) continue; const k=c/(Math.PI*(d2+.6)); r+=l.c.x*k;g+=l.c.y*k;b+=l.c.z*k; }
  return [r+.0045,g+.0070,b+.0135];
}

// ---------------------------------------------------------------- points lumineux et projections (dessinés en un seul appel chacun)
function nuee(max,additif){
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  const p=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4), c=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); g.setAttribute("iP",p);g.setAttribute("iC",c); g.instanceCount=0;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additif?THREE.CustomBlending:THREE.NormalBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uB:uBrume,uH:uHaut},
    vertexShader:`attribute vec4 iP;attribute vec4 iC;varying vec2 u;varying vec4 c;uniform vec4 uB;uniform float uH;void main(){u=position.xy;vec4 v=viewMatrix*vec4(iP.xyz,1.);float z=max(-v.z,.01);float r=iP.w,mn=1.05*z/(uH*projectionMatrix[1][1]*.5);float R=max(r,mn);c=iC;c.rgb*=${additif?"(r*r)/(R*R)*exp(-uB.a*uB.a*z*z)":"1."};${additif?"":"c.a*=smoothstep(2.6,7.5,z);"}v.xy+=position.xy*R;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 u;varying vec4 c;void main(){float d=dot(u,u);if(d>1.)discard;float k=1.-d;${additif?"float g=c.a>.5?exp(-d*7.)*k:smoothstep(0.,.7,k);gl_FragColor=vec4(c.rgb*g,1.);":"gl_FragColor=vec4(c.rgb,c.a*k*k);"}}`});
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.renderOrder=additif?20:19; o.layers.enable(C_REFLET); scene.add(o); return {o,g,p,c,max};
}
const uHaut={value:450};

// ---------------------------------------------------------------- chargement
const NUIT={t:{},ok:false,secteur:false,S0:0,S1:0};
const _attente=document.createElement("div"); _attente.style.cssText="position:fixed;inset:0;z-index:99;display:flex;align-items:center;justify-content:center;background:#04060b;color:#e9f6ef;font:600 15px/1.6 Georgia,serif;letter-spacing:.5px;text-align:center"; _attente.innerHTML='<div>La faculté ferme ses portes…<br><span id="_pc" style="font:12px ui-monospace,Menlo,monospace;color:#3fb98f">préparation du circuit</span></div>'; document.body.appendChild(_attente);
{ const T={bruit:0,ciel:1,pierre_c:1,pierre_n:0,taille_c:1,taille_n:0,platre_c:1,platre_n:0,beton_c:1,beton_n:0,toit_c:1,toit_n:0,ecorce_c:1,ecorce_n:0,bois_c:1,bois_n:0,planche_c:1,planche_n:0,dalle_c:1,dalle_n:0,gazon_c:1,gazon_n:0,gravier_c:1,gravier_n:0,marbre_c:1,atlas_c:1,atlas_e:1,amb_c:1,amb_p:0,amb_e:0,amb_n:0,veh_c:1,veh_p:0,veh_e:0,veh_n:0,sol_lum:0};
  let fait=0; const tot=Object.keys(T).length+3, pas=()=>{fait++;const e=document.getElementById("_pc");if(e)e.textContent=Math.round(100*fait/tot)+" %";};
  await Promise.all([...Object.entries(T).map(async([n,s])=>{NUIT.t[n]=await tex(n+".webp",!!s,!["atlas_c","atlas_e","sol_lum","amb_c","amb_p","amb_e","amb_n","veh_c","veh_p","veh_e","veh_n"].includes(n),/^(dalle|gazon|gravier|marbre|planche)/.test(n)?12:6);pas();}),lireBin("faculte.bin").then(b=>{NUIT.sec=b;pas();}),lireBin("objets.bin").then(b=>{NUIT.obj=b;pas();}),lireBin("vehicules.bin").then(b=>{NUIT.veh=b;pas();})]);
  // tableaux : pour les remplacer, déposer une image du même nom dans le dossier « tableaux » (cadrage automatique)
  const D=NUIT.sec.h.info.tableaux, c=document.createElement("canvas"); c.width=2048;c.height=2048; const x=c.getContext("2d"); x.fillStyle="#1a1510"; x.fillRect(0,0,2048,2048);
  await Promise.all(Object.entries(D).map(async([n,[X,Y,W,H]])=>{ try{ const im=(await _TL.loadAsync(res(n+".jpg"))).image, r=Math.max(W/im.width,H/im.height), w=W/r,h=H/r; x.drawImage(im,(im.width-w)/2,(im.height-h)/2,w,h,X,Y,W,H); }catch(e){ console.warn("tableau absent : "+n); } }));
  const tb=new THREE.CanvasTexture(c); tb.colorSpace=THREE.SRGBColorSpace; tb.anisotropy=8; NUIT.t.tableaux=tb;
  NUIT.t.ciel.generateMipmaps=true; NUIT.ok=true; NUIT.t.sol_lum.wrapS=NUIT.t.sol_lum.wrapT=THREE.ClampToEdgeWrapping;
}
// ---------------------------------------------------------------- repères de la faculté : pixels du plan 3D <-> unités du jeu
const FI=NUIT.sec.h.info, H1=FI.H1*K;
const pxDe=x=>x/K/FI.U+FI.OX, pyDe=z=>z/K/FI.U+FI.OZ, xDe=p=>(p-FI.OX)*FI.U*K, zDe=p=>(p-FI.OZ)*FI.U*K;
// ---------------------------------------------------------------- choix du circuit : adresse (?track=0, 1 ou 2), sinon dernier choix fait dans le menu
const _memo={lire(){ try{ const v=localStorage.getItem("pk_circuit"); if(v!==null) return v; }catch(e){} const m=/pk_circuit=(\d)/.exec(window.name||""); return m?m[1]:null; },
  ecrire(v){ try{ localStorage.setItem("pk_circuit",v); }catch(e){} window.name="pk_circuit="+v; }};
const TRACK_ID=Math.max(0,Math.min(FI.circuits.length-1,parseInt(_Q.get("track")??_memo.lire()??"0",10)||0)), CIRC=FI.circuits[TRACK_ID], LETTRE=CIRC.id;
// ---------------------------------------------------------------- nappes : un circuit est fait de morceaux de sol qui ne se superposent pas (une volée d'escalier, un étage…)
// NAP = nappe où l'on se trouve ; chaque nappe a son champ de distance aux murs et ses altitudes
let NAP=0; const NAPPES=CIRC.nappes.map(n=>({...n,c:new Uint8Array(NUIT.sec.b,NUIT.sec.o+n.p,n.w*n.h*2)}));
// à quelle distance (unités) se trouve le bord de piste le plus proche ; négatif = hors piste
function distBord(x,z){ const n=NAPPES[NAP],C=n.c,W=n.w,u=Math.min(W-1.01,Math.max(0,(pxDe(x)-n.o[0]-1)/2)),v=Math.min(n.h-1.01,Math.max(0,(pyDe(z)-n.o[1]-1)/2)),i=u|0,j=v|0,a=u-i,b=v-j,k=(j*W+i)*2,L=W*2; return ((C[k]*(1-a)+C[k+2]*a)*(1-b)+(C[k+L]*(1-a)+C[k+L+2]*a)*b)/40*K-1.5*K; }
const _g=[0,0]; function pente(x,z){ const e=.10*K, gx=distBord(x+e,z)-distBord(x-e,z), gz=distBord(x,z+e)-distBord(x,z-e), l=Math.hypot(gx,gz)||1; _g[0]=gx/l;_g[1]=gz/l; return _g; }
// altitude du sol dans la nappe courante ; plat=1 : altitude du plan horizontal le plus proche (pour le miroir du sol)
function solY(x,z,plat){ const n=NAPPES[NAP],p=pxDe(x),q=pyDe(z); for(const [x0,y0,x1,y1,h0,h1,axe] of n.H){ if(p<x0||p>x1||q<y0||q>y1) continue; const t=axe==="x"?(p-x0)/(x1-x0):(y1-q)/(y1-y0); return (plat?(t<.5?h0:h1):h0+(h1-h0)*t)*K; } return n.d*K; }
// carte du circuit entier (toutes nappes réunies) pour le dessin du sol : bord de piste et trace des roues
let CHG; { let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const n of NAPPES){x0=Math.min(x0,n.o[0]);y0=Math.min(y0,n.o[1]);x1=Math.max(x1,n.o[0]+n.w*2);y1=Math.max(y1,n.o[1]+n.h*2);} const w=(x1-x0)>>1,h=(y1-y0)>>1,C=new Uint8Array(w*h*2); for(let i=0;i<w*h;i++) C[i*2+1]=255;
  for(const n of NAPPES){ const a=(n.o[0]-x0)>>1,b=(n.o[1]-y0)>>1; for(let j=0;j<n.h;j++) for(let i=0;i<n.w;i++){ const s=(j*n.w+i)*2,d=((j+b)*w+i+a)*2; if(n.c[s]>C[d]) C[d]=n.c[s]; if(n.c[s+1]<C[d+1]) C[d+1]=n.c[s+1]; } }
  CHG=[x0,y0,w*2,h*2]; const t=new THREE.DataTexture(C,w,h,THREE.RGFormat,THREE.UnsignedByteType); t.minFilter=t.magFilter=THREE.LinearFilter; t.needsUpdate=true; NUIT.t.champ=t; }
// dehors = 1 (eau, brouillard d'eau), arcades = 0.35, intérieur = 0
function dehors(x,z,y=0){ const p=pxDe(x),q=pyDe(z); if(y>2*K) return p>4200&&q>905?1:0; if(p>=2566&&p<=2815&&q>944&&q<1484) return 0; return p<2580||(q<940&&p<3342)||(p>4213&&q>905)?1:p>4097&&q>905?.35:0; }
// plaque de boost : flèches de diodes qui défilent dans le sens de la course
function matPad(){ return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uT:uTemps,uB:uBrume},vertexShader:"varying vec2 u;varying float z;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);z=-v.z;gl_Position=projectionMatrix*v;}",
  fragmentShader:`varying vec2 u;varying float z;uniform float uT;uniform vec4 uB;void main(){vec2 p=vec2((u.x-.5)*8.,u.y*6.); float e=min(min(u.x,1.-u.x)*8.,min(u.y,1.-u.y)*6.); float cad=smoothstep(.22,.10,abs(e-.16)); float x=abs(p.x); float k=fract((p.y+x*.62)/2.-uT*1.5); float fl=smoothstep(.0,.06,k)*(1.-smoothstep(.40,.46,k))*step(x,3.2); fl*=smoothstep(.35,.7,e); float w=fwidth(p.x)*9.; vec2 g=abs(fract(p*9.)-.5); float d=mix(smoothstep(.5,.28,max(g.x,g.y)),.62,clamp(w,0.,1.));
    vec3 c=vec3(.012,.30,1.)*(fl*2.3+cad*1.5+.03)*d+vec3(.05,.16,.10)*fl*d; float f=exp(-uB.a*uB.a*z*z); gl_FragColor=vec4(c*f,.45*step(.1,e));}`}); }
