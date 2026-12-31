// Le papier : une feuille n'est jamais plate. Elle garde ses plis, ses coins se relèvent, et elle se courbe un peu quand on la tourne.
import * as THREE from 'three'
import { PLIS, plier } from './dessins.js'
export { plier }

/* RÉGLAGES DU PAPIER
   LEVE     : hauteur où montent les coins, en mètres (0 = plat ; 0,006 vivant ; 0,015 très gondolé)
   PLI      : force des plis gardés (0 = aucun ; 1 = lettre qu'on vient d'ouvrir)
   SOUPLESSE: combien la feuille se courbe quand on la tourne vivement (0 = raide ; 1 = papier fin) */
export const PAPIER = { LEVE: .006, PLI: 1, SOUPLESSE: 1 }

const hasard = g => () => { g = (g * 16807 + 11) % 2147483647; return g / 2147483647 }
let _n = 0
/** Une page dressée face à +z, comme un PlaneGeometry, mais gondolée. pli : lettre, quatre, deux, aucun. */
export function page(l, h, { pli = 'lettre', leve = PAPIER.LEVE, graine = ++_n } = {}) {
  const r = hasard(graine * 7919 + 3), q = new THREE.PlaneGeometry(l, h, 30, 36), P = q.attributes.position, [H, V] = PLIS[pli], c = [r(), r(), r(), r()], a = r() * 6, b = r() * 6, sx = r() < .5 ? -1 : 1, coude = (d, e) => Math.sqrt(d * d + e * e) - e
  let bas = 9
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) / l * 2, v = P.getY(i) / h * 2; let z = 0
    for (const [k, su, sv] of [[0, 1, 1], [1, -1, 1], [2, 1, -1], [3, -1, -1]]) { const d = Math.max(0, u * su + v * sv - 1.02 - c[k] * .35) / .75; z += leve * (.35 + 1.1 * c[k]) * d * d }   // chaque coin a son humeur
    z += leve * (.22 * u * u * sx + .16 * Math.sin(u * 2.1 + a) * Math.sin(v * 1.7 + b) + .05 * Math.sin(u * 7 + b) * Math.sin(v * 5 + a))
    H.forEach((f, k) => { z += leve * PAPIER.PLI * (k % 2 ? -.9 : 1.15) * -coude(v - f, .035) }); V.forEach(f => { z += leve * PAPIER.PLI * .9 * -coude(u - f, .035) })
    P.setZ(i, z); bas = Math.min(bas, z)
  }
  for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) - bas)
  q.computeVertexNormals(); return q
}

/** Le grain : des fibres, et le souvenir d'avoir été froissé. */
let _g = null
export function grain() {
  if (_g) return _g
  const n = 256, r = hasard(5), h = new Float32Array(n * n), pts = [...Array(46)].map(() => [r() * n, r() * n, r() - .5, r() - .5, r()])
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {   // des facettes : chaque point suit le pli dont il est le plus proche
    let m = 1e9, v = 0; for (const [a, b, p, q, o] of pts) { let dx = x - a, dy = y - b; dx -= Math.round(dx / n) * n; dy -= Math.round(dy / n) * n; const d = dx * dx + dy * dy; if (d < m) { m = d; v = (dx * p + dy * q) * .085 + o * .5 } } h[y * n + x] = v
  }
  for (let k = 0; k < 5200; k++) { let x = r() * n, y = r() * n; const a = r() * 6.28, e = r() < .5 ? .20 : -.20; for (let i = 0; i < 9; i++) { h[((y | 0) + n) % n * n + ((x | 0) + n) % n] += e; x += Math.cos(a); y += Math.sin(a) } }
  const o = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n]
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = Math.max(-.6, Math.min(.6, (at(x - 1, y) - at(x + 1, y)) * .5)), b = Math.max(-.6, Math.min(.6, (at(x, y - 1) - at(x, y + 1)) * .5)), l = Math.hypot(a, b, 1); o[i] = (a / l * .5 + .5) * 255; o[i + 1] = (b / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255 }
  _g = new THREE.DataTexture(o, n, n); _g.wrapS = _g.wrapT = THREE.RepeatWrapping; _g.magFilter = THREE.LinearFilter; _g.minFilter = THREE.LinearMipmapLinearFilter; _g.generateMipmaps = true; _g.anisotropy = 8; _g.repeat.set(1.7, 2.2); _g.needsUpdate = true; return _g
}

/** La courbure du moment, partagée par les feuilles qu'on tient : [autour de y, autour de x]. Tirée par tourner(). */
export const souffle = { value: new THREE.Vector2() }
/** Matière d'une feuille. tenue : elle se courbe avec le geste (pages dressées seulement). */
export function matierePapier(image, { pli = 'lettre', tenue = false, couleur = '#ffffff' } = {}) {
  const t = new THREE.CanvasTexture(plier(image, pli)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const m = new THREE.MeshStandardMaterial({ map: t, color: couleur, roughness: .92, side: THREE.DoubleSide, normalMap: grain(), normalScale: new THREE.Vector2(.42, .42) })
  if (tenue) {
    m.onBeforeCompile = s => {
      s.uniforms.uSouffle = souffle
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uSouffle;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal - vec3(2. * uSouffle * position.xy, 0.));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += dot(uSouffle, position.xy * position.xy);')
    }; m.customProgramCacheKey = () => 'papier-tenu'
  }
  return m
}
/** Une feuille dressée, à tenir en main. */
export const pageTenue = (image, l, h, o = {}) => new THREE.Mesh(page(l, h, o), matierePapier(image, { tenue: true, ...o }))
/** Une feuille posée à plat, face vers le haut. */
export function feuille(image, l, h, o = {}) {
  const m = new THREE.Mesh(page(l, h, { pli: 'lettre', leve: .007, ...o }).rotateX(-Math.PI / 2), matierePapier(image, o)); m.name = 'feuille'; return m
}
