/* Gestes techniques. Un geste = une trajectoire du ballon autour du joueur, une
   vitesse pendant le geste, une fenêtre où le ballon est protégé, une sortie.
   Il peut mettre un défenseur sur le mauvais pied. Aucune dépendance au rendu.

   Commande : bouton GESTE (le même que TACLE, quand on a le ballon)
     appui bref  — devant : passement · côté : double contact · arrière : râteau · stick au repos : feinte de frappe
     appui long  — devant : coup du sombrero · côté : élastico · arrière ou repos : roulette */

import { FIELD as F, BALL as B, SKILL } from './config.js';
import { clamp, dist, angDelta, clearIntent } from './state.js';
import { ACT, ACT_DUR, setAct } from './acts.js';
import { ev } from './physics.js';

/* dur : durée · spd : vitesse pendant le geste (× l'entrée, minimum lo) · side : glissade latérale (m/s)
   out : relance (m/s) · turn : cap de sortie par défaut (rad) · safe : fenêtre protégée
   beat : chance de tromper un défenseur · at : instant du leurre · cost : endurance */
export const SKILLS = {
  [ACT.STEPOVER]: { name: 'PASSEMENT DE JAMBES', spd: 0.85, lo: 3.5, side: 0, out: 11, turn: 0.4, max: 0.8, safe: [0.1, 0.7], beat: 0.55, at: 0.5, cost: 0.1 },
  [ACT.CROQUETA]: { name: 'DOUBLE CONTACT', spd: 0.6, lo: 2.5, side: 6.2, out: 10.5, turn: 0.25, max: 0.7, safe: [0.1, 0.85], beat: 0.62, at: 0.42, cost: 0.12 },
  [ACT.DRAGBACK]: { name: 'RÂTEAU', spd: 0.1, lo: 0, side: 0, out: 12.5, turn: Math.PI, max: 0.7, safe: [0.12, 0.8], beat: 0.6, at: 0.35, cost: 0.08 },
  [ACT.FAKE]: { name: 'FEINTE DE FRAPPE', spd: 0.35, lo: 1, side: 0, out: 10.5, turn: 0.95, max: 1.3, safe: [0.45, 0.95], beat: 0.7, at: 0.4, cost: 0.08 },
  [ACT.RAINBOW]: { name: 'COUP DU SOMBRERO', spd: 0.8, lo: 4.5, side: 0, out: 10, turn: 0, max: 0.35, safe: [0.35, 1], beat: 0.5, at: 0.55, cost: 0.22 },
  [ACT.ELASTICO]: { name: 'ÉLASTICO', spd: 0.7, lo: 3, side: 5, out: 11.5, turn: 0.8, max: 1.1, safe: [0.3, 0.9], beat: 0.78, at: 0.45, cost: 0.18 },
  [ACT.ROULETTE]: { name: 'ROULETTE', spd: 0.7, lo: 3.2, side: 1.6, out: 10, turn: 0.15, max: 1.0, safe: [0.08, 0.92], beat: 0.55, at: 0.5, cost: 0.2 }
};
export const skillName = (id) => (SKILLS[id] ? SKILLS[id].name : '');

/* Position du ballon pendant le geste, dans le repère d'entrée : [avant, côté]
   par instants. « côté » > 0 = côté de la sortie. */
const PATH = {
  [ACT.STEPOVER]: [[0, 0.8, 0], [0.5, 0.95, 0], [1, 1.0, 0.25]],
  [ACT.CROQUETA]: [[0, 0.6, -0.35], [0.12, 0.6, -0.42], [0.42, 0.62, 0.42], [1, 0.95, 0.5]],
  [ACT.DRAGBACK]: [[0, 0.85, 0], [0.14, 0.85, 0], [0.6, -0.35, 0.3], [1, -0.95, 0.2]],
  [ACT.FAKE]: [[0, 0.8, 0.1], [0.45, 0.8, 0.1], [1, 0.55, 0.75]],
  [ACT.RAINBOW]: [[0, 0.5, 0], [0.18, 0.1, 0], [0.45, -0.45, 0]],
  [ACT.ELASTICO]: [[0, 0.7, -0.15], [0.36, 0.78, -0.72], [0.5, 0.75, -0.55], [0.78, 0.72, 0.62], [1, 0.75, 0.75]],
  [ACT.ROULETTE]: [[0, 0.7, 0], [0.2, 0.45, 0], [0.5, 0.2, 0.5], [0.75, 0.45, 0.35], [1, 0.95, 0.1]]
};

/* Quel geste pour quelle commande. rel : angle du stick par rapport à la course. */
export function pickSkill(mag, rel, hold) {
  const a = Math.abs(rel);
  if (mag < 0.3) return hold ? ACT.ROULETTE : ACT.FAKE;
  if (a < 0.85) return hold ? ACT.RAINBOW : ACT.STEPOVER;
  if (a < 2.25) return hold ? ACT.ELASTICO : ACT.CROQUETA;
  return hold ? ACT.ROULETTE : ACT.DRAGBACK;
}

/* Côté libre : loin des adversaires devant soi, et loin de la touche. */
function freeSide(m, p, face) {
  const lx = Math.cos(face), lz = -Math.sin(face);
  let s = 0;
  for (const o of m.players) {
    if (o.team === p.team || o.stun > 0) continue;
    const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < 7) s -= (dx * lx + dz * lz) / (d * d + 0.5);
  }
  s -= Math.sign(p.pos.z * lz) * Math.max(0, Math.abs(p.pos.z) - F.H / 2 + 5) * 0.4;
  return s >= 0 ? 1 : -1;
}

export function startSkill(m, p, id, side) {
  const S = SKILLS[id], b = m.ball;
  if (!S || b.owner !== p || p.isGK || p.skill || p.skCd > 0 || p.kickCd > 0 || p.stun > 0) return false;
  p.skBase = p.face;
  p.skSide = side || freeSide(m, p, p.face);
  p.skSpd = Math.max(S.lo, Math.min(9.5, Math.hypot(p.vel.x, p.vel.z)) * S.spd);
  p.skTurn = S.turn * p.skSide; p.skill = id; p.skT = 0; p.skDone = false; p.skAim = false;
  // un geste répété se lit : il trompe de moins en moins
  p.skSame = p.skLast === id && m.time - p.skLastT < 9 ? p.skSame + 1 : 0;
  p.skLast = id; p.skLastT = m.time; p.skWin = 0;
  p.skWeak = p.stam < S.cost ? 0.4 : 1;
  p.stam = Math.max(0, p.stam - S.cost);
  clearIntent(p);
  setAct(p, id, p.skSide);
  p.stats.skills++;
  ev(m, 'skill', { player: p, id, name: S.name });
  return true;
}

/* Le leurre : les défenseurs proches et devant peuvent partir du mauvais côté. */
function sell(m, p, S) {
  const fx = Math.sin(p.skBase), fz = Math.cos(p.skBase);
  for (const o of m.players) {
    if (o.team === p.team || o.isGK || o.stun > 0 || o.tackleT > 0 || o.sold > 0) continue;
    const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d > SKILL.RANGE) continue;
    const ahead = (dx * fx + dz * fz) / (d || 1);
    if (ahead < (p.skill === ACT.DRAGBACK || p.skill === ACT.ROULETTE ? -0.6 : -0.1)) continue;
    const c = S.beat * p.skWeak * Math.pow(SKILL.REPEAT, p.skSame) * (o.isHuman ? SKILL.HUMAN : 1);
    if (Math.random() > c) continue;
    o.sold = SKILL.SOLD * (o.isHuman ? 0.6 : 1); p.skWin++;
    // élan pris du mauvais côté
    const lx = Math.cos(p.skBase) * -p.skSide, lz = -Math.sin(p.skBase) * -p.skSide;
    o.vel.x = o.vel.x * 0.3 + lx * 3.2; o.vel.z = o.vel.z * 0.3 + lz * 3.2;
    o.tackleCd = Math.max(o.tackleCd, o.sold);
    if (d < 2.8 && !o.isHuman) setAct(o, ACT.STUMBLE, -p.skSide);
    ev(m, 'skill:sold', { player: p, victim: o });
  }
}

/* Déplacement du joueur pendant le geste. */
export function skillMove(m, p, dt) {
  const S = SKILLS[p.skill], D = ACT_DUR[p.skill];
  p.skT += dt;
  const u = Math.min(1, p.skT / D), inp = p.input, mag = Math.hypot(inp.mx, inp.my);
  // le stick oriente la sortie, dans les limites du geste
  if (u < 0.7 && (p.isHuman || p.skAim) && mag > 0.3) {
    const rel = angDelta(Math.atan2(inp.mx, inp.my), p.skBase), c = p.skill === ACT.DRAGBACK ? Math.PI * p.skSide : 0;
    const off = c ? angDelta(rel, c) : rel;
    if (c) p.skTurn = c + clamp(off, -S.max, S.max);
    else if (off * p.skSide > 0.1 || p.skill === ACT.STEPOVER || p.skill === ACT.RAINBOW || p.skill === ACT.ROULETTE) p.skTurn = clamp(off, -S.max, S.max);
  }
  if (!p.skDone && u >= S.at) { p.skDone = true; sell(m, p, S); }

  const turnU = clamp((u - S.at) / (1 - S.at), 0, 1), h = p.skBase + p.skTurn * turnU;
  const e = clamp((u - 0.72) / 0.28, 0, 1), v = p.skSpd + (S.out - p.skSpd) * e * e;
  const lat = S.side * Math.sin(Math.PI * clamp((u - 0.1) / 0.75, 0, 1)) * p.skSide;
  const back = p.skill === ACT.DRAGBACK && u < 0.6 ? 0.1 : 1;
  p.face = h;
  const vx = Math.sin(h) * v * back + Math.cos(p.skBase) * lat, vz = Math.cos(h) * v * back - Math.sin(p.skBase) * lat;
  const k = 1 - Math.exp(-22 * dt);
  p.vel.x += (vx - p.vel.x) * k; p.vel.z += (vz - p.vel.z) * k;

  if (u >= 1) endSkill(m, p);
}
export function endSkill(m, p) {
  if (!p.skill) return;
  p.skill = 0; p.skCd = SKILL.CD; p.skWatch = p.skWin ? 0.7 : 0; p.drib = 0.02;
}

/* Le ballon suit la trajectoire du geste. Renvoie false s'il est lâché. */
export function skillBall(m, p, dt) {
  const b = m.ball, id = p.skill, path = PATH[id], u = Math.min(1, p.skT / ACT_DUR[id]), ox = b.p.x, oz = b.p.z;
  if (id === ACT.RAINBOW && u >= 0.45) {
    // sombrero : le ballon part du talon, passe au-dessus et retombe dans la course
    const T = SKILL.LOB_T, h = p.skBase + p.skTurn, v = S_OUT;
    b.owner = null; b.lock = 0.28; b.lastTouch = p; b.shot = -1; b.spin = 0;
    b.p.y = 0.75; b.v.y = -B.G * T / 2 - 0.35 / T;
    b.v.x = Math.sin(h) * (v + 0.9 / T); b.v.z = Math.cos(h) * (v + 0.9 / T);
    b.target = p; b.targetT = T + 0.6; b.tx = b.p.x + b.v.x * T; b.tz = b.p.z + b.v.z * T;
    p.kickCd = 0.3;
    ev(m, 'ball:kick', { player: p, power: 0.3, x: b.p.x, z: b.p.z, dx: Math.sin(h), dz: Math.cos(h), kind: 'lob' });
    return false;
  }
  let i = 0; while (i < path.length - 2 && u > path[i + 1][0]) i++;
  const A = path[i], Z = path[i + 1], q = clamp((u - A[0]) / (Z[0] - A[0]), 0, 1), s = q * q * (3 - 2 * q);
  let f = A[1] + (Z[1] - A[1]) * s, l = (A[2] + (Z[2] - A[2]) * s) * p.skSide, fx = Math.sin(p.skBase), fz = Math.cos(p.skBase);
  let tx = fx * f + fz * l, tz = fz * f - fx * l;
  // sur la fin, le ballon rejoint l'avant du joueur dans son nouveau cap
  const e = clamp((u - 0.7) / 0.3, 0, 1);
  tx += (Math.sin(p.face) * 0.95 - tx) * e; tz += (Math.cos(p.face) * 0.95 - tz) * e;
  const k = 1 - Math.exp(-26 * dt);
  const rx = b.p.x + p.vel.x * dt - p.pos.x, rz = b.p.z + p.vel.z * dt - p.pos.z;
  b.p.x = clamp(p.pos.x + rx + (tx - rx) * k, -(F.W / 2 - B.R), F.W / 2 - B.R);
  b.p.z = clamp(p.pos.z + rz + (tz - rz) * k, -(F.H / 2 - B.R), F.H / 2 - B.R);
  b.p.y += (B.R + (id === ACT.RAINBOW ? 0.45 * clamp((u - 0.2) / 0.25, 0, 1) : 0) - b.p.y) * k;
  if (dt > 0) { b.v.x = (b.p.x - ox) / dt; b.v.z = (b.p.z - oz) / dt; }
  b.v.y = 0; b.spin = 0; b.air = 0;
  return true;
}
const S_OUT = 8.6;      // vitesse au sol du ballon lobé : à peine moins que le joueur lancé

/* Vrai pendant la fenêtre où un tacle passe à côté du ballon. */
export function shielded(p) {
  if (!p.skill) return false;
  const w = SKILLS[p.skill].safe, u = p.skT / ACT_DUR[p.skill];
  return u >= w[0] && u <= w[1];
}

/* Dribble réussi : le défenseur trompé et le ballon toujours à nous. */
export function watchSkill(m, p, dt) {
  p.skCd = Math.max(0, p.skCd - dt); p.sold = Math.max(0, p.sold - dt);
  if (p.skWatch > 0) {
    p.skWatch -= dt;
    const b = m.ball;
    if (p.skWatch <= 0 && (b.owner === p || b.target === p)) {
      p.stats.dribbles++; m.stats.dribbles[p.team]++;
      ev(m, 'skill:beat', { player: p, id: p.skLast, name: skillName(p.skLast), n: p.skWin });
    }
  }
}

/* IA : choisit un geste selon le défenseur qui arrive. Renvoie vrai s'il part. */
export function aiSkill(m, p, dt) {
  if (p.skCd > 0 || p.stam < 0.3 || p.kickCd > 0) return false;
  let o = null, bd = 3.6;
  for (const q of m.players) {
    if (q.team === p.team || q.isGK || q.stun > 0 || q.sold > 0) continue;
    const d = dist(p.pos.x, p.pos.z, q.pos.x, q.pos.z);
    if (d < bd) { bd = d; o = q; }
  }
  if (!o || Math.random() > m.aiCfg.skill * dt) return false;
  const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, ahead = (dx * Math.sin(p.face) + dz * Math.cos(p.face)) / (bd || 1), r = Math.random();
  let id;
  if (ahead < -0.2) return false;
  if (ahead < 0.35) id = r < 0.5 ? ACT.DRAGBACK : ACT.ROULETTE;
  else if (bd < 2.2) id = r < 0.4 ? ACT.CROQUETA : r < 0.65 ? ACT.ROULETTE : r < 0.85 ? ACT.ELASTICO : ACT.DRAGBACK;
  else id = r < 0.45 ? ACT.STEPOVER : r < 0.65 ? ACT.ELASTICO : r < 0.85 ? ACT.FAKE : ACT.RAINBOW;
  return startSkill(m, p, id, 0);
}
