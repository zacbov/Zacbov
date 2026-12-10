/* TP 7 — Contrôle microbiologique et particulaire de l'environnement d'une ZAC (unité de préparation stérile :
   PSM de classe A dans une salle de classe B). Plan de prélèvement (sédimentation, contact, air actif, empreintes de gants),
   bonnes pratiques de prélèvement, incubation, lecture et interprétation selon l'annexe 1 des BPF (limites d'action) et
   les niveaux d'alerte de la procédure locale ; comptage particulaire. Comptes de colonies et de particules : simulés. */
import { creerRendu } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, canevas } from '../commun/outils3d.js';
import { page, creerTP, $, fr, melanger } from '../commun/tp.js';

const VUES = { ensemble: ['Salle', 'classe B'], psm: ['PSM', 'classe A'], paillasse: ['Paillasse', 'classe B'], sas: ['Porte du sas', 'classe B'], etuve: ['Étuve', 'incubation'] };
page({ pastille: 'ZAC', couleur: '#1e6b8f', titre: "Contrôle d'environnement de la ZAC", sous: "Travaux pratiques · prélèvements microbiologiques, lecture, limites de l'annexe 1 des BPF", vues: VUES });
const SOURCES = ["BPF (UE), annexe 1, Fabrication des médicaments stériles (2022) : limites d'action microbiologiques par classe — A : aucune croissance ; B : 10 UFC/m³ d'air, 5 UFC par boîte de sédimentation (90 mm, 4 h), 5 UFC par gélose de contact (55 mm), 5 UFC par empreinte de gant (5 doigts) ; C : 100 / 50 / 25 ; D : 200 / 100 / 50 — tableau repris par le PIC/S",
  "Annexe 1 (2022) : concentrations maximales de particules par m³ (≥ 0,5 µm / ≥ 5 µm) — A : 3 520 / non spécifié ; B au repos 3 520 / non spécifié, en activité 352 000 / 2 930 ; C au repos 352 000 / 2 930, en activité 3 520 000 / 29 300",
  'Bonnes pratiques de préparation (ANSM, 2023), chapitre 6 et ligne directrice 1 (préparations stériles) : surveillance de l\'environnement, niveaux d\'alerte et d\'action définis par l\'établissement',
  "Niveaux d'alerte de ce TP : procédure locale fictive (50 % de la limite d'action) ; comptes : simulés"];
const MISSIONS = [
  { id: 'prelever', icone: '◎', titre: 'Réaliser les prélèvements', court: 'plan, méthodes, gestes, incubation', resume: "Fin de séance de préparations de cytotoxiques. Réalisez les prélèvements microbiologiques prévus au plan de surveillance.",
    rappel: "<p>Classe A : sédimentation <b>pendant toute l'activité</b> (90 mm, ≤ 4 h par boîte), air actif, contact sur le plan de travail <b>en fin de séance</b>, empreintes des 5 doigts des deux gants <b>en sortie</b>. Contact : 10 s, pression ferme et constante, sans glisser, puis <b>nettoyage-désinfection</b> de la zone (résidus de gélose). Géloses avec neutralisants des désinfectants.</p>" },
  { id: 'lire', icone: '⌗', titre: 'Lire et interpréter les résultats', court: "limites d'action, niveaux d'alerte, décisions", resume: "Les boîtes de la semaine sortent de l'étuve. Comptez, comparez aux limites, décidez.",
    rappel: "<p>Classe A : <b>toute croissance</b> déclenche une investigation, avec identification du germe. Au-delà de la limite d'action : investigation, actions correctives, évaluation de l'impact sur les lots préparés. Niveau d'alerte : surveillance renforcée, analyse de tendance, pas de blocage.</p>" },
  { id: 'particules', icone: '∴', titre: 'Comptage particulaire', court: 'classe A / B, au repos et en activité', resume: 'Résultats du compteur de particules (par m³). Conformes à la classe ?',
    rappel: "<p>Annexe 1 (2022) : ≥ 0,5 µm — A 3 520 ; B 3 520 au repos, 352 000 en activité ; C 352 000 au repos, 3 520 000 en activité. ≥ 5 µm : non spécifié en A et en B au repos ; 2 930 pour B en activité et C au repos.</p>" },
];
const LIM = { A: { air: 1, sed: 1, contact: 1, gant: 1 }, B: { air: 10, sed: 5, contact: 5, gant: 5 } };   // « < 1 » en A : aucune croissance
const NOMS = { air: 'air actif (UFC/m³)', sed: 'sédimentation (UFC/4 h)', contact: 'gélose de contact (UFC/boîte)', gant: 'empreinte de gant (UFC/gant)' };

/* ---------- scène : salle achetée (BSL2) ; les deux PSM sont contre le mur du fond (z ≈ −3,2), la porte du sas à x ≈ −3 ---------- */
const R = creerRendu($('#scene')); let A, S = {};
const POINTS = [
  { id: 'p1', nom: 'PSM — plan de travail', classe: 'A', bon: 'contact', p: [2.45, 0.9, -3.4], vue: 'psm', quand: 'fin' },
  { id: 'p2', nom: 'PSM — air (pendant la séance)', classe: 'A', bon: 'sed', p: [2.85, 0.9, -3.45], vue: 'psm', quand: 'pendant' },
  { id: 'p3', nom: 'PSM — air actif', classe: 'A', bon: 'air', p: [2.65, 1.25, -3.4], vue: 'psm', quand: 'pendant' },
  { id: 'p4', nom: 'Gants du préparateur', classe: 'A', bon: 'gant', p: [2.65, 1.15, -2.75], vue: 'psm', quand: 'sortie' },
  { id: 'p5', nom: 'Sol devant le PSM', classe: 'B', bon: 'contact', p: [2.65, 0.01, -2.6], vue: 'ensemble', quand: 'fin' },
  { id: 'p6', nom: 'Paillasse centrale', classe: 'B', bon: 'contact', p: [1.75, 0.905, 0.3], vue: 'paillasse', quand: 'fin' },
  { id: 'p7', nom: 'Air de la salle', classe: 'B', bon: 'sed', p: [0.9, 0.905, 0.3], vue: 'paillasse', quand: 'pendant' },
  { id: 'p8', nom: 'Poignée de la porte du sas', classe: 'B', bon: 'contact', p: [-2.92, 1.05, 1.0], vue: 'sas', quand: 'fin' },
];
function boite(rayon = 0.045, { gelose = '#e8c77a', colonies = [] } = {}) {   /* boîte de Petri (90 mm) ou de contact (55 mm), gélose et colonies dessinées */
  const g = new THREE.Group(); const verre = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
  g.add(mesh(new THREE.CylinderGeometry(rayon, rayon, 0.012, 40, 1, true), verre, [0, 0.006, 0]));
  const tex = canevas(rayon * 2, rayon * 2, 256, (c, W, H) => { const gr = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W / 2); gr.addColorStop(0, gelose); gr.addColorStop(1, '#c9a45a'); c.fillStyle = gr; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 1, 0, 7); c.fill();
    for (const k of g.userData.col || []) { c.fillStyle = k.c; c.beginPath(); c.arc(k.x * W, k.y * H, k.r * W, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(k.x * W - k.r * W * 0.3, k.y * H - k.r * W * 0.3, k.r * W * 0.35, 0, 7); c.fill(); } });
  const ag = mesh(new THREE.CircleGeometry(rayon * 0.98, 40), new THREE.MeshStandardMaterial({ map: tex.t, roughness: 0.35 }), [0, 0.008, 0], [-Math.PI / 2, 0, 0]); g.add(ag);
  const cou = new THREE.Group(); cou.add(mesh(new THREE.CylinderGeometry(rayon + 0.002, rayon + 0.002, 0.004, 40, 1, true), verre, [0, 0.012, 0])); cou.add(mesh(new THREE.CircleGeometry(rayon + 0.002, 40), verre, [0, 0.014, 0], [-Math.PI / 2, 0, 0])); g.add(cou);
  g.userData = { couvercle: cou, col: colonies, coloniser: (n, r) => { g.userData.col = Array.from({ length: n }, () => { const a = r() * 6.28, d = Math.sqrt(r()) * 0.38; return { x: 0.5 + d * Math.cos(a), y: 0.5 + d * Math.sin(a), r: 0.015 + r() * 0.03, c: r() < 0.2 ? '#f3f0e6' : r() < 0.5 ? '#e7d6a6' : '#f6e2b8' }; }); tex.set(); } };
  return g;
}
function marqueur(n) { const c = canevas(0.1, 0.1, 128, (g, W, H) => { g.fillStyle = 'rgba(30,107,143,.92)'; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.font = `bold ${W * 0.5}px sans-serif`; g.textAlign = 'center'; g.fillText(String(n), W / 2, H * 0.68); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c.t, depthTest: false, transparent: true })); s.scale.set(0.12, 0.12, 1); s.renderOrder = 10; s.userData.set = c.set; return s; }
async function scene() {
  A = await atelier(R, { decor: 'salle', vues: {
    ensemble: [V3(0.5, 1.75, 3.4), V3(1.5, 1.0, -2.5)], psm: [V3(2.6, 1.6, -0.6), V3(2.65, 0.85, -3.2)], paillasse: [V3(1.3, 1.85, 2.6), V3(1.3, 0.9, 0.15)],
    sas: [V3(-0.7, 1.55, 1.7), V3(-3.0, 1.1, 1.2)], etuve: [V3(-1.5, 1.5, -1.9), V3(-1.5, 1.15, -3.5)] } });
  R.renderer.toneMappingExposure = 0.66;
  A.salle.traverse((o) => { if (/Airflow/i.test(o.name)) o.visible = false; });   /* flèches pédagogiques de flux d'air du modèle : masquées */
  const ray = new THREE.Raycaster(); const sol = (x, z, ymax) => { ray.set(V3(x, ymax, z), V3(0, -1, 0)); const h = ray.intersectObject(A.salle, true).filter((i) => i.object.visible && !/Airflow/i.test(i.object.name))[0]; return h ? h.point.y : null; };
  for (const p of POINTS) if (p.id === 'p1' || p.id === 'p2') { const y = sol(p.p[0], p.p[2], 1.6); if (y) p.p[1] = y; }
  S.marques = {}; POINTS.forEach((p, i) => { const m = marqueur(i + 1); m.position.set(p.p[0], p.p[1] + (p.vue === 'psm' ? 0.06 : 0.12), p.p[2]); A.scene.add(m); S.marques[p.id] = m; m.visible = false; });
  S.plateau = new THREE.Group(); S.plateau.position.set(1.35, 0.905, 0.25); A.scene.add(S.plateau);
  /* étuve (incubateur) sur la paillasse du fond, à gauche */
  const et = new THREE.Group(); et.position.set(-1.5, 0.9, -3.55); A.scene.add(et); S.etuve = et;
  et.add(mesh(new THREE.BoxGeometry(0.6, 0.55, 0.5), M(0xe8e9ea, { roughness: 0.4 }), [0, 0.275, 0])); et.add(mesh(new THREE.BoxGeometry(0.5, 0.42, 0.01), new THREE.MeshPhysicalMaterial({ color: 0xcfe3ee, transparent: true, opacity: 0.35, roughness: 0.1 }), [-0.02, 0.26, 0.255]));
  for (const y of [0.15, 0.3]) et.add(mesh(new THREE.BoxGeometry(0.5, 0.008, 0.42), M(0xb8bcc2, { metalness: 0.7 }), [-0.02, y, 0.02]));
  const aff = canevas(0.12, 0.05, 256, (g, W, H) => { g.fillStyle = '#0c1a2a'; g.fillRect(0, 0, W, H); g.fillStyle = '#6ff'; g.font = `bold ${H * 0.55}px monospace`; g.fillText('32.5°C', 8, H * 0.7); });
  et.add(mesh(new THREE.PlaneGeometry(0.1, 0.04), new THREE.MeshBasicMaterial({ map: aff.t, toneMapped: false }), [0.24, 0.5, 0.2505]));
  R.activer(A.vue); A.regarder('ensemble');
}

/* ---------- mission 1 : prélèvements ---------- */
async function prelever(m, T) {
  const r = T.E.r; for (const k in S.marques) S.marques[k].visible = true; S.plateau.clear(); const faits = {};
  const plan = melanger(POINTS.slice(), r).slice(0, 5).concat(POINTS.filter((p) => p.id === 'p4')).filter((p, i, a) => a.indexOf(p) === i);
  await T.etapes([
    { titre: 'Choisir les géloses', sous: 'milieux', vue: 'ensemble', aide: "Gélose trypticase-soja (TSA) pour les prélèvements. Quelles géloses pour une salle où l'on désinfecte les surfaces (alcool, détergent-désinfectant) ?", faire: async (z, fin) => {
      T.boutons(z, [{ t: 'TSA additionnée de neutralisants (lécithine, polysorbate 80), irradiée, en double emballage', cls: 'principal', f: () => fin('Les neutralisants inactivent les résidus de désinfectant ; l\'irradiation et le double emballage permettent l\'entrée en ZAC.') },
        { t: 'TSA simple, la même que pour les tests de stérilité', f: () => { T.erreur('Géloses sans neutralisants', "Les résidus de désinfectant prélevés avec les germes les empêchent de pousser : faux négatifs. On utilise des géloses avec neutralisants (lécithine, polysorbate 80…) pour les surfaces et les gants.", 3); fin('Géloses avec neutralisants recommandées.'); } }]); } },
    ...plan.map((p, n) => ({ titre: p.nom, sous: `classe ${p.classe}`, vue: p.vue, aide: `Cliquez le repère ${POINTS.indexOf(p) + 1} dans la salle, puis choisissez la méthode.`, faire: async (z, fin) => {
      S.marques[p.id].scale.set(0.18, 0.18, 1); await A.clic({ x: S.marques[p.id] }); S.marques[p.id].scale.set(0.12, 0.12, 1);
      T.boutons(z, [{ t: 'Gélose de contact 55 mm', f: () => choix('contact') }, { t: 'Boîte de sédimentation 90 mm', f: () => choix('sed') }, { t: 'Biocollecteur d\'air (1 m³)', f: () => choix('air') }, { t: 'Empreinte des 5 doigts', f: () => choix('gant') }]);
      const choix = async (k) => { if (k !== p.bon) T.erreur(`${p.nom} : ${NOMS[k].split(' (')[0]}`, `Ici : ${NOMS[p.bon].split(' (')[0]}. ${p.bon === 'contact' ? 'Une surface plane se prélève par gélose de contact.' : p.bon === 'sed' ? "La sédimentation surveille l'air en continu pendant l'activité." : p.bon === 'air' ? "L'air actif mesure une concentration en UFC/m³." : 'Les gants se contrôlent par empreinte des cinq doigts.'}`, 2, 'm' + p.id);
        const b = boite(p.bon === 'sed' ? 0.045 : 0.0275); b.position.set(p.p[0], p.p[1], p.p[2]); if (p.bon === 'gant' || p.bon === 'air') b.visible = false; A.scene.add(b); faits[p.id] = b;
        z.innerHTML = ''; const q = document.createElement('div'); z.appendChild(q); await geste(p, q, b); fin(`${NOMS[p.bon].split(' (')[0]} — fait.`); };
    } })),
    { titre: 'Identifier et incuber', sous: 'étuve', vue: 'etuve', aide: 'Toutes les boîtes sont étiquetées (point, date, heure, opérateur). Comment les incubez-vous ?', faire: async (z, fin) => {
      for (const p of plan) { const b = faits[p.id]; if (!b) continue; b.visible = true; const p0 = b.position.clone(), i = plan.indexOf(p); await R.tween(0.35, (e) => b.position.lerpVectors(p0, V3(-1.68 + (i % 4) * 0.11, 0.9 + (i < 4 ? 0.155 : 0.305) + 0.014, -3.5), e)); b.rotation.x = Math.PI; }
      T.boutons(z, [{ t: 'Couvercle en bas (retournées), 20–25 °C puis 30–35 °C, durée totale ≥ 5 jours (selon procédure validée)', cls: 'principal', f: () => go(true) }, { t: 'Couvercle en haut, 37 °C pendant 24 h', f: () => go(false) }]);
      const go = (ok) => { if (!ok) T.erreur('Incubation', "On retourne les boîtes (la condensation ne tombe pas sur la gélose) et on incube à deux températures pour récupérer bactéries et moisissures (souvent 20–25 °C puis 30–35 °C, durée validée de l'ordre de 5 jours). 37 °C sur 24 h manque les champignons et les germes lents de l'environnement.", 3);
        T.journal('Boîtes incubées (deux températures)'); T.E.q.resultat = `${plan.length} prélèvements réalisés.`; fin('Lecture à la sortie de l\'étuve (mission 2).'); }; } },
  ]);
}
/* questions de geste selon la méthode */
async function geste(p, z, b) {
  const T = TT, q = (texte, bons, mauvais, pourquoi, pts = 2) => new Promise((ok) => { z.innerHTML = `<p>${texte}</p>`; const d = document.createElement('div'); z.appendChild(d);
    T.boutons(d, melanger([...bons.map((t) => ({ t, f: () => ok(true) })), ...mauvais.map((t) => ({ t, f: () => { T.erreur(texte.replace(/ ?\?$/, ''), pourquoi, pts); ok(false); } }))], T.E.r)); });
  if (p.bon === 'contact') {
    await R.tween(0.3, (e) => { b.userData.couvercle.position.y = 0.05 * e; }); b.userData.couvercle.visible = false;
    await q('Comment appliquez-vous la gélose ?', ['Pression ferme et uniforme 10 s, sans glisser ni tourner'], ['Frotter la gélose sur la surface pour ramasser plus de germes', 'Effleurer la surface 1 s'], 'Contact 10 s environ, pression constante (≈ 25 g/cm²), sans glissement : le prélèvement est reproductible et la gélose n\'est pas abîmée.');
    b.rotation.x = Math.PI; await R.tween(0.4, (e) => { b.position.y = p.p[1] + 0.02 * (1 - e) + 0.014; }); await R.attendre(0.4); await R.tween(0.3, (e) => { b.position.y = p.p[1] + 0.014 + 0.05 * e; }); b.rotation.x = 0; b.userData.couvercle.visible = true; b.userData.couvercle.position.y = 0;
    await q('Et la surface prélevée ?', ['La nettoyer et la désinfecter (résidus de gélose = nutriments)'], ['Rien, la gélose ne laisse pas de trace'], 'La gélose laisse un film nutritif : on nettoie et désinfecte la zone prélevée.');
    if (p.classe === 'A') await q('Quand prélevez-vous le plan de travail du PSM ?', ['En fin de séance, avant le nettoyage-désinfection de fin de journée'], ['Au début, juste après la désinfection'], "On veut connaître la contamination réelle au terme de l'activité ; juste après désinfection, la surface est forcément propre.");
  } else if (p.bon === 'sed') {
    await R.tween(0.4, (e) => { b.userData.couvercle.position.set(0.1 * e, 0, 0); });
    await q("Combien de temps exposez-vous cette boîte ?", ["Pendant l'activité, au plus 4 h par boîte (on la remplace si la séance dure plus)"], ['24 h pour être sûr de tout capter', '15 min, au repos'], "Limite exprimée pour 4 h ; au-delà, la gélose se dessèche. L'exposition couvre l'activité (on remplace la boîte toutes les 4 h au plus).");
    if (p.classe === 'A') await q('Où la placez-vous dans le PSM ?', ['Près de la zone de travail, sans gêner le flux d\'air ni les manipulations'], ['Contre la grille avant pour qu\'elle ne gêne pas', 'Hors du PSM, sur le dessus'], "Elle doit représenter l'air de la zone critique : près des manipulations, sans perturber le flux laminaire ; la grille avant n'est pas représentative et doit rester dégagée.");
  } else if (p.bon === 'air') {
    await q("Volume d'air prélevé ?", ['1 m³ (limite exprimée en UFC/m³)'], ['10 L'], "Pour une limite de 1 UFC/m³ (classe A) ou 10 UFC/m³ (B), il faut prélever 1 m³ ; un petit volume ne peut pas conclure.");
  } else if (p.bon === 'gant') {
    await q('Quand faire les empreintes de gants ?', ['En sortie de PSM, en fin de séance, avant toute désinfection des gants'], ['Juste après avoir passé les gants à l\'alcool', 'Avant de commencer'], "Avant désinfection : on mesure la contamination acquise pendant le travail. Après l'alcool, le résultat est faussement bon.");
    await q('Comment ?', ['Appuyer doucement les 5 doigts de chaque main sur une gélose 90 mm, puis changer de gants'], ['Une seule empreinte de l\'index suffit'], 'Limite exprimée pour 5 doigts ; on change de gants après (résidus de gélose).');
  }
}

/* ---------- mission 2 : lecture ---------- */
async function lire(m, T) {
  const r = T.E.r; for (const k in S.marques) S.marques[k].visible = false; S.plateau.clear();
  /* scénarios : conforme, alerte, action ; classe A : toute croissance = action */
  const lignes = [
    { nom: 'PSM — plan de travail', classe: 'A', type: 'contact', n: 0 }, { nom: 'PSM — sédimentation (3 h 30)', classe: 'A', type: 'sed', n: r() < 0.5 ? 1 : 0 },
    { nom: 'Gants — main droite', classe: 'A', type: 'gant', n: r() < 0.5 ? 2 : 0 }, { nom: 'Sol devant le PSM', classe: 'B', type: 'contact', n: 3 + Math.floor(r() * 2) },
    { nom: 'Paillasse centrale', classe: 'B', type: 'contact', n: Math.floor(r() * 2) }, { nom: 'Air de la salle — sédimentation', classe: 'B', type: 'sed', n: 7 + Math.floor(r() * 4) },
    { nom: 'Poignée de porte du sas', classe: 'B', type: 'contact', n: 2 },
  ];
  if (!lignes.some((l) => l.classe === 'A' && l.n > 0)) lignes[1].n = 1;
  const verdict = (l) => { const L = LIM[l.classe][l.type]; if (l.classe === 'A') return l.n > 0 ? 'action' : 'conforme'; return l.n > L ? 'action' : l.n >= L / 2 ? 'alerte' : 'conforme'; };
  /* boîtes posées sur la paillasse avec leurs colonies */
  lignes.forEach((l, i) => { const b = boite(l.type === 'contact' ? 0.0275 : 0.045); b.position.set((i % 4) * 0.12 - 0.18, 0.0, Math.floor(i / 4) * 0.13); b.userData.coloniser(l.n, r); S.plateau.add(b); });
  A.vers(V3(1.33, 1.42, 0.7), V3(1.33, 0.9, 0.2));
  await T.etapes([
    { titre: 'Lire les boîtes', sous: 'UFC', vue: null, aide: 'Comptez les colonies sur chaque boîte (de gauche à droite, rangée du fond puis de devant), puis classez chaque résultat.', faire: async (z, fin) => {
      z.innerHTML = `<table class="tableau"><tr><th>#</th><th>Point</th><th>Cl.</th><th>Méthode</th><th>UFC</th><th>Limite d'action</th><th>Classement</th></tr>${lignes.map((l, i) => `<tr><td>${i + 1}</td><td>${l.nom}</td><td>${l.classe}</td><td>${NOMS[l.type].split(' (')[0]}</td><td class="num">${l.n}</td><td class="num">${l.classe === 'A' ? 'aucune croissance' : LIM.B[l.type]}</td><td><select data-i="${i}"><option value="">—</option><option value="conforme">conforme</option><option value="alerte">alerte (≥ 50 %)</option><option value="action">action</option></select></td></tr>`).join('')}</table>`;
      const d = document.createElement('div'); z.appendChild(d); T.boutons(d, [{ t: 'Valider', cls: 'principal', f: () => { const s = [...z.querySelectorAll('select')]; if (s.some((x) => !x.value)) { T.annonce('Classez chaque ligne.', 'erreur'); return; }
        s.forEach((x, i) => { x.disabled = true; const v = verdict(lignes[i]); if (x.value !== v) T.erreur(`${lignes[i].nom} : ${x.value}`, lignes[i].classe === 'A' ? `Classe A : ${lignes[i].n ? 'toute croissance dépasse la limite (« aucune croissance ») : niveau d\'action.' : '0 UFC : conforme.'}` : `${lignes[i].n} UFC pour une limite d'action de ${LIM.B[lignes[i].type]} (alerte à ${fr(LIM.B[lignes[i].type] / 2, 1)}) : ${v}.`, 2, 'l' + i); });
        d.innerHTML = ''; T.journal(`Résultats lus : ${lignes.filter((l) => verdict(l) === 'action').length} dépassement(s) d'action`); fin(''); } }]); } },
    { titre: 'Décider', sous: 'classe A', vue: null, aide: 'Une croissance en classe A. Que faites-vous ? (plusieurs réponses)', faire: async (z, fin) => {
      const O = [['id', 'Identifier le germe (au moins au genre, souvent à l\'espèce)', true], ['inv', 'Ouvrir une investigation : opérateur, gestes, séance, tendance des autres points', true], ['lots', "Évaluer l'impact sur les préparations de la séance (avec le pharmacien responsable)", true], ['cap', 'Mettre en place des actions correctives et vérifier leur efficacité', true], ['rien', 'Refaire un prélèvement et ne tracer que si le second est positif', false], ['jeter', 'Jeter la boîte, une colonie isolée est sans importance', false]];
      z.innerHTML = O.map(([k, t]) => `<label style="display:block;font-size:.85rem"><input type="checkbox" data-k="${k}"> ${t}</label>`).join(''); const d = document.createElement('div'); z.appendChild(d);
      T.boutons(d, [{ t: 'Valider', cls: 'principal', f: () => { const c = Object.fromEntries([...z.querySelectorAll('input')].map((i) => [i.dataset.k, i.checked])); z.querySelectorAll('input').forEach((i) => (i.disabled = true)); d.innerHTML = '';
        O.forEach(([k, t, bon]) => { if (c[k] !== bon) T.erreur(bon ? `Oublié : ${t.split(' (')[0].toLowerCase()}` : `Choisi : ${t.toLowerCase()}`, bon ? "Une croissance en classe A est un écart : identification, investigation, évaluation de l'impact et actions correctives sont attendues." : "Un résultat positif ne s'efface pas par un second prélèvement : il est tracé et investigué.", 2, 'd' + k); });
        T.E.q.resultat = 'Résultats classés ; écart en classe A investigué.'; fin(T.E.q.resultat); } }]); } },
    { titre: "Analyser la tendance", sous: 'niveaux d\'alerte', vue: null, aide: "L'air de la salle (classe B, sédimentation) est en alerte pour la 3e semaine consécutive, sans dépasser la limite d'action. Que faites-vous ?", faire: async (z, fin) => {
      T.boutons(z, melanger([{ t: "Rien : la limite d'action n'est pas dépassée", f: () => go(false) }, { t: 'Analyser la tendance et en rechercher la cause (flux, filtres HEPA, pressions, comportement, nettoyage) ; renforcer la surveillance', f: () => go(true) }], T.E.r));
      const go = (ok) => { if (!ok) T.erreur('Tendance ignorée', "Des alertes répétées sont un signal de dérive : on les analyse (tendance) avant d'atteindre l'action.", 3); fin('Une tendance défavorable se traite avant le dépassement.'); }; } },
  ]);
}

/* ---------- mission 3 : particules ---------- */
async function particules(m, T) {
  const r = T.E.r; S.plateau.clear(); for (const k in S.marques) S.marques[k].visible = false; A.regarder('psm');
  const CAS = [
    { lieu: 'PSM (classe A), en activité', p05: 1200 + Math.floor(r() * 1500), p5: 0, ok: true }, { lieu: 'PSM (classe A), en activité', p05: 5100 + Math.floor(r() * 2000), p5: 12, ok: false },
    { lieu: 'Salle (classe B), au repos', p05: 2100 + Math.floor(r() * 900), p5: 0, ok: true }, { lieu: 'Salle (classe B), en activité', p05: 120000 + Math.floor(r() * 90000), p5: 1500 + Math.floor(r() * 900), ok: true },
    { lieu: 'Salle (classe B), en activité', p05: 210000, p5: 3800, ok: false }];
  await T.etapes([{ titre: 'Résultats du compteur', sous: 'particules/m³', vue: 'psm', aide: 'Pour chaque mesure, indiquez si elle est conforme à la classe et à l\'état (au repos / en activité).', faire: async (z, fin) => {
    z.innerHTML = `<table class="tableau"><tr><th>Lieu, état</th><th>≥ 0,5 µm</th><th>≥ 5 µm</th><th>Conforme ?</th></tr>${CAS.map((c, i) => `<tr><td>${c.lieu}</td><td class="num">${fr(c.p05, 0)}</td><td class="num">${fr(c.p5, 0)}</td><td><select data-i="${i}"><option value="">—</option><option value="o">oui</option><option value="n">non</option></select></td></tr>`).join('')}</table>`;
    const d = document.createElement('div'); z.appendChild(d); T.boutons(d, [{ t: 'Valider', cls: 'principal', f: () => { const s = [...z.querySelectorAll('select')]; if (s.some((x) => !x.value)) { T.annonce('Répondez pour chaque ligne.', 'erreur'); return; }
      s.forEach((x, i) => { x.disabled = true; const c = CAS[i]; if ((x.value === 'o') !== c.ok) T.erreur(`${c.lieu} : ${x.value === 'o' ? 'conforme' : 'non conforme'}`, c.lieu.includes('classe A') ? `Classe A : ≤ 3 520 particules ≥ 0,5 µm/m³ (${fr(c.p05, 0)} mesurées) ; les ≥ 5 µm ne sont pas spécifiées mais une valeur répétée signale un problème.` : c.lieu.includes('repos') ? 'Classe B au repos : ≤ 3 520 (≥ 0,5 µm).' : `Classe B en activité : ≤ 352 000 (≥ 0,5 µm) et ≤ 2 930 (≥ 5 µm) ; ici ${fr(c.p5, 0)} particules ≥ 5 µm.`, 2, 'c' + i); });
      d.innerHTML = ''; T.E.q.resultat = 'Comptage particulaire interprété.'; fin(''); } }]); } }]);
}

let TT;
(async () => {
  try { await scene(); } catch (e) { console.error(e); }
  $('#chargement').hidden = true;
  TT = creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => A && A.regarder(k), demarrer: (m, t) => (m.id === 'prelever' ? prelever(m, t) : m.id === 'lire' ? lire(m, t) : particules(m, t)) });
  TT.vue('ensemble'); window.__environnement = { T: TT, A, S, THREE, pret: true };
})();
