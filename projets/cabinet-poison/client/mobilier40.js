// Le mobilier du Glandier, 1840 : un piano carré de Parisienne dans une chartreuse en ruine, et un laboratoire de fortune.
// Unités : mètres. Chaque meuble pose son emprise dans userData.taille et ses parties mobiles dans userData.parties.
import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bois, matiereAcajou } from './livres.js'
import { laiton } from './mobilier.js'
import { matiereVerre, recipient } from './verrerie.js'
import { toile } from './dessins.js'

const tour = (pts, m, seg = 40) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), m)
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const mat = (color, roughness = .8, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o })
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

/* ---------- matières ---------- */
let _p, _m, _i, _e
export const porcelaine = () => _p || (_p = mat('#e9e5da', .16, .02))
const ivoire = () => _i || (_i = mat('#e6dcc0', .35)), ebene = () => _e || (_e = mat('#17140f', .3))
/** La malachite : des bandes concentriques, du vert presque noir au vert d'eau. RÉGLAGE : la liste VERTS. */
export function malachiteMat() {
  if (_m) return _m
  const VERTS = ['#04382a', '#0b5a41', '#137a57', '#2fa077', '#0d6a4a', '#5bbf97', '#0a4a36']
  const c = toile(512, 512, (g, w, h) => {
    const C = [[90, 120], [330, 70], [450, 300], [210, 330], [60, 460], [380, 480]], d = g.createImageData(w, h), V = VERTS.map(v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)))
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let a = 1e9, b = 1e9; for (const [cx, cy] of C) { const q = Math.hypot((x - cx) * 1.0, (y - cy) * 1.25) + 9 * Math.sin(x * .03 + cy) + 7 * Math.sin(y * .041 + cx); if (q < a) { b = a; a = q } else if (q < b) b = q }
      const t = a / 11 + .8 * Math.sin(a / 23), k = Math.floor(t), f = t - k, A = V[((k % 7) + 7) % 7], B = V[(((k + 1) % 7) + 7) % 7], s = f * f * (3 - 2 * f), o = (y * w + x) * 4, bord = Math.min(1, (b - a) / 7 + .55)
      for (let i = 0; i < 3; i++) d.data[o + i] = (A[i] + (B[i] - A[i]) * s) * bord; d.data[o + 3] = 255
    }
    g.putImageData(d, 0, 0)
  })
  return _m = new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: .18, clearcoat: .8, clearcoatRoughness: .12 })
}
/** Même pierre, en matière simple : pour le décor, dont la lumière cuite ne connaît que les matières ordinaires. */
const malachiteCuite = () => mat('#ffffff', .22, 0, { map: malachiteMat().map })

/** La boîte de malachite, son couvercle à charnière et sa monture de laiton. parties = { couvercle }. */
export function boiteMalachite({ decor = false } = {}) {
  const g = new THREE.Group(), m = decor ? malachiteCuite() : malachiteMat(), la = laiton(), L = .11, P = .075, H = .036, e = .005; g.name = 'boite_malachite'
  const b = (l, h, p, x, y, z, q = m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), q); o.position.set(x, y, z); return o }
  g.add(b(L, e, P, 0, e / 2, 0)); for (const s of [-1, 1]) g.add(b(e, H, P, s * (L - e) / 2, H / 2, 0), b(L - 2 * e, H, e, 0, H / 2, s * (P - e) / 2))
  for (const y of [.0012, H]) for (const s of [-1, 1]) g.add(b(L + .002, .0022, .0022, 0, y, s * P / 2, la), b(.0022, .0022, P + .002, s * L / 2, y, 0, la))
  g.add(b(L - 2 * e, .0012, P - 2 * e, 0, e + .0006, 0, mat('#e8dfc9', .9)))
  const c = new THREE.Group(); c.position.set(0, H + .001, -P / 2); c.add(b(L, .009, P, 0, .0045, P / 2)); for (const s of [-1, 1]) c.add(b(.0022, .0022, P, s * L / 2, .009, P / 2, la)); for (const z of [0, P]) c.add(b(L + .002, .0022, .0022, 0, .009, z, la)); c.add(b(.014, .010, .003, 0, .001, P + .0015, la))
  g.add(c); g.userData = { taille: [L, H + .01, P], parties: { couvercle: c }, fond: e + .0012 }; return g
}

/** Un bol de porcelaine et le lait de poule qu'on n'a pas fini. userData.cuve : le liquide simulé. */
export function bolLait({ ml = 70, basse = false, ambiant = .75 } = {}) {
  const g = new THREE.Group(); g.name = 'bol'
  g.add(tour([[0, 0], [.026, 0], [.027, .006], [.024, .009], [.040, .020], [.057, .044], [.064, .066], [.0665, .0685], [.0625, .0675], [.055, .046], [.038, .0235], [.020, .0145], [0, .0135]], porcelaine(), 48))
  g.add(tour([[.0648, .0655], [.0671, .0688], [.0636, .0688]], laiton(), 48))
  const l = recipient([[0, .018], [.008, .037], [.030, .0535], [.052, .061]], { ml, couleur: '#ecd79a', distance: .016, trouble: 30, depot: 40, couleurDepot: '#fffdf4', paroi: false, basse, ambiant }); l.position.y = .0142; g.add(l)
  g.userData = { cuve: l.userData.cuve, lait: l, taille: [.13, .07, .13] }; return g
}

/** L'assiette de pâte à rats, posée par terre. */
export function assiettePate() {
  const g = new THREE.Group(); g.name = 'assiette_pate'; g.add(tour([[0, 0], [.055, 0], [.058, .004], [.092, .015], [.094, .018], [.090, .0175], [.056, .0075], [0, .006]], mat('#c9c0a8', .3), 48))
  const q = new THREE.SphereGeometry(1, 40, 24), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = 1 + .10 * Math.sin(x * 5 + z * 3) + .07 * Math.sin(z * 9 - x * 4) + .04 * Math.sin(x * 17 + y * 13); P.setXYZ(i, x * .048 * n, Math.max(0, y) * .019 * n + (y > .5 ? .003 * Math.sin(x * 14 + z * 6) : 0), z * .041 * n) } q.computeVertexNormals()
  const p = new THREE.Mesh(q, mat('#b9ae92', .95)); p.position.y = .007; g.add(p); g.userData = { taille: [.19, .03, .19], parties: { pate: p } }; return g
}

/** La table de chevet, ou guéridon à tiroir. */
export function chevet({ L = .44, P = .36, H = .70 } = {}) {
  const g = new THREE.Group(), B = [bois(L, .022, P, 0, H - .011, 0, 'x'), bois(L - .04, .10, P - .04, 0, H - .072, 0, 'x'), bois(L - .06, .016, P - .06, 0, .20, 0, 'x')]; g.name = 'chevet'
  for (const x of [-1, 1]) for (const z of [-1, 1]) B.push(bois(.032, H - .02, .032, x * (L / 2 - .03), (H - .02) / 2, z * (P / 2 - .03), 'y'))
  g.add(new THREE.Mesh(fusionner(B), matiereAcajou()), placer(new THREE.Mesh(new THREE.SphereGeometry(.011, 12, 8), laiton()), 0, H - .072, P / 2 - .012)); g.userData = { taille: [L, H, P], dessus: H }; return g
}

/** Le secrétaire de Marie : une table à écrire, dessus de cuir vert, pieds tournés, un gradin de petits tiroirs. */
export function secretaireDame({ L = .96, P = .54, H = .75 } = {}) {
  const g = new THREE.Group(), B = [bois(L, .026, P, 0, H - .013, 0, 'x'), bois(L - .06, .11, P - .05, 0, H - .08, 0, 'x')], la = laiton(); g.name = 'secretaire'
  B.push(bois(L, .018, .20, 0, H + .205, -P / 2 + .10, 'x'), bois(L, .20, .012, 0, H + .10, -P / 2 + .006, 'x')); for (const x of [-1, -.33, .33, 1]) B.push(bois(.014, .20, .19, x * (L / 2 - .007), H + .10, -P / 2 + .10, 'y'))
  for (const x of [-.66, .66]) for (const y of [.055, .15]) B.push(bois(L * .30, .085, .012, x * (L / 2 - .01), H + y, -P / 2 + .19, 'x'))
  g.add(new THREE.Mesh(fusionner(B), matiereAcajou())); for (const x of [-.66, .66]) for (const y of [.055, .15]) g.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.007, 10, 8), la), x * (L / 2 - .01), H + y, -P / 2 + .20))
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = tour([[0, 0], [.012, 0], [.016, .03], [.012, .06], [.019, .30], [.024, .52], [.017, .56], [.026, .58], [.026, H - .13], [0, H - .13]], matiereAcajou(), 20); p.position.set(x * (L / 2 - .05), 0, z * (P / 2 - .05)); g.add(p) }
  g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(L - .10, .003, P - .26), mat('#1f3a2c', .62)), 0, H + .0015, .10)); g.userData = { taille: [L, H + .22, P], dessus: H + .003 }; return g
}

/** Un piano carré, comme on en faisait vers 1835 : longue caisse basse, clavier décalé, pupitre. Le clavier regarde vers +z. */
export function pianoCarre({ L = 1.55, P = .66, H = .84 } = {}) {
  const g = new THREE.Group(), m = matiereAcajou(), B = [], y0 = H - .25, kl = .95, kx = -.16; g.name = 'piano'
  B.push(bois(L, .03, P, 0, y0 + .015, 0, 'x'), bois(L, .22, P - .20, 0, y0 + .14, -.10, 'x'), bois(L + .02, .020, P - .17, 0, H + .01, -.10, 'x'))
  const g1 = kx - kl / 2, d1 = kx + kl / 2; B.push(bois(g1 + L / 2, .15, .20, (g1 - L / 2) / 2, y0 + .105, P / 2 - .10, 'x'), bois(L / 2 - d1, .15, .20, (d1 + L / 2) / 2, y0 + .105, P / 2 - .10, 'x'), bois(kl, .035, .02, kx, y0 + .045, P / 2 - .01, 'x'))
  B.push(bois(.50, .22, .012, kx, H + .13, -.02, 'x')); g.add(new THREE.Mesh(fusionner(B), m))
  const n = 40, w = kl / n, b = [], N = []; for (let i = 0; i < n; i++) { b.push(new THREE.BoxGeometry(w - .0012, .014, .135).translate(kx - kl / 2 + (i + .5) * w, y0 + .073, P / 2 - .088)); if (![2, 6].includes(i % 7) && i < n - 1) N.push(new THREE.BoxGeometry(w * .55, .012, .085).translate(kx - kl / 2 + (i + 1) * w, y0 + .086, P / 2 - .113)) }
  g.add(new THREE.Mesh(fusionner(b), ivoire()), new THREE.Mesh(fusionner(N), ebene()))
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const p = tour([[0, 0], [.018, 0], [.022, .04], [.016, .07], [.030, .30], [.036, .46], [.024, .50], [.040, .53], [.040, y0], [0, y0]], m, 22); p.position.set(x * (L / 2 - .09), 0, z * (P / 2 - .08)); g.add(p) }
  g.userData = { taille: [L, H + .05, P], dessus: H + .02 }; return g
}

/** Une soucoupe dont le fond garde les taches. `peindre(u, v, k, couleur)` dépose de l'arsenic ; `laver(k)` l'enlève. */
export function soucoupe({ R = .052 } = {}) {
  const g = new THREE.Group(), T = 256; g.name = 'soucoupe'; g.add(tour([[0, 0], [R * .55, 0], [R * .6, .003], [R, .011], [R * 1.02, .0125], [R * .98, .0122], [R * .58, .0055], [0, .0042]], porcelaine(), 48))
  const c = toile(T, T, () => {}), x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  const f = new THREE.Mesh(new THREE.CircleGeometry(R * .74, 40), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .12, metalness: .55 })); f.rotation.x = -Math.PI / 2; f.position.y = .0068; f.renderOrder = 2; g.add(f)
  g.userData = { R, taches: f,
    peindre(u, v, k) { const X = u * T, Y = (1 - v) * T, r = 30, d = x.createRadialGradient(X, Y, 1, X, Y, r); d.addColorStop(0, `rgba(26,20,17,${k})`); d.addColorStop(.55, `rgba(58,40,26,${k * .7})`); d.addColorStop(1, 'rgba(120,86,52,0)'); x.fillStyle = d; x.fillRect(X - r, Y - r, 2 * r, 2 * r); t.needsUpdate = true },
    /** Une goutte de chlorure n'efface que la moitié droite : l'autre reste pour comparer. */
    laver(k) { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = `rgba(0,0,0,${Math.min(1, .05 + k * .12)})`; x.fillRect(T * .52, 0, T, T); x.restore(); t.needsUpdate = true } }
  return g
}

/**
 * L'appareil de Marsh : flacon à deux tubulures, entonnoir pour l'acide, tube coudé garni de coton, bec effilé où brûle le gaz.
 * parties = { zinc, liquide, coton } ; jet : le point où naît la flamme ; col : le haut de l'entonnoir.
 */
export function appareilMarsh({ basse = false } = {}) {
  const g = new THREE.Group(), v = matiereVerre(), li = mat('#b98a56', .9); g.name = 'marsh'; const P = {}
  g.add(new THREE.Mesh(bois(.40, .016, .15, .06, .008, 0, 'x'), matiereAcajou()))
  const f = new THREE.Group(); f.position.set(-.05, .016, 0); g.add(f)
  const fl = tour([[.0005, 0], [.040, 0], [.043, .004], [.043, .070], [.038, .084], [.019, .096], [.0165, .102], [.0165, .118], [.019, .120], [.0145, .120], [.0145, .102], [.036, .083], [.041, .070], [.041, .005], [.0005, .003]], v); fl.renderOrder = 4; f.add(fl)
  P.liquide = new THREE.Mesh(new THREE.CylinderGeometry(.0405, .0405, .040, 40), new THREE.MeshPhysicalMaterial({ color: '#dfe6e2', transparent: true, opacity: .34, roughness: .04, depthWrite: false })); P.liquide.position.y = .024; P.liquide.renderOrder = 2; f.add(P.liquide)
  P.zinc = new THREE.Group(); const zn = mat('#8f979c', .42, .75); for (let i = 0; i < 9; i++) P.zinc.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.013, .004, .008), zn), Math.cos(i * 2.4) * .006 * (i ** .6), .006 + (i % 3) * .003, Math.sin(i * 2.4) * .006 * (i ** .6), i * .3, i, i * .2)); f.add(P.zinc)
  f.add(placer(tour([[0, 0], [.0150, 0], [.0185, .020], [0, .020]], li, 24), 0, .108, 0))
  // l'entonnoir, qui plonge jusque dans le liquide
  const en = tour([[.0022, 0], [.0030, 0], [.0030, .125], [.020, .150], [.021, .152], [.0195, .152], [.0024, .127]], v, 28); en.position.set(-.007, .012, 0); en.renderOrder = 4; f.add(en)
  // le tube de dégagement : il monte, se coude, porte son coton, se coude encore et finit en pointe
  const pts = [[.007, .10], [.007, .150], [.013, .162], [.030, .166], [.150, .166], [.166, .170], [.172, .184], [.172, .215]].map(q => new THREE.Vector3(q[0], q[1], 0)), tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .2), basse ? 40 : 80, .0042, 12), v); tb.renderOrder = 4; f.add(tb)
  P.coton = placer(new THREE.Mesh(new THREE.CylinderGeometry(.0034, .0034, .05, 12), mat('#f1ede2', 1)), .09, .166, 0, 0, 0, Math.PI / 2); f.add(P.coton)
  const bec = tour([[.0042, 0], [.0014, .020], [.0008, .021], [.0030, 0]], v, 16); bec.position.set(.172, .214, 0); f.add(bec)
  // le support de bois qui tient le tube
  g.add(new THREE.Mesh(fusionner([bois(.010, .17, .010, .125, .10, 0, 'y'), bois(.034, .008, .016, .125, .177, 0, 'x')]), matiereAcajou()))
  g.userData = { taille: [.40, .25, .15], parties: P, flacon: f, jet: new THREE.Vector3(.122, .253, 0), col: new THREE.Vector3(-.057, .182, 0) }; return g
}

/** Un flacon de laboratoire de 1840 : verre soufflé, bouchon à l'émeri, étiquette à la plume. */
export function flacon40({ image = null, couleur = '#cfd8d0', h = .13, plein = .6 } = {}) {
  const g = new THREE.Group(), R = h * .23; g.name = 'flacon40'
  const b = tour([[.0005, 0], [R, 0], [R * 1.06, .004], [R * 1.06, h * .62], [R * .9, h * .74], [R * .42, h * .84], [R * .42, h * .95], [R * .6, h * .97], [R * .34, h * .97], [R * .34, h * .84], [R * .84, h * .73], [R, h * .62], [R, .005], [.0005, .003]], matiereVerre(), 32); b.renderOrder = 4; g.add(b)
  const l = placer(new THREE.Mesh(new THREE.CylinderGeometry(R * .985, R * .985, h * .6 * plein, 32), new THREE.MeshPhysicalMaterial({ color: couleur, transparent: true, opacity: .86, roughness: .06, depthWrite: false })), 0, .005 + h * .3 * plein, 0); l.renderOrder = 2; g.add(l)
  const bo = placer(tour([[0, 0], [R * .32, 0], [R * .36, h * .10], [R * .18, h * .12], [R * .42, h * .16], [R * .36, h * .22], [0, h * .235]], matiereVerre(), 24), 0, h * .87, 0); bo.renderOrder = 4; g.add(bo)
  if (image) g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.075, R * 1.075, h * .32, 28, 1, true, -1.1, 2.2), mat('#ffffff', .95, 0, { map: tex(image), side: THREE.DoubleSide })), 0, h * .34, 0))
  g.userData = { taille: [2.2 * R, h * 1.1, 2.2 * R], parties: { bouchon: bo, liquide: l } }; return g
}

/** Une coupelle de braises, pour l'épreuve de l'odeur. parties = { braises }. */
export function coupelleBraises() {
  const g = new THREE.Group(); g.name = 'braises40'; g.add(tour([[0, 0], [.030, 0], [.034, .004], [.048, .022], [.050, .025], [.046, .024], [.031, .007], [0, .006]], mat('#2a2624', .7, .3), 36))
  const P = [], m = mat('#1a0d08', .95, 0, { emissive: '#d8340a', emissiveIntensity: .95 }), n = mat('#2b2523', 1); for (let i = 0; i < 15; i++) { const o = placer(new THREE.Mesh(new THREE.DodecahedronGeometry(.0075 + (i % 3) * .0018, 0), i % 3 ? m : n), Math.cos(i * 2.4) * .0082 * Math.sqrt(i), .012 + (i % 2) * .005, Math.sin(i * 2.4) * .0082 * Math.sqrt(i), i, i * 2, 0); g.add(o); P.push(o) }
  g.userData = { taille: [.1, .03, .1], parties: { braises: P } , lueur: m }; return g
}
