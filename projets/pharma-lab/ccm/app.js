/* TP 6 — Chromatographie sur couche mince : identification des principes actifs d'un comprimé antalgique
   (paracétamol, acide acétylsalicylique, caféine) par comparaison à des solutions de référence ; diagnostic de
   chromatogrammes ratés. Plaque de silice F254, éluant acétate d'éthyle, révélation UV 254 nm puis iode.
   Les Rf sont simulés (ordre de grandeur des valeurs observées en TP) ; le déroulé suit la fiche RSC « TLC and analgesics ». */
import { creerRendu } from '../chimio/scene3d.js';
import { atelier, THREE, V3, M, mesh, boite, flaconReactif, canevas, Verre } from '../commun/outils3d.js';
import { liquefier } from '../commun/liquide.js';
import { page, creerTP, $, fr, melanger } from '../commun/tp.js';

const VUES = { ensemble: ['Paillasse', 'CCM'], plaque: ['Plaque', 'dépôts, front'], depot: ['Dépôts', 'capillaires, solutions', true], cuve: ['Cuve', 'développement'], uv: ['Lampe UV', '254 nm'] };
page({ pastille: 'CCM', couleur: '#2f7a5b', titre: 'Chromatographie sur couche mince', sous: 'Travaux pratiques · identification par comparaison à des références, Rf, révélation', vues: VUES });
const SOURCES = ["Royal Society of Chemistry, « Thin-layer chromatography (TLC) and analgesics » : plaque de silice à indicateur de fluorescence, ligne de dépôt au crayon (l'encre migre), éluant acétate d'éthyle, révélation UV ondes courtes puis iode",
  'Ph. Eur. 2.2.27, Chromatographie sur couche mince (saturation de la cuve, dépôt, distance de migration, révélation)', 'Rf de ce TP : simulés (ordre de grandeur des valeurs observées avec l\'acétate d\'éthyle)'];
const MISSIONS = [
  { id: 'identifier', icone: '⋮', titre: "Identifier les principes actifs d'un comprimé", court: 'références, dépôts, développement, UV, Rf', resume: "Un comprimé antalgique sans boîte a été rapporté à l'officine. Quels principes actifs contient-il ? Comparez son extrait à trois solutions de référence.",
    rappel: "<p>Rf = distance parcourue par la tache / distance parcourue par le front de l'éluant (toutes deux depuis la ligne de dépôt). Identification : même Rf <b>et</b> même aspect que la référence, sur la <b>même plaque</b>. Ligne au <b>crayon</b>, éluant <b>sous</b> la ligne, cuve <b>saturée</b> et fermée, front marqué dès la sortie.</p>" },
  { id: 'diagnostic', icone: '?', titre: 'Diagnostiquer des chromatogrammes ratés', court: 'traînées, encre, front irrégulier…', resume: "Cinq plaques d'étudiants. Pour chacune, trouvez la cause du défaut.",
    rappel: "<p>Traînée : dépôt trop concentré ou trop large. Taches absentes : ligne de dépôt sous le niveau de l'éluant (le produit se dissout dans la cuve). Taches colorées en plus : ligne tracée au stylo. Front oblique : plaque inclinée ou touchant la paroi. Taches très hautes et mal séparées : éluant trop polaire.</p>" },
];

/* ---------- données ---------- */
const PA = { para: { nom: 'Paracétamol', rf: 0.46, c: '#3b3b3b' }, aspi: { nom: 'Acide acétylsalicylique', rf: 0.68, c: '#3b3b3b' }, caf: { nom: 'Caféine', rf: 0.17, c: '#3b3b3b' } };
const COMPRIMES = [['para', 'caf'], ['aspi', 'caf'], ['para', 'aspi', 'caf'], ['para'], ['aspi']];
const PISTES = ['para', 'aspi', 'caf', 'ech'];   // de gauche à droite

/* ---------- scène ---------- */
const R = creerRendu($('#scene')); let A, S = {};
/* plaque : 5 × 10 cm ; texture redessinée (dépôts, front, mode de vue) */
const PL = { w: 0.05, h: 0.1, base: 0.15, haut: 0.92 }; // en fraction de la hauteur : ligne de dépôt à 1,5 cm, front max à 9,2 cm
let ETAT = { depots: {}, front: 0, mode: 'jour', trace: false, stylo: false, marqueFront: null, taches: [], defaut: null };
function dessinPlaque(g, W, H) {
  const e = ETAT, uv = e.mode === 'uv', iode = e.mode === 'iode';
  g.fillStyle = uv ? '#8fe08a' : iode ? '#f6efdd' : '#f7f7f3'; g.fillRect(0, 0, W, H);
  if (uv) { const gr = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, H * 0.7); gr.addColorStop(0, 'rgba(210,255,200,.5)'); gr.addColorStop(1, 'rgba(40,120,60,.3)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  const y = (f) => H - f * H, x = (i) => W * (0.17 + i * 0.22);
  /* éluant monté (zone humide) */
  if (e.front > 0 && e.mode === 'jour') { g.fillStyle = 'rgba(190,205,215,.35)'; g.fillRect(0, y(e.front), W, H - y(e.front)); }
  /* graduations (règle posée à côté dans la vue « plaque ») */
  if (e.trace) { g.strokeStyle = e.stylo ? '#2347c4' : '#555'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.06, y(PL.base)); g.lineTo(W * 0.94, y(PL.base)); g.stroke(); }
  if (e.marqueFront != null) { g.strokeStyle = '#777'; g.lineWidth = 3; g.setLineDash([10, 6]); g.beginPath(); g.moveTo(W * 0.06, y(e.marqueFront)); g.lineTo(W * 0.94, y(e.marqueFront)); g.stroke(); g.setLineDash([]); }
  g.fillStyle = '#555'; g.font = `bold ${W * 0.07}px monospace`; g.textAlign = 'center'; PISTES.forEach((k, i) => g.fillText(k === 'ech' ? 'É' : k === 'para' ? 'P' : k === 'aspi' ? 'A' : 'C', x(i), H - W * 0.05));
  /* taches */
  const visibles = uv || iode || e.front === 0;
  for (const [i, k] of PISTES.entries()) { const d = e.depots[k]; if (!d) continue;
    const comps = k === 'ech' ? S.comprime : [k];
    for (const c of comps) { const rf = PA[c].rf * (e.defaut === 'polaire' ? 0.25 + 0.75 * 1.25 : 1), f = PL.base + (e.front - PL.base) * Math.min(1, rf * (e.defaut === 'polaire' ? 1.3 : 1));
      const yc = e.front > PL.base ? y(Math.min(e.front - 0.01, f)) : y(PL.base); const r = W * 0.035 * (d.large ? 1.8 : 1);
      if (e.front === 0) { g.fillStyle = 'rgba(214,196,140,.85)'; g.beginPath(); g.arc(x(i), y(PL.base), r * 0.75, 0, 7); g.fill(); g.strokeStyle = 'rgba(150,130,80,.8)'; g.lineWidth = 2; g.stroke(); continue; }
      if (!visibles) continue; if (e.defaut === 'noye') continue;
      g.fillStyle = uv ? 'rgba(40,40,60,.85)' : c === 'caf' ? 'rgba(140,90,40,.35)' : 'rgba(120,70,20,.75)';
      if (d.trainee) { const gr = g.createLinearGradient(0, y(PL.base), 0, yc); gr.addColorStop(0, uv ? 'rgba(40,40,60,.15)' : 'rgba(120,70,20,.15)'); gr.addColorStop(1, g.fillStyle); g.fillStyle = gr; g.fillRect(x(i) - r, yc, 2 * r, y(PL.base) - yc); }
      g.beginPath(); g.ellipse(x(i), yc, r, r * 0.8, 0, 0, 7); g.fill();
      if (e.stylo && e.front > PL.base) { g.fillStyle = 'rgba(70,70,200,.6)'; g.beginPath(); g.ellipse(x(i), y(PL.base + (e.front - PL.base) * 0.9), r * 1.2, r * 0.6, 0, 0, 7); g.fill(); } } }
  if (e.defaut === 'oblique' && e.front > 0) { g.fillStyle = uv ? 'rgba(143,224,138,1)' : '#f7f7f3'; g.beginPath(); g.moveTo(0, y(e.front)); g.lineTo(W, y(e.front) + H * 0.12); g.lineTo(W, 0); g.lineTo(0, 0); g.fill(); }
}
async function scene() {
  A = await atelier(R, { vues: {
    ensemble: [V3(0, 1.45, 1.05), V3(0, 0.95, -0.1)], plaque: [V3(-0.16, 1.1, 0.14), V3(-0.16, 0.905, 0.0)], cuve: [V3(0.25, 1.15, 0.45), V3(0.25, 0.98, -0.05)], uv: [V3(0.62, 1.2, 0.4), V3(0.65, 1.0, -0.15)], depot: [V3(-0.28, 1.3, 0.45), V3(-0.28, 0.92, -0.08)] } });
  const { scene: sc, H } = A;
  /* plaque (face vers le haut sur la paillasse au départ) */
  S.tex = canevas(PL.w, PL.h, 400, dessinPlaque);
  S.plaque = new THREE.Group(); const pm = new THREE.Mesh(new THREE.BoxGeometry(PL.w, PL.h, 0.0015), [M(0xdcdcd5), M(0xdcdcd5), M(0xdcdcd5), M(0xdcdcd5), new THREE.MeshStandardMaterial({ map: S.tex.t, roughness: 0.8 }), M(0xb8b8b0, { metalness: 0.6 })]);
  pm.position.y = PL.h / 2; S.plaque.add(pm); S.plaque.userData.m = pm; sc.add(S.plaque); poserPlaque();
  /* règle graduée */
  const regle = canevas(0.02, 0.12, 120, (g, W, Hh) => { g.fillStyle = '#f3f1e6'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#1d1b18'; for (let mm = 0; mm <= 120; mm++) { const yy = Hh - mm / 120 * Hh; g.fillRect(0, yy, mm % 10 ? (mm % 5 ? W * 0.2 : W * 0.35) : W * 0.5, 1.2); if (mm % 10 === 0 && mm) { g.font = `${W * 0.28}px sans-serif`; g.fillText(String(mm / 10), W * 0.55, yy + 5); } } });
  S.regle = mesh(new THREE.PlaneGeometry(0.02, 0.12), new THREE.MeshStandardMaterial({ map: regle.t }), [-0.192, H + 0.002, 0.0 + 0.0], [-Math.PI / 2, 0, 0]); sc.add(S.regle);
  /* cuve à chromatographie : parallélépipède de verre, couvercle, éluant */
  S.cuve = new THREE.Group(); S.cuve.position.set(0.25, H, -0.05); sc.add(S.cuve);
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.06), Verre({ opacity: 0.16 })); cv.position.y = 0.07; S.cuve.add(cv);
  S.couvercle = boite(0.13, 0.008, 0.07, Verre({ opacity: 0.35 }), [0, 0.144, 0], 0.003); S.cuve.add(S.couvercle);
  S.eluant = mesh(new THREE.BoxGeometry(0.115, 1, 0.055), new THREE.MeshStandardMaterial({ color: 0xdce9f2, transparent: true, opacity: 0.5, depthWrite: false })); S.eluant.scale.y = 0.0001; liquefier(S.eluant); S.cuve.add(S.eluant);
  S.papier = mesh(new THREE.PlaneGeometry(0.11, 0.12), M(0xf6f4ee, { roughness: 0.95, side: THREE.DoubleSide }), [0, 0.065, -0.027]); S.papier.visible = false; S.cuve.add(S.papier);
  /* flacons de solutions (méthanol), capillaires, éluant, crayon, stylo */
  S.flacons = {}; [['para', 'Réf. paracétamol'], ['aspi', 'Réf. aspirine'], ['caf', 'Réf. caféine'], ['ech', 'Échantillon']].forEach(([k, n], i) => { const f = flaconReactif(n, { couleur: 0xe7eef2, h: 0.07, r: 0.016, sous: k === 'ech' ? 'comprimé broyé, méthanol' : '1 % m/V' }); f.position.set(-0.44 + i * 0.06, H, -0.2); sc.add(f); S.flacons[k] = f; });
  S.flAc = flaconReactif('Acétate d\'éthyle', { couleur: 0xdbe7ee, h: 0.16, r: 0.035, sous: 'éluant' }); S.flAc.position.set(0.05, H, -0.25); sc.add(S.flAc);
  S.flMe = flaconReactif('Méthanol', { couleur: 0xdbe7ee, h: 0.14, r: 0.03 }); S.flMe.position.set(-0.03, H, -0.3); sc.add(S.flMe);
  const tube = new THREE.Group(); tube.position.set(-0.56, H, -0.05); sc.add(tube); for (let i = 0; i < 5; i++) tube.add(mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.075, 6), Verre({ opacity: 0.5 }), [i * 0.006, 0.004, 0], [0, 0, Math.PI / 2]));
  S.crayon = new THREE.Group(); S.crayon.add(mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.14, 6), M(0xf2c230), [0, 0, 0], [0, 0, Math.PI / 2])); S.crayon.add(mesh(new THREE.ConeGeometry(0.0035, 0.012, 6), M(0xe8c9a0), [0.076, 0, 0], [0, 0, -Math.PI / 2])); S.crayon.position.set(-0.05, H + 0.004, 0.08); sc.add(S.crayon);
  S.stylo = new THREE.Group(); S.stylo.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 12), M(0x1f3a8a), [0, 0, 0], [0, 0, Math.PI / 2])); S.stylo.position.set(-0.05, H + 0.004, 0.11); sc.add(S.stylo);
  /* lampe UV (cabine) */
  S.lampe = new THREE.Group(); S.lampe.position.set(0.65, H, -0.15); sc.add(S.lampe);
  { const cab = M(0x2d3036, { roughness: 0.5 }); /* cabine ouverte devant : dessus, fond, côtés */
    S.lampe.add(boite(0.3, 0.02, 0.22, cab, [0, 0.19, 0], 0.005)); S.lampe.add(boite(0.3, 0.2, 0.02, cab, [0, 0.1, -0.1], 0.005));
    for (const x of [-0.14, 0.14]) S.lampe.add(boite(0.02, 0.2, 0.22, cab, [x, 0.1, 0], 0.005)); S.lampe.add(mesh(new THREE.PlaneGeometry(0.26, 0.2), M(0x16181b), [0, 0.001, 0], [-Math.PI / 2, 0, 0])); }
  S.tubeUV = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0x8a7cff, emissive: 0x000000 }), [0, 0.17, 0.0], [0, 0, Math.PI / 2]); S.lampe.add(S.tubeUV);
  S.uvLum = new THREE.PointLight(0x7a5cff, 0, 0.5); S.uvLum.position.set(0, 0.15, 0.05); S.lampe.add(S.uvLum);
  const et = canevas(0.12, 0.03, 256, (g, W, Hh) => { g.fillStyle = '#f4c430'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#1d1b18'; g.font = `bold ${Hh * 0.45}px sans-serif`; g.fillText('UV 254 / 365 nm', 8, Hh * 0.65); });
  S.lampe.add(mesh(new THREE.PlaneGeometry(0.12, 0.03), new THREE.MeshBasicMaterial({ map: et.t }), [0, 0.19, 0.111], [-0.3, 0, 0]));
  /* cuve à iode (bocal) */
  S.iode = new THREE.Group(); S.iode.position.set(0.45, H, 0.12); sc.add(S.iode); S.iode.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 24, 1, true), Verre({ opacity: 0.22, color: 0xe8d3ff }), [0, 0.06, 0])); S.iode.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 24), M(0x333333), [0, 0.126, 0]));
  for (let i = 0; i < 12; i++) S.iode.add(mesh(new THREE.DodecahedronGeometry(0.004), M(0x3a2a4a, { metalness: 0.6, roughness: 0.3 }), [(Math.random() - 0.5) * 0.06, 0.004, (Math.random() - 0.5) * 0.06]));
  R.activer(A.vue); A.regarder('ensemble');
}
function poserPlaque() { const P = S.plaque; P.position.set(-0.15, A.H + 0.001, 0.0); P.rotation.set(-Math.PI / 2, 0, 0); P.userData.m.position.set(0, PL.h / 2, 0); }
const maj = () => S.tex.set();

/* ---------- mission 1 ---------- */
async function identifier(m, T) {
  const r = T.E.r; S.comprime = COMPRIMES[Math.floor(r() * COMPRIMES.length)]; ETAT = { depots: {}, front: 0, mode: 'jour', trace: false, stylo: false, marqueFront: null, defaut: null }; maj(); poserPlaque();
  S.eluant.scale.y = 0.0001; S.papier.visible = false; S.couvercle.position.set(0, 0.144, 0); let niveau = 0, sature = false, ferme = true;
  await T.etapes([
    { titre: "Préparer la cuve", sous: 'saturation', vue: 'cuve', aide: "Versez l'acétate d'éthyle dans la cuve. Quelle hauteur d'éluant ?", faire: async (z, fin) => {
      T.boutons(z, [{ t: '≈ 0,5 cm (sous la future ligne de dépôt à 1,5 cm)', cls: 'principal', f: () => go(0.5) }, { t: '≈ 2 cm', f: () => go(2) }]);
      const go = async (h) => { niveau = h; await R.tween(0.8, (e) => { S.eluant.scale.y = Math.max(0.0001, e * h / 100); S.eluant.position.y = S.eluant.scale.y / 2; });
        z.innerHTML = '<p>Puis ?</p>'; const d = document.createElement('div'); z.appendChild(d);
        T.boutons(d, [{ t: 'Tapisser une paroi de papier filtre, fermer et attendre 15 à 30 min (saturation)', cls: 'principal', f: async () => { sature = true; S.papier.visible = true; T.journal('Cuve saturée (papier filtre, couvercle)'); fin('Cuve saturée en vapeurs d\'éluant.'); } },
          { t: 'Laisser ouverte pour que la plaque entre facilement', f: () => { ferme = false; S.couvercle.position.set(0.09, 0.006 - 0, 0.04); T.erreur('Cuve non saturée', "Sans saturation (cuve fermée, papier filtre), l'éluant s'évapore de la plaque pendant la montée : front irrégulier, Rf plus élevés et peu reproductibles.", 2); fin('Cuve ouverte.'); } }]); }; } },
    { titre: 'Tracer la ligne de dépôt', sous: 'à 1,5 cm du bas', vue: 'plaque', aide: 'Cliquez l\'outil pour tracer la ligne de dépôt sur la plaque.', faire: async (z, fin) => {
      T.boutons(z, [{ t: 'Crayon à papier (mine graphite)', f: () => go(false) }, { t: 'Stylo à bille', f: () => go(true) }]);
      const go = (stylo) => { ETAT.trace = true; ETAT.stylo = stylo; maj(); if (stylo) T.erreur('Ligne tracée au stylo', "Les colorants de l'encre sont solubles dans l'éluant : ils migrent et donnent des taches parasites. Le graphite du crayon ne migre pas.", 3);
        T.journal(`Ligne de dépôt à 1,5 cm (${stylo ? 'stylo' : 'crayon'})`); fin(niveau >= 1.5 ? '' : 'Ligne à 1,5 cm, au-dessus du niveau de l\'éluant.'); };
      A.clic({ crayon: S.crayon, stylo: S.stylo }).then((h) => { if (!ETAT.trace) go(h.cle === 'stylo'); }); } },
    { titre: 'Déposer', sous: '4 pistes', vue: 'depot', aide: "Au capillaire : références P (paracétamol), A (aspirine), C (caféine) et É (extrait du comprimé dans le méthanol). Comment déposez-vous ?", faire: async (z, fin) => {
      T.boutons(z, [{ t: 'Petite tache (2 à 3 mm), plusieurs touches brèves en séchant entre chaque', cls: 'principal', f: () => go(false) }, { t: 'Une grosse goutte bien chargée pour bien voir', f: () => go(true) }]);
      const go = async (gros) => { if (gros) T.erreur('Dépôt trop gros', "Une tache large et surchargée s'étale et traîne : les composés se chevauchent. Petites touches, séchage entre deux.", 2);
        z.innerHTML = '<p>Cliquez les flacons dans l\'ordre P, A, C, É.</p>';
        for (const k of PISTES) { T.annonce(`Cliquez le flacon « ${{ para: 'Réf. paracétamol', aspi: 'Réf. aspirine', caf: 'Réf. caféine', ech: 'Échantillon' }[k]} »`); await A.clic({ [k]: S.flacons[k] }); ETAT.depots[k] = { large: gros, trainee: gros }; maj(); await R.attendre(0.2); }
        T.journal('Dépôts : P, A, C, É'); fin('4 dépôts sur la ligne.'); }; } },
    { titre: 'Développer', sous: 'montée de l\'éluant', vue: 'cuve', aide: 'Placez la plaque dans la cuve (cliquez la cuve). Quand arrêtez-vous ?', faire: async (z, fin) => {
      await A.clic({ c: S.cuve }); const P = S.plaque, p0 = P.position.clone(), q0 = P.quaternion.clone(), cible = S.cuve.position.clone().add(V3(0, 0.004, 0.005)), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.08, 0, 0));
      if (ferme) await R.tween(0.4, (e) => S.couvercle.position.set(0.09 * e, 0.144 + 0.03 * Math.sin(e * Math.PI), 0));
      await R.tween(1, (e) => { P.position.lerpVectors(p0, cible.clone().add(V3(0, 0.08 * Math.sin(e * Math.PI), 0)), e); P.quaternion.slerpQuaternions(q0, q1, e); });
      if (ferme) await R.tween(0.4, (e) => S.couvercle.position.set(0.09 * (1 - e), 0.144, 0));
      if (niveau >= 1.5) { ETAT.defaut = 'noye'; T.erreur('Ligne de dépôt sous l\'éluant', "Les dépôts trempent dans l'éluant : ils se dissolvent dans la cuve au lieu de migrer. L'éluant doit rester sous la ligne de dépôt.", 4); }
      if (!sature) ETAT.defaut = ETAT.defaut || 'oblique';
      const monte = (f0, f1, d) => R.tween(d, (e) => { ETAT.front = f0 + (f1 - f0) * e; maj(); });
      ETAT.front = PL.base - 0.1; await monte(0.05, 0.55, 2.2);
      T.boutons(z, [{ t: 'Le front est à ≈ 1 cm du haut : sortir et marquer le front au crayon', cls: 'principal', f: () => stop(true) }, { t: 'Laisser monter jusqu\'en haut de la plaque', f: () => stop(false) }]);
      const stop = async (bon) => { z.innerHTML = ''; await monte(0.55, bon ? PL.haut : 1.0, 1.6);
        if (!bon) T.erreur('Front arrivé en haut', "Quand l'éluant atteint le bord, on ne connaît plus la distance réelle du front : les Rf sont faux. On arrête à environ 1 cm du haut et on marque le front immédiatement.", 3);
        ETAT.marqueFront = Math.min(ETAT.front, 0.98); maj(); await R.tween(0.8, (e) => { P.position.y = cible.y + 0.1 * e; }); poserPlaque(); T.journal('Développement terminé, front marqué'); fin('Plaque séchée sous la hotte.'); }; } },
    { titre: 'Révéler', sous: 'UV puis iode', vue: 'uv', aide: 'Les trois substances sont incolores. Comment les rendre visibles ?', faire: async (z, fin) => {
      T.boutons(z, [{ t: 'Lampe UV 254 nm (silice F254)', cls: 'principal', f: () => go(254) }, { t: 'Lampe UV 365 nm', f: () => go(365) }]);
      const go = async (l) => { const P = S.plaque; const p0 = P.position.clone(); await R.tween(0.8, (e) => P.position.lerpVectors(p0, S.lampe.position.clone().add(V3(0, 0.003, -0.02)), e)); S.tubeUV.material.emissive.setHex(0x7a5cff); S.uvLum.intensity = 1.5;
        if (l === 365) { T.erreur('UV 365 nm', "L'indicateur F254 fluoresce sous 254 nm ; les produits qui absorbent à cette longueur d'onde l'éteignent et apparaissent en taches sombres. À 365 nm, ces composés restent invisibles.", 2); }
        ETAT.mode = 'uv'; maj(); A.vers(V3(0.65, A.H + 0.16, 0.2), V3(0.65, A.H, -0.03));
        z.innerHTML = '<p>Taches sombres sur fond vert : entourez-les au crayon. Puis, pour compléter :</p>'; const d = document.createElement('div'); z.appendChild(d);
        T.boutons(d, [{ t: 'Placer la plaque quelques minutes dans le bocal à iode', cls: 'principal', f: async () => { S.tubeUV.material.emissive.setHex(0); S.uvLum.intensity = 0; await R.tween(0.8, (e) => P.position.lerpVectors(S.lampe.position, S.iode.position.clone().add(V3(0, 0.13, 0)), e)); ETAT.mode = 'iode'; maj(); poserPlaque(); A.regarder('plaque'); T.journal('Révélation : UV 254 nm puis iode'); fin('Taches brunes à l\'iode (la caféine se colore peu).'); } },
          { t: 'Regarder la lampe sans écran pour mieux voir', f: () => { T.erreur('Exposition aux UV', 'Les UV courts brûlent la cornée et la peau : on regarde à travers l\'écran de la cabine ou avec des lunettes anti-UV.', 3); } }]); }; } },
    { titre: 'Mesurer les Rf', sous: 'règle', vue: 'plaque', aide: "Mesurez depuis la ligne de dépôt (règle en cm à gauche). Entrez la distance du front puis la distance de chaque tache de l'échantillon (en cm).", faire: async (z, fin) => {
      const df = (ETAT.marqueFront - PL.base) * 10; const vrais = S.comprime.map((c) => PA[c].rf * df).sort((a, b) => b - a); const f = await T.saisie(z, 'Distance du front :', 'cm');
      if (Math.abs(f - df) > 0.25) T.erreur(`Front : ${fr(f, 1)} cm`, `Le front (pointillés) est à ${fr(df, 1)} cm de la ligne de dépôt (pas du bas de la plaque).`, 2, 'front');
      z.insertAdjacentHTML('beforeend', `<p>Nombre de taches sur la piste É ?</p>`); const n = await T.saisie(z, 'Taches :', '');
      if (n !== S.comprime.length) T.erreur(`${n} tache(s)`, `La piste de l'échantillon montre ${S.comprime.length} tache(s).`, 2);
      const rfs = []; for (let i = 0; i < S.comprime.length; i++) { const d = await T.saisie(z, `Tache ${i + 1} (de haut en bas) :`, 'cm'); rfs.push(d / f); if (Math.abs(d - vrais[i]) > 0.3) T.erreur(`Tache ${i + 1} : ${fr(d, 1)} cm`, `Elle est à ${fr(vrais[i], 1)} cm, soit Rf = ${fr(vrais[i] / df, 2)}.`, 1, 'tache' + i); }
      z.insertAdjacentHTML('beforeend', `<table class="tableau"><tr><th>Tache</th><th>Rf calculé</th></tr>${rfs.map((x, i) => `<tr><td>${i + 1}</td><td class="num">${fr(x, 2)}</td></tr>`).join('')}</table>`); T.journal(`Rf : ${rfs.map((x) => fr(x, 2)).join(' ; ')}`); fin(''); } },
    { titre: 'Conclure', sous: 'identification', vue: 'plaque', aide: 'Cochez les principes actifs présents dans le comprimé (comparez aux pistes de référence, même plaque).', faire: async (z, fin) => {
      z.innerHTML = Object.entries(PA).map(([k, p]) => `<label style="display:block"><input type="checkbox" data-k="${k}"> ${p.nom} (Rf réf. ≈ ${fr(p.rf, 2)})</label>`).join(''); const d = document.createElement('div'); z.appendChild(d);
      T.boutons(d, [{ t: 'Valider', cls: 'principal', f: () => { const ch = [...z.querySelectorAll('input:checked')].map((i) => i.dataset.k); const bon = [...S.comprime].sort().join() === ch.sort().join(); z.querySelectorAll('input').forEach((i) => (i.disabled = true)); d.innerHTML = '';
        const noms = S.comprime.map((c) => PA[c].nom.toLowerCase()).join(' + ');
        if (!bon) T.erreur('Identification', `Le comprimé contient : ${noms}. ${ETAT.defaut === 'noye' ? 'Ici, les dépôts dissous dans la cuve rendaient la plaque illisible : il fallait recommencer, pas conclure.' : 'Chaque tache de É a le même Rf qu\'une référence.'}`, 4);
        T.E.q.resultat = `Comprimé : ${noms}.`; fin(`${T.E.q.resultat} Identification par CCM = présomption ; la confirmation passe par une seconde méthode (CLHP, IR).`); } }]); } },
  ]);
}

/* ---------- mission 2 : diagnostic ---------- */
const CAS = [
  { d: { large: true, trainee: true }, defaut: null, rep: 'surcharge', txt: 'Traînées allongées sur chaque piste' },
  { d: {}, defaut: 'noye', rep: 'noye', txt: 'Aucune tache après révélation, références comprises' },
  { d: {}, defaut: null, stylo: true, rep: 'stylo', txt: 'Taches bleutées alignées près du front' },
  { d: {}, defaut: 'oblique', rep: 'oblique', txt: 'Front oblique, taches décalées d\'une piste à l\'autre' },
  { d: {}, defaut: 'polaire', rep: 'polaire', txt: 'Taches toutes près du front, mal séparées' },
];
const CAUSES = { surcharge: 'Dépôt trop concentré ou trop large', noye: "Ligne de dépôt sous le niveau de l'éluant", stylo: 'Ligne de dépôt tracée au stylo', oblique: 'Plaque inclinée / cuve non saturée', polaire: 'Éluant trop polaire (ex. méthanol pur)' };
async function diagnostic(m, T) {
  S.comprime = ['para', 'aspi', 'caf']; const ordre = melanger(CAS.map((c, i) => i), T.E.r); let ok = 0;
  await T.etapes(ordre.map((i, n) => ({ titre: `Plaque ${n + 1}`, sous: CAS[i].txt, vue: 'plaque', aide: 'Plaque révélée sous UV 254 nm. Quelle est la cause ?', faire: async (z, fin) => {
    const c = CAS[i]; ETAT = { depots: Object.fromEntries(PISTES.map((k) => [k, { ...c.d }])), front: c.defaut === 'polaire' ? PL.haut : PL.haut, mode: 'uv', trace: true, stylo: !!c.stylo, marqueFront: PL.haut, defaut: c.defaut }; poserPlaque(); maj();
    T.boutons(z, melanger(Object.keys(CAUSES), T.E.r).map((k) => ({ t: CAUSES[k], f: () => { z.innerHTML = ''; if (k === c.rep) ok++; else T.erreur(`Plaque ${n + 1}`, `Cause : ${CAUSES[c.rep].toLowerCase()}.`, 3, 'cas' + i); fin(`${k === c.rep ? '✓' : '✗'} ${CAUSES[c.rep]}.`); } })));
  } })));
  T.E.q.resultat = `${ok}/5 diagnostics justes.`;
}

let T;
(async () => {
  try { await scene(); } catch (e) { console.error(e); }
  $('#chargement').hidden = true;
  T = creerTP({ missions: MISSIONS, sources: SOURCES, vues: VUES, regarder: (k) => A && A.regarder(k), demarrer: (m, t) => (m.id === 'identifier' ? identifier(m, t) : diagnostic(m, t)) });
  T.vue('ensemble'); window.__ccm = { T, A, S, THREE, pret: true, ETAT: () => ETAT };
})();
