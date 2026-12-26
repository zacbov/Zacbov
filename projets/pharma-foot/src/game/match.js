/* Orchestration du match : branche les hooks, appelle la physique, l'IA et les
   règles dans un ordre fixe, gère le ralenti. C'est l'unique point d'entrée du
   gameplay — le rendu ne fait que lire l'état. */

import { createMatch, clearIntent } from './state.js';
import { updatePlayer, separate, updateBall } from './physics.js';
import { updateAI, updatePlans } from './ai.js';
import { updateKeeper } from './keeper.js';
import { updateRules, kickoff, onGoal, commitFoul } from './rules.js';
import { createRecorder, record, startReplay, stepReplay, nextAngle, markGoal } from './replay.js';

const STEP = 1 / 60;

export function newMatch(settings, humans, emit) {
  const m = createMatch(settings, humans);
  m.hooks.event = emit || (() => {});
  m.hooks.goal = (team) => { m.goalTime = m.time; onGoal(m, team); markGoal(m.rec); };
  m.hooks.foul = (a, b) => commitFoul(m, a, b);
  m.rec = createRecorder(12);
  kickoff(m, 0, true);
  return m;
}

/* La simulation avance par pas de 1/60 s au plus : même jeu, même physique à
   20 comme à 144 images par seconde, et un tir ne traverse jamais le gardien. */
export function updateMatch(m, dt) {
  const n = Math.max(1, Math.ceil(dt / STEP - 1e-3));
  for (let i = 0; i < n; i++) tick(m, dt / n);
}

function endReplay(m) {
  m.hooks.event('replay:end', null);
  kickoff(m, m.kickoffTeam, false);
}

function tick(m, dt) {
  m.time += dt;
  if (m.phase === 'REPLAY') {
    // un nouvel appui sur TIR ou PASSE passe au plan suivant
    let skip = false;
    for (const p of m.players) {
      if (!p.isHuman) continue;
      const press = p.input.shoot || p.input.pass;
      if (press && !p.skipHeld) skip = true;
      p.skipHeld = !!press;
    }
    const pass = m.rec.pass;
    if ((skip && nextAngle(m.rec)) || stepReplay(m.rec, m, dt)) endReplay(m);
    else if (m.rec.pass !== pass) m.hooks.event('replay:angle', { pass: m.rec.pass });
    return;
  }

  const before = m.phase;
  const want = updateRules(m, dt);
  // un replacement (coup franc, engagement, mi-temps) rend le tampon inutilisable
  if (m.phase !== before && (m.phase === 'SET' || m.phase === 'KICKOFF' || m.phase === 'HALFTIME')) m.rec.reset();
  if (want === 'replay') {
    if (startReplay(m.rec, m)) {
      for (const p of m.players) { clearIntent(p); p.skipHeld = true; }
      m.phase = 'REPLAY';
      m.hooks.event('replay:start', { scorer: m.scorer });
      m.hooks.event('replay:angle', { pass: 0 });
      return;
    }
    kickoff(m, m.kickoffTeam, false);
    return;
  }

  if (m.phase === 'PLAY') updatePlans(m, dt);
  for (const p of m.players) {
    const i = p.input;
    if (m.phase === 'SET') {
      if (p !== m.set.taker || !p.isHuman) { i.mx = 0; i.my = 0; }
      i.tackle = 0; i.sprint = 0;
    } else if (m.phase === 'GOAL' || m.phase === 'END' || m.phase === 'HALFTIME') {
      if (!p.isHuman) celebrate(m, p);
      i.tackle = 0;
    } else if (p.isGK) updateKeeper(m, p, dt);
    else if (!p.isHuman) updateAI(m, p, dt);
    updatePlayer(m, p, dt);
  }
  separate(m);

  if (m.phase === 'PLAY' || m.phase === 'GOAL') updateBall(m, dt);
  else if (m.phase !== 'SET') {
    m.ball.lock = 0.2;
    if (m.ball.owner) m.ball.owner = null;
  }

  // on enregistre aussi le début de la célébration, pour voir le filet trembler
  if (m.phase === 'PLAY' || (m.phase === 'GOAL' && m.time - m.goalTime < 1)) record(m.rec, m, dt);
}

/* Après un but, les partenaires courent vers le buteur. */
function celebrate(m, p) {
  const i = p.input, s = m.scorer;
  i.mx = 0; i.my = 0; i.shoot = 0; i.pass = 0; i.sprint = 0;
  if (m.phase !== 'GOAL' || !s || p.isGK || p.team !== m.lastGoalTeam || p === s) return;
  const dx = s.pos.x - p.pos.x, dz = s.pos.z - p.pos.z, d = Math.hypot(dx, dz);
  if (d > 3) { i.mx = dx / d; i.my = dz / d; }
}

/* Un humain rejoint en cours de match : il prend une place d'IA de son équipe. */
export function assignSlot(m, human) {
  const t = human.team | 0;
  for (const p of m.players) {
    if (p.team === t && !p.isGK && !p.isHuman) {
      p.isHuman = true; p.ctrl = human.id;
      p.name = human.name; p.num = human.num; p.custom = human.custom;
      human.player = p;
      return p;
    }
  }
  return null;
}

export function releaseSlot(m, human) {
  if (human.player) {
    human.player.isHuman = false;
    human.player.ctrl = null;
    clearIntent(human.player);
  }
}
