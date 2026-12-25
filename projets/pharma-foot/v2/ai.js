/* IA de champ et de gardien. Produit uniquement des entrées (input.mx/my,
   shoot, pass, tackle) : exactement la même interface qu'une manette, donc un
   joueur humain qui se déconnecte repasse en IA sans rien changer d'autre. */

import { FIELD as F, PLAYER as P, RULES } from './config.js';
import { clamp, lerp, rnd, dist, dist2, attackDir, goalX, ownX } from './state.js';
import { faceX, faceZ, shoot, passBall, startTackle } from './physics.js';

export function teamStats(m) {
  const st = [{ chaser: null, best: 1e9 }, { chaser: null, best: 1e9 }];
  for (const p of m.players) {
    if (p.isGK || p.stun > 0) continue;
    const d = dist2(p.pos.x, p.pos.z, m.ball.p.x, m.ball.p.z);
    if (d < st[p.team].best) { st[p.team].best = d; st[p.team].chaser = p; }
  }
  return st;
}

function nearestOpp(m, p) {
  let best = null, bd = 1e9;
  for (const o of m.players) {
    if (o.team === p.team || o.isGK) continue;
    const d = dist2(p.pos.x, p.pos.z, o.pos.x, o.pos.z);
    if (d < bd) { bd = d; best = o; }
  }
  return { p: best, d: Math.sqrt(bd) };
}

function moveTo(p, tx, tz, boost) {
  const dx = tx - p.pos.x, dz = tz - p.pos.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  if (d < 0.35) { p.input.mx = 0; p.input.my = 0; return; }
  const k = d < 1.6 ? d / 1.6 : 1;
  p.input.mx = (dx / d) * k * (boost || 1);
  p.input.my = (dz / d) * k * (boost || 1);
}

export function updateAI(m, p, dt, st) {
  const b = m.ball, cfg = m.aiCfg;
  p.input.shoot = 0; p.input.pass = 0; p.input.tackle = 0;
  if (p.stun > 0 || p.tackleT > 0) { p.input.mx = 0; p.input.my = 0; return; }
  if (p.isGK) { updateGK(m, p, dt); return; }

  p.ai.t -= dt;
  if (p.ai.t <= 0) {
    p.ai.t = cfg.react * rnd(0.7, 1.4);
    p.ai.ex = rnd(-cfg.err, cfg.err);
    p.ai.ez = rnd(-cfg.err, cfg.err);
  }
  const d = attackDir(m, p.team), gx = goalX(m, p.team);

  if (b.owner === p) {
    const dg = Math.hypot(gx - p.pos.x, p.pos.z);
    const opp = nearestOpp(m, p);
    p.ai.hold -= dt;
    const canShoot = dg < 26 && Math.abs(p.pos.z) < 22;
    if (canShoot && (opp.d < 3.6 || dg < 15) && p.ai.hold <= 0 && Math.random() < cfg.shoot * dt * 3.2) {
      const tz = clamp(rnd(-F.GW / 2 + 1, F.GW / 2 - 1) + p.ai.ez * 0.25, -F.GW / 2 + 0.6, F.GW / 2 - 0.6);
      p.face = Math.atan2(gx - p.pos.x, tz - p.pos.z);
      shoot(m, p, clamp(dg / 30, 0.35, 0.95), false);
      p.ai.hold = 0.6;
      return;
    }
    if (opp.d < 3.0 && Math.random() < dt * 3.6) { passBall(m, p); p.ai.hold = 0.5; return; }
    let tx = gx - d * 6;
    let tz = clamp(p.pos.z * 0.5, -F.H / 2 + 4, F.H / 2 - 4);
    if (opp.p && opp.d < 7) {
      const side = (p.pos.z - opp.p.pos.z) >= 0 ? 1 : -1;
      tz = clamp(p.pos.z + side * 6, -F.H / 2 + 3, F.H / 2 - 3);
    }
    moveTo(p, tx, tz);
    return;
  }

  if (b.owner && b.owner.team === p.team) {
    const adv = clamp(b.p.x + d * 12, -F.W / 2 + 6, F.W / 2 - 6);
    const tx = lerp(p.home.x, adv, 0.7);
    const tz = clamp(p.home.z * 0.85 + b.p.z * 0.15 + p.ai.ez * 0.3, -F.H / 2 + 3, F.H / 2 - 3);
    moveTo(p, tx, tz);
    return;
  }

  const chaser = st[p.team].chaser;
  if (chaser === p) {
    const px = b.p.x + b.v.x * 0.22 + p.ai.ex * 0.35;
    const pz = b.p.z + b.v.z * 0.22 + p.ai.ez * 0.35;
    moveTo(p, px, pz, cfg.press);
    if (b.owner && b.owner.team !== p.team && p.tackleCd <= 0 &&
        dist(p.pos.x, p.pos.z, b.owner.pos.x, b.owner.pos.z) < 2.4) {
      // tacler par derrière, c'est offrir un coup franc : l'IA ne le fait presque jamais
      const o = b.owner;
      const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z;
      const dd = Math.sqrt(dx * dx + dz * dz) || 1;
      const behind = (faceX(o) * dx + faceZ(o) * dz) / dd > 0.4;
      if (Math.random() < (behind ? 0.12 : 1) * dt * 2.6 * cfg.press) startTackle(m, p);
    }
  } else {
    const own = ownX(m, p.team);
    const t = clamp((own - b.p.x) * -d / 40 + 0.35, 0, 0.9);
    const tx = lerp(p.home.x, own + d * 12, t);
    const tz = clamp(p.home.z * 0.7 + b.p.z * 0.3 + p.ai.ez * 0.4, -F.H / 2 + 3, F.H / 2 - 3);
    moveTo(p, tx, tz);
  }
}

function updateGK(m, p, dt) {
  const b = m.ball, d = attackDir(m, p.team);
  const line = ownX(m, p.team) + d * 1.5;
  p.gkHold -= dt;

  if (b.owner === p) {
    p.input.mx = 0; p.input.my = 0;
    p.face = d > 0 ? 0 : Math.PI;
    if (p.gkHold <= 0) passBall(m, p);
    return;
  }

  const toward = (b.v.x * -d) > 4;
  let tz = clamp(b.p.z * 0.6, -F.GW / 2 - 0.8, F.GW / 2 + 0.8);
  let tx = line;
  if (toward) {
    const t = (line - b.p.x) / (b.v.x || 0.001);
    if (t > 0 && t < 2.2) {
      tz = clamp(b.p.z + b.v.z * t, -F.GW / 2 - 1.4, F.GW / 2 + 1.4);
      if (Math.abs(tz - p.pos.z) > 1.6 && p.dive <= 0) p.dive = 0.5;   // plongeon
    }
  }
  const inBox = Math.abs(b.p.x - ownX(m, p.team)) < F.BOXX && Math.abs(b.p.z) < F.BOXZ / 2;
  if (inBox && !b.owner && dist(p.pos.x, p.pos.z, b.p.x, b.p.z) < 9) { tx = b.p.x; tz = b.p.z; }
  else if (inBox && b.owner && b.owner.team !== p.team &&
           dist(p.pos.x, p.pos.z, b.owner.pos.x, b.owner.pos.z) < 6) {
    tx = lerp(line, b.p.x, 0.45); tz = b.p.z * 0.8;
  }
  moveTo(p, tx, tz, toward ? 1.35 : 1);
}
