/* Chaîne d'image : HDR + profondeur → occlusion → brume et brouillard de guerre → halo → exposition → étalonnage → FXAA et netteté */
import * as THREE from 'three';
import { actif } from '../engine/reglages.js';
import { BRUIT } from './glsl.js';

const VS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const RECON = `uniform sampler2D tProf; uniform mat4 projInv, vueInv; uniform vec2 px;
vec3 vue(vec2 u){ float d=texture2D(tProf,u).r; vec4 p=projInv*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }`;

/* RÉGLAGES D'IMAGE : chaque valeur se modifie sans autre changement. */
export const IMAGE = {
  halo: .075,           // 0 = aucun halo, .15 = très rêveur
  exposition: 1.12,      // clarté générale (.8 sombre, 1.3 clair)
  vignette: .24,        // assombrissement des bords
  grain: .018,          // grain de pellicule
  nettete: .32,         // 0 = doux, .6 = dur
  brume: .00030,        // densité de la brume par unité de distance
  saturation: 1.12
};

export function creerPipeline(renderer, monde) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene();
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; sc.add(quad);
  const M = (fs, u, opt) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }, opt));
  const U = v => ({ value: v }), HF = { type: THREE.HalfFloatType, depthBuffer: false };
  const passe = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(sc, cam); };
  let N, w = 2, h = 2, rtS, rtC, rtA, rtB, rtL, bl = [];
  const rtE = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); let e = 0;

  const mAO = M(`varying vec2 v; ${RECON} uniform float rayon; ${BRUIT}
    void main(){ float d=texture2D(tProf,v).r; if(d>=.99999){ gl_FragColor=vec4(1.); return; }
      vec3 p=vue(v), a=vue(v+vec2(px.x,0.))-p, a2=p-vue(v-vec2(px.x,0.)), b=vue(v+vec2(0.,px.y))-p, b2=p-vue(v-vec2(0.,px.y));
      vec3 dx=abs(a.z)<abs(a2.z)?a:a2, dy=abs(b.z)<abs(b2.z)?b:b2, n=normalize(cross(dx,dy));
      float R=rayon, s=clamp(R/-p.z,.004,.12), o=0., ph=hs1(gl_FragCoord.xy)*6.283;
      for(int i=0;i<ECH;i++){ float f=(float(i)+.5)/float(ECH), t=ph+float(i)*2.39996; vec2 q=v+vec2(cos(t),sin(t)*px.y/px.x)*s*sqrt(f);
        vec3 k=vue(q)-p; float l2=dot(k,k); o+=max(0.,dot(k,n)-.012*-p.z*.12)/(l2+.35)*smoothstep(R*R*2.2,0.,l2); }
      gl_FragColor=vec4(clamp(1.-o*2.6/float(ECH),0.,1.)); }`, { tProf: U(null), projInv: U(new THREE.Matrix4()), vueInv: U(new THREE.Matrix4()), px: U(new THREE.Vector2()), rayon: U(7) }, { defines: { ECH: 8 } });
  const mFlou = M(`varying vec2 v; uniform sampler2D tA, tProf; uniform vec2 dir; uniform float pres; float z(vec2 u){ float d=texture2D(tProf,u).r; return pres/(1.00001-d); }
    void main(){ float z0=z(v),s=0.,w=0.; for(int i=-3;i<=3;i++){ vec2 u=v+dir*float(i); float k=exp(-abs(z(u)-z0)/z0*60.)*(1.-abs(float(i))*.18); s+=texture2D(tA,u).r*k; w+=k; } gl_FragColor=vec4(s/w); }`,
    { tA: U(null), tProf: U(null), dir: U(new THREE.Vector2()), pres: U(1) });

  const mAir = M(`varying vec2 v; ${RECON} uniform sampler2D tS,tA,tVision; uniform vec3 soleil,cBrume,cSoleil; uniform float densite,temps,avecAO,avecVision; ${BRUIT}
    void main(){ vec3 c=texture2D(tS,v).rgb; float d=texture2D(tProf,v).r; vec3 p=vue(v); vec3 dirV=normalize(p); float L=length(p);
      vec3 o=vueInv[3].xyz, m=(vueInv*vec4(p,1.)).xyz, dir=normalize(m-o); float ciel=step(.99999,d);
      c=max(c,0.); float ao=mix(1.,texture2D(tA,v).r,avecAO*(1.-ciel)); c*=mix(vec3(ao*ao*.5+ao*.5),vec3(1.),smoothstep(.5,3.,dot(c,vec3(.33)))*.6)*mix(vec3(1.06,1.,.97),vec3(1.),ao);
      if(ciel<.5){
        if(avecVision>.5){ vec2 V=texture2D(tVision,m.xz/1040.+.5).rg; float bord=br(m.xz*.05+temps*.05)*.5+br(m.xz*.16-temps*.07)*.25; float vu=smoothstep(.30,.72,V.r+(bord-.375)*.5), co=smoothstep(.2,.8,V.g+(bord-.375)*.4);
          float hors=step(520.,max(abs(m.x),abs(m.z))); co*=1.-hors; vu*=1.-hors;
          float l=dot(c,vec3(.25,.6,.15)); vec3 nuit=mix(vec3(l),c,.35)*vec3(.40,.46,.56)*.62; vec3 inc=mix(vec3(.030,.034,.042),vec3(.085,.088,.098),bord)+nuit*.10;
          c=mix(mix(inc,nuit,co),c,vu); }
        float bas=exp(-max(0.,m.y+8.)*.020); float f=1.-exp(-(L*densite*(1.+bas*1.6)+pow(max(0.,L-700.)*.0011,2.)));
        float s=pow(max(0.,dot(dir,soleil)),6.); c=mix(c,mix(cBrume,cSoleil,s*.75),clamp(f,0.,1.)); }
      gl_FragColor=vec4(min(c,vec3(60.)),1.); }`,
    { tProf: U(null), projInv: U(new THREE.Matrix4()), vueInv: U(new THREE.Matrix4()), px: U(new THREE.Vector2()), tS: U(null), tA: U(null), tVision: U(monde.tVision), soleil: U(monde.soleil), cBrume: monde.cBrume, cSoleil: monde.cSoleilBrume, densite: U(IMAGE.brume), temps: monde.temps, avecAO: U(1), avecVision: U(1) });

  const mDesc = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float premier; vec3 g(float x,float y){ vec3 c=texture2D(t,v+px*vec2(x,y)).rgb; return c; }
    vec3 k(vec3 c){ return premier>.5?c/(1.+max(c.r,max(c.g,c.b))):c; }
    void main(){ vec3 s=k(g(0.,0.))*.25+(k(g(-1.,-1.))+k(g(1.,-1.))+k(g(-1.,1.))+k(g(1.,1.)))*.125+(k(g(-2.,0.))+k(g(2.,0.))+k(g(0.,-2.))+k(g(0.,2.)))*.0625;
      if(premier>.5){ s=s/(max(.02,1.-max(s.r,max(s.g,s.b)))); s=max(s-.35,0.)*min(vec3(1.),s); } gl_FragColor=vec4(s,1.); }`, { t: U(null), px: U(new THREE.Vector2()), premier: U(0) });
  const mMont = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; void main(){ vec3 s=texture2D(t,v).rgb*4.; for(int i=0;i<4;i++){ float a=float(i)*1.5708; s+=texture2D(t,v+px*vec2(cos(a),sin(a))*1.4).rgb*2.; s+=texture2D(t,v+px*vec2(cos(a+.785),sin(a+.785))*1.4).rgb; } gl_FragColor=vec4(s/16.,1.); }`,
    { t: U(null), px: U(new THREE.Vector2()) }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
  const mExpo = M(`uniform sampler2D t,tP; uniform float k; void main(){ float s=0.; for(int x=0;x<6;x++)for(int y=0;y<6;y++){ vec2 u=(vec2(x,y)+.5)/6.; float p=1.-.6*length(u-.5); s+=log(max(.002,dot(min(texture2D(t,u).rgb,vec3(3.)),vec3(.25,.6,.15))))*p; } s=exp(s/36.*1.3); float cible=clamp(.150/s,.75,1.6); float a=texture2D(tP,vec2(.5)).r; gl_FragColor=vec4(a<=0.?cible:mix(a,cible,k)); }`, { t: U(null), tP: U(null), k: U(1) });

  const mFin = M(`varying vec2 v; uniform sampler2D t,tB,tE; uniform float halo,expo,vig,grain,temps,sat,teinte,douleur; uniform vec2 px; ${BRUIT}
    vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.); }
    vec3 doux(vec3 c){ c=c/(c+.155)*1.019; return clamp(c,0.,1.); }
    void main(){ vec2 q=v-.5; float r2=dot(q,q); vec2 ab=q*r2*.0045; vec3 c=vec3(texture2D(t,v+ab).r,texture2D(t,v).g,texture2D(t,v-ab).b);
      c+=texture2D(tB,v).rgb*halo; c*=expo*max(.3,texture2D(tE,vec2(.5)).r)*1.55;
      vec3 a=aces(c), b=pow(doux(c*.55),vec3(1.12)); c=mix(a,b,.25);
      float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c*=mix(vec3(.93,.985,1.075),vec3(1.045,1.,.945),smoothstep(.02,.55,l)); c=mix(c,c*c*(3.-2.*c),.30);
      c=mix(c,c*vec3(1.09,.93,.93),teinte); c*=1.-vig*smoothstep(.12,.62,r2*1.5); c=mix(c,vec3(.45,.02,.01)*(l+.25),douleur*smoothstep(.08,.5,r2));
      c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
      float g=hs1(gl_FragCoord.xy+fract(temps)*91.)-.5; c+=g*grain*(1.-l*.6)+(hs1(gl_FragCoord.yx+7.)-.5)/255.; gl_FragColor=vec4(c,1.); }`,
    { t: U(null), tB: U(null), tE: U(null), halo: U(IMAGE.halo), expo: U(IMAGE.exposition), vig: U(IMAGE.vignette), grain: U(IMAGE.grain), temps: monde.temps, sat: U(IMAGE.saturation), teinte: monde.teinte, douleur: monde.douleur, px: U(new THREE.Vector2()) });
  const mFxaa = M(`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float net,fx; float L(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
    void main(){ vec3 m=texture2D(t,v).rgb; vec3 nw=texture2D(t,v+px*vec2(-1.,-1.)).rgb,ne=texture2D(t,v+px*vec2(1.,-1.)).rgb,sw=texture2D(t,v+px*vec2(-1.,1.)).rgb,se=texture2D(t,v+px).rgb;
      float a=L(nw),b=L(ne),c=L(sw),d=L(se),e=L(m),mi=min(e,min(min(a,b),min(c,d))),ma=max(e,max(max(a,b),max(c,d))); vec3 o=m;
      if(fx>.5&&ma-mi>max(.05,ma*.14)){ vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=max((a+b+c+d)*.03125,.0078); g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*px;
        vec3 A=.5*(texture2D(t,v+g*(1./3.-.5)).rgb+texture2D(t,v+g*(2./3.-.5)).rgb), B=A*.5+.25*(texture2D(t,v-g*.5).rgb+texture2D(t,v+g*.5).rgb); float lb=L(B); o=(lb<mi||lb>ma)?A:B; }
      vec3 f=(nw+ne+sw+se)*.25; vec3 s=o+(m-f)*net*(1.-smoothstep(.15,.5,ma-mi)); gl_FragColor=vec4(clamp(s,0.,1.),1.); }`, { t: U(null), px: U(new THREE.Vector2()), net: U(IMAGE.nettete), fx: U(actif('fxaa') ? 1 : 0) });

  const lib = () => { [rtS, rtC, rtA, rtB, rtL, ...bl].forEach(r => r && r.dispose()); if (rtS && rtS.depthTexture) rtS.depthTexture.dispose(); };
  const P = {
    taille(W, H, niveau, dyn) {
      N = niveau; w = Math.max(2, Math.round(W * N.echelle * dyn)); h = Math.max(2, Math.round(H * N.echelle * dyn)); lib();
      const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
      rtS = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: actif('msaa') ? N.msaa : 0, depthTexture: dt });
      rtC = new THREE.WebGLRenderTarget(w, h, HF); const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1);
      rtA = new THREE.WebGLRenderTarget(w2, h2, { depthBuffer: false }); rtB = rtA.clone(); rtL = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
      bl = []; let a = w2, b = h2; for (let i = 0; i < 6 && a > 4 && b > 4; i++) { bl.push(new THREE.WebGLRenderTarget(a, b, HF)); a >>= 1; b >>= 1; }
      if (N.ao && mAO.defines.ECH !== N.ao) { mAO.defines.ECH = N.ao; mAO.needsUpdate = true; }
      P.w = w; P.h = h;
    },
    rendre(scene, camera, dt) {
      renderer.setRenderTarget(rtS); renderer.clear(); renderer.render(scene, camera); P.info = { appels: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      const prof = rtS.depthTexture, ao = N.ao && actif('ao');
      for (const m of [mAO, mAir]) { m.uniforms.tProf.value = prof; m.uniforms.projInv.value.copy(camera.projectionMatrixInverse); m.uniforms.vueInv.value.copy(camera.matrixWorld); }
      if (ao) { mAO.uniforms.px.value.set(2 / w, 2 / h); passe(mAO, rtA); mFlou.uniforms.tProf.value = prof; mFlou.uniforms.pres.value = camera.near;
        mFlou.uniforms.tA.value = rtA.texture; mFlou.uniforms.dir.value.set(2 / w, 0); passe(mFlou, rtB); mFlou.uniforms.tA.value = rtB.texture; mFlou.uniforms.dir.value.set(0, 2 / h); passe(mFlou, rtA); }
      mAir.uniforms.tS.value = rtS.texture; mAir.uniforms.tA.value = rtA.texture; mAir.uniforms.avecAO.value = ao ? 1 : 0; mAir.uniforms.avecVision.value = monde.voirTout ? 0 : 1; mAir.uniforms.densite.value = actif('brume') ? IMAGE.brume : 0; passe(mAir, rtC);
      let src = rtC; bl.forEach((r, i) => { mDesc.uniforms.t.value = src.texture; mDesc.uniforms.px.value.set(1 / src.width, 1 / src.height); mDesc.uniforms.premier.value = i ? 0 : 1; passe(mDesc, r); src = r; });
      /* l'exposition se mesure sur l'image nette, avant le seuil du halo */
      mExpo.uniforms.t.value = rtC.texture; mExpo.uniforms.tP.value = rtE[e].texture; mExpo.uniforms.k.value = P.images ? 1 - Math.exp(-dt / 1.5) : 1; e ^= 1; passe(mExpo, rtE[e]);
      renderer.autoClear = false; for (let i = bl.length - 1; i > 0; i--) { mMont.uniforms.t.value = bl[i].texture; mMont.uniforms.px.value.set(1 / bl[i].width, 1 / bl[i].height); passe(mMont, bl[i - 1]); } renderer.autoClear = true;
      const f = mFin.uniforms; f.t.value = rtC.texture; f.tB.value = bl[0].texture; f.tE.value = rtE[e].texture; f.halo.value = actif('bloom') ? IMAGE.halo : 0; passe(mFin, rtL);
      mFxaa.uniforms.t.value = rtL.texture; mFxaa.uniforms.px.value.set(1 / w, 1 / h); passe(mFxaa, null); P.images = (P.images || 0) + 1;
    }
  };
  return P;
}
