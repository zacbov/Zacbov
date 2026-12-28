/* Vêtements retaillés sur le corps (patientes Amanda et Crowd84) : les t-shirts d'origine étaient déchirés aux manches, au col et à l'ourlet,
   et le jean s'ouvrait sur le côté. Le t-shirt est refait à partir de la peau (mêmes os, mêmes poids : il ne peut plus être percé) :
   - tronc : enveloppe convexe par tranche (le tissu enjambe les creux), qui tombe depuis la poitrine et passe par-dessus le pantalon ;
   - manches : enveloppe de la manche autour du bras, un peu évasée ;
   - bords (col, manches, ourlet) coupés exactement, avec une bande de finition.
   Le pantalon garde son maillage ; une doublure de même couleur, tirée de la peau, ferme les fentes.
   retailler(THREE, racine) remplace les géométries sur place : le reste du code (tenues, manches relevées, jeux) ne change pas. */
export function retailler(THREE, racine) {
  const trouve = (n) => { const o = racine.getObjectByName(n); let m = null; if (o) o.traverse((c) => { if (!m && c.isSkinnedMesh) m = c; }); return m; };
  if (!racine.getObjectByName('SoutienGorge')) return homme(THREE, racine, trouve);
  const corps = trouve('Body'), haut = trouve('Shirt'), bas = trouve('Pants'); if (!corps || !haut || haut.userData.retaille) return false;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lisse = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const nomOs = (b) => b.name.replace(/^mixamorig[_:]?/, ''), os = {}; corps.skeleton.bones.forEach((b, i) => { os[nomOs(b)] = i; });
  const pos = (n) => V().setFromMatrixPosition(corps.bindMatrixInverse.clone().multiply(corps.skeleton.boneInverses[os[n]].clone().invert()));
  for (const n of ['LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm', 'Hips', 'Neck', 'LeftLeg', 'RightLeg', 'LeftFoot']) if (os[n] === undefined) return false;
  const Hs = pos('Hips'), Nk = pos('Neck'), bras = ['Left', 'Right'].map((s) => { const S = pos(s + 'Arm'), E = pos(s + 'ForeArm'), d = E.clone().sub(S), L = d.length(); return { S, d: d.normalize(), L, ids: new Set(Object.keys(os).filter((n) => n === s + 'Arm' || n === s + 'ForeArm' || n.startsWith(s + 'Hand')).map((n) => os[n])) }; });
  /* ---- peau soudée par position (les coutures d'UV dédoublent les sommets) ---- */
  /* le haut des épaules et des clavicules appartient au maillage de la tête : corps et tête sont réunis (repère et os du corps) */
  const tete = trouve('Tete'), v5 = !tete, peaux = v5 ? [haut] : [corps, tete], PA = [], IA = [], WA = [], idx = [];
  for (const m of peaux) { const g = m.geometry, Q = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, T0 = corps.bindMatrixInverse.clone().multiply(m.bindMatrix), v = V(), b0 = PA.length / 3, im = m.skeleton.bones.map((b) => corps.skeleton.bones.indexOf(b));
    for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(T0); PA.push(v.x, v.y, v.z); for (let k = 0; k < 4; k++) { const b = im[I.getComponent(i, k)]; IA.push(Math.max(0, b)); WA.push(b < 0 ? 0 : W.getComponent(i, k)); } }
    for (const q of g.index.array) idx.push(q + b0); }
  const P = new THREE.BufferAttribute(new Float32Array(PA), 3), SI = new THREE.BufferAttribute(new Uint16Array(IA), 4), SW = new THREE.BufferAttribute(new Float32Array(WA), 4);
  const cle = new Map(), id = new Int32Array(P.count), X = [], rep = [];
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 5000)},${Math.round(P.getY(i) * 5000)},${Math.round(P.getZ(i) * 5000)}`; let j = cle.get(k); if (j === undefined) { j = rep.length; cle.set(k, j); rep.push(i); X.push(P.getX(i), P.getY(i), P.getZ(i)); } id[i] = j; }
  const n = rep.length, tri = []; {   // bords encore ouverts (coutures dont les deux lèvres diffèrent d'une fraction de millimètre) : soudés à 3,5 mm
    const c = new Map(); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[idx[t + e]], b = id[idx[t + (e + 1) % 3]], k = a < b ? a * n + b : b * n + a; c.set(k, (c.get(k) || 0) + 1); }
    const B = new Set(); for (const [k, q] of c) if (q === 1) { B.add(Math.floor(k / n)); B.add(k % n); }
    for (let j = 0; j < n; j++) if (Math.abs(X[j * 3]) < 0.42 && X[j * 3 + 1] > Hs.y - 0.16 && X[j * 3 + 1] < Nk.y + 0.02) B.add(j);   // et, sous le t-shirt, les triangles en aiguille sont écrasés (ils se retournaient en fines lignes sombres)
    const h = 0.0035, gr = new Map(), ck = (x, y, z) => x + ',' + y + ',' + z, vers = new Int32Array(n).map((_, i) => i);
    for (const j of B) { const x = Math.floor(X[j * 3] / h), y = Math.floor(X[j * 3 + 1] / h), z = Math.floor(X[j * 3 + 2] / h); let m = -1, md = h * h; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) for (let l = -1; l < 2; l++) for (const q of gr.get(ck(x + i, y + k, z + l)) || []) { const d = (X[q * 3] - X[j * 3]) ** 2 + (X[q * 3 + 1] - X[j * 3 + 1]) ** 2 + (X[q * 3 + 2] - X[j * 3 + 2]) ** 2; if (d < md) { md = d; m = q; } }
      if (m >= 0) vers[j] = m; else { const k = ck(x, y, z); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(j); } }
    for (let t = 0; t < idx.length; t += 3) { const a = vers[id[idx[t]]], b = vers[id[idx[t + 1]]], d = vers[id[idx[t + 2]]]; if (a !== b && b !== d && a !== d) tri.push(a, b, d); } }
  const normales = (pp, tt) => { const N = new Float32Array(pp.length); for (let t = 0; t < tt.length; t += 3) { const a = tt[t] * 3, b = tt[t + 1] * 3, c = tt[t + 2] * 3, ux = pp[b] - pp[a], uy = pp[b + 1] - pp[a + 1], uz = pp[b + 2] - pp[a + 2], vx = pp[c] - pp[a], vy = pp[c + 1] - pp[a + 1], vz = pp[c + 2] - pp[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { N[q] += x; N[q + 1] += y; N[q + 2] += z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; };
  const N0 = normales(X, tri), poids = (j, S) => { let w = 0; for (let k = 0; k < 4; k++) if (S.has(SI.getComponent(rep[j], k))) w += SW.getComponent(rep[j], k); return w; };
  const wB = bras.map((b) => { const w = new Float32Array(n); for (let j = 0; j < n; j++) w[j] = poids(j, b.ids); return w; });
  const tBras = (b, x, y, z) => ((x - b.S.x) * b.d.x + (y - b.S.y) * b.d.y + (z - b.S.z) * b.d.z) / b.L;
  /* ---- lignes de coupe ---- */
  const yOurlet = Hs.y - (v5 ? 0 : 0.09), tManche = 0.6; const yCou = Nk.y + 0.03;
  /* encolure : ellipse autour du cou, plus ouverte devant */
  let cl = 0, ca = 9, cb = -9; for (let j = 0; j < n; j++) if (Math.abs(X[j * 3 + 1] - yCou) < 0.008 && Math.abs(X[j * 3]) < 0.1) { cl = Math.max(cl, Math.abs(X[j * 3])); ca = Math.min(ca, X[j * 3 + 2]); cb = Math.max(cb, X[j * 3 + 2]); }
  const zc = (ca + cb) / 2, rz = (cb - ca) / 2, col = (x, y, z) => { if (y < yCou - 0.24) return 1; if (y > yCou + 0.02 || (y > yCou - 0.03 && z > zc + rz * 0.6)) return -1; const dz = z - zc, ax = cl + 0.022, az = rz + (dz > 0 ? 0.034 : 0.012), q = Math.hypot(x / ax, dz / az); return (q - 1) * Math.min(ax, az); };
  const coupes = [(x, y) => y - yOurlet, col, (x, y, z) => (tManche - tBras(bras[0], x, y, z)) * bras[0].L, (x, y, z) => (tManche - tBras(bras[1], x, y, z)) * bras[1].L];
  if (v5) for (let k = 0; k < 4; k++) coupes[k] = () => 1;   // v5 : son haut a des bords propres, on ne refait que le tombé (il moulait le ventre et le nombril)
  const bande = [0.02, 0.016, 0.018, 0.018], marge = 0.05, garde = new Uint8Array(n);
  for (let j = 0; j < n; j++) { const x = X[j * 3], y = X[j * 3 + 1], z = X[j * 3 + 2]; garde[j] = coupes.every((f, k) => f(x, y, z) > (k ? -marge : -0.022)) ? 1 : 0; }
  /* ---- enveloppe du tronc : rayon par hauteur et par angle ---- */
  const enveloppe = (pts, NA, cx, cz) => {             // enveloppe convexe 2D → rayon par angle
    const p = pts.map(([x, z]) => [x - cx, z - cz]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return null; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = [];
    for (const q of p) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } const m = h.length + 1; for (let i = p.length - 2; i >= 0; i--) { const q = p[i]; while (h.length >= m && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop();
    const R = new Float32Array(NA); for (let k = 0; k < NA; k++) { const a = k / NA * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a); let r = 0; for (let i = 0; i < h.length; i++) { const A = h[i], B = h[(i + 1) % h.length], ex = B[0] - A[0], ez = B[1] - A[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue; const s = (A[0] * ez - A[1] * ex) / den, u = (A[0] * dz - A[1] * dx) / den; if (s > 0 && u >= -1e-6 && u <= 1 + 1e-6) r = Math.max(r, s); } R[k] = r; } return R; };
  const NA = 96, dy = 0.01, yA = bras[0].S.y - 0.075, y0 = yOurlet - marge, NY = Math.ceil((yA - y0) / dy) + 1, tr = Array.from({ length: NY }, () => []); let sz = 0, sn = 0;
  const range = (x, y, z) => { const k = Math.round((y - y0) / dy); for (const q of [k - 1, k, k + 1]) if (q >= 0 && q < NY) tr[q].push([x, z]); };
  for (let j = 0; j < n; j++) { const y = X[j * 3 + 1]; if (y < y0 - dy || y > yA + dy || wB[0][j] + wB[1][j] > 0.5) continue; range(X[j * 3], y, X[j * 3 + 2]); sz += X[j * 3 + 2]; sn++; }
  const cz = sz / sn, cx = 0;
  if (bas) { const Q = bas.geometry.attributes.position, m = corps.bindMatrixInverse.clone().multiply(bas.bindMatrix), v = V(); for (let i = 0; i < Q.count; i++) { v.fromBufferAttribute(Q, i).applyMatrix4(m); if (v.y > y0) range(v.x * 1.02, v.y, cz + (v.z - cz) * 1.03); } }
  let R = tr.map((p) => enveloppe(p, NA, cx, cz)); for (let k = 0; k < NY; k++) if (!R[k]) R[k] = (R[k - 1] || R.find(Boolean)).slice();
  for (let k = NY - 2; k >= 0; k--) for (let a = 0; a < NA; a++) R[k][a] = Math.max(R[k][a], R[k + 1][a] - (Math.sin(a / NA * Math.PI * 2) > 0 ? 0.3 : 0.42) * dy);   // tombé : le tissu ne rentre que doucement sous la poitrine
  const flou = (R, ly, la) => { for (let it = 0; it < 3; it++) { const Q = R.map((r) => r.slice()); for (let k = 0; k < R.length; k++) for (let a = 0; a < NA; a++) { let s = 0, w = 0; for (let i = -ly; i <= ly; i++) for (let b = -la; b <= la; b++) { const r = Q[clamp(k + i, 0, R.length - 1)][(a + b + NA) % NA]; s += r; w++; } R[k][a] = s / w; } } return R; };
  const brut = R.map((r) => r.slice()); R = flou(R, 2, 2); for (let k = 0; k < NY; k++) for (let a = 0; a < NA; a++) R[k][a] = Math.max(R[k][a], brut[k][a] - 0.004);
  const lire = (R, k, a) => { k = clamp(k, 0, R.length - 1.001); a = (a / (Math.PI * 2) * NA + NA * 4) % NA; const k0 = Math.floor(k), a0 = Math.floor(a), f = k - k0, g = a - a0, a1 = (a0 + 1) % NA; return (R[k0][a0] * (1 - g) + R[k0][a1] * g) * (1 - f) + (R[k0 + 1][a0] * (1 - g) + R[k0 + 1][a1] * g) * f; };
  const pli = (a, y) => { const b = 1 - lisse(yOurlet + 0.02, yA - 0.05, y); return b * (0.0032 * Math.sin(a * 7 + y * 9 + 1.3 * Math.sin(a * 2)) + 0.0018 * Math.sin(a * 13 - y * 17)); };   // plis verticaux discrets, plus marqués vers l'ourlet
  /* ---- enveloppe des manches ---- */
  const man = bras.map((b, s) => { const u = V(0, 1, 0).addScaledVector(b.d, -b.d.y).normalize(), w = b.d.clone().cross(u), NT = 24, S = Array.from({ length: NT }, () => []);
    for (let j = 0; j < n; j++) { if (wB[s][j] < 0.45) continue; const q = V(X[j * 3], X[j * 3 + 1], X[j * 3 + 2]).sub(b.S), t = q.dot(b.d) / b.L; if (t < 0.12 || t > 0.8) continue; const k = Math.round(t / 0.8 * (NT - 1)); for (const z of [k - 1, k, k + 1]) if (z >= 0 && z < NT) S[z].push([q.dot(u), q.dot(w)]); }
    const Rm = S.map((p) => enveloppe(p, NA, 0, 0)), pr = Rm.find(Boolean); for (let k = 0; k < NT; k++) if (!Rm[k]) Rm[k] = (Rm[k - 1] || pr).slice(); return { ...b, u, w, NT, R: flou(Rm, 1, 2) }; });
  /* ---- pose du tissu : voisins, puis relâchement avec les enveloppes comme butées ---- */
  const T = []; for (let t = 0; t < tri.length; t += 3) if (garde[tri[t]] && garde[tri[t + 1]] && garde[tri[t + 2]]) T.push(tri[t], tri[t + 1], tri[t + 2]);
  const vois = Array.from({ length: n }, () => null), util = []; for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3]; if (!vois[a]) { vois[a] = new Set(); util.push(a); } if (!vois[b]) { vois[b] = new Set(); util.push(b); } vois[a].add(b); vois[b].add(a); }
  const cnt = new Map(); for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = T[t + e], b = T[t + (e + 1) % 3], k = a < b ? a * n + b : b * n + a; cnt.set(k, (cnt.get(k) || 0) + 1); }
  const bord = new Uint8Array(n); for (const [k, c] of cnt) if (c === 1) { bord[Math.floor(k / n)] = 1; bord[k % n] = 1; }
  const Y = Float32Array.from(X), dec = v5 ? 0 : 0.006; for (const j of util) for (let c = 0; c < 3; c++) Y[j * 3 + c] += N0[j * 3 + c] * dec;
  const butee = (j) => { const o = j * 3, y = Y[o + 1], wb = wB[0][j] + wB[1][j], tronc = (1 - lisse(0.15, 0.5, wb)) * (1 - lisse(yA - 0.09, yA, y));
    { const d = (Y[o] - X[o]) * N0[o] + (Y[o + 1] - X[o + 1]) * N0[o + 1] + (Y[o + 2] - X[o + 2]) * N0[o + 2]; if (d < dec && tronc < 1) { const q = (dec - d) * (1 - tronc); Y[o] += N0[o] * q; Y[o + 1] += N0[o + 1] * q; Y[o + 2] += N0[o + 2] * q; } }
    if (tronc > 0) { const dx = Y[o] - cx, dz = Y[o + 2] - cz, r = Math.hypot(dx, dz) || 1e-6, a = Math.atan2(dz, dx), Rr = lire(R, (y - y0) / dy, a) + (v5 ? 0.002 : 0.007) + 0.006 * (1 - lisse(yOurlet, yA, y)) + pli(a, y), k = 1 + (Rr / r - 1) * tronc; Y[o] = cx + dx * k; Y[o + 2] = cz + dz * k; }
    man.forEach((b, s) => { const m = lisse(0.5, 0.85, wB[s][j]); if (m <= 0) return; const q = V(Y[o], Y[o + 1], Y[o + 2]).sub(b.S), t = q.dot(b.d) / b.L, g = m * lisse(0.12, 0.3, t); if (g <= 0) return; const pu = q.dot(b.u), pw = q.dot(b.w), r = Math.hypot(pu, pw) || 1e-6, Rr = lire(b.R, t / 0.8 * (b.NT - 1), Math.atan2(pw, pu)) + (v5 ? 0 : 0.006) + (v5 ? 0.004 : 0.014) * lisse(0.2, tManche, t), k = (Rr / r - 1) * g;
      Y[o] += (b.u.x * pu + b.w.x * pw) * k; Y[o + 1] += (b.u.y * pu + b.w.y * pw) * k; Y[o + 2] += (b.u.z * pu + b.w.z * pw) * k; }); };
  const libre = new Float32Array(n); for (const j of util) { const y = X[j * 3 + 1], wb = wB[0][j] + wB[1][j]; let g = (1 - lisse(0.15, 0.5, wb)) * (1 - lisse(yA - 0.09, yA, y)); man.forEach((b, s) => { g = Math.max(g, lisse(0.5, 0.85, wB[s][j]) * lisse(0.12, 0.3, tBras(b, X[j * 3], y, X[j * 3 + 2]))); }); libre[j] = 0.6 * Math.max(g, 0.12); }   // le tissu glisse sur le tronc et les manches ; aux épaules il reste posé
  for (const j of util) butee(j);
  for (let it = 0; it < 45; it++) { const Q = Y.slice(); for (const j of util) { if (bord[j]) continue; let x = 0, y = 0, z = 0; for (const q of vois[j]) { x += Q[q * 3]; y += Q[q * 3 + 1]; z += Q[q * 3 + 2]; } const c = vois[j].size, o = j * 3; Y[o] += (x / c - Y[o]) * libre[j]; Y[o + 1] += (y / c - Y[o + 1]) * libre[j]; Y[o + 2] += (z / c - Y[o + 2]) * libre[j]; butee(j); } }
  /* ---- découpe exacte + bande de finition : chaque triangle est coupé le long des lignes f = 0 et f = largeur de bande ---- */
  { const M = normales(Y, T); for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [T[t] * 3, T[t + 1] * 3, T[t + 2] * 3], ux = Y[b] - Y[a], uy = Y[b + 1] - Y[a + 1], uz = Y[b + 2] - Y[a + 2], vx = Y[c] - Y[a], vy = Y[c + 1] - Y[a + 1], vz = Y[c + 2] - Y[a + 2];
      const d = (uy * vz - uz * vy) * (M[a] + M[b] + M[c]) + (uz * vx - ux * vz) * (M[a + 1] + M[b + 1] + M[c + 1]) + (ux * vy - uy * vx) * (M[a + 2] + M[b + 2] + M[c + 2]); if (d < 0) { const q = T[t + 1]; T[t + 1] = T[t + 2]; T[t + 2] = q; } } }   // petits plis repliés (nombril) : remis à l'endroit
  const NY2 = normales(Y, T), sortie = { p: [], n: [], uv: [], c: [], si: [], sw: [], ix: [] }, memo = new Map();
  const infl = (l) => { const m = new Map(); for (const [j, w] of l) for (let k = 0; k < 4; k++) { const q = SW.getComponent(rep[j], k) * w; if (q > 0) { const b = SI.getComponent(rep[j], k); m.set(b, (m.get(b) || 0) + q); } } const a = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = a.reduce((x, y) => x + y[1], 0) || 1; while (a.length < 4) a.push([0, 0]); return a.map(([b, w]) => [b, w / s]); };
  const sommet = (v, b) => {                            // v = combinaison de sommets soudés [[j, poids]…] ; b = dans la bande
    const k = v.map(([j, w]) => j + ':' + w.toFixed(4)).sort().join() + (b ? 'b' : ''); let i = memo.get(k); if (i !== undefined) return i; i = sortie.p.length / 3; memo.set(k, i);
    const p = [0, 0, 0], nn = [0, 0, 0]; for (const [j, w] of v) for (let c = 0; c < 3; c++) { p[c] += Y[j * 3 + c] * w; nn[c] += NY2[j * 3 + c] * w; } const l = Math.hypot(...nn) || 1; for (let c = 0; c < 3; c++) { nn[c] /= l;  }
    sortie.p.push(...p); sortie.n.push(...nn); const wb = v.reduce((s, [j, w]) => s + (wB[0][j] + wB[1][j]) * w, 0); if (wb > 0.5) { const m = man[p[0] * man[0].S.x > 0 ? 0 : 1], q = V(...p).sub(m.S); sortie.uv.push(q.dot(m.w) / 0.12, q.dot(m.d) / 0.12); } else sortie.uv.push(p[0] / 0.12, p[1] / 0.12); const g = b ? 0.86 : 1; sortie.c.push(g, g, g); for (const [o, w] of infl(v)) { sortie.si.push(o); sortie.sw.push(w); } return i; };
  const mel = (A, B, t) => { const m = new Map(); for (const [j, w] of A) m.set(j, (m.get(j) || 0) + w * (1 - t)); for (const [j, w] of B) m.set(j, (m.get(j) || 0) + w * t); return [...m]; };
  const F = coupes.map((f) => { const v = new Float32Array(n); for (const j of util) v[j] = f(Y[j * 3], Y[j * 3 + 1], Y[j * 3 + 2]); return v; }), val = (v, k) => v.reduce((s, [j, w]) => s + F[k][j] * w, 0);
  for (const j of util) { const o = j * 3, e = 0.002, f0 = F[1][j]; if (Math.abs(f0) > 0.06) continue; const gx = (col(Y[o] + e, Y[o + 1], Y[o + 2]) - f0) / e, gz = (col(Y[o], Y[o + 1], Y[o + 2] + e) - f0) / e, q = gx * NY2[o] + gz * NY2[o + 2]; F[1][j] = f0 / Math.max(0.3, Math.sqrt(Math.max(0, gx * gx + gz * gz - q * q))); }   // bande du col : largeur mesurée sur le tissu, pas en projection
  for (let it = 0; it < 10; it++) { const Q = F[1].slice(); for (const j of util) { if (bord[j] || Math.abs(Q[j]) > 0.05) continue; let s = 0; for (const q of vois[j]) s += clamp(Q[q], -0.06, 0.06); F[1][j] += (s / vois[j].size - Q[j]) * 0.5; } }   // ligne du col lissée (clavicules)
  const partage = (poly, k, s) => { const A = [], B = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = val(p, k) - s, b = val(q, k) - s; (a >= 0 ? A : B).push(p); if ((a >= 0) !== (b >= 0)) { const m = mel(p, q, a / (a - b)); A.push(m); B.push(m); } } return [A, B]; };
  const emet = (poly, b) => { if (poly.length < 3) return; const i = poly.map((v) => sommet(v, b)); for (let k = 1; k < i.length - 1; k++) if (i[0] !== i[k] && i[k] !== i[k + 1] && i[0] !== i[k + 1]) sortie.ix.push(i[0], i[k], i[k + 1]); };
  for (let t = 0; t < T.length; t += 3) { let poly = [[[T[t], 1]], [[T[t + 1], 1]], [[T[t + 2], 1]]]; for (let k = 0; k < 4 && poly.length > 2; k++) poly = partage(poly, k, 0)[0]; for (let k = 0; k < 4 && poly.length > 2; k++) { const [A, B] = partage(poly, k, bande[k]); emet(B, true); poly = A; } emet(poly, false); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sortie.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(sortie.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(sortie.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(sortie.c, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(sortie.si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sortie.sw, 4)); g.setIndex(sortie.ix);
  /* ---- matière : jersey, couleur moyenne du tissu d'origine ---- */
  const moyenne = (m) => { let c = [m.color.r, m.color.g, m.color.b].map((x) => Math.pow(x, 1 / 2.2)); try { const im = m.map && m.map.image; if (im) { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const q = cv.getContext('2d'); q.drawImage(im, 0, 0, 16, 16); const d = q.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 255 / 256; c = c.map((x, k) => x * s[k]); } } catch (e) { /* texture illisible */ } return c; };
  const mh = [].concat(haut.material)[0], c0 = moyenne(mh), cv = document.createElement('canvas'); cv.width = cv.height = 256; { const q = cv.getContext('2d'), im = q.createImageData(256, 256); let s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const f = 1 + (al() - 0.5) * 0.09, o = (y * 256 + x) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = clamp(c0[k] * f * 255, 0, 255); im.data[o + 3] = 255; } q.putImageData(im, 0, 0); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, envMapIntensity: mh.envMapIntensity }); mat.name = mh.name;
  haut.geometry = g; haut.material = mat; haut.position.copy(corps.position); haut.quaternion.copy(corps.quaternion); haut.scale.copy(corps.scale); haut.updateMatrix(); haut.updateMatrixWorld(true); haut.bind(corps.skeleton, corps.bindMatrix); haut.userData.retaille = true;
  /* ---- pantalon : doublure tirée de la peau, sous le jean, de sa couleur moyenne (un texel uni) ---- */
  if (!v5 && bas && bas.skeleton && bas.geometry.index) {
    const yh = Hs.y + 0.0, yb = pos('LeftFoot').y + 0.1, B = bas.geometry, nb = B.attributes.position.count, inv = bas.bindMatrix.clone().invert().multiply(corps.bindMatrix), rot = new THREE.Matrix3().getNormalMatrix(inv), im = corps.skeleton.bones.map((b) => bas.skeleton.bones.indexOf(b)), num = new Map(), p = [], nn = [], uv = [], si = [], sw = [], ix = [], v = V(); let ok = true;
    let uvM = [0.5, 0.5]; { const U = B.attributes.uv; if (U) { const q = Math.floor(nb / 2); uvM = [U.getX(q), U.getY(q)]; } }
    for (let t = 0; t < tri.length; t += 3) { const q = [tri[t], tri[t + 1], tri[t + 2]]; if (!q.every((j) => X[j * 3 + 1] > yb && X[j * 3 + 1] < yh && wB[0][j] + wB[1][j] < 0.1)) continue;
      for (const j of q) { if (!num.has(j)) { num.set(j, nb + num.size); v.set(X[j * 3] + N0[j * 3] * 0.0015, X[j * 3 + 1] + N0[j * 3 + 1] * 0.0015, X[j * 3 + 2] + N0[j * 3 + 2] * 0.0015).applyMatrix4(inv); p.push(v.x, v.y, v.z); v.set(N0[j * 3], N0[j * 3 + 1], N0[j * 3 + 2]).applyMatrix3(rot).normalize(); nn.push(v.x, v.y, v.z); uv.push(...uvM); for (let k = 0; k < 4; k++) { const w = SW.getComponent(rep[j], k), b = im[SI.getComponent(rep[j], k)]; if (w > 0 && b < 0) ok = false; si.push(Math.max(0, b)); sw.push(w); } } ix.push(num.get(j)); } }
    if (ok && ix.length) { const joint = (nom, L, t) => { const a = B.attributes[nom]; if (!a) return; const o = new Float32Array(a.count * t + L.length); for (let i = 0; i < a.count; i++) for (let k = 0; k < t; k++) o[i * t + k] = a.getComponent(i, k); o.set(L, a.count * t); return new THREE.BufferAttribute(nom === 'skinIndex' ? Uint16Array.from(o) : o, t); };
      const ng = new THREE.BufferGeometry(); for (const [nom, L, t] of [['position', p, 3], ['normal', nn, 3], ['uv', uv, 2], ['skinIndex', si, 4], ['skinWeight', sw, 4]]) { const a = joint(nom, L, t); if (a) ng.setAttribute(nom, a); } ng.setIndex([...B.index.array, ...ix]); bas.geometry = ng; }
  }
  return true;
}

/* Patient homme : (1) avant-bras coupé en dents de scie sous la manche du sweat → bord remonté et aligné dans la manche ;
   (2) ceinture du pantalon échancrée devant et derrière (on voyait le décor à travers) → doublure sombre tirée de la peau du bassin. */
function homme(THREE, racine, trouve) {
  const corps = trouve('Body'), pantalon = trouve('Pants'); if (!corps || !pantalon || corps.userData.retaille) return false; corps.userData.retaille = true;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), nomOs = (b) => b.name.replace(/^mixamorig[_:]?/, '');
  const pos = (m, n) => { const i = m.skeleton.bones.findIndex((b) => nomOs(b) === n); return i < 0 ? null : V().setFromMatrixPosition(m.bindMatrixInverse.clone().multiply(m.skeleton.boneInverses[i].clone().invert())); };
  for (const m of [corps, trouve('Poignet')]) { if (!m) continue; const g = m.geometry, P = g.attributes.position, idx = g.index.array, cle = (i) => `${Math.round(P.getX(i) * 4000)},${Math.round(P.getY(i) * 4000)},${Math.round(P.getZ(i) * 4000)}`, ar = new Map();
    for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], ka = cle(a), kb = cle(b), k = ka < kb ? ka + '|' + kb : kb + '|' + ka, o = ar.get(k); if (o) o.n++; else ar.set(k, { n: 1, a, b }); }
    const bords = new Set(); for (const o of ar.values()) if (o.n === 1) { bords.add(cle(o.a)); bords.add(cle(o.b)); }
    for (const s of ['Left', 'Right']) { const E = pos(m, s + 'ForeArm'), H = pos(m, s + 'Hand'); if (!E || !H) continue; const d = H.clone().sub(E), L = d.length(); d.normalize(); const v = V(), L1 = [];
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(E); const t = v.dot(d) / L; if (t < -0.2 || t > 0.75 || v.addScaledVector(d, -t * L).length() > 0.09 || !bords.has(cle(i))) continue; L1.push([i, t]); }
      if (L1.length < 6) continue; const tm = Math.min(...L1.map((x) => x[1])); if (m !== corps && tm > 0.6) continue;
      const cible = tm - 0.09; for (const [i, t] of L1) { if (t > tm + 0.25) continue; v.fromBufferAttribute(P, i).addScaledVector(d, (cible - t) * L); P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; } }
  const teinte = 0x2c2c2e, mat = new THREE.MeshStandardMaterial({ color: teinte, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6 }), doub = [];
  for (const nom of ['CorpsBas', 'CorpsTaille']) { const m = trouve(nom); if (!m) continue; const h = pos(m, 'Hips'), g0 = m.geometry, P = g0.attributes.position, idx = g0.index.array, ok = (i) => P.getY(i) > h.y - 0.13 && P.getY(i) < h.y + 0.015, keep = [];
    for (let t = 0; t < idx.length; t += 3) if (ok(idx[t]) && ok(idx[t + 1]) && ok(idx[t + 2])) keep.push(idx[t], idx[t + 1], idx[t + 2]); if (!keep.length) continue;
    const g = g0.clone(); g.morphAttributes = {}; g.setIndex(keep); { const Q = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < Q.count; i++) Q.setXYZ(i, Q.getX(i) - N.getX(i) * 0.014, Q.getY(i), Q.getZ(i) - N.getZ(i) * 0.014); }   /* rentrée de 14 mm : elle ne se voit que par les échancrures */ const q = new THREE.SkinnedMesh(g, mat); q.name = 'Ceinture_' + nom; q.frustumCulled = false; q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); m.parent.add(q); q.bind(m.skeleton, m.bindMatrix); doub.push(q); }
  { const m = trouve('CorpsBas'), h = m && pos(m, 'Hips'), kl = m && pos(m, 'LeftLeg'); if (h && kl) {   // ceinture nette par-dessus le bord dentelé du pantalon, quand le sweat est retiré (jeux de gestes)
    const g = m.geometry.clone(); g.morphAttributes = {}; const P = g.attributes.position, N = g.attributes.normal, idx = g.index.array, L = h.y - kl.y, y0 = kl.y + 0.72 * L, y1 = kl.y + 0.895 * L, ok = (i) => P.getY(i) > y0 && P.getY(i) < y1, keep = [];
    for (let t = 0; t < idx.length; t += 3) if (ok(idx[t]) || ok(idx[t + 1]) || ok(idx[t + 2])) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    g.setIndex(keep); for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * 0.009, Math.min(y1, Math.max(y0, P.getY(i))) , P.getZ(i) + N.getZ(i) * 0.009);
    const mt = mat.clone(); mt.color.set(0x2a2a2c); mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -8; const q = new THREE.SkinnedMesh(g, mt); q.name = 'Taille_CorpsBas'; q.visible = false; q.frustumCulled = false; q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); m.parent.add(q); q.bind(m.skeleton, m.bindMatrix); } }
  return true;
}
