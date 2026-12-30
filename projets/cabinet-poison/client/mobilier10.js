// Le mobilier de Hilldrop Crescent, Londres 1910 : une maison de music-hall au gaz, une cave à charbon, et un poste de TSF.
// Unités : mètres. Chaque meuble pose son emprise dans userData.taille et ses parties mobiles dans userData.parties.
import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bois, matiereAcajou } from './livres.js'
import { laiton } from './mobilier.js'
import { toile, papier } from './dessins.js'

const tour = (pts, m, seg = 36) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), m)
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const mat = (color, roughness = .8, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o })
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const boite = (l, h, p, m, x = 0, y = 0, z = 0) => placer(new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m), x, y, z)
const tube = (pts, r, m, n = 40) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, 10), m)

/* ---------- matières ---------- */
let _i, _e, _c, _f, _b
const ivoire = () => _i || (_i = mat('#e6dcc0', .35)), ebonite = () => _e || (_e = mat('#17140f', .3))
const cuivre = () => _c || (_c = mat('#b0683c', .34, .85))
/** La flanelle rayée du pyjama : la même étoffe sous les briques et dans la commode. RÉGLAGE : les trois couleurs. */
export const RAYURES = { fond: '#d9d3c0', large: '#5d7a63', fine: '#8a4a3c' }
export const rayures = (g, w, h, pas = 34) => { g.fillStyle = RAYURES.fond; g.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += pas) { g.fillStyle = RAYURES.large; g.fillRect(x, 0, pas * .34, h); g.fillStyle = RAYURES.fine; g.fillRect(x + pas * .62, 0, 2, h) }
  for (let i = 0; i < w * h / 26; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,250,235' : '40,34,24'},${Math.random() * .13})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 3) } }

/** Une applique à gaz : rosace, bras de laiton, globe dépoli. userData.flamme : la lumière, dans le repère de l'objet (le mur est en z = 0). */
export function applique() {
  const g = new THREE.Group(), la = laiton(); g.name = 'applique'
  g.add(placer(tour([[0, 0], [.045, 0], [.050, .006], [.036, .013], [.018, .018], [0, .020]], la), 0, 0, 0, Math.PI / 2))
  g.add(tube([[0, 0, .015], [0, -.045, .07], [0, -.050, .13], [0, .005, .165]], .0065, la), placer(tour([[0, 0], [.010, .002], [.030, .018], [.034, .026], [.030, .027], [0, .020]], la), 0, 0, .165))
  g.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.008, 10, 8), la), .026, -.036, .10), boite(.030, .003, .003, la, .014, -.036, .10))
  const globe = tour([[.026, .022], [.052, .045], [.068, .080], [.066, .115], [.046, .148], [.040, .158], [.046, .170]], new THREE.MeshBasicMaterial({ color: '#ffe3ae', side: THREE.DoubleSide }), 36); globe.position.z = .165; g.add(globe)
  g.userData = { taille: [.14, .2, .24], flamme: [0, .095, .165] }; return g
}

/** Le piano droit de Belle Elmore. Le clavier regarde vers +z. */
export function pianoDroit({ L = 1.42, P = .58, H = 1.22 } = {}) {
  const g = new THREE.Group(), m = matiereAcajou(), la = laiton(), y = .70, B = []; g.name = 'piano'
  B.push(bois(L, H - .06, .30, 0, (H - .06) / 2 + .03, -P / 2 + .15, 'y'), bois(L + .03, .03, .34, 0, H - .015, -P / 2 + .16, 'x'), bois(L, .06, .32, 0, .03, -P / 2 + .16, 'x'))
  B.push(bois(L, .05, .30, 0, y - .035, P / 2 - .15, 'x')); for (const s of [-1, 1]) B.push(bois(.05, .17, .29, s * (L / 2 - .025), y + .045, P / 2 - .15, 'z'), bois(.05, y - .06, .05, s * (L / 2 - .035), (y - .06) / 2, P / 2 - .05, 'y'))
  // panneaux moulurés et pupitre
  for (const s of [-1, 1]) B.push(bois(L * .36, .27, .012, s * L * .24, H - .23, -P / 2 + .306, 'x')); B.push(bois(L * .8, .40, .012, 0, .34, -P / 2 + .306, 'x'), bois(.46, .015, .06, 0, y + .115, -P / 2 + .34, 'x'))
  g.add(new THREE.Mesh(fusionner(B), m))
  const n = 45, kl = L - .13, w = kl / n, b = [], N = []; for (let i = 0; i < n; i++) { b.push(new THREE.BoxGeometry(w - .0014, .016, .14).translate(-kl / 2 + (i + .5) * w, y + .005, P / 2 - .085)); if (![2, 6].includes(i % 7) && i < n - 1) N.push(new THREE.BoxGeometry(w * .52, .013, .088).translate(-kl / 2 + (i + 1) * w, y + .019, P / 2 - .112)) }
  g.add(new THREE.Mesh(fusionner(b), ivoire()), new THREE.Mesh(fusionner(N), ebonite()))
  for (const s of [-1, 1]) { g.add(tube([[s * L * .36, .97, -P / 2 + .31], [s * L * .36, .95, -P / 2 + .37], [s * L * .36, .985, -P / 2 + .39]], .005, la, 16), placer(tour([[0, 0], [.022, .004], [.024, .009], [.010, .010], [.011, .028], [0, .028]], la, 20), s * L * .36, .985, -P / 2 + .39), placer(new THREE.Mesh(new THREE.CylinderGeometry(.0085, .0095, .07, 14), mat('#efe6cf', .6)), s * L * .36, 1.045, -P / 2 + .39)) }
  g.userData = { taille: [L + .03, H, P], dessus: H }; return g
}

/** Le tabouret de piano : une vis, trois pieds, un coussin de velours. */
export function tabouretPiano({ H = .50 } = {}) {
  const g = new THREE.Group(), m = matiereAcajou(); g.name = 'tabouret'
  g.add(tour([[0, .16], [.030, .16], [.040, .20], [.022, .25], [.030, .34], [.018, .38], [.018, H - .05], [.10, H - .045], [.175, H - .035], [.178, H - .012], [0, H - .010]], m, 32), tour([[.170, H - .014], [.174, H + .004], [.150, H + .026], [.07, H + .034], [0, H + .035]], mat('#5a1f2a', .85), 36))
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .3, c = Math.cos(a), s = Math.sin(a); g.add(tube([[c * .02, .23, s * .02], [c * .09, .22, s * .09], [c * .14, .10, s * .14], [c * .19, .014, s * .19]], .014, m, 18)) }
  g.userData = { taille: [.38, H + .03, .38] }; return g
}

/** Un gramophone à pavillon. parties = { disque }. */
export function gramophone() {
  const g = new THREE.Group(), la = laiton(), B = [bois(.34, .13, .34, 0, .075, 0, 'x'), bois(.37, .018, .37, 0, .009, 0, 'x'), bois(.36, .016, .36, 0, .145, 0, 'x')]; g.name = 'gramophone'; g.add(new THREE.Mesh(fusionner(B), matiereAcajou()))
  const d = new THREE.Group(); d.position.set(0, .158, .02); d.add(tour([[0, 0], [.125, 0], [.127, .002], [.125, .004], [0, .004]], mat('#0e0d0d', .28), 56), placer(new THREE.Mesh(new THREE.CircleGeometry(.038, 32), mat('#8a2b22', .7)), 0, .0045, 0, -Math.PI / 2)); g.add(d)
  g.add(tube([[-.02, .176, .05], [.05, .19, -.05], [.02, .20, -.16], [0, .24, -.19], [0, .33, -.17]], .011, la), placer(new THREE.Mesh(new THREE.CylinderGeometry(.020, .020, .012, 24), la), -.026, .176, .058, 0, 0, Math.PI / 2))
  // le pavillon : une corolle à pans, verte au-dehors, laiton au-dedans
  const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18; pts.push(new THREE.Vector2(.012 + .20 * Math.pow(t, 2.6) + .03 * t, t * .42)) }
  const q = new THREE.LatheGeometry(pts, 60), A = q.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), k = 1 + .055 * Math.abs(Math.cos(a * 5)) * Math.min(1, r / .1); A.setX(i, x * k); A.setZ(i, z * k) } q.computeVertexNormals()
  const pav = new THREE.Group(); pav.add(new THREE.Mesh(q, mat('#2f4a3a', .36, .35, { side: THREE.BackSide })), new THREE.Mesh(q, mat('#b8893c', .34, .85))); placer(pav, 0, .325, -.17, 1.0); g.add(pav)
  g.add(tube([[.17, .08, 0], [.215, .08, 0], [.22, .03, .01]], .004, la, 10), boite(.03, .012, .012, matiereAcajou(), .235, .03, .01))
  g.userData = { taille: [.40, .7, .40], parties: { disque: d } }; return g
}

/** La commode de la chambre : trois tiroirs, le dernier s'ouvre. parties = { tiroir }. Le tiroir coulisse en z. */
export function commode({ L = .98, P = .46, H = .86 } = {}) {
  const g = new THREE.Group(), la = laiton(), m = matiereAcajou(), B = [bois(L + .03, .024, P + .02, 0, H - .012, 0, 'x'), bois(L, .05, P - .02, 0, .045, 0, 'x'), bois(L, H - .07, .014, 0, H / 2, -P / 2 + .007, 'x')]; g.name = 'commode'
  for (const s of [-1, 1]) B.push(bois(.028, H - .05, P, s * (L / 2 - .014), H / 2, 0, 'y')); const h = (H - .10) / 3
  for (let i = 1; i < 3; i++) B.push(bois(L - .05, .016, P - .02, 0, .072 + i * h, 0, 'x'))
  const face = (y, t) => { const b = [bois(L - .066, h - .024, .022, 0, y, 0, 'x'), bois(L - .13, h - .085, .008, 0, y, .014, 'x')], q = new THREE.Group(); q.add(new THREE.Mesh(fusionner(b), m)); for (const s of [-1, 1]) q.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.024, .0036, 8, 20, Math.PI), la), s * L * .27, y + .012, .024, .35, 0, Math.PI), placer(new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .010, 12), la), s * L * .27 - .024, y + .012, .022, Math.PI / 2), placer(new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .010, 12), la), s * L * .27 + .024, y + .012, .022, Math.PI / 2)); q.position.z = P / 2 - .012; t && g.add(q); return q }
  face(.075 + h * 2.5, 1); face(.075 + h * 1.5, 1); const T = face(.075 + h * .5, 1), y0 = .075 + h * .5
  // la caisse du tiroir du bas
  const K = [bois(L - .08, .008, P - .05, 0, y0 - h / 2 + .030, -P / 2 + .02, 'x')]; for (const s of [-1, 1]) K.push(bois(.012, h - .06, P - .05, s * (L / 2 - .046), y0 - .005, -P / 2 + .02, 'z')); K.push(bois(L - .08, h - .06, .010, 0, y0 - .005, -P + .05, 'x')); T.add(new THREE.Mesh(fusionner(K), m))
  g.add(new THREE.Mesh(fusionner(B), m)); g.userData = { taille: [L + .03, H, P + .03], dessus: H, parties: { tiroir: T }, fond: y0 - h / 2 + .035 }; return g
}

/** Le manipulateur : un levier de laiton sur son socle. parties = { levier } ; levier.rotation.x > 0 quand on appuie. */
export function manipulateur() {
  const g = new THREE.Group(), la = laiton(), lev = new THREE.Group(); g.name = 'manipulateur'
  g.add(new THREE.Mesh(bois(.092, .014, .165, 0, .007, 0, 'z'), matiereAcajou()))
  for (const s of [-1, 1]) g.add(boite(.007, .036, .014, la, s * .017, .032, -.012)); g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .046, 12), la), 0, .042, -.012, 0, 0, Math.PI / 2))
  for (const [x, z] of [[-.033, -.066], [.033, -.066]]) g.add(placer(tour([[0, 0], [.006, 0], [.006, .008], [.004, .010], [.008, .013], [.008, .020], [0, .022]], la, 18), x, .014, z)); g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.005, .006, .010, 14), la), 0, .019, .036), placer(new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .020, 12), la), 0, .024, -.062))
  lev.position.set(0, .042, -.012); lev.add(boite(.010, .008, .130, la, 0, 0, .012), placer(tour([[0, 0], [.004, 0], [.005, .012], [.019, .016], [.021, .021], [.017, .026], [0, .027]], ebonite(), 30), 0, .003, .072), placer(new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .013, 10), la), 0, -.007, .048)); g.add(lev)
  g.userData = { taille: [.10, .09, .17], parties: { levier: lev } }; return g
}

/**
 * Le poste Marconi : bobine, éclateur, jarres, bobine d'accord, et le manipulateur devant. Il regarde vers +z.
 * parties = { levier, etincelle, ecouteurs }. `cle` : le manipulateur, pour viser le doigt.
 */
export function posteTSF() {
  const g = new THREE.Group(), la = laiton(), eb = ebonite(), ac = matiereAcajou(), cu = cuivre(), P = {}; g.name = 'tsf'
  g.add(new THREE.Mesh(bois(1.16, .018, .46, 0, .009, -.04, 'x'), ac))
  // la bobine d'induction, couchée
  const b = new THREE.Group(); b.position.set(-.34, .105, -.14); b.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.062, .062, .25, 36), mat('#1f1712', .42)), 0, 0, 0, 0, 0, Math.PI / 2)); for (const s of [-1, 1]) b.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.080, .080, .012, 40), eb), s * .13, 0, 0, 0, 0, Math.PI / 2), placer(tour([[0, 0], [.007, 0], [.005, .03], [.010, .036], [.007, .046], [0, .047]], la, 16), s * .10, .062, 0)); g.add(b, new THREE.Mesh(bois(.30, .02, .15, -.34, .028, -.14, 'x'), ac))
  // l'éclateur : deux boules de laiton face à face
  const e = new THREE.Group(); e.position.set(-.34, .20, -.14); for (const s of [-1, 1]) e.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.013, 20, 14), la), s * .021, 0, 0), placer(new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .075, 10), la), s * .067, 0, 0, 0, 0, Math.PI / 2), placer(new THREE.Mesh(new THREE.SphereGeometry(.009, 14, 10), eb), s * .108, 0, 0), boite(.005, .048, .005, la, s * .100, -.024, 0)); g.add(e)
  P.etincelle = placer(new THREE.Mesh(new THREE.SphereGeometry(.011, 12, 10), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })), -.34, .20, -.14); P.etincelle.scale.set(1.2, .5, .5); g.add(P.etincelle)
  // les jarres de Leyde, gainées d'étain
  for (let i = 0; i < 3; i++) { const j = new THREE.Group(); j.position.set(-.06 + i * .095, .018, -.17); j.add(tour([[0, 0], [.038, 0], [.040, .004], [.040, .11], [.0385, .112]], mat('#9aa0a0', .34, .8), 30), tour([[.0385, .112], [.0385, .165], [.030, .172], [0, .173]], mat('#5c6a5e', .12, .1), 30), placer(tour([[0, 0], [.012, 0], [.010, .008], [.003, .010], [.003, .045], [.009, .050], [.009, .060], [0, .064]], la, 18), 0, .172, 0)); g.add(j) } g.add(tube([[-.06, .236, -.17], [.035, .243, -.17], [.13, .236, -.17]], .0028, la, 20))
  // la bobine d'accord, à fil de cuivre
  const S = []; for (let i = 0; i < 20; i++) S.push(new THREE.TorusGeometry(.062, .0030, 8, 40).rotateY(Math.PI / 2).translate(-.085 + i * .009, 0, 0)); const s2 = new THREE.Mesh(fusionner(S), cu); s2.position.set(.40, .11, -.13); g.add(s2, placer(new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .19, 30), mat('#2c211a', .7)), .40, .11, -.13, 0, 0, Math.PI / 2)); for (const s of [-1, 1]) g.add(new THREE.Mesh(bois(.012, .16, .15, .40 + s * .10, .098, -.13, 'y'), ac)); g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, .20, 10), la), .40, .182, -.13, 0, 0, Math.PI / 2), boite(.016, .018, .018, la, .43, .182, -.13))
  // le récepteur : une boîte, son cadran, ses bornes
  g.add(new THREE.Mesh(bois(.26, .11, .13, .22, .073, .07, 'x'), ac)); const cad = placer(new THREE.Mesh(new THREE.CircleGeometry(.036, 40), mat('#ffffff', .6, 0, { map: tex(toile(256, 256, (x, w, h) => { papier(x, w, h, '#efe6cd'); x.strokeStyle = x.fillStyle = '#20180f'; x.lineWidth = 4; for (let i = 0; i <= 10; i++) { const a = Math.PI * (1.15 - i * .13); x.beginPath(); x.moveTo(128 + Math.cos(a) * 92, 150 - Math.sin(a) * 92); x.lineTo(128 + Math.cos(a) * (i % 5 ? 78 : 68), 150 - Math.sin(a) * (i % 5 ? 78 : 68)); x.stroke() } x.font = '22px "Courier Prime",monospace'; x.textAlign = 'center'; x.fillText('MARCONI', 128, 196); x.beginPath(); x.moveTo(128, 150); x.lineTo(170, 76); x.stroke() })) })), .155, .078, .1365); g.add(cad, placer(new THREE.Mesh(new THREE.TorusGeometry(.037, .0030, 8, 40), la), .155, .078, .1365))
  for (const [x, y] of [[.245, .095], [.300, .095], [.245, .050], [.300, .050]]) g.add(placer(tour([[0, 0], [.013, 0], [.013, .008], [.009, .012], [0, .013]], eb, 22), x, y, .135, Math.PI / 2))
  // les écouteurs, posés, et leur fil
  const c = new THREE.Group(); c.position.set(.43, .030, .10); for (const s of [-1, 1]) c.add(placer(tour([[0, 0], [.024, 0], [.028, .004], [.028, .014], [.021, .020], [0, .021]], eb, 28), s * .040, 0, 0)); c.add(tube([[-.040, .016, 0], [-.048, .012, -.07], [0, .012, -.105], [.048, .012, -.07], [.040, .016, 0]], .0030, la)); g.add(c, tube([[.39, .024, .11], [.35, .022, .155], [.31, .022, .145], [.30, .040, .137]], .0022, eb, 24)); P.ecouteurs = c
  const k = manipulateur(); k.position.set(-.10, .018, .10); g.add(k); P.levier = k.userData.parties.levier
  g.add(tube([[-.133, .045, .034], [-.20, .03, 0], [-.24, .05, -.07]], .0022, eb, 20), tube([[-.067, .045, .034], [0, .03, .02], [.09, .04, .03]], .0022, eb, 20))
  g.userData = { taille: [1.16, .26, .48], parties: P, cle: k }; return g
}

/** Le tas de charbon, dans son angle. */
export function tasCharbon({ R = .62, H = .50, n = 230 } = {}) {
  const g = new THREE.Group(), G = [], m = mat('#131214', .46, .12); g.name = 'charbon'
  const h = (x, z) => H * Math.max(0, 1 - Math.hypot(x, z) / R) * (1 + .12 * Math.sin(x * 9) + .1 * Math.cos(z * 11))
  const c = new THREE.ConeGeometry(R, H * .94, 36, 6), A = c.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i); A.setY(i, Math.max(0, h(x, z)) - .02) } c.computeVertexNormals(); g.add(new THREE.Mesh(c, mat('#0d0c0e', .9)))
  for (let i = 0; i < n; i++) { const a = i * 2.39996, r = R * 1.02 * Math.sqrt(i / n), x = Math.cos(a) * r, z = Math.sin(a) * r, k = .026 + (i * .618 % 1) * .036, q = new THREE.DodecahedronGeometry(k, 0); q.rotateX(i); q.rotateY(i * 1.7); q.scale(1, .72, 1.15); q.translate(x, h(x, z) + k * .25, z); G.push(q) }
  g.add(new THREE.Mesh(fusionner(G), m)); g.userData = { taille: [R * 1.8, H, R * 1.8] }; return g
}

/** L'endroit de la cave où l'on a creusé : un carré de terre, et les briques rangées à côté. */
export function fouille() {
  const g = new THREE.Group(), B = [], br = mat('#8a4632', .92), te = mat('#ffffff', 1, 0, { map: tex(toile(256, 256, (x, w, h) => { x.fillStyle = '#3a2c20'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const k = Math.random(); x.fillStyle = k < .16 ? 'rgba(214,206,184,.45)' : `rgba(${20 + k * 60 | 0},${16 + k * 44 | 0},${12 + k * 30 | 0},.6)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 0, 7); x.fill() } })) }); g.name = 'fouille'
  const t = new THREE.Mesh(new THREE.PlaneGeometry(.92, .62, 18, 12), te), A = t.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), b = Math.min(1, 6 * Math.min(.46 - Math.abs(x), .31 - Math.abs(y))); A.setZ(i, .006 + b * (.012 + .010 * Math.sin(x * 19) * Math.cos(y * 23))) } t.geometry.computeVertexNormals(); t.rotation.x = -Math.PI / 2; g.add(t)
  const br1 = (x, y, z, ry, rz = 0) => { const q = new THREE.BoxGeometry(.215, .062, .102); q.rotateZ(rz); q.rotateY(ry); q.translate(x, y, z); B.push(q) }
  for (let i = 0; i < 4; i++) br1(-.40 + i * .235, .032, -.40, (i % 2 ? .05 : -.04)); for (let i = 0; i < 3; i++) br1(-.30 + i * .235, .095, -.40, (i % 2 ? -.06 : .05)); br1(.10, .158, -.41, .25); br1(.60, .032, .05, 1.2); br1(.63, .032, -.17, 1.7); br1(-.57, .032, .12, .4); g.add(new THREE.Mesh(fusionner(B), br))
  g.userData = { taille: [1.4, .2, 1.05] }; return g
}

/** Les affiches de music-hall (0 à 2). */
export const affiche = (i = 0) => toile(420, 600, (g, w, h) => {
  const F = [['#a8322a', '#f0dcae', '#1c2a3a'], ['#e2c98c', '#7a2230', '#24372c'], ['#24473f', '#f0dcae', '#c8762e']][i % 3], T = [['THE EUSTON', 'PALACE', 'BELLE ELMORE', 'Chansons sentimentales', 'chaque soir à 8 heures'], ['LE GRAND', 'MUSIC HALL', 'BELLE ELMORE', 'et sa troupe de variétés', 'matinée le jeudi'], ['LADIES’ GUILD', 'GRAND BAL', 'DE BIENFAISANCE', 'Salons du Criterion', '20 février 1910']][i % 3]
  papier(g, w, h, F[0]); g.globalAlpha = .9; g.fillStyle = F[0]; g.fillRect(0, 0, w, h); g.globalAlpha = 1; g.strokeStyle = F[1]; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36); g.lineWidth = 2; g.strokeRect(30, 30, w - 60, h - 60)
  // le rideau, la rampe, la silhouette en robe de scène
  g.fillStyle = F[2]; g.fillRect(48, 190, w - 96, 220); for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.06)'; g.fillRect(48 + k * 36, 190, 18, 220) }
  const d = g.createRadialGradient(w / 2, 300, 10, w / 2, 300, 130); d.addColorStop(0, 'rgba(255,236,190,.85)'); d.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = d; g.fillRect(48, 190, w - 96, 220)
  g.fillStyle = F[0]; g.beginPath(); g.ellipse(w / 2, 236, 15, 19, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2 + 3, 222, 27, 12, -.15, 0, 7); g.fill(); g.beginPath(); g.moveTo(w / 2 - 9, 252); g.bezierCurveTo(w / 2 - 34, 266, w / 2 - 20, 300, w / 2 - 14, 312); g.bezierCurveTo(w / 2 - 40, 350, w / 2 - 62, 390, w / 2 - 70, 408); g.lineTo(w / 2 + 70, 408); g.bezierCurveTo(w / 2 + 54, 380, w / 2 + 34, 344, w / 2 + 14, 312); g.bezierCurveTo(w / 2 + 22, 296, w / 2 + 34, 266, w / 2 + 9, 252); g.fill()
  for (let k = 0; k < 11; k++) { g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(62 + k * 29.6, 404, 5, 0, 7); g.fill() }
  g.textAlign = 'center'; const L = (t, y, px, sc) => { let p = px + 1; do g.font = `${--p}px "IM Fell English${sc ? ' SC' : ''}", serif`; while (g.measureText(t).width > w - 84 && p > 12); g.fillText(t, w / 2, y) }
  g.fillStyle = F[1]; L(T[0], 88, 44, 1); L(T[1], 146, 60, 1); L(T[2], 470, 54, 1); L(T[3], 512, 28); L(T[4], 548, 25); g.textAlign = 'left'
})

/** La carte de l'Atlantique Nord : la route du Montrose, celle du Laurentic, et la portée du poste. */
export const carteAtlantique = () => toile(1024, 640, (g, w, h) => {
  papier(g, w, h, '#ded3b2'); g.fillStyle = 'rgba(96,128,132,.30)'; g.fillRect(26, 26, w - 52, h - 52); g.strokeStyle = 'rgba(40,34,22,.25)'; g.lineWidth = 1; for (let x = 26; x < w - 20; x += 81) { g.beginPath(); g.moveTo(x, 26); g.lineTo(x, h - 26); g.stroke() } for (let y = 26; y < h - 20; y += 73) { g.beginPath(); g.moveTo(26, y); g.lineTo(w - 26, y); g.stroke() }
  const terre = P => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = '#cdbb8a'; g.fill(); g.strokeStyle = '#4a3a22'; g.lineWidth = 2.4; g.stroke() }
  terre([[26, 26], [250, 26], [286, 90], [262, 150], [306, 196], [330, 262], [268, 268], [232, 246], [196, 270], [250, 300], [286, 318], [262, 340], [214, 330], [180, 372], [150, 420], [126, 480], [96, 540], [80, 614], [26, 614]]); terre([[318, 268], [366, 262], [384, 302], [352, 318], [324, 306]])
  terre([[868, 150], [900, 130], [908, 176], [934, 214], [948, 262], [930, 280], [884, 284], [868, 276], [896, 256], [880, 226], [886, 196]]); terre([[818, 206], [852, 196], [862, 232], [846, 258], [816, 252]])
  terre([[998, 236], [968, 262], [952, 296], [914, 300], [904, 316], [932, 330], [944, 380], [932, 420], [876, 420], [860, 440], [866, 520], [900, 546], [946, 520], [998, 470]]); terre([[640, 26], [700, 26], [690, 60], [652, 62]])
  const route = (P, c, t) => { g.strokeStyle = c; g.lineWidth = 4; g.setLineDash(t); g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < P.length; i++) g.lineTo(...P[i]); g.stroke(); g.setLineDash([]) }
  route([[964, 272], [900, 300], [850, 296], [700, 262], [520, 250], [400, 248], [340, 232], [276, 214]], '#8a2b22', [12, 8]); route([[884, 240], [850, 268], [810, 176], [640, 182], [460, 208], [344, 218], [276, 208]], '#27324a', [4, 7])
  g.strokeStyle = 'rgba(138,43,34,.7)'; g.lineWidth = 2; g.beginPath(); g.arc(880, 288, 74, 0, 7); g.stroke()
  g.fillStyle = '#2d2113'; g.font = '30px "IM Fell English SC", serif'; g.fillText('Atlantique Nord', 520, 120); g.font = '21px "IM Fell English", serif'; g.fillText('Father Point', 168, 200); g.fillText('Anvers', 938, 252); g.fillText('Liverpool', 800, 226); g.fillStyle = '#8a2b22'; g.fillText('Montrose, parti le 20 juillet', 560, 300); g.fillText('portée du poste', 730, 392); g.fillStyle = '#27324a'; g.fillText('Laurentic, le 23 juillet', 520, 166)
})
