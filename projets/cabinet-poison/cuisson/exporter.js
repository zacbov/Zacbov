// Page d'export : bâtit l'appartement comme dans le jeu, puis livre sa géométrie, ses couleurs moyennes et ses lumières à Blender.
import * as THREE from 'three'
import { sceneDe } from '../client/scenes.js'
import { decouper, DECOUPE, LMAX } from '../client/lumiere.js'
const QUELLE = new URLSearchParams(location.search).get('scene') || 'girard'
;(async () => { const S = sceneDe(QUELLE); await S.matieres()
const app = S.construire(new THREE.WebGLRenderer(), { qualite: 'haute' }), { coque, objets, places } = decouper(app.scene)
const morceaux = []; let taille = 0
const mettre = a => { const o = taille; morceaux.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); taille += a.byteLength; return o }
const toile = document.createElement('canvas'); toile.width = toile.height = 8; const g2 = toile.getContext('2d', { willReadFrequently: true })
const moyenne = m => {
  const f = m.userData.fab, c = m.color.clone(); let k = [c.r, c.g, c.b]
  if (f && [8, 21, 22].includes(m.defines.FAB_F)) { const d = f.C.value; k = [.62 * c.r + .38 * d.r, .62 * c.g + .38 * d.g, .62 * c.b + .38 * d.b] }
  if (m.map?.image) { g2.clearRect(0, 0, 8, 8); g2.drawImage(m.map.image, 0, 0, 8, 8); const d = g2.getImageData(0, 0, 8, 8).data; let r = 0, v = 0, b = 0, n = 0; for (let i = 0; i < 256; i += 4) if (d[i + 3] > 40) { r += (d[i] / 255) ** 2.2; v += (d[i + 1] / 255) ** 2.2; b += (d[i + 2] / 255) ** 2.2; n++ } if (n) k = [k[0] * r / n, k[1] * v / n, k[2] * b / n] }
  return k.map(x => Math.min(.85, Math.max(.01, x)))
}
const sortir = o => {
  const g = o.geometry, n = g.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld)
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(o.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize().toArray(N, i * 3) }
  let r = o; while (r.parent && r.parent !== app.scene) r = r.parent
  return { nom: r.name || 'mur', n, p: mettre(P), nr: mettre(N), i: mettre(Uint32Array.from(g.index.array)), t: g.index.count / 3, couleur: moyenne(o.material), ombre: !o.material.transparent, metal: o.material.metalness, fab: o.material.defines?.FAB_F ?? -1 }
}
const { SOURCES, PLAN } = app
const j = { scene: QUELLE, coque: coque.map((o, k) => ({ ...sortir(o), uv: mettre(new Float32Array(o.geometry.attributes.uv.array)), place: places[k] })), objets: objets.map(sortir), DECOUPE, LMAX, SOURCES, PLAN, fenetre: app.fenetre, ...(app.fenetre2 ? { fenetre2: app.fenetre2 } : {}), flammes: app.flammes.map(f => ({ ...f, p: f.p.toArray() })) }
const tout = new Uint8Array(taille); let q = 0; for (const m of morceaux) { tout.set(m, q); q += m.length }
window.__export = { j: JSON.stringify(j), async b64() { return new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(new Blob([tout])) }) } }
})()
