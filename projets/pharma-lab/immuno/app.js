/* ED d'immunologie (UE4 IIB, DFGSP3) en 3D : maquettes du CMH I et II (domaines, sillon, peptide), voies de présentation
   endogène, exogène et cross-présentation sur une cellule en coupe, anticorps IgG (Fab, Fc, charnière, fragments papaïne/pepsine,
   sérothérapie, mécanismes effecteurs), nomenclature des anticorps monoclonaux. Les réponses reprennent l'ED de l'enseignant. */
import { creerRendu } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, boite } from '../commun/outils3d.js';
import { page, creerTP, $, melanger } from '../commun/tp.js';
import { construireCellule } from './cellule3d.js';

const VUES = { ensemble: ['Paillasse', 'maquettes moléculaires'], cmh: ['CMH I et II', 'maquettes'], cmh1: ['CMH I', 'domaines et sillon'], sillon: ['Sillon du CMH I', 'vue de dessus'], cmh2: ['CMH II', 'domaines et sillon'], cellule: ['Cellule en coupe', 'voies de présentation'], igg: ['IgG', 'maquette d\'anticorps'] };
page({ pastille: 'IMM', couleur: '#b5475b', titre: 'Immunologie — ED en 3D', sous: 'CMH, présentation de l\'antigène, anticorps et immunothérapies · DFGSP3 UE4 IIB', vues: VUES });
const SOURCES = ['ED d\'immunologie UE4 IIB DFGSP3, Université Paris Cité (fiches de l\'enseignant : CMH, immunothérapie, auto-immunité, immunité innée et adaptative)',
  'Cellule en coupe : modèle « Life on the inside — Micro Atlas » de l\'enseignant (biochimie.html), rendu porté vers three.js',
  'Structures de référence (RCSB PDB) : HLA-A2 1HSA, HLA-DR1 1DLH, IgG1 entière 1HZH — les maquettes sont schématiques',
  'OMS, INN : dénomination des anticorps monoclonaux (-omab, -ximab, -zumab, -umab ; nouveau schéma 2021 : -tug, -bart, -mig, -ment)'];
const MISSIONS = [
  { id: 'cmh', icone: '🧬', titre: 'Architecture du CMH I et II', court: 'domaines, sillon, peptide', resume: 'Identifiez les domaines du CMH I et du CMH II sur les maquettes, placez un peptide dans le sillon, puis répondez au vrai/faux de l\'ED.', rappel: '<p>CMH I : chaîne α (α1, α2, α3) + β2-microglobuline ; sillon fermé, peptide de 8 à 10 AA ; LT CD8⁺. CMH II : chaînes α et β membranaires ; sillon ouvert, 12 à 25 AA ; LT CD4⁺.</p>' },
  { id: 'endo', icone: '🦠', titre: 'Voie endogène (CMH I)', court: 'protéasome, TAP, RE, surface', resume: 'Suivez une protéine virale cytosolique jusqu\'à sa présentation au LT CD8⁺ en cliquant les compartiments dans l\'ordre.', rappel: '<p>Cytosol → protéasome → TAP → RE (calréticuline, tapasine) → Golgi → membrane → TCR du LT CD8⁺.</p>' },
  { id: 'exo', icone: '🍽', titre: 'Voie exogène (CMH II)', court: 'endocytose, chaîne invariante, CLIP, HLA-DM', resume: 'Suivez un antigène bactérien endocyté jusqu\'au LT CD4⁺, avec la chaîne invariante et l\'échange CLIP/peptide.', rappel: '<p>Endocytose → endosome/lysosome (peptides 12-25 AA) ; dans le RE, Ii bloque le sillon → CLIP → échange par HLA-DM → membrane → LT CD4⁺.</p>' },
  { id: 'cross', icone: '🔀', titre: 'Cross-présentation (cDC1)', court: 'antigène exogène sur le CMH I', resume: 'Une cellule dendritique cDC1 phagocyte une cellule tumorale morte et présente ses antigènes au LT CD8⁺.', rappel: '<p>Phagosome → échappement vers le cytosol → protéasome → TAP → RE → CMH I → LT CD8⁺.</p>' },
  { id: 'ac', icone: '🧪', titre: 'Anticorps, sérothérapie et effecteurs', court: 'Fab, Fc, papaïne, pepsine, Viperfav®, ADCC', resume: 'Identifiez les régions de l\'IgG, coupez-la par la papaïne et la pepsine, expliquez le Viperfav® et les mécanismes effecteurs, classez les immunothérapies.', rappel: '<p>Papaïne : 2 Fab + Fc. Pepsine : F(ab\')₂ (Fc dégradé). Neutralisation : Fab suffit. ADCC : Fc ↔ CD16 (NK). Complément : C1q sur le CH2.</p>' },
  { id: 'nomen', icone: '🏷', titre: 'Nomenclature des anticorps monoclonaux', court: '-omab, -ximab, -zumab, -umab', resume: 'Reconnaissez l\'origine d\'un anticorps à son nom : la maquette se colore selon la part murine.', rappel: '<p>-omab : murin · -ximab : chimérique (domaines V murins) · -zumab : humanisé (CDR murins) · -umab : humain.</p>' },
];

/* ---------- scène ---------- */
const R = creerRendu($('#scene')); let A, S = {};
const ROUGE = 0xc8463c, JAUNE = 0xe8c547, BLEU = 0x3d6fd6, CYAN = 0x2c9d9a, VIOLET = 0x7a4fb3;
const ell = (rx, ry, rz, m, p) => { const x = mesh(new THREE.SphereGeometry(1, 24, 16), m, p); x.scale.set(rx, ry, rz); return x; };
/* hélice α : ruban enroulé autour d'un axe (points de l'axe en local) */
function helice(axe, coul, { r = 0.007, tours = 5 } = {}) {
  const c = new THREE.CatmullRomCurve3(axe), pts = [], N = 160;
  for (let i = 0; i <= N; i++) { const t = i / N, p = c.getPointAt(t), tg = c.getTangentAt(t), n = V3(0, 1, 0).cross(tg).normalize(), b = tg.clone().cross(n); const a = t * tours * Math.PI * 2; pts.push(p.clone().addScaledVector(n, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a))); }
  const g = new THREE.Group(); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.0032, 8), M(coul, { roughness: 0.35 })));
  g.add(mesh(new THREE.TubeGeometry(c, 40, r * 0.9, 10), new THREE.MeshStandardMaterial({ color: coul, transparent: true, opacity: 0.25, depthWrite: false }))); return g;
}
/* brin β : flèche plate */
function brin(L, coul) { const s = new THREE.Shape(); s.moveTo(0, -0.004); s.lineTo(L - 0.012, -0.004); s.lineTo(L - 0.012, -0.008); s.lineTo(L, 0); s.lineTo(L - 0.012, 0.008); s.lineTo(L - 0.012, 0.004); s.lineTo(0, 0.004); s.closePath();
  const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }), M(coul, { roughness: 0.45 })); return m; }
function etiq(txt, { w = 0.1, coul = '#1d1b18', fond = 'rgba(255,253,246,0.92)' } = {}) {
  const m = A.texte(w, w * 0.24, (g, W, H) => { g.fillStyle = fond; g.fillRect(0, 0, W, H); g.strokeStyle = coul; g.lineWidth = 3; g.strokeRect(1, 1, W - 2, H - 2); g.fillStyle = coul; g.font = `600 ${H * 0.55}px "IBM Plex Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H * 0.54); }, 512);
  m.renderOrder = 5; m.material.depthTest = false; m.visible = false; return m;
}
function membrane(l = 0.3, p = 0.2) {
  const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(l, 0.012, p), M(0xf0d9a8, { roughness: 0.8 }), [0, 0.006, 0])); g.add(mesh(new THREE.BoxGeometry(l, 0.006, p), M(0xd9a441, { roughness: 0.6 }), [0, 0.015, 0])); g.add(mesh(new THREE.BoxGeometry(l, 0.006, p), M(0xd9a441, { roughness: 0.6 }), [0, -0.003, 0])); return g;
}
/* maquette de CMH : classe 1 ou 2 ; parties cliquables dans g.userData.parts */
function cmh(classe) {
  const g = new THREE.Group(), P = {}, Y = 0.205, z = 0.024; g.add(membrane()); const add = (k, o) => { (P[k] = P[k] || new THREE.Group()).add(o); g.add(P[k]); };
  const c1 = classe === 1 ? ROUGE : ROUGE, c2 = classe === 1 ? ROUGE : CYAN;
  /* plancher : 8 brins β */
  for (let i = 0; i < 8; i++) { const b = brin(0.07, i < 4 || classe === 1 ? (classe === 1 ? JAUNE : 0xe0a83a) : 0x7cc6b6); b.rotation.set(-Math.PI / 2, 0, (i % 2 ? -1 : 1) * Math.PI / 2); b.position.set(-0.05 + i * 0.0142, Y - 0.013, (i % 2 ? -1 : 1) * 0.035); add('plancher', b); }
  /* hélices : fermées aux extrémités pour la classe I */
  const ferme = classe === 1 ? 0.012 : -0.004;
  add('helices', helice([V3(-0.068, Y, z - ferme), V3(-0.03, Y + 0.002, z), V3(0.03, Y + 0.002, z), V3(0.068, Y, z - ferme * 0.6)], c1));
  add(classe === 1 ? 'helices' : 'helicesB', helice([V3(-0.068, Y, -z + ferme * 0.6), V3(-0.03, Y + 0.002, -z), V3(0.03, Y + 0.002, -z), V3(0.068, Y, -z + ferme)], c2));
  if (classe === 1) { [-1, 1].forEach((s) => add('helices', ell(0.007, 0.007, 0.007, M(0x9c2f28), [s * 0.072, Y + 0.004, 0]))); }   /* résidus Tyr qui ferment le sillon */
  if (classe === 1) {
    add('a3', ell(0.032, 0.038, 0.026, M(0xd76a5f, { roughness: 0.6 }), [0.025, 0.11, 0.0]));
    add('b2m', ell(0.03, 0.034, 0.026, M(BLEU, { roughness: 0.55 }), [-0.035, 0.115, 0.012]));
    add('tm', mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10), M(0xb7473e), [0.03, 0.035, 0]));
  } else {
    add('a2', ell(0.03, 0.036, 0.026, M(0xd76a5f, { roughness: 0.6 }), [0.03, 0.11, 0.012]));
    add('b2', ell(0.03, 0.036, 0.026, M(0x56b9b5, { roughness: 0.6 }), [-0.03, 0.11, -0.012]));
    add('tm', mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10), M(0xb7473e), [0.035, 0.035, 0.01])); add('tm', mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 10), M(0x2c8c88), [-0.035, 0.035, -0.01]));
  }
  g.userData = { parts: P, Y }; return g;
}
/* peptide : n résidus, ancrages colorés */
function peptide(n, ancres = []) { const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(ell(0.0058, 0.0058, 0.0058, M(ancres.includes(i) ? 0x1f7a4d : 0x6fcf97, { roughness: 0.4 }), [(i - (n - 1) / 2) * 0.0135, 0, 0])); return g; }
/* maquette d'IgG : bras (Fab) gauche/droite, charnière, Fc ; domaines nommés */
function igg() {
  const g = new THREE.Group(), D = {}, lourd = M(BLEU, { roughness: 0.5 }), leger = M(0x8fb8f0, { roughness: 0.5 });
  const dom = (k, m, p, par) => { const x = ell(0.021, 0.027, 0.019, m.clone(), p); x.userData.k = k; (D[k] = D[k] || []).push(x); par.add(x); return x; };
  const fc = new THREE.Group(); g.add(fc); [-1, 1].forEach((s) => { dom('CH3', lourd, [s * 0.022, 0.05, 0], fc); dom('CH2', lourd, [s * 0.024, 0.11, 0], fc); });
  const ch = new THREE.Group(); g.add(ch); [-1, 1].forEach((s) => ch.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.035, 8), M(0x2f55a8), [s * 0.012, 0.155, 0]))); ch.add(mesh(new THREE.BoxGeometry(0.03, 0.004, 0.004), M(JAUNE), [0, 0.158, 0]));   /* charnière + ponts disulfure */
  const bras = [-1, 1].map((s) => { const b = new THREE.Group(); b.position.set(s * 0.016, 0.172, 0); b.rotation.z = -s * 0.72; g.add(b);
    dom('CH1', lourd, [-s * 0.013, 0.03, 0], b); dom('VH', lourd, [-s * 0.013, 0.083, 0], b); dom('CL', leger, [s * 0.026, 0.03, 0.004], b); dom('VL', leger, [s * 0.026, 0.083, 0.004], b);
    b.add(mesh(new THREE.BoxGeometry(0.03, 0.003, 0.003), M(JAUNE), [s * 0.006, 0.012, 0]));
    const cdr = new THREE.Group(); [[-s * 0.013, 0.112], [s * 0.026, 0.112]].forEach(([x, y]) => [-0.008, 0, 0.008].forEach((dz) => cdr.add(ell(0.0048, 0.0048, 0.0048, M(0xe0a83a), [x + dz * 0.7, y, dz])))); cdr.children.forEach((c) => (c.userData.k = 'CDR')); D.CDR = (D.CDR || []).concat(cdr.children); b.add(cdr);
    return b; });
  const lab = (t, p) => { const e = etiq(t, { w: 0.06 }); e.position.set(...p); g.add(e); return e; };
  g.userData = { D, fc, ch, bras, labels: { fab: lab('Fab', [-0.1, 0.27, 0.03]), fc: lab('Fc', [0.075, 0.08, 0.03]), ch: lab('charnière', [0.085, 0.16, 0.03]) },
    couleur: (type) => { const mur = 0xe08a3c; for (const [k, l] of Object.entries(D)) l.forEach((x) => { const base = k === 'CDR' ? 0xe0a83a : /L$/.test(k) ? 0x8fb8f0 : BLEU; const murin = type === 'omab' || (type === 'ximab' && /^V/.test(k)) || ((type === 'zumab' || type === 'ximab') && k === 'CDR'); x.material.color.setHex(murin ? (k === 'CDR' ? 0xc0571f : mur) : k === 'CDR' && type ? 0x7fbf6a : base); }); },
    reset: () => { fc.position.set(0, 0, 0); fc.scale.setScalar(1); fc.visible = true; ch.position.set(0, 0, 0); ch.visible = true; bras.forEach((b, i) => { b.position.set((i ? 1 : -1) * 0.016, 0.172, 0); }); } };
  return g;
}
/* cellule en coupe : modèle détaillé de Tice (biochimie.html, cellule3d.js), posé sur la paillasse ; repères cliquables invisibles */
const EC = 0.04;   /* 1 unité du modèle = 4 cm */
function cellule() {
  const g = new THREE.Group(), mod = construireCellule(THREE); mod.scale.setScalar(EC); g.add(mod); const P = mod.userData.reperes, O = {};
  const pt = (p) => V3(p[0] * EC, p[1] * EC, p[2] * EC);
  const fantome = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  const zone = (k, pts, r) => { const z = new THREE.Group(); (Array.isArray(pts[0]) ? pts : [pts]).forEach((q) => { const f = mesh(new THREE.SphereGeometry(r * EC, 12, 8), fantome, pt(q).toArray()); f.castShadow = f.receiveShadow = false; z.add(f); }); O[k] = z; g.add(z); return z; };
  const [ax, ay, az] = P.axes, bord = (ang, k = 1, dy = -0.25) => { const lat = Math.asin(Math.min(1, (P.cut + dy) / ay)); return [ax * Math.cos(lat) * Math.cos(ang) * k, (P.cut + dy), az * Math.cos(lat) * Math.sin(ang) * k]; };
  zone('noyau', P.noyau, 1.5); zone('re', P.re, 0.45); zone('golgi', P.golgi, 0.95); zone('proteasome', P.proteasome, 0.45);
  zone('endosome', [P.endosomePrecoce, P.endosomeTardif], 0.42); zone('lysosome', P.lysosome, 0.65);
  /* TAP (absent du modèle) : transporteur sur la membrane du RE */
  const tapP = P.tap; g.add(mesh(new THREE.CylinderGeometry(0.11 * EC, 0.11 * EC, 0.36 * EC, 12), M(0x4a2c6e, { emissive: 0x2a0c4e, emissiveIntensity: 0.5 }), pt(tapP).toArray())); zone('tap', tapP, 0.35);
  /* CMH I et II à la membrane (bord de la coupe), LT et bactérie à l'extérieur */
  const s1 = bord(0.75), s2 = bord(2.35);
  const cmhM = (p, c) => { const m = new THREE.Group(); m.position.copy(pt(p)); m.add(mesh(new THREE.SphereGeometry(0.2 * EC, 14, 10), M(c, { emissive: c, emissiveIntensity: 0.25 }), [0, 0.12 * EC, 0])); m.add(mesh(new THREE.CylinderGeometry(0.05 * EC, 0.05 * EC, 0.4 * EC, 8), M(c), [0, -0.1 * EC, 0])); g.add(m); };
  cmhM(s1, ROUGE); cmhM(s2, CYAN); zone('surface1', s1, 0.4); zone('surface2', s2, 0.4);
  const ext = (k, p, r, c) => { const m = ell(r * EC, r * EC, r * EC, M(c, { roughness: 0.55 }), pt(p).toArray()); g.add(m); O[k] = m; return m; };
  ext('cd8', bord(0.75, 1.2, -0.3), 0.7, VIOLET); ext('cd4', bord(2.35, 1.2, -0.3), 0.7, 0x3c9c5a);
  const bac = ell(0.85 * EC, 0.38 * EC, 0.38 * EC, M(0xb9783a, { roughness: 0.6 }), pt(bord(1.1, 1.16, -0.6)).toArray()); g.add(bac); O.bacterie = bac;
  const nom = { noyau: 'noyau', re: 'RE', tap: 'TAP', golgi: 'Golgi', proteasome: 'protéasome', endosome: 'endosome', lysosome: 'lysosome', surface1: 'CMH I', surface2: 'CMH II', cd8: 'LT CD8⁺', cd4: 'LT CD4⁺', bacterie: 'bactérie' };
  const ou = (k) => { const o = O[k]; if (o.isGroup && o.children.length) { const c = V3(0, 0, 0); o.children.forEach((x) => c.add(x.position)); return c.multiplyScalar(1 / o.children.length).add(V3(0, 0.012, 0)); } return o.position.clone().add(V3(0, 0.012, 0)); };
  const L = {}; for (const [k, t] of Object.entries(nom)) { const e = etiq(t, { w: 0.06 }), p = ou(k); e.position.set(p.x, Math.max(p.y, P.cut * EC) + (k === 'tap' ? 0.06 : 0.035), p.z); e.onBeforeRender = (r, sc, cam) => e.quaternion.copy(cam.quaternion); g.add(e); L[k] = e; }
  const paquet = ell(0.009, 0.009, 0.009, M(0xf2994a, { emissive: 0xc05a00, emissiveIntensity: 0.8 }), [0, 0, 0]); paquet.visible = false; paquet.renderOrder = 6; paquet.material.depthTest = false; g.add(paquet);
  g.userData = { O, L, paquet, ou, nom, cytosol: pt([P.re[3][0] + 0.6, P.re[3][1] + 0.3, P.re[3][2] + 0.8]) }; return g;
}

async function scene() {
  A = await atelier(R, { vues: {
    ensemble: [V3(0, 1.75, 1.75), V3(0, 1.1, -0.1)], cmh: [V3(-0.55, 1.36, 0.62), V3(-0.55, 1.05, 0)], cmh1: [V3(-0.6, 1.26, 0.42), V3(-0.72, 1.04, 0)], sillon: [V3(-0.72, 1.4, 0.1), V3(-0.72, 1.11, 0)],
    cmh2: [V3(-0.28, 1.26, 0.42), V3(-0.38, 1.04, 0)], cellule: [V3(0.2, 1.56, 0.58), V3(0.18, 0.97, -0.1)], igg: [V3(0.9, 1.28, 0.85), V3(0.86, 1.12, 0)] } });
  const { scene: sc, H } = A;
  S.cmh1 = cmh(1); S.cmh1.position.set(-0.72, H, 0); sc.add(S.cmh1); S.cmh2 = cmh(2); S.cmh2.position.set(-0.38, H, 0); sc.add(S.cmh2);
  const lab1 = etiq('CMH I', { w: 0.08 }); lab1.visible = true; lab1.position.set(-0.72, H + 0.3, -0.12); sc.add(lab1); const lab2 = etiq('CMH II', { w: 0.08 }); lab2.visible = true; lab2.position.set(-0.38, H + 0.3, -0.12); sc.add(lab2);
  S.pep9 = peptide(9, [1, 8]); /* peptides posés à gauche du CMH I, rangés dans l'axe z */ S.pep9.position.set(-0.97, H + 0.012, -0.03); sc.add(S.pep9); S.pep15 = peptide(15, [3, 6, 8, 11]); S.pep15.position.set(-0.97, H + 0.012, 0.04); sc.add(S.pep15);
  S.cel = cellule(); S.cel.position.set(0.18, H + 3.4 * EC, -0.13); sc.add(S.cel);
  S.igg = igg(); S.igg.position.set(0.86, H + 0.02, 0); S.igg.scale.setScalar(1.3); sc.add(S.igg); sc.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 30), M(0x2b2d2f), [0.86, H + 0.01, 0]));
  /* venin (toxine), NK et C1q pour les mécanismes effecteurs */
  S.toxine = new THREE.Group(); S.toxine.add(ell(0.018, 0.018, 0.018, M(0x6b8e23))); for (let i = 0; i < 10; i++) { const d = V3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const c = mesh(new THREE.ConeGeometry(0.004, 0.014, 6), M(0x556b2f)); c.position.copy(d.clone().multiplyScalar(0.02)); c.quaternion.setFromUnitVectors(V3(0, 1, 0), d); S.toxine.add(c); }
  S.toxine.position.set(0.7, H + 0.36, 0.02); S.toxine.visible = false; sc.add(S.toxine);
  S.nk = ell(0.06, 0.06, 0.05, M(0x9b59b6, { roughness: 0.6 }), [1.09, H + 0.1, 0.0]); S.nk.visible = false; sc.add(S.nk);
  S.cible = ell(0.07, 0.07, 0.05, M(0xd98880, { roughness: 0.6 }), [0.86, H + 0.5, -0.02]); S.cible.visible = false; sc.add(S.cible);
  $('#chargement').hidden = true; A.regarder('ensemble'); window.__imm = S; window.__immA = A;
}

/* ---------- outils de mission ---------- */
const bt = (T, zone, liste) => { const d = document.createElement('div'); d.className = 'choix-ligne'; zone.appendChild(d); return T.boutons(d, liste); };
const choisir = (T, z, opts) => new Promise((ok) => { const bs = bt(T, z, opts.map(([k, t]) => ({ t, f: (b) => { bs.forEach((x) => (x.disabled = true)); b.style.outline = '2px solid #b5475b'; ok(k); } }))); });
const note = (z, h) => z.insertAdjacentHTML('beforeend', `<p class="imm-note">${h}</p>`);
/* clic 3D sur une pièce attendue parmi plusieurs ; une erreur (1 fois) si mauvaise pièce */
async function trouver(T, parts, bon, consigne, err, cle, pts = 1) {
  for (;;) { const { cle: k } = await A.clic(parts); if (k === bon) return; T.erreur(consigne, err(k), pts, cle); }
}
const vf = async (T, z, liste) => { for (const [q, v, expl, cle] of liste) { z.insertAdjacentHTML('beforeend', `<p>${q}</p>`); const r = await choisir(T, z, [[true, 'Vrai'], [false, 'Faux']]); if (r !== v) T.erreur(q, expl, 1, cle); else note(z, '✓ ' + expl); } };

/* parcours d'un paquet antigénique dans la cellule : clic sur chaque compartiment dans l'ordre */
async function parcours(T, z, etapes, depart) {
  const C = S.cel.userData, cibles = {}; for (const k of Object.keys(C.nom)) cibles[k] = C.O[k];
  Object.values(C.L).forEach((l) => (l.visible = true)); C.paquet.visible = true; C.paquet.position.copy(depart);
  for (const [k, texte, err] of etapes) {
    z.insertAdjacentHTML('beforeend', `<p class="consigne">Où va l'antigène ensuite ? Cliquez le compartiment sur la cellule.</p>`);
    await trouver(T, cibles, k, `Étape : ${C.nom[k]}`, (x) => `${C.nom[x]} n'est pas l'étape suivante. ${err}`, 'p_' + k);
    const p0 = C.paquet.position.clone(), p1 = C.ou(k); await R.tween(1.2, (e) => C.paquet.position.lerpVectors(p0, p1, e)); C.O[k].scale.multiplyScalar(1.15); setTimeout(() => C.O[k].scale.multiplyScalar(1 / 1.15), 600);
    z.lastElementChild.remove(); note(z, `<b>${C.nom[k]}</b> — ${texte}`);
  }
  C.paquet.visible = false;
}

/* ---------- missions ---------- */
async function demarrer(m, T) {
  if (m.id === 'cmh') {
    const P1 = S.cmh1.userData.parts, P2 = S.cmh2.userData.parts, nom1 = { helices: 'hélices α1 et α2 (bords du sillon)', plancher: 'plancher en feuillet β', a3: 'domaine α3', b2m: 'β2-microglobuline', tm: 'segment transmembranaire' };
    await T.etapes([
      { titre: 'Domaines du CMH I', sous: 'α1, α2, α3, β2m', vue: 'cmh1', faire: async (z, fin) => { z.innerHTML = '<p>Cliquez sur la maquette les parties demandées.</p>';
        for (const [k, q] of [['b2m', 'la β2-microglobuline'], ['a3', 'le domaine α3 (fixe le CD8)'], ['helices', 'les hélices qui bordent le sillon'], ['plancher', 'le plancher du sillon']]) {
          if (k === 'plancher') A.regarder('sillon'); z.insertAdjacentHTML('beforeend', `<p class="consigne">Cliquez ${q}.</p>`); await trouver(T, P1, k, `CMH I : ${q}`, (x) => `Vous avez cliqué : ${nom1[x]}. ${k === 'b2m' ? 'La β2m est la petite chaîne soluble, non membranaire, accolée à α3.' : k === 'a3' ? 'α3 est le domaine Ig-like membranaire proximal, sous le sillon, relié au segment transmembranaire.' : k === 'helices' ? 'Le sillon est bordé par les hélices α des domaines α1 et α2.' : 'Le plancher est un feuillet β de 8 brins formé par α1 et α2.'}`, 'd_' + k);
          z.lastElementChild.remove(); note(z, '✓ ' + nom1[k]); }
        fin('CMH I : α1 + α2 forment le sillon, α3 + β2m en dessous.'); } },
      { titre: 'Peptide dans le sillon du CMH I', sous: 'longueur et extrémités', vue: 'sillon', faire: async (z, fin) => { z.innerHTML = '<p>Deux peptides sont posés devant la maquette : un 9-mère et un 15-mère (ancrages en vert foncé). Glissez dans le sillon du CMH I celui qui convient.</p>';
        const Y = S.cmh1.position.y + S.cmh1.userData.Y + 0.004, c = S.cmh1.position; const dans = (p) => Math.abs(p.x - c.x) < 0.05 && Math.abs(p.z - c.z) < 0.04;
        A.vers(V3(-0.82, 1.34, 0.4), V3(-0.82, 1.0, 0.0));
        const offs = [], plan = new THREE.Plane(V3(0, 1, 0), -Y);
        const pris = await new Promise((res) => [[S.pep9, 9], [S.pep15, 15]].forEach(([o, n]) => offs.push(A.cible(o, () => ({ move: (ev) => { const q = V3(0, 0, 0); if (A.viser(ev).ray.intersectPlane(plan, q)) o.position.set(q.x, Y + 0.012, q.z); }, up: () => { if (dans(o.position)) res(n); } })))));
        offs.forEach((f) => f());
        if (pris === 15) { S.pep15.position.set(-0.97, S.cmh1.position.y + 0.012, 0.04); T.erreur('Peptide trop long', 'Le sillon du CMH I est fermé aux deux extrémités (résidus Tyr) : il n\'accepte que 8 à 10 acides aminés. Les peptides longs (12-25 AA) débordent du sillon ouvert du CMH II.', 3, 'long'); }
        const pep = S.pep9; await R.tween(1, (e) => pep.position.lerp(V3(c.x, Y, c.z), e)); A.regarder('sillon');
        z.insertAdjacentHTML('beforeend', '<p>Les deux résidus vert foncé sont…</p>'); const a = await choisir(T, z, [['ancre', 'des résidus d\'ancrage, logés dans des poches du sillon (imposés par l\'allèle HLA)'], ['tcr', 'les seuls résidus vus par le TCR']]);
        if (a !== 'ancre') T.erreur('Résidus d\'ancrage', 'Les ancrages (souvent P2 et P9 pour HLA-A2) plongent dans les poches du CMH ; les résidus centraux, tournés vers le haut, sont vus par le TCR. Seuls les ancrages sont imposés : ligands « dégénérés ».', 2, 'ancre');
        fin('9-mère dans le sillon fermé du CMH I.'); } },
      { titre: 'CMH II', sous: 'deux chaînes membranaires, sillon ouvert', vue: 'cmh2', faire: async (z, fin) => { z.innerHTML = '<p>Combien de chaînes traversent la membrane dans le CMH II ?</p>';
        const n = await choisir(T, z, [[1, '1'], [2, '2 (α et β)'], [3, '3']]); if (n !== 2) T.erreur('CMH II', 'Le CMH II est formé de deux chaînes membranaires α (α1, α2) et β (β1, β2) ; le sillon est formé de α1 et β1.', 2, 'ch2');
        z.insertAdjacentHTML('beforeend', '<p class="consigne">Cliquez le domaine β2 du CMH II.</p>'); await trouver(T, P2, 'b2', 'CMH II : β2', () => 'β2 est le domaine Ig-like de la chaîne β (en bleu-vert), sous le sillon : il fixe le CD4.', 'b2'); z.lastElementChild.remove(); note(z, '✓ β2 : site de fixation du CD4');
        const pep = S.pep15, c = S.cmh2.position; pep.visible = true; await R.tween(1.2, (e) => pep.position.lerp(V3(c.x, c.y + S.cmh2.userData.Y + 0.004, c.z), e));
        note(z, 'Le 15-mère dépasse des deux côtés : le sillon du CMH II est ouvert (12 à 25 AA).'); fin('CMH II : α + β membranaires, sillon ouvert.'); } },
      { titre: 'Vrai ou faux (ED)', sous: '6 affirmations', vue: 'cmh', faire: async (z, fin) => { z.innerHTML = '';
        await vf(T, z, [
          ['Le TCR des LT CD8⁺ est restreint par le CMH de classe II.', false, 'Les LT CD8⁺ sont restreints par le CMH I (le CD8 se fixe sur α3) ; les LT CD4⁺ par le CMH II (CD4 sur β2).', 'v1'],
          ['Les CMH classiques peuvent lier des lipides ou des glucides.', false, 'Les CMH I et II classiques ne lient que des peptides ; les lipides sont présentés par CD1 (non classique).', 'v2'],
          ['Chaque individu peut exprimer jusqu\'à 6 molécules HLA de classe I différentes.', true, '2 allèles codominants pour HLA-A, -B et -C.', 'v3'],
          ['Le CMH vide (sans peptide) est instable et peu exprimé à la surface.', true, 'La liaison du peptide stabilise la molécule ; un défaut d\'apprêtement diminue l\'expression du CMH.', 'v4'],
          ['Toutes les cellules nucléées expriment le CMH de classe II.', false, 'Le CMH I est ubiquitaire (cellules nucléées) ; le CMH II est réservé aux CPA professionnelles (DC, macrophages, LB), inductible par l\'IFN-γ.', 'v5'],
          ['La chaîne invariante est clivée en CLIP qui occupe le sillon du CMH II.', true, 'CLIP est ensuite échangé contre le peptide antigénique grâce à HLA-DM.', 'v6']]);
        T.E.q.resultat = 'CMH I : sillon fermé, 8-10 AA, CD8 · CMH II : sillon ouvert, 12-25 AA, CD4.'; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'endo') {
    await T.etapes([
      { titre: 'De la protéine virale au LT CD8⁺', sous: 'cliquez les compartiments dans l\'ordre', vue: 'cellule', faire: async (z, fin) => { z.innerHTML = '<p>Une protéine virale est synthétisée dans le cytosol (point orange). Suivez-la.</p>';
        await parcours(T, z, [['proteasome', 'dégradation en peptides de 8 à 10 AA (protéines ubiquitinylées).', 'Une protéine cytosolique est d\'abord dégradée par le protéasome.'],
          ['tap', 'transport des peptides du cytosol vers la lumière du RE.', 'Les peptides doivent entrer dans le RE : c\'est le rôle du transporteur TAP.'],
          ['re', 'chargement sur la chaîne α nascente du CMH I (calréticuline, tapasine).', 'Le CMH I est chargé dans le RE.'],
          ['golgi', 'maturation et transport vésiculaire vers la membrane.', 'Le complexe CMH I-peptide passe par le Golgi.'],
          ['surface1', 'expression du complexe CMH I-peptide à la surface.', 'Le complexe rejoint la membrane plasmique.'],
          ['cd8', 'reconnaissance par le TCR du LT CD8⁺ (CD8 sur α3) : lyse de la cellule infectée.', 'Le CMH I est reconnu par les LT CD8⁺.']], S.cel.userData.cytosol);
        z.insertAdjacentHTML('beforeend', '<p>Un virus code une protéine qui bloque TAP. Conséquence ?</p>');
        const c = await choisir(T, z, [['bas', 'Moins de CMH I en surface : la cellule échappe aux LT CD8⁺ (mais devient cible des NK)'], ['haut', 'Plus de CMH I en surface']]);
        if (c !== 'bas') T.erreur('Blocage de TAP', 'Sans peptides dans le RE, le CMH I vide est instable et peu exprimé : la cellule échappe aux LT CD8⁺, mais l\'absence du « soi » active les NK.', 3, 'tap');
        T.E.q.resultat = 'Voie endogène : protéasome → TAP → RE → Golgi → surface → LT CD8⁺.'; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'exo') {
    await T.etapes([
      { titre: 'De la bactérie au LT CD4⁺', sous: 'endocytose et chargement du CMH II', vue: 'cellule', faire: async (z, fin) => { z.innerHTML = '<p>Une cellule dendritique capte une bactérie (à droite). Suivez l\'antigène.</p>';
        S.cel.userData.O.bacterie.visible = true;
        await parcours(T, z, [['endosome', 'endocytose : l\'antigène entre dans un endosome.', 'Un antigène exogène est d\'abord internalisé dans un endosome.'],
          ['lysosome', 'fusion avec le lysosome : protéases, pH acide, peptides de 12 à 25 AA.', 'La dégradation des antigènes exogènes a lieu dans le compartiment endo-lysosomal.']], S.cel.userData.O.bacterie.position.clone());
        z.insertAdjacentHTML('beforeend', '<p>Dans le RE, qu\'est-ce qui empêche le CMH II de lier les peptides du soi ?</p>');
        const c = await choisir(T, z, [['ii', 'La chaîne invariante (Ii), qui occupe le sillon et adresse le CMH II aux endosomes'], ['tap', 'TAP'], ['b2m', 'La β2-microglobuline']]);
        if (c !== 'ii') T.erreur('Chaîne invariante', 'Ii bloque le sillon du CMH II dans le RE et le dirige vers les endosomes tardifs ; TAP et β2m appartiennent à la voie du CMH I.', 3, 'ii');
        z.insertAdjacentHTML('beforeend', '<p>Dans l\'endosome, Ii est dégradée en CLIP. Quelle molécule catalyse l\'échange CLIP/peptide ?</p>');
        const d = await choisir(T, z, [['dm', 'HLA-DM'], ['tapasine', 'La tapasine'], ['cathepsine', 'Une cathepsine']]);
        if (d !== 'dm') T.erreur('Échange CLIP', 'HLA-DM catalyse le départ de CLIP et le chargement du peptide antigénique (la tapasine sert au CMH I, les cathepsines dégradent Ii).', 3, 'dm');
        await parcours(T, z, [['surface2', 'le complexe CMH II-peptide est exprimé à la surface.', 'Le complexe chargé rejoint la membrane.'],
          ['cd4', 'reconnaissance par le TCR du LT CD4⁺ (CD4 sur β2) : activation, aide aux LB et aux LT CD8⁺.', 'Le CMH II est reconnu par les LT CD4⁺.']], S.cel.userData.ou('lysosome'));
        S.cel.userData.O.bacterie.visible = true; T.E.q.resultat = 'Voie exogène : endosome → lysosome → (Ii, CLIP, HLA-DM) → surface → LT CD4⁺.'; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'cross') {
    await T.etapes([
      { titre: 'Cross-présentation', sous: 'cDC1, antigène tumoral exogène', vue: 'cellule', faire: async (z, fin) => { z.innerHTML = '<p>Quelles cellules font principalement la cross-présentation ?</p>';
        const c = await choisir(T, z, [['dc', 'Les cellules dendritiques conventionnelles de type 1 (cDC1)'], ['mac', 'Les macrophages résidents uniquement'], ['lb', 'Les lymphocytes B']]);
        if (c !== 'dc') T.erreur('Cellule de la cross-présentation', 'La cross-présentation est une propriété essentiellement des DC, surtout les cDC1 — pas une exclusivité des macrophages.', 2, 'dc');
        note(z, 'La cDC1 phagocyte une cellule tumorale morte (à droite de la cellule).');
        await parcours(T, z, [['endosome', 'phagosome contenant les débris tumoraux.', 'L\'antigène exogène est d\'abord dans un phagosome.'],
          ['proteasome', 'échappement vers le cytosol, dégradation par le protéasome.', 'Pour aller sur le CMH I, l\'antigène doit passer dans le cytosol et le protéasome.'],
          ['tap', 'transport par TAP dans le RE.', 'Comme dans la voie endogène, TAP fait entrer les peptides dans le RE.'],
          ['re', 'chargement sur le CMH I.', 'Chargement du CMH I dans le RE.'],
          ['surface1', 'CMH I-peptide exogène à la surface.', 'Le complexe va à la membrane.'],
          ['cd8', 'activation des LT CD8⁺ naïfs contre la tumeur.', 'Le CMH I active les LT CD8⁺.']], S.cel.userData.O.bacterie.position.clone());
        z.insertAdjacentHTML('beforeend', '<p>Intérêt de la cross-présentation ?</p>');
        const d = await choisir(T, z, [['ctl', 'Activer des LT CD8⁺ cytotoxiques contre des antigènes extracellulaires (tumeurs, vaccins sous-unitaires)'], ['ac', 'Produire des anticorps']]);
        if (d !== 'ctl') T.erreur('Intérêt', 'Elle permet d\'activer des LT CD8⁺ contre des antigènes qui ne sont pas synthétisés par la DC : immunité antitumorale et antivirale, vaccins.', 2, 'int');
        T.E.q.resultat = 'Cross-présentation (cDC1) : phagosome → cytosol → protéasome → TAP → CMH I → LT CD8⁺.'; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'ac') {
    const G = S.igg.userData, parts = {}; for (const [k, l] of Object.entries(G.D)) l.forEach((x, i) => (parts[k + '#' + i] = x));
    const clicDom = async (bons, q, err, cle) => { z0.insertAdjacentHTML('beforeend', `<p class="consigne">${q}</p>`); for (;;) { const { cle: k } = await A.clic(parts); const d = k.split('#')[0]; if (bons.includes(d)) break; T.erreur(q, `Vous avez cliqué ${d}. ${err}`, 1, cle); } z0.lastElementChild.remove(); };
    let z0;
    await T.etapes([
      { titre: 'Régions de l\'IgG', sous: 'Fab, Fc, charnière, CDR', vue: 'igg', faire: async (z, fin) => { z0 = z; z.innerHTML = '<p>Maquette d\'IgG1 : chaînes lourdes en bleu foncé, chaînes légères en bleu clair, CDR en orange.</p>'; G.reset(); G.couleur(null);
        await clicDom(['VH', 'VL', 'CDR'], 'Cliquez un domaine qui fixe l\'antigène (paratope).', 'Le paratope est formé des domaines variables VH et VL (boucles CDR) au bout des bras.', 'para'); note(z, '✓ Domaines V (CDR) : site de liaison à l\'antigène, au bout du Fab.');
        await clicDom(['CH2', 'CH3'], 'Cliquez le fragment Fc.', 'Le Fc est la tige du Y : CH2 + CH3 des deux chaînes lourdes.', 'fc'); note(z, '✓ Fc (CH2-CH3) : fonctions effectrices.');
        Object.values(G.labels).forEach((l) => (l.visible = true)); fin('Fab (VH-CH1 + VL-CL), charnière, Fc (CH2-CH3).'); } },
      { titre: 'Papaïne et pepsine', sous: 'fragments', vue: 'igg', faire: async (z, fin) => { z.innerHTML = '<p>La papaïne coupe au-dessus des ponts disulfure de la charnière. On obtient :</p>';
        const a = await choisir(T, z, [['fab', '2 Fab + 1 Fc'], ['fab2', '1 F(ab\')₂ + Fc dégradé']]); if (a !== 'fab') T.erreur('Papaïne', 'Papaïne : coupure au-dessus de la charnière → 2 Fab monovalents + 1 Fc.', 2, 'pap');
        await R.tween(1.6, (e) => { G.bras[0].position.x = -0.016 - 0.06 * e; G.bras[1].position.x = 0.016 + 0.06 * e; G.bras.forEach((b) => (b.position.y = 0.172 + 0.03 * e)); G.fc.position.y = -0.03 * e; G.ch.position.y = -0.03 * e; });
        note(z, 'Papaïne : 2 Fab (monovalents) + Fc cristallisable.'); await R.tween(0.6, () => {}); G.reset();
        z.insertAdjacentHTML('beforeend', '<p>La pepsine coupe sous la charnière. On obtient :</p>'); const b = await choisir(T, z, [['fab', '2 Fab + 1 Fc'], ['fab2', '1 F(ab\')₂ bivalent + Fc dégradé en petits peptides']]);
        if (b !== 'fab2') T.erreur('Pepsine', 'Pepsine : coupure sous la charnière → F(ab\')₂ bivalent (ponts disulfure conservés) ; le Fc est dégradé.', 2, 'pep');
        await R.tween(1.6, (e) => { G.bras.forEach((x) => (x.position.y = 0.172 + 0.05 * e)); G.ch.position.y = 0.05 * e; G.fc.scale.setScalar(1 - 0.8 * e); G.fc.position.y = -0.02 * e; });
        note(z, 'Pepsine : F(ab\')₂ bivalent ; le Fc est détruit.'); fin('Papaïne → 2 Fab + Fc ; pepsine → F(ab\')₂.'); } },
      { titre: 'Sérothérapie : Viperfav®', sous: 'F(ab\')₂ équins', vue: 'igg', faire: async (z, fin) => { z.innerHTML = '<p>Le Viperfav® (venin de vipères européennes) contient :</p>';
        const a = await choisir(T, z, [['fab2', 'des F(ab\')₂ d\'IgG équines'], ['igg', 'des IgG équines entières'], ['hum', 'des IgG humaines monoclonales']]);
        if (a !== 'fab2') T.erreur('Viperfav®', 'Des fragments F(ab\')₂ d\'IgG de cheval (digestion pepsique) : le Fc, très immunogène, est retiré pour limiter les réactions anaphylactiques et la maladie sérique.', 3, 'vip');
        S.toxine.visible = true; const p0 = S.toxine.position.clone(); await R.tween(1.4, (e) => S.toxine.position.lerpVectors(p0, V3(0.77, 1.24, 0.02), e));
        z.insertAdjacentHTML('beforeend', '<p>Mécanisme d\'action de la sérothérapie ?</p>'); const b = await choisir(T, z, [['neutr', 'Neutralisation : le Fab bloque la toxine'], ['adcc', 'ADCC par les NK'], ['cdc', 'Activation du complément']]);
        if (b !== 'neutr') T.erreur('Mécanisme', 'La neutralisation ne demande que la liaison à l\'antigène (Fab) ; ADCC et complément ont besoin du Fc, absent du F(ab\')₂.', 3, 'neutr');
        z.insertAdjacentHTML('beforeend', '<p>Immunothérapie…</p>'); const c = await choisir(T, z, [['ps', 'passive spécifique'], ['as', 'active spécifique'], ['pn', 'passive non spécifique']]);
        if (c !== 'ps') T.erreur('Classification', 'On apporte des anticorps préformés (passive) dirigés contre un antigène précis, le venin (spécifique).', 2, 'cl');
        S.toxine.visible = false; S.toxine.position.copy(p0); G.reset(); fin('Viperfav® : F(ab\')₂ équins, neutralisation, passive spécifique.'); } },
      { titre: 'Mécanismes effecteurs', sous: 'ADCC, complément', vue: 'igg', faire: async (z, fin) => { z0 = z; z.innerHTML = '<p>L\'anticorps est fixé par ses Fab sur une cellule cible ; une cellule NK arrive.</p>';
        S.cible.visible = true; S.nk.visible = true; A.vers(V3(0.98, 1.3, 0.9), V3(0.94, 1.15, 0));
        await clicDom(['CH2', 'CH3'], 'Cliquez la région reconnue par le CD16 (FcγRIII) de la NK.', 'Le CD16 reconnaît le Fc (région CH2 proche de la charnière).', 'cd16');
        const p0 = S.nk.position.clone(); await R.tween(1.4, (e) => S.nk.position.lerpVectors(p0, V3(0.94, 0.97, 0.02), e)); note(z, '✓ ADCC : CD16 ↔ Fc des IgG, la NK libère perforine et granzymes.');
        await clicDom(['CH2'], 'Cliquez le domaine où se fixe le C1q (voie classique du complément).', 'C1q se fixe sur le domaine CH2 (IgG) ; il faut au moins deux IgG proches.', 'c1q'); note(z, '✓ C1q sur CH2 : voie classique, lyse (CAM) et opsonisation (C3b).');
        z.insertAdjacentHTML('beforeend', '<p>Classez ces immunothérapies (ED n°5).</p>');
        for (const [t, v, e, k] of [['Vaccination contre la grippe', 'as', 'Le vaccin stimule le patient (active) contre un antigène précis (spécifique).', 'grippe'], ['BCG intravésical (cancer de la vessie)', 'an', 'Le BCG stimule l\'immunité locale du patient (active) sans cibler un antigène tumoral (non spécifique).', 'bcg'], ['CAR-T anti-CD19', 'ps', 'On transfère des cellules effectrices (passive), dirigées contre CD19 (spécifique) — classement de l\'ED.', 'cart']]) {
          z.insertAdjacentHTML('beforeend', `<p><b>${t}</b></p>`); const r = await choisir(T, z, [['as', 'active spécifique'], ['an', 'active non spécifique'], ['ps', 'passive spécifique'], ['pn', 'passive non spécifique']]); if (r !== v) T.erreur(t, e, 1, k); else note(z, '✓ ' + e); }
        S.nk.position.copy(p0); S.nk.visible = false; S.cible.visible = false; T.E.q.resultat = 'Fab : liaison, neutralisation · Fc : ADCC (CD16), complément (C1q/CH2).'; fin(T.E.q.resultat); } },
    ]);
  }
  if (m.id === 'nomen') {
    const G = S.igg.userData; const TYPES = [['omab', '-omab : murin'], ['ximab', '-ximab : chimérique'], ['zumab', '-zumab : humanisé'], ['umab', '-umab : humain']];
    const DCI = melanger([['muromonab-CD3', 'omab', 'anti-CD3 (rejet de greffe), 100 % murin : réponse HAMA fréquente.'], ['rituximab', 'ximab', 'anti-CD20 : domaines variables murins (≈ 30 % murin).'], ['infliximab', 'ximab', 'anti-TNF-α chimérique.'],
      ['trastuzumab', 'zumab', 'anti-HER2 : seuls les CDR sont murins (≈ 5-10 %).'], ['pembrolizumab', 'zumab', 'anti-PD-1 humanisé.'], ['adalimumab', 'umab', 'anti-TNF-α entièrement humain (phage display).'], ['nivolumab', 'umab', 'anti-PD-1 humain (souris transgéniques).']]);
    await T.etapes([
      { titre: 'Origine d\'après la DCI', sous: '7 anticorps', vue: 'igg', faire: async (z, fin) => { z.innerHTML = '<p>Pour chaque DCI, choisissez l\'origine ; la maquette se colore : orange = séquences murines, bleu = humaines.</p>'; G.reset(); Object.values(G.labels).forEach((l) => (l.visible = false));
        for (const [n, t, e] of DCI) { z.insertAdjacentHTML('beforeend', `<p><b>${n}</b></p>`); const r = await choisir(T, z, TYPES); G.couleur(t);
          if (r !== t) T.erreur(n, `${n} : ${TYPES.find((x) => x[0] === t)[1]} — ${e}`, 2, n); else note(z, `✓ ${e}`); await R.tween(0.8, () => {}); }
        z.insertAdjacentHTML('beforeend', '<p>Pourquoi humaniser un anticorps ?</p>'); const q = await choisir(T, z, [['hama', 'Réduire l\'immunogénicité (anticorps anti-souris HAMA) et allonger la demi-vie'], ['aff', 'Augmenter l\'affinité pour l\'antigène']]);
        if (q !== 'hama') T.erreur('Humanisation', 'Moins de séquences murines → moins d\'anticorps anti-médicament (HAMA), demi-vie plus longue et meilleure interaction Fc avec les effecteurs humains. L\'affinité n\'augmente pas.', 2, 'hama');
        G.couleur(null); T.E.q.resultat = '-omab murin · -ximab chimérique · -zumab humanisé · -umab humain.'; fin(T.E.q.resultat); } },
    ]);
  }
}

creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => A && A.regarder(k), demarrer });
scene();
