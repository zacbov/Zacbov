
/* =====================================================================
   IMAGE : une seule passe de scène en HDR, halo à plusieurs échelles, étalonnage, tenue de la fluidité
   (l'ancien halo dessinait toute la scène deux fois par image)
   RÉGLAGES
   expo   : luminosité générale (0.8 sombre à 1.4 claire)
   halo   : force du rayonnement (0 = aucun, conseillé 0.2 à 0.6) ; seuil : à partir de quelle lumière ça rayonne
   vign   : assombrissement des bords (0 à 0.6) ; grain : 0 à 0.06
   QUAL   : finesse maximale, ombres, et chaîne HDR pour chaque niveau */
const IMG={expo:.92,halo:.42,seuil:.92,vign:.42,grain:.028};
const QUAL=[{nom:"Légère",px:1.25,ombre:0,hdr:0},{nom:"Équilibrée",px:1.5,ombre:1024,hdr:1},{nom:"Belle",px:2,ombre:2048,hdr:1}];
const PARAM=new URLSearchParams(location.search);
function qualAuto(){if(matchMedia("(pointer: coarse)").matches)return 0;const g=ren.getContext(),x=g.getExtension("WEBGL_debug_renderer_info"),n=String(x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):"").toLowerCase();return/swiftshader|llvmpipe|software|mali|adreno|powervr/.test(n)?0:n.includes("intel")&&!n.includes("arc")?1:2}
let qual=PARAM.has("q")?+PARAM.get("q"):(()=>{try{const v=localStorage.getItem("goetia-image");return v===null?-1:+v}catch(e){return-1}})();if(!(QUAL[qual]))qual=qualAuto();
let HD=null,ech=1;const hdrOK=ren.capabilities.isWebGL2&&!!ren.getContext().getExtension("EXT_color_buffer_float");
const PQ=(fs,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:QVS,fragmentShader:fs,depthTest:false,depthWrite:false});
const HV={sc:new T.Scene(),cam:new T.OrthographicCamera(-1,1,1,-1,0,1)};HV.q=new T.Mesh(new T.PlaneGeometry(2,2));HV.q.frustumCulled=false;HV.sc.add(HV.q);
const M_BAS=PQ(`uniform sampler2D tex;uniform vec2 px;uniform float seuil;varying vec2 vUv;
vec3 p(vec2 o){vec3 c=texture2D(tex,vUv+o*px).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=clamp(c,0.,12.);if(seuil>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(seuil,seuil*1.9,l)/(1.+l*.25);}return c;}
void main(){gl_FragColor=vec4(p(vec2(0.))*.25+(p(vec2(1.,1.))+p(vec2(-1.,1.))+p(vec2(1.,-1.))+p(vec2(-1.,-1.)))*.125+(p(vec2(1.8,0.))+p(vec2(-1.8,0.))+p(vec2(0.,1.8))+p(vec2(0.,-1.8)))*.0625,1.);}`,{tex:{value:null},px:{value:new T.Vector2()},seuil:{value:0}});
const M_HAUT=PQ(`uniform sampler2D tex,sup;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;c+=texture2D(tex,vUv+vec2(float(x),float(y))*px).rgb*w;}gl_FragColor=vec4(c*.9+texture2D(sup,vUv).rgb,1.);}`,{tex:{value:null},sup:{value:null},px:{value:new T.Vector2()}});
const M_FIN=PQ(`uniform sampler2D tex,halo;uniform float k,expo,t,vign,grain,asp,coup;uniform vec3 froid,chaud;varying vec2 vUv;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec2 c=vUv-.5;float ca=.0012+coup*.006;vec3 a=vec3(texture2D(tex,vUv+c*ca).r,texture2D(tex,vUv).g,texture2D(tex,vUv-c*ca).b)+texture2D(halo,vUv).rgb*k;
if(!(a.r+a.g+a.b<1e5))a=vec3(0.);a=aces(max(a,0.)*expo/.6);float l=dot(a,vec3(.21,.72,.07));a=mix(vec3(l),a,1.1);a+=froid*(1.-l)*(1.-l)+chaud*smoothstep(.5,1.,l);
a*=1.-vign*smoothstep(.32,.95,length(c*vec2(asp,1.)));a+=(h(vUv*1871.+fract(t)*57.)-.5)*grain*(1.-.6*l);gl_FragColor=vec4(a,1.);}`,
{tex:{value:null},halo:{value:null},k:{value:IMG.halo},expo:{value:IMG.expo},t:{value:0},vign:{value:IMG.vign},grain:{value:IMG.grain},asp:{value:1},coup:{value:0},froid:{value:new T.Color(-.008,0,.022)},chaud:{value:new T.Color(.02,.008,-.014)}});
initBloom=function(){};
function tailleImage(){const Q=QUAL[qual];ren.setPixelRatio(Math.min(devicePixelRatio||1,Q.px)*ech);ren.setSize(innerWidth,innerHeight);
if(HD){HD.sc.dispose();HD.b.forEach(x=>x.dispose());HD.h.forEach(x=>x.dispose());HD=null}
fine=!!Q.ombre;ren.toneMapping=Q.hdr&&hdrOK?T.NoToneMapping:T.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true)});
if(Q.hdr&&hdrOK){const v=ren.getDrawingBufferSize(new T.Vector2()),o={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter};let w=v.x,h=v.y;
HD={sc:new T.WebGLMultisampleRenderTarget(w,h,o),b:[],h:[]};HD.sc.samples=4;for(let i=0;i<5;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);const q=Object.assign({depthBuffer:false},o);HD.b.push(new T.WebGLRenderTarget(w,h,q));if(i<4)HD.h.push(new T.WebGLRenderTarget(w,h,q))}M_FIN.uniforms.asp.value=innerWidth/innerHeight}}
const passe=(m,cible)=>{HV.q.material=m;ren.setRenderTarget(cible);ren.render(HV.sc,HV.cam)};
let coup=0,imgN=0;
renderFrame=function(){if(fine&&(qual===2||imgN++%2===0))ren.shadowMap.needsUpdate=true;
if(!HD){ren.setRenderTarget(null);ren.render(scene,cam);return}
ren.setRenderTarget(HD.sc);ren.render(scene,cam);ren.shadowMap.needsUpdate=false;let src=HD.sc;
HD.b.forEach((b,i)=>{const u=M_BAS.uniforms;u.tex.value=src.texture;u.px.value.set(1/src.width,1/src.height);u.seuil.value=i?0:IMG.seuil;passe(M_BAS,b);src=b});
for(let i=3;i>=0;i--){const u=M_HAUT.uniforms;u.tex.value=src.texture;u.sup.value=HD.b[i].texture;u.px.value.set(1/src.width,1/src.height);passe(M_HAUT,HD.h[i]);src=HD.h[i]}
const f=M_FIN.uniforms;f.tex.value=HD.sc.texture;f.halo.value=src.texture;f.k.value=IMG.halo/3;f.t.value=U.uTime.value;coup*=.9;f.coup.value=coup;passe(M_FIN,null)};
/* Résolution dynamique : baisse vite, remonte prudemment (l'attente double à chaque baisse) ; au plancher, passe au niveau inférieur. */
const FL={s:0,n:0,bas:-99,att:5,pl:0,fige:PARAM.get("dyn")==="0"};
function mesurer(ms,t){if(FL.fige||document.hidden||ms>400||t<4)return;FL.s+=ms;if(++FL.n<45)return;const m=FL.s/FL.n;FL.s=FL.n=0;if(PARAM.has("ips"))$("dbg").textContent=m.toFixed(1)+" ms · ×"+ech.toFixed(1)+" · "+QUAL[qual].nom;
if(m>21.5){if(ech>.6){ech=Math.max(.6,ech-(m>30?.2:.1));FL.bas=t;FL.att=Math.min(60,FL.att*2);tailleImage()}else if(m>26&&++FL.pl>1&&qual>0){FL.pl=0;qual--;ech=1;tailleImage();ombres()}}
else if(m<17.4&&ech<1&&t-FL.bas>FL.att){ech=Math.min(1,ech+.1);FL.bas=t;tailleImage()}}

function ombres(){LV.children.forEach(o=>{if(o.isDirectionalLight){o.castShadow=fine;if(fine&&o.shadow.mapSize.x!==QUAL[qual].ombre){o.shadow.mapSize.set(QUAL[qual].ombre,QUAL[qual].ombre);if(o.shadow.map){o.shadow.map.dispose();o.shadow.map=null}}}});ren.shadowMap.needsUpdate=true}

/* ----- CAMÉRA : cadrage automatique entre les barres, puis glisser, pincer, tourner -----
   VUE.incl : inclinaison (0.6 rasante à 1.35 presque verticale) ; zmin / zmax : bornes du zoom */
const VUE={incl:.98,zmin:.42,zmax:1.25,lacet:0,z:1,px:0,pz:0,d:24,cx:0,cz:0,L:0,I:.98,D:24,X:0,Z:0};
const vp=new T.Vector3(),vd=new T.Vector3();
const poser=(d,l,i,x,z)=>{cam.position.set(x+Math.sin(l)*Math.cos(i)*d,Math.sin(i)*d,z+Math.cos(l)*Math.cos(i)*d);cam.lookAt(x,0,z);cam.updateMatrixWorld()};
fit=function(){const w=innerWidth,h=innerHeight,haut=w/h<.8;cam.aspect=w/h;cam.fov=haut?46:40;cam.near=3;cam.far=170;/* near élevé : la profondeur n'a que 16 bits dans la cible HDR */cam.updateProjectionMatrix();VUE.L=haut?Math.PI/2:0;VUE.I=haut?1.12:.98;
/* zone libre, en fractions d'écran : sous l'en-tête, au-dessus des cartes */
const H=haut?200/h:Math.min(.2,122/h),B=haut?206/h:(h<=520?92:140)/h,x1=.94,yh=1-2*H,yb=-1+2*B;let a=8,b=90,mx=GW*CS/2+1.2,mz=GH*CS/2+1.1;
const essai=d=>{let X=0,Z=0;for(let k=0;k<16;k++){poser(d,VUE.L,VUE.I,X,Z);let u=-9,v=9;for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]]){vp.set(i*mx,0,j*mz).project(cam);u=Math.max(u,vp.y);v=Math.min(v,vp.y)}const e=(u+v)/2-(yh+yb)/2,p=e*d*.3;X+=-Math.sin(VUE.L)*p;Z+=-Math.cos(VUE.L)*p}
poser(d,VUE.L,VUE.I,X,Z);let ok=true;for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]]){vp.set(i*mx,0,j*mz).project(cam);if(Math.abs(vp.x)>x1||vp.y>yh+.03||vp.y<yb-.03)ok=false}return[ok,X,Z]};
for(let k=0;k<22;k++){const m=(a+b)/2;essai(m)[0]?b=m:a=m}const r=essai(b);VUE.D=b;VUE.X=r[1];VUE.Z=r[2];tailleImage();cadrer(9)};
let derive=0;
function cadrer(dt){const k=1-Math.exp(-9*dt),acc=document.body.classList.contains("accueil");VUE.px=Math.max(-13,Math.min(13,VUE.px));VUE.pz=Math.max(-9,Math.min(9,VUE.pz));
if(acc){derive+=Math.min(dt,.05)*.05;poser(19,.6+Math.sin(derive)*.5,.62,-3,0)}else{VUE.d+=(VUE.D*VUE.z-VUE.d)*k;VUE.cx+=(VUE.X*Math.min(1,VUE.z)+VUE.px-VUE.cx)*k;VUE.cz+=(VUE.Z*Math.min(1,VUE.z)+VUE.pz-VUE.cz)*k;poser(VUE.d,VUE.L+VUE.lacet,VUE.I,VUE.cx,VUE.cz)}camBase.copy(cam.position)}
fit();
