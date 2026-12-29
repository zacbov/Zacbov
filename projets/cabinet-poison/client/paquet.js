// Maillages compacts préparés hors du jeu (redingote, champignons scannés) : sommets sur 16 bits, le tout en gzip.
// À cette taille, c'est plus léger que Draco, dont le décodeur pèserait à lui seul plus que les modèles.
import * as THREE from 'three'
export const ouvrir = async donnees => new Response(new Blob([donnees]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
/** Une géométrie par groupe de matière : [[matière, géométrie], …]. */
export function geometries(paquet) {
  const L = new DataView(paquet).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(paquet, 4, L))); let p = 4 + L
  const I = new Uint32Array(paquet, p, h.t); p += h.t * 4; const Q = new Uint16Array(paquet, p, h.n * 3); p += h.n * 6; const U = new Uint16Array(paquet, p, h.n * 2); p += h.n * 4; const N = new Int8Array(paquet, p, h.n * 3)
  return h.groupes.map(([mat, d, n]) => {
    const neuf = new Map(), P = [], T = [], O = [], J = []
    for (let k = d; k < d + n; k++) { let i = neuf.get(I[k]); if (i === undefined) { i = P.length / 3; neuf.set(I[k], i); const v = I[k]; for (let c = 0; c < 3; c++) { P.push(h.min[c] + Q[v * 3 + c] / 65535 * h.ech); O.push(N[v * 3 + c] / 127) } T.push(U[v * 2] / 65535 * 4, U[v * 2 + 1] / 65535 * 4) } J.push(i) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(O, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(J); return [mat, g]
  })
}
