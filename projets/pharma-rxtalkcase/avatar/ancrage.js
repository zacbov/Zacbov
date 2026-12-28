/* Ancrage des dispositifs sur le corps : la surface réelle (peau ou vêtement visible) est relevée une seule fois, quand le patient a fini de bouger,
   puis la position est gardée dans le repère de l'os et le suit. Remplace les ellipses et les lancers de rayon faits pendant le mouvement
   (tire-tique et électrode flottants, objets posés dans le vide). */
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PEAU = /body|corps|tete/i, PAS = /hair|cheveu|cils|yeux|bouche|chouchou|scalp|bracelet|^sol$|ceinture_|taille_|boxer|int_/i;
/* sommets (monde) autour d'un point : [{ p, n }] ; peau : seulement la peau, sinon tout ce qui est visible */
export function nuage(api, c, rayon, { peau = false, os = null, cheveux = false } = {}) {
  const L = [], v = V(), n = V(), M = new THREE.Matrix4(), Mt = new THREE.Matrix4(), a = V(), b = V(); api.root.updateMatrixWorld(true);
  for (const m of api.rig.meshes) {
    if (!m.isSkinnedMesh || (PAS.test(m.name) && !(cheveux && /hair|cheveu|scalp/i.test(m.name))) || (peau && !PEAU.test(m.name + ' ' + (m.parent ? m.parent.name : '')))) continue; let vis = true, q = m; while (q && !q.isScene) { vis = vis && q.visible; q = q.parent; } if (!vis && !(peau && /^Body/i.test(m.name))) continue;
    const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, SI = m.geometry.attributes.skinIndex, SW = m.geometry.attributes.skinWeight, B = m.skeleton.bones, ok = os && B.map((x) => os.test(x.name)); m.skeleton.update();
    const BM = m.skeleton.boneMatrices, bi = m.bindMatrix, bv = m.matrixWorld.clone().multiply(m.bindMatrixInverse);
    for (let i = 0; i < P.count; i++) {
      let bon = 0, w0 = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > w0) { w0 = w; bon = SI.getComponent(i, k); } } if (ok && !ok[bon]) continue;
      a.fromBufferAttribute(P, i).applyMatrix4(bi); v.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > 0) { Mt.fromArray(BM, SI.getComponent(i, k) * 16); b.copy(a).applyMatrix4(Mt); v.addScaledVector(b, w); } } v.applyMatrix4(bv);
      if (v.distanceToSquared(c) > rayon * rayon) continue; M.fromArray(BM, bon * 16); n.fromBufferAttribute(N, i).transformDirection(bi).transformDirection(M).transformDirection(bv); L.push({ p: v.clone(), n: n.clone() }); } }
  return L;
}
/* hauteur de la surface au-dessus de p0 le long de n, au droit d'un point (moyenne pondérée des sommets proches) */
function hauteur(L, p0, n, q, rho) {
  let s = 0, w = 0, mx = -9; const d = V(); for (const x of L) { d.copy(x.p).sub(p0); const h = d.dot(n); d.addScaledVector(n, -h).sub(q); const r = d.lengthSq(); if (r > rho * rho) continue; const k = 1 / (r + 9e-6); s += h * k; w += k; mx = Math.max(mx, h); } return w ? { h: s / w, mx } : null; }
/* point et normale de surface au plus près de p0 dans la direction n (portée limitée : jamais une autre partie du corps) */
export function surface(api, p0, n0, o = {}) {
  const n = n0.clone().normalize(), av = o.avant ?? 0.05, ar = o.arriere ?? 0.06, L = nuage(api, p0, 0.16, o).filter((x) => { const h = x.p.clone().sub(p0).dot(n); return h < av && h > -ar && x.n.dot(n) > 0.15; });
  let H = null; for (const r of [0.01, 0.016, 0.026, 0.04]) { H = hauteur(L, p0, n, V(), r); if (H) break; } if (!H) return null;
  const p = p0.clone().addScaledVector(n, H.h), m = V(); for (const x of L) { const r = x.p.distanceTo(p); if (r < (o.lisse ?? 0.03)) m.addScaledVector(x.n, 1 / (r + 0.006)); }
  return { p, n: m.lengthSq() > 1e-9 ? m.normalize() : n, L };
}
/* triangles trop grands découpés (une plaque de deux triangles ne peut pas se courber) */
function subdiviser(G0, M, lim) {
  let G = G0.index ? G0.toNonIndexed() : G0.clone(); G.morphAttributes = {}; const e = new THREE.Vector3().setFromMatrixScale(M).x || 1, noms = Object.keys(G.attributes); if (G.groups && G.groups.length > 1) return G0.clone();
  for (let it = 0; it < 5; it++) { const P = G.attributes.position, n = P.count / 3, out = {}; for (const k of noms) out[k] = []; let fait = false; const a = V(), b = V(), c = V(); if (n > 24000) break;
    for (let t = 0; t < n; t++) { const I = [t * 3, t * 3 + 1, t * 3 + 2]; a.fromBufferAttribute(P, I[0]); b.fromBufferAttribute(P, I[1]); c.fromBufferAttribute(P, I[2]); const L = [a.distanceTo(b) * e, b.distanceTo(c) * e, c.distanceTo(a) * e], m = Math.max(...L), k = L.indexOf(m);
      const met = (A) => { for (const q of noms) { const at = G.attributes[q]; for (const [i, j] of A) for (let s = 0; s < at.itemSize; s++) out[q].push(j === undefined ? at.getComponent(i, s) : (at.getComponent(i, s) + at.getComponent(j, s)) / 2); } };
      if (m <= lim) { met([[I[0]], [I[1]], [I[2]]]); continue; } fait = true; const p = I[k], q = I[(k + 1) % 3], r = I[(k + 2) % 3]; met([[p], [p, q], [r]]); met([[p, q], [q], [r]]); }
    if (!fait) break; const N = new THREE.BufferGeometry(); for (const q of noms) N.setAttribute(q, new THREE.Float32BufferAttribute(out[q], G.attributes[q].itemSize)); G = N; }
  return G;
}
/* l'objet souple (électrode, pansement) épouse la surface : chaque sommet est ramené à son épaisseur au-dessus de la peau */
export function epouser(api, g, p, n, o = {}) {
  const L = nuage(api, p, 0.17, o).filter((x) => x.n.dot(n) > -0.15 && Math.abs(x.p.clone().sub(p).dot(n)) < 0.09); if (L.length < 12) return false; g.updateMatrixWorld(true); const v = V(), d = V();
  let bas = 9; const pts = []; g.traverse((m) => { if (!m.isMesh || !m.visible) return; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const h = v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).sub(p).dot(n); bas = Math.min(bas, h); pts.push(h); } }); if (pts.length > 40000) return false;
  const memo = new Map();
  g.traverse((m) => { if (!m.isMesh || !m.visible || (o.seul && !o.seul.test(m.name))) return; const G = subdiviser(m.geometry, m.matrixWorld, 0.009), P = G.attributes.position, inv = m.matrixWorld.clone().invert(), np = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); d.copy(v).sub(p); const h = d.dot(n); d.addScaledVector(n, -h); const k = `${Math.round(d.x * 700)},${Math.round(d.y * 700)},${Math.round(d.z * 700)}`; let H = memo.get(k); if (H === undefined) { for (const r of [0.02, 0.035, 0.06]) { H = hauteur(L, p, n, d, r); if (H) break; } H = H ? H.h : 0; memo.set(k, H); }
      v.copy(p).add(d).addScaledVector(n, H + (h - bas) + (o.ecart ?? 0.0028)).applyMatrix4(inv); np[i * 3] = v.x; np[i * 3 + 1] = v.y; np[i * 3 + 2] = v.z; }
    G.setAttribute('position', new THREE.BufferAttribute(np, 3)); G.computeVertexNormals(); G.computeBoundingSphere(); m.geometry = G; });
  return true;
}
/* repère { p, n, up } gardé dans l'os */
export function fixer(os, S) { os.updateWorldMatrix(true, false); const i = os.matrixWorld.clone().invert(); return { os, p: S.p.clone().applyMatrix4(i), n: S.n.clone().transformDirection(i), up: S.up.clone().transformDirection(i) }; }
export function lire(f) { f.os.updateWorldMatrix(true, false); const M = f.os.matrixWorld; return { p: f.p.clone().applyMatrix4(M), n: f.n.clone().transformDirection(M), up: f.up.clone().transformDirection(M) }; }
/* point du tronc : ellipse tant que le patient bouge, puis surface réelle gardée dans l'os */
export function tronc(b, api, cle, S0, os, prete) { const R = api._rayAB = api._rayAB || {}, k = 'T:' + cle; if (R[k]) { const s = lire(R[k]); return { c: s.p, n: s.n }; } if (!prete) return S0; const S = surface(api, S0.c, S0.n, { arriere: 0.17, avant: 0.06, lisse: 0.045, os: /Spine|Hips|Shoulder|UpLeg/ }); if (!S) return S0; R[k] = fixer(b.rig.bones[os], { p: S.p, n: S.n, up: b.up }); return { c: S.p, n: S.n }; }
/* contour du tronc à une hauteur donnée (repère du modèle) : enveloppe des points visibles, bras exclus */
export function contour(api, y, marge = 0.004, N = 72) {
  const c = api.root.localToWorld(V(0, y, (api.D.zf(y) + api.D.zb(y)) / 2)), L = nuage(api, c, 0.45, { os: /Spine|Hips|UpLeg/ }).map((x) => api.root.worldToLocal(x.p.clone())).filter((p) => Math.abs(p.y - y) < 0.014).map((p) => [p.x, p.z]); if (L.length < 8) return null;
  L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = []; for (const p of L) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } const m = h.length + 1; for (let i = L.length - 2; i >= 0; i--) { const p = L[i]; while (h.length >= m && cr(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop();
  const cx = h.reduce((s, p) => s + p[0], 0) / h.length, cz = h.reduce((s, p) => s + p[1], 0) / h.length, R = [];
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a); let r = 0; for (let k = 0; k < h.length; k++) { const A = [h[k][0] - cx, h[k][1] - cz], B = [h[(k + 1) % h.length][0] - cx, h[(k + 1) % h.length][1] - cz], ex = B[0] - A[0], ez = B[1] - A[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const s = (A[0] * ez - A[1] * ex) / den, u = (A[0] * dz - A[1] * dx) / den; if (s > 0 && u >= -1e-6 && u <= 1 + 1e-6) r = Math.max(r, s); } R.push(r); }
  return R.map((_, i) => { const a = i / N * Math.PI * 2, r = (R[i] * 2 + R[(i + 1) % N] + R[(i + N - 1) % N]) / 4 + marge; return V(cx + r * Math.sin(a), y, cz + r * Math.cos(a)); });
}
/* ruban plat (mètre ruban) suivant un contour fermé */
export function ruban(pts, h, mat) { const n = pts.length, p = [], ix = [], uv = []; for (let i = 0; i <= n; i++) { const q = pts[i % n]; p.push(q.x, q.y + h / 2, q.z, q.x, q.y - h / 2, q.z); uv.push(i / n, 1, i / n, 0); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
export const texMetre = () => { const c = document.createElement('canvas'); c.width = 2048; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f6d84e'; g.fillRect(0, 0, 2048, 64); g.fillStyle = '#23221c'; for (let i = 0; i < 96; i++) { const x = i * 2048 / 96; g.fillRect(x, 0, 2, i % 5 ? 14 : 26); if (i % 5 === 0) { g.font = '600 24px ui-monospace,monospace'; g.fillText(String(i), x + 4, 54); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
