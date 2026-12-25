// Allège les modèles extraits : soude, simplifie, marque les zones (1 = teinte de la carte, 2 = fenêtre, 3 = lampe).
// node alleger.mjs <dossier brut> <sortie.json>
import fs from "fs";
import { MeshoptSimplifier as S } from "meshoptimizer";
await S.ready;
const [, , IN, OUT] = process.argv, lire = (n) => JSON.parse(fs.readFileSync(`${IN}/${n}.json`));
const proche = (a, b, e = 0.05) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e && Math.abs(a[2] - b[2]) < e;
const verre = (c) => c[2] > 0.3 && c[2] > c[0] * 1.25;
// par modèle : liste des objets gardés, réduction visée, masque
const R = {
  hopital: { garde: { object_2: 0.35, object_3: 0.3, object_5: 0.35 }, m: (n) => (n == "object_4" ? 2 : n == "object_3" ? 1 : 0) },
  pharmacie: { garde: { object_0_rest: 0.2, object_1: 0.6, object_2: 0.6, ground: 0.5 }, m: (n) => (n == "object_1" ? 1 : n == "object_2" ? 3 : 0) },
  maison: { garde: { object_11: 0.35, object_2: 0.4, object_3: 0.5, object_4: 0.5 }, m: (n) => (n == "object_2" || n == "object_4" ? 2 : n == "object_8" ? 1 : 0) },
  appart: { m: (n, c) => (verre(c) ? 2 : 0) },
  store: { m: (n, c) => (verre(c) ? 2 : c[2] > c[0] * 2 && c[2] > 0.12 ? 1 : 0) },
  store2: { m: (n, c) => (verre(c) ? 2 : proche(c, [0.32, 0.046, 0.032], 0.02) ? 1 : 0) },
  store3: { m: (n, c) => (verre(c) ? 2 : (c[0] > 0.4 && c[1] < 0.15) || (c[1] > c[0] * 1.8 && c[1] > 0.1) ? 1 : 0) },
};
const route = lire("route"), prend = (n) => route.find((m) => m.nom == n);
const L = {}; for (const k of ["hopital", "pharmacie", "maison", "appart", "store", "store2", "store3"]) L[k] = lire(k);
const teinte = (r) => (n, c) => (proche(c, r[0], 0.045) || proche(c, r[1], 0.045) ? 1 : verre(c) ? 2 : 0);
Object.assign(L, { voiture: [prend("car_sedan_01")], taxi: [prend("taxi_01")], abri: [prend("bus_shelter_01")], lampe: [prend("street_lamp_01")], feu: [prend("traffic_light_01")] });
R.voiture = { m: (n, c) => (c[2] > c[0] * 2.2 && c[2] > 0.1 ? (c[1] > 0.3 ? 2 : 1) : 0) };
R.taxi = { m: (n, c) => 0 }; R.abri = { m: () => 0 }; R.lampe = { m: (n, c) => (c[0] > 0.9 ? 3 : 0) };
R.feu = { m: (n, c) => 0 };
const out = {};
for (const k in L) {
  const P = [], C = [], I = []; let avant = 0;
  for (const m of L[k]) {
    const nt = m.p.length / 9; avant += nt;
    const cle = new Map(), pos = [], col = [], idx = [];
    for (let i = 0; i < nt * 3; i++) {
      const p = m.p.slice(i * 3, i * 3 + 3), c = m.c ? m.c.slice(i * m.ci, i * m.ci + 3) : m.col, z = R[k].m(m.nom, c);
      const K = p.map((v) => v.toFixed(3)).join() + "|" + c.map((v) => v.toFixed(2)).join() + z;
      let j = cle.get(K); if (j === undefined) { j = pos.length / 3; cle.set(K, j); pos.push(...p); col.push(...c.map((v) => Math.round(255 * Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2))), z); }
      idx.push(j);
    }
    let ix = new Uint32Array(idx); const g = R[k].garde && R[k].garde[m.nom];
    if (g) ix = S.simplify(ix, new Float32Array(pos), 3, Math.floor((ix.length * g) / 3) * 3, 0.03, [])[0];
    const b = P.length / 3; const vu = new Map();
    for (const j of ix) { let q = vu.get(j); if (q === undefined) { q = b + vu.size; vu.set(j, q); P.push(pos[j * 3], pos[j * 3 + 1], pos[j * 3 + 2]); C.push(...col.slice(j * 4, j * 4 + 4)); } I.push(q); }
  }
  // recentrage au sol, dimensions gardées
  const mi = [1e9, 1e9, 1e9], ma = [-1e9, -1e9, -1e9]; P.forEach((v, i) => { mi[i % 3] = Math.min(mi[i % 3], v); ma[i % 3] = Math.max(ma[i % 3], v); });
  const t = mi.map((v, i) => ma[i] - v), e = Math.max(...t), Q = new Int16Array(P.length);
  P.forEach((v, i) => { const a = i % 3; Q[i] = Math.round((((a == 1 ? v - mi[1] : v - (mi[a] + ma[a]) / 2) / e) * 32000)); });
  const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString("base64");
  out[k] = { e, t: t.map((v) => +(v / e).toFixed(4)), p: b64(Q), c: b64(new Uint8Array(C)), i: b64(P.length / 3 < 65536 ? new Uint16Array(I) : new Uint32Array(I)) };
  console.log(k, avant, "->", I.length / 3, "triangles", P.length / 3, "sommets", out[k].t);
}
fs.writeFileSync(OUT, JSON.stringify(out)); console.log((fs.statSync(OUT).size / 1e6).toFixed(2), "Mo");
