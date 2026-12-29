// Récipients et liquides de la partie. Le liquide lui-même vient du projet de simulation de laboratoire
// (client/labo/liquide.js et fluide.js, repris sans modification) : chaque pixel lance un rayon réfracté dans
// le volume et y applique la loi de Beer-Lambert ; le courant est une vraie simulation, qui s'endort au repos.
import * as THREE from 'three'
import { Cuve, Grains, FOND, verreReel, liquefier } from './labo/liquide.js'

/* RÉGLAGES DES LIQUIDES
   finesse  : cellules de simulation par diamètre (16 = léger, 24 = fin)
   ambiant  : clarté du liquide trouble (0,1 sombre à 0,9 paillasse de labo) */
export const LIQUIDES = { finesse: 20, finesseBasse: 14, ambiant: .42 }

/* Profils INTÉRIEURS, en mètres : [hauteur, rayon] */
export const VERRES = {
  becher: { ep: .0015, p: [[0, .03], [.002, .0335], [.09, .0345]] },
  ballon: { ep: .0014, p: [[0, .012], [.004, .026], [.02, .044], [.045, .05], [.07, .044], [.09, .024], [.102, .0135], [.155, .013]] },
  erlenmeyer: { ep: .0014, p: [[0, .036], [.003, .041], [.04, .031], [.085, .0145], [.12, .0135]] },
  fiole: { ep: .0014, p: [[0, .016], [.006, .026], [.024, .035], [.045, .034], [.064, .02], [.076, .012], [.112, .0115]] },
  eprouvette: { ep: .001, p: [[0, .0012], [.002, .005], [.006, .0085], [.15, .0088]] },
  bocal: { ep: .0025, p: [[0, .046], [.004, .052], [.15, .053], [.168, .042], [.19, .042]] },
  verre: { ep: .0018, p: [[0, .022], [.003, .026], [.085, .032]] },
}

/** Absorption (m⁻¹) qui donne cette couleur après `d` mètres de liquide. */
export const absorption = (couleur, d = .04) => { const c = new THREE.Color(couleur); return [c.r, c.g, c.b].map(v => -Math.log(Math.max(.004, Math.min(.996, v))) / d) }

/**
 * Un récipient et son liquide.
 *   forme     un nom de VERRES, ou un profil [[hauteur, rayon], …]
 *   ml        volume versé
 *   couleur   teinte vue à travers `distance` mètres
 *   trouble   diffusion (m⁻¹) : 0 limpide, 40 opalin, 200 laiteux
 *   depot     trouble supplémentaire massé au fond (m⁻¹) ; il se soulève quand on agite
 *   paroi     false pour un récipient opaque déjà modelé (marmite)
 */
export function recipient(forme, { ml = 40, couleur = '#c8a060', distance = .04, trouble = 0, depot = 0, couleurDepot = '#8a6a40', paroi = true, basse = false, k = 1, ambiant = LIQUIDES.ambiant, bouchon = null } = {}) {
  const V = VERRES[forme] || { ep: .002, p: forme }, p = V.p.map(([y, r]) => [y * k, r * k]), g = new THREE.Group(), H = p[p.length - 1][0]
  if (paroi) {
    const e = V.ep, bas = Math.max(e * 1.6, .002)
    const ext = p.map(([y, r]) => new THREE.Vector2(r + e, y)), int = p.map(([y, r]) => new THREE.Vector2(r, y)).reverse(), h = p[p.length - 1]
    const pts = [new THREE.Vector2(.0001, -bas), new THREE.Vector2(p[0][1] + e * .4, -bas), ...ext, new THREE.Vector2(h[1] + e * 1.9, h[0] + .0008), new THREE.Vector2(h[1] + e * .7, h[0] + .0024), ...int, new THREE.Vector2(.0001, 0)]
    const v = new THREE.Mesh(new THREE.LatheGeometry(pts, basse ? 24 : 40), matiereVerre()); v.renderOrder = 4; g.add(v); FOND.verres.add(v); g.position.y = bas; g.userData.pied = bas
  }
  const a = absorption(couleur, distance), b = absorption(couleurDepot, .02)
  const cuve = new Cuve({
    profil: p, hMax: H, N: basse ? LIQUIDES.finesseBasse : LIQUIDES.finesse, ml, c: [1, 0, 0, 0], poids: [0, .35, 0, 0], visco: 1.1,
    optique: (c, o) => { const d = c[1]; o[0] = a[0] * c[0] + b[0] * d; o[1] = a[1] * c[0] + b[1] * d; o[2] = a[2] * c[0] + b[2] * d; o[3] = trouble * c[0] + depot * d },
  })
  if (depot) { const h = Math.max(.004, cuve.surfaceY * .22); cuve.f.peindre((x, y) => [1, Math.max(0, 1 - y / h) * 1.6]); cuve.maj(true) }
  cuve.mat.uniforms.ambiant.value.setScalar(ambiant); cuve.eveil = 0
  g.add(cuve)
  g.userData.cuve = cuve
  g.userData.sansCuisson = true
  return g
}
let _v = null
export const matiereVerre = () => _v || (_v = verreReel({ opacity: .04 }))

/** Un tube de gélose inclinée, avec le trait laiteux de la culture. */
export function tubeGelose({ trait = true, basse = false, cote = null } = {}) {
  const g = new THREE.Group(), r = .0088, seg = basse ? 16 : 28
  const v = new THREE.Mesh(new THREE.LatheGeometry([[.0001, -.001], [.005, .0002], [.0085, .004], [r + .001, .009], [r + .001, .15], [r + .0022, .151], [r, .152], [r, .009], [.0045, .0015], [.0001, .0005]].map(q => new THREE.Vector2(...q)), seg), matiereVerre())
  v.renderOrder = 4; g.add(v); FOND.verres.add(v)
  // La gélose, prise en biais : on couche le dessus d'un cylindre.
  const c = new THREE.CylinderGeometry(r * .98, r * .62, .075, seg, 6), P = c.attributes.position
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) + .0375, z = P.getZ(i); P.setY(i, y * (.62 - z / r * .38) + .003) }
  c.computeVertexNormals()
  const gel = new THREE.Mesh(c, new THREE.MeshBasicMaterial({ color: '#d9a94e' })); liquefier(gel, { trouble: 55, opacite: .55, diametre: .02 })
  gel.material.uniforms.ambiant.value.setScalar(LIQUIDES.ambiant * 1.2); g.add(gel)
  if (trait) {
    const pts = []; for (let i = 0; i < 9; i++) pts.push(new THREE.Vector3(Math.sin(i * 1.9) * .0022, .0755 * (.62 - (-.0055 + i * .0013) / r * .38) + .0036, -.0055 + i * .0013))
    const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .0011, 6), new THREE.MeshStandardMaterial({ color: '#f1ead6', roughness: .55 })); g.add(t); FOND.liqs.add(t); t.renderOrder = 3
  }
  const coton = new THREE.Mesh(new THREE.SphereGeometry(r * .98, 12, 8), new THREE.MeshStandardMaterial({ color: '#e6e0d0', roughness: 1 })); coton.scale.y = 1.35; coton.position.y = .152; g.add(coton)
  g.userData.sansCuisson = true
  return g
}

/* Sur petit appareil, le fond vu à travers les liquides n'est repris qu'une image sur deux. */
let tic = 0, dernier = null
const prendre = FOND.prendre.bind(FOND)
FOND.prendre = (r, s, c) => { if (FOND.leger && FOND.rt && dernier === s && tic % 2) return; dernier = s; prendre(r, s, c) }
/** À appeler une fois par image. */
export const imageSuivante = leger => { tic++; FOND.leger = leger }

/** À appeler quand on jette une scène : le fond des liquides ne doit pas garder d'objets morts. */
export function oublier(racine) { racine.traverse(o => { FOND.verres.delete(o); FOND.liqs.delete(o) }) }

export { FOND, Grains, verreReel, liquefier }
