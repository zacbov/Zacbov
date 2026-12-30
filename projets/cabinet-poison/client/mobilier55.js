// Le mobilier du Talbot Arms et du cabinet de Palmer, Rugeley 1855 : une auberge de courses, un comptoir, un bocal que l'on aurait dû mieux garder.
// Unités : mètres. Chaque meuble pose son emprise dans userData.taille et ses parties mobiles dans userData.parties.
import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bois, matiereAcajou } from './livres.js'
import { laiton } from './mobilier.js'
import { matiereVerre } from './verrerie.js'
import { toile, papier } from './dessins.js'

const tour = (pts, m, seg = 36) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), m)
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const mat = (color, roughness = .8, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o })
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const boite = (l, h, p, m, x = 0, y = 0, z = 0) => placer(new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m), x, y, z)
const tube = (pts, r, m, n = 40, ferme = false) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), ferme), n, r, 10, ferme), m)
let _et, _fa, _cu, _ve
const etain = () => _et || (_et = mat('#8d908e', .36, .8)), faience = () => _fa || (_fa = mat('#e4dfd0', .18)), cuir = () => _cu || (_cu = mat('#5a3420', .52))

/** Une chope d'étain. */
export function chope({ h = .12 } = {}) {
  const g = new THREE.Group(), r = h * .34; g.name = 'chope'
  g.add(tour([[0, 0], [r * 1.12, 0], [r * 1.14, h * .05], [r, h * .10], [r * .92, h * .92], [r * .98, h], [r * .86, h], [r * .82, h * .12], [0, h * .10]], etain(), 28), tube([[r * .9, h * .85, 0], [r * 1.75, h * .78, 0], [r * 1.7, h * .35, 0], [r * .98, h * .22, 0]], h * .045, etain(), 18))
  g.userData = { taille: [r * 3, h, r * 2.2] }; return g
}

/** Le comptoir de l'auberge : panneaux, plateau, trois leviers à bière. Le client est en +z. */
export function comptoirAuberge({ L = 1.55, P = .50, H = 1.05 } = {}) {
  const g = new THREE.Group(), m = matiereAcajou(), la = laiton(), B = [bois(L, .045, P + .06, 0, H - .022, .01, 'x'), bois(L - .04, H - .10, .03, 0, H / 2, P / 2 - .04, 'x'), bois(L - .02, .10, P - .04, 0, .05, 0, 'x'), bois(L - .06, .02, P - .10, 0, .52, -.02, 'x')]; g.name = 'comptoir'
  for (const s of [-1, 1]) B.push(bois(.035, H - .06, P - .04, s * (L / 2 - .03), H / 2, 0, 'y')); const n = 3, w = (L - .16) / n
  for (let i = 0; i < n; i++) { const x = -L / 2 + .08 + (i + .5) * w; B.push(bois(w - .07, .52, .014, x, .56, P / 2 - .020, 'y'), bois(w - .17, .40, .010, x, .56, P / 2 - .010, 'y')) }
  g.add(new THREE.Mesh(fusionner(B), m)); g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, L - .08, 14), la), 0, .20, P / 2 + .07, 0, 0, Math.PI / 2)); for (const s of [-1, 0, 1]) g.add(boite(.016, .016, .10, la, s * L * .42, .20, P / 2 + .02))
  for (let i = 0; i < 3; i++) g.add(placer(tour([[0, 0], [.030, 0], [.032, .012], [.016, .02], [.012, .09], [.016, .10], [0, .10]], la, 22), -.16 + i * .16, H, -.04), placer(tour([[0, 0], [.007, 0], [.009, .04], [.016, .10], [.013, .17], [.018, .20], [0, .215]], faience(), 20), -.16 + i * .16, H + .10, -.04, -.12 + i * .05))
  g.userData = { taille: [L, H, P + .12], dessus: H }; return g
}

/** Le banc à haut dossier que l'on tire près du feu. */
export function bancHaut({ L = 1.15, P = .46, H = 1.32 } = {}) {
  const g = new THREE.Group(), B = [bois(L, .03, P - .04, 0, .44, .01, 'x')]; g.name = 'banc'
  for (let i = 0; i < 6; i++) B.push(bois(L / 6 - .006, H - .10, .018, -L / 2 + (i + .5) * L / 6, H / 2 + .04, -P / 2 + .02, 'y')); B.push(bois(L + .02, .035, .05, 0, H - .015, -P / 2 + .03, 'x'))
  for (const s of [-1, 1]) B.push(bois(.032, .66, P, s * (L / 2 - .016), .33, 0, 'y'), bois(.032, H - .62, P * .42, s * (L / 2 - .016), H / 2 + .31, -P / 2 + P * .21, 'y'), bois(.05, .03, P * .62, s * (L / 2 - .016), .675, .03, 'z')); B.push(bois(L - .06, .34, .016, 0, .25, P / 2 - .07, 'x'))
  g.add(new THREE.Mesh(fusionner(B), matiereAcajou())); g.userData = { taille: [L + .02, H, P] }; return g
}

/** Le meuble de toilette de la chambre : marbre, cuvette et broc. */
export function toilette({ L = .72, P = .42, H = .78 } = {}) {
  const g = new THREE.Group(), B = [bois(L - .04, .10, P - .04, 0, H - .07, 0, 'x'), bois(L - .08, .018, P - .06, 0, .18, 0, 'x')]; g.name = 'toilette'
  for (const x of [-1, 1]) for (const z of [-1, 1]) B.push(bois(.036, H - .02, .036, x * (L / 2 - .035), (H - .02) / 2, z * (P / 2 - .035), 'y')); g.add(new THREE.Mesh(fusionner(B), matiereAcajou()), boite(L, .022, P, mat('#cdc8c0', .22), 0, H - .009, 0), boite(L, .16, .016, mat('#cdc8c0', .22), 0, H + .08, -P / 2 + .008))
  g.add(placer(tour([[0, 0], [.06, 0], [.066, .008], [.12, .035], [.165, .095], [.178, .100], [.160, .098], [.112, .043], [0, .012]], faience(), 44), -.10, H + .002, .02))
  const br = placer(tour([[0, 0], [.052, 0], [.056, .010], [.082, .07], [.084, .12], [.054, .19], [.046, .23], [.058, .262], [.050, .262], [.040, .23], [.046, .19], [0, .02]], faience(), 36), .24, H + .002, -.04); br.add(tube([[.050, .235, 0], [.10, .23, 0], [.115, .16, 0], [.082, .09, 0]], .008, faience(), 20)); g.add(br)
  g.userData = { taille: [L, H + .16, P], dessus: H + .002 }; return g
}

/** La valise de Cook. parties = { couvercle } : rotation.x négative pour ouvrir. userData.fond : hauteur du fond. */
export function valise({ L = .56, P = .36, H = .17 } = {}) {
  const g = new THREE.Group(), c = cuir(), la = laiton(), d = mat('#8a7458', .95), so = mat('#2e1a10', .5); g.name = 'valise'
  g.add(boite(L, .010, P, c, 0, .005, 0)); for (const s of [-1, 1]) g.add(boite(L, H, .010, c, 0, H / 2, s * (P / 2 - .005)), boite(.010, H, P - .02, c, s * (L / 2 - .005), H / 2, 0)); g.add(boite(L - .02, .002, P - .02, d, 0, .011, 0))
  for (const s of [-1, 1]) g.add(boite(.036, H + .002, .004, so, s * L * .28, H / 2, P / 2 + .001), boite(.030, .026, .008, la, s * L * .28, H - .03, P / 2 + .004)); g.add(tube([[-.07, H * .55, P / 2 + .004], [-.055, H * .55 + .004, P / 2 + .035], [.055, H * .55 + .004, P / 2 + .035], [.07, H * .55, P / 2 + .004]], .0075, so, 24))
  const k = new THREE.Group(); k.position.set(0, H + .001, -P / 2 + .002); k.add(boite(L, .010, P, c, 0, .052, P / 2 - .002)); for (const s of [-1, 1]) k.add(boite(L, .052, .010, c, 0, .026, s * (P / 2 - .005) + P / 2 - .002), boite(.010, .052, P - .02, c, s * (L / 2 - .005), .026, P / 2 - .002), boite(.036, .004, P, so, s * L * .28, .0585, P / 2 - .002)); k.add(boite(L - .02, .002, P - .02, d, 0, .046, P / 2 - .002)); g.add(k)
  const T = tex(toile(128, 64, (x, w, h) => { papier(x, w, h, '#e2d6b6'); x.fillStyle = '#2a1a10'; x.font = '26px "IM Fell English SC", serif'; x.textAlign = 'center'; x.fillText('J. P. Cook', w / 2, 40) })); k.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(.11, .055), mat('#ffffff', .9, 0, { map: T })), 0, .0585, P * .62, -Math.PI / 2))
  g.userData = { taille: [L, H + .06, P + .05], parties: { couvercle: k }, fond: .013, L, P, H }; return g
}

/** La vessie qui ferme un bocal, tendue et ficelée ; fente : place de la coupure (angle), ou null. */
const vessie = (r, h, teinte, fente) => {
  const g = new THREE.Group(), c = tex(toile(512, 512, (x, w) => { x.fillStyle = teinte; x.fillRect(0, 0, w, w); for (let i = 0; i < 46; i++) { x.strokeStyle = `rgba(110,60,40,${.08 + Math.random() * .16})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); let X = Math.random() * w, Y = Math.random() * w; x.moveTo(X, Y); for (let k = 0; k < 6; k++) { X += (Math.random() - .5) * 70; Y += (Math.random() - .5) * 70; x.lineTo(X, Y) } x.stroke() } })), m = new THREE.MeshPhysicalMaterial({ map: c, roughness: .42, transparent: true, opacity: .93, side: THREE.DoubleSide, clearcoat: .3 })
  const q = new THREE.LatheGeometry([[0, .004], [r * .6, .005], [r * .96, .002], [r * 1.04, -.006], [r * 1.05, -h * .5], [r * 1.12, -h]].map(p => new THREE.Vector2(...p)), 72), A = q.attributes.position; for (let i = 0; i < A.count; i++) { const y = A.getY(i); if (y < -.006) { const a = Math.atan2(A.getZ(i), A.getX(i)), k = 1 + .06 * Math.sin(a * 19) * Math.min(1, -y / h); A.setX(i, A.getX(i) * k); A.setZ(i, A.getZ(i) * k) } } q.computeVertexNormals(); g.add(new THREE.Mesh(q, m))
  if (fente !== null) { const s = new THREE.Shape(); s.moveTo(-.014, 0); s.quadraticCurveTo(0, .0034, .014, 0); s.quadraticCurveTo(0, -.0034, -.014, 0); const f = placer(new THREE.Mesh(new THREE.ShapeGeometry(s, 12), new THREE.MeshBasicMaterial({ color: '#1c0f0a', side: THREE.DoubleSide })), Math.cos(fente) * r * .5, .0062, Math.sin(fente) * r * .5, -Math.PI / 2, 0, .5); f.scale.setScalar(1.35); g.add(f); g.userData.fente = f }
  return g
}
/**
 * Le bocal de l'autopsie : verre épais, deux vessies ficelées l'une sur l'autre, chacune fendue. parties = { dessus, dessous, fentes, reste }.
 */
export function bocalAutopsie({ R = .062, H = .19, simple = false } = {}) {
  const g = new THREE.Group(), P = {}; g.name = 'bocal'
  const v = tour([[0, 0], [R, 0], [R * 1.05, .006], [R * 1.05, H * .86], [R * .92, H * .95], [R * .95, H], [R * .88, H], [R * .85, H * .95], [R * .97, H * .85], [R * .97, .010], [0, .008]], matiereVerre(), 52); v.renderOrder = 4; g.add(v)
  // un peu de liquide trouble : on ne montre rien d'autre
  P.reste = placer(new THREE.Mesh(new THREE.CylinderGeometry(R * .96, R * .96, .012, 44), new THREE.MeshPhysicalMaterial({ color: '#a88a62', transparent: true, opacity: .72, roughness: .08, depthWrite: false })), 0, .016, 0); P.reste.renderOrder = 2; g.add(P.reste)
  P.dessous = vessie(R * .93, .034, '#d8bd98', simple ? null : 2.2); P.dessous.position.y = H + .002; P.dessus = vessie(R * .97, .040, '#e4cda8', simple ? null : .9); P.dessus.position.y = H + .009; g.add(P.dessous, P.dessus)
  const fi = mat('#a8895c', 1); for (const [p, r] of [[P.dessous, .97], [P.dessus, 1.03]]) { for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(R * r * 1.03, .0014, 6, 60), fi); t.rotation.x = Math.PI / 2; t.position.y = -.018 - i * .0026; p.add(t) } }
  const ci = placer(new THREE.Mesh(new THREE.SphereGeometry(.012, 20, 12), mat('#7a1c18', .32)), R * 1.02, -.020, 0); ci.scale.set(.5, 1, 1.1); P.dessus.add(ci)
  P.fentes = [P.dessus.userData.fente, P.dessous.userData.fente].filter(Boolean)
  const et = placer(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.062, R * 1.062, .062, 40, 1, true, -.75, 1.5), mat('#ffffff', .95, 0, { side: THREE.DoubleSide, map: tex(toile(384, 220, (x, w, h) => { papier(x, w, h, '#e6dabc'); x.strokeStyle = '#2a1a10'; x.lineWidth = 4; x.strokeRect(10, 10, w - 20, h - 20); x.fillStyle = '#2a1a10'; x.textAlign = 'center'; x.font = '34px "IM Fell English SC", serif'; x.fillText('Affaire Cook', w / 2, 66); x.font = '38px "Reenie Beanie", cursive'; x.fillText('Rugeley, 26 novembre', w / 2, 118); x.fillText('pour le professeur Taylor', w / 2, 164) })) })), 0, H * .44, 0); g.add(et)
  g.userData = { taille: [R * 2.3, H + .02, R * 2.3], parties: P }; return g
}

/** Un verre à expérience sur sa lampe à esprit-de-vin. parties = { liquide }, feu : où naît la flamme. */
export function verreLampe({ teinte = '#e6dcc0' } = {}) {
  const g = new THREE.Group(), la = laiton(), P = {}; g.name = 'verre_lampe'
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5; g.add(tube([[Math.cos(a) * .036, .098, Math.sin(a) * .036], [Math.cos(a) * .052, .001, Math.sin(a) * .052]], .0022, la, 3)) } g.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.037, .0024, 8, 40), la), 0, .099, 0, Math.PI / 2), boite(.074, .0012, .074, mat('#6a625a', .6, .6), 0, .101, 0))
  const f = tour([[0, 0], [.026, 0], [.030, .006], [.028, .028], [.010, .036], [.009, .044], [0, .044]], matiereVerre(), 30); f.renderOrder = 4; const f1 = placer(new THREE.Mesh(new THREE.CylinderGeometry(.027, .025, .018, 28), new THREE.MeshPhysicalMaterial({ color: '#c8d0e8', transparent: true, opacity: .5, depthWrite: false })), 0, .012, 0), f2 = placer(tour([[0, 0], [.011, 0], [.011, .010], [.005, .012], [.005, .020], [0, .021]], la, 20), 0, .042, 0); g.add(f, f1, f2)
  const v = tour([[0, .1020], [.034, .1022], [.037, .106], [.0385, .192], [.041, .196], [.0375, .194], [.0355, .108], [0, .1045]], matiereVerre(), 44); v.renderOrder = 5; g.add(v); P.liquide = placer(new THREE.Mesh(new THREE.CylinderGeometry(.0362, .0350, .056, 44), new THREE.MeshPhysicalMaterial({ color: teinte, transparent: true, opacity: .62, roughness: .05, depthWrite: false })), 0, .134, 0); P.liquide.renderOrder = 2; g.add(P.liquide)
  P.haut = g.children.filter(o => ![f, f1, f2].includes(o))   // le trépied et le verre : tout sauf la lampe
  g.userData = { taille: [.11, .2, .11], parties: P, feu: new THREE.Vector3(0, .062, 0) }; return g
}

/** Une coupe de vainqueur, en argent. */
export function coupeCourse() {
  const g = new THREE.Group(), m = mat('#c9c6bd', .22, .92); g.name = 'coupe_course'
  g.add(tour([[0, 0], [.055, 0], [.056, .010], [.040, .018], [.014, .035], [.010, .075], [.016, .090], [.045, .105], [.070, .145], [.076, .195], [.080, .200], [.070, .198], [.063, .148], [.038, .112], [0, .100]], m, 44)); for (const s of [-1, 1]) g.add(tube([[s * .072, .185, 0], [s * .115, .195, 0], [s * .118, .150, 0], [s * .062, .125, 0]], .0055, m, 22))
  g.add(new THREE.Mesh(new THREE.BoxGeometry(.13, .04, .13).translate(0, -.02, 0), matiereAcajou())); g.userData = { taille: [.24, .24, .13], socle: .04 }; return g
}

/** Le tableau des sonnettes : une clochette par chambre, la dix a servi. */
export function sonnettes({ n = 5 } = {}) {
  const g = new THREE.Group(), la = laiton(), L = n * .16 + .06; g.name = 'sonnettes'; g.add(new THREE.Mesh(bois(L, .16, .022, 0, 0, .011, 'x'), matiereAcajou()))
  for (let i = 0; i < n; i++) { const x = -L / 2 + .11 + i * .16, q = new THREE.Group(); q.position.set(x, .055, .03); q.add(tube([[0, 0, 0], [.020, .012, .010], [.030, -.004, .020], [.018, -.030, .026]], .0025, la, 16), placer(tour([[0, .030], [.008, .028], [.013, .014], [.022, 0], [.020, 0], [.010, .015], [0, .024]], la, 24), .016, -.062, .028)); g.add(q, placer(new THREE.Mesh(new THREE.PlaneGeometry(.05, .03), mat('#ffffff', .9, 0, { map: tex(toile(100, 60, (c, w, h) => { papier(c, w, h, '#e6dabc'); c.fillStyle = i === n - 1 ? '#8a2b22' : '#2a1a10'; c.font = '40px "IM Fell English", serif'; c.textAlign = 'center'; c.fillText(String(6 + i), w / 2, 44) })) })), x, -.055, .0232)) }
  g.userData = { taille: [L, .18, .08] }; return g
}

/** Estampes de courses : un pur-sang de profil (0 à 2). */
export const estampe = (i = 0) => toile(640, 460, (g, w, h) => {
  const N = ['Polestar', 'The Chicken', 'Goldfinder'][i % 3], R = ['#6a3c22', '#3a2a22', '#8a5a30'][i % 3]; papier(g, w, h, '#e4d8b8'); g.save(); g.beginPath(); g.rect(34, 30, w - 68, h - 116); g.clip()
  const c = g.createLinearGradient(0, 30, 0, 280); c.addColorStop(0, '#a9b9bd'); c.addColorStop(1, '#e6dcc0'); g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#7f8a62'; g.beginPath(); g.moveTo(0, 260); for (let x = 0; x <= w; x += 40) g.lineTo(x, 252 + 10 * Math.sin(x * .013 + i)); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#69754e'; for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(60 + k * 70, 246 - (k % 3) * 5, 30 + (k % 4) * 6, 17, 0, 0, 7); g.fill() }
  g.translate(w / 2 - 10, 206); g.fillStyle = 'rgba(40,40,20,.28)'; g.beginPath(); g.ellipse(0, 128, 150, 9, 0, 0, 7); g.fill(); g.fillStyle = R
  g.beginPath(); g.moveTo(-118, -30); g.bezierCurveTo(-96, -66, -30, -46, 26, -50); g.bezierCurveTo(56, -54, 78, -92, 100, -122); g.lineTo(104, -138); g.lineTo(114, -124); g.bezierCurveTo(130, -118, 146, -92, 156, -78); g.bezierCurveTo(158, -66, 146, -62, 138, -68); g.bezierCurveTo(124, -78, 116, -80, 110, -78); g.bezierCurveTo(104, -50, 98, -26, 84, -6); g.bezierCurveTo(60, 26, -30, 14, -66, 22); g.bezierCurveTo(-104, 26, -128, 0, -118, -30); g.fill()
  for (const [x, y, k] of [[66, 6, 1], [84, -2, -1], [-90, 10, 1], [-108, 0, -1]]) { g.beginPath(); g.moveTo(x - 13, y); g.bezierCurveTo(x - 10, y + 44, x - 7 + 6 * k, y + 60, x - 5 + 4 * k, y + 116); g.lineTo(x + 8 + 4 * k, y + 116 + (y < 3 ? 4 : 0)); g.bezierCurveTo(x + 6 + 5 * k, y + 60, x + 12, y + 44, x + 13, y); g.fill() }
  g.strokeStyle = '#1c120c'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-117, -26); g.bezierCurveTo(-150, -10, -146, 40, -138, 72); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(98, -120); g.bezierCurveTo(74, -98, 62, -72, 50, -52); g.stroke(); g.fillStyle = '#120b08'; g.beginPath(); g.arc(122, -102, 3, 0, 7); g.fill()
  g.restore(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; g.strokeRect(34, 30, w - 68, h - 116); g.fillStyle = '#2a1a10'; g.textAlign = 'center'; g.font = '34px "IM Fell English SC", serif'; g.fillText(N, w / 2, h - 44); g.font = 'italic 19px "IM Fell English", serif'; g.fillText(['gagnante à Shrewsbury, le 13 novembre 1855', 'à M. William Palmer', 'à M. William Palmer'][i % 3], w / 2, h - 18)
})

/** La carte des chemins de fer, étalée sur la table. Les villes sont à leur place dans VILLES (fractions de la feuille). */
export const VILLES = { londres: [.78, .83], stafford: [.30, .34], rugeley: [.44, .25], shrewsbury: [.12, .30] }
export const carteTrains = () => toile(1024, 720, (g, w, h) => {
  papier(g, w, h, '#e0d4b2'); g.strokeStyle = '#3a2a1a'; g.lineWidth = 3; g.strokeRect(16, 16, w - 32, h - 32); g.lineWidth = 1; g.strokeRect(24, 24, w - 48, h - 48)
  const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(9); for (let k = 0; k < 90; k++) { const x = 40 + R() * (w - 80), y = 60 + R() * (h - 110); g.strokeStyle = 'rgba(70,60,40,.22)'; g.beginPath(); g.moveTo(x - 7, y + 4); g.lineTo(x, y - 5); g.lineTo(x + 7, y + 4); g.stroke() }
  g.strokeStyle = 'rgba(80,110,120,.5)'; g.lineWidth = 4; for (const P of [[[60, 640], [200, 560], [330, 600], [470, 500], [620, 560], [800, 640], [980, 610]], [[520, 40], [500, 170], [560, 260], [700, 250], [860, 150], [990, 130]]]) { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke() }
  const V = Object.fromEntries(Object.entries(VILLES).map(([k, [x, y]]) => [k, [x * w, y * h]])), rail = (P, c) => { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.strokeStyle = '#e0d4b2'; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.setLineDash([]) }
  rail([V.londres, [680, 470], [560, 350], V.stafford], '#2d2113'); rail([V.stafford, V.shrewsbury], '#2d2113'); rail([[560, 350], V.rugeley, V.stafford], '#7a6a4a')
  g.strokeStyle = '#8a2b22'; g.lineWidth = 3; g.setLineDash([5, 7]); g.beginPath(); g.moveTo(...V.stafford); g.quadraticCurveTo(360, 165, ...V.rugeley); g.stroke(); g.setLineDash([])
  for (const [k, n, dx, dy] of [['londres', 'Londres', 26, 10], ['stafford', 'Stafford', -52, 50], ['rugeley', 'Rugeley', 26, -8], ['shrewsbury', 'Shrewsbury', -58, -24]]) { const [x, y] = V[k]; g.fillStyle = '#e8dcba'; g.strokeStyle = '#2d2113'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, k === 'londres' ? 17 : 12, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#2d2113'; g.font = `${k === 'londres' ? 42 : 34}px "IM Fell English", serif`; g.fillText(n, x + dx, y + dy) }
  g.font = '30px "IM Fell English SC", serif'; g.textAlign = 'center'; g.fillText('Chemins de fer du Centre', w * .70, 78); g.font = 'italic 19px "IM Fell English", serif'; g.fillText('en pointillé rouge : la route, neuf milles en voiture', w * .70, 108); g.textAlign = 'left'
})
