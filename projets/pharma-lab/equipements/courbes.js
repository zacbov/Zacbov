/* Petites courbes de résultat tracées dans le panneau pendant l'animation des instruments industriels (allure pédagogique, valeurs fictives). */
const G = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const AXES = {
  hplc: ['t (min)', 'mAU', 0, 10], sec: ['t (min)', 'RID', 0, 12], gc: ['t (min)', 'pA', 0, 15], ic: ['t (min)', 'µS', 0, 12],
  icpms: ['m/z', 'coups/s', 0, 240], toc: ['t (s)', 'NDIR', 0, 200], titrage: ['V (mL)', 'E (mV)', 0, 20], drx: ['2θ (°)', 'I', 5, 40],
  dsc: ['T (°C)', 'flux ↓endo', 40, 220], atg: ['T (°C)', 'masse %', 25, 300], fusion: ['T (°C)', 'transmission', 160, 175],
  pesee: ['t (s)', 'mg', 0, 30], croissance: ['t (h)', 'DO 600', 0, 16], qpcr: ['cycle', 'fluorescence', 0, 40], plaque: ['', '', 0, 1],
};
const F = {
  hplc: (x) => 0.08 * G(x, 1.2, 0.12) + 0.9 * G(x, 4.3, 0.18) + 0.12 * G(x, 5.6, 0.16) + 0.05 * G(x, 7.8, 0.2),
  sec: (x) => 0.06 * G(x, 6.2, 0.3) + 0.9 * G(x, 7.6, 0.35) + 0.05 * G(x, 9.1, 0.3),
  gc: (x) => 0.5 * G(x, 2.1, 0.08) + 0.35 * G(x, 3.4, 0.08) + 0.2 * G(x, 5.9, 0.1) + 0.12 * G(x, 9.2, 0.12),
  ic: (x) => 0.12 * G(x, 0.8, 0.12) + 0.55 * G(x, 3.1, 0.2) + 0.3 * G(x, 5.4, 0.25) + 0.7 * G(x, 8.6, 0.3),
  icpms: (x) => 0.15 * G(x, 24, 0.6) + 0.5 * G(x, 75, 0.6) + 0.35 * G(x, 106, 0.6) + 0.2 * G(x, 111, 0.6) + 0.12 * G(x, 202, 0.6) + 0.45 * G(x, 208, 0.6),
  toc: (x) => 0.85 * G(x, 70, 14) + 0.05,
  titrage: (x) => 0.15 + 0.7 / (1 + Math.exp(-(x - 12.35) * 3)) + 0.01 * x,
  drx: (x) => 0.05 + 0.6 * G(x, 12.1, 0.15) + 0.35 * G(x, 15.5, 0.15) + 0.9 * G(x, 18.2, 0.15) + 0.45 * G(x, 24.4, 0.15) + 0.3 * G(x, 26.5, 0.15) + 0.2 * G(x, 32.6, 0.15),
  dsc: (x) => 0.7 - 0.6 * G(x, 170, 2.2) - 0.0008 * (x - 40),
  atg: (x) => 0.92 - 0.05 / (1 + Math.exp(-(x - 140) / 6)) - 0.55 / (1 + Math.exp(-(x - 250) / 12)),
  fusion: (x) => 0.08 + 0.85 / (1 + Math.exp(-(x - 170) * 2.4)),
  pesee: (x) => 0.9 * (1 - Math.exp(-x / 7)),
  croissance: (x) => 0.05 + 0.85 / (1 + Math.exp(-(x - 7) / 1.3)),
  qpcr: (x) => 0.05 + 0.85 / (1 + Math.exp(-(x - 22) / 1.6)),
};
export function courbe(c, type, e) {
  c.hidden = e <= 0; if (e <= 0) return; const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
  if (type === 'plaque') {   // carte de couleur d'une microplaque 96 puits
    const lignes = 'ABCDEFGH'; const n = Math.round(96 * e);
    for (let i = 0; i < 96; i++) { const r = Math.floor(i / 12), k = i % 12, x = 30 + k * 23, y = 12 + r * 16; g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2);
      const v = k < 2 ? (r / 7) : 0.15 + 0.8 * Math.abs(Math.sin(i * 1.7)) * (k % 3 ? 0.6 : 1); g.fillStyle = i < n ? `hsl(${220 - 200 * v},70%,${70 - 30 * v}%)` : '#e4e6e1'; g.fill(); }
    g.fillStyle = '#555'; g.font = '10px "IBM Plex Mono", monospace'; for (let r = 0; r < 8; r++) g.fillText(lignes[r], 12, 16 + r * 16); g.fillText('gamme ←  échantillons →', 60, H - 6); return;
  }
  const [ax, ay, x0, x1] = AXES[type] || ['', '', 0, 1], f = F[type] || (() => 0);
  g.strokeStyle = '#9aa'; g.lineWidth = 1; g.beginPath(); g.moveTo(34, 8); g.lineTo(34, H - 20); g.lineTo(W - 6, H - 20); g.stroke();
  g.fillStyle = '#555'; g.font = '10px "IBM Plex Mono", monospace'; g.fillText(ay, 2, 14); g.fillText(String(x0), 30, H - 6); g.fillText(String(x1), W - 22, H - 6); g.fillText(ax, W / 2 - 20, H - 6);
  const n = Math.round(240 * e), col = '#d4562a'; g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
  const tr = (k) => { const x = x0 + (k / 240) * (x1 - x0); return [34 + (k / 240) * (W - 40), H - 20 - Math.max(0, Math.min(1, f(x))) * (H - 32)]; };
  for (let k = 0; k <= n; k++) { const [px, py] = tr(k); k ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.stroke();
  if (type === 'qpcr' && e > 0.3) { g.strokeStyle = '#3d6fd6'; g.beginPath(); for (let k = 0; k <= n; k++) { const x = x0 + (k / 240) * (x1 - x0); const y = 0.05 + 0.85 / (1 + Math.exp(-(x - 28) / 1.6)); const px = 34 + (k / 240) * (W - 40); const py = H - 20 - y * (H - 32); k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
  if (e >= 1) { g.fillStyle = col; const L = { hplc: 'pic principal à 4,3 min', sec: 'monomère 98,6 %', gc: 'éthanol · acétone · …', ic: 'Cl⁻ · NO₃⁻ · SO₄²⁻', icpms: 'As 75 · Cd 111 · Pb 208', toc: 'aire → COT', titrage: 'équivalence 12,35 mL', drx: 'forme I', dsc: 'fusion 170 °C', atg: 'perte d\'eau puis décomposition', fusion: 'point de fusion', pesee: 'cible atteinte', croissance: 'phase exponentielle', qpcr: 'Ct 22 et 28' }[type]; if (L) g.fillText(L, W / 2 - 10, 20); }
}
