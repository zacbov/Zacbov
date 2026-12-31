/* Audio entièrement synthétisé : aucun fichier. Tampons remplis au chargement
   et normalisés, bassin de voix spatialisées, réverbération par convolution
   avec une réponse impulsionnelle elle aussi synthétique, bus séparés vers un
   compresseur final (méthode §8). */

import { CROWD, CROWD_RATE } from './crowd.js';

const TABLE = [
  { name: 'kick', peak: 0.9, dur: 0.30, variants: 3 },
  { name: 'touch', peak: 0.5, dur: 0.14, variants: 3 },
  { name: 'post', peak: 0.8, dur: 0.55, variants: 1 },
  { name: 'tackle', peak: 0.7, dur: 0.34, variants: 3 },
  { name: 'net', peak: 0.55, dur: 0.45, variants: 2 },
  { name: 'whistle', peak: 0.55, dur: 0.45, variants: 1 },
  { name: 'whistleLong', peak: 0.6, dur: 1.15, variants: 1 },
  { name: 'save', peak: 0.6, dur: 0.22, variants: 2 }
];

function noise(n, rate, shape) {
  const b = new Float32Array(n);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    last = last * 0.6 + w * 0.4;
    b[i] = last * shape(i / n);
  }
  return b;
}

function synth(name, sr) {
  const dur = (TABLE.find((t) => t.name === name) || { dur: 0.3 }).dur;
  const n = Math.max(1, Math.floor(sr * dur));
  const out = new Float32Array(n);
  const env = (i, k) => Math.exp(-i / n * k);

  if (name === 'kick') {
    const f0 = 150 + Math.random() * 70;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const f = f0 * Math.exp(-t * 26) + 48;
      out[i] = Math.sin(2 * Math.PI * f * t) * env(i, 9) * 0.9
             + (Math.random() * 2 - 1) * env(i, 46) * 0.5;
    }
  } else if (name === 'touch') {
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] = Math.sin(2 * Math.PI * (230 - t * 420) * t) * env(i, 20) * 0.5
             + (Math.random() * 2 - 1) * env(i, 60) * 0.25;
    }
  } else if (name === 'post') {
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] = (Math.sin(2 * Math.PI * 880 * t) * 0.6 + Math.sin(2 * Math.PI * 1320 * t) * 0.3
              + Math.sin(2 * Math.PI * 2640 * t) * 0.12) * env(i, 7);
    }
  } else if (name === 'tackle') {
    const nz = noise(n, sr, (u) => Math.exp(-u * 6));
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] = nz[i] * 0.8 + Math.sin(2 * Math.PI * (95 - t * 120) * t) * env(i, 12) * 0.4;
    }
  } else if (name === 'net') {
    const nz = noise(n, sr, (u) => Math.exp(-u * 4) * (1 - u));
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      out[i] = nz[i] * 0.7 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 38 * t));
    }
  } else if (name === 'whistle' || name === 'whistleLong') {
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const vib = Math.sin(2 * Math.PI * 32 * t) * 95;
      const a = Math.min(1, t / 0.02) * Math.min(1, (dur - t) / 0.06);
      out[i] = (Math.sin(2 * Math.PI * (2080 + vib) * t) * 0.7
              + Math.sin(2 * Math.PI * (2330 + vib) * t) * 0.3) * a;
    }
  } else if (name === 'save') {
    const nz = noise(n, sr, (u) => Math.exp(-u * 9));
    for (let i = 0; i < n; i++) out[i] = nz[i] * 0.7 + Math.sin(2 * Math.PI * 320 * (i / sr)) * env(i, 24) * 0.3;
  }

  // normalisation à la crête déclarée
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  const target = (TABLE.find((t) => t.name === name) || { peak: 0.7 }).peak;
  if (peak > 1e-6) { const k = target / peak; for (let i = 0; i < n; i++) out[i] *= k; }
  return out;
}

/* Réponse impulsionnelle : bruit décroissant avec premières réflexions. */
function makeIR(ctx, seconds, decay) {
  const sr = ctx.sampleRate, n = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - u, decay);
    }
    for (const [t, g] of [[0.021, 0.5], [0.037, 0.36], [0.058, 0.26], [0.093, 0.18]]) {
      const i = Math.floor(t * sr) + ch * 13;
      if (i < n) d[i] += g;
    }
  }
  return buf;
}

export function createAudio(ctx) {
  const A = {
    ready: false, ac: null, volume: 1,
    buffers: {}, voices: [], vi: 0,
    crowdGain: null, excitement: 0, target: 0
  };

  A.init = function () {
    if (A.ready) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ac = new AC();
    A.ac = ac;

    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 24; comp.ratio.value = 3.2;
    comp.attack.value = 0.004; comp.release.value = 0.22;
    const master = ac.createGain();
    master.gain.value = A.volume;
    comp.connect(master); master.connect(ac.destination);
    A.master = master;

    const verb = ac.createConvolver();
    verb.buffer = makeIR(ac, 2.2, 2.6);
    const verbGain = ac.createGain(); verbGain.gain.value = 0.3;
    verb.connect(verbGain); verbGain.connect(comp);

    const bus = (dry, wet) => {
      const g = ac.createGain();
      g.gain.value = dry;
      g.connect(comp);
      const s = ac.createGain(); s.gain.value = wet;
      g.connect(s); s.connect(verb);
      return g;
    };
    A.busWorld = bus(0.85, 0.5);
    A.busClose = bus(1.0, 0.18);
    A.busCrowd = bus(0.9, 0.35);
    A.busUI = bus(1.0, 0.05);

    // tampons
    for (const t of TABLE) {
      A.buffers[t.name] = [];
      for (let v = 0; v < t.variants; v++) {
        const data = synth(t.name, ac.sampleRate);
        const b = ac.createBuffer(1, data.length, ac.sampleRate);
        b.getChannelData(0).set(data);
        A.buffers[t.name].push(b);
      }
    }

    // bassin de voix spatialisées
    for (let i = 0; i < 14; i++) {
      const p = ac.createPanner();
      p.panningModel = 'equalpower';
      p.distanceModel = 'inverse';
      p.refDistance = 8; p.maxDistance = 120; p.rolloffFactor = 0.9;
      const g = ac.createGain();
      g.connect(p);
      p.connect(A.busWorld);
      A.voices.push({ panner: p, gain: g, until: 0 });
    }

    // foule : bruit filtré en boucle + applaudissements rythmés
    const len = ac.sampleRate * 4;
    const nb = ac.createBuffer(1, len, ac.sampleRate);
    const d = nb.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = last * 0.965 + w * 0.035; d[i] = last * 3.2; }
    const src = ac.createBufferSource(); src.buffer = nb; src.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.5;
    A.crowdGain = ac.createGain(); A.crowdGain.gain.value = 0.045;
    src.connect(lp); lp.connect(A.crowdGain); A.crowdGain.connect(A.busCrowd);
    src.start();
    A.crowdLP = lp;
    // voix de foule : calculées par petits bouts après le démarrage, sans figer l'écran
    let k = 0;
    const names = Object.keys(CROWD);
    const next = () => {
      const n = names[k++]; if (!n) return;
      const x = CROWD[n](), b = ac.createBuffer(1, x.length, CROWD_RATE);
      b.getChannelData(0).set(x); A.buffers[n] = [b];
      setTimeout(next, 120);
    };
    setTimeout(next, 200);

    A.ready = true;
  };

  function voice() {
    const now = A.ac.currentTime;
    for (let i = 0; i < A.voices.length; i++) {
      const v = A.voices[(A.vi + i) % A.voices.length];
      if (v.until <= now) { A.vi = (A.vi + i + 1) % A.voices.length; return v; }
    }
    A.vi = (A.vi + 1) % A.voices.length;
    return A.voices[A.vi];
  }

  A.play = function (name, { x = 0, y = 0, z = 0, gain = 1, rate = 1, bus = null } = {}) {
    if (!A.ready) return;
    const bank = A.buffers[name];
    if (!bank || !bank.length) return;
    const ac = A.ac;
    const src = ac.createBufferSource();
    src.buffer = bank[(Math.random() * bank.length) | 0];
    src.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
    const v = voice();
    v.panner.positionX && v.panner.positionX.setValueAtTime(x, ac.currentTime);
    if (!v.panner.positionX) v.panner.setPosition(x, y, z);
    else { v.panner.positionY.setValueAtTime(y, ac.currentTime); v.panner.positionZ.setValueAtTime(z, ac.currentTime); }
    v.gain.gain.setValueAtTime(gain, ac.currentTime);
    src.connect(v.gain);
    if (bus) { try { v.panner.disconnect(); } catch (e) {} v.panner.connect(bus); }
    src.start();
    v.until = ac.currentTime + src.buffer.duration / src.playbackRate.value;
  };

  A.ui = function (name, gain) {
    if (!A.ready) return;
    const bank = A.buffers[name];
    if (!bank) return;
    const src = A.ac.createBufferSource();
    src.buffer = bank[0];
    const g = A.ac.createGain(); g.gain.value = gain == null ? 0.8 : gain;
    src.connect(g); g.connect(A.busUI); src.start();
  };

  /* Une voix de foule à la fois par catégorie, largement étalée dans l'espace. */
  A.crowd = function (name, gain) {
    if (!A.ready || !A.buffers[name]) return null;
    const src = A.ac.createBufferSource(), g = A.ac.createGain();
    src.buffer = A.buffers[name][0]; src.playbackRate.value = 0.97 + Math.random() * 0.06;
    g.gain.value = gain; src.connect(g); g.connect(A.busCrowd); src.start();
    return { src, g };
  };
  A.duck = function (v) { if (A.ready) A.busCrowd.gain.setTargetAtTime(0.9 * v, A.ac.currentTime, 0.12); };

  /* Chants : lancés de temps en temps quand le jeu est calme, coupés par l'action. */
  let songT = 9, song = null;
  function stopSong() { if (song) { song.g.gain.setTargetAtTime(0, A.ac.currentTime, 0.25); song.src.stop(A.ac.currentTime + 1.2); song = null; } }
  A.playing = false;

  A.cheer = function (v) { A.target = Math.max(A.target, v); };

  A.setListener = function (cam) {
    if (!A.ready) return;
    const l = A.ac.listener;
    if (l.positionX) {
      const t = A.ac.currentTime;
      l.positionX.setTargetAtTime(cam.position.x, t, 0.05);
      l.positionY.setTargetAtTime(cam.position.y, t, 0.05);
      l.positionZ.setTargetAtTime(cam.position.z, t, 0.05);
    } else l.setPosition(cam.position.x, cam.position.y, cam.position.z);
  };

  A.update = function (dt) {
    if (!A.ready) return;
    songT -= dt;
    if (!A.playing) { stopSong(); songT = Math.max(songT, 6); }
    else if (songT <= 0) {
      const n = Math.random() < 0.6 ? 'chant' : 'clap';
      song = A.crowd(n, 0.3); songT = (n === 'chant' ? 8 : 4) + 8 + Math.random() * 16;
      if (song) { const me = song; song.src.onended = () => { if (song === me) song = null; }; }
    }
    A.target *= Math.exp(-0.5 * dt);
    A.excitement += (A.target - A.excitement) * (1 - Math.exp(-2.2 * dt));
    const g = 0.045 + A.excitement * 0.42;
    A.crowdGain.gain.setTargetAtTime(g, A.ac.currentTime, 0.12);
    A.crowdLP.frequency.setTargetAtTime(620 + A.excitement * 1800, A.ac.currentTime, 0.2);
  };

  A.setVolume = function (v) { A.volume = v; if (A.master) A.master.gain.value = v; };

  // branchements sur le bus d'événements
  const bus = ctx.bus;
  bus.on('ball:kick', (e) => A.play('kick', { x: e.x, y: 0.4, z: e.z, gain: 0.5 + e.power * 0.7, rate: 1 + e.power * 0.2 }));
  bus.on('ball:touch', (e) => A.play('touch', { x: e.x, y: e.y, z: e.z, gain: 0.25 + e.strength * 0.5 }));
  bus.on('ball:post', (e) => { A.play('post', { x: e.x, y: e.y, z: e.z, gain: 0.9 }); A.cheer(0.35); });
  bus.on('tackle', (e) => A.play('tackle', { x: e.x, y: 0.3, z: e.z, gain: 0.8 }));
  bus.on('gk:save', (e) => { A.play('save', { x: e.player.pos.x, y: 1, z: e.player.pos.z, gain: 0.8 }); if (e.kind === 'parry') A.crowd('ooh', 0.5); A.cheer(0.4); });
  bus.on('whistle', (e) => A.ui(e && e.long ? 'whistleLong' : 'whistle', 0.5));
  bus.on('goal', (e) => { stopSong(); A.ui('net', 0.8); A.cheer(e.team === 0 ? 1 : 0.55); A.crowd('roar', e.team === 0 ? 0.95 : 0.6); });
  bus.on('foul', () => { A.cheer(0.25); A.crowd('boo', 0.4); });
  bus.on('miss', () => { A.cheer(0.3); A.crowd('ooh', 0.6); });
  bus.on('block', (e) => A.play('save', { x: e.x, y: e.y, z: e.z, gain: 0.5 }));
  bus.on('skill', (e) => { const p = e.player.pos; A.play('touch', { x: p.x, y: 0.3, z: p.z, gain: 0.35, rate: 1.3 }); });
  bus.on('skill:beat', () => { A.crowd('ooh', 0.45); A.cheer(0.25); });
  bus.on('dribble', (e) => A.play('touch', { x: e.x, y: 0.3, z: e.z, gain: 0.1 + e.strength * 0.35, rate: 1.15 }));

  return A;
}
