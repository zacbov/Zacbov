// Les outils communs pour bâtir une scène : murs percés, meubles posés avec leur emprise, circulation à pied.
// Extraits du logement Nozière pour que chaque nouvelle affaire ne réécrive que son décor.
import * as THREE from 'three'
import { rideaux } from './tissus.js'

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z)

/** scene, fab : la scène et la Fabrique ; H : hauteur sous plafond. */
export function outils(scene, fab, H) {
  const colliders = [], boites = []
  const plan = (w, h, mat, x, y, z, rx = 0, ry = 0, cuit = true) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.userData.cuire = cuit; scene.add(m); return m
  }
  const poser = (o, x, y, z, ry = 0, solide = true, nom = '') => {
    o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); o.updateMatrixWorld(true)
    if (solide) {
      const t = o.userData.taille, b = t ? new THREE.Box3(V3(-t[0] / 2, 0, -t[2] / 2), V3(t[0] / 2, t[1], t[2] / 2)).applyMatrix4(o.matrixWorld) : new THREE.Box3().setFromObject(o)
      b.max.y = Math.min(b.max.y, 1.3); colliders.push(b); boites.push({ nom: nom || o.name, b })
    }
    return o
  }
  const pose = (nom, opts, x, y, z, ry = 0, solide = true, ex = 1) => {
    const voile = nom === 'fenetre' && opts.rideaux !== false   // les rideaux de la Fabrique sont des cylindres : on pend de vraies étoffes à la place
    const o = fab.objet(nom, voile ? { ...opts, rideaux: false } : opts); if (voile) o.add(rideaux({ l: opts.largeur, h: opts.hauteur, couleur: opts.couleur })); o.scale.x = ex; o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); o.updateMatrixWorld(true)
    if (solide) {
      const union = new THREE.Box3()
      for (const c of o.userData.colliders || []) { const b = new THREE.Box3(V3(...c.min), V3(...c.max)).applyMatrix4(o.matrixWorld); if (b.min.y < 1.3) { colliders.push(b); union.union(b) } }
      if (!union.isEmpty()) boites.push({ nom, b: union })
    }
    return o
  }
  const sol = (p, mat) => plan(p.x1 - p.x0, p.z1 - p.z0, mat, (p.x0 + p.x1) / 2, 0, (p.z0 + p.z1) / 2, -Math.PI / 2)
  const plafond = (p, mat) => plan(p.x1 - p.x0, p.z1 - p.z0, mat, (p.x0 + p.x1) / 2, H, (p.z0 + p.z1) / 2, Math.PI / 2)
  /** Un pan de mur percé : `axe` = le long de quoi il court ; trous = [{ c: centre, l: largeur, y0: bas, y1: haut }]. */
  const cloison = (mat, axe, fixe, a0, a1, ry, trous = []) => {
    const q = (b0, b1, y0, y1) => { if (b1 - b0 < .004 || y1 - y0 < .004) return
      axe === 'z' ? plan(b1 - b0, y1 - y0, mat, fixe, (y0 + y1) / 2, (b0 + b1) / 2, 0, ry) : plan(b1 - b0, y1 - y0, mat, (b0 + b1) / 2, (y0 + y1) / 2, fixe, 0, ry) }
    let x = a0
    for (const t of [...trous].sort((u, v) => u.c - v.c)) { q(x, t.c - t.l / 2, 0, H); q(t.c - t.l / 2, t.c + t.l / 2, 0, t.y0 || 0); q(t.c - t.l / 2, t.c + t.l / 2, t.y1, H); x = t.c + t.l / 2 }
    q(x, a1, 0, H)
  }
  return { plan, poser, pose, sol, plafond, cloison, colliders, boites }
}

/**
 * Où l'on peut aller. ZONES : { nom: { x0, x1, z0, z1 } } ; portes : [{ axe: 'x'|'z', fixe, c, l }] — l'axe dit le long de quoi court le mur.
 * RÉGLAGES : marge aux murs (m) ; corps : rayon du joueur contre les meubles (m).
 */
export function circulation(ZONES, portes, colliders, { marge = .30, corps = .25 } = {}) {
  const noms = Object.keys(ZONES)
  const libre = (x, z) => {
    const ok = noms.some(n => { const p = ZONES[n]; return x > p.x0 + marge && x < p.x1 - marge && z > p.z0 + marge && z < p.z1 - marge })
      || portes.some(p => { const [u, v] = p.axe === 'z' ? [x, z] : [z, x]; return Math.abs(u - p.fixe) < marge + .02 && Math.abs(v - p.c) < p.l / 2 - .18 })
    return ok && !colliders.some(b => x > b.min.x - corps && x < b.max.x + corps && z > b.min.z - corps && z < b.max.z + corps)
  }
  const pieceDe = (x, z) => noms.find(n => { const p = ZONES[n]; return x >= p.x0 - .05 && x <= p.x1 + .05 && z >= p.z0 - .05 && z <= p.z1 + .05 }) || noms[0]
  /** Où se tenir pour examiner un objet : on recule vers le milieu de la pièce jusqu'à trouver de la place. */
  const devant = (p, salle) => {
    const q = ZONES[salle], cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, d = Math.hypot(cx - p.x, cz - p.z) || 1, dx = (cx - p.x) / d, dz = (cz - p.z) / d
    for (let r = .42; r < 2.6; r += .05) for (const a of [0, .3, -.3, .6, -.6, 1, -1, 1.5, -1.5]) { const c = Math.cos(a), s = Math.sin(a), x = p.x + (dx * c - dz * s) * r, z = p.z + (dz * c + dx * s) * r; if (libre(x, z) && pieceDe(x, z) === salle) return V3(x, 0, z) }
    return V3(cx, 0, cz)
  }
  return { libre, pieceDe, devant }
}
