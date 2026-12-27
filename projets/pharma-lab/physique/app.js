/* TP et ED de physique (UE2 DFGSP3) en 3D : lecture du vernier, cryoscopie (surfusion, plateau, constante Kc), tension superficielle
   (tubes capillaires associés, lame de Wilhelmy, anneau de du Noüy), viscosimétrie (rhéogramme, η(θ)), osmose et tonicité, loi de Laplace
   et étalement. Les valeurs reprennent les données des fiches de TP/TD de l'enseignant ; les mesures sont simulées avec un petit bruit. */
import { creerRendu } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, boite, becher, canevas, Verre } from '../commun/outils3d.js';
import { liquefier } from '../commun/liquide.js';
import { page, creerTP, $, fr } from '../commun/tp.js';

const VUES = { ensemble: ['Paillasse', 'physique pharmaceutique'], vernier: ['Pied à coulisse', 'vernier au 1/10, 1/20, 1/50'], cryo: ['Cryoscopie', 'mélange réfrigérant, tube, thermomètre'], tension: ['Tensiomètre', 'lame, anneau'], capillaires: ['Capillaires', 'tubes associés, cathétomètre'], visco: ['Viscosimètre', 'rotatif, bain thermostaté'], osmose: ['Osmose', 'cuve à membrane, hématies'], laplace: ['Laplace', 'bulles reliées, étalement'] };
page({ pastille: 'PHY', couleur: '#7a4fb3', titre: 'Physique — TP et ED en 3D', sous: 'Vernier, cryoscopie, tension superficielle, viscosité, osmose, Laplace · DFGSP3 UE2', vues: VUES });
const SOURCES = ['TP et ED de physique DFGSP3, UE2 Ingénierie du médicament, Université Paris Cité (fiches de l\'enseignant : vernier, cryoscopie, tension superficielle, viscosimétrie, osmose)',
  'Ph. Eur. 2.2.35 (osmolalité), 2.2.10 (viscosité, viscosimètres rotatifs)', 'Correction de l\'anneau : Zuidema et Waters (1941), facteur de Harkins-Jordan', 'Mesures de ce TP : simulées (pédagogiques)'];
const MISSIONS = [
  { id: 'vernier', icone: '📏', titre: 'Lire un vernier (1/10, 1/20, 1/50)', court: '6 lectures au pied à coulisse', resume: 'Lisez le pied à coulisse à vernier, de plus en plus fin. Tolérance : un demi-pas de précision.', rappel: '<p>A = règle fixe juste avant le zéro du vernier ; B = n° du trait du vernier aligné × précision (0,01 / 0,005 / 0,002 cm) ; lecture = A + B.</p>' },
  { id: 'cryo', icone: '❄', titre: 'Cryoscopie — constante Kc de l\'eau', court: 'surfusion, plateau, régression Δθ = f(C)', resume: "Déterminez la constante cryoscopique de l'eau avec des solutions d'urée (10 à 40 g/kg). On lit θ sur les premières valeurs stables du plateau, après la surfusion.", rappel: '<p>Δθ = θ − θ₀ = −Kc·i·C/M ; urée : i = 1, M = 60,055 g/mol ; NaCl : i = 2, M = 58,443. Kc théorique = R·Tf²/lf = 1,862 K·kg·mol⁻¹. Mélange réfrigérant : glace + NaCl (≈ −15 °C).</p>' },
  { id: 'tension', icone: '💧', titre: 'Tension superficielle — trois méthodes', court: 'capillaires associés, lame de Wilhelmy, anneau', resume: 'Mesurez la tension superficielle d\'un liquide par les tubes capillaires associés (Δh au vernier), la lame de Wilhelmy et l\'anneau de du Noüy (avec correction).', rappel: '<p>Capillaires : γ = Δh·ρ·g / [2(1/r₂ − 1/r₁)]. Lame : γ = F/(2ℓ), ℓ = 40,2 mm. Anneau : γ = γ<sub>lue</sub> × F<sub>cor</sub> ; l\'anneau se flambe avant chaque mesure (traces grasses).</p>' },
  { id: 'visco', icone: '🌀', titre: 'Viscosimétrie — rhéogramme et η(θ)', court: 'vitesses, τ = f(D), type de fluide, loi exponentielle', resume: 'Mesurez τ à plusieurs gradients de vitesse au viscosimètre rotatif, identifiez le comportement de l\'échantillon, puis étudiez η(θ) du glycérol au bain thermostaté.', rappel: '<p>Newtonien : τ = η·D. Bingham : τ = τ₀ + η·D. Pseudoplastique : η apparente ↓ quand D ↑. η = η₀·e<sup>−Kθ</sup> ⟹ ln η = ln η₀ − K·θ.</p>' },
  { id: 'osmose', icone: '🩸', titre: 'Osmose et tonicité (ED)', court: 'cuve hémiperméable, hématies, isotonisation', resume: 'Cuve à membrane hémiperméable (glucose | Na₂SO₄), comportement des hématies selon la tonicité, masse de NaCl pour rendre une solution isotonique.', rappel: '<p>π = ω·R·T ; Na₂SO₄ : 3 particules ; glucose : 1. Isotonie au plasma : Δθ = −0,52 °C (Ω ≈ 0,280 osmol/kg). NaCl : i = 2, M = 58,5 g/mol.</p>' },
  { id: 'laplace', icone: '🫧', titre: 'Laplace, émulsion et étalement (ED)', court: 'bulles reliées, fractionnement, coefficient S', resume: 'Deux bulles de savon reliées, fractionnement d\'une gouttelette d\'huile, étalement d\'une goutte d\'huile sur l\'eau.', rappel: '<p>Bulle de savon : ΔP = 4γ/r (2 interfaces) ; goutte : ΔP = 2γ/r. N = (r₁/r₂)³ ; W = γ·ΔS. S = γ<sub>eau</sub> − γ<sub>huile</sub> − γ<sub>huile/eau</sub> : S > 0, étalement.</p>' },
];

/* ---------- scène ---------- */
const R = creerRendu($('#scene')); let A, S = {};
const ecranTxt = (w, h, fond = '#c7d8b9', coul = '#1b2a17') => { let txt = ''; const c = canevas(w, h, 360, (g, W, Hh) => { g.fillStyle = fond; g.fillRect(0, 0, W, Hh); g.fillStyle = coul; g.font = `600 ${Hh * 0.5}px "IBM Plex Mono", monospace`; g.textAlign = 'right'; g.fillText(txt, W - 8, Hh * 0.68); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: c.t, toneMapped: false })); m.userData.ecrire = (t) => { txt = t; c.set(); }; return m; };

/* pied à coulisse à vernier : règle fixe (mm) et coulisseau à n divisions sur (n−1) mm */
function piedACoulisse() {
  const g = new THREE.Group(), inox = M(0xc9cdd2, { metalness: 0.6, roughness: 0.3 }), L = 0.2;
  const regle = canevas(L, 0.012, 4096, (c, W, Hh) => { c.fillStyle = '#d9dde1'; c.fillRect(0, 0, W, Hh); c.fillStyle = '#111'; for (let mm = 0; mm <= 180; mm++) { const x = 20 + (mm / 1000) * (W / L); const h = mm % 10 === 0 ? Hh * 0.55 : mm % 5 === 0 ? Hh * 0.4 : Hh * 0.28; c.fillRect(x - 1, Hh - h, 2, h); if (mm % 10 === 0) { c.font = `${Hh * 0.32}px sans-serif`; c.textAlign = 'center'; c.fillText(String(mm / 10), x, Hh * 0.33); } } });
  g.add(boite(L + 0.02, 0.004, 0.018, inox, [L / 2 - 0.01, 0.002, 0], 0.001)); const pr = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.012), new THREE.MeshStandardMaterial({ map: regle.t, roughness: 0.5 })); pr.rotation.x = -Math.PI / 2; pr.position.set(L / 2 - 20 / (4096 / L), 0.0042, -0.002); g.add(pr);
  g.add(boite(0.006, 0.004, 0.05, inox, [-0.003, 0.002, 0.03], 0.001));   /* bec fixe */
  const cou = new THREE.Group(); g.add(cou); cou.add(boite(0.05, 0.005, 0.022, inox, [0.025, 0.0045, 0.002], 0.001)); cou.add(boite(0.006, 0.004, 0.05, inox, [0.003, 0.002, 0.03], 0.001));
  let vern = null; const tex = canevas(0.045, 0.008, 2048, (c, W, Hh) => { c.fillStyle = '#e4e7ea'; c.fillRect(0, 0, W, Hh); if (!vern) return; const n = vern; const lg = (n - 1) / 1000; c.fillStyle = '#111';
    for (let i = 0; i <= n; i++) { const x = 8 + (i * lg / n) * (W / 0.045); const h = i % (n === 10 ? 5 : n === 20 ? 5 : 10) === 0 ? Hh * 0.62 : Hh * 0.38; c.fillRect(x - 1, 0, 2, h); if (i % (n === 50 ? 10 : n === 20 ? 4 : 2) === 0) { c.font = `${Hh * 0.3}px sans-serif`; c.textAlign = 'center'; c.fillText(String(n === 20 ? i * 5 / 10 : n === 50 ? i / 5 : i), x, Hh * 0.95); } } });
  const pv = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.008), new THREE.MeshStandardMaterial({ map: tex.t, roughness: 0.5 })); pv.rotation.x = -Math.PI / 2; pv.position.set(0.0225 - 8 / (2048 / 0.045), 0.0071, 0.0105); cou.add(pv);
  g.userData = { regler: (cm, n) => { vern = n; tex.set(); cou.position.x = cm / 100; }, cou };
  return g;
}

async function scene() {
  A = await atelier(R, { vues: {
    ensemble: [V3(0, 2.0, 2.15), V3(0.02, 1.0, -0.15)], vernier: [V3(-0.75, 1.08, 0.2), V3(-0.75, 0.905, 0.08)], cryo: [V3(-0.38, 1.25, 0.55), V3(-0.4, 1.02, -0.1)], tension: [V3(0.05, 1.3, 0.6), V3(0.02, 1.1, -0.15)], capillaires: [V3(-0.15, 1.12, 0.35), V3(-0.17, 1.0, 0.02)],
    visco: [V3(0.52, 1.3, 0.62), V3(0.48, 1.1, -0.12)], osmose: [V3(0.88, 1.2, 0.6), V3(0.88, 1.02, -0.05)], laplace: [V3(0.66, 1.2, 0.62), V3(0.64, 1.02, 0.18)] } });
  const { scene: sc, H } = A;
  /* pied à coulisse */
  S.pied = piedACoulisse(); S.pied.position.set(-0.83, H, 0.08); sc.add(S.pied); S.pied.userData.regler(2.32, 10);
  /* cryoscopie : cristallisoir (mélange réfrigérant), tube à essai, sonde, agitateur, thermomètre numérique au 1/100 °C */
  const cr = new THREE.Group(); cr.position.set(-0.42, H, -0.08); sc.add(cr); S.cr = cr;
  cr.add(mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.09, 36, 1, true), Verre({ opacity: 0.3 }), [0, 0.045, 0]));
  S.glace = new THREE.Group(); cr.add(S.glace); for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, r = 0.03 + Math.random() * 0.05; S.glace.add(mesh(new THREE.BoxGeometry(0.018, 0.016, 0.018), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0.15, transmission: 0.3, transparent: true, opacity: 0.85 }), [Math.cos(a) * r, 0.01 + Math.random() * 0.06, Math.sin(a) * r], [Math.random(), Math.random(), 0])); } S.glace.visible = false;
  S.sel = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.004, 30), M(0xffffff, { roughness: 0.95 }), [0, 0.07, 0]); S.sel.visible = false; cr.add(S.sel);
  S.tube = new THREE.Group(); S.tube.position.set(0, 0.03, 0); cr.add(S.tube); S.tube.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 20, 1, true), Verre({ opacity: 0.4 }), [0, 0.075, 0]));
  S.liqTube = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0xdff0fb, transparent: true, opacity: 0.6 }), [0, 0.03, 0]); liquefier(S.liqTube); S.tube.add(S.liqTube);
  S.sonde = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.2, 10), M(0xc9cdd2, { metalness: 0.7 }), [0.004, 0.12, 0]); S.tube.add(S.sonde);
  S.agit = mesh(new THREE.TorusGeometry(0.008, 0.0012, 6, 20), M(0xc9cdd2, { metalness: 0.7 }), [-0.003, 0.04, 0], [Math.PI / 2, 0, 0]); S.tube.add(S.agit); S.tube.add(mesh(new THREE.CylinderGeometry(0.001, 0.001, 0.16, 6), M(0xc9cdd2, { metalness: 0.7 }), [-0.003, 0.12, 0]));
  const th = boite(0.09, 0.05, 0.03, M(0x2a2c30), [0.16, 0.025, 0.04], 0.004); cr.add(th); S.thermo = ecranTxt(0.07, 0.022); S.thermo.position.set(0.16, 0.035, 0.0555); cr.add(S.thermo); S.thermo.userData.ecrire('--.-- °C');
  S.sachetSel = boite(0.05, 0.07, 0.03, M(0x3d7fc7), [-0.16, 0.035, 0.08], 0.004); cr.add(S.sachetSel); S.bacGlace = boite(0.08, 0.05, 0.06, M(0xdbe8f2), [-0.17, 0.025, -0.04], 0.006); cr.add(S.bacGlace);
  /* tensiomètre (type K6) : socle, colonne, cadran à aiguille, fléau de torsion, crochet, plateau élévateur à vis, cristallisoir */
  const tn = new THREE.Group(); tn.position.set(0.02, H, -0.16); sc.add(tn); S.tn = tn; const gris = M(0x5b6068), creme = M(0xe9e6dc, { roughness: 0.5 });
  tn.add(boite(0.24, 0.03, 0.2, gris, [0, 0.015, 0], 0.006)); tn.add(boite(0.03, 0.32, 0.03, creme, [-0.08, 0.19, -0.06], 0.006)); tn.add(boite(0.13, 0.13, 0.05, creme, [-0.04, 0.29, -0.06], 0.01));
  const cad = canevas(0.1, 0.1, 512, (g, W, Hh) => { g.fillStyle = '#fbfaf4'; g.beginPath(); g.arc(W / 2, Hh / 2, W * 0.47, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#222'; for (let i = 0; i <= 90; i += 2) { const a = -Math.PI * 0.75 + (i / 90) * Math.PI * 1.5; const r1 = W * 0.43, r2 = i % 10 ? W * 0.4 : W * 0.36; g.lineWidth = i % 10 ? 1 : 2; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r1, Hh / 2 + Math.sin(a) * r1); g.lineTo(W / 2 + Math.cos(a) * r2, Hh / 2 + Math.sin(a) * r2); g.stroke(); if (i % 10 === 0) { g.fillStyle = '#222'; g.font = `${W * 0.06}px sans-serif`; g.textAlign = 'center'; g.fillText(String(i), W / 2 + Math.cos(a) * W * 0.3, Hh / 2 + Math.sin(a) * W * 0.3 + 6); } } g.fillText('mN/m', W / 2, Hh * 0.72); });
  const cd = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: cad.t })); cd.position.set(-0.04, 0.29, -0.034); tn.add(cd);
  S.aiguille = new THREE.Group(); S.aiguille.position.set(-0.04, 0.29, -0.032); tn.add(S.aiguille); S.aiguille.add(boite(0.002, 0.042, 0.001, M(0xc0392b), [0, 0.021, 0], 0.0005)); S.aiguille.rotation.z = Math.PI * 0.75;
  tn.add(boite(0.14, 0.006, 0.006, M(0xc9cdd2, { metalness: 0.6 }), [0.05, 0.33, -0.04], 0.002));   /* fléau */
  S.crochet = new THREE.Group(); S.crochet.position.set(0.11, 0.33, -0.04); tn.add(S.crochet); S.crochet.add(mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.1, 6), M(0xc9cdd2, { metalness: 0.7 }), [0, -0.05, 0]));
  S.anneau = mesh(new THREE.TorusGeometry(0.0095, 0.0005, 6, 40), M(0xd8d0b8, { metalness: 0.8, roughness: 0.25 }), [0, -0.1, 0], [Math.PI / 2, 0, 0]); S.crochet.add(S.anneau);
  S.lame = mesh(new THREE.BoxGeometry(0.0201, 0.012, 0.0004), M(0xd8d8d8, { metalness: 0.7, roughness: 0.45 }), [0, -0.105, 0]); S.lame.visible = false; S.crochet.add(S.lame);
  S.plateau = new THREE.Group(); S.plateau.position.set(0.11, 0.06, -0.04); tn.add(S.plateau); S.plateau.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 30), gris, [0, 0, 0])); S.plateau.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 12), M(0xc9cdd2, { metalness: 0.6 }), [0, -0.03, 0]));
  S.coupelle = becher(50, { liquide: 0xdff0fb, niveau: 0.7 }); S.plateau.add(S.coupelle); S.coupelle.position.y = 0.003;
  S.vis = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 20), M(0x2a2c30), [0.11, 0.035, 0.03], [Math.PI / 2, 0, 0]); tn.add(S.vis);
  S.flamme = mesh(new THREE.ConeGeometry(0.008, 0.03, 12), new THREE.MeshBasicMaterial({ color: 0x5aa0ff, transparent: true, opacity: 0.8 }), [0.2, 0.06, 0.08]); S.flamme.visible = false; tn.add(S.flamme);
  tn.add(mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.05, 16), M(0x8a8f96, { metalness: 0.5 }), [0.2, 0.025, 0.08]));   /* bec Bunsen */
  /* tubes capillaires associés + cuve + cathétomètre */
  const cp = new THREE.Group(); cp.position.set(-0.17, H, 0.02); sc.add(cp); S.cp = cp; S.cuve = becher(100, { liquide: 0xdff0fb, niveau: 0.6 }); cp.add(S.cuve);
  S.capi = [0.0012, 0.0006].map((rr, i) => { const t = new THREE.Group(); t.position.set(-0.008 + i * 0.016, 0, 0); cp.add(t); t.add(mesh(new THREE.CylinderGeometry(rr + 0.001, rr + 0.001, 0.16, 12, 1, true), Verre({ opacity: 0.35 }), [0, 0.1, 0]));
    const col = mesh(new THREE.CylinderGeometry(rr, rr, 1, 10), new THREE.MeshStandardMaterial({ color: 0x5b8fd6, transparent: true, opacity: 0.8 }), [0, 0.05, 0]); col.scale.y = 0.04; col.position.y = 0.02; liquefier(col); t.add(col); t.userData.col = col; return t; });
  /* viscosimètre rotatif (type Brookfield) sur potence, bain thermostaté */
  const vi = new THREE.Group(); vi.position.set(0.48, H, -0.16); sc.add(vi); S.vi = vi;
  vi.add(boite(0.18, 0.02, 0.16, gris, [0, 0.01, 0], 0.005)); vi.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 12), M(0xc9cdd2, { metalness: 0.6 }), [-0.07, 0.22, -0.05]));
  vi.add(boite(0.11, 0.09, 0.09, M(0xe9e8e2), [0, 0.33, 0], 0.012)); S.ecVi = ecranTxt(0.08, 0.026, '#11222b', '#7fd4ff'); S.ecVi.position.set(0, 0.345, 0.0455); vi.add(S.ecVi); S.ecVi.userData.ecrire('0 tr/min');
  S.mobile = new THREE.Group(); S.mobile.position.set(0, 0.285, 0); vi.add(S.mobile); S.mobile.add(mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.12, 8), M(0xc9cdd2, { metalness: 0.7 }), [0, -0.06, 0])); S.mobile.add(mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 20), M(0xc9cdd2, { metalness: 0.7 }), [0, -0.1, 0]));
  S.bain = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 30, 1, true), Verre({ opacity: 0.25 }), [0, 0.08, 0]); vi.add(S.bain); S.bainEau = mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.1, 30), new THREE.MeshStandardMaterial({ color: 0xb9dcf2, transparent: true, opacity: 0.35, depthWrite: false }), [0, 0.07, 0]); vi.add(S.bainEau);
  S.echVi = becher(50, { liquide: 0xf3e6b0, niveau: 0.8 }); S.echVi.position.y = 0.03; vi.add(S.echVi);
  const bt = boite(0.06, 0.04, 0.03, M(0x2a2c30), [0.09, 0.02, 0.07], 0.004); vi.add(bt); S.ecBain = ecranTxt(0.05, 0.016, '#2b1a11', '#ffb347'); S.ecBain.position.set(0.09, 0.028, 0.0855); vi.add(S.ecBain); S.ecBain.userData.ecrire('20,0 °C');
  /* osmose : cuve en U à membrane, hématies */
  const os = new THREE.Group(); os.position.set(0.86, H, -0.12); sc.add(os); S.os = os;
  for (const x of [-0.04, 0.04]) os.add(mesh(new THREE.BoxGeometry(0.07, 0.16, 0.06), Verre({ opacity: 0.25 }), [x, 0.08, 0]));
  os.add(mesh(new THREE.PlaneGeometry(0.06, 0.15), new THREE.MeshStandardMaterial({ color: 0xc9b78a, transparent: true, opacity: 0.7, side: THREE.DoubleSide }), [0, 0.08, 0], [0, Math.PI / 2, 0]));
  S.niv = [[-0.04, 0x9fd0ff], [0.04, 0xffd39f]].map(([x, c]) => { const m = mesh(new THREE.BoxGeometry(0.066, 1, 0.056), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.55, depthWrite: false }), [x, 0, 0]); liquefier(m, { opacite: 0.95 }); os.add(m); return m; });
  S.niveaux = (a, b) => { [a, b].forEach((h, i) => { S.niv[i].scale.y = h; S.niv[i].position.y = 0.003 + h / 2; }); }; S.niveaux(0.09, 0.09);
  const hemat = () => { const pts = []; for (let i = 0; i <= 20; i++) { const x = i / 20; pts.push(new THREE.Vector2(x * 0.008, 0.0012 + 0.0016 * x * x * (1 - x * 0.6))); } const g = new THREE.LatheGeometry(pts, 24); const m = new THREE.Mesh(g, M(0xc0392b, { roughness: 0.6, side: THREE.DoubleSide })); const m2 = m.clone(); m2.scale.y = -1; const gr = new THREE.Group(); gr.add(m, m2); return gr; };
  S.hem = []; for (let i = 0; i < 7; i++) { const h = hemat(); h.position.set(0.82 + (i % 4) * 0.02, H + 0.01, 0.1 + Math.floor(i / 4) * 0.022); h.rotation.set(0.3, i, 0); sc.add(h); S.hem.push(h); }
  /* Laplace : deux bulles sur un tube en T avec robinet ; cuve pour l'étalement */
  const lp = new THREE.Group(); lp.position.set(0.62, H, 0.2); sc.add(lp); S.lp = lp; lp.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 10), Verre({ opacity: 0.5 }), [0, 0.08, 0], [0, 0, Math.PI / 2]));
  for (const x of [-0.08, 0.08]) lp.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.06, 10), Verre({ opacity: 0.5 }), [x, 0.11, 0]));
  S.bulles = [-0.08, 0.08].map((x) => { const b = mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }), [x, 0.14, 0]); lp.add(b); return b; });
  S.robinet = boite(0.012, 0.004, 0.02, M(0xc0392b), [0, 0.09, 0], 0.002); lp.add(S.robinet);
  S.rayons = (a, b) => { S.bulles[0].scale.setScalar(a); S.bulles[1].scale.setScalar(b); S.bulles[0].position.y = 0.14 + a; S.bulles[1].position.y = 0.14 + b; }; S.rayons(0.02, 0.035);
  S.cuveEt = becher(250, { liquide: 0xcfe6f7, niveau: 0.5 }); S.cuveEt.position.set(1.0, H, -0.05); S.cuveEt.scale.setScalar(0.9); sc.add(S.cuveEt);
  S.goutte = mesh(new THREE.SphereGeometry(0.012, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe8c24a, transparent: true, opacity: 0.85 }), [1.0, H + 0.0475, -0.05]); S.goutte.scale.y = 0.35; S.goutte.visible = false; sc.add(S.goutte);
  $('#chargement').hidden = true; A.regarder('ensemble'); window.__phy = S; window.__phyA = A;
}

/* ---------- graphique dans le panneau ---------- */
function graphe(zone, { x = 'x', y = 'y', w = 640, h = 280 } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.className = 'chromato-cv'; zone.appendChild(cv);
  const g = cv.getContext('2d'); const st = { pts: [], courbe: null, x0: 0, x1: 1, y0: 0, y1: 1, droite: null };
  const draw = () => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); const P = 46, X = (v) => P + ((v - st.x0) / (st.x1 - st.x0 || 1)) * (w - P - 14), Y = (v) => h - 30 - ((v - st.y0) / (st.y1 - st.y0 || 1)) * (h - 44);
    g.strokeStyle = '#999'; g.beginPath(); g.moveTo(P, 10); g.lineTo(P, h - 30); g.lineTo(w - 10, h - 30); g.stroke(); g.fillStyle = '#555'; g.font = '12px "IBM Plex Mono", monospace'; g.fillText(y, 4, 14); g.fillText(x, w - 120, h - 8);
    for (let i = 0; i <= 4; i++) { const vx = st.x0 + (i / 4) * (st.x1 - st.x0), vy = st.y0 + (i / 4) * (st.y1 - st.y0); g.fillText(fr(vx, Math.abs(st.x1 - st.x0) < 5 ? 2 : 0), X(vx) - 12, h - 14); g.fillText(fr(vy, Math.abs(st.y1 - st.y0) < 5 ? 2 : 0), 2, Y(vy) + 4); }
    if (st.courbe) { g.strokeStyle = '#d4562a'; g.lineWidth = 2; g.beginPath(); st.courbe.forEach(([a, b], i) => (i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b)))); g.stroke(); g.lineWidth = 1; }
    if (st.droite) { const [a, b] = st.droite; g.strokeStyle = '#3d6fd6'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X(st.x0), Y(a * st.x0 + b)); g.lineTo(X(st.x1), Y(a * st.x1 + b)); g.stroke(); g.setLineDash([]); }
    g.fillStyle = '#2f6f5e'; st.pts.forEach(([a, b]) => { g.beginPath(); g.arc(X(a), Y(b), 4, 0, Math.PI * 2); g.fill(); }); };
  st.draw = draw; draw(); return st;
}
const regression = (pts) => { const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0), sxx = pts.reduce((s, p) => s + p[0] ** 2, 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0); const a = (n * sxy - sx * sy) / (n * sxx - sx * sx); return [a, (sy - a * sx) / n]; };
const bt = (T, zone, liste) => { const d = document.createElement('div'); d.className = 'choix-ligne'; zone.appendChild(d); return T.boutons(d, liste); };
const proche = (x, v, tol) => Math.abs(x - v) <= tol;

/* ---------- missions ---------- */
async function demarrer(m, T) {
  const r = T.E.r;
  if (m.id === 'vernier') {
    const types = [10, 10, 20, 20, 50, 50], pas = { 10: 0.01, 20: 0.005, 50: 0.002 }; let bons = 0;
    await T.etapes(types.map((n, k) => ({ titre: `Lecture ${k + 1} — vernier au 1/${n}`, sous: `précision ${fr(pas[n], 3)} cm`, vue: 'vernier', faire: async (z, fin) => {
      const val = Math.round((0.6 + r() * 13) / pas[n]) * pas[n]; S.pied.userData.regler(val, n); A.vers(V3(-0.83 + val / 100 + 0.02, 1.0, 0.11), V3(-0.83 + val / 100 + 0.02, 0.905, 0.075));
      const x = await T.saisie(z, 'Lecture', 'cm'); if (proche(x, val, pas[n] / 2 + 1e-9)) { bons++; fin(`Exact : ${fr(val, n === 10 ? 2 : 3)} cm.`); } else { T.erreur(`Lecture ${k + 1} : ${fr(x, 3)} cm`, `La bonne lecture était ${fr(val, 3)} cm : A = ${fr(Math.floor(val * 10) / 10, 1)} cm (règle fixe avant le zéro), puis le trait du vernier aligné × ${fr(pas[n], 3)} cm.`, 3, 'v' + k); fin(`Lecture attendue : ${fr(val, 3)} cm.`); } } })));
    T.E.q.resultat = `${bons} lecture${bons > 1 ? 's' : ''} juste${bons > 1 ? 's' : ''} sur 6.`;
  }
  if (m.id === 'cryo') {
    const Kc = 1.83 + r() * 0.06, off = 0.02 + Math.round(r() * 3) / 100, C = [10, 20, 30, 40], M_ = 60.055, mes = {};
    const courbe = (thPl, surf) => { const p = []; for (let t = 0; t <= 300; t += 2) { let y; if (t < 120) y = 6 - (6 - (thPl - surf)) * (1 - Math.exp(-t / 45)) / (1 - Math.exp(-120 / 45)); else if (t < 130) y = thPl - surf + (surf) * (t - 120) / 10; else y = thPl - 0.0006 * (t - 130) + (r() - 0.5) * 0.004; p.push([t, y]); } return p; };
    const lancer = async (z, titre, thPl, agite = true) => { const surf = agite ? 1.6 + r() * 0.6 : 4.5; const gr = graphe(z, { x: 't (s)', y: 'θ (°C)' }); gr.x0 = 0; gr.x1 = 300; gr.y0 = thPl - surf - 0.5; gr.y1 = 6; const pts = courbe(thPl, surf);
      await R.tween(6, (e) => { const k = Math.round(e * (pts.length - 1)); gr.courbe = pts.slice(0, k + 1); gr.draw(); S.thermo.userData.ecrire(`${fr(pts[k][1], 2)} °C`); S.liqTube.material.color.set(pts[k][0] > 130 ? 0xf4fbff : 0xdff0fb); });
      const mini = Math.min(...pts.map((p) => p[1])); z.insertAdjacentHTML('beforeend', `<p class="lecture">${titre} — minimum de surfusion : ${fr(mini, 2)} °C ; plateau ensuite.</p>`); return { mini }; };
    await T.etapes([
      { titre: 'Mélange réfrigérant', sous: 'dans le cristallisoir', vue: 'cryo', faire: async (z, fin) => { z.innerHTML = '<p>Préparez le bain froid : cliquez le bac de glace pilée, puis choisissez.</p>'; await A.clic({ g: S.bacGlace }); S.glace.visible = true;
        const c = await new Promise((ok) => bt(T, z, [{ t: 'Ajouter du gros sel (NaCl)', f: () => ok('sel') }, { t: 'Glace seule, c\'est assez froid', f: () => ok('glace') }]));
        if (c === 'glace') T.erreur('Bain à 0 °C', 'Avec de la glace seule, le bain reste à 0 °C : impossible de congeler des solutions qui gèlent sous 0 °C. Le NaCl abaisse le bain vers −15 °C (mélange réfrigérant).', 3, 'bain');
        S.sel.visible = true; S.thermo.userData.ecrire('−15,2 °C'); fin('Bain glace + NaCl ≈ −15 °C.'); } },
      { titre: 'Eau pure : θ₀', sous: 'agitation continue, lecture du plateau', faire: async (z, fin) => { z.innerHTML = '<p>Le tube d\'eau distillée plonge dans le bain. Agitez-vous en continu ?</p>';
        const ag = await new Promise((ok) => bt(T, z, [{ t: 'Agiter doucement et en continu', f: () => ok(true) }, { t: 'Ne pas agiter', f: () => ok(false) }])); if (!ag) T.erreur('Pas d\'agitation', 'Sans agitation, la surfusion est profonde et la température n\'est pas homogène dans le tube : le plateau est mal défini.', 2, 'agit');
        const anim = R.tween(6, (e) => { S.agit.position.y = 0.04 + 0.025 * Math.abs(Math.sin(e * 30)); }); await lancer(z, 'Eau pure', off, ag); await anim;
        const x = await T.saisie(z, 'θ₀ (premier palier stable)', '°C'); if (!proche(x, off, 0.006)) T.erreur('θ₀ mal lu', `Le plateau de l'eau pure est à ${fr(off, 2)} °C (zéro du thermomètre, pas forcément 0,00) : c'est θ₀, qu'on retranchera.`, 2, 't0');
        mes.t0 = x; fin(`θ₀ = ${fr(x, 2)} °C`); } },
      ...C.map((c) => ({ titre: `Urée ${c} g/kg`, sous: 'surfusion puis plateau', faire: async (z, fin) => { const th = off - Kc * c / M_ + (r() - 0.5) * 0.006; const { mini } = await lancer(z, `Urée ${c} g/kg`, th);
        const x = await T.saisie(z, 'θ du plateau', '°C'); if (proche(x, mini, 0.05) && !proche(x, th, 0.02)) T.erreur('Lecture pendant la surfusion', 'Le minimum de surfusion n\'est pas un équilibre : on lit les premières valeurs stables du plateau, après la remontée.', 3, 'surf');
        else if (!proche(x, th, 0.012)) T.erreur(`θ (${c} g/kg) mal lu`, `Plateau ≈ ${fr(th, 2)} °C.`, 1, 'th' + c);
        mes[c] = x; fin(`θ = ${fr(x, 2)} °C · Δθ = ${fr(x - mes.t0, 2)} °C`); } })),
      { titre: 'Régression et Kc', sous: 'Δθ = f(C), pente = −Kc·i/M', faire: async (z, fin) => { const pts = C.map((c) => [c, mes[c] - mes.t0]); const [a, b] = regression(pts); const gr = graphe(z, { x: 'C (g/kg)', y: 'Δθ (°C)' }); gr.x0 = 0; gr.x1 = 45; gr.y0 = Math.min(...pts.map((p) => p[1])) - 0.1; gr.y1 = 0.05; gr.pts = pts; gr.droite = [a, b]; gr.draw();
        z.insertAdjacentHTML('beforeend', `<p>Δθ = ${fr(a, 5)}·C + ${fr(b, 4)}</p>`); const kc = -a * M_; const x = await T.saisie(z, 'Kc expérimental', 'K·kg·mol⁻¹');
        if (!proche(x, kc, kc * 0.03)) T.erreur('Kc faux', `Kc = −pente × M / i = ${fr(-a, 5)} × 60,055 = ${fr(kc, 3)} K·kg·mol⁻¹.`, 3, 'kc');
        T.E.q.resultat = `Kc expérimental = ${fr(kc, 3)} K·kg·mol⁻¹ (théorique 1,862 ; écart ${fr(100 * (kc - 1.862) / 1.862, 1)} %).`; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'tension') {
    const L = [['Eau (20 °C)', 72.8, 1000], ['Éthanol', 22.0, 789], ['Eau/éthanol 50 %', 50, 930]][Math.floor(r() * 3)], [nom, g0, rho] = L, gam = g0 * (0.98 + r() * 0.04);
    const r1 = 0.6e-3, r2 = 0.3e-3, h = (rr) => (2 * gam * 1e-3) / (rho * 9.81 * rr), dh = h(r2) - h(r1);
    await T.etapes([
      { titre: `Capillaires associés — ${nom}`, sous: 'r₁ = 0,60 mm, r₂ = 0,30 mm', vue: 'capillaires', faire: async (z, fin) => {
        await R.tween(2, (e) => { [h(r1), h(r2)].forEach((hh, i) => { const c = S.capi[i].userData.col; c.scale.y = 0.04 + Math.min(0.12, hh) * e; c.position.y = c.scale.y / 2; }); });
        z.innerHTML = '<p>Lisez la dénivellation Δh entre les deux ménisques au cathétomètre (vernier au 1/10 mm, valeur en cm).</p>'; A.regarder('vernier'); S.pied.userData.regler(dh * 100, 10); A.vers(V3(-0.83 + dh + 0.02, 1.0, 0.11), V3(-0.83 + dh + 0.02, 0.905, 0.075));
        const x = await T.saisie(z, 'Δh', 'cm'); if (!proche(x, dh * 100, 0.006)) T.erreur('Δh mal lu', `Δh = ${fr(dh * 100, 2)} cm.`, 2, 'dh');
        const gx = await T.saisie(z, 'γ (capillaires)', 'mN/m'); const gv = (x / 100) * rho * 9.81 / (2 * (1 / r2 - 1 / r1)) * 1000; if (!proche(gx, gv, gv * 0.04)) T.erreur('γ (capillaires) faux', `γ = Δh·ρ·g / [2(1/r₂ − 1/r₁)] = ${fr(gv, 1)} mN/m (avec Δh en m, r en m).`, 3, 'gc');
        fin(`γ ≈ ${fr(gv, 1)} mN/m`); } },
      { titre: 'Lame de Wilhelmy', sous: 'ℓ = 40,2 mm', vue: 'tension', faire: async (z, fin) => { S.anneau.visible = false; S.lame.visible = true; z.innerHTML = '<p>Montez le plateau (maintenez « Monter ») jusqu\'au contact de la lame avec le liquide.</p>';
        let y = 0, tp = 0; await new Promise((ok) => { const B = bt(T, z, [{ t: 'Monter le plateau', f: () => {} }]); const b = B[0]; let on = false; const f = () => { if (!on) return; const nw = performance.now(); y = Math.min(0.03, y + Math.min(0.05, (nw - tp) / 1000) * 0.02); tp = nw; S.plateau.position.y = 0.06 + y; if (y >= 0.03) { on = false; ok(); } requestAnimationFrame(f); }; b.onpointerdown = (e) => { try { b.setPointerCapture(e.pointerId); } catch (_) {} on = true; tp = performance.now(); f(); }; b.onpointerup = () => { on = false; }; });
        const F = 2 * gam * 40.2e-3; await R.tween(1.2, (e) => { S.aiguille.rotation.z = Math.PI * 0.75 - (F / 10) * e * Math.PI * 1.5 * 0.9; }); z.insertAdjacentHTML('beforeend', `<p class="lecture">Force lue : F = ${fr(F, 2)} mN</p>`);
        const x = await T.saisie(z, 'γ (lame)', 'mN/m'); if (!proche(x, gam, gam * 0.03)) T.erreur('γ (lame) faux', `γ = F/(2ℓ) = ${fr(F, 2)} mN / (2 × 0,0402 m) = ${fr(gam, 1)} mN/m.`, 3, 'gl');
        S.plateau.position.y = 0.06; S.aiguille.rotation.z = Math.PI * 0.75; fin(`γ = ${fr(gam, 1)} mN/m`); } },
      { titre: 'Anneau de du Noüy', sous: 'flamber, arrachement, correction', vue: 'tension', faire: async (z, fin) => { S.lame.visible = false; S.anneau.visible = true; z.innerHTML = '<p>Avant la mesure :</p>';
        const f = await new Promise((ok) => bt(T, z, [{ t: 'Flamber l\'anneau au bec Bunsen', f: () => ok(true) }, { t: 'Mesurer directement', f: () => ok(false) }]));
        if (f) { S.flamme.visible = true; await R.tween(1.2, (e) => { S.anneau.material.emissive.setRGB(0.8 * Math.sin(e * Math.PI), 0.25 * Math.sin(e * Math.PI), 0); }); S.flamme.visible = false; } else T.erreur('Anneau non flambé', 'Des traces grasses sur l\'anneau modifient le mouillage (θ ≠ 0) : la mesure est fausse. On flambe l\'anneau de platine avant chaque mesure.', 2, 'flamme');
        z.insertAdjacentHTML('beforeend', '<p>L\'anneau est immergé. Descendez lentement le plateau (maintenez) : la lame liquide s\'étire, l\'aiguille monte, puis la lame se rompt.</p>');
        const gl = gam / (0.93 + r() * 0.02) * (f ? 1 : 0.9); let k = 0, max = 0, tp = 0;
        await new Promise((ok) => { const B = bt(T, z, [{ t: 'Descendre le plateau', f: () => {} }]); const b = B[0]; let on = false; const ff = () => { if (!on) return; const nw = performance.now(); k = Math.min(1.08, k + Math.min(0.05, (nw - tp) / 1000) * 0.36); tp = nw; const v = k <= 1 ? gl * (0.5 + 0.5 * k) : 0; max = Math.max(max, v); S.plateau.position.y = 0.06 - 0.01 * k; S.aiguille.rotation.z = Math.PI * 0.75 - (v / 90) * Math.PI * 1.5; if (k >= 1.08) { on = false; ok(); } requestAnimationFrame(ff); }; b.onpointerdown = (e) => { try { b.setPointerCapture(e.pointerId); } catch (_) {} on = true; tp = performance.now(); ff(); }; b.onpointerup = () => { on = false; }; });
        const Fcor = gam / gl; z.insertAdjacentHTML('beforeend', `<p class="lecture">Valeur maximale lue au décrochement : ${fr(max, 1)} mN/m · facteur de correction (tableau, γ lue × densité ${fr(rho / 1000, 2)}) : F<sub>cor</sub> = ${fr(Fcor, 3)}</p>`);
        const x = await T.saisie(z, 'γ corrigée (anneau)', 'mN/m'); if (!proche(x, max * Fcor, max * Fcor * 0.03)) T.erreur('γ (anneau) faux', `γ = γ lue × F_cor = ${fr(max, 1)} × ${fr(Fcor, 3)} = ${fr(max * Fcor, 1)} mN/m.`, 3, 'ga');
        S.plateau.position.y = 0.06; S.aiguille.rotation.z = Math.PI * 0.75; T.E.q.resultat = `${nom} : γ ≈ ${fr(gam, 1)} mN/m (valeur tabulée ${fr(g0, 1)}).`; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'visco') {
    const types = { newt: ['Glycérol', (D) => 1.41 * D, 'Newtonien'], bing: ['Gel de carbomère', (D) => 18 + 0.42 * D, 'Plastique (Bingham)'], pseudo: ['Sang total', (D) => 0.012 * D ** 0.72 * 2.1, 'Pseudoplastique (rhéofluidifiant)'] };
    const cle = ['newt', 'bing', 'pseudo'][Math.floor(r() * 3)], [nom, tau, vrai] = types[cle], vit = [5, 10, 20, 50, 100, 200], D = (v) => v * 1.32; const pts = [];
    await T.etapes([
      { titre: `Rhéogramme — ${nom}`, sous: 'choisir les vitesses de rotation', vue: 'visco', faire: async (z, fin) => { z.innerHTML = '<p>Le mobile plonge dans l\'échantillon. Lancez une mesure à chaque vitesse (au moins 5).</p>'; const gr = graphe(z, { x: 'D (s⁻¹)', y: 'τ (Pa)' }); gr.x0 = 0; gr.x1 = 280; gr.y0 = 0; gr.y1 = Math.max(...vit.map((v) => tau(D(v)))) * 1.1;
        let spin = 0; const rot = R.tween(9999, () => { S.mobile.rotation.y += spin * 0.02; }); void rot;
        await new Promise((ok) => { bt(T, z, [...vit.map((v) => ({ t: `${v} tr/min`, f: async (b) => { b.disabled = true; spin = v / 20; S.ecVi.userData.ecrire(`${v} tr/min`); await R.attendre(1); const d = D(v), t = tau(d) * (1 + (r() - 0.5) * 0.02); pts.push([d, t]); gr.pts = pts; gr.draw(); S.ecVi.userData.ecrire(`τ ${fr(t, 2)} Pa`); } })), { t: 'Mesures terminées', cls: 'principal', f: () => { if (pts.length >= 5) ok(); else T.annonce('Au moins 5 vitesses.'); } }]); });
        spin = 0; const [a, b] = regression(pts); gr.droite = [a, b]; gr.draw(); z.insertAdjacentHTML('beforeend', `<table class="integ"><tr><th>D (s⁻¹)</th><th>τ (Pa)</th><th>η app. (Pa·s)</th></tr>${pts.sort((p, q) => p[0] - q[0]).map(([d, t]) => `<tr><td>${fr(d, 1)}</td><td>${fr(t, 2)}</td><td>${fr(t / d, 4)}</td></tr>`).join('')}</table><p>Régression : τ = ${fr(a, 4)}·D + ${fr(b, 3)}</p>`); T.E.q.reg = [a, b]; fin(); } },
      { titre: 'Comportement', faire: async (z, fin) => { const c = await new Promise((ok) => bt(T, z, Object.values(types).map((t) => ({ t: t[2], f: () => ok(t[2]) }))));
        if (c !== vrai) T.erreur(`Comportement : ${c}`, `${nom} : ${vrai}. Regardez η apparente = τ/D : constante (newtonien), décroissante (pseudoplastique) ; et l'ordonnée à l'origine (seuil τ₀ du Bingham).`, 4, 'type');
        if (cle !== 'pseudo') { const v = cle === 'newt' ? T.E.q.reg[0] : T.E.q.reg[1]; const x = await T.saisie(z, cle === 'newt' ? 'η (pente)' : 'Seuil τ₀ (ordonnée)', cle === 'newt' ? 'Pa·s' : 'Pa'); if (!proche(x, v, Math.abs(v) * 0.05)) T.erreur('Valeur lue sur la droite fausse', `${cle === 'newt' ? 'η = pente' : 'τ₀ = ordonnée à l\'origine'} = ${fr(v, 3)}.`, 2, 'val'); }
        fin(`${nom} : ${vrai}.`); } },
      { titre: 'η(θ) du glycérol', sous: 'bain thermostaté 20 → 60 °C', faire: async (z, fin) => { z.innerHTML = '<p>Réglez le bain et mesurez η à chaque température.</p>'; const tab = [[20, 1.41], [30, 0.612], [40, 0.284], [50, 0.142], [60, 0.0813]].map(([t, e]) => [t, e * (1 + (r() - 0.5) * 0.03)]); const lnp = [];
        const gr = graphe(z, { x: 'θ (°C)', y: 'ln η' }); gr.x0 = 15; gr.x1 = 65; gr.y0 = -3; gr.y1 = 0.6;
        await new Promise((ok) => bt(T, z, tab.map(([t, e], i) => ({ t: `${t} °C`, f: async (b) => { b.disabled = true; S.ecBain.userData.ecrire(`${fr(t, 1)} °C`); S.bainEau.material.color.setHSL(0.58 - i * 0.12, 0.6, 0.7); await R.attendre(0.8); S.ecVi.userData.ecrire(`η ${fr(e, 3)} Pa·s`); lnp.push([t, Math.log(e)]); gr.pts = lnp; gr.draw(); if (lnp.length === tab.length) ok(); } }))));
        const [a, b] = regression(lnp); gr.droite = [a, b]; gr.draw(); z.insertAdjacentHTML('beforeend', `<p>ln η = ${fr(a, 4)}·θ + ${fr(b, 3)}</p>`);
        const K = await T.saisie(z, 'K', '°C⁻¹'); if (!proche(K, -a, Math.abs(a) * 0.04)) T.erreur('K faux', `K = −pente = ${fr(-a, 4)} °C⁻¹ (η diminue quand θ augmente).`, 2, 'K');
        const e0 = await T.saisie(z, 'η₀', 'Pa·s'); if (!proche(e0, Math.exp(b), Math.exp(b) * 0.05)) T.erreur('η₀ faux', `η₀ = e^(ordonnée) = e^${fr(b, 3)} = ${fr(Math.exp(b), 2)} Pa·s.`, 2, 'e0');
        T.E.q.resultat = `${nom} : ${vrai} · glycérol : K = ${fr(-a, 4)} °C⁻¹, η₀ = ${fr(Math.exp(b), 2)} Pa·s.`; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'osmose') {
    await T.etapes([
      { titre: 'Cuve hémiperméable', sous: 'glucose 0,1 M | Na₂SO₄ 0,1 M', vue: 'osmose', faire: async (z, fin) => { z.innerHTML = '<p>Bleu : glucose 0,1 mol/L · orange : Na₂SO₄ 0,1 mol/L. La membrane ne laisse passer que l\'eau. Quel niveau monte ?</p>';
        const c = await new Promise((ok) => bt(T, z, [{ t: 'Côté glucose', f: () => ok('g') }, { t: 'Côté Na₂SO₄', f: () => ok('n') }, { t: 'Aucun', f: () => ok('0') }]));
        if (c !== 'n') T.erreur('Sens de l\'osmose', 'Na₂SO₄ donne 3 particules (2 Na⁺ + SO₄²⁻) : osmolarité 3 fois plus grande. L\'eau va vers le compartiment le plus concentré en particules : le niveau côté Na₂SO₄ monte.', 3, 'sens');
        await R.tween(3, (e) => S.niveaux(0.09 - 0.025 * e, 0.09 + 0.025 * e));
        const dp = await T.saisie(z, 'Δπ = π(Na₂SO₄) − π(glucose) à 298 K', 'Pa'); const v = 0.1 * 1000 * 8.314 * 298 * 2; if (!proche(dp, v, v * 0.03)) T.erreur('Δπ faux', `Δπ = C₀·R·T·(3 − 1) = 100 mol/m³ × 8,314 × 298 × 2 = ${fr(v, 0)} Pa (≈ ${fr(v / 101325, 2)} atm).`, 3, 'dp');
        fin(`Δπ ≈ ${fr(v, 0)} Pa`); } },
      { titre: 'Hématies et tonicité', sous: 'NaCl 0,45 %, 0,9 %, 3 %', faire: async (z, fin) => { z.innerHTML = '<p>Placez les hématies dans chaque solution et observez.</p>';
        const etat = async (k, t) => { await R.tween(1.4, (e) => S.hem.forEach((h) => { const s = 1 + (k - 1) * e; h.scale.set(s, k > 1 ? 1 + 1.5 * (k - 1) * e : s, s); })); z.insertAdjacentHTML('beforeend', `<p class="lecture">${t}</p>`); };
        await new Promise((ok) => { const vus = new Set(); bt(T, z, [['0,45 % (hypotonique)', 1.35, 'Hypotonique : l\'eau entre, les hématies gonflent jusqu\'à l\'hémolyse.'], ['0,9 % (isotonique)', 1, 'Isotonique : pas de variation de volume.'], ['3 % (hypertonique)', 0.7, 'Hypertonique : l\'eau sort, les hématies se rident (crénelure).']].map(([t, k, x]) => ({ t, f: async (b) => { b.disabled = true; await etat(k, x); vus.add(t); if (vus.size === 3) ok(); } }))); });
        S.hem.forEach((h) => h.scale.setScalar(1)); fin(); } },
      { titre: 'Isotonisation par NaCl', sous: 'Δθ = −0,205 °C, 100 g d\'eau', faire: async (z, fin) => { const v = ((0.52 - 0.205) / 1.86) / 2 * 0.1 * 58.5; const x = await T.saisie(z, 'Masse de NaCl à ajouter', 'g');
        if (!proche(x, v, v * 0.04)) T.erreur('Masse de NaCl fausse', `ΔΘ manquant = 0,52 − 0,205 = 0,315 °C → Ω = 0,315/1,86 = ${fr(0.315 / 1.86, 4)} osmol/kg ; NaCl (i = 2) : n = Ω/2 × 0,1 kg ; m = n × 58,5 = ${fr(v, 3)} g.`, 4, 'iso');
        T.E.q.resultat = `NaCl à ajouter : ${fr(v, 3)} g pour 100 g d'eau.`; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'laplace') {
    await T.etapes([
      { titre: 'Deux bulles reliées', sous: 'petite (r = 2 cm) et grande (r = 3,5 cm)', vue: 'laplace', faire: async (z, fin) => { z.innerHTML = '<p>On ouvre le robinet entre les deux bulles de savon. Que se passe-t-il ?</p>';
        const c = await new Promise((ok) => bt(T, z, [{ t: 'La petite se vide dans la grande', f: () => ok('p') }, { t: 'La grande se vide dans la petite', f: () => ok('g') }, { t: 'Elles s\'égalisent', f: () => ok('e') }]));
        if (c !== 'p') T.erreur('Bulles reliées', 'ΔP = 4γ/r : la surpression est plus forte dans la petite bulle. L\'air passe de la petite vers la grande, qui grossit encore : l\'équilibre est instable.', 3, 'bul');
        S.robinet.rotation.y = Math.PI / 2; await R.tween(3, (e) => S.rayons(0.02 * (1 - e) + 0.003 * e, Math.cbrt(0.035 ** 3 + 0.02 ** 3 * e))); fin('La petite bulle se vide dans la grande.'); } },
      { titre: 'Fractionnement d\'une gouttelette', sous: 'r₁ = 1 mm → r₂ = r₁/100, γ = 30 mN/m', faire: async (z, fin) => { const N = 1e6, W = 0.03 * 4 * Math.PI * (N * 1e-5 ** 2 - 1e-3 ** 2);
        const n = await T.saisie(z, 'Nombre N de sphérules', ''); if (!proche(n, N, N * 0.01)) T.erreur('N faux', 'Conservation du volume : N = (r₁/r₂)³ = 100³ = 10⁶.', 2, 'N');
        const w = await T.saisie(z, 'Travail minimal W', 'J'); if (!proche(w, W, W * 0.04)) T.erreur('W faux', `W = γ·ΔS = 0,03 × 4π (N·r₂² − r₁²) = ${W.toExponential(2).replace('.', ',')} J.`, 3, 'W');
        fin(`N = 10⁶ · W ≈ ${W.toExponential(2).replace('.', ',')} J`); } },
      { titre: 'Étalement d\'une goutte d\'huile sur l\'eau', sous: 'γ eau 73, huile 32, huile/eau 18 mN/m', faire: async (z, fin) => { const s = await T.saisie(z, 'Coefficient S', 'mN/m'); if (!proche(s, 23, 0.5)) T.erreur('S faux', 'S = 73 − 32 − 18 = +23 mN/m.', 2, 'S');
        S.goutte.visible = true; A.vers(V3(1.0, 1.15, 0.2), V3(1.0, 0.95, -0.05)); await R.tween(2.5, (e) => { S.goutte.scale.set(1 + 3 * e, 0.35 * (1 - 0.9 * e), 1 + 3 * e); });
        T.E.q.resultat = 'S = +23 mN/m > 0 : l\'huile s\'étale en film sur l\'eau.'; fin(T.E.q.resultat); } },
    ]);
  }
}

creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => A && A.regarder(k), demarrer });
scene();
