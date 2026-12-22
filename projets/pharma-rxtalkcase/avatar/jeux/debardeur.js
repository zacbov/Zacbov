/* Débardeur du patient homme, tiré de sa propre peau (CorpsHaut + CorpsTaille) :
   le maillot d'origine (« Maillot ») avait des bords déchiquetés, laissait voir un trou dans la nuque (la peau dessous était retirée)
   et la peau le perçait aux épaules. Ici la peau du buste reste entière dessous ; le débardeur en est une copie
   décollée de 4 mm, coupée en bords nets (encolure dégagée devant, plus haute derrière ; emmanchures),
   portée par les mêmes os avec les mêmes poids : il suit chaque mouvement sans que la peau le traverse. */
export function debardeur(THREE, sources, o = {}) {   // o.masques : autres peaux (tête et cou du scan) dont les triangles couverts par le débardeur sont retirés tant qu'il est porté
  const ecart = o.ecart ?? 0.004;
  const mat = new THREE.MeshStandardMaterial({ color: o.couleur ?? 0x6f93bd, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
  const parts = [], cachees = []; let regle = null;
  for (const m of sources) {
    if (!m || !m.isSkinnedMesh || !m.geometry.attributes.skinIndex) continue;
    const sk = m.skeleton, os = (re) => { const i = sk.bones.findIndex((b) => re.test(b.name)); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m.bindMatrixInverse.clone().multiply(sk.boneInverses[i].clone().invert())); };
    const cou = os(/(^|[:_])Neck$/), bg = os(/(^|[:_])LeftArm$/), bd = os(/(^|[:_])RightArm$/); if (!cou || !bg || !bd) continue;
    const g0 = m.geometry, P = g0.attributes.position, N = g0.attributes.normal, idx = g0.index ? g0.index.array : [...Array(P.count).keys()];
    const ax = (Math.abs(bg.x - cou.x) + Math.abs(bd.x - cou.x)) / 2, ay = (bg.y + bd.y) / 2;   // épaules (articulation), repère de la peau en pose de liaison (T)
    const E = { cx: ax + 0.04, cy: ay + 0.01, rx: 0.07, ry: 0.15 };                             // emmanchure : ellipse dans le plan frontal
    const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const limCou = (x, z) => { const xr = x - cou.x, zr = z - cou.z, t = Math.max(0, 1 - (xr / 0.085) ** 2); return cou.y + 0.07 - 0.15 * Math.sqrt(t) * lisse(-0.03, 0.03, zr); };   // encolure dégagée devant ; derrière, le tissu monte jusqu'au bord de la peau du buste (qui sinon faisait un col rougeâtre)
    const v = new THREE.Vector3();
    const dedans = (i) => { v.fromBufferAttribute(P, i); const x = Math.abs(v.x - cou.x); if (v.y > limCou(v.x, v.z)) return false; if (x > ax + 0.012 && v.y > ay - 0.07) return false; return ((x - E.cx) / E.rx) ** 2 + ((v.y - E.cy) / E.ry) ** 2 > 1; };
    regle = regle || { cou, ax, ay, E, limCou, lisse };
    const ok = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) ok[i] = dedans(i) ? 1 : 0;
    { const M = 0.018, sous = new Uint8Array(P.count);   // peau bien couverte (à 18 mm des bords) : retirée tant que le débardeur est porté, sinon elle le perce aux épaules (bras abaissés)
      for (let i = 0; i < P.count; i++) { if (!ok[i]) continue; v.fromBufferAttribute(P, i); const x = Math.abs(v.x - cou.x);
        sous[i] = v.y < limCou(v.x, v.z) - M && !(x > ax - M && v.y > ay - 0.07 - M) && ((x - E.cx) / (E.rx + M)) ** 2 + ((v.y - E.cy) / (E.ry + M)) ** 2 > 1 ? 1 : 0; }
      if (g0.index) { const I = g0.index.array, reste = [], nu = []; 
        for (let t = 0; t < I.length; t += 3) { if (!(sous[I[t]] && sous[I[t + 1]] && sous[I[t + 2]])) reste.push(I[t], I[t + 1], I[t + 2]); }
        cachees.push({ m, i0: g0.index, i1: new THREE.BufferAttribute(I.constructor.from(reste), 1) }); } }
    const keep = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; if (ok[a] + ok[b] + ok[c] >= 1) keep.push(a, b, c); }
    if (!keep.length) continue;
    const g = g0.clone(); g.morphAttributes = {}; g.setIndex(keep); const pos = g.attributes.position;
    for (const i of new Set(keep)) { if (ok[i]) continue; v.fromBufferAttribute(pos, i);   // bords nets : sommets du dehors ramenés sur la ligne de coupe
      const lc = limCou(v.x, v.z); if (v.y > lc) v.y = lc;
      const s = Math.sign(v.x - cou.x) || 1, x = Math.abs(v.x - cou.x), dx = (x - E.cx) / E.rx, dy = (v.y - E.cy) / E.ry, r = Math.hypot(dx, dy);
      if (r < 1 && r > 1e-6) { const nx = N ? Math.abs(N.getX(i)) : 1, ny = N ? Math.abs(N.getY(i)) : 0;
        if (ny > nx && Math.abs(dy) < 1) v.x = cou.x + s * (E.cx - E.rx * Math.sqrt(1 - dy * dy));   // dessus de l'épaule : on glisse vers le cou, sur la peau
        else { v.x = cou.x + s * (E.cx + dx / r * E.rx); v.y = E.cy + dy / r * E.ry; } }
      else if (x > ax + 0.012 && v.y > ay - 0.07) v.x = cou.x + s * (ax + 0.012);
      pos.setXYZ(i, v.x, v.y, v.z); }
    if (N) for (const i of new Set(keep)) pos.setXYZ(i, pos.getX(i) + N.getX(i) * ecart, pos.getY(i) + N.getY(i) * ecart, pos.getZ(i) + N.getZ(i) * ecart);
    const d = new THREE.SkinnedMesh(g, mat); d.name = 'Debardeur_' + m.name; d.frustumCulled = false; d.castShadow = d.receiveShadow = true;
    d.position.copy(m.position); d.quaternion.copy(m.quaternion); d.scale.copy(m.scale); m.parent.add(d); d.bind(sk, m.bindMatrix); d.visible = false; parts.push(d);
  }
  /* la peau de la tête du scan descend sur le haut du buste et les épaules, plus en dehors que CorpsHaut : elle perçait le tissu (bords « déchiquetés ») */
  const masques = cachees; if (regle) for (const m of o.masques || []) { if (!m || !m.isSkinnedMesh || !m.geometry.index) continue;
    const { cou, E, limCou } = regle, g = m.geometry, P = g.attributes.position, I = g.index.array, v = new THREE.Vector3();
    const SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, buste = new Set(m.skeleton.bones.map((b, k) => (/(Spine\d*|Shoulder)$/.test(b.name) ? k : -1)).filter((k) => k >= 0));
    const couvert = (i) => { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; bi = SI.getComponent(i, k); } } if (!buste.has(bi)) return false;   // partie « buste » de la peau de la tête, sous le tissu
      v.fromBufferAttribute(P, i); const x = Math.abs(v.x - cou.x); return v.y < limCou(v.x, v.z) - 0.004 && ((x - E.cx) / E.rx) ** 2 + ((v.y - E.cy) / E.ry) ** 2 > 1; };
    const c = new Uint8Array(P.count); let n = 0; for (let i = 0; i < P.count; i++) if ((c[i] = couvert(i) ? 1 : 0)) n++; if (!n) continue;
    const reste = []; for (let t = 0; t < I.length; t += 3) if (!(c[I[t]] && c[I[t + 1]] && c[I[t + 2]])) reste.push(I[t], I[t + 1], I[t + 2]);
    masques.push({ m, i0: g.index, i1: new THREE.BufferAttribute(I.constructor.from(reste), 1) }); }
  parts.porter = (on) => { parts.forEach((d) => (d.visible = on)); for (const q of masques) q.m.geometry.setIndex(on ? q.i1 : q.i0); };
  return parts;
}

/* Nuque du patient homme : la peau de la tête du scan (« Body ») est fendue derrière le cou (fente de 1,5 à 2,5 cm, du haut du buste jusque sous les cheveux) ;
   on voyait le fond à travers. Les deux bords de la fente sont recousus par une bande de triangles portée par les mêmes os, teinte de la peau voisine. */
export function comblerNuque(THREE, m) {
  if (!m || !m.isSkinnedMesh || !m.geometry.index || m.userData.nuque) return null;
  const sk = m.skeleton, i0 = sk.bones.findIndex((b) => /(^|[:_])Neck$/.test(b.name)); if (i0 < 0) return null;
  const cou = new THREE.Vector3().setFromMatrixPosition(m.bindMatrixInverse.clone().multiply(sk.boneInverses[i0].clone().invert()));
  const g = m.geometry, P = g.attributes.position, I = g.index.array, cle = (i) => `${Math.round(P.getX(i) * 5000)},${Math.round(P.getY(i) * 5000)},${Math.round(P.getZ(i) * 5000)}`;
  const id = new Map(), rep = [], w = new Int32Array(P.count); for (let i = 0; i < P.count; i++) { const k = cle(i); if (!id.has(k)) { id.set(k, rep.length); rep.push(i); } w[i] = id.get(k); }
  const E = new Map(); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = w[I[t + k]], c = w[I[t + (k + 1) % 3]], e = a < c ? a * 1e7 + c : c * 1e7 + a; E.set(e, (E.get(e) || 0) + 1); }
  const zone = (r) => { const i = rep[r], x = P.getX(i) - cou.x, y = P.getY(i) - cou.y, z = P.getZ(i) - cou.z; return z < -0.015 && Math.abs(x) < 0.04 && y > -0.003 && y < 0.12; };
  const bord = new Set(); for (const [e, n] of E) { if (n !== 1) continue; const a = Math.floor(e / 1e7), c = e % 1e7; if (zone(a) && zone(c)) { bord.add(a); bord.add(c); } }
  if (bord.size < 6) return null;
  const V = [...bord].map((r) => rep[r]), xm = V.reduce((s, i) => s + P.getX(i), 0) / V.length;
  const G = V.filter((i) => P.getX(i) < xm).sort((a, b) => P.getY(b) - P.getY(a)), D = V.filter((i) => P.getX(i) >= xm).sort((a, b) => P.getY(b) - P.getY(a));
  if (G.length < 2 || D.length < 2) return null;
  const tri = []; let a = 0, b = 0; while (a < G.length - 1 || b < D.length - 1) { if (b >= D.length - 1 || (a < G.length - 1 && P.getY(G[a + 1]) >= P.getY(D[b + 1]))) { tri.push(G[a], G[a + 1], D[b]); a++; } else { tri.push(G[a], D[b + 1], D[b]); b++; } }
  const src = [...new Set(tri)], loc = new Map(src.map((i, k) => [i, k])), n = src.length;
  const ng = new THREE.BufferGeometry(), copie = (nom, d) => { const A = g.attributes[nom]; if (!A) return; const T = new A.array.constructor(n * d); src.forEach((i, k) => { for (let j = 0; j < d; j++) T[k * d + j] = A.array[i * A.itemSize + j]; }); ng.setAttribute(nom, new THREE.BufferAttribute(T, d, A.normalized)); };
  copie('position', 3); copie('normal', 3); copie('skinIndex', 4); copie('skinWeight', 4);
  if (g.attributes.uv) { const u = g.attributes.uv; let du = 0; for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = tri[t + k], b = tri[t + (k + 1) % 3]; du = Math.max(du, Math.hypot(u.getX(a) - u.getX(b), u.getY(a) - u.getY(b))); }
    if (du < 0.05) copie('uv', 2);   // les deux bords sont sur la même île de texture : la vraie peau de la nuque
    else { const mi = G[Math.floor(G.length / 2)], T = new Float32Array(n * 2); for (let k = 0; k < n; k++) { T[k * 2] = u.getX(mi); T[k * 2 + 1] = u.getY(mi); } ng.setAttribute('uv', new THREE.BufferAttribute(T, 2)); } }
  const idx = tri.map((i) => loc.get(i)); ng.setIndex(idx); ng.computeVertexNormals();
  { const nz = ng.attributes.normal; let s = 0; for (let k = 0; k < n; k++) s += nz.getZ(k); if (s > 0) { for (let t = 0; t < idx.length; t += 3) [idx[t + 1], idx[t + 2]] = [idx[t + 2], idx[t + 1]]; ng.setIndex(idx); ng.computeVertexNormals(); } }
  const mat = [].concat(m.material)[0].clone(); mat.side = THREE.DoubleSide;
  const p = new THREE.SkinnedMesh(ng, mat); p.name = 'Nuque'; p.frustumCulled = false; p.castShadow = p.receiveShadow = true;
  p.position.copy(m.position); p.quaternion.copy(m.quaternion); p.scale.copy(m.scale); m.parent.add(p); p.bind(sk, m.bindMatrix); m.userData.nuque = p;
  return p;
}

