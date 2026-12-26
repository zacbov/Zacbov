/* PHARMA-FOOT — écran de rendu.
   Assemblage : contexte partagé, boucle à ordre fixe, un module par domaine. */

import * as THREE from 'three';
import { PARAMS, loadSettings, saveSettings } from './engine/params.js';
import { createBus } from './engine/bus.js';
import { createQuality, TIERS } from './engine/quality.js';
import { createLoop, installErrorPanel } from './engine/loop.js';
import { createNet, roomCode } from './engine/net.js';
import { DEFAULT_SETTINGS, KITS, SKINS, HAIRS } from './game/config.js';
import { newMatch, updateMatch, assignSlot, releaseSlot } from './game/match.js';
import { createRenderer } from './render/renderer.js';
import { createSky } from './render/sky.js';
import { createLighting, installPCSS } from './render/lighting.js';
import { createPitch } from './render/pitch.js';
import { createPlayers } from './render/players.js';
import { createFX } from './render/fx.js';
import { createCamera } from './render/camera.js';
import { createHUD } from './render/hud.js';
import { createAudio } from './audio/audio.js';
import { createCommentary } from './audio/commentary.js';
import { ANGLES } from './game/replay.js';

const showFatal = installErrorPanel();

/* ------------------------------------------------------------- contexte */
const settings = loadSettings();
const ctx = {
  params: PARAMS,
  settings: Object.assign({}, DEFAULT_SETTINGS),
  userSettings: settings,
  bus: createBus(),
  quality: createQuality(PARAMS, settings),
  scene: new THREE.Scene(),
  time: 0, frame: 0,
  perf: new Float32Array(180),          // temps par image bruts, pour les mesures
  exposure: 1.0,
  uniforms: { time: { value: 0 }, hype: { value: 0 }, hypeTarget: 0 }
};

/* Le PCSS se greffe avant toute compilation de matériau. */
if (PARAMS.pcss && PARAMS.shadows && ctx.quality.t.pcss > 0) {
  installPCSS(8, ctx.quality.t.pcss);
}

const app = document.getElementById('app');
const rendering = createRenderer(ctx, app);
ctx.rendering = rendering;

const sky = createSky(ctx);
ctx.scene.add(sky.mesh);
const lighting = createLighting(ctx);
const pitch = createPitch(ctx);
const players = createPlayers(ctx);
const fx = createFX(ctx);
const camera = createCamera(ctx);
const hud = createHUD(ctx);
const audio = createAudio(ctx);
const commentary = createCommentary(ctx, audio, hud.caption);
commentary.bind(() => match);

if (PARAMS.sky) sky.capture(rendering.renderer, ctx.scene);

/* ------------------------------------------------------------- état global */
const humans = new Map();          // id manette -> { id, name, num, custom, photo, team, online, player }
let match = newMatch(ctx.settings, [], (type, payload) => ctx.bus.emit(type, payload));
let net = null;
let room = roomCode(PARAMS.room);

function emit(type, payload) { ctx.bus.emit(type, payload); }

/* ------------------------------------------------------------- réseau */
function send(id, o) { if (net) net.send(id, o); }
function broadcast(o) { if (net) net.send('*', o); }

function handleCtrl(id, d) {
  if (!d || !d.t) return;
  if (d.t === 'join') {
    let h = humans.get(id);
    if (!h) {
      h = {
        id, name: 'JOUEUR', num: 9, online: true, player: null, photo: null, team: null,
        custom: { skin: SKINS[1], hair: HAIRS[0], accent: '#ffffff', shorts: '#ffffff', shoes: '#111111', pattern: 'plain' }
      };
      humans.set(id, h);
    }
    h.online = true;
    if (d.name) h.name = String(d.name).slice(0, 12);
    if (d.num != null) h.num = Math.max(1, Math.min(99, parseInt(d.num) || 9));
    if (d.custom) for (const k in d.custom) h.custom[k] = d.custom[k];
    if (h.team == null) {
      if (ctx.settings.mode === 'versus') {
        const hs = [...humans.values()];
        const a = hs.filter((x) => x !== h && (x.team | 0) === 0).length;
        const b = hs.filter((x) => x.team === 1).length;
        h.team = b < a ? 1 : 0;
      } else h.team = 0;
    }
    if (h.player) { players.rebuild(h.player); if (h.photo) players.setPhoto(h.player, h.photo); }
    else if (match.phase !== 'LOBBY' && running) {
      const p = assignSlot(match, h);
      if (p) { players.rebuild(p); if (h.photo) players.setPhoto(p, h.photo); }
    }
    sendOk(h);
    emit('lobby:change', null);
  } else if (d.t === 'photo') {
    const h = humans.get(id);
    if (!h) return;
    h.photo = d.d;
    if (h.player) players.setPhoto(h.player, d.d);
    emit('lobby:change', null);
  } else if (d.t === 'in') {
    const h = humans.get(id);
    if (!h || !h.player) return;
    const i = h.player.input;
    i.mx = Math.max(-1, Math.min(1, d.x || 0));
    i.my = Math.max(-1, Math.min(1, d.y || 0));
    i.shoot = d.s ? 1 : 0;
    if (d.k) i.tackle = 1;
    i.pass = d.p ? 1 : 0;
  } else if (d.t === 'team') {
    const h = humans.get(id);
    if (!h || running) return;
    h.team = (h.team | 0) === 1 ? 0 : 1;
    if (h.team === 1) ctx.settings.mode = 'versus';
    buildOptions();
    sendOk(h);
    emit('lobby:change', null);
  } else if (d.t === 'start') {
    if (!running) startMatch();
  }
}

function sendOk(h) {
  const kit = KITS[ctx.settings.kit] || KITS[0];
  send(h.id, {
    t: 'ok', name: h.name, team: h.team | 0, mode: ctx.settings.mode,
    color: (h.team | 0) === 1 ? kit.b : kit.a,
    phase: running ? 'play' : 'lobby'
  });
}

function onNet(m) {
  if (m.t === 'ctrl_join') {
    const h = humans.get(m.id);
    if (h) { h.online = true; if (h.player) h.player.isHuman = true; }
    emit('lobby:change', null);
  } else if (m.t === 'ctrl_leave') {
    const h = humans.get(m.id);
    if (h) { h.online = false; releaseSlot(match, h); }
    emit('lobby:change', null);
  } else if (m.t === 'from') handleCtrl(m.id, m.d);
}

/* ------------------------------------------------------------- match */
let running = false;

function startMatch() {
  audio.init();
  commentary.enabled = true;
  const list = [...humans.values()].filter((h) => h.online);
  match = newMatch(ctx.settings, list, emit);
  players.sync(match);
  for (const h of list) if (h.photo && h.player) players.setPhoto(h.player, h.photo);
  fx.clearPreviews();
  running = true;
  hud.showLobby(false);
  hud.hideResult();
  hud.setKit(ctx.settings.kit);
  broadcast({ t: 'phase', p: 'play' });
}

function backToLobby() {
  running = false;
  commentary.enabled = false; commentary.stop();
  match.phase = 'LOBBY';
  hud.showLobby(true);
  hud.hideResult();
  broadcast({ t: 'phase', p: 'lobby' });
  emit('lobby:change', null);
}

/* ------------------------------------------------------------- réactions */
ctx.bus.on('goal', (e) => {
  const scorerName = !e.scorer ? '' : e.scorer.isHuman ? e.scorer.name.toUpperCase() : 'N° ' + e.scorer.num;
  hud.banner('BUT !', scorerName + (e.own ? ' (CSC)' : ''), 2.0, 'goal');
  pitch.cheer(e.team === 0 ? 1 : 0.55);
  camera.impulse(0.5); camera.punch(0.6);
  for (const h of humans.values()) if (h.player) send(h.id, { t: 'goal', me: h.player === e.scorer, team: e.team });
});
ctx.bus.on('foul', (e) => {
  hud.banner(e.penalty ? 'PENALTY' : 'COUP FRANC', e.victim.isHuman ? e.victim.name.toUpperCase() : '', 1.8, 'foul');
  camera.impulse(0.25);
  for (const h of humans.values()) if (h.player) send(h.id, { t: 'buzz', ms: h.player === e.victim ? 220 : 40 });
});
ctx.bus.on('kickoff', (e) => { if (e.first && !PARAMS.showcase) hud.banner('COUP D\'ENVOI', '', 1.4); });
ctx.bus.on('phase', (e) => {
  if (e.to === 'HALFTIME') hud.banner('MI-TEMPS', 'CHANGEMENT DE CAMP', 2.8);
  if (e.to === 'REPLAY') hud.setReplay(true);
  if (e.from === 'REPLAY') hud.setReplay(false);
  if (e.to === 'END') { hud.showResult(match); broadcast({ t: 'phase', p: 'end', a: match.score[0], b: match.score[1] }); }
});
ctx.bus.on('replay:start', () => hud.setReplay(true));
ctx.bus.on('replay:angle', (e) => hud.setAngle(ANGLES[e.pass].name));
ctx.bus.on('gk:save', (e) => { if (e.kind === 'parry') { camera.impulse(0.25); pitch.cheer(0.4); } });
ctx.bus.on('miss', () => pitch.cheer(0.35));
ctx.bus.on('steal', (e) => { for (const p of [e.player, e.from]) if (p.isHuman && p.ctrl !== 'KB') send(p.ctrl, { t: 'buzz', ms: p === e.player ? 30 : 90 }); });
ctx.bus.on('replay:end', () => hud.setReplay(false));
ctx.bus.on('ball:kick', (e) => { if (e.power > 0.7) camera.impulse(0.18); });
ctx.bus.on('tackle:hit', () => camera.impulse(0.22));
ctx.bus.on('ball:control', (e) => { if (e.player.isHuman && e.player.ctrl !== 'KB') send(e.player.ctrl, { t: 'buzz', ms: 22 }); });
ctx.bus.on('ball:post', () => camera.impulse(0.35));
ctx.bus.on('net', (e) => hud.conn(e.state === 'ok' ? ('relais · ' + e.room) : (e.state === 'retry' ? 'reconnexion…' : 'erreur relais')));
ctx.bus.on('lobby:change', () => hud.renderLobby(humans, ctx.settings, buildOptions));
ctx.bus.on('quality:tier', (e) => hud.banner('QUALITÉ : ' + e.name.toUpperCase(), 'ajustée automatiquement', 1.6));

/* ------------------------------------------------------------- réglages */
function buildOptions() {
  const s = ctx.settings;
  hud.optRow('modeRow', [{ v: 'coop', l: 'Coop' }, { v: 'versus', l: 'Versus' }],
    () => s.mode, (v) => { s.mode = v; buildOptions(); emit('lobby:change', null); });
  hud.optRow('fmtRow', [1, 2, 3, 4, 5].map((v) => ({ v, l: v + ' vs ' + v })), () => s.fmt, (v) => { s.fmt = v; buildOptions(); });
  hud.optRow('durRow', [120, 240, 360, 600].map((v) => ({ v, l: (v / 60) + ' min' })), () => s.dur, (v) => { s.dur = v; buildOptions(); });
  hud.optRow('diffRow', [{ v: 'easy', l: 'Facile' }, { v: 'normal', l: 'Normal' }, { v: 'hard', l: 'Difficile' }],
    () => s.diff, (v) => { s.diff = v; buildOptions(); });
  hud.optRow('gkRow', [{ v: true, l: 'Avec' }, { v: false, l: 'Sans' }], () => s.gk, (v) => { s.gk = v; buildOptions(); });
  hud.optRow('foulRow', [{ v: true, l: 'Fautes' }, { v: false, l: 'Sans' }], () => s.fouls, (v) => { s.fouls = v; buildOptions(); });
  hud.optRow('halfRow', [{ v: true, l: '2 périodes' }, { v: false, l: '1 période' }], () => s.halves, (v) => { s.halves = v; buildOptions(); });
  hud.optRow('kitRow', KITS.map((k, i) => ({
    v: i,
    l: '<span class="sw" style="background:' + k.a + '"></span><span class="sw" style="background:' + k.b + '"></span>'
  })), () => s.kit, (v) => { s.kit = v; hud.setKit(v); buildOptions(); });
  hud.optRow('voiceRow', [{ v: 'voice', l: 'Voix' }, { v: 'text', l: 'Texte seul' }, { v: 'off', l: 'Aucun' }],
    () => ctx.userSettings.voice, (v) => { ctx.userSettings.voice = v; if (v !== 'voice') commentary.stop(); saveSettings(ctx.userSettings); buildOptions(); });
  hud.optRow('qRow', ['low', 'medium', 'high', 'ultra'].map((v) => ({ v, l: v })),
    () => ctx.quality.name, (v) => {
      ctx.quality.set(v);
      ctx.userSettings.quality = v;
      saveSettings(ctx.userSettings);
      lighting.setQuality(ctx.quality);
      buildOptions();
    });
}

/* ------------------------------------------------------------- clavier */
const KEYS = {};
function keyboardPlayer() {
  let h = humans.get('KB');
  if (h) { humans.delete('KB'); releaseSlot(match, h); emit('lobby:change', null); return; }
  h = {
    id: 'KB', name: 'CLAVIER', num: 10, online: true, player: null, photo: null, team: 0,
    custom: { skin: SKINS[1], hair: HAIRS[0], accent: '#ffe066', shorts: '#ffffff', shoes: '#101010', pattern: 'sash' }
  };
  humans.set('KB', h);
  if (running) { const p = assignSlot(match, h); if (p) players.rebuild(p); }
  emit('lobby:change', null);
}
function pollKeyboard() {
  const h = humans.get('KB');
  if (!h || !h.player) return;
  const i = h.player.input;
  let x = 0, y = 0;
  if (KEYS.KeyA || KEYS.KeyQ || KEYS.ArrowLeft) x -= 1;
  if (KEYS.KeyD || KEYS.ArrowRight) x += 1;
  if (KEYS.KeyW || KEYS.KeyZ || KEYS.ArrowUp) y -= 1;
  if (KEYS.KeyS || KEYS.ArrowDown) y += 1;
  i.mx = x; i.my = y;
  i.shoot = KEYS.Space ? 1 : 0;
  i.pass = KEYS.KeyE ? 1 : 0;
  if (KEYS.ShiftLeft || KEYS.ShiftRight) { i.tackle = 1; KEYS.ShiftLeft = false; KEYS.ShiftRight = false; }
}

/* ------------------------------------------------------------- boucle */
const loop = createLoop(ctx);
loop
  .add('entrees', () => pollKeyboard())
  .add('jeu', (dt) => { if (running) updateMatch(match, dt); })
  .add('joueurs', (dt) => { players.sync(match); players.update(match, dt); })
  .add('effets', (dt) => { fx.update(match, dt); pitch.update(dt); sky.update(dt); })
  .add('camera', (dt) => camera.update(match, dt))
  .add('lumiere', () => lighting.follow(match.ball.p.x, match.ball.p.z))
  .add('audio', (dt) => { audio.playing = running && match.phase !== 'END'; audio.update(dt); commentary.update(dt); audio.setListener(camera.cam); })
  .add('hud', (dt) => hud.update(match, dt))
  .add('rendu', (dt) => {
    ctx.uniforms.time.value = ctx.time;
    rendering.render(ctx.scene, camera.cam, dt);
  });

/* ------------------------------------------------------------- démarrage */
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  rendering.setSize(w, h);
  camera.resize(w, h);
}

function boot() {
  const base = location.origin + location.pathname.replace(/index\.html?$/, '');
  hud.showRoom(room, base + 'controller.html#' + room);
  hud.setKit(ctx.settings.kit);
  buildOptions();
  hud.renderLobby(humans, ctx.settings, buildOptions);
  resize();

  hud.el.start.onclick = () => startMatch();
  hud.el.again.onclick = () => backToLobby();

  addEventListener('resize', resize);
  addEventListener('keydown', (e) => {
    KEYS[e.code] = true;
    if (e.code === 'KeyK') keyboardPlayer();
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', (e) => { KEYS[e.code] = false; });
  addEventListener('pointerdown', () => audio.init(), { once: true });

  net = createNet(ctx, room, onNet);

  // compilation des shaders pendant l'écran de chargement
  players.sync(match);
  hud.progress(0.4, 'matières');
  rendering.warmup(ctx.scene, camera.cam);
  hud.progress(1, 'prêt');
  setTimeout(() => hud.hideLoading(), 60);

  if (PARAMS.showcase) {
    ctx.settings.fmt = 5; ctx.settings.gk = true;
    match = newMatch(ctx.settings, [], emit);
    match.phase = 'LOBBY';
    const pats = ['plain', 'stripes', 'hoops', 'sash', 'half'];
    let i = 0;
    for (const p of match.players) {
      if (p.isGK) { p.pos.x = 60; continue; }       // gardiens hors cadre
      p.custom.pattern = pats[i % pats.length];
      p.pos.x = -8.5 + i * 2.1;
      p.pos.z = (i % 2) * 1.2;
      p.face = 0;                                    // face à la caméra
      p.vel.x = 0; p.vel.z = 0;
      i++;
    }
    match.ball.p.x = 0; match.ball.p.z = 4.2; match.ball.p.y = 0.36;
    players.sync(match);
    hud.showLobby(false);
    hud.el.hud.classList.remove('on');
  } else if (PARAMS.autostart) startMatch();
  else hud.showLobby(true);

  loop.start();
}

try { boot(); } catch (e) { showFatal(e && e.stack ? e.stack : e); }

// accès de débogage pour les captures automatiques
window.__PF = {
  ctx, get match() { return match; }, startMatch, hud, rendering, camera, audio, commentary, players,
  /* avance la simulation sans rendre : sert aux captures à un instant précis */
  sim(seconds) {
    const dt = 1 / 60;
    for (let i = 0; i < Math.round(seconds / dt); i++) updateMatch(match, dt);
    return { phase: match.phase, score: match.score, clock: match.clock };
  },
  simUntil(phase, maxSeconds) {
    const dt = 1 / 60, n = Math.round((maxSeconds || 300) / dt);
    for (let i = 0; i < n; i++) {
      updateMatch(match, dt);
      if (match.phase === phase) break;
    }
    return { phase: match.phase, score: match.score };
  }
};
