/* Ralenti des buts : tampon circulaire à 30 Hz préalloué, rejoué sous trois
   angles — LARGE, puis VUE DU BUTEUR, puis FILET. Les gestes sont enregistrés
   avec les positions. */

import { PLAYER as P } from './config.js';
import { lerp, angDelta } from './state.js';

const HZ = 30, CAP = 150, STRIDE = 7;   // x, z, face, anim, geste, temps du geste, côté

/* Les trois plans. from/to : secondes avant/après le but ; rate : vitesse. */
export const ANGLES = [
  { name: 'LARGE', view: 'wide', from: 2.4, to: 0.45, rate: 0.8 },
  { name: 'VUE DU BUTEUR', view: 'pov', from: 1.1, to: 0.2, rate: 0.6 },
  { name: 'FILET', view: 'net', from: 0.8, to: 0.6, rate: 0.4 }
];

export function createRecorder(maxPlayers) {
  return {
    ball: new Float32Array(CAP * 3), pl: new Float32Array(CAP * maxPlayers * STRIDE),
    maxPlayers, count: 0, head: 0, acc: 0,
    goalAt: 0,              // numéro absolu de l'image du but
    total: 0,               // images écrites depuis la remise à zéro
    playing: false, pass: 0, cur: 0, stop: 0, side: 1, scorer: null, cut: false,
    reset() { this.count = 0; this.head = 0; this.acc = 0; this.total = 0; this.goalAt = 0; this.playing = false; }
  };
}

export function record(rec, m, dt) {
  rec.acc += dt;
  if (rec.acc < 1 / HZ) return;
  rec.acc -= 1 / HZ;
  const i = rec.head, b = m.ball.p;
  rec.ball[i * 3] = b.x; rec.ball[i * 3 + 1] = b.y; rec.ball[i * 3 + 2] = b.z;
  const base = i * rec.maxPlayers * STRIDE, n = Math.min(m.players.length, rec.maxPlayers);
  for (let k = 0; k < n; k++) {
    const p = m.players[k], o = base + k * STRIDE;
    rec.pl[o] = p.pos.x; rec.pl[o + 1] = p.pos.z; rec.pl[o + 2] = p.face; rec.pl[o + 3] = p.anim;
    rec.pl[o + 4] = p.act; rec.pl[o + 5] = p.actT; rec.pl[o + 6] = p.actSide;
  }
  rec.head = (i + 1) % CAP; rec.total++;
  if (rec.count < CAP) rec.count++;
}

export function markGoal(rec) { rec.goalAt = rec.total; }

function setPass(rec, n) {
  const a = ANGLES[n], first = rec.total - rec.count;
  rec.pass = n; rec.cut = true;
  // la vue du buteur part de la frappe, même lointaine
  const from = a.view === 'pov' ? Math.max(a.from, rec.shotAgo + 0.35) : a.from;
  rec.cur = Math.max(first, rec.goalAt - from * HZ);
  rec.stop = Math.min(rec.total - 2, rec.goalAt + a.to * HZ);
  return rec.stop - rec.cur > 8;
}

export function startReplay(rec, m) {
  if (rec.count < 25 || !rec.goalAt) return false;
  const s = m.scorer;
  rec.scorer = s && s.team === m.lastGoalTeam ? s : null;
  rec.shotAgo = rec.scorer && m.ball.shooter === s ? Math.min(1.6, m.goalTime - m.ball.shooterT) : 0;
  rec.side = Math.sign(rec.ball[((rec.head - 1 + CAP) % CAP) * 3]) || 1;   // côté du but marqué
  rec.playing = true;
  return setPass(rec, 0);
}

/* Plan suivant ; renvoie true quand il n'y en a plus. */
export function nextAngle(rec) {
  let n = rec.pass + 1;
  if (n === 1 && !rec.scorer) n = 2;
  if (n >= ANGLES.length || !setPass(rec, n)) { rec.playing = false; rec.reset(); return true; }
  return false;
}

export function stepReplay(rec, m, dt) {
  if (rec.cur >= rec.stop && nextAngle(rec)) return true;
  rec.cur += dt * HZ * ANGLES[rec.pass].rate;
  const f = Math.min(rec.cur, rec.stop), i0 = Math.floor(f), a = f - i0;
  const A = i0 % CAP, Bi = (i0 + 1) % CAP, bp = m.ball.p, bv = m.ball.v;
  const ox = bp.x, oy = bp.y, oz = bp.z;
  bp.x = lerp(rec.ball[A * 3], rec.ball[Bi * 3], a);
  bp.y = lerp(rec.ball[A * 3 + 1], rec.ball[Bi * 3 + 1], a);
  bp.z = lerp(rec.ball[A * 3 + 2], rec.ball[Bi * 3 + 2], a);
  if (dt > 0 && !rec.cut) { bv.x = (bp.x - ox) / dt; bv.y = (bp.y - oy) / dt; bv.z = (bp.z - oz) / dt; }
  const ba = A * rec.maxPlayers * STRIDE, bb = Bi * rec.maxPlayers * STRIDE;
  const n = Math.min(m.players.length, rec.maxPlayers);
  for (let k = 0; k < n; k++) {
    const p = m.players[k], q = ba + k * STRIDE, r = bb + k * STRIDE, R = rec.pl;
    p.pos.x = lerp(R[q], R[r], a); p.pos.z = lerp(R[q + 1], R[r + 1], a);
    let vx = (R[r] - R[q]) * HZ, vz = (R[r + 1] - R[q + 1]) * HZ;
    const vl = Math.sqrt(vx * vx + vz * vz);
    if (vl > P.VMAX) { vx *= P.VMAX / vl; vz *= P.VMAX / vl; }
    p.vel.x = vx; p.vel.z = vz;
    p.face = R[q + 2] + angDelta(R[r + 2], R[q + 2]) * a;
    p.anim = lerp(R[q + 3], R[r + 3], a);
    p.act = R[q + 4]; p.actSide = R[q + 6];
    p.actT = R[r + 4] === R[q + 4] && R[r + 5] >= R[q + 5] ? lerp(R[q + 5], R[r + 5], a) : R[q + 5];
    p.stun = 0; p.tackleT = 0; p.charging = false;
  }
  return false;
}
