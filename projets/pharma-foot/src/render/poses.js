/* Animation des joueurs. Trois sources, de la plus réelle à la plus fabriquée :
   1. captures de mouvement (course, frappes, passes, sauts, chutes, rotations) ;
   2. captures + pied posé sur le ballon par le calcul (gestes techniques) ;
   3. poses-clés pour ce qu'aucune capture libre ne fournit (tacle, plongeon,
      célébrations bras levés) — voir KEYS.

   Conventions des poses-clés : hanche/épaule < 0 = membre vers l'avant ; genou
   > 0 et coude < 0 = plié ; « Z » = écart vers l'extérieur ; pitch > 0 = penché
   en avant ; roll > 0 = basculé à droite. R = jambe d'action, L = jambe d'appui
   (inversées pour un geste du pied gauche). */

import { ACT, ACT_DUR } from '../game/acts.js';
import { B, J, CLIPS, UPPER, ARMS, makePose, sample, mix, mixBones, qmul, qmix, qeuler } from './modele.js';

export const CH = ['y', 'pitch', 'roll', 'sPitch', 'sYaw', 'sRoll',
  'hipR', 'hipRZ', 'kneeR', 'hipL', 'hipLZ', 'kneeL',
  'armR', 'armRZ', 'elbR', 'armL', 'armLZ', 'elbL', 'hPitch', 'hYaw'];
export const N = CH.length;
const IX = Object.fromEntries(CH.map((c, i) => [c, i]));

/* t : instants normalisés (0 = début, 1 = fin) ; chaque canal donne une valeur par instant. */
const KEYS = {
  [ACT.HEADER]: { t: [0, 0.3, 0.6, 1],
    sPitch: [-0.55, 0.55, 0.35, 0], hPitch: [-0.4, 0.5, 0.2, 0], hipR: [0.6, 0.1, 0.1, 0], hipL: [0.4, 0.2, 0.1, 0],
    kneeR: [1.1, 0.7, 0.3, 0.1], kneeL: [0.9, 0.6, 0.3, 0.1], armR: [-0.8, 0.5, 0.2, 0], armL: [-0.8, 0.5, 0.2, 0], armRZ: [1.1, 0.9, 0.5, 0.2], armLZ: [1.1, 0.9, 0.5, 0.2] },
  [ACT.CONTROL]: { t: [0, 0.35, 1], hipR: [-0.35, -0.6, 0], hipRZ: [0.2, 0.25, 0], kneeR: [0.5, 0.75, 0.1], armRZ: [0.5, 0.5, 0.2], armLZ: [0.5, 0.5, 0.2], hPitch: [0.35, 0.35, 0] },
  [ACT.CHEST]: { t: [0, 0.35, 1], sPitch: [-0.35, -0.5, 0.05], y: [0.1, 0.02, 0], armR: [0.5, 0.6, 0], armL: [0.5, 0.6, 0], armRZ: [0.9, 1.0, 0.2], armLZ: [0.9, 1.0, 0.2], kneeR: [0.4, 0.5, 0.1], kneeL: [0.4, 0.5, 0.1], hPitch: [0.3, 0.6, 0.1] },
  [ACT.SLIDE]: { t: [0, 0.16, 0.7, 1],
    y: [-0.2, -0.6, -0.6, 0], pitch: [-0.3, -1.02, -0.95, 0.05], hipR: [-0.6, -0.42, -0.38, 0], kneeR: [0.4, 0.03, 0.08, 0.2],
    hipL: [0, -0.75, -0.7, 0], hipLZ: [0.1, 0.4, 0.4, 0], kneeL: [0.6, 1.75, 1.7, 0.2], sPitch: [0.1, 0.4, 0.45, 0.1],
    armR: [0.3, 1.0, 1.0, 0], armRZ: [0.5, 0.5, 0.5, 0.2], armL: [-0.4, -0.9, -0.7, 0], armLZ: [0.8, 1.1, 1.0, 0.2] },
  [ACT.CALL]: { t: [0, 0.2, 0.4, 0.6, 0.8, 1], armL: [-1.5, -2.9, -2.9, -2.9, -2.9, 0], armLZ: [0.3, 0.1, 0.45, 0.05, 0.4, 0.2], elbL: [-0.3, -0.1, -0.1, -0.1, -0.1, -0.3] },
  [ACT.GK_CATCH]: { t: [0, 0.4, 1], armR: [-1.7, -1.35, -1.2], armL: [-1.7, -1.35, -1.2], armRZ: [0, -0.15, -0.1], armLZ: [0, -0.15, -0.1], elbR: [-0.2, -0.9, -0.9], elbL: [-0.2, -0.9, -0.9], sPitch: [0.1, 0.25, 0.05], kneeR: [0.4, 0.5, 0.1], kneeL: [0.4, 0.5, 0.1] },
  [ACT.GK_PARRY]: { t: [0, 0.3, 1], y: [0.15, 0.3, 0], roll: [0.2, 0.45, 0], armR: [-2.5, -2.8, 0], armRZ: [0.5, 0.7, 0.2], elbR: [-0.1, 0, -0.3], armL: [-2.4, -2.5, 0], armLZ: [0, 0, 0.2], hipL: [0.1, 0.1, 0], hipLZ: [0.3, 0.4, 0], kneeR: [0.6, 0.3, 0.1] },
  [ACT.GK_DIVE]: { t: [0, 0.18, 0.42, 0.74, 1],
    y: [0, 0.35, -0.5, -0.56, 0], roll: [0.35, 1.2, 1.5, 1.45, 0], armR: [-2.2, -2.95, -2.95, -2.4, 0], armL: [-2.2, -2.85, -2.8, -2.2, 0], elbR: [-0.2, 0, 0, -0.4, -0.3], elbL: [-0.2, 0, -0.1, -0.5, -0.3],
    hipR: [-0.3, 0, 0.1, -0.3, 0], kneeR: [0.7, 0.2, 0.2, 0.7, 0.1], hipL: [0.1, 0.3, 0.2, -0.4, 0], hipLZ: [0.3, 0.45, 0.25, 0.1, 0], kneeL: [0.3, 0.5, 0.4, 0.8, 0.1], sRoll: [0.1, 0.2, 0, 0, 0] },
  [ACT.JOY_ARMS]: { t: [0, 0.12, 0.35, 0.6, 0.85, 1], armR: [-1, -2.8, -2.7, -2.9, -2.8, 0], armL: [-1, -2.8, -2.9, -2.7, -2.8, 0], armRZ: [0.4, 0.6, 0.3, 0.7, 0.4, 0.2], armLZ: [0.4, 0.6, 0.7, 0.3, 0.4, 0.2], elbR: [-0.3, -0.1, -0.1, -0.1, -0.1, -0.3], elbL: [-0.3, -0.1, -0.1, -0.1, -0.1, -0.3], sPitch: [0, -0.3, -0.25, -0.3, -0.2, 0], hPitch: [0, -0.4, -0.3, -0.4, -0.3, 0] },
  [ACT.JOY_FIST]: { t: [0, 0.18, 0.36, 0.54, 0.72, 1], armR: [-1, -2.6, -1.3, -2.6, -1.3, 0], elbR: [-0.6, -0.4, -1.9, -0.4, -1.9, -0.3], sPitch: [0, -0.1, 0.25, -0.1, 0.25, 0], y: [0, 0.12, -0.05, 0.12, -0.05, 0], kneeR: [0.2, 0.1, 0.6, 0.1, 0.6, 0.1], kneeL: [0.2, 0.1, 0.6, 0.1, 0.6, 0.1] },
  [ACT.SAD]: { t: [0, 0.25, 0.85, 1], sPitch: [0, 0.45, 0.5, 0.2], hPitch: [0, 0.5, 0.55, 0.2], armR: [0, -2.5, -2.4, 0], armL: [0, -2.5, -2.4, 0], armRZ: [0.2, 0.5, 0.5, 0.2], armLZ: [0.2, 0.5, 0.5, 0.2], elbR: [-0.3, -2.0, -2.0, -0.3], elbL: [-0.3, -2.0, -2.0, -0.3] },
  [ACT.POKE]: { t: [0, 0.4, 1], hipR: [-0.5, -1.0, 0], kneeR: [0.5, 0.1, 0.1], hipL: [0.2, 0.35, 0], kneeL: [0.4, 0.5, 0.1], sPitch: [0.1, 0.2, 0], armRZ: [0.6, 0.7, 0.2], armLZ: [0.6, 0.7, 0.2] }
};

// mise à plat au chargement : [canal, valeurs] par geste
const FLAT = [];
for (const k in KEYS) FLAT[k] = { t: KEYS[k].t, tr: Object.keys(KEYS[k]).filter((c) => c !== 't').map((c) => [IX[c], KEYS[k][c]]) };
// permutation gauche/droite
const MIRROR = CH.map((c) => IX[c.replace(/R(Z?)$/, '#$1').replace(/L(Z?)$/, 'R$1').replace('#', 'L')]);
const FLIP = CH.map((c) => (c === 'roll' || c === 'sRoll' || c === 'sYaw' ? -1 : 1));

const s01 = (x) => { const t = x < 0 ? 0 : x > 1 ? 1 : x; return t * t * (3 - 2 * t); };

/* ------------------------------------------------------------ course */

/* Vitesse (m/s) à laquelle chaque capture est jouée pure ; entre deux, mélange. */
const GAIT = [['walk', 1.7], ['jog', 4.8], ['run', 7.0], ['sprint', 10.0]];
const TMP = makePose(), TMP2 = makePose();
const TAU = Math.PI * 2;

export function runPose(out, anim, sp, time, seed, backwards) {
  const ph = (backwards ? -anim : anim) / TAU + 0.25;
  let i = 0;
  while (i < GAIT.length - 2 && sp > GAIT[i + 1][1]) i++;
  sample(out, GAIT[i][0], ph);
  sample(TMP, GAIT[i + 1][0], ph);
  mix(out, TMP, s01((sp - GAIT[i][1]) / (GAIT[i + 1][1] - GAIT[i][1])));
  if (sp < 1.7) { sample(TMP, 'idle', time * 30 / CLIPS.idle.n * 0.8 + seed); mix(out, TMP, 1 - s01(sp / 1.5)); }
}

/* ------------------------------------------------------------ poses-clés */

// remet les bras (écartés au repos) le long du corps, et le corps d'aplomb
function down(a, b) {
  const x = J[b * 3] - J[a * 3], y = J[b * 3 + 1] - J[a * 3 + 1], z = J[b * 3 + 2] - J[a * 3 + 2], l = Math.hypot(x, y, z);
  const q = [z / l, 0, -x / l, 1 - y / l], n = Math.hypot(...q); // rotation de (x,y,z) vers (0,-1,0)
  return new Float32Array(q.map((v) => v / n));
}
const LIMB = [
  [B.armR, B.foreR, B.handR, -1, 12, 13, 14], [B.armL, B.foreL, B.handL, 1, 15, 16, 17],
  [B.thighR, B.shinR, B.footR, -1, 6, 7, 8], [B.thighL, B.shinL, B.footL, 1, 9, 10, 11]
].map((l) => ({ a: l[0], b: l[1], s: l[3], x: l[4], z: l[5], k: l[6], A: down(l[0], l[1]), F: down(l[1], l[2]) }));
const E1 = new Float32Array(4), E2 = new Float32Array(4), E3 = new Float32Array(4), CJ = new Float32Array(4);

/* Applique 20 canaux sur le squelette ; use[canal] dit lesquels comptent. */
function channels(P, c, use, w) {
  const q = P.q;
  if (use[1] || use[2]) { qeuler(E1, 0, c[1], 0, c[2]); qmix(q, 0, E1, 0, w); }
  if (use[0]) P.hy += (J[1] * (0.96 + c[0] / (c[0] < 0 ? 0.76 : 0.98)) - P.hy) * w;
  if (use[3] || use[4] || use[5]) { qeuler(E1, 0, c[3] / 2, c[4] / 2, c[5] / 2); qmix(q, B.spine * 4, E1, 0, w); qmix(q, B.chest * 4, E1, 0, w); }
  if (use[18] || use[19]) { qeuler(E1, 0, c[18] / 2, c[19] / 2, 0); qmix(q, B.neck * 4, E1, 0, w); qmix(q, B.head * 4, E1, 0, w); }
  for (const l of LIMB) {
    if (use[l.x] || use[l.z] || use[l.k]) {
      qeuler(E1, 0, c[l.x], 0, c[l.z] * l.s); qmul(E2, 0, E1, 0, l.A, 0); qmix(q, l.a * 4, E2, 0, w);
      // avant-bras : pli dans l'axe du membre remis droit
      CJ[0] = -l.A[0]; CJ[1] = -l.A[1]; CJ[2] = -l.A[2]; CJ[3] = l.A[3];
      qeuler(E1, 0, c[l.k], 0, 0); qmul(E2, 0, CJ, 0, E1, 0); qmul(E3, 0, E2, 0, l.F, 0); qmix(q, l.b * 4, E3, 0, w);
    }
  }
}
const CV = new Float32Array(N), USE = new Uint8Array(N);
function keyed(P, act, u, side, w) {
  const f = FLAT[act]; if (!f) return;
  CV.fill(0); USE.fill(0);
  CV[13] = CV[16] = 0.12; CV[14] = CV[17] = -0.25; CV[8] = CV[11] = 0.08;
  let i = 0; while (i < f.t.length - 2 && u > f.t[i + 1]) i++;
  const a = s01((u - f.t[i]) / (f.t[i + 1] - f.t[i]));
  for (const [ch, v] of f.tr) { const n = side < 0 ? MIRROR[ch] : ch; CV[n] = (v[i] + (v[i + 1] - v[i]) * a) * (side < 0 ? FLIP[ch] : 1); USE[n] = 1; }
  channels(P, CV, USE, w);
}

/* ------------------------------------------------------------ gestes captés
   clip, instant de départ (s dans la capture), vitesse de lecture, entrée et
   sortie du fondu (s), et si seul le haut du corps est pris. */
const TAKE = {
  [ACT.KICK]: { c: 'kick', from: 0.35, rate: 1.1, out: 0.2 },
  [ACT.PASS]: { c: 'pass', from: 0.36, rate: 1.15, out: 0.18 },
  [ACT.VOLLEY]: { c: 'kick2', from: 0.34, rate: 1.0, out: 0.2 },
  [ACT.FALL]: { c: 'fall', from: 0.12, rate: 1.45, out: 0.34 },
  [ACT.GK_THROW]: { c: 'throw', from: 0.28, rate: 1.0, out: 0.2 },
  [ACT.JOY_JUMP]: { c: 'joyjump', from: 0.15, rate: 1.15, out: 0.25, loop: 0.95 },
  [ACT.STUMBLE]: { c: 'stumble', from: 0, rate: 1.35, out: 0.25 },
  [ACT.STEPOVER]: { c: 'feint', from: 0.1, rate: 1.6, out: 0.14, upper: 0.85 },
  [ACT.CROQUETA]: { c: 'feint', from: 0.2, rate: 1.6, out: 0.14, upper: 0.8 },
  [ACT.ELASTICO]: { c: 'feint', from: 0.15, rate: 1.5, out: 0.14, upper: 0.9 },
  [ACT.DRAGBACK]: { c: 'stop', from: 0.25, rate: 1.1, out: 0.16 },
  [ACT.FAKE]: { c: 'kick', from: 0, rate: 1.15, out: 0.24, hold: 0.3 },
  [ACT.ROULETTE]: { c: 'spin', from: 0.12, rate: 1.55, out: 0.14 }
};

/* side > 0 : pied gauche ou sortie à gauche. Les captures sont du pied droit. */
export function actPose(P, act, t, side) {
  if (act < ACT.GK_CATCH || act > ACT.GK_DIVE) side = -side;
  const D = ACT_DUR[act], u = Math.min(1, t / D), T = TAKE[act];
  if (T) {
    let ct = T.from + t * T.rate;
    if (T.loop) ct = T.from + (ct - T.from) % T.loop;
    if (T.hold) ct = Math.min(ct, T.hold);
    sample(TMP2, T.c, ct, side < 0);
    const w = Math.min(1, 0.4 + t / 0.1) * s01((D - t) / T.out);
    if (T.upper) mixBones(P, TMP2, w * T.upper, UPPER); else mix(P, TMP2, w);
    return w;
  }
  const w = Math.min(1, 0.45 + t / 0.09) * s01((1 - u) / 0.22);
  if (act === ACT.HEADER) { sample(TMP2, 'jump', 0.5 + t * 0.95); mix(P, TMP2, w); }
  keyed(P, act, u, side, w);
  return w;
}

/* Élan : la vraie prise d'élan de la capture, d'autant plus armée que la charge monte. */
export function windPose(P, charge, side) {
  sample(TMP2, 'kick', 0.16 + 0.1 * charge, side > 0);
  mix(P, TMP2, 0.45 + 0.4 * charge);
}

/* Port du corps : penché dans l'effort et le virage, bassin tourné vers la
   course, buste rendu de face. */
export function carriage(P, pitch, yaw, roll) {
  qeuler(E1, 0, pitch, yaw, roll); qmul(E2, 0, E1, 0, P.q, 0); for (let i = 0; i < 4; i++) P.q[i] = E2[i];
  if (Math.abs(yaw) < 0.02) return;
  qeuler(E1, 0, 0, -yaw * 0.45, 0);
  for (const b of [B.spine, B.chest]) { qmul(E2, 0, E1, 0, P.q, b * 4); for (let i = 0; i < 4; i++) P.q[b * 4 + i] = E2[i]; }
}
