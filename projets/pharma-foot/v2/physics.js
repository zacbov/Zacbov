/* Physique : déplacement des joueurs, actions, ballon.
   Publie ses retours par m.hooks.event(type, payload) — jamais d'appel direct
   au rendu ni à l'audio. */

import { FIELD as F, PLAYER as P, BALL as B, RULES } from './config.js';
import { clamp, dist, dist2, angDelta, attackDir, goalX, ownX, TAU } from './state.js';

export const faceX = (p) => Math.sin(p.face);
export const faceZ = (p) => Math.cos(p.face);

function ev(m, type, payload) { if (m.hooks.event) m.hooks.event(type, payload); }

/* ---------------------------------------------------------------- actions */

export function shoot(m, p, power, volley) {
  const b = m.ball;
  const dx = faceX(p), dz = faceZ(p);
  const boost = volley ? B.VOLLEY : 1;
  const speed = (B.SHOT_BASE + B.SHOT_GAIN * power) * boost;
  const loft = (B.LOFT_BASE + power * power * B.LOFT_GAIN) * (volley ? 0.75 : 1);
  b.owner = null; b.lock = 0.22; b.lastTouch = p;
  p.kickCd = 0.28; p.charge = 0; p.charging = false;
  b.p.x = p.pos.x + dx * 0.85;
  b.p.z = p.pos.z + dz * 0.85;
  b.p.y = volley ? Math.max(0.42, b.p.y) : 0.42;
  b.v.x = dx * speed; b.v.z = dz * speed; b.v.y = loft;
  // effet : composante latérale du stick au moment du tir
  const lat = p.input.mx * dz - p.input.my * dx;
  b.spin = clamp(lat, -1, 1) * 4.6 * (0.45 + power) * (volley ? 1.3 : 1);
  p.stats.shots++;
  const g = goalX(m, p.team);
  const toGoal = Math.abs(g - p.pos.x) < 34 && (dx * Math.sign(g - p.pos.x)) > 0.45;
  if (toGoal) m.stats.shots[p.team]++;
  ev(m, 'ball:kick', { power, x: b.p.x, z: b.p.z, dx, dz, kind: volley ? 'volley' : 'shot' });
}

export function passBall(m, p) {
  const b = m.ball;
  const dx = faceX(p), dz = faceZ(p);
  let best = null, bestS = -1e9;
  for (const mate of m.players) {
    if (mate === p || mate.team !== p.team || mate.isGK) continue;
    const ax = mate.pos.x - p.pos.x, az = mate.pos.z - p.pos.z;
    const d = Math.sqrt(ax * ax + az * az) || 1;
    if (d > 36) continue;
    const al = (ax / d) * dx + (az / d) * dz;
    const fwd = (mate.pos.x - p.pos.x) * attackDir(m, p.team);
    let s = al * 3 + fwd * 0.05 - d * 0.03;
    for (const o of m.players) {            // ligne de passe encombrée
      if (o.team === p.team) continue;
      const t = clamp(((o.pos.x - p.pos.x) * ax + (o.pos.z - p.pos.z) * az) / (d * d), 0, 1);
      const cx = p.pos.x + ax * t - o.pos.x, cz = p.pos.z + az * t - o.pos.z;
      if (cx * cx + cz * cz < 2.2) s -= 2.4;
    }
    if (s > bestS) { bestS = s; best = mate; }
  }
  if (!best || bestS < -1.5) { shoot(m, p, 0.3, false); return; }
  const tx = best.pos.x + best.vel.x * 0.3, tz = best.pos.z + best.vel.z * 0.3;
  const ax = tx - p.pos.x, az = tz - p.pos.z;
  const d = Math.sqrt(ax * ax + az * az) || 1;
  const sp = clamp(d * 1.9, 13, 27);
  b.owner = null; b.lock = 0.18; b.lastTouch = p;
  p.kickCd = 0.24; p.charge = 0; p.charging = false;
  b.p.x = p.pos.x + (ax / d) * 0.8; b.p.y = 0.4; b.p.z = p.pos.z + (az / d) * 0.8;
  b.v.x = (ax / d) * sp; b.v.y = 1.1; b.v.z = (az / d) * sp; b.spin = 0;
  p.stats.passes++; m.stats.passes[p.team]++;
  ev(m, 'ball:kick', { power: 0.3, x: b.p.x, z: b.p.z, dx: ax / d, dz: az / d, kind: 'pass' });
}

export function startTackle(m, p) {
  if (p.tackleCd > 0 || p.stun > 0 || p.tackleT > 0) return;
  p.tackleT = P.TACKLE_T; p.tackleCd = P.TACKLE_CD;
  p.charging = false; p.charge = 0;
  ev(m, 'tackle', { player: p, x: p.pos.x, z: p.pos.z, dx: faceX(p), dz: faceZ(p) });
}

function resolveTackle(m, p) {
  const b = m.ball;
  for (const o of m.players) {
    if (o.team === p.team || o.stun > 0) continue;
    if (dist(p.pos.x, p.pos.z, o.pos.x, o.pos.z) >= P.TACKLE_REACH) continue;

    if (m.settings.fouls && m.phase === 'PLAY' && m.foulCd <= 0) {
      const fx = faceX(o), fz = faceZ(o);
      const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z;
      const dd = Math.sqrt(dx * dx + dz * dz) || 1;
      const behind = (fx * dx + fz * dz) / dd > RULES.BEHIND;
      const awayFromBall = b.owner !== o && dist(p.pos.x, p.pos.z, b.p.x, b.p.z) > RULES.AWAY_BALL;
      if ((b.owner === o && behind) || awayFromBall) {
        if (m.hooks.foul) m.hooks.foul(p, o);
        return true;
      }
    }

    if (b.owner === o) {
      const dx = faceX(p), dz = faceZ(p);
      b.owner = null; b.lock = 0.12; b.lastTouch = p;
      b.p.x = o.pos.x + dx * 0.7; b.p.y = 0.4; b.p.z = o.pos.z + dz * 0.7;
      b.v.x = dx * 6 + (Math.random() * 4 - 2); b.v.y = 2.2; b.v.z = dz * 6 + (Math.random() * 4 - 2);
      o.stun = P.STUN; o.kickCd = 1.0;
      o.vel.x *= -0.4; o.vel.z *= -0.4;
      p.stats.tackles++; m.stats.tackles[p.team]++;
      ev(m, 'tackle:hit', { tackler: p, victim: o });
      return true;
    }
    if (Math.sqrt(o.vel.x * o.vel.x + o.vel.z * o.vel.z) < 11) {
      o.vel.x += faceX(p) * 3.5; o.vel.z += faceZ(p) * 3.5;
    }
  }
  return false;
}

/* ---------------------------------------------------------------- joueurs */

export function updatePlayer(m, p, dt) {
  p.kickCd = Math.max(0, p.kickCd - dt);
  p.tackleCd = Math.max(0, p.tackleCd - dt);
  p.dive = Math.max(0, p.dive - dt);
  const b = m.ball;

  if (p.stun > 0) {
    p.stun -= dt;
    p.input.tackle = 0; p.input.pass = 0;
    p.charging = false; p.charge = 0;
    p.vel.x *= 1 - Math.min(1, 6 * dt); p.vel.z *= 1 - Math.min(1, 6 * dt);
  } else if (p.tackleT > 0) {
    p.tackleT -= dt;
    p.vel.x = faceX(p) * P.TACKLE_SPD; p.vel.z = faceZ(p) * P.TACKLE_SPD;
    if (resolveTackle(m, p)) p.tackleT = Math.min(p.tackleT, 0.1);
    if (p.tackleT <= 0) p.stun = P.RECOVER;
  } else {
    const inp = p.input;
    let mx = inp.mx, my = inp.my;
    const mag = Math.sqrt(mx * mx + my * my);
    if (mag > 1) { mx /= mag; my /= mag; }
    const carrying = b.owner === p;

    // volée : ballon en l'air à portée, bouton tir pressé sans possession
    const airReach = !carrying && b.p.y > 0.55 && b.p.y < 2.7 &&
      dist2(p.pos.x, p.pos.z, b.p.x, b.p.z) < 3.6 && b.lock <= 0 && p.kickCd <= 0;
    if (inp.shoot && airReach) {
      shoot(m, p, 0.72, true);
      inp.shoot = 0;
    }

    const sprint = (!carrying && inp.shoot && p.stam > 0.05 && mag > 0.2);
    if (sprint) {
      p.stam = Math.max(0, p.stam - dt / P.STAM);
      if (p.stam <= 0) ev(m, 'sprint:empty', { player: p });
    } else p.stam = Math.min(1, p.stam + dt / P.STAM_REGEN);

    let spd = P.MAX * (p.isHuman ? 1 : m.aiCfg.spd);
    if (sprint) spd *= P.SPRINT;
    else if (p.stam < 0.08) spd *= P.TIRED;
    if (carrying) spd *= 0.94;
    if (p.charging) spd *= 0.5;
    if (p.isGK) spd *= 1.02;
    if (m.phase !== 'PLAY') spd *= 0.25;

    const tvx = mx * spd, tvz = my * spd;
    p.vel.x += clamp(tvx - p.vel.x, -P.ACC * dt, P.ACC * dt);
    p.vel.z += clamp(tvz - p.vel.z, -P.ACC * dt, P.ACC * dt);
    if (mag < 0.08) {
      const f = Math.min(1, P.FRIC * dt);
      p.vel.x -= p.vel.x * f; p.vel.z -= p.vel.z * f;
    }

    // orientation
    if (mag > 0.15) {
      const want = Math.atan2(mx, my);
      p.face += angDelta(want, p.face) * Math.min(1, dt * (p.charging ? P.TURN_AIM : P.TURN));
    } else if (carrying && !p.charging) {
      const want = Math.atan2(goalX(m, p.team) - p.pos.x, -p.pos.z);
      p.face += angDelta(want, p.face) * Math.min(1, dt * 2);
    }

    if (carrying && m.phase === 'PLAY') {
      if (inp.shoot) { p.charging = true; p.charge = Math.min(1, p.charge + dt / P.CHARGE); }
      else if (p.charging) shoot(m, p, Math.max(0.18, p.charge), false);
      if (inp.pass && p.kickCd <= 0) { passBall(m, p); inp.pass = 0; }
    } else { p.charging = false; p.charge = 0; p.input.pass = 0; }

    if (inp.tackle) { if (!carrying) startTackle(m, p); inp.tackle = 0; }
  }

  // plafond de vitesse absolu
  const vl = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
  if (vl > P.VMAX) { p.vel.x = p.vel.x / vl * P.VMAX; p.vel.z = p.vel.z / vl * P.VMAX; }

  p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt;
  p.stats.distance += vl * dt;

  const lim = 1.2;
  p.pos.x = clamp(p.pos.x, -F.W / 2 - lim, F.W / 2 + lim);
  p.pos.z = clamp(p.pos.z, -F.H / 2 - lim, F.H / 2 + lim);
  if (p.isGK) {
    const d = attackDir(m, p.team);
    p.pos.x = d > 0
      ? clamp(p.pos.x, -F.W / 2 - 0.6, -F.W / 2 + F.BOXX)
      : clamp(p.pos.x, F.W / 2 - F.BOXX, F.W / 2 + 0.6);
    p.pos.z = clamp(p.pos.z, -F.BOXZ / 2, F.BOXZ / 2);
  }
  p.anim += dt * (1.2 + vl * 1.15);
}

export function capVel(p) {
  const v = Math.sqrt(p.vel.x * p.vel.x + p.vel.z * p.vel.z);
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

export function updateBall(m, dt) {
  const b = m.ball;
  b.lock = Math.max(0, b.lock - dt);

  if (b.owner) {
    const o = b.owner;
    if (o.stun > 0 || o.tackleT > 0) {
      b.owner = null; b.lock = 0.15;
      b.v.x = o.vel.x * 0.5; b.v.y = 1.4; b.v.z = o.vel.z * 0.5;
    } else {
      const sp = Math.sqrt(o.vel.x * o.vel.x + o.vel.z * o.vel.z);
      const reach = P.DRIB * (1 + (sp / P.MAX) * (P.TOUCH_SPRINT - 1));
      const bob = Math.sin(o.anim * 11) * 0.06 * Math.min(1, sp / 6);
      b.p.x = clamp(o.pos.x + faceX(o) * reach, -(F.W / 2 - B.R), F.W / 2 - B.R);
      b.p.z = clamp(o.pos.z + faceZ(o) * reach, -(F.H / 2 - B.R), F.H / 2 - B.R);
      b.p.y = B.R + Math.abs(bob);
      b.v.x = o.vel.x; b.v.y = 0; b.v.z = o.vel.z;
      b.spin = 0; b.air = 0;
      return;
    }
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
    b.v.x *= B.ROLL; b.v.z *= B.ROLL;
    b.spin *= B.SPIN_DECAY;
    if (Math.abs(b.v.x) < 0.05) b.v.x = 0;
    if (Math.abs(b.v.z) < 0.05) b.v.z = 0;
  }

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
    if (inMouth) {
      if (Math.abs(b.p.x) > F.W / 2 + 0.4 && m.phase === 'PLAY') {
        const scoringTeam = (b.p.x > 0) === (attackDir(m, 0) > 0) ? 0 : 1;
        if (m.hooks.goal) m.hooks.goal(scoringTeam);
        return;
      }
      if (Math.abs(b.p.x) > F.W / 2 + F.GD - B.R) {
        b.p.x = Math.sign(b.p.x) * (F.W / 2 + F.GD - B.R); b.v.x *= -0.25;
      }
    } else {
      const nearPost = Math.abs(Math.abs(b.p.z) - F.GW / 2) < 0.35 && b.p.y < F.GH;
      b.p.x = Math.sign(b.p.x) * hx; b.v.x *= -B.WALL; b.spin *= -0.5;
      if (nearPost) ev(m, 'ball:post', { x: b.p.x, y: b.p.y, z: b.p.z });
      else ev(m, 'ball:touch', { x: b.p.x, y: b.p.y, z: b.p.z, strength: 0.5 });
    }
  }
  // barre transversale
  if (b.p.y > F.GH - 0.1 && b.p.y < F.GH + 0.3 && Math.abs(b.p.x) > hx - 0.2 &&
      Math.abs(b.p.z) < F.GW / 2 && b.v.y > 0) {
    b.v.y *= -0.5; b.v.x *= -0.4;
    ev(m, 'ball:post', { x: b.p.x, y: b.p.y, z: b.p.z });
  }

  // garde-fou
  b.p.x = clamp(b.p.x, -(F.W / 2 + F.GD), F.W / 2 + F.GD);
  b.p.z = clamp(b.p.z, -(F.H / 2 + 0.5), F.H / 2 + 0.5);
  if (b.p.y < B.R) b.p.y = B.R;
  if (b.p.y > 30) { b.p.y = 30; b.v.y = Math.min(b.v.y, 0); }

  // reprise de balle
  if (b.lock <= 0 && b.p.y < 1.8) {
    let best = null, bd = P.CTRL * P.CTRL;
    for (const p of m.players) {
      if (p.stun > 0 || p.kickCd > 0 || p.tackleT > 0) continue;
      const d = dist2(p.pos.x, p.pos.z, b.p.x, b.p.z);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) {
      const sp = Math.sqrt(best.vel.x * best.vel.x + best.vel.z * best.vel.z);
      const ballSp = Math.sqrt(b.v.x * b.v.x + b.v.z * b.v.z);
      if (best.isGK) {
        b.owner = best; best.gkHold = RULES.GK_HOLD; b.lastTouch = best;
        best.stats.saves++; m.stats.saves[best.team]++;
        ev(m, 'gk:save', { player: best });
      } else if (sp > 7.4 && ballSp > 9) {
        // premier contact lourd : la balle fuit devant au lieu de coller au pied
        b.lock = 0.18; b.lastTouch = best;
        const inv = 1 / (sp || 1);
        b.v.x = best.vel.x * inv * 9 + b.v.x * 0.15;
        b.v.z = best.vel.z * inv * 9 + b.v.z * 0.15;
        b.v.y = 0.6;
        ev(m, 'ball:touch', { x: b.p.x, y: b.p.y, z: b.p.z, strength: 0.35 });
      } else {
        b.owner = best; b.lastTouch = best;
        best.charge = 0; best.charging = false;
        ev(m, 'ball:control', { player: best });
      }
    }
  }

  // possession pour les statistiques
  if (m.phase === 'PLAY' && b.lastTouch) m.stats.poss[b.lastTouch.team] += dt;
}
