/* Orchestration du match : branche les hooks, appelle la physique, l'IA et les
   règles dans un ordre fixe, gère le ralenti. C'est l'unique point d'entrée du
   gameplay — le rendu ne fait que lire l'état. */

import { createMatch } from './state.js';
import { updatePlayer, separate, updateBall } from './physics.js';
import { updateAI, teamStats } from './ai.js';
import { updateRules, kickoff, onGoal, commitFoul } from './rules.js';
import { createRecorder, record, startReplay, stepReplay } from './replay.js';

export function newMatch(settings, humans, emit) {
  const m = createMatch(settings, humans);
  m.hooks.event = emit || (() => {});
  m.hooks.goal = (team) => onGoal(m, team);
  m.hooks.foul = (a, b) => commitFoul(m, a, b);
  m.rec = createRecorder(12);
  m.hooks.replayReset = () => m.rec.reset();
  kickoff(m, 0, true);
  return m;
}

export function updateMatch(m, dt) {
  if (m.phase === 'REPLAY') {
    if (stepReplay(m.rec, m, dt)) {
      m.hooks.event('replay:end', null);
      kickoff(m, m.kickoffTeam, false);
    }
    return;
  }

  const before = m.phase;
  const want = updateRules(m, dt);
  // un replacement (coup franc, engagement, mi-temps) rend le tampon inutilisable
  if (m.phase !== before && (m.phase === 'SET' || m.phase === 'KICKOFF' || m.phase === 'HALFTIME')) m.rec.reset();
  if (want === 'replay') {
    if (startReplay(m.rec, m)) {
      m.phase = 'REPLAY';
      m.hooks.event('replay:start', { scorer: m.scorer });
      return;
    }
    kickoff(m, m.kickoffTeam, false);
    return;
  }

  const st = teamStats(m);
  for (const p of m.players) {
    if (m.phase === 'SET') {
      const i = p.input;
      if (p !== m.set.taker) { i.mx = 0; i.my = 0; }
      i.shoot = 0; i.tackle = 0; i.pass = 0;
    } else if (!p.isHuman) {
      updateAI(m, p, dt, st);
    }
    updatePlayer(m, p, dt);
  }
  separate(m);

  if (m.phase === 'PLAY' || m.phase === 'GOAL') updateBall(m, dt);
  else if (m.phase !== 'SET') {
    m.ball.lock = 0.2;
    if (m.ball.owner) m.ball.owner = null;
  }

  if (m.phase === 'PLAY') record(m.rec, m, dt);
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
    human.player.charging = false;
  }
}
