// Un modèle seul, sous l'éclairage des examens : node tools/studio.mjs
import * as THREE from 'three'
import FAB from '../client/fabrique.js'
import { redingote, redingotePrete } from '../client/redingote.js'
import { amanite, scan, scansPrets } from '../client/champignon.js'
import { bibliotheque, livre, matiereLivres, matieresPretes } from '../client/livres.js'
import { feu, braises, etincelles, flamme, bougie, avancerFlammes } from '../client/flammes.js'
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.style.margin = 0; document.body.append(r.domElement); r.toneMapping = THREE.ACESFilmicToneMapping
const fab = FAB.creer(THREE), S = new THREE.Scene(), C = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, .01, 20); S.background = new THREE.Color('#15110d'); S.environment = fab.environnement(r, 'studio'); S.environmentIntensity = .6
const cle = new THREE.DirectionalLight('#ffe0b8', 2.8), co = new THREE.DirectionalLight('#9ab4ff', .75); cle.position.set(-1.1, 1.7, 1.9); co.position.set(1.5, .7, -1.3); S.add(cle, co)
const vue = (x, y, z, a, b, c) => { C.position.set(x, y, z); C.lookAt(a, b, c) }
const ancien = () => { const g = new THREE.Group(), ch = fab.mat('organique', { mode: 'peau', couleur: '#e6e0cc', etat: .3 }), a = new THREE.Mesh(new THREE.SphereGeometry(.09, 24, 12, 0, 6.3, 0, 1.25), fab.mat('organique', { mode: 'peau', couleur: '#b6c08a', etat: .4 })); a.position.y = .07; a.scale.y = .62; const p = new THREE.Mesh(new THREE.CylinderGeometry(.018, .026, .17, 16), ch); p.position.y = -.02; const n = new THREE.Mesh(new THREE.TorusGeometry(.026, .006, 8, 20), ch); n.rotation.x = 1.57; n.position.y = .035; g.add(a, p, n); g.position.y = .09; return g }
const SUJETS = {
  redingote() { S.add(redingote()); vue(.5, .75, 2.4, 0, .53, 0) }, buste() { S.add(redingote()); vue(.15, .8, 1.1, 0, .76, 0) },
  phal() { S.add(scan('phalloide')); vue(0, .12, .42, 0, .055, 0) }, phal2() { const o = scan('phalloide'); o.rotation.x = -1.2; S.add(o); vue(0, .02, .4, 0, .02, -.05) }, roug() { S.add(scan('rougissante')); vue(0, .12, .42, 0, .055, 0) }, roug2() { const o = scan('rougissante'); o.rotation.x = -1.2; S.add(o); vue(0, .02, .4, 0, .02, -.05) },
  vireuse() { S.add(amanite({ espece: 'vireuse', ouvert: .4, seed: 43 })); vue(0, .02, .45, 0, .09, 0) }, rose() { S.add(amanite({ espece: 'rose', ouvert: .5, seed: 91, taille: .13, r: .48 })); vue(0, -.02, .4, 0, .08, 0) },
  avant() { S.add(ancien()); vue(0, .16, .5, 0, .1, 0) }, avant2() { const o = ancien(); S.add(o); vue(0, -.12, .4, 0, .11, 0) },
  champignon() { S.add(amanite()); vue(0, .2, .5, 0, .085, 0) }, dessous() { S.add(amanite()); vue(.02, -.1, .33, 0, .115, 0) },
  biblio() { S.add(bibliotheque()); vue(.5, 1.5, 3.4, 0, 1.07, 0) }, livres() { S.add(bibliotheque()); vue(.15, 1.25, .95, 0, 1.17, 0) },
  feu() { S.add(feu(), braises(), etincelles()); vue(0, .4, 1.5, 0, .27, 0) }, bougie() { S.add(bougie(fab)); vue(.05, .2, .42, 0, .13, 0) },
}
window.montrer = async (n, t = 3) => { await Promise.all([redingotePrete, scansPrets]); for (const o of [...S.children]) if (!o.isLight) S.remove(o); SUJETS[n](); await matieresPretes(); avancerFlammes(t); r.render(S, C); r.render(S, C); return r.info.render.triangles }
