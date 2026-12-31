/* =======================================================================
   DÉROULEMENT — accueil, carte, service, bilan, et la boucle principale
   ======================================================================= */
let tEcran = 0, dernierCompte = 0, dernierTic = -1;

function aller(phase, i) {
  Jeu.phase = phase; Jeu.pause = false; tEcran = 0;
  document.body.classList.remove('enpause');
  Jeu.joueurs.forEach(j => { j.appuisA = j.appuisB = j.appuisE = j.relB = 0; });
  if (phase === 'lobby') { charger(0); Jeu.temps = 1e9; peupler(); Son.air('calme', 96); }
  if (phase === 'carte') { renvoyerDemos(); Hud.vider(); Carte.entrer(i); Son.air('calme', 104); }
  if (phase === 'intro') { charger(i); Ecrans.intro(Jeu.N); Cam.zoom = 1.12; Son.air('calme', 104); }
  if (phase === 'decompte') { dernierCompte = 4; Son.air(null); Jeu.joueurs.forEach(j => { j.stats = statsVides(); replacer(j); }); }
  if (phase === 'jeu') { dernierTic = -1; Hud.N = null; Hud.serie = -1; Hud.n = -1; Son.air('jeu', 116); }
  if (phase === 'fin') { Son.air(null); Son.crepiter(0); Son.fin(); grand('Terminé !', 'fin'); Jeu.joueurs.forEach(j => { j.travail = null; j.vise = 0; j.ax = j.az = j.b = 0; }); }
  if (phase === 'bilan') { const b = Jeu.bilan; Progres.noter(Jeu.N, b); Ecrans.bilan(b); Son.air('calme', 100); }
  Ecrans.montrer(phase); Reseau.modes(); majEquipe();
}
function peupler() {        // la salle d'attente vit : des stagiaires y travaillent
  while (Jeu.joueurs.size < 3) if (!ajouterStagiaire(true)) break;
}
function renvoyerDemos() { Array.from(Jeu.joueurs.values()).filter(j => j.demo).forEach(j => { detruire(j.objet); j.objet = null; retirer(j); }); }

/* Boutons de menu, d'où qu'ils viennent */
function commande(c, j, n) {
  if (c === 'emote') { if (j) emoter(j, n); return; }
  if (c === 'pause') { if (Jeu.phase === 'jeu') basculerPause(); else if (Jeu.phase === 'carte') aller('lobby'); else if (Jeu.phase === 'intro') aller('carte', Jeu.indice); return; }
  if (c === 'stagiaire') { if (Jeu.phase === 'lobby') ajouterStagiaire(false); return; }
  if (c === 'renvoyer') { const b = Array.from(Jeu.joueurs.values()).filter(k => k.bot && !k.demo).pop(); if (b && Jeu.phase === 'lobby') retirer(b); return; }
  if (c === 'rejouer') { if (Jeu.phase === 'bilan' || Jeu.pause) aller('intro', Jeu.indice); return; }
  if (c === 'quitter') { if (Jeu.pause) aller('carte', Jeu.indice); return; }
  if (c !== 'ok' || tEcran < 0.45 && Jeu.phase !== 'jeu') return;
  if (Jeu.pause) { basculerPause(); return; }
  if (Jeu.phase === 'lobby') { if (Array.from(Jeu.joueurs.values()).some(k => !k.demo)) { Son.valider(); aller('carte', Progres.courant()); } }
  else if (Jeu.phase === 'carte') { const p = Carte.etat.proche; if (p >= 0 && Progres.ouvert(p)) { Son.klaxon(); aller('intro', p); } else Son.refus(); }
  else if (Jeu.phase === 'intro') { Son.valider(); aller('decompte'); }
  else if (Jeu.phase === 'bilan' && tEcran > 2.2) { Son.valider(); aller('carte', Math.min(NIVEAUX.length - 1, Jeu.indice + (Jeu.bilan.e > 0 ? 1 : 0))); }
}
function basculerPause() { Jeu.pause = !Jeu.pause; document.body.classList.toggle('enpause', Jeu.pause); Son.menu(); Reseau.modes(); }
function grand(t, cls) { const g = $('grand'); g.textContent = t; g.className = ''; void g.offsetWidth; g.className = 'on ' + (cls || ''); }

/* ------------------------------ Boucle ------------------------------ */
const PAS = 1 / 60;
let avant = performance.now(), reste = 0, horloge = 0;
function boucle(now) {
  requestAnimationFrame(boucle);
  const dt = Math.min(0.1, (now - avant) / 1000); avant = now;
  tour(dt); dessiner(dt); Qualite.mesurer(dt);
}
function tour(dt) {
  horloge += dt; tEcran += dt;
  lireEntrees();
  const P = Jeu.phase;
  if (Jeu.pause) return;
  if (P === 'jeu' || P === 'lobby') {
    reste += dt;
    while (reste >= PAS) { reste -= PAS; majStagiaires(PAS); avancer(PAS); if (P === 'jeu') { Jeu.temps -= PAS; if (Jeu.temps <= 0) break; } }
    if (P === 'jeu') {
      const s = Math.ceil(Jeu.temps);
      if (s !== dernierTic) { dernierTic = s; if (s === 30) { Son.tempo(146); Hud.annonce('Plus que 30 secondes', 'rouge'); } if (s <= 10 && s > 0) Son.tic(); }
      if (Jeu.temps <= 0) { Jeu.temps = 0; Hud.maj(); aller('fin'); }
    }
    Reseau.etats();
  } else if (P === 'carte' || P === 'intro' || P === 'bilan') {
    if (P === 'carte') Carte.maj(dt, horloge);
    // Dans les menus, A valide
    let ok = false; Jeu.joueurs.forEach(j => { if (j.appuisA) ok = true; j.appuisA = j.appuisB = j.appuisE = 0; });
    if (ok) commande('ok');
    if (P === 'bilan') animerBilan();
  } else if (P === 'decompte') {
    const n = 3 - Math.floor(tEcran / 0.8);
    if (n !== dernierCompte) { dernierCompte = n; if (n > 0) { grand(n); Son.bip(false); } else { grand('Partez !', 'go'); Son.bip(true); aller('jeu'); } }
  } else if (P === 'fin' && tEcran > 2.7) aller('bilan');
}
function dessiner(dt) {
  Hud.maj();
  if (Jeu.phase === 'carte') { rendu.render(Carte.scene, Carte.camera); return; }
  const z = Jeu.phase === 'intro' ? 1.12 : Jeu.phase === 'fin' ? 0.93 : 1; Cam.zoom += (z - Cam.zoom) * Math.min(1, dt * 2.6);
  majRendu(Jeu.pause ? 0 : dt, horloge);
  rendu.render(scene, camera);
}
function animerBilan() {
  const b = Jeu.bilan, k = borne((tEcran - 0.5) / 1.3, 0, 1), v = Math.round(Jeu.score * (1 - Math.pow(1 - k, 3))), e = $('compteur');
  if (e && e.textContent !== String(v)) { e.textContent = v; if (Math.random() < 0.4) Son.compte(); }
  document.querySelectorAll('#bilan .etoiles li').forEach((l, i) => { if (i < b.e && tEcran > 1.9 + i * 0.5 && !l.classList.contains('eu')) { l.classList.add('eu'); Son.etoile(i); } });
}

/* ------------------------------ Accueil : lien et QR code ------------------------------ */
(function accueil() {
  const base = location.origin + location.pathname.replace(/[^/]*$/, '');
  let url = base + 'controller.html?room=' + SALON;
  const r = params.get('relay') || REGLAGES.relais; if (r) url += '&relay=' + encodeURIComponent(r);
  $('code').textContent = SALON; $('lien').textContent = url.replace(/^https?:\/\//, '').replace(/\?.*/, '');
  try {
    const q = qrEncoder()(url), n = q.taille, m = 3, e = 8, cv = $('qr'), g = cv.getContext('2d');
    cv.width = cv.height = (n + m * 2) * e; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = COUL.encre;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.modules[y][x]) g.fillRect((x + m) * e, (y + m) * e, e, e);
  } catch (err) { $('qr').style.display = 'none'; }
  [['ouvrir', 'ok'], ['plusBot', 'stagiaire'], ['moinsBot', 'renvoyer']].forEach(b => $(b[0]).addEventListener('click', (e) => { commande(b[1]); e.currentTarget.blur(); }));
})();

document.fonts.ready.then(() => { if (Jeu.phase === 'lobby') Jeu.joueurs.forEach(j => { const t = texNom(j.nom, j.couleur); j.nomVue.material.map = t; j.nomVue.scale.set(0.3 * t.ratio, 0.3, 1); }); });
aller('lobby');
Reseau.connecter();
requestAnimationFrame(boucle);
