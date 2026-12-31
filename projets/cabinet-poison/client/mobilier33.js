// Le mobilier d'un logement ouvrier parisien de 1933 : rien de bourgeois, tout de série.
// Cuisinière à gaz émaillée, poêle de fonte, buffet de salle à manger, coiffeuse, évier de pierre.
// Unités : mètres. Chaque meuble pose son emprise dans userData.taille, et ses parties mobiles dans userData.parties.

import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bois, matiereAcajou } from './livres.js'
import { drape, literie, matiereTissu } from './tissus.js'
import { laiton } from './mobilier.js'

const V2 = l => l.map(q => new THREE.Vector2(...q))
const tour = (pts, m, seg = 36) => new THREE.Mesh(new THREE.LatheGeometry(V2(pts), seg), m)
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const bte = (l, h, p, x, y, z, m, r = 0) => { const g = r ? arrondi(l, h, p, r) : new THREE.BoxGeometry(l, h, p); g.translate(x, y, z); return m ? new THREE.Mesh(g, m) : g }
/** Boîte à arêtes cassées : une vraie tôle emboutie n'a pas d'angle vif. */
function arrondi(l, h, p, r, n = 3) {
  const g = new THREE.BoxGeometry(l, h, p, n, n, n), P = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3()
  const d = new THREE.Vector3(l / 2 - r, h / 2 - r, p / 2 - r)
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i)
    q.set(Math.max(-d.x, Math.min(d.x, v.x)), Math.max(-d.y, Math.min(d.y, v.y)), Math.max(-d.z, Math.min(d.z, v.z)))
    v.sub(q).normalize().multiplyScalar(r).add(q); P.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals(); return g
}

/* ---------- matières ---------- */
let _e, _f, _n, _b, _p, _m
/** Tôle émaillée : blanche, un peu grasse, légèrement bleutée dans les creux. */
export const email = (couleur = '#e8e6de') => new THREE.MeshStandardMaterial({ color: couleur, roughness: .28, metalness: .05 })
export const fonteNoire = () => _f || (_f = new THREE.MeshStandardMaterial({ color: '#232124', roughness: .62, metalness: .22 }))
const nickel = () => _n || (_n = new THREE.MeshStandardMaterial({ color: '#b6b8b4', metalness: .88, roughness: .28 }))
const boisClair = () => _b || (_b = new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: .72 }))
const pierre = () => _p || (_p = new THREE.MeshStandardMaterial({ color: '#9a978c', roughness: .88 }))
const marbreNoir = () => _m || (_m = new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: .22, metalness: .05 }))

/**
 * La cuisinière à gaz : deux feux, un four, et surtout la rampe de robinets.
 * userData.parties = { manettes: [], manette } — la manette de gauche est celle qu'on a laissée ouverte.
 * RÉGLAGES : L largeur, H hauteur du plan de cuisson, P profondeur (m).
 */
export function cuisiniere({ L = .58, H = .82, P = .52 } = {}) {
  const g = new THREE.Group(); g.name = 'cuisiniere'
  const em = email('#cfcabb'), fo = fonteNoire(), ni = nickel(), B = [], N = []
  // le corps, sur quatre pieds de fonte
  B.push(bte(L, .30, P, 0, H - .15, 0, null, .012))                      // caisson du four
  B.push(bte(L, .035, P, 0, H + .017, 0, null, .008))                    // plan de cuisson
  B.push(bte(L, .14, P * .34, 0, H + .145, -P / 2 + P * .17, null, .01)) // dosseret
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) N.push(bte(.045, H - .30, .045, sx * (L / 2 - .035), (H - .30) / 2, sz * (P / 2 - .035), null, .006))
  // la porte du four et sa poignée
  const porte = new THREE.Group(); porte.position.set(-L / 2 + .02, H - .15, P / 2)
  porte.add(new THREE.Mesh(bte(L - .05, .25, .018, (L - .05) / 2, 0, -.009), em))
  porte.add(new THREE.Mesh(bte(L - .16, .022, .026, (L - .05) / 2, .10, .006, null, .008), ni))
  const hublot = new THREE.Mesh(new THREE.PlaneGeometry(L - .20, .10), new THREE.MeshStandardMaterial({ color: '#191718', roughness: .35 }))
  hublot.position.set((L - .05) / 2, -.03, .010); porte.add(hublot); g.add(porte)
  // les deux brûleurs : couronne de fonte et chapeau
  for (const x of [-L * .24, L * .24]) {
    const grille = []
    // la grille : un cercle et six doigts recourbés ; dessous, une cuvette d'émail noir pour les débordements
    { const c = new THREE.TorusGeometry(.098, .0048, 10, 56); c.rotateX(Math.PI / 2); c.translate(x, H + .043, 0); grille.push(c.toNonIndexed()) }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .26, q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.110, .036], [.100, .043], [.075, .0465], [.040, .0465], [.033, .044]].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))), 14, .0044, 8); q.translate(x, H, 0); grille.push(q.toNonIndexed()) }
    g.add(placer(tour([[.034, .0012], [.080, .0018], [.108, .0062], [.112, .0062], [.112, .003]], new THREE.MeshStandardMaterial({ color: '#17181c', roughness: .22, metalness: .1, side: THREE.DoubleSide }), 56), x, H + .034, 0))
    g.add(new THREE.Mesh(fusionner(grille), fo))
    // le brûleur : corps de fonte, couronne percée, chapeau de laiton noirci
    g.add(placer(tour([[0, 0], [.040, 0], [.042, .003], [.034, .008], [.033, .0145], [.036, .0165], [.036, .0225], [.0335, .0245], [.031, .0275], [.012, .030], [0, .030]], fo, 48), x, H + .034, 0))
    const trous = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, q = new THREE.CylinderGeometry(.0013, .0013, .002, 8); q.rotateZ(Math.PI / 2); q.rotateY(-a); q.translate(x + Math.cos(a) * .0358, H + .0538, Math.sin(a) * .0358); trous.push(q) } g.add(new THREE.Mesh(fusionner(trous), new THREE.MeshStandardMaterial({ color: '#050404', roughness: 1 })))
  }
  // la rampe : quatre robinets de laiton, celui de gauche grand ouvert
  const manettes = []
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .085, m = new THREE.Group(); m.position.set(x, H + .11, P / 2 - P * .66 + .006)
    m.add(new THREE.Mesh(bte(.015, .015, .030, 0, 0, .015, null, .004), laiton()))
    m.add(placer(tour([[0, 0], [.015, 0], [.016, .002], [.013, .005], [.007, .007], [0, .007]], laiton(), 28), 0, 0, 0, Math.PI / 2, 0, 0))
    { const q = new THREE.CapsuleGeometry(.0062, .044, 6, 14); q.rotateZ(Math.PI / 2); const Q = q.attributes.position; for (let j = 0; j < Q.count; j++) { const X = Math.abs(Q.getX(j)) / .028; Q.setY(j, Q.getY(j) * (.62 + .5 * X)); Q.setZ(j, Q.getZ(j) * (1.05 - .45 * X)) } q.computeVertexNormals(); m.add(placer(new THREE.Mesh(q, laiton()), 0, 0, .033)) }
    manettes.push(m); g.add(m)
  }
  manettes[0].rotation.z = Math.PI / 2   // la seule qui soit ouverte
  // un filet d'émail noir court sur les arêtes : là où l'émail blanc s'écaille toujours
  { const nr = email('#1c1d22'); for (const [l, h, p, x, y, z] of [[L + .002, .006, .006, 0, H + .0345, P / 2 - .003], [L + .002, .006, .006, 0, H + .213, -P / 2 + P * .34 - .004], [.006, .006, P * .66, -L / 2 + .003, H + .0345, P * .17], [.006, .006, P * .66, L / 2 - .003, H + .0345, P * .17]]) g.add(new THREE.Mesh(bte(l, h, p, x, y, z, null, .0025), nr)) }
  g.add(new THREE.Mesh(fusionner(B), em), new THREE.Mesh(fusionner(N), fo))
  g.userData = { taille: [L, H + .22, P], parties: { porte, manettes, manette: manettes[0] } }
  return g
}

/**
 * Le poêle de fonte, à charbon, éteint en août : c'est là qu'on a brûlé du papier.
 * userData.parties = { porte, cendrier, lit } — `lit` est le plan où dessiner les cendres.
 */
export function poele({ H = .74 } = {}) {
  const g = new THREE.Group(); g.name = 'poele'
  const fo = fonteNoire(), ni = nickel(), B = []
  B.push(bte(.40, .40, .36, 0, .30, 0, null, .014))                      // foyer
  B.push(bte(.44, .030, .40, 0, .515, 0, null, .008))                    // plaque du dessus
  B.push(bte(.46, .026, .42, 0, .10, 0, null, .008))                     // socle
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.push(bte(.05, .10, .05, sx * .19, .05, sz * .17, null, .008))
  B.push(bte(.38, .09, .34, 0, .145, 0, null, .01))                      // le cendrier
  g.add(new THREE.Mesh(fusionner(B), fo))
  // le tuyau, qui monte, fait un coude et part dans le mur, derrière
  g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.058, .058, .52, 18), fo), 0, .79, -.02))
  g.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.0585, 18, 12), fo), 0, 1.05, -.02))
  g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.058, .058, .30, 18), fo), 0, 1.05, -.17, Math.PI / 2, 0, 0))
  // la porte du foyer : fonte moulée, loquet de laiton
  const porte = new THREE.Group(); porte.position.set(-.18, .30, .18)
  porte.add(new THREE.Mesh(bte(.34, .30, .016, .17, 0, .008, null, .006), fo))
  porte.add(new THREE.Mesh(bte(.26, .022, .022, .17, .10, .018, null, .006), fo))
  porte.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .05, 10), laiton()), .31, 0, .024, Math.PI / 2, 0, 0))
  g.add(porte)
  // le lit de cendres, visible porte ouverte
  const lit = new THREE.Mesh(new THREE.PlaneGeometry(.30, .28), new THREE.MeshStandardMaterial({ color: '#2a2724', roughness: 1 }))
  lit.rotation.x = -Math.PI / 2; lit.position.set(0, .20, 0); g.add(lit)
  g.userData = { taille: [.46, 1.3, .42], parties: { porte, lit } }
  return g
}

/**
 * Le buffet de salle à manger : deux portes en bas, deux tiroirs, un vaisselier à claire-voie au-dessus.
 * userData.parties = { tiroir, porteG, porteD } ; `dessus` donne la hauteur du plateau.
 */
export function buffet({ L = 1.25, P = .46 } = {}) {
  const g = new THREE.Group(); g.name = 'buffet'
  const m = matiereAcajou(), B = [], H = .88
  B.push(bois(L, .030, P, 0, H - .015, 0, 'x'))                          // plateau
  B.push(bois(L, .11, P - .04, 0, .055, .02, 'x'))                       // socle
  for (const sx of [-1, 1]) B.push(bois(.028, H - .11, P, sx * (L / 2 - .014), (H - .11) / 2 + .11, 0, 'y'))
  B.push(bois(L - .056, .024, P, 0, .70, 0, 'x'))                        // traverse sous les tiroirs
  B.push(bois(L - .056, .024, P - .04, 0, .40, -.02, 'x'))               // étagère intérieure
  B.push(bois(L, .022, P, 0, .13, 0, 'x'))
  // le vaisselier : deux montants, trois rayons, une crête découpée
  const HV = .92
  for (const sx of [-1, 1]) B.push(bois(.024, HV, P * .52, sx * (L / 2 - .05), H + HV / 2, -P / 2 + P * .3, 'y'))
  for (const y of [.30, .60, .88]) B.push(bois(L - .10, .020, P * .52, 0, H + y, -P / 2 + P * .3, 'x'))
  B.push(bois(L - .02, .10, .022, 0, H + HV - .01, -P / 2 + .02, 'x', .4))
  // tiroirs et portes
  const tiroir = new THREE.Group(); tiroir.position.set(-L / 4, .775, P / 2)
  tiroir.add(new THREE.Mesh(bois(L / 2 - .05, .105, .020, 0, 0, -.010, 'x'), m))
  tiroir.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.028, .005, 8, 18, Math.PI), laiton()), 0, -.008, .006, 0, 0, Math.PI))
  const portes = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * (L / 2 - .028), .41, P / 2 - .012)
    const l = L / 2 - .07
    p.add(new THREE.Mesh(bois(l, .54, .018, -s * l / 2, 0, 0, 'y'), m))
    p.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.014, 12, 8), laiton()), -s * (l - .03), 0, .014))
    return p
  })
  g.add(new THREE.Mesh(fusionner(B), m), tiroir, ...portes)
  g.userData = { taille: [L, H + HV, P], dessus: H, parties: { tiroir, porteG: portes[0], porteD: portes[1] } }
  return g
}

/**
 * La coiffeuse de la jeune fille : dessus de marbre, miroir basculant, un tiroir — le seul meuble fermé à clé.
 * userData.parties = { tiroir, miroir, serrure }.
 */
export function coiffeuse({ L = .78, P = .40 } = {}) {
  const g = new THREE.Group(); g.name = 'coiffeuse'
  const m = matiereAcajou(), B = [], H = .74
  B.push(bois(L, .026, P, 0, H - .013, 0, 'x'))
  for (const sx of [-1, 1]) B.push(bois(.030, H - .03, P, sx * (L / 2 - .015), (H - .03) / 2, 0, 'y'))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.push(bois(.038, .06, .038, sx * (L / 2 - .02), .03, sz * (P / 2 - .03), 'y'))
  B.push(bois(L - .06, .020, P, 0, .50, 0, 'x'))
  g.add(new THREE.Mesh(fusionner(B), m))
  g.add(new THREE.Mesh(bte(L + .02, .022, P + .02, 0, H + .011, 0, null, .004), marbreNoir()))   // le marbre
  const tiroir = new THREE.Group(); tiroir.position.set(0, .60, P / 2)
  tiroir.add(new THREE.Mesh(bois(L - .07, .115, .020, 0, 0, -.010, 'x'), m))
  tiroir.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.032, .005, 8, 18, Math.PI), laiton()), 0, -.012, .006, 0, 0, Math.PI))
  const serrure = new THREE.Mesh(new THREE.CircleGeometry(.009, 14), laiton()); serrure.position.set(0, .028, .011); tiroir.add(serrure)
  g.add(tiroir)
  // le miroir, sur deux montants, légèrement incliné vers celle qui s'assied
  const miroir = new THREE.Group(); miroir.position.set(0, H + .06, -P / 2 + .07); miroir.rotation.x = -.10
  const C = []
  for (const sx of [-1, 1]) C.push(bois(.028, .62, .024, sx * .22, .31, 0, 'y'))
  C.push(bois(.50, .030, .022, 0, .62, 0, 'x'), bois(.50, .024, .022, 0, .10, 0, 'x'))
  miroir.add(new THREE.Mesh(fusionner(C), m))
  const glace = new THREE.Mesh(new THREE.PlaneGeometry(.40, .50), new THREE.MeshStandardMaterial({ color: '#b9c2c4', metalness: .95, roughness: .06 }))
  glace.position.set(0, .36, .012); miroir.add(glace); g.add(miroir)
  g.userData = { taille: [L, H + .70, P], dessus: H + .022, parties: { tiroir, miroir, serrure, glace } }
  return g
}

/** L'évier de pierre et son égouttoir de bois, sous la fenêtre de la cuisine. */
export function evier({ L = .70, P = .44, H = .80 } = {}) {
  const g = new THREE.Group(); g.name = 'evier'
  const B = []
  B.push(bte(L, .12, P, 0, H - .06, 0, null, .008))
  B.push(bte(L - .10, .09, P - .10, 0, H - .035, 0, null, .006))   // la cuve, creusée dans la masse
  for (const sx of [-1, 1]) B.push(bte(.07, H - .12, P * .7, sx * (L / 2 - .035), (H - .12) / 2, 0, null, .006))
  const e = new THREE.Mesh(fusionner(B), pierre())
  // la cuve : un creux sombre, plutôt qu'un trou dans la géométrie
  const creux = new THREE.Mesh(new THREE.PlaneGeometry(L - .14, P - .14), new THREE.MeshStandardMaterial({ color: '#6e6a62', roughness: .8 }))
  creux.rotation.x = -Math.PI / 2; creux.position.y = H - .02
  // l'égouttoir : des tasseaux, où sèche un verre propre
  const T = []; for (let i = 0; i < 7; i++) T.push(bois(.022, .012, P - .12, -.09 + i * .030, H + .012, 0, 'z'))
  for (const z of [-1, 1]) T.push(bois(.26, .026, .020, 0, H - .007, z * (P / 2 - .08), 'x')); T.push(bois(.026, H - .02, .026, .117, (H - .02) / 2, P / 2 - .08, 'y'), bois(.026, H - .02, .026, .117, (H - .02) / 2, -P / 2 + .08, 'y'))   // le cadre et ses deux pieds
  const eg = new THREE.Mesh(fusionner(T), boisClair()); eg.position.x = L / 2 + .14
  g.add(e, creux, eg)
  // le robinet de cuivre, au mur
  g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, .26, 12), laiton()), 0, H + .17, -P / 2 + .03))
  g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .10, 12), laiton()), 0, H + .28, -P / 2 + .08, Math.PI / 2))
  g.userData = { taille: [L + .3, H + .3, P], dessus: H + .06, egouttoir: [L / 2 + .14, H + .018] }
  return g
}

/** Une ampoule électrique nue au bout de son fil, avec son abat-jour de tôle. 1933 : plus de pétrole. */
export function ampoule({ fil = .55, abat = true } = {}) {
  const g = new THREE.Group(); g.name = 'ampoule'
  g.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, fil, 6), new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: .9 })), 0, -fil / 2, 0))
  g.add(placer(tour([[0, 0], [.013, -.004], [.013, -.028], [.010, -.032], [0, -.034]], new THREE.MeshStandardMaterial({ color: '#4a4036', roughness: .6 }), 16), 0, -fil, 0))
  const verre = tour([[0, -.034], [.016, -.040], [.027, -.058], [.029, -.078], [.022, -.095], [0, -.100]],
    new THREE.MeshPhysicalMaterial({ color: '#fff2d2', roughness: .18, transmission: .7, thickness: .01, transparent: true, opacity: .55, emissive: '#ffd9a0', emissiveIntensity: 2.6 }), 20)
  verre.position.y = -fil; verre.name = 'ampoule_verre'; g.add(verre)
  if (abat) {
    const a = tour([[.028, 0], [.115, -.085], [.118, -.088], [.031, -.003]], email('#dfe4e0'), 24)
    a.position.y = -fil + .006; a.material.side = THREE.DoubleSide; g.add(a)
  }
  g.userData = { taille: [.24, fil + .12, .24], flamme: [0, -fil - .066, 0] }
  return g
}

/** Le rideau qui sépare le couloir de la chambre : c'est lui qui a brûlé en mars. */
export function rideau({ l = .30, h = 1.96, brule = false } = {}) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d')
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 512); for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(${90 + Math.random() * 60 | 0},${80 + Math.random() * 50 | 0},60,.14)`; x.fillRect(Math.random() * 256, Math.random() * 512, 2, 1) }
  if (brule) {   // le feu a mangé l'ourlet : roussi, puis noir, puis troué
    const d = x.createLinearGradient(0, 330, 0, 512); d.addColorStop(0, 'rgba(70,44,22,0)'); d.addColorStop(.45, 'rgba(60,36,18,.7)'); d.addColorStop(.75, '#17120d'); d.addColorStop(1, '#0b0908'); x.fillStyle = d; x.fillRect(0, 330, 256, 182)
    x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, 520); for (let i = 0; i <= 256; i += 4) x.lineTo(i, 492 - 16 * Math.sin(i * .06) - 10 * Math.sin(i * .19 + 1) - Math.random() * 8); x.lineTo(256, 520); x.fill(); for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(20 + i * 27, 452 + 14 * Math.sin(i * 2.1), 3 + i % 4 * 2, 5 + i % 3 * 4, i, 0, 7); x.fill() } x.globalCompositeOperation = 'source-over'
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / .80, 1 / 1.96); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 8
  const m = matiereTissu('lin', '#9a8f72').clone(); m.map = t; m.alphaTest = .5
  const o = new THREE.Mesh(drape('tenture', { sx: l / .30, sy: h / 1.96 }).translate(0, -h / 2, 0), m); o.name = 'rideau'   // l'origine est au centre : le poser à h / 2 du sol
  return o
}

/** La table de la salle à manger, recouverte de sa toile cirée : c'est là qu'on a servi les verres. */
export function tableToile({ L = 1.05, P = .78, H = .745 } = {}) {
  const g = new THREE.Group(); g.name = 'table'
  const m = matiereAcajou(), B = [bois(L, .028, P, 0, H - .014, 0, 'x'), bois(L - .14, .026, P - .14, 0, H - .13, 0, 'x')]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.push(bois(.052, H - .03, .052, sx * (L / 2 - .06), (H - .03) / 2, sz * (P / 2 - .06), 'y'))
  g.add(new THREE.Mesh(fusionner(B), m))
  // toile cirée : un rectangle à carreaux qui retombe sur les bords
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')
  x.fillStyle = '#d9d2bb'; x.fillRect(0, 0, 256, 256)
  x.strokeStyle = 'rgba(120,40,36,.55)'; x.lineWidth = 9
  for (let i = 0; i <= 256; i += 42) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke() }
  for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(70,60,40,${Math.random() * .08})`; x.fillRect(Math.random() * 256, Math.random() * 256, 3, 2) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1.6)
  t.repeat.set(2.1, 2.1)
  const m2 = matiereTissu('lin', '#c2bba6').clone(); m2.map = t; m2.roughness = .42   // cirée : elle luit
  g.add(new THREE.Mesh(drape('nappe', { sx: L / 1.05, sz: P / .78 }).translate(0, H - .745, 0), m2))
  g.userData = { taille: [L + .1, H, P + .1], dessus: H + .005 }
  return g
}

/** Un lit de fer peint, celui qu'on trouvait dans tous les logements ouvriers. */
export function litFer({ L = 1.90, l = 1.30, H = .52, couverture = '#6a5a4a', rayure = '#b8a890', oreillers = 1 } = {}) {
  const g = new THREE.Group(); g.name = 'lit'
  const fe = new THREE.MeshStandardMaterial({ color: '#2e2a26', roughness: .45, metalness: .55 }), T = [], boule = []
  const tube = (a, b, r = .018) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A)
    const q = new THREE.CylinderGeometry(r, r, d.length(), 10); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); q.translate(...A.clone().addScaledVector(d, .5).toArray()); return q }
  for (const sz of [-1, 1]) {
    const h = sz < 0 ? .95 : .72, z = sz * L / 2
    for (const sx of [-1, 1]) { T.push(tube([sx * l / 2, 0, z], [sx * l / 2, h, z], .022)); const b = new THREE.SphereGeometry(.030, 12, 8); b.translate(sx * l / 2, h + .022, z); boule.push(b) }
    T.push(tube([-l / 2, h - .05, z], [l / 2, h - .05, z], .017))
    for (let i = 1; i < 7; i++) { const x = -l / 2 + i * l / 7; T.push(tube([x, H, z], [x, h - .05, z], .009)) }
    T.push(tube([-l / 2, H, z], [l / 2, H, z], .017))
  }
  for (const sx of [-1, 1]) T.push(tube([sx * l / 2, H - .04, -L / 2], [sx * l / 2, H - .04, L / 2], .020))
  g.add(new THREE.Mesh(fusionner([...T, ...boule]), fe))
  // sommier, matelas et traversin
  const mat = new THREE.MeshStandardMaterial({ color: '#cfc6ad', roughness: .92 })
  g.add(new THREE.Mesh(bte(l - .06, .13, L - .08, 0, H + .055, 0, null, .035), mat))
  const li = literie({ sx: l / 1.30, sz: L / 1.90, couverture, rayure, oreillers }); li.position.y = H - .52; g.add(li)
  g.userData = { taille: [l, .98, L], dessus: H + .14 }
  return g
}

/** La chaise paillée de cuisine : hêtre teinté, assise de paille tressée. */
export function chaisePaille({ H = .46 } = {}) {
  const g = new THREE.Group(); g.name = 'chaise'
  const m = new THREE.MeshStandardMaterial({ color: '#6b4f33', roughness: .76 }), B = [], L = .42, P = .40
  for (const sx of [-1, 1]) {
    B.push(bois(.032, H - .014, .032, sx * (L / 2 - .02), (H - .014) / 2, P / 2 - .02, 'y'))                     // pieds avant
    B.push(bois(.034, H + .48, .034, sx * (L / 2 - .02), (H + .48) / 2, -P / 2 + .02, 'y'))      // montants du dossier
    B.push(bois(.024, .024, P - .04, sx * (L / 2 - .02), H - .09, 0, 'z'))
  }
  for (const z of [P / 2 - .02, -P / 2 + .02]) B.push(bois(L - .04, .024, .024, 0, H - .09, z, 'x'))
  for (const y of [H + .22, H + .40]) B.push(bois(L - .06, .048, .018, 0, y, -P / 2 + .02, 'x', .3))
  g.add(new THREE.Mesh(fusionner(B), m))
  // le paillage : des torons passés sur chaque traverse, qui tournent d'équerre sur les diagonales
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), T = 26, r = new Float32Array(T * 8).map((_, i) => Math.abs(Math.sin(i * 78.23) * 43758.5) % 1)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N * 2 - 1, v = j / N * 2 - 1, av = Math.abs(v) > Math.abs(u), q = av ? u : v, l = av ? v : u, k = (q * .5 + .5) * T * 2, n = Math.floor(k), f = k - n, bosse = Math.sin(f * Math.PI), tors = .5 + .5 * Math.sin((l * 60 + f * 5 + n) * (n & 1 ? 1 : -1)), dg = Math.abs(Math.abs(u) - Math.abs(v))
    let e = (.36 + .64 * bosse) * (.82 + .18 * tors) * (.80 + .36 * r[(n * 7 + (av ? 3 : 0) + (l > 0 ? 11 : 0)) % r.length]) * (.62 + .38 * Math.min(1, dg * 16)); const o = (j * N + i) * 4; im.data[o] = 168 * e; im.data[o + 1] = 131 * e; im.data[o + 2] = 74 * e; im.data[o + 3] = 255
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const q = new THREE.PlaneGeometry(L - .006, P - .006, 28, 28); q.rotateX(-Math.PI / 2); const Q = q.attributes.position
  for (let i = 0; i < Q.count; i++) { const u = Q.getX(i) / (L - .006) * 2, v = Q.getZ(i) / (P - .006) * 2, d = 1 - Math.max(Math.abs(u), Math.abs(v)); Q.setY(i, H + .022 - .030 * Math.pow(Math.max(0, 1 - d / .10), 2) - .010 * Math.exp(-(u * u + v * v) * 1.6) + .004 * Math.min(1, d * 6)) }   // arrondi sur les traverses, creusé par l'usage
  q.computeVertexNormals(); g.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide })))
  g.userData = { taille: [L, H + .48, P], dessus: H + .022 }
  return g
}

/** L'étagère de cuisine, en bois peint, posée au sol : le dos au mur, quatre rayons. userData.rayons = hauteur de chaque tablette. */
export function etagereBois({ L = .80, H = 1.72, P = .26 } = {}) {
  const g = new THREE.Group(); g.name = 'etagere_bois'
  const m = new THREE.MeshStandardMaterial({ color: '#8f8a74', roughness: .7 }), B = [], rayons = [.42, .82, 1.22]
  for (const sx of [-1, 1]) B.push(bois(.024, H, P, sx * (L / 2 - .012), H / 2, 0, 'y'))
  for (const y of [.10, ...rayons, H - .012]) B.push(bois(L - .048, .022, P - .01, 0, y - .011, 0, 'x'))
  B.push(bois(L, .06, .014, 0, .05, P / 2 - .012, 'x'), bois(L - .04, .05, .012, 0, H - .06, -P / 2 + .008, 'x'))
  g.add(new THREE.Mesh(fusionner(B), m))
  g.userData = { taille: [L, H, P], rayons }
  return g
}
