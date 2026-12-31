/* IA de champ. Un plan d'équipe est recalculé plusieurs fois par seconde :
   il distribue des rôles (presser, couvrir, marquer, se démarquer, soutenir).
   Chaque joueur ne produit ensuite que des entrées, comme une manette : un
   humain qui se déconnecte repasse en IA sans rien changer d'autre. */

import { FIELD as F } from './config.js';
import { clamp, lerp, rnd, dist, attackDir, goalX, ownX } from './state.js';
import { aiSkill } from './skills.js';
import { faceX, faceZ, shoot, passBall, startTackle, pressure, laneGap, intercept } from './physics.js';

export const ROLE = { HOLD: 0, PRESS: 1, COVER: 2, MARK: 3, RUN: 4, SUPPORT: 5, RECEIVE: 6 };
const PLAN_DT = 0.12, HZ = F.H / 2 - 2.5, HX = F.W / 2 - 4;
const IP = { x: 0, z: 0 };

function openness(m, team, x, z) {
  let bd = 1e9;
  for (const o of m.players) if (o.team !== team && !o.isGK) bd = Math.min(bd, dist(x, z, o.pos.x, o.pos.z));
  return bd;
}

/* ------------------------------------------------------------ plan d'équipe */
export function updatePlans(m, dt) {
  m.planT -= dt;
  if (m.planT > 0) return;
  m.planT = PLAN_DT;
  const b = m.ball, own = b.owner || b.target;
  for (let team = 0; team < 2; team++) {
    const us = m.players.filter((p) => p.team === team && !p.isGK && p.stun <= 0);
    if (own && own.team === team) attack(m, team, us, own); else defend(m, team, us);
  }
}

function defend(m, team, us) {
  const b = m.ball, o = b.owner, gx = ownX(m, team), d = attackDir(m, team);
  for (const p of us) {
    p.ai.eta = o ? dist(p.pos.x, p.pos.z, o.pos.x, o.pos.z) / 9 : intercept(b, p, IP);
    if (p.ai.role === ROLE.PRESS) p.ai.eta -= 0.15;          // évite que deux joueurs se relaient sans fin
    p.ai.mark = null;
  }
  us.sort((a, c) => a.ai.eta - c.ai.eta);
  const free = us.slice();
  const presser = free.shift();
  if (presser) presser.ai.role = ROLE.PRESS;
  // le gardien adverse tient le ballon : on se replace, on ne le presse pas
  if (o && o.isGK && presser) { free.unshift(presser); presser.ai.role = ROLE.HOLD; }
  else if (free.length) {
    const c = free.shift(); c.ai.role = ROLE.COVER;
    const x = o ? o.pos.x : b.p.x, z = o ? o.pos.z : b.p.z, l = Math.hypot(gx - x, z) || 1;
    const back = Math.min(5, l * 0.4);
    c.ai.x = x + (gx - x) / l * back; c.ai.z = z - z / l * back;
  }
  // marquage : les adversaires les plus proches de notre but d'abord
  const threats = m.players.filter((q) => q.team !== team && !q.isGK && q !== o)
    .sort((a, c) => (a.pos.x - c.pos.x) * d);
  for (const q of threats) {
    if (!free.length) break;
    let bi = 0, bd = 1e9;
    free.forEach((p, i) => { const l = dist(p.pos.x, p.pos.z, q.pos.x, q.pos.z); if (l < bd) { bd = l; bi = i; } });
    const p = free.splice(bi, 1)[0];
    p.ai.role = ROLE.MARK; p.ai.mark = q;
    const l = Math.hypot(gx - q.pos.x, q.pos.z) || 1, g = Math.min(2.4, l * 0.3);
    p.ai.x = q.pos.x + (gx - q.pos.x) / l * g + (b.p.x - q.pos.x) * 0.06;
    p.ai.z = q.pos.z - q.pos.z / l * g + (b.p.z - q.pos.z) * 0.1;
  }
  for (const p of free) { p.ai.role = ROLE.HOLD; p.ai.x = lerp(p.home.x, b.p.x, 0.35); p.ai.z = p.home.z * 0.8 + b.p.z * 0.2; }
}

function attack(m, team, us, carrier) {
  const d = attackDir(m, team);
  const mates = us.filter((p) => p !== carrier);
  let sup = null, bd = 1e9;
  for (const p of mates) {
    if (p.isHuman) continue;
    const l = dist(p.pos.x, p.pos.z, carrier.pos.x, carrier.pos.z) - (p.ai.role === ROLE.SUPPORT ? 3 : 0);
    if (l < bd) { bd = l; sup = p; }
  }
  for (const p of mates) {
    if (p.isHuman) continue;
    const role = p === sup && mates.length > 1 ? ROLE.SUPPORT : ROLE.RUN;
    p.ai.runT -= PLAN_DT;
    if (p.ai.role === role && p.ai.runT > 0 && dist(p.pos.x, p.pos.z, p.ai.x, p.ai.z) > 1.2) continue;
    p.ai.role = role;
    // cherche l'espace libre : loin des adversaires, vers l'avant, joignable en passe
    let best = -1e9;
    const cx = role === ROLE.SUPPORT ? carrier.pos.x : p.pos.x;
    for (let i = 0; i < 16; i++) {
      const fwd = role === ROLE.SUPPORT ? rnd(-6, 7) : rnd(-3, 15);
      const z0 = role === ROLE.SUPPORT ? carrier.pos.z : p.pos.z;
      const x = clamp(cx + fwd * d, -HX, HX), z = clamp(z0 + rnd(-13, 13), -HZ, HZ);
      const dc = dist(x, z, carrier.pos.x, carrier.pos.z);
      if (dc < 6) continue;
      let s = Math.min(openness(m, team, x, z), 9) + (x - carrier.pos.x) * d * (role === ROLE.RUN ? 0.2 : 0.05);
      s += Math.min(laneGap(m, team, carrier.pos.x, carrier.pos.z, x, z), 3) * 1.2 - Math.abs(dc - 14) * 0.12;
      for (const q of mates) if (q !== p) s -= Math.max(0, 9 - dist(x, z, q.ai.x, q.ai.z)) * 0.6;
      if (s > best) { best = s; p.ai.x = x; p.ai.z = z; }
    }
    p.ai.runT = rnd(1.1, 2.2);
  }
}

/* ------------------------------------------------------------ joueur */
function moveTo(p, tx, tz, sprintFar) {
  const dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.35) { p.input.mx = 0; p.input.my = 0; return; }
  const k = d < 1.6 ? d / 1.6 : 1;
  p.input.mx = dx / d * k; p.input.my = dz / d * k;
  p.input.sprint = sprintFar && d > 5 && p.stam > 0.35 ? 1 : 0;
}

export function updateAI(m, p, dt) {
  const b = m.ball, cfg = m.aiCfg, inp = p.input;
  inp.shoot = 0; inp.pass = 0; inp.tackle = 0; inp.skill = 0; inp.sprint = 0; inp.mx = 0; inp.my = 0;
  if (p.stun > 0 || p.tackleT > 0 || p.skill) return;

  p.ai.t -= dt;
  const think = p.ai.t <= 0;
  if (think) { p.ai.t = cfg.react * rnd(0.7, 1.4); p.ai.ex = rnd(-cfg.err, cfg.err); p.ai.ez = rnd(-cfg.err, cfg.err); }

  if (b.owner === p) { carry(m, p, dt, think); return; }
  p.ai.wind = 0;

  // passe pour lui : il attaque le ballon
  if (b.target === p && !b.owner) { intercept(b, p, IP); moveTo(p, IP.x, IP.z, true); return; }

  switch (p.ai.role) {
    case ROLE.PRESS: {
      const o = b.owner;
      if (!o) { intercept(b, p, IP); moveTo(p, IP.x + p.ai.ex * 0.15, IP.z + p.ai.ez * 0.15, true); break; }
      if (o.team === p.team) break;
      // vise l'avant du porteur, côté but, plutôt que ses talons
      const d = attackDir(m, p.team), l = dist(p.pos.x, p.pos.z, o.pos.x, o.pos.z);
      const lead = clamp(l / 12, 0, 0.6);
      moveTo(p, o.pos.x + o.vel.x * lead - d * 0.8 + p.ai.ex * 0.25, o.pos.z + o.vel.z * lead + p.ai.ez * 0.25, true);
      if (l < 2.3 && p.tackleCd <= 0 && !o.isGK) {
        const behind = (faceX(o) * (o.pos.x - p.pos.x) + faceZ(o) * (o.pos.z - p.pos.z)) / (l || 1) > 0.4;
        if (Math.random() < (behind ? 0.04 : 0.38) * dt * cfg.press) { p.face = Math.atan2(o.pos.x - p.pos.x, o.pos.z - p.pos.z); startTackle(m, p); }
      }
      break;
    }
    case ROLE.MARK: case ROLE.COVER: case ROLE.RUN:
      moveTo(p, p.ai.x, p.ai.z, true); break;
    default:
      moveTo(p, p.ai.x, p.ai.z, false);
  }
}

/* Porteur : tirer, passer ou avancer. */
function carry(m, p, dt, think) {
  const cfg = m.aiCfg, d = attackDir(m, p.team), gx = goalX(m, p.team);
  const dg = Math.hypot(gx - p.pos.x, p.pos.z), press = pressure(m, p);

  // armé : le tir est annoncé par un temps d'élan lisible
  if (p.ai.wind > 0) {
    p.ai.wind -= dt;
    p.face = Math.atan2(gx - p.pos.x, p.ai.tz - p.pos.z);
    p.input.mx = faceX(p) * 0.6; p.input.my = faceZ(p) * 0.6;
    if (p.ai.wind <= 0) shoot(m, p, p.ai.pow, null, p.ai.tz);
    return;
  }
  p.ai.hold -= dt;
  if (aiSkill(m, p, dt)) return;
  if (think && p.ai.hold <= 0) {
    const called = m.players.some((q) => q.team === p.team && q !== p && q.call > 0 &&
      laneGap(m, p.team, p.pos.x, p.pos.z, q.pos.x, q.pos.z) > 1.2);
    if (!called && dg < 25 && Math.abs(p.pos.z) < 19 && (gx - p.pos.x) * d > 1.5) {
      const tz = (Math.random() < 0.5 ? -1 : 1) * rnd(1.5, F.GW / 2 - 0.8);
      const lane = laneGap(m, p.team, p.pos.x, p.pos.z, gx, tz, true);
      const want = cfg.shoot * (dg < 14 ? 1 : dg < 20 ? 0.65 : 0.3) * (lane < 0.9 ? 0.4 : 1) + press * 0.15;
      if (Math.random() < want) {
        p.ai.tz = tz; p.ai.pow = clamp(dg / 28 + rnd(0, 0.25), 0.4, 0.95); p.ai.wind = 0.2 + cfg.react * 0.35;
        return;
      }
    }
    let best = null, bs = -1e9;
    for (const q of m.players) {
      if (q.team !== p.team || q === p || q.isGK || q.stun > 0) continue;
      const l = dist(p.pos.x, p.pos.z, q.pos.x, q.pos.z);
      if (l < 4 || l > 34) continue;
      const s = Math.min(openness(m, p.team, q.pos.x, q.pos.z), 7) * 0.5 + (q.pos.x - p.pos.x) * d * 0.11 +
        Math.min(laneGap(m, p.team, p.pos.x, p.pos.z, q.pos.x, q.pos.z), 3) - l * 0.03 + (q.call > 0 ? 4 : 0) + (q.isHuman ? 0.4 : 0);
      if (s > bs) { bs = s; best = q; }
    }
    if (best) {
      const need = 4.6 - press * 2.6 - (best.call > 0 ? 2.5 : 0);
      if (bs > need && Math.random() < 0.22 + press * 0.55 + (best.call > 0 ? 0.5 : 0)) {
        passBall(m, p, (best.pos.x - p.pos.x) * d > 9 && Math.random() < 0.5 ? 0.8 : 0.4, best);
        return;
      }
    }
  }
  // conduite : le cap le plus dégagé vers le but
  let hx = d, hz = 0, bs = -1e9;
  const tgx = gx - d * 5 - p.pos.x, tgz = -p.pos.z * 0.75, base = Math.atan2(tgz, tgx);
  for (let i = -3; i <= 3; i++) {
    const a = base + i * 0.42, x = Math.cos(a), z = Math.sin(a);
    const px = p.pos.x + x * 5, pz = p.pos.z + z * 5;
    let s = Math.min(laneGap(m, p.team, p.pos.x, p.pos.z, px, pz, true), 3.5) - Math.abs(i) * 0.42;
    if (Math.abs(pz) > F.H / 2 - 2 || Math.abs(px) > F.W / 2 - 2) s -= 3;
    s += (p.vel.x * x + p.vel.z * z) * 0.04;
    if (s > bs) { bs = s; hx = x; hz = z; }
  }
  p.input.mx = hx; p.input.my = hz;
  p.input.sprint = bs > 3 && press < 0.05 && p.stam > 0.4 && dg > 14 ? 1 : 0;
}
