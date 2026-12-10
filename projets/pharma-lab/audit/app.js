/* TP 8 — Audit BPF d'une unité de préparation (ZAC). Inspection de la salle : repérer les écarts, les classer
   (critique / majeur / autre), éviter les faux écarts ; revue d'un dossier de lot ; écrire les actions correctives
   et préventives (CAPA). Références : BPF UE (partie I, annexe 1) et Bonnes pratiques de préparation (ANSM). */
import { creerRendu } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, boite as boiteR, canevas } from '../commun/outils3d.js';
import { page, creerTP, $, melanger } from '../commun/tp.js';

const VUES = { ensemble: ['Salle', 'unité de préparation'], psm: ['PSM', 'poste de sécurité'], paillasse: ['Paillasse', 'centre'], sas: ['Sas', 'entrée'], fond: ['Fond', 'évier, déchets'], mur: ['Mur du fond', 'étuve'] };
page({ pastille: 'BPF', couleur: '#8a3b2f', titre: 'Audit BPF de la ZAC', sous: "Travaux pratiques · inspection, classement des écarts, revue de dossier, CAPA", vues: VUES });
const SOURCES = ["BPF (UE), annexe 1 (2022) : pas d'évier ni de siphon de sol en classe A et B ; cascade de pressions entre zones (de l'ordre de 10 Pa entre classes adjacentes) ; matériaux non générateurs de particules ; flux d'air du PSM non obstrué",
  'BPF partie I, chapitre 4 (documentation) : enregistrements à l\'encre indélébile, sans blanc, corrections signées et datées laissant lisible la mention initiale ; chapitre 3 (équipements étalonnés et vérifiés, statut identifié)',
  'Bonnes pratiques de préparation (ANSM, 2023) : chapitres 1 (système qualité, CAPA), 3 (locaux et matériel), 4 (documentation), ligne directrice 1 (préparations stériles)',
  "Classement des écarts (critique / majeur / autre) : définitions de l'inspection BPF (EMA, PIC/S) ; le classement de chaque écart dans ce TP est pédagogique"];
const MISSIONS = [
  { id: 'inspecter', icone: '⌕', titre: 'Inspecter la salle', court: '8 écarts cachés, 3 pièges', resume: "Audit interne de l'unité de préparation des anticancéreux (PSM de classe A, salle de classe B). Cliquez ce qui vous semble anormal ; classez chaque écart.",
    rappel: "<p><b>Critique</b> : a produit, ou risque fortement de produire, une préparation dangereuse pour le patient. <b>Majeur</b> : écart important aux BPF, sans être critique (risque de non-conformité du produit, défaut d'un élément clé du système qualité). <b>Autre</b> : écart sans gravité seul, à corriger. Un audit relève aussi ce qui est conforme : un faux écart coûte du crédit.</p>" },
  { id: 'dossier', icone: '✎', titre: 'Revoir un dossier de préparation', court: 'intégrité des données', resume: "Fiche de fabrication d'une poche de 5-FU. Relevez les anomalies de documentation avant la libération.",
    rappel: '<p>ALCOA+ : attribuable, lisible, contemporain, original, exact (+ complet, cohérent, durable, disponible). Encre indélébile, pas de blanc, pas de correcteur, correction barrée d\'un trait, datée, signée, justifiée.</p>' },
  { id: 'capa', icone: '↻', titre: 'Écrire les CAPA', court: 'cause, correction, action corrective, préventive', resume: 'Pour trois écarts de l\'audit : distinguez correction, action corrective et action préventive, et trouvez la cause racine.',
    rappel: '<p>Correction : on traite l\'écart lui-même (immédiat). Action corrective : on supprime la cause pour éviter qu\'il se reproduise. Action préventive : on supprime la cause d\'un écart potentiel, ailleurs ou avant qu\'il n\'arrive. Efficacité vérifiée après mise en œuvre.</p>' },
];

/* ---------- scène ---------- */
const R = creerRendu($('#scene')); let A, S = {};
const ray = new THREE.Raycaster();
const sol = (x, z, ymax = 2.4) => { ray.set(V3(x, ymax, z), V3(0, -1, 0)); const h = ray.intersectObject(A.salle, true).filter((i) => i.object.visible && !/Airflow/i.test(i.object.name))[0]; return h ? h.point.y : 0; };
const tex = (w, h, f, px = 256) => canevas(w, h, px, f).t;
const plaque = (w, h, f, mat = {}) => mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(w, h, f), roughness: 0.7, ...mat }));
const POINTS = [];   // { id, obj, ecart: 'critique'|'majeur'|'autre'|null, titre, pourquoi }
function point(id, obj, ecart, titre, pourquoi, vue) { obj.userData.audit = id; POINTS.push({ id, obj, ecart, titre, pourquoi, vue }); A.scene.add(obj); return obj; }
async function scene() {
  A = await atelier(R, { decor: 'salle', vues: {
    ensemble: [V3(0.5, 1.75, 3.4), V3(1.3, 1.0, -2.5)], psm: [V3(2.6, 1.55, -1.35), V3(2.65, 0.72, -3.1)], paillasse: [V3(1.3, 1.85, 2.5), V3(1.3, 0.9, 0.15)],
    sas: [V3(-0.4, 1.6, 2.4), V3(-3.0, 1.2, 1.25)], fond: [V3(-0.6, 1.6, 0.9), V3(-2.4, 0.8, 3.3)], mur: [V3(-1.0, 1.55, -1.7), V3(-1.0, 1.35, -3.9)] } });
  R.renderer.toneMappingExposure = 0.66;
  A.salle.traverse((o) => { if (/Airflow/i.test(o.name)) o.visible = false; });   /* flèches pédagogiques de flux d'air du modèle : masquées */
  /* 1. évier dans la salle de classe B (élément du décor) */
  const ev = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.35), new THREE.MeshBasicMaterial({ visible: false })); ev.position.set(-2.6, 0.95, 3.75);
  point('evier', ev, 'majeur', "Évier et siphon dans une salle de classe B", "L'annexe 1 interdit éviers et siphons en classe A et B (réservoirs de germes, biofilm). Le lavage des mains se fait avant le sas.", 'fond');
  /* 2. manomètre du sas : 3 Pa (porte du sas entrouverte) */
  const y2 = 1.55; const mano = new THREE.Group(); mano.position.set(-2.93, y2, 0.55); mano.rotation.y = Math.PI / 2;
  mano.add(boiteR(0.14, 0.1, 0.03, M(0xe9ebee), [0, 0, 0], 0.006)); S.manoTex = canevas(0.12, 0.08, 256, (g, W, H) => { g.fillStyle = '#0d1a10'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff6b4a'; g.font = `bold ${H * 0.5}px monospace`; g.fillText('3 Pa', 10, H * 0.6); g.fillStyle = '#9ac'; g.font = `${H * 0.16}px sans-serif`; g.fillText('Δp salle / sas   cible ≥ 10 Pa', 10, H * 0.88); });
  const ecr = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.08), new THREE.MeshBasicMaterial({ map: S.manoTex.t, toneMapped: false })); ecr.position.z = 0.016; mano.add(ecr);
  point('pression', mano, 'majeur', 'Différence de pression salle/sas à 3 Pa (porte entrouverte)', "La cascade de pressions protège la classe B (≈ 10 à 15 Pa entre zones de classes différentes). Une porte maintenue ouverte annule la barrière : alarme, investigation, impact sur la séance.", 'sas');
  /* 3. carton d'emballage dans la salle */
  const yb = 0.9; const carton = boiteR(0.32, 0.2, 0.24, M(0xb48a55, { roughness: 0.95 }), [1.95, yb + 0.1, 0.3], 0.004); carton.rotation.y = 0.3;
  carton.add(mesh(new THREE.PlaneGeometry(0.2, 0.06), new THREE.MeshStandardMaterial({ map: tex(0.2, 0.06, (g, W, H) => { g.fillStyle = '#d8c39a'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a2a1a'; g.font = `bold ${H * 0.4}px sans-serif`; g.fillText('POCHES NaCl 0,9 %', 6, H * 0.6); }) }), [0, 0.04, 0.121]));
  point('carton', carton, 'majeur', 'Carton d\'emballage en classe B', "Le carton libère fibres et particules et ne se désinfecte pas : on décartonne hors ZAC et on fait entrer le matériel par le sas, après désinfection de l'emballage secondaire.", 'paillasse');
  /* 4. flacon de désinfectant sans étiquette */
  const ys = 0.9; const spray = new THREE.Group(); spray.position.set(1.15, ys, 0.3); spray.add(mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.16, 20), M(0xf2f6f8, { roughness: 0.3 }), [0, 0.08, 0])); spray.add(boiteR(0.03, 0.05, 0.05, M(0x3a7bd5), [0, 0.18, 0.01], 0.005));
  point('spray', spray, 'autre', 'Flacon de désinfectant sans étiquette', "Produit non identifié : nature, dilution, date de préparation/ouverture et péremption inconnues. On étiquette (ou on jette) ; les dilutions de désinfectant ont une durée d'utilisation définie.", 'paillasse');
  /* 5. PSM : grille avant obstruée par des compresses et une fiche */
  const yp = sol(2.65, -3.3, 1.6); const obst = new THREE.Group(); obst.position.set(2.65, yp, -3.28);
  obst.add(boiteR(0.22, 0.01, 0.14, M(0xf4f4f0, { roughness: 0.9 }), [0, 0.005, 0], 0.003)); const fiche = plaque(0.21, 0.15, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#333'; for (let i = 0; i < 9; i++) g.fillRect(12, 18 + i * 22, W - 30 - (i % 3) * 30, 4); }); fiche.rotation.x = -Math.PI / 2 + 0.05; fiche.position.set(0.18, 0.012, 0.02); obst.add(fiche);
  point('grille', obst, 'majeur', 'Grille d\'aspiration avant du PSM obstruée', "Compresses et fiche sur la grille avant : le flux d'air entrant est perturbé (protection de l'opérateur et du produit). Rien sur la grille ; travailler au centre du plan, à plus de 10 cm de l'ouverture.", 'psm');
  /* 6. géloses de surveillance périmées (date visible) */
  const yg = 0.9; const gel = new THREE.Group(); gel.position.set(0.75, yg, 0.3);
  for (let i = 0; i < 4; i++) gel.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 32), M(0xe8c77a, { roughness: 0.4 }), [0, 0.007 + i * 0.015, 0]));
  const et6 = plaque(0.08, 0.035, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.font = `bold ${H * 0.28}px sans-serif`; g.fillText('TSA + neutralisants', 4, H * 0.35); g.fillStyle = '#c0392b'; g.fillText('EXP 2026-10-31', 4, H * 0.8); }); et6.position.set(0, 0.04, 0.0461); gel.add(et6);
  point('geloses', gel, 'majeur', 'Géloses de surveillance périmées (octobre 2026)', "Un milieu périmé peut ne plus permettre la croissance : la surveillance de l'environnement n'est plus fiable (résultats faussement conformes). Quarantaine, remplacement, évaluation des prélèvements faits avec ce lot.", 'paillasse');
  /* 7. balance : étiquette de vérification périmée */
  const yba = 0.9; const bal = new THREE.Group(); bal.position.set(1.65, yba, 0.28); bal.add(boiteR(0.2, 0.06, 0.26, M(0xe6e6e2), [0, 0.03, 0], 0.01)); bal.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.006, 32), M(0xb8bcc2, { metalness: 0.8, roughness: 0.25 }), [0, 0.065, -0.03]));
  const et7 = plaque(0.06, 0.03, (g, W, H) => { g.fillStyle = '#ffe14d'; g.fillRect(0, 0, W, H); g.fillStyle = '#111'; g.font = `bold ${H * 0.26}px sans-serif`; g.fillText('Vérifiée le 02/2026', 3, H * 0.38); g.fillText('Prochaine : 08/2026', 3, H * 0.82); }); et7.position.set(0, 0.03, 0.1305); bal.add(et7);
  point('balance', bal, 'majeur', 'Balance : vérification périodique dépassée (prochaine : 08/2026)', "Un équipement de mesure hors période de vérification ne garantit plus la justesse des pesées : retrait de l'usage (étiquette « hors service »), vérification, évaluation des pesées faites depuis l'échéance.", 'paillasse');
  /* 8. poubelle DASRI ouverte et débordante */
  const yd = sol(-2.2, 2.8); const dasri = new THREE.Group(); dasri.position.set(-2.2, yd, 2.9); dasri.add(mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.45, 24, 1, true), M(0xf0c419, { side: THREE.DoubleSide }), [0, 0.225, 0]));
  for (let i = 0; i < 6; i++) dasri.add(mesh(new THREE.SphereGeometry(0.05 + Math.random() * 0.03, 8, 6), M(0xf2f2f2, { roughness: 0.9 }), [(Math.random() - 0.5) * 0.18, 0.46 + Math.random() * 0.06, (Math.random() - 0.5) * 0.18]));
  point('dasri', dasri, 'autre', 'Conteneur de déchets cytotoxiques ouvert et trop rempli', "Déchets cytotoxiques : conteneur fermé, rempli au maximum jusqu'au trait, évacué selon la fréquence prévue (exposition du personnel, contamination de la salle).", 'fond');
  /* pièges conformes */
  const af = plaque(0.3, 0.42, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1e6b8f'; g.fillRect(0, 0, W, H * 0.14); g.fillStyle = '#fff'; g.font = `bold ${H * 0.06}px sans-serif`; g.fillText('HABILLAGE — classe B', 10, H * 0.09); g.fillStyle = '#222'; g.font = `${H * 0.04}px sans-serif`; ['1. Lavage des mains (avant sas)', '2. Charlotte, masque', '3. Combinaison stérile', '4. Surbottes', '5. Gants stériles', '6. Friction SHA', 'Version 4 — 03/2026', 'Approuvée : pharmacien resp.'].forEach((t, i) => g.fillText(t, 10, H * (0.24 + i * 0.09))); });
  af.position.set(-2.95, 1.5, 1.55); af.rotation.y = Math.PI / 2; point('affiche', af, null, "Affiche de la procédure d'habillage", 'Conforme : version en vigueur, approuvée, affichée au bon endroit.', 'sas');
  const th = new THREE.Group(); th.position.set(-1.0, 1.45, -3.9); th.add(boiteR(0.12, 0.08, 0.02, M(0xffffff), [0, 0, 0], 0.005));
  const tt = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshBasicMaterial({ map: tex(0.1, 0.06, (g, W, H) => { g.fillStyle = '#0c1a2a'; g.fillRect(0, 0, W, H); g.fillStyle = '#6ff'; g.font = `bold ${H * 0.45}px monospace`; g.fillText('32.4°C', 6, H * 0.55); g.font = `${H * 0.16}px sans-serif`; g.fillStyle = '#9cf'; g.fillText('étuve 30–35 °C  min 31.8 max 33.0', 6, H * 0.85); }), toneMapped: false })); tt.position.z = 0.011; th.add(tt);
  point('etuve', th, null, "Enregistreur de température de l'étuve : 32,4 °C (30–35 °C)", 'Conforme : dans la plage, minimum et maximum enregistrés dans la plage.', 'mur');
  const sha = new THREE.Group(); sha.position.set(-2.85, 1.2, 0.3); sha.rotation.y = Math.PI / 2; sha.add(boiteR(0.1, 0.22, 0.08, M(0xf4f4f4), [0, 0, 0], 0.01)); sha.add(boiteR(0.04, 0.03, 0.03, M(0x3a7bd5), [0, -0.12, 0.03], 0.005));
  point('sha', sha, null, 'Distributeur de solution hydro-alcoolique au sas', 'Conforme : friction des gants et des mains à l\'entrée.', 'sas');
  S.halos = {}; for (const p of POINTS) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.0 })); A.scene.add(h); p.obj.updateWorldMatrix(true, true); new THREE.Box3().setFromObject(p.obj).getCenter(h.position); h.renderOrder = 9; S.halos[p.id] = h; }
  R.activer(A.vue); A.regarder('ensemble');
}
const marquer = (id, ok) => { const h = S.halos[id]; h.material.color.setHex(ok ? 0x2fa36b : 0xd04b2e); h.material.opacity = 0.9; h.scale.setScalar(1.4); };

/* ---------- mission 1 : inspection ---------- */
async function inspecter(m, T) {
  for (const k in S.halos) S.halos[k].material.opacity = 0; const vus = {};
  await T.etapes([{ titre: 'Inspection', sous: 'cliquez, classez', vue: 'ensemble', aide: "Parcourez la salle (boutons de vue en bas, ou glisser pour tourner). Cliquez un élément pour l'examiner. Terminez quand vous avez fait le tour.", faire: async (z, fin) => {
    const info = document.createElement('div'); z.appendChild(info); const compte = document.createElement('p'); compte.className = 'mono'; z.appendChild(compte); const d = document.createElement('div'); z.appendChild(d);
    const maj = () => { compte.textContent = `Éléments examinés : ${Object.keys(vus).length}`; }; maj();
    let fini = false; T.boutons(d, [{ t: "Terminer l'inspection", cls: 'principal', f: () => { fini = true; bilan(); } }]);
    const boucle = async () => { while (!fini) { const map = Object.fromEntries(POINTS.filter((p) => !vus[p.id]).map((p) => [p.id, p.obj])); const h = await A.clic(map); if (fini) return; const p = POINTS.find((x) => x.id === h.cle); await examiner(p); } };
    const examiner = (p) => new Promise((ok) => { info.innerHTML = `<p><b>${p.titre}</b></p><p>Votre constat :</p>`; const b = document.createElement('div'); info.appendChild(b);
      T.boutons(b, [{ t: 'Conforme', f: () => rep(null) }, { t: 'Écart — autre', f: () => rep('autre') }, { t: 'Écart majeur', f: () => rep('majeur') }, { t: 'Écart critique', f: () => rep('critique') }]);
      const rep = (v) => { vus[p.id] = v; marquer(p.id, (v === null) === (p.ecart === null));
        if (p.ecart === null && v !== null) T.erreur(`Faux écart : ${p.titre}`, p.pourquoi, 1, 'fx' + p.id);
        else if (p.ecart !== null && v === null) T.erreur(`Écart non retenu : ${p.titre}`, p.pourquoi, 3, 'nr' + p.id);
        else if (p.ecart !== v) T.erreur(`Classement : ${p.titre}`, `Classé ${v}, attendu ${p.ecart}. ${p.pourquoi}`, 1, 'cl' + p.id);
        T.journal(`${p.titre} — ${v ?? 'conforme'}`, p.ecart !== v); info.innerHTML = `<p class="mono">${p.titre} : ${v ?? 'conforme'}</p><p style="font-size:.82rem">${p.pourquoi}</p>`; maj(); ok(); }; });
    const bilan = () => { const oublis = POINTS.filter((p) => p.ecart && !(p.id in vus)); oublis.forEach((p) => { T.erreur(`Écart non vu : ${p.titre}`, p.pourquoi, 3, 'ov' + p.id); marquer(p.id, false); });
      const trouves = POINTS.filter((p) => p.ecart && vus[p.id]).length; T.E.q.resultat = `${trouves}/${POINTS.filter((p) => p.ecart).length} écarts relevés.`; fin(T.E.q.resultat); };
    boucle(); } }]);
}

/* ---------- mission 2 : dossier ---------- */
const LIGNES = [
  { t: 'Patient : M. D., 62 ans — prescription n° 2611-0457 du 09/12/2026', ko: false },
  { t: 'Fluorouracile 50 mg/mL, lot 24F118, pér. 03/2027', ko: false },
  { t: 'Volume prélevé : 15,2 mL <s>12,5</s> — corrigé sans date ni visa', ko: true, pq: 'Correction non datée, non signée, non justifiée : attribuabilité perdue (la donnée initiale reste lisible, c\'est bien, mais incomplet).' },
  { t: 'Contrôle du volume par double vérification : visa 1 « LM », visa 2 : —', ko: true, pq: 'Double contrôle non tracé : un champ vide est une donnée manquante, pas une vérification.' },
  { t: 'Heure de début 10 h 05, heure de fin 09 h 50', ko: true, pq: "Incohérence chronologique : enregistrement non contemporain (rempli après coup) ou erroné ; à investiguer." },
  { t: 'Étiquette de la poche collée au dossier (exemplaire)', ko: false },
  { t: 'Contrôle visuel de la poche : « RAS » écrit au crayon', ko: true, pq: 'Le crayon s\'efface : enregistrement non durable. Encre indélébile.' },
  { t: 'N° du PSM : 1 — Nettoyage du PSM tracé à 9 h 40', ko: false },
  { t: 'Libération pharmaceutique : visa et date — zone recouverte de correcteur blanc puis réécrite', ko: true, pq: 'Le correcteur masque la mention initiale : interdit. Barrer d\'un trait, laisser lisible, dater, signer, justifier.' },
];
async function dossier(m, T) {
  await T.etapes([{ titre: 'Fiche de fabrication', sous: 'revue avant libération', vue: 'paillasse', aide: 'Cochez les lignes qui posent un problème de documentation.', faire: async (z, fin) => {
    z.innerHTML = LIGNES.map((l, i) => `<label style="display:block;font-size:.84rem;margin:.3rem 0"><input type="checkbox" data-i="${i}"> ${l.t}</label>`).join(''); const d = document.createElement('div'); z.appendChild(d);
    T.boutons(d, [{ t: 'Valider', cls: 'principal', f: () => { const c = [...z.querySelectorAll('input')].map((x) => x.checked); z.querySelectorAll('input').forEach((x) => (x.disabled = true)); d.innerHTML = '';
      LIGNES.forEach((l, i) => { if (c[i] !== l.ko) T.erreur(l.ko ? `Non relevé : ${l.t.replace(/<[^>]+>/g, '').slice(0, 60)}…` : `Relevé à tort : ${l.t.slice(0, 60)}…`, l.ko ? l.pq : 'Cette ligne est correctement renseignée.', 2, 'L' + i); });
      const dd = document.createElement('div'); z.appendChild(dd); z.insertAdjacentHTML('beforeend', '<p>Décision ?</p>'); const e = document.createElement('div'); z.appendChild(e);
      T.boutons(e, melanger([{ t: 'Libération suspendue : faire compléter/corriger selon les règles, investiguer l\'incohérence horaire et le double contrôle manquant', f: () => go(true) }, { t: 'Libérer : la poche est conforme visuellement, les anomalies sont administratives', f: () => go(false) }], T.E.r));
      const go = (ok) => { e.innerHTML = ''; if (!ok) T.erreur('Libération malgré le dossier', "La libération repose sur la revue du dossier : un double contrôle absent et des enregistrements non fiables empêchent d'attester que la préparation est conforme.", 4);
        T.E.q.resultat = 'Dossier revu, libération suspendue.'; fin('Le dossier fait partie de la libération.'); }; } }]); } }]);
}

/* ---------- mission 3 : CAPA ---------- */
const CAPA = [
  { ecart: 'Porte du sas maintenue entrouverte par une cale (3 Pa)', cause: ['Le sas est trop petit : le chariot de livraison ne passe pas porte fermée', 'Un préparateur a oublié de fermer la porte', 'Le manomètre est mal étalonné'], c0: 0,
    corr: 'Retirer la cale, fermer la porte, vérifier le retour à ≥ 10 Pa, évaluer la séance en cours', ac: 'Livrer avec des bacs adaptés au sas (ou modifier le circuit) ; interdire les cales ; alarme de porte', ap: 'Revoir tous les circuits matériel des ZAC du site avec le même chariot' },
  { ecart: 'Géloses de surveillance périmées en salle', cause: ['Pas de gestion des stocks « premier périmé, premier sorti » ni de contrôle des dates à la réception', 'Le fournisseur a livré des géloses périmées', 'Les géloses périment trop vite'], c0: 0,
    corr: 'Mettre le lot en quarantaine et le détruire ; refaire les prélèvements avec un lot valide ; évaluer les résultats obtenus avec ce lot', ac: 'Rangement par date, contrôle des dates à la réception et à chaque prélèvement', ap: "Étendre le contrôle des dates à tous les consommables critiques (désinfectants, dispositifs)" },
  { ecart: 'Balance hors période de vérification', cause: ["Le planning de vérification n'est pas suivi : pas d'alerte avant échéance", 'La balance est trop vieille', 'Le technicien était en congé'], c0: 0,
    corr: 'Étiqueter « hors service », vérifier la balance, évaluer les pesées depuis l\'échéance', ac: 'Planning de maintenance avec alerte à J-30 et responsable désigné', ap: 'Vérifier le statut de tous les équipements de mesure de l\'unité' },
];
async function capa(m, T) {
  await T.etapes(CAPA.map((c, n) => ({ titre: `Écart ${n + 1}`, sous: c.ecart, vue: 'ensemble', aide: c.ecart, faire: async (z, fin) => {
    z.innerHTML = '<p><b>Cause racine</b> (méthode des 5 pourquoi) :</p>'; const d = document.createElement('div'); z.appendChild(d);
    const cause = await new Promise((ok) => T.boutons(d, melanger(c.cause.map((t, i) => ({ t, f: () => ok(i) })), T.E.r)));
    d.innerHTML = ''; if (cause !== c.c0) T.erreur(`Cause racine : ${c.cause[cause]}`, `On remonte à une cause sur laquelle le système qualité peut agir : « ${c.cause[c.c0]} ». « Quelqu'un a oublié » ou « le fournisseur » n'expliquent pas pourquoi le système l'a permis.`, 2, 'c' + n);
    z.insertAdjacentHTML('beforeend', '<p>Associez chaque action à son type :</p>'); const acts = melanger([['corr', c.corr], ['ac', c.ac], ['ap', c.ap]], T.E.r);
    const tb = document.createElement('div'); z.appendChild(tb); tb.innerHTML = acts.map(([k, t], i) => `<div style="font-size:.83rem;margin:.35rem 0">${t}<br><select data-k="${k}"><option value="">—</option><option value="corr">correction</option><option value="ac">action corrective</option><option value="ap">action préventive</option></select></div>`).join('');
    const v = document.createElement('div'); z.appendChild(v); T.boutons(v, [{ t: 'Valider', cls: 'principal', f: () => { const s = [...tb.querySelectorAll('select')]; if (s.some((x) => !x.value)) { T.annonce('Choisissez un type pour chaque action.', 'erreur'); return; }
      s.forEach((x) => { x.disabled = true; if (x.value !== x.dataset.k) T.erreur('Type d\'action', `« ${(x.dataset.k === 'corr' ? c.corr : x.dataset.k === 'ac' ? c.ac : c.ap).slice(0, 70)}… » est ${x.dataset.k === 'corr' ? 'une correction (traite l\'écart)' : x.dataset.k === 'ac' ? 'une action corrective (supprime la cause)' : 'une action préventive (évite un écart potentiel ailleurs)'}.`, 1, 'a' + n + x.dataset.k); });
      v.innerHTML = ''; fin('Efficacité à vérifier (ex. : relevés de pression sur un mois).'); } }]); } })));
  T.E.q.resultat = 'Trois CAPA rédigées.';
}

let T;
(async () => {
  try { await scene(); } catch (e) { console.error(e); }
  $('#chargement').hidden = true;
  T = creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => A && A.regarder(k), demarrer: (m, t) => (m.id === 'inspecter' ? inspecter(m, t) : m.id === 'dossier' ? dossier(m, t) : capa(m, t)) });
  T.vue('ensemble'); window.__audit = { T, A, S, THREE, pret: true, POINTS };
})();
