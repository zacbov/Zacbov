/* Construction de l'état du match. Aucune dépendance au rendu : ce module et
   ceux qui l'accompagnent (physics, ai, rules, match) tournent tels quels sous
   Node pour les simulations de validation. */

import { FIELD, BALL, FORMATIONS, KITS, SKINS, HAIRS, DEFAULT_SETTINGS, AI } from './config.js';

export const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const TAU = Math.PI * 2;
export function dist2(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }
export function dist(ax, az, bx, bz) { return Math.sqrt(dist2(ax, az, bx, bz)); }
export function angDelta(a, b) { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }

/* Sens d'attaque : les équipes changent de camp à la seconde période. */
export function attackDir(m, team) {
  const base = team === 0 ? 1 : -1;
  return m.half === 2 ? -base : base;
}
export function goalX(m, team) { return attackDir(m, team) * FIELD.W / 2; }
export function ownX(m, team) { return -attackDir(m, team) * FIELD.W / 2; }

let uid = 1;
export function createPlayer(m, team, idx, n, human) {
  const kit = KITS[m.settings.kit] || KITS[0];
  const teamColor = team === 0 ? kit.a : kit.b;
  const sk = (Math.random() * SKINS.length) | 0;
  const custom = human ? human.custom : {
    skin: SKINS[sk],
    hair: HAIRS[(Math.random() * Math.random() * (sk > 2 ? 2 : 5)) | 0],
    accent: team === 0 ? '#ffffff' : '#141414',
    shorts: team === 0 ? '#ffffff' : '#141414',
    shoes: ['#101010', '#ffffff', '#f2c94c', '#e0353f'][(Math.random() * 4) | 0],
    pattern: 'plain'
  };
  const isGK = idx === -1;
  const p = {
    id: uid++, team, idx, isGK,
    isHuman: !!human, ctrl: human ? human.id : null,
    name: human ? human.name : (isGK ? 'GARDIEN' : 'CPU ' + (idx + 1)),
    num: human ? human.num : (isGK ? 1 : idx + 2),
    teamColor, custom,
    pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, face: 0,
    home: { x: 0, z: 0 },
    stun: 0, tackleT: 0, tackleCd: 0, charge: 0, charging: false,
    stam: 1, kickCd: 0, anim: 0, gkHold: 0, sprinting: false,
    // geste en cours (voir acts.js)
    act: 0, actT: 0, actSide: 1, footSide: 1, drib: 0, tookAt: -9,
    // geste technique en cours, et mauvais pied subi (voir skills.js)
    skill: 0, skT: 0, skBase: 0, skTurn: 0, skSide: 1, skSpd: 0, skDone: false, skAim: false, skWin: 0, skWatch: 0, skWeak: 1,
    skCd: 0, skLast: 0, skLastT: -99, skSame: 0, sold: 0, skHeld: false, skHoldT: -1, missed: false, headX: 0, headZ: 0,
    // mémoire des boutons
    shootHeld: false, shootT: 0, intent: false, passHeld: false, passT: 0, passTo: null,
    bufType: 0, bufPow: 0, bufUntil: 0, call: 0,
    // gardien
    react: 0, diveT: 0, diveDir: 0, diveV: 0, beaten: false,
    input: { mx: 0, my: 0, shoot: 0, tackle: 0, skill: 0, pass: 0, sprint: 0 },
    ai: { t: 0, ex: 0, ez: 0, hold: 0, wind: 0, tz: 0, pow: 0, runT: 0, x: 0, z: 0, role: 0, mark: null },
    stats: { goals: 0, shots: 0, passes: 0, tackles: 0, fouls: 0, saves: 0, distance: 0, skills: 0, dribbles: 0 }
  };
  const d = attackDir(m, team);
  if (isGK) { p.home.x = ownX(m, team) + d * 1.4; p.home.z = 0; }
  else {
    const f = FORMATIONS[clamp(n, 1, 5) - 1][idx];
    p.home.x = f[0] * FIELD.W * d;
    p.home.z = f[1] * FIELD.H;
  }
  p.pos.x = p.home.x; p.pos.z = p.home.z;
  p.face = d > 0 ? 0 : Math.PI;
  if (human) human.player = p;
  return p;
}

export function createMatch(settings, humans) {
  const s = Object.assign({}, DEFAULT_SETTINGS, settings || {});
  const m = {
    settings: s,
    aiCfg: AI[s.diff] || AI.normal,
    phase: 'KICKOFF', timer: 0,
    half: 1, clock: s.dur / (s.halves ? 2 : 1), halfLen: s.dur / (s.halves ? 2 : 1),
    score: [0, 0],
    players: [], humans: humans || [],
    ball: { p: { x: 0, y: BALL.R, z: 0 }, v: { x: 0, y: 0, z: 0 }, spin: 0, owner: null, lastTouch: null, lock: 0, air: 0,
      target: null, targetT: 0, tx: 0, tz: 0,        // receveur désigné et point visé
      shot: -1, shooter: null, shooterT: -9 },       // équipe qui tire (-1 : pas de tir en cours)
    time: 0, planT: 0, plan: [null, null],
    kickoffTeam: 0, scorer: null, lastGoalTeam: 0,
    foulCd: 0,
    set: { taker: null, pen: false, team: 0 },
    hooks: {},               // {goal(team), foul(fouler, victim), event(type, payload)}
    stats: {
      poss: [0, 0], shots: [0, 0], onTarget: [0, 0],
      fouls: [0, 0], tackles: [0, 0], saves: [0, 0], passes: [0, 0], dribbles: [0, 0]
    },
    // tampons réutilisés : aucune allocation pendant le jeu
    _v: { x: 0, y: 0, z: 0 }, _e: {}
  };

  // Répartition des humains
  const online = (humans || []).filter((h) => h.online !== false);
  let hA, hB;
  if (s.mode === 'versus') {
    hA = online.filter((h) => (h.team | 0) === 0);
    hB = online.filter((h) => (h.team | 0) === 1);
  } else { hA = online; hB = []; }
  const n = clamp(Math.max(s.fmt, hA.length, hB.length), 1, 5);
  s.fmt = n;
  for (const h of hA) h.team = 0;
  for (const h of hB) h.team = 1;

  for (let i = 0; i < n; i++) m.players.push(createPlayer(m, 0, n - 1 - i, n, hA[i] || null));
  for (let i = 0; i < n; i++) m.players.push(createPlayer(m, 1, n - 1 - i, n, hB[i] || null));
  if (s.gk) { m.players.push(createPlayer(m, 0, -1, n, null)); m.players.push(createPlayer(m, 1, -1, n, null)); }
  return m;
}

/* Oublie tout ordre en attente (phase arrêtée, chute, ballon perdu). */
export function clearIntent(p) {
  p.shootT = 0; p.intent = false; p.passT = 0; p.passTo = null; p.bufType = 0;
  p.charging = false; p.charge = 0;
}

/* Replace les joueurs à leur poste (engagement, changement de camp). */
export function resetPositions(m, kickTeam) {
  for (const p of m.players) {
    const d = attackDir(m, p.team);
    if (p.isGK) { p.home.x = ownX(m, p.team) + d * 1.4; p.home.z = 0; }
    else {
      const f = FORMATIONS[clamp(m.settings.fmt, 1, 5) - 1][p.idx];
      p.home.x = f[0] * FIELD.W * d;
      p.home.z = f[1] * FIELD.H;
    }
    p.pos.x = p.home.x; p.pos.z = p.home.z;
    p.vel.x = 0; p.vel.z = 0;
    p.stun = 0; p.charge = 0; p.charging = false;
    p.tackleT = 0; p.tackleCd = 0; p.stam = 1; p.kickCd = 0;
    p.skill = 0; p.skCd = 0; p.skWatch = 0; p.sold = 0; p.skHoldT = -1; p.input.skill = 0;
    clearIntent(p); p.act = 0; p.actT = 0; p.call = 0; p.drib = 0;
    p.react = 0; p.diveT = 0; p.beaten = false; p.ai.wind = 0; p.ai.runT = 0; p.ai.hold = 0;
    p.input.mx = 0; p.input.my = 0; p.input.shoot = 0; p.input.tackle = 0; p.input.pass = 0;
    if (!p.isGK) {
      if (p.pos.x * d > -2) p.pos.x = -2.5 * d;
      if (p.team === kickTeam && p.idx === 0) { p.pos.x = -1.6 * d; p.pos.z = 0.5; }
    }
    p.face = d > 0 ? 0 : Math.PI;
  }
  const b = m.ball;
  b.p.x = 0; b.p.y = BALL.R; b.p.z = 0;
  b.v.x = 0; b.v.y = 0; b.v.z = 0;
  b.spin = 0; b.owner = null; b.lastTouch = null; b.lock = 0;
  b.target = null; b.shot = -1; b.shooter = null;
}
