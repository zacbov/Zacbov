// MOTEUR — rendu HDR, halos, étalonnage AgX, qualité automatique. Ne connaît rien du jeu.
const $ = (id) => document.getElementById(id),
  borne = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t;
const amorti = (k, dt) => 1 - Math.exp(-k * dt); // lissage identique à 30, 60 ou 144 images/s
const HF = THREE.HalfFloatType;
const renderer = new THREE.WebGLRenderer({
  canvas: $("c"),
  antialias: false,
  depth: false,
  stencil: false,
  powerPreference: "high-performance",
});
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
renderer.setClearColor(0, 1);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(REGLAGES.champ, 1, 0.1, 300);
// def : part de la définition de l'écran ; aa : lissage des bords (MSAA) ; halo : étages de flou
const NIVEAUX = [
  { nom: "basse", def: 0.6, aa: 2, halo: 4 },
  { nom: "moyenne", def: 0.8, aa: 2, halo: 5 },
  { nom: "haute", def: 1, aa: 4, halo: 5 },
  { nom: "très haute", def: 1.35, aa: 4, halo: 6 },
];
let niveau = { basse: 0, moyenne: 1, haute: 2 }[REGLAGES.qualite] ?? 2;

// un seul triangle couvre l'écran : moins de travail que deux
const _fsG = new THREE.BufferGeometry();
_fsG.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const _fsM = new THREE.Mesh(_fsG),
  _fsS = new THREE.Scene(),
  _fsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
_fsM.frustumCulled = false;
_fsS.add(_fsM);
const plein = (fs, uniforms, o = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: "varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "varying vec2 u;" + fs,
    ...o,
  });
const passe = (m, cible) => {
  _fsM.material = m;
  renderer.setRenderTarget(cible);
  renderer.render(_fsS, _fsC);
};
const mBas = plein(
  `uniform sampler2D t;uniform vec2 p;uniform float k;
  vec3 s(vec2 o){vec3 c=textureLod(t,u+o*p,0.).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=min(c,vec3(40.));return k>.5?c/(1.+max(c.r,max(c.g,c.b))):c;}   // un pixel invalide ne contamine pas l'image
  void main(){vec3 a=s(vec2(0.))*.5+(s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)))*.125;if(k>.5)a/=max(1.-max(a.r,max(a.g,a.b)),.02);gl_FragColor=vec4(a,1.);}`,
  { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } },
);
const mHaut = plein(
  `uniform sampler2D t;uniform vec2 p;
  void main(){vec3 a=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)a+=textureLod(t,u+vec2(x,y)*p,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.;gl_FragColor=vec4(a*.85,1.);}`,
  { t: { value: null }, p: { value: new THREE.Vector2() } },
  { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
);
const mFin = plein(
  `uniform sampler2D t,h;uniform vec4 a,b;uniform float T,choc,fondu;
  vec3 agx(vec3 c){const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
    c=A*(R*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 q=c*c,r=q*q;return 15.5*r*q-40.14*r*c+31.96*r-6.868*q*c+.4298*q+.1191*c-.00232;}
  vec3 agxFin(vec3 c){const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
    return clamp(Q*pow(max(B*c,vec3(0.)),vec3(2.2)),0.,1.);}
  float al(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 q=u-.5;float r2=dot(q,q),f=(.0012+.008*choc)*smoothstep(.04,.5,r2);
    vec3 c=vec3(texture2D(t,u+q*f).r,texture2D(t,u).g,texture2D(t,u-q*f).b);
    c=mix(c,texture2D(h,u).rgb,a.y)*a.x;c*=1.-a.w*smoothstep(.08,.62,r2)*1.2;
    vec3 x=clamp((agx(c)-.5)*a.z+.5,0.,1.);float l=dot(x,vec3(.2126,.7152,.0722));x=l+(x-l)*b.x;
    x+=mix(vec3(-.010,.0,.014),vec3(.012,.003,-.010),smoothstep(.1,.75,l));x=agxFin(x);x=mix(x,x*vec3(1.,.45,.4),choc*smoothstep(.06,.42,r2));
    x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));
    x+=(al(gl_FragCoord.xy+fract(T)*61.)-.5)*(b.y+.004);gl_FragColor=vec4(x*fondu,1.);}`,
  {
    t: { value: null },
    h: { value: null },
    a: { value: new THREE.Vector4() },
    b: { value: new THREE.Vector4() },
    T: { value: 0 },
    choc: { value: 0 },
    fondu: { value: 1 },
  },
);

let RT = null,
  _cle = "",
  _W = 1,
  _H = 1,
  _sale = true;
new ResizeObserver(() => {
  _sale = true;
}).observe($("c"));
addEventListener("resize", () => {
  _sale = true;
});
function cibles() {
  // appelée au début de l'image, jamais dans l'événement
  if (_sale) {
    _sale = false;
    _W = Math.max(1, innerWidth);
    _H = Math.max(1, innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(_W, _H, false);
    camera.aspect = _W / _H;
    camera.updateProjectionMatrix();
  }
  const N = NIVEAUX[niveau],
    r = renderer.getPixelRatio() * N.def,
    w = Math.max(64, Math.round(_W * r)),
    h = Math.max(64, Math.round(_H * r)),
    k = w + "x" + h + "_" + niveau;
  if (k === _cle) return;
  _cle = k;
  if (RT) for (const t of [RT.m, ...RT.b]) t.dispose();
  const b = [];
  for (let i = 0, x = w, y = h; i < N.halo; i++) {
    x = Math.max(4, x >> 1);
    y = Math.max(4, y >> 1);
    b.push(new THREE.WebGLRenderTarget(x, y, { type: HF, depthBuffer: false }));
  }
  RT = { m: new THREE.WebGLRenderTarget(w, h, { type: HF, samples: N.aa }), b, w, h };
}
const FX = { choc: 0, fondu: 1 }; // écrits par la vue, lus ici
function image(t) {
  renderer.info.reset();
  cibles();
  renderer.setRenderTarget(RT.m);
  renderer.render(scene, camera);
  let s = RT.m;
  for (let i = 0; i < RT.b.length; i++) {
    const U = mBas.uniforms;
    U.t.value = s.texture;
    U.p.value.set(1 / s.width, 1 / s.height);
    U.k.value = i ? 0 : 1;
    passe(mBas, RT.b[i]);
    s = RT.b[i];
  }
  renderer.autoClear = false;
  for (let i = RT.b.length - 1; i > 0; i--) {
    const U = mHaut.uniforms;
    U.t.value = RT.b[i].texture;
    U.p.value.set(1 / RT.b[i].width, 1 / RT.b[i].height);
    passe(mHaut, RT.b[i - 1]);
  }
  renderer.autoClear = true;
  const U = mFin.uniforms,
    R = REGLAGES;
  U.t.value = RT.m.texture;
  U.h.value = RT.b[0].texture;
  U.a.value.set(R.exposition, R.halo * 0.3, R.contraste, R.vignettage);
  U.b.value.set(R.saturation, R.grain, 0, 0);
  U.T.value = t % 60;
  U.choc.value = FX.choc;
  U.fondu.value = FX.fondu;
  passe(mFin, null);
}
// qualité automatique : baisse vite, remonte prudemment, ne réessaie pas tout de suite un niveau qui a échoué
const _qa = { t: new Float64Array(50), n: 0, der: 0, mauvais: 9, quand: 0 };
function adapterQualite(now) {
  if (REGLAGES.qualite !== "auto") return;
  const q = _qa;
  if (q.n && now - q.t[(q.n - 1) % 50] > 250) q.n = 0;
  const vieux = q.t[q.n % 50];
  q.t[q.n % 50] = now;
  q.n++;
  if (q.n <= 50 || now - q.der < 1500) return;
  const dt = (now - vieux) / 50,
    vise = 1000 / REGLAGES.imagesParSeconde;
  let n = niveau;
  if (dt > vise * 1.22 && n > 0) {
    n--;
    q.mauvais = niveau;
    q.quand = now;
  } else if (dt < vise * 1.06 && n < NIVEAUX.length - 1 && (n + 1 < q.mauvais || now - q.quand > 45000)) n++;
  if (n !== niveau) {
    niveau = n;
    q.der = now;
    q.n = 0;
  }
}
