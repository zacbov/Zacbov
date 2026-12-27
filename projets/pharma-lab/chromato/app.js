/* TP — Chromatographie (UE2 DFGSP3) en 3D : CPG des huiles essentielles de menthe (FID, étalon interne camphre) et HPLC du
   paracétamol après SPE C18 (étalon interne 4-OH propionanilide), HILIC de la bourdaine. Les chromatogrammes reprennent les
   temps de rétention du TP (outil chromatographie de l'enseignant) ; aires et petites erreurs de manipulation simulées.
   Appareils : CPG Agilent 7890B (ChemLab-Assets, MBZUAI, CC BY-NC 4.0, chargé depuis Hugging Face) et HPLC Agilent 1260. */
import { creerRendu, charger } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, boite, flaconReactif, becher, canevas, Verre } from '../commun/outils3d.js';
import { liquefier } from '../commun/liquide.js';
import { page, creerTP, $, fr } from '../commun/tp.js';
import { chargerInstrument } from '../instruments/chemlab.js';

const VUES = { ensemble: ['Paillasse', 'CPG, poste de travail, HPLC'], cpg: ['CPG', 'Agilent 7890B · FID'], injecteur: ['Injecteur', 'septum, split/splitless'], ecran: ['Poste', 'chromatogramme'], hplc: ['HPLC', 'Agilent 1260'], spe: ['SPE', 'cuve à vide, cartouches C18'], vanne: ['Vanne', 'injection à boucle 20 µL'] };
page({ pastille: 'CHR', couleur: '#2e6f9e', titre: 'Chromatographie — CPG et HPLC', sous: 'TP de chimie analytique · huiles essentielles de menthe, paracétamol après SPE, bourdaine en HILIC', vues: VUES });
const SOURCES = ["TP Chimie analytique — Chromatographie, UE2 Ingénierie du médicament, DFGSP3, Université Paris Cité 2025-2026 (temps de rétention, gammes, conditions opératoires)",
  'Ph. Eur. 2.2.28 (chromatographie en phase gazeuse), 2.2.29 (chromatographie liquide), 2.2.46 (techniques de séparation chromatographique : k, α, Rs, N)',
  'Modèle 3D du CPG : ChemLab-Assets (Z. Song et al., MBZUAI), CC BY-NC 4.0', 'Aires et concentrations de ce TP : simulées (pédagogiques)'];
const MISSIONS = [
  { id: 'cpg_qual', icone: '🔥', titre: 'CPG — identifier la menthe inconnue', court: 'conditions, seringue, injection, profil', resume: "Une huile essentielle de menthe sans étiquette (<i>M. piperita</i>, <i>M. spicata</i> ou <i>M. pulegium</i>). Injectez-la en CPG-FID sur colonne polaire (Carbowax) et identifiez l'espèce par son composé majoritaire.",
    rappel: "<p>Ordre d'élution sur Carbowax : menthol (≈ 18,8 min) → pulégone (≈ 19,5 min) → carvone (≈ 21,5 min). Seringue : rincer, prélever sans bulle, piquer le septum franchement, injecter et lancer l'acquisition aussitôt.</p>" },
  { id: 'cpg_quant', icone: '⚖', titre: 'CPG — doser le menthol (étalon interne camphre)', court: 'gamme de 4 tubes, essai, teneur dans les feuilles', resume: "Dosez le menthol de l'huile essentielle de <i>M. piperita</i> (150 µL obtenus à partir de 20 g de feuilles, diluée au 1/1 000) par étalonnage interne au camphre.",
    rappel: "<p>On trace A<sub>menthol</sub>/A<sub>camphre</sub> en fonction de [menthol]. L'étalon interne, ajouté en même quantité partout, corrige les variations du volume injecté. Remonter : × 1 000 (dilution) pour l'HE brute, puis × 150 µL pour la masse issue de 20 g de feuilles.</p>" },
  { id: 'hplc_para', icone: '💧', titre: 'HPLC — pureté du paracétamol après SPE', court: 'cartouche C18, vanne à boucle, étalon interne', resume: "Purifiez l'échantillon de paracétamol sur cartouche SPE C18 (le para-aminophénol est éliminé au lavage), injectez à la boucle et calculez la pureté par étalonnage interne (4-OH propionanilide).",
    rappel: "<p>SPE : conditionner (MeOH puis eau), déposer, laver à l'eau (le para-aminophénol, très polaire, part), éluer au MeOH. Vanne : remplir la boucle en position LOAD (volume ≥ 3 fois la boucle), basculer en INJECT. Pureté = [para] dans la solution mère / 300 mg/L.</p>" },
  { id: 'hilic', icone: '🌿', titre: 'HPLC HILIC — paramètres de la bourdaine', court: "k', α, Rs, N, HEPT sur le 3e pic", resume: "Injectez l'extrait de bourdaine en HILIC (colonne 5 cm, particules 2,6 µm) et calculez les paramètres chromatographiques à partir du chromatogramme.",
    rappel: "<p>k' = (t<sub>R</sub> − t<sub>0</sub>)/t<sub>0</sub> ; α = k'₃/k'₂ ; Rs = 2(t<sub>R3</sub> − t<sub>R2</sub>)/(ω₂ + ω₃) ; N = 16(t<sub>R</sub>/ω)² ; HEPT = L/N ; h = HEPT/d<sub>p</sub>. t<sub>0</sub> = pic du solvant ; ω = largeur à la base.</p>" },
];

/* ---------- données chromatographiques (TP de l'enseignant) ---------- */
const CPG = {
  pip: { nom: 'Mentha piperita', maj: 'Menthol', pics: [[5.3, 0.11, 0.22, 'Limonène'], [9.8, 0.06, 0.18, ''], [14.4, 0.26, 0.38, 'Acétate de menthyle'], [18.8, 0.95, 0.52, 'Menthol'], [22, 0.16, 0.3, 'Carvone']] },
  spa: { nom: 'Mentha spicata', maj: 'Carvone', pics: [[4.3, 0.4, 0.28, 'Limonène'], [14.9, 0.1, 0.25, 'Acétate de menthyle'], [16.2, 0.07, 0.22, 'Menthol'], [21.5, 0.94, 0.6, 'Carvone']] },
  pul: { nom: 'Mentha pulegium', maj: 'Pulégone', pics: [[4.6, 0.22, 0.26, 'Limonène'], [5.5, 0.16, 0.2, 'Isopulégol'], [9.9, 0.09, 0.18, ''], [14.9, 0.1, 0.22, 'Acétate de menthyle'], [19.5, 0.96, 0.55, 'Pulégone']] },
};
const T_CAMPHRE = 12.6;
const bt = (T, zone, liste) => { const d = document.createElement('div'); d.className = 'choix-ligne'; zone.appendChild(d); return T.boutons(d, liste); };   /* boutons ajoutés sous le texte de l'étape */
const gauss = (x, m, w, a) => a * Math.exp(-0.5 * ((x - m) / (w / 2.355)) ** 2);

/* ---------- scène ---------- */
const R = creerRendu($('#scene')); let A, S = {};
async function scene() {
  A = await atelier(R, { vues: {
    ensemble: [V3(0, 1.95, 2.25), V3(0, 1.05, -0.2)], cpg: [V3(-0.55, 1.45, 0.75), V3(-0.7, 1.05, -0.25)], injecteur: [V3(-0.7, 1.75, 0.2), V3(-0.78, 1.38, -0.3)],
    ecran: [V3(0.05, 1.3, 0.45), V3(0.05, 1.2, -0.4)], hplc: [V3(0.75, 1.45, 0.8), V3(0.78, 1.2, -0.27)], spe: [V3(0.32, 1.38, 0.9), V3(0.3, 0.96, 0.1)], vanne: [V3(0.5, 1.22, 0.62), V3(0.5, 0.99, 0.12)] } });
  const { scene: sc, H } = A;
  /* poste de travail : écran du logiciel d'acquisition */
  sc.add(mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.12, 16), M(0x2a2c30), [0.05, H + 0.06, -0.42]));
  sc.add(boite(0.5, 0.32, 0.025, M(0x1f2125, { roughness: 0.4 }), [0.05, H + 0.27, -0.42], 0.008));
  S.ecran = canevas(0.47, 0.29, 900, (g, W, Hh) => dessiner(g, W, Hh, S.trace || null)); const ec = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.29), new THREE.MeshBasicMaterial({ map: S.ecran.t, toneMapped: false })); ec.position.set(0.05, H + 0.27, -0.406); sc.add(ec);
  /* flacons : HE inconnue, méthanol de rinçage, camphre */
  S.flacons = {}; [['he', 'HE diluée', 0x6aa84f, -0.38], ['meoh', 'Méthanol', 0x9fc5e8, -0.27], ['camphre', 'Camphre (EI)', 0xd5a6bd, -0.16]].forEach(([k, n, c, x]) => { const f = flaconReactif(n, { couleur: c, h: 0.07, r: 0.016, sous: k === 'he' ? '1/1 000' : '' }); f.position.set(x, H, 0.12); sc.add(f); S.flacons[k] = f; });
  /* seringue de chromatographie 10 µL (verre, piston inox, aiguille) */
  const ser = new THREE.Group(); ser.add(mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.07, 18), Verre({ opacity: 0.45 }), [0, 0.035, 0]));
  S.piston = new THREE.Group(); S.piston.add(mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.075, 10), M(0xc9cdd2, { metalness: 0.7, roughness: 0.3 }), [0, 0.0375, 0])); S.piston.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 18), M(0x1d1b18), [0, 0.076, 0])); S.piston.position.y = 0.03; ser.add(S.piston);
  ser.add(mesh(new THREE.CylinderGeometry(0.00035, 0.00035, 0.05, 6), M(0xd8dbe0, { metalness: 0.8, roughness: 0.25 }), [0, -0.025, 0]));
  S.liqSer = mesh(new THREE.CylinderGeometry(0.0038, 0.0038, 1, 14), new THREE.MeshStandardMaterial({ color: 0xc8e6a0, transparent: true, opacity: 0.7 }), [0, 0, 0]); S.liqSer.visible = false; liquefier(S.liqSer); ser.add(S.liqSer);
  S.bulle = mesh(new THREE.SphereGeometry(0.003, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }), [0, 0.012, 0]); S.bulle.visible = false; ser.add(S.bulle);
  ser.rotation.z = Math.PI / 2; ser.position.set(-0.05, H + 0.006, 0.16); sc.add(ser); S.ser = ser; S.serRepos = ser.position.clone();
  /* SPE : cuve à vide, 3 cartouches C18 (lit blanc, bandes colorées), tubes collecteurs, manomètre */
  const spe = new THREE.Group(); spe.position.set(0.28, H, 0.05); sc.add(spe); S.spe = spe;
  spe.add(boite(0.22, 0.1, 0.1, Verre({ opacity: 0.35 }), [0, 0.05, 0], 0.006)); spe.add(boite(0.23, 0.012, 0.11, M(0x2a2c30), [0, 0.105, 0], 0.003));
  spe.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 20), M(0xe9e8e2), [0.13, 0.08, 0.02], [0, 0, Math.PI / 2]));
  S.cart = []; for (let i = 0; i < 3; i++) { const c = new THREE.Group(); c.position.set(-0.06 + i * 0.06, 0.111, 0); spe.add(c);
    c.add(mesh(new THREE.CylinderGeometry(0.0075, 0.0055, 0.065, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xf3f3ef, transparent: true, opacity: 0.55, side: THREE.DoubleSide }), [0, 0.04, 0]));
    c.add(mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 0.014, 18), M(0xf7f5ee), [0, 0.016, 0]));
    const bandes = {}; [['para', 0x378add], ['pap', 0xe24b4a], ['ei', 0x1d9e75]].forEach(([k, col], j) => { const b = mesh(new THREE.CylinderGeometry(0.0069, 0.0069, 0.0025, 18), new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.85 }), [0, 0.021 - j * 0.0035, 0]); b.visible = false; c.add(b); bandes[k] = b; });
    const liq = mesh(new THREE.CylinderGeometry(0.0068, 0.0068, 1, 18), new THREE.MeshStandardMaterial({ color: 0xdfeef8, transparent: true, opacity: 0.5, depthWrite: false }), [0, 0.03, 0]); liq.visible = false; liquefier(liq); c.add(liq);
    c.userData = { bandes, liq }; S.cart.push(c); }
  S.tubes = S.cart.map((c, i) => { const t = becher(5, { liquide: 0xdfeef8, niveau: 0 }); t.scale.setScalar(0.5); t.position.set(-0.06 + i * 0.06, 0.012, 0); spe.add(t); return t; });
  S.flSpe = {}; [['meoh', 'MeOH', 0x9fc5e8, 0.17], ['eau', 'Eau', 0xcfe2f3, 0.22], ['ech', 'Échantillon', 0xf6b26b, 0.27]].forEach(([k, n, c, x]) => { const f = flaconReactif(n, { couleur: c, h: 0.06, r: 0.014 }); f.position.set(x, H, 0.2); sc.add(f); S.flSpe[k] = f; });
  /* vanne d'injection à 6 voies (type Rheodyne) sur son support, levier LOAD / INJECT */
  const va = new THREE.Group(); va.position.set(0.5, H, 0.12); sc.add(va); S.vanne = va;
  va.add(boite(0.06, 0.09, 0.05, M(0x5b6068), [0, 0.045, 0], 0.004)); va.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 28), M(0xc9cdd2, { metalness: 0.6, roughness: 0.3 }), [0, 0.07, 0.035], [Math.PI / 2, 0, 0]));
  S.levier = new THREE.Group(); S.levier.position.set(0, 0.07, 0.047); va.add(S.levier); S.levier.add(boite(0.008, 0.05, 0.008, M(0x1d1b18), [0, 0.025, 0], 0.002)); S.levier.add(mesh(new THREE.SphereGeometry(0.008, 14, 10), M(0xc0392b), [0, 0.052, 0]));
  S.port = mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.006, 10), M(0x1d1b18), [0, 0.07, 0.048], [Math.PI / 2, 0, 0]); va.add(S.port);
  const lab = canevas(0.06, 0.016, 256, (g, W, Hh) => { g.fillStyle = '#e9e8e2'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#1d1b18'; g.font = `bold ${Hh * 0.6}px monospace`; g.fillText('LOAD', 6, Hh * 0.7); g.fillText('INJECT', W * 0.5, Hh * 0.7); }); const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.016), new THREE.MeshBasicMaterial({ map: lab.t })); lb.position.set(0, 0.035, 0.0251); va.add(lb);
  S.position = 'INJECT'; S.levier.rotation.z = -0.5;
  /* HPLC Agilent 1260 (modèle local) */
  try { const hp = (await charger('industrie/agilent_hplc1260.glb')).scene.clone(true); hp.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); const b = new THREE.Box3().setFromObject(hp), c = b.getCenter(V3(0, 0, 0)); hp.position.set(0.8 - c.x, H - b.min.y, -0.26 - c.z); sc.add(hp); S.hplc = hp; } catch (e) { console.warn('HPLC', e); }
  /* CPG Agilent 7890B (ChemLab-Assets, chargé depuis Hugging Face) */
  $('#chargement').hidden = false; $('#chargement p').textContent = 'Chargement du chromatographe (Hugging Face)…';
  try { const gc = await chargerInstrument('agilent_7890b_ssl_fid', { tween: (d, f) => R.tween(d, f), progres: (k, n) => { $('#chargement p').textContent = `Chargement du chromatographe… ${k ? Math.round(k * 100) + ' %' : (n / 1e6).toFixed(1) + ' Mo'}`; } });
    gc.groupe.position.set(-0.72, H, -0.24); sc.add(gc.groupe); gc.groupe.updateMatrixWorld(true); S.gc = gc;
    S.porteFour = [...gc.piv.values()].find((p) => /oven_door/.test(p.j.c) && p.a)?.j.n; S.septum = gc.centre('septum') || gc.centre('septum_cap') || V3(-0.75, H + 0.48, -0.3); S.start = gc.piece('start_key');
    const bb = new THREE.Box3().setFromObject(gc.groupe), cc = bb.getCenter(V3(0, 0, 0)); A.VUES.cpg = [cc.clone().add(V3(0.25, 0.3, 1.05)), cc]; A.VUES.injecteur = [S.septum.clone().add(V3(0.1, 0.3, 0.38)), S.septum.clone()];
  } catch (e) { console.warn('CPG', e); S.septum = V3(-0.75, H + 0.48, -0.3); }
  $('#chargement').hidden = true; A.regarder('ensemble'); window.__chr = S; window.__chrA = A;
}

/* ---------- chromatogramme : tracé sur l'écran 3D et dans le panneau ---------- */
function dessiner(g, W, Hh, tr) {
  g.fillStyle = '#0f1720'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#8fb3d9'; g.font = `${Hh * 0.045}px monospace`; g.fillText(tr ? tr.titre : 'Acquisition — en attente', 14, Hh * 0.07);
  if (!tr) return; const pd = 40, x0 = pd, x1 = W - 16, y0 = Hh - 34, y1 = Hh * 0.12;
  g.strokeStyle = '#3c5068'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, y0); g.lineTo(x1, y0); g.stroke();
  g.fillStyle = '#8fb3d9'; for (let t = 0; t <= tr.tmax; t += tr.tmax > 15 ? 5 : 2) { const x = x0 + (t / tr.tmax) * (x1 - x0); g.fillText(String(t), x - 6, y0 + 20); }
  g.strokeStyle = '#ffd166'; g.lineWidth = 2; g.beginPath(); const n = Math.round(500 * tr.k);
  for (let i = 0; i <= n; i++) { const t = (i / 500) * tr.tmax, s = tr.f(t); const x = x0 + (t / tr.tmax) * (x1 - x0), y = y0 - Math.min(1, s) * (y0 - y1); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  if (tr.temp) { g.fillStyle = '#ff9f43'; g.fillText(`Four ${tr.temp(tr.k * tr.tmax).toFixed(0)} °C`, W - 170, Hh * 0.07); }
}
function trace(titre, pics, tmax, temp = null, bruit = 0.006) {
  const r = Math.random; const b = Array.from({ length: 64 }, () => (r() - 0.5) * bruit);
  return { titre, pics, tmax, temp, k: 0, f: (t) => 0.02 + b[Math.floor((t / tmax) * 63)] + pics.reduce((s, p) => s + gauss(t, p.t, p.w, p.h), 0) };
}
async function acquerir(tr, duree = 9) { S.trace = tr; await R.tween(duree, (e) => { tr.k = e; S.ecran.set(); if (S.cv) panneau(S.cv, tr); }); tr.k = 1; S.ecran.set(); if (S.cv) panneau(S.cv, tr); }
function panneau(cv, tr) { const g = cv.getContext('2d'); dessiner(g, cv.width, cv.height, tr); }
function canevasPanneau(zone, tr) {
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 300; cv.className = 'chromato-cv'; zone.appendChild(cv); const lec = document.createElement('div'); lec.className = 'lecture'; zone.appendChild(lec); S.cv = cv;
  cv.onmousemove = (e) => { if (!S.trace) return; const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * cv.width; const t = ((x - 40) / (cv.width - 56)) * S.trace.tmax; if (t >= 0 && t <= S.trace.tmax) lec.textContent = `t = ${fr(t, 2)} min · signal = ${fr(S.trace.f(t), 3)}`; };
  if (tr) panneau(cv, tr); return cv;
}
const aire = (p) => p.h * p.w * 1.0645 * 1000;   /* aire d'une gaussienne (mAU·s, échelle arbitraire) */
function tableIntegration(zone, pics, noms = true) {
  const t = document.createElement('table'); t.className = 'integ'; t.innerHTML = `<tr><th>Pic</th><th>t<sub>R</sub> (min)</th><th>ω base (min)</th><th>Aire</th></tr>` + pics.map((p, i) => `<tr><td>${noms && p.n ? p.n : '#' + (i + 1)}</td><td>${fr(p.t, 2)}</td><td>${fr(p.w * 1.699, 2)}</td><td>${fr(aire(p), 0)}</td></tr>`).join(''); zone.appendChild(t); return t;
}

/* ---------- gestes communs : seringue CPG, injection, lancement ---------- */
async function seringue(T, zone, { echantillon = 'he', vol = 1 } = {}) {
  A.regarder('ensemble'); let rinces = 0;
  await new Promise((ok) => { const [b1, b2] = bt(T, zone, [{ t: 'Rincer au méthanol', f: async () => { rinces++; b1.textContent = `Rincer au méthanol (${rinces})`; await R.tween(0.4, (e) => { S.piston.position.y = 0.03 + 0.02 * Math.sin(e * Math.PI); }); } }, { t: 'Rinçage terminé', cls: 'principal', f: () => ok() }]); void b2; });
  if (rinces < 2) T.erreur('Seringue pas assez rincée', 'On rince la seringue plusieurs fois au solvant (puis à l\'échantillon) : sinon contamination croisée entre deux injections.', 2, 'rincage');
  zone.innerHTML = `<p>Maintenez le piston (dans la scène) pour prélever <b>${vol} µL</b> de la solution ; relâchez au bon volume.</p>`; const vEl = document.createElement('p'); vEl.className = 'lecture'; vEl.textContent = 'Volume : 0,0 µL'; zone.appendChild(vEl);
  A.vers(V3(-0.02, 1.2, 0.58), V3(-0.05, 0.92, 0.16)); S.liqSer.visible = true; S.bulle.visible = Math.random() < 0.65;
  let v = 0; const tick = (ms) => { v = Math.min(10, ms / 700); S.piston.position.y = 0.03 - (v / 10) * 0.045; S.liqSer.scale.y = Math.max(0.0005, (v / 10) * 0.05); S.liqSer.position.y = 0.002 + S.liqSer.scale.y / 2; vEl.textContent = `Volume : ${fr(v, 1)} µL`; };
  const hb = document.createElement('button'); hb.type = 'button'; hb.textContent = 'Maintenir pour aspirer'; zone.appendChild(hb);
  await Promise.race([A.maintenir(S.piston, tick), new Promise((ok) => { let t0 = 0, on = false; const f = () => { if (!on) return; tick(performance.now() - t0); requestAnimationFrame(f); };
    hb.onpointerdown = (e) => { try { hb.setPointerCapture(e.pointerId); } catch (_) {} t0 = performance.now(); on = true; f(); }; hb.onpointerup = hb.onpointercancel = () => { if (on) { on = false; tick(performance.now() - t0); ok(); } }; })]); hb.disabled = true; const ecart = Math.abs(v - vol) / vol; if (ecart > 0.2) T.erreur('Volume prélevé inexact', `Volume prélevé ${fr(v, 1)} µL au lieu de ${vol} µL : l'aire varie avec le volume injecté (en étalonnage externe surtout).`, 2, 'volume');
  if (S.bulle.visible) { zone.insertAdjacentHTML('beforeend', '<p>Une bulle d\'air est visible dans la seringue.</p>'); await new Promise((ok) => bt(T, zone, [{ t: 'Tapoter et chasser la bulle', cls: 'principal', f: async () => { await R.tween(0.4, (e) => { S.bulle.position.y = 0.012 + 0.03 * e; }); S.bulle.visible = false; ok(); } }, { t: 'Injecter quand même', f: () => { T.erreur('Bulle injectée', 'Une bulle d\'air fausse le volume réellement injecté (pics plus petits, répétabilité médiocre). On tapote et on la chasse avant d\'injecter.', 2, 'bulle'); S.bulleInjectee = true; ok(); } }])); }
  return v;
}
async function injecterCPG(T, zone) {
  zone.innerHTML = '<p>Glissez la seringue jusqu\'à l\'injecteur (cercle) : l\'aiguille perce le septum. Puis injectez et appuyez <b>aussitôt</b> sur Start (touche du CPG).</p>'; A.regarder('injecteur');
  const sp = S.septum, ser = S.ser; ser.rotation.set(0, 0, 0); ser.position.set(sp.x + 0.08, sp.y + 0.07, sp.z + 0.1);
  const halo = mesh(new THREE.TorusGeometry(0.012, 0.0015, 8, 30), new THREE.MeshBasicMaterial({ color: 0x2f6f5e }), [sp.x, sp.y + 0.004, sp.z], [Math.PI / 2, 0, 0]); A.scene.add(halo);
  await A.glisser(ser, sp.y + 0.07, { ok: (p) => Math.hypot(p.x - sp.x, p.z - sp.z) < 0.02 }); A.scene.remove(halo);
  ser.position.set(sp.x, sp.y + 0.07, sp.z); await R.tween(0.5, (e) => { ser.position.y = sp.y + 0.07 - 0.045 * e; });
  let t0 = 0; await new Promise((ok) => bt(T, zone, [{ t: 'Pousser le piston (injection)', cls: 'principal', f: async (b) => { b.disabled = true; await R.tween(0.25, () => {}); S.piston.position.y = 0.03; S.liqSer.visible = false; t0 = performance.now(); ok(); } }]));
  zone.insertAdjacentHTML('beforeend', '<p>Appuyez sur <b>Start</b> sur le clavier du CPG (touche dans la scène, ou ce bouton).</p>');
  await Promise.race([S.start ? A.clic({ s: S.start }) : new Promise(() => {}), new Promise((ok) => bt(T, zone, [{ t: 'Start', f: () => ok() }]))]);
  const dt = (performance.now() - t0) / 1000; if (dt > 8) T.erreur('Acquisition lancée trop tard', `Start ${fr(dt, 0)} s après l'injection : les temps de rétention sont décalés et non comparables aux références. On injecte et on démarre en même temps.`, 2, 'start');
  await R.tween(0.5, (e) => { ser.position.y = sp.y + 0.025 + 0.045 * e; }); ser.rotation.z = Math.PI / 2; ser.position.copy(S.serRepos); return dt;
}
const temp = (t) => Math.min(180, 60 + 4 * t);
async function conditionsCPG(T, zone) {
  zone.innerHTML = `<div class="param"><span>Gaz vecteur</span><select data-p="gaz"><option value="">—</option><option>Hélium 1,5 mL/min</option><option>Air comprimé</option><option>Oxygène</option></select>
  <span>Four</span><select data-p="four"><option value="">—</option><option>60 → 180 °C, 4 °C/min</option><option>250 °C isotherme</option><option>30 °C isotherme</option></select>
  <span>Injecteur</span><select data-p="inj"><option value="">—</option><option>200 °C, split 1:100</option><option>60 °C, splitless</option></select>
  <span>Détecteur FID</span><select data-p="fid"><option value="">—</option><option>220 °C (H₂ + air)</option><option>Éteint</option></select></div>`;
  const bons = { gaz: 'Hélium 1,5 mL/min', four: '60 → 180 °C, 4 °C/min', inj: '200 °C, split 1:100', fid: '220 °C (H₂ + air)' };
  const pourq = { gaz: "Le gaz vecteur doit être inerte (hélium, azote, hydrogène) : l'air ou l'oxygène oxyderaient la phase stationnaire à chaud.", four: "Programme de température du TP : 60 → 180 °C à 4 °C/min, pour séparer des monoterpènes de volatilités voisines.", inj: "L'injecteur doit vaporiser instantanément l'échantillon (200 °C), et le split 1:100 évite de surcharger la colonne capillaire.", fid: "Le FID doit être chaud (pas de condensation) et sa flamme H₂/air allumée." };
  await new Promise((ok) => bt(T, zone, [{ t: 'Valider la méthode', cls: 'principal', f: () => { let tout = true; zone.querySelectorAll('select').forEach((s) => { const k = s.dataset.p; if (!s.value) { tout = false; return; } if (s.value !== bons[k]) T.erreur(`Méthode : ${s.value}`, pourq[k], 1, 'm_' + k); }); if (tout) ok(); else T.annonce('Choisissez chaque paramètre.'); } }]));
  zone.querySelectorAll('select').forEach((s) => { s.value = bons[s.dataset.p]; s.disabled = true; });
}
async function runCPG(T, zone, pics, titre) {
  zone.innerHTML = ''; A.regarder('ecran'); canevasPanneau(zone, null);
  const ouvre = S.porteFour && S.gc ? A.clic({ p: S.gc.piece('oven_door') || S.gc.groupe }) : new Promise(() => {}); let pendant = true;
  ouvre.then(async () => { if (!pendant) return; T.erreur('Porte du four ouverte pendant l\'analyse', 'Ouvrir le four en cours de programme casse la rampe de température : temps de rétention faux, colonne exposée. On attend la fin du run.', 2, 'four'); await S.gc.ouvrir(S.porteFour, 0.6, 0.6); await S.gc.animer(S.porteFour, 0, 0.6); });
  const tr = trace(titre, pics, 25, temp); await acquerir(tr, 9); pendant = false; return tr;
}

/* ---------- missions ---------- */
async function demarrer(m, T) {
  const r = T.E.r; S.trace = null; S.ecran && S.ecran.set(); S.bulleInjectee = false;
  if (m.id === 'cpg_qual') {
    const esp = ['pip', 'spa', 'pul'][Math.floor(r() * 3)], D = CPG[esp]; T.E.q.esp = esp;
    const pics = D.pics.map(([t, h, w, n]) => ({ t: t + (r() - 0.5) * 0.12, h, w, n }));
    await T.etapes([
      { titre: 'Méthode CPG', sous: 'conditions opératoires du TP', vue: 'cpg', faire: async (z, fin) => { await conditionsCPG(T, z); fin('Méthode chargée.'); } },
      { titre: 'Préparer la seringue', sous: 'rinçage, 1 µL, pas de bulle', faire: async (z, fin) => { const v = await seringue(T, z, { vol: 1 }); fin(`${fr(v, 1)} µL prélevés.`); } },
      { titre: 'Injecter et lancer', sous: 'septum, Start', vue: 'injecteur', faire: async (z, fin) => { await injecterCPG(T, z); fin('Injection faite.'); } },
      { titre: 'Acquisition', sous: 'programme de température', vue: 'ecran', faire: async (z, fin) => { const tr = await runCPG(T, z, pics.map((p) => ({ ...p, n: '' })), 'HE inconnue — CPG-FID, Carbowax'); tableIntegration(z, tr.pics, false); fin(); } },
      { titre: 'Identifier l\'espèce', sous: 'composé majoritaire et son tR', faire: async (z, fin) => { z.insertAdjacentHTML('beforeend', '<p>Références sur Carbowax : menthol 18,8 min · pulégone 19,5 min · carvone 21,5 min.</p>');
        const rep = await new Promise((ok) => bt(T, z, Object.entries(CPG).map(([k, d]) => ({ t: `<i>${d.nom}</i> (${d.maj})`, f: () => ok(k) }))));
        if (rep !== esp) T.erreur(`Espèce : ${CPG[rep].nom}`, `Le pic majoritaire sort à ${fr(pics.reduce((a, p) => (p.h > a.h ? p : a)).t, 1)} min : c'est le ${D.maj.toLowerCase()}, donc ${D.nom}.`, 6, 'esp');
        T.E.q.resultat = `Huile essentielle : <i>${D.nom}</i> (majoritaire : ${D.maj}).`; fin(rep === esp ? `Exact : <i>${D.nom}</i>.` : `C'était <i>${D.nom}</i>.`); } },
    ]);
  }
  if (m.id === 'cpg_quant') {
    const CT = [0.2, 0.4, 0.6, 0.8], kM = 1.32, aEI = 0.6, Cinc = 0.38 + r() * 0.14;   /* g/L de menthol dans la solution injectée */
    const run = (C, vol) => { const f = vol * (0.92 + r() * 0.16); return [{ t: T_CAMPHRE, h: aEI * f, w: 0.42, n: 'Camphre (EI)' }, { t: 18.8, h: kM * C * f, w: 0.52, n: 'Menthol' }, { t: 14.4, h: 0.12 * f, w: 0.38, n: 'Acétate de menthyle' }]; };
    const pts = [];
    await T.etapes([
      { titre: 'Méthode CPG', vue: 'cpg', faire: async (z, fin) => { await conditionsCPG(T, z); fin(); } },
      { titre: 'Premier point de gamme (tube 1)', sous: '50 µL étalon + 150 µL camphre, MeOH qsp 1 mL', faire: async (z, fin) => { const v = await seringue(T, z, { vol: 1 }); await injecterCPG(T, z); const tr = await runCPG(T, z, run(CT[0], v), 'Gamme — tube 1 (0,2 g/L)'); tableIntegration(z, tr.pics); pts.push([CT[0], aire(tr.pics[1]) / aire(tr.pics[0])]); fin(); } },
      { titre: 'Tubes 2 à 4', sous: 'mêmes conditions (injections répétées)', faire: async (z, fin) => { for (let i = 1; i < 4; i++) { z.innerHTML = `<p>Tube ${i + 1} (${fr(CT[i], 1)} g/L)…</p>`; const tr = trace(`Gamme — tube ${i + 1}`, run(CT[i], 1), 25, temp); await acquerir(tr, 3); pts.push([CT[i], aire(tr.pics[1]) / aire(tr.pics[0])]); }
        const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0), sxx = pts.reduce((s, p) => s + p[0] ** 2, 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0);
        const a = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - a * sx) / n; T.E.q.a = a; T.E.q.b = b;
        z.innerHTML = '<table class="integ"><tr><th>Tube</th><th>[menthol] g/L</th><th>A<sub>m</sub>/A<sub>EI</sub></th></tr>' + pts.map((p, i) => `<tr><td>${i + 1}</td><td>${fr(p[0], 2)}</td><td>${fr(p[1], 4)}</td></tr>`).join('') + `</table><p>Droite : A<sub>m</sub>/A<sub>EI</sub> = ${fr(a, 4)} · C + ${fr(b, 4)}</p><p class="petit">Le volume injecté a varié d'une injection à l'autre (aires brutes dispersées), mais le rapport à l'étalon interne reste aligné : c'est tout l'intérêt de l'étalon interne.</p>`; fin(); } },
      { titre: 'Essai : HE diluée au 1/1 000 + camphre', faire: async (z, fin) => { const v = await seringue(T, z, { vol: 1 }); await injecterCPG(T, z); const tr = await runCPG(T, z, run(Cinc, v), 'Essai — HE M. piperita 1/1 000'); tableIntegration(z, tr.pics); T.E.q.ratio = aire(tr.pics[1]) / aire(tr.pics[0]); z.insertAdjacentHTML('beforeend', `<p>Rapport A<sub>m</sub>/A<sub>EI</sub> = <b>${fr(T.E.q.ratio, 4)}</b></p>`); fin(); } },
      { titre: 'Calculs', sous: 'solution injectée → HE brute → feuilles', faire: async (z, fin) => { const C = (T.E.q.ratio - T.E.q.b) / T.E.q.a;
        const c1 = await T.saisie(z, '[menthol] dans la solution injectée', 'g/L'); if (Math.abs(c1 - C) / C > 0.04) T.erreur('Concentration injectée fausse', `C = (rapport − b)/a = ${fr(C, 3)} g/L.`, 3, 'c1');
        const c2 = await T.saisie(z, '[menthol] dans l\'HE brute', 'g/L'); if (Math.abs(c2 - C * 1000) / (C * 1000) > 0.04) T.erreur('Facteur de dilution oublié', `HE brute = ${fr(C, 3)} × 1 000 = ${fr(C * 1000, 0)} g/L.`, 3, 'c2');
        const m3 = await T.saisie(z, 'Menthol extrait de 20 g de feuilles', 'mg'); const att = C * 1000 * 0.150; if (Math.abs(m3 - att) / att > 0.05) T.erreur('Masse dans les feuilles fausse', `m = ${fr(C * 1000, 0)} g/L × 0,150 mL = ${fr(att, 1)} mg (soit ${fr(att / 20, 2)} mg/g de feuilles).`, 3, 'm3');
        T.E.q.resultat = `Menthol : ${fr(C * 1000, 0)} g/L dans l'HE, ${fr(att, 1)} mg pour 20 g de feuilles.`; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'hplc_para') {
    const pur = 0.965 + r() * 0.035, Cinc = 300 * pur * 2 / 5;   /* mg/L dans le tube de dosage (2 mL de solution sur 5 mL) */
    const kP = 0.0105, kE = 0.0098, pics = (Cp, pap, f) => [{ t: 3.2, h: 0.5 * pap, w: 0.27, n: 'para-Aminophénol' }, { t: 7.5, h: kP * Cp * f, w: 0.4, n: 'Paracétamol' }, { t: 11.8, h: kE * 72 * f, w: 0.47, n: 'Étalon interne' }];
    const etat = { cond: [], depot: false, lave: false, elue: false, sec: false };
    await T.etapes([
      { titre: 'SPE — conditionner la cartouche', sous: 'solvants dans l\'ordre', vue: 'spe', faire: async (z, fin) => { z.innerHTML = '<p>Cliquez les flacons dans l\'ordre de conditionnement de la cartouche C18 (2 mL chacun), puis « Conditionnement fait ».</p>';
        const c = S.cart[0], go = async (k) => { c.userData.liq.visible = true; c.userData.liq.material.color.set(k === 'meoh' ? 0xcfe3f4 : 0xe8f2f8); c.userData.liq.scale.y = 0.03; await R.tween(1.2, (e) => { c.userData.liq.scale.y = 0.03 * (1 - e) + 0.0001; S.tubes[0].userData.set(0.1 + 0.1 * etat.cond.length * e); }); c.userData.liq.visible = false; };
        let fini = false, file = Promise.resolve(); const boucle = async () => { while (!fini) { const { cle } = await A.clic({ meoh: S.flSpe.meoh, eau: S.flSpe.eau }); if (!fini) { etat.cond.push(cle); file = file.then(() => go(cle)); } } }; boucle();
        await new Promise((ok) => bt(T, z, [{ t: 'Conditionnement fait', cls: 'principal', f: () => { fini = true; ok(); } }])); await file;
        if (etat.cond.join() !== 'meoh,eau') T.erreur('Conditionnement incorrect', 'C18 : d\'abord le méthanol (solvate les chaînes greffées), puis l\'eau (milieu proche de l\'échantillon aqueux). Sinon rétention médiocre.', 3, 'cond');
        fin(`Ordre : ${etat.cond.map((k) => (k === 'meoh' ? 'méthanol' : 'eau')).join(' → ') || '—'}`); } },
      { titre: 'SPE — dépôt de l\'échantillon', sous: '1 mL, sans laisser sécher', faire: async (z, fin) => { const t0 = performance.now(); z.innerHTML = '<p>Cliquez le flacon « Échantillon » pour déposer 1 mL sur la cartouche.</p>'; await A.clic({ e: S.flSpe.ech });
        if (performance.now() - t0 > 30000) T.erreur('Cartouche laissée sécher', 'Entre conditionnement et dépôt, le lit ne doit pas sécher : les chaînes C18 se « couchent » et la rétention chute.', 2, 'sec');
        const c = S.cart[0]; Object.values(c.userData.bandes).forEach((b) => (b.visible = true)); await R.tween(1, (e) => { Object.values(c.userData.bandes).forEach((b, j) => { b.position.y = 0.036 - (0.015 + j * 0.0035) * e; }); }); fin('Échantillon retenu en tête de cartouche.'); } },
      { titre: 'SPE — lavage puis élution', sous: 'que part, que reste ?', faire: async (z, fin) => { z.innerHTML = '<p>Choisissez le solvant de <b>lavage</b> :</p>'; const c = S.cart[0], B = c.userData.bandes;
        const lav = await new Promise((ok) => bt(T, z, [{ t: 'Eau (2 mL)', f: () => ok('eau') }, { t: 'Méthanol (2 mL)', f: () => ok('meoh') }]));
        if (lav === 'meoh') { T.erreur('Lavage au méthanol', 'Le méthanol élue tout (paracétamol compris) dès le lavage : on lave à l\'eau, qui n\'entraîne que le para-aminophénol très polaire (logP ≈ 0).', 4, 'lav'); await R.tween(1, (e) => { Object.values(B).forEach((b) => (b.position.y -= 0.0004 * e)); }); Object.values(B).forEach((b) => (b.visible = false)); etat.perdu = true; }
        else { await R.tween(1.2, (e) => { B.pap.position.y = 0.0185 - 0.02 * e; B.pap.material.opacity = 0.85 * (1 - e); }); B.pap.visible = false; etat.lave = true; }
        z.insertAdjacentHTML('beforeend', '<p>Changez le tube collecteur, puis choisissez le solvant d\'<b>élution</b> :</p>'); const el = await new Promise((ok) => bt(T, z, [{ t: 'Méthanol (2 mL)', f: () => ok('meoh') }, { t: 'Eau (2 mL)', f: () => ok('eau') }]));
        if (el === 'eau' && !etat.perdu) { T.erreur('Élution à l\'eau', 'L\'eau n\'élue pas le paracétamol retenu sur C18 : il faut un solvant moins polaire (méthanol).', 4, 'elu'); etat.rien = true; }
        else if (!etat.perdu) { await R.tween(1.2, (e) => { B.para.position.y -= 0.0003; B.ei.position.y -= 0.0003; B.para.material.opacity = B.ei.material.opacity = 0.85 * (1 - e); }); B.para.visible = B.ei.visible = false; S.tubes[1].userData.set(0.5); }
        fin(etat.perdu ? 'Analytes perdus au lavage.' : etat.rien ? 'Rien n\'a été élué.' : 'Éluat recueilli (paracétamol + étalon interne).'); } },
      { titre: 'Injection à la vanne', sous: 'boucle 20 µL : LOAD puis INJECT', vue: 'vanne', faire: async (z, fin) => { z.innerHTML = '<p>Éluat dilué au ¼ dans la phase mobile. Mettez la vanne en position <b>LOAD</b> (cliquez la vanne pour basculer le levier), remplissez la boucle, puis basculez en <b>INJECT</b>.</p>';
        const lev = async (pos) => { S.position = pos; await R.tween(0.4, (e) => { S.levier.rotation.z = pos === 'LOAD' ? -0.5 + e : 0.5 - e; }); };
        let rempli = 0; const zz = document.createElement('div'); z.appendChild(zz);
        const fini = new Promise((ok) => { const B = bt(T, zz, [{ t: 'Remplir la boucle (seringue 100 µL)', f: () => { if (S.position !== 'LOAD') { T.erreur('Remplissage en position INJECT', 'En INJECT, la boucle est dans le flux de phase mobile : l\'échantillon part à la poubelle (ou crée une surpression). On remplit en LOAD.', 2, 'inj'); return; } rempli += 100; B[0].textContent = `Remplir la boucle (${rempli} µL poussés)`; } }, { t: 'C\'est injecté', cls: 'principal', f: () => ok() }]); });
        (async () => { for (;;) { await A.clic({ l: S.vanne }); await lev(S.position === 'LOAD' ? 'INJECT' : 'LOAD'); } })();
        await fini; if (S.position !== 'INJECT' || !rempli) T.erreur('Injection non faite', 'Après remplissage en LOAD, il faut basculer en INJECT pour envoyer la boucle vers la colonne.', 3, 'pasinj');
        if (rempli && rempli < 60) T.erreur('Boucle mal remplie', 'On pousse au moins 3 fois le volume de la boucle (≥ 60 µL pour 20 µL) pour la rincer et la remplir complètement.', 2, 'boucle');
        fin(`Boucle remplie (${rempli} µL), vanne en ${S.position}.`); } },
      { titre: 'Chromatogramme et gamme', sous: 'C18, MeOH/eau, UV 275 nm', vue: 'ecran', faire: async (z, fin) => { z.innerHTML = ''; canevasPanneau(z, null);
        const pap = etat.lave ? 0.04 : 1, f = etat.perdu || etat.rien ? 0.05 : 1; const tr = trace('Dosage — paracétamol (C18, UV 275 nm)', pics(Cinc, pap, f), 18, null); await acquerir(tr, 6); tableIntegration(z, tr.pics);
        if (!etat.lave) z.insertAdjacentHTML('beforeend', '<p class="petit">Gros pic de para-aminophénol à 3,2 min : il n\'a pas été éliminé par la SPE.</p>');
        const CT = [30, 60, 90, 120], pts = CT.map((c) => [c, (kP * c) / (kE * 72)]); T.E.q.a = kP / (kE * 72); T.E.q.ratio = aire(tr.pics[1]) / aire(tr.pics[2]);
        z.insertAdjacentHTML('beforeend', '<table class="integ"><tr><th>Tube</th><th>[para] mg/L</th><th>A<sub>p</sub>/A<sub>EI</sub></th></tr>' + pts.map((p, i) => `<tr><td>E${i + 1}</td><td>${p[0]}</td><td>${fr(p[1], 4)}</td></tr>`).join('') + `</table><p>Droite : A<sub>p</sub>/A<sub>EI</sub> = ${fr(T.E.q.a, 5)} · C &nbsp;·&nbsp; essai : rapport = <b>${fr(T.E.q.ratio, 4)}</b></p>`); fin(); } },
      { titre: 'Pureté', sous: 'tube de dosage → solution mère', faire: async (z, fin) => { const C = T.E.q.ratio / T.E.q.a;
        const c1 = await T.saisie(z, '[paracétamol] dans le tube de dosage', 'mg/L'); if (Math.abs(c1 - C) / C > 0.04) T.erreur('Concentration du tube fausse', `C = rapport / pente = ${fr(C, 1)} mg/L.`, 3, 'c1');
        const p = await T.saisie(z, 'Pureté du paracétamol', '%'); const att = (C * 5 / 2) / 300 * 100; if (Math.abs(p - att) > 1.5) T.erreur('Pureté fausse', `Solution mère = ${fr(C, 1)} × 5/2 = ${fr(C * 2.5, 1)} mg/L ; pureté = ${fr(C * 2.5, 1)} / 300 = ${fr(att, 1)} %.`, 3, 'pur');
        T.E.q.resultat = `Pureté du paracétamol : ${fr(att, 1)} %.`; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'hilic') {
    const pics = [{ t: 0.42, h: 0.18, w: 0.05, n: 't₀ (solvant)' }, { t: 1.35 + r() * 0.1, h: 0.55, w: 0.11, n: 'Glucofranguloside' }, { t: 2.05 + r() * 0.12, h: 0.7, w: 0.13, n: 'Franguloside' }, { t: 2.9 + r() * 0.15, h: 0.62, w: 0.15, n: 'Émodol' }];
    const [p0, , p2, p3] = pics, wb = (p) => p.w * 1.699;
    await T.etapes([
      { titre: 'Injection de l\'extrait', sous: 'HILIC, ACN/eau 98/2, UV 420 nm', vue: 'vanne', faire: async (z, fin) => { z.innerHTML = '<p>Vanne en LOAD (levier), remplissez, puis INJECT.</p>'; const lev = async (pos) => { S.position = pos; await R.tween(0.4, (e) => { S.levier.rotation.z = pos === 'LOAD' ? -0.5 + e : 0.5 - e; }); };
        await A.clic({ l: S.vanne }); await lev('LOAD'); await new Promise((ok) => bt(T, z, [{ t: 'Remplir la boucle (100 µL)', cls: 'principal', f: () => ok() }])); await A.clic({ l: S.vanne }); await lev('INJECT'); fin('Injecté.'); } },
      { titre: 'Chromatogramme', vue: 'ecran', faire: async (z, fin) => { z.innerHTML = ''; canevasPanneau(z, null); const tr = trace('Bourdaine — HILIC, UV 420 nm', pics, 4, null); await acquerir(tr, 5); tableIntegration(z, tr.pics); fin(); } },
      { titre: 'Paramètres sur le 3e pic (émodol)', sous: 'L = 5 cm, dp = 2,6 µm', faire: async (z, fin) => {
        const k3 = (p3.t - p0.t) / p0.t, k2 = (p2.t - p0.t) / p0.t, al = k3 / k2, Rs = 2 * (p3.t - p2.t) / (wb(p2) + wb(p3)), N = 16 * (p3.t / wb(p3)) ** 2, HEPT = 50 / N, h = HEPT / 0.0026;
        const chk = async (lab, u, val, tol, cle, expl) => { const x = await T.saisie(z, lab, u); if (Math.abs(x - val) / Math.abs(val) > tol) T.erreur(`${lab} faux`, `${expl} = ${fr(val, 3)}.`, 2, cle); };
        await chk("k'₃", '', k3, 0.04, 'k3', `k'₃ = (${fr(p3.t, 2)} − ${fr(p0.t, 2)}) / ${fr(p0.t, 2)}`);
        await chk('α = k\'₃/k\'₂', '', al, 0.04, 'al', `k'₂ = ${fr(k2, 3)}, α = ${fr(k3, 3)}/${fr(k2, 3)}`);
        await chk('Rs (pics 2-3)', '', Rs, 0.06, 'rs', `Rs = 2(${fr(p3.t, 2)} − ${fr(p2.t, 2)}) / (${fr(wb(p2), 2)} + ${fr(wb(p3), 2)})`);
        await chk('N (3e pic)', 'plateaux', N, 0.06, 'n', `N = 16 (${fr(p3.t, 2)} / ${fr(wb(p3), 2)})²`);
        await chk('HEPT', 'mm', HEPT, 0.08, 'hept', `HEPT = 50 mm / ${fr(N, 0)}`);
        await chk('h réduite', '', h, 0.08, 'h', `h = HEPT / dp = ${fr(HEPT, 4)} mm / 0,0026 mm`);
        T.E.q.resultat = `k'₃ = ${fr(k3, 2)} · α = ${fr(al, 2)} · Rs = ${fr(Rs, 2)} · N = ${fr(N, 0)} · HEPT = ${fr(HEPT * 1000, 1)} µm · h = ${fr(h, 1)}`; fin(T.E.q.resultat); } },
    ]);
  }
}

const T = creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => A && A.regarder(k), demarrer });
scene();
