// Les quatre espèces du panier : de vrais champignons, scannés puis allégés par cuisson/scans.py.
//   phalloïde © cesar.lomas (CC-BY 4.0)            rougissante © Vincent Lagardère (CC-BY-NC 4.0, usage non commercial)
//   champignon de couche © james___uk (CC-BY 4.0)  tue-mouches © luke_gibbs (CC-BY 4.0)
import * as THREE from 'three'
import { ouvrir, geometries } from './paquet.js'
import phB from './matieres/scan_phalloides.bin'
import phI from './matieres/scan_phalloides.webp'
import ruB from './matieres/scan_rubescens.bin'
import ruI from './matieres/scan_rubescens.webp'
import paB from './matieres/scan_paris.bin'
import paI from './matieres/scan_paris.webp'
import moB from './matieres/scan_mouches.bin'
import moI from './matieres/scan_mouches.webp'

const scans = {}
export const scansPrets = Promise.all([['phalloide', phB, phI], ['rougissante', ruB, ruI], ['couche', paB, paI], ['mouches', moB, moI]].map(async ([n, b, i]) => {
  const [p, t] = await Promise.all([ouvrir(b), new THREE.TextureLoader().loadAsync(i)]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  scans[n] = { g: geometries(p)[0][1], m: new THREE.MeshStandardMaterial({ map: t, roughness: .74, side: THREE.DoubleSide }) }
}))
/** Un champignon scanné, pied en y = 0, haut de `taille` mètres. */
export function scan(nom, taille = .12) { const s = scans[nom], g = new THREE.Group(), o = new THREE.Mesh(s.g.clone(), s.m); g.add(o); g.scale.setScalar(taille); return g }
