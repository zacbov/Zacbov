/* Voix de foule synthétisées : des dizaines de gorges légèrement désaccordées
   passées dans les formants d'une voyelle. Aucun fichier, aucun chant existant :
   la mélodie du chant est originale. */

const SR = 22050;
const VOWEL = { a: [[730, 90, 1], [1090, 110, 0.6], [2440, 160, 0.25]], o: [[450, 80, 1], [800, 90, 0.55], [2600, 180, 0.12]], ou: [[310, 70, 1], [700, 90, 0.35], [2300, 180, 0.06]] };

function formant(x, vowel) {
  const out = new Float32Array(x.length);
  for (const [f, bw, g] of VOWEL[vowel]) {
    const r = Math.exp(-Math.PI * bw / SR), a1 = 2 * r * Math.cos(2 * Math.PI * f / SR), a2 = -r * r, k = (1 - r) * g;
    let y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) { const y = k * x[i] + a1 * y1 + a2 * y2; y2 = y1; y1 = y; out[i] += y; }
  }
  return out;
}

/* notes : [début, durée, fréquence de départ, fréquence d'arrivée] */
function choir(dur, voices, notes, vowel, breath) {
  const n = Math.floor(SR * dur), x = new Float32Array(n);
  for (let v = 0; v < voices; v++) {
    const det = 1 + (Math.random() - 0.5) * 0.05, oct = Math.random() < 0.3 ? 2 : 1, late = Math.random() * 0.09;
    for (const [t0, d, f0, f1] of notes) {
      const a = Math.floor((t0 + late) * SR), l = Math.floor(d * SR);
      let ph = Math.random();
      const vib = 4.5 + Math.random() * 2;
      for (let i = 0; i < l && a + i < n; i++) {
        const u = i / l, f = (f0 + (f1 - f0) * u) * det * oct * (1 + 0.012 * Math.sin(6.283 * vib * i / SR));
        ph += f / SR; if (ph > 1) ph -= 1;
        x[a + i] += (ph * 2 - 1) * Math.min(1, u * 12, (1 - u) * 6) / oct;
      }
    }
  }
  for (let i = 0; i < n; i++) x[i] += (Math.random() * 2 - 1) * breath * voices * 0.12 * Math.min(1, i / SR * 6, (n - i) / SR * 2);
  return formant(x, vowel);
}
function norm(x, peak) { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); if (p > 1e-6) for (let i = 0; i < x.length; i++) x[i] *= peak / p; return x; }

function claps(x, times, gain) {
  for (const t of times) for (let h = 0; h < 26; h++) {
    const a = Math.floor((t + Math.random() * 0.045) * SR), g = gain * (0.4 + Math.random() * 0.6), l = 500;
    let lp = 0;
    for (let i = 0; i < l && a + i < x.length; i++) { const w = Math.random() * 2 - 1; lp += (w - lp) * 0.55; x[a + i] += (w - lp) * g * Math.exp(-i / 90); }
  }
}

const A2 = 110, st = (k) => A2 * Math.pow(2, k / 12);
export const CROWD = {
  // clameur de but : monte puis s'éteint
  roar: () => norm(choir(3.6, 34, [[0, 0.5, 210, 320], [0.35, 3.0, 320, 250]], 'a', 0.9), 0.85),
  // occasion manquée : « ooouh » descendant
  ooh: () => norm(choir(1.7, 28, [[0.05, 1.5, 270, 165]], 'o', 0.35), 0.7),
  // faute : huées graves
  boo: () => norm(choir(2.1, 26, [[0, 2.0, 150, 128]], 'ou', 0.3), 0.6),
  // chant de tribune, 8 s, avec frappes de mains
  chant: () => {
    const b = 0.5, m = [[0, 1.5, 12], [1.5, 0.5, 12], [2, 1, 15], [3, 1, 14], [4, 1.5, 12], [5.5, 0.5, 10], [6, 2, 12],
      [8, 1.5, 12], [9.5, 0.5, 12], [10, 1, 17], [11, 1, 15], [12, 1.5, 14], [13.5, 0.5, 10], [14, 1.7, 12]];
    const x = norm(choir(8.2, 22, m.map(([t, d, k]) => [t * b, d * b * 0.95, st(k), st(k)]), 'o', 0.25), 0.6);
    claps(x, [0, 2, 4, 5, 6, 8, 10, 12, 13, 14].map((t) => t * b), 0.09);
    return norm(x, 0.7);
  },
  // tap, tap, tap-tap-tap
  clap: () => { const x = new Float32Array(SR * 4); claps(x, [0, 0.5, 1, 1.25, 1.5, 2, 2.5, 3, 3.25, 3.5], 0.14); return norm(x, 0.6); }
};
export const CROWD_RATE = SR;
