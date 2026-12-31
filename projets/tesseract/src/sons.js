// SONS — fabriqués par le navigateur, aucun fichier. Démarrés au premier clic (règle des navigateurs).
const SON = (() => {
  let C = null,
    M = null,
    bruit = null;
  const S = {},
    dernier = {};
  S.demarre = () => {
    if (C) {
      if (C.state === "suspended") C.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    C = new A();
    M = C.createGain();
    M.gain.value = REGLAGES.volume;
    const k = C.createDynamicsCompressor();
    k.threshold.value = -16;
    k.ratio.value = 5;
    M.connect(k);
    k.connect(C.destination);
    bruit = C.createBuffer(1, C.sampleRate, C.sampleRate);
    const a = bruit.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  };
  S.pause = (v) => {
    if (C) v ? C.suspend() : C.resume();
  };
  const env = (g, t, v, d) => {
    g.setValueAtTime(0.0001, t);
    g.exponentialRampToValueAtTime(v, t + 0.004);
    g.exponentialRampToValueAtTime(0.0001, t + d);
  };
  const note = (d, f0, f1, v, type = "sine") => {
    const t = C.currentTime,
      o = C.createOscillator(),
      g = C.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + d);
    env(g.gain, t, v, d);
    o.connect(g);
    g.connect(M);
    o.start(t);
    o.stop(t + d + 0.05);
  };
  const souffle = (d, f0, f1, v) => {
    const t = C.currentTime,
      n = C.createBufferSource(),
      f = C.createBiquadFilter(),
      g = C.createGain();
    n.buffer = bruit;
    f.type = "bandpass";
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + d);
    env(g.gain, t, v, d);
    n.connect(f);
    f.connect(g);
    g.connect(M);
    n.start(t, Math.random() * 0.5);
    n.stop(t + d + 0.05);
  };
  const joue = (nom, ecart, f) => () => {
    if (!C || C.state !== "running") return;
    const t = C.currentTime;
    if (t - (dernier[nom] ?? -9) < ecart) return;
    dernier[nom] = t;
    f(1 + (Math.random() - 0.5) * 0.16);
  }; // écart minimal et hauteur variée : pas de mitraillage
  S.tir = joue("tir", 0.05, (h) => {
    souffle(0.09, 3200 * h, 900, 0.5);
    note(0.07, 420 * h, 120, 0.3, "triangle");
  });
  S.touche = joue("touche", 0.04, (h) => {
    souffle(0.08, 1400 * h, 300, 0.5);
  });
  S.mort = joue("mort", 0.05, (h) => {
    note(0.22, 300 * h, 60, 0.5, "triangle");
    souffle(0.2, 900, 120, 0.6);
  });
  S.degat = joue("degat", 0.2, () => {
    note(0.3, 160, 45, 0.9);
  });
  S.fin = joue("fin", 1, () => {
    note(1.1, 220, 55, 0.6, "sawtooth");
  });
  // fichiers sons/nom.mp3 intégrés par construire.py ; sans fichier, le son synthétique reste
  const T = {}, demarrer = S.demarre;
  const jouer = (n, boucle) => { if (!C || !T[n]) return false; const s = C.createBufferSource(), g = C.createGain(); s.buffer = T[n]; s.loop = boucle; g.gain.value = boucle ? 0.35 : 1; s.connect(g); g.connect(M); s.start(); return true; };
  S.demarre = () => { const neuf = !C; demarrer(); if (neuf && C) for (const [n, u] of Object.entries(FICHIERS))
    C.decodeAudioData(Uint8Array.from(atob(u), (c) => c.charCodeAt(0)).buffer).then((b) => { T[n] = b; if (n === "ambiance") jouer(n, true); }); };
  S.f = (n) => jouer(n, false);
  return S;
})();
