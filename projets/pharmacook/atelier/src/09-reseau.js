/* =======================================================================
   ENTRÉES — téléphones (relais WebSocket), clavier, manettes USB
   ======================================================================= */
const RELAIS = params.get('relay') || REGLAGES.relais || (location.host ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host : '');
/* Le code survit à un rechargement de la page : les téléphones retrouvent leur partie */
const SALON = (function () {
  const neuf = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
  if (params.get('room')) return params.get('room').toUpperCase();
  try { const s = sessionStorage.getItem('pc_salon') || neuf(); sessionStorage.setItem('pc_salon', s); return s; } catch (e) { return neuf(); }
})();

const Reseau = {
  ws: null, essais: 0,
  connecter() {
    if (!RELAIS) { document.body.classList.add('sansrelais'); return; }
    let ws; try { ws = new WebSocket(RELAIS + '/ws?room=' + SALON + '&role=host'); } catch (e) { document.body.classList.add('sansrelais'); return; }
    this.ws = ws;
    ws.onopen = () => { this.essais = 0; document.body.classList.remove('sansrelais'); $('relais').textContent = ''; };
    ws.onclose = (ev) => {
      if (ev.reason === 'remplacé') { document.body.classList.add('sansrelais'); $('relais').textContent = 'Cette partie est ouverte dans un autre onglet.'; return; }
      this.essais++; if (this.essais > 1) { document.body.classList.add('sansrelais'); $('relais').textContent = 'Relais injoignable, nouvel essai…'; }
      setTimeout(() => this.connecter(), Math.min(8000, 1200 * this.essais));
    };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      const j = Jeu.joueurs.get(m.id);
      if (m.t === 'in') { if (j) this.entree(j, m); }
      else if (m.t === 'join') accueillir(m.id, String(m.nom || 'Joueur').slice(0, 10), m.photo, m.jeton, m.place - 1);
      else if (m.t === 'padjoin') this.a(m.id, { t: 'qui' });      // l'écran vient de (re)démarrer : la manette se présente
      else if (m.t === 'padleave') partir(m.id);
      else if (m.t === 'cmd' && j) commande(m.c, j, m.n);
    };
  },
  /* na, nb, ne : compteurs d'appuis. Même un appui plus bref qu'une image compte. */
  entree(j, m) {
    j.ax = borne(+m.x || 0, -1, 1); j.az = borne(+m.z || 0, -1, 1);
    const b = m.b ? 1 : 0;
    if (m.na !== undefined) {
      if (j.na !== undefined) { if (m.na !== j.na) j.appuisA = 1; if (m.nb !== j.nb) j.appuisB = 1; if (m.ne !== j.ne) j.appuisE = 1; }
      j.na = m.na; j.nb = m.nb; j.ne = m.ne;
    } else { if (m.a && !j.aAv) j.appuisA = 1; if (b && !j.b) j.appuisB = 1; j.aAv = m.a; }
    if (!b && j.b) j.relB = 1;
    j.b = b;
  },
  a(id, o) { if (this.ws && this.ws.readyState === 1) { o.to = id; this.ws.send(JSON.stringify(o)); } },
  vibrer(j, fort) { if (j.distant && !j.deconnecte) this.a(j.id, { t: 'buzz', fort: fort ? 1 : 0 }); },
  mode(j) { if (j.distant) this.a(j.id, Object.assign({ t: 'mode' }, MODES[Jeu.pause ? 'pause' : Jeu.phase] || MODES.jeu)); },
  modes() { Jeu.joueurs.forEach(j => this.mode(j)); },
  etats() {   // libellés : seulement quand ils changent
    Jeu.joueurs.forEach(j => {
      if (!j.distant || j.deconnecte) return;
      const l = libelles(j), p = nomObjet(j.objet), s = l[0] + '|' + l[1] + '|' + p;
      if (s !== j.dernierLib) { j.dernierLib = s; this.a(j.id, { t: 'action', txt: l[0], b: l[1], porte: p }); }
    });
  }
};
const MODES = {
  lobby: { m: 'lobby', ok: 'Commencer', info: 'Échauffez-vous dans la cuisine' }, carte: { m: 'menu', ok: 'Ouvrir', info: 'Conduisez l’ambulance jusqu’à une officine' },
  intro: { m: 'menu', ok: 'C’est parti', info: 'Lisez les recettes à l’écran' }, decompte: { m: 'jeu', info: 'Prêts ?' }, jeu: { m: 'jeu', info: 'A prend et pose. B travaille. Objet en main : tenez B pour viser, lâchez pour lancer.' }, fin: { m: 'jeu', info: 'Service terminé' },
  bilan: { m: 'bilan', ok: 'Continuer', info: 'Regardez le bilan' }, pause: { m: 'pause', ok: 'Reprendre', info: 'Partie en pause' }
};

/* ------------------------------ Arrivées et départs ------------------------------ */
function placeLibre(demo, voulue) {
  const h = Array.from(Jeu.joueurs.values());
  if (voulue >= 0 && voulue < 4) { const q = h.find(j => j.place === voulue); if (!q) return voulue; if (q.demo) { retirer(q); return voulue; } }
  if (demo) { for (let p = 0; p < 4; p++) if (!h.some(j => j.place === p)) return p; return -1; }
  for (let p = 0; p < 4; p++) { const q = h.find(j => j.place === p); if (!q) return p; if (q.demo) { retirer(q); return p; } }
  const bot = h.find(j => j.bot && !j.demo); if (bot) { retirer(bot); return bot.place; }      // un humain remplace un stagiaire
  return -1;
}
function ajouter(id, nom, photo, demo, voulue) { const p = placeLibre(demo, voulue); if (p < 0) return null; const j = creerJoueur(id, nom, p, photo); Jeu.joueurs.set(id, j); Fx.pouf(j.x, 0.6, j.z); Son.valider(); majEquipe(); return j; }
function retirer(j) { if (j.objet) { const o = j.objet; j.objet = null; poserParTerre(o, j.x, j.z); } Jeu.joueurs.delete(j.id); if (j.jeton) Jeu.parJeton.delete(j.jeton); Fx.joueurRetire(j); majEquipe(); }

const photoSure = (p) => typeof p === 'string' && p.length < 60000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p) ? p : null;
function accueillir(id, nom, photo, jeton, voulue) {
  if (Jeu.joueurs.has(id)) return;
  let j = jeton && Jeu.parJeton.get(jeton);
  if (j) {            // retour après une coupure : même personnage, même place
    Jeu.joueurs.delete(j.id); j.id = id; j.deconnecte = false; j.na = undefined; j.dernierLib = null; Jeu.joueurs.set(id, j);
    Hud.annonce(j.nom + ' est de retour', 'vert');
  } else {
    j = ajouter(id, nom, photoSure(photo), false, voulue);
    if (!j) { Reseau.a(id, { t: 'mode', m: 'plein', info: 'L’équipe est complète (quatre joueurs)' }); return; }
    j.distant = true; j.jeton = jeton || null; if (jeton) Jeu.parJeton.set(jeton, j);
  }
  Reseau.a(id, { t: 'assigne', place: j.place + 1, couleur: j.couleur });
  Reseau.mode(j); majEquipe();
}
function partir(id) {
  const j = Jeu.joueurs.get(id); if (!j) return;
  if (Jeu.phase !== 'lobby' && j.jeton) { j.deconnecte = true; j.ax = j.az = j.b = 0; Hud.annonce(j.nom + ' a perdu le réseau', 'rouge'); majEquipe(); }
  else retirer(j);
}
let numBot = 0;
const PRENOMS = ['Zoé', 'Malo', 'Inès', 'Hugo', 'Lina', 'Noé'];
function ajouterStagiaire(demo) { const j = ajouter('bot' + (++numBot), PRENOMS[numBot % PRENOMS.length], null, demo); if (!j) return null; j.demo = !!demo; new Stagiaire(j); j.nomVue.visible = !demo; majEquipe(); return j; }

/* ------------------------------ Clavier ------------------------------ */
const CLAVIERS = [
  { nom: 'Clavier 1', g: 'KeyA', d: 'KeyD', h: 'KeyW', b: 'KeyS', A: 'Space', B: 'KeyE', E: 'KeyR', j: null },
  { nom: 'Clavier 2', g: 'ArrowLeft', d: 'ArrowRight', h: 'ArrowUp', b: 'ArrowDown', A: 'KeyJ', B: 'KeyK', E: 'KeyL', j: null }
];
const touches = {};
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  touches[e.code] = 1;
  if (e.key === 'm' || e.key === 'M') {      // par le nom de la touche : elle change de place entre AZERTY et QWERTY
     const m = Son.basculer(); Hud.annonce(m ? 'Son coupé' : 'Son activé', 'bleu'); return; }
  if (e.code === 'Enter') { e.preventDefault(); commande('ok'); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { commande('pause'); return; }
  if (e.code === 'KeyB' && Jeu.phase === 'lobby') { commande('stagiaire'); return; }
  if (e.code === 'KeyR' && (Jeu.phase === 'bilan' || Jeu.pause)) { commande('rejouer'); return; }
  if (e.code === 'KeyC' && Jeu.pause) { commande('quitter'); return; }
  CLAVIERS.forEach(c => {
    if (!c.j) { if (Jeu.phase === 'lobby' && e.code === c.A) { c.j = ajouter(c.nom, c.nom, null); } return; }
    if (e.code === c.A) c.j.appuisA = 1; else if (e.code === c.B) c.j.appuisB = 1; else if (e.code === c.E) c.j.appuisE = 1;
  });
});
addEventListener('keyup', (e) => { touches[e.code] = 0; CLAVIERS.forEach(c => { if (c.j && e.code === c.B) c.j.relB = 1; }); });
addEventListener('blur', () => { Object.keys(touches).forEach(k => { touches[k] = 0; }); });

/* Manettes USB ou Bluetooth : A = A, X = B, B = élan, Start = valider ou pause */
const pads = new Map();
function lireEntrees() {
  CLAVIERS.forEach(c => { if (!c.j) return; if (!Jeu.joueurs.has(c.j.id)) { c.j = null; return; } c.j.ax = (touches[c.d] ? 1 : 0) - (touches[c.g] ? 1 : 0); c.j.az = (touches[c.b] ? 1 : 0) - (touches[c.h] ? 1 : 0); c.j.b = touches[c.B] ? 1 : 0; });
  for (const g of (navigator.getGamepads ? navigator.getGamepads() : [])) {
    if (!g || !g.connected) continue;
    let p = pads.get(g.index); if (!p) pads.set(g.index, p = { j: null, av: [] });
    const b = (i) => !!(g.buttons[i] && g.buttons[i].pressed), neuf = (i) => b(i) && !p.av[i];
    if (p.j && !Jeu.joueurs.has(p.j.id)) p.j = null;
    if (!p.j) { if (neuf(0) && Jeu.phase === 'lobby') p.j = ajouter('pad' + g.index, 'Manette ' + (g.index + 1), null); }
    else {
      const m = (v) => Math.abs(v) < 0.18 ? 0 : v, j = p.j;
      j.ax = borne(m(g.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), -1, 1); j.az = borne(m(g.axes[1] || 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), -1, 1);
      if (neuf(0)) j.appuisA = 1; if (neuf(2)) j.appuisB = 1; if (neuf(1)) j.appuisE = 1; if (!b(2) && j.b) j.relB = 1; j.b = b(2) ? 1 : 0;
      if (neuf(9)) commande(Jeu.phase === 'jeu' ? 'pause' : 'ok', j);
    }
    p.av = g.buttons.map(q => q.pressed);
  }
}
