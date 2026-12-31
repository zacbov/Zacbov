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
  S.volume = () => { if (M) M.gain.value = REGLAGES.volume; };
  // SONS DE SYNTHÈSE : utilisés tant que sons/nom.mp3 n'existe pas. tonS9(fréquence, fin, durée, volume, départ, forme)
  let _rumeur = null;
  const envS9 = (noeud, vol, d, t) => { const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); noeud.connect(g); g.connect(M); };
  const tonS9 = (f, f2, d, vol, dans = 0, forme = "sine") => { const t = C.currentTime + dans, o = C.createOscillator(); o.type = forme; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); envS9(o, vol, d, t); o.start(t); o.stop(t + d + 0.05); };
  const bruitS9 = (freq, d, vol, dans = 0, type = "lowpass") => { if (!_rumeur) { _rumeur = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const a = _rumeur.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const t = C.currentTime + dans, s = C.createBufferSource(), fi = C.createBiquadFilter(); s.buffer = _rumeur; s.loop = true; fi.type = type; fi.frequency.value = freq; s.connect(fi); envS9(fi, vol, d, t); s.start(t); s.stop(t + d + 0.05); };
  const SYNTHES9 = {
    pas() { bruitS9(300 + Math.random() * 120, 0.14, 0.22); tonS9(90, 45, 0.12, 0.18); },
    coeur() { tonS9(62, 38, 0.16, 0.4); tonS9(55, 35, 0.18, 0.28, 0.22); },
    valve() { for (let i = 0; i < 7; i++) { tonS9(210 + Math.random() * 160, 150, 0.11, 0.05, i * 0.15, "sawtooth"); bruitS9(1800, 0.09, 0.08, i * 0.15, "bandpass"); } for (let i = 0; i < 4; i++) tonS9(150, 55, 0.13, 0.3, 1.08 + i * 0.05, "square"); },
    trappe() { bruitS9(520, 0.75, 0.45); tonS9(75, 32, 0.4, 0.55, 0.62); },
    echelle() { for (let i = 0; i < 6; i++) { tonS9(430 + (i % 2) * 90, 380, 0.2, 0.09, i * 0.36, "triangle"); tonS9(1170, 1100, 0.14, 0.03, i * 0.36); bruitS9(900, 0.06, 0.12, i * 0.36); } },
    glissement() { bruitS9(140, 3.4, 0.9); tonS9(44, 36, 3.2, 0.35, 0, "sawtooth"); tonS9(310, 190, 1.4, 0.04, 0.7, "sawtooth"); tonS9(60, 30, 0.7, 0.6, 2.8); },
  };
  // fond sonore : deux graves légèrement désaccordés qui battent, et un _rumeur lointain
  const nappeS9 = () => { for (const [f, v] of [[41, 0.09], [43.3, 0.07], [82.4, 0.02]]) { const o = C.createOscillator(), g = C.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(M); o.start(); }
    bruitS9(220, 0.02, 0.001); const s = C.createBufferSource(), fi = C.createBiquadFilter(), g = C.createGain(); s.buffer = _rumeur; s.loop = true; fi.frequency.value = 180; g.gain.value = 0.06; s.connect(fi); fi.connect(g); g.connect(M); s.start(); };
  const lancerSonsS9 = S.demarre; let partiS9 = false;
  S.demarre = () => { lancerSonsS9(); if (C && !partiS9) { partiS9 = true; if (!FICHIERS.ambiance) nappeS9(); } };
  S.f = (n) => jouer(n, false) || (!!(C && SYNTHES9[n]) && (SYNTHES9[n](), true));
  return S;
})();
