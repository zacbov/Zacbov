/* TP 4 — fabrication manuelle de gélules au gélulier.
   Ordonnance → calculs → tenue → prélèvement → pesée → tamisage / trituration → éprouvette → mélange en 8 →
   chargement des gélules ouvertes → corps à ras → poudre → règle et tasseur → fermeture → sortie, dépoussiérage →
   uniformité de masse (Ph. Eur. 2.9.5) → conditionnement, étiquette → bilan noté sur 20. */
import { creerRendu } from '../chimio/scene3d.js';
import { creerGelules } from './scene.js';
import { FORMULES, PRODUITS, TAILLES, REGLES, EPI, MENTIONS, SOURCES } from './donnees.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const fr = (x, d = 2) => (x == null || Number.isNaN(x) ? '—' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }));
const lire = (v) => { const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const alea = (g) => { let a = g || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const melanger = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const proche = (x, ref, tol) => Number.isFinite(x) && Math.abs(x - ref) <= Math.abs(ref) * tol + 1e-9;
const plusJours = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toLocaleDateString('fr-FR'); };

const VUES = { ensemble: ['Paillasse', 'préparatoire'], produits: ['Matières premières', 'cliquez les pots à prélever'], balance: ['Balance de précision', 'pesée au milligramme'], mortier: ['Mortier', 'tamisage, trituration, mélange'],
  eprouvette: ['Éprouvette graduée', 'méthode volumétrique'], gelulier: ['Gélulier manuel', '100 trous · gélules n° 4'], plaque: ['Plaque du gélulier', 'chargement, arasage, tassage'], papier: ['Gélules', 'récupération et contrôles'], pilulier: ['Pilulier', 'conditionnement'] };
let R, S, E = null; const FAITES = {};
const guide = () => $('#guide').checked;
const p3 = (f, ...a) => (S && S[f] ? S[f](...a) : Promise.resolve());
const g3 = (f, ...a) => (S && S.gelules[f] ? S.gelules[f](...a) : Promise.resolve());
let vueCourante = null;
const vue = (k) => { if (!S) return; if (k !== vueCourante) S.regarder(k); vueCourante = k; const [a, b] = VUES[k] || VUES.ensemble; $('#vignetteNom').textContent = a; $('#vignetteSous').textContent = b; $$('.outils-scene button').forEach((x) => x.classList.toggle('actif', x.dataset.vue === k)); };
function annonce(txt, type = '') { const a = $('#annonce'); a.textContent = txt; a.className = 'annonce ' + type; a.hidden = false; clearTimeout(annonce.t); annonce.t = setTimeout(() => { a.hidden = true; }, 4600); }
const journal = (txt, ko = false, petit = '') => $('#journal').insertAdjacentHTML('beforeend', `<li class="${ko ? 'ko' : ''}">${txt}${petit ? `<small>${petit}</small>` : ''}</li>`);
function erreur(txt, pourquoi, pts = 1) { E.erreurs.push({ txt, pourquoi, pts }); journal(txt, true, pourquoi); annonce(pourquoi || txt, 'erreur'); }
const nettoyer = () => { if (E && E.off) { E.off(); E.off = null; } clearInterval(E && E.minuteur); };

/* ---------- onglets ---------- */
function ouvrir(o) { $$('.onglets button').forEach((b) => b.classList.toggle('actif', b.dataset.ong === o)); $$('.volet').forEach((v) => v.classList.toggle('actif', v.dataset.volet === o)); }
$$('.onglets button').forEach((b) => b.onclick = () => { if (!b.disabled) ouvrir(b.dataset.ong); });
$$('.outils-scene button').forEach((b) => b.onclick = () => { vueCourante = null; vue(b.dataset.vue); });

/* ---------- liste des préparations ---------- */
function listeFormules() {
  const exo = window.laboScormExo && FORMULES.some((f) => f.id === window.laboScormExo) ? window.laboScormExo : '';
  $('#listeMissions').innerHTML = FORMULES.filter((f) => !exo || f.id === exo).map((f) => `<button class="mission ${FAITES[f.id] != null ? 'fait' : ''}" data-id="${f.id}"><span class="ic">💊</span><b>${f.nom}</b><span>${f.court} · gélules n° ${f.taille}${f.sensibilisant ? ' · poudre sensibilisante' : ''}</span>${FAITES[f.id] != null ? `<span class="note">${FAITES[f.id]}/20</span>` : ''}</button>`).join('');
  $$('#listeMissions .mission').forEach((b) => b.onclick = () => lancer(b.dataset.id));
}

/* ---------- moteur des étapes ---------- */
function etapes(liste) {
  const zone = $('#mEtapes'); zone.innerHTML = '';
  const els = liste.map((e, i) => { const d = document.createElement('div'); d.className = 'etape' + (i ? ' attente' : ''); d.innerHTML = `<h4>${i + 1}. ${e.titre}<small>${e.sous || ''}</small></h4>${e.aide ? `<p>${e.aide}</p>` : ''}<div class="actions"></div><div class="resultat"></div>`; zone.appendChild(d); return d; });
  let i = 0;
  const suivant = () => { nettoyer(); els[i].classList.add('faite'); i++; if (i < els.length) { els[i].classList.remove('attente'); demarrer(); els[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
  const demarrer = () => { const e = liste[i], el = els[i]; E.etape = e.id; e.vue && vue(e.vue); let fait = false; e.faire(el.querySelector('.actions'), (txt) => { if (fait) return; fait = true; if (txt) el.querySelector('.resultat').innerHTML = txt; suivant(); }, el); };
  demarrer();
}
const boutons = (zone, liste) => liste.map((b) => { const x = document.createElement('button'); x.type = 'button'; x.innerHTML = b.t; if (b.cls) x.className = b.cls; if (b.f) x.onclick = () => b.f(x); if (b.maintenir) maintenir(x, b.maintenir, b.fin); zone.appendChild(x); return x; });
function maintenir(btn, tic, fin) {        // bouton à maintenir enfoncé (souris, doigt ou barre d'espace)
  let t = null; const go = (e) => { e.preventDefault(); if (t) return; btn.classList.add('choisi'); tic(); t = setInterval(tic, 60); };
  const stop = () => { if (!t) return; clearInterval(t); t = null; btn.classList.remove('choisi'); fin && fin(); };
  btn.addEventListener('pointerdown', go); btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') go(e); }); btn.addEventListener('keyup', stop);
}
const barre = (id) => `<div class="jauge"><span id="${id}"></span></div>`;

/* =====================================================================
   LANCEMENT
   ===================================================================== */
function lancer(id) {
  if (E) nettoyer();
  const f = FORMULES.find((x) => x.id === id); const r = alea(hash(id + Date.now()));
  const c = TAILLES[f.taille], mPA = Math.round(f.dose * f.sel * f.n * 100) / 100, V = Math.round(f.n * c * 1000) / 1000;
  E = { f, r, erreurs: [], debut: Date.now(), c, cible: { mPA, V }, mPA: 0, vPA: 0, vE: 0, vPoudre: 0, mExc: 0, off: null };
  window.__gelEtat = E; window.laboScormDebut && window.laboScormDebut();
  $('#mTitre').textContent = f.nom; $('#mResume').textContent = `${f.n} gélules n° ${f.taille} · ${f.formule}`;
  $('#mRappel').innerHTML = ordonnanceHTML(f);
  $('#journal').innerHTML = ''; $('[data-ong="paillasse"]').disabled = false; $('[data-ong="bilan"]').disabled = true; ouvrir('paillasse');
  if (S) { S.gelules.reinit(); S.gelules.couleurs(f.cap, f.corps); S.gelules.poudre('#ffffff'); S.eprouvette(0); S.grains(0); S.plateau(null); S.ecran('balance', '0.000', 'g'); S.tamis(false); S.spatule(false); S.pilonRepos();
    const autres = Object.keys(PRODUITS).filter((k) => !f.bons.includes(k)); const pris = melanger(autres, r).slice(0, 3);
    S.produits(melanger([...f.bons, ...pris], r).map((k) => [k, PRODUITS[k]])); }
  const L = [
    { id: 'calculs', titre: 'Ordonnance et calculs', sous: 'quantités pour ' + f.n + ' gélules', vue: 'ensemble', faire: etapeCalculs },
    { id: 'tenue', titre: 'Tenue et poste de travail', sous: 'avant toute préparation', vue: 'ensemble', faire: etapeTenue },
    { id: 'prelever', titre: 'Prélever les matières premières', sous: 'cliquez les pots dans la scène', vue: 'produits', faire: etapePrelever },
    { id: 'peser', titre: 'Peser le principe actif', sous: 'balance de précision 0,001 g', vue: 'balance', faire: etapePeser },
  ];
  if (f.tamis) L.push({ id: 'tamiser', titre: 'Tamiser (tamis 125)', sous: 'principe actif et lactose', vue: 'mortier', faire: etapeTamiser });
  if (f.exc) L.push({ id: 'eprouvette', titre: 'Mesurer le volume à l\'éprouvette', sous: 'compléter avec le ' + PRODUITS[f.exc].nom.toLowerCase(), vue: 'eprouvette', faire: etapeEprouvette });
  L.push({ id: 'melange', titre: f.exc ? 'Mélanger au mortier' : 'Triturer en poudre fine', sous: 'mouvement en 8 (∞)', vue: 'mortier', faire: etapeMelange });
  L.push(
    { id: 'charger', titre: 'Placer les gélules ouvertes', sous: 'corps dans la plaque, têtes dans le couvercle', vue: 'plaque', faire: etapeCharger },
    { id: 'ras', titre: 'Mettre les corps à ras', sous: 'levier à came', vue: 'gelulier', faire: etapeRas },
    { id: 'verser', titre: 'Verser la poudre sur la plaque', sous: 'cliquez le mortier', vue: 'ensemble', faire: etapeVerser },
    { id: 'remplir', titre: 'Araser à la règle et tasser', sous: 'jusqu\'à ce que toute la poudre soit entrée', vue: 'plaque', faire: etapeRemplir },
    { id: 'fermer', titre: 'Fermer les gélules', sous: 'levier, couvercle, pré-fermeture, verrouillage', vue: 'gelulier', faire: etapeFermer },
    { id: 'sortir', titre: 'Sortir et dépoussiérer', sous: 'sur le papier, puis rouler dans un linge', vue: 'gelulier', faire: etapeSortir },
    { id: 'controles', titre: 'Contrôles', sous: 'aspect, nombre, uniformité de masse', vue: 'papier', faire: etapeControles },
    { id: 'etiquette', titre: 'Conditionner et étiqueter', sous: 'pilulier, étiquette', vue: 'pilulier', faire: etapeEtiquette },
  );
  etapes(L);
}
function ordonnanceHTML(f) {
  return `<div class="ordonnance"><h4>Ordonnance</h4><div class="meta">${f.ordo.prescripteur} · ${new Date().toLocaleDateString('fr-FR')}</div>
    <table><tr><td>Patient</td><td>${f.ordo.patient}</td></tr></table><div class="rx">${f.ordo.texte}</div>
    <p class="sources">Formule : ${f.formule} <a href="${f.source.url}">${f.source.titre}</a></p></div>`;
}

/* ---------- 1. calculs ---------- */
function etapeCalculs(z, fini) {
  const f = E.f;
  z.innerHTML = `<div class="question"><label>Masse totale de ${PRODUITS[f.pa].nom.toLowerCase()} à peser (mg)</label><input id="qM" inputmode="decimal" placeholder="mg"></div>
    <div class="question"><label>Taille de gélule</label><select id="qT"><option value="">—</option>${Object.keys(TAILLES).map((k) => `<option value="${k}">n° ${k} (${fr(TAILLES[k], 2)} mL)</option>`).join('')}</select></div>
    <div class="question"><label>Volume total des ${f.n} gélules (mL)</label><input id="qV" inputmode="decimal" placeholder="mL"></div>
    ${guide() ? `<p class="sources">${f.sel !== 1 ? `Sel : 1 g d'amoxicilline = ${fr(f.sel, 3)} g d'amoxicilline trihydratée. ` : ''}Masse = dose × nombre de gélules${f.sel !== 1 ? ' × facteur du sel' : ''} ; volume = nombre de gélules × volume d'une gélule.</p>` : ''}`;
  boutons(z, [{ t: 'Valider les calculs', cls: 'principal', f: () => {
    const m = lire($('#qM').value), t = $('#qT').value, v = lire($('#qV').value); const C = E.cible;
    if (!proche(m, C.mPA, REGLES.tolCalcul)) erreur(`Masse de principe actif : ${$('#qM').value || '—'} mg`, `Attendu ${fr(C.mPA, 2)} mg (${fr(f.dose * f.sel, 2)} mg × ${f.n}).`);
    if (t !== f.taille) erreur(`Taille de gélule : n° ${t || '—'}`, `La formule impose la gélule n° ${f.taille}.`);
    if (!proche(v, C.V, REGLES.tolCalcul)) erreur(`Volume total : ${$('#qV').value || '—'} mL`, `Attendu ${fr(C.V, 2)} mL (${f.n} × ${fr(E.c, 2)} mL).`);
    journal(`Calculs : ${fr(C.mPA, 2)} mg de ${PRODUITS[f.pa].nom.toLowerCase()}, ${f.n} gélules n° ${f.taille} = ${fr(C.V, 2)} mL`);
    fini(`<b>${fr(C.mPA / 1000, 3)} g</b> à peser · volume total <b>${fr(C.V, 2)} mL</b>${f.exc ? ` · ${PRODUITS[f.exc].nom.toLowerCase()} qsp à l'éprouvette` : ' · pas d\'excipient'}`);
  } }]);
}

/* ---------- 2. tenue ---------- */
function etapeTenue(z, fini) {
  const f = E.f; const L = melanger(EPI, E.r);
  z.innerHTML = `<div class="qcm">${L.map((x) => `<label><input type="checkbox" value="${x.id}"> ${x.txt}</label>`).join('')}</div>`;
  boutons(z, [{ t: 'Je suis prêt', cls: 'principal', f: () => {
    const coche = new Set($$('input:checked', z).map((i) => i.value)); let pts = 0; const manque = [];
    for (const x of EPI) { const requis = x.toujours || (x.amox && f.sensibilisant);
      if (requis && !coche.has(x.id)) manque.push(x.txt.toLowerCase()); if (x.faux && coche.has(x.id)) { erreur(x.txt, x.faux, 0.5); pts += 0.5; }
      if (x.amox && !f.sensibilisant && coche.has(x.id)) journal('Hotte et FFP2 : pas exigés pour cette poudre, mais jamais une faute.'); }
    if (manque.length) erreur('Tenue incomplète', `Il manque : ${manque.join(', ')}.${f.sensibilisant ? ' L\'amoxicilline est sensibilisante (H317, H334) : pesée et trituration sous hotte, masque FFP2.' : ''}`, Math.min(1, 0.5 * manque.length));
    fini('Tenue vérifiée.');
  } }]);
}

/* ---------- 3. prélever ---------- */
function etapePrelever(z, fini, el) {
  const f = E.f; const pris = []; let rang = 0;
  z.innerHTML = `<p class="petit">À prélever : ${guide() ? f.bons.map((k) => PRODUITS[k].nom).join(' + ') : 'lisez la formule et cliquez les bons pots'}.</p><p id="prisListe" class="mono"></p>`;
  E.off = S ? S.touchePot(async (id) => {
    if (pris.includes(id)) return;
    if (!f.bons.includes(id)) { erreur(`Pot prélevé : ${PRODUITS[id].nom}`, f.pa === 'amox' && id === 'amoxNa' ? 'L\'amoxicilline sodique est une poudre pour injection : la monographie impose l\'amoxicilline trihydratée (MPUP).' : `${PRODUITS[id].nom} ne figure pas dans la formule.`); await S.potVers(id, -1); return; }
    pris.push(id); const fin = f.bons.every((k) => pris.includes(k)); await S.potVers(id, rang++); journal(`Prélevé : ${PRODUITS[id].nom}`); $('#prisListe').textContent = pris.map((k) => PRODUITS[k].nom).join(' · ');
    if (fin) fini(`Prélevés : ${pris.map((k) => PRODUITS[k].nom).join(', ')}. Vérifiez toujours le nom, le lot et la péremption sur l'étiquette.`);
  }) : null;
  if (!S) boutons(z, [{ t: 'Continuer', f: () => fini('') }]);
}

/* ---------- 4. pesée ---------- */
function etapePeser(z, fini) {
  const f = E.f, cible = E.cible.mPA / 1000; const NAC = 1.846; const B = { nacelle: false, tare: 0, m: 0 };
  const brut = () => (B.nacelle ? NAC : 0) + B.m;
  const maj = () => { const lu = Math.round((brut() - B.tare) * 1000) / 1000; p3('ecran', 'balance', lu.toFixed(3), 'g'); p3('plateau', B.nacelle ? 'nacelle' : null, B.m * 8, PRODUITS[f.pa].couleur); $('#lecture').textContent = fr(lu, 3); };
  z.innerHTML = `<p class="petit">Cible : <b>${fr(cible, 3)} g</b> (± ${REGLES.tolPesee * 100} %). Posez la nacelle, tarez, puis prélevez à la spatule.</p><div class="lecture"><span>Balance</span><b><span id="lecture">0,000</span> g</b></div><div class="actions" id="pB"></div>`;
  const zz = $('#pB', z);
  boutons(zz, [
    { t: 'Poser la nacelle', f: () => { B.nacelle = true; maj(); } },
    { t: 'Tarer', f: () => { B.tare = brut(); maj(); journal('Tare'); } },
    { t: 'Spatule (maintenir)', maintenir: () => { if (!B.nacelle) { annonce('Posez d\'abord une nacelle de pesée.', 'erreur'); return; } S && S.spatule(true, f.pa); B.m += cible * (0.03 + E.r() * 0.04); maj(); }, fin: () => S && S.spatule(false) },
    { t: 'Petite prise', f: () => { if (!B.nacelle) return; B.m += cible * (0.004 + E.r() * 0.01); maj(); } },
    { t: 'Retirer un peu', cls: 'moins', f: () => { B.m = Math.max(0, B.m - cible * (0.008 + E.r() * 0.012)); maj(); } },
  ]);
  boutons(z, [{ t: 'Valider la pesée', cls: 'principal', f: () => {
    if (!B.nacelle || B.m <= 0) { annonce('Rien n\'est pesé.', 'erreur'); return; }
    const lu = brut() - B.tare;
    if (Math.abs(B.tare - NAC) > 0.001) erreur('Pesée sans tare de la nacelle', 'Tarer la nacelle avant de prélever : sinon la lecture inclut la masse du contenant.', 1);
    if (!proche(B.m, cible, REGLES.tolPesee)) erreur(`Pesée : ${fr(B.m, 3)} g au lieu de ${fr(cible, 3)} g`, `Écart de ${fr((B.m / cible - 1) * 100, 1)} % : au-delà de ± ${REGLES.tolPesee * 100} %, chaque gélule sera mal dosée.`, 2);
    E.mPA = B.m; E.vPA = B.m / f.rhoPA; journal(`Pesée : ${fr(B.m, 3)} g (lecture ${fr(lu, 3)} g)`); S && S.spatule(false);
    fini(`Pesé : <b>${fr(B.m, 3)} g</b> (cible ${fr(cible, 3)} g).`);
  } }]);
  maj();
}

/* ---------- 5. tamiser ---------- */
function etapeTamiser(z, fini) {
  let fait = 0; const BUT = 1600; z.innerHTML = `<p class="petit">Glissez de gauche à droite dans la scène pour secouer le tamis au-dessus du mortier.</p>${barre('jT')}`;
  p3('tamis', true, 0); const couleurs = [E.f.couleurPA, '#ffffff', '#ffffff'];
  E.off = S ? S.secouer((dx) => { fait += Math.abs(dx); p3('tamis', true, Math.sin(fait / 40) * 0.012); p3('grains', Math.round(Math.min(1, fait / BUT) * 260), couleurs, 0); $('#jT').style.width = Math.min(100, fait / BUT * 100) + '%';
    if (fait >= BUT) { nettoyer(); p3('tamis', false); p3('grains', 0); journal('Tamisage (125) du principe actif et du lactose'); fini('Poudres tamisées : particules de taille homogène, pas d\'agglomérats.'); } }) : null;
  boutons(z, [{ t: 'Secouer (clavier)', f: () => { fait = BUT; p3('tamis', false); fini('Poudres tamisées.'); } }]);
}

/* ---------- 6. éprouvette ---------- */
function etapeEprouvette(z, fini) {
  const f = E.f, V = E.cible.V, cap = V <= 9.5 ? 10 : 25; let vE = 0, libre = 0, tasse = true, verse = false;   // libre : lactose ajouté depuis le dernier tapotage
  p3('eprouvette', cap);
  const lu = () => E.vPA * (verse ? 1 : 0) + vE;
  const maj = () => { p3('niveau', verse ? E.vPA : 0, vE, f.couleurPA); $('#lecV').textContent = fr(Math.round(lu() * 10) / 10, 1); };
  z.innerHTML = `<p class="petit">Éprouvette de ${cap} mL. Versez le principe actif, puis complétez avec le ${PRODUITS[f.exc].nom.toLowerCase()} jusqu'à <b>${guide() ? fr(V, 2) + ' mL' : 'le volume calculé'}</b>. Tapotez pour tasser avant de lire.</p>
    <div class="lecture"><span>Lecture</span><b><span id="lecV">0,0</span> mL</b></div><div class="actions" id="eB"></div>`;
  boutons($('#eB', z), [
    { t: 'Verser le principe actif', f: (b) => { if (verse) return; verse = true; b.classList.add('choisi'); maj(); journal(`Principe actif dans l'éprouvette (${fr(E.vPA, 2)} mL)`); } },
    { t: 'Lactose (maintenir)', maintenir: () => { if (!verse) { annonce('Le principe actif va d\'abord dans l\'éprouvette.', 'erreur'); return; } const d = V * (0.008 + E.r() * 0.01); vE += d; libre += d; tasse = false; maj(); } },
    { t: 'Tapoter', f: () => { p3('tapoter'); if (!tasse) { vE -= libre * 0.07; libre = 0; tasse = true; maj(); journal('Éprouvette tapotée : la poudre se tasse'); } } },
    { t: 'Retirer un peu', cls: 'moins', f: () => { const d = Math.min(vE, V * 0.02); vE -= d; libre = Math.max(0, libre - d); maj(); } },
  ]);
  boutons(z, [{ t: 'Valider le volume', cls: 'principal', f: () => {
    if (!verse || vE <= 0) { annonce('L\'éprouvette n\'est pas remplie.', 'erreur'); return; }
    const vrai = E.vPA + vE - libre * 0.07;
    if (!tasse) erreur('Volume lu sans tapoter', 'Une poudre non tassée occupe plus de place : une fois tassée dans les gélules, il manquera de la poudre et les gélules seront sous-dosées en volume.', 1);
    if (!proche(lu(), V, REGLES.tolVolume)) erreur(`Volume lu : ${fr(lu(), 1)} mL au lieu de ${fr(V, 2)} mL`, 'Le volume de poudre doit être celui des gélules à remplir : trop de poudre → reste sur la plaque ; pas assez → gélules incomplètes.', 2);
    E.vE = vE - libre * 0.07; E.vPoudre = vrai; E.mExc = E.vE * f.rhoExc; journal(`Volume : ${fr(lu(), 1)} mL (lactose ${fr(E.mExc, 2)} g environ)`);
    fini(`Poudre : <b>${fr(lu(), 1)} mL</b> pour ${fr(V, 2)} mL de gélules.`);
  } }]);
  maj();
}

/* ---------- 7. mélange / trituration en 8 ---------- */
async function etapeMelange(z, fini) {
  const f = E.f; if (!f.exc) { E.vPoudre = E.mPA / f.rhoPA; E.mExc = 0; }
  const ratio = f.exc ? E.vPoudre / Math.max(0.05, E.vPA) : 1, BUT = f.exc ? Math.min(9, 3 + Math.ceil(Math.log2(ratio))) : 5; let n = 0, ronds = 0;
  z.innerHTML = `<p class="petit">Dans le mortier, tracez des <b>8 couchés (∞)</b> avec le pilon : un tour à gauche, on repasse par le centre, un tour à droite en sens inverse. ${f.exc ? 'Le mélange devient homogène.' : 'La poudre devient fine.'} Objectif : ${BUT} huit.</p>${barre('jM')}<p id="mMsg" class="mono"></p>`;
  if (guide()) z.insertAdjacentHTML('beforeend', `<p class="sources">${f.exc ? `Rapport ${fr(ratio, 0)} : 1 entre la poudre totale et le principe actif. Pour un faible dosage, on procède par dilutions successives (géométriques) : volume égal de diluant, mélanger, puis doubler à chaque fois.` : 'ANSM : « triturer la poudre jusqu\'à obtention d\'une poudre fine ».'}</p>`);
  if (f.exc) await p3('eprouvetteVersMortier');
  const cols = (h) => { const pa = f.exc ? f.couleurPA : '#f6f1e4'; const k = Math.max(1, Math.round((1 - h) * 6)); return [pa, ...Array(k).fill('#ffffff')]; };
  const maj = () => { const h = n / BUT; p3('grains', 360, f.exc ? cols(h) : ['#f6f1e4', '#efe8d6'], h); $('#jM').style.width = Math.min(100, h * 100) + '%'; };
  maj(); p3('eprouvette', 0);
  const finir = () => { nettoyer(); p3('pilonRepos'); journal(`${f.exc ? 'Mélange' : 'Trituration'} : ${n} mouvements en 8`); fini(f.exc ? 'Mélange homogène.' : 'Poudre fine et homogène.'); };
  E.off = S ? S.huit(({ type }) => {
    if (type === 'infini') { n++; maj(); $('#mMsg').textContent = `${n} / ${BUT}`; if (n >= BUT) finir(); }
    else if (type === 'boucle') $('#mMsg').textContent = `${n} / ${BUT} · une boucle… repassez par le centre et tournez dans l'autre sens`;
    else if (type === 'rond') { ronds++; $('#mMsg').textContent = 'Ce sont des ronds : dessinez un 8 couché en repassant par le centre.'; }
  }) : null;
  boutons(z, [{ t: 'Mouvement en 8 (clavier)', f: () => { n++; maj(); $('#mMsg').textContent = `${n} / ${BUT}`; if (n >= BUT) finir(); } }]);
}

/* ---------- 8. chargement des gélules ouvertes ---------- */
function etapeCharger(z, fini) {
  const f = E.f, Gs = S && S.gelules; let retirer = false;
  const nb = () => (Gs ? Gs.etat.charge.filter(Boolean).length : f.n);
  const maj = () => { $('#nbC').textContent = `${nb()} / ${f.n}`; };
  z.innerHTML = `<p class="petit">Ouvrez chaque gélule vide : le <b>corps</b> (partie longue) va dans un trou de la plaque, la <b>tête</b> dans le trou correspondant du couvercle. Glissez sur la plaque, rangée par rangée, pour placer exactement ${f.n} gélules.</p><div class="lecture"><span>Gélules placées</span><b id="nbC">0 / ${f.n}</b></div><div class="actions" id="cB"></div>`;
  boutons($('#cB', z), [{ t: 'Mode retirer', cls: 'moins', f: (b) => { retirer = !retirer; b.classList.toggle('choisi', retirer); } },
    { t: 'Remplir les rangées (clavier)', f: () => { if (!Gs) return; Gs.etat.charge.fill(false); Gs.etat.tetes.fill(false); for (let k = 0; k < f.n; k++) { Gs.etat.charge[k] = Gs.etat.tetes[k] = true; } Gs.majGelules(); maj(); } }]);
  if (Gs) E.off = Gs.pinceau((k) => { if (retirer) { Gs.etat.charge[k] = Gs.etat.tetes[k] = false; } else { if (nb() >= f.n && !Gs.etat.charge[k]) { annonce(`${f.n} gélules suffisent.`); return; } Gs.etat.charge[k] = Gs.etat.tetes[k] = true; } Gs.majGelules(); maj(); });
  boutons(z, [{ t: 'Chargement terminé', cls: 'principal', f: () => {
    if (nb() !== f.n) { annonce(`Il faut exactement ${f.n} gélules : ${nb()} placées.`, 'erreur'); return; }
    journal(`${f.n} gélules ouvertes : corps dans la plaque, têtes dans le couvercle`); fini(`${f.n} corps en place, têtes rangées dans le couvercle.`);
  } }]);
  maj();
}

/* ---------- 9. corps à ras ---------- */
function etapeRas(z, fini) {
  z.innerHTML = `<p class="petit">Abaissez le <b>levier à came</b> (à l'avant du gélulier) : les corps descendent et leur bord arrive à ras de la plaque. Cliquez le levier.</p>`;
  const go = async () => { nettoyer(); await g3('levier', true); journal('Levier abaissé : corps à ras de la plaque'); fini('Corps à ras : la poudre pourra être arasée.'); };
  E.off = S ? S.cliquer([S.gelules.levierObj], go) : null; boutons(z, [{ t: 'Abaisser le levier (clavier)', f: go }]);
}

/* ---------- 10. verser la poudre ---------- */
function etapeVerser(z, fini) {
  z.innerHTML = `<p class="petit">Cliquez le mortier pour verser toute la poudre au centre de la zone chargée.</p>`;
  const go = async () => { nettoyer(); p3('grains', 0); vue('plaque'); E.reste = E.vPoudre; E.vol = new Array(100).fill(0); E.kc = new Array(100).fill(0.86); E.tasses = new Array(10).fill(0); E.passes = { x: 0, z: 0 };
    g3('poudre', E.f.exc ? '#fbf8ee' : '#f6f1e4'); g3('poudrePlaque', E.reste, 0); journal(`Poudre versée sur la plaque (${fr(E.vPoudre, 2)} mL)`); fini('Poudre sur la plaque.'); };
  E.off = S ? S.cliquer([S.P.objets.mortier], go) : null; boutons(z, [{ t: 'Verser (clavier)', f: go }]);
}

/* ---------- 11. araser et tasser ---------- */
function etapeRemplir(z, fini) {
  const f = E.f, Gs = S && S.gelules, c = E.c; let outil = 'regle';
  const charges = () => (Gs ? Gs.etat.charge.map((v, k) => (v ? k : -1)).filter((k) => k >= 0) : [...Array(f.n).keys()]);
  const visu = () => { if (!Gs) return; for (const k of charges()) Gs.etat.f[k] = E.vol[k] / (c * E.kc[k]); Gs.majGelules(); const p = E.passes.x + E.passes.z; const tas = E.reste * Math.pow(0.45, p); g3('poudrePlaque', tas, E.reste - tas); };
  const maj = () => { const pc = E.reste / E.vPoudre * 100; $('#rP').textContent = fr(Math.max(0, pc), 1) + ' %'; $('#jR').style.width = Math.max(0, 100 - pc) + '%'; $('#rI').textContent = `passes ↔ ${E.passes.x} · ↕ ${E.passes.z} · rangées tassées ${E.tasses.filter((x, j) => charges().some((k) => Math.floor(k / 10) === j) && x > 0).length}/${new Set(charges().map((k) => Math.floor(k / 10))).size}`; };
  const passe = (axe) => {
    E.passes[axe]++; const K = charges(); const deuxSens = E.passes.x > 0 && E.passes.z > 0;
    const veut = K.map((k) => { const room = Math.max(0, c * E.kc[k] - E.vol[k]); return room * (0.45 + E.r() * 0.25) * (deuxSens ? 1 : 0.7 + E.r() * 0.3); });
    const W = veut.reduce((a, b) => a + b, 0); const s = W > E.reste ? E.reste / W : 1;
    K.forEach((k, i) => { E.vol[k] += veut[i] * s; }); E.reste = Math.max(0, E.reste - W * s);
    if (W < E.vPoudre * 0.002 && E.reste > E.vPoudre * 0.01) $('#rMsg').textContent = 'Les gélules sont pleines mais il reste de la poudre : tassez chaque rangée pour faire de la place.';
    else $('#rMsg').textContent = '';
    visu(); maj();
  };
  const tasser = async (j) => {
    const K = charges().filter((k) => Math.floor(k / 10) === j); if (!K.length) { annonce('Cette rangée est vide.'); return; }
    E.file = (E.file || Promise.resolve()).then(() => g3('tasser', j)); await E.file;   // les clics rapides s'enchaînent
    E.tasses[j]++; for (const k of K) E.kc[k] = Math.min(1.07, E.kc[k] + 0.07); visu(); maj();
  };
  z.innerHTML = `<p class="petit">Passez la <b>règle</b> à plat sur la plaque d'un bord à l'autre (glisser), dans les deux sens. Quand les gélules sont pleines, prenez le <b>tasseur</b> et cliquez chaque rangée, puis arasez de nouveau. Répétez jusqu'à ce que toute la poudre soit entrée.</p>
    <div class="lecture"><span>Poudre restante</span><b id="rP">100 %</b></div>${barre('jR')}<p id="rI" class="mono"></p><p id="rMsg" class="mono"></p><div class="actions" id="oB"></div>`;
  const choisir = (o) => { outil = o; nettoyer(); $$('#oB button', z).forEach((b, i) => b.classList.toggle('choisi', (i === 0) === (o === 'regle'))); if (Gs) E.off = o === 'regle' ? Gs.raclette(passe) : Gs.rangee(tasser); if (o === 'tasseur') vue('plaque'); else if (Gs) E.file = (E.file || Promise.resolve()).then(() => Gs.tasseurRanger()); };
  boutons($('#oB', z), [{ t: 'Règle', f: () => choisir('regle') }, { t: 'Tasseur', f: () => choisir('tasseur') },
    { t: 'Passe ↔ (clavier)', cls: 'moins', f: () => passe('x') }, { t: 'Passe ↕ (clavier)', cls: 'moins', f: () => passe('z') },
    { t: 'Tasser toutes les rangées (clavier)', cls: 'moins', f: async () => { for (const j of new Set(charges().map((k) => Math.floor(k / 10)))) await tasser(j); } }]);
  boutons(z, [{ t: 'Nettoyer la plaque et continuer', cls: 'principal', f: async () => {
    const reste = E.reste / E.vPoudre; E.chargesK = charges(); nettoyer(); if (Gs) { await (E.file || Promise.resolve()); await Gs.tasseurRanger(); }
    if (reste > 0.02) erreur(`Il reste ${fr(reste * 100, 0)} % de la poudre sur la plaque`, 'Toute la poudre mesurée doit entrer dans les gélules : la poudre jetée emporte du principe actif, chaque gélule est sous-dosée.', reste > 0.1 ? 3 : 2);
    if (!E.passes.x || !E.passes.z) erreur('Arasage dans un seul sens', 'On passe la règle dans les deux sens pour répartir la poudre de la même façon dans toutes les gélules.', 1);
    if (!E.tasses.some((x) => x > 0)) erreur('Aucun tassage', 'Sans tassage, la poudre mesurée n\'entre pas entièrement et les masses varient d\'une gélule à l\'autre.', 1);
    g3('poudrePlaque', 0, 0); journal(`Remplissage : ${E.passes.x + E.passes.z} passes de règle, ${E.tasses.reduce((a, b) => a + b, 0)} tassages ; reste ${fr(Math.max(0, reste) * 100, 1)} %`);
    fini(`Plaque nettoyée (pinceau, carte). Reste : ${fr(Math.max(0, reste) * 100, 1)} %.`);
  } }]);
  choisir('regle'); visu(); maj();
}

/* ---------- 12. fermeture ---------- */
function etapeFermer(z, fini) {
  const Gs = S && S.gelules; const SEQ = [
    { id: 'levier', txt: 'Relever le levier : les corps remontent au-dessus de la plaque', objet: () => [Gs.levierObj], f: () => g3('levier', false) },
    { id: 'couv', txt: 'Rabattre le couvercle : les têtes viennent sur les corps', objet: () => [Gs.couv, Gs.plaque], f: () => g3('couvercle', true) },
    { id: 'pre', txt: 'Pré-fermer : appuyer légèrement sur le couvercle', objet: () => [Gs.couv, Gs.plaque], f: () => g3('presser', 0.003) },
    { id: 'verrou', txt: 'Verrouiller : appuyer fermement jusqu\'au clic', objet: () => [Gs.couv, Gs.plaque], f: () => g3('presser', 0.0056) },
  ]; let i = 0, occupe = false;
  z.innerHTML = `<ol class="seq">${SEQ.map((s, k) => `<li id="sq${k}">${s.txt}</li>`).join('')}</ol>`;
  const maj = () => SEQ.forEach((s, k) => { const li = $('#sq' + k, z); li.className = k < i ? 'fait' : k === i ? 'courant' : ''; });
  const faire = async () => { if (occupe || i >= SEQ.length) return; occupe = true; await SEQ[i].f(); journal(SEQ[i].txt); i++; occupe = false; maj();
    if (i >= SEQ.length) { nettoyer(); fini('Gélules fermées et verrouillées.'); } };
  if (Gs) E.off = S.cliquer([Gs.levierObj, Gs.couv, Gs.plaque], (o) => { if (i >= SEQ.length) return; if (!SEQ[i].objet().includes(o)) { annonce(`Pas encore : ${SEQ[i].txt.toLowerCase()}.`); return; } faire(); });
  boutons(z, [{ t: 'Geste suivant (clavier)', f: faire }]); maj();
}

/* ---------- 13. sortie et dépoussiérage ---------- */
function etapeSortir(z, fini) {
  const n = E.f.n; let sorti = false;
  z.innerHTML = `<p class="petit">Cliquez le couvercle pour le relever : les gélules fermées sortent avec la plaque et sont retournées sur le papier. Puis dépoussiérez-les en les roulant dans un linge propre.</p><div class="actions" id="dB"></div>`;
  const sortir = async () => { if (sorti) return; sorti = true; nettoyer(); await g3('sortir', n); vue('papier'); journal(`${n} gélules sorties du gélulier`); };
  if (S) E.off = S.cliquer([S.gelules.couv, S.gelules.plaque], sortir);
  boutons($('#dB', z), [{ t: 'Sortir (clavier)', f: sortir }, { t: 'Dépoussiérer', f: async () => { if (!sorti) { annonce('Sortez d\'abord les gélules.', 'erreur'); return; } await g3('depoussierer', n); journal('Gélules dépoussiérées dans un linge'); fini('Gélules propres, sans poudre à l\'extérieur.'); } }]);
}

/* ---------- 14. contrôles ---------- */
function etapeControles(z, fini) {
  const f = E.f; const K = E.chargesK || [...Array(f.n).keys()];
  // masses du contenu (mg) : volume réellement entré × masse volumique du mélange, plus le bruit de pesée
  const rho = (E.mPA + E.mExc) / E.vPoudre; const vol = E.vol || K.map(() => E.c);
  const lot = K.map((k) => [E.vol ? vol[k] : E.c, k]);
  const tir = melanger(lot, E.r).slice(0, 20).map(([v]) => Math.round(v * rho * 1000 * (1 + (E.r() - 0.5) * 0.02) * 10) / 10);
  const moy = tir.reduce((a, b) => a + b, 0) / tir.length; const tol = moy < 300 ? 10 : 7.5;
  const hors = tir.filter((m) => Math.abs(m - moy) > moy * tol / 100).length, hors2 = tir.filter((m) => Math.abs(m - moy) > moy * tol * 2 / 100).length; const conforme = hors <= 2 && hors2 === 0;
  E.ctrl = { tir, moy, tol, hors, conforme };
  z.innerHTML = `<p class="petit">Comptez les gélules, vérifiez qu'elles sont fermées et propres, puis pesez individuellement le contenu de 20 gélules (Ph. Eur. 2.9.5).</p>
    <table class="tableau-tubes masses"><tr>${tir.map((m, i) => `${i % 5 === 0 && i ? '</tr><tr>' : ''}<td>${fr(m, 1)}</td>`).join('')}</tr></table>
    <div class="question"><label>Nombre de gélules obtenues</label><input id="cN" inputmode="numeric"></div>
    <div class="question"><label>Masse moyenne (mg)</label><input id="cM" inputmode="decimal"></div>
    <div class="question"><label>Écart toléré</label><select id="cT"><option value="">—</option><option>5</option><option>7.5</option><option>10</option><option>20</option></select></div>
    <div class="question"><label>Nombre de gélules hors de cet écart</label><input id="cH" inputmode="numeric"></div>
    <div class="question"><label>Conclusion</label><select id="cC"><option value="">—</option><option value="oui">Conforme</option><option value="non">Non conforme</option></select></div>
    ${guide() ? '<p class="sources">Moins de 300 mg : 10 % ; 300 mg et plus : 7,5 %. Conforme si au plus 2 gélules sur 20 sortent de l\'écart et aucune du double de l\'écart.</p>' : ''}`;
  boutons(z, [{ t: 'Valider les contrôles', cls: 'principal', f: () => {
    const n = lire($('#cN').value), m = lire($('#cM').value), t = lire($('#cT').value), h = lire($('#cH').value), c = $('#cC').value;
    if (n !== f.n) erreur(`Nombre de gélules : ${$('#cN').value || '—'}`, `On a préparé ${f.n} gélules : le compte est vérifié avant conditionnement.`, 0.5);
    if (!(Math.abs(m - moy) <= 0.6)) erreur(`Masse moyenne : ${$('#cM').value || '—'} mg`, `Moyenne des 20 masses : ${fr(moy, 1)} mg.`, 1);
    if (t !== tol) erreur(`Écart toléré : ${$('#cT').value || '—'} %`, `Masse moyenne ${moy < 300 ? 'inférieure' : 'supérieure ou égale'} à 300 mg → ${fr(tol, 1)} %.`, 1);
    if (h !== hors) erreur(`Gélules hors limites : ${$('#cH').value || '—'}`, `Limites ${fr(moy * (1 - tol / 100), 1)} – ${fr(moy * (1 + tol / 100), 1)} mg : ${hors} gélule(s) en dehors.`, 0.5);
    if ((c === 'oui') !== conforme || !c) erreur(`Conclusion : ${c === 'oui' ? 'conforme' : c === 'non' ? 'non conforme' : '—'}`, conforme ? 'Au plus 2 gélules hors de l\'écart, aucune au-delà du double : le lot est conforme.' : 'Trop de gélules hors limites : le lot est non conforme et ne peut pas être délivré.', 1);
    journal(`Uniformité de masse : moyenne ${fr(moy, 1)} mg, ${hors} hors ± ${fr(tol, 1)} % → ${conforme ? 'conforme' : 'non conforme'}`);
    fini(`Moyenne <b>${fr(moy, 1)} mg</b> · limites ± ${fr(tol, 1)} % · ${hors} hors limites → <b>${conforme ? 'conforme' : 'non conforme'}</b>.`);
  } }]);
}

/* ---------- 15. conditionnement et étiquette ---------- */
function etapeEtiquette(z, fini) {
  const f = E.f; let range = false; const L = melanger(MENTIONS, E.r);
  z.innerHTML = `<p class="petit">Cliquez le pilulier pour y ranger les gélules, puis composez l'étiquette.</p>
    <div class="qcm">${L.map((x) => `<label><input type="checkbox" value="${x.id}"> ${x.txt}</label>`).join('')}</div>
    <div class="question"><label>Conservation</label><select id="eC"><option value="">—</option><option>À l'abri de la lumière</option><option>Entre 15 et 25 °C</option><option>Au réfrigérateur (2 à 8 °C)</option></select></div>
    <div class="question"><label>Date limite d'utilisation</label><select id="eD"><option value="">—</option><option value="30">${plusJours(30)} (1 mois)</option><option value="90">${plusJours(90)} (3 mois)</option><option value="180">${plusJours(180)} (6 mois)</option><option value="365">${plusJours(365)} (1 an)</option></select></div>`;
  const ranger = async () => { if (range) return; range = true; nettoyer(); await g3('versPilulier', f.n); journal('Gélules en pilulier'); };
  if (S) E.off = S.cliquer([S.P.objets.pot], ranger);
  boutons(z, [{ t: 'Ranger (clavier)', f: ranger }, { t: 'Imprimer l\'étiquette', cls: 'principal', f: () => {
    if (!range) { annonce('Rangez d\'abord les gélules dans le pilulier.', 'erreur'); return; }
    const coche = new Set($$('input:checked', z).map((i) => i.value)); const manque = MENTIONS.filter((m) => (m.toujours || (m.id === 'een' && f.een)) && !coche.has(m.id)); const trop = MENTIONS.filter((m) => !m.toujours && coche.has(m.id) && !(m.id === 'een' && f.een));
    if (manque.length) erreur('Mentions manquantes', manque.map((m) => m.txt).join(' ; ') + '.', Math.min(2, 0.5 * manque.length));
    if (trop.length) erreur('Mentions inutiles', trop.map((m) => m.txt).join(' ; ') + (trop.some((m) => m.id === 'een') ? ' (pas d\'excipient ici).' : ' : sans objet pour des gélules.'), 0.5);
    if ($('#eC').value !== f.conservation) erreur(`Conservation : ${$('#eC').value || '—'}`, `${f.conservation} (${f.source.titre}).`, 1);
    if (Number($('#eD').value) !== f.dlu) erreur('Date limite d\'utilisation', `${f.dluTxt}.`, 1);
    E.etiquette = { cons: $('#eC').value, dlu: $('#eD').selectedOptions[0].textContent }; terminer();
    fini('Étiquette imprimée.');
  } }]);
}

/* ---------- bilan ---------- */
function terminer() {
  const f = E.f; const pts = E.erreurs.reduce((a, e) => a + e.pts, 0), note = Math.max(0, Math.round((20 - pts) * 2) / 2); FAITES[f.id] = note; listeFormules();
  const doseMoy = E.ctrl && E.vPoudre ? E.mPA * 1000 / f.sel * (E.ctrl.moy / ((E.mPA + E.mExc) * 1000)) : null;
  $('[data-ong="bilan"]').disabled = false;
  $('#bilan').innerHTML = `<div class="bloc"><div class="note">${fr(note, note % 1 ? 1 : 0)}/20</div><p>${f.nom} · ${f.n} gélules n° ${f.taille}</p></div>
    <div class="bloc"><h3>Votre préparation</h3><ul>
      <li>Principe actif pesé : ${fr(E.mPA, 3)} g (cible ${fr(E.cible.mPA / 1000, 3)} g)</li>
      ${f.exc ? `<li>Volume de poudre : ${fr(E.vPoudre, 2)} mL (gélules : ${fr(E.cible.V, 2)} mL)</li>` : ''}
      ${E.ctrl ? `<li>Masse moyenne du contenu : ${fr(E.ctrl.moy, 1)} mg · ${E.ctrl.conforme ? 'uniformité conforme' : 'uniformité non conforme'}</li>` : ''}
      ${doseMoy ? `<li>Teneur moyenne estimée : <b>${fr(doseMoy, f.dose < 10 ? 2 : 1)} mg</b> par gélule (${fr(doseMoy / f.dose * 100, 0)} % de la dose prescrite)</li>` : ''}
    </ul></div>
    <div class="bloc"><h3>À revoir</h3>${E.erreurs.length ? `<ul>${E.erreurs.map((e) => `<li><b>${e.txt}</b> (−${fr(e.pts, e.pts % 1 ? 1 : 0)}) — ${e.pourquoi}</li>`).join('')}</ul>` : '<p>Aucune erreur.</p>'}</div>
    <div class="bloc"><h3>Rappel du mode opératoire</h3><ol>
      <li>Calculer la masse de principe actif et le volume des gélules (nombre × volume d'une gélule).</li>
      <li>Peser le principe actif ; ${f.exc ? 'tamiser ; dans l\'éprouvette, compléter avec le diluant jusqu\'au volume, en tapotant ; mélanger au mortier (dilutions successives, mouvement en 8).' : 'triturer au mortier jusqu\'à poudre fine.'}</li>
      <li>Ouvrir les gélules : corps dans la plaque, têtes dans le couvercle ; levier pour mettre les corps à ras.</li>
      <li>Verser la poudre, araser à la règle dans les deux sens, tasser rangée par rangée, recommencer jusqu'à ce que toute la poudre soit entrée.</li>
      <li>Nettoyer la plaque, relever les corps, rabattre le couvercle, pré-fermer puis verrouiller ; sortir, dépoussiérer.</li>
      <li>Contrôler (nombre, aspect, uniformité de masse sur 20 gélules), conditionner, étiqueter.</li></ol></div>
    <div class="bloc"><h3>Sources</h3><ul>${SOURCES.map((s) => `<li>${s}</li>`).join('')}</ul></div>
    <button class="principal" id="autre">Autre préparation</button>`;
  $('#autre').onclick = () => ouvrir('missions');
  window.__gelResultat = { id: f.id, note, erreurs: E.erreurs.map((e) => e.txt) };
  if (window.laboScorm && !E.scormEnvoye) { E.scormEnvoye = true; window.laboScorm({ id: f.id, titre: f.nom, note }); }
  setTimeout(() => ouvrir('bilan'), 900);
}

/* ---------- démarrage ---------- */
listeFormules();
(async () => {
  R = creerRendu($('#scene'));
  try { S = await creerGelules(R); R.activer(S.vue); S.ecran('balance', '0.000', 'g'); }
  catch (e) { console.error(e); S = null; }
  $('#chargement').hidden = true; vue('ensemble');
  window.__gel = { lancer, get E() { return E; }, get S() { return S; }, pret: true };
})();
