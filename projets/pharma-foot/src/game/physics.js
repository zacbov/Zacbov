/* Physique : déplacement des joueurs, actions, ballon.
   Publie ses retours par m.hooks.event(type, payload) — jamais d'appel direct
   au rendu ni à l'audio. */

import { FIELD as F, PLAYER as P, BALL as B, RULES, PASS, BUFFER, AIM, DRIBBLE as D, SKILL } from './config.js';
import { clamp, dist, dist2, angDelta, attackDir, goalX, clearIntent } from './state.js';
import { ACT, setAct, tickAct } from './acts.js';
import { pickSkill, startSkill, skillMove, skillBall, endSkill, shielded, watchSkill } from './skills.js';

export const faceX = (p) => Math.sin(p.face);
export const faceZ = (p) => Math.cos(p.face);
const speedOf = (p) => Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
/* Freinage au sol, indépendant de la fréquence d'images. */
export const ROLL_K = -Math.log(B.ROLL) * 60;
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

export function ev(m, type, payload) { if (m.hooks.event) m.hooks.event(type, payload); }

/* Pression adverse subie : 0 (seul) à 1 (au contact). */
export function pressure(m, p) {
  let bd = 1e9;
  for (const o of m.players) {
    if (o.team === p.team || o.stun > 0) continue;
    bd = Math.min(bd, dist2(p.pos.x, p.pos.z, o.pos.x, o.pos.z));
  }
  return clamp((3.4 - Math.sqrt(bd)) / 2.4, 0, 1);
}

/* Distance du plus proche adversaire à un segment : ligne de passe ou de tir. */
export function laneGap(m, team, ax, az, bx, bz, skipGK) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  let best = 1e9;
  for (const o of m.players) {
    if (o.team === team || o.stun > 0 || (skipGK && o.isGK)) continue;
    const t = clamp(((o.pos.x - ax) * dx + (o.pos.z - az) * dz) / l2, 0.08, 1);
    best = Math.min(best, dist2(ax + dx * t, az + dz * t, o.pos.x, o.pos.z));
  }
  return Math.sqrt(best);
}

/* Où sera le ballon dans t secondes (approximation sans effet). */
export function ballAt(b, t, out) {
  if (b.p.y > 0.6 || b.v.y > 1.5) { out.x = b.p.x + b.v.x * t; out.z = b.p.z + b.v.z * t; }
  else {
    const k = (1 - Math.exp(-ROLL_K * t)) / ROLL_K;
    out.x = b.p.x + b.v.x * k; out.z = b.p.z + b.v.z * k;
  }
  out.x = clamp(out.x, -F.W / 2 + 0.5, F.W / 2 - 0.5);
  out.z = clamp(out.z, -F.H / 2 + 0.5, F.H / 2 - 0.5);
  return out;
}

/* Premier point où le joueur peut rejoindre le ballon. Renvoie le délai. */
export function intercept(b, p, out) {
  const v = P.MAX * 1.02;
  for (let t = 0; t <= 1.9; t += 0.1) {
    ballAt(b, t, out);
    if (dist(p.pos.x, p.pos.z, out.x, out.z) <= v * t + 0.9) return t;
  }
  return 1.9 + dist(p.pos.x, p.pos.z, out.x, out.z) / v;
}

/* ---------------------------------------------------------------- tir */

/* Trajectoire d'un tir, SANS dispersion. Le rendu appelle la même fonction
   pour dessiner l'aperçu : la courbe affichée est celle qui sera visée. */
export function shotParams(m, p, power, kind, targetZ, out) {
  const dx = faceX(p), dz = faceZ(p);
  const boost = kind === 'volley' ? B.VOLLEY : kind === 'header' ? 0.62 : 1;
  const speed = (B.SHOT_BASE + B.SHOT_GAIN * power) * boost;
  const x0 = p.pos.x + dx * 0.85, z0 = p.pos.z + dz * 0.85;
  const y0 = kind ? Math.max(0.42, m.ball.p.y) : 0.42;
  const lat = p.input.mx * dz - p.input.my * dx;
  let spin = clamp(lat, -1, 1) * 4.6 * (0.45 + power);
  const gx = goalX(m, p.team), to = gx - x0;
  let tz = null;
  if (targetZ != null) tz = targetZ;
  else if (dx * Math.sign(to) > 0.25 && Math.abs(to) < AIM.RANGE) {
    const hit = z0 + (dz / dx) * to;
    if (Math.abs(hit) < F.GW / 2 + AIM.WIDE + Math.abs(to) * 0.16) tz = clamp(hit, -F.GW / 2 + AIM.INSIDE, F.GW / 2 - AIM.INSIDE);
  }
  out.x0 = x0; out.y0 = y0; out.z0 = z0; out.aimed = tz != null; out.tz = tz || 0;
  if (tz == null) {
    out.vx = dx * speed; out.vz = dz * speed;
    out.vy = B.LOFT_BASE + power * power * B.LOFT_GAIN; out.spin = spin; out.T = 0;
    return out;
  }
  spin = clamp(spin, -2.6, 2.6);
  const M = Math.hypot(to, tz - z0) || 1, T = M / speed;
  const ux = to / M, uz = (tz - z0) / M;
  const bend = -spin * B.MAGNUS * T / 2;        // l'effet ramène le ballon sur la cible
  const ty = kind === 'header' ? 1.1 : 0.5 + Math.pow(power, 1.4) * 2.35;
  out.vx = ux * speed - uz * bend; out.vz = uz * speed + ux * bend;
  out.vy = Math.min(9, (ty - y0) / T - B.G * T / 2);
  out.spin = spin; out.T = T;
  return out;
}

const SP = {};
export function shoot(m, p, power, kind, targetZ) {
  const b = m.ball;
  const s = shotParams(m, p, power, kind, targetZ, SP);
  const press = pressure(m, p);
  if (s.aimed) {
    // dispersion : puissance, pression et vitesse de course écartent le tir
    const M = s.T * Math.hypot(s.vx, s.vz);
    const e = (0.045 + 0.09 * power * power + 0.13 * press + speedOf(p) * 0.004) * M *
      (p.isHuman ? AIM.HUMAN_ERR : m.aiCfg.err / 1.7) * (kind ? 1.4 : 1);
    s.vz += gauss() * e / Math.max(0.1, s.T);
    s.vy += (gauss() * e * 0.4 + (power > 0.96 ? Math.random() * 0.9 : 0)) / Math.max(0.1, s.T);
  }
  release(m, p, 0.22, 0.28);
  b.p.x = s.x0; b.p.y = s.y0; b.p.z = s.z0;
  b.v.x = s.vx; b.v.y = s.vy; b.v.z = s.vz; b.spin = s.spin;
  p.stats.shots++;
  if (s.aimed) {
    m.stats.shots[p.team]++;
    b.shot = p.team; b.shooter = p; b.shooterT = m.time;
    for (const g of m.players) if (g.isGK && g.team !== p.team) { g.react = m.aiCfg.gkReact * (0.8 + Math.random() * 0.5); g.beaten = false; }
  }
  setAct(p, kind === 'header' ? ACT.HEADER : kind === 'volley' ? ACT.VOLLEY : ACT.KICK);
  const v = Math.hypot(s.vx, s.vz) || 1;
  ev(m, 'ball:kick', { player: p, power, x: b.p.x, z: b.p.z, dx: s.vx / v, dz: s.vz / v, kind: kind || 'shot', aimed: s.aimed });
}

function release(m, p, lock, cd) {
  const b = m.ball;
  b.owner = null; b.lock = lock; b.lastTouch = p; b.target = null; b.shot = -1;
  p.kickCd = cd; clearIntent(p);
}

/* ---------------------------------------------------------------- passe */

/* Choisit le receveur : direction visée d'abord, puis distance demandée par la
   durée d'appui, ligne dégagée et partenaire libre. */
export function findReceiver(m, p, dx, dz, power) {
  const want = PASS.NEAR + (PASS.FAR - PASS.NEAR) * power;
  let best = null, bs = -1e9;
  for (const q of m.players) {
    if (q === p || q.team !== p.team || q.stun > 0) continue;
    const ax = q.pos.x - p.pos.x, az = q.pos.z - p.pos.z, d = Math.hypot(ax, az);
    if (d < 2 || d > 46) continue;
    const ang = Math.acos(clamp((ax * dx + az * dz) / d, -1, 1));
    const gap = laneGap(m, p.team, p.pos.x, p.pos.z, q.pos.x, q.pos.z);
    const s = -ang * 5.5 - Math.abs(d - want) * 0.09 + Math.min(gap, 3) * 0.5 + (q.call > 0 ? 1.2 : 0) - (q.isGK ? 3 : 0);
    if (s > bs) { bs = s; best = q; }
  }
  return best;
}

export function passBall(m, p, power, to) {
  const b = m.ball, mag = Math.hypot(p.input.mx, p.input.my);
  let dx = faceX(p), dz = faceZ(p);
  if (p.isHuman && mag > 0.25) { dx = p.input.mx / mag; dz = p.input.my / mag; }
  const q = to || findReceiver(m, p, dx, dz, power);
  let tx, tz;
  if (q) {
    const d = dist(p.pos.x, p.pos.z, q.pos.x, q.pos.z), lead = clamp(d / 22, 0.15, 0.75);
    tx = q.pos.x + q.vel.x * lead; tz = q.pos.z + q.vel.z * lead;
    if (power > PASS.THROUGH && !q.isGK) tx += attackDir(m, p.team) * (1.5 + power * 4);
  } else { const l = PASS.NEAR + 14 * power; tx = p.pos.x + dx * l; tz = p.pos.z + dz * l; }
  tx = clamp(tx, -F.W / 2 + 1.5, F.W / 2 - 1.5); tz = clamp(tz, -F.H / 2 + 1.5, F.H / 2 - 1.5);
  if (!p.isHuman) { const e = m.aiCfg.err * 0.02; const l = dist(p.pos.x, p.pos.z, tx, tz); tx += gauss() * e * l; tz += gauss() * e * l; }

  let ax = tx - p.pos.x, az = tz - p.pos.z;
  const M = Math.hypot(ax, az) || 1; ax /= M; az /= M;
  const gap = laneGap(m, p.team, p.pos.x, p.pos.z, tx, tz);
  const lob = M > 13 && gap < 1.6;
  const hands = p.isGK;
  release(m, p, 0.16, 0.26);
  if (Math.abs(angDelta(Math.atan2(ax, az), p.face)) < 2.2) p.face = Math.atan2(ax, az);
  b.p.x = p.pos.x + ax * 0.9; b.p.z = p.pos.z + az * 0.9; b.p.y = hands ? 1.4 : lob ? 0.42 : B.R; b.spin = 0;
  const run = Math.max(0.5, M - 0.9);
  if (lob) {
    const T = clamp(M / 19, 0.6, 1.4);          // passe levée par-dessus la ligne fermée
    b.v.x = ax * run / T; b.v.z = az * run / T; b.v.y = (B.R - b.p.y) / T - B.G * T / 2;
  } else {
    const v = clamp(ROLL_K * run + PASS.ARRIVE + (gap < 2.4 ? 2.5 : 0), 8, 34);
    b.v.x = ax * v; b.v.z = az * v; b.v.y = 0;
  }
  b.target = q; b.targetT = 2.4; b.tx = tx; b.tz = tz;
  p.stats.passes++; m.stats.passes[p.team]++;
  setAct(p, hands ? ACT.GK_THROW : ACT.PASS);
  ev(m, 'ball:kick', { player: p, power: 0.25 + power * 0.25, x: b.p.x, z: b.p.z, dx: ax, dz: az, kind: 'pass', to: q, lob });
}

/* ---------------------------------------------------------------- tacle */

export function startTackle(m, p) {
  if (p.tackleCd > 0 || p.stun > 0 || p.tackleT > 0) return;
  p.tackleT = P.TACKLE_T; p.tackleCd = P.TACKLE_CD; p.missed = false;
  clearIntent(p); setAct(p, ACT.SLIDE);
  ev(m, 'tackle', { player: p, x: p.pos.x, z: p.pos.z, dx: faceX(p), dz: faceZ(p) });
}

function resolveTackle(m, p) {
  const b = m.ball;
  for (const o of m.players) {
    if (o.team === p.team || o.stun > 0) continue;
    if (dist(p.pos.x, p.pos.z, o.pos.x, o.pos.z) >= P.TACKLE_REACH) continue;
    // le geste est au bon moment : le tacle passe à côté
    if (b.owner === o && (p.missed || shielded(o))) {
      if (!p.missed) { p.missed = true; o.skWin++; ev(m, 'skill:sold', { player: o, victim: p, tackle: true }); }
      continue;
    }

    if (m.settings.fouls && m.phase === 'PLAY' && m.foulCd <= 0) {
      const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z;
      const dd = Math.sqrt(dx * dx + dz * dz) || 1;
      const behind = (faceX(o) * dx + faceZ(o) * dz) / dd > RULES.BEHIND;
      const awayFromBall = b.owner !== o && dist(p.pos.x, p.pos.z, b.p.x, b.p.z) > RULES.AWAY_BALL;
      if ((b.owner === o && behind) || awayFromBall) {
        if (m.hooks.foul) m.hooks.foul(p, o);
        return true;
      }
    }
    if (b.owner === o && !o.isGK) {
      const dx = faceX(p), dz = faceZ(p);
      b.owner = null; b.lock = 0.12; b.lastTouch = p; b.target = null; b.shot = -1;
      b.p.x = o.pos.x + dx * 0.7; b.p.y = 0.4; b.p.z = o.pos.z + dz * 0.7;
      b.v.x = dx * 6 + (Math.random() * 4 - 2); b.v.y = 2.2; b.v.z = dz * 6 + (Math.random() * 4 - 2);
      o.stun = P.STUN; o.kickCd = 1.0; clearIntent(o); setAct(o, ACT.FALL);
      o.vel.x *= -0.4; o.vel.z *= -0.4;
      p.stats.tackles++; m.stats.tackles[p.team]++;
      ev(m, 'tackle:hit', { tackler: p, victim: o });
      return true;
    }
    if (speedOf(o) < 11 && !o.isGK) { o.vel.x += faceX(p) * 3.5; o.vel.z += faceZ(p) * 3.5; }
  }
  return false;
}

/* ---------------------------------------------------------------- boutons
   Traduit les appuis en intentions. Un ordre donné avant le contrôle est gardé
   BUFFER.KEEP secondes et exécuté dès que le ballon arrive. */
function humanButtons(m, p, dt, carrying) {
  const b = m.ball, inp = p.input, near = dist(p.pos.x, p.pos.z, b.p.x, b.p.z);
  const mateBall = b.owner && b.owner.team === p.team && b.owner !== p;
  const theirs = b.owner && b.owner.team !== p.team;
  if (theirs) p.bufType = 0;

  // TIR : charge si le ballon est à nous ou nous arrive, sinon sprint
  if (inp.shoot && !p.shootHeld) {
    p.shootT = 0;
    p.intent = carrying || b.target === p || (!b.owner && near < BUFFER.NEAR);
  }
  if (inp.shoot) p.shootT += dt;
  else if (p.shootHeld) {
    const tap = !p.intent && !b.owner && p.shootT < BUFFER.TAP && near < BUFFER.TAP_NEAR;
    const pow = p.intent ? clamp(p.shootT / P.CHARGE, 0.18, 1) : 0.45;
    if (p.intent || tap) {
      if (carrying && p.kickCd <= 0) shoot(m, p, pow);
      else if (!theirs) { p.bufType = 1; p.bufPow = Math.max(0.35, pow); p.bufUntil = m.time + BUFFER.KEEP; }
    }
    p.intent = false; p.shootT = 0;
  }
  p.shootHeld = !!inp.shoot;

  // PASSE : bref = court, long = loin ; sans ballon, appelle le partenaire
  if (inp.pass && !p.passHeld) {
    p.passT = 0.0001;
    if (mateBall) { p.call = 1.6; p.passT = 0; setAct(p, ACT.CALL); ev(m, 'call', { player: p }); }
  }
  if (inp.pass && p.passT > 0) {
    p.passT += dt;
    const mag = Math.hypot(inp.mx, inp.my);
    if (carrying) p.passTo = findReceiver(m, p, mag > 0.25 ? inp.mx / mag : faceX(p), mag > 0.25 ? inp.my / mag : faceZ(p), clamp(p.passT / PASS.FULL, 0, 1));
  }
  if (p.passT > 0 && (!inp.pass || p.passT > PASS.FULL + 0.25)) {
    const pow = clamp((p.passT - 0.1) / (PASS.FULL - 0.1), 0, 1);
    if (carrying && p.kickCd <= 0) passBall(m, p, pow);
    else if (!theirs) { p.bufType = 2; p.bufPow = pow; p.bufUntil = m.time + BUFFER.KEEP; }
    p.passT = 0; p.passTo = null;
  }
  p.passHeld = !!inp.pass;

  // GESTE : même bouton que le tacle, quand le ballon est à nous. Le cap de
  // course est figé pendant l'appui, le stick désigne alors le geste.
  if (inp.skill && !p.skHeld && carrying) { p.skHoldT = 0; inp.tackle = 0; }
  if (p.skHoldT >= 0) {
    if (inp.skill) p.skHoldT += dt;
    const hold = p.skHoldT >= SKILL.HOLD;
    if (!carrying) p.skHoldT = -1;
    else if (!inp.skill || hold) {
      const mag = Math.hypot(inp.mx, inp.my), base = Math.hypot(p.headX, p.headZ) > 0.35 ? Math.atan2(p.headX, p.headZ) : p.face;
      const rel = angDelta(Math.atan2(inp.mx, inp.my), base), id = pickSkill(mag, rel, hold);
      p.face = base;
      startSkill(m, p, id, mag > 0.3 && Math.abs(rel) > 0.2 && Math.abs(rel) < 2.9 ? Math.sign(rel) : 0);
      p.skHoldT = -1;
    }
  }
  p.skHeld = !!inp.skill;

  // exécution de l'ordre en attente
  if (p.bufType && m.time > p.bufUntil) p.bufType = 0;
  if (p.bufType && b.owner === p && p.kickCd <= 0) {
    const t = p.bufType, pow = p.bufPow; p.bufType = 0;
    const mag = Math.hypot(inp.mx, inp.my);
    if (t === 1) {
      p.face = mag > 0.25 ? Math.atan2(inp.mx, inp.my) : Math.atan2(goalX(m, p.team) - p.pos.x, -p.pos.z);
      shoot(m, p, pow);
    } else passBall(m, p, pow);
  }
  // reprise de volée ou tête : ballon en l'air à portée
  const wants = p.bufType === 1 || (p.intent && inp.shoot) || (inp.shoot && p.shootT < 0.12);
  if (wants && b.owner == null && b.p.y > 0.75 && b.p.y < 3.1 && near < 1.9 && b.lock <= 0 && p.kickCd <= 0) {
    const mag = Math.hypot(inp.mx, inp.my);
    if (mag > 0.25) p.face = Math.atan2(inp.mx, inp.my);
    shoot(m, p, 0.7, b.p.y > 1.9 ? 'header' : 'volley');
  }
}

/* ---------------------------------------------------------------- joueurs */

const IP = { x: 0, z: 0 };
export function updatePlayer(m, p, dt) {
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.tackleCd = Math.max(0, p.tackleCd - dt);
  p.call = Math.max(0, p.call - dt);
  tickAct(p, dt);
  watchSkill(m, p, dt);
  const b = m.ball;
  p.sprinting = false;
  if (p.skill && (p.stun > 0 || m.phase !== 'PLAY' || (b.owner !== p && p.skill !== ACT.RAINBOW))) endSkill(m, p);

  if (p.stun > 0) {
    p.stun -= dt;
    p.input.tackle = 0; clearIntent(p);
    const f = 1 - Math.min(1, 6 * dt);
    p.vel.x *= f; p.vel.z *= f;
  } else if (p.tackleT > 0) {
    p.tackleT -= dt;
    p.vel.x = faceX(p) * P.TACKLE_SPD; p.vel.z = faceZ(p) * P.TACKLE_SPD;
    if (resolveTackle(m, p)) p.tackleT = Math.min(p.tackleT, 0.1);
    if (p.tackleT <= 0) p.stun = P.RECOVER;
  } else if (p.skill) {
    p.input.tackle = 0; p.shootHeld = !!p.input.shoot; p.passHeld = !!p.input.pass; p.skHeld = !!p.input.skill;
    skillMove(m, p, dt);
  } else if (p.diveT > 0) {
    // plongeon : piloté par keeper.js, la vitesse décroît après l'envol
    p.diveT -= dt;
    p.vel.x *= 1 - Math.min(1, 8 * dt);
    p.vel.z = p.diveDir * p.diveV * (p.diveT > 0.55 ? 1 : Math.max(0, p.diveT - 0.35) * 5);
  } else {
    const inp = p.input, play = m.phase === 'PLAY';
    if (p.isHuman) { if (play) humanButtons(m, p, dt, b.owner === p); else { clearIntent(p); p.shootHeld = !!inp.shoot; p.passHeld = !!inp.pass; p.skHeld = !!inp.skill; p.skHoldT = -1; } }
    const carrying = b.owner === p;
    let mx = inp.mx, my = inp.my, mag = Math.sqrt(mx * mx + my * my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }

    // cap de course récent : sert à lire « devant / côté / arrière » pour les gestes
    if (p.skHoldT < 0) { const k = 1 - Math.exp(-dt / 0.16); p.headX += (mx - p.headX) * k; p.headZ += (my - p.headZ) * k; }
    else if (mag > 0.15 && p.headX * p.headX + p.headZ * p.headZ > 0.12) {
      const l = Math.hypot(p.headX, p.headZ); mx = p.headX / l * mag; my = p.headZ / l * mag;
    }

    // receveur désigné : il vient au ballon, sans confisquer le stick
    if (p.isHuman && b.target === p && !b.owner) {
      intercept(b, p, IP);
      const ax = IP.x - p.pos.x, az = IP.z - p.pos.z, d = Math.hypot(ax, az);
      if (d > 0.4) {
        const ux = ax / d, uz = az / d;
        const k = mag < 0.15 ? 1 : (mx * ux + my * uz) > -0.2 ? PASS.HELP : 0;
        mx += (ux - mx) * k; my += (uz - my) * k; mag = Math.min(1, Math.hypot(mx, my));
      }
    }

    p.charging = p.isHuman ? (carrying && p.intent && !!inp.shoot) : p.ai.wind > 0;
    p.charge = p.isHuman ? (p.intent ? Math.min(1, p.shootT / P.CHARGE) : 0) : (p.ai.wind > 0 ? 0.6 : 0);

    const wantSprint = p.isHuman ? (inp.shoot && !p.intent) : inp.sprint;
    if (wantSprint && p.stam > 0.05 && mag > 0.2) {
      p.sprinting = true;
      p.stam = Math.max(0, p.stam - dt / P.STAM);
      if (p.stam <= 0.05) ev(m, 'sprint:empty', { player: p });
    } else p.stam = Math.min(1, p.stam + dt / P.STAM_REGEN);

    let spd = P.MAX * (p.isHuman ? 1 : m.aiCfg.spd);
    if (p.sprinting) spd *= P.SPRINT;
    else if (p.stam < 0.08) spd *= P.TIRED;
    if (carrying) spd *= 0.93;
    if (p.charging) spd *= 0.5;
    if (p.sold > 0) spd *= SKILL.SLOW;
    if (!play) spd *= m.phase === 'GOAL' ? 0.55 : 0.25;

    p.vel.x += clamp(mx * spd - p.vel.x, -P.ACC * dt, P.ACC * dt);
    p.vel.z += clamp(my * spd - p.vel.z, -P.ACC * dt, P.ACC * dt);
    if (mag < 0.08) {
      const f = Math.min(1, P.FRIC * dt);
      p.vel.x -= p.vel.x * f; p.vel.z -= p.vel.z * f;
    }

    if (mag > 0.15) {
      p.face += angDelta(Math.atan2(mx, my), p.face) * (1 - Math.exp(-(p.charging ? P.TURN_AIM : P.TURN) * dt));
    } else if (carrying && !p.isGK) {
      p.face += angDelta(Math.atan2(goalX(m, p.team) - p.pos.x, -p.pos.z), p.face) * (1 - Math.exp(-2 * dt));
    } else if (!carrying) {
      p.face += angDelta(Math.atan2(b.p.x - p.pos.x, b.p.z - p.pos.z), p.face) * (1 - Math.exp(-6 * dt));
    }

    if (inp.tackle) { if (!carrying && play) startTackle(m, p); inp.tackle = 0; }
  }

  capVel(p);
  p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
  const vl = speedOf(p);
  p.stats.distance += vl * dt;

  const lim = 1.2;
  p.pos.x = clamp(p.pos.x, -F.W / 2 - lim, F.W / 2 + lim);
  p.pos.z = clamp(p.pos.z, -F.H / 2 - lim, F.H / 2 + lim);
  if (p.isGK) {
    const d = attackDir(m, p.team);
    p.pos.x = d > 0
      ? clamp(p.pos.x, -F.W / 2 - 0.3, -F.W / 2 + F.BOXX)
      : clamp(p.pos.x, F.W / 2 - F.BOXX, F.W / 2 + 0.3);
    p.pos.z = clamp(p.pos.z, -F.BOXZ / 2, F.BOXZ / 2);
  }
  // phase de foulée : dépend de la distance parcourue, les pieds ne patinent pas
  p.anim += dt * 6.2832 * vl / (1.7 + 0.27 * vl);
}

export function capVel(p) {
  const v = speedOf(p);
  if (v > P.VMAX) { const k = P.VMAX / v; p.vel.x *= k; p.vel.z *= k; }
}

export function separate(m) {
  const a = m.players, n = a.length, min = P.R * 2;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const A = a[i], Bp = a[j];
    const dx = Bp.pos.x - A.pos.x, dz = Bp.pos.z - A.pos.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d >= min || d < 1e-4) continue;
    const push = (min - d) * 0.5, ux = dx / d, uz = dz / d;
    A.pos.x -= ux * push; A.pos.z -= uz * push;
    Bp.pos.x += ux * push; Bp.pos.z += uz * push;
    const rel = (Bp.vel.x - A.vel.x) * ux + (Bp.vel.z - A.vel.z) * uz;
    if (rel < 0) {
      A.vel.x += ux * rel * 0.4; A.vel.z += uz * rel * 0.4;
      Bp.vel.x -= ux * rel * 0.4; Bp.vel.z -= uz * rel * 0.4;
      capVel(A); capVel(Bp);
    }
  }
}

/* ---------------------------------------------------------------- ballon */

/* Le porteur pousse le ballon par touches : plus il va vite, plus le ballon
   s'éloigne entre deux touches — et plus il devient volable. */
function dribble(m, o, dt) {
  const b = m.ball, sp = speedOf(o), ox = b.p.x, oz = b.p.z;
  if (o.isGK) {
    b.p.x = o.pos.x + faceX(o) * 0.55; b.p.z = o.pos.z + faceZ(o) * 0.55; b.p.y = 1.35;
    b.v.x = o.vel.x; b.v.y = 0; b.v.z = o.vel.z; b.spin = 0;
    return;
  }
  if (o.skill) { skillBall(m, o, dt); return; }
  const press = pressure(m, o);
  const before = o.drib;
  o.drib += sp * dt / (1.5 + 0.24 * sp);
  if (o.drib >= 1) {
    o.drib -= 1; o.footSide = -o.footSide;
    if (sp > 3) ev(m, 'dribble', { player: o, x: b.p.x, z: b.p.z, strength: Math.min(0.5, sp / 22) });
  }
  if (sp < 0.8) o.drib = Math.min(before, 0.05);
  const amp = sp * D.PUSH * (o.sprinting ? D.SPRINT : 1) * (1 - 0.45 * press);
  const reach = D.BASE + (0.1 + amp) * Math.sin(Math.PI * Math.pow(o.drib, 0.6));
  const side = o.footSide * 0.14;
  const tx = o.pos.x + faceX(o) * reach + faceZ(o) * side;
  const tz = o.pos.z + faceZ(o) * reach - faceX(o) * side;
  const k = 1 - Math.exp(-20 * dt);
  b.p.x = clamp(b.p.x + o.vel.x * dt + (tx - b.p.x - o.vel.x * dt) * k, -(F.W / 2 - B.R), F.W / 2 - B.R);
  b.p.z = clamp(b.p.z + o.vel.z * dt + (tz - b.p.z - o.vel.z * dt) * k, -(F.H / 2 - B.R), F.H / 2 - B.R);
  b.p.y += (B.R - b.p.y) * k;
  if (dt > 0) { b.v.x = (b.p.x - ox) / dt; b.v.z = (b.p.z - oz) / dt; }
  b.v.y = 0; b.spin = 0; b.air = 0;

  // touche trop longue : l'adversaire le plus proche du ballon s'en empare
  const mine = dist(o.pos.x, o.pos.z, b.p.x, b.p.z);
  for (const q of m.players) {
    if (q.team === o.team || q.isGK || q.stun > 0 || q.sold > 0 || q.tackleT > 0 || q.kickCd > 0) continue;
    const d = dist(q.pos.x, q.pos.z, b.p.x, b.p.z);
    if (d < D.STEAL && mine > d + 0.3 && m.time - o.tookAt > 0.5 && Math.random() < 3 * dt * (q.isHuman ? 2 : m.aiCfg.press)) {
      o.kickCd = 0.45; clearIntent(o);
      setAct(q, ACT.POKE);
      take(m, q);
      q.stats.tackles++; m.stats.tackles[q.team]++;
      ev(m, 'steal', { player: q, from: o });
      return;
    }
  }
}

export function take(m, p) {
  const b = m.ball, wasTarget = b.target === p;
  b.owner = p; b.lastTouch = p; b.target = null; b.shot = -1; b.spin = 0;
  p.tookAt = m.time;
  p.drib = 0.02; p.ai.hold = 0.12 + Math.random() * 0.2; p.ai.wind = 0;
  if (!p.isGK && !p.act) setAct(p, b.p.y > 1.15 ? ACT.CHEST : ACT.CONTROL);
  ev(m, 'ball:control', { player: p, pass: wasTarget });
}

export function updateBall(m, dt) {
  const b = m.ball;
  b.lock = Math.max(0, b.lock - dt);
  if (b.target) { b.targetT -= dt; if (b.targetT <= 0 || b.target.stun > 0) b.target = null; }

  if (b.owner) {
    const o = b.owner;
    if (m.phase === 'PLAY') m.stats.poss[o.team] += dt;
    if (o.stun > 0 || o.tackleT > 0) {
      b.owner = null; b.lock = 0.15;
      b.v.x = o.vel.x * 0.5; b.v.y = 1.4; b.v.z = o.vel.z * 0.5;
    } else { dribble(m, o, dt); return; }
  }

  // intégration
  b.v.y += B.G * dt;
  if (b.p.y > B.R + 0.02) {
    b.air += dt;
    const sp = Math.sqrt(b.v.x * b.v.x + b.v.z * b.v.z);
    if (sp > 0.1 && b.spin) {
      const ax = -b.v.z / sp, az = b.v.x / sp;
      b.v.x += ax * b.spin * dt * B.MAGNUS;
      b.v.z += az * b.spin * dt * B.MAGNUS;
    }
    const drag = 1 - B.DRAG * dt * 0.96;
    b.v.x *= drag; b.v.y *= drag; b.v.z *= drag;
  } else b.air = 0;

  b.p.x += b.v.x * dt; b.p.y += b.v.y * dt; b.p.z += b.v.z * dt;

  if (b.p.y < B.R) {
    b.p.y = B.R;
    if (b.v.y < -0.5) {
      ev(m, 'ball:touch', { x: b.p.x, y: b.p.y, z: b.p.z, strength: Math.min(1, -b.v.y / 12) });
      b.v.y = -b.v.y * B.BOUNCE;
    } else b.v.y = 0;
    const roll = Math.exp(-ROLL_K * dt);
    b.v.x *= roll; b.v.z *= roll;
    b.spin *= Math.pow(B.SPIN_DECAY, dt * 60);
    if (Math.abs(b.v.x) < 0.05) b.v.x = 0;
    if (Math.abs(b.v.z) < 0.05) b.v.z = 0;
  }
  if (b.shot >= 0 && Math.hypot(b.v.x, b.v.z) < 6) b.shot = -1;

  // bandes latérales
  const hz = F.H / 2 - B.R;
  if (Math.abs(b.p.z) > hz) {
    b.p.z = Math.sign(b.p.z) * hz; b.v.z *= -B.WALL; b.spin *= -0.5;
    ev(m, 'ball:touch', { x: b.p.x, y: b.p.y, z: b.p.z, strength: 0.5 });
  }

  // lignes de but, montants, filets
  const hx = F.W / 2 - B.R;
  if (Math.abs(b.p.x) > hx) {
    const inMouth = Math.abs(b.p.z) < F.GW / 2 - 0.1 && b.p.y < F.GH - 0.15;
    if (inMouth || m.phase === 'GOAL') {
      if (Math.abs(b.p.x) > F.W / 2 + 0.4 && m.phase === 'PLAY') {
        const scoringTeam = (b.p.x > 0) === (attackDir(m, 0) > 0) ? 0 : 1;
        if (m.hooks.goal) m.hooks.goal(scoringTeam);
        return;
      }
      if (Math.abs(b.p.x) > F.W / 2 + F.GD - B.R) {
        b.p.x = Math.sign(b.p.x) * (F.W / 2 + F.GD - B.R); b.v.x *= -0.12; b.v.z *= 0.3;
      }
      if (Math.abs(b.p.z) > F.GW / 2 - B.R) { b.p.z = Math.sign(b.p.z) * (F.GW / 2 - B.R); b.v.z *= -0.2; }
    } else {
      const over = Math.abs(b.p.z) - F.GW / 2, nearPost = Math.abs(over) < 0.35 && b.p.y < F.GH;
      if (b.shot >= 0 && over < 3 && b.p.y < F.GH + 3) ev(m, 'miss', { player: b.shooter, post: nearPost, team: b.shot });
      b.shot = -1;
      b.p.x = Math.sign(b.p.x) * hx; b.v.x *= -B.WALL; b.spin *= -0.5;
      if (nearPost) ev(m, 'ball:post', { x: b.p.x, y: b.p.y, z: b.p.z });
      else ev(m, 'ball:touch', { x: b.p.x, y: b.p.y, z: b.p.z, strength: 0.5 });
    }
  }
  // barre transversale
  if (b.p.y > F.GH - 0.1 && b.p.y < F.GH + 0.3 && Math.abs(b.p.x) > hx - 0.2 &&
      Math.abs(b.p.z) < F.GW / 2 && b.v.y > 0) {
    b.v.y *= -0.5; b.v.x *= -0.4; b.shot = -1;
    ev(m, 'ball:post', { x: b.p.x, y: b.p.y, z: b.p.z });
  }

  // garde-fou
  b.p.x = clamp(b.p.x, -(F.W / 2 + F.GD), F.W / 2 + F.GD);
  b.p.z = clamp(b.p.z, -(F.H / 2 + 0.5), F.H / 2 + 0.5);
  if (b.p.y < B.R) b.p.y = B.R;
  if (b.p.y > 30) { b.p.y = 30; b.v.y = Math.min(b.v.y, 0); }

  if (m.phase !== 'PLAY' || b.lock > 0 || b.p.y > 1.9) return;

  // reprise de balle : le receveur désigné a priorité et un contrôle plus sûr
  const ballSp = Math.hypot(b.v.x, b.v.z);
  let best = null, bd = 1e9;
  for (const p of m.players) {
    if (p.stun > 0 || p.sold > 0.25 || p.kickCd > 0 || p.tackleT > 0 || p.diveT > 0) continue;
    if (p.isGK && b.shot >= 0 && b.shot !== p.team) continue;      // arrêts : keeper.js
    let r = b.target === p ? PASS.CTRL : p.isGK ? 1.5 : P.CTRL - clamp((ballSp - 11) * 0.045, 0, 0.6);
    // une passe qui file vers son receveur ne se fait pas aspirer au passage
    if (b.target && b.target.team === p.team && b.target !== p) r *= 0.55;
    const d = dist(p.pos.x, p.pos.z, b.p.x, b.p.z) / r;
    if (d < 1 && d < bd) { bd = d; best = p; }
  }
  if (!best) return;
  const p = best, sp = speedOf(p);
  if (p.isGK) { take(m, p); p.gkHold = RULES.GK_HOLD; setAct(p, ACT.GK_CATCH); return; }
  if (ballSp > 19 && b.target !== p) {
    // ballon trop fort : contre, pas de contrôle
    b.lock = 0.15; b.lastTouch = p; b.shot = -1; b.target = null; p.kickCd = 0.3;
    b.v.x = -b.v.x * 0.22 + (Math.random() - 0.5) * 6; b.v.z = -b.v.z * 0.22 + (Math.random() - 0.5) * 6; b.v.y = 2 + Math.random() * 2;
    setAct(p, ACT.CONTROL);
    ev(m, 'block', { player: p, x: b.p.x, y: b.p.y, z: b.p.z });
  } else if (sp > 7.4 && ballSp > 9 && b.target !== p) {
    // premier contact lourd en pleine course sur un ballon qui n'est pas pour soi
    b.lock = 0.18; b.lastTouch = p; b.target = null;
    b.v.x = p.vel.x / sp * 9 + b.v.x * 0.15; b.v.z = p.vel.z / sp * 9 + b.v.z * 0.15; b.v.y = 0.6;
    ev(m, 'ball:touch', { x: b.p.x, y: b.p.y, z: b.p.z, strength: 0.35 });
  } else take(m, p);
}
