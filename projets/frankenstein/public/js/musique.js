'use strict';
/* =======================================================================
   MUSIQUE ET AMBIANCE — entièrement synthétisées
   Un air par chapitre (gamme, tempo, mesure, timbre) et un fond sonore
   (pluie, feu, mer, vent). La musique suit la partie : la basse et le cœur
   qui bat montent avec la tension (fin de nuit, créature, jauge du monde).
   Touche N : couper / remettre la musique.
   ======================================================================= */
const Musique = (function () {
  const R = window.REGLAGES_SON || { musique: 0.5, ambiance: 0.5 };
  /* tonique en Hz ; accords : degrés de la gamme ; motif : notes de l'accord jouées à chaque temps (null = silence) */
  const AIRS = {
    labo:     { t: 146.8, g: [0, 2, 3, 5, 7, 8, 11], bpm: 132, m: 3, acc: [0, 5, 3, 4], motif: [0, 2, 1, 3, 2, 1], son: 'triangle', fond: 'pluie' },
    geneve:   { t: 130.8, g: [0, 2, 3, 5, 7, 8, 11], bpm: 108, m: 4, acc: [0, 3, 5, 4], motif: [0, null, 2, 1, 3, null, 2, 1], son: 'sawtooth', fond: 'feu' },
    village:  { t: 110.0, g: [0, 2, 3, 5, 7, 9, 10], bpm: 150, m: 3, acc: [0, 6, 3, 0], motif: [0, 1, 2, 3, 2, 1], son: 'square', fond: 'grillons' },
    orcades:  { t: 82.4,  g: [0, 1, 3, 5, 7, 8, 10], bpm: 92,  m: 4, acc: [0, 1, 5, 0], motif: [0, null, null, 2, null, 3, null, 1], son: 'sine', fond: 'mer' },
    banquise: { t: 123.5, g: [0, 2, 3, 5, 7, 8, 10], bpm: 84,  m: 4, acc: [0, 5, 2, 6], motif: [0, 2, 3, null, 4, null, 3, 2], son: 'sine', fond: 'vent' }
  };
  let ctx = null, sortie = null, fondG = null, fondSrc = null, fondNom = '', bruitBuf = null, pas = 0, prochain = 0, tension = 0, coupe = false;
  try { coupe = localStorage.getItem('frankencook_musique') === 'non'; } catch (e) {}

  function pret() {
    const s = Son.sortie(); if (!s) return false;
    if (ctx) return true;
    ctx = s.ctx;
    sortie = ctx.createGain(); sortie.gain.value = coupe ? 0 : R.musique * 2.6; sortie.connect(s.maitre);
    fondG = ctx.createGain(); fondG.gain.value = 0; fondG.connect(s.maitre);
    bruitBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = bruitBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = b * 1.6 + (Math.random() * 2 - 1) * 0.12; }
    prochain = ctx.currentTime + 0.1;
    return true;
  }
  const freq = (a, deg) => a.t * Math.pow(2, Math.floor(deg / 7) + a.g[((deg % 7) + 7) % 7] / 12);
  function note(f, t, duree, vol, type, coupure) {
    const o = ctx.createOscillator(), g = ctx.createGain(), fi = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f; fi.type = 'lowpass'; fi.frequency.value = coupure || 2400;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, duree / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(fi); fi.connect(g); g.connect(sortie); o.start(t); o.stop(t + duree + 0.05);
  }
  function nappe(a, deg, t, duree) {
    [0, 2, 4].forEach((k, i) => [-4, 4].forEach(c => {
      const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = freq(a, deg + k); o.detune.value = c; f.type = 'lowpass'; f.frequency.value = 420 + tension * 700;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.028 - i * 0.005, t + duree * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + duree * 1.15);
      o.connect(f); f.connect(g); g.connect(sortie); o.start(t); o.stop(t + duree * 1.2);
    }));
  }
  function battement(t, v) { [0, 0.16].forEach((d, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(78, t + d); o.frequency.exponentialRampToValueAtTime(38, t + d + 0.12); g.gain.setValueAtTime(v * (i ? 0.6 : 1), t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.16); o.connect(g); g.connect(sortie); o.start(t + d); o.stop(t + d + 0.2); }); }

  function changerFond(nom) {
    if (nom === fondNom) return; fondNom = nom;
    if (fondSrc) fondSrc.forEach(n => { try { n.stop && n.stop(); n.disconnect(); } catch (e) {} });
    const src = ctx.createBufferSource(); src.buffer = bruitBuf; src.loop = true;
    const f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), lg = ctx.createGain(), am = ctx.createGain();
    const P = { pluie: ['highpass', 1500, 0.3, 0.11, 150, 0.5], feu: ['bandpass', 420, 0.5, 0.6, 180, 0.5], grillons: ['bandpass', 4300, 9, 5.5, 60, 0.5], mer: ['lowpass', 520, 0.4, 0.13, 330, 1.7], vent: ['bandpass', 480, 2.2, 0.17, 260, 1.7] }[nom];
    f.type = P[0]; f.frequency.value = P[1]; f.Q.value = P[2]; lfo.frequency.value = P[3]; lg.gain.value = P[4]; am.gain.value = P[5];
    lfo.connect(lg); lg.connect(f.frequency); src.connect(f); f.connect(am); am.connect(fondG); src.start(); lfo.start();
    fondSrc = [src, lfo, f, lg, am];
  }

  setInterval(() => {
    if (document.hidden || !pret() || ctx.state !== 'running') return;
    const a = AIRS[niveauCourant.id], jeu = Jeu.phase === 'jeu';
    changerFond(a.fond);
    fondG.gain.setTargetAtTime(R.ambiance * (jeu ? 0.3 : 0.17), ctx.currentTime, 0.8);
    let v = 0;
    if (jeu) { v = Jeu.temps < 60 ? 0.35 + (60 - Jeu.temps) / 60 * 0.45 : 0.18; if (Jeu.monstre && Jeu.monstre.actif) v = 1; v = Math.max(v, Mode.menace / 115, Mode.conscience / 125, Mode.alerte * 0.9); }
    tension += (v - tension) * 0.06;
    const duree = 60 / (a.bpm * (1 + tension * 0.14)) / (a.m === 3 ? 1 : 2);
    if (prochain < ctx.currentTime - 0.5) prochain = ctx.currentTime + 0.05;
    while (prochain < ctx.currentTime + 0.28) {
      const parMesure = a.motif.length, k = pas % parMesure, deg = a.acc[Math.floor(pas / parMesure) % a.acc.length];
      if (k === 0) nappe(a, deg, prochain, duree * parMesure);
      const n = a.motif[k];
      if (n !== null && (jeu || pas % 2 === 0)) note(freq(a, deg + n * 2 + 14 + (Math.floor(pas / parMesure) % 8 === 7 ? 1 : 0)), prochain, duree * 2.4, jeu ? 0.075 : 0.045, a.son, a.son === 'sine' ? 4000 : 1700);
      if (jeu && k % a.m === 0) note(freq(a, deg - (k ? 3 : 7)), prochain, duree * 1.7, 0.1 + tension * 0.1, 'triangle', 700);
      if (jeu && tension > 0.32 && k % 2 === 0) note(freq(a, deg + 7), prochain, duree * 0.5, tension * 0.045, 'sawtooth', 1200);
      if (jeu && tension > 0.5 && k === 0) battement(prochain, 0.5 * tension);
      prochain += duree; pas++;
    }
  }, 90);

  return {
    basculer() {
      coupe = !coupe; if (sortie) sortie.gain.setTargetAtTime(coupe ? 0 : R.musique * 2.6, ctx.currentTime, 0.1);
      try { localStorage.setItem('frankencook_musique', coupe ? 'non' : 'oui'); } catch (e) {}
      annoncer(coupe ? 'Musique coupée' : 'Musique', '#c8ff3f');
    }
  };
})();
