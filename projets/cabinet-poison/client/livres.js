// Livres reliés et bibliothèque d'acajou. Les dos viennent d'un atlas peint par cuisson/textures.py.
import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import livresC from './matieres/livres_c.webp'
import livresN from './matieres/livres_n.webp'
import acajouC from './matieres/acajou_c.webp'
import acajouN from './matieres/acajou_n.webp'

const attentes = []
/** À attendre avant la première image : les textures sont décodées. */
export const matieresPretes = () => { matiereLivres(); matiereAcajou(); return Promise.all(attentes) }
const charger = (src, srgb) => { let t; attentes.push(new Promise(ok => { t = new THREE.TextureLoader().load(src, ok, undefined, ok) })); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t }

/** Matière à deux images : couleur, puis relief (rouge, vert) et rugosité (bleu). or : les zones très lisses deviennent métal. */
function matiere(c, n, { relief = 1, or = false, ...reste }) {
  const m = new THREE.MeshStandardMaterial({ map: c, normalMap: n, normalScale: new THREE.Vector2(relief, relief), roughness: 1, ...reste })
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * texture2D(normalMap, vNormalMapUv).b;')
      .replace('#include <metalnessmap_fragment>', or ? 'float metalnessFactor = smoothstep(.46, .34, roughnessFactor) * .85;' : 'float metalnessFactor = metalness;')
      .replace('#include <normal_fragment_maps>', '{ vec2 q = (texture2D(normalMap, vNormalMapUv).rg * 2. - 1.) * normalScale; normal = normalize(tbn * vec3(q, sqrt(max(.05, 1. - dot(q, q))))); }')
  }
  m.customProgramCacheKey = () => 'nr' + (or ? 1 : 0); return m
}
let _l, _a
export const matiereLivres = () => _l || (_l = matiere(charger(livresC, true), charger(livresN), { relief: 1, or: true, vertexColors: true }))
export const matiereAcajou = () => _a || (_a = matiere(charger(acajouC, true), charger(acajouN), { relief: .7 }))

const CUIRS = ['#5a2017', '#2c3a22', '#6b4420', '#1f2b3f', '#7a5a34', '#43161f', '#3a2517', '#23221f', '#74301c', '#364236', '#8a6c46', '#2d1c2a']
const cuirDe = i => i > 7 && i < 11 ? CUIRS[0] : i > 15 && i < 20 ? CUIRS[7] : CUIRS[(i * 7 + (i / 12 | 0)) % 12]
/* Numéros utiles de l'atlas : 0 toxicologie, 2 bactériologie, 5 champignons, 14 assurances, 16 à 19 les quatre tomes du Littré. */

/** Un livre debout, dos vers +z, pied en y = 0. e : épaisseur ; h : hauteur ; p : profondeur ; n : dos de l'atlas (0 à 31). */
export function livre(e, h, p, n) {
  const P = [], N = [], U = [], C = [], I = [], cuir = new THREE.Color(cuirDe(n)), blanc = new THREE.Color(1, 1, 1), W = 2048, H = 1536
  const sommet = (x, y, z, nx, ny, nz, u, v, c) => { P.push(x, y, z); N.push(nx, ny, nz); U.push(u, v); C.push(c.r, c.g, c.b); return P.length / 3 - 1 }
  const face = (a, b, c, d, nx, ny, nz, uv, k) => { const q = [a, b, c, d].map((s, i) => sommet(...s, nx, ny, nz, ...uv[i], k)); I.push(q[0], q[1], q[2], q[0], q[2], q[3]) }
  // le dos, arrondi, avec sa coiffe
  const u0 = (n % 16) * 128 / W, v1 = 1 - (n / 16 | 0) * 640 / H, v0 = v1 - 640 / H, seg = 8, bombe = Math.min(.011, e * .24), arc = []
  for (let i = 0; i <= seg; i++) { const a = (i / seg - .5) * 2.2, x = Math.sin(a) / Math.sin(1.1) * e / 2, z = (Math.cos(a) - Math.cos(1.1)) / (1 - Math.cos(1.1)) * bombe; arc.push([x, z, Math.sin(a), Math.cos(a), u0 + (2.5 + 123 * i / seg) / W]) }
  for (const [i, [x, z, nx, nz, u]] of arc.entries()) { const a = sommet(x, 0, z, nx, 0, nz, u, v0 + 1 / H, blanc), b = sommet(x, h, z, nx, 0, nz, u, v1 - 1 / H, blanc); if (i) I.push(a - 2, a, b, a - 2, b, b - 2) }
  const uC = (x, y) => [.02 + Math.min(.44, x * 1.9), .01 + Math.min(.145, y * .45)], uP = (x, y) => [.51 + Math.min(.46, x * 2), .012 + Math.min(.14, y)]
  { const k = sommet(0, h, 0, 0, 1, 0, ...uC(.05, .05), cuir); let av = -1; for (const [x, z] of arc) { const a = sommet(x, h, z, 0, 1, 0, ...uC(.05 + x, .05 + z), cuir); if (av >= 0) I.push(k, av, a); av = a } }
  // les plats (deux cartons gainés) et le bloc de papier, un peu en retrait
  const t = Math.min(.003, e * .12), boite = (x0, x1, y0, y1, z0, z1, uv, k) => {
    face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, [uv(0, 0), uv(z1 - z0, 0), uv(z1 - z0, y1 - y0), uv(0, y1 - y0)], k); face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, [uv(0, 0), uv(z1 - z0, 0), uv(z1 - z0, y1 - y0), uv(0, y1 - y0)], k)
    face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, [uv(0, 0), uv(0, x1 - x0), uv(z1 - z0, x1 - x0), uv(z1 - z0, 0)], k); face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, [uv(0, 0), uv(0, x1 - x0), uv(y1 - y0, x1 - x0), uv(y1 - y0, 0)], k)
  }
  boite(-e / 2, -e / 2 + t, 0, h, -p, .0004, uC, cuir); boite(e / 2 - t, e / 2, 0, h, -p, .0004, uC, cuir); boite(-e / 2 + t, e / 2 - t, .003, h - .004, -p + .004, -.001, uP, blanc)
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); return g
}

const alea = g => { let a = g * 7919 + 13; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }
const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))

/** Une rangée de livres de x0 à x1, pied en y, dos alignés vers z. Séries, livres penchés, piles couchées et vides. */
export function rangee(x0, x1, y, z, hMax, graine, vus = new Set()) {
  const R = alea(graine), l = []; let x = x0 + .004, serie = 0, n = 0, h0 = 0, e0 = 0
  while (x < x1 - .02) {
    if (!serie) { for (let k = 0; k < 40; k++) { n = R() * 32 | 0; const c = n > 15 && n < 20 ? 16 : n > 7 && n < 11 ? 8 : n; if (!vus.has(c) || k > 30 && c !== 16 && c !== 8) { vus.add(c); break } }
 serie = n === 8 || n === 9 || n === 10 ? 1 : R() < .22 ? 2 + (R() * 3 | 0) : 1; h0 = hMax * (.66 + .28 * R()); e0 = .022 + .030 * R() * R() + .006; if (n > 15 && n < 20) { n = 16; serie = 4; h0 = hMax * .95; e0 = .05 } else if (n > 7 && n < 11) { n = 8; serie = 3; e0 = .034 } }
    const e = e0, h = h0, p = Math.min(.24, h * .72), dz = -.004 - .012 * R()
    if (x + e > x1) break
    const reste = x1 - x - e
    if (serie === 1 && R() < .10 && reste > .10) { const a = .16 + .10 * R(), g = livre(e, h, p, n); g.applyMatrix4(mat4(x + e / 2 * Math.cos(a), y, z + dz, 0, 0, a)); g.translate(Math.sin(a) * h * .0 + h * Math.sin(a), Math.sin(a) * e / 2, 0); l.push(g); x += e * Math.cos(a) + h * Math.sin(a) + .002 }
    else if (serie === 1 && R() < .07 && reste > .22) { let yy = y; for (let k = 0; k < 3; k++) { const q = .024 + .02 * R(), L = .19 - k * .012, g = livre(q, L, .15, R() * 32 | 0); g.applyMatrix4(mat4(x + L, yy + q / 2, z - .012, 0, 0, Math.PI / 2)); l.push(g); yy += q + .0004 } x += .2 }
    else { const g = livre(e, h, p, n); g.applyMatrix4(mat4(x + e / 2, y, z + dz, 0, (R() - .5) * .03, 0)); l.push(g); x += e + .0006 }
    if (--serie) { if (n >= 16 && n < 19 || n >= 8 && n < 10) n++ }
    if (!serie && R() < .05) x += .05 + .05 * R()
  }
  return l
}

/** Pièce de bois : boîte dont le fil suit son plus grand côté (1 image = 90 cm de fil, 45 cm de travers). */
export function bois(l, h, p, x, y, z, fil = null, d = 0) {
  const g = new THREE.BoxGeometry(l, h, p), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, f = fil || (h > l && h > p ? 'y' : l > p ? 'x' : 'z')
  for (let i = 0; i < P.count; i++) { const a = [P.getX(i), P.getY(i), P.getZ(i)], n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], F = { x: 0, y: 1, z: 2 }[f], k = n[0] > .5 ? 0 : n[1] > .5 ? 1 : 2, T = [0, 1, 2].filter(q => q !== F && q !== k); U.setXY(i, (a[T[0]] + (T[1] !== undefined && k === F ? a[T[1]] : 0)) / .45 + d + x * .7, a[F] / .9 + d * 1.7 + y * .31 + z) }
  g.translate(x, y, z); return g
}
/** Moulure : un profil [[avancée, hauteur], …] tiré en longueur, retours compris (devant et côtés). */
export function moulure(profil, l, p, y, z, d = 0) {
  const P = [], U = [], I = [], n = profil.length; let s = 0; const long = [0]; for (let i = 1; i < n; i++) long.push(s += Math.hypot(profil[i][0] - profil[i - 1][0], profil[i][1] - profil[i - 1][1]))
  for (const [ax, az, bx, bz, nx, nz] of [[-1, 0, -1, 1, -1, 0], [-1, 1, 1, 1, 0, 1], [1, 1, 1, 0, 1, 0]]) for (let i = 0; i < n - 1; i++) {
    const c = P.length / 3; for (const k of [i, i + 1]) { const [a, h] = profil[k]; for (const [ux, uz] of [[ax, az], [bx, bz]]) { const X = ux * (l / 2 + a), Z = uz ? p / 2 + a : -p / 2; P.push(X, y + h, z + Z); U.push(long[k] / .45 + d, (nx ? Z : X) / .9 + d) } }
    I.push(c, c + 1, c + 3, c, c + 3, c + 2)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const q = g.toNonIndexed(); q.computeVertexNormals(); q.setIndex([...Array(q.attributes.position.count).keys()]); return q
}

/** Bibliothèque : 1,05 × 2,15 × 0,34 m, dos au mur vers −z. Corniche, socle, montants moulurés, cinq tablettes garnies. */
export function bibliotheque({ l = 1.05, h = 2.15, p = .34, graine = 5 } = {}) {
  const g = new THREE.Group(), B = [], L = [], vus = new Set(); g.name = 'bibliotheque'
  const w = l - .05, haut = h - .13, y0 = .13, n = 5, pas = (haut - y0) / n
  for (const s of [-1, 1]) { B.push(bois(.03, haut, p - .02, s * (w / 2 - .015), haut / 2, -.01, 'y', s * .3)); B.push(bois(.052, haut - y0, .02, s * (w / 2 - .026), (haut + y0) / 2, p / 2 - .012, 'y', .6 + s * .2)); for (const k of [-.012, 0, .012]) B.push(bois(.005, haut - y0 - .16, .006, s * (w / 2 - .026) + k, (haut + y0) / 2, p / 2, 'y', k * 30)); for (const y of [y0 + .05, haut - .05]) B.push(bois(.056, .045, .028, s * (w / 2 - .026), y, p / 2 - .010, 'x', y)) }
  B.push(bois(w - .06, haut - .02, .012, 0, haut / 2, -p / 2 + .012, 'y', .4), bois(w, .03, p - .02, 0, haut - .005, -.01, 'x', .2), bois(w - .02, y0 - .02, p - .02, 0, (y0 - .02) / 2, -.006, 'x', .8))
  B.push(moulure([[.0, 0], [.020, 0], [.020, .062], [.014, .070], [.012, .082], [.004, .090], [-.002, .094]], w, p - .02, 0, 0, .1))
  B.push(moulure([[-.004, -.012], [.004, -.012], [.004, .006], [.010, .010], [.014, .022], [.026, .040], [.044, .054], [.050, .058], [.050, .078], [.058, .084], [.058, .098], [-.2, .100]], w, p - .02, haut + .012, 0, .5))
  for (let j = 0; j < n; j++) {
    const y = y0 + j * pas; if (j) { B.push(bois(w - .06, .020, p - .045, 0, y - .010, -.012, 'x', j * .23)); B.push(bois(w - .10, .024, .010, 0, y - .012, p / 2 - .030, 'x', j * .37), bois(w - .10, .012, .006, 0, y - .012, p / 2 - .023, 'x', j * .5)) }
    L.push(...rangee(-w / 2 + .056, w / 2 - .056 - (j === 3 ? .16 : 0), y, p / 2 - .052, Math.min(.31, pas - .045), graine + j * 3, vus))
  }
  const a = new THREE.Mesh(fusionner(B), matiereAcajou()), b = new THREE.Mesh(fusionner(L), matiereLivres()); g.add(a, b); g.userData = { livres: L.length, vide: [w / 2 - .13, y0 + 3 * pas, .02] }; return g
}
