// La redingote pendue : drapé calculé hors du jeu par cuisson/redingote.py, vêtu ici de drap, de velours et de satin.
import * as THREE from 'three'
import { ouvrir, geometries } from './paquet.js'
import donnees from './matieres/redingote.bin'

/** Armure de sergé et duvet du drap : une petite image de relief, répétée. */
let _t = null
function serge() {
  if (_t) return _t
  const n = 128, d = new Uint8Array(n * n * 4), H = (x, y) => { x = (x + n) % n; y = (y + n) % n; const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return .55 * Math.sin((x + y * 2) * 6.283185 / 8) + .5 * (s - Math.floor(s)) }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = (H(x - 1, y) - H(x + 1, y)) * .32, b = (H(x, y - 1) - H(x, y + 1)) * .32, l = Math.hypot(a, b, 1); d[i] = (a / l * .5 + .5) * 255; d[i + 1] = (b / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255 }
  _t = new THREE.DataTexture(d, n, n); _t.wrapS = _t.wrapT = THREE.RepeatWrapping; _t.magFilter = THREE.LinearFilter; _t.minFilter = THREE.LinearMipmapLinearFilter; _t.generateMipmaps = true; _t.anisotropy = 8; _t.repeat.set(26, 26); _t.needsUpdate = true; return _t
}
/** Étoffe : le duvet accroche la lumière rasante. duvet : force de ce liseré. */
export function etoffe(couleur, rugosite, relief, duvet) {
  const m = new THREE.MeshStandardMaterial({ color: couleur, roughness: rugosite, normalMap: serge(), normalScale: new THREE.Vector2(relief, relief) })
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse + .02) * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * ${duvet.toFixed(2)};\n#include <opaque_fragment>`) }
  m.customProgramCacheKey = () => 'etoffe' + duvet; return m
}
let _m = null
const matieres = () => _m || (_m = [etoffe('#2b2b31', .92, .8, 1.3), etoffe('#1d1a20', .60, .35, 2.4), etoffe('#3d1a1c', .42, .15, .8), new THREE.MeshStandardMaterial({ color: '#16110d', roughness: .28 }), new THREE.MeshStandardMaterial({ color: '#d9d2c2', roughness: .9 })])

let paquet = null
/** À attendre avant de bâtir la scène. */
export const redingotePrete = ouvrir(donnees).then(p => { paquet = p })

/** Le vêtement, ourlet en y = 0, devant vers +z. Un maillage par matière. */
export function redingote() {
  const o = new THREE.Group(), M = matieres(); o.name = 'redingote'; for (const [m, g] of geometries(paquet)) o.add(new THREE.Mesh(g, M[m])); return o
}
