/* Simulation sans affichage : matchs complets puis tests de comportement.
   node tools/sim.mjs */
import { newMatch, updateMatch } from '../src/game/match.js';
import { FIELD as F, PLAYER as P } from '../src/game/config.js';
import { ANGLES } from '../src/game/replay.js';

const human = (i, team) => ({ id: 'h' + i, name: 'H' + i, num: 9 + i, online: true, team,
  custom: { skin: '#e0b48a', hair: '#222', accent: '#fff', shorts: '#fff', shoes: '#111', pattern: 'stripes' } });
const base = { dur: 240, gk: true, fouls: true, halves: true, diff: 'normal' };
const dt = 1 / 60;

/* Pilote : court au ballon, charge puis relâche ses tirs, passe sous pression. */
function drive(m) {
  for (const h of m.humans) {
    const p = h.player, b = m.ball, i = p.input;
    if (!p) continue;
    h.k = (h.k || 0) - 1;
    const gx = (p.team === 0 ? 1 : -1) * (m.half === 2 ? -1 : 1) * F.W / 2;
    let tx = b.p.x, tz = b.p.z;
    if (b.owner === p) {
      tx = gx; tz = 0;
      // contourne l'adversaire qui barre la route
      for (const o of m.players) if (o.team !== p.team && !o.isGK && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 5 && (o.pos.x - p.pos.x) * gx > 0)
        tz = p.pos.z + (p.pos.z > o.pos.z ? 1 : -1) * 25 * (Math.abs(p.pos.z) > 19 ? -1 : 1);
    }
    else if (b.owner && b.owner.team === p.team) { tx = b.p.x + Math.sign(gx) * 9; tz = p.id % 2 ? 9 : -9; }
    const dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz) || 1;
    i.mx = dx / d; i.my = dz / d;
    if (h.k > 0) continue;
    if (i.shoot || i.pass) { i.shoot = 0; i.pass = 0; h.k = 20; continue; }
    if (b.owner === p) {
      if (Math.hypot(gx - p.pos.x, p.pos.z) < 20) { i.shoot = 1; h.k = 25; }
      else if (m.settings.fmt > 1 && Math.random() < 0.02) { i.pass = 1; h.k = 5 + Math.random() * 40; }
    } else if (b.owner && b.owner.team !== p.team && d < 2.2 && Math.random() < 0.02) i.tackle = 1;
  }
}

function run(label, settings, nh, versus, d = dt) {
  const hs = []; for (let i = 0; i < nh; i++) hs.push(human(i, versus ? i % 2 : 0));
  const c = {}; let own = 0, recv = 0, sent = 0;
  const m = newMatch({ ...base, ...settings }, hs, (t, e) => {
    c[t] = (c[t] || 0) + 1;
    if (t === 'goal' && e.own) own++;
    if (t === 'ball:kick' && e.kind === 'pass') sent++;
    if (t === 'ball:control' && e.pass) recv++;
  });
  let err = null, out = 0, idle = 0, mi = 0, mv = 0, s = 0;
  try {
    for (; s < 1200 / d; s++) {
      drive(m); updateMatch(m, d);
      const b = m.ball;
      if (![b.p.x, b.p.y, b.p.z, ...m.players.flatMap((p) => [p.pos.x, p.pos.z, p.face, p.anim])].every(isFinite)) throw new Error('NaN');
      if (Math.abs(b.p.x) > F.W / 2 + F.GD + 0.5 || Math.abs(b.p.z) > F.H / 2 + 1) out++;
      for (const p of m.players) mv = Math.max(mv, Math.hypot(p.vel.x, p.vel.z));
      if (m.phase === 'PLAY' && !b.owner && Math.hypot(b.v.x, b.v.z) < 0.4) mi = Math.max(mi, idle += d); else idle = 0;
      if (m.phase === 'END') break;
    }
  } catch (e) { err = e; }
  const ok = !err && !out && mi < 6 && m.phase === 'END' && mv < 17.01 && (c['replay:start'] || 0) === (c['replay:end'] || 0);
  const S = m.stats, po = S.poss[0] + S.poss[1];
  console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${label.padEnd(20)} ${m.score.join('-').padEnd(6)} tirs ${S.shots.join('/')} cadrés ${S.onTarget.join('/')} arrêts ${S.saves.join('/')} passes ${sent} reçues ${Math.round(recv / (sent || 1) * 100)}% fautes ${c.foul || 0} vols ${c.steal || 0} csc ${own} poss ${Math.round(S.poss[0] / po * 100)}% inerte ${mi.toFixed(1)} ${(s * d).toFixed(0)}s`);
  if (err) console.log(err.stack.split('\n').slice(0, 4).join('\n'));
  return { ok, m, recv: recv / sent };
}

let all = true;
const R = [['1v1 facile', { fmt: 1, diff: 'easy' }, 1], ['3v3 normal', { fmt: 3 }, 2], ['5v5 difficile', { fmt: 5, diff: 'hard' }, 4],
  ['4v4 IA seule', { fmt: 4 }, 0], ['5v5 IA facile', { fmt: 5, diff: 'easy' }, 0], ['3v3 sans gardiens', { fmt: 3, gk: false }, 2],
  ['3v3 versus', { fmt: 3, mode: 'versus' }, 4, true], ['2v2 sans fautes', { fmt: 2, fouls: false }, 2], ['3v3 à 20 i/s', { fmt: 3 }, 2, false, 1 / 20]];
for (const r of R) all &= run(...r).ok;

/* ------------------------------------------------ tests de comportement */
function check(name, ok, info) { all &= !!ok; console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${name}${info ? ' — ' + info : ''}`); }

/* Terrain nu : un humain, un partenaire, adversaires écartés. */
function stage(opt = {}) {
  const ev = [], h = human(0, 0);
  const m = newMatch({ ...base, fmt: opt.fmt || 3, gk: true, fouls: false }, [h], (t, e) => ev.push([t, e && { ...e }]));
  while (m.phase !== 'PLAY') updateMatch(m, dt);
  ev.length = 0;
  for (const p of m.players) if (p.team === 1 && !p.isGK) { p.pos.x = -30; p.pos.z = 20; p.stun = 99; }
  const me = h.player; me.pos.x = 0; me.pos.z = 0; me.vel.x = me.vel.z = 0; me.face = Math.PI / 2;
  const b = m.ball; b.owner = me; b.lastTouch = me; b.lock = 0;
  return { m, me, b, ev, step(s) { for (let i = 0; i < Math.round(s / dt); i++) updateMatch(m, dt); } };
}
{ // 1. durée d'appui -> distance
  const far = [];
  for (const hold of [0.05, 0.7]) {
    const s = stage(); const ms = s.m.players.filter((p) => p.team === 0 && !p.isGK && p !== s.me);
    ms[0].pos.x = 9; ms[0].pos.z = 1; ms[1].pos.x = 30; ms[1].pos.z = -1;
    for (const q of ms) { q.stun = 0; q.isHuman = true; }
    s.me.input.pass = 1; s.step(hold); s.me.input.pass = 0; s.step(0.05);
    const k = s.ev.find((e) => e[0] === 'ball:kick'); far.push(k && k[1].to === ms[0] ? 'court' : k && k[1].to === ms[1] ? 'long' : '?');
  }
  check('1. passe : appui bref = court, long = loin', far.join() === 'court,long', far.join());
}
{ let ok = 0; const N = 60;
  for (let i = 0; i < N; i++) { const s = stage(); const q = s.m.players.find((p) => p.team === 0 && !p.isGK && p !== s.me);
    q.pos.x = 8 + Math.random() * 18; q.pos.z = Math.random() * 20 - 10; s.me.face = Math.atan2(q.pos.x, q.pos.z);
    s.me.input.pass = 1; s.step(0.05); s.me.input.pass = 0; s.step(2.4);
    if (s.ev.some((e) => e[0] === 'ball:control' && e[1].pass)) ok++; }
  check('1. le receveur désigné contrôle le ballon', ok / N > 0.9, ok + '/' + N); }
{ const s = stage(); const q = s.m.players.find((p) => p.team === 0 && !p.isGK && p !== s.me); q.pos.x = 16; q.pos.z = 3;
  s.b.owner = q; s.me.input.pass = 1; s.step(0.1); s.me.input.pass = 0; s.step(3);
  check("1. l'appel de balle est entendu", s.ev.some((e) => e[0] === 'ball:kick' && e[1].to === s.me)); }
{ for (const [n, key] of [['tir', 'shoot'], ['passe', 'pass']]) {
    const s = stage(); s.b.owner = null; s.b.p.x = 12; s.b.v.x = -14; s.b.target = s.me; s.b.targetT = 3; s.b.lastTouch = null;
    s.me.input[key] = 1; s.step(0.08); s.me.input[key] = 0; const early = s.b.owner == null; s.step(1.6);
    const k = s.ev.find((e) => e[0] === 'ball:kick' && e[1].player === s.me);
    check(`2. ${n} demandé avant le contrôle : exécuté`, early && k && (k[1].kind === 'pass') === (key === 'pass')); } }
{ const rate = (press, wide) => { let on = 0; const N = 300;
    for (let i = 0; i < N; i++) { const s = stage(); for (const g of s.m.players) if (g.isGK) { g.pos.z = 11; g.stun = 99; }
      s.me.pos.x = 18; s.me.pos.z = Math.random() * 16 - 8; s.b.p.x = 18.6; s.b.p.z = s.me.pos.z;
      if (press) { const o = s.m.players.find((p) => p.team === 1 && !p.isGK); o.stun = 0; o.isHuman = true; o.pos.x = s.me.pos.x - 1.3; o.pos.z = s.me.pos.z; }
      const tz = (Math.random() * 2 - 1) * wide; s.me.input.mx = 0.9; s.me.face = Math.atan2(18, tz - s.me.pos.z);
      const l = Math.hypot(18, tz - s.me.pos.z); s.me.input.mx = 18 / l; s.me.input.my = (tz - s.me.pos.z) / l;
      s.me.input.shoot = 1; const o = s.m.players.find((p) => p.team === 1 && !p.isGK);
      for (let j = 0; j < 30; j++) { if (press) { o.pos.x = s.me.pos.x - 1.3; o.pos.z = s.me.pos.z; } updateMatch(s.m, dt); }
      s.me.input.shoot = 0; s.step(1.2);
      if (s.ev.some((e) => e[0] === 'goal')) on++; } return on / N; };
  const a = rate(false, 7), b2 = rate(true, 7);
  check('3. aide au tir : cadré même en visant un peu à côté', a > 0.85, Math.round(a * 100) + ' % libre, ' + Math.round(b2 * 100) + ' % sous pression');
  check('3. la pression dégrade le tir', b2 < a - 0.02); }
{ const reach = (sprint) => { const s = stage(); s.me.pos.x = -25; s.b.p.x = -24; let mx = 0, touches = 0;
    s.me.input.mx = 1; s.me.input.sprint = 0; s.step(0.5); if (sprint) { s.me.isHuman = true; s.me.shootHeld = true; s.me.input.shoot = 1; }
    for (let i = 0; i < 90; i++) { updateMatch(s.m, dt); if (s.b.owner !== s.me) return [-1, 0]; mx = Math.max(mx, Math.hypot(s.b.p.x - s.me.pos.x, s.b.p.z - s.me.pos.z)); }
    return [mx, s.ev.filter((e) => e[0] === 'dribble').length]; };
  const j = reach(false), r = reach(true);
  check('4. conduite par touches, plus longues en sprint', j[1] >= 2 && r[0] > j[0] + 0.1, `course ${j[0].toFixed(2)} m, sprint ${r[0].toFixed(2)} m, ${j[1]} touches`); }
{ const m = newMatch({ ...base, fmt: 5 }, [], () => {}); let cl = 0, n = 0, marked = 0;
  for (let i = 0; i < 60 * 90; i++) { updateMatch(m, dt); if (m.phase !== 'PLAY' || !m.ball.owner || m.ball.owner.isGK || i % 10) continue;
    const t = 1 - m.ball.owner.team, us = m.players.filter((p) => p.team === t && !p.isGK && p.stun <= 0); n++;
    cl += us.filter((p) => p.ai.role === 1).length === 1; marked += us.filter((p) => p.ai.role === 3).length; }
  check('5. un seul presseur, les autres couvrent et marquent', cl / n > 0.85 && marked / n > 1.5, `${Math.round(cl / n * 100)} %, ${(marked / n).toFixed(1)} marqueurs`); }
{ const k = { catch: 0, parry: 0, goal: 0, dive: 0 }; const N = 300, res = {};
  for (const diff of ['easy', 'normal', 'hard']) { let g = 0;
    for (let i = 0; i < N; i++) { const s = stage(); s.m.aiCfg = { easy: 0, normal: 0, hard: 0, ...s.m.aiCfg };
      s.m.aiCfg = (await import('../src/game/config.js')).AI[diff];
      s.me.pos.x = 16; s.me.pos.z = Math.random() * 14 - 7; s.b.p.x = 16.6; s.b.p.z = s.me.pos.z; s.step(0.6); s.me.pos.x = 16; s.b.owner = s.me;
      const tz = Math.random() * 9 - 4.5, l = Math.hypot(20, tz - s.me.pos.z); s.me.face = Math.atan2(20, tz - s.me.pos.z); s.me.input.mx = 20 / l; s.me.input.my = (tz - s.me.pos.z) / l;
      s.me.input.shoot = 1; s.step(0.3 + Math.random() * 0.6); s.me.input.shoot = 0; s.step(1.5);
      if (s.ev.some((e) => e[0] === 'goal')) { g++; k.goal++; } if (s.ev.some((e) => e[0] === 'gk:dive')) k.dive++;
      const sv = s.ev.find((e) => e[0] === 'gk:save'); if (sv) k[sv[1].kind]++; }
    res[diff] = g / N; }
  check('6. gardien : captation, déviation et plongeon', k.catch > 20 && k.parry > 20 && k.dive > 60, JSON.stringify(k));
  check('6. gardien battu plus souvent en facile', res.easy > res.hard + 0.05, Object.entries(res).map(([a, b]) => a + ' ' + Math.round(b * 100) + '% de buts').join(', ')); }
{ const ev = []; const m = newMatch({ ...base, fmt: 3 }, [], (t, e) => ev.push([t, e && e.pass, e && e.scorer])); let i = 0, t0 = 0, dur = 0, acts = new Set();
  for (; i < 60 * 1500 && !ev.some((e) => e[0] === 'replay:end'); i++) { updateMatch(m, dt); if (m.phase === 'REPLAY') { dur += dt; for (const p of m.players) if (p.act) acts.add(p.act); } if (m.phase === 'END') break; }
  const a = ev.filter((e) => e[0] === 'replay:angle').map((e) => ANGLES[e[1]].name);
  check('8. ralenti : angles enchaînés et gestes rejoués', a.length >= 2 && a[0] === 'LARGE' && a.at(-1) === 'FILET' && acts.size > 1, a.join(' > ') + `, ${dur.toFixed(1)} s, ${acts.size} gestes`); }

/* ------------------------------------------------ gestes techniques */
const { ACT, ACT_DUR } = await import('../src/game/acts.js');
const { SKILLS, startSkill, shielded } = await import('../src/game/skills.js');
{ // commande : course vers +x, puis stick + durée d'appui
  const cmd = (dx, dy, hold, name) => { const s = stage(); s.me.input.mx = 1; s.step(0.6);
    s.me.input.mx = dx; s.me.input.my = dy; s.me.input.tackle = 1; s.me.input.skill = 1; s.step(hold); s.me.input.skill = 0; s.step(0.05);
    const e = s.ev.find((x) => x[0] === 'skill'); return [name, e && e[1].id, s.ev.some((x) => x[0] === 'tackle')]; };
  const got = [cmd(1, 0, 0.1, ACT.STEPOVER), cmd(0, 1, 0.1, ACT.CROQUETA), cmd(-1, 0, 0.1, ACT.DRAGBACK), cmd(0, 0, 0.1, ACT.FAKE),
    cmd(1, 0, 0.3, ACT.RAINBOW), cmd(0, -1, 0.3, ACT.ELASTICO), cmd(-1, 0, 0.3, ACT.ROULETTE), cmd(0, 0, 0.3, ACT.ROULETTE)];
  check('10. chaque commande donne son geste, jamais un tacle', got.every((g) => g[0] === g[1] && !g[2]), got.map((g) => g[1] || '?').join(' ')); }
{ const s = stage(); s.b.owner = null; s.b.p.x = 20; s.me.input.tackle = 1; s.me.input.skill = 1; s.step(0.05);
  check('10. sans ballon, le même bouton tacle', s.ev.some((e) => e[0] === 'tackle') && !s.ev.some((e) => e[0] === 'skill')); }
for (const id of Object.keys(SKILLS).map(Number)) { // seul : le ballon reste au joueur, la sortie est nette
  let kept = 0, gap = 0, out = 0, jump = 0; const N = 30;
  for (let i = 0; i < N; i++) { const s = stage(); s.me.input.mx = 1; s.step(0.7); const x0 = s.me.pos.x;
    startSkill(s.m, s.me, id, i % 2 ? 1 : -1); let px = s.b.p.x, pz = s.b.p.z;
    if (id === ACT.DRAGBACK) s.me.input.mx = -1;
    for (let k = 0; k < ACT_DUR[id] * 60; k++) { updateMatch(s.m, dt); jump = Math.max(jump, Math.hypot(s.b.p.x - px, s.b.p.z - pz)); px = s.b.p.x; pz = s.b.p.z; if (s.b.owner === s.me) gap = Math.max(gap, Math.hypot(px - s.me.pos.x, pz - s.me.pos.z)); }
    out += Math.hypot(s.me.vel.x, s.me.vel.z) / N; s.step(1.1); if (s.b.owner === s.me) kept++; }
  check('11. ' + SKILLS[id].name.toLowerCase(), kept >= N * 0.9 && gap < 1.7 && out > 7, `gardé ${kept}/${N}, ballon à ${gap.toFixed(2)} m au plus, sortie ${out.toFixed(1)} m/s, saut ${jump.toFixed(2)}`); }
{ // tacle de face, geste au bon moment ou non
  const duel = (id, lead) => { let lost = 0; const N = 200; for (let i = 0; i < N; i++) { const s = stage(); s.me.pos.x = -10; s.b.p.x = -9; s.me.input.mx = 1; s.step(0.5);
      const o = s.m.players.find((p) => p.team === 1 && !p.isGK); o.stun = 0; o.isHuman = true; o.pos.x = s.me.pos.x + 5.5; o.pos.z = s.me.pos.z; o.vel.x = o.vel.z = 0; o.face = -Math.PI / 2;
      if (id) startSkill(s.m, s.me, id, 1); s.step(lead); if (o.sold <= 0) { o.input.tackle = 1; } s.step(0.7); if (s.ev.some((e) => e[0] === 'tackle:hit')) lost++; } return lost / N; };
  const a = duel(0, 0.1), b = duel(ACT.CROQUETA, 0.1), c = duel(ACT.ROULETTE, 0.15);
  check('12. un geste au bon moment évite le tacle', b < a * 0.5 && c < a * 0.5, `ballon perdu : sans geste ${Math.round(a * 100)} %, double contact ${Math.round(b * 100)} %, roulette ${Math.round(c * 100)} %`); }
{ const rate = (n) => { let w = 0; const N = 400; for (let i = 0; i < N; i++) { const s = stage(); s.me.stam = 1; const o = s.m.players.find((p) => p.team === 1 && !p.isGK); s.me.skLast = ACT.STEPOVER; s.me.skLastT = s.m.time; s.me.skSame = n - 1; if (!n) s.me.skLast = 0;
      o.stun = 0; o.isHuman = false; o.pos.x = 2.6; o.pos.z = 0; startSkill(s.m, s.me, ACT.STEPOVER, 1); s.step(0.32); if (s.ev.some((e) => e[0] === 'skill:sold' && !e[1].tackle)) w++; } return w / N; };
  const a = rate(0), b = rate(3); check('13. un geste répété trompe moins', b < a * 0.5 && a > 0.3, `${Math.round(a * 100)} % puis ${Math.round(b * 100)} %`); }
{ const n = {}; for (const diff of ['easy', 'normal', 'hard']) { let k = 0, w = 0; const ids = new Set();
    for (let g = 0; g < 3; g++) { const m = newMatch({ ...base, fmt: 4, diff }, [], (t, e) => { if (t === 'skill') { k++; ids.add(e.id); } if (t === 'skill:beat') w++; }); for (let i = 0; i < 60 * 400 && m.phase !== 'END'; i++) updateMatch(m, dt); }
    n[diff] = [Math.round(k / 3), Math.round(w / 3), ids.size]; }
  check("14. l'IA dribble, plus souvent en difficile", n.hard[0] > n.easy[0] && n.normal[0] > 4 && n.normal[0] < 70, 'par match (tentés, réussis, variété) ' + JSON.stringify(n)); }
console.log(all ? '\n>>> SIMULATION : TOUT PASSE' : '\n>>> SIMULATION : ÉCHECS');
process.exit(all ? 0 : 1);
