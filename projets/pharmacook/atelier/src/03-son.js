/* =======================================================================
   SONS ET MUSIQUE — tout est synthétisé, aucun fichier à charger
   ======================================================================= */
const Son = (function () {
  let ctx = null, effets = null, musique = null, muet = false, bruitBuf = null;
  const minuteries = new Map();

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ctx.destination);
    effets = ctx.createGain(); effets.gain.value = REGLAGES.volumeEffets; effets.connect(comp);
    musique = ctx.createGain(); musique.gain.value = REGLAGES.volumeMusique; musique.connect(comp);
    bruitBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = bruitBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const pret = () => ctx && ctx.state === 'running' && !muet;

  function ton(f, duree, o) {
    if (!pret()) return;
    o = o || {};
    const t = (o.t || ctx.currentTime) + (o.dans || 0), osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'triangle';
    osc.frequency.setValueAtTime(f, t);
    if (o.vers) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.vers), t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol === undefined ? 0.4 : o.vol, t + (o.att || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    osc.connect(g); g.connect(o.sortie || effets);
    osc.start(t); osc.stop(t + duree + 0.03);
  }
  function bruit(duree, o) {
    if (!pret()) return;
    o = o || {};
    const t = (o.t || ctx.currentTime) + (o.dans || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bruitBuf; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 900, t); f.Q.value = o.q || 1;
    if (o.vers) f.frequency.exponentialRampToValueAtTime(o.vers, t + duree);
    g.gain.setValueAtTime(o.vol === undefined ? 0.3 : o.vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    s.connect(f); f.connect(g); g.connect(o.sortie || effets);
    s.start(t, Math.random() * 0.5, duree + 0.05);
  }
  const suite = (notes, pas, o) => notes.forEach((n, i) => ton(n, (o && o.d) || 0.14, Object.assign({}, o, { dans: i * pas })));

  /* ---------------------------- Musique ----------------------------
     Une pompe manouche en la mineur : basse sur 1 et 3, accords sur 2
     et 4, clarinette par-dessus. Le tempo monte dans les 30 dernières
     secondes. Écrite pour le jeu, une note = [hauteur midi, croches].
  ------------------------------------------------------------------- */
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const GRILLE = {
    jeu: [[45, [57, 60, 64, 66]], [45, [57, 60, 64, 66]], [50, [57, 62, 65, 71]], [50, [57, 62, 65, 71]], [40, [56, 62, 64, 71]], [40, [56, 62, 64, 71]], [45, [57, 60, 64, 66]], [40, [56, 59, 62, 64]],
      [41, [57, 60, 65, 69]], [41, [57, 60, 65, 69]], [48, [55, 60, 64, 69]], [48, [55, 60, 64, 69]], [40, [56, 62, 64, 71]], [40, [56, 59, 62, 64]], [45, [57, 60, 64, 66]], [40, [56, 59, 62, 64]]],
    calme: [[48, [55, 60, 64, 69]], [45, [55, 60, 64, 67]], [50, [57, 60, 65, 69]], [43, [55, 59, 62, 65]], [48, [55, 60, 64, 69]], [45, [55, 60, 64, 67]], [50, [57, 60, 65, 69]], [43, [55, 59, 62, 65]]]
  };
  const CHANT = {
    jeu: [[69, 1], [72, 1], [76, 1], [75, 1], [76, 2], [72, 1], [69, 1], [71, 1], [72, 1], [71, 1], [69, 1], [68, 1], [69, 3], [74, 1], [77, 1], [81, 1], [80, 1], [81, 2], [77, 1], [74, 1], [76, 1], [77, 1], [76, 1], [74, 1], [72, 1], [74, 3],
      [76, 1], [80, 1], [83, 1], [82, 1], [83, 2], [80, 1], [76, 1], [77, 1], [76, 1], [74, 1], [71, 1], [68, 1], [71, 3], [72, 2], [69, 2], [0, 1], [76, 1], [75, 1], [76, 1], [80, 1], [76, 1], [71, 1], [68, 1], [64, 2], [0, 2],
      [77, 2], [76, 1], [77, 1], [81, 2], [77, 2], [76, 1], [74, 1], [72, 1], [70, 1], [69, 4], [76, 2], [75, 1], [76, 1], [79, 2], [76, 2], [74, 1], [72, 1], [71, 1], [69, 1], [67, 4],
      [68, 1], [71, 1], [74, 1], [77, 1], [76, 2], [74, 2], [72, 1], [71, 1], [69, 1], [68, 1], [71, 4], [69, 1], [72, 1], [76, 1], [81, 1], [76, 1], [72, 1], [69, 2], [68, 1], [71, 1], [76, 1], [0, 1], [76, 2], [0, 2]],
    calme: [[76, 3], [74, 1], [72, 2], [67, 2], [69, 3], [72, 1], [76, 4], [77, 3], [76, 1], [74, 2], [69, 2], [71, 3], [74, 1], [67, 4], [79, 3], [77, 1], [76, 2], [72, 2], [74, 3], [72, 1], [69, 4], [65, 2], [69, 2], [72, 2], [74, 2], [71, 4], [0, 4]]
  };
  let air = null, croche = 0, prochaine = 0, chantI = 0, chantReste = 0, tempo = 118;
  function jouerCroche(t, d) {
    const g = GRILLE[air], mes = Math.floor(croche / 8) % g.length, k = croche % 8, a = g[mes];
    const doux = air === 'calme' ? 0.6 : 1;
    if (k === 0 || k === 4) { const m = k ? a[0] + (a[0] > 44 ? -5 : 7) : a[0]; ton(hz(m), d * 1.6, { t: t, type: 'triangle', vol: 0.55 * doux, sortie: musique }); ton(hz(m + 12), 0.05, { t: t, type: 'sine', vol: 0.2 * doux, sortie: musique }); }
    if (k === 2 || k === 6) { a[1].forEach((n, i) => ton(hz(n), air === 'calme' ? 0.22 : 0.11, { t: t + i * 0.006, type: 'sawtooth', vol: 0.075 * doux, sortie: musique })); bruit(0.05, { t: t, f: 3400, q: 0.8, vol: 0.16 * doux, sortie: musique }); }
    if (air === 'jeu' && k % 2) bruit(0.025, { t: t, f: 7000, type: 'highpass', vol: 0.05, sortie: musique });
    if (chantReste <= 0) {
      const c = CHANT[air]; const n = c[chantI % c.length]; chantI++; chantReste = n[1];
      // La clarinette se tait un tour sur deux, pour ne pas lasser
      const tour = Math.floor((croche / 8) / g.length) % 2;
      if (n[0] && (air === 'calme' || !tour)) {
        ton(hz(n[0]), d * n[1] * 0.92, { t: t, type: 'square', vol: 0.085, att: 0.02, sortie: musique });
        ton(hz(n[0]) * 1.004, d * n[1] * 0.92, { t: t, type: 'triangle', vol: 0.16, att: 0.02, sortie: musique });
      }
    }
    chantReste--;
    croche++;
  }
  setInterval(() => {
    if (!pret() || !air) return;
    if (prochaine < ctx.currentTime) prochaine = ctx.currentTime + 0.05;
    while (prochaine < ctx.currentTime + 0.22) {
      const d = 30 / tempo, swing = croche % 2 ? 0.86 : 1.14;     // croches légèrement inégales
      jouerCroche(prochaine, d); prochaine += d * swing;
    }
  }, 60);

  /* Feu : un souffle continu dont le volume suit le nombre de foyers */
  let souffle = null;
  function crepiter(n) {
    if (!pret()) return;
    if (!souffle) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); souffle = ctx.createGain();
      s.buffer = bruitBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 520; souffle.gain.value = 0;
      s.connect(f); f.connect(souffle); souffle.connect(effets); s.start();
    }
    souffle.gain.value += (Math.min(0.5, n * 0.16) - souffle.gain.value) * 0.1;
    if (n && Math.random() < 0.09 * n) bruit(0.03, { f: 2200, q: 2, vol: 0.2 });
  }

  const BOUCLES = {
    pilon: () => { bruit(0.06, { f: 520, q: 0.9, vol: 0.4 }); ton(170, 0.06, { type: 'square', vol: 0.07, vers: 120 }); },
    presse: () => { ton(130, 0.09, { type: 'square', vol: 0.12, vers: 90 }); bruit(0.04, { f: 2600, vol: 0.14, dans: 0.07 }); },
    eau: () => bruit(0.16, { f: hasardF(900, 1900), q: 0.7, vol: 0.2, vers: 600 }),
    mousse: () => bruit(0.14, { f: 3200, q: 0.4, vol: 0.2 }),
    cle: () => ton(640, 0.05, { type: 'square', vol: 0.12, vers: 520 }),
    alerte: () => ton(1180, 0.08, { type: 'square', vol: 0.15 }),
    vent: () => bruit(0.5, { f: hasardF(380, 760), q: 0.5, vol: 0.3, vers: hasardF(300, 900) })
  };
  const hasardF = (a, b) => a + Math.random() * (b - a);

  return {
    reprendre() { if (init() && ctx.state === 'suspended') ctx.resume(); },
    basculer() { muet = !muet; if (souffle) souffle.gain.value = 0; return muet; },
    air(nom, bpm) { if (nom !== air) { air = nom; croche = 0; chantI = 0; chantReste = 0; } if (bpm) tempo = bpm; },
    tempo(b) { tempo = b; },
    boucle(qui, nom, pas, dt) { const k = nom + (qui.gx === undefined ? 'j' + qui.id : qui.gx + '_' + qui.gz); let r = (minuteries.get(k) || 0) - dt; if (r <= 0) { BOUCLES[nom](); r = pas; } minuteries.set(k, r); },
    crepiter: crepiter,

    prendre: () => ton(560, 0.07, { type: 'sine', vol: 0.35, vers: 820 }),
    poser: () => { ton(260, 0.07, { type: 'sine', vol: 0.4, vers: 170 }); bruit(0.03, { f: 800, vol: 0.18 }); },
    refus: () => { ton(180, 0.09, { type: 'square', vol: 0.14 }); ton(140, 0.13, { type: 'square', vol: 0.14, dans: 0.09 }); },
    verser: () => suite([420, 520, 640, 760], 0.045, { type: 'sine', vol: 0.26, d: 0.08 }),
    gelules: () => suite([1200, 1500, 1350, 1700, 1450], 0.04, { type: 'square', vol: 0.07, d: 0.04 }),
    papier: () => { bruit(0.1, { f: 3000, q: 0.7, vol: 0.28 }); bruit(0.07, { f: 4200, q: 0.7, vol: 0.2, dans: 0.09 }); },
    jeter: () => { bruit(0.16, { f: 420, q: 0.6, vol: 0.4 }); ton(150, 0.14, { vol: 0.25, vers: 80 }); },
    eau: () => bruit(0.35, { f: 700, q: 0.6, vol: 0.35, vers: 1700 }),
    fait: () => suite([880, 1175], 0.07, { vol: 0.28, d: 0.12 }),
    pret: () => suite([1047, 1319, 1568], 0.08, { vol: 0.32, d: 0.2 }),
    elan: () => bruit(0.18, { f: 500, q: 0.6, vol: 0.3, vers: 1800 }),
    choc: () => ton(190, 0.12, { type: 'sine', vol: 0.45, vers: 90 }),
    lancer: () => ton(320, 0.2, { type: 'sine', vol: 0.3, vers: 900 }),
    attraper: () => suite([660, 990], 0.06, { type: 'sine', vol: 0.4, d: 0.1 }),
    atterrir: () => { bruit(0.07, { f: 600, vol: 0.28 }); ton(150, 0.08, { type: 'sine', vol: 0.3, vers: 90 }); },
    casse: () => { bruit(0.25, { f: 5200, type: 'highpass', vol: 0.4 }); suite([2400, 3100, 2700, 3500], 0.035, { type: 'triangle', vol: 0.12, d: 0.09 }); },
    plouf: () => { bruit(0.45, { f: 900, q: 0.5, vol: 0.5, vers: 250 }); ton(420, 0.3, { type: 'sine', vol: 0.3, vers: 110 }); },
    pont: (ouvre) => ton(ouvre ? 160 : 240, 0.35, { type: 'sawtooth', vol: 0.1, vers: ouvre ? 240 : 130 }),
    tube: () => { bruit(0.45, { f: 500, q: 0.7, vol: 0.4, vers: 3400 }); ton(180, 0.3, { type: 'sine', vol: 0.3, vers: 700 }); },
    arrive: () => { bruit(0.18, { f: 2600, q: 0.7, vol: 0.3, vers: 500 }); ton(520, 0.12, { type: 'sine', vol: 0.4, vers: 260 }); },
    rayon: () => { bruit(0.8, { f: 210, q: 0.6, vol: 0.5, vers: 150 }); ton(74, 0.8, { type: 'sawtooth', vol: 0.12, vers: 60 }); ton(120, 0.1, { type: 'square', vol: 0.12, dans: 0.8, vers: 70 }); },
    soufflerie: () => { ton(110, 1.3, { type: 'sawtooth', vol: 0.12, vers: 330 }); bruit(1.3, { f: 240, q: 0.5, vol: 0.22, vers: 900 }); },
    couic: () => { ton(1900, 0.07, { type: 'sine', vol: 0.3, vers: 2700 }); ton(2300, 0.09, { type: 'sine', vol: 0.26, vers: 1700, dans: 0.09 }); },
    feu: () => { bruit(0.7, { f: 300, q: 0.4, vol: 0.6, vers: 900 }); ton(110, 0.5, { type: 'sawtooth', vol: 0.2, vers: 60 }); },
    eteint: () => bruit(0.5, { f: 2600, q: 0.5, vol: 0.3, vers: 500 }),
    panne: () => { ton(260, 0.35, { type: 'sawtooth', vol: 0.2, vers: 70 }); bruit(0.3, { f: 300, vol: 0.25 }); },
    commande: () => suite([784, 988], 0.09, { type: 'sine', vol: 0.3, d: 0.22 }),
    impatient: () => suite([440, 415, 392], 0.09, { type: 'square', vol: 0.09, d: 0.09 }),
    servi: (n) => suite([523, 659, 784, 1047].map(f => f * Math.pow(1.0595, (n - 1) * 2)), 0.075, { vol: 0.36, d: 0.2 }),
    perdu: () => suite([392, 330, 262], 0.13, { type: 'sawtooth', vol: 0.16, d: 0.2 }),
    annonce: () => suite([523, 523, 784], 0.12, { type: 'square', vol: 0.13, d: 0.12 }),
    tic: () => ton(1100, 0.05, { type: 'square', vol: 0.12 }),
    bip: (haut) => ton(haut ? 1047 : 523, haut ? 0.5 : 0.18, { type: 'square', vol: 0.16 }),
    fin: () => { suite([1047, 1047, 1047], 0.16, { type: 'square', vol: 0.14, d: 0.12 }); ton(1397, 0.7, { type: 'square', vol: 0.14, dans: 0.5 }); },
    etoile: (i) => { suite([659, 831, 988, 1319].map(f => f * Math.pow(1.122, i)), 0.05, { vol: 0.34, d: 0.32 }); bruit(0.2, { f: 6000, type: 'highpass', vol: 0.1 }); },
    compte: () => ton(1400, 0.03, { type: 'sine', vol: 0.14 }),
    menu: () => ton(740, 0.05, { type: 'sine', vol: 0.25 }),
    valider: () => suite([659, 988], 0.07, { type: 'sine', vol: 0.35, d: 0.14 }),
    klaxon: () => { ton(440, 0.14, { type: 'sawtooth', vol: 0.12 }); ton(554, 0.14, { type: 'sawtooth', vol: 0.12 }); }
  };
})();
/* Le navigateur exige un geste avant de laisser sortir du son */
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, () => Son.reprendre()));
