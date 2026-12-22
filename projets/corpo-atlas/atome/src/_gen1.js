const $=(s)=>document.querySelector(s),V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,petit=Math.min(innerWidth,innerHeight)<520;
let gr=7;const alea=()=>{gr=(gr+0x6D2B79F5)|0;let t=Math.imul(gr^gr>>>15,gr|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
const fr=(x,d=1)=>x.toFixed(d).replace('.',',');
const hex=(h)=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
const C=Object.fromEntries(Object.entries(Object.assign({peche:'#ffd8c9',vin:'#3d0c2c',jaune:'#ffc814',recep:'#3f63e6',h6:'#8fd0ff',ga:'#f2553d',gb:'#19a08f',gg:'#a6c93a',tete:'#fff3ea',phos:'#ff9f7a',queue:'#f2c98d',cyc:'#a457c9',pompe:'#d98ba8',bk:'#e39a56',oxy:'#d92b2b',azo:'#2342c7',soufre:'#e0b020',chlore:'#35c07a',carb:'#9db0c9',car2:'#8a1f5c',ampc:'#ff3f7f',prot:'#4d7ad6',ruban:'#8fa6e0',memb:'#f2c98d',cell:'#f6b9ae',noyau:'#b2608f',vesic:'#ffd05c',mito:'#e07a5f',nerf:'#f3d6c4',sang:'#d4252a',sucre:'#49b36b',ion:'#2ea8ff',acide:'#ff7a3d',eau:'#9fd8ff',os:'#efe3cf'},window.PAL||{})).map(([k,v])=>[k,hex(v)]));

/* ---------- moteur : tout est écrit dans un tampon couleur + normale + profondeur, puis éclairé en une passe ---------- */
const rendu=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});rendu.autoClear=false;
$('#scene').prepend(rendu.domElement);
let cible;const cam=new THREE.PerspectiveCamera(32,1,1,1000);cam.up.set(0,0,1);
const T0=performance.now(),NG=8;
const COM=`uniform mat4 uG[${NG}];uniform float uS[${NG}];uniform float uT,uH;`;
const SORT=`layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;`;
const groupes=()=>({uG:{value:Array.from({length:NG},()=>new THREE.Matrix4())},uS:{value:new Array(NG).fill(1)},uT:{value:1},uH:{value:0},uCut:{value:V(0,0,1e6)},uAg:{value:1},uPres:{value:0},uFen:{value:new THREE.Vector4(0,0,0,0)}});
/* sphères exactes (une facette par atome, intersection calculée par pixel) */
function spheres(L,U){
  const n=L.length,g=new THREE.InstancedBufferGeometry();g.instanceCount=n;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  const a=new Float32Array(n*4),b=new Float32Array(n*4),c=new Float32Array(n*4),p=new Float32Array(n*3);
  L.forEach((s,i)=>{const q=s.q||s.p;a.set([...s.p,s.r],i*4);b.set([...q,s.g||0],i*4);c.set([...s.c,((s.id||0)%250+2)/255],i*4);p.set(s.l?[s.l[0],s.l[1],s.k||0]:[1e5,0,s.k||0],i*3)});
  g.setAttribute('aA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('aB',new THREE.InstancedBufferAttribute(b,4));g.setAttribute('aC',new THREE.InstancedBufferAttribute(c,4));g.setAttribute('aL',new THREE.InstancedBufferAttribute(p,3));
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,vertexShader:`${COM}uniform vec3 uCut;uniform float uAg;uniform vec4 uFen;in vec4 aA,aB,aC;in vec3 aL;out vec3 vP;flat out vec3 vO;flat out float vR;flat out vec4 vC;
void main(){int g=int(aB.w+.5);vec3 q=mix(aB.xyz,aA.xyz,uT);float f=fract(sin(dot(aA.xyz,vec3(12.98,78.2,37.7)))*43758.5)*6.283;
q+=aL.z*vec3(sin(uH*1.7+f),cos(uH*1.3+f*2.),sin(uH*1.1+f*3.));
vec4 w=uG[g]*vec4(q,1.);vec3 c=(viewMatrix*w).xyz;float r=aA.w*uS[g]*uAg;
if(aL.x<9e4)r*=1.-smoothstep(uCut.z,uCut.z+.4,dot(aL.xy,uCut.xy));
if(uFen.w>0.&&g==1){vec3 o=(viewMatrix*vec4(uFen.xyz,1.)).xyz,h=normalize(o);float a=dot(c,h);if(a<length(o)-1.5)r*=smoothstep(uFen.w,uFen.w+1.6,length(c-h*a)+max(0.,length(o)-a-1.5)*.12);}
float d=length(c);vec3 f0=-c/d,x=normalize(cross(vec3(0,1,0),f0)),y=cross(f0,x);float k=r*d/sqrt(max(d*d-r*r,1e-4));
vP=c+(x*position.x+y*position.y)*k*1.01;vO=c;vR=r;vC=aC;gl_Position=r<=0.||-c.z<r?vec4(2,2,2,1):projectionMatrix*vec4(vP,1.);}`,
fragmentShader:`uniform mat4 projectionMatrix;in vec3 vP;flat in vec3 vO;flat in float vR;flat in vec4 vC;${SORT}
void main(){vec3 d=normalize(vP);float b=dot(d,vO),h=b*b-dot(vO,vO)+vR*vR;if(h<0.)discard;vec3 p=d*(b-sqrt(h));vec3 n=(p-vO)/vR;vec4 c=projectionMatrix*vec4(p,1.);gl_FragDepth=c.z/c.w*.5+.5;oC=vC;oN=vec4(n*.5+.5,1.);}`});
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;return o}
/* bâtonnets : extrémités dans les deux états */
function batons(L,U,ray=.17){
  const g=new THREE.InstancedBufferGeometry(),s=new THREE.CylinderGeometry(1,1,1,14,1,true);g.index=s.index;g.setAttribute('position',s.attributes.position);g.instanceCount=L.length;
  const A=(k,n)=>g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((b)=>b[k])),n));A('a0',3);A('a1',3);A('b0',3);A('b1',3);A('c',4);A('g',1);if(L[0]&&L[0].rr!==undefined)A('rr',1);
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,defines:L[0]&&L[0].rr!==undefined?{RAY:ray.toFixed(3),RR:1}:{RAY:ray.toFixed(3)},side:THREE.DoubleSide,vertexShader:`${COM}in vec3 a0,a1,b0,b1;in vec4 c;in float g;
#ifdef RR
in float rr;
#else
const float rr=1.;
#endif
out vec3 vN;flat out vec4 vC;
void main(){int k=int(g+.5);vec3 p=(viewMatrix*uG[k]*vec4(mix(b0,a0,uT),1.)).xyz,q=(viewMatrix*uG[k]*vec4(mix(b1,a1,uT),1.)).xyz,z=normalize(q-p),x=normalize(cross(z,abs(z.y)<.9?vec3(0,1,0):vec3(1,0,0))),y=cross(z,x);
vN=x*position.x+y*position.z;vC=c;vec3 v=mix(p,q,position.y+.5)+vN*RAY*rr*uS[k];gl_Position=uS[k]<=0.?vec4(2,2,2,1):projectionMatrix*vec4(v,1.);}`,
fragmentShader:`in vec3 vN;flat in vec4 vC;${SORT}void main(){oC=vC;oN=vec4(normalize(vN)*.5+.5,1.);}`}));o.frustumCulled=false;return o}
/* ruban du squelette protéique, deux états */
function ruban(P,Q,coul,U,idr){
  const N=P.length;if(N<5)return null;const seg=6,cote=10,S=[P,Q].map((R)=>{
    const vs=R.map((p)=>V(...p)),h=vs.map((p,i)=>{let e=0;for(const d of[-3,-2,-1,0])if(vs[i+d]&&vs[i+d+3]&&vs[i+d].distanceTo(vs[i+d+3])<6.3)e=1;return e});
    const w=vs.map((p,i)=>{const a=vs[Math.max(0,i-1)],b=vs[Math.min(N-1,i+1)],t=b.clone().sub(a),bi=a.clone().add(b).sub(p.clone().multiplyScalar(2));return t.cross(bi).normalize()});
    for(let i=1;i<N;i++)if(!(h[i]&&h[i-1])&&w[i].dot(w[i-1])<0)w[i].negate();
    const c=new THREE.CatmullRomCurve3(vs,false,'centripetal'),pos=[],nor=[];
    for(let i=0;i<=(N-1)*seg;i++){const u=i/((N-1)*seg),f=u*(N-1),k=Math.min(N-2,Math.floor(f)),e=f-k,p=c.getPoint(u),t=c.getTangent(u),W=w[k].clone().lerp(w[k+1],e);W.addScaledVector(t,-W.dot(t)).normalize();const B=t.clone().cross(W),H=mix(h[k],h[k+1],sm(0,1,e)),la=mix(.26,1.05,H),ep=.24;
      for(let j=0;j<=cote;j++){const a=j/cote*Math.PI*2,x=Math.cos(a),y=Math.sin(a);const o=p.clone().addScaledVector(W,x*la).addScaledVector(B,y*ep);pos.push(o.x,o.y,o.z);const n=W.clone().multiplyScalar(x/la).addScaledVector(B,y/ep).normalize();nor.push(n.x,n.y,n.z)}}
    return{pos,nor}});
  const ix=[],col=[];for(let i=0;i<=(N-1)*seg;i++)for(let j=0;j<=cote;j++){col.push(...coul[Math.min(N-1,Math.round(i/seg))],(idr%250+2)/255);if(i<(N-1)*seg&&j<cote){const a=i*(cote+1)+j,b=a+cote+1;ix.push(a,b,a+1,b,b+1,a+1)}}
  const g=new THREE.BufferGeometry();g.setIndex(ix);const A=(k,v,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(v,n));A('position',S[0].pos,3);A('pB',S[1].pos,3);A('nA',S[0].nor,3);A('nB',S[1].nor,3);A('cc',col,4);
  const o=new THREE.Mesh(g,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,side:THREE.DoubleSide,vertexShader:`${COM}in vec3 pB,nA,nB;in vec4 cc;out vec3 vN,vW;out vec4 vC;void main(){vN=mat3(viewMatrix)*mix(nB,nA,uT);vC=cc;vec4 v=viewMatrix*vec4(mix(pB,position,uT),1.);vW=v.xyz;gl_Position=projectionMatrix*v;}`,
fragmentShader:`uniform float uPres;in vec3 vN,vW;in vec4 vC;${SORT}void main(){if(-vW.z<uPres)discard;oC=vC;vec3 n=normalize(vN);if(dot(n,vW)>0.)n=-n;oN=vec4(n*.5+.5,1.);}`}));o.frustumCulled=false;return o}

/* passe d'occlusion ambiante, puis éclairage + traits de contour + brume */
const plein=new THREE.BufferGeometry();plein.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const camP=new THREE.Camera(),scP=new THREE.Scene(),quad=new THREE.Mesh(plein);quad.frustumCulled=false;scP.add(quad);
const UE={tC:{value:null},tN:{value:null},tD:{value:null},tA:{value:null},uP:{value:cam.projectionMatrix},uPx:{value:new THREE.Vector2()},uR:{value:1},uFond:{value:V(...C.peche)},uBr:{value:new THREE.Vector2(1,2)},uVoile:{value:0},uTrait:{value:1},uSaut:{value:1},uAO:{value:1}};
const LIRE=`uniform sampler2D tC,tN,tD,tA;uniform mat4 uP;uniform vec2 uPx,uBr;uniform float uR,uVoile,uTrait,uSaut,uAO;uniform vec3 uFond;in vec2 v;
float dist(vec2 u){float d=texture(tD,u).r;return d>=1.?1e6:uP[3][2]/(d*2.-1.+uP[2][2]);}
vec3 pos(vec2 u,float d){return vec3(d*(u*2.-1.+uP[2].xy)/vec2(uP[0][0],uP[1][1]),-d);}`;
const passe=(f)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:UE,vertexShader:`out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0,1);}`,fragmentShader:LIRE+f});
const mAO=passe(`out vec4 o;void main(){float d=dist(v);if(d>1e5){o=vec4(1);return;}vec3 p=pos(v,d),n=normalize(texture(tN,v).xyz*2.-1.);
float r0=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,oc=0.;const int N=${petit?14:22};
for(int i=0;i<N;i++){float t=(float(i)+.5)/float(N),a=r0+float(i)*2.4,R=uR*mix(.25,1.,step(.4,t))*(.25+.75*t);vec2 e=vec2(cos(a),sin(a))*sqrt(t)*R*vec2(uP[0][0],uP[1][1])*.5/d;
vec2 u=v+e;vec3 q=pos(u,dist(u))-p;float l=length(q);oc+=max(0.,dot(n,q)/(l+1e-4)-.12)*smoothstep(R*2.2,R*.4,l);}
o=vec4(clamp(1.-oc/float(N)*2.5,0.,1.));}`);
const mFin=passe(`out vec4 o;void main(){float d=dist(v);vec4 c=texture(tC,v);vec3 col=uFond;
float ao=0.,w=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 u=v+(vec2(i,j)+.5)*uPx*1.5;float k=abs(dist(u)-d)<uR*.6?1.:.02;ao+=texture(tA,u).r*k;w+=k;}ao/=w;float tr=texture(tN,v).a;ao=mix(1.,ao,uAO*(.35+.65*tr));
if(d<1e5){vec3 n=normalize(texture(tN,v).xyz*2.-1.);float l=dot(n,normalize(vec3(-.45,.7,.55)))*.5+.5;
vec3 omb=mix(vec3(.36,.16,.34),vec3(1),smoothstep(.12,.82,l)*.75+.25*n.z);col=c.rgb*omb*mix(vec3(.30,.10,.26),vec3(1),ao);
col+=pow(max(0.,dot(reflect(vec3(0,0,-1),n),normalize(vec3(-.45,.7,.55)))),26.)*.16*ao;
col=mix(col,uFond,smoothstep(uBr.x,uBr.y,d)*.88);}
float e=0.,ec=0.;for(int i=0;i<4;i++){vec2 u=v+vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0)*uPx*uTrait;float q=dist(u);float id=abs(texture(tC,u).a-c.a);
e=max(e,smoothstep(uSaut,uSaut*3.,q-d)*step(.002,id));ec=max(ec,smoothstep(uSaut*.25,uSaut*.8,q-d));}
if(d<1e5){float f=1.-smoothstep(uBr.x,uBr.y,d);col=mix(col,vec3(.17,.03,.13),max(e*.85,ec*.4)*(.25+.75*f)*tr);}
o=vec4(mix(col,uFond,uVoile),1.);}`);
let cibleA,W=1,H=1,qual=petit?1.4:1.6;
function taille(){const r=$('#scene').getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);const k=Math.min(qual,Math.max(devicePixelRatio*.95,1.3)),w=Math.round(W*k),h=Math.round(H*k);
  rendu.setPixelRatio(1);rendu.setSize(w,h,false);cible?.dispose();cibleA?.dispose();
  cible=new THREE.WebGLMultipleRenderTargets(w,h,2,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});cible.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
  cibleA=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false});
  UE.tC.value=cible.texture[0];UE.tN.value=cible.texture[1];UE.tD.value=cible.depthTexture;UE.tA.value=cibleA.texture;UE.uPx.value.set(1/w,1/h);UE.uTrait.value=Math.max(1,k*.8);cam.aspect=W/H}
addEventListener('resize',taille);

/* formes organiques : ellipsoïdes bosselés, instanciés (cellules, vésicules, mitochondries…) */
function blobs(L,U,seg=20){
  const g0=new THREE.SphereGeometry(1,seg,Math.round(seg*.6)),G=new THREE.InstancedBufferGeometry();
  G.index=g0.index;G.setAttribute('position',g0.attributes.position);G.setAttribute('normal',g0.attributes.normal);G.instanceCount=L.length;
  const A=(k,n,f)=>G.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(f)),n));
  A('o',3,(o)=>o.p);A('e',3,(o)=>o.e||[1,1,1]);A('c',4,(o)=>[...o.c,((o.id||0)%250+2)/255]);A('w',4,(o)=>[o.a||0,o.b||0,o.bosse??.12,o.g||0]);A('k',1,(o)=>[o.coupe?1:0]);
  const m=new THREE.Mesh(G,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,side:THREE.DoubleSide,
    vertexShader:`${COM}uniform vec3 uCut;in vec3 o,e;in vec4 c,w;in float k;out vec3 vN,vW,vP;flat out vec4 vC;flat out float vK;
float br(vec3 p,float f){return sin(p.x*3.1+f)*sin(p.y*2.7-f*1.3)*sin(p.z*3.4+f*.7);}
vec3 F(vec3 d){float k=1.+w.z*br(d*2.2+vec3(w.x,w.y,0.),w.x*3.);vec3 q=d*e*k;
 float a=w.x,ca=cos(a),sa=sin(a);return vec3(q.x*ca-q.y*sa,q.x*sa+q.y*ca,q.z)+o;}
void main(){int g=int(w.w+.5);vec3 a=F(position);float h=.05;
 vec3 X=F(normalize(position+vec3(h,0,0)))-a,Y=F(normalize(position+vec3(0,h,0)))-a,Z=F(normalize(position+vec3(0,0,h)))-a;
 vec3 n=normal.x*cross(Y,Z)+normal.y*cross(Z,X)+normal.z*cross(X,Y);
 vec4 w4=uG[g]*vec4(a,1.);vP=w4.xyz;vK=k;vec4 v=viewMatrix*w4;vW=v.xyz;vN=mat3(viewMatrix)*mat3(uG[g])*normalize(n);vC=c;
 gl_Position=uS[g]<=0.?vec4(2,2,2,1):projectionMatrix*v;}`,
    fragmentShader:`uniform vec3 uCut;in vec3 vN,vW,vP;flat in vec4 vC;flat in float vK;${SORT}
void main(){if(vK>.5&&dot(vP.xy,uCut.xy)>uCut.z)discard;oC=vC;vec3 n=normalize(vN);if(dot(n,vW)>0.)n=-n;oN=vec4(n*.5+.5,1.);}`}));
  m.frustumCulled=false;return m}
