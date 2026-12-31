// Feu de cheminée et bougies. Le feu est un vrai volume : chaque pixel avance dans la flamme et additionne
// la lumière qu'elle émet. Les bougies ont leur flamme en goutte : base bleue, cône sombre autour de la mèche, cœur blanc.
import * as THREE from 'three'

/* RÉGLAGES
   force    : éclat du feu (0,5 braises mourantes à 1,8 flambée)
   vitesse  : montée des flammes (0,6 lent à 1,6 vif)
   pas      : échantillons par pixel dans le feu (10 = téléphone, 28 = fin)
   bougie   : éclat des bougies et lampes (0,5 à 1,6)
   halo     : lueur autour de chaque flamme (0 à 1) */
export const FLAMMES = { force: 1, vitesse: 1, pas: 26, pasBas: 13, bougie: 1, halo: .5 }

const uT = { value: 0 }
/** À appeler à chaque image, une seule fois. */
export const avancerFlammes = t => { uT.value = t % 600 }

const BRUIT = `
float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`
const FIN = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`

/** Le volume de flammes, posé en y = 0. l, h, p : largeur, hauteur, profondeur (m). */
export function feu({ l = .66, h = .66, p = .26, basse = false } = {}) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.AdditiveBlending,
    uniforms: { uT, uD: { value: new THREE.Vector3(l / 2, h, p / 2) }, uF: { value: FLAMMES.force }, uV: { value: FLAMMES.vitesse }, uO: { value: new THREE.Vector3() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; uniform float uT, uF, uV; uniform vec3 uD, uO; varying vec3 vP;` + BRUIT + `
    // Des langues séparées : chacune naît sur la braise, s'étire, se tord et se détache. On additionne la chaleur traversée,
    // puis on la traduit en couleur comme un corps chaud : rouge sombre sur les bords, orange, or pâle là où la flamme est épaisse.
    float dens(vec3 q){
      float t = uT * uV, y = q.y; vec3 w = vec3(q.x * 4.5, y * 2.8 - t * 1.6, q.z * 5. + t * .2);
      float mou = smoothstep(.0, .45, y); q.x += (n3(w) - .5) * .34 * mou + (n3(w * 2.6 + 5.) - .5) * .13 * mou + (n3(w * 6.1 + 2.) - .5) * .035 * smoothstep(.02, .2, y); q.z += (n3(w + 11.) - .5) * .16 * mou;
      float col = n3(vec3(q.x * 13. + 4., t * .55, q.z * 9.)), H = (.09 + .42 * smoothstep(.30, .80, col)) * (1. - 6.8 * q.x * q.x) * (.82 + .36 * n3(vec3(q.x * 5., t * 2.1, 6.)));     // chaque langue a sa hauteur
      float k = y / max(H, .03), n = n3(vec3(q.x * 22., y * 6.5 - t * 4.2, q.z * 22. + 3.)) * .62 + n3(vec3(q.x * 52., y * 15. - t * 8., q.z * 52.)) * .38;
      float f = 1. - k - 26. * q.z * q.z - 2.6 * q.x * q.x + (n - .5) * (.35 + 1.1 * k); f *= mix(1., smoothstep(.22, .50, col), smoothstep(.04, .16, y));
      f *= smoothstep(uD.y, uD.y * .8, y); return smoothstep(.02, .40, f) * (1. - .55 * smoothstep(.45, 1.1, f)) * smoothstep(.0, .07, y + .03 * n); }
    void main(){
      vec3 d = normalize(vP - uO), i = 1. / d, a = (vec3(-uD.x, 0., -uD.z) - uO) * i, b = (vec3(uD.x, uD.y, uD.z) - uO) * i, mn = min(a, b), mx = max(a, b);
      float t0 = max(max(mn.x, max(mn.y, mn.z)), 0.), t1 = min(mx.x, min(mx.y, mx.z)); const int N = ${basse ? FLAMMES.pasBas : FLAMMES.pas}; float pas = (t1 - t0) / float(N);
      float s = t0 + pas * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uT) * 43758.5453), E = 0., Y = 0.;
      for (int k = 0; k < N; k++) { vec3 q = uO + d * s; float e = dens(q) * pas; E += e; Y += e * q.y; s += pas; }
      float hy = Y / max(E, 1e-4) / uD.y, e = 1. - exp(-E * 11. * (1. - .45 * hy)); if (e < .004) discard;
      vec3 L = vec3(1.55 * e, .70 * pow(e, 1.75), .20 * pow(e, 3.6)) * (.35 + 1.75 * e);
      gl_FragColor = vec4(L * uF, 1.);` + FIN + `}`,
  })
  const g = new THREE.BoxGeometry(l, h, p); g.translate(0, h / 2, 0)
  const o = new THREE.Mesh(g, m); o.renderOrder = 6; o.name = 'feu'
  const v = new THREE.Vector3(); o.onBeforeRender = (r, s, c) => { m.uniforms.uO.value.copy(o.worldToLocal(v.setFromMatrixPosition(c.matrixWorld))); m.uniforms.uF.value = FLAMMES.force; m.uniforms.uV.value = FLAMMES.vitesse; m.uniformsNeedUpdate = true }
  return o
}

let _braise = null
/** L'écorce noire, fendue de rouge, qui respire. Demande l'attribut aB (chaleur, 0 à 1) ; réglée pour des bûches d'un demi-mètre. */
export function matiereBraise() {
  if (_braise) return _braise
  return _braise = new THREE.ShaderMaterial({
    uniforms: { uT, uF: { value: 1 } },
    vertexShader: 'attribute float aB; varying vec3 vP, vN, vV; varying float vB; void main(){ vP = position; vB = aB; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT, uF; varying vec3 vP, vN, vV; varying float vB;` + BRUIT + `
    void main(){ float a = n3(vP * vec3(34., 90., 90.)), b = n3(vP * 210.), c = n3(vP * 26. + 7.), r = abs(n3(vP * vec3(48., 74., 74.) + 3.) - .5) * 2.; vec3 n = normalize(vN);
      float souffle = .62 + .38 * n3(vec3(vP.xz * 9., uT * .55)) + .10 * sin(uT * 2.3 + vP.x * 20.);
      float fente = smoothstep(.085, .0, r) * smoothstep(.46, .74, c + vB * .30), bas = smoothstep(.15, -.8, n.y);
      float rouge = clamp(max(fente * .8, bas * .62 * smoothstep(.38, .72, a)) + vB * smoothstep(.50, .80, a * .55 + c * .45) * .8, 0., 1.) * souffle;
      vec3 ecorce = mix(vec3(.010, .008, .007), vec3(.050, .036, .028), a * b); float cendre = smoothstep(.25, .95, n.y) * smoothstep(.44, .72, c * .6 + b * .4); ecorce = mix(ecorce, vec3(.26, .235, .215), cendre * (.45 + .4 * vB));
      vec3 lum = vec3(1.2, .46, .15) * (.30 + .9 * max(n.y, 0.) + .4 * max(n.z, 0.)) * (.88 + .12 * sin(uT * 9.) * sin(uT * 5.3));
      vec3 feu = mix(vec3(.8, .045, .004), vec3(1., .34, .05), smoothstep(.30, .95, rouge)) * rouge * rouge * 3.4 * uF; gl_FragColor = vec4(ecorce * lum + feu, 1.);` + FIN + `}`,
  })
}
/** Bûches calcinées et lit de braises : l'écorce noircit, se fend, et rougeoie dans les fentes. */
export function braises({ basse = false } = {}) {
  const g = new THREE.Group(); g.name = 'braises'
  const m = matiereBraise()
  const poser = (geo, b, x, y, z, rx, ry, rz) => { const n = geo.attributes.position.count; geo.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n).fill(b), 1)); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o) }
  const buche = (L, r, gr) => {
    const q = new THREE.CylinderGeometry(r, r * .94, L, basse ? 14 : 26, basse ? 10 : 22), P = q.attributes.position; q.rotateZ(Math.PI / 2)
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, y), k = 1 + .10 * Math.sin(a * 5 + x * 11 + gr) + .07 * Math.sin(a * 11 - x * 23 + gr * 2) + .05 * Math.sin(x * 47 + gr); P.setXYZ(i, x + (Math.abs(x) > L * .49 ? .012 * Math.sin(a * 3 + gr) : 0), y * k + .012 * Math.sin(x * 7 + gr), z * k) }
    q.computeVertexNormals(); return q
  }
  poser(buche(.56, .046, 1), .10, -.01, .13, -.045, 0, .05, .02); poser(buche(.50, .040, 4), .16, .03, .125, .055, 0, -.10, -.03); poser(buche(.44, .036, 8), .05, -.03, .205, .01, .1, .28, .10); poser(buche(.26, .026, 12), .3, .15, .215, .02, 0, -.7, -.35)
  const lit = new THREE.PlaneGeometry(.74, .27, basse ? 40 : 76, basse ? 16 : 30); lit.rotateX(-Math.PI / 2); const P = lit.attributes.position
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), b = Math.max(0, 1 - (x / .37) ** 2) * Math.max(0, 1 - (z / .135) ** 2), gr = Math.abs(Math.sin(x * 83 + Math.sin(z * 61) * 2) * Math.sin(z * 97 + Math.sin(x * 47) * 2)); P.setY(i, b * (.038 + .030 * gr)) }
  lit.computeVertexNormals(); poser(lit, .72, 0, .045, 0, 0, 0, 0)
  return g
}

/** Étincelles : quelques points qui montent en zigzag et s'éteignent. */
export function etincelles(n = 22) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.abs(Math.sin(i * 78.233 + 1.7) * 43758.5453) % 1; g.setAttribute('position', new THREE.BufferAttribute(a, 3))
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, uH: { value: 800 } },
    vertexShader: 'uniform float uT, uH; varying float vA; void main(){ float v = .22 + position.y * .3, k = fract(position.x * 7. + uT * v), gr = floor(position.x * 7. + uT * v); vec3 p = vec3((fract(position.z * 9. + gr * .37) - .5) * .46 + sin(uT * 5. + position.x * 40.) * .02 * k, .1 + k * (.35 + .3 * position.y), (position.x - .5) * .14); vA = (1. - k) * step(.45, fract(gr * .618 + position.y)); vec4 q = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = clamp(uH * .0032 / -q.z, 1., 5.); }',
    fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .45, .12) * 4. * vA * smoothstep(.5, .1, d), 1.);' + FIN + '}' })
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; o.onBeforeRender = r => { const t = r.getRenderTarget(); m.uniforms.uH.value = t ? t.height : r.domElement.height }; return o
}

/** Une flamme de bougie ou de lampe, posée sur sa mèche. h : hauteur (m) ; large : 1 bougie, 1,7 mèche plate de lampe. */
export function flamme({ h = .046, large = 1, graine = 0, calme = 1 } = {}) {
  const C = h * 2.1
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending,
    uniforms: { uT, uC: { value: C }, uH: { value: h }, uL: { value: large }, uG: { value: graine }, uK: { value: calme }, uB: { value: FLAMMES.bougie }, uA: { value: FLAMMES.halo } },
    vertexShader: `uniform float uC, uH; varying vec2 vQ; void main(){ vec3 o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz, v = cameraPosition - o; vec3 r = normalize(vec3(v.z, 0., -v.x) + vec3(1e-6, 0., 0.)), f = normalize(v), u = normalize(mix(vec3(0., 1., 0.), cross(f, r), .35));
      vQ = position.xy / uH; vec3 w = o + r * position.x + u * (position.y + uH * .5) + f * (uC * .95 + .012); vQ.y += .5; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: `uniform float uT, uL, uG, uK, uB, uA; varying vec2 vQ;` + BRUIT + `
    void main(){ vec2 q = vQ; float t = uT + uG * 13.7, va = n3(vec3(t * 1.3, uG, 2.)) - .5, vb = n3(vec3(t * 4.1, uG, 9.)) - .5, ht = 1. + uK * (.16 * va + .10 * vb);
      float y = q.y / ht; q.x += uK * (va * .34 + .10 * sin(t * 7.3 + y * 3.)) * y * y * step(0., y);
      float w = .235 * uL * pow(clamp(y + .02, 0., 1.), .46) * pow(clamp(1.02 - y, 0., 1.), .62) * (1. + .25 * (1. - y)), d = abs(q.x) / max(w, .001), dans = (y > -.02 && y < 1.02) ? 1. : 0.;
      float corps = smoothstep(1., .45, d) * dans, gaine = smoothstep(1.18, .92, d) * smoothstep(.62, .95, d) * dans;
      vec3 c = mix(vec3(1., .48, .10), vec3(1., .80, .42), smoothstep(.95, .2, d)); c = mix(c, vec3(1., .93, .74), smoothstep(.55, 0., d) * smoothstep(.18, .42, y) * smoothstep(.95, .6, y)); c = mix(c, vec3(1., .42, .07), smoothstep(.72, 1., y));
      float force = 5.2 * smoothstep(.06, .34, y) * (1. - .55 * smoothstep(.8, 1., y)); vec3 L = c * corps * force;
      L *= 1. - .72 * smoothstep(.13 * uL, .02, abs(q.x)) * smoothstep(.36, .10, y);                                  // cône sombre des vapeurs de cire
      L += vec3(.07, .16, .95) * (corps * .8 + gaine) * smoothstep(.34, .02, y) * 1.1;                                // base bleue
      float r = length(vec2(vQ.x * 1.3, (vQ.y - .55) * .95)); L += vec3(1., .46, .13) * uA * .40 * exp(-r * r * 3.2) * smoothstep(1.02, .45, r) * (1. + .5 * uK * va);
      // Hors du cône, le quad doit disparaître entièrement : sans cela son rectangle s'imprimait
      // sur le mur comme une vitre posée là.
      if (max(max(L.r, L.g), L.b) < .004) discard;
      gl_FragColor = vec4(L * uB, 1.);` + FIN + `}`,
  })
  const o = new THREE.Mesh(new THREE.PlaneGeometry(C, C), m); o.renderOrder = 8; o.frustumCulled = false; o.name = 'flamme'
  o.onBeforeRender = () => { m.uniforms.uB.value = FLAMMES.bougie; m.uniforms.uA.value = FLAMMES.halo }
  return o
}

/** Une bougie entière : bougeoir de laiton, cire coulée et translucide sous la flamme, mèche recourbée. */
export function bougie(fab, { h = .15, r = .0125, graine = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'bougie'
  const b = fab.constructeur(graine, .4), la = fab.mat('laiton', { etat: .35 })
  b.tour(la, [[0, 0], [.052, 0], [.060, .003], [.062, .010], [.056, .012], [.050, .007], [.020, .007], [.015, .014], [.015, .034], [.019, .037], [.0195, .040], [.0135, .041], [0, .041]], 0, 0, 0, { seg: 28, ch: .0008 }); b.tore(la, .015, .0028, .070, .012, 0, { vers: 'z+', seg: 16, seg2: 6 }); g.add(b.fin('bougeoir'))
  const seg = 28, ra = 26, P = [], U = [], I = [], pied = .038
  for (let j = 0; j <= ra; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * 6.2832, k = Math.min(1, j / 20), haut = j > 20 ? (j - 20) / 6 : 0; let R = r * (1 + .02 * Math.sin(a * 3 + graine)), y = pied + h * k
    // coulures : des bourrelets qui descendent du bord, chacun à sa longueur
    for (let c = 0; c < 5; c++) { const ac = c * 1.31 + graine, L = .25 + .5 * Math.abs(Math.sin(c * 5.1 + graine)), da = Math.atan2(Math.sin(a - ac), Math.cos(a - ac)), q = Math.exp(-(da * da) / .045); if (k > 1 - L) R += r * q * (.13 + .16 * Math.exp(-(((k - 1 + L) / .05) ** 2))); }
    y += .0028 * Math.sin(a * 2 + graine) * k ** 6; if (haut) { R *= 1 - haut * .94; y -= .0045 * Math.sin(Math.min(1, haut * 1.25) * 1.5708) }
    P.push(Math.cos(a) * R, y, Math.sin(a) * R); U.push(i / seg, haut ? 1 : k)
  }
  for (let j = 0; j < ra; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, c = a + seg + 1; I.push(a, c, a + 1, a + 1, c, c + 1) }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals()
  g.add(new THREE.Mesh(q, cire())); const meche = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -.004, 0], [0, .005, 0], [.002, .011, 0]].map(v => new THREE.Vector3(...v))), 6, .0009, 5), new THREE.MeshBasicMaterial({ color: '#1a0d08' })); meche.position.y = pied + h; g.add(meche)
  const f = flamme({ graine }); f.position.y = pied + h + .003; g.add(f); g.userData.flamme = f; return g
}
let _cire = null
function cire() {
  if (_cire) return _cire
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), d = x.createLinearGradient(0, 128, 0, 0); d.addColorStop(0, '#000'); d.addColorStop(.45, '#140602'); d.addColorStop(.75, '#6a2a0c'); d.addColorStop(.94, '#d8803a'); d.addColorStop(1, '#ffc070'); x.fillStyle = d; x.fillRect(0, 0, 4, 128)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return _cire = new THREE.MeshStandardMaterial({ color: '#e9ddbd', roughness: .42, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .85 })
}
