// Meubles et instruments refaits à la main : étuve de fortune, microscope, balance, lampe, fauteuil, loupe, papiers du bureau.
import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bois, matiereAcajou } from './livres.js'
import { tubeGelose, matiereVerre } from './verrerie.js'
import { flamme } from './flammes.js'

const V2 = l => l.map(q => new THREE.Vector2(...q))
const tour = (pts, m, seg = 40) => new THREE.Mesh(new THREE.LatheGeometry(V2(pts), seg), m)
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const barre = (a, b, r, m, seg = 12) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), seg), m); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o }

/* ---------- matières ---------- */
let _l, _f, _a, _c
export const laiton = () => _l || (_l = new THREE.MeshStandardMaterial({ color: '#b8893c', metalness: .92, roughness: .30 }))
const cuivre = () => _c || (_c = new THREE.MeshStandardMaterial({ color: '#7a4526', metalness: .55, roughness: .52 }))
const fonte = () => _f || (_f = new THREE.MeshStandardMaterial({ color: '#17161a', metalness: .3, roughness: .48 }))
const argent = () => _a || (_a = new THREE.MeshStandardMaterial({ color: '#c4c2bc', metalness: .95, roughness: .22 }))
let _g
/** Grain de cuir : petites cellules irrégulières, en relief. */
function grain() {
  if (_g) return _g
  const n = 256, k = 26, P = [], R = i => { const s = Math.sin(i * 127.1 + 3) * 43758.5453; return s - Math.floor(s) }, H = new Float32Array(n * n), d = new Uint8Array(n * n * 4)
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) P.push([i + R(j * k + i) * .95, j + R(j * k + i + 999) * .95])
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * k, v = y / n * k, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = (i + p + k) % k, J = (j + q + k) % k, c = P[J * k + I], D = Math.hypot(c[0] - I + i + p - u, c[1] - J + j + q - v); if (D < a) { b = a; a = D } else if (D < b) b = D } H[y * n + x] = Math.min(1, (b - a) * 2.4) }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const h = (a, b) => H[((b + n) % n) * n + (a + n) % n], dx = (h(x - 1, y) - h(x + 1, y)) * .9, dy = (h(x, y - 1) - h(x, y + 1)) * .9, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4; d[i] = (dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255 }
  _g = new THREE.DataTexture(d, n, n); _g.wrapS = _g.wrapT = THREE.RepeatWrapping; _g.magFilter = THREE.LinearFilter; _g.minFilter = THREE.LinearMipmapLinearFilter; _g.generateMipmaps = true; _g.anisotropy = 8; _g.repeat.set(9, 9); _g.needsUpdate = true; return _g
}

/* ---------- le fauteuil à oreilles ---------- */
/** Un coussin : boîte arrondie et rebondie. deformer(p) retouche chaque point (coordonnées centrées). */
function coussin(l, h, p, r, bombe = 0, deformer = null, n = 14) {
  const g = new THREE.BoxGeometry(l, h, p, n, n, n), P = g.attributes.position, U = g.attributes.uv, N0 = g.attributes.normal.clone(), v = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(l / 2 - r, h / 2 - r, p / 2 - r)
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const a = N0.getX(i), b = N0.getY(i); U.setXY(i, Math.abs(a) > .5 ? v.z : v.x, Math.abs(b) > .5 ? v.z : v.y)
    q.set(Math.max(-d.x, Math.min(d.x, v.x)), Math.max(-d.y, Math.min(d.y, v.y)), Math.max(-d.z, Math.min(d.z, v.z))); const x = v.x / l * 2, y = v.y / h * 2, z = v.z / p * 2
    v.sub(q).normalize().multiplyScalar(r).add(q)
    if (bombe) { const e = Math.min(l, h, p), k = [[l, y, z, 'x', x], [h, x, z, 'y', y], [p, x, y, 'z', z]].find(t => t[0] === e); v[k[3]] += Math.sign(k[4]) * Math.abs(k[4]) * bombe * (1 - k[1] ** 4) * (1 - k[2] ** 4) }
    deformer?.(v); P.setXYZ(i, v.x, v.y, v.z)
  }
  // normales recousues d'une face à l'autre
  g.computeVertexNormals(); const N = g.attributes.normal, S = new Map(), cle = i => `${Math.round(P.getX(i) * 4e3)},${Math.round(P.getY(i) * 4e3)},${Math.round(P.getZ(i) * 4e3)}`
  for (let i = 0; i < P.count; i++) { const k = cle(i), s = S.get(k) || S.set(k, new THREE.Vector3()).get(k); s.x += N.getX(i); s.y += N.getY(i); s.z += N.getZ(i) }
  for (let i = 0; i < P.count; i++) { const s = S.get(cle(i)), L = s.length() || 1; N.setXYZ(i, s.x / L, s.y / L, s.z / L) }
  return g
}
export function fauteuil(fab, { couleur = '#4a1c10' } = {}) {
  const g = new THREE.Group(), cuir = new THREE.MeshStandardMaterial({ color: couleur, roughness: .40, normalMap: grain(), normalScale: new THREE.Vector2(.55, .55) }), L = [], B = []; g.name = 'fauteuil'
  const m4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)), aj = (q, ...m) => L.push(q.applyMatrix4(m4(...m)))
  aj(coussin(.74, .20, .70, .035), 0, .25, 0); aj(coussin(.545, .15, .60, .055, .022), 0, .405, .055)
  // dossier capitonné : un creux à chaque bouton, des plis en losange entre eux
  const bt = []; for (let j = 0; j < 4; j++) for (let i = 0; i < (j % 2 ? 3 : 4); i++) bt.push([(i - (j % 2 ? 1 : 1.5)) * .145, (j - 1.5) * .135 + .03])
  const dos = coussin(.60, .68, .17, .06, .02, v => { if (v.z < .03) return; let c = 0, p = 0; for (const [x, y] of bt) { const d = Math.hypot(v.x - x, v.y - y); c = Math.max(c, Math.exp(-((d / .030) ** 2))) } const a = Math.abs(Math.sin((v.x / .145 + (v.y - .03) / .135) * Math.PI)), b = Math.abs(Math.sin((v.x / .145 - (v.y - .03) / .135) * Math.PI)); p = Math.exp(-((Math.min(a, b) / .30) ** 2)) * (Math.abs(v.x) < .25 && Math.abs(v.y - .03) < .27 ? 1 : 0); v.z -= .030 * c + .010 * p }, 34)
  aj(dos, 0, .80, -.265, -.17); for (const [x, y] of bt) { const s = new THREE.SphereGeometry(.009, 10, 6); s.scale(1, 1, .6); s.translate(x, y, .076); aj(s, 0, .80, -.265, -.17) }
  for (const s of [-1, 1]) {
    aj(coussin(.115, .30, .66, .035), s * .315, .41, .01)                                         // joue
    const r = new THREE.CapsuleGeometry(.070, .60, 8, 24); r.rotateX(Math.PI / 2); r.scale(1.05, .92, 1); aj(r, s * .325, .585, .01)   // accoudoir roulé
    aj(coussin(.075, .50, .30, .034, .012, v => { const t = v.y / .25; if (v.z > 0) v.z *= .55 + .55 * Math.max(0, Math.cos((t - .25) * 1.5)); v.x += s * .035 * Math.max(0, v.z / .15) }), s * .300, .845, -.175, -.10)   // oreille
    for (let i = 0; i < 9; i++) { const a = -1.9 + i * .475, c = new THREE.SphereGeometry(.0065, 8, 5); c.applyMatrix4(m4(s * .325 + Math.sin(a) * .058, .585 + Math.cos(a) * .052, .378)); B.push(c) }
    for (const z of [-.28, .29]) { const p = new THREE.LatheGeometry(V2([[0, 0], [.015, 0], [.019, .012], [.013, .03], [.024, .075], [.028, .12], [.022, .15], [0, .15]]), 20); p.applyMatrix4(m4(s * .31, 0, z)); const o = new THREE.Mesh(p, matiereAcajou()); g.add(o) }
  }
  for (const q of L) for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n)
  g.add(new THREE.Mesh(fusionner(L), cuir), new THREE.Mesh(fusionner(B), laiton())); g.userData.taille = [.80, 1.14, .84]; return g
}

/* ---------- instruments ---------- */
/** Lampe à pétrole : pied de laiton, réservoir, bec, verre soufflé. La flamme est à 0,222 m, comme la cuisson l'attend. */
export function lampe({ graine = 1, basse = false } = {}) {
  const g = new THREE.Group(), s = basse ? 24 : 44, la = laiton(); g.name = 'lampe_petrole'
  g.add(tour([[0, 0], [.056, 0], [.060, .004], [.058, .011], [.040, .018], [.020, .026], [.014, .040], [.017, .050], [.013, .058], [.016, .066]], la, s))
  g.add(tour([[.016, .066], [.040, .074], [.058, .092], [.063, .112], [.056, .134], [.036, .150], [.026, .155]], la, s), tour([[.0625, .108], [.0645, .112], [.0625, .116]], la, s))
  g.add(tour([[.026, .155], [.030, .158], [.030, .168], [.034, .170], [.036, .180], [.032, .184], [.020, .190], [.010, .198], [0, .199]], la, s))
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; g.add(barre([Math.cos(a) * .0335, .183, Math.sin(a) * .0335], [Math.cos(a) * .0345, .194, Math.sin(a) * .0345], .0012, la, 5)) }
  g.add(barre([.028, .163, 0], [.050, .163, 0], .002, la), placer(new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .004, 18), la), .051, .163, 0, 0, 0, Math.PI / 2))
  const v = tour([[.030, .184], [.031, .196], [.043, .222], [.045, .240], [.036, .272], [.025, .300], [.022, .330], [.0225, .385], [.0245, .388], [.0238, .386]], matiereVerre(), s); v.renderOrder = 9; g.add(v)
  const f = flamme({ h: .062, large: 1.55, graine: graine * 1.7, calme: .45 }); f.position.y = .206; g.add(f); return g
}
/** Trébuchet de pharmacien, à fléau et plateaux suspendus. */
export function balance() {
  const g = new THREE.Group(), la = laiton(); g.name = 'balance'
  g.add(new THREE.Mesh(bois(.30, .034, .15, 0, .017, 0, 'x'), matiereAcajou()), new THREE.Mesh(bois(.27, .006, .12, 0, .037, 0, 'x', .3), matiereAcajou()))
  g.add(tour([[0, .040], [.032, .040], [.034, .044], [.024, .050], [.010, .062], [.0075, .080], [.0065, .19], [.009, .196], [.0065, .202], [.0065, .262], [.010, .268], [.005, .276], [.0035, .292], [0, .300]], la))
  const inc = .05, by = .262, L = .128; g.add(barre([-L, by - inc * L, 0], [L, by + inc * L, 0], .0032, la), placer(new THREE.Mesh(new THREE.SphereGeometry(.0085, 20, 12), la), 0, by, 0), barre([0, by, .006], [inc * .13, by - .13, .006], .0011, argent(), 6))
  for (const s of [-1, 1]) {
    const x = s * L, y = by + s * inc * L, p = y - .150; for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .4; g.add(barre([x, y - .004, 0], [x + Math.cos(a) * .041, p + .008, Math.sin(a) * .041], .0006, la, 5)) }
    g.add(placer(tour([[0, -.004], [.018, -.0028], [.034, .002], [.044, .0085], [.0455, .0092], [.0440, .0098], [.033, .0038], [.017, -.0010], [0, -.0022]], la), x, p, 0), placer(new THREE.Mesh(new THREE.TorusGeometry(.004, .0009, 6, 16), la), x, y - .003, 0))
  }
  return g
}
/** Microscope de laiton, vers 1900. */
export function microscope() {
  const g = new THREE.Group(), la = laiton(), n = fonte(), t = new THREE.Group(); g.name = 'microscope'
  const s = new THREE.Shape(); s.moveTo(-.055, -.07); s.lineTo(-.022, -.07); s.lineTo(-.020, .010); s.quadraticCurveTo(0, .034, .020, .010); s.lineTo(.022, -.07); s.lineTo(.055, -.07); s.lineTo(.052, .040); s.quadraticCurveTo(0, .082, -.052, .040); s.closePath()
  const pied = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 3, curveSegments: 16 }); pied.rotateX(-Math.PI / 2); g.add(placer(new THREE.Mesh(pied, n), 0, .003, 0))
  g.add(barre([0, .015, -.045], [0, .105, -.045], .010, la, 28), placer(new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .044, 28), la), 0, .108, -.045, 0, 0, Math.PI / 2))
  t.position.set(0, .108, -.045); t.rotation.x = .30; g.add(t)
  t.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, .055, -.024], [0, .120, -.020], [0, .150, .010]].map(q => new THREE.Vector3(...q))), 30, .0085, 16), la))
  t.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.082, .006, .076), n), 0, .018, .042), placer(tour([[.006, 0], [.016, 0], [.016, .008], [.006, .008]], la), 0, .006, .042))
  t.add(placer(tour([[0, 0], [.0045, 0], [.0065, .012], [.0065, .020], [.0105, .024], [.0125, .034], [.0125, .150], [.0140, .152], [.0140, .158], [.0108, .160], [.0108, .186], [.0135, .188], [.0135, .196], [.006, .197], [0, .196]], la), 0, .040, .042))
  for (const a of [-1, 1]) t.add(barre([0, .062, .042], [a * .024, .052, .050], .0052, la, 18)); t.add(barre([-.030, .118, -.012], [.030, .118, -.012], .0035, la)); for (const a of [-1, 1]) t.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0125, .0125, .008, 30), la), a * .030, .118, -.012, 0, 0, Math.PI / 2))
  t.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .004, 32), argent()), 0, -.040, .046, .7), placer(new THREE.Mesh(new THREE.TorusGeometry(.0185, .0018, 8, 32), la), 0, -.040, .046, .7 + Math.PI / 2))
  t.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.052, .0014, .018), matiereVerre()), 0, .0222, .042)); return g
}
/** Une loupe posée à plat, son manche contre le bois. */
export function loupe() {
  const g = new THREE.Group(), la = laiton(); g.name = 'loupe'
  g.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.036, .0032, 12, 48), la), 0, .0034, 0, Math.PI / 2)); const v = new THREE.SphereGeometry(.0355, 36, 10, 0, 6.2832, 0, .5); v.scale(1 / Math.sin(.5), .10 / (1 - Math.cos(.5)), 1 / Math.sin(.5)); v.translate(0, -.0355 * (.10 / (1 - Math.cos(.5))) * Math.cos(.5) + .0034, 0); g.add(new THREE.Mesh(v, matiereVerre()))
  const m = tour([[0, 0], [.004, 0], [.0048, .006], [.0048, .018], [.0062, .022], [.0072, .055], [.0066, .092], [.004, .100], [0, .101]], matiereAcajou(), 24); g.add(placer(m, .038, .0062, 0, 0, 0, -Math.PI / 2 - .008), barre([.034, .0050, 0], [.056, .0060, 0], .0036, la, 16)); return g
}
/** Encrier de verre et porte-plume. */
export function encrier() {
  const g = new THREE.Group(), en = new THREE.MeshStandardMaterial({ color: '#0c1120', roughness: .16 }); g.name = 'encrier'
  g.add(new THREE.Mesh(coussin(.062, .040, .062, .010, 0, null, 6).translate(0, .021, 0), en), placer(tour([[.012, 0], [.016, .002], [.016, .010], [.018, .012], [.014, .013], [.011, .010], [0, .008]], laiton()), 0, .040, 0))
  g.add(barre([.050, .006, .020], [.195, .010, -.012], .0040, matiereAcajou(), 16), barre([.022, .0035, .026], [.052, .006, .0196], .0022, argent(), 10)); return g
}
/** Une feuille posée à plat, à peine gondolée. */
export function feuille(image, l, h) {
  const q = new THREE.PlaneGeometry(l, h, 10, 12), P = q.attributes.position; q.rotateX(-Math.PI / 2); for (let i = 0; i < P.count; i++) { const x = P.getX(i) / l * 2, z = P.getZ(i) / h * 2; P.setY(i, .0008 + .0045 * Math.max(0, Math.abs(x * z) - .45) + .0010 * Math.sin(x * 3 + z * 2) ** 2) } q.computeVertexNormals()
  const t = new THREE.CanvasTexture(image); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const o = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide })); o.name = 'feuille'; return o
}

/* ---------- l'étuve de fortune ---------- */
/** Échelle du thermomètre, arrêtée à 37,5. */
function echelle() {
  const c = document.createElement('canvas'); c.width = 160; c.height = 640; const g = c.getContext('2d'); g.fillStyle = '#e9e0c6'; g.fillRect(0, 0, 160, 640); g.strokeStyle = g.fillStyle = '#2b2118'; g.lineWidth = 3; g.strokeRect(5, 5, 150, 630); g.font = '26px "IM Fell English", serif'; g.textAlign = 'center'; g.fillText('°C', 80, 38)
  const y = t => 590 - (t - 20) / 30 * 510; for (let t = 20; t <= 50; t++) { const d = t % 10 === 0, m = t % 5 === 0; g.lineWidth = d ? 4 : 2; g.beginPath(); g.moveTo(94, y(t)); g.lineTo(d ? 124 : m ? 116 : 108, y(t)); g.stroke(); g.beginPath(); g.moveTo(66, y(t)); g.lineTo(d ? 36 : m ? 44 : 52, y(t)); g.stroke(); if (d) { g.textAlign = 'left'; g.fillText(t, 126, y(t) + 9) } }
  g.fillStyle = '#8a2b22'; g.fillRect(52, y(37.5) - 2, 60, 4); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, h: (590 - y(37.5)) / 640, bas: 50 / 640 }
}
/**
 * Caisse de bois doublée de feutre, chemise de cuivre, porte à hublot ; une lampe à pétrole chauffe par-dessous.
 * 0,62 × 1,04 × 0,46 m, porte vers +z. userData.parties : porte (pivot), portoir, tubes (six), thermometre.
 */
export function etuve({ basse = false, graine = 5 } = {}) {
  const g = new THREE.Group(), W = .60, D = .44, Y0 = .40, HC = .52, e = .024, ac = matiereAcajou(), la = laiton(), B = []; g.name = 'etuve'
  const feutre = new THREE.MeshStandardMaterial({ color: '#5c5a4c', roughness: 1 }), P = {}
  for (const s of [-1, 1]) B.push(bois(e, HC, D, s * (W / 2 - e / 2), Y0 + HC / 2, 0, 'y', s * .3 + .4)); B.push(bois(W, e, D, 0, Y0 + e / 2, 0, 'x', .1), bois(W + .03, e, D + .02, 0, Y0 + HC + e / 2, .002, 'x', .6), bois(W, HC, .014, 0, Y0 + HC / 2, -D / 2 + .007, 'y', .8))
  for (const x of [-1, 1]) for (const z of [-1, 1]) B.push(bois(.042, Y0, .042, x * (W / 2 - .021), Y0 / 2, z * (D / 2 - .021), 'y', x * .2 + z * .5)); B.push(bois(W - .05, .018, D - .04, 0, .085, 0, 'x', .33)); for (const z of [-1, 1]) B.push(bois(W - .08, .045, .016, 0, Y0 - .024, z * (D / 2 - .02), 'x', z))
  g.add(new THREE.Mesh(fusionner(B), ac))
  // dedans : feutre, puis chemise de cuivre ouverte devant
  const iw = W - 2 * e, ih = HC - e, id = D - .02, c = []; const pan = (l, h, x, y, z, rx, ry) => { const q = new THREE.PlaneGeometry(l, h, 6, 6); q.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(1, 1, 1))); c.push(q) }
  const cy = Y0 + e + ih / 2 - .002, m = .014; pan(iw - 2 * m, ih - 2 * m, 0, cy, -D / 2 + .024, 0, 0); pan(id - .02, ih - 2 * m, -iw / 2 + m, cy, .0, 0, Math.PI / 2); pan(id - .02, ih - 2 * m, iw / 2 - m, cy, .0, 0, -Math.PI / 2); pan(iw - 2 * m, id - .02, 0, cy - ih / 2 + m, 0, -Math.PI / 2, 0); pan(iw - 2 * m, id - .02, 0, cy + ih / 2 - m, 0, Math.PI / 2, 0); g.add(new THREE.Mesh(fusionner(c), cuivre()))
  const f = []; for (const s of [-1, 1]) f.push(new THREE.BoxGeometry(m, ih, .008).translate(s * (iw / 2 - m / 2), cy, D / 2 - .006), new THREE.BoxGeometry(iw, m, .008).translate(0, cy + s * (ih / 2 - m / 2), D / 2 - .006)); g.add(new THREE.Mesh(fusionner(f), feutre))
  // la porte, sur ses charnières de gauche ; le hublot est percé pour de bon
  const porte = P.porte = new THREE.Group(); porte.position.set(-W / 2 + .004, Y0 + HC / 2, D / 2 + .002); g.add(porte)
  const pl = W - .008, ph = HC - .008, R = .105, s = new THREE.Shape(); s.moveTo(0, -ph / 2); s.lineTo(pl, -ph / 2); s.lineTo(pl, ph / 2); s.lineTo(0, ph / 2); s.closePath(); const t = new THREE.Path(); t.absarc(pl / 2, .02, R, 0, 6.2832, true); s.holes.push(t)
  const q = new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 2, curveSegments: 48 }), U = q.attributes.uv, X = q.attributes.position; for (let i = 0; i < U.count; i++) U.setXY(i, X.getX(i) / .45 + .15, X.getY(i) / .9 + X.getZ(i)); porte.add(new THREE.Mesh(q, ac))
  const df = new THREE.ShapeGeometry(s, 48); df.rotateY(Math.PI); df.translate(pl, 0, -.0035); porte.add(new THREE.Mesh(df, feutre))
  porte.add(placer(new THREE.Mesh(new THREE.TorusGeometry(R + .004, .010, 14, 64), la), pl / 2, .02, .024), placer(new THREE.Mesh(new THREE.CircleGeometry(R, 48), matiereVerre()), pl / 2, .02, .014)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; porte.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.0036, 10, 6), la), pl / 2 + Math.cos(a) * (R + .005), .02 + Math.sin(a) * (R + .005), .034)) }
  porte.add(placer(tour([[0, 0], [.012, 0], [.007, .006], [.006, .018], [.013, .024], [.016, .032], [.012, .040], [0, .042]], la, 28), pl - .040, .02, .024, Math.PI / 2)); for (const y of [-.17, .17]) porte.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .055, 16), la), 0, y, .014), placer(new THREE.Mesh(new THREE.BoxGeometry(.060, .034, .003), la), .034, y, .026))
  // le portoir et ses six tubes
  const po = P.portoir = new THREE.Group(); po.position.set(0, Y0 + e + m, .030); g.add(po); const b = [bois(.30, .010, .062, 0, .006, 0, 'x'), bois(.30, .008, .062, 0, .070, 0, 'x', .4)]; for (const x of [-1, 1]) b.push(bois(.010, .090, .062, x * .145, .045, 0, 'y')); po.add(new THREE.Mesh(fusionner(b), ac)); P.tubes = []
  for (let i = 0; i < 6; i++) { const k = tubeGelose({ basse }); k.position.set(-.115 + i * .046, .013, 0); k.rotation.y = (i * 1.3) % 1 - .5; k.scale.setScalar(1.35); po.add(k); P.tubes.push(k) }
  // le thermomètre, traversant le couvercle
  const th = P.thermometre = new THREE.Group(); th.position.set(.17, Y0 + HC + e, .10); g.add(th); const ec = echelle(), HT = .20
  th.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(.05, HT), new THREE.MeshStandardMaterial({ map: ec.t, roughness: .7, side: THREE.DoubleSide })), 0, HT / 2 + .006, -.004), placer(new THREE.Mesh(bois(.058, HT + .012, .008, 0, 0, 0, 'y'), ac), 0, HT / 2 + .006, -.0085), placer(tour([[0, 0], [.012, 0], [.012, .006], [.005, .010], [0, .010]], la, 24), 0, 0, 0))
  const hg = HT * (ec.bas + ec.h); th.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0013, .0013, hg, 10), argent()), 0, hg / 2 + .006, .0005), placer(new THREE.Mesh(new THREE.CylinderGeometry(.0034, .0034, HT * .97, 20, 1, true), matiereVerre()), 0, HT / 2 + .006, .0005))
  // régulateur : tubulure de cuivre et robinet ; la lampe chauffe le fond
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.18, Y0 + HC + e, .06], [-.18, Y0 + HC + .10, .06], [-.10, Y0 + HC + .13, .06], [-.02, Y0 + HC + .10, .06], [-.02, Y0 + HC + e, .06]].map(z => new THREE.Vector3(...z))), 40, .006, 12), cuivre())); for (const x of [-.18, -.02]) g.add(placer(tour([[0, 0], [.014, 0], [.014, .006], [.008, .012], [0, .012]], la, 24), x, Y0 + HC + e, .06))
  const l = lampe({ graine, basse }); l.scale.setScalar(.66); l.position.set(0, .094, .02); g.add(l)
  g.userData = { parties: P, taille: [.63, 1.16, .50] }; return g
}

/* ---------- la paillasse de bactériologie : boîtes de Petri et flacons de réactifs ---------- */

/**
 * Une boîte de Petri : fond et couvercle de verre, milieu gélosé coloré, colonies semées.
 * `couleur` est celle du milieu ; `colonies` leur nombre ; userData.parties = { couvercle, gelose, colonies }.
 * RÉGLAGES : R rayon de la boîte (m), HB hauteur du fond, HC hauteur du couvercle.
 */
export function petri({ couleur = '#6a7fb0', colonies = 22, graine = 1, teinte = '#e8e2cc' } = {}) {
  const R = .044, HB = .011, HC = .009, g = new THREE.Group(); g.name = 'petri'
  const P = {}, al = (i => () => { i = (i * 1664525 + 1013904223) >>> 0; return i / 4294967296 })(graine * 7919 + 13)
  g.add(tour([[0, 0], [R - .0012, 0], [R - .0012, .0012], [R, .0025], [R, HB], [R - .0012, HB], [R - .0012, .0014], [0, .0014]], matiereVerre(), 44))
  const gel = P.gelose = new THREE.Mesh(new THREE.CylinderGeometry(R - .0024, R - .0028, .0058, 44), new THREE.MeshStandardMaterial({ color: couleur, roughness: .42, transparent: true, opacity: .93 }))
  gel.position.y = .0014 + .0029; g.add(gel)
  // les colonies : de petites gouttes bombées, en traînées d'ensemencement
  const col = P.colonies = new THREE.Group(); col.position.y = .0014 + .0058; g.add(col)
  const mc = new THREE.MeshStandardMaterial({ color: teinte, roughness: .55 })
  const pts = []
  for (let i = 0; i < colonies; i++) {
    const t = i / colonies, a = 2.4 + t * 7.5 + (al() - .5) * .5, r = (.1 + t * .78) * (R - .008) * (.8 + al() * .3)
    const s = .0014 + al() * .0020, q = new THREE.SphereGeometry(1, 9, 6); q.scale(s, s * .52, s); q.translate(Math.cos(a) * r, 0, Math.sin(a) * r); pts.push(q)
  }
  col.add(new THREE.Mesh(fusionner(pts), mc))
  const cv = P.couvercle = new THREE.Group(); cv.position.y = HB - .0018; g.add(cv)
  cv.add(tour([[0, HC], [R + .0016, HC], [R + .0016, .0012], [R + .0004, 0], [R + .0004, .0012], [R + .0004, HC - .0012], [0, HC - .0012]], matiereVerre(), 44))
  g.userData = { parties: P, taille: [R * 2, HB + HC, R * 2] }
  return g
}

/** Un flacon de réactif bouché, avec son étiquette écrite. `image` : un canevas d'étiquette. */
export function flacon({ couleur = '#8a3a14', image = null, h = .085 } = {}) {
  const g = new THREE.Group(); g.name = 'flacon'
  const verre = new THREE.MeshPhysicalMaterial({ color: couleur, roughness: .07, metalness: 0, transmission: .82, thickness: .01, transparent: true, opacity: .96 })
  g.add(tour([[0, 0], [.016, 0], [.018, .004], [.018, h - .022], [.014, h - .014], [.0075, h - .010], [.0075, h], [.0062, h], [.0062, h - .010], [.012, h - .014], [.016, h - .022], [.016, .004], [0, .002]], verre, 28))
  g.add(placer(tour([[0, 0], [.0095, 0], [.0095, .011], [.0082, .013], [0, .013]], new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: .85 }), 20), 0, h - .006, 0))
  if (image) {
    const t = new THREE.CanvasTexture(image); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const e = new THREE.Mesh(new THREE.CylinderGeometry(.0184, .0184, .030, 28, 1, true, -1.15, 2.3), new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide }))
    e.position.y = .030; g.add(e)
  }
  g.userData = { taille: [.038, h, .038] }
  return g
}

/** Le portoir de bois qui tient les flacons de réactifs. */
export function portoirFlacons(n = 4) {
  const g = new THREE.Group(), b = [], l = .052 * n + .022; g.name = 'portoir_flacons'
  b.push(bois(l, .010, .060, 0, .005, 0, 'x'), bois(l, .008, .010, 0, .052, -.024, 'x', .4))
  for (const x of [-1, 1]) b.push(bois(.010, .058, .060, x * (l / 2 - .005), .029, 0, 'y'))
  g.add(new THREE.Mesh(fusionner(b), matiereAcajou()))
  g.userData = { taille: [l, .09, .062], pas: .052, n }
  return g
}
