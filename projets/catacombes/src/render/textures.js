/* Textures cuites sur le GPU au chargement : maçonnerie, dallage, roche.
   Périodiques, avec couleur + rugosité et relief dérivé. Une passe, puis zéro coût. */
import * as THREE from 'three';
const N=`
precision highp float; varying vec2 vUv; uniform float P; uniform vec4 S; uniform vec3 cA,cB,cM; uniform float seed;
float h1(vec2 p){ p=mod(p,P*64.); p+=seed; return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+17.3)); }
float vn(vec2 p,float per){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  #define H(a) h1(mod(i+a,per))
  return mix(mix(H(vec2(0.,0.)),H(vec2(1.,0.)),f.x),mix(H(vec2(0.,1.)),H(vec2(1.,1.)),f.x),f.y); }
float fb(vec2 p,float per){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p,per); p*=2.; per*=2.; a*=.5; } return s; }
float crack(vec2 p,float per){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)); vec2 o=h2(mod(i+g,per)); float d=length(g+o-f); if(d<a){b=a;a=d;} else if(d<b) b=d; } return b-a; }
/* blocs : renvoie distance au joint, identifiant */
vec3 bloc(vec2 u,float rows,float cols,float decal){ vec2 q=vec2(u.x*cols,u.y*rows); float r=floor(q.y); float k=h1(vec2(mod(r,rows),7.)); q.x+=decal*(mod(r,2.)*.5+k*.35);
  float c=floor(q.x), f=q.x-c; float l=.18*(h1(vec2(mod(c,cols),mod(r,rows)))-.5), n=.18*(h1(vec2(mod(c+1.,cols),mod(r,rows)))-.5);
  float x0=l,x1=1.+n; float id; if(f<x0){ c-=1.; x1=x0; x0=.18*(h1(vec2(mod(c,cols),mod(r,rows)))-.5)-1.; } else if(f>x1){ x0=x1; c+=1.; x1=2.+.18*(h1(vec2(mod(c+1.,cols),mod(r,rows)))-.5); }
  id=h1(vec2(mod(c,cols)+3.,mod(r,rows)+11.)); float dx=min(f-x0,x1-f)/cols, dy=min(fract(q.y),1.-fract(q.y))/rows; float R=.012; vec2 e=max(vec2(R)-vec2(dx,dy),0.); return vec3(R-length(e)+max(0.,min(dx,dy)-R),id,min(dx,dy)); }
`;
const SURF=`
void surf(vec2 u,out float H,out vec3 C,out float R){
  float mode=S.x; float big=fb(u*4.,4.), fin=fb(u*24.,24.), g=fb(u*70.,70.);
  vec2 w=u+(vec2(fb(u*9.,9.),fb(u*9.+31.,9.))-.5)*.012;
  if(mode<.5){                       // maçonnerie
    vec3 b=bloc(w,S.y,S.z,1.); float d=b.x+(fin-.5)*.009; float m=smoothstep(.0012,.0062,d); float bev=smoothstep(.002,.022,d);
    float ck=smoothstep(.05,.0,crack(w*7.+b.y*4.,7.))*smoothstep(.62,.8,b.y); float chip=smoothstep(.58,.7,fb(u*13.+5.,13.))*(1.-smoothstep(.01,.03,d));
    H=m*(.55+.3*bev+(b.y-.5)*.28)+(fin-.5)*.22*m+(g-.5)*.1-ck*.25-chip*.3;
    C=mix(cA,cB,clamp(b.y*.8+(big-.5)*.9,0.,1.)); C*=.72+.55*fin+.25*(g-.5); C=mix(C,cA*.45,ck*.7); C=mix(cM*(.7+.5*g),C,m);
    R=mix(.96,.74+.2*(1.-fin),m);
  } else if(mode<1.5){               // dallage
    vec3 b=bloc(w,S.y,S.z,S.w); float d=b.x+(fin-.5)*.007; float m=smoothstep(.0006,.0045,d); float bev=smoothstep(.001,.014,d);
    float ck=smoothstep(.045,.0,crack(w*6.+b.y*7.,6.))*smoothstep(.55,.7,b.y);
    H=m*(.6+.22*bev+(b.y-.5)*.3)+(big-.5)*.2+(fin-.5)*.16*m-ck*.3;
    C=mix(cA,cB,clamp(b.y+(big-.5)*.7,0.,1.)); C*=.75+.5*fin; C=mix(C,cM*.5,ck*.8); C=mix(cM*(.5+.6*g),C,m);
    R=mix(.95,.52+.36*fin+.1*(b.y-.5),m);
  } else {                           // roche, terre
    float c1=crack(w*5.,5.), c2=crack(w*13.+3.,13.); H=.5*smoothstep(0.,.35,c1)+.2*smoothstep(0.,.3,c2)+(fin-.5)*.5+(big-.5)*.5;
    C=mix(cA,cB,clamp(big*1.3-.15+(fin-.5)*.6,0.,1.))*(.6+.55*smoothstep(0.,.25,c1)); R=.82+.15*fin; }
}`;
const FC=N+SURF+`void main(){ float H,R; vec3 C; surf(vUv,H,C,R); gl_FragColor=vec4(sqrt(clamp(C,0.,1.)),R); }`;
/* Le relief est écrit une fois (16 bits sur deux canaux), puis la normale le relit trois fois.
   L'évaluer trois fois par pixel dans un seul shader faisait décrocher certaines cartes graphiques. */
const FH=N+SURF+`void main(){ float H,R; vec3 C; surf(vUv,H,C,R); float h=clamp((H+.6)/2.4,0.,1.)*255.; gl_FragColor=vec4(floor(h)/255.,fract(h),0.,1.); }`;
const FN=`precision highp float; varying vec2 vUv; uniform sampler2D tH; uniform float K; float h(vec2 o){ vec2 t=texture2D(tH,vUv+o/K).rg; return (t.r+t.g/255.)*2.4-.6; }
  void main(){ float a=h(vec2(0.)),b=h(vec2(1.,0.)),c=h(vec2(0.,1.)); vec3 n=normalize(vec3((a-b)*K*.0105,(a-c)*K*.0105,1.)); gl_FragColor=vec4(n*.5+.5,clamp(a,0.,1.)); }`;
export function makeTextures(renderer,size){
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1), sc=new THREE.Scene(), q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); sc.add(q);
  const VS='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const lin=h=>new THREE.Color(h);
  return function bake(o){
    const u={P:{value:1},S:{value:new THREE.Vector4(...o.s)},cA:{value:lin(o.a)},cB:{value:lin(o.b)},cM:{value:lin(o.m)},seed:{value:o.seed||0},K:{value:size},tH:{value:null}}; const gl=renderer.getContext(), px=new Uint8Array(4), pas=256;
    const relief=new THREE.WebGLRenderTarget(size,size,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});
    const out={}; for(const [k,f] of [['h',FH],['map',FC],['nrm',FN]]){
      const rt=k==='h'?relief:new THREE.WebGLRenderTarget(size,size,{wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,depthBuffer:false,anisotropy:renderer.capabilities.getMaxAnisotropy()>=8?8:4});
      const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false,blending:THREE.NoBlending}); q.material=m;
      /* par carreaux, en attendant la carte à chacun : jamais de long calcul d'un seul tenant */
      const n=Math.ceil(size/pas), mip=rt.texture.generateMipmaps; rt.scissorTest=true;
      for(let j=0;j<n;j++) for(let i=0;i<n;i++){ rt.scissor.set(i*pas,j*pas,pas,pas); rt.texture.generateMipmaps=mip&&i===n-1&&j===n-1; renderer.setRenderTarget(rt); renderer.render(sc,cam); renderer.setRenderTarget(rt); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); }
      rt.scissorTest=false; rt.texture.generateMipmaps=mip; renderer.setRenderTarget(null); m.dispose(); if(k==='h'){ u.tH.value=rt.texture; continue; } out[k]=rt.texture; out[k+'RT']=rt; }
    relief.dispose();
    out.dispose=()=>{ out.mapRT.dispose(); out.nrmRT.dispose(); }; return out; };
}
/* petit bruit partagé (RGBA 128², répétable) : détail des corps, flammes, eau, braises */
export function noiseTex(){
  const n=128,d=new Uint8Array(n*n*4); let s=1234567; const r=()=>((s=Math.imul(s^s>>>15,s|1)+0x6D2B79F5|0)>>>0)/4294967296;
  for(let c=0;c<4;c++){ const acc=new Float32Array(n*n); let amp=.5;
    for(let o=0,p=c===0?4:8;o<5&&p<=n;o++,p*=2,amp*=.55){ const g=new Float32Array(p*p).map(r), k=p/n;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const u=x*k,v=y*k,i=u|0,j=v|0; let a=u-i,b=v-j; a=a*a*(3-2*a); b=b*b*(3-2*b); const i1=(i+1)%p,j1=(j+1)%p;
        acc[y*n+x]+=amp*((g[j*p+i]*(1-a)+g[j*p+i1]*a)*(1-b)+(g[j1*p+i]*(1-a)+g[j1*p+i1]*a)*b); } }
    let mn=9,mx=-9; for(const v of acc){ if(v<mn)mn=v; if(v>mx)mx=v; } for(let i=0;i<n*n;i++) d[i*4+c]=255*(acc[i]-mn)/(mx-mn); }
  const t=new THREE.DataTexture(d,n,n); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true; return t;
}
