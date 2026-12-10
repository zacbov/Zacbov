/* TP 9 — Frottis sanguin : étalement, coloration de May-Grünwald-Giemsa (MGG), lecture au microscope (objectif ×100
   à immersion), formule leucocytaire et valeurs absolues ; reconnaissance des hématies anormales. Dessins des cellules
   repris et retravaillés du microscope virtuel de l'utilisateur (SVG → canevas, teintes MGG). Lames : simulées. */
import { creerRendu } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, boite, canevas, Verre, flaconReactif } from '../commun/outils3d.js';
import { page, creerTP, $, fr, melanger } from '../commun/tp.js';

const VUES = { ensemble: ['Paillasse', 'hématologie'], lame: ['Lame', 'étalement'], micro: ['Microscope', 'lecture'], coloration: ['Bac de coloration', 'MGG'] };
page({ pastille: 'FS', couleur: '#a3324e', titre: 'Frottis sanguin et formule leucocytaire', sous: 'Travaux pratiques · étalement, coloration MGG, lecture au microscope, valeurs absolues', vues: VUES });
const SOURCES = ["ICSH (International Council for Standardization in Haematology), recommandations pour la standardisation de la morphologie des cellules sanguines (2015) : lecture dans la zone de monocouche, près de la queue du frottis",
  'Technique de May-Grünwald-Giemsa : fixation-coloration au May-Grünwald (méthanol), puis Giemsa dilué en tampon pH 6,8 à 7,2', "Valeurs de référence de l'adulte (ordre de grandeur, à adapter au laboratoire) : neutrophiles 1,5–7 G/L, lymphocytes 1–4 G/L, monocytes 0,2–1 G/L, éosinophiles < 0,5 G/L, basophiles < 0,1 G/L",
  "Dessins des cellules : d'après le microscope virtuel de frottis sanguin fourni par l'utilisateur"];
const MISSIONS = [
  { id: 'etaler', icone: '▭', titre: 'Étaler et colorer un frottis', court: 'goutte, angle, vitesse, MGG', resume: "Sang veineux prélevé sur EDTA. Réalisez un frottis lisible : monocouche, queue en « flamme », pas de bords atteints.",
    rappel: "<p>Goutte de 3 à 4 µL à 1 cm du bord ; lame d'étalement à 30–45° ; laisser la goutte s'étaler le long du bord ; pousser d'un seul geste régulier. Angle plus grand ou geste plus rapide → frottis plus épais et plus court (sang très anémié : on augmente l'angle ; hématocrite élevé : on le diminue). Séchage rapide à l'air, fixation-coloration MGG.</p>" },
  { id: 'formule', icone: '◉', titre: 'Établir la formule leucocytaire', court: 'microscope ×100, comptage, valeurs absolues', resume: "Frottis coloré au MGG. Comptez les leucocytes au microscope (objectif ×100 à immersion) et calculez la formule.",
    rappel: "<p>Pourcentages → valeurs absolues : valeur absolue (G/L) = pourcentage × leucocytes (G/L). On interprète les <b>valeurs absolues</b>, pas les pourcentages : une « inversion de formule » peut être une simple neutropénie.</p>" },
  { id: 'hematies', icone: '◌', titre: 'Reconnaître les hématies anormales', court: 'drépanocytes, schizocytes, cibles…', resume: "Champs d'hématies : identifiez l'anomalie dominante et sa signification.",
    rappel: "<p>Schizocytes : hémolyse mécanique (microangiopathie thrombotique, valve) — urgence diagnostique. Drépanocytes : drépanocytose. Cibles : hémoglobinopathies, foie. Dacryocytes : myélofibrose. Elliptocytes : elliptocytose, carence martiale. Annulocytes (hypochromes) : carence en fer.</p>" },
];

/* ---------- dessin des cellules (canevas, teintes MGG) ---------- */
const TAU = Math.PI * 2;
const disque = (g, x, y, r, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1; };
const ell = (g, x, y, rx, ry, c, a = 1, rot = 0) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); g.globalAlpha = 1; };
const CELL = {
  hematie(g, r, rnd) { const gr = g.createRadialGradient(0, 0, r * 0.15, 0, 0, r); gr.addColorStop(0, '#f6d2c7'); gr.addColorStop(0.45, '#ecaea0'); gr.addColorStop(1, '#d98b7c'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r, r * (0.9 + rnd() * 0.1), rnd() * 3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(170,90,80,.35)'; g.lineWidth = 1; g.stroke(); },
  plaquette(g, r, rnd) { g.fillStyle = '#b98ac7'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, d = r * (0.6 + rnd() * 0.4); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.fill(); for (let i = 0; i < 4; i++) disque(g, (rnd() - 0.5) * r, (rnd() - 0.5) * r, r * 0.18, '#6b3f8a', 0.8); },
  pnn(g, r, rnd) { disque(g, 0, 0, r, '#ecd6dc'); for (let i = 0; i < 60; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.92; disque(g, Math.cos(a) * d, Math.sin(a) * d, 0.9, '#b48aa8', 0.6); }
    const n = 3 + Math.floor(rnd() * 2), a0 = rnd() * TAU; let px, py; g.strokeStyle = '#5d2f78'; g.lineWidth = r * 0.12;
    for (let i = 0; i < n; i++) { const a = a0 + i * (TAU / (n + 0.8)), x = Math.cos(a) * r * 0.42, y = Math.sin(a) * r * 0.42; if (i) { g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); } ell(g, x, y, r * 0.24, r * 0.2, '#5d2f78', 1, a); ell(g, x - 1, y - 1, r * 0.1, r * 0.08, '#7a4a96', 0.6); px = x; py = y; } },
  eos(g, r, rnd) { disque(g, 0, 0, r, '#f1d9c8'); for (let i = 0; i < 90; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.9; disque(g, Math.cos(a) * d, Math.sin(a) * d, r * 0.085, rnd() < 0.5 ? '#e0662e' : '#c9501d', 0.92); }
    ell(g, -r * 0.35, -r * 0.05, r * 0.3, r * 0.26, '#5a2f6e', 0.95); ell(g, r * 0.35, -r * 0.05, r * 0.3, r * 0.26, '#5a2f6e', 0.95); g.strokeStyle = '#5a2f6e'; g.lineWidth = r * 0.1; g.beginPath(); g.moveTo(-r * 0.1, -r * 0.05); g.lineTo(r * 0.1, -r * 0.05); g.stroke(); },
  baso(g, r, rnd) { disque(g, 0, 0, r * 0.95, '#d9cde6'); ell(g, 0, 0, r * 0.5, r * 0.42, '#6a4fa0', 0.45); for (let i = 0; i < 40; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.85; disque(g, Math.cos(a) * d, Math.sin(a) * d, r * (0.08 + rnd() * 0.09), '#26165e', 0.9); } },
  lympho(g, r, rnd) { disque(g, 0, 0, r, '#9fc2e6'); const gr = g.createRadialGradient(-r * 0.2, -r * 0.2, 1, 0, 0, r * 0.85); gr.addColorStop(0, '#5b3a92'); gr.addColorStop(1, '#3a1f6b'); g.fillStyle = gr; g.beginPath(); g.ellipse(r * 0.06, 0, r * 0.82, r * 0.78, 0, 0, TAU); g.fill();
    for (let i = 0; i < 12; i++) disque(g, (rnd() - 0.5) * r * 1.1, (rnd() - 0.5) * r * 1.1, r * 0.12, '#2a1450', 0.35); },
  mono(g, r, rnd) { g.fillStyle = '#b9c3d2'; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = r * (0.88 + rnd() * 0.14); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.fill(); for (let i = 0; i < 8; i++) disque(g, (rnd() - 0.5) * r * 1.4, (rnd() - 0.5) * r * 1.4, r * 0.08, '#e6edf5', 0.7);
    g.fillStyle = '#7a5a9a'; g.beginPath(); g.moveTo(-r * 0.55, -r * 0.1); g.quadraticCurveTo(-r * 0.2, -r * 0.62, r * 0.25, -r * 0.45); g.quadraticCurveTo(r * 0.62, -r * 0.2, r * 0.5, r * 0.2); g.quadraticCurveTo(r * 0.38, r * 0.5, r * 0.05, r * 0.38); g.quadraticCurveTo(-r * 0.05, r * 0.05, -r * 0.3, r * 0.3); g.quadraticCurveTo(-r * 0.62, r * 0.2, -r * 0.55, -r * 0.1); g.fill();
    for (let i = 0; i < 10; i++) disque(g, (rnd() - 0.5) * r * 0.8, (rnd() - 0.5) * r * 0.6, r * 0.07, '#5a3a7a', 0.4); },
  /* hématies anormales */
  drepano(g, r) { g.fillStyle = '#d2786a'; g.beginPath(); g.moveTo(-r * 1.2, 0); g.quadraticCurveTo(-r * 0.4, -r * 1.1, r * 1.2, -r * 0.15); g.quadraticCurveTo(r * 0.2, -r * 0.35, -r * 1.2, 0); g.fill(); },
  schizo(g, r, rnd) { g.fillStyle = '#d98b7c'; g.beginPath(); g.moveTo(-r * 0.8, r * 0.4); g.lineTo(-r, -r * 0.3); g.lineTo(-r * 0.4, -r * 0.8); g.lineTo(r * 0.2, -r * 0.5 + rnd() * r * 0.3); g.lineTo(r * 0.7, r * 0.1); g.closePath(); g.fill(); },
  cible(g, r) { disque(g, 0, 0, r, '#d98b7c'); disque(g, 0, 0, r * 0.68, '#f6e0d6'); disque(g, 0, 0, r * 0.32, '#d07d6e'); },
  dacryo(g, r) { g.fillStyle = '#dc9282'; g.beginPath(); g.moveTo(r * 1.5, 0); g.quadraticCurveTo(r * 0.4, -r * 0.9, -r * 0.6, -r * 0.7); g.arc(-r * 0.2, 0, r * 0.75, -2.1, 2.1, true); g.quadraticCurveTo(r * 0.4, r * 0.9, r * 1.5, 0); g.fill(); disque(g, -r * 0.2, 0, r * 0.3, '#f3cfc4', 0.7); },
  ellipto(g, r) { ell(g, 0, 0, r * 1.15, r * 0.5, '#dc9282'); ell(g, 0, 0, r * 0.6, r * 0.2, '#f3cfc4', 0.7); },
  annulo(g, r) { disque(g, 0, 0, r, '#d98b7c'); disque(g, 0, 0, r * 0.8, '#faeee8'); },
};
const LEUCO = { pnn: 'Neutrophile', eos: 'Éosinophile', baso: 'Basophile', lympho: 'Lymphocyte', mono: 'Monocyte' };
const ANOM = { drepano: ['Drépanocytes', 'Drépanocytose (hémoglobine S)'], schizo: ['Schizocytes', 'Hémolyse mécanique : microangiopathie thrombotique, prothèse valvulaire — urgence'], cible: ['Hématies en cible', 'Hémoglobinopathies (thalassémie, HbC), hépatopathie'], dacryo: ['Dacryocytes', 'Myélofibrose, envahissement médullaire'], ellipto: ['Elliptocytes', 'Elliptocytose héréditaire, carence martiale'], annulo: ['Annulocytes (hypochromie)', 'Carence en fer (microcytose hypochrome)'] };
const rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

/* ---------- scène ---------- */
const R = creerRendu($('#scene')); let A, S = {};
async function scene() {
  A = await atelier(R, { vues: {
    ensemble: [V3(0, 1.48, 1.1), V3(0, 0.95, -0.12)], lame: [V3(-0.3, 1.2, 0.28), V3(-0.3, 0.9, 0.03)], micro: [V3(0.42, 1.35, 0.55), V3(0.42, 1.1, -0.15)], coloration: [V3(-0.75, 1.25, 0.4), V3(-0.75, 0.95, -0.05)] } });
  const { scene: sc, H } = A;
  /* lame porte-objet + lame d'étalement */
  S.lame = new THREE.Group(); S.lame.position.set(-0.3, H + 0.001, 0.05); sc.add(S.lame);
  S.lame.add(mesh(new THREE.BoxGeometry(0.076, 0.001, 0.026), Verre({ opacity: 0.35 }), [0, 0.0005, 0]));
  S.depoli = mesh(new THREE.PlaneGeometry(0.02, 0.026), M(0xf2f2ee, { roughness: 0.95 }), [-0.028, 0.0011, 0], [-Math.PI / 2, 0, 0]); S.lame.add(S.depoli);
  S.frottisTex = canevas(0.052, 0.024, 512, (g, W, Hh) => { const f = S.frottis; if (!f) return; const x0 = W * f.debut, x1 = W * f.fin;
    const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, f.couleur(0.85 * f.epais)); gr.addColorStop(0.7, f.couleur(0.55 * f.epais)); gr.addColorStop(1, f.couleur(0.18));
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0, Hh * f.marge); g.lineTo(x1 - Hh * 0.2, Hh * f.marge); g.quadraticCurveTo(x1 + (f.flamme ? Hh * 0.25 : 0), Hh / 2, x1 - Hh * 0.2, Hh * (1 - f.marge)); g.lineTo(x0, Hh * (1 - f.marge)); g.fill();
    if (f.stries) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x0 + (x1 - x0) * i / 6, Hh * 0.15); g.lineTo(x0 + (x1 - x0) * i / 6 + 6, Hh * 0.85); g.stroke(); } } });
  S.frot = mesh(new THREE.PlaneGeometry(0.052, 0.024), new THREE.MeshStandardMaterial({ map: S.frottisTex.t, transparent: true, roughness: 0.5 }), [0.011, 0.0012, 0], [-Math.PI / 2, 0, 0]); S.lame.add(S.frot);
  S.goutte = mesh(new THREE.SphereGeometry(0.0025, 16, 8, 0, TAU, 0, Math.PI / 2), M(0x8a0f12, { roughness: 0.15 }), [-0.012, 0.001, 0]); S.goutte.scale.y = 0.5; S.goutte.visible = false; S.lame.add(S.goutte);
  S.etal = new THREE.Group(); S.etal.add(mesh(new THREE.BoxGeometry(0.001, 0.07, 0.026), Verre({ opacity: 0.4 }), [0, 0.035, 0])); S.etal.position.set(-0.26, H + 0.002, 0.15); S.etal.rotation.z = -0.6; sc.add(S.etal);
  /* tube EDTA (bouchon violet) */
  S.tube = new THREE.Group(); S.tube.position.set(-0.45, H, 0.02); sc.add(S.tube); S.tube.add(mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.075, 16), Verre({ opacity: 0.35 }), [0, 0.04, 0])); S.tube.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 16), M(0x7a0c10, { roughness: 0.3 }), [0, 0.022, 0])); S.tube.add(mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.016, 16), M(0x7d4bb0), [0, 0.083, 0]));
  /* bac de coloration et flacons MGG */
  S.bac = boite(0.24, 0.05, 0.12, M(0x2c3138, { roughness: 0.4 }), [-0.75, H + 0.025, -0.05], 0.006); sc.add(S.bac); sc.add(mesh(new THREE.BoxGeometry(0.2, 0.004, 0.008), M(0xb8bcc2, { metalness: 0.7 }), [-0.75, H + 0.052, -0.05]));
  [['May-Grünwald', 0x1d3f9a, -0.92], ['Giemsa', 0x6b1f7a, -0.86], ['Tampon pH 7,2', 0xdfe9ee, -0.8], ['Eau tamponnée', 0xdfe9ee, -0.74]].forEach(([n, c, x]) => { const f = flaconReactif(n, { couleur: c, h: 0.13, r: 0.028 }); f.position.set(x, H, -0.25); sc.add(f); });
  /* microscope (modélisé) */
  const mi = new THREE.Group(); mi.position.set(0.42, H, -0.15); sc.add(mi); S.micro = mi; const noir = M(0x22262b, { roughness: 0.35, metalness: 0.2 }), crem = M(0xeeeae2, { roughness: 0.4 }), chrome = M(0xc8ccd2, { metalness: 0.85, roughness: 0.25 });
  mi.add(boite(0.2, 0.035, 0.26, crem, [0, 0.018, 0], 0.012));
  const bras = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0.03, -0.1), V3(0, 0.18, -0.12), V3(0, 0.3, -0.06), V3(0, 0.32, 0.02)]), 24, 0.026, 12), crem); mi.add(bras);
  mi.add(boite(0.15, 0.012, 0.13, noir, [0, 0.13, 0.02], 0.004)); S.platine = V3(0.42, H + 0.137, -0.13);
  mi.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.03, 20), noir, [0, 0.105, 0.02]));                   /* condenseur */
  mi.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 20), M(0xfff7d6, { emissive: 0x665522 }), [0, 0.04, 0.02]));   /* source */
  S.revolver = new THREE.Group(); S.revolver.position.set(0, 0.25, 0.02); mi.add(S.revolver); S.revolver.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.02, 24), noir));
  S.objectifs = [4, 10, 40, 100].map((x, i) => { const a = i / 4 * TAU; const o = new THREE.Group(); o.position.set(Math.cos(a) * 0.022, -0.03, Math.sin(a) * 0.022); o.add(mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.045, 16), chrome)); o.add(mesh(new THREE.TorusGeometry(0.0085, 0.0015, 6, 20), M([0xd02020, 0xe6c020, 0x2a7ad0, 0xf4f4f4][i]), [0, 0.008, 0], [Math.PI / 2, 0, 0])); o.userData.x = x; S.revolver.add(o); return o; });
  const tete = new THREE.Group(); tete.position.set(0, 0.33, 0.0); mi.add(tete); tete.add(boite(0.07, 0.05, 0.09, crem, [0, 0, 0], 0.01));
  for (const x of [-0.022, 0.022]) { const t = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 16), noir, [x, 0.035, 0.05], [0.7, 0, 0]); tete.add(t); }
  S.vis = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 24), noir, [0.11, 0.08, -0.08], [0, 0, Math.PI / 2]); mi.add(S.vis); mi.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.026, 24), noir, [0.12, 0.08, -0.08], [0, 0, Math.PI / 2]));
  S.huile = flaconReactif("Huile d'immersion", { couleur: 0xe6cf7a, h: 0.06, r: 0.014 }); S.huile.position.set(0.62, H, 0.02); sc.add(S.huile);
  /* oculaire (vue microscopique) */
  S.oc = document.createElement('div'); S.oc.className = 'oculaire'; S.oc.innerHTML = '<canvas width="900" height="900"></canvas><div class="info"></div>'; $('#scene').appendChild(S.oc); S.cv = S.oc.querySelector('canvas');
  R.activer(A.vue); A.regarder('ensemble');
}

/* ---------- champ microscopique ---------- */
function champ(cfg, graine) { const rnd = rng(graine), W = 900, cells = []; const rH = cfg.rH || 26;
  /* hématies en monocouche (densité selon la zone) */
  const n = cfg.densite || 260; for (let i = 0; i < n; i++) { const x = rnd() * W, y = rnd() * W; cells.push({ t: cfg.anom && rnd() < cfg.part ? cfg.anom : 'hematie', x, y, r: rH * (0.9 + rnd() * 0.2), rot: rnd() * TAU }); }
  for (let i = 0; i < (cfg.plaq ?? 14); i++) cells.push({ t: 'plaquette', x: rnd() * W, y: rnd() * W, r: 6 + rnd() * 3 });
  (cfg.leuco || []).forEach((t) => { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 330; cells.push({ t, x: 450 + Math.cos(a) * d, y: 450 + Math.sin(a) * d, r: { pnn: 34, eos: 36, baso: 31, lympho: 24 + rnd() * 6, mono: 44 }[t] * rH / 26, leuco: true, id: Math.random() }); });
  return { cells, graine };
}
function dessinerChamp(ch, { flou = 0, huile = true, x = 100 } = {}) { const g = S.cv.getContext('2d'), W = 900, rnd = rng(ch.graine + 7);
  g.save(); g.fillStyle = '#efe6e2'; g.fillRect(0, 0, W, W); g.filter = flou > 0.05 ? `blur(${Math.min(9, flou * 9).toFixed(1)}px)` : 'none';
  const k = x / 100; g.translate(W / 2, W / 2); g.scale(k, k); g.translate(-W / 2, -W / 2);
  for (const c of ch.cells) { g.save(); g.translate(c.x, c.y); g.rotate(c.rot || 0); CELL[c.t](g, c.r, rnd); g.restore(); }
  g.restore(); g.filter = 'none'; if (!huile && x === 100) { g.fillStyle = 'rgba(240,236,230,.75)'; g.fillRect(0, 0, W, W); }
  const v = g.createRadialGradient(W / 2, W / 2, W * 0.36, W / 2, W / 2, W * 0.5); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = v; g.fillRect(0, 0, W, W); }
const oculaire = (on, info = '') => { S.oc.classList.toggle('on', on); S.oc.querySelector('.info').textContent = info; };

/* ---------- mission 1 : étaler et colorer ---------- */
const couleurMGG = (ok) => (e) => ok ? `rgba(${Math.round(200 - 50 * e)},${Math.round(110 - 50 * e)},${Math.round(150 - 20 * e)},${0.35 + 0.6 * e})` : `rgba(${Math.round(150 - 40 * e)},${Math.round(40 + 10 * e)},${Math.round(40)},${0.3 + 0.6 * e})`;
async function etaler(m, T) {
  oculaire(false); S.frottis = null; S.frottisTex.set(); S.goutte.visible = false; let angle = 35, ok = true;
  await T.etapes([
    { titre: 'Homogénéiser le tube', sous: 'EDTA', vue: 'lame', aide: 'Le tube EDTA a reposé une heure.', faire: async (z, fin) => {
      T.boutons(z, melanger([{ t: 'Retourner doucement 8 à 10 fois', f: () => go(true) }, { t: 'Agiter vigoureusement', f: () => go(false) }, { t: 'Prélever directement', f: () => go(false, true) }], T.E.r));
      const go = async (bon, rien) => { if (!bon) T.erreur(rien ? 'Tube non homogénéisé' : 'Tube agité', rien ? 'Les cellules ont sédimenté : la goutte ne représente pas le sang. Retournements lents.' : 'L\'agitation forte abîme les cellules (hémolyse, débris) et fait mousser.', 2);
        await R.tween(1.2, (e) => { S.tube.rotation.z = Math.sin(e * Math.PI * 4) * 2.8; }); S.tube.rotation.z = 0; fin('Sang homogène.'); }; } },
    { titre: 'Déposer la goutte', sous: '3 à 4 µL', vue: 'lame', aide: 'Cliquez la lame pour déposer la goutte (à environ 1 cm du bord dépoli).', faire: async (z, fin) => {
      const h = await A.clic({ l: S.lame }); const lx = S.lame.worldToLocal(h.point.clone()).x; S.goutte.position.x = Math.max(-0.016, Math.min(0.03, lx));   /* pas sur la partie dépolie */ S.goutte.visible = true; S.gx = S.goutte.position.x;
      if (S.gx > 0.0) T.erreur('Goutte trop loin du bord', "Placée trop vers le centre, il reste trop peu de lame pour étaler : frottis court et épais. Goutte à ≈ 1 cm de l'extrémité.", 1);
      T.boutons(z, [{ t: 'Goutte de 3 à 4 µL (≈ 2 mm)', cls: 'principal', f: () => fin('Goutte déposée.') }, { t: 'Grosse goutte (≈ 10 µL)', f: () => { ok = false; S.goutte.scale.setScalar(1.8); S.goutte.scale.y = 0.9; T.erreur('Goutte trop grosse', 'Trop de sang : frottis épais qui déborde sur les bords et sans queue lisible.', 2); fin('Goutte trop grosse.'); } }]); } },
    { titre: "Régler l'angle", sous: 'lame d\'étalement', vue: 'lame', aide: "Hématocrite normal. Réglez l'angle de la lame d'étalement.", faire: async (z, fin) => {
      z.innerHTML = `<label>Angle : <input type="range" min="10" max="70" value="35" id="ang"> <b id="angV">35°</b></label>`; const ip = z.querySelector('#ang');
      const maj = () => { angle = +ip.value; z.querySelector('#angV').textContent = angle + '°'; S.etal.position.set(-0.3 + S.gx + 0.004, A.H + 0.002, 0.05); S.etal.rotation.z = (90 - angle) * Math.PI / 180; };   /* lame posée devant la goutte, inclinée vers elle */ ip.oninput = maj; maj(); A.vers(V3(-0.3, 1.0, 0.25), V3(-0.3, 0.9, 0.05));
      const d = document.createElement('div'); z.appendChild(d); T.boutons(d, [{ t: 'Valider l\'angle', cls: 'principal', f: () => { ip.disabled = true; d.innerHTML = ''; if (angle < 25 || angle > 50) T.erreur(`Angle de ${angle}°`, 'Angle habituel : 30 à 45°. Trop fermé → frottis très long et fin, queue au-delà de la lame ; trop ouvert → épais et court.', 2); fin(`Angle ${angle}°.`); } }]); } },
    { titre: 'Étaler', sous: 'un seul geste', vue: 'lame', aide: "Reculez la lame d'étalement au contact de la goutte, laissez le sang s'étaler le long du bord, puis faites glisser la lame d'étalement vers la droite d'un geste régulier (cliquer-glisser).", faire: async (z, fin) => {
      const y = A.H + 0.002, x0 = S.etal.position.x, xs = []; let t0 = 0;
      await A.glisser(S.etal, y, { lim: (p) => V3(Math.max(x0, Math.min(-0.3 + 0.04, p.x)), y, 0.05), move: (p) => { if (!t0) t0 = performance.now(); xs.push([performance.now() - t0, p.x]); }, ok: (p) => p.x > -0.3 + 0.03 });
      const dur = xs.length ? xs[xs.length - 1][0] / 1000 : 0.4; const v = (0.04 - S.gx) / Math.max(0.1, dur); let irr = 0; for (let i = 2; i < xs.length; i++) { const a = xs[i][1] - xs[i - 1][1], b = xs[i - 1][1] - xs[i - 2][1]; if (a < -0.0005) irr++; }
      const epais = Math.min(1, Math.max(0.15, (angle / 40) * (0.5 + v * 3) * (S.goutte.scale.x > 1.2 ? 1.6 : 1)));
      const long = Math.max(0.35, Math.min(0.98, 0.85 - (angle - 35) * 0.012 - (v - 0.12) * 1.2));
      S.goutte.visible = false; S.frottis = { debut: (S.gx + 0.026) / 0.052 * 0.4, fin: long, epais, flamme: irr < 3 && epais < 0.8 && long < 0.96, stries: irr >= 3, marge: S.goutte.scale.x > 1.2 ? 0.02 : 0.1, couleur: couleurMGG(false) }; S.frottisTex.set();
      const pb = []; if (epais >= 0.8) pb.push('trop épais'); if (long >= 0.96) pb.push('queue hors de la lame'); if (irr >= 3) pb.push('stries (geste saccadé)'); if (S.frottis.marge < 0.05) pb.push('bords atteints');
      if (pb.length) { T.erreur(`Frottis ${pb.join(', ')}`, "Bon frottis : environ 2/3 à 3/4 de la lame, monocouche, queue en « flamme » ne touchant ni le bout ni les bords ; geste unique, régulier, ni trop lent ni trop rapide.", 3); ok = false; }
      await R.tween(0.4, (e) => { S.etal.position.y = y + 0.05 * e; }); fin(pb.length ? `Défauts : ${pb.join(', ')}.` : 'Frottis lisible, queue en flamme.'); } },
    { titre: 'Sécher et identifier', sous: '', vue: 'lame', aide: 'Avant la coloration :', faire: async (z, fin) => {
      T.boutons(z, melanger([{ t: "Sécher rapidement à l'air (agiter la lame), identifier au crayon sur la partie dépolie", f: () => fin('Séché et identifié.') }, { t: 'Laisser sécher lentement à plat sous un couvercle', f: () => { T.erreur('Séchage lent', 'Un séchage lent déforme les cellules (hématies crénelées, artefacts) : séchage rapide à l\'air.', 2); fin('Séché.'); } }, { t: 'Identifier au feutre sur le frottis', f: () => { T.erreur('Identification sur le frottis', "Le feutre se dissout dans le méthanol du May-Grünwald : on écrit au crayon sur la partie dépolie.", 2); fin('Identifié.'); } }], T.E.r)); } },
    { titre: 'Colorer au MGG', sous: 'ordre des bains', vue: 'coloration', aide: "Remettez les étapes de la coloration dans l'ordre.", faire: async (z, fin) => {
      const E = ['May-Grünwald pur, 3 min (fixation par le méthanol)', 'Ajouter le même volume d\'eau tamponnée pH 7,2, 1 min', 'Égoutter puis Giemsa dilué au 1/10 en tampon, 10 à 15 min', "Rincer à l'eau tamponnée, sécher à l'air, lame inclinée"];
      const ordre = melanger(E.map((t, i) => i), T.E.r); z.innerHTML = ordre.map((i) => `<div style="font-size:.84rem;margin:.3rem 0"><select data-i="${i}"><option value="">—</option>${E.map((_, k) => `<option value="${k}">${k + 1}</option>`).join('')}</select> ${E[i]}</div>`).join('');
      const d = document.createElement('div'); z.appendChild(d); T.boutons(d, [{ t: 'Colorer', cls: 'principal', f: async () => { const s = [...z.querySelectorAll('select')]; if (s.some((x) => !x.value)) { T.annonce('Numérotez chaque étape.', 'erreur'); return; }
        const bon = s.every((x) => +x.value === +x.dataset.i); s.forEach((x) => (x.disabled = true)); d.innerHTML = ''; if (!bon) T.erreur('Ordre de la coloration', 'May-Grünwald (fixe et colore : méthanol) → dilution en tampon → Giemsa dilué → rinçage. Sans fixation d\'abord, les cellules sont lysées par l\'eau.', 3);
        const p0 = S.lame.position.clone(); await R.tween(0.8, (e) => S.lame.position.lerpVectors(p0, V3(-0.75, A.H + 0.055, -0.05), e)); await R.attendre(0.6); S.frottis.couleur = couleurMGG(true); S.frottisTex.set(); await R.tween(0.8, (e) => S.lame.position.lerpVectors(V3(-0.75, A.H + 0.055, -0.05), p0, e));
        oculaire(true, 'Contrôle à ×10 : zone de lecture'); const ch = champ({ densite: ok ? 1300 : 3000, leuco: ['pnn', 'lympho', 'pnn'], rH: 12, plaq: 40 }, 31); dessinerChamp(ch, {});
        T.E.q.resultat = ok && bon ? 'Frottis lisible, coloration correcte.' : 'Frottis à refaire ou à lire avec prudence.'; d.innerHTML = '<p>Au faible grossissement : hématies jointives sans se chevaucher dans la zone de lecture, près de la queue.</p>';
        T.boutons(d.appendChild(document.createElement('div')), [{ t: 'Fermer le microscope', f: () => { oculaire(false); fin(T.E.q.resultat); } }]); } }]); } },
  ]);
}

/* ---------- mission 2 : formule ---------- */
const PROFILS = [
  { nom: 'normal', p: { pnn: 0.6, lympho: 0.3, mono: 0.06, eos: 0.03, baso: 0.01 }, gb: 7.2, txt: 'formule normale' },
  { nom: 'neutrophilie', p: { pnn: 0.84, lympho: 0.1, mono: 0.05, eos: 0.01, baso: 0 }, gb: 15.8, txt: 'polynucléose neutrophile (infection bactérienne, inflammation, corticoïdes)' },
  { nom: 'eosinophilie', p: { pnn: 0.5, lympho: 0.26, mono: 0.06, eos: 0.17, baso: 0.01 }, gb: 9.4, txt: 'hyperéosinophilie (allergie, parasitose, médicament)' },
  { nom: 'lymphocytose', p: { pnn: 0.3, lympho: 0.62, mono: 0.07, eos: 0.01, baso: 0 }, gb: 13.5, txt: 'hyperlymphocytose (infection virale ; chez l\'adulte âgé, éliminer une leucémie lymphoïde chronique)' },
  { nom: 'neutropenie', p: { pnn: 0.28, lympho: 0.58, mono: 0.1, eos: 0.03, baso: 0.01 }, gb: 3.1, txt: "neutropénie (0,9 G/L) avec lymphocytes normaux : « inversion de formule » sans hyperlymphocytose — penser aux médicaments (chimiothérapie, antithyroïdiens…)" },
];
async function formule(m, T) {
  const r = T.E.r, P = PROFILS[Math.floor(r() * PROFILS.length)], N = 50; S.P = P; let obj = 4, huile = false, flou = 0.8, k = 0; const compte = { pnn: 0, lympho: 0, mono: 0, eos: 0, baso: 0 }; S.compte = compte;
  /* liste des 50 leucocytes à voir, répartis en champs de 1 à 3 */
  const liste = []; for (const [t, p] of Object.entries(P.p)) for (let i = 0; i < Math.round(p * N); i++) liste.push(t); while (liste.length < N) liste.push('pnn'); const cells = melanger(liste.slice(0, N), r);
  oculaire(false); S.objectifs.forEach((o) => o.scale.setScalar(1));
  await T.etapes([
    { titre: 'Mettre la lame et choisir l\'objectif', sous: '×100 à immersion', vue: 'micro', aide: "Lame colorée sur la platine. Mise au point d'abord au ×10, puis : quel objectif pour identifier les leucocytes ?", faire: async (z, fin) => {
      T.boutons(z, [{ t: '×40 à sec', f: () => go(40) }, { t: '×100 à immersion, avec une goutte d\'huile sur la lame', cls: '', f: () => go(100, true) }, { t: '×100 sans huile', f: () => go(100, false) }]);
      const go = async (x, h) => { obj = x; huile = !!h; if (x === 40) T.erreur('×40 pour la formule', 'Au ×40 à sec, les granulations (éosinophiles, basophiles) et la chromatine se distinguent mal : la formule se lit au ×100 à immersion.', 2);
        if (x === 100 && !h) T.erreur('×100 sans huile', "L'objectif à immersion est calculé pour l'huile (indice ≈ 1,515) : sans huile, image floue et voilée. Goutte d'huile, puis on n'utilise plus le ×40 (il se salirait).", 3);
        await R.tween(0.6, (e) => { S.revolver.rotation.y = e * Math.PI * 1.5; }); obj = 100; fin(`Objectif ×100${huile ? ' à immersion' : ''}.`); }; } },
    { titre: 'Mise au point', sous: 'vis micrométrique', vue: 'micro', aide: 'Réglez la vis micrométrique jusqu\'à une image nette.', faire: async (z, fin) => {
      const ch = champ({ leuco: [cells[0]], densite: 240 }, 100); oculaire(true, 'Objectif ×100 — vis micrométrique'); z.innerHTML = '<label>Mise au point : <input type="range" min="0" max="100" value="10" id="mp"></label>'; const ip = z.querySelector('#mp'); const cible = 55 + Math.floor(r() * 20);
      const maj = () => { flou = Math.abs(+ip.value - cible) / 40; dessinerChamp(ch, { flou, huile }); }; ip.oninput = maj; maj();
      const d = document.createElement('div'); z.appendChild(d); T.boutons(d, [{ t: 'Image nette : commencer le comptage', cls: 'principal', f: () => { if (flou > 0.12) { T.annonce("L'image n'est pas nette : ajustez encore.", 'erreur'); return; } ip.disabled = true; d.innerHTML = ''; fin('Net.'); } }]); } },
    { titre: 'Compter 50 leucocytes', sous: 'en créneaux', vue: 'micro', aide: "Cliquez chaque leucocyte du champ, puis classez-le. Passez au champ suivant en suivant un trajet en créneaux dans la zone de lecture.", faire: async (z, fin) => {
      const tab = document.createElement('div'); z.appendChild(tab); const zone = document.createElement('div'); z.appendChild(zone);
      const majTab = () => { tab.innerHTML = `<div class="compteurs">${Object.entries(LEUCO).map(([k2, n]) => `<span>${n} <b>${compte[k2]}</b></span>`).join('')}<span>Total <b>${k}/${N}</b></span></div>`; }; majTab();
      let ch, restants;
      const nouveauChamp = () => { const n = Math.min(N - k, 1 + Math.floor(r() * 3)); const ls = cells.slice(k, k + n); ch = champ({ leuco: ls, densite: 240 }, 200 + k); restants = ch.cells.filter((c) => c.leuco); S.restants = () => restants; dessinerChamp(ch, { huile }); oculaire(true, `Champ — ${restants.length} leucocyte(s) à classer\nCliquez une cellule`); };
      nouveauChamp();
      S.cv.onclick = (ev) => { const b = S.cv.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * 900, y = (ev.clientY - b.top) / b.height * 900;
        const c = restants.find((c2) => Math.hypot(c2.x - x, c2.y - y) < c2.r * 1.3); if (!c) return; g2 = S.cv.getContext('2d'); g2.strokeStyle = '#ffde59'; g2.lineWidth = 4; g2.beginPath(); g2.arc(c.x, c.y, c.r * 1.35, 0, TAU); g2.stroke();
        T.boutons(zone, Object.entries(LEUCO).map(([t, n]) => ({ t: n, f: () => { zone.innerHTML = ''; if (t !== c.t) T.erreur(`${n} → ${LEUCO[c.t]}`, `Indices : ${{ pnn: 'noyau en 3 à 5 lobes, cytoplasme rose pâle à fines granulations', eos: 'deux lobes, grosses granulations orangées', baso: 'granulations noir-violet masquant le noyau', lympho: 'petite cellule, noyau rond dense, liseré de cytoplasme bleu', mono: 'grande cellule, noyau replié, cytoplasme gris-bleu' }[c.t]}.`, 0.4, 'id' + k);
          compte[c.t]++; k++; restants = restants.filter((x2) => x2 !== c); g2.strokeStyle = t === c.t ? '#2fa36b' : '#d04b2e'; g2.beginPath(); g2.arc(c.x, c.y, c.r * 1.35, 0, TAU); g2.stroke(); majTab();
          if (k >= N) { S.cv.onclick = null; oculaire(false); fin(''); } else if (!restants.length) { zone.innerHTML = ''; T.boutons(zone, [{ t: 'Champ suivant', cls: 'principal', f: () => { zone.innerHTML = ''; nouveauChamp(); } }]); } } }))); };
      let g2; } },
    { titre: 'Calculer', sous: 'pourcentages et valeurs absolues', vue: 'ensemble', aide: `Leucocytes de l'hémogramme : ${fr(P.gb, 1)} G/L. Calculez le pourcentage et la valeur absolue des neutrophiles.`, faire: async (z, fin) => {
      const pc = compte.pnn / N * 100, abs = pc / 100 * P.gb; const a = await T.saisie(z, 'Neutrophiles :', '%'); if (Math.abs(a - pc) > 1) T.erreur(`Neutrophiles ${fr(a, 0)} %`, `${compte.pnn} / ${N} = ${fr(pc, 0)} %.`, 2);
      const b = await T.saisie(z, 'Valeur absolue :', 'G/L'); if (Math.abs(b - abs) > 0.15) T.erreur(`Valeur absolue ${fr(b, 2)} G/L`, `${fr(pc, 0)} % × ${fr(P.gb, 1)} G/L = ${fr(abs, 2)} G/L.`, 2);
      z.insertAdjacentHTML('beforeend', `<table class="tableau"><tr><th>Type</th><th>%</th><th>G/L</th></tr>${Object.entries(LEUCO).map(([t, n]) => `<tr><td>${n}</td><td class="num">${fr(compte[t] / N * 100, 0)}</td><td class="num">${fr(compte[t] / N * P.gb, 2)}</td></tr>`).join('')}</table><p>Interprétation ?</p>`);
      const d = document.createElement('div'); z.appendChild(d); const opts = melanger(PROFILS.map((p) => p), r);
      T.boutons(d, opts.map((p) => ({ t: p.txt.split(' (')[0].replace(/^./, (c) => c.toUpperCase()), f: () => { d.innerHTML = ''; if (p !== P) T.erreur('Interprétation', `Ici : ${P.txt}.`, 3); T.E.q.resultat = `Formule : ${P.txt}.`; fin(`${T.E.q.resultat} Un comptage sur 50 cellules est indicatif : on en compte 100 (ou 200) en pratique.`); } }))); } },
  ]);
}

/* ---------- mission 3 : hématies ---------- */
async function hematies(m, T) {
  const r = T.E.r, ordre = melanger(Object.keys(ANOM), r).slice(0, 5);
  await T.etapes(ordre.map((a, n) => ({ titre: `Champ ${n + 1}`, sous: '×100', vue: 'micro', aide: "Quelle est l'anomalie dominante des hématies ?", faire: async (z, fin) => {
    oculaire(true, `Champ ${n + 1} — anomalie des hématies ?`); dessinerChamp(champ({ anom: a, part: 0.35, densite: 230, leuco: [], plaq: 8 }, 300 + n), {});
    T.boutons(z, melanger(Object.keys(ANOM), r).map((k) => ({ t: ANOM[k][0], f: () => { z.innerHTML = ''; if (k !== a) T.erreur(`${ANOM[k][0]} → ${ANOM[a][0]}`, ANOM[a][1] + '.', 3, 'h' + n); oculaire(false); fin(`${ANOM[a][0]} : ${ANOM[a][1]}.`); } }))); } })));
  T.E.q.resultat = 'Hématies anormales reconnues.';
}

let T;
(async () => {
  try { await scene(); } catch (e) { console.error(e); }
  $('#chargement').hidden = true;
  T = creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => { oculaire(false); return A && A.regarder(k); }, demarrer: (m, t) => (m.id === 'etaler' ? etaler(m, t) : m.id === 'formule' ? formule(m, t) : hematies(m, t)) });
  T.vue('ensemble'); window.__frottis = { T, A, S, THREE, pret: true };
})();
