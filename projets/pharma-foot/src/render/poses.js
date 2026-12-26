/* Bibliothèque de gestes. Une pose = 20 angles ; un geste = quelques poses-clés
   interpolées, fondues par-dessus la course. Aucun fichier d'animation : tout
   se règle ici.

   Conventions : hanche/épaule < 0 = membre vers l'avant ; genou > 0 et coude < 0
   = plié ; « Z » = écart vers l'extérieur ; pitch > 0 = penché en avant ;
   roll > 0 = basculé à droite. R = jambe d'action, L = jambe d'appui (inversées
   automatiquement pour un geste du pied gauche). */

import { ACT, ACT_DUR } from '../game/acts.js';

export const CH = ['y', 'pitch', 'roll', 'sPitch', 'sYaw', 'sRoll',
  'hipR', 'hipRZ', 'kneeR', 'hipL', 'hipLZ', 'kneeL',
  'armR', 'armRZ', 'elbR', 'armL', 'armLZ', 'elbL', 'hPitch', 'hYaw'];
export const N = CH.length;
const IX = Object.fromEntries(CH.map((c, i) => [c, i]));

/* t : instants normalisés (0 = début, 1 = fin) ; chaque canal donne une valeur par instant. */
const CLIPS = {
  [ACT.KICK]: { t: [0, 0.22, 0.6, 1],
    hipR: [-0.2, -1.55, -0.9, 0], kneeR: [0.6, 0.05, 0.35, 0.1], hipL: [0.1, 0.25, 0.15, 0], kneeL: [0.3, 0.2, 0.15, 0.1],
    sPitch: [0.15, -0.3, -0.05, 0], sYaw: [0.25, -0.45, -0.2, 0], armL: [-0.4, -1.3, -0.6, 0], armLZ: [0.8, 0.7, 0.4, 0.2],
    armR: [0.2, 1.0, 0.5, 0], armRZ: [0.7, 0.6, 0.3, 0.2], y: [0, 0.1, 0.03, 0] },
  [ACT.PASS]: { t: [0, 0.3, 1],
    hipR: [-0.1, -0.85, 0], hipRZ: [0.15, 0.3, 0], kneeR: [0.4, 0.15, 0.1], kneeL: [0.3, 0.25, 0.1],
    sYaw: [0.15, -0.25, 0], armLZ: [0.5, 0.5, 0.2], armRZ: [0.4, 0.4, 0.2], hPitch: [0.25, 0.1, 0] },
  [ACT.VOLLEY]: { t: [0, 0.25, 0.65, 1],
    y: [0.2, 0.45, 0.1, 0], roll: [-0.25, -0.55, -0.2, 0], hipR: [-0.6, -1.95, -1.0, 0], hipRZ: [0.5, 0.35, 0.1, 0], kneeR: [1.1, 0.05, 0.4, 0.1],
    hipL: [0.2, 0.35, 0.1, 0], kneeL: [0.6, 0.5, 0.2, 0.1], sPitch: [-0.1, -0.35, 0, 0], armL: [-0.6, -1.2, -0.4, 0], armLZ: [1.2, 1.2, 0.6, 0.2], armRZ: [1.3, 1.1, 0.5, 0.2] },
  [ACT.HEADER]: { t: [0, 0.3, 0.6, 1],
    y: [0.45, 0.85, 0.5, 0], sPitch: [-0.55, 0.55, 0.35, 0], hPitch: [-0.4, 0.5, 0.2, 0], hipR: [0.6, 0.1, 0.1, 0], hipL: [0.4, 0.2, 0.1, 0],
    kneeR: [1.1, 0.7, 0.3, 0.1], kneeL: [0.9, 0.6, 0.3, 0.1], armR: [-0.8, 0.5, 0.2, 0], armL: [-0.8, 0.5, 0.2, 0], armRZ: [1.1, 0.9, 0.5, 0.2], armLZ: [1.1, 0.9, 0.5, 0.2] },
  [ACT.CONTROL]: { t: [0, 0.35, 1], hipR: [-0.35, -0.6, 0], hipRZ: [0.2, 0.25, 0], kneeR: [0.5, 0.75, 0.1], armRZ: [0.5, 0.5, 0.2], armLZ: [0.5, 0.5, 0.2], hPitch: [0.35, 0.35, 0] },
  [ACT.CHEST]: { t: [0, 0.35, 1], sPitch: [-0.35, -0.5, 0.05], y: [0.1, 0.02, 0], armR: [0.5, 0.6, 0], armL: [0.5, 0.6, 0], armRZ: [0.9, 1.0, 0.2], armLZ: [0.9, 1.0, 0.2], kneeR: [0.4, 0.5, 0.1], kneeL: [0.4, 0.5, 0.1], hPitch: [0.3, 0.6, 0.1] },
  [ACT.SLIDE]: { t: [0, 0.16, 0.7, 1],
    y: [-0.2, -0.6, -0.6, 0], pitch: [-0.3, -1.02, -0.95, 0.05], hipR: [-0.6, -0.42, -0.38, 0], kneeR: [0.4, 0.03, 0.08, 0.2],
    hipL: [0, -0.75, -0.7, 0], hipLZ: [0.1, 0.4, 0.4, 0], kneeL: [0.6, 1.75, 1.7, 0.2], sPitch: [0.1, 0.4, 0.45, 0.1],
    armR: [0.3, 1.0, 1.0, 0], armRZ: [0.5, 0.5, 0.5, 0.2], armL: [-0.4, -0.9, -0.7, 0], armLZ: [0.8, 1.1, 1.0, 0.2] },
  [ACT.FALL]: { t: [0, 0.22, 0.62, 0.84, 1],
    y: [0, -0.62, -0.64, -0.35, 0], pitch: [0.3, 1.42, 1.45, 0.7, 0], armR: [-0.8, -2.5, -2.2, -1.0, 0], armL: [-1.0, -2.7, -2.3, -1.0, 0],
    hipR: [0.4, 0.1, 0.05, -1.3, 0], kneeR: [0.6, 0.5, 0.15, 1.5, 0.1], hipL: [-0.2, 0.05, 0.05, -0.6, 0], kneeL: [0.3, 0.9, 0.2, 1.2, 0.1], hPitch: [0, -0.5, -0.4, 0, 0] },
  [ACT.CALL]: { t: [0, 0.2, 0.4, 0.6, 0.8, 1], armL: [-1.5, -2.9, -2.9, -2.9, -2.9, 0], armLZ: [0.3, 0.1, 0.45, 0.05, 0.4, 0.2], elbL: [-0.3, -0.1, -0.1, -0.1, -0.1, -0.3] },
  [ACT.GK_CATCH]: { t: [0, 0.4, 1], armR: [-1.7, -1.35, -1.2], armL: [-1.7, -1.35, -1.2], armRZ: [0, -0.15, -0.1], armLZ: [0, -0.15, -0.1], elbR: [-0.2, -0.9, -0.9], elbL: [-0.2, -0.9, -0.9], sPitch: [0.1, 0.25, 0.05], kneeR: [0.4, 0.5, 0.1], kneeL: [0.4, 0.5, 0.1] },
  [ACT.GK_PARRY]: { t: [0, 0.3, 1], y: [0.15, 0.3, 0], roll: [0.2, 0.45, 0], armR: [-2.5, -2.8, 0], armRZ: [0.5, 0.7, 0.2], elbR: [-0.1, 0, -0.3], armL: [-2.4, -2.5, 0], armLZ: [0, 0, 0.2], hipL: [0.1, 0.1, 0], hipLZ: [0.3, 0.4, 0], kneeR: [0.6, 0.3, 0.1] },
  [ACT.GK_DIVE]: { t: [0, 0.18, 0.42, 0.74, 1],
    y: [0, 0.35, -0.5, -0.56, 0], roll: [0.35, 1.2, 1.5, 1.45, 0], armR: [-2.2, -2.95, -2.95, -2.4, 0], armL: [-2.2, -2.85, -2.8, -2.2, 0], elbR: [-0.2, 0, 0, -0.4, -0.3], elbL: [-0.2, 0, -0.1, -0.5, -0.3],
    hipR: [-0.3, 0, 0.1, -0.3, 0], kneeR: [0.7, 0.2, 0.2, 0.7, 0.1], hipL: [0.1, 0.3, 0.2, -0.4, 0], hipLZ: [0.3, 0.45, 0.25, 0.1, 0], kneeL: [0.3, 0.5, 0.4, 0.8, 0.1], sRoll: [0.1, 0.2, 0, 0, 0] },
  [ACT.GK_THROW]: { t: [0, 0.3, 0.6, 1], armR: [0.6, -2.7, -1.0, 0], armRZ: [0.4, 0.2, 0, 0.2], elbR: [-1.0, -0.2, -0.1, -0.3], armL: [-1.3, -0.6, 0.3, 0], sYaw: [0.6, -0.3, -0.4, 0], sPitch: [-0.2, 0.2, 0.3, 0], hipL: [-0.5, -0.4, -0.2, 0], hipR: [0.4, 0.4, 0.2, 0] },
  [ACT.JOY_ARMS]: { t: [0, 0.12, 0.35, 0.6, 0.85, 1], armR: [-1, -2.8, -2.7, -2.9, -2.8, 0], armL: [-1, -2.8, -2.9, -2.7, -2.8, 0], armRZ: [0.4, 0.6, 0.3, 0.7, 0.4, 0.2], armLZ: [0.4, 0.6, 0.7, 0.3, 0.4, 0.2], elbR: [-0.3, -0.1, -0.1, -0.1, -0.1, -0.3], elbL: [-0.3, -0.1, -0.1, -0.1, -0.1, -0.3], sPitch: [0, -0.3, -0.25, -0.3, -0.2, 0], hPitch: [0, -0.4, -0.3, -0.4, -0.3, 0] },
  [ACT.JOY_FIST]: { t: [0, 0.18, 0.36, 0.54, 0.72, 1], armR: [-1, -2.6, -1.3, -2.6, -1.3, 0], elbR: [-0.6, -0.4, -1.9, -0.4, -1.9, -0.3], sPitch: [0, -0.1, 0.25, -0.1, 0.25, 0], y: [0, 0.12, -0.05, 0.12, -0.05, 0], kneeR: [0.2, 0.1, 0.6, 0.1, 0.6, 0.1], kneeL: [0.2, 0.1, 0.6, 0.1, 0.6, 0.1] },
  [ACT.JOY_JUMP]: { t: [0, 0.14, 0.28, 0.42, 0.56, 0.7, 1], y: [0, 0.65, 0, 0.65, 0, 0.5, 0], armR: [-1, -2.9, -2.2, -2.9, -2.2, -2.8, 0], armL: [-1, -2.9, -2.2, -2.9, -2.2, -2.8, 0], armRZ: [0.3, 0.4, 0.5, 0.4, 0.5, 0.4, 0.2], armLZ: [0.3, 0.4, 0.5, 0.4, 0.5, 0.4, 0.2], kneeR: [0.6, 0.9, 0.6, 0.9, 0.6, 0.7, 0.1], kneeL: [0.6, 0.3, 0.6, 0.3, 0.6, 0.3, 0.1] },
  [ACT.SAD]: { t: [0, 0.25, 0.85, 1], sPitch: [0, 0.45, 0.5, 0.2], hPitch: [0, 0.5, 0.55, 0.2], armR: [0, -2.5, -2.4, 0], armL: [0, -2.5, -2.4, 0], armRZ: [0.2, 0.5, 0.5, 0.2], armLZ: [0.2, 0.5, 0.5, 0.2], elbR: [-0.3, -2.0, -2.0, -0.3], elbL: [-0.3, -2.0, -2.0, -0.3] },
  [ACT.POKE]: { t: [0, 0.4, 1], hipR: [-0.5, -1.0, 0], kneeR: [0.5, 0.1, 0.1], hipL: [0.2, 0.35, 0], kneeL: [0.4, 0.5, 0.1], sPitch: [0.1, 0.2, 0], armRZ: [0.6, 0.7, 0.2], armLZ: [0.6, 0.7, 0.2] }
};

// mise à plat au chargement : [canal, valeurs] par geste
const FLAT = [];
for (const k in CLIPS) FLAT[k] = { t: CLIPS[k].t, tr: Object.keys(CLIPS[k]).filter((c) => c !== 't').map((c) => [IX[c], CLIPS[k][c]]) };
// permutation gauche/droite
const MIRROR = CH.map((c) => IX[c.replace(/R(Z?)$/, '#$1').replace(/L(Z?)$/, 'R$1').replace('#', 'L')]);
const FLIP = CH.map((c) => (c === 'roll' || c === 'sRoll' || c === 'sYaw' ? -1 : 1));

const s01 = (x) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };

/* Course et repos. ph : phase de foulée, sp : vitesse, time : horloge. */
export function basePose(out, ph, sp, time, seed, lean, turn) {
  const r = Math.min(1, sp / 8.5), w = Math.min(1, sp / 1.4), i = 1 - w;
  const s = Math.sin(ph), c = Math.cos(ph), A = (0.3 + 0.75 * r) * w;
  const br = Math.sin(time * 1.9 + seed) * i, sh = Math.sin(time * 0.6 + seed * 3) * i;
  out[0] = (Math.abs(c) * 0.09 - 0.05) * r + br * 0.012 - 0.03 * i;
  out[1] = 0.05 * w + 0.14 * r + lean; out[2] = turn;
  out[3] = 0.06 + 0.06 * r + br * 0.025; out[4] = s * 0.2 * r; out[5] = sh * 0.03;
  out[6] = s * A - 0.06 * i; out[7] = 0.05 + 0.04 * i; out[8] = 0.12 + (Math.max(0, -c) * 1.45 + 0.1) * r + 0.02 * i;
  out[9] = -s * A - 0.06 * i; out[10] = 0.05 + 0.04 * i; out[11] = 0.12 + (Math.max(0, c) * 1.45 + 0.1) * r + 0.02 * i;
  out[12] = -s * (0.25 + 0.75 * r) * w; out[13] = 0.16 + 0.06 * r; out[14] = -0.3 - 1.1 * r;
  out[15] = s * (0.25 + 0.75 * r) * w; out[16] = 0.16 + 0.06 * r; out[17] = -0.3 - 1.1 * r;
  out[18] = 0; out[19] = 0;
}

/* Pose d'élan : jambe d'action armée derrière, proportionnelle à la charge. */
export function windPose(out, k, side) {
  const put = (c, v) => { const n = side < 0 ? MIRROR[IX[c]] : IX[c]; out[n] += ((side < 0 ? FLIP[IX[c]] : 1) * v - out[n]) * k; };
  put('hipR', 0.95); put('kneeR', 1.35); put('sYaw', 0.4); put('sPitch', 0.15); put('armL', -0.7); put('armLZ', 0.9); put('armR', 0.7); put('armRZ', 0.6);
}

/* Gardien ballon en mains. */
export function holdPose(out) { out[12] = out[15] = -1.15; out[13] = out[16] = -0.08; out[14] = out[17] = -0.95; }

/* Fond le geste en cours par-dessus la pose de base. */
export function actPose(out, act, actT, side) {
  const f = FLAT[act];
  if (!f) return;
  const u = Math.min(1, actT / ACT_DUR[act]);
  const w = Math.min(1, 0.45 + actT / 0.09) * s01((1 - u) / 0.22);
  let i = 0;
  while (i < f.t.length - 2 && u > f.t[i + 1]) i++;
  const a = s01((u - f.t[i]) / (f.t[i + 1] - f.t[i]));
  for (const [ch, v] of f.tr) {
    const val = v[i] + (v[i + 1] - v[i]) * a, n = side < 0 ? MIRROR[ch] : ch;
    out[n] += ((side < 0 ? FLIP[ch] * val : val) - out[n]) * w;
  }
}
