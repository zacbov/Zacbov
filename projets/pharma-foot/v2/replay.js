/* Ralenti des buts : tampon circulaire à 30 Hz, préalloué une fois pour toutes.
   Aucune allocation pendant l'enregistrement ni pendant la lecture. */

import { RULES as R, PLAYER as P } from './config.js';
import { lerp, angDelta, clamp } from './state.js';

const HZ = 30, CAP = 130, STRIDE = 4;   // x, z, face, anim par joueur

export function createRecorder(maxPlayers) {
  return {
    hz: HZ,
    ball: new Float32Array(CAP * 3),
    pl: new Float32Array(CAP * maxPlayers * STRIDE),
    maxPlayers,
    count: 0, head: 0, acc: 0,
    playing: false, t: 0, from: 0, side: 1,
    reset() { this.count = 0; this.head = 0; this.acc = 0; this.playing = false; }
  };
}

export function record(rec, m, dt) {
  rec.acc += dt;
  if (rec.acc < 1 / HZ) return;
  rec.acc = 0;
  const i = rec.head;
  rec.ball[i * 3] = m.ball.p.x; rec.ball[i * 3 + 1] = m.ball.p.y; rec.ball[i * 3 + 2] = m.ball.p.z;
  const base = i * rec.maxPlayers * STRIDE;
  const n = Math.min(m.players.length, rec.maxPlayers);
  for (let k = 0; k < n; k++) {
    const p = m.players[k], o = base + k * STRIDE;
    rec.pl[o] = p.pos.x; rec.pl[o + 1] = p.pos.z; rec.pl[o + 2] = p.face; rec.pl[o + 3] = p.anim;
  }
  rec.head = (i + 1) % CAP;
  if (rec.count < CAP) rec.count++;
}

export function startReplay(rec, m) {
  if (rec.count < 25) return false;
  rec.len = Math.min(rec.count - 1, R.REPLAY_LEN);
  rec.from = (rec.head - 1 - rec.len + CAP * 2) % CAP;
  rec.t = 0;
  rec.playing = true;
  rec.side = m.scorer ? (m.scorer.team === 0 ? 1 : -1) : 1;
  return true;
}

/* Applique l'image interpolée à l'état (positions seulement : la physique
   est en pause). Renvoie true quand le ralenti est terminé. */
export function stepReplay(rec, m, dt) {
  rec.t += dt * R.REPLAY_RATE;
  const f = rec.t * HZ;
  const i0 = Math.floor(f);
  if (i0 >= rec.len - 1) { rec.playing = false; rec.reset(); return true; }
  const a = f - i0;
  const A = (rec.from + i0) % CAP, Bi = (rec.from + i0 + 1) % CAP;
  m.ball.p.x = lerp(rec.ball[A * 3], rec.ball[Bi * 3], a);
  m.ball.p.y = lerp(rec.ball[A * 3 + 1], rec.ball[Bi * 3 + 1], a);
  m.ball.p.z = lerp(rec.ball[A * 3 + 2], rec.ball[Bi * 3 + 2], a);
  const ba = A * rec.maxPlayers * STRIDE, bb = Bi * rec.maxPlayers * STRIDE;
  const n = Math.min(m.players.length, rec.maxPlayers);
  for (let k = 0; k < n; k++) {
    const p = m.players[k], oa = ba + k * STRIDE, ob = bb + k * STRIDE;
    const ax = rec.pl[oa], az = rec.pl[oa + 1];
    const bx = rec.pl[ob], bz = rec.pl[ob + 1];
    p.pos.x = lerp(ax, bx, a); p.pos.z = lerp(az, bz, a);
    // vitesse dérivée, bornée en NORME : deux images peuvent encadrer un replacement
    let vx = (bx - ax) * HZ, vz = (bz - az) * HZ;
    const vl = Math.sqrt(vx * vx + vz * vz);
    if (vl > P.VMAX) { const k = P.VMAX / vl; vx *= k; vz *= k; }
    p.vel.x = vx; p.vel.z = vz;
    p.face = rec.pl[oa + 2] + angDelta(rec.pl[ob + 2], rec.pl[oa + 2]) * a;
    p.anim = rec.pl[oa + 3];
  }
  return false;
}
