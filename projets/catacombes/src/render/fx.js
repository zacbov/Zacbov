/* Effets : quatre lots instanciés (particules, marques au sol, flammes, faisceaux).
   Un appel de dessin par lot, tampons alloués une fois. */
import * as THREE from 'three';
import {SH} from './bake.js';
class Lot{
  constructor(scene,cap,attrs,mat,order,geo){ this.cap=cap; this.n=0; const g=new THREE.InstancedBufferGeometry(), b=geo||new THREE.PlaneGeometry(1,1); g.index=b.index; g.setAttribute('position',b.attributes.position); g.setAttribute('uv',b.attributes.uv); this.a={};
    for(const k in attrs){ const t=new THREE.InstancedBufferAttribute(new Float32Array(cap*attrs[k]),attrs[k]); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k,t); this.a[k]=t; }
    this.mesh=new THREE.Mesh(g,mat); this.mesh.frustumCulled=false; this.mesh.renderOrder=order; scene.add(this.mesh); }
  start(){ this.n=0; }
  set(k,...v){ const a=this.a[k]; a.array.set(v,this.n*a.itemSize); }
  next(){ return this.n<this.cap-1?(this.n++,true):false; }
  end(){ this.mesh.geometry.instanceCount=this.n; this.mesh.visible=this.n>0; for(const k in this.a){ const a=this.a[k]; a.clearUpdateRanges(); a.addUpdateRange(0,this.n*a.itemSize); a.needsUpdate=true; } }
}
const PRE={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
const U=()=>({uNoise:SH.noise,uTime:SH.time});
export class FX{
  constructor(scene,cap){
    this.parts=new Lot(scene,cap,{aP:3,aC:4,aS:4},new THREE.ShaderMaterial({...PRE,uniforms:U(),
      vertexShader:`attribute vec3 aP; attribute vec4 aC,aS; varying vec4 vC; varying vec2 vUv; varying float vK; void main(){ vC=aC; vUv=uv*2.-1.; vK=aS.w; vec4 m=viewMatrix*vec4(aP,1.); float c=cos(aS.y),s=sin(aS.y); vec2 q=position.xy*vec2(1.,aS.z); m.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*aS.x; gl_Position=projectionMatrix*m; }`,
      fragmentShader:`varying vec4 vC; varying vec2 vUv; varying float vK; uniform sampler2D uNoise; void main(){ float d=length(vUv); if(d>1.) discard; float a=vK<.5?pow(1.-d,1.6):vK<1.5?smoothstep(1.,.75,d):smoothstep(1.,.1,d)*(.35+.9*texture2D(uNoise,vUv*.3+vC.xy).g); gl_FragColor=vec4(vC.rgb*a,vC.a*a); }`}),6);
    /* marques au sol : t = 0 ombre, 1 sang, 2 onde, 3 menace, 4 nappe, 5 cercle runique, 6 brûlure */
    const pl=new THREE.PlaneGeometry(1,1); pl.rotateX(-Math.PI/2);
    this.sol=new Lot(scene,420,{aP:4,aC:4,aS:4},new THREE.ShaderMaterial({...PRE,uniforms:U(),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      vertexShader:`attribute vec4 aP,aC,aS; varying vec4 vC,vS; varying vec2 vUv; varying vec2 vW; void main(){ vC=aC; vS=aS; float c=cos(aP.w),s=sin(aP.w); vec2 q=position.xz; vUv=q*2.; vec2 w=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*aS.x; vW=aP.xz+w; gl_Position=projectionMatrix*viewMatrix*vec4(aP.x+w.x,aP.y,aP.z+w.y,1.); }`,
      fragmentShader:`varying vec4 vC,vS; varying vec2 vUv,vW; uniform sampler2D uNoise; uniform float uTime;
      void main(){ float d=length(vUv), an=atan(vUv.y,vUv.x), t=vS.y, k=vS.z, x=vS.w; vec3 c=vC.rgb; float a=0.,e=0.; 
        if(t<.5){ a=smoothstep(1.,.0,d); a*=a; gl_FragColor=vec4(0.,0.,0.,a*vC.a); return; }
        if(t<1.5){ float n=texture2D(uNoise,vUv*.27+x).r*.7+texture2D(uNoise,vUv*.8+x*3.).g*.3; float s=smoothstep(.50,.42,d*.62+ (1.-n)*.55-.12); if(s<.02) discard; gl_FragColor=vec4(c*s*vC.a,s*vC.a); return; }
        if(d>1.) discard;
        if(t<2.5){ float r=k; float w=.16*(1.-k)+.03; e=smoothstep(w,0.,abs(d-r))*(1.-k); e+=smoothstep(r,r-.5,d)*step(d,r)*.0+ .22*smoothstep(0.,1.,d/r)*step(d,r)*(1.-k); e*=.7+.6*texture2D(uNoise,vec2(an*.6,d*.5-uTime*.3)).g; gl_FragColor=vec4(c*e*2.6,e*.25); return; }
        if(t<3.5){ float ha=x; float da=abs(an); float inA=ha>3.1?1.:smoothstep(ha+.02,ha-.02,da); float bord=smoothstep(.05,.0,abs(d-.96)); if(ha<3.1) bord=max(bord,smoothstep(.05,.0,abs(da-ha)*d)*step(d,.98)); float fill=step(d,k)*(.30+.35*smoothstep(k-.22,k,d)); float st=.75+.25*step(.5,fract((vW.x+vW.y)*2.2)); e=max(bord*1.1,(.12+fill)*st)*max(inA,bord*step(da,ha+.03)); gl_FragColor=vec4(c*e*1.5,e*.35)*vC.a; return; }
        if(t<4.5){ vec2 q=vW*.35; float n=texture2D(uNoise,q+uTime*vec2(.03,.02)).g*texture2D(uNoise,q*1.7-uTime*.05).b*2.2; float r=smoothstep(1.,.72,d+(n-.5)*.18); e=r*(.25+.9*n)+smoothstep(.06,0.,abs(d-.93))*.6; gl_FragColor=vec4(c*e*vC.a*1.1,r*.45*vC.a); return; }
        if(t<5.5){ float g=0.; g+=smoothstep(.018,.0,abs(d-.95))+smoothstep(.012,.0,abs(d-.80)); float s=fract((an+uTime*.12)*16./6.2832); g+=step(.80,d)*step(d,.95)*step(.35,s)*step(s,.55)*.6; float s2=abs(fract((an-uTime*.07)*3./6.2832)-.5); g+=smoothstep(.012,.0,abs(d*cos((s2-.25)*2.0944*1.)-.40))*step(d,.8)*.7; gl_FragColor=vec4(c*g*vC.a*1.6,g*.2*vC.a); return; }
        float n=texture2D(uNoise,vUv*.4+x).r; float s=smoothstep(.95,.2,d+(n-.5)*.7); gl_FragColor=vec4(c*smoothstep(.55,.75,n)*s*k*3.,s*vC.a); }`}),2,pl);
    this.feu=new Lot(scene,220,{aP:4,aC:4},new THREE.ShaderMaterial({...PRE,uniforms:U(),
      vertexShader:`attribute vec4 aP,aC; varying vec3 vC; varying vec2 vUv; varying float vP; uniform float uTime; void main(){ vC=aC.rgb; vP=aC.a; vUv=uv; float h=aP.w; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); vec3 up=normalize(vec3(viewMatrix[0][1],viewMatrix[1][1]*2.2,viewMatrix[2][1])); vec3 w=aP.xyz+r*position.x*h*.95+up*(uv.y-.12)*h*1.35; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader:`varying vec3 vC; varying vec2 vUv; varying float vP; uniform sampler2D uNoise; uniform float uTime; void main(){ vec2 p=clamp(vUv,0.,1.); float t=uTime*1.15+vP*3.; float n=texture2D(uNoise,vec2(p.x*.34+vP,p.y*.30-t*.55)).g*.65+texture2D(uNoise,vec2(p.x*.8-vP,p.y*.6-t*.95)).b*.35; float x=(p.x-.5)*2.+(n-.5)*.95*p.y; float w=mix(.52,.05,pow(p.y,.85))*smoothstep(0.,.14,p.y)+.02; float f=smoothstep(w,w*.12,abs(x))*smoothstep(1.,.35,p.y+(n-.45)*.75); float co=smoothstep(.35,.95,f*(1.35-p.y)); vec3 c=mix(vC*1.1,mix(vC,vec3(1.,.93,.78),.72)*3.4,co)*f; gl_FragColor=vec4(c*1.7,f*.18); }`}),5);
    this.rai=new Lot(scene,48,{aP:4,aC:4},new THREE.ShaderMaterial({...PRE,uniforms:U(),
      vertexShader:`attribute vec4 aP,aC; varying vec4 vC; varying vec2 vUv; void main(){ vC=aC; vUv=uv; vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 w=aP.xyz+r*position.x*.55+vec3(0.,uv.y*aP.w,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader:`varying vec4 vC; varying vec2 vUv; uniform sampler2D uNoise; uniform float uTime; void main(){ float x=abs(vUv.x-.5)*2.; float a=pow(max(0.,1.-x),3.)*1.3+pow(max(0.,1.-x*3.5),2.); a*=pow(clamp(1.-vUv.y,0.,1.),1.6)*smoothstep(1.,.9,vUv.y)*(.6+.8*texture2D(uNoise,vec2(vUv.x*.3,vUv.y*.35-uTime*.12)).g); gl_FragColor=vec4(vC.rgb*a*vC.a,0.); }`}),6);
    /* taillades : croissant de lame, maillage dédié */
    this.lames=[]; const ring=new THREE.PlaneGeometry(2,2); ring.rotateX(-Math.PI/2);
    for(let i=0;i<6;i++){ const m=new THREE.ShaderMaterial({...PRE,side:THREE.DoubleSide,uniforms:{...U(),uK:{value:0},uA:{value:1},uC:{value:new THREE.Color()},uIn:{value:.35},uDir:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`varying vec2 vUv; uniform float uK,uA,uIn,uDir; uniform vec3 uC; uniform sampler2D uNoise; void main(){ float d=length(vUv); if(d>1.||d<uIn) discard; float an=atan(vUv.y,vUv.x)*uDir; float u=(an+uA)/(2.*uA); if(u<0.||u>1.) discard; float hd=min(1.,uK*1.9); float tr=smoothstep(hd-.75,hd,u)*step(u,hd); float r=smoothstep(uIn,.93,d)*smoothstep(1.,.95,d); float n=texture2D(uNoise,vec2(an*.7,d*1.6)).g; float a=tr*r*r*(.5+.9*n)*smoothstep(1.,.45,uK); a+=tr*smoothstep(.05,0.,abs(d-.94))*smoothstep(1.,.3,uK); gl_FragColor=vec4(uC*a*1.7,a*.2); }`});
      const me=new THREE.Mesh(ring,m); me.visible=false; me.renderOrder=7; me.frustumCulled=false; scene.add(me); this.lames.push({me,t:9,d:.2}); }
    this.li=0; this.libres=[]; this.taches=[]; this.poussiere=[]; for(let i=0;i<70;i++) this.poussiere.push({x:Math.random()*16-8,y:Math.random()*2.6,z:Math.random()*16-8,p:Math.random()*9});
    this.c=new THREE.Color();
  }
  taillade(x,y,z,ang,arc,r,col,dur=.22,y2){ const L=this.lames[this.li=(this.li+1)%6]; L.t=0; L.d=dur; const u=L.me.material.uniforms; u.uA.value=Math.min(3.13,arc); u.uC.value.set(col).multiplyScalar(arc>3?.5:1); u.uDir.value=(this._s=-(this._s||1)); u.uIn.value=arc<.6?.12:.38; L.me.position.set(x,y,z); L.me.rotation.set(0,-ang,0); L.me.scale.set(r,1,r); L.me.visible=true; }
  jet(o){ if(this.libres.length<this.parts.cap*.8) this.libres.push(o); }
  /* o:{x,y,z,vx,vy,vz,g,s,l,c,a,k} */
  gerbe(n,f){ for(let i=0;i<n;i++) this.jet(f(i)); }
  tache(x,z,s,col,t=1,a=.85){ if(this.taches.length>150) this.taches.shift(); this.taches.push({x,z,s,c:new THREE.Color(col),t,a,r:Math.random()*6.28,q:Math.random()*9,age:0}); }
  pas(dt){ for(const L of this.lames) if(L.me.visible){ L.t+=dt; const k=L.t/L.d; if(k>=1) L.me.visible=false; else L.me.material.uniforms.uK.value=k; }
    const P=this.libres; let w=0; for(let i=0;i<P.length;i++){ const p=P[i]; p.l-=dt; if(p.l<=0) continue; p.vy-=(p.g||0)*dt; const f=Math.exp(-(p.f||1.5)*dt); p.vx*=f; p.vz*=f; if(p.g<0||!p.g) p.vy*=f; p.x+=p.vx*dt; p.y+=p.vy*dt; p.z+=p.vz*dt; if(p.y<.02&&p.g>0){ p.y=.02; p.vy*=-.3; p.vx*=.5; p.vz*=.5; } P[w++]=p; } P.length=w; for(const t of this.taches) t.age+=dt; }
}
