/* Simulation sans affichage : valide physique, IA et règles.
   node tools/sim.mjs [nombre de séries] */

import { newMatch, updateMatch } from '../src/game/match.js';
import { FIELD as F } from '../src/game/config.js';

function human(i, team) {
  return {
    id: 'h' + i, name: 'H' + i, num: 9 + i, online: true, team,
    custom: { skin: '#e0b48a', hair: '#222', accent: '#fff', shorts: '#fff', shoes: '#111', pattern: 'stripes' }
  };
}

/* Pilote sommaire pour les « humains » : fonce sur le ballon, tire près du but. */
function drive(m) {
  for (const h of m.humans) {
    const p = h.player;
    if (!p || p.stun > 0) continue;
    const b = m.ball;
    const dx = b.p.x - p.pos.x, dz = b.p.z - p.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    p.input.mx = dx / d; p.input.my = dz / d;
    if (b.owner === p) {
      const gx = (p.team === 0 ? 1 : -1) * (m.half === 2 ? -1 : 1) * F.W / 2;
      const ax = gx - p.pos.x, az = -p.pos.z, ad = Math.hypot(ax, az) || 1;
      p.input.mx = ax / ad; p.input.my = az / ad;
      p.input.shoot = Math.hypot(gx - p.pos.x, p.pos.z) < 22 ? 1 : 0;
    } else p.input.shoot = 0;
    if (Math.random() < 0.0012) p.input.tackle = 1;
    if (Math.random() < 0.002) p.input.pass = 1;
  }
}

function run(label, settings, nHumans, versus) {
  const humans = [];
  for (let i = 0; i < nHumans; i++) humans.push(human(i, versus ? i % 2 : 0));
  const counts = {};
  const m = newMatch(settings, humans, (t) => { counts[t] = (counts[t] || 0) + 1; });

  const dt = 1 / 60;
  let err = null, out = 0, idle = 0, maxIdle = 0, maxV = 0, steps = 0;
  const limit = Math.round(900 / dt);
  try {
    for (let i = 0; i < limit; i++) {
      drive(m);
      updateMatch(m, dt);
      steps++;
      const b = m.ball;
      if (!isFinite(b.p.x) || !isFinite(b.p.y) || !isFinite(b.p.z)) throw new Error('ballon NaN');
      if (Math.abs(b.p.x) > F.W / 2 + F.GD + 0.5 || Math.abs(b.p.z) > F.H / 2 + 1) out++;
      for (const p of m.players) {
        if (!isFinite(p.pos.x) || !isFinite(p.pos.z)) throw new Error('joueur NaN');
        if (Math.abs(p.pos.x) > F.W / 2 + 2 || Math.abs(p.pos.z) > F.H / 2 + 2) out++;
        maxV = Math.max(maxV, Math.hypot(p.vel.x, p.vel.z));
      }
      if (m.phase === 'PLAY' && !b.owner && Math.hypot(b.v.x, b.v.z) < 0.4) { idle += dt; maxIdle = Math.max(maxIdle, idle); }
      else idle = 0;
      if (m.phase === 'END') break;
    }
  } catch (e) { err = e; }

  const ok = !err && out === 0 && maxIdle < 6 && m.phase === 'END' &&
             (counts['replay:start'] || 0) === (counts['replay:end'] || 0) &&
             (counts['replay:start'] || 0) <= (counts['goal'] || 0) &&
             maxV <= 17.01;
  const poss = m.stats.poss[0] + m.stats.poss[1];
  console.log(
    (ok ? 'OK   ' : 'ÉCHEC') + ' | ' + label.padEnd(26) +
    ' ' + m.score[0] + '-' + m.score[1] +
    ' | mi-temps ' + m.half +
    ' | buts ' + (counts['goal'] || 0) + ' ralentis ' + (counts['replay:start'] || 0) + '/' + (counts['replay:end'] || 0) +
    ' | fautes ' + (counts['foul'] || 0) +
    ' | tirs ' + m.stats.shots.join('/') +
    ' | poss ' + (poss ? Math.round(m.stats.poss[0] / poss * 100) : 50) + '%' +
    ' | Vmax ' + maxV.toFixed(1) +
    ' | hors-jeu ' + out + ' inerte ' + maxIdle.toFixed(1) + 's' +
    ' | ' + (steps * dt).toFixed(0) + 's sim' +
    (err ? '\n      ' + err.stack.split('\n').slice(0, 3).join('\n      ') : ''));
  return ok;
}

let all = true;
const base = { dur: 240, gk: true, fouls: true, halves: true };
all &= run('1v1 facile', { ...base, fmt: 1, diff: 'easy' }, 1, false);
all &= run('3v3 normal', { ...base, fmt: 3, diff: 'normal' }, 2, false);
all &= run('5v5 difficile', { ...base, fmt: 5, diff: 'hard' }, 4, false);
all &= run('4v4 IA seule', { ...base, fmt: 4, diff: 'normal' }, 0, false);
all &= run('3v3 sans gardiens', { ...base, fmt: 3, gk: false }, 2, false);
all &= run('3v3 versus', { ...base, fmt: 3, mode: 'versus' }, 4, true);
all &= run('2v2 sans fautes', { ...base, fmt: 2, fouls: false }, 2, false);
all &= run('4v4 une période', { ...base, fmt: 4, halves: false }, 2, false);
console.log(all ? '\n>>> SIMULATION : TOUT PASSE' : '\n>>> SIMULATION : ÉCHECS');
process.exit(all ? 0 : 1);
