/* Rendu d'un liquide simulé (fluide.js) dans un récipient de verre : la forme suit la paroi intérieure et le ménisque ; chaque pixel lance un
   rayon réfracté (n = 1,33) dans le liquide et y applique la loi de Beer-Lambert (absorption par point), la diffusion (trouble, précipité)
   et l'émission propre (chimiluminescence). Le fond vu à travers est une image de la scène prise sans les liquides ni les verres. */
import * as THREE from 'three';
import { Fluide } from './fluide.js';
export { teinte, eps, Fluide } from './fluide.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), H16 = THREE.DataUtils.toHalfFloat;
/* profils intérieurs mesurés sur les modèles LabAtlas (mètres) : [hauteur, rayon] */
export const PROFILS = {
  becher250: { fichier: 'atlas/002_beaker_low_form_250ml.glb', fond: 0.0045, p: [[0, 0.028], [0.0015, 0.033], [0.005, 0.035], [0.072, 0.035]] },
  becher100: { fichier: 'atlas/004_beaker_low_form_pyrex_1000_100_100ml.glb', fond: 0.0035, p: [[0, 0.018], [0.001, 0.0215], [0.004, 0.0236], [0.058, 0.0238]] },
  becher1000: { fichier: 'atlas/005_beaker_tall_form_1000ml_105mm.glb', fond: 0.005, p: [[0, 0.044], [0.003, 0.048], [0.007, 0.0498], [0.128, 0.0499]] },
  tube25: { fichier: 'atlas/124_test_tube_25x150mm.glb', fond: 0.0014, p: [[0, 0.0015], [0.001, 0.0046], [0.003, 0.0076], [0.006, 0.0098], [0.0111, 0.0113], [0.14, 0.0113]] },
  tube18: { fichier: 'atlas/123_test_tube_18x150mm.glb', fond: 0.0012, p: [[0, 0.001], [0.0008, 0.0034], [0.0024, 0.0056], [0.0045, 0.007], [0.0078, 0.0078], [0.14, 0.0078]] },
  fiole100: { fichier: 'atlas/047_volumetric_flask_100ml.glb', fond: 0.004, p: [[0, 0.0145], [0.0055, 0.0213], [0.0149, 0.0256], [0.0244, 0.0261], [0.0338, 0.0223], [0.0433, 0.0165], [0.0528, 0.0106], [0.0622, 0.0072], [0.0717, 0.0063], [0.081, 0.0065], [0.152, 0.0066]] },
  conique15: { fichier: 'atlas/041_conical_centrifuge_tube_15ml.glb', fond: 0.0015, p: [[0, 0.0012], [0.002, 0.0019], [0.021, 0.0081], [0.0235, 0.0084], [0.098, 0.0085]] },
};
const VS = `varying vec3 vL; varying vec3 vN; varying vec4 vC; void main(){ vL=position; vN=normal; vC=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=vC; }`;
const FS = `precision highp float; precision highp sampler3D;
uniform sampler3D champ, lum; uniform sampler2D fond, prof; uniform vec3 cam, tailleG, origineG, lumDir, ambiant; uniform mat4 mvp; uniform float niv, haut, rmax, emis, temps, onde, creux, eclair; varying vec3 vL; varying vec3 vN; varying vec4 vC;
float ray(float y){ return texture2D(prof, vec2(clamp(y/haut,0.,1.),.5)).r; }
float surf(vec2 p){ float r=length(p); return niv + onde*sin(r*900.-temps*26.)*exp(-r*60.) - creux*exp(-r*r/(rmax*rmax*.09)); }
bool dedans(vec3 p){ return p.y>0. && p.y<surf(p.xz) && dot(p.xz,p.xz) < pow(ray(p.y),2.); }
vec3 versEcran(vec3 p){ vec4 c=mvp*vec4(p,1.); return vec3(c.xy/c.w*.5+.5, c.w); }
void main(){
  vec3 V=normalize(vL-cam); vec3 N=normalize(vN); if(dot(N,V)>0.) N=-N;
  float haute = smoothstep(.75,.95,N.y);
  if(haute>.5){ vec2 g=vL.xz; float e=.0006; N=normalize(vec3(surf(g-vec2(e,0.))-surf(g+vec2(e,0.)), 2.*e, surf(g-vec2(0.,e))-surf(g+vec2(0.,e)))); }
  float cs=max(0.,-dot(N,V)); float F=.02+.98*pow(1.-cs,5.);
  vec3 D = haute>.5 ? refract(V,N,1./1.333) : normalize(mix(V, refract(V,N,1.47/1.40), .55));
  vec3 p=vL+D*rmax*.012; float pas=rmax*2.9/44.; vec3 T=vec3(1.), L=vec3(0.); float s=0.; vec3 q=p; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  p+=D*pas*(j-.5)*.35;
  for(int i=0;i<64;i++){ if(!dedans(p)) { if(i>1) break; } q=p;
    vec3 u=(p-origineG)/tailleG; vec4 k=texture(champ,u); vec3 ext=k.rgb+k.a; vec3 tr=exp(-ext*pas);
    float prof_=max(0., niv-p.y); vec3 li=ambiant*exp(-k.rgb*rmax*.55)*(.72+.28*exp(-prof_*k.a*.5)) ;
    vec3 src=li*k.a; if(emis>0.) src+=texture(lum,u).rgb*emis;
    L+=T*src*mix((1.-tr)/max(ext,vec3(1e-3)), vec3(pas), step(ext*pas, vec3(.01))); T*=tr; p+=D*pas; s+=pas; if(max(T.r,max(T.g,T.b))<.004) break; }
  /* sortie : le rayon continue derrière le récipient ; on lit l'image du fond à cet endroit */
  vec3 sN = q.y<rmax*.06 ? vec3(0.,1.,0.) : normalize(vec3(-q.x,0.,-q.z)); vec3 O=refract(D,sN,1.333); bool tot=dot(O,O)<.01; if(tot) O=normalize(D+sN*.35);
  vec3 e=versEcran(q+O*rmax*(2.2)); vec2 uv=clamp(e.xy,.002,.998); vec3 B=texture2D(fond,uv).rgb; if(tot) B*=.86;
  vec3 col=B*T+L;
  /* reflets de la surface libre */
  if(haute>.5){ vec3 Rf=reflect(V,N); vec3 ciel=mix(vec3(.62,.66,.68),vec3(1.05),smoothstep(0.,.8,Rf.y))*ambiant; float sp=pow(max(0.,dot(Rf,lumDir)),240.)*3.*eclair; col=mix(col,ciel,F*.85)+sp; }
  else { float bord=smoothstep(.0011,.0001,abs(vL.y-niv)); col*=1.-.6*bord; }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/* image de la scène sans liquides ni verres, une fois par image affichée */
class Fond { constructor() { this.rt = null; this.verres = new Set(); this.mats = new Set(); this.liqs = new Set(); this.occupe = false; this.im = -1; }
  prendre(rend, scene, cam) { if (this.gele && this.rt) return; if (this.occupe || this.im === rend.info.render.frame) return; this.occupe = true; const t = rend.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(2, Math.round(t.x * 0.6)), h = Math.max(2, Math.round(t.y * 0.6));
    if (!this.rt) this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 0 }); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    const vis = []; for (const o of [...this.verres, ...this.liqs]) { vis.push([o, o.visible]); o.visible = false; } for (const m of this.mats) m.visible = false; const sa = rend.shadowMap.autoUpdate, an = rend.getRenderTarget(); rend.shadowMap.autoUpdate = false; rend.setRenderTarget(this.rt); rend.clear(); rend.render(scene, cam); rend.setRenderTarget(an); rend.shadowMap.autoUpdate = sa; for (const [o, x] of vis) o.visible = x; for (const m of this.mats) m.visible = true; this.im = rend.info.render.frame; this.occupe = false; } }
export const FOND = new Fond();
export const verreReel = (o = {}) => { const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 1, envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide, ...o }); const fond_ = o.opacity ?? 0.05;
  /* verre fin : presque invisible de face, bord sombre et réfléchissant en incidence rasante */
  m.opacity = 1; m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float rz = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); float bd = pow(rz, 2.6); float br = clamp(max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) - 1.05, 0., 1.); outgoingLight = mix(outgoingLight, outgoingLight * vec3(.36,.43,.45), smoothstep(.55,.98,rz)); diffuseColor.a = clamp(${fond_.toFixed(3)} + bd * .55 + br * .5, 0., .92);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'verre' + fond_; FOND.mats.add(m); return m; };
/* remplace le verre exporté par un verre fin ; les verres sont exclus de l'image de fond */
export function vitrer(objet, { sauf = /ink|label|print|ceramic|silk|scale|cobalt|RG610/i, tout = null, opt = {} } = {}) { const m = verreReel(opt); objet.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; const n = o.material.name || ''; if ((/verre|glass|optic|boro/i.test(n) && !sauf.test(n)) || (tout && tout.test(n))) { o.material = /amber/i.test(n) ? verreReel({ color: 0x7a3a12, opacity: 0.62 }) : /cobalt/i.test(n) ? o.material : m; o.castShadow = false; o.renderOrder = 4; FOND.verres.add(o); } else if (o.material.transparent && /ink|print|ceramic|silk|scale/i.test(n)) { o.renderOrder = 5; o.material.depthWrite = false; } }); return objet; }

/* CUVE : simulation + maillage. optique(c, o) remplit o = [absR, absV, absB, diffusion] (m⁻¹) ; lumiere(c, o) remplit o = [r, v, b] (émission) */
export class Cuve extends THREE.Group {
  constructor({ profil, optique, lumiere = null, N = 30, hMax, menisque = false, ...reste }) {
    super(); this.f = new Fluide({ profil, N, hMax, ...reste }); this.optique = optique; this.lumiere = lumiere; const f = this.f, nx = f.nx - 2, ny = f.ny - 2; this.d = new Uint16Array(nx * ny * nx * 4); this.tex = new THREE.Data3DTexture(this.d, nx, ny, nx); Object.assign(this.tex, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 });
    if (lumiere) { this.dl = new Uint16Array(nx * ny * nx * 4); this.texL = new THREE.Data3DTexture(this.dl, nx, ny, nx); Object.assign(this.texL, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 }); }
    const np = 128, pr = new Float32Array(np * 4); for (let i = 0; i < np; i++) pr[i * 4] = f.rayon(f.H * i / (np - 1)); const tp = new THREE.DataTexture(pr, np, 1, THREE.RGBAFormat, THREE.FloatType); tp.needsUpdate = true;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { champ: { value: this.tex }, lum: { value: this.texL || this.tex }, fond: { value: null }, prof: { value: tp }, cam: { value: V3() }, mvp: { value: new THREE.Matrix4() }, tailleG: { value: V3(2 * f.R, f.H, 2 * f.R) }, origineG: { value: V3(-f.R, 0, -f.R) }, lumDir: { value: V3(-0.32, 0.8, 0.5).normalize() }, ambiant: { value: V3(0.86, 0.86, 0.84) }, niv: { value: 0 }, haut: { value: f.H }, rmax: { value: f.R }, emis: { value: lumiere ? 1 : 0 }, temps: { value: 0 }, onde: { value: 0 }, creux: { value: 0 }, eclair: { value: 1 } } });
    this.NS = 56; this.NR = 9; this.NY = 22; this.mail = new THREE.Mesh(this.geo(), this.mat); this.mail.renderOrder = 3; this.mail.frustumCulled = false; this.add(this.mail); FOND.liqs.add(this.mail);
    this.mail.onBeforeRender = (r, sc, cam) => { FOND.prendre(r, sc, cam); const U = this.mat.uniforms; U.fond.value = FOND.rt.texture; U.cam.value.copy(cam.position); this.mail.worldToLocal(U.cam.value); U.mvp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(this.mail.matrixWorld); };
    this.menSeuil = menisque.seuil || 88; if (menisque) { /* ménisque concave souligné : c'est son point le plus bas qu'on amène sur le trait */ const p = []; for (let i = 0; i <= 12; i++) { const k = i / 12; p.push(new THREE.Vector2((menisque.r || 0.00625) * k + 1e-5, 0.0021 * k ** 2.6)); } this.men = new THREE.Mesh(new THREE.LatheGeometry(p, 40), new THREE.MeshBasicMaterial({ color: 0x1f5673, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); this.men.renderOrder = 6; this.add(this.men); FOND.verres.add(this.men); }
    this.acc = 0; this.vu = -1; this.nVu = -1; this.eveil = 2; this.maj(true);
  }
  geo() { const { NS, NR, NY } = this, n = (NY + NR + 1) * (NS + 1), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const I = []; for (let a = 0; a < NY + NR; a++) { if (a === NY - 1) continue; for (let b = 0; b < NS; b++) { const p = a * (NS + 1) + b, q = p + NS + 1; I.push(p, q, p + 1, p + 1, q, q + 1); } } g.setIndex(I); return g; }
  forme() { const f = this.f, yS = f.niveau, P = this.mail.geometry.attributes.position, Nn = this.mail.geometry.attributes.normal, { NS, NR, NY } = this, men = Math.min(0.0016, f.R * 0.09); let i = 0; const W = this.mat.uniforms, crx = W.creux.value;
    const pose = (r, y, nr, ny) => { for (let b = 0; b <= NS; b++) { const a = b / NS * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.setXYZ(i, c * r, y, s * r); Nn.setXYZ(i, c * nr, ny, s * nr); i++; } };
    for (let a = 0; a < NY; a++) { const k = a / (NY - 1), y = (yS + men * 0.8) * (k < 0.35 ? k * k / 0.35 : k), r = f.rayon(y) * 0.992, dr = (f.rayon(y + 2e-4) - f.rayon(Math.max(0, y - 2e-4))) / 4e-4, l = Math.hypot(1, dr); pose(a ? r : r * 0.02, y, 1 / l, -dr / l); }
    const rs = f.rayon(yS) * 0.992; for (let a = 0; a <= NR; a++) { const k = 1 - a / NR, r = rs * k, y = yS + men * 0.8 * Math.exp((k - 1) * rs / men / 0.9) - crx * Math.exp(-(r * r) / (f.R * f.R * 0.09)); pose(Math.max(1e-5, r), y, 0, 1); }
    P.needsUpdate = Nn.needsUpdate = true; W.niv.value = yS + men * 0.15; this.mail.visible = f.ml > 0.02; this.nVu = f.ml; if (this.men) { this.men.visible = f.ml > this.menSeuil; this.men.position.y = yS; } }
  champ() { const f = this.f, nx = f.nx - 2, ny = f.ny - 2, o = [0, 0, 0, 0], c = [0, 0, 0, 0], d = this.d, C = f.C, jm = f.jmax; let p = 0; const ol = [0, 0, 0];
    for (let k = 1; k <= nx; k++) for (let j = 1; j <= ny; j++) { const jj = Math.min(j, jm); for (let i = 1; i <= nx; i++) { let q = i + f.sy * jj + f.sz * k; if (!f.plein[q]) { /* on prolonge la couleur du bord vers la paroi */ const x = i - (nx + 1) / 2, z = k - (nx + 1) / 2, l = Math.hypot(x, z) || 1; let t = l; do { t -= 0.7; q = Math.round((nx + 1) / 2 + x / l * t) + f.sy * jj + f.sz * Math.round((nx + 1) / 2 + z / l * t); } while (t > 0 && !f.plein[q]); }
      c[0] = C[0][q]; c[1] = C[1][q]; c[2] = C[2][q]; c[3] = C[3][q]; o[0] = o[1] = o[2] = o[3] = 0; this.optique(c, o, this); d[p] = H16(Math.min(6e4, o[0])); d[p + 1] = H16(Math.min(6e4, o[1])); d[p + 2] = H16(Math.min(6e4, o[2])); d[p + 3] = H16(Math.min(6e4, o[3])); if (this.lumiere) { ol[0] = ol[1] = ol[2] = 0; this.lumiere(c, ol, this); this.dl[p] = H16(ol[0]); this.dl[p + 1] = H16(ol[1]); this.dl[p + 2] = H16(ol[2]); } p += 4; } }
    this.tex.needsUpdate = true; if (this.texL) this.texL.needsUpdate = true; this.vu = f.version; }
  maj(force) { if (force || Math.abs(this.f.ml - this.nVu) > 1e-4 || this.cx !== this.mat.uniforms.creux.value) { this.cx = this.mat.uniforms.creux.value; this.forme(); } if (force || this.vu !== this.f.version) this.champ(); }
  /* appelé à chaque image ; la simulation s'endort quand plus rien ne bouge */
  tick(dt) { const f = this.f; this.acc = Math.min(0.1, this.acc + dt); const U = this.mat.uniforms; U.temps.value += dt; U.onde.value = Math.min(0.0009, f.ampl * 0.0022) + (f.secousse ? 0.0006 : 0); const cr = Math.min(f.niveau * 0.45, (f.agit / 60) ** 2 * f.R * 0.55); U.creux.value += (cr - U.creux.value) * Math.min(1, dt * 3); if (Math.abs(U.creux.value - (this.cx || 0)) < 5e-5 && cr < 1e-6) U.creux.value = this.cx || 0;
    if (f.agit || f.secousse || f.ampl > 0.003 || this.actif) this.eveil = 2.5; let n = 0; while (this.acc >= 1 / 30 && n < 2) { this.acc -= 1 / 30; n++; if (this.eveil > 0) { const e = f.pas(1 / 30); this.eveil = e > 0.0006 ? Math.max(this.eveil, 0.6) : this.eveil - 1 / 30; } } if (n === 2) this.acc = 0; this.maj(false); }
  get surfaceY() { return this.f.niveau; }
  reveiller() { this.eveil = 2.5; }
}
/* filet de liquide qui tombe d'un bec jusqu'à la surface */
export function filet(couleur = 0xf4fafc, op = 0.55) { const g = new THREE.CylinderGeometry(1, 0.72, 1, 14, 12, true); g.translate(0, -0.5, 0); const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: couleur, transparent: true, opacity: op, roughness: 0.02, envMapIntensity: 1.8, depthWrite: false, clearcoat: 1 })); m.renderOrder = 6; m.visible = false; FOND.verres.add(m); const base = g.attributes.position.array.slice();
  m.userData.poser = (p, y, r, t) => { m.visible = r > 0; if (!m.visible) return; m.position.copy(p); m.scale.set(r, Math.max(1e-4, p.y - y), r); const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const k = 1 + 0.12 * Math.sin(base[i + 1] * 30 + t * 40); a[i] = base[i] * k; a[i + 2] = base[i + 2] * k; } g.attributes.position.needsUpdate = true; }; return m; }
/* une goutte qui se détache, tombe (g = 9,81) et entre dans la cuve ; promesse résolue à l'impact */
export function goutte(R, scene, depart, cuve, c, { ml = 0.05, couleur = 0xf4fafc, x = 0, z = 0, vf = 1 } = {}) { const r = Math.cbrt(ml * 1e-6 * 3 / 4 / Math.PI), m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), new THREE.MeshPhysicalMaterial({ color: couleur, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.85, envMapIntensity: 1.6 })); scene.add(m); const w = cuve.getWorldPosition(V3()), yS = w.y + cuve.surfaceY, h = Math.max(0.002, depart.y - yS), tc = Math.sqrt(2 * h / 9.81), tf = 0.28;
  return R.tween(tf, (e, k) => { m.position.copy(depart); m.position.y -= r * (0.2 + k * 0.9); m.scale.set(0.5 + 0.45 * k, 0.4 + 0.85 * k, 0.5 + 0.45 * k); }).then(() => R.tween(Math.max(0.09, tc * 1.6), (e, k) => { m.scale.setScalar(1); m.position.set(depart.x, depart.y - r - (h - r) * k * k, depart.z); })).then(() => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); cuve.f.ajouter(ml, c, { x, z, vy: Math.min(0.32, 0.12 + Math.sqrt(2 * 9.81 * h) * 0.14) * vf }); cuve.reveiller(); }); }
/* grains solides ou bulles entraînés par le courant : etat [x, y, z, taille, posé] */
export class Grains extends THREE.InstancedMesh {
  constructor(cuve, max, { couleur = 0xffffff, r = 0.0006, chute = 0.02, geo = null, mat = null } = {}) { super(geo || new THREE.IcosahedronGeometry(1, 0), mat || new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.35 }), max); this.cuve = cuve; this.max = max; this.r = r; this.chute = chute; this.g = []; this.count = 0; this.frustumCulled = false; this.castShadow = false; cuve.add(this); this.M4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); }
  semer(n, { x = 0, z = 0, d = 0.006, y = null, r = this.r, vr = 0.35 } = {}) { for (let i = 0; i < n && this.g.length < this.max; i++) { const a = Math.random() * 6.283, b = Math.sqrt(Math.random()) * d; this.g.push({ x: x + Math.cos(a) * b, z: z + Math.sin(a) * b, y: (y ?? this.cuve.surfaceY + 0.012) + Math.random() * 0.012, r: r * (1 - vr + Math.random() * 2 * vr), a: Math.random() * 6, b: Math.random() * 6, pose: false }); } }
  tick(dt, dissoudre) { const f = this.cuve.f, yS = f.niveau; let S = 0; const tas = new Map(), pas = this.r * 1.7; for (let i = this.g.length - 1; i >= 0; i--) { const p = this.g[i]; const dans = p.y < yS; if (dissoudre && dans) p.r -= dissoudre(p) * dt; if (p.r < this.r * 0.12) { this.g.splice(i, 1); continue; }
      const V = dans ? f.vitesse(p.x, p.y, p.z) : [0, 0, 0], vy = dans ? (this.chute > 0 ? -this.chute * (p.r / this.r) : -this.chute) : -0.35; if (dans || this.chute > 0) { p.x += V[0] * dt; p.z += V[2] * dt; p.y += (V[1] + vy) * dt; } const rm = Math.max(0.0005, f.rayon(Math.max(0, p.y)) - p.r), l = Math.hypot(p.x, p.z); if (l > rm) { p.x *= rm / l; p.z *= rm / l; }
      if (this.chute > 0) { let ix = Math.round(p.x / pas), iz = Math.round(p.z / pas); const ht = (a, b) => (Math.hypot(a * pas, b * pas) > Math.max(rm, pas) ? 1e9 : tas.get(a + ',' + b) || 0); if (p.y < f.H * 0.6) for (let g = 0; g < 3; g++) { /* éboulement : le grain roule vers la case voisine la plus basse */ const h0 = ht(ix, iz); let bx = 0, bz = 0, m = h0 - p.r * 0.9; for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = ht(ix + u, iz + w); if (h < m) { m = h; bx = u; bz = w; } } if (!bx && !bz) break; if (p.y > h0 + p.r * 4) break; p.x += bx * pas; p.z += bz * pas; ix += bx; iz += bz; }
        const cle = ix + ',' + iz; let y0 = p.r * 0.6; const pr = f.profil; for (let k = 0; k < pr.length - 1 && pr[k][1] < l + p.r * 0.5; k++) y0 = Math.max(y0, pr[k][0] + p.r * 0.5); y0 += (tas.get(cle) || 0); if (p.y <= y0) { p.y = y0; p.pose = true; tas.set(cle, (tas.get(cle) || 0) + p.r * 1.1); } else p.pose = false; } else if (p.y > yS - p.r * 0.5) { this.g.splice(i, 1); this.arrive && this.arrive(p); continue; }
      S += p.r ** 3; }
    this.count = this.g.length; for (let i = 0; i < this.g.length; i++) { const p = this.g[i]; this.q.setFromEuler(this.e.set(p.a, p.b, 0)); this.M4.compose(V3(p.x, p.y, p.z), this.q, V3(p.r, p.r, p.r)); this.setMatrixAt(i, this.M4); } this.instanceMatrix.needsUpdate = true; return S; }
}

/* MATÉRIAU LIQUIDE : remplace le matériau d'un volume simple (cylindre d'axe y ou parallélépipède) déjà présent dans une scène.
   Même couleur et même opacité qu'avant (mat.color, mat.opacity restent réglables), mais l'aspect est calculé : réfraction du fond, absorption
   selon l'épaisseur réellement traversée, surface libre brillante, trouble (mat.trouble, m⁻¹). Aucune simulation : pour les liquides au repos. */
const VS2 = `varying vec3 vW; varying vec3 vO; varying vec3 vN2; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vO=position; vN2=normalize(mat3(transpose(inverse(modelMatrix)))*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS2 = `precision highp float; uniform sampler2D fond; uniform mat4 inv, vp; uniform vec3 bmin, bmax, absb, ambiant, teint, lumDir, axe; uniform float trouble, boite, ech; varying vec3 vW; varying vec3 vO; varying vec3 vN2;
void main(){ vec3 V=normalize(vW-cameraPosition), N=normalize(vN2); if(dot(N,V)>0.) N=-N; float haut=smoothstep(.8,.95,dot(N,axe))*step(.0,axe.y+1.); bool libre=haut>.5&&N.y>.7;
  vec3 D=libre?refract(V,N,1./1.333):normalize(mix(V,refract(V,N,1.47/1.40),.55)); vec3 p=(inv*vec4(vW,1.)).xyz, d=(inv*vec4(D,0.)).xyz; vec3 c=(bmin+bmax)*.5, h=max((bmax-bmin)*.5,vec3(1e-6)); vec3 q=(p-c)/h, e=d/h; e+=vec3(1e-9);
  vec3 tt=(sign(e)-q)/e; float t; vec3 nS; if(boite>.5){ t=min(tt.x,min(tt.y,tt.z)); nS=t==tt.y?vec3(0.,-sign(e.y),0.):t==tt.x?vec3(-sign(e.x),0.,0.):vec3(0.,0.,-sign(e.z)); }
  else { float A=dot(e.xz,e.xz), B=dot(q.xz,e.xz), C=dot(q.xz,q.xz)-1.; float tc=A<1e-12?1e9:(-B+sqrt(max(0.,B*B-A*C)))/A; t=min(tc,tt.y); vec3 k=q+e*t; nS=tc<tt.y?vec3(-k.x,0.,-k.z):vec3(0.,-sign(e.y),0.); }
  t=max(t,0.); vec3 ext=absb+trouble, T=exp(-ext*t); vec3 L=ambiant*teint*trouble*mix((1.-T)/max(ext,vec3(1e-3)),vec3(t),step(ext*t,vec3(.01)))*.9;
  vec3 S=normalize(vN2*0.+(transpose(mat3(inv))*(nS/h))), O=refract(D,S,1.333); bool tot=dot(O,O)<.01; if(tot) O=normalize(D+S*.35); vec4 w=vp*vec4(vW+D*t+O*ech*1.1,1.); vec2 uv=clamp(w.xy/w.w*.5+.5,.002,.998); vec3 B=texture2D(fond,uv).rgb; if(tot) B*=.86; vec3 col=B*T+L;
  float F=.02+.98*pow(1.-max(0.,-dot(N,V)),5.); vec3 R=reflect(V,N); if(libre){ vec3 ciel=mix(vec3(.62,.66,.68),vec3(1.05),smoothstep(0.,.8,R.y))*ambiant; col=mix(col,ciel,F*.85)+pow(max(0.,dot(R,lumDir)),240.)*3.; float b=boite>.5?max(abs(q.x),abs(q.z)):length(q.xz); col*=1.-.4*smoothstep(.93,1.,b); }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export class MatLiquide extends THREE.ShaderMaterial {
  constructor({ color = 0xeaf4fa, opacity = 0.5, trouble = 0, boite = false } = {}) { super({ vertexShader: VS2, fragmentShader: FS2, uniforms: { fond: { value: null }, inv: { value: new THREE.Matrix4() }, vp: { value: new THREE.Matrix4() }, bmin: { value: V3() }, bmax: { value: V3() }, absb: { value: V3() }, teint: { value: V3(1, 1, 1) }, axe: { value: V3(0, 1, 0) }, ambiant: { value: V3(0.86, 0.86, 0.84) }, lumDir: { value: V3(-0.32, 0.8, 0.5).normalize() }, trouble: { value: 0 }, boite: { value: boite ? 1 : 0 }, ech: { value: 0.01 } } }); this.color = new THREE.Color(color); this.force = opacity; this.trouble = trouble; }
}
/* « opacity » pilote l'intensité de la teinte ; le matériau lui-même reste opaque */
export const absDe = (color, op, D) => { const k = Math.min(0.985, op * 1.12); return [color.r, color.g, color.b].map((c) => -Math.log(Math.max(0.012, 1 - k * (1 - c))) / D); };
export function liquefier(m, { boite = null, trouble = 0, opacite = null, diametre = null } = {}) {
  const a = m.material, bt = boite ?? /Box/.test(m.geometry.type), n = new MatLiquide({ color: a.color, opacity: opacite ?? a.opacity, trouble, boite: bt }); Object.defineProperty(n, 'opacity', { get: () => n.force, set: (v) => { if (n.color) n.force = v; }, configurable: true }); n.force = opacite ?? a.opacity;
  m.material = n; m.renderOrder = 1; m.castShadow = false; m.receiveShadow = false; FOND.liqs.add(m); const E = V3(), Q = new THREE.Quaternion(), W = V3();
  m.onBeforeRender = (r, sc, cam) => { FOND.prendre(r, sc, cam); const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const U = n.uniforms; m.matrixWorld.decompose(W, Q, E); U.fond.value = FOND.rt.texture; U.inv.value.copy(m.matrixWorld).invert(); U.vp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.bmin.value.copy(g.boundingBox.min); U.bmax.value.copy(g.boundingBox.max); const D = diametre || Math.max(0.0015, Math.min(g.boundingBox.max.x - g.boundingBox.min.x, 9) * Math.abs(E.x)); U.absb.value.set(...absDe(n.color, n.force, D)); U.teint.value.set(n.color.r, n.color.g, n.color.b); U.trouble.value = n.trouble; U.ech.value = D; U.axe.value.set(0, 1, 0).applyQuaternion(Q); n.uniformsNeedUpdate = true; };
  return m; }
