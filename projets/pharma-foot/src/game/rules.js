/* Règles : phases, engagements, buts, fautes, coups francs, penalties,
   mi-temps et fin de match. Le module ne connaît ni le rendu ni l'audio. */

import { FIELD as F, PLAYER as P, RULES as R, BALL as B } from './config.js';
import { clamp, dist2, attackDir, goalX, ownX, resetPositions, clearIntent } from './state.js';
import { ACT, setAct } from './acts.js';

function ev(m, type, payload) { if (m.hooks.event) m.hooks.event(type, payload); }
function setPhase(m, to) {
  if (m.phase === to) return;
  const from = m.phase;
  m.phase = to;
  ev(m, 'phase', { from, to });
}

export function kickoff(m, team, first) {
  resetPositions(m, team);
  m.kickoffTeam = team;
  m.timer = first ? R.KICKOFF_FIRST : R.KICKOFF_T;
  setPhase(m, 'KICKOFF');
  ev(m, 'whistle', { long: false });
  ev(m, 'kickoff', { team, first });
}

export function onGoal(m, team) {
  const b = m.ball;
  // un tir dévié par le gardien ou un défenseur reste au tireur, pas en CSC
  let scorer = b.lastTouch;
  if (scorer && scorer.team !== team && b.shooter && b.shooter.team === team && m.time - b.shooterT < 2.5) scorer = b.shooter;
  const own = !!(scorer && scorer.team !== team);
  b.shot = -1; b.target = null;
  let k = 0;
  for (const p of m.players) {
    if (p.stun > 0 || p.diveT > 0) continue;
    if (p === scorer && !own) setAct(p, [ACT.JOY_ARMS, ACT.JOY_FIST, ACT.JOY_JUMP][(Math.random() * 3) | 0]);
    else if (p.team === team) setAct(p, k++ % 2 ? ACT.JOY_FIST : ACT.JOY_JUMP);
    else setAct(p, ACT.SAD);
  }
  m.score[team]++;
  if (scorer && !own) scorer.stats.goals++;
  if (scorer && !own) m.stats.onTarget[scorer.team]++;
  m.scorer = scorer; m.lastGoalTeam = team;
  m.kickoffTeam = 1 - team;
  m.timer = R.GOAL_T;
  setPhase(m, 'GOAL');
  ev(m, 'whistle', { long: false });
  ev(m, 'goal', { team, scorer, own });
}

export function commitFoul(m, fouler, victim) {
  m.foulCd = R.FOUL_CD;
  victim.stun = 1.0; fouler.stun = 0.7;
  fouler.tackleT = 0; fouler.tackleCd = 2.0;
  setAct(victim, ACT.FALL);
  fouler.stats.fouls++; m.stats.fouls[fouler.team]++;
  const sx = clamp(victim.pos.x, -F.W / 2 + 3, F.W / 2 - 3);
  const sz = clamp(victim.pos.z, -F.H / 2 + 2.5, F.H / 2 - 2.5);
  const inBox = Math.abs(sx - ownX(m, fouler.team)) < F.BOXX && Math.abs(sz) < F.BOXZ / 2;
  ev(m, 'whistle', { long: false });
  ev(m, 'foul', { fouler, victim, penalty: inBox });
  startSetPiece(m, victim.team, sx, sz, inBox);
}

export function startSetPiece(m, team, sx, sz, pen) {
  const b = m.ball, d = attackDir(m, team);
  m.timer = pen ? R.PEN_T : R.SET_T;
  setPhase(m, 'SET');
  if (pen) { b.p.x = goalX(m, team) - d * F.PEN; b.p.z = 0; }
  else { b.p.x = sx; b.p.z = sz; }
  b.p.y = B.R; b.v.x = 0; b.v.y = 0; b.v.z = 0;
  b.owner = null; b.spin = 0; b.lock = 99;
  b.target = null; b.shot = -1; b.shooter = null;

  let taker = null, bd = 1e9;
  for (const p of m.players) {
    if (p.team !== team || p.isGK) continue;
    const s = dist2(p.pos.x, p.pos.z, b.p.x, b.p.z) * (p.isHuman ? 0.45 : 1) * (p.stun > 0 ? 4 : 1);
    if (s < bd) { bd = s; taker = p; }
  }
  m.set.taker = taker; m.set.pen = pen; m.set.team = team;

  for (const p of m.players) {
    p.vel.x = 0; p.vel.z = 0; p.charge = 0; p.charging = false;
    p.tackleT = 0; p.kickCd = 0; p.diveT = 0; p.beaten = false; p.ai.wind = 0; p.ai.runT = 0;
    clearIntent(p);
    if (p === taker) { p.act = 0;
      p.pos.x = b.p.x - d * 1.7; p.pos.z = b.p.z; p.stun = 0;
      p.face = Math.atan2(goalX(m, team) - p.pos.x, -p.pos.z);
      continue;
    }
    if (pen) {
      if (p.isGK) { p.pos.x = ownX(m, p.team) + attackDir(m, p.team) * 0.7; p.pos.z = clamp(p.pos.z, -2, 2); }
      else {
        p.pos.x = goalX(m, team) - d * (F.BOXX + 3 + Math.abs(p.home.z) * 0.15);
        p.pos.z = clamp(p.home.z, -F.H / 2 + 3, F.H / 2 - 3);
      }
    } else if (!p.isGK) {
      const dx = p.pos.x - b.p.x, dz = p.pos.z - b.p.z;
      const dd = Math.sqrt(dx * dx + dz * dz);
      const need = p.team === team ? R.MATE_DIST : R.WALL_DIST;
      if (dd < need) {
        if (dd < 1e-3) { p.pos.x = b.p.x - d * need; p.pos.z = b.p.z + 0.5; }
        else { p.pos.x = b.p.x + (dx / dd) * need; p.pos.z = b.p.z + (dz / dd) * need; }
      }
      p.pos.x = clamp(p.pos.x, -F.W / 2 + 1, F.W / 2 - 1);
      p.pos.z = clamp(p.pos.z, -F.H / 2 + 1, F.H / 2 - 1);
    }
    p.face = Math.atan2(b.p.x - p.pos.x, b.p.z - p.pos.z);
  }
}

function releaseSetPiece(m) {
  setPhase(m, 'PLAY');
  m.ball.lock = 0;
  const t = m.set.taker;
  if (t && !t.isGK && t.stun <= 0) { m.ball.owner = t; m.ball.lastTouch = t; }
  m.set.taker = null;
}

function endHalf(m) {
  if (m.settings.halves && m.half === 1) {
    m.half = 2;
    m.clock = m.halfLen;
    m.timer = 3.4;
    setPhase(m, 'HALFTIME');
    ev(m, 'whistle', { long: true });
  } else {
    setPhase(m, 'END');
    ev(m, 'whistle', { long: true });
    ev(m, 'match:end', { score: m.score, stats: m.stats });
  }
}

/* Avance les phases. Renvoie true si une demande de ralenti doit être traitée
   par l'appelant (match.js), qui possède le tampon d'images. */
export function updateRules(m, dt) {
  switch (m.phase) {
    case 'KICKOFF':
      m.timer -= dt;
      if (m.timer <= 0) setPhase(m, 'PLAY');
      break;
    case 'PLAY':
      m.clock -= dt;
      m.foulCd = Math.max(0, m.foulCd - dt);
      if (m.clock <= 0) { m.clock = 0; endHalf(m); }
      break;
    case 'SET':
      m.timer -= dt;
      if (m.timer <= 0) releaseSetPiece(m);
      break;
    case 'GOAL':
      m.timer -= dt;
      if (m.timer <= 0) return 'replay';
      break;
    case 'HALFTIME':
      m.timer -= dt;
      if (m.timer <= 0) kickoff(m, 1, false);
      break;
    default: break;
  }
  return null;
}

export { setPhase };
