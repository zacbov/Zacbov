import * as THREE from 'three';
import L from '../game/logique.js';
import { forge } from './forge.js';
import { sol } from './terrain.js';

/* cotes de base des modèles : ils sont ensuite étirés à la taille de chaque bâtiment */
const B = { l: 7, p: 5.4, h: 6 };
function maison(v) {
  const f = forge(), br = ['#8d4b34', '#c9b694', '#7a4432', '#b9a68a'][v], mur = v % 2 ? 'enduit' : 'brique', toit = ['tuile', 'chaume', 'ardoise', 'tuile'][v], ct = ['#9a4a2c', '#8f7846', '#5a5753', '#8a4630'][v], { l, p } = B, H = v === 1 ? 2.7 : 3.7, fa = v === 1 ? 2.9 : 2.5, pi = Math.atan2(fa, p / 2);
  f.boite('pierre', '#8b8272', l + .25, 2.4, p + .25, 0, -.95, 0); f.boite(mur, br, l, H, p, 0, H / 2, 0); f.prisme(mur, br, [[-p / 2, 0], [p / 2, 0], [0, fa]], l, 0, H, 0, { rot: [0, Math.PI / 2, 0] });
  const lp = Math.hypot(p / 2, fa) + .55; for (const s of [1, -1]) f.boite(toit, ct, l + .7, v === 1 ? .42 : .16, lp, 0, H + fa / 2 - .12, s * (p / 4 + .13), { rot: [s * pi, 0, 0] });
  f.boite(toit, ct, l + .74, .2, .34, 0, H + fa + .06, 0); for (const s of [1, -1]) for (const e of [1, -1]) f.boite('bois', '#d9d0ba', .09, .26, lp, e * (l / 2 + .34), H + fa / 2 - .22, s * (p / 4 + .13), { rot: [s * pi, 0, 0] });
  const chem = (x, z) => { f.boite('brique', '#7d4433', .75, 2.6, .62, x, H + fa - .1, z); f.boite('brique', '#6b3a2c', .9, .16, .78, x, H + fa + 1.2, z); for (const d of [-.17, .17]) f.cyl('tuile', '#a35a3a', .11, .09, .42, x + d, H + fa + 1.48, z, { seg: 8 }); }; chem(l / 2 - .75, 0); if (v !== 1) chem(-l / 2 + .75, 0);
  const fen = (x, y, z, ry, w = .92, h = 1.15) => f.dans([x, y, z], [0, ry, 0], f => { f.boite('vitre', '#26323a', w, h, .06, 0, 0, .02); f.boite('bois', '#e4dcc8', w + .2, .1, .16, 0, h / 2 + .04, .05); f.boite('pierre', '#a59b88', w + .3, .11, .24, 0, -h / 2 - .05, .07); for (const s of [-1, 0, 1]) f.boite('bois', '#e4dcc8', .07, h, .1, s * w / 2, 0, .05); f.boite('bois', '#e4dcc8', w, .05, .09, 0, 0, .05); if (v !== 2) for (const s of [-1, 1]) f.boite('bois', ['#3f5a4a', '#5a3a2c', '', '#39495e'][v], .4, h + .05, .06, s * (w / 2 + .24), 0, .05); });
  for (const s of [1, -1]) { const r = s > 0 ? 0 : Math.PI; for (const x of [-2.3, 2.3]) fen(x, 1.5, s * p / 2, r); if (H > 3) for (const x of [-2.3, 0, 2.3]) fen(x, 3.0, s * p / 2, r, .8, .85); } for (const s of [1, -1]) fen(s * l / 2, 1.6, .4, s * Math.PI / 2); for (const s of [1, -1]) fen(s * l / 2, H + .75, 0, s * Math.PI / 2, .6, .75);
  f.boite('bois', ['#4a2f22', '#33473a', '#2c3b4c', '#5a2c24'][v], .95, 2, .1, 0, 1, p / 2 + .03); f.boite('pierre', '#a59b88', 1.3, .18, .6, 0, .02, p / 2 + .3); f.boite(v === 1 ? 'chaume' : toit, ct, 1.5, .1, .8, 0, 2.32, p / 2 + .35, { rot: [.35, 0, 0] });
  if (v === 3 || v === 0) f.dans([-l / 2 + .4, 0, -p / 2 - 1.1], [0, 0, 0], f => { f.boite(mur, br, 3, 2.2, 2.3, 1.2, 1.1, 0); f.boite(toit, ct, 3.4, .14, 2.9, 1.2, 2.55, 0, { rot: [-.32, 0, 0] }); });
  if (v === 1) for (const x of [-3.42, -1.1, 1.1, 3.42]) f.boite('bois', '#3a2a1e', .16, H, .1, x, H / 2, p / 2 + .02);
  return f.geo();
}
function grange() {
  const f = forge(), l = 11, p = 7.4, H = 3.4, fa = 3.6, pi = Math.atan2(fa, p / 2), lp = Math.hypot(p / 2, fa) + .6; f.boite('pierre', '#857b6a', l + .2, 2.8, p + .2, 0, -.8, 0); f.boite('bois', '#5b4632', l, H, p, 0, H / 2, 0); f.prisme('bois', '#5b4632', [[-p / 2, 0], [p / 2, 0], [0, fa]], l, 0, H, 0, { rot: [0, Math.PI / 2, 0] });
  for (const s of [1, -1]) f.boite('tuile', '#86452d', l + .8, .18, lp, 0, H + fa / 2 - .12, s * (p / 4 + .14), { rot: [s * pi, 0, 0] }); f.boite('tuile', '#7a3e28', l + .84, .22, .4, 0, H + fa + .06, 0);
  for (const s of [1, -1]) { f.boite('bois', '#3b2c20', 3, 2.9, .12, 0, 1.45, s * (p / 2 + .04)); for (const x of [-1.5, 0, 1.5]) f.boite('bois', '#8a7458', .14, 2.95, .16, x, 1.47, s * (p / 2 + .06)); f.boite('bois', '#8a7458', 3.2, .16, .18, 0, 2.95, s * (p / 2 + .06)); } for (const x of [-5.4, -2.7, 2.7, 5.4]) for (const s of [1, -1]) f.boite('bois', '#3b2c20', .22, H, .16, x, H / 2, s * (p / 2 + .03));
  return f.geo();
}
function eglise() {
  const f = forge(), q = '#a39a86', W = 7.2, Lg = 13, H = 5.4, fa = 4.2, pi = Math.atan2(fa, W / 2), lp = Math.hypot(W / 2, fa) + .5; f.boite('pierre', '#8b8272', W + .6, 3, Lg + .6, 0, -1, -2); f.boite('pierre', q, W, H, Lg, 0, H / 2, -2); f.prisme('pierre', q, [[-W / 2, 0], [W / 2, 0], [0, fa]], Lg, 0, H, -2);
  for (const s of [1, -1]) { f.boite('ardoise', '#56544f', lp, .18, Lg + .7, s * (W / 4 + .13), H + fa / 2 - .1, -2, { rot: [0, 0, -s * pi] }); for (let i = 0; i < 4; i++) { const z = -7 + i * 3.1; f.prisme('pierre', q, [[0, 0], [1.15, 0], [.75, 2.6], [.35, 4.3], [0, 4.6]], .6, s * W / 2, 0, z, { rot: [0, s > 0 ? 0 : Math.PI, 0] }); if (i < 3) { f.boite('vitre', '#30404a', .1, 2.3, .85, s * (W / 2 + .01), 2.7, z + 1.55); f.cyl('vitre', '#30404a', .425, .425, .1, s * (W / 2 + .01), 3.85, z + 1.55, { rot: [0, 0, Math.PI / 2], seg: 12 }); } } }
  const z = 6, T = 4.3; f.boite('pierre', q, T, 14, T, 0, 6, z); for (const y of [4.4, 8.6, 12.9]) f.boite('pierre', '#b3aa96', T + .35, .28, T + .35, 0, y, z); for (const [x, d] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { f.boite('pierre', q, .8, 11.4, .8, x * T / 2, 4.7, z + d * T / 2); f.cyl('pierre', '#b3aa96', .38, .04, 1.6, x * T / 2, 13.9, z + d * T / 2, { seg: 6 }); }
  for (const r of [0, 1, 2, 3]) f.dans([0, 10.7, z], [0, r * Math.PI / 2, 0], f => { f.boite('vitre', '#14110e', .75, 2.2, .1, -.55, 0, T / 2 + .01); f.boite('vitre', '#14110e', .75, 2.2, .1, .55, 0, T / 2 + .01); }); f.tour('ardoise', '#56544f', [[2.75, 0], [2.1, 1.1], [.9, 5.2], [.02, 9.2]], 0, 13, z, { seg: 8, rot: [0, Math.PI / 8, 0] }); f.boite('acier', '#b08d3c', .09, 1.5, .09, 0, 22.8, z); f.boite('acier', '#b08d3c', .8, .09, .09, 0, 23, z);
  f.boite('bois', '#3b2a1e', 1.7, 2.7, .12, 0, 1.35, z + T / 2 + .02); f.cyl('bois', '#3b2a1e', .85, .85, .12, 0, 2.7, z + T / 2 + .02, { rot: [Math.PI / 2, 0, 0], seg: 16 }); f.tore('acier', '#c9b05a', .72, .07, 0, 7, z + T / 2 + .08); f.cyl('uni', '#e6dfc9', .7, .7, .06, 0, 7, z + T / 2 + .06, { rot: [Math.PI / 2, 0, 0], seg: 20 }); f.boite('uni', '#1a1612', .06, .55, .04, 0, 7.2, z + T / 2 + .12); f.boite('uni', '#1a1612', .4, .06, .04, .16, 7, z + T / 2 + .12); return f.geo();
}
function ruine(v) {   // murs crevés, poutres et gravats
  const f = forge(); let s = 31 + v * 17; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, mu = v ? '#c1ad8c' : '#854a35', ma = v ? 'enduit' : 'brique'; f.boite('pierre', '#756c5d', 7.2, 2.4, 5.6, 0, -1.05, 0);
  const dent = (l, x, z, r) => { const p = [[-l / 2, 0], [l / 2, 0]]; let n = 7; for (let i = 0; i <= n; i++) p.push([l / 2 - l * i / n, .5 + R() * 2.3 * (i === 0 || i === n ? 1.3 : .8)]); f.prisme(ma, mu, p, .34, x, .1, z, { rot: [0, r, 0] }); }; dent(7, 0, -2.5, 0); dent(5, -3.35, 0, Math.PI / 2); dent(3.4, 1.8, 2.5, 0); if (v) dent(2.6, 3.35, -1.1, Math.PI / 2);
  for (let i = 0; i < 26; i++) f.boite(i % 3 ? ma : 'tuile', i % 3 ? mu : '#8a4630', .4 + R() * 1.1, .25 + R() * .6, .4 + R() * .9, (R() - .5) * 6.6, .15 + R() * .7, (R() - .5) * 5, { rot: [R() * 2, R() * 3, R() * 2] }); for (let i = 0; i < 7; i++) f.boite('bois', '#33251a', .2, .2, 2.6 + R() * 2.6, (R() - .5) * 5, .6 + R() * 1.1, (R() - .5) * 3.4, { rot: [(R() - .5) * 1.3, R() * 3, 0] }); f.boite('brique', '#6f3c2d', .8, 3 + v, .7, 2.4, 1.6, -1.8); return f.geo();
}

export function creerBatiments(M, mat) {
  const grp = new THREE.Group(), lots = {}, geos = { m0: maison(0), m1: maison(1), m2: maison(2), m3: maison(3), g: grange(), e: eglise() }, R = L.alea(M.graine + 99), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const n = M.batiments.length, ombre = me => { me.castShadow = me.receiveShadow = true; me.frustumCulled = false; grp.add(me); return me; };
  const lot = (k, geo, nb) => { const g = geo.clone(), et = new THREE.InstancedBufferAttribute(new Float32Array(nb * 3), 3); g.setAttribute('aEtat', et); const me = new THREE.InstancedMesh(g, mat, nb); return lots[k] = { me: ombre(me), et, n: 0 }; };
  M.batiments.forEach(b => { b.k = b.type === 'eglise' ? 'e' : b.type === 'grange' ? 'g' : 'm' + Math.floor(R() * 4); }); const gr = [ruine(0), ruine(1)], ru = {}, noms = [...new Set(M.batiments.map(b => b.bourg))];
  /* un lot par modèle et par bourg : ce qui sort du champ n'est plus dessiné */
  for (const v0 of noms) { const l = M.batiments.filter(b => b.bourg === v0), cx = l.reduce((a, b) => a + b.x, 0) / l.length, cz = l.reduce((a, b) => a + b.z, 0) / l.length, ry = Math.max(...l.map(b => Math.hypot(b.x - cx, b.z - cz))) + 24, borner = o => { o.me.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, sol(cx, cz) + 4, cz), ry); o.me.frustumCulled = true; return o; }; l.forEach(b => { b.lot = b.k + v0; }); for (const k in geos) { const c = l.filter(b => b.k === k).length; if (c) borner(lot(k + v0, geos[k], c)); } ru[v0] = [0, 1].map(i => borner(lot('r' + i + v0, gr[i], l.length))); }
  const poser = (b, l, i, ty = 0, pench = 0) => { let y = 1e9; for (const [a, c] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) y = Math.min(y, sol(b.x + a * 2.6, b.z + c * 2.2) + .25); q.setFromAxisAngle(Y, b.cap); if (pench) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pench * .22, 0, pench * .16))); v.set(b.x, y + ty, b.z); m4.compose(v, q, s); l.me.setMatrixAt(i, m4); l.me.instanceMatrix.needsUpdate = true; };
  M.batiments.forEach((b, id) => { const l = lots[b.lot]; b.i = l.n++; b.alea = R(); b.ech = b.k === 'e' ? [1, 1, 1] : b.k === 'g' ? [b.l / 11, b.h / 7, b.p / 7.4] : [b.l / 6.4, b.h / 5.4, b.p / 5]; s.set(...b.ech); poser(b, l, b.i); l.et.setXYZ(b.i, 0, b.alea, 0); b.vuFeu = 0; b.ruine = false; });
  const chutes = [];
  return { grp, lots,
    detruire(b) { if (b.ruine) return; b.ruine = true; chutes.push({ b, t: 0 }); const r = ru[b.bourg][b.alea > .5 ? 1 : 0], i = r.n++; b.ir = i; s.set(b.k === 'e' ? 1.35 : b.ech[0] * (b.k === 'g' ? 1.5 : 1), 1, b.k === 'e' ? 2.6 : b.ech[2] * (b.k === 'g' ? 1.4 : 1)); poser(b, r, i, -.05); r.et.setXYZ(i, b.vuFeu * .9, b.alea, 0); r.et.needsUpdate = true; r.me.count = r.n; },
    maj(dt) { for (const b of M.batiments) { if (b.ruine) continue; if (b.detruit) { this.detruire(b); continue; } const f = b.feu > 0 ? 1 : 0; if (f) { b.vuFeu = Math.min(1, b.vuFeu + dt * .22); const l = lots[b.lot]; l.et.setXYZ(b.i, b.vuFeu, b.alea, 1); l.et.needsUpdate = true; } }
      for (let i = chutes.length - 1; i >= 0; i--) { const c = chutes[i], b = c.b; c.t += dt * 1.25; const l = lots[b.lot]; if (c.t >= 1) { l.me.setMatrixAt(b.i, zero); l.me.instanceMatrix.needsUpdate = true; chutes.splice(i, 1); } else { const k = c.t * c.t; s.set(b.ech[0] * (1 + k * .15), b.ech[1] * (1 - k * .92), b.ech[2] * (1 + k * .15)); poser(b, l, b.i, -k * 1.6, k * (b.alea - .5) * 4); } } },
    init() { Object.values(ru).flat().forEach(r => { r.me.count = 0; }); } };
}
