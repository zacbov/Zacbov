// SONS — bruitages fabriqués par le navigateur ; musique : le morceau de Tice, atténué pendant les grands moments.
const SON = (() => {
  let C = null, M = null, bruit = null, echo = null, zik = null, creux = 1; const S = {}, der = {};
  S.demarre = () => {
    if (C) { if (C.state === "suspended") C.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    C = new A(); M = C.createGain(); const k = C.createDynamicsCompressor(); k.threshold.value = -15; k.ratio.value = 4; M.connect(k); k.connect(C.destination);
    bruit = C.createBuffer(1, C.sampleRate, C.sampleRate); const a = bruit.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    // réverbération courte : une petite place entourée de façades
    const r = C.createBuffer(2, C.sampleRate * 1.3, C.sampleRate); for (let c = 0; c < 2; c++) { const d = r.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    echo = C.createConvolver(); echo.buffer = r; const g = C.createGain(); g.gain.value = 0.16; echo.connect(g); g.connect(M);
    if (window.MUSIQUE) { zik = new Audio(URL.createObjectURL(new Blob([Uint8Array.from(atob(MUSIQUE), (c) => c.charCodeAt(0))], { type: "audio/mpeg" }))); zik.loop = true; window.MUSIQUE = null; zik.play().catch(() => {}); }
    S.volumes();
  };
  S.volumes = () => { if (M) M.gain.value = PREF.effets; if (zik) { zik.volume = borne(PREF.musique * creux, 0, 1); if (PREF.musique > 0 && zik.paused && !document.hidden) zik.play().catch(() => {}); if (!PREF.musique) zik.pause(); } };
  S.maj = (dt) => { if (creux < 1) { creux = Math.min(1, creux + dt * 0.22); S.volumes(); } };
  S.pause = (v) => { if (!C) return; v ? C.suspend() : C.resume(); if (zik) v ? zik.pause() : PREF.musique && zik.play().catch(() => {}); };
  const sort = (n) => { n.connect(M); n.connect(echo); };
  const env = (g, t, v, d) => { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(v, t + 0.005); g.exponentialRampToValueAtTime(0.0001, t + d); };
  const note = (q, d, f0, f1, v, type = "sine") => { const t = C.currentTime + q, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g.gain, t, v, d); o.connect(g); sort(g); o.start(t); o.stop(t + d + 0.05); };
  const souffle = (q, d, f0, f1, v, Q = 1) => { const t = C.currentTime + q, n = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); n.buffer = bruit; f.type = "bandpass"; f.Q.value = Q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g.gain, t, v, d); n.connect(f); f.connect(g); sort(g); n.start(t, Math.random() * 0.5); n.stop(t + d + 0.05); };
  const cloche = (q, f, v, d = 1.1) => { note(q, d, f, f, v); note(q, d * 0.6, f * 2.01, f * 2, v * 0.35); note(q, d * 0.3, f * 3.9, f * 3.9, v * 0.16); };
  const fait = (nom, ecart, f) => (S[nom] = (...a) => { if (!C || C.state !== "running" || !PREF.effets) return; const t = C.currentTime; if (t - (der[nom] ?? -9) < ecart) return; der[nom] = t; f(1 + (Math.random() - 0.5) * 0.12, ...a); });
  const GAMME = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
  fait("clic", 0.03, (h) => { souffle(0, 0.03, 2600 * h, 1500, 0.22, 2); note(0, 0.05, 620 * h, 480, 0.1, "triangle"); });
  fait("survol", 0.04, (h) => note(0, 0.035, 1250 * h, 1150, 0.028));
  fait("carte", 0.08, (h) => souffle(0, 0.16, 900 * h, 3600, 0.28, 0.8));
  fait("secoue", 0.3, () => { for (let i = 0; i < 5; i++) souffle(i * 0.06, 0.035, 2300 + Math.random() * 900, 1500, 0.3, 4); });
  fait("de", 0.03, (h, f) => { souffle(0, 0.06, 1900 * h, 700, 0.6 * f, 2); note(0, 0.09, 240 * h, 110, 0.55 * f, "triangle"); });
  fait("resultat", 0.2, (h, n) => { const f = 330 * Math.pow(2, n / 12); cloche(0, f, 0.2, 0.5); cloche(0.09, f * 1.5, 0.16, 0.6); });
  fait("active", 0.1, () => { cloche(0, 784, 0.13, 0.5); });
  fait("piece", 0.03, (h, i) => { const f = GAMME[i % 8] * 2; note(0, 0.16, f, f * 1.01, 0.11, "triangle"); note(0.035, 0.22, f * 1.5, f * 1.5, 0.07); });
  fait("vol", 0.2, (h) => { souffle(0, 0.32, 3200, 300, 0.4, 1.4); note(0, 0.3, 320 * h, 120, 0.2, "sawtooth"); });
  fait("achat", 0.1, () => { souffle(0, 0.05, 4200, 3000, 0.25, 6); cloche(0.05, 1568, 0.13, 0.4); cloche(0.13, 2093, 0.13, 0.6); });
  fait("pose", 0.1, (h, gros) => { note(0, gros ? 0.6 : 0.26, gros ? 110 : 150, 42, gros ? 0.95 : 0.6); souffle(0, gros ? 0.5 : 0.2, 700, 110, gros ? 0.8 : 0.45); });
  fait("monument", 0.5, () => { creux = 0.25; S.volumes(); [[0, 392], [0.16, 523.25], [0.32, 659.25], [0.5, 783.99], [0.85, 1046.5]].forEach(([q, f], i) => { cloche(q, f, 0.22, 1.3); note(q, 0.5, f / 2, f / 2, 0.11, "sawtooth"); if (i === 4) { cloche(q, f * 1.26, 0.16, 1.8); cloche(q, f * 1.5, 0.16, 1.8); } }); });
  fait("feu", 0.1, (h) => { souffle(0, 0.55, 1600 * h, 200, 0.35, 0.7); for (let i = 0; i < 4; i++) souffle(0.1 + Math.random() * 0.4, 0.03, 5200, 3000, 0.1, 3); });
  fait("tour", 0.2, (h, moi) => { cloche(0, moi ? 659.25 : 493.9, 0.12, 0.5); if (moi) cloche(0.12, 987.8, 0.12, 0.7); });
  fait("refus", 0.15, () => { note(0, 0.09, 220, 190, 0.18, "square"); note(0.1, 0.12, 180, 150, 0.18, "square"); });
  fait("victoire", 1, () => { creux = 0.15; S.volumes(); [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { cloche(i * 0.15, f, 0.22, 1.2); note(i * 0.15, 0.3, f / 2, f / 2, 0.1, "sawtooth"); }); });
  fait("defaite", 1, () => { creux = 0.3; S.volumes(); [523, 494, 440, 392].forEach((f, i) => cloche(i * 0.26, f, 0.18, 1)); });
  return S;
})();
