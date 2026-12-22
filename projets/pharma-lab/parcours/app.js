/* Parcours industrie & recherche : dossiers de cas sur les instruments de l'industrie pharmaceutique (explorateur d'équipements).
   Chaque dossier enchaîne plusieurs appareils comme au laboratoire de contrôle, de production ou de R&D : on lit les données
   brutes, on calcule, on juge, puis on décide (libérer, bloquer, invalider, développer…). Missions « sans filet » : aucune alerte
   pendant le dossier ; le bilan montre ce que la décision a entraîné (lot rappelé, lot détruit pour rien, plaque à refaire…).
   Données simulées et valeurs de spécification pédagogiques (sauf mention des textes de référence dans les sources). */
import { creerRendu, charger } from '../chimio/scene3d.js';
import { atelier, THREE, V3 } from '../commun/outils3d.js';
import { page, creerTP, $, fr, melanger } from '../commun/tp.js';
import { INDUSTRIE } from '../equipements/industrie.js';

const NOMS = Object.fromEntries(INDUSTRIE.map((a) => [a.id, a]));
const VUES = { ensemble: ['Laboratoire', 'paillasse'] };
for (const id of ['hplc', 'fusion', 'headspace', 'gc', 'titrateur', 'toc', 'drx', 'dsc', 'atg', 'opentrons', 'lecteur', 'qpcr']) VUES[id] = [NOMS[id].nom.replace(/ \(.*\)/, ''), NOMS[id].modele, true];
page({ pastille: 'IND', couleur: '#c0562f', titre: 'Parcours industrie & recherche', sous: "Dossiers de cas : contrôle qualité, libération, enquête OOS, utilités, état solide, criblage, bioproduction, homéopathie", vues: VUES });

const SOURCES = [
  'Ph. Eur. 2.9.40 (uniformité des préparations unidoses : valeur d\'acceptation AV = |M − X̄| + k·s, k = 2,4 pour 10 unités, L1 = 15)',
  'ICH Q3C (R8) : solvants résiduels (méthanol, classe 2 : 3 000 ppm) ; Ph. Eur. 2.4.24 (identification et contrôle des solvants résiduels)',
  'Ph. Eur. 2.2.46 (conformité du système chromatographique) ; 2.2.44 (carbone organique total : efficacité de réponse 85–115 %) ; monographie Eau purifiée (COT ≤ 0,5 mg/L, conductivité ≤ 4,3 µS/cm à 20 °C)',
  'FDA, Investigating Out-of-Specification (OOS) Test Results for Pharmaceutical Production (2006, révisé 2022) ; BPF européennes, partie I, chapitre 6 (contrôle de la qualité) et annexe 16 (certification par la personne qualifiée)',
  'Burger et Ramberger (1979), règles de la chaleur de fusion pour le polymorphisme ; ritonavir : apparition de la forme II en 1998 (Bauer et al., Pharm. Res. 2001)',
  'Zhang, Chung et Oldenburg (1999), facteur Z\' de validation d\'un criblage ; Ph. Eur. 2.6.7 (mycoplasmes, techniques d\'amplification) ; OMS : ADN résiduel ≤ 10 ng par dose',
  'Ph. Eur. : Préparations homéopathiques (1038), Méthodes de préparation des souches homéopathiques et potentialisation (2371), Teneur en éthanol (2.9.10) ; BPF, chapitre 4 (documentation, intégrité des données)',
  'Modèles 3D : ChemLab-Assets (MBZUAI), CC BY-NC 4.0, via le catalogue LabDojo. Toutes les données des dossiers sont simulées (pédagogiques).',
];

const lien = (id) => `<p class="petit"><a href="equipements.html?app=${id}" target="_blank" rel="noopener">Ouvrir l'appareil dans l'explorateur ↗</a> (pièces, fonctionnement, exercice)</p>`;
const MISSIONS = [
  { id: 'liberation', icone: '✅', titre: 'Libérer un lot de comprimés', court: 'échantillonnage, identification, HPLC, uniformité, solvants, eau, certificat', consequences: true,
    resume: "Lot L24-117 de comprimés de paracétamol à 500 mg, fin de fabrication. Vous menez les contrôles de libération au laboratoire de contrôle qualité, puis vous proposez la décision au pharmacien responsable. Aucune alerte : vos choix et vos calculs décident du sort du lot.",
    rappel: "<p>Un lot n'est libéré que si <b>tous</b> les essais du dossier sont conformes et le dossier de lot revu. Échantillonnage représentatif (début, milieu, fin de fabrication), essais validés (conformité du système avant tout résultat), calculs vérifiés, puis certification par le pharmacien responsable (personne qualifiée). Un résultat hors spécification ne se « refait » pas : il ouvre une enquête.</p>" },
  { id: 'oos', icone: '🔎', titre: 'Enquête OOS : dosage à 93 %', court: 'premier réflexe, calcul, intégration, cause, suite', consequences: true,
    resume: "Le dosage HPLC d'un lot de comprimés donne 93,4 % pour une spécification de 95,0 à 105,0 %. Vous menez la phase I de l'enquête au laboratoire : trouver s'il existe une cause de laboratoire démontrable, et décider de la suite.",
    rappel: "<p>Phase I : vérifier calculs, données brutes, conformité du système, intégration, préparations, appareil, <b>avant</b> toute nouvelle analyse. Sans cause de laboratoire démontrée, le résultat est confirmé et l'enquête passe en fabrication (phase II). On n'invalide jamais un résultat parce qu'il dérange, et on ne « teste pas jusqu'à la conformité ».</p>" },
  { id: 'eau', icone: '💧', titre: "Boucle d'eau purifiée avant fabrication", court: 'COT : efficacité de réponse, points d\'usage, tendance', consequences: true,
    resume: "La production veut lancer une granulation humide ce matin. Vous validez l'analyseur de COT, lisez les résultats des points d'usage de la boucle d'eau purifiée et la tendance des deux dernières semaines, puis vous donnez (ou non) le feu vert.",
    rappel: "<p>Analyseur de COT : essai d'aptitude (saccharose et 1,4-benzoquinone à 0,50 mg/L de carbone) ; efficacité de réponse entre 85 et 115 %, sinon aucun résultat n'est recevable. Eau purifiée : COT ≤ 0,5 mg/L (500 ppb), conductivité ≤ 4,3 µS/cm à 20 °C. Limites d'alerte et d'action : on agit avant de dépasser la spécification.</p>" },
  { id: 'polymorphe', icone: '💎', titre: 'R&D : quel polymorphe développer ?', court: 'DRX, DSC, ATG, stabilité', consequences: true,
    resume: "Préformulation de la molécule PX-214 (M = 330 g/mol). Deux formes cristallines sont connues (A et B). Vous identifiez la forme d'un lot pilote, choisissez la forme à développer, caractérisez un lot recristallisé dans l'eau et lisez un échantillon de stabilité.",
    rappel: "<p>Le polymorphe change la solubilité, la vitesse de dissolution, donc parfois la biodisponibilité. Règle de la chaleur de fusion : si la forme qui fond le plus haut a aussi la plus grande enthalpie de fusion, les formes sont monotropes et c'est la forme stable à toute température. ATG : n H₂O = perte × M / (18 × (100 − perte)).</p>" },
  { id: 'criblage', icone: '🧪', titre: 'Criblage : valider la plaque, classer les touches', court: 'dilutions au robot, facteur Z\', CI50, progression', consequences: true,
    resume: "Une plaque de criblage d'inhibiteurs vient du lecteur. Vous vérifiez la gamme de dilution préparée par le robot pipeteur, la qualité de la plaque (facteur Z'), puis vous choisissez le composé qui passe à l'étape suivante.",
    rappel: "<p>Z' = 1 − 3(σ₊ + σ₋) / |μ₊ − μ₋| : au-dessus de 0,5, la plaque sépare bien les contrôles ; en dessous, les touches ne sont pas interprétables. Une courbe qui plafonne loin de 100 % (inhibition partielle, précipitation, artefact de lecture) se confirme avant toute progression.</p>" },
  { id: 'bioprod', icone: '🧬', titre: "Lot d'anticorps : ADN résiduel et mycoplasmes", court: 'courbe standard qPCR, efficacité, ng/dose, contrôle interne', consequences: true,
    resume: "Un lot d'anticorps monoclonal produit sur cellules CHO doit être libéré. Vous dosez l'ADN résiduel de la cellule hôte par qPCR et lisez la recherche de mycoplasmes par amplification, contrôles compris.",
    rappel: "<p>qPCR : efficacité = 10<sup>−1/pente</sup> − 1 (acceptée entre 90 et 110 %). La quantité se lit sur la droite Ct = a·log(q) + b. Recherche de mycoplasmes : le résultat n'est valide que si le témoin positif amplifie, le témoin négatif reste négatif et le contrôle interne de l'échantillon amplifie (sinon : inhibition, résultat invalide).</p>" },
  { id: 'homeo', icone: '🌼', titre: 'Homéopathie : teinture mère et dilutions', court: 'empreinte HPLC, éthanol par CPG, dilutions CH, dossier de lot', consequences: true,
    resume: "Laboratoire de fabrication de médicaments homéopathiques : une teinture mère d'<i>Arnica montana</i> arrive du fournisseur, puis des dilutions hahnemanniennes sont préparées. Vous contrôlez l'identité et la teneur en éthanol, vérifiez les dilutions et relisez le dossier de lot.",
    rappel: "<p>Ici, on contrôle la <b>fabrication</b> (identité de la souche, teneur en éthanol, traçabilité de chaque passage), quelle que soit l'opinion sur l'efficacité de l'homéopathie. Dilution centésimale hahnemannienne : 1 partie + 99 parties, un nouveau flacon et une dynamisation à chaque passage ; n CH = facteur 100ⁿ. Données de dossier : attribuables, lisibles, contemporaines, originales, exactes (ALCOA).</p>" },
];

/* ---------- scène : paillasse, un instrument à la fois ---------- */
const R = creerRendu($('#scene')); let A; const S = { cur: null, inst: {}, jeton: 0 };
async function poser(id) {
  const D = NOMS[id]; if (!D || !A) return; const j = ++S.jeton;
  if (!S.inst[id]) { $('#chargement').hidden = false;
    S.inst[id] = charger(D.fichier).then((g) => { const o = g.scene; if (D.up === 'z') o.rotation.x = -Math.PI / 2; if (D.rotY) o.rotation.y = D.rotY;
      const h = new THREE.Group(); h.add(o); h.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(h), c = b.getCenter(V3(0, 0, 0));
      o.position.sub(V3(c.x, b.min.y, c.z)); h.position.set(0, A.H, -0.2); h.userData.taille = b.getSize(V3(0, 0, 0));
      h.traverse((x) => { if (x.isMesh) { x.castShadow = x.receiveShadow = true; } }); h.visible = false; A.scene.add(h); return h; })
      .catch((e) => { console.warn(e); return null; }); }
  const h = await S.inst[id]; $('#chargement').hidden = true; if (j !== S.jeton || !h) return;
  for (const k in S.inst) S.inst[k].then((x) => { if (x) x.visible = x === h; });
  S.cur = h; const t = h.userData.taille, d = Math.max(t.x, t.y * 1.3, 0.35) * 1.9;
  A.vers(V3(d * 0.35, A.H + t.y * 0.75 + d * 0.25, -0.2 + d), V3(0, A.H + t.y * 0.45, -0.2));
}
/* vue d'ensemble : on recule devant le dernier appareil utilisé (paillasse vide au début) */
const regarder = (k) => { if (!A) return; if (k !== 'ensemble') return poser(k); const t = S.cur ? S.cur.userData.taille : V3(0.6, 0.4, 0.5), d = Math.max(t.x, t.y, 0.6) * 2.8; A.vers(V3(-d * 0.3, A.H + t.y * 0.6 + d * 0.35, -0.2 + d), V3(0, A.H + t.y * 0.35, -0.2)); };
async function scene() { A = await atelier(R, {}); $('#chargement').hidden = true; }
const pret = scene();

/* ---------- petits outils ---------- */
const moy = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const ect = (a) => { const m = moy(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const ecartRel = (x, v) => Math.abs(x - v) / Math.max(1e-9, Math.abs(v));
const tab = (tete, lignes) => `<table class="tableau"><tr>${tete.map((t) => `<th>${t}</th>`).join('')}</tr>${lignes.map((l) => `<tr>${l.map((c) => `<td class="num">${c}</td>`).join('')}</tr>`).join('')}</table>`;
const html = (z, h) => z.insertAdjacentHTML('beforeend', h);
/* choix unique : options [texte, valeur] mélangées ; résout la valeur */
const choisir = (T, z, opts) => new Promise((ok) => { const d = document.createElement('div'); z.appendChild(d); const bs = T.boutons(d, melanger(opts, T.E.r).map(([t, v]) => ({ t, f: (b) => { bs.forEach((x) => (x.disabled = true)); b.classList.add('principal'); ok(v); } }))); });
/* cases à cocher puis Valider : résout la liste des valeurs cochées */
const cocher = (T, z, opts, bouton = 'Valider') => new Promise((ok) => { const d = document.createElement('div'); d.innerHTML = opts.map(([t, v]) => `<label style="display:block;font-size:.84rem"><input type="checkbox" data-v="${v}"> ${t}</label>`).join(''); z.appendChild(d);
  const b = document.createElement('div'); z.appendChild(b); T.boutons(b, [{ t: bouton, cls: 'principal', f: (x) => { x.disabled = true; const v = [...d.querySelectorAll('input')].map((i) => { i.disabled = true; return i.checked ? i.dataset.v : null; }).filter(Boolean); ok(v); } }]); });
/* cliquer l'appareil dans la scène (ou le bouton) pour lancer la mesure */
const lancer = (T, z, txt = 'Lancer la mesure') => new Promise((ok) => { let fait = false; const go = () => { if (fait) return; fait = true; b[0].disabled = true; ok(); }; const d = document.createElement('div'); z.appendChild(d);
  const b = T.boutons(d, [{ t: txt, cls: 'principal', f: go }]); T.annonce('Cliquez l\'appareil (ou le bouton) pour lancer'); if (S.cur && A) A.clic({ i: S.cur }).then(go); });

/* graphe : séries de fonctions ou de points, repères horizontaux, étiquettes */
function graphe(z, { x0, x1, y0, y1, xl = '', yl = '', series = [], lignesH = [], lignesV = [], notes = [], h = 230, log = false }) {
  const c = document.createElement('canvas'); c.width = 600; c.height = h; c.style.cssText = 'width:100%;background:#fff;border:1px solid #d8d4c8;border-radius:6px;margin:.4rem 0'; z.appendChild(c);
  const g = c.getContext('2d'), W = c.width, H = c.height, L = 54, B = 34, X = (x) => L + (x - x0) / (x1 - x0) * (W - L - 12), Y = (y) => H - B - (y - y0) / (y1 - y0) * (H - B - 12);
  g.font = '12px "IBM Plex Mono", monospace'; g.strokeStyle = '#8a857a'; g.fillStyle = '#4a463e'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(L, 8); g.lineTo(L, H - B); g.lineTo(W - 8, H - B); g.stroke();
  for (let i = 0; i <= 5; i++) { const x = x0 + (x1 - x0) * i / 5, y = y0 + (y1 - y0) * i / 5; g.fillText(log ? `10^${fr(x, 1)}` : fr(x, dec((x1 - x0) / 5)), X(x) - 12, H - B + 15); g.fillText(fr(y, dec((y1 - y0) / 5)), 4, Y(y) + 4); }
  g.fillText(xl, W - 12 - g.measureText(xl).width, H - 4); g.save(); g.translate(12, 12); g.fillText(yl, 0, 0); g.restore();
  for (const [y, col, t] of lignesH) { g.strokeStyle = col; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(W - 8, Y(y)); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.fillText(t || '', W - 12 - g.measureText(t || '').width, Y(y) - 4); }
  for (const [x, col, t] of lignesV) { g.strokeStyle = col; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(x), 8); g.lineTo(X(x), H - B); g.stroke(); g.setLineDash([]); g.fillStyle = col; g.fillText(t || '', X(x) + 3, 20); }
  for (const s of series) { g.strokeStyle = g.fillStyle = s.c || '#2563eb'; g.lineWidth = s.w || 1.8;
    if (s.f) { g.beginPath(); for (let i = 0; i <= 400; i++) { const x = x0 + (x1 - x0) * i / 400, y = Math.max(y0, Math.min(y1, s.f(x))); i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); } g.stroke(); }
    if (s.pts) { if (s.ligne) { g.beginPath(); s.pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); } for (const [x, y] of s.pts) { g.beginPath(); g.arc(X(x), Y(y), 3.5, 0, 7); g.fill(); } }
    if (s.nom) { g.fillText(s.nom, s.nx != null ? X(s.nx) : W - 150, s.ny != null ? Y(s.ny) : 22 + 15 * series.indexOf(s)); } }
  g.fillStyle = '#1d1b18'; for (const [x, y, t] of notes) g.fillText(t, X(x), Y(y));
  return c;
}
function dec(p) { return Math.abs(p - Math.round(p)) < 1e-9 ? 0 : Math.abs(p * 10 - Math.round(p * 10)) < 1e-9 ? 1 : 2; }
const pic = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));

/* bloc de conséquences en fin de dossier */
const bloc = (titre, corps) => `<div class="bloc"><h3>${titre}</h3>${corps}</div>`;
function suiteLot(T, { conforme, libere, pourquoi, cache = '' }) {
  const s = libere === conforme ? (libere ? "<p>Le lot est libéré : c'était la bonne décision.</p>" : "<p>Le lot est bloqué : c'était la bonne décision. La déviation est ouverte, l'enquête cherche la cause en fabrication.</p>")
    : libere ? "<p><b>Vous avez libéré un lot non conforme.</b> Il part chez les grossistes-répartiteurs puis en pharmacie. Le défaut est découvert plus tard (contrôle de stabilité, réclamation, inspection) : rappel de lot, information de l'ANSM et des pharmacies, enquête sur la libération elle-même.</p>"
      : "<p><b>Vous avez bloqué un lot conforme.</b> Enquête pour rien, lot en quarantaine puis souvent détruit si la cause n'est pas élucidée : coût, retard de livraison, risque de rupture pour les patients.</p>";
  T.E.q.extra = bloc('Ce que votre décision a entraîné', `<p>Vérité du lot (connue du formateur) : <b>${conforme ? 'conforme' : 'non conforme'}</b>${pourquoi ? ` — ${pourquoi}` : ''}.</p>${s}${cache}`);
}

/* =================== 1. Libération d'un lot =================== */
async function liberation(m, T) {
  const r = T.E.r, x = r(), cas = x < 0.3 ? 'ok' : x < 0.55 ? 'cu' : x < 0.78 ? 'solv' : 'dosage';
  const teneur = cas === 'dosage' ? 93 + r() * 1.2 : 98.2 + r() * 3, V = {};   /* V : verdicts de l'étudiant par essai */
  let ech = 'plan';
  await T.etapes([
    { titre: 'Échantillonner le lot', sous: 'plan d\'échantillonnage', vue: 'ensemble', aide: "Le lot (420 000 comprimés, 6 fûts numérotés dans l'ordre de compression) est en quarantaine. Comment prélevez-vous les unités pour le contrôle ?", faire: async (z, fin) => {
      ech = await choisir(T, z, [['Selon le plan : unités prélevées au début, au milieu et à la fin de la compression (fûts 1, 3 et 6), identifiées et scellées', 'plan'], ['Une poignée en haut du premier fût ouvert, c\'est plus rapide', 'haut'], ['Les comprimés de l\'échantillothèque du lot précédent, déjà au laboratoire', 'autre']]);
      if (ech !== 'plan') T.erreur('Échantillonnage', ech === 'haut' ? "Un prélèvement en un seul point ne représente pas le lot : une ségrégation en fin de compression (ou une dérive) passe inaperçue. On suit le plan d'échantillonnage (début, milieu, fin)." : "On contrôle le lot à libérer, pas un autre : l'échantillothèque sert aux contre-analyses.", 3);
      T.journal(ech === 'plan' ? 'Échantillons : fûts 1, 3 et 6' : ech === 'haut' ? 'Échantillons : haut du fût 1' : 'Échantillons : échantillothèque'); fin('Échantillons enregistrés au laboratoire.'); } },
    { titre: 'Identifier le principe actif', sous: 'point de fusion', vue: 'fusion', aide: "Identification complémentaire : point de fusion du paracétamol extrait. Référence (Ph. Eur.) : 168 à 172 °C.", faire: async (z, fin) => {
      html(z, lien('fusion')); await lancer(T, z); const tf = (ech === 'autre' ? 169.2 : 168.9) + r() * 0.9;
      graphe(z, { x0: 160, x1: 175, y0: 0, y1: 100, xl: 'T (°C)', yl: 'transmission %', series: [{ f: (t) => 8 + 85 / (1 + Math.exp(-(t - tf) * 2.4)), c: '#c0562f' }], lignesV: [[tf, '#1d4ed8', `${fr(tf, 1)} °C`]] });
      html(z, '<p>Point de fusion (seuil de transmission) :</p>');
      const v = await choisir(T, z, [['Conforme : identité confirmée', true], ['Non conforme', false]]); V.ident = v;
      if (!v) T.erreur('Identification', `${fr(tf, 1)} °C est dans l'intervalle 168–172 °C : l'identification est conforme.`, 2);
      T.journal(`Point de fusion : ${fr(tf, 1)} °C`); fin(`F = ${fr(tf, 1)} °C.`); } },
    { titre: 'Doser par HPLC', sous: 'conformité du système, puis teneur', vue: 'hplc', aide: "Avant tout résultat : 6 injections de la solution étalon (écart-type relatif des aires ≤ 2,0 %). Puis la teneur : étalon SCR 25,0 mg environ (pureté 99,8 %) et prise d'essai équivalant à 25,00 mg de paracétamol théorique, mêmes dilutions.", faire: async (z, fin) => {
      html(z, lien('hplc')); await lancer(T, z, 'Lancer la séquence');
      const aires = Array.from({ length: 6 }, () => 1254000 * (1 + (r() - 0.5) * 0.012)), rsd = ect(aires) / moy(aires) * 100;
      graphe(z, { x0: 0, x1: 8, y0: 0, y1: 1.1, xl: 't (min)', yl: 'mAU (rel.)', series: [{ f: (t) => 0.04 * pic(t, 1.1, 0.1) + pic(t, 3.9, 0.16) + 0.02 * pic(t, 5.6, 0.14), c: '#2563eb' }], notes: [[4.2, 0.9, 'paracétamol 3,9 min']] });
      html(z, tab(['Injection', 'Aire étalon'], aires.map((a, i) => [i + 1, Math.round(a).toLocaleString('fr-FR')])));
      const rs = await T.saisie(z, 'Écart-type relatif des 6 aires :', '%'); if (ecartRel(rs, rsd) > 0.15) T.erreur(`RSD ${fr(rs, 2)} %`, `s / moyenne × 100 = ${fr(rsd, 2)} % (écart-type de l'échantillon, n − 1).`, 2);
      const ms = 24.9 + r() * 0.3, As = moy(aires), Ae = As * (teneur / 100) * 25 / (ms * 0.998);
      html(z, `<p class="mono">Étalon : ${fr(ms, 2)} mg (pureté 99,8 %), aire moyenne ${Math.round(As).toLocaleString('fr-FR')}<br>Essai : prise équivalant à 25,00 mg, aire ${Math.round(Ae).toLocaleString('fr-FR')}</p>`);
      const t = await T.saisie(z, 'Teneur (% de la quantité annoncée) :', '%'); if (ecartRel(t, teneur) > 0.006) T.erreur(`Teneur ${fr(t, 1)} %`, `Ae / As × (mét × pureté) / 25,00 × 100 = ${fr(Ae, 0)} / ${fr(As, 0)} × ${fr(ms * 0.998, 2)} / 25,00 × 100 = ${fr(teneur, 1)} %.`, 3);
      html(z, '<p>Spécification : 95,0 à 105,0 %.</p>'); const v = await choisir(T, z, [['Conforme', true], ['Non conforme', false]]); V.dosage = v;
      if (v !== (teneur >= 95 && teneur <= 105)) T.erreur('Jugement du dosage', `${fr(teneur, 1)} % est ${teneur >= 95 ? 'dans' : 'hors de'} la spécification 95,0–105,0 %.`, 3);
      T.journal(`Dosage HPLC : ${fr(t, 1)} %`); fin(`Teneur saisie : ${fr(t, 1)} %.`); } },
    { titre: 'Uniformité de teneur', sous: '10 comprimés, Ph. Eur. 2.9.40', vue: 'hplc', aide: "Chaque comprimé est dosé séparément (% de la teneur annoncée). Valeur d'acceptation : AV = |M − X̄| + k·s, k = 2,4 ; M = X̄ si 98,5 ≤ X̄ ≤ 101,5, sinon la borne la plus proche. Conforme si AV ≤ 15,0.", faire: async (z, fin) => {
      const u = Array.from({ length: 10 }, (_, i) => teneur + (r() - 0.5) * 3.2 - (cas === 'cu' && ech === 'plan' && i >= 7 ? 11 + r() * 4 : 0));
      const X = moy(u), s = ect(u), M0 = X < 98.5 ? 98.5 : X > 101.5 ? 101.5 : X, AV = Math.abs(M0 - X) + 2.4 * s;
      html(z, tab(['Comprimé', ...u.map((_, i) => i + 1)], [['%', ...u.map((x) => fr(x, 1))]]).replace('<table', '<table style="font-size:.72rem"'));
      const a = await T.saisie(z, 'Valeur d\'acceptation AV :', ''); if (ecartRel(a, AV) > 0.04) T.erreur(`AV = ${fr(a, 1)}`, `X̄ = ${fr(X, 2)} ; s = ${fr(s, 2)} ; M = ${fr(M0, 1)} ; AV = |${fr(M0, 1)} − ${fr(X, 2)}| + 2,4 × ${fr(s, 2)} = ${fr(AV, 1)}.`, 3);
      const v = await choisir(T, z, [['Conforme (AV ≤ 15)', true], ['Non conforme', false]]); V.cu = v;
      if (v !== (AV <= 15)) T.erreur('Jugement de l\'uniformité', `AV = ${fr(AV, 1)} : ${AV <= 15 ? 'conforme' : 'non conforme (> 15)'} au premier niveau.`, 3);
      T.E.q.av = AV; T.journal(`Uniformité : AV saisie ${fr(a, 1)}`); fin(`X̄ = ${fr(X, 1)} %.`); } },
    { titre: 'Solvant résiduel', sous: 'headspace + CPG', vue: 'headspace', aide: "Le méthanol sert au mouillage du grain. ICH Q3C : classe 2, limite 3 000 ppm. La solution témoin est préparée à la limite (3 000 ppm dans le comprimé) ; même préparation pour l'essai.", faire: async (z, fin) => {
      html(z, lien('headspace')); await lancer(T, z, 'Lancer le passeur headspace');
      const ppm = cas === 'solv' ? 3400 + r() * 900 : 500 + r() * 1100, At = 48200 * (1 + (r() - 0.5) * 0.02), Ae = At * ppm / 3000;
      graphe(z, { x0: 0, x1: 8, y0: 0, y1: 1.1, xl: 't (min)', yl: 'pA (rel.)', series: [{ f: (t) => Math.min(1, ppm / 4500) * pic(t, 2.3, 0.07) + 0.15 * pic(t, 3.4, 0.08), c: '#2f8a5f', nom: 'essai' }, { f: (t) => (3000 / 4500) * pic(t, 2.3, 0.07), c: '#8a857a', nom: 'témoin à la limite' }], notes: [[2.45, 0.95, 'méthanol 2,3 min']] });
      html(z, `<p class="mono">Aire méthanol — témoin (3 000 ppm) : ${Math.round(At).toLocaleString('fr-FR')} ; essai : ${Math.round(Ae).toLocaleString('fr-FR')}</p>`);
      const p = await T.saisie(z, 'Méthanol dans les comprimés :', 'ppm'); if (ecartRel(p, ppm) > 0.03) T.erreur(`Méthanol ${fr(p, 0)} ppm`, `Ae / At × 3 000 = ${fr(ppm, 0)} ppm.`, 2);
      const v = await choisir(T, z, [['Conforme (≤ 3 000 ppm)', true], ['Non conforme', false]]); V.solv = v;
      if (v !== (ppm <= 3000)) T.erreur('Jugement des solvants', `${fr(ppm, 0)} ppm : ${ppm <= 3000 ? 'conforme' : 'au-dessus de la limite ICH Q3C de 3 000 ppm'}.`, 3);
      T.journal(`Méthanol : ${fr(p, 0)} ppm`); fin(`Méthanol saisi : ${fr(p, 0)} ppm.`); } },
    { titre: 'Teneur en eau', sous: 'Karl Fischer volumétrique', vue: 'titrateur', aide: "Prise d'essai de poudre de comprimés, titrage par le réactif de Karl Fischer (titre vérifié le jour même). Spécification du dossier : ≤ 1,0 %.", faire: async (z, fin) => {
      html(z, lien('titrateur')); await lancer(T, z, 'Lancer le titrage');
      const F = 4.9 + r() * 0.2, mg = 480 + r() * 60, eau = 0.35 + r() * 0.3, Vt = eau / 100 * mg / F;
      graphe(z, { x0: 0, x1: Vt * 1.4, y0: 0, y1: 400, xl: 'V réactif (mL)', yl: 'I pol. (µA)', series: [{ f: (v) => (v < Vt ? 20 : 20 + (v - Vt) * 900), c: '#7c3aed' }], lignesV: [[Vt, '#1d4ed8', `${fr(Vt, 3)} mL`]] });
      html(z, `<p class="mono">Titre du réactif : ${fr(F, 3)} mg d'eau/mL ; prise d'essai : ${fr(mg, 1)} mg ; volume au point de fin : ${fr(Vt, 3)} mL</p>`);
      const e = await T.saisie(z, 'Teneur en eau :', '%'); if (ecartRel(e, eau) > 0.03) T.erreur(`Eau ${fr(e, 2)} %`, `V × titre / prise × 100 = ${fr(Vt, 3)} × ${fr(F, 3)} / ${fr(mg, 1)} × 100 = ${fr(eau, 2)} %.`, 2);
      V.eau = e <= 1; T.journal(`Eau : ${fr(e, 2)} %`); fin(`Eau : ${fr(e, 2)} %.`); } },
    { titre: 'Certificat et décision', sous: 'proposition au pharmacien responsable', vue: 'ensemble', aide: "Récapitulez vos conclusions, puis proposez la décision pour le lot L24-117.", faire: async (z, fin) => {
      const L = [['Identification', V.ident], ['Dosage', V.dosage], ['Uniformité de teneur', V.cu], ['Méthanol', V.solv], ['Eau', V.eau]];
      html(z, tab(['Essai', 'Votre conclusion'], L.map(([a, b]) => [a, b ? 'conforme' : '<b style="color:#b42318">non conforme</b>'])));
      const lib = await choisir(T, z, [['Libérer le lot', true], ['Bloquer le lot et ouvrir une déviation / enquête OOS', false]]);
      const toutes = L.every(([, b]) => b), conforme = cas === 'ok';
      if (lib && !toutes) T.erreur('Libération malgré un essai non conforme', 'Un seul essai non conforme suffit à bloquer le lot : on ne libère pas « en attendant ».', 5);
      if (lib !== conforme) T.erreur('Décision', conforme ? 'Le lot était conforme.' : 'Le lot était non conforme.', 4);
      const pourquoi = { ok: '', cu: "ségrégation du mélange en fin de compression : les comprimés du fût 6 sont sous-dosés", solv: 'séchage du grain trop court : méthanol résiduel au-dessus de la limite', dosage: 'erreur de pesée du principe actif à la fabrication : teneur moyenne trop basse' }[cas];
      const cache = cas === 'cu' && ech !== 'plan' ? '<p>Votre échantillonnage n\'a pas vu le défaut : les comprimés sous-dosés venaient de la fin de la compression, que vous n\'avez pas prélevée. Le contrôle ne vaut que ce que vaut l\'échantillon.</p>' : '';
      suiteLot(T, { conforme, libere: lib, pourquoi, cache });
      T.E.q.resultat = `Lot L24-117 : ${lib ? 'libéré' : 'bloqué'}.`; fin(T.E.q.resultat); } },
  ]);
}

/* =================== 2. Enquête OOS =================== */
async function oos(m, T) {
  const r = T.E.r, x = r(), cause = x < 0.36 ? 'masse' : x < 0.7 ? 'integ' : 'aucune';
  const vraie = cause === 'aucune' ? 93.4 : 97.2 + r() * 1.6, msCahier = 25.12, msLog = cause === 'masse' ? 24.12 : 25.12;
  const As = 1251800, Ae0 = As * (vraie / 100) * 25 / (msCahier * 0.998), AeInt = cause === 'integ' ? Ae0 * 93.4 / vraie : Ae0;
  let premier = 'bon', choixCause = null;
  await T.etapes([
    { titre: 'Premier réflexe', sous: 'résultat 93,4 %', vue: 'hplc', aide: "Le logiciel affiche 93,4 % (spécification 95,0–105,0 %). Que faites-vous d'abord ?", faire: async (z, fin) => {
      html(z, lien('hplc')); premier = await choisir(T, z, [['Informer le responsable, conserver solutions, flacons et données ; ne rien réinjecter avant l\'enquête de phase I', 'bon'], ['Réinjecter tout de suite la même solution pour voir', 'reinj'], ['Refaire une préparation et ne garder que le résultat conforme', 'refaire']]);
      if (premier !== 'bon') T.erreur('Premier réflexe', "Réanalyser avant d'avoir cherché une cause, c'est « tester jusqu'à la conformité » : interdit. On fige tout (solutions, données) et on commence la phase I.", 4);
      T.journal('Résultat hors spécification signalé'); fin('Phase I ouverte.'); } },
    { titre: 'Refaire le calcul', sous: 'données brutes', vue: 'hplc', aide: "Comparez le cahier de laboratoire (pesée de l'étalon) et ce qui a été saisi dans le logiciel, puis recalculez la teneur avec la masse réellement pesée.", faire: async (z, fin) => {
      html(z, `<p class="mono">Cahier — étalon pesé : ${fr(msCahier, 2)} mg (pureté 99,8 %), ticket de balance joint<br>Logiciel — masse étalon saisie : ${fr(msLog, 2)} mg<br>Aire étalon (moyenne) : ${As.toLocaleString('fr-FR')} ; aire essai : ${Math.round(AeInt).toLocaleString('fr-FR')} ; prise d'essai équivalant à 25,00 mg</p>`);
      const vr = AeInt / As * msCahier * 0.998 / 25 * 100, t = await T.saisie(z, 'Teneur recalculée avec la masse du cahier :', '%');
      if (ecartRel(t, vr) > 0.006) T.erreur(`Recalcul ${fr(t, 1)} %`, `${Math.round(AeInt).toLocaleString('fr-FR')} / ${As.toLocaleString('fr-FR')} × ${fr(msCahier * 0.998, 2)} / 25,00 × 100 = ${fr(vr, 1)} %.`, 2);
      T.E.q.recalc = vr; T.journal(`Recalcul : ${fr(t, 1)} %`); fin(`Recalcul : ${fr(t, 1)} %.`); } },
    { titre: 'Revoir le chromatogramme', sous: 'intégration, conformité du système', vue: 'hplc', aide: "Conformité du système de la séquence : RSD 0,4 %, facteur de symétrie 1,1, résolution 3,8 (toutes conformes). Regardez l'intégration du pic de l'essai (ligne de base en rouge).", faire: async (z, fin) => {
      const fin0 = cause === 'integ' ? 4.05 : 4.45;
      graphe(z, { x0: 3, x1: 5.2, y0: 0, y1: 1.1, xl: 't (min)', yl: 'mAU (rel.)', series: [{ f: (t) => pic(t, 3.9, 0.16) + 0.012, c: '#2563eb' }, { pts: [[3.45, 0.012], [fin0, cause === 'integ' ? 0.45 : 0.012]], ligne: true, c: '#dc2626' }], lignesV: [[3.45, '#dc2626', 'début'], [fin0, '#dc2626', 'fin']] });
      const v = await choisir(T, z, [['Intégration correcte', true], ['Intégration incorrecte : le pic est coupé avant le retour à la ligne de base', false]]);
      if (v !== (cause !== 'integ')) T.erreur('Lecture de l\'intégration', cause === 'integ' ? "La fin d'intégration est placée sur le flanc descendant du pic : une partie de l'aire est perdue." : "Début et fin d'intégration sont sur la ligne de base : l'intégration est correcte.", 3);
      T.journal('Chromatogramme revu'); fin('Données revues.'); } },
    { titre: 'Conclure la phase I', sous: 'cause de laboratoire ?', vue: 'ensemble', aide: "D'après ce que vous avez vérifié, quelle est la cause du résultat ?", faire: async (z, fin) => {
      choixCause = await choisir(T, z, [['Erreur de transcription de la masse de l\'étalon (cahier ≠ logiciel)', 'masse'], ['Intégration incorrecte du pic', 'integ'], ['Aucune cause de laboratoire démontrée', 'aucune'], ['Erreur de l\'analyste probable, sans preuve', 'suppose']]);
      if (choixCause !== cause) T.erreur('Cause retenue', { masse: 'Le logiciel contenait 24,12 mg au lieu des 25,12 mg pesés : la teneur était sous-estimée de 4 %.', integ: "Le pic était coupé avant la fin : l'aire de l'essai était trop petite.", aucune: "Masse, calcul, intégration et conformité du système étaient corrects : aucune cause de laboratoire n'est démontrée." }[cause] + (choixCause === 'suppose' ? " Une erreur « probable » sans preuve ne permet jamais d'invalider un résultat." : ''), 5);
      T.journal('Phase I conclue'); fin('Conclusion enregistrée.'); } },
    { titre: 'Suite de l\'enquête', sous: 'décision', vue: 'ensemble', aide: 'Que décidez-vous ?', faire: async (z, fin) => {
      const s = await choisir(T, z, [['Invalider le résultat (cause démontrée et documentée), corriger, puis action corrective (CAPA)', 'invalider'], ['Confirmer le résultat hors spécification : lot bloqué, enquête de fabrication (phase II)', 'confirmer'], ['Faire 6 nouvelles analyses et retenir la moyenne', 'moyenne']]);
      const bon = cause === 'aucune' ? 'confirmer' : 'invalider'; if (s !== bon) T.erreur('Suite donnée', s === 'moyenne' ? "Moyenner des résultats pour noyer un résultat hors spécification est interdit." : bon === 'confirmer' ? "Sans cause de laboratoire, le résultat est valide : le lot est hors spécification." : 'La cause de laboratoire est démontrée : le résultat initial est invalidé et la correction documentée.', 5);
      const conforme = cause !== 'aucune', libere = s !== 'confirmer';
      const corps = libere === conforme ? (conforme ? `<p>Résultat invalidé à juste titre : la teneur réelle était ${fr(vraie, 1)} %. Le lot est libéré ; l'action corrective porte sur la cause (double vérification des saisies, règles d'intégration verrouillées).</p>` : "<p>Résultat confirmé à juste titre : le lot reste bloqué, l'enquête de fabrication trouve la cause (pesée du principe actif).</p>")
        : libere ? `<p><b>Le lot était réellement hors spécification (${fr(vraie, 1)} %).</b> ${s === 'moyenne' ? 'La moyenne de nouvelles analyses l\'a fait passer : c\'est du « test jusqu\'à la conformité »,' : 'Invalider sans cause démontrée,'} relevé à la première inspection : lettre d'avertissement ou injonction, rappel du lot, perte de confiance dans tout le laboratoire.</p>`
          : `<p><b>Le lot était conforme (${fr(vraie, 1)} %)</b> : l'erreur venait du laboratoire. En confirmant le résultat, vous bloquez et faites détruire un lot bon, et la vraie cause (au laboratoire) reste en place pour les prochains lots.</p>`;
      T.E.q.extra = bloc('Ce que votre décision a entraîné', `<p>Cause réelle : <b>${{ masse: 'transcription de la masse de l\'étalon', integ: 'intégration coupée', aucune: 'pas de cause de laboratoire : le lot est sous-dosé' }[cause]}</b>.</p>${corps}${premier !== 'bon' ? '<p>Et votre premier geste (réanalyser avant l\'enquête) aurait suffi à rendre toute l\'enquête irrecevable en inspection.</p>' : ''}`);
      T.E.q.resultat = { invalider: 'Résultat invalidé', confirmer: 'OOS confirmé, lot bloqué', moyenne: 'Moyenne de nouvelles analyses' }[s] + '.'; fin(T.E.q.resultat); } },
  ]);
}

/* =================== 3. Boucle d'eau purifiée =================== */
async function eau(m, T) {
  const r = T.E.r, sstKo = r() < 0.25, pouKo = !sstKo && r() < 0.35, tendance = r() < 0.5;
  const rw = 0.05 + r() * 0.03, rs = 0.53 + r() * 0.04, rss = rw + (rs - rw) * (sstKo ? 0.74 + r() * 0.06 : 0.93 + r() * 0.12), eff = (rss - rw) / (rs - rw) * 100;
  let sstDit = true, ko = [];
  await T.etapes([
    { titre: "Aptitude de l'analyseur", sous: 'efficacité de réponse', vue: 'toc', aide: "Réponses de l'analyseur (mg/L de carbone) : eau du réactif rw, saccharose rs et 1,4-benzoquinone rss (0,50 mg/L de C). Efficacité = (rss − rw) / (rs − rw) × 100, acceptée de 85 à 115 %.", faire: async (z, fin) => {
      html(z, lien('toc')); await lancer(T, z, 'Lancer l\'essai d\'aptitude');
      html(z, tab(['Solution', 'Réponse (mg/L C)'], [['Eau du réactif (rw)', fr(rw, 3)], ['Saccharose (rs)', fr(rs, 3)], ['1,4-benzoquinone (rss)', fr(rss, 3)]]));
      const e = await T.saisie(z, 'Efficacité de réponse :', '%'); if (ecartRel(e, eff) > 0.02) T.erreur(`Efficacité ${fr(e, 1)} %`, `(${fr(rss, 3)} − ${fr(rw, 3)}) / (${fr(rs, 3)} − ${fr(rw, 3)}) × 100 = ${fr(eff, 1)} %.`, 2);
      sstDit = await choisir(T, z, [["Système apte : les résultats du jour sont recevables", true], ['Système non apte : aucun résultat recevable, maintenance puis nouvel essai', false]]);
      if (sstDit !== !sstKo) T.erreur('Aptitude du système', `${fr(eff, 1)} % : ${sstKo ? 'hors de 85–115 %, le système ne détecte pas correctement les composés difficiles à oxyder' : 'dans 85–115 %, le système est apte'}.`, 4);
      T.journal(`Efficacité de réponse : ${fr(e, 1)} %`); fin(`Efficacité : ${fr(eff, 1)} %.`); } },
    { titre: "Points d'usage", sous: 'COT et conductivité', vue: 'toc', aide: "Résultats du matin (conductivité ramenée à 20 °C). Cochez les points d'usage non conformes (COT > 500 ppb ou conductivité > 4,3 µS/cm).", faire: async (z, fin) => {
      const P = ['POU-1 granulation', 'POU-2 laverie', 'POU-3 préparation', 'POU-4 laboratoire', 'POU-5 enrobage', 'POU-6 retour de boucle'].map((n, i) => ({ n, cot: 90 + r() * 220, k: 0.7 + r() * 1.6 }));
      if (pouKo) { const i = Math.floor(r() * 6); if (r() < 0.5) P[i].cot = 540 + r() * 120; else P[i].k = 4.6 + r() * 0.8; }
      html(z, tab(['Point', 'COT (ppb)', 'Conductivité (µS/cm)'], P.map((p) => [p.n, fr(p.cot, 0), fr(p.k, 2)])));
      ko = await cocher(T, z, P.map((p, i) => [p.n, String(i)])); const vrai = P.map((p, i) => (p.cot > 500 || p.k > 4.3 ? String(i) : null)).filter(Boolean);
      if (ko.join() !== vrai.join()) T.erreur("Points d'usage", vrai.length ? `Non conforme : ${vrai.map((i) => P[i].n).join(', ')}.` : 'Tous les points étaient conformes.', 3);
      S.pou = vrai.length > 0; T.journal(`Points non conformes cochés : ${ko.length}`); fin('Résultats lus.'); } },
    { titre: 'Tendance', sous: '14 jours, POU-3', vue: 'toc', aide: 'COT au point d\'usage POU-3 sur deux semaines. Limite d\'alerte 300 ppb, limite d\'action 450 ppb, spécification 500 ppb.', faire: async (z, fin) => {
      const pts = Array.from({ length: 14 }, (_, i) => [i + 1, (tendance ? 150 + i * 19 : 180) + (r() - 0.5) * 50]);
      graphe(z, { x0: 0, x1: 15, y0: 0, y1: 600, xl: 'jour', yl: 'COT (ppb)', series: [{ pts, ligne: true, c: '#2563eb' }], lignesH: [[300, '#d97706', 'alerte'], [450, '#dc2626', 'action'], [500, '#7f1d1d', 'spécification']] });
      const a = await choisir(T, z, [['Rien à faire : tout est sous la spécification', 'rien'], ['Ouvrir une enquête sur la dérive et renforcer la surveillance ; sanitisation programmée', 'agir'], ['Arrêter immédiatement toute la production du site', 'arret']]);
      const bon = tendance ? 'agir' : 'rien'; if (a !== bon) T.erreur('Lecture de la tendance', tendance ? "Les valeurs montent régulièrement et dépassent l'alerte : on agit avant d'atteindre la spécification (c'est le rôle des limites d'alerte et d'action)." : 'Les valeurs sont stables et sous la limite d\'alerte : pas d\'action particulière.', 2);
      T.journal('Tendance lue'); fin(tendance ? 'Dérive montante.' : 'Tendance stable.'); } },
    { titre: 'Feu vert à la production ?', sous: 'granulation de ce matin', vue: 'ensemble', aide: "La granulation humide utilise l'eau du POU-1. Que répondez-vous à la production ?", faire: async (z, fin) => {
      const d = await choisir(T, z, [['Feu vert : lancer la granulation', 'go'], ['Pas de feu vert : attendre une eau démontrée conforme', 'stop']]);
      const bon = sstKo || pouKo ? 'stop' : 'go'; if (d !== bon) T.erreur('Décision', sstKo ? "L'analyseur n'était pas apte : aucun résultat du jour ne prouve la qualité de l'eau." : pouKo ? "Un point d'usage de la boucle est non conforme : la boucle entière est suspecte jusqu'à l'enquête." : "L'analyseur était apte et tous les points conformes : la production pouvait démarrer.", 4);
      const corps = d === bon ? (bon === 'go' ? '<p>La granulation démarre avec une eau conforme et un dossier complet.</p>' : '<p>La production attend : c\'est le prix d\'une décision fondée. Les lots fabriqués avec une eau douteuse auraient tous été en déviation.</p>')
        : d === 'go' ? `<p><b>La granulation a été faite avec une eau dont la qualité n'était pas démontrée.</b> ${sstKo ? "L'analyseur sous-estimait le carbone organique : la boucle était en réalité contaminée (biofilm)." : "La contamination d'un point d'usage venait de la boucle."} Les lots fabriqués sont bloqués, enquête, sanitisation, et souvent destruction.</p>` : '<p><b>Vous avez arrêté une production pour rien</b> : l\'eau était conforme et l\'analyseur apte. Retard, équipes immobilisées, lot décalé.</p>';
      T.E.q.extra = bloc('Ce que votre décision a entraîné', `<p>Vérité : ${sstKo ? `analyseur non apte (efficacité ${fr(eff, 1)} %)` : pouKo ? "un point d'usage hors spécification" : 'eau conforme, analyseur apte'}${tendance ? ', et une dérive montante à POU-3' : ''}.</p>${corps}`);
      T.E.q.resultat = d === 'go' ? 'Feu vert donné.' : 'Production en attente.'; fin(T.E.q.resultat); } },
  ]);
}

/* =================== 4. Polymorphe =================== */
async function polymorphe(m, T) {
  const r = T.E.r, lot = r() < 0.45 ? 'A' : r() < 0.6 ? 'B' : 'AB', perte = 5.0 + r() * 0.6, nH = perte * 330 / (18 * (100 - perte));
  const PA = [[8.6, 0.55], [12.9, 0.9], [17.3, 0.6], [21.8, 0.45], [25.9, 0.35]], PB = [[7.4, 0.7], [11.2, 0.5], [15.6, 0.85], [19.9, 0.4], [24.1, 0.3]], PH = [[6.1, 0.8], [10.4, 0.55], [14.2, 0.4]];
  const motif = (P, k = 1) => (x) => k * P.reduce((s, [c, h]) => s + h * pic(x, c, 0.12), 0);
  let forme = 'A';
  await T.etapes([
    { titre: 'Identifier la forme du lot pilote', sous: 'DRX sur poudre', vue: 'drx', aide: "Diffractogramme du lot pilote (en bleu), à comparer aux références des formes A et B (positions des raies, 2θ).", faire: async (z, fin) => {
      html(z, lien('drx')); await lancer(T, z, 'Lancer l\'acquisition');
      const f = lot === 'A' ? motif(PA) : lot === 'B' ? motif(PB) : (x) => motif(PA, 0.7)(x) + motif(PB, 0.45)(x);
      graphe(z, { x0: 5, x1: 30, y0: 0, y1: 1.1, xl: '2θ (°)', yl: 'I (rel.)', series: [{ f: (x) => 0.04 + f(x), c: '#2563eb', nom: 'lot pilote' }] });
      html(z, `<p class="mono">Forme A : ${PA.map((p) => fr(p[0], 1)).join(' ; ')}°<br>Forme B : ${PB.map((p) => fr(p[0], 1)).join(' ; ')}°</p>`);
      const v = await choisir(T, z, [['Forme A pure', 'A'], ['Forme B pure', 'B'], ['Mélange A + B', 'AB']]);
      if (v !== lot) T.erreur('Identification de la forme', { A: 'Seules les raies de A sont présentes.', B: 'Seules les raies de B sont présentes.', AB: 'Les raies des deux formes sont présentes : mélange (cristallisation mal maîtrisée).' }[lot], 3);
      T.journal(`DRX lot pilote : ${v}`); fin('Diffractogramme interprété.'); } },
    { titre: 'Choisir la forme à développer', sous: 'DSC des deux formes', vue: 'dsc', aide: "DSC des formes pures, 10 °C/min. Forme A : fusion à 171 °C, ΔHf = 31 kJ/mol. Forme B : fusion à 152 °C, ΔHf = 26 kJ/mol, sans transition avant la fusion.", faire: async (z, fin) => {
      html(z, lien('dsc')); await lancer(T, z, 'Lancer les deux thermogrammes');
      graphe(z, { x0: 100, x1: 190, y0: -1, y1: 0.3, xl: 'T (°C)', yl: 'flux (endo ↓)', series: [{ f: (t) => -0.9 * pic(t, 171, 1.8), c: '#2563eb', nom: 'forme A' }, { f: (t) => -0.75 * pic(t, 152, 1.8) - 0.02, c: '#dc2626', nom: 'forme B' }] });
      forme = await choisir(T, z, [['Forme A : fond plus haut avec une plus grande enthalpie, monotrope, stable à toute température', 'A'], ['Forme B : plus soluble, donc meilleure biodisponibilité, on la garde', 'B']]);
      if (forme !== 'A') T.erreur('Choix de la forme', "B est la forme métastable (règle de la chaleur de fusion) : elle peut se transformer en A pendant la fabrication ou le stockage, et la dissolution change avec elle. On développe la forme stable, sauf raison démontrée.", 5);
      T.journal(`Forme choisie : ${forme}`); fin(`Forme ${forme} retenue.`); } },
    { titre: 'Lot recristallisé dans l\'eau', sous: 'ATG', vue: 'atg', aide: "Un lot recristallisé dans l'eau perd de la masse entre 60 et 110 °C (déshydratation), avant la décomposition vers 260 °C. M(PX-214 anhydre) = 330 g/mol.", faire: async (z, fin) => {
      html(z, lien('atg')); await lancer(T, z, 'Lancer la thermogravimétrie');
      graphe(z, { x0: 25, x1: 300, y0: 40, y1: 102, xl: 'T (°C)', yl: 'masse (%)', series: [{ f: (t) => 100 - perte / (1 + Math.exp(-(t - 88) / 7)) - 50 / (1 + Math.exp(-(t - 265) / 10)), c: '#2f8a5f' }], lignesH: [[100 - perte, '#8a857a', `${fr(100 - perte, 1)} %`]] });
      const n = await T.saisie(z, 'Molécules d\'eau par molécule de PX-214 :', ''); if (Math.abs(n - nH) > 0.15) T.erreur(`n = ${fr(n, 2)}`, `n = ${fr(perte, 1)} × 330 / (18 × ${fr(100 - perte, 1)}) = ${fr(nH, 2)} : monohydrate.`, 3);
      T.journal(`Hydrate : n = ${fr(n, 2)}`); fin(`Perte ${fr(perte, 1)} % : monohydrate.`); } },
    { titre: 'Échantillon de stabilité', sous: '3 mois, 40 °C / 75 % HR', vue: 'drx', aide: "Comprimés de la forme choisie, flacon PEHD sans déshydratant, après 3 mois à 40 °C et 75 % d'humidité relative. Nouveau diffractogramme (en bleu) ; références du monohydrate : 6,1 ; 10,4 ; 14,2°.", faire: async (z, fin) => {
      const base = forme === 'A' ? PA : PB;
      graphe(z, { x0: 5, x1: 30, y0: 0, y1: 1.1, xl: '2θ (°)', yl: 'I (rel.)', series: [{ f: (x) => 0.04 + motif(base, 0.75)(x) + motif(PH, 0.5)(x), c: '#2563eb', nom: 'stabilité 3 mois' }] });
      const a = await choisir(T, z, [['Le monohydrate apparaît : changer de conditionnement (blister aluminium/aluminium ou déshydratant), suivre la dissolution', 'agir'], ['Rien à signaler, les raies principales sont toujours là', 'rien']]);
      if (a !== 'agir') T.erreur('Stabilité', "Trois raies nouvelles (6,1 ; 10,4 ; 14,2°) : le monohydrate se forme à l'humidité. Le conditionnement doit protéger de l'eau, et la dissolution être surveillée.", 3);
      T.E.q.extra = bloc('Ce que vos choix ont entraîné', forme === 'A'
        ? `<p>Vous développez la forme stable A${a === 'agir' ? ' et protégez les comprimés de l\'humidité : les lots cliniques puis commerciaux gardent la même dissolution.' : ', mais sans protéger de l\'humidité : au bout de 18 mois en zone chaude, la dissolution baisse, des lots sortent de la spécification de stabilité et sont rappelés.'}</p>`
        : `<p><b>Vous développez la forme métastable B.</b> Un jour, un lot cristallise en A (il suffit de germes de la forme stable) : la dissolution s'effondre, les lots ne passent plus la spécification. C'est arrivé au ritonavir en 1998 : la forme II, plus stable et deux fois moins soluble, est apparue après la mise sur le marché, les gélules ont dû être retirées et reformulées.</p>`);
      T.E.q.resultat = `Forme développée : ${forme}.`; fin('Stabilité interprétée.'); } },
  ]);
}

/* =================== 5. Criblage =================== */
async function criblage(m, T) {
  const r = T.E.r, mauvaise = r() < 0.3, mun = 52000 + r() * 3000, sn = mauvaise ? 7600 + r() * 1500 : 2200 + r() * 600, mup = 6000 + r() * 800, sp = mauvaise ? 2400 : 700 + r() * 300;
  const Z = 1 - 3 * (sn + sp) / Math.abs(mun - mup);
  const C = [{ n: 'CPD-118', ic: 0.09, max: 55 }, { n: 'CPD-245', ic: 0.35 + r() * 0.15, max: 100 }, { n: 'CPD-307', ic: 4 + r() * 2, max: 98 }];
  let valide = true;
  await T.etapes([
    { titre: 'Gamme de dilution', sous: 'robot pipeteur', vue: 'opentrons', aide: "Le robot prépare 8 concentrations par composé : 10 µM au point 1, puis dilutions successives au 1/3 (20 µL de la solution précédente + 40 µL de tampon).", faire: async (z, fin) => {
      html(z, lien('opentrons')); await lancer(T, z, 'Lancer le protocole');
      const c5 = 10 / 3 ** 4, v = await T.saisie(z, 'Concentration au point 5 :', 'µM'); if (ecartRel(v, c5) > 0.03) T.erreur(`Point 5 : ${fr(v, 3)} µM`, `10 / 3⁴ = ${fr(c5, 3)} µM (quatre dilutions au 1/3 après le point 1).`, 2);
      const t = await choisir(T, z, [['Facteur 3 : 20 µL dans 40 µL de tampon', 'bon'], ['Facteur 3 : 20 µL dans 60 µL de tampon', 'faux']]); if (t !== 'bon') T.erreur('Volumes de dilution', '20 µL dans 60 µL donne 80 µL au total : facteur 4. Pour 1/3 : 20 + 40 µL.', 2);
      T.journal('Gamme de dilution vérifiée'); fin('Gamme : 10 µM → 4,6 nM.'); } },
    { titre: 'Qualité de la plaque', sous: "facteur Z'", vue: 'lecteur', aide: "16 puits de contrôle négatif (enzyme sans inhibiteur : signal maximal) et 16 de contrôle positif (inhibiteur de référence : signal minimal). Z' = 1 − 3(σ₊ + σ₋) / |μ₊ − μ₋|.", faire: async (z, fin) => {
      html(z, lien('lecteur')); await lancer(T, z, 'Lire la plaque');
      html(z, tab(['Contrôles', 'Moyenne (RFU)', 'Écart-type'], [['négatif (0 % inhibition)', fr(mun, 0), fr(sn, 0)], ['positif (100 % inhibition)', fr(mup, 0), fr(sp, 0)]]));
      const zp = await T.saisie(z, "Facteur Z' :", ''); if (Math.abs(zp - Z) > 0.03) T.erreur(`Z' = ${fr(zp, 2)}`, `1 − 3 × (${fr(sn, 0)} + ${fr(sp, 0)}) / ${fr(mun - mup, 0)} = ${fr(Z, 2)}.`, 2);
      valide = await choisir(T, z, [["Plaque valide (Z' ≥ 0,5)", true], ['Plaque non valide : à refaire', false]]);
      if (valide !== (Z >= 0.5)) T.erreur('Validation de la plaque', `Z' = ${fr(Z, 2)} : ${Z >= 0.5 ? 'plaque valide' : 'contrôles trop dispersés, les touches ne sont pas interprétables'}.`, 4);
      T.journal(`Z' saisi : ${fr(zp, 2)}`); fin(`Z' = ${fr(Z, 2)}.`); } },
    { titre: 'Courbes dose-réponse', sous: 'CI50', vue: 'lecteur', aide: "% d'inhibition en fonction du log de la concentration (µM) pour les trois composés retenus au criblage primaire.", faire: async (z, fin) => {
      const h = (c) => (lc) => c.max / (1 + 10 ** (Math.log10(c.ic) - lc)), xs = Array.from({ length: 8 }, (_, i) => Math.log10(10 / 3 ** i));
      graphe(z, { x0: -2.5, x1: 1.2, y0: -5, y1: 110, xl: 'log [C] (µM)', yl: '% inhibition', series: C.map((c, i) => ({ pts: xs.map((x) => [x, h(c)(x) + (r() - 0.5) * (mauvaise ? 30 : 6)]), ligne: true, c: ['#dc2626', '#2563eb', '#2f8a5f'][i], nom: c.n })), lignesH: [[50, '#8a857a', '50 %']] });
      const v = await T.saisie(z, 'CI50 de CPD-245 (lue à 50 %) :', 'µM'); if (ecartRel(v, C[1].ic) > 0.35) T.erreur(`CI50 ${fr(v, 2)} µM`, `La courbe de CPD-245 croise 50 % vers log C = ${fr(Math.log10(C[1].ic), 2)}, soit ${fr(C[1].ic, 2)} µM.`, 2);
      T.journal(`CI50 CPD-245 : ${fr(v, 2)} µM`); fin('Courbes lues.'); } },
    { titre: 'Quel composé progresse ?', sous: 'décision de l\'équipe projet', vue: 'ensemble', aide: "Un seul composé passe en confirmation (nouvelle plaque, puis stabilité plasmatique et sélectivité, sur la cellule robotisée).", faire: async (z, fin) => {
      html(z, '<p class="petit"><a href="criblage.html" target="_blank" rel="noopener">Voir la cellule robotisée de criblage ↗</a></p>');
      const d = await choisir(T, z, [['CPD-118 : la CI50 la plus basse', 'c1'], ['CPD-245 : courbe complète, CI50 sub-micromolaire', 'c2'], ['CPD-307 : courbe la plus régulière', 'c3'], ['Aucun : refaire la plaque d\'abord', 'refaire']]);
      const bon = Z < 0.5 ? 'refaire' : 'c2'; if (d !== bon) T.erreur('Choix du composé', Z < 0.5 ? "Avec Z' < 0,5, aucune courbe de cette plaque n'est fiable : on refait la plaque avant de classer." : d === 'c1' ? "CPD-118 plafonne à 55 % : inhibition partielle, souvent un artefact (agrégation, précipitation, interférence de fluorescence). À confirmer, pas à faire progresser." : "CPD-245 donne une courbe complète jusqu'à 100 % avec une CI50 sub-micromolaire : c'est la touche la plus solide.", 4);
      T.E.q.extra = bloc('Ce que votre décision a entraîné', d === bon ? (bon === 'refaire' ? "<p>La plaque refaite (nouveau lot d'enzyme) donne Z' = 0,71 : le classement devient fiable et CPD-245 sort en tête.</p>" : '<p>CPD-245 est confirmé en duplicate, stable dans le plasma : il entre en optimisation. Six mois de chimie médicinale sur une base solide.</p>')
        : d === 'c1' ? '<p><b>CPD-118 était un agrégat colloïdal</b> : son « inhibition » disparaît dès qu\'on ajoute un détergent. Trois mois de synthèse de dérivés pour rien.</p>' : Z < 0.5 ? "<p><b>La plaque n'était pas exploitable</b> : le composé choisi ne se confirme pas sur la plaque refaite. Le temps de chimie engagé est perdu, et une vraie touche a peut-être été écartée.</p>" : d === 'refaire' ? '<p>La plaque était bonne : la refaire a coûté une semaine et des réactifs, sans changer le classement.</p>' : '<p>CPD-307 est dix fois moins puissant : il faudra beaucoup plus d\'optimisation, et la vraie meilleure touche reste au congélateur.</p>');
      T.E.q.resultat = `Décision : ${{ c1: 'CPD-118', c2: 'CPD-245', c3: 'CPD-307', refaire: 'plaque à refaire' }[d]}.`; fin(T.E.q.resultat); } },
  ]);
}

/* =================== 6. Bioproduction (qPCR) =================== */
async function bioprod(m, T) {
  const r = T.E.r, a = -3.32 - (r() - 0.3) * 0.25, b = 22.1 + r() * 0.6, eff = (10 ** (-1 / a) - 1) * 100, haut = r() < 0.3, inhib = r() < 0.25;
  const q = haut ? 70 + r() * 40 : 4 + r() * 20, Ct = a * Math.log10(q) + b, ngDose = q * 200 / 1000;   /* q en pg par réaction ; 1 réaction = 1/200 de dose */
  const V = {};
  await T.etapes([
    { titre: 'Courbe standard', sous: 'ADN de CHO, 10 ng → 1 pg', vue: 'qpcr', aide: "Le logiciel trace Ct en fonction de log₁₀(quantité en pg) : pente a et ordonnée b affichées. Efficacité = 10^(−1/a) − 1, acceptée de 90 à 110 %.", faire: async (z, fin) => {
      html(z, lien('qpcr')); await lancer(T, z, 'Lancer le run');
      const pts = [4, 3, 2, 1, 0].map((l) => [l, a * l + b + (r() - 0.5) * 0.2]);
      graphe(z, { x0: -0.5, x1: 4.5, y0: 5, y1: 30, xl: 'log₁₀ q (pg)', yl: 'Ct', series: [{ pts, c: '#7c3aed' }, { f: (l) => a * l + b, c: '#7c3aed', w: 1 }] });
      html(z, `<p class="mono">Pente a = ${fr(a, 3)} ; b = ${fr(b, 2)} ; R² = 0,998</p>`);
      const e = await T.saisie(z, 'Efficacité de la PCR :', '%'); if (Math.abs(e - eff) > 1.5) T.erreur(`Efficacité ${fr(e, 1)} %`, `10^(−1/${fr(a, 3)}) − 1 = ${fr(eff, 1)} %.`, 2);
      T.journal(`Efficacité : ${fr(e, 1)} %`); fin(`Efficacité ${fr(eff, 1)} % : courbe acceptable.`); } },
    { titre: 'ADN résiduel du lot', sous: 'ng par dose', vue: 'qpcr', aide: "Ct moyen de l'échantillon (triplicat). Chaque réaction contient l'ADN extrait de 1/200 de dose. Limite : 10 ng par dose.", faire: async (z, fin) => {
      html(z, `<p class="mono">Ct échantillon (moyenne de 3) : ${fr(Ct, 2)} ; contrôle d'extraction (ajout connu) : rendement 92 %</p>`);
      const x = await T.saisie(z, 'ADN résiduel :', 'ng/dose'); if (ecartRel(x, ngDose) > 0.08) T.erreur(`ADN ${fr(x, 2)} ng/dose`, `q = 10^((Ct − b)/a) = 10^((${fr(Ct, 2)} − ${fr(b, 2)}) / ${fr(a, 3)}) = ${fr(q, 1)} pg par réaction ; × 200 = ${fr(q * 200, 0)} pg = ${fr(ngDose, 2)} ng par dose.`, 3);
      V.adn = await choisir(T, z, [['Conforme (≤ 10 ng/dose)', true], ['Non conforme', false]]); if (V.adn !== !haut) T.erreur('Jugement ADN résiduel', `${fr(ngDose, 2)} ng/dose : ${haut ? 'au-dessus' : 'en dessous'} de la limite de 10 ng.`, 3);
      T.journal(`ADN résiduel : ${fr(x, 2)} ng/dose`); fin('ADN résiduel jugé.'); } },
    { titre: 'Recherche de mycoplasmes', sous: 'amplification + contrôles', vue: 'qpcr', aide: "Lisez les quatre puits : témoin positif, témoin négatif, échantillon, contrôle interne ajouté à l'échantillon.", faire: async (z, fin) => {
      html(z, tab(['Puits', 'Cible mycoplasme (Ct)', 'Contrôle interne (Ct)'], [['Témoin positif', fr(30.8, 1), '—'], ['Témoin négatif', 'pas d\'amplification', '—'], ['Échantillon', 'pas d\'amplification', inhib ? '<b>pas d\'amplification</b>' : fr(28.4 + r(), 1)]]));
      V.myco = await choisir(T, z, [['Négatif : absence de mycoplasmes', 'neg'], ['Positif', 'pos'], ['Invalide : refaire l\'essai (extraction diluée)', 'inv']]);
      const bon = inhib ? 'inv' : 'neg'; if (V.myco !== bon) T.erreur('Lecture mycoplasmes', inhib ? "Le contrôle interne de l'échantillon n'amplifie pas : la réaction était inhibée, un « négatif » ne prouve rien. Résultat invalide." : 'Témoins conformes et contrôle interne amplifié : l\'échantillon est négatif.', 4);
      T.journal(`Mycoplasmes : ${V.myco}`); fin('Lecture enregistrée.'); } },
    { titre: 'Décision', sous: 'libération du lot', vue: 'ensemble', aide: 'Que proposez-vous pour le lot d\'anticorps ?', faire: async (z, fin) => {
      const d = await choisir(T, z, [['Libérer le lot', 'lib'], ['Bloquer : ADN résiduel hors limite', 'adn'], ['Attendre : refaire la recherche de mycoplasmes avant toute décision', 'attendre']]);
      const bon = haut ? 'adn' : inhib ? 'attendre' : 'lib'; if (d !== bon) T.erreur('Décision', haut ? "L'ADN résiduel dépasse 10 ng/dose : le lot ne peut pas être libéré." : inhib ? 'Sans résultat valide de mycoplasmes, on ne libère pas un lot de biothérapie.' : 'Tous les résultats étaient valides et conformes : le lot pouvait être libéré.', 5);
      const conforme = !haut && !inhib, libere = d === 'lib';
      T.E.q.extra = bloc('Ce que votre décision a entraîné', `<p>Vérité : ${haut ? `ADN résiduel ${fr(ngDose, 1)} ng/dose (purification insuffisante)` : inhib ? "réaction inhibée : on ne savait pas s'il y avait des mycoplasmes" : 'lot conforme'}.</p>` + (d === bon ? '<p>Décision juste.</p>' : libere ? `<p><b>Un lot de biothérapie libéré sans preuve de sa qualité.</b> ${inhib ? "Le contrôle refait plus tard est positif : toute la campagne de production est contaminée, rappel et arrêt de l'usine pour décontamination." : "L'excès d'ADN de cellule hôte découvert en revue de lot impose le rappel."}</p>` : bon === 'lib' ? "<p>Lot bloqué ou retardé alors que ses résultats permettaient la libération : des patients attendent un traitement disponible en flux tendu.</p>"
        : bon === 'adn' ? "<p>Le lot n'est pas libéré, mais vous n'avez pas vu que l'ADN résiduel le rendait non conforme : il reste en attente au lieu d'ouvrir l'enquête sur la purification, et les lots suivants sortent avec le même défaut.</p>"
        : "<p>Vous bloquez pour l'ADN, qui était conforme, et passez à côté du vrai problème : le résultat mycoplasmes invalide. La déviation part sur une fausse piste.</p>"));
      T.E.q.resultat = { lib: 'Lot libéré.', adn: 'Lot bloqué (ADN).', attendre: 'Décision suspendue.' }[d]; fin(T.E.q.resultat); } },
  ]);
}

/* =================== 7. Homéopathie =================== */
async function homeo(m, T) {
  const r = T.E.r, subst = r() < 0.25, ethKo = !subst && r() < 0.3, eth = ethKo ? 56 + r() * 3 : 63 + r() * 3.5, dossierKo = r() < 0.5;
  const V = {};
  await T.etapes([
    { titre: 'Identité de la teinture mère', sous: 'empreinte HPLC', vue: 'hplc', aide: "Empreinte chromatographique de la teinture mère reçue (bleu) comparée à la teinture mère de référence (gris) : les pics marqueurs (lactones sesquiterpéniques et flavonoïdes) doivent être présents aux mêmes temps.", faire: async (z, fin) => {
      html(z, lien('hplc')); await lancer(T, z, 'Lancer l\'analyse');
      const ref = (t) => 0.5 * pic(t, 3.2, 0.12) + 0.8 * pic(t, 5.6, 0.14) + 0.6 * pic(t, 7.4, 0.13) + 0.35 * pic(t, 9.1, 0.15);
      const lot = subst ? (t) => 0.5 * pic(t, 3.2, 0.12) + 0.15 * pic(t, 5.6, 0.14) + 0.7 * pic(t, 6.5, 0.14) + 0.35 * pic(t, 9.1, 0.15) : (t) => ref(t) * (0.92 + 0.1 * Math.sin(t));
      graphe(z, { x0: 0, x1: 11, y0: 0, y1: 1, xl: 't (min)', yl: 'mAU 280 nm (rel.)', series: [{ f: (t) => ref(t) + 0.02, c: '#a8a29e', nom: 'référence' }, { f: lot, c: '#2563eb', nom: 'lot reçu' }] });
      V.ident = await choisir(T, z, [['Empreinte conforme à la référence', true], ['Non conforme : marqueurs absents ou pic étranger', false]]);
      if (V.ident !== !subst) T.erreur('Identité', subst ? "Le marqueur à 5,6 min est presque absent et un pic étranger sort à 6,5 min : substitution ou falsification de la plante. Lot refusé au fournisseur." : 'Mêmes pics aux mêmes temps : identité conforme.', 4);
      T.journal('Empreinte HPLC lue'); fin('Identité jugée.'); } },
    { titre: 'Teneur en éthanol', sous: 'CPG, étalon interne', vue: 'gc', aide: "Rapport des aires éthanol / étalon interne : solution de référence à 65,0 % V/V et teinture mère, préparées pareil. Spécification du fournisseur : 62 à 68 % V/V.", faire: async (z, fin) => {
      html(z, lien('gc')); await lancer(T, z, 'Lancer l\'injection');
      const rr = 1.284 * (1 + (r() - 0.5) * 0.01), re = rr * eth / 65;
      html(z, `<p class="mono">Rapport éthanol/étalon interne — référence (65,0 % V/V) : ${fr(rr, 3)} ; teinture mère : ${fr(re, 3)}</p>`);
      const e = await T.saisie(z, 'Éthanol de la teinture mère :', '% V/V'); if (Math.abs(e - eth) > 0.4) T.erreur(`Éthanol ${fr(e, 1)} %`, `${fr(re, 3)} / ${fr(rr, 3)} × 65,0 = ${fr(eth, 1)} % V/V.`, 2);
      V.eth = await choisir(T, z, [['Conforme (62–68 %)', true], ['Non conforme', false]]); if (V.eth !== !ethKo) T.erreur('Jugement éthanol', `${fr(eth, 1)} % V/V : ${ethKo ? 'en dessous de 62 % (teinture mère diluée ou mal conservée : évaporation)' : 'conforme'}.`, 3);
      T.journal(`Éthanol : ${fr(e, 1)} % V/V`); fin('Éthanol mesuré.'); } },
    { titre: 'Dilutions hahnemanniennes', sous: 'CH', vue: 'ensemble', aide: "Chaque passage : 1 partie de la dilution précédente + 99 parties de véhicule (éthanol), dans un nouveau flacon, puis dynamisation.", faire: async (z, fin) => {
      const n = await T.saisie(z, 'Facteur de dilution de la 5 CH par rapport à la souche : 10 puissance', ''); if (n !== 10) T.erreur(`5 CH = 10^${fr(n, 0)}`, '100⁵ = 10¹⁰.', 2);
      const f = await T.saisie(z, 'Nombre de flacons (passages) entre la 1 CH et la 9 CH :', ''); if (f !== 8) T.erreur(`${fr(f, 0)} passages`, 'De 1 CH à 9 CH : 8 passages, un nouveau flacon à chacun (méthode hahnemannienne, flacons séparés).', 2);
      T.journal('Dilutions vérifiées'); fin('Calculs de dilution faits.'); } },
    { titre: 'Relire le dossier de lot', sous: 'intégrité des données', vue: 'ensemble', aide: "Extrait du dossier de fabrication de la 9 CH. Cochez les anomalies.", faire: async (z, fin) => {
      const L = [['1 CH → 5 CH', '12/03 08:10–08:52', 'M. L.', 'M. L. / A. B.'], ['6 CH', '12/03 08:58', 'M. L.', dossierKo ? '<i>(vide)</i>' : 'A. B.'], ['7 CH', '12/03 09:06', 'M. L.', 'A. B.'], ['8 CH', dossierKo ? '12/03 08:40 (corrigé au blanc correcteur)' : '12/03 09:14', 'M. L.', 'A. B.'], ['9 CH', '12/03 09:22', 'M. L.', 'A. B.']];
      html(z, tab(['Passage', 'Heure', 'Opérateur', 'Vérificateur'], L));
      const c = await cocher(T, z, [['Visa de vérification manquant', 'visa'], ['Heure incohérente et correction illisible (blanc correcteur)', 'heure'], ['Aucune anomalie', 'rien']]);
      const vrai = dossierKo ? ['visa', 'heure'] : ['rien']; if (c.sort().join() !== vrai.join()) T.erreur('Revue du dossier', dossierKo ? "Visa manquant à la 6 CH et heure de la 8 CH antérieure à la 7 CH, corrigée au blanc correcteur : données non contemporaines et illisibles (ALCOA). Déviation à ouvrir." : 'Le dossier était complet et cohérent.', 3);
      V.dossier = !dossierKo; T.journal('Dossier relu'); fin('Revue faite.'); } },
    { titre: 'Décision', sous: 'souche et dilutions', vue: 'ensemble', aide: 'Que décidez-vous pour la teinture mère et le lot de 9 CH ?', faire: async (z, fin) => {
      const d = await choisir(T, z, [['Tout accepter : teinture mère et 9 CH libérées', 'ok'], ['Refuser la teinture mère au fournisseur', 'tm'], ['Teinture mère acceptée, 9 CH bloquée en attendant la déviation sur le dossier', 'dossier']]);
      const bon = subst || ethKo ? 'tm' : dossierKo ? 'dossier' : 'ok'; if (d !== bon) T.erreur('Décision', subst || ethKo ? 'La teinture mère est non conforme : elle est refusée, et rien ne doit être fabriqué avec.' : dossierKo ? "Le dossier de la 9 CH n'est pas fiable : lot bloqué jusqu'à la fin de la déviation." : 'Tout était conforme.', 4);
      T.E.q.extra = bloc('Ce que votre décision a entraîné', `<p>Vérité : ${subst ? 'plante substituée' : ethKo ? 'teinture mère trop peu alcoolique' : 'teinture mère conforme'}${dossierKo ? ', dossier de la 9 CH non conforme' : ''}.</p>` + (d === bon ? '<p>Décision juste : la souche et le dossier font la qualité du produit fini, puisque le produit lui-même ne se dose plus aux hautes dilutions.</p>' : d === 'ok' ? "<p><b>Vous avez accepté ce qui ne l'était pas.</b> Aux hautes dilutions, aucune analyse du produit fini ne rattrape une erreur de souche ou de dossier : seule la maîtrise en amont garantit ce qui est écrit sur l'étiquette. Rappel des lots fabriqués avec, inspection.</p>" : bon === 'tm' && d === 'dossier' ? "<p><b>Vous avez accepté une teinture mère non conforme.</b> Toutes les dilutions fabriquées avec sont à rappeler.</p>" : '<p>Refus ou blocage sans raison : retard de fabrication, rupture possible de la référence.</p>'));
      T.E.q.resultat = { ok: 'Tout accepté.', tm: 'Teinture mère refusée.', dossier: '9 CH bloquée.' }[d]; fin(T.E.q.resultat); } },
  ]);
}

const DEM = { liberation, oos, eau, polymorphe, criblage, bioprod, homeo };
creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => pret.then(() => regarder(k)), demarrer: async (m, t) => { await pret; return DEM[m.id](m, t); } });
