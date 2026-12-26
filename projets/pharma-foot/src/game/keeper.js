/* Gardien : placement, temps de réaction, puis captation, déviation ou
   plongeon selon la hauteur, la distance et la vitesse du tir. Un tir n'est
   jamais arrêté par simple proximité : il faut que les mains y soient. */

import { FIELD as F, BALL as B } from './config.js';
import { clamp, dist, attackDir, ownX, rnd } from './state.js';
import { ACT, setAct } from './acts.js';
import { ev, take, laneGap, passBall, intercept } from './physics.js';

const IP = { x: 0, z: 0 };
const PRED = { t: 0, z: 0, y: 0 };

function moveTo(p, tx, tz) {
  const dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.12) { p.input.mx = 0; p.input.my = 0; return; }
  const k = d < 1.2 ? Math.max(0.25, d / 1.2) : 1;
  p.input.mx = dx / d * k; p.input.my = dz / d * k;
}

/* Où et quand le ballon croise le plan du gardien. */
function predict(b, x) {
  const t = (x - b.p.x) / (b.v.x || 1e-3);
  PRED.t = t;
  PRED.z = b.p.z + b.v.z * t;
  if (b.spin && b.p.y > 0.5) PRED.z += Math.sign(b.v.x) * b.spin * B.MAGNUS * t * t * 0.5;
  let y = b.p.y + b.v.y * t + B.G * t * t / 2;
  if (y < B.R) y = B.R + Math.abs(y) % 0.8;
  PRED.y = y;
  return PRED;
}

export function updateKeeper(m, p, dt) {
  const b = m.ball, d = attackDir(m, p.team), gx = ownX(m, p.team);
  p.react = Math.max(0, p.react - dt);
  p.gkHold -= dt;
  p.input.mx = 0; p.input.my = 0;

  if (b.owner === p) {
    p.face = d > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (p.gkHold <= 0 && m.phase === 'PLAY') distribute(m, p);
    return;
  }

  const shot = b.shot >= 0 && b.shot !== p.team && !b.owner && b.v.x * -d > 3;
  if (shot) {
    const s = predict(b, p.pos.x);
    if (tryHands(m, p, d)) return;
    if (p.diveT > 0 || p.stun > 0 || s.t < 0 || s.t > 1.8) return;
    if (p.react > 0) return;                                   // il lit la frappe
    if (Math.abs(s.z) > F.GW / 2 + 1.6 || s.y > F.GH + 1) return;   // à côté : il laisse filer
    const dz = s.z - p.pos.z, a = Math.abs(dz);
    if (a > 0.95 && s.t < 0.62 && a < 5.2) {
      p.diveDir = Math.sign(dz);
      p.diveV = clamp((a - 0.9) / Math.max(0.16, s.t), 3, m.aiCfg.gkDive);
      p.diveT = 1.0; p.face = d > 0 ? Math.PI / 2 : -Math.PI / 2;
      setAct(p, ACT.GK_DIVE, p.diveDir * d);
      ev(m, 'gk:dive', { player: p });
      return;
    }
    moveTo(p, p.pos.x, clamp(s.z, -F.GW / 2, F.GW / 2));
    return;
  }
  if (p.diveT > 0 || p.stun > 0) return;

  // sortie dans les pieds ou sur ballon libre
  const near = Math.abs(b.p.x - gx) < F.BOXX && Math.abs(b.p.z) < F.BOXZ / 2;
  const db = dist(p.pos.x, p.pos.z, b.p.x, b.p.z);
  if (near && !b.owner && b.lock < 1) {
    const mine = intercept(b, p, IP), ix = IP.x, iz = IP.z;
    let theirs = 9;
    for (const o of m.players) if (o.team !== p.team && o.stun <= 0) theirs = Math.min(theirs, intercept(b, o, IP));
    if (mine < theirs - 0.1) { moveTo(p, ix, iz); return; }
  }
  const o = b.owner;
  if (near && o && o.team !== p.team) {
    if (db < 1.35 && Math.random() < 2.6 * m.aiCfg.gkSave * dt) {
      o.kickCd = 0.7; o.stun = 0.35;
      take(m, p); setAct(p, ACT.GK_CATCH); p.gkHold = 1;
      saved(m, p, 'smother', 0);
      return;
    }
    const alone = laneGap(m, o.team, o.pos.x, o.pos.z, gx, 0, true) > 2.2;
    if (alone && dist(o.pos.x, o.pos.z, gx, 0) < 13) { moveTo(p, gx + (b.p.x - gx) * 0.6, b.p.z * 0.6); return; }
  }
  // placement sur la bissectrice : il avance quand le ballon s'éloigne
  const L = Math.hypot(b.p.x - gx, b.p.z) || 1, out = clamp(L * 0.1, 0.9, 4);
  moveTo(p, gx + (b.p.x - gx) / L * out, clamp(b.p.z / L * out * 1.25, -F.GW / 2 + 0.6, F.GW / 2 - 0.6));
}

/* Contact mains-ballon pendant un tir. */
function tryHands(m, p, d) {
  const b = m.ball;
  if (p.beaten || b.lock > 0 || p.react > 0) return false;
  if (Math.abs(b.p.x - p.pos.x) > 0.95) return false;
  const diving = p.diveT > 0;
  const hz = p.pos.z + (diving ? p.diveDir * 1.15 : 0);
  if (Math.abs(b.p.z - hz) > (diving ? 1.15 : 1.0) || b.p.y > (diving ? 2.9 : 3.1)) return false;
  const v = Math.hypot(b.v.x, b.v.z);
  if (Math.random() > m.aiCfg.gkSave - clamp((v - 22) * 0.012, 0, 0.22) - (diving ? 0.06 : 0)) { p.beaten = true; return false; }

  const team = b.shot;
  m.stats.onTarget[team]++;
  if (v < (diving ? 23 : 31)) {
    take(m, p); p.gkHold = diving ? 1.5 : 1.0;
    if (!diving) setAct(p, ACT.GK_CATCH);
    saved(m, p, 'catch', v);
  } else {
    // déviation vers l'extérieur
    const side = Math.sign(b.p.z - p.pos.z) || (Math.random() < 0.5 ? -1 : 1);
    b.v.x = d * rnd(2, 6); b.v.z = side * rnd(8, 13); b.v.y = rnd(2, 4.5); b.spin = 0;
    b.lock = 0.2; b.shot = -1; b.lastTouch = p; b.target = null; p.kickCd = 0.5;
    if (!diving) setAct(p, ACT.GK_PARRY, side * d);
    saved(m, p, 'parry', v);
  }
  return true;
}

function saved(m, p, kind, v) {
  p.stats.saves++; m.stats.saves[p.team]++;
  ev(m, 'gk:save', { player: p, kind, speed: v });
}

/* Relance : partenaire démarqué, plutôt court, jamais dans les pieds adverses. */
function distribute(m, p) {
  let best = null, bs = -1e9;
  for (const q of m.players) {
    if (q.team !== p.team || q === p || q.stun > 0) continue;
    const l = dist(p.pos.x, p.pos.z, q.pos.x, q.pos.z);
    const s = Math.min(laneGap(m, p.team, p.pos.x, p.pos.z, q.pos.x, q.pos.z), 6) - Math.abs(l - 18) * 0.08 + (q.call > 0 ? 3 : 0);
    if (s > bs) { bs = s; best = q; }
  }
  passBall(m, p, 0.4, best);
}
