/* =======================================================================
   INTERFACE — tickets, score, annonces, écrans
   ======================================================================= */
const $ = (id) => document.getElementById(id);
const net = (s) => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const Hud = {
  cartes: new Map(), affiche: 0, tAnnonce: 0,

  carte(c) {
    let d = this.cartes.get(c.id);
    if (!d) { d = document.createElement('article'); d.className = 'ticket arrive'; this.cartes.set(c.id, d); $('tickets').appendChild(d); }
    const R = RECETTES[c.r];
    d.classList.toggle('scelle', !c.revelee);
    d.innerHTML = '<div class="temps"><i></i></div>' + (c.revelee
      ? '<div class="corps"><div class="forme">' + svg(R.forme, couleurMelange(R.ing)) + '</div><h3>' + R.n + '</h3></div><div class="ings">' + R.ing.map(p => '<span>' + svg(p) + '</span>').join('') + '<em>' + svg(ETAPE[R.forme]) + '</em></div>'
      : '<div class="corps"><div class="forme">' + svg('question') + '</div><h3>Ordonnance à épingler</h3></div>');
    c.barre = d.querySelector('.temps i'); c.dom = d;
  },
  retirer(c, motif) {
    const d = this.cartes.get(c.id); this.cartes.delete(c.id); if (!d) return;
    if (motif === 'efface') { d.remove(); return; }
    d.classList.remove('arrive'); d.classList.add(motif); setTimeout(() => d.remove(), 480);
  },
  vider() { this.cartes.forEach(d => d.remove()); this.cartes.clear(); $('tickets').innerHTML = ''; this.affiche = 0; },

  score(bien, perte) {
    const e = $('recette'); e.classList.remove('plus', 'moins'); void e.offsetWidth; e.classList.add(bien ? 'plus' : 'moins');
    if (perte) { const p = document.createElement('b'); p.className = 'perte'; p.textContent = '−' + perte; e.appendChild(p); setTimeout(() => p.remove(), 1100); }
  },
  annonce(t, c) { const a = $('annonce'); a.textContent = t; a.className = 'hud on ' + (c || 'bleu'); clearTimeout(this.tAnnonce); this.tAnnonce = setTimeout(() => { a.className = 'hud ' + (c || 'bleu'); }, 1900); },

  maj() {
    if (Jeu.phase !== 'jeu' && Jeu.phase !== 'lobby') return;
    const lues = Jeu.commandes.filter(c => c.revelee);
    Jeu.commandes.forEach(c => {
      if (!c.barre) return;
      const r = c.reste / c.total;
      c.barre.style.transform = 'scaleX(' + r.toFixed(3) + ')';
      const e = r < 0.25 ? 'rouge' : r < 0.5 ? 'jaune' : 'vert'; if (c.etat !== e) { c.etat = e; c.barre.className = e; c.dom.classList.toggle('urgent', e === 'rouge'); }
      const pr = c === lues[0]; if (c.prem !== pr) { c.prem = pr; c.dom.classList.toggle('premier', pr); }
    });
    if (Jeu.phase !== 'jeu') return;
    this.affiche += (Jeu.score - this.affiche) * 0.16; if (Math.abs(Jeu.score - this.affiche) < 0.6) this.affiche = Jeu.score;
    const n = Math.round(this.affiche); if (this.n !== n) { this.n = n; $('total').textContent = n; }
    const s = Math.max(0, Math.ceil(Jeu.temps)); if (this.s !== s) { this.s = s; $('chrono').firstElementChild.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); $('chrono').classList.toggle('presse', s <= 30); }
    $('chrono').style.setProperty('--r', (Jeu.temps / Jeu.N.duree).toFixed(4));
    if (this.serie !== Jeu.serie) { this.serie = Jeu.serie; $('serie').dataset.n = Jeu.serie; $('serie').querySelector('b').textContent = '×' + Math.max(1, Jeu.serie); }
    const E = seuilsEtoiles(Jeu.N, effectif()), k = E.filter(v => Jeu.score >= v).length;
    if (this.k !== k || this.N !== Jeu.N || this.eff !== effectif()) { if (this.N === Jeu.N && k > this.k && this.eff === effectif()) { Son.etoile(k - 1); this.annonce(k === 1 ? 'Première étoile !' : k === 2 ? 'Deuxième étoile !' : 'Troisième étoile !', 'jaune'); } this.k = k; this.N = Jeu.N; this.eff = effectif(); $('paliers').innerHTML = E.map((v, i) => '<li class="' + (i < k ? 'eu' : '') + '">' + etoile() + '<span>' + v + '</span></li>').join(''); }
  }
};
const etoile = () => '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2.500l5.300 11 12 1.600-8.800 8.400 2.200 12L20 29.600 9.300 35.500l2.200-12L2.700 15.100l12-1.600z"/></svg>';
const avatar = (j) => '<span class="avatar" style="--j:' + j.couleur + '">' + (j.photo ? '<img src="' + net(j.photo) + '" alt="">' : net((j.nom[0] || '?').toUpperCase())) + '</span>';

/* Équipe : quatre places dans l'accueil, petites pastilles pendant le service */
function majEquipe() {
  const t = Array.from(Jeu.joueurs.values()).filter(j => !j.demo).sort((a, b) => a.place - b.place);
  $('equipe').innerHTML = t.map(j => '<li class="' + (j.deconnecte ? 'absent' : '') + '">' + avatar(j) + '<span>' + net(j.nom) + (j.deconnecte ? ' (hors ligne)' : '') + '</span></li>').join('');
  $('places').innerHTML = [0, 1, 2, 3].map(i => { const j = t.find(k => k.place === i); return j ? '<li class="pris" style="--j:' + j.couleur + '">' + avatar(j) + '<span>' + net(j.nom) + '</span></li>' : '<li style="--j:' + COULEURS_J[i] + '"><span class="avatar vide"></span><span>Place libre</span></li>'; }).join('');
  $('ouvrir').disabled = !t.length;
  $('ouvrir').textContent = t.length ? 'Commencer' : 'En attente d’un joueur';
}

/* Fiche d'une recette : la suite des gestes, en images */
function ficheRecette(id) {
  const R = RECETTES[id], uniq = R.ing, c = couleurMelange(R.ing);
  const bruts = uniq.filter(p => PLANTES[p].brut).map(p => minus(PLANTES[p].n));
  const broyer = R.forme === 'tisane' ? 'Ne pas broyer' : bruts.length ? 'Broyer (sauf ' + (bruts[0][0] === 'b' ? 'le ' : 'la ') + bruts[0] + ')' : 'Broyer';
  return '<li><div class="gros">' + svg(R.forme, c) + '</div><div><h4>' + R.n + '</h4><p>' + uniq.map(p => svg(p)).join('') + '</p><small>' + broyer + ', puis ' + FORMES[R.forme].appareil + ', puis flacon</small></div></li>';
}

const Ecrans = {
  montrer(nom) { document.body.dataset.ecran = nom; },
  intro(N) {
    const E = seuilsEtoiles(N, effectif());
    $('intro').innerHTML = '<div class="plaque"><header><h2>' + N.nom + '</h2><p>' + N.lieu + '</p></header><p class="nouveau">' + N.nouveau + '</p><ul class="fiches">' + N.recettes.map(ficheRecette).join('') + '</ul><footer><ol class="seuils">' + E.map(v => '<li>' + etoile() + v + '</li>').join('') + '</ol><p class="appui"><kbd>A</kbd> ou <kbd>Entrée</kbd> pour ouvrir l’officine</p></footer></div>';
  },
  bilan(b) {
    const T = [['Le roi du mortier', 'broyes', 3], ['Guichet express', 'servis', 2], ['Bras en or', 'lances', 3], ['Pompier de service', 'feux', 1], ['Plongeur en chef', 'laves', 2], ['A bu la tasse', 'plongeons', 1], ['Main verte', 'prepares', 2], ['Semelles fumantes', 'elans', 12], ['Chat de la maison', 'souris', 1], ['Chef de gare', 'envois', 3]];
    const J = Array.from(Jeu.joueurs.values()).filter(j => !j.demo).sort((a, c) => a.place - c.place), pris = new Set();
    // Chacun repart avec un titre : celui où il devance le plus les autres
    const titre = new Map();
    const cand = []; T.forEach(t => J.forEach(j => { const v = j.stats[t[1]]; if (v >= t[2] || (v > 0 && J.length > 1)) { const autres = Math.max(0, ...J.filter(k => k !== j).map(k => k.stats[t[1]])); cand.push({ j: j, t: t, s: (v - autres) / Math.max(1, v) + v * 0.001 }); } }));
    cand.sort((x, y) => y.s - x.s).forEach(c => { if (!titre.has(c.j) && !pris.has(c.t[0]) && c.s > 0) { titre.set(c.j, c.t); pris.add(c.t[0]); } });
    const lignes = [['Préparations délivrées', b.servis, b.ventes], ['Pourboires', b.serieMax > 1 ? 'série ×' + b.serieMax : '', b.pourboires], ['Patients partis fâchés', b.perdus || '', -b.penalites]];
    $('bilan').innerHTML = '<div class="plaque"><header><h2>' + Jeu.N.nom + '</h2><p>' + (b.record ? 'Nouveau record de la maison' : b.ancien ? 'Record : ' + b.ancien : 'Premier service terminé') + '</p></header>' +
      '<ol class="etoiles">' + seuilsEtoiles(Jeu.N, effectif()).map((v, i) => '<li data-i="' + i + '">' + etoile() + '<span>' + v + '</span></li>').join('') + '</ol>' +
      '<table>' + lignes.map(l => '<tr><th>' + l[0] + '</th><td>' + l[1] + '</td><td>' + (l[2] < 0 ? '−' + -l[2] : l[2] || 0) + '</td></tr>').join('') + '<tr class="total"><th>Recette du jour</th><td></td><td id="compteur">0</td></tr></table>' +
      '<ul class="titres">' + J.map(j => { const t = titre.get(j); return '<li>' + avatar(j) + '<div><b>' + net(j.nom) + '</b><span>' + (t ? t[0] + ' (' + j.stats[t[1]] + ')' : 'Pilier de l’équipe') + '</span></div></li>'; }).join('') + '</ul>' +
      '<p class="saviez">' + pioche(SAVIEZ) + '</p><p class="appui"><span><kbd>A</kbd> ou <kbd>Entrée</kbd> pour continuer</span><span><kbd>R</kbd> pour rejouer</span></p></div>';
  }
};
