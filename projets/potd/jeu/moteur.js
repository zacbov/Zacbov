// =====================================================================
//  MOTEUR D'IMAGE — nuit de pluie, lampes colorées, torche (1 unité = 1 mètre)
// =====================================================================
const _Q=new URLSearchParams(location.search);
if(_Q.get("qualite")) REGLAGES.qualite=_Q.get("qualite");
const toile=document.getElementById("c");
const renderer=new THREE.WebGLRenderer({canvas:toile,antialias:false,depth:false,stencil:false,powerPreference:"high-performance"});
const scene=new THREE.Scene();
// def : définition de l'image (1 = celle de l'écran, plafonnée) ; ref : côté du reflet d'ambiance ; aa : lissage des bords ; omb : définition des ombres de la torche
const NIVEAUX=[
  {nom:"basse",      def:.60, ref:64,  aa:2, halo:4, omb:512},
  {nom:"moyenne -",  def:.74, ref:64,  aa:2, halo:4, omb:768},
  {nom:"moyenne",    def:.88, ref:96,  aa:2, halo:5, omb:1024},
  {nom:"haute",      def:1.0, ref:128, aa:4, halo:5, omb:1024},
  {nom:"très haute", def:1.35,ref:128, aa:4, halo:6, omb:1536}];
let niveau={basse:0,moyenne:2,haute:3}[REGLAGES.qualite]??3;
renderer.shadowMap.enabled=false; renderer.toneMapping=THREE.NoToneMapping; renderer.info.autoReset=false; renderer.autoClear=true; renderer.setClearColor(0x000000,1); renderer.sortObjects=true;
scene.fog=new THREE.FogExp2(new THREE.Color(0,0,0),.01);
const uTemps={value:0}, uBrume={value:new THREE.Vector4(.01,.01,.01,REGLAGES.brume)}, uHaut={value:450};

// ---------------------------------------------------------------- chargement
const res=n=>(window.__RES&&window.__RES[n])||("donnees/"+n);
async function lireBin(n){
  let b; if(window.__RES&&window.__RES[n]){ const r=await fetch(window.__RES[n]).then(r=>r.arrayBuffer()).catch(()=>null); b=r||Uint8Array.from(atob(window.__RES[n].split(",")[1]),c=>c.charCodeAt(0)).buffer; }
  else { const r=await fetch(res(n)); if(!r.ok) throw new Error(n+" : "+r.status); b=await r.arrayBuffer(); }
  const u=new Uint8Array(b); if(u[0]===0x1f&&u[1]===0x8b) b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n0=new DataView(b).getUint32(0,true); return {b,h:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n0))),o:4+n0};
}
// tableau rangé dans monde.bin ; f=1 : écarts successifs, octets de même rang réunis
const _TY={u1:Uint8Array,i1:Int8Array,u2:Uint16Array,i2:Int16Array,u4:Uint32Array,f4:Float32Array};
function tabl(B,s){ const T=_TY[s.t], n=s.n*s.k; if(!s.f) return new T(B.b,B.o+s.o,n); const w=T.BYTES_PER_ELEMENT, a=new Uint8Array(B.b,B.o+s.o,n*w), o=new T(n), u=w===1?new Uint8Array(o.buffer):w===2?new Uint16Array(o.buffer):new Uint32Array(o.buffer), N=s.n,K=s.k;
  for(let c=0;c<K;c++){ const q=c*w*N; let v=0; if(w===1) for(let i=0,j=c;i<N;i++,j+=K){ const z=a[q+i]; v=(v+((z>>>1)^-(z&1)))&255; u[j]=v; } else if(w===2) for(let i=0,j=c;i<N;i++,j+=K){ const z=a[q+i]|a[q+N+i]<<8; v=(v+((z>>>1)^-(z&1)))&65535; u[j]=v; } else for(let i=0,j=c;i<N;i++,j+=K){ const z=(a[q+i]|a[q+N+i]<<8|a[q+2*N+i]<<16|a[q+3*N+i]<<24)>>>0; v=(v+((z>>>1)^-(z&1)))>>>0; u[j]=v; } } return o; }
const _TL=new THREE.TextureLoader(), _IM=new THREE.ImageLoader();
async function tex(n,srgb,rep=true,an=8){ const t=await _TL.loadAsync(res(n)); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=rep?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; t.anisotropy=an; return t; }
const pixels=(im,w,h)=>{ const c=document.createElement("canvas"); c.width=w;c.height=h; const x=c.getContext("2d",{willReadFrequently:true}); x.drawImage(im,0,0,w,h); return x.getImageData(0,0,w,h).data; };

const NUIT={t:{}}, MAT_NEUF=["platre","dalle","planche","beton","taille","gravier","gazon","toit","bois"];
{ const T={bruit:0,pierre_c:1,pierre_n:0,taille_c:1,taille_n:0,platre_c:1,platre_n:0,beton_c:1,beton_n:0,toit_c:1,toit_n:0,ecorce_c:1,ecorce_n:0,bois_c:1,bois_n:0,planche_c:1,planche_n:0,atlas_c:1,atlas_e:1};
  let fait=0; const I={}, F=[...new Set([...MAT_NEUF.flatMap(m=>[m+"_c",m+"_n"]),"lum_jour","lum_lampes"])], tot=Object.keys(T).length+F.length+4, pas=()=>{ fait++; const e=document.getElementById("chargePc"); if(e) e.textContent=Math.round(100*fait/tot)+" %"; const b=document.getElementById("chargeBarre"); if(b) b.style.transform="scaleX("+fait/tot+")"; };
  await Promise.all([...Object.entries(T).map(async([n,s])=>{ NUIT.t[n]=await tex(n+".webp",!!s,!["atlas_c","atlas_e"].includes(n),6); pas(); }), ...F.map(async n=>{ I[n]=await _IM.loadAsync(res(n+".webp")); pas(); }),
    lireBin("monde.bin").then(b=>{ NUIT.sec=b; pas(); }), lireBin("acteurs.bin").then(b=>{ NUIT.act=b; pas(); })]);
  // tableaux : réunis en une seule planche
  const D=NUIT.sec.h.tableaux, c=document.createElement("canvas"); c.width=4096;c.height=2048; const x=c.getContext("2d"); x.fillStyle="#1a1510"; x.fillRect(0,0,4096,2048);
  await Promise.all(Object.entries(D).map(async([n,[X,Y,W,H]])=>{ try{ const im=(await _TL.loadAsync(res(n+".jpg"))).image, r=Math.max(W/im.width,H/im.height), w=W/r,h=H/r; x.drawImage(im,(im.width-w)/2,(im.height-h)/2,w,h,X,Y,W,H); }catch(e){ console.warn("tableau absent : "+n); } })); pas();
  const tb=new THREE.CanvasTexture(c); tb.colorSpace=THREE.SRGBColorSpace; tb.anisotropy=8; NUIT.t.tableaux=tb;
  // matières du bâtiment : deux piles d'images (couleur, relief), une seule matière à l'écran
  const pile=(s,srgb)=>{ const N=1024, A=new Uint8Array(N*N*4*MAT_NEUF.length); MAT_NEUF.forEach((m,i)=>A.set(pixels(I[m+s],N,N),i*N*N*4)); const t=new THREE.DataArrayTexture(A,N,N,MAT_NEUF.length); t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType; if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; return t; };
  NUIT.t.pileC=pile("_c",true); NUIT.t.pileN=pile("_n",false);
  // lumière calculée d'avance : jour dans le rouge, lampes dans le vert
  const [W,H]=NUIT.sec.h.atlas, a=pixels(I.lum_jour,W,H), b=pixels(I.lum_lampes,W,H), L=new Uint8Array(W*H*2); for(let i=0;i<W*H;i++){ L[i*2]=a[i*4]; L[i*2+1]=b[i*4]; } const t=new THREE.DataTexture(L,W,H,THREE.RGFormat,THREE.UnsignedByteType); t.minFilter=t.magFilter=THREE.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; NUIT.t.lum=t; pas();
}
// ---------------------------------------------------------------- repères : pixels du plan 3D <-> mètres
const FI=NUIT.sec.h, TB=s=>tabl(NUIT.sec,s);
const pxDe=x=>x/FI.U+FI.OX, pyDe=z=>z/FI.U+FI.OZ, xDe=p=>(p-FI.OX)*FI.U, zDe=p=>(p-FI.OZ)*FI.U, H0=FI.H0;
const NIV_NOM=["2e sous-sol","1er sous-sol","Rez-de-chaussée","1er étage","2e étage","3e étage","4e étage","5e étage"], NIV_C=["−2","−1","0","1","2","3","4","5"], altDe=l=>l===8?-H0/2:(l-2)*H0;

// ---------------------------------------------------------------- lumière : jour gris commun, lampes par lieu (en panne ou rallumées)
// couleur des lampes de chaque lieu : voir REGLAGES.lampes
function teinteDe(l,i){ const n=typeof l==="string"?l:(l.n||l.id||l[0]||""), L=REGLAGES.lampes; for(const [k,c] of Object.entries(L)) if(k!=="reste"&&k.split("|").some(m=>n.startsWith(m))) return new THREE.Vector3(...c); return new THREE.Vector3(...L.reste[i%L.reste.length]); }
const NZ=FI.lieux.length, uLieu={value:new Float32Array(NZ).fill(1)}, uJour={value:new THREE.Vector3(.4,.45,.5)}, uLampe={value:new THREE.Vector3(1.02,.98,.86)}, uEclair={value:0}, uFen={value:1}, uTeinte={value:FI.lieux.map(teinteDe)}, uRef={value:REGLAGES.reflets};
const U_LIEU={uLieu,uJour,uLampe,uEclair,uFen,uTeinte};
const GLSL_LIEU=`uniform float uLieu[${NZ}];uniform vec3 uJour,uLampe;uniform vec3 uTeinte[${NZ}];uniform float uEclair,uFen;
vec3 jourDe(float s){ return uJour*s+vec3(.62,.75,1.)*uEclair*s*.55; }
vec3 lampeDe(float z){ int i=int(z*255.+.5); return uLampe*uTeinte[i]*uLieu[i]; }`;
const MS=FI.MS.toFixed(2),ML=FI.ML.toFixed(2),MH=FI.MH.toFixed(2);

// ---------------------------------------------------------------- lampe torche (avec ombres) et éclat des tirs
const uTorche={P:{value:new THREE.Vector3(0,-99,0)},D:{value:new THREE.Vector3(0,0,-1)},C:{value:new THREE.Vector3()},M:{value:new THREE.Matrix4()},O:{value:null},ok:{value:0}}, uTir={P:{value:new THREE.Vector3()},C:{value:new THREE.Vector3()}};
const U_TORCHE={uTo:uTorche.P,uTd:uTorche.D,uTc:uTorche.C,uTm:uTorche.M,uTs:uTorche.O,uTk:uTorche.ok,uFp:uTir.P,uFc:uTir.C};
const GLSL_TORCHE=`uniform vec3 uTo,uTd,uTc,uFp,uFc;uniform mat4 uTm;uniform sampler2D uTs;uniform float uTk;
float ombreT(vec3 p){ if(uTk<.5) return 1.; vec4 q=uTm*vec4(p,1.); vec3 c=q.xyz/q.w*.5+.5; if(q.w<=0.||c.x<0.||c.x>1.||c.y<0.||c.y>1.) return 1.; float s=0.,t=1./float(textureSize(uTs,0).x)*1.4; float z=c.z-.0011; s+=step(z,texture2D(uTs,c.xy+vec2(t,t*.4)).r);s+=step(z,texture2D(uTs,c.xy+vec2(-t*.4,t)).r);s+=step(z,texture2D(uTs,c.xy+vec2(-t,-t*.4)).r);s+=step(z,texture2D(uTs,c.xy+vec2(t*.4,-t)).r); return s*.25; }
vec3 torche(vec3 p,out vec3 l){ vec3 d=uTo-p; float r2=dot(d,d); l=d*inversesqrt(max(r2,1e-4)); float a=dot(-l,uTd); if(a<.80||uTc.r<=0.) return vec3(0.); float e=acos(min(a,1.))*2.05; float k=smoothstep(1.,.30,e)*.62+exp(-e*e*30.)*1.1+smoothstep(.07,.0,abs(e-.62))*.10; return uTc*k/(r2*.50+6.5)*ombreT(p+l*.03); }`;
// reflet d'ambiance : petit cube photographié autour du joueur, une face par image
const uEnv={value:null}, GLSL_ENV=`uniform samplerCube tEnv;`;

const GLSL_TBN=`
mat3 repere(vec3 p,vec3 n,vec2 uv){ vec3 dx=dFdx(p),dy=dFdy(p); vec2 a=dFdx(uv),b=dFdy(uv); vec3 q1=cross(dy,n),q0=cross(n,dx); vec3 T=q1*a.x+q0*b.x,B=q1*a.y+q0*b.y; float d=max(dot(T,T),dot(B,B)); float s=d==0.?0.:inversesqrt(d); return mat3(T*s,B*s,n); }
float lum3(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}`;
const GLSL_DIRECT=`{ vec3 lT; vec3 cT=torche(vWp,lT); IncidentLight l; l.visible=true; if(cT.r>0.){ l.color=cT*PI; l.direction=normalize((viewMatrix*vec4(lT,0.)).xyz); RE_Direct(l,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); }
  if(uFc.r>0.){ vec3 d=uFp-vWp; float r2=dot(d,d); l.color=uFc*PI/(r2*r2*.03+r2+1.); l.direction=normalize((viewMatrix*vec4(d,0.)).xyz); RE_Direct(l,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
  radiance+=textureLod(tEnv,inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),clamp(roughnessFactor,.0,1.)*6.).rgb;`;

// =====================================================================
//  LE BÂTIMENT — une seule matière pour toute la faculté, choisie face par face
// =====================================================================
const M_NEUF=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,uniforms:{tC:{value:NUIT.t.pileC},tN:{value:NUIT.t.pileN},tB:{value:NUIT.t.bruit},tL:{value:NUIT.t.lum},tS:{value:null},tEnv:uEnv,uRef,uB:uBrume,uT:uTemps,uLo:{value:new THREE.Vector3(...FI.neuf.lo)},uEt:{value:new THREE.Vector3(...FI.neuf.et)},uM:{value:new THREE.Vector4(1/FI.U,FI.OX,FI.OZ,H0)},uG:{value:new THREE.Vector4(FI.allees.o[0],FI.allees.o[1],FI.allees.w*4,FI.allees.h*4)},uSale:{value:REGLAGES.salete},uPl:{value:REGLAGES.flaques},...U_LIEU,...U_TORCHE},
  vertexShader:`attribute vec4 aN;attribute vec4 aA;attribute vec4 aB;uniform vec3 uLo,uEt;
    varying vec3 vP;varying vec2 vLm;varying float vZ;flat varying vec3 vN;flat varying vec4 vH,vBa;flat varying int vM;
    void main(){ vP=position*uEt+uLo; vLm=uv; vN=normalize(aN.xyz); vM=int(aN.w+.5); vH=aA; vBa=aB; vec4 v=viewMatrix*vec4(vP,1.); vZ=-v.z; gl_Position=projectionMatrix*v; }`,
  fragmentShader:`precision highp sampler2DArray;
    varying vec3 vP;varying vec2 vLm;varying float vZ;flat varying vec3 vN;flat varying vec4 vH,vBa;flat varying int vM;
    uniform sampler2DArray tC,tN;uniform sampler2D tB,tL,tS;uniform vec4 uB,uM,uG;uniform float uT,uSale,uPl,uRef;${GLSL_ENV}
    ${GLSL_LIEU}${GLSL_TORCHE}
    float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    vec3 li(vec3 c){return pow(c,vec3(2.2));}
    #define CO(l,u) texture(tC,vec3(u,float(l))).rgb
    #define NO(l,u) texture(tN,vec3(u,float(l))).xyz
    // joints d'un carrelage : p en carreaux, e demi-joint en fraction de carreau
    float joint(vec2 p,float e){ vec2 f=abs(fract(p)-.5),aa=fwidth(p); vec2 j=smoothstep(.5-e-aa*1.2,.5-e+aa*.3,f); return max(j.x,j.y)*(1.-smoothstep(.10,.55,max(aa.x,aa.y))*.75); }
    void main(){
      vec3 N0=gl_FrontFacing?vN:-vN; bool sol=abs(N0.y)>.6; vec3 T=sol?vec3(1.,0.,0.):normalize(vec3(-N0.z,0.,N0.x)), Bn=sol?vec3(0.,0.,-1.):vec3(0.,1.,0.);
      vec2 w=sol?vP.xz:vec2(dot(vP,T),vP.y); float yr=vP.y+uM.w*3.+.004; yr-=uM.w*floor(yr/uM.w); vec2 px=vP.xz*uM.x+uM.yz;
      vec3 b1=texture2D(tB,w*.071).rgb,b2=texture2D(tB,w*.31+.37).rgb,b3=texture2D(tB,w*.17+.11).rgb,b4=texture2D(tB,w*1.13+.63).rgb;
      vec3 ha=li(vH.rgb),ba=li(vBa.rgb),alb=ha,n=vec3(.5,.5,1.); float rug=.8,F0=.04,rel=1.,eau=0.,refl=1.; vec3 emi=vec3(0.); float sa=uSale; float tache=smoothstep(.56,.80,b1.g*.62+b3.r*.45);
      if(vM==0||vM==4||vM==2){                                    // murs peints, plâtre, faïence des labos
        vec3 pl=CO(0,w*.55); n=NO(0,w*.55); float haut=smoothstep(1.105,1.115,yr); bool mur=!sol&&vM!=4; vec3 te=mur?mix(ba,ha,haut):ha; alb=te*mix(vec3(1.),pl*1.75,.55);
        if(vM==2&&!sol&&yr<1.92){ vec2 p=w/.152; float j=joint(p,.018),h=h21(floor(p)); alb=mix(vec3(.60,.62,.585),ba,.35)*(.88+.18*h); float cas=step(.965,h21(floor(p)+9.7)); alb=mix(alb,vec3(.33,.31,.28),cas*step(.42,b4.r)); alb*=1.-.55*j; rug=.26+.25*b2.g+.4*cas; n=vec3(.5+(h-.5)*.05,.5,1.); rel=.5; }
        else if(mur){ alb*=1.-.5*smoothstep(.022,.012,abs(yr-1.11)); rug=mix(.42,.82,haut)+.12*b2.g; }
        // peinture qui s'écaille, coulures, crasse au ras du sol
        float ec=smoothstep(.0,.012,texture2D(tB,w*.47+.21).r*.62+b4.g*.38-mix(.80,.60,sa*smoothstep(.35,.75,b1.r))); if(vM==2&&yr<1.92) ec=0.; if(sol) ec*=smoothstep(.5,.7,b3.g);
        float ed=smoothstep(.0,.05,texture2D(tB,w*.47+.21).r*.62+b4.g*.38-mix(.80,.60,sa*smoothstep(.35,.75,b1.r))+.05); alb=mix(alb,alb*.72,ed*(1.-ec)*(sol?.4:1.)); alb=mix(alb,vec3(.40,.375,.33)*(.75+.5*b4.r),ec);
        if(!sol){ float co=texture2D(tB,vec2(w.x*.61+b4.r*.012,w.y*.045+.2)).g*.7+texture2D(tB,vec2(w.x*1.9,w.y*.07+.6)).r*.3; float dr=smoothstep(.46,.92,co)*smoothstep(-.6,2.9,yr)*(.35+.65*b2.r)*(.5+.5*b1.r); alb*=mix(vec3(1.),vec3(.56,.51,.43),dr*sa*.95); float ras=smoothstep(.55,.0,yr-.35*b2.g); alb*=mix(vec3(1.),vec3(.46,.42,.36),ras*sa*.85); }
        else { float au=smoothstep(.60,.78,b1.g*.55+b3.b*.5); alb*=mix(vec3(1.),vec3(.62,.52,.36),au*sa*.8); }
        alb*=mix(vec3(1.),vec3(.74,.70,.62),tache*sa*.6);
        if(!sol&&yr<.105&&vM!=4){ alb=mix(vec3(.10,.085,.07),ba*.45,.4)*(.7+.5*b4.g); rug=.45; }                  // plinthe
      }
      else if(vM==1){ n=NO(4,w*.33); vec3 c=CO(4,w*.33); alb=c*1.5*mix(vec3(.60,.575,.52),ha,.35); float co=texture2D(tB,vec2(w.x*.61,w.y*.03)).g; if(!sol) alb*=mix(vec3(1.),vec3(.42,.41,.39),smoothstep(.50,.78,co)*sa*.8); alb*=mix(1.,.62,tache*sa); alb*=.62+.38*smoothstep(-.1,1.6,yr+b2.g*.6); float ass=1.-smoothstep(.0,.02+fwidth(w.y),abs(fract(w.y/.62)-.5)*.62-.302); rug=.92; }
      else if(vM==3){                                             // faux plafond
        vec2 p=vP.xz/.6; vec2 c=floor(p); float h=h21(c),j=joint(p,.018); float ab=step(.968-.02*sa,h); vec3 c4=vec3(.52,.51,.475)*(.88+.16*h21(c+3.))*(.90+.2*b4.g); float au=smoothstep(.55,.60,texture2D(tB,c*.137+.5).r*.5+b3.g*.55); c4*=mix(vec3(1.),vec3(.60,.46,.27),au*sa*.85*smoothstep(.95,.2,length(fract(p)-.5+b2.rg*.3-.15)*1.5)); alb=mix(c4,vec3(.42,.42,.40),j); alb=mix(alb,vec3(.018,.017,.016),ab*(1.-j)); rug=.9; n=vec3(.5+(h-.5)*.03,.5,1.); }
      else if(vM==5){                                             // linoléum
        float m=texture2D(tB,w*1.7).r*.5+texture2D(tB,w*4.1).g*.5; vec3 te=mix(vec3(.145,.155,.135),vec3(.21,.215,.185),m); te=mix(te,te*vec3(1.25,1.02,.80),step(.5,fract(vH.w*255.*.37))); alb=te*(.8+.45*b1.r); float ra=smoothstep(.75,.80,texture2D(tB,vec2(w.x*.3+w.y*.9,w.y*.13)*1.3).g); alb*=1.-.35*ra*sa; vec2 p=w/2.; alb*=1.-.45*joint(p,.0016); rug=.30+.35*b2.g+.2*tache; alb*=mix(1.,.62,tache*sa); rel=.25; n=vec3(.5+(b3.r-.5)*.10,.5+(b3.g-.5)*.10,1.); }
      else if(vM==6||vM==18){                                     // carrelage
        vec2 p=w/.30; vec2 c=floor(p); float h=h21(c),j=joint(p,.014); vec3 v=CO(0,w*.6+h*7.); alb=mix(vec3(.40,.385,.35),vec3(.30,.27,.235),step(.5,h21(c+4.)))*(.85+.3*h)*(v*1.2+.2); alb*=1.-.55*j; float cas=step(.985,h21(c+7.)); alb*=1.-.6*cas; rug=.28+.3*b2.g+.3*j; alb*=mix(1.,.55,tache*sa); n=vec3(.5+(h21(c+3.7)-.5)*.04,.5+(h21(c+9.1)-.5)*.04,1.); }
      else if(vM==7||vM==10){                                     // dalles de pierre, marches
        vec2 ta=vec2(.62,.42); vec2 p=w/ta; float rg=floor(p.y); p.x+=.5*mod(rg,2.); vec2 c=floor(p); float h=h21(c),h2=h21(c+17.3),j=vM==10?0.:joint(p,.006); vec3 v=CO(0,w*.55+h*7.3)*1.12; vec3 be=mix(vec3(.40,.365,.31),vec3(.45,.42,.37),h),ro=mix(vec3(.37,.335,.31),vec3(.35,.335,.31),h); alb=mix(be,ro,smoothstep(.55,.75,h2))*v*1.15; if(vM==10){ alb=vec3(.36,.345,.31)*v*(.75+.5*b4.g); } alb*=1.-.5*j; rug=.24+.22*b1.r+.2*j+.2*tache; alb*=mix(1.,.55,tache*sa)*(.86+.24*b1.g); n=vec3(.5+(h-.5)*.03+(b3.r-.5)*.05,.5+(h2-.5)*.03,1.); F0=.045; }
      else if(vM==8||vM==11){                                     // parquet, boiseries
        vec2 u=(sol?w.yx:w)*(vM==8?.62:.5); vec3 c=CO(vM==8?2:8,u); n=NO(vM==8?2:8,u); vec3 te=vM==8?vec3(.62,.50,.38):ha*2.6; alb=c*te*(.75+.4*b1.g); rug=.40+.25*b2.g; alb*=mix(1.,.6,tache*sa); if(vM==11&&!sol){ float mo=abs(fract(w.x/1.1)-.5)*1.1; alb*=1.-.45*smoothstep(.022,.0,abs(mo-.47))*step(.3,yr); alb*=1.-.4*smoothstep(.02,.0,abs(yr-1.0)); } }
      else if(vM==9||vM==16){ vec3 c=CO(3,w*.4); n=NO(3,w*.4); alb=c*(vM==9?vec3(.52,.515,.495)*ha/.3*.62:vec3(.16,.16,.165)*1.4)*(.7+.5*b1.g); rug=.62+.2*b2.g; float hu=smoothstep(.55,.75,b1.r*.6+b3.g*.45); alb*=1.-.45*hu; rug=mix(rug,.22,hu*(sol?.8:.2)); if(vM==16){ eau=smoothstep(1.02-.42*uPl,1.07-.42*uPl,b1.r*.55+b3.g*.45); } }
      else if(vM==12){ alb=ha*.55*(.7+.5*b2.g); alb=mix(alb,vec3(.20,.085,.035)*(.6+.8*b4.r),smoothstep(.55,.75,b2.r*.6+b4.g*.4)*sa); rug=.45; F0=.35; }
      else if(vM==13||vM==14){                                    // cour, allées, pelouses
        float arc=step(4096.,px.x)*step(px.x,4206.)*step(880.,px.y)*step(-.5,vP.y);
        vec2 cs=(px-uG.xy)/uG.zw; float bo=texture2D(tS,cs).r*255./40.-1.5; if(cs.x<0.||cs.x>1.||cs.y<0.||cs.y>1.) bo=vM==14?-1.5:1.; if(vM==13) bo=1.;
        float al=smoothstep(-.03,.06,bo+(b2.g-.5)*.16); vec3 gc=CO(5,w*.9),gn=NO(5,w*.9); vec3 he=CO(6,w*.55),hn=NO(6,w*.55); vec3 st=mix(vec3(.55),gc,.7)*vec3(.40,.375,.33)*(.7+.5*b1.g); vec3 ve=he*mix(vec3(.115,.125,.06),vec3(.17,.155,.09),b1.b)*1.7; ve=mix(ve,vec3(.10,.085,.06)*(.6+.8*b2.r),smoothstep(.50,.72,b3.r)*.7);
        alb=mix(ve,st,al); n=mix(hn,gn,al); rug=mix(.85,.62,al); rel=mix(1.2,.7,al); refl=mix(.15,1.,al);
        if(arc>.5){ vec2 p=w/vec2(1.14,1.75); alb=vec3(.27,.265,.245)*(.8+.35*b1.g)*(.85+.3*b4.g)*(1.-.45*joint(p,.004)); n=vec3(.5+(b3.r-.5)*.05,.5,1.); rug=.32+.3*b1.r; al=0.; }
        float cr=b1.r*.5+b3.g*.5+(1.-gn.z)*.1, se=mix(1.02,.50,uPl); eau=smoothstep(se,se+.04,cr+(b2.g-.5)*.04)*al; float fi=smoothstep(se-.30,se,cr)*al; alb*=mix(1.,.55,fi); rug=mix(rug,.28,fi); }
      else if(vM==15){ n=NO(7,w*.5); alb=CO(7,w*.5)*vec3(.55,.55,.56)*(.7+.5*b1.g); rug=.7; }
      else if(vM==17){ alb=vec3(.018,.021,.024)*(.6+.8*b2.g); rug=.12; F0=.06; if(vH.r>.5&&!sol) emi=li(vH.rgb)*(.55+.7*smoothstep(0.,2.4,mod(vP.y+uM.w*3.,uM.w)))*(1.-.35*step(.55,fract(w.x*1.3))); }
      else { alb=ha*.8; }
      alb=max(mix(vec3(dot(alb,vec3(.2126,.7152,.0722))),alb,1.35),0.);
      if(eau>0.){ alb*=mix(1.,.45,eau); rug=mix(rug,.04,eau); rel*=1.-eau*.95; }
      rel*=1./(1.+vZ*.07); vec2 q=(n.xy*2.-1.)*rel; vec3 Nn=normalize(N0+T*q.x+Bn*q.y);
      vec2 lg=texture2D(tL,vLm).rg+(h21(gl_FragCoord.xy+fract(uT)*17.)-.5)/255.; lg=max(lg,0.); lg=lg*lg*lg; vec3 L=jourDe(lg.r*${MS})+lampeDe(vH.w)*lg.g*${ML};
      if(!gl_FrontFacing) L*=.45;      // envers d'un mur : on le voit, plus sombre
      L*=clamp(1.+(Nn.y-N0.y)*.55+(sol?0.:dot(Nn-N0,normalize(vec3(.3,0.,.7)))*.4),.35,1.7);
      vec3 V=normalize(cameraPosition-vP),lT,cT=torche(vP,lT),dT=cT*max(dot(Nn,lT),0.),fd=uFp-vP; float f2=dot(fd,fd); dT+=uFc/(f2*f2*.03+f2+1.)*max(dot(Nn,fd*inversesqrt(f2)),0.);
      if(sol&&N0.y>0.&&vM!=13&&vM!=14){ float ci=(vM==8?.35:1.)*uRef; rug=mix(rug,max(rug*.45,.16),ci); F0=mix(F0,.06,ci); refl=mix(1.,1.4,ci); }      // sols cirés, encore humides
      vec3 col=alb*(L+dT)+emi*uFen; float nv=clamp(dot(Nn,V),0.,1.),F=F0+(max(1.-rug,F0)-F0)*pow(1.-nv,5.);
      { vec3 Hh=normalize(lT+V); float a2=max(.0036,rug*rug*rug*rug),nh=max(dot(Nn,Hh),0.),dd=nh*nh*(a2-1.)+1.; col+=cT*min(a2/(12.566*dd*dd),6.)*max(dot(Nn,lT),0.)*(F0*3.+.02)*1.6; }
      vec3 R=reflect(-V,Nn); R.y=sol&&N0.y>0.?abs(R.y):R.y; vec3 en=textureLod(tEnv,R,rug*6.2).rgb; col+=min(en,vec3(2.2))*F*refl*mix(.75,1.,eau);
      float br=exp(-uB.a*uB.a*vZ*vZ); col=mix(uB.rgb,col,br); if(!(dot(col,vec3(1.))<1e5)) col=vec3(0.); gl_FragColor=vec4(col,1.);
    }`});
{ const a=FI.allees, t=new THREE.DataTexture(TB(a.p),a.w,a.h,THREE.RedFormat,THREE.UnsignedByteType); t.minFilter=t.magFilter=THREE.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; M_NEUF.uniforms.tS.value=t; }
const MONDE=new THREE.Group(); scene.add(MONDE);
const NC=FI.neuf.ch.length, ZN=FI.heros.zones, MORCEAUX=[];
const NEUF=(()=>{ const n=FI.neuf, p=TB(n.p), nr=TB(n.n), g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(p,3,true)); const nm=new Float32Array(0);
  const N=new Int8Array(nr.buffer,nr.byteOffset,nr.length), aN=new THREE.BufferAttribute(N,4,false); g.setAttribute("aN",aN); g.setAttribute("uv",new THREE.BufferAttribute(TB(n.uv),2,true)); g.setAttribute("aA",new THREE.BufferAttribute(TB(n.c1),4,true)); g.setAttribute("aB",new THREE.BufferAttribute(TB(n.c2),4,true)); const I=TB(n.i); g.setIndex(new THREE.BufferAttribute(I,1));
  n.ch.forEach(([a,b],i)=>{ if(!b){ MORCEAUX.push(null); return; } const q=new THREE.BufferGeometry(); for(const k in g.attributes) q.setAttribute(k,g.attributes[k]); q.setIndex(g.index); q.setDrawRange(a,b); const o=n.bo[i]; q.boundingBox=new THREE.Box3(new THREE.Vector3(o[0],o[1],o[2]),new THREE.Vector3(o[3],o[4],o[5])); q.boundingSphere=q.boundingBox.getBoundingSphere(new THREE.Sphere()); const m=new THREE.Mesh(q,M_NEUF); m.matrixAutoUpdate=false; MONDE.add(m); MORCEAUX.push(m); });
  return {p,I,lo:n.lo,et:n.et}; })();

// =====================================================================
//  ANCIEN DÉCOR — halls, cour, jardin, bibliothèque (lumière stockée sur chaque sommet)
// =====================================================================
function matCuite(o){
  const m=new THREE.MeshStandardMaterial({roughness:o.r??.9,metalness:o.m??0,side:THREE.DoubleSide});
  const D=(o.c?"#define T_C\n":"")+(o.n?"#define T_N\n":"")+(o.e?"#define T_E\n":"");
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{tC:{value:o.c||null},tN:{value:o.n||null},tE:{value:o.e||null},tEnv:uEnv,tB:{value:NUIT.t.bruit},uSale:{value:REGLAGES.salete},uK:{value:new THREE.Vector4(o.gain??1,o.relief??1,o.eclat??3,o.env??1)}},U_LIEU,U_TORCHE);
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 aT;attribute vec4 aL;varying vec4 vT;varying vec3 vLu;varying vec2 vU;varying vec3 vWp;varying float vLi;"+GLSL_LIEU)
      .replace("#include <begin_vertex>",`#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vLi=uLieu[int(aL.z*255.+.5)];vT=vec4(aT.rgb*aT.rgb,aT.a);vLu=jourDe(aL.x*aL.x*aL.x*${MS})+lampeDe(aL.z)*aL.y*aL.y*aL.y*${MH};vU=uv;`);
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\n"+D+"uniform sampler2D tC,tN,tE,tB;uniform vec4 uK;uniform float uFen,uSale;varying vec4 vT;varying vec3 vLu;varying vec2 vU;varying vec3 vWp;varying float vLi;"+GLSL_ENV+GLSL_TBN+GLSL_TORCHE)
      .replace("#include <map_fragment>",`
        vec3 nT=vec3(.5,.5,1.);
        #ifdef T_N
          nT=texture2D(tN,vU).xyz;
        #endif
        diffuseColor.rgb=max(vT.rgb,0.)*uK.x*(gl_FrontFacing?1.:.55);
        #ifdef T_C
          diffuseColor.rgb*=texture2D(tC,vU).rgb;
        #endif
        { vec3 gn=normalize(cross(dFdx(vWp),dFdy(vWp))); bool ho=abs(gn.y)>.6; float s1=texture2D(tB,(abs(gn.x)>abs(gn.z)&&!ho?vWp.zy:ho?vWp.xz:vWp.xy)*.09).g, s2=texture2D(tB,(abs(gn.x)>abs(gn.z)&&!ho?vWp.zy:ho?vWp.xz:vWp.xy)*.37+.2).r, s3=ho?0.:texture2D(tB,vec2((abs(gn.x)>abs(gn.z)?vWp.z:vWp.x)*.71,vWp.y*.035)).g; diffuseColor.rgb*=1.-uSale*.38*smoothstep(.42,.80,s1*.6+s2*.45); diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.57,.51),uSale*.75*smoothstep(.50,.78,s3)*(.4+.6*s2)); diffuseColor.rgb=mix(vec3(lum3(diffuseColor.rgb)),diffuseColor.rgb,.74); }`)
      .replace("#include <roughnessmap_fragment>",o.n?"float roughnessFactor=clamp(roughness*nT.z*1.15,.12,1.);":"float roughnessFactor=max(roughness,.22);")
      .replace("#include <normal_fragment_maps>",o.n?"{vec2 q=(nT.xy*2.-1.)*uK.y;normal=normalize(repere(-vViewPosition,normal,vU)*vec3(q,1.));}":"")
      .replace("#include <emissivemap_fragment>",o.e?"totalEmissiveRadiance+=texture2D(tE,vU).rgb*vT.a*uK.z*uFen*(.55+.45*smoothstep(.10,.9,vLi));":"")
      .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\n"+GLSL_DIRECT+"\nradiance*=uK.w; vec3 vLp=clamp(vLu,vec3(0.),vec3(9.)); iblIrradiance=PI*vLp;irradiance=vec3(0.);")
      .replace("#include <dithering_fragment>","#include <dithering_fragment>\nif(!(dot(gl_FragColor.rgb,vec3(1.))<1e5)) gl_FragColor.rgb=vec3(0.);");
  };
  m.customProgramCacheKey=()=>"cuite"+D; return m;
}
const matNeon=new THREE.ShaderMaterial({uniforms:{uT:uTemps,uB:uBrume,...U_LIEU},vertexShader:`attribute vec4 aT;attribute vec4 aL;varying vec3 vC;varying float vZ;uniform float uT;${GLSL_LIEU}
  void main(){vec4 w=modelMatrix*vec4(position,1.);float i=aT.a*12.;float li=uLieu[int(aL.z*255.+.5)];vec3 c=aT.rgb*aT.rgb;c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.55);vC=c*(i*i*.42*smoothstep(.2,1.,li)*li)+c*.16*jourDe(aL.x*aL.x*aL.x*${MS});
  vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`,fragmentShader:`varying vec3 vC;varying float vZ;uniform vec4 uB;void main(){float f=exp(-uB.a*uB.a*vZ*vZ);gl_FragColor=vec4(mix(uB.rgb,vC,f),1.);}`});
function matVerre(a){ return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{uB:uBrume,tEnv:uEnv,...U_LIEU},vertexShader:`attribute vec4 aT;attribute vec4 aL;varying vec3 l,n,v,wn,wv;${GLSL_LIEU}void main(){l=(jourDe(aL.x*aL.x*aL.x*${MS})+lampeDe(aL.z)*aL.y*aL.y*aL.y*${MH})*aT.rgb*aT.rgb;vec4 w=modelMatrix*vec4(position,1.);wn=normal;wv=cameraPosition-w.xyz;vec4 q=viewMatrix*w;n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`varying vec3 l,n,v,wn,wv;uniform vec4 uB;uniform samplerCube tEnv;void main(){float f=pow(1.-min(1.,abs(dot(normalize(n),normalize(v)))),4.);float a=${a.toFixed(2)}+f*.45;vec3 c=l*${(a*1.1).toFixed(2)}+(.04+f)*textureLod(tEnv,reflect(-normalize(wv),normalize(wn)),1.5).rgb;float z=length(v),b=exp(-uB.a*uB.a*z*z);gl_FragColor=vec4(mix(uB.rgb*a,c,b),a);}`}); }
const MC={}; { const t=NUIT.t; Object.assign(MC,{
  taille:matCuite({mur:true,c:t.taille_c,n:t.taille_n,r:.95,gain:1.45,relief:.8,env:.5}),
  platre:matCuite({mur:true,c:t.platre_c,n:t.platre_n,r:.80,gain:1.75,relief:.5,env:.5}), pierre:matCuite({mur:true,c:t.pierre_c,n:t.pierre_n,r:.92,gain:1.45,relief:.7,env:.6}), beton:matCuite({mur:true,c:t.beton_c,n:t.beton_n,r:.7,gain:.85}),
  marbre:matCuite({r:.36,env:.8}), dore:matCuite({r:.42,m:.9,env:1.3}), metal:matCuite({r:.48,m:.25}), plast:matCuite({r:.45}), tissu:matCuite({r:.95,env:.3}), terre:matCuite({r:.9,env:.4}), feuille:matCuite({r:.8,double:true,env:.15}), ecorce:matCuite({c:t.ecorce_c,n:t.ecorce_n,r:.95,gain:.75,env:.12,relief:.5}),
  bois:matCuite({mur:true,c:t.bois_c,n:t.bois_n,r:.55,gain:2.0}), planche:matCuite({mur:true,c:t.planche_c,n:t.planche_n,r:.7,gain:2.0}), toit:matCuite({mur:true,c:t.toit_c,n:t.toit_n,r:.55,gain:1.4}), zinc:matCuite({mur:true,r:.48,m:.4,gain:.9}),
  vitre:matCuite({c:t.atlas_c,e:t.atlas_e,r:.25,eclat:2.4,env:1.1}), enseigne:matCuite({c:t.atlas_c,e:t.atlas_e,r:.4,eclat:3.2}), livre:matCuite({c:t.atlas_c,r:.7,gain:1.05,env:.5}), tableau:matCuite({c:t.tableaux,r:.5,env:.7}), vitrail:matCuite({c:t.tableaux,e:t.tableaux,r:.3,eclat:1.5,env:.8}), neon:matNeon, verre:matVerre(.10), verriere:matVerre(.26)}); }
const DECOR=[];
for(const m of FI.heros.m){ const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(TB(m.p),4),3,0,true)); g.setAttribute("normal",new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(TB(m.n),4),3,0,true));
  if(m.uv){ const q=TB(m.uv), f=new Float32Array(q.length); for(let i=0;i<q.length;i+=2){ f[i]=q[i]/65535*m.uvs+m.uvo[0]; f[i+1]=q[i+1]/65535*m.uvs+m.uvo[1]; } g.setAttribute("uv",new THREE.BufferAttribute(f,2)); }
  g.setAttribute("aT",new THREE.BufferAttribute(TB(m.c),4,true)); g.setAttribute("aL",new THREE.BufferAttribute(TB(m.l),4,true)); g.setIndex(new THREE.BufferAttribute(TB(m.i),1)); g.boundingBox=new THREE.Box3(new THREE.Vector3(0,0,0),new THREE.Vector3(1,1,1)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(.5,.5,.5),.87);
  const o=new THREE.Mesh(g,MC[m.mat]); o.position.set(...m.o); o.scale.setScalar(m.s); o.updateMatrix(); o.matrixAutoUpdate=false; if(m.mat==="verre") o.renderOrder=9; if(m.mat==="verriere") o.renderOrder=6; MONDE.add(o); DECOR.push({o,z:m.z,m}); }

// =====================================================================
//  SONDES — lumière et visibilité, une tous les 1,4 m
// =====================================================================
const SD=(()=>{ const s=FI.sondes, p=TB(s.p), l=TB(s.l), z=TB(s.z), ext=TB(s.ext), m=s.m?TB(s.m):null, v=TB(s.v), nb=s.v.k, G=new Map(), cle=(a,b)=>a*4096+b, B=16*2; for(let i=0;i<s.n;i++){ const k=cle(Math.floor(pxDe(p[i*3])/B),Math.floor(pyDe(p[i*3+2])/B)); let t=G.get(k); if(!t) G.set(k,t=[]); t.push(i); }
  const J=new Float32Array(256); for(let i=0;i<256;i++) J[i]=(i/255)**3; return {n:s.n,p,l,z,ext,m,v,nb,G,cle,B,J}; })();
// sondes voisines d'un point ; f(indice, distance au carré)
function autour(x,y,z,f,R=1,dh=1.5){ const a=Math.floor(pxDe(x)/SD.B), b=Math.floor(pyDe(z)/SD.B); for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){ const t=SD.G.get(SD.cle(a+i,b+j)); if(t) for(const k of t){ const dy=SD.p[k*3+1]-y; if(Math.abs(dy)>dh) continue; const dx=SD.p[k*3]-x,dz=SD.p[k*3+2]-z; f(k,dx*dx+dz*dz+dy*dy*3); } } }
function sondeDe(x,y,z){ let b=-1,d=1e9; for(let R=1;R<4&&b<0;R++) autour(x,y,z,(k,q)=>{ if(q<d){d=q;b=k;} },R,2.2); return b; }
const lieuDe=(x,y,z)=>{ const k=sondeDe(x,y,z); return k<0?NZ-1:SD.z[k]; };
// lumière reçue à un endroit, avec l'état des lampes du lieu
function LUM(x,y,z,out){ let s=0,r=0,g=0,b=0; const j=uJour.value,p=uLampe.value; autour(x,y,z,(k,d)=>{ const t=uTeinte.value[SD.z[k]], q={x:p.x*t.x,y:p.y*t.y,z:p.z*t.z}, w=1/(d*d+.15), a=SD.J[SD.l[k*2]]*FI.MS, c=SD.J[SD.l[k*2+1]]*FI.MH*uLieu.value[SD.z[k]]; s+=w; r+=w*(j.x*a+q.x*c); g+=w*(j.y*a+q.y*c); b+=w*(j.z*a+q.z*c); }); return s?out.set(r/s,g/s,b/s):out.set(.01,.012,.014); }
const dehorsEn=(x,y,z)=>{ const k=sondeDe(x,y,z); return k>=0&&!!SD.ext[k]; };
// ce que l'on voit d'ici
const VIS=new Uint8Array(NC+ZN.length); let _visK="", VERS=0;
function visibles(x,y,z){ const L=[]; autour(x,y,z,(k,d)=>{ if(d<3.4) L.push(k); },1,1.7); if(!L.length){ const k=sondeDe(x,y,z); if(k<0) return; L.push(k); } L.sort((a,b)=>a-b); const cle=L.join(); if(cle===_visK) return; _visK=cle; VIS.fill(0); for(const k of L){ const o=k*SD.nb; for(let i=0;i<SD.nb;i++){ const v=SD.v[o+i]; if(v) for(let b=0;b<8;b++) if(v&(128>>b)) VIS[i*8+b]=1; } }
  for(let i=0;i<NC;i++) if(MORCEAUX[i]) MORCEAUX[i].visible=!!VIS[i]; for(const d of DECOR) d.o.visible=!!VIS[NC+d.z]; VERS++; }
const vuMorceau=i=>i===65535||!!VIS[i];

// ---------------------------------------------------------------- ciel couvert
{ const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:{tB:{value:NUIT.t.bruit},uB:uBrume,uT:uTemps,uJour,uEclair},
    vertexShader:"varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
    fragmentShader:`varying vec3 d;uniform sampler2D tB;uniform vec4 uB;uniform vec3 uJour;uniform float uT,uEclair;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec2 u=n.xz/(h+.22);
      float a=texture2D(tB,u*.055+uT*.0009).r,b=texture2D(tB,u*.13-uT*.0014+.3).g,c=texture2D(tB,u*.33+uT*.002).r;float k=a*.55+b*.30+c*.15;
      vec3 q=uJour*.62*mix(.35,1.7,smoothstep(.28,.72,k))*mix(1.35,.75,h);q+=vec3(.55,.66,.9)*uEclair*(.12+.4*pow(k,3.));
      q=mix(uB.rgb*1.05,q,smoothstep(-.02,.16,n.y));gl_FragColor=vec4(q,1.);}`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(10,32,16),m); o.frustumCulled=false; o.renderOrder=-100; scene.add(o); }

// ---------------------------------------------------------------- points lumineux et fumées (dessinés en un seul appel chacun)
function nuee(max,additif){
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  const p=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4), c=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); g.setAttribute("iP",p);g.setAttribute("iC",c); g.instanceCount=0;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:additif?THREE.CustomBlending:THREE.NormalBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uB:uBrume,uH:uHaut},
    vertexShader:`attribute vec4 iP;attribute vec4 iC;varying vec2 u;varying vec4 c;uniform vec4 uB;uniform float uH;void main(){u=position.xy;vec4 v=viewMatrix*vec4(iP.xyz,1.);float z=max(-v.z,.01);float r=iP.w,mn=1.05*z/(uH*projectionMatrix[1][1]*.5);float R=max(r,mn);c=iC;c.rgb*=${additif?"(r*r)/(R*R)*exp(-uB.a*uB.a*z*z)":"1."};${additif?"":"c.a*=smoothstep(.25,1.3,z);"}v.xy+=position.xy*R;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec2 u;varying vec4 c;void main(){float d=dot(u,u);if(d>1.)discard;float k=1.-d;${additif?"float g=c.a>.5?exp(-d*7.)*k:smoothstep(0.,.7,k);gl_FragColor=vec4(c.rgb*g,1.);":"gl_FragColor=vec4(c.rgb,c.a*k*k);"}}`});
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.renderOrder=additif?20:19; scene.add(o); return {o,g,p,c,max};
}
// herbe des pelouses
const HERBE=[]; { const h=FI.herbe, a=TB(h.p), lu=TB(h.l), P=[],T=[],I=[]; for(let i=0;i<7;i++){ const an=i*2.4+.3,r=.05+.05*((i*37)%10)/10,x=Math.cos(an)*r,z=Math.sin(an)*r,t=an+1.2,w=.008,H=.075+.075*((i*53)%10)/10,ox=Math.cos(an)*H*.35,oz=Math.sin(an)*H*.35,b=P.length/3; P.push(x-Math.cos(t)*w,0,z-Math.sin(t)*w,x+Math.cos(t)*w,0,z+Math.sin(t)*w,x+ox*.35-Math.cos(t)*w*.7,H*.6,z+oz*.35-Math.sin(t)*w*.7,x+ox*.35+Math.cos(t)*w*.7,H*.6,z+oz*.35+Math.sin(t)*w*.7,x+ox,H,z+oz); T.push(0,0,.6,.6,1); I.push(b,b+1,b+3,b,b+3,b+2,b+2,b+3,b+4); }
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uB:uBrume,uT:uTemps,...U_LIEU,...U_TORCHE},
    vertexShader:"attribute vec4 iP;attribute vec2 iL;attribute float t;varying vec3 c,a0,w;varying float z;uniform vec4 uB;uniform float uT;"+GLSL_LIEU+`void main(){float a=iP.w*6.283,s=.8+fract(iP.w*17.3)*1.1;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 p=position*s;p.xz=r*p.xz;p.xz+=vec2(sin(uT*1.3+iP.x*2.),cos(uT*1.1+iP.z*2.))*.012*t*t;a0=mix(vec3(.030,.030,.014),mix(vec3(.115,.125,.050),vec3(.19,.165,.085),fract(iP.w*7.7)),t)*(.35+.9*t);w=iP.xyz+p;c=a0*(jourDe(iL.x*iL.x*iL.x*${MS})+uLampe*uLieu[0]*0.);vec4 v=viewMatrix*vec4(w,1.);z=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader:"varying vec3 c,a0,w;varying float z;uniform vec4 uB;"+GLSL_TORCHE+"void main(){float f=exp(-uB.a*uB.a*z*z);vec3 l;vec3 k=c+a0*torche(w,l)*.8;gl_FragColor=vec4(mix(uB.rgb,k,f),1.);}"});
  for(const [d,n] of h.lots){ if(!n) continue; const g=new THREE.InstancedBufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("t",new THREE.Float32BufferAttribute(T,1));g.setIndex(I);g.setAttribute("iP",new THREE.InstancedBufferAttribute(a.slice(d*4,(d+n)*4),4));g.setAttribute("iL",new THREE.InstancedBufferAttribute(lu.slice(d*2,(d+n)*2),2,true));g.instanceCount=n; let cx=0,cz=0,cy=0; for(let i=d;i<d+n;i++){cx+=a[i*4]/n;cy+=a[i*4+1]/n;cz+=a[i*4+2]/n;} let R=0; for(let i=d;i<d+n;i++)R=Math.max(R,Math.hypot(a[i*4]-cx,a[i*4+2]-cz)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(cx,cy,cz),R+.5); const o=new THREE.Mesh(g,m); scene.add(o); HERBE.push({o,c:new THREE.Vector3(cx,cy,cz),r:R}); } }
// ampoules et halos du décor : éteints quand le lieu est en panne
const AMPOULES=(()=>{ const a=TB(FI.ampoules.p), za=TB(FI.ampoules.z), h=TB(FI.halos.p), zh=TB(FI.halos.z), T=[],Z=[];
  for(let i=0;i<za.length;i++){ const [x,y,z,w]=a.subarray(i*4,i*4+4), v=(.7+.6*((i*7919)%97)/97)*w; T.push([[x,y,z,.022],[5*v,3.4*v,1.9*v,0]]); Z.push(za[i]); }
  for(let i=0;i<zh.length;i++){ const q=h.subarray(i*6,i*6+6); T.push([[q[0],q[1],q[2],.6],[q[3]*.09,q[4]*.085,q[5]*.08,1]]); Z.push(zh[i]); }
  const n=nuee(T.length,true); n.base=T.map(t=>t[1]); n.z=Z; T.forEach(([p,c],i)=>{ n.p.array.set(p,i*4); n.c.array.set(c,i*4); }); n.g.instanceCount=T.length; n.vu=""; return n; })();
function majAmpoules(){ const k=Array.from(uLieu.value,v=>v.toFixed(2)).join(); if(k===AMPOULES.vu) return; AMPOULES.vu=k; AMPOULES.base.forEach((c,i)=>{ const v=uLieu.value[AMPOULES.z[i]], f=v<.25?.0:v; const a=AMPOULES.c.array; a[i*4]=c[0]*f;a[i*4+1]=c[1]*f;a[i*4+2]=c[2]*f; }); AMPOULES.c.needsUpdate=true; }

// =====================================================================
//  CHAÎNE D'IMAGE : reflet d'ambiance, ombres de la torche, scène, arme, halos, étalonnage
// =====================================================================
const borne=(v,a,b)=>v<a?a:v>b?b:v, HF=THREE.HalfFloatType, _fsC=new THREE.OrthographicCamera(-1,1,1,-1,0,1), _fsS=new THREE.Scene(), _fsG=new THREE.BufferGeometry(); _fsG.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)); const _fsM=new THREE.Mesh(_fsG); _fsM.frustumCulled=false; _fsS.add(_fsM);
const VS="varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", plein=(fs,un,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,...o});
const mBas=plein(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;vec3 s(vec2 o){vec3 c=textureLod(t,u+o*p,0.).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=min(c,vec3(40.));return k>.5?c/(1.+max(c.r,max(c.g,c.b))):c;}
  void main(){vec3 a=s(vec2(0.))*.125+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125;if(k>.5)a/=max(1.-max(a.r,max(a.g,a.b)),.02);gl_FragColor=vec4(a,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},k:{value:0}});
const mHaut=plein(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 a=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;a+=textureLod(t,u+vec2(x,y)*p,0.).rgb*w;}gl_FragColor=vec4(a*k,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
// x de fx : blessure (0 à 1), y : ralenti ou évanouissement, z : remède, w : flou de course
const mFin=plein(`varying vec2 u;uniform sampler2D t,h;uniform vec4 a,b,fx,g;uniform float uT,fd;uniform vec2 p;
  vec3 agx(vec3 c){const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
    const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956);
    c=A*(R*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;return c;}
  vec3 agxFin(vec3 c){const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);c=B*c;c=pow(max(c,vec3(0.)),vec3(2.2));return clamp(Q*c,0.,1.);}
  float ha(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  void main(){ vec2 q=u-.5; float r2=dot(q,q); vec3 c; float f=fx.w*smoothstep(.02,.32,r2)+fx.x*.8*smoothstep(.05,.4,r2)+fx.y*1.2;
    if(f>.001){c=vec3(0.);float n=ha(gl_FragCoord.xy);for(int i=0;i<7;i++){float k=1.-f*.060*(float(i)+n)/7.;vec2 z=(u-vec2(.5,.48))*k+vec2(.5,.48);float ca=f*.0016;c+=vec3(texture2D(t,z+q*ca).r,texture2D(t,z).g,texture2D(t,z-q*ca).b);}c/=7.;}
    else {float ca=.0012*smoothstep(.06,.5,r2); c=vec3(texture2D(t,u+q*ca).r,texture2D(t,u).g,texture2D(t,u-q*ca).b); if(b.z>0.){vec3 m=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25; vec3 lo=min(c,m)*.7,hi=max(c,m)*1.3; c=clamp(c+(c-m)*b.z,lo,hi);}}
    vec3 hl=texture2D(h,u).rgb; c=mix(c,hl,a.y); c*=a.x; c*=1.-a.w*smoothstep(.08,.62,r2)*1.2;
    vec3 x=agx(c); x=clamp((x-.5)*a.z+.5,0.,1.); float l=dot(x,vec3(.2126,.7152,.0722)); x=l+(x-l)*b.x*(1.-.45*fx.x);
    // teinte délavée : ombres froides et relevées, lumières jaunies et rabattues
    x+=mix(vec3(-.012,.003,.010),vec3(.020,.012,-.026),smoothstep(.18,.72,l))*g.y; x=x*(1.-g.x*1.45)+g.x*vec3(.94,1.,.98);
    x=mix(x,x*vec3(.98,.50,.45)+vec3(.05,.0,.0),fx.x*smoothstep(.06,.42,r2)*.85); x+=vec3(.05,.07,.055)*fx.z*(.3+smoothstep(.05,.45,r2)); x=agxFin(x);
    x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x)); vec2 gp=gl_FragCoord.xy+fract(uT*7.)*61.; float gr=(ha(gp)+ha(gp+3.7)+ha(floor(gp*.5)+9.1))/3.-.5; x+=gr*(b.y*(1.2-l*.7)+.004); gl_FragColor=vec4(x*fd,1.); }`,
  {t:{value:null},h:{value:null},a:{value:new THREE.Vector4()},b:{value:new THREE.Vector4()},fx:{value:new THREE.Vector4()},g:{value:new THREE.Vector4()},uT:uTemps,fd:{value:1},p:{value:new THREE.Vector2()}});
function passe(m,cible){ _fsM.material=m; renderer.setRenderTarget(cible); renderer.render(_fsS,_fsC); }
let RT=null,_cle="";
function cibles(w,h){ const N=NIVEAUX[niveau]; w=Math.max(64,Math.round(w*N.def));h=Math.max(64,Math.round(h*N.def)); const k=w+"x"+h+"_"+niveau; if(k===_cle) return; _cle=k; if(RT) [RT.m,RT.o,...RT.b].forEach(t=>t.dispose());
  const m=new THREE.WebGLRenderTarget(w,h,{type:HF,samples:N.aa,generateMipmaps:false}), b=[]; let x=w,y=h; for(let i=0;i<N.halo;i++){x=Math.max(4,x>>1);y=Math.max(4,y>>1);b.push(new THREE.WebGLRenderTarget(x,y,{type:HF,depthBuffer:false}));}
  const o=new THREE.WebGLRenderTarget(N.omb,N.omb,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}); o.depthTexture=new THREE.DepthTexture(N.omb,N.omb,THREE.UnsignedIntType); o.depthTexture.minFilter=o.depthTexture.magFilter=THREE.NearestFilter;
  RT={m,b,o,w,h}; uTorche.O.value=o.depthTexture; }
const camera=new THREE.PerspectiveCamera(REGLAGES.champ,1,.06,600), camOmb=new THREE.PerspectiveCamera(62,1,.25,26), C_OMBRE=3; camOmb.layers.set(C_OMBRE);
const matOmbre=new THREE.MeshBasicMaterial({colorWrite:false}), OMBRES=new Set();      // OMBRES : objets dessinés avec leur propre matière d'ombre (userData.omb)
const _v=new THREE.Vector3(),_w=new THREE.Vector3();
const sceneArme=new THREE.Scene(), camArme=new THREE.PerspectiveCamera(56,1,.01,8); sceneArme.fog=null;
const FX=new THREE.Vector4(0,0,0,0);
// ---- reflet d'ambiance : deux cubes, l'un montré pendant que l'autre se dessine
const CUBES=[0,1].map(()=>{ const rt=new THREE.WebGLCubeRenderTarget(128,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}); const c=new THREE.CubeCamera(.15,260,rt); c.updateCoordinateSystem&&(c.coordinateSystem=renderer.coordinateSystem,c.updateCoordinateSystem()); return {rt,c}; }); let _cub=0,_fac=0,_posC=new THREE.Vector3(1e9,0,0),_pret=false; uEnv.value=CUBES[0].rt.texture;
const HORS_REFLET=new Set();     // ce qui ne se voit pas dans les reflets (particules, pluie)
function faceReflet(p){ const C=CUBES[1-_cub]; if(_fac===0){ _posC.copy(p); C.c.position.copy(p); C.c.updateMatrixWorld(true); } const cam=C.c.children[_fac]; for(const o of HORS_REFLET) o._v=o.visible,o.visible=false; renderer.setRenderTarget(C.rt,_fac); renderer.render(scene,cam); renderer.setRenderTarget(null); for(const o of HORS_REFLET) o.visible=o._v; if(++_fac===6){ _fac=0; _cub=1-_cub; uEnv.value=CUBES[_cub].rt.texture; _pret=true; } }
let _W=0,_H=0,_im=0, EXPO=1;
const EXPOSITION={v:1.5,cible:1.5};
function image(_y,fondu,avecArme,dt=.016){
  const W=innerWidth,H=innerHeight; if(W!==_W||H!==_H){ _W=W;_H=H; renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5)); renderer.setSize(W,H,false); } const pr=renderer.getPixelRatio(); renderer.info.reset(); cibles(W*pr,H*pr); _im++;
  const cam=camera; cam.aspect=W/H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); uHaut.value=RT.h; const cp=cam.position; visibles(cp.x,cp.y-1.55,cp.z); remplirObjets(); for(const h of HERBE) h.o.visible=h.c.distanceTo(cp)<h.r+17; majAmpoules();
  // œil : il s'habitue à la lumière du lieu
  { // l'œil s'adapte à l'endroit où l'on est et à celui que l'on regarde
    LUM(cp.x,cp.y-1.5,cp.z,_w); let l=.35*_w.x+.45*_w.y+.2*_w.z; camera.getWorldDirection(_w); const dr=rayon(cp.x,cp.y,cp.z,_w.x,_w.y,_w.z,8,false), av=Math.max(0,Math.min(8,dr)-.6); if(av>.5){ const vx=cp.x+_w.x*av,vy=cp.y-1.2+_w.y*av,vz=cp.z+_w.z*av; LUM(vx,vy,vz,_w); l=l*.4+(.35*_w.x+.45*_w.y+.2*_w.z)*.6; } l+=uTorche.C.value.x>0?.035:0; EXPOSITION.cible=REGLAGES.exposition*borne(.30/(l+.055),.62,2.5); const d=EXPOSITION.cible-EXPOSITION.v; EXPOSITION.v+=d*Math.min(1,dt*(d<0?2.6:.9));
    // brume : prend la couleur et la force de la lumière alentour
    const g=.33*(_w.x+_w.y+_w.z), k=REGLAGES.voile; uBrume.value.x+=((_w.x*.6+g*.4)*k+.0012-uBrume.value.x)*Math.min(1,dt*2.5); uBrume.value.y+=((_w.y*.6+g*.4)*k+.0014-uBrume.value.y)*Math.min(1,dt*2.5); uBrume.value.z+=((_w.z*.6+g*.4)*k+.0015-uBrume.value.z)*Math.min(1,dt*2.5); uBrume.value.w=REGLAGES.brume; scene.fog.color.setRGB(uBrume.value.x,uBrume.value.y,uBrume.value.z); scene.fog.density=uBrume.value.w; }
  // reflet d'ambiance
  if(!_pret||cp.distanceTo(_posC)>14&&_fac===0){ if(!_pret||cp.distanceTo(_posC)>40){ _fac=0; for(let i=0;i<6;i++) faceReflet(cp); } } if(niveau>0||_im%2) faceReflet(cp);
  // ombres dans le faisceau de la torche : personnages, meubles, portes
  if(uTorche.C.value.x>0){ camOmb.position.copy(uTorche.P.value); _v.copy(uTorche.P.value).add(uTorche.D.value); camOmb.up.set(0,1,0); camOmb.lookAt(_v); camOmb.updateMatrixWorld(); uTorche.ok.value=0; for(const o of OMBRES){ o._m=o.material; o.material=o.userData.omb; } for(const a of ACTEURS_OMBRE){ a._m=a.material; a.material=matOmbre; } renderer.setRenderTarget(RT.o); renderer.clear(); renderer.render(scene,camOmb); for(const o of OMBRES) o.material=o._m; for(const a of ACTEURS_OMBRE) a.material=a._m; uTorche.M.value.multiplyMatrices(camOmb.projectionMatrix,camOmb.matrixWorldInverse); uTorche.ok.value=1; } else uTorche.ok.value=0;
  renderer.setRenderTarget(RT.m); renderer.render(scene,cam);
  if(avecArme){ camArme.aspect=W/H; camArme.updateProjectionMatrix(); uRot.value.setFromMatrix4(cam.matrixWorld); renderer.autoClear=false; renderer.clearDepth(); renderer.render(sceneArme,camArme); renderer.autoClear=true; }
  let s=RT.m; RT.b.forEach((b,i)=>{ mBas.uniforms.t.value=s.texture;mBas.uniforms.p.value.set(1/s.width,1/s.height);mBas.uniforms.k.value=i?0:1;passe(mBas,b);s=b; }); renderer.autoClear=false; for(let i=RT.b.length-1;i>0;i--){ mHaut.uniforms.t.value=RT.b[i].texture;mHaut.uniforms.p.value.set(1/RT.b[i].width,1/RT.b[i].height);mHaut.uniforms.k.value=.85;passe(mHaut,RT.b[i-1]); } renderer.autoClear=true;
  const U=mFin.uniforms,R=REGLAGES; U.t.value=RT.m.texture;U.h.value=RT.b[0].texture;U.a.value.set(EXPOSITION.v,R.halo*.30,R.contraste,R.vignettage);U.b.value.set(R.saturation,R.grain,NIVEAUX[niveau].def<1?.55:.25,0);U.g.value.set(R.delavage,R.jauni,0,0);U.fx.value.copy(FX);U.fd.value=fondu;U.p.value.set(1/RT.w,1/RT.h);
  passe(mFin,null);
}
const ACTEURS_OMBRE=new Set(), uRot={value:new THREE.Matrix3()};
// qualité automatique : l'image s'allège si la machine peine, remonte quand elle a de la marge
const _qa={t:[],der:0,mauvais:9,quand:0};
function adapterQualite(now){ if(REGLAGES.qualite!=="auto"||document.hidden){_qa.t.length=0;return;} const T=_qa.t; if(T.length&&now-T[T.length-1]>250) T.length=0; T.push(now); if(T.length>50) T.shift(); if(T.length<50||now-_qa.der<1500) return; const dt=(now-T[0])/49, vise=1000/REGLAGES.imagesParSeconde; let n=niveau; if(dt>vise*1.22&&n>0){n--;_qa.mauvais=niveau;_qa.quand=now;} else if(dt<vise*1.06&&n<NIVEAUX.length-1&&(n+1<_qa.mauvais||now-_qa.quand>45000)) n++; if(n!==niveau){niveau=n;_qa.der=now;T.length=0;} }
