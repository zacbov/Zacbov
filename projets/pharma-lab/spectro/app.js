/* TP 5 — Dosage par spectrophotométrie UV : gélules de spironolactone (TP 4) par étalonnage externe à 238 nm ;
   contrôle du spectrophotomètre (exactitude des longueurs d'onde, absorbance). Les absorbances sont simulées (droite
   A = a·C + b, bruit de lecture) ; la longueur d'onde et le domaine de linéarité suivent la littérature (λmax 238 nm,
   méthanol à 50 %, 2 à 24 µg/mL). */
import { creerRendu, charger } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, boite, fioleJaugee, flaconReactif, pissette, portoir, canevas, Verre } from '../commun/outils3d.js';
import { liquefier } from '../commun/liquide.js';
import { page, creerTP, $, fr } from '../commun/tp.js';

const VUES = { ensemble: ['Paillasse', 'spectrophotomètre UV-visible'], appareil: ['Spectrophotomètre', 'porte-cuve, faisceau'], ecran: ['Écran', 'logiciel de mesure'], fioles: ['Fioles', 'gamme et échantillon'], cuves: ['Cuves', 'quartz, verre, plastique'] };
page({ pastille: 'UV', couleur: '#5b3fa3', titre: 'Dosage par spectrophotométrie UV', sous: "Travaux pratiques · loi de Beer-Lambert, gamme d'étalonnage, contrôle de l'appareil", vues: VUES });
const SOURCES = ["Ph. Eur. 2.2.25, Spectrophotométrie d'absorption dans l'ultraviolet et le visible (contrôle des longueurs d'onde : ± 1 nm dans l'UV, ± 3 nm dans le visible ; contrôle de l'absorbance au dichromate de potassium)",
  "Spironolactone : maximum d'absorption à 238 nm dans le méthanol à 50 %, loi de Beer-Lambert vérifiée de 2 à 24 µg/mL (méthode publiée de dosage des comprimés par UV, PharmaTutor)",
  'Formulaire national, gélules de spironolactone (TP 4) ; Ph. Eur. 2.9.40 / 2.9.6 pour la teneur des préparations', 'Valeurs d\'absorbance de ce TP : simulées (pédagogiques)'];
const MISSIONS = [
  { id: 'dosage', icone: '◐', titre: 'Doser les gélules de spironolactone', court: 'gamme de 4 à 20 µg/mL, échantillon, teneur par gélule', resume: "Gélules de spironolactone à 5 mg préparées au TP 4. Vérifiez leur teneur par spectrophotométrie UV à 238 nm, par étalonnage externe.",
    rappel: '<p>Beer-Lambert : A = ε·l·C, linéaire aux faibles concentrations (ici jusqu\'à ≈ 24 µg/mL). Cuves en <b>quartz</b> sous 300 nm (le verre et le plastique absorbent l\'UV). Blanc avec le <b>même solvant</b> que les solutions. L\'échantillon doit tomber <b>dans la gamme</b> : sinon on dilue, on n\'extrapole pas.</p>' },
  { id: 'dosage_sf', icone: '◑', titre: 'Doser les gélules — sans filet', court: 'personne ne vous arrête : vos erreurs faussent le résultat', consequences: true, resume: "Le même dosage, comme au laboratoire de contrôle : aucune alerte pendant la manipulation. Chaque erreur change vraiment les absorbances, et la teneur que vous trouvez décide du sort du lot. Le bilan remonte du résultat à ses causes.",
    rappel: '<p>Une erreur de manipulation ne se voit souvent qu\'au résultat : un étalon mal préparé biaise toute la droite, une solution trouble surestime l\'échantillon. D\'autres erreurs se compensent (blanc sur l\'air, longueur d\'onde décalée : les étalons et l\'échantillon sont touchés de la même façon). C\'est l\'enquête sur un résultat hors spécification (OOS) : on remonte du chiffre au geste.</p>' },
  { id: 'controle', icone: '⌁', titre: "Contrôler le spectrophotomètre", court: 'filtre d\'oxyde d\'holmium, dichromate de potassium', resume: "Avant une série de dosages : vérifier l'exactitude des longueurs d'onde et de l'absorbance (Ph. Eur. 2.2.25).",
    rappel: "<p>Longueurs d'onde : pics de l'oxyde d'holmium (241,15 ; 287,15 ; 361,5 ; 536,3 nm), tolérance ± 1 nm dans l'UV et ± 3 nm dans le visible. Absorbance : dichromate de potassium en milieu perchlorique, absorbance spécifique attendue à 257 nm : 144,5 (142,8 à 146,2).</p>" },
];

/* ---------- scène ---------- */
const R = creerRendu($('#scene')); let A, S = {};
const LMAX = 238, PENTE = 0.0485, ORD = 0.004;
const spectre = (c, l) => PENTE * c * (Math.exp(-(((l - LMAX) / 17) ** 2)) + 0.22 * Math.exp(-(((l - 203) / 7) ** 2))) + ORD;
async function scene() {
  A = await atelier(R, { vues: {
    ensemble: [V3(-0.05, 1.5, 1.15), V3(-0.1, 0.96, -0.15)], appareil: [V3(0.5, 1.32, 0.42), V3(0.38, 1.0, -0.2)], ecran: [V3(-0.3, 1.2, 0.32), V3(-0.3, 1.14, -0.36)],
    fioles: [V3(-0.68, 1.32, 0.62), V3(-0.68, 0.95, -0.02)], cuves: [V3(0.04, 1.1, 0.36), V3(0.04, 0.92, 0.08)] } });
  const { scene: sc, H } = A;
  /* spectrophotomètre UV-visible (modélisé) : corps, pupitre et afficheur, compartiment de mesure à capot, porte-cuve */
  const uv = new THREE.Group(); uv.position.set(0.3, H, -0.22); sc.add(uv); S.uv = uv;
  const blanc = M(0xe9e8e2, { roughness: 0.45 }), gris = M(0x5b6068, { roughness: 0.5 }), noir = M(0x1f2125, { roughness: 0.4 });
  uv.add(boite(0.46, 0.15, 0.34, blanc, [0, 0.075, 0], 0.02)); uv.add(boite(0.46, 0.012, 0.34, gris, [0, 0.006, 0], 0.004));
  const pup = boite(0.2, 0.012, 0.11, noir, [-0.11, 0.152, 0.1], 0.004); pup.rotation.x = 0.25; uv.add(pup);
  S.lcd = canevas(0.11, 0.05, 320, (g, W, Hh) => { g.fillStyle = S.on ? '#b9d9a8' : '#3a4038'; g.fillRect(0, 0, W, Hh); if (!S.on) return; g.fillStyle = '#16301a'; g.font = `${Hh * 0.22}px monospace`; g.fillText(ECR.lambda ? `${ECR.lambda} nm` : 'UV-VIS', 10, Hh * 0.28); g.font = `bold ${Hh * 0.46}px monospace`; g.fillText(ECR.A != null && ECR.mode === 'lecture' ? ECR.A.toFixed(3) : '-.---', 10, Hh * 0.82); });
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.05), new THREE.MeshBasicMaterial({ map: S.lcd.t, toneMapped: false })); lcd.position.set(-0.13, 0.008, 0); lcd.rotation.x = -Math.PI / 2; pup.add(lcd);
  for (let i = 0; i < 6; i++) pup.add(boite(0.016, 0.006, 0.012, M(0xd7d4cc), [0.0 + (i % 3) * 0.024 - 0.0, 0.008, -0.022 + Math.floor(i / 3) * 0.024], 0.002));
  for (let i = 0; i < 9; i++) uv.add(boite(0.006, 0.07, 0.002, gris, [-0.2 + i * 0.012, 0.08, -0.171], 0.001));   /* ouïes de la lampe */
  const comp = new THREE.Group(); comp.position.set(0.12, 0.15, -0.02); uv.add(comp);
  comp.add(boite(0.13, 0.004, 0.16, noir, [0, 0.0, 0], 0.002));
  S.portec = new THREE.Group(); comp.add(S.portec); S.portec.add(boite(0.03, 0.03, 0.03, M(0x2c2f33, { metalness: 0.5, roughness: 0.35 }), [0, -0.005, 0], 0.003));
  S.portec.add(mesh(new THREE.BoxGeometry(0.0135, 0.004, 0.0135), noir, [0, 0.011, 0]));
  const fen = mesh(new THREE.PlaneGeometry(0.008, 0.012), new THREE.MeshBasicMaterial({ color: 0x7a5cff }), [-0.0151, 0.0, 0], [0, -Math.PI / 2, 0]); S.portec.add(fen); S.faisceau = fen; fen.visible = false;
  S.capot = new THREE.Group(); S.capot.position.set(0, 0.002, -0.08); comp.add(S.capot);
  S.capot.add(boite(0.135, 0.05, 0.165, blanc, [0, 0.025, 0.0825], 0.01));
  S.capot.add(boite(0.05, 0.008, 0.012, gris, [0, 0.02, 0.168], 0.003));
  S.porte = V3(0.3 + 0.12, H + 0.15 + 0.008, -0.22 - 0.02);
  S.ouvrir = (k) => R.tween(0.5, (e) => { S.capot.rotation.x = -(k ? e : 1 - e) * 1.6; });
  const inter = boite(0.01, 0.025, 0.018, noir, [0.235, 0.06, 0.1], 0.003); uv.add(inter); S.inter = inter;
  const etq = canevas(0.12, 0.022, 256, (g, W, Hh) => { g.fillStyle = '#e9e8e2'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#284b7a'; g.font = `bold ${Hh * 0.7}px sans-serif`; g.fillText('UV-1900 · double faisceau', 4, Hh * 0.75); });
  const et = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.022), new THREE.MeshBasicMaterial({ map: etq.t })); et.position.set(-0.12, 0.06, 0.1705); uv.add(et);
  S.voyant = mesh(new THREE.SphereGeometry(0.005, 12, 8), new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0x000000 }), [0.2, 0.06, 0.171]); uv.add(S.voyant);
  /* ordinateur : écran du logiciel (canevas) */
  const pied = mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.12, 16), M(0x2a2c30), [-0.3, H + 0.06, -0.38]); sc.add(pied);
  sc.add(boite(0.46, 0.3, 0.025, M(0x1f2125, { roughness: 0.4 }), [-0.3, H + 0.26, -0.38], 0.008));
  S.ecran = canevas(0.43, 0.27, 900, dessinEcran); const ec = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.27), new THREE.MeshBasicMaterial({ map: S.ecran.t, toneMapped: false })); ec.position.set(-0.3, H + 0.26, -0.366); sc.add(ec);
  sc.add(boite(0.4, 0.015, 0.13, M(0x2a2c30), [-0.3, H + 0.008, -0.12], 0.004));   /* clavier */
  /* cuves : quartz (deux faces dépolies, repère Q), verre optique, plastique (PS) */
  const cuve = (mat, rep) => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.0125, 0.045, 0.0125), mat, [0, 0.0225, 0]));
    const dep = M(0xf4f4f2, { roughness: 0.95, transparent: true, opacity: 0.85 }); for (const x of [-0.0064, 0.0064]) g.add(mesh(new THREE.PlaneGeometry(0.0125, 0.045), dep, [x, 0.0225, 0], [0, Math.PI / 2, 0]));
    const liq = mesh(new THREE.BoxGeometry(0.0105, 1, 0.0105), new THREE.MeshStandardMaterial({ color: 0xeaf4fa, transparent: true, opacity: 0.6, depthWrite: false })); liq.scale.y = 0.0001; liq.position.y = 0.002; liquefier(liq); g.add(liq);
    const t = canevas(0.01, 0.008, 64, (x, w, h) => { x.fillStyle = '#1d1b18'; x.font = `bold ${h * 0.8}px sans-serif`; x.textAlign = 'center'; x.fillText(rep, w / 2, h * 0.85); }); const l = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.008), new THREE.MeshBasicMaterial({ map: t.t, transparent: true })); l.position.set(0, 0.04, 0.00632); g.add(l);
    g.userData.liq = liq; g.userData.remplir = (n) => { liq.scale.y = Math.max(0.0001, n * 0.04); liq.position.y = 0.002 + liq.scale.y / 2; }; return g; };
  const pc = portoir(3, { pas: 0.035 }); pc.position.set(0.04, H, 0.08); sc.add(pc);
  S.cuves = { quartz: cuve(Verre({ opacity: 0.18 }), 'Q'), verre: cuve(Verre({ opacity: 0.28, color: 0xd9f0e2 }), 'G'), ps: cuve(new THREE.MeshStandardMaterial({ color: 0xf3f6f8, transparent: true, opacity: 0.55, roughness: 0.25 }), 'PS') };
  Object.values(S.cuves).forEach((c, i) => { c.position.set(0.04 + pc.userData.x0 + i * 0.035, H + 0.006, 0.08); sc.add(c); });
  /* fioles : mère (100 mL), gamme (5 × 10 mL), échantillon (50 mL puis 10 mL) */
  S.fioles = {}; const mk = (cle, cap, x, z, nom) => { const f = fioleJaugee(cap); f.position.set(x, H, z); sc.add(f); f.userData.nom = nom; f.visible = false; S.fioles[cle] = f;
    const e = canevas(0.04, 0.016, 128, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d1b18'; g.font = `bold ${h * 0.6}px sans-serif`; g.textAlign = 'center'; g.fillText(nom, w / 2, h * 0.72); });
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.014), new THREE.MeshBasicMaterial({ map: e.t })); l.position.set(0, 0.012, f.userData.haut * 0 + 0.035); l.position.y = 0.02; l.position.z = 0.03 * Math.cbrt(cap / 100) + 0.001; f.add(l); return f; };
  mk('mere', 100, -0.86, -0.08, 'mère'); ['E1', 'E2', 'E3', 'E4', 'E5'].forEach((k, i) => mk(k, 10, -0.8 + i * 0.05, 0.1, k)); mk('ech50', 50, -0.56, -0.08, 'éch.'); mk('ech10', 10, -0.5, 0.1, 'éch. 1/10');
  /* flacons, pissette, papier optique */
  S.solvant = flaconReactif('Méthanol 50 %', { couleur: 0xdfe9ee, h: 0.16, r: 0.035, sous: 'v/v' }); S.solvant.position.set(-1.0, H, -0.25); sc.add(S.solvant);
  S.eau = flaconReactif('Eau purifiée', { couleur: 0xe6f0f6, h: 0.14, r: 0.03 }); S.eau.position.set(-0.92, H, -0.33); sc.add(S.eau);
  const p = pissette(); p.position.set(0.66, H, 0.08); sc.add(p);
  S.papier = boite(0.1, 0.03, 0.06, M(0xf1e7c8, { roughness: 0.9 }), [0.16, H + 0.015, 0.12], 0.003); sc.add(S.papier);
  S.ecran.set('accueil');
  R.activer(A.vue); A.regarder('ensemble');
}
/* écran du logiciel : 'accueil' | 'lecture' (A) | 'spectre' (courbe) | 'droite' (points + droite) */
let ECR = { mode: 'accueil' };
function dessinEcran(g, W, H, mode) {
  if (mode) ECR.mode = mode; const m = ECR.mode;
  g.fillStyle = '#eef2f6'; g.fillRect(0, 0, W, H); g.fillStyle = '#284b7a'; g.fillRect(0, 0, W, 54); g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.fillText('UV Lab · Lambda', 18, 37);
  g.font = '22px monospace'; g.fillText(ECR.lambda ? `λ = ${ECR.lambda} nm` : '', W - 220, 36);
  g.fillStyle = '#1d1b18';
  if (m === 'accueil') { g.font = '30px sans-serif'; g.fillText(ECR.texte || 'Appareil hors tension', 40, H / 2); return; }
  if (m === 'lecture') { g.font = '26px sans-serif'; g.fillText(ECR.titre || 'Mesure', 40, 110); g.font = 'bold 120px monospace'; g.fillText(ECR.A != null ? ECR.A.toFixed(3).replace('.', ',') : '—', 40, 280); g.font = '30px sans-serif'; g.fillText('A (absorbance)', 40, 340); if (ECR.texte) { g.font = '24px sans-serif'; g.fillStyle = '#a3361a'; g.fillText(ECR.texte, 40, 420); } return; }
  const x0 = 90, y0 = H - 70, w = W - 140, h = H - 170; g.strokeStyle = '#1d1b18'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 70); g.lineTo(x0, y0); g.lineTo(x0 + w, y0); g.stroke(); g.font = '20px monospace';
  if (m === 'spectre') { const L0 = ECR.l0 || 200, L1 = ECR.l1 || 400, Amax = ECR.amax || 1; g.fillText('A', 40, 90); g.fillText('λ (nm)', x0 + w - 70, y0 + 50);
    for (let l = L0; l <= L1; l += 50) { const x = x0 + (l - L0) / (L1 - L0) * w; g.fillText(String(l), x - 20, y0 + 26); }
    g.strokeStyle = '#5b3fa3'; g.lineWidth = 3; g.beginPath(); (ECR.points || []).forEach(([l, a], i) => { const x = x0 + (l - L0) / (L1 - L0) * w, y = y0 - Math.min(1.1, a / Amax) * h; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    if (ECR.curseur) { const x = x0 + (ECR.curseur - L0) / (L1 - L0) * w; g.strokeStyle = '#d04b2e'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x, 70); g.lineTo(x, y0); g.stroke(); g.setLineDash([]); } return; }
  if (m === 'droite') { const pts = ECR.pts || [], cmax = 24, amax = 1.2; g.fillText('A', 40, 90); g.fillText('C (µg/mL)', x0 + w - 120, y0 + 50); for (let c = 0; c <= cmax; c += 4) g.fillText(String(c), x0 + c / cmax * w - 10, y0 + 26);
    g.fillStyle = '#5b3fa3'; for (const [c, a] of pts) { g.beginPath(); g.arc(x0 + c / cmax * w, y0 - a / amax * h, 8, 0, 7); g.fill(); }
    if (ECR.reg) { g.strokeStyle = '#5b3fa3'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0 - ECR.reg.b / amax * h); g.lineTo(x0 + w, y0 - (ECR.reg.a * cmax + ECR.reg.b) / amax * h); g.stroke(); g.fillStyle = '#1d1b18'; g.font = '24px monospace'; g.fillText(`A = ${ECR.reg.a.toFixed(4)} C + ${ECR.reg.b.toFixed(4)}   R² = ${ECR.reg.r2.toFixed(4)}`, x0 + 20, 100); }
    if (ECR.ech != null) { g.strokeStyle = '#d04b2e'; g.setLineDash([6, 6]); const y = y0 - ECR.ech / amax * h; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); g.setLineDash([]); } }
}
const ecran = (o) => { Object.assign(ECR, o); S.ecran.set(o.mode); S.lcd && S.lcd.set(); };
const regression = (pts) => { const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0), sxx = pts.reduce((s, p) => s + p[0] * p[0], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0);
  const a = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - a * sx) / n, my = sy / n, ssr = pts.reduce((s, p) => s + (p[1] - (a * p[0] + b)) ** 2, 0), sst = pts.reduce((s, p) => s + (p[1] - my) ** 2, 0); return { a, b, r2: 1 - ssr / sst }; };

/* cuve dans le porte-cuve (animation) puis lecture */
async function mesurer(cle, C, titre, { bruit = 0.005, l = LMAX, retour = null, biais = null } = {}) {
  const f = S.fioles[cle], cu = S.cuves.quartz, p0 = cu.position.clone(), haut = V3(0, 0.09, 0);
  if (f) { const fp = f.position.y; await R.tween(0.35, (e) => { f.position.y = fp + 0.03 * Math.sin(e * Math.PI); }); }
  await Promise.all([A.regarder('appareil'), S.ouvrir(true)]);
  cu.userData.remplir(0.75); const dest = S.porte.clone().add(V3(0, -0.02, 0));
  await R.tween(0.8, (e) => { const k = Math.min(1, e * 1.4); cu.position.lerpVectors(p0, dest, e).add(haut.clone().multiplyScalar(Math.sin(e * Math.PI))); });
  await S.ouvrir(false); S.faisceau.visible = true;
  let a = Math.max(0, spectre(C, l) + (Math.random() - 0.5) * 2 * bruit); if (biais) a = Math.max(0, biais(a, C)); ecran({ mode: 'lecture', A: a, titre, texte: a > 1.5 ? 'Absorbance hors du domaine linéaire' : '' }); await R.attendre(0.7);
  S.faisceau.visible = false; await S.ouvrir(true);
  await R.tween(0.6, (e) => { cu.position.lerpVectors(dest, p0, e).add(haut.clone().multiplyScalar(Math.sin(e * Math.PI))); }); cu.userData.remplir(0); await S.ouvrir(false);
  if (retour) await A.regarder(retour); return a;
}

/* ---------- missions ---------- */
async function dosage(m, T) {
  const r = T.E.r, tene = 0.93 + r() * 0.12, masse = 9.8 + r() * 0.6, C0 = masse * 1000 / 100;   // µg/mL de la solution mère
  const CIBLES = [4, 8, 12, 16, 20], pts = []; let blanc = false, gestes = false, cuveOk = false;
  /* sans filet : ce qui a vraiment été fait, et son effet physique sur chaque absorbance lue */
  const SF = !!m.consequences, F = { pre: true, cuve: 'quartz', bal: false, eprM: false, eprG: false, v3: null, filtre: true, blanc: 'm', lam: LMAX, rince: true, eau: false, faces: true, n: 0, prec: 0 };
  const vM = SF ? 100 * (1 + (r() < 0.5 ? -1 : 1) * (0.02 + r() * 0.02)) : 100, eG = [0, 0, 0, 0, 0].map(() => (r() - 0.5) * 0.16);
  const biais = (a, C, k) => { if (!SF) return a; F.n++;
    if (!F.pre) a += 0.004 * F.n;                                          // lampe qui dérive : la ligne de base monte au fil des lectures
    if (F.cuve !== 'quartz') a += (r() - 0.5) * 0.06;                     // cuve qui absorbe : signal noyé, lecture instable (le blanc la retranche en moyenne)
    if (F.blanc === 'a') a += 0.045; else if (F.blanc === 'e') a += 0.012; // solvant non retranché : décalage constant (se compense par l'ordonnée à l'origine)
    if (!F.rince) a += 0.08 * (F.prec - a);                              // cuve non rincée : un peu de la solution d'avant
    if (F.eau) a *= 0.97;                                                  // eau restée dans la cuve : solution diluée
    if (!F.faces) a += 0.008 + r() * 0.012;                                // traces de doigts
    if (k === 'ech' && !F.filtre) a *= 1.07;                               // particules : diffusion de la lumière
    F.prec = a; return a; };
  const Cvrai = (c, i) => { if (!SF) return c; let x = c * (F.eprM ? 100 / vM : 1); if (F.bal) x *= masse / F.balAff; if (F.eprG) x *= 1 + eG[i]; if (i === 2 && F.v3) x *= F.v3 / (12 * 10 / (F.bal ? F.balAff * 10 : C0)); return x; };
  for (const f of Object.values(S.fioles)) f.visible = false; ecran({ mode: 'accueil', texte: 'Appareil hors tension', lambda: null });
  /* bilan « sans filet » : du résultat au geste. Liste les gestes qui ont réellement pesé sur les lectures. */
  const remonter = (pct, ditConforme) => {
    const vrai = tene * 100, vraiConf = vrai >= 90 && vrai <= 110, ecart = Math.abs(pct - vrai) < 0.05 ? 0 : pct - vrai, L = [];
    const de = { pre: ['Lampe non préchauffée', "la ligne de base a monté au fil des lectures : la pente de la droite est faussée, et l'échantillon, lu en dernier, porte la plus forte dérive : sa teneur est surestimée"],
      cuve: [`Cuve en ${F.cuve === 'ps' ? 'polystyrène' : 'verre'} à 238 nm`, "la cuve absorbe presque toute la lumière : les lectures deviennent instables et la droite perd sa précision"],
      bal: ['Balance au centième de gramme', `la pesée affichait ${F.balAff} mg pour ${fr(masse, 2)} mg réellement pesés : toutes les concentrations des étalons sont fausses de ${fr((masse / F.balAff - 1) * 100, 1)} %, et la teneur de l'échantillon d'autant en sens inverse${Math.abs(masse / F.balAff - 1) < 0.01 ? ' (ici, par chance, la pesée tombait presque sur 10 mg : une autre fois, l\'écart peut atteindre 50 %)' : ''}`],
      eprM: ['Éprouvette pour la solution mère', `volume réel ${fr(vM, 1)} mL au lieu de 100,0 : étalons ${vM < 100 ? 'plus' : 'moins'} concentrés qu'annoncé, teneur ${vM < 100 ? 'sous' : 'sur'}-estimée`],
      eprG: ['Éprouvette pour la gamme', "chaque étalon est faux de quelques pour cent, au hasard : la droite est moins bonne (R² plus faible) et la teneur incertaine"],
      v3: ['Volume de solution mère pour E3', "l'étalon du milieu n'a pas la concentration de son étiquette : il tire la droite"],
      filtre: ['Échantillon non filtré', "les particules diffusent la lumière : l'absorbance de l'échantillon, et donc sa teneur, sont surestimées d'environ 7 %"],
      blanc: [F.blanc === 'a' ? 'Zéro sur l\'air' : 'Zéro sur l\'eau', "l'absorbance du solvant s'ajoute à toutes les lectures, étalons compris : l'ordonnée à l'origine l'absorbe, l'effet sur la teneur est faible (erreur qui se compense)"],
      lam: [`Mesure à ${fr(F.lam, 0)} nm`, "étalons et échantillon sont lus à la même longueur d'onde : le résultat reste juste, mais la sensibilité baisse et l'effet d'un petit décalage de l'appareil augmente"],
      rince: ['Cuve non rincée avec la solution', "chaque lecture garde un peu de la solution d'avant ; l'échantillon, lu après l'étalon le plus concentré, est surestimé"],
      eau: ["Rinçage à l'eau entre deux étalons", "l'eau restée dilue chaque solution de quelques pour cent"],
      faces: ['Faces optiques touchées', "traces de doigts : quelques millièmes d'absorbance en plus, au hasard"] };
    const fautes = { pre: !F.pre, cuve: F.cuve !== 'quartz', bal: F.bal, eprM: F.eprM, eprG: F.eprG, v3: F.v3 != null && Math.abs(F.v3 - 12 * 10 / (F.bal ? F.balAff * 10 : C0)) / (12 * 10 / C0) > 0.03, filtre: !F.filtre, blanc: F.blanc !== 'm', lam: Math.abs(F.lam - LMAX) > 2, rince: !F.rince, eau: F.eau, faces: !F.faces };
    for (const [k, v] of Object.entries(fautes)) if (v) L.push(`<li><b>${de[k][0]}</b> — ${de[k][1]}.</li>`);
    const sort = ditConforme === vraiConf ? (vraiConf ? 'Le lot est libéré : c\'était la bonne décision.' : 'Le lot est bloqué : c\'était la bonne décision.')
      : ditConforme ? `<b>Vous avez libéré un lot non conforme.</b> Des gélules hors spécification partent chez les patients.` : `<b>Vous avez rejeté un lot conforme.</b> Le lot est détruit ou part en investigation (OOS) pour rien : coût, retard, rupture possible.`;
    const lu = pct >= 90 && pct <= 110, lecture = ditConforme !== lu ? `<p>Attention : votre propre résultat (${fr(pct, 1)} %) était ${lu ? 'dans' : 'hors de'} l'intervalle 90–110 %, et vous avez conclu « ${ditConforme ? 'conforme' : 'non conforme'} ». ${ditConforme === vraiConf ? 'Cette erreur de lecture compense ici, par hasard, l\'erreur de mesure : on ne peut pas compter dessus.' : ''}</p>` : '';
    return `<div class="bloc"><h3>Du résultat à la cause</h3><p>Teneur réelle du lot (connue du formateur) : <b>${fr(vrai, 1)} %</b>. Vous avez trouvé <b>${fr(pct, 1)} %</b>, soit un écart de ${ecart > 0 ? '+' : ''}${fr(ecart, 1)} point${Math.abs(ecart) >= 2 ? 's' : ''}.</p><p>${sort}</p>${lecture}
      ${L.length ? `<p>Ce qui a pesé sur vos lectures :</p><ul>${L.join('')}</ul>` : '<p>Aucun geste n\'a faussé vos lectures : l\'écart restant vient du bruit de l\'appareil et des arrondis.</p>'}
      <p class="petit">Au laboratoire, un résultat hors spécification ouvre une enquête (OOS) : on vérifie d'abord les calculs, puis les solutions, puis l'appareil, avant de mettre en cause le lot.</p></div>`;
  };
  await T.etapes([
    { titre: 'Mettre en route', sous: 'lampe deutérium', vue: 'appareil', aide: "Allumez l'appareil (cliquez le voyant, ou le bouton). La lampe UV (deutérium) doit chauffer avant de mesurer.", faire: async (z, fin) => {
      const bs = T.boutons(z, [{ t: 'Allumer', f: () => go() }]); const go = async () => { bs.forEach((b) => (b.disabled = true)); S.voyant.material.emissive.setHex(0x22c55e); S.on = true; S.lcd.set(); ecran({ mode: 'accueil', texte: 'Autotest… lampe deutérium allumée' });
        T.boutons(z, [{ t: 'Mesurer tout de suite', cls: 'moins', f: () => { F.pre = false; T.erreur('Mesure sans préchauffage', "La lampe deutérium dérive pendant les 20 à 30 premières minutes : la ligne de base et les absorbances bougent. On attend la stabilisation (ou on suit le temps indiqué par le fabricant).", 2); fin('Mesures lancées sans attendre.'); } },
          { t: 'Attendre 20 à 30 min (stabilisation)', cls: 'principal', f: async () => { ecran({ mode: 'accueil', texte: 'Préchauffage… (accéléré)' }); await R.attendre(1.2); ecran({ mode: 'accueil', texte: 'Prêt — lampe stable' }); fin('Lampe stabilisée.'); } }]); };
      A.clic({ v: S.voyant, i: S.inter }).then(() => { if (!bs[0].disabled) go(); }); } },
    { titre: 'Choisir les cuves', sous: 'trajet optique 1 cm', vue: 'cuves', aide: 'Mesure à 238 nm. Cliquez la cuve à utiliser (lettre gravée : Q, G, PS).', faire: async (z, fin) => {
      T.boutons(z, [{ t: 'Quartz (Q)', f: () => choix('quartz') }, { t: 'Verre optique (G)', f: () => choix('verre') }, { t: 'Plastique PS', f: () => choix('ps') }]);
      const choix = (k) => { if (cuveOk) return; cuveOk = true; F.cuve = k; if (k !== 'quartz') T.erreur(`Cuve en ${k === 'ps' ? 'polystyrène' : 'verre'} à 238 nm`, "Le verre et le polystyrène absorbent sous 300 à 340 nm : à 238 nm, on mesure la cuve, pas la solution. Cuves en quartz (silice) pour l'UV.", 4);
        T.journal('Cuves en quartz, trajet optique 1 cm'); fin('Quartz : transparent dès 190 nm.'); };
      A.clic(S.cuves).then((h) => choix(h.cle)); } },
    { titre: 'Solution mère étalon', sous: '≈ 100 µg/mL', vue: 'fioles', aide: "Spironolactone de référence (SCR). Pesez environ 10 mg et dissolvez dans le méthanol à 50 %, volume final 100 mL.", faire: async (z, fin) => {
      T.boutons(z, [{ t: 'Balance analytique (0,01 mg) + fiole jaugée 100 mL', cls: 'principal', f: () => ok() }, { t: 'Balance de précision (0,01 g) + fiole jaugée 100 mL', f: () => { F.bal = true; F.balAff = Math.round(masse / 10) * 10; T.erreur('Balance à 0,01 g pour 10 mg', "À 0,01 g près, 10 mg = 0,01 g : 100 % d'incertitude. Pour quelques milligrammes, balance analytique (0,01 mg, ou 0,1 mg au minimum).", 3); ok(); } },
        { t: 'Balance analytique + éprouvette 100 mL', f: () => { F.eprM = true; T.erreur('Éprouvette pour la solution étalon', "Une solution étalon se prépare en fiole jaugée (classe A) : l'éprouvette est trop imprécise pour un dosage.", 3); ok(); } }]);
      const ok = async () => { z.innerHTML = SF && F.bal ? `<p class="mono">Pesée : ${fr(F.balAff / 1000, 2)} g (balance au centième de gramme) dans une fiole de 100,0 mL</p>` : `<p class="mono">Pesée : ${fr(masse, 2)} mg dans une fiole de 100,0 mL</p>`; S.fioles.mere.visible = true; await A.regarder('fioles');
        const c = await T.saisie(z, 'Concentration de la solution mère :', 'µg/mL'); const C0a = SF && F.bal ? F.balAff * 10 : C0; if (Math.abs(c - C0a) / C0a > 0.01) T.erreur(`Concentration mère ${fr(c, 1)} µg/mL`, `${fr(masse, 2)} mg dans 100 mL = ${fr(masse, 2)} × 1000 / 100 = ${fr(C0, 1)} µg/mL.`, 2);
        const Cj = SF ? c : C0; T.journal(`Solution mère : ${fr(Cj, 1)} µg/mL`); fin(`C₀ = ${fr(Cj, 1)} µg/mL.`); }; } },
    { titre: "Gamme d'étalonnage", sous: '5 fioles de 10 mL', vue: 'fioles', aide: "Gamme à 4, 8, 12, 16 et 20 µg/mL dans des fioles jaugées de 10 mL, complétées au méthanol à 50 %. Quel volume de solution mère pour l'étalon E3 (12 µg/mL) ?", faire: async (z, fin) => {
      const v3 = 12 * 10 / C0; const v = await T.saisie(z, 'Volume de solution mère pour E3 :', 'mL'); if (SF) F.v3 = v; if (Math.abs(v - v3) / v3 > 0.03) T.erreur(`Volume pour E3 : ${fr(v, 2)} mL`, `C₁V₁ = C₂V₂ : V = 12 × 10 / ${fr(C0, 1)} = ${fr(v3, 2)} mL.`, 2);
      z.insertAdjacentHTML('beforeend', `<table class="tableau"><tr><th>Étalon</th><th>C (µg/mL)</th><th>V mère (mL)</th></tr>${CIBLES.map((c, i) => `<tr><td>E${i + 1}</td><td class="num">${c}</td><td class="num">${fr(c * 10 / C0, 3)}</td></tr>`).join('')}</table><p>Avec quoi prélevez-vous ces volumes ?</p>`);
      const d = document.createElement('div'); z.appendChild(d);
      T.boutons(d, [{ t: 'Pipette graduée de 2 mL (ou micropipette 1000 µL)', cls: 'principal', f: () => go() }, { t: 'Éprouvette graduée de 10 mL', f: () => { F.eprG = true; T.erreur('Éprouvette pour 0,4 à 2 mL', "Une éprouvette de 10 mL ne mesure pas 0,4 mL de façon juste : pipette graduée ou micropipette réglée et vérifiée.", 3); go(); } }]);
      const go = async () => { d.innerHTML = ''; for (const k of ['E1', 'E2', 'E3', 'E4', 'E5']) { S.fioles[k].visible = true; await R.attendre(0.12); } T.journal('Gamme : 4, 8, 12, 16, 20 µg/mL'); fin('Gamme prête.'); }; } },
    { titre: "Solution de l'échantillon", sous: '1 gélule → 50 mL → 1/10', vue: 'fioles', aide: "Le contenu de 20 gélules est pesé et mélangé ; une prise égale à la masse moyenne d'une gélule (5 mg de spironolactone attendus) est dissoute dans le méthanol à 50 % en fiole de 50 mL. La solution est trouble (excipients).", faire: async (z, fin) => {
      T.boutons(z, [{ t: 'Filtrer (filtre seringue 0,45 µm), éliminer les premiers millilitres', cls: 'principal', f: () => go(true) }, { t: 'Mesurer directement la solution trouble', f: () => go(false) }]);
      const go = async (filtre) => { F.filtre = filtre; if (!filtre) T.erreur('Solution trouble non filtrée', "Les particules diffusent la lumière : l'absorbance mesurée est surestimée. On filtre et on jette les premiers millilitres du filtrat (adsorption sur le filtre).", 3);
        S.fioles.ech50.visible = true; z.innerHTML = '<p>Puis 1,00 mL de cette solution est dilué en fiole de 10 mL.</p>'; const fd = await T.saisie(z, "Facteur de dilution total depuis la prise d'essai (volume en mL par gélule) :", 'mL');
        if (Math.abs(fd - 500) > 1) T.erreur(`Facteur de dilution : ${fr(fd, 0)}`, '50 mL puis 1/10 : la gélule est « diluée » dans 50 × 10 = 500 mL équivalents. Attendu : 5 mg / 500 mL = 10 µg/mL.', 2);
        S.fioles.ech10.visible = true; T.journal('Échantillon : 1 gélule → 50 mL → 1/10'); fin('Concentration attendue : 10 µg/mL (milieu de gamme).'); }; } },
    { titre: 'Blanc (zéro)', sous: 'même solvant', vue: 'appareil', aide: 'Remplissez la cuve de quartz pour faire le zéro à 238 nm.', faire: async (z, fin) => {
      T.boutons(z, [{ t: 'Méthanol à 50 % (le solvant des solutions)', cls: 'principal', f: () => go('m') }, { t: 'Eau purifiée', f: () => go('e') }, { t: 'Cuve vide (air)', f: () => go('a') }]);
      let parti = false; const go = async (k) => { if (parti) return; parti = true; z.querySelectorAll('button').forEach((b) => (b.disabled = true)); F.blanc = k; if (k !== 'm') T.erreur(k === 'e' ? 'Zéro sur l\'eau' : 'Zéro sur l\'air', "Le blanc contient tout sauf la substance dosée : même solvant (méthanol à 50 %), même type de cuve. Sinon l'absorbance du solvant est comptée avec celle de la spironolactone.", 3);
        blanc = true; ecran({ lambda: LMAX }); await mesurer(null, 0, 'Blanc : méthanol à 50 %', { bruit: 0 }); ecran({ mode: 'lecture', A: 0, titre: 'Zéro fait (blanc)' }); fin('Zéro fait.'); }; } },
    { titre: 'Spectre et longueur d\'onde', sous: '200 à 400 nm', vue: 'ecran', aide: "Enregistrez le spectre de l'étalon E3 (12 µg/mL), puis choisissez la longueur d'onde de mesure.", faire: async (z, fin) => {
      const pt = []; for (let l = 200; l <= 400; l += 2) pt.push([l, spectre(12, l)]); ecran({ mode: 'spectre', points: pt, l0: 200, l1: 400, amax: 0.8 });
      const l = await T.saisie(z, 'Longueur d\'onde de mesure :', 'nm'); if (SF && l >= 200 && l <= 400) F.lam = l; ecran({ mode: 'spectre', curseur: l });
      if (Math.abs(l - LMAX) > 2) T.erreur(`Mesure à ${fr(l, 0)} nm`, `On mesure au maximum d'absorption (${LMAX} nm) : sensibilité maximale et faible effet d'une petite erreur de longueur d'onde. À ${fr(l, 0)} nm, on est sur un flanc du pic${l < 215 ? ' (et près de la coupure du solvant)' : ''}.`, 2);
      const lm = SF ? F.lam : LMAX; ecran({ lambda: lm }); T.journal(`Mesure à ${fr(lm, 0)} nm`); fin(SF ? `λ = ${fr(lm, 0)} nm.` : `λ = ${LMAX} nm (maximum).`); } },
    { titre: 'Mesurer la gamme', sous: '5 étalons', vue: 'fioles', aide: 'Comment manipulez-vous la cuve entre deux solutions ? Cochez ce que vous faites, puis cliquez chaque fiole de la gamme (de E1 à E5).', faire: async (z, fin) => {
      const G = [['rince', 'Rincer la cuve 2 fois avec la solution suivante', true], ['3q', 'Remplir aux trois quarts', true], ['essuie', 'Essuyer les faces avec du papier optique', true], ['doigts', 'Tenir la cuve par les faces dépolies', true], ['eau', 'Rincer la cuve à l\'eau entre deux étalons, sans la sécher', false], ['plein', 'Remplir à ras bord', false]];
      z.innerHTML = G.map(([k, t]) => `<label style="display:block;font-size:.84rem"><input type="checkbox" data-k="${k}"> ${t}</label>`).join('');
      const d = document.createElement('div'); z.appendChild(d); T.boutons(d, [{ t: 'Commencer les mesures', cls: 'principal', f: async () => {
        const c = {}; z.querySelectorAll('input').forEach((i) => { c[i.dataset.k] = i.checked; i.disabled = true; }); d.innerHTML = ''; F.rince = !!c.rince; F.eau = !!c.eau; F.faces = !!(c.essuie && c.doigts);
        if (!c.rince) T.erreur('Cuve non rincée avec la solution', "Il reste la solution précédente dans la cuve : on la rince avec un peu de la solution à mesurer (deux fois), puis on la remplit.", 2);
        if (c.eau) T.erreur("Rinçage à l'eau entre deux étalons", "L'eau restée dans la cuve dilue l'étalon suivant ; on rince avec la solution elle-même.", 1);
        if (!c['3q'] || c.plein) T.erreur('Niveau de remplissage', "Aux trois quarts : le faisceau traverse la solution, sans débordement sur les faces optiques.", 1);
        if (!c.essuie || !c.doigts) T.erreur('Faces optiques', "Traces de doigts ou gouttes sur les faces transparentes : elles absorbent et diffusent la lumière. On tient la cuve par les faces dépolies et on essuie au papier optique.", 2);
        gestes = true;
        for (const [i, k] of ['E1', 'E2', 'E3', 'E4', 'E5'].entries()) { T.annonce(`Cliquez la fiole ${k}`); await A.clic({ [k]: S.fioles[k] }); const a = await mesurer(k, Cvrai(CIBLES[i], i) * (1 + (Math.random() - 0.5) * 0.006), `Étalon ${k} — ${CIBLES[i]} µg/mL`, { retour: i < 4 ? 'fioles' : null, l: F.lam, biais: (x) => biais(x, CIBLES[i], k) }); pts.push([CIBLES[i], a]); T.journal(`${k} : A = ${fr(a, 3)}`); }
        const rg = regression(pts); ecran({ mode: 'droite', pts, reg: rg }); A.regarder('ecran');
        fin(`<table class="tableau"><tr><th>Étalon</th><th>C</th><th>A</th></tr>${pts.map((p, i) => `<tr><td>E${i + 1}</td><td class="num">${p[0]}</td><td class="num">${fr(p[1], 3)}</td></tr>`).join('')}</table><p class="mono">A = ${fr(rg.a, 4)}·C + ${fr(rg.b, 4)} ; R² = ${fr(rg.r2, 4)}</p>`); } }]); } },
    { titre: "Mesurer l'échantillon", sous: 'dans la gamme ?', vue: 'fioles', aide: "Cliquez la fiole « éch. 1/10 ».", faire: async (z, fin) => {
      if (!blanc) T.erreur('Pas de blanc', 'Le zéro est fait avant les mesures.', 2);
      T.annonce('Cliquez la fiole « éch. 1/10 »');
      await A.clic({ e: S.fioles.ech10 }); const Ce = tene * 10, a = await mesurer('ech10', Ce, 'Échantillon (1/10)', { l: F.lam, biais: (x) => biais(x, Ce, 'ech') }); T.E.q.Ae = a; const rg = regression(pts); T.E.q.rg = rg; ecran({ mode: 'droite', pts, reg: rg, ech: a }); A.regarder('ecran');
      T.journal(`Échantillon : A = ${fr(a, 3)}`); fin(`A échantillon = ${fr(a, 3)} (entre E${a < pts[2][1] ? '2' : '3'} et E${a < pts[2][1] ? '3' : '4'} : dans la gamme).`); } },
    { titre: 'Calculer la teneur', sous: 'mg par gélule', vue: 'ecran', aide: 'Avec la droite affichée, calculez la concentration de la solution mesurée, puis la masse de spironolactone par gélule.', faire: async (z, fin) => {
      const { a, b } = T.E.q.rg, Cm = (T.E.q.Ae - b) / a, mg = Cm * 500 / 1000;
      const c = await T.saisie(z, 'Concentration mesurée :', 'µg/mL'); if (Math.abs(c - Cm) / Cm > 0.02) T.erreur(`Concentration ${fr(c, 2)} µg/mL`, `C = (A − b) / a = (${fr(T.E.q.Ae, 3)} − ${fr(b, 4)}) / ${fr(a, 4)} = ${fr(Cm, 2)} µg/mL.`, 2);
      const t = await T.saisie(z, 'Spironolactone par gélule :', 'mg'); if (Math.abs(t - mg) / mg > 0.02) T.erreur(`Teneur ${fr(t, 2)} mg`, `${fr(Cm, 2)} µg/mL × 500 mL = ${fr(Cm * 500, 0)} µg = ${fr(mg, 2)} mg par gélule.`, 2);
      const pct = mg / 5 * 100; z.insertAdjacentHTML('beforeend', `<p>Soit <b>${fr(pct, 1)} %</b> de la teneur annoncée (5 mg). Conclusion ?</p>`); const dd = document.createElement('div'); z.appendChild(dd);
      const conf = pct >= 90 && pct <= 110;
      T.boutons(dd, [{ t: 'Conforme (90 à 110 %)', f: () => concl(true) }, { t: 'Non conforme', f: () => concl(false) }]);
      const concl = (oui) => { dd.innerHTML = ''; if (oui !== conf) T.erreur('Conclusion', `Teneur ${fr(pct, 1)} % : ${conf ? 'dans' : 'hors de'} l'intervalle 90–110 % retenu pour ce lot.`, 2);
        T.E.q.resultat = `Teneur moyenne : ${fr(mg, 2)} mg/gélule (${fr(pct, 1)} %) — ${conf ? 'conforme' : 'non conforme'}.`;
        if (SF) T.E.q.extra = remonter(pct, oui);
        fin(T.E.q.resultat); }; } },
  ]);
}

async function controle(m, T) {
  const r = T.E.r, ecart = [0.2 + r() * 0.3, -0.3 + r() * 0.4, r() < 0.5 ? 1.6 + r() * 0.5 : 0.4, -1 + r() * 2], pics = [241.15, 287.15, 361.5, 536.3], tol = [1, 1, 1, 3];
  const mes = pics.map((p, i) => Math.round((p + ecart[i]) * 10) / 10), horsTol = mes.map((x, i) => Math.abs(x - pics[i]) > tol[i]);
  ecran({ mode: 'accueil', texte: 'Contrôle de l\'appareil' }); for (const f of Object.values(S.fioles)) f.visible = false;
  await T.etapes([
    { titre: "Exactitude des longueurs d'onde", sous: "filtre d'oxyde d'holmium", vue: 'ecran', aide: "Spectre du filtre d'holmium enregistré. Pour chaque pic, comparez la position mesurée à la valeur de référence (tolérance ± 1 nm dans l'UV, ± 3 nm dans le visible).", faire: async (z, fin) => {
      const pt = []; for (let l = 220; l <= 600; l += 1) pt.push([l, 0.15 + mes.reduce((s, p) => s + 0.7 * Math.exp(-(((l - p) / 4) ** 2)), 0)]); ecran({ mode: 'spectre', points: pt, l0: 220, l1: 600, amax: 1.1, lambda: null });
      z.innerHTML = `<table class="tableau"><tr><th>Référence</th><th>Mesuré</th><th>Tolérance</th><th>Conforme ?</th></tr>${pics.map((p, i) => `<tr><td class="num">${fr(p, 2)} nm</td><td class="num">${fr(mes[i], 1)} nm</td><td class="num">± ${tol[i]} nm</td><td><select data-i="${i}"><option value="">—</option><option value="o">oui</option><option value="n">non</option></select></td></tr>`).join('')}</table>`;
      const d = document.createElement('div'); z.appendChild(d); T.boutons(d, [{ t: 'Valider', cls: 'principal', f: () => { const s = [...z.querySelectorAll('select')]; if (s.some((x) => !x.value)) { T.annonce('Répondez pour chaque pic.', 'erreur'); return; }
        s.forEach((x, i) => { x.disabled = true; if ((x.value === 'n') !== horsTol[i]) T.erreur(`Pic à ${fr(pics[i], 2)} nm`, `Écart ${fr(mes[i] - pics[i], 1)} nm pour une tolérance de ± ${tol[i]} nm : ${horsTol[i] ? 'hors tolérance' : 'conforme'}.`, 2, 'pic' + i); });
        d.innerHTML = ''; T.E.q.lam = horsTol.some(Boolean); fin(horsTol.some(Boolean) ? "Un pic hors tolérance : l'appareil n'est pas utilisable en l'état." : 'Longueurs d\'onde conformes.'); } }]); } },
    { titre: "Exactitude de l'absorbance", sous: 'dichromate de potassium, 257 nm', vue: 'ecran', aide: "Solution de dichromate de potassium (60 mg/L en acide perchlorique 0,005 M). Absorbance spécifique mesurée à 257 nm : 144,9. Valeur attendue : 144,5 (tolérance 142,8 à 146,2).", faire: async (z, fin) => {
      ecran({ mode: 'lecture', A: 0.869, titre: 'Dichromate 60 mg/L — 257 nm', lambda: 257 });
      T.boutons(z, [{ t: 'Conforme', f: () => fin('Absorbance conforme (144,9 dans 142,8–146,2).') }, { t: 'Non conforme', f: () => { T.erreur('Absorbance', '144,9 est dans l\'intervalle 142,8–146,2 : conforme.', 2); fin('Absorbance conforme.'); } }]); } },
    { titre: 'Décision', sous: 'avant les dosages', vue: 'ensemble', aide: "Que faites-vous avant de lancer la série de dosages ?", faire: async (z, fin) => {
      const hors = T.E.q.lam; T.boutons(z, [{ t: hors ? "Appareil hors service : étiqueter, prévenir, faire intervenir le fournisseur ; pas de dosage" : 'Appareil conforme : enregistrer le contrôle et lancer les dosages', cls: '', f: () => go(true) },
        { t: hors ? 'Lancer quand même : l\'écart est faible' : 'Refaire le contrôle par précaution avant chaque mesure', f: () => go(false) }].sort(() => Math.random() - 0.5));
      const go = (ok) => { if (!ok) T.erreur('Décision', hors ? "Un appareil hors tolérance ne sert pas aux mesures libératoires : résultats invalides. On le met hors service et on trace l'écart." : "Le contrôle se fait à la fréquence prévue (début de série, périodique), pas avant chaque mesure.", 3);
        T.E.q.resultat = hors ? "Contrôle non conforme : appareil hors service." : 'Contrôle conforme : appareil utilisable.'; fin(T.E.q.resultat); }; } },
  ]);
}

/* ---------- démarrage ---------- */
let T;
(async () => {
  try { await scene(); } catch (e) { console.error(e); }
  $('#chargement').hidden = true;
  T = creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => A && A.regarder(k), demarrer: (m, t) => (m.id.startsWith('dosage') ? dosage(m, t) : controle(m, t)) });
  T.vue('ensemble'); window.__spectro = { T, A, S, THREE, pret: true };
})();
