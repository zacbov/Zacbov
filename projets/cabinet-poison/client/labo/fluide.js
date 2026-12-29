/* Simulation d'un liquide dans un récipient de révolution : mouvement (équations de Navier-Stokes incompressibles, méthode semi-lagrangienne
   de Stam, poussée d'Archimède due aux solutés), transport de quatre espèces au plus, chimie locale. Aucune dépendance : testable sous Node.
   Unités : mètres, secondes, mol/L, mL. Le profil est la paroi INTÉRIEURE [[y, r], …] ; y = 0 au fond du récipient.
   Le bilan de matière est tenu à part (this.n, en mmol) : le champ est recalé dessus, la simulation ne crée ni ne perd de matière. */
export class Fluide {
  constructor({ profil, ml = 0, c = [0, 0, 0, 0], poids = [0, 0, 0, 0], reaction = null, N = 26, hMax = null, jauge = null, visco = 0.6, graine = 1 }) {
    this.profil = profil; this.poids = poids; this.chute = [0, 0, 0, 0]; /* vitesse de sédimentation de chaque espèce, m/s */ this.reaction = reaction; this.visco = visco; this.t = 0; this.alea = graine;
    this.R = Math.max(...profil.map((p) => p[1])); this.y0 = profil[0][0]; this.H = hMax || profil[profil.length - 1][0];
    this.tab = []; let V = 0; const n = 600; for (let i = 0; i <= n; i++) { const y = this.y0 + (this.H - this.y0) * i / n; if (i) { const a = this.rayon(y), b = this.rayon(y - (this.H - this.y0) / n); V += Math.PI * (a * a + a * b + b * b) / 3 * (this.H - this.y0) / n * 1e6; } this.tab.push([y, V]); }
    if (jauge) { /* le trait de jauge fait foi : les volumes sont recalés dessus */ let i = this.tab.findIndex((t) => t[0] >= jauge.y); const k = jauge.ml / this.tab[i][1]; for (const t of this.tab) t[1] *= k; V *= k; }
    this.capacite = V;
    let h = 2 * this.R / N, ny = Math.ceil((this.H - this.y0) / h); if (ny > 52) { ny = 52; } this.h = h; this.hy = (this.H - this.y0) / ny;
    this.nx = N + 2; this.ny = ny + 2; this.nz = N + 2; const T = this.T = this.nx * this.ny * this.nz; this.sx = 1; this.sy = this.nx; this.sz = this.nx * this.ny;
    const F = () => new Float32Array(T); this.u = F(); this.v = F(); this.w = F(); this.u2 = F(); this.v2 = F(); this.w2 = F(); this.p = F(); this.dv = F();
    this.C = [F(), F(), F(), F()]; this.C2 = [F(), F(), F(), F()]; this.plein = new Uint8Array(T); this.act = new Int32Array(0);
    this.n = [0, 0, 0, 0]; this.ml = 0; this.agit = 0; this.secousse = 0; this.force = null; this.ampl = 0; this.version = 0;
    if (ml) { this.fixer(ml); for (let s = 0; s < 4; s++) { this.n[s] = c[s] * ml; this.C[s].fill(c[s]); } }
  }
  rayon(y) { const P = this.profil; if (y <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const k = (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + k * (P[i][1] - P[i - 1][1]); } return P[P.length - 1][1]; }
  niveauDe(ml) { const T = this.tab; let a = 0, b = T.length - 1; if (ml >= T[b][1]) return this.H; while (b - a > 1) { const m = (a + b) >> 1; if (T[m][1] < ml) a = m; else b = m; } const k = (ml - T[a][1]) / Math.max(1e-12, T[b][1] - T[a][1]); return T[a][0] + k * (T[b][0] - T[a][0]); }
  get niveau() { return this.niveauDe(this.ml); }
  centre(i, j, k) { return [-this.R + (i - 0.5) * this.h, this.y0 + (j - 0.5) * this.hy, -this.R + (k - 0.5) * this.h]; }
  /* change le volume : active ou retire des couches de cellules */
  fixer(ml) {
    this.ml = Math.max(0, Math.min(ml, this.capacite)); const yS = this.niveau, L = [], { nx, ny, nz } = this; const jmax = Math.max(1, Math.round((yS - this.y0) / this.hy));
    if (jmax === this.jmax) return; const anc = this.plein.slice(); this.plein.fill(0); this.jmax = this.ml > 1e-6 ? jmax : 0;
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { if (j > this.jmax) continue; const [x, y, z] = this.centre(i, j, k), r = Math.max(this.h * 0.75, this.rayon(y)); if (x * x + z * z < r * r) { const q = i + this.sy * j + this.sz * k; this.plein[q] = 1; L.push(q);
      if (!anc[q]) { let b = q; while (b > this.sy && !anc[b]) b -= this.sy; for (let s = 0; s < 4; s++) this.C[s][q] = anc[b] ? this.C[s][b] : (this.ml ? this.n[s] / this.ml : 0); this.u[q] = this.v[q] = this.w[q] = 0; } } }
    this.act = Int32Array.from(L); this.recaler();
  }
  moyenne(s) { const A = this.act, C = this.C[s]; let S = 0; for (let a = 0; a < A.length; a++) S += C[A[a]]; return A.length ? S / A.length : 0; }
  recaler() { if (!this.ml) return; for (let s = 0; s < 4; s++) { const m = this.moyenne(s), but = this.n[s] / this.ml; if (but <= 0) { if (m !== 0) for (const q of this.act) this.C[s][q] = 0; } else if (m > 1e-12) { const f = but / m; if (Math.abs(f - 1) > 1e-5) for (const q of this.act) this.C[s][q] *= f; } else for (const q of this.act) this.C[s][q] = but; } }
  /* apport de ml de solution c, au point (x, z) de la surface, avec une vitesse d'impact vy (m/s, vers le bas) */
  ajouter(ml, c = [0, 0, 0, 0], { x = 0, z = 0, vy = 0.15, r = 0 } = {}) {
    if (ml <= 0) return; this.fixer(this.ml + ml); const r0 = Math.max(this.h * 1.15, r || Math.cbrt(ml * 1e-6 * 0.24)), yS = this.niveau - r0 * 1.1, A = this.act; let S = 0; const W = [], Q = [];
    for (let a = 0; a < A.length; a++) { const q = A[a], [px, py, pz] = this.xyz(q), d = ((px - x) ** 2 + (py - yS) ** 2 + (pz - z) ** 2) / (r0 * r0); if (d < 5) { const g = Math.exp(-d); W.push(g); Q.push(q); S += g; } }
    if (!S) { Q.push(A[A.length - 1]); W.push(1); S = 1; }
    const vCel = this.ml / A.length;   /* mL par cellule */
    for (let i = 0; i < Q.length; i++) { const q = Q[i], g = W[i] / S, f = Math.min(1, ml * g / vCel); for (let s = 0; s < 4; s++) this.C[s][q] += (c[s] - this.C[s][q] * (f > 0.98 ? 1 : f)) * 0 + c[s] * ml * g / vCel; this.v[q] -= vy * W[i]; this.u[q] += (this.rnd() - 0.5) * vy * 0.35 * W[i]; this.w[q] += (this.rnd() - 0.5) * vy * 0.35 * W[i]; }
    for (let s = 0; s < 4; s++) this.n[s] += c[s] * ml; this.ampl = Math.max(this.ampl, vy); this.recaler(); this.version++;
  }
  retirer(ml) { const k = Math.min(1, ml / Math.max(1e-9, this.ml)); const c = this.n.map((n) => n / Math.max(1e-9, this.ml)); for (let s = 0; s < 4; s++) this.n[s] *= 1 - k; this.fixer(this.ml - ml); this.recaler(); this.version++; return c; }
  peindre(f) { for (const q of this.act) { const c = f(...this.xyz(q)); for (let s = 0; s < 4; s++) this.C[s][q] = c[s] || 0; } for (let s = 0; s < 4; s++) this.n[s] = this.moyenne(s) * this.ml; this.version++; }
  xyz(q) { const k = Math.floor(q / this.sz), r = q - k * this.sz, j = Math.floor(r / this.sy), i = r - j * this.sy; return this.centre(i, j, k); }
  rnd() { this.alea = (this.alea * 1664525 + 1013904223) >>> 0; return this.alea / 4294967296; }
  lire(s, x, y, z) { return this.interp(this.C[s], (x + this.R) / this.h + 0.5, (y - this.y0) / this.hy + 0.5, (z + this.R) / this.h + 0.5); }
  vitesse(x, y, z) { const a = (x + this.R) / this.h + 0.5, b = (y - this.y0) / this.hy + 0.5, c = (z + this.R) / this.h + 0.5; return [this.interp(this.u, a, b, c), this.interp(this.v, a, b, c), this.interp(this.w, a, b, c)]; }
  interp(F, a, b, c) { const { sy, sz, plein } = this; a = Math.max(1, Math.min(this.nx - 2.001, a)); b = Math.max(1, Math.min(Math.max(1, this.jmax - 0.001), b)); c = Math.max(1, Math.min(this.nz - 2.001, c)); const i = a | 0, j = b | 0, k = c | 0, fx = a - i, fy = b - j, fz = c - k; let S = 0, P = 0; const q0 = i + sy * j + sz * k;
    for (let m = 0; m < 8; m++) { const q = q0 + (m & 1) + (m & 2 ? sy : 0) + (m & 4 ? sz : 0); if (!plein[q]) continue; const p = (m & 1 ? fx : 1 - fx) * (m & 2 ? fy : 1 - fy) * (m & 4 ? fz : 1 - fz); S += p * F[q]; P += p; } return P > 1e-6 ? S / P : 0; }
  /* un pas de temps */
  pas(dt) {
    const A = this.act, n = A.length; if (!n) return 0; const { u, v, w, u2, v2, w2, p, dv, C, C2, plein, sy, sz, h, hy, nx } = this; this.t += dt;
    /* forces : poussée d'Archimède (écart à la moyenne), barreau aimanté, main qui fait tourner le récipient */
    const P = this.poids, moy = [0, 1, 2, 3].map((s) => (P[s] && this.ml ? this.n[s] / this.ml : 0)), W = this.agit, amort = Math.exp(-this.visco * dt), R2 = this.R * this.R; let e = 0;
    const sec = this.secousse, ax = sec * Math.cos(this.t * 13), az = sec * Math.sin(this.t * 13), lourd = P.some((x) => x);
    for (let a = 0; a < n; a++) { const q = A[a]; let f = 0; if (lourd) for (let s = 0; s < 4; s++) if (P[s]) f += P[s] * (C[s][q] - moy[s]); if (f > 1.2) f = 1.2; else if (f < -1.2) f = -1.2;
      v[q] = (v[q] - f * dt) * amort; u[q] *= amort; w[q] *= amort;
      if (W || sec) { const k = Math.floor(q / sz), r = q - k * sz, j = Math.floor(r / sy), i = r - j * sy, x = -this.R + (i - 0.5) * h, z = -this.R + (k - 0.5) * h;
        if (W && j < 4) { const r2 = (x * x + z * z) / R2, g = r2 < 0.42 ? dt * 14 : 0; if (g) { const m = Math.min(1, g); u[q] += (-z * W + x * W * 0.35 - u[q]) * m; w[q] += (x * W + z * W * 0.35 - w[q]) * m; } }
        if (sec) { const haut = j / Math.max(1, this.jmax); u[q] += (ax * haut * 1.4 - z * sec * 40 * dt) * dt * 7; w[q] += (az * haut * 1.4 + x * sec * 40 * dt) * dt * 7; v[q] += (x * ax + z * az) / this.R * dt * 9; } }
      if (this.force) this.force(q, dt); }
    /* pression : la divergence est annulée (Gauss-Seidel) */
    const vu = (q, d, F, r) => (plein[q + d] ? F[q + d] : r), hx2 = 1 / (h * h), hy2 = 1 / (hy * hy);
    for (let a = 0; a < n; a++) { const q = A[a]; dv[q] = ((plein[q + 1] ? u[q + 1] : -u[q]) - (plein[q - 1] ? u[q - 1] : -u[q])) / (2 * h) + ((plein[q + sy] ? v[q + sy] : -v[q]) - (plein[q - sy] ? v[q - sy] : -v[q])) / (2 * hy) + ((plein[q + sz] ? w[q + sz] : -w[q]) - (plein[q - sz] ? w[q - sz] : -w[q])) / (2 * h); }
    for (let it = 0; it < 14; it++) for (let a0 = 0; a0 < n; a0++) { const q = A[it & 1 ? n - 1 - a0 : a0], c = p[q]; p[q] = (((plein[q + 1] ? p[q + 1] : c) + (plein[q - 1] ? p[q - 1] : c) + (plein[q + sz] ? p[q + sz] : c) + (plein[q - sz] ? p[q - sz] : c)) * hx2 + ((plein[q + sy] ? p[q + sy] : c) + (plein[q - sy] ? p[q - sy] : c)) * hy2 - dv[q]) / (4 * hx2 + 2 * hy2); }
    for (let a = 0; a < n; a++) { const q = A[a], c = p[q]; let x = u[q] - ((plein[q + 1] ? p[q + 1] : c) - (plein[q - 1] ? p[q - 1] : c)) / (2 * h), y = v[q] - ((plein[q + sy] ? p[q + sy] : c) - (plein[q - sy] ? p[q - sy] : c)) / (2 * hy), z = w[q] - ((plein[q + sz] ? p[q + sz] : c) - (plein[q - sz] ? p[q - sz] : c)) / (2 * h);
      if (!plein[q + 1] && x > 0) x = 0; if (!plein[q - 1] && x < 0) x = 0; if (!plein[q + sy] && y > 0) y = 0; if (!plein[q - sy] && y < 0) y = 0; if (!plein[q + sz] && z > 0) z = 0; if (!plein[q - sz] && z < 0) z = 0; const vm = 5 * h / dt, vv = Math.sqrt(x * x + y * y + z * z); if (vv > vm) { const kv = vm / vv; x *= kv; y *= kv; z *= kv; } u[q] = x; v[q] = y; w[q] = z; e += x * x + y * y + z * z; }
    /* transport semi-lagrangien : on remonte le courant et on interpole */
    const jm = this.jmax, kh = dt / h, ky = dt / hy;
    for (let a = 0; a < n; a++) { const q = A[a], K = Math.floor(q / sz), r = q - K * sz, J = Math.floor(r / sy), I = r - J * sy; let fx = I - u[q] * kh, fy = J - v[q] * ky, fz = K - w[q] * kh; if (fx < 1) fx = 1; else if (fx > nx - 2.001) fx = nx - 2.001; if (fy < 1) fy = 1; else if (fy > jm - 0.001) fy = Math.max(1, jm - 0.001); if (fz < 1) fz = 1; else if (fz > nx - 2.001) fz = nx - 2.001;
      const i = fx | 0, j = fy | 0, k = fz | 0, X = fx - i, Y = fy - j, Z = fz - k, b = i + sy * j + sz * k; let S = 0, su = 0, sv = 0, sw = 0, a0 = 0, a1 = 0, a2 = 0, a3 = 0;
      for (let m = 0; m < 8; m++) { const g = b + (m & 1) + (m & 2 ? sy : 0) + (m & 4 ? sz : 0); if (!plein[g]) continue; const t = (m & 1 ? X : 1 - X) * (m & 2 ? Y : 1 - Y) * (m & 4 ? Z : 1 - Z); if (t < 1e-6) continue; S += t; su += t * u[g]; sv += t * v[g]; sw += t * w[g]; a0 += t * C[0][g]; a1 += t * C[1][g]; a2 += t * C[2][g]; a3 += t * C[3][g]; }
      if (S > 1e-5) { S = 1 / S; u2[q] = su * S; v2[q] = sv * S; w2[q] = sw * S; C2[0][q] = a0 * S; C2[1][q] = a1 * S; C2[2][q] = a2 * S; C2[3][q] = a3 * S; } else { u2[q] = v2[q] = w2[q] = 0; for (let s = 0; s < 4; s++) C2[s][q] = C[s][q]; } }
    this.u = u2; this.u2 = u; this.v = v2; this.v2 = v; this.w = w2; this.w2 = w; this.C = C2; this.C2 = C; this.recaler();
    /* turbulence plus fine que la grille pendant l'agitation : brassage vers la moyenne, à matière constante */
    const tb = (sec * 1.5 + Math.abs(W) * 0.014) * dt; if (tb > 0) { const kt = 1 - Math.exp(-tb); for (let s = 0; s < 4; s++) { if (!this.n[s]) continue; const m = this.n[s] / this.ml, D = this.C[s]; for (let a = 0; a < n; a++) { const q = A[a]; D[q] += (m - D[q]) * kt; } } }
    if (!W && !sec) for (let s = 0; s < 4; s++) { const vs = Math.min(0.9, this.chute[s] * dt / hy); if (!vs || !this.n[s]) continue; const D = this.C[s], cm = this.n[s] / this.ml * 9; for (let a = 0; a < n; a++) { const q = A[a], b = q - sy; if (plein[b] && D[b] < cm) { const f = D[q] * vs; D[q] -= f; D[b] += f; } } }
    if (this.reaction) { const x = [0, 0, 0, 0], D = this.C, av = [0, 1, 2, 3].map((s) => this.moyenne(s)); for (let a = 0; a < n; a++) { const q = A[a]; x[0] = D[0][q]; x[1] = D[1][q]; x[2] = D[2][q]; x[3] = D[3][q]; this.reaction(x, dt, this); D[0][q] = x[0]; D[1][q] = x[1]; D[2][q] = x[2]; D[3][q] = x[3]; } for (let s = 0; s < 4; s++) this.n[s] = Math.max(0, this.n[s] + (this.moyenne(s) - av[s]) * this.ml); }
    this.energie = Math.sqrt(e / n); this.ampl *= Math.exp(-dt * 2.2); this.version++; return this.energie;
  }
  /* hétérogénéité du mélange : écart type relatif de l'espèce s */
  heterogene(s) { const m = this.moyenne(s); if (m < 1e-12) return 0; let S = 0; for (const q of this.act) S += (this.C[s][q] - m) ** 2; return Math.sqrt(S / this.act.length) / m; }
}
/* couleur d'une solution : bandes d'absorption gaussiennes [λmax nm, ε L·mol⁻¹·cm⁻¹, demi-largeur nm] → coefficients rouge, vert, bleu (m⁻¹ par mol/L) */
const PRIM = [[606, 34], [544, 34], [456, 26]];
export const eps = (bandes, l) => bandes.reduce((a, [l0, e, s]) => a + e * Math.exp(-0.5 * ((l - l0) / s) ** 2), 0);
export function teinte(bandes) { return PRIM.map(([m, s]) => { let S = 0, P = 0; for (let l = 390; l <= 710; l += 5) { const g = Math.exp(-0.5 * ((l - m) / s) ** 2); S += g * eps(bandes, l); P += g; } return S / P * Math.LN10 * 100; }); }
