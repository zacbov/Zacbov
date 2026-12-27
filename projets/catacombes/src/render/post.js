/* Chaîne d'image : HDR + profondeur → occlusion → halo conservatif → lumière dans la brume,
   brouillard de guerre reconstruit en espace monde, courbe de tons, étalonnage. */
import * as THREE from 'three';
import {MW} from '../game/logic.js';
import {flag,MODE} from '../engine/config.js';
import {SH} from './bake.js';
const VS='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const NL=8;
export class Post{
  constructor(renderer){ this.r=renderer; this.sc=new THREE.Scene(); this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1); this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); this.q.frustumCulled=false; this.sc.add(this.q); this.levels=[];
    const mat=(u,f,d)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false,defines:d||{}});
    this.mAO=mat({tD:{value:null},uIP:{value:new THREE.Matrix4()},uP:{value:new THREE.Matrix4()},uPx:{value:new THREE.Vector2()}},`
      varying vec2 vUv; uniform sampler2D tD; uniform mat4 uIP,uP; uniform vec2 uPx; vec3 vp(vec2 u){ vec4 p=uIP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec3 p=vp(vUv); vec3 a=vp(vUv+vec2(uPx.x,0.))-p,a2=p-vp(vUv-vec2(uPx.x,0.)),b=vp(vUv+vec2(0.,uPx.y))-p,b2=p-vp(vUv-vec2(0.,uPx.y)); if(abs(a2.z)<abs(a.z))a=a2; if(abs(b2.z)<abs(b.z))b=b2; vec3 n=normalize(cross(a,b));
        vec2 q=floor(mod(gl_FragCoord.xy,4.)); float ro=(q.x*4.+q.y)*.3927*1.7; float o=0.; float R=.62; vec2 sc=R*vec2(uP[0][0],uP[1][1])/-p.z*.5;
        for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.; float an=ro+float(i)*2.399; vec3 s=vp(vUv+vec2(cos(an),sin(an))*sc*f)-p; float d=length(s); o+=max(0.,dot(n,s)/(d+.001)-.12)*smoothstep(R*1.6,R*.4,d); }
        gl_FragColor=vec4(clamp(1.-o*.21,0.,1.)); }`);
    this.mDown=mat({t:{value:null},px:{value:new THREE.Vector2()},K:{value:0}},`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float K; vec3 s(vec2 o){ vec3 c=min(texture2D(t,vUv+o*px).rgb,vec3(24.)); return c; } vec4 w(vec3 c){ float k=K>.5?1./(1.+max(c.r,max(c.g,c.b))):1.; return vec4(c*k,k); }
      void main(){ vec4 a=w(s(vec2(-1.,-1.)))+w(s(vec2(1.,-1.)))+w(s(vec2(-1.,1.)))+w(s(vec2(1.,1.)))+w(s(vec2(0.)))*2.+w(s(vec2(-2.,0.)))*.5+w(s(vec2(2.,0.)))*.5+w(s(vec2(0.,2.)))*.5+w(s(vec2(0.,-2.)))*.5; gl_FragColor=vec4(a.rgb/a.a,1.); }`);
    this.mUp=mat({t:{value:null},h:{value:null},px:{value:new THREE.Vector2()},m:{value:.62}},`varying vec2 vUv; uniform sampler2D t,h; uniform vec2 px; uniform float m; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv).rgb*4.; c+=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*2.; c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb; gl_FragColor=vec4(mix(texture2D(h,vUv).rgb,c/16.,m),1.); }`);
    this.mFin=mat({tC:{value:null},tD:{value:null},tB:{value:null},tA:{value:null},tV:{value:null},uNoise:SH.noise,uTime:SH.time,uIVP:{value:new THREE.Matrix4()},uEye:{value:new THREE.Vector3()},uPxA:{value:new THREE.Vector2()},uRes:{value:new THREE.Vector2()},
      uL:{value:Array.from({length:NL},()=>new THREE.Vector4())},uLc:{value:Array.from({length:NL},()=>new THREE.Vector3())},uFog:{value:new THREE.Color()},uGrade:{value:new THREE.Vector3(1,1,1)},uExp:{value:1},uBloom:{value:flag('bloom',true)?.15:0},uAOk:{value:1},uSc:{value:flag('vol',true)?1:0},uHurt:{value:0},uFlash:{value:0},uVign:{value:1},uDes:{value:0},uFogOn:{value:flag('fog',true)?1:0}},`
      varying vec2 vUv; uniform sampler2D tC,tD,tB,tA,tV,uNoise; uniform mat4 uIVP; uniform vec3 uEye,uGrade,uFog; uniform vec2 uPxA,uRes; uniform vec4 uL[${NL}]; uniform vec3 uLc[${NL}]; uniform float uTime,uExp,uBloom,uAOk,uSc,uHurt,uFlash,uVign,uDes,uFogOn;
      vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081; v=a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.); }
      void main(){ vec2 c=vUv-.5; float ca=.0011*dot(c,c)*4.+uHurt*.004; vec3 col=vec3(texture2D(tC,vUv+c*ca).r,texture2D(tC,vUv).g,texture2D(tC,vUv-c*ca).b); col=clamp(col,0.,60.);
        float z=texture2D(tD,vUv).r; vec4 w=uIVP*vec4(vec3(vUv,z)*2.-1.,1.); vec3 P=w.xyz/w.w;
        #ifdef AO
          float o=0.,sw=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 u=vUv+(vec2(float(x),float(y))-.5)*uPxA; float d=abs(texture2D(tD,u).r-z); float k=1./(1.+d*9000.); o+=texture2D(tA,u).r*k; sw+=k; } o/=sw; float lu=dot(col,vec3(.3,.6,.1)); col*=mix(1.,mix(o,1.,smoothstep(.5,3.,lu)),uAOk);
        #endif
        vec2 V=texture2D(tV,clamp(P.xz/${MW}.,0.,1.)).rg; float vis=mix(1.,V.r,uFogOn), seen=mix(1.,V.g,uFogOn); vec2 out2=step(vec2(0.),P.xz)*step(P.xz,vec2(${MW}.)); seen*=out2.x*out2.y; 
        float gl=dot(col,vec3(.25,.6,.15)); vec3 mem=vec3(gl)*vec3(.55,.72,1.15)*.85+uFog*.03; vec3 cl=mix(mem*seen,col,smoothstep(.0,1.,vis)); cl*=smoothstep(-2.2,-.25,P.y);
        /* lumière dans l'air : intégrale exacte d'une source ponctuelle le long du regard */
        #ifdef AIR
        vec3 D=P-uEye; float L=length(D); D/=L; vec3 air=vec3(0.); float haze=.55+.9*texture2D(uNoise,P.xz*.05+uTime*vec2(.008,.005)).r;
        for(int i=0;i<${NL};i++){ if(uL[i].w<=0.) continue; vec3 q=uEye-uL[i].xyz; float b=dot(D,q), h=sqrt(max(0.,dot(q,q)-b*b)+(i==0?.9:.12)); air+=uLc[i]*(atan((L+b)/h)-atan(b/h))/h*smoothstep(uL[i].w,0.,h); }
        cl+=air*haze*uSc*mix(.12*seen,1.,vis);
        #endif
        cl=mix(cl,texture2D(tB,vUv).rgb,uBloom);
        cl*=uExp; float r=length(c*vec2(min(1.25,uRes.x/uRes.y),1.)); cl*=mix(1.,smoothstep(.95,.28,r),.78*uVign);
        vec3 t=aces(cl*uGrade); float l=dot(t,vec3(.3,.59,.11)); t=mix(vec3(l),t,1.10-uDes); t+=(vec3(-.001,.0015,.006))*(1.-l)*(1.-l)*uVign; t=mix(t,t*t*(3.-2.*t),.18);
        t=mix(t,vec3(.62,.05,.02)*(.4+l),uHurt*smoothstep(.2,.75,r)); t+=vec3(1.,.93,.8)*uFlash*.16; t=pow(max(t,0.),vec3(1./2.2));
        float g=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; t+=g*(.028*(1.-l)+.004); gl_FragColor=vec4(t,1.); }`,{});
    this.mBlit=mat({t:{value:null}},'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,vUv); }');
    this.vis=new Uint8Array(MW*MW*4); this.tV=new THREE.DataTexture(this.vis,MW,MW); this.tV.magFilter=this.tV.minFilter=THREE.LinearFilter; this.tV.needsUpdate=true; this.mFin.uniforms.tV.value=this.tV; this.fv=new Float32Array(MW*MW); this.fs=new Float32Array(MW*MW); }
  tier(T){ this.T=T; const d=this.mFin.defines; if(T.ao&&flag('ao',true)) d.AO=''; else delete d.AO; if(MODE.simple) delete d.AIR; else d.AIR=''; this.mFin.needsUpdate=true; }
  size(w,h){ for(const k of ['main','ao']) if(this[k]) this[k].dispose(); for(const l of this.levels){ l.a.dispose(); l.b.dispose(); } const g=this.r.getContext(), HDR=g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float')?THREE.HalfFloatType:THREE.UnsignedByteType, o={type:HDR,depthBuffer:false};
    const dt=new THREE.DepthTexture(w,h); dt.type=THREE.UnsignedIntType; this.main=new THREE.WebGLRenderTarget(w,h,{type:HDR,samples:this.T.msaa,depthTexture:dt}); this.ao=new THREE.WebGLRenderTarget(Math.max(1,w>>1),Math.max(1,h>>1),{depthBuffer:false}); this.levels=[]; let a=w,b=h; for(let i=0;i<this.T.bloom;i++){ a=Math.max(2,a>>1); b=Math.max(2,b>>1); this.levels.push({a:new THREE.WebGLRenderTarget(a,b,o),b:new THREE.WebGLRenderTarget(a,b,o),w:a,h:b}); } this.w=w; this.h=h; }
  fog(G,dt){ const k=1-Math.exp(-dt*9), n=MW*MW, d=this.vis; for(let i=0;i<n;i++){ this.fv[i]+=(G.vis[i]-this.fv[i])*k; this.fs[i]+=(G.seen[i]-this.fs[i])*k*.6; d[i*4]=this.fv[i]*255; d[i*4+1]=this.fs[i]*255; } this.tV.needsUpdate=true; }
  resetFog(){ this.fv.fill(0); this.fs.fill(0); }
  pass(m,rt){ this.q.material=m; this.r.setRenderTarget(rt); this.r.render(this.sc,this.cam); }
  render(scene,cam){ const r=this.r; r.setRenderTarget(this.main); r.clear(); r.render(scene,cam); const D=this.main.depthTexture;
    if('AO' in this.mFin.defines){ const u=this.mAO.uniforms; u.tD.value=D; u.uIP.value.copy(cam.projectionMatrixInverse); u.uP.value.copy(cam.projectionMatrix); u.uPx.value.set(1/this.w,1/this.h); this.pass(this.mAO,this.ao); }
    const f=this.mFin.uniforms; if(f.uBloom.value>0){ let src=this.main.texture,sw=this.w,sh=this.h; const n=this.levels.length; this.levels.forEach((l,i)=>{ const u=this.mDown.uniforms; u.t.value=src; u.px.value.set(1/sw,1/sh); u.K.value=i?0:1; this.pass(this.mDown,l.a); src=l.a.texture; sw=l.w; sh=l.h; });
      let t=this.levels[n-1].a.texture; for(let i=n-2;i>=0;i--){ const u=this.mUp.uniforms; u.t.value=t; u.h.value=this.levels[i].a.texture; u.px.value.set(1/this.levels[i+1].w,1/this.levels[i+1].h); this.pass(this.mUp,this.levels[i].b); t=this.levels[i].b.texture; } f.tB.value=t; }
    f.tC.value=this.main.texture; f.tD.value=D; f.tA.value=this.ao.texture; f.uPxA.value.set(2/this.w,2/this.h); f.uRes.value.set(this.w,this.h); f.uIVP.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse); f.uEye.value.setFromMatrixPosition(cam.matrixWorld); this.pass(this.mFin,null); }
}
