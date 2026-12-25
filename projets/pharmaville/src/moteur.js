// MOTEUR — rendu HDR, ombres de contact, flou de maquette, halos, étalonnage AgX, qualité automatique. Ne connaît rien du jeu.
const $ = (id) => document.getElementById(id), borne = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const amorti = (k, dt) => 1 - Math.exp(-k * dt), HF = THREE.HalfFloatType, TACTILE = matchMedia("(pointer: coarse)").matches;
const renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
renderer.setClearColor(0, 1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 160);
// def : définition ; aa : lissage des bords ; halo : étages de flou ; ao : ombres de contact ; omb : taille de la carte d'ombre
const NIVEAUX = [
  { nom: "basse", def: 0.62, aa: 2, halo: 4, ao: 0, omb: 1024 },
  { nom: "moyenne", def: 0.85, aa: 2, halo: 5, ao: 0, omb: 1024 },
  { nom: "haute", def: 1, aa: 4, halo: 5, ao: 1, omb: 2048 },
];
let niveau = { basse: 0, moyenne: 1, haute: 2 }[REGLAGES.qualite] ?? (TACTILE ? 1 : 2);
const _fsG = new THREE.BufferGeometry();
_fsG.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const _fsM = new THREE.Mesh(_fsG), _fsS = new THREE.Scene(), _fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
_fsM.frustumCulled = false;
_fsS.add(_fsM);
const plein = (fs, uniforms, o = {}) => new THREE.ShaderMaterial({
  uniforms, depthTest: false, depthWrite: false, fragmentShader: "varying vec2 u;" + fs,
  vertexShader: "varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", ...o });
const passe = (m, cible) => { _fsM.material = m; renderer.setRenderTarget(cible); renderer.render(_fsS, _fsC); };
const mBas = plein(`uniform sampler2D t;uniform vec2 p;uniform float k;
  vec3 s(vec2 o){vec3 c=textureLod(t,u+o*p,0.).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=min(c,vec3(30.));if(k>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.9,2.2,l);}return c;}
  void main(){gl_FragColor=vec4(s(vec2(0.))*.5+(s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))*.125,1.);}`,
  { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } });
const mHaut = plein(`uniform sampler2D t;uniform vec2 p;
  void main(){vec3 a=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)a+=textureLod(t,u+vec2(x,y)*p,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;gl_FragColor=vec4(a*.85,1.);}`,
  { t: { value: null }, p: { value: new THREE.Vector2() } },
  { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
// ombres de contact : on regarde autour de chaque point s'il est caché par ses voisins (tampon de profondeur)
const PROF = `uniform sampler2D z;uniform vec2 np;float dz(vec2 q){float d=textureLod(z,q,0.).r*2.-1.;return 2.*np.x*np.y/(np.y+np.x-d*(np.y-np.x));}`;
const mAO = plein(PROF + `uniform vec2 p,f,dec;
  vec3 P(vec2 q){return vec3((q*2.-1.+dec)*f,1.)*dz(q);}
  void main(){vec2 u0=u+p*.5;vec3 o=P(u0);vec3 a=P(u0+vec2(p.x,0.))-o,a2=o-P(u0-vec2(p.x,0.)),b=P(u0+vec2(0.,p.y))-o,b2=o-P(u0-vec2(0.,p.y));
    if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(b,a));if(n.z>0.)n=-n;
    float r=.42/(o.z*f.y),s=0.,h=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
    for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,g=h+float(i)*2.4;vec3 v=P(u0+vec2(cos(g)*f.y/f.x,sin(g))*r*k*.5)-o;float d=length(v)+.001;s+=max(0.,dot(v,n)/d-.2)*step(.03,dot(v,n))*smoothstep(.62,.15,d);}
    gl_FragColor=vec4(o.z>120.?1.:clamp(1.-s*.24,0.,1.));}`,
  { z: { value: null }, np: { value: new THREE.Vector2() }, p: { value: new THREE.Vector2() }, f: { value: new THREE.Vector2() }, dec: { value: new THREE.Vector2() } });
const mFlou = plein(`uniform sampler2D t;uniform vec2 p;void main(){vec4 a=vec4(0.);float w=0.;for(int i=-4;i<=4;i++){float g=exp(-float(i*i)*.11);a+=min(textureLod(t,u+p*float(i)*1.3,0.),vec4(12.))*g;w+=g;}gl_FragColor=a/w;}`,
  { t: { value: null }, p: { value: new THREE.Vector2() } });
const mFin = plein(PROF + `uniform sampler2D t,h,o,d;uniform vec4 a,b;uniform vec3 g;uniform vec2 pa;uniform float T,fondu,nuit;
  vec3 agx(vec3 c){const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
    c=A*(R*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 q=c*c,r=q*q;return 15.5*r*q-40.14*r*c+31.96*r-6.868*q*c+.4298*q+.1191*c-.00232;}
  vec3 agxFin(vec3 c){const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
    return clamp(Q*pow(max(B*c,vec3(0.)),vec3(2.2)),0.,1.);}
  float al(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 q=u-.5;float r2=dot(q,q);vec3 c=texture2D(t,u).rgb;
    if(g.z>.0){float D=dz(u);vec3 f=texture2D(d,u).rgb;c=mix(c,f,clamp((abs(D-g.x)-g.y)*g.z,0.,1.));}
    if(pa.x>0.){float s=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)s+=texture2D(o,u+(vec2(x,y)*2.-3.)*pa).r;s*=.0625;float l=dot(c,vec3(.3,.6,.1));c*=mix(mix(vec3(s),vec3(1.),vec3(.0,.03,.08)*(1.-s)),vec3(1.),smoothstep(1.2,3.,l));}
    c+=texture2D(h,u).rgb*a.y;c*=a.x;c*=1.-a.w*smoothstep(.1,.7,r2)*1.5;
    vec3 x=clamp((agx(c)-.5)*a.z+.5,0.,1.);float l=dot(x,vec3(.2126,.7152,.0722));x=l+(x-l)*b.x;
    x+=mix(vec3(-.014,.0,.02),vec3(.016,.006,-.014),smoothstep(.1,.75,l));x=agxFin(x);
    x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));
    x+=(al(gl_FragCoord.xy+fract(T)*61.)-.5)*.014;gl_FragColor=vec4(x*fondu,1.);}`,
  { t: { value: null }, h: { value: null }, o: { value: null }, d: { value: null }, z: { value: null }, np: { value: new THREE.Vector2() },
    a: { value: new THREE.Vector4() }, b: { value: new THREE.Vector4() }, g: { value: new THREE.Vector3() }, pa: { value: new THREE.Vector2() },
    T: { value: 0 }, fondu: { value: 1 }, nuit: { value: 0 } });
let RT = null, _cle = "", _W = 1, _H = 1, _sale = true;
const FX = { fondu: 0, expo: 1, net: 26, plage: 3.5 }; // écrits par la vue
const _sali = () => (_sale = true);
new ResizeObserver(_sali).observe($("c"));
addEventListener("resize", _sali);
function cibles() {
  if (_sale) {
    _sale = false; _W = Math.max(1, innerWidth); _H = Math.max(1, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    renderer.setSize(_W, _H, false);
    camera.aspect = _W / _H; camera.updateProjectionMatrix();
  }
  const N = NIVEAUX[niveau], r = renderer.getPixelRatio() * N.def, w = Math.max(64, Math.round(_W * r)), h = Math.max(64, Math.round(_H * r)), k = w + "x" + h + "_" + niveau;
  if (k === _cle) return;
  _cle = k;
  if (RT) { for (const t of [RT.m, RT.d1, RT.d2, RT.ao, ...RT.b]) t.dispose(); RT.m.depthTexture.dispose(); }
  const b = [], demi = (type = HF) => new THREE.WebGLRenderTarget(w >> 1, h >> 1, { type, depthBuffer: false });
  for (let i = 0, x = w, y = h; i < N.halo; i++) { x = Math.max(4, x >> 1); y = Math.max(4, y >> 1); b.push(new THREE.WebGLRenderTarget(x, y, { type: HF, depthBuffer: false })); }
  const m = new THREE.WebGLRenderTarget(w, h, { type: HF, samples: N.aa });
  m.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  RT = { m, b, w, h, d1: demi(), d2: demi(), ao: demi(THREE.UnsignedByteType) };
}
function image(t) {
  renderer.info.reset(); cibles();
  const N = NIVEAUX[niveau], R = REGLAGES;
  renderer.setRenderTarget(RT.m); renderer.render(scene, camera);
  const fy = Math.tan((camera.fov * Math.PI) / 360), z = RT.m.depthTexture;
  if (N.ao) {
    const U = mAO.uniforms; U.z.value = z; U.np.value.set(camera.near, camera.far); U.p.value.set(1 / RT.w, 1 / RT.h); U.f.value.set(fy * camera.aspect, fy); U.dec.value.set(camera.projectionMatrix.elements[8], camera.projectionMatrix.elements[9]);
    passe(mAO, RT.ao);
  }
  const F = mFlou.uniforms, ech = RT.h / 900;
  F.t.value = RT.m.texture; F.p.value.set(ech / RT.w * 1.5, 0); passe(mFlou, RT.d1);
  F.t.value = RT.d1.texture; F.p.value.set(0, ech / RT.h * 1.5); passe(mFlou, RT.d2);
  let s = RT.m;
  for (let i = 0; i < RT.b.length; i++) {
    const U = mBas.uniforms; U.t.value = s.texture; U.p.value.set(1 / s.width, 1 / s.height); U.k.value = i ? 0 : 1; passe(mBas, RT.b[i]); s = RT.b[i];
  }
  renderer.autoClear = false;
  for (let i = RT.b.length - 1; i > 0; i--) {
    const U = mHaut.uniforms; U.t.value = RT.b[i].texture; U.p.value.set(1 / RT.b[i].width, 1 / RT.b[i].height); passe(mHaut, RT.b[i - 1]);
  }
  renderer.autoClear = true;
  const U = mFin.uniforms;
  U.t.value = RT.m.texture; U.h.value = RT.b[0].texture; U.o.value = RT.ao.texture; U.d.value = RT.d2.texture; U.z.value = z;
  U.np.value.set(camera.near, camera.far); U.pa.value.set(N.ao ? 1 / RT.w : 0, 1 / RT.h);
  U.a.value.set(R.exposition * FX.expo, R.halo * 3.2, R.contraste, R.vignettage); U.b.value.set(R.saturation, 0, 0, 0);
  U.g.value.set(FX.net, FX.plage, R.flou * 0.16); U.T.value = t % 60; U.fondu.value = FX.fondu;
  passe(mFin, null);
}
// qualité automatique : baisse vite, remonte prudemment, ne réessaie pas tout de suite un niveau qui a échoué
const _qa = { t: new Float64Array(50), n: 0, der: 0, mauvais: 9, quand: 0 };
function adapterQualite(now) {
  if (REGLAGES.qualite !== "auto") return;
  const q = _qa;
  if (q.n && now - q.t[(q.n - 1) % 50] > 250) q.n = 0;
  const vieux = q.t[q.n % 50]; q.t[q.n % 50] = now; q.n++;
  if (q.n <= 50 || now - q.der < 1500) return;
  const dt = (now - vieux) / 50, vise = 1000 / REGLAGES.imagesParSeconde; let n = niveau;
  if (dt > vise * 1.22 && n > 0) { n--; q.mauvais = niveau; q.quand = now; }
  else if (dt < vise * 1.06 && n < NIVEAUX.length - 1 && (n + 1 < q.mauvais || now - q.quand > 45000)) n++;
  if (n !== niveau) { niveau = n; q.der = now; q.n = 0; }
}
// nuée : jusqu'à max points lumineux ou fumées en un seul appel de dessin
class Nuee {
  constructor(max, additif) {
    this.max = max; this.n = 0; this.P = new Float32Array(max * 4); this.C = new Float32Array(max * 4); this.D = new Float32Array(max * 8);
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.p = new THREE.InstancedBufferAttribute(this.P, 4).setUsage(THREE.DynamicDrawUsage);
    this.c = new THREE.InstancedBufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iP", this.p); g.setAttribute("iC", this.c); g.instanceCount = 0;
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: "attribute vec4 iP,iC;varying vec2 u;varying vec4 c;void main(){u=position.xy;c=iC;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iP.w;gl_Position=projectionMatrix*v;}",
      fragmentShader: "varying vec2 u;varying vec4 c;void main(){float d=dot(u,u);if(d>1.)discard;gl_FragColor=vec4(c.rgb,c.a*(1.-d)*(1.-d));}" }));
    this.o.frustumCulled = false; this.o.renderOrder = additif ? 20 : 19; scene.add(this.o);
  }
  ajoute(x, y, z, vx, vy, vz, vie, taille, r, v, b, a = 1, grav = 0, frein = 0, gonfle = 0) {
    if (this.n >= this.max) return;
    const i = this.n++, p = i * 4, d = i * 8; this.G ||= new Float32Array(this.max);
    this.P.set([x, y, z, taille], p); this.C.set([r, v, b, a], p); this.D.set([vx, vy, vz, vie, vie, a, grav, frein], d); this.G[i] = gonfle;
  }
  tick(dt) {
    const { P, C, D, G } = this;
    for (let i = this.n - 1; i >= 0; i--) {
      const p = i * 4, d = i * 8; D[d + 3] -= dt;
      if (D[d + 3] <= 0) { const q = --this.n; P.copyWithin(p, q * 4, q * 4 + 4); C.copyWithin(p, q * 4, q * 4 + 4); D.copyWithin(d, q * 8, q * 8 + 8); G[i] = G[q]; continue; }
      const f = Math.exp(-D[d + 7] * dt);
      D[d] *= f; D[d + 1] = D[d + 1] * f - D[d + 6] * dt; D[d + 2] *= f;
      P[p] += D[d] * dt; P[p + 1] += D[d + 1] * dt; P[p + 2] += D[d + 2] * dt; P[p + 3] += G[i] * dt; C[p + 3] = (D[d + 5] * D[d + 3]) / D[d + 4];
    }
    this.g.instanceCount = this.n; this.p.needsUpdate = this.c.needsUpdate = true;
  }
}
