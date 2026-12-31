/* =======================================================================
   STAGIAIRES — équipiers automatiques
   Ils complètent une équipe trop petite, animent la salle d'attente, et
   servent à vérifier que chaque cuisine est jouable et bien dosée.
   Ils passent par les mêmes entrées qu'un joueur : stick, A et B.
   ======================================================================= */
const Tableau = { t: 0, appareils: [], manque: [], flacons: [] };

/* Vue d'ensemble de la cuisine, partagée par tous les stagiaires */
function analyser() {
  const N = Jeu.N, app = [];
  Jeu.stations.forEach(s => {
    if (s.t === 'rechaud' && s.objet && s.objet.k === 'cuve') {
      const c = s.objet;
      app.push({ id: c.id, s: s, o: c, forme: c.forme, contenu: c.contenu, pret: cuvePrete(c), mort: c.brulee, but: null, reste: Math.max(0, besoinCuisson(c) - c.cuisson), hs: s.feu > 0 });
    } else if (s.t === 'gelulier' || s.t === 'moule') app.push({ id: 'g' + s.gx + '_' + s.gz, s: s, forme: s.forme, contenu: s.contenu, pret: s.pret, mort: false, but: null, reste: s.t === 'moule' && !s.pret ? (1 - s.prog) * REGLAGES.prise : 0, hs: s.feu > 0 });
  });
  const inclus = (petit, grand) => { const g = grand.slice(); return petit.every(p => { const i = g.indexOf(p); if (i < 0) return false; g.splice(i, 1); return true; }); };

  // Flacons déjà remplis, où qu'ils soient
  const pleins = [];
  const voir = (o, ou) => { if (o && o.k === 'flacon' && o.forme) pleins.push({ o: o, r: recetteDe(o.forme, o.contenu), ou: ou, cmd: null }); };
  Jeu.joueurs.forEach(j => voir(j.objet, j)); Jeu.stations.forEach(s => voir(s.objet, s)); Jeu.sol.forEach(e => voir(e.o, e));

  Jeu.commandes.filter(c => c.revelee).forEach(c => {
    const f = pleins.find(p => p.r === c.r && !p.cmd);
    if (f) { f.cmd = c; return; }
    const R = RECETTES[c.r], ok = app.filter(a => a.forme === R.forme && !a.but && !a.mort);
    // Un mélange déjà prêt ne sert que s'il est exactement celui demandé
    const a = ok.find(a => a.contenu.length && (a.pret ? recetteDe(a.forme, a.contenu) === c.r : inclus(a.contenu, R.ing))) || ok.find(a => !a.contenu.length);
    if (a) { a.but = c.r; a.cmd = c; }
    else { const b = ok.find(a => a.pret && !a.but); if (b) b.bloque = true; }
  });
  app.forEach(a => {
    if (a.but || a.mort || !a.contenu.length) return;
    const r = N.recettes.find(r => RECETTES[r].forme === a.forme && inclus(a.contenu, RECETTES[r].ing));
    if (!r) a.mort = true;
  });

  // Ce qui manque à chaque appareil, une fois déduit ce qui est déjà en route
  app.forEach(a => {
    a.manque = [];
    if (!a.but || a.pret) return;
    const m = RECETTES[a.but].ing.slice();
    a.contenu.forEach(p => { const i = m.indexOf(p); if (i >= 0) m.splice(i, 1); });
    a.manque = m; a.complet = !m.length;
  });
  const ing = [];
  const voirIng = (o, ou, rang) => { if (o && (o.k === 'plante' || o.k === 'poudre')) ing.push({ o: o, ou: ou, rang: rang }); };
  Jeu.joueurs.forEach(j => voirIng(j.objet, j, 0));
  Jeu.stations.forEach(s => voirIng(s.objet, s, s.t === 'mortier' ? 1 : 2));
  Jeu.sol.forEach(e => voirIng(e.o, e, 3));
  ing.sort((a, b) => a.rang - b.rang);
  ing.forEach(i => {
    // Une tisane veut la plante entière ; pour le reste, une plante brute passera d'abord au mortier
    const prend = (a) => { if (a && a.forme === 'tisane' && (i.o.k !== 'plante' || i.ou.t === 'mortier')) return false; const k = a && !a.hs ? a.manque.indexOf(i.o.p) : -1; if (k < 0) return false; a.manque.splice(k, 1); i.o.dest = a.id; return true; };
    if (prend(app.find(a => a.id === i.o.dest))) return;
    i.o.dest = null;
    app.some(prend);
  });
  Tableau.appareils = app; Tableau.pleins = pleins; Tableau.ingredients = ing;
  Tableau.manque = [];
  app.forEach(a => a.manque.forEach(p => Tableau.manque.push({ a: a, p: p })));
}

/* Distances depuis une case, en marchant */
function distances(x, z, moi) {
  const gens = [];
  if (moi) Jeu.joueurs.forEach(k => { if (k !== moi && k.chute <= 0) gens.push(Math.floor(k.z) * Jeu.L + Math.floor(k.x)); });
  const D = new Float32Array(Jeu.L * Jeu.H).fill(1e9), prec = new Int16Array(Jeu.L * Jeu.H).fill(-1);
  const dep = z * Jeu.L + x; D[dep] = 0;
  const file = [dep];
  while (file.length) {
    let m = 0; for (let i = 1; i < file.length; i++) if (D[file[i]] < D[file[m]]) m = i;
    const k = file.splice(m, 1)[0], cx = k % Jeu.L, cz = (k / Jeu.L) | 0;
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = cx + d[0], b = cz + d[1];
      if (a < 0 || b < 0 || a >= Jeu.L || b >= Jeu.H || estMur(a, b)) continue;
      const c = caseA(a, b);
      if (c === '~' || Jeu.cartons.some(q => Math.floor(q.x) === a && Math.floor(q.z) === b)) continue;
      const v = VENTS[c];
      let cout = 1;
      if (v) cout = 1 - (v[0] * d[0] + v[1] * d[1]) * 0.45;
      if (estPorte(c)) { const p = Jeu.ponts[c]; if (!p.ouvert) cout += p.reste * 3; else if (p.reste < 1.5) cout += 20; }
      const n = b * Jeu.L + a;
      if (gens.includes(n)) cout += 3.5;            // on contourne ses collègues
      const nd = D[k] + cout;
      if (nd < D[n] - 1e-4) { if (D[n] > 1e8) file.push(n); D[n] = nd; prec[n] = k; }
    }
  }
  return { D: D, prec: prec };
}
function acces(s, champ) {
  let m = -1, d = 1e9;
  for (const c of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const x = s.gx + c[0], z = s.gz + c[1];
    if (x < 0 || z < 0 || x >= Jeu.L || z >= Jeu.H || estMur(x, z)) continue;
    const t = caseA(x, z); if (estPorte(t)) continue;
    const k = z * Jeu.L + x; if (champ.D[k] < d) { d = champ.D[k]; m = k; }
  }
  return { k: m, d: d };
}

class Stagiaire {
  constructor(j) {
    this.j = j; j.bot = this;
    this.allure = 0.93;      // vitesse relative à celle d'un joueur
    this.adresse = 0.9;      // rapidité au travail
    this.reaction = 0.16;    // hésitation entre deux gestes, en secondes
    this.but = null; this.pause = 0; this.age = 0; this.ecart = 0; this.refl = 0;
  }

  /* Choix de la prochaine tâche : { s, act, cle } */
  choisir() {
    const j = this.j, o = j.objet, T = Tableau;
    const gx = borne(Math.floor(j.x), 0, Jeu.L - 1), gz = borne(Math.floor(j.z), 0, Jeu.H - 1);
    const champ = distances(gx, gz, j);
    const pris = new Set();
    Jeu.joueurs.forEach(k => { if (k !== j && k.bot && k.bot.but) pris.add(k.bot.but.cle); });
    const S = (t) => (Jeu.parType[t] || []).filter(s => s.feu <= 0);
    const pres = (liste) => { let m = null, d = 1e9; liste.forEach(s => { const a = acces(s, champ); if (a.k >= 0 && a.d < d) { d = a.d; m = s; } }); return m; };
    const va = (s, act, cle) => s ? { s: s, act: act, cle: cle || (act + s.gx + '_' + s.gz) } : null;
    const depot = () => pres(S('plan').filter(s => !s.objet && !pris.has('A' + s.gx + '_' + s.gz) && !(stationA(s.gx - 1, s.gz) || {}).dir && !(stationA(s.gx + 1, s.gz) || {}).dir));
    const feux = Jeu.stations.filter(s => s.feu > 0);

    if (o) {
      switch (o.k) {
        case 'extincteur':
          if (feux.length) return va(pres(feux), 'feu');
          return va(!o.origine.objet ? o.origine : depot(), 'A');
        case 'cuve': {
          if (o.brulee || o.contenu.length) return va(pres(S('poubelle')), 'A');
          return va(!o.origine.objet && o.origine.feu <= 0 ? o.origine : pres(S('rechaud').filter(s => !s.objet)) || depot(), 'A');
        }
        case 'flacon': {
          if (o.forme) {
            const f = T.pleins.find(p => p.o === o);
            if (f && f.cmd) return va(pres(S('comptoir')), 'A', 'livrer' + o.id);
            if (!recetteDe(o.forme, o.contenu)) return va(pres(S('poubelle')), 'A');
            return va(depot(), 'A') || va(pres(S('poubelle')), 'A');
          }
          const a = T.appareils.filter(a => !a.hs && a.contenu.length && !pris.has('remplir' + a.id) &&
            ((a.pret && (a.but || a.bloque)) || (a.but && a.complet && a.reste < 5 && a.forme !== 'gelules'))).sort((p, q) => p.reste - q.reste)[0];
          if (a) return a.pret ? va(a.s, 'A', 'remplir' + a.id) : va(a.s, 'rien', 'remplir' + a.id);
          return va(pres(S(Jeu.N.lavage ? 'evier' : 'flacons')) || depot(), 'A', 'ranger' + o.id);
        }
        case 'plante': case 'poudre': {
          const a = T.appareils.find(a => a.id === o.dest && !a.hs);
          if (a && accepte(a.forme, o)) return va(a.s, 'A', 'verser' + o.id);
          const infuse = !a && Jeu.N.recettes.every(r => RECETTES[r].forme === 'tisane' || !RECETTES[r].ing.includes(o.p));
          if (versable(o) || infuse) {
            return va(depot(), 'A') || va(pres(S('poubelle')), 'A');
          }
          return va(pres(S('mortier').filter(s => !s.objet && !pris.has('moudre' + s.gx + '_' + s.gz))), 'A') || va(pres(S('mortier')), 'rien') || va(depot(), 'A');
        }
        case 'sales': return va(pres(S('evier')), 'A');
        case 'ordonnance': return va(pres(S('tableau')), 'A');
      }
      return null;
    }

    const opt = [];
    const aj = (poids, s, act, cle) => {
      if (!s) return;
      const t = va(s, act, cle);
      if (pris.has(t.cle)) return;
      const a = s.o ? { d: Math.hypot(s.x - j.x, s.z - j.z) * 1.3 } : acces(s, champ);
      if (a.k < 0 || a.d > 1e8) return;
      t.v = poids - a.d * 1.1; opt.push(t);
    };
    const ouPrendre = (i, poids, cle) => {    // un objet posé sur un meuble ou au sol
      if (i.ou.t) { if (i.ou.feu <= 0) aj(poids, i.ou, 'A', cle); }
      else if (i.ou.o) aj(poids, i.ou, 'sol', cle);
    };

    // Urgences
    if (feux.length) {
      const ex = Jeu.stations.find(s => s.objet && s.objet.k === 'extincteur' && s.feu <= 0);
      if (ex) aj(200, ex, 'A', 'extincteur');
      const exs = Jeu.sol.find(e => e.o.k === 'extincteur');
      if (exs) aj(200, exs, 'sol', 'extincteur');
    }
    S('rechaud').forEach(s => { if (s.panne > 0 && s.objet) aj(75, s, 'B', 'reparer' + s.gx + '_' + s.gz); });
    T.appareils.forEach(a => {
      if (a.hs || !a.mort) return;
      if (a.o) aj(82, a.s, 'A', 'vider' + a.id); else if (!a.pret) aj(82, a.s, 'A', 'vider' + a.id);
    });
    Jeu.stations.forEach(s => { if (s.t !== 'rechaud' && s.objet && s.objet.k === 'cuve') aj(50, s, 'A', 'cuve' + s.objet.id); });
    Jeu.sol.forEach(e => { if (e.o.k === 'cuve') aj(60, e, 'sol', 'cuve' + e.o.id); if (e.o.k === 'extincteur' && !feux.length) aj(20, e, 'sol', 'cuve' + e.o.id); });

    // Livrer, remplir
    T.pleins.forEach(p => { if (p.cmd) ouPrendre(p, 88, 'livrer' + p.o.id); });
    let vides = 0; Jeu.joueurs.forEach(k => { if (k.objet && k.objet.k === 'flacon' && !k.objet.forme) vides++; });
    const aRemplir = T.appareils.filter(a => !a.hs && ((a.pret && (a.but || a.bloque)) || (a.but && a.complet && a.forme !== 'gelules' && a.reste < 3.5)));
    const source = pres(S(Jeu.N.lavage ? 'evier' : 'flacons').filter(s => s.n > 0)) || Jeu.stations.find(s => s.objet && s.objet.k === 'flacon' && !s.objet.forme && s.feu <= 0);
    for (let i = vides; i < aRemplir.length; i++) aj(80 + (aRemplir[i].pret ? 6 : 0), source, 'A', 'flacon' + i);

    // Ordonnances
    S('guichet').forEach(s => { if (s.pile.length) aj(76, s, 'A', 'ordo'); });
    Jeu.stations.forEach(s => { if (s.objet && s.objet.k === 'ordonnance') aj(76, s, 'A', 'ordo' + s.objet.id); });
    Jeu.sol.forEach(e => { if (e.o.k === 'ordonnance') aj(76, e, 'sol', 'ordo' + e.o.id); });

    // Préparer
    S('mortier').forEach(s => {
      if (!s.objet) return;
      if (s.objet.k === 'plante') aj(62, s, 'B');
      else if (s.objet.dest) aj(66, s, 'A', 'verser' + s.objet.id);
      else aj(38, s, 'A', 'verser' + s.objet.id);
    });
    T.appareils.forEach(a => { if (!a.hs && a.forme === 'gelules' && !a.pret && a.but && a.complet) aj(70, a.s, 'B'); });
    const mortiers = S('mortier').filter(s => !s.objet).length - Array.from(Jeu.joueurs.values()).filter(k => k.objet && k.objet.k === 'plante' && !PLANTES[k.objet.p].brut).length;
    const direct = (i) => { const a = T.appareils.find(a => a.id === i.o.dest); return a && accepte(a.forme, i.o); };
    T.ingredients.forEach(i => { if (i.rang >= 2 && i.o.dest && (mortiers > 0 || direct(i))) ouPrendre(i, 58, 'ing' + i.o.id); });
    let rang = 0;
    T.manque.forEach(m => {
      if (!PLANTES[m.p].brut && m.a.forme !== 'tisane' && mortiers <= 0) return;
      const b = pres(S('bac').filter(s => s.p === m.p && !s.objet));
      aj(54 - rang * 1.5, b, 'A', 'bac' + m.a.id + m.p + rang); rang++;
    });

    // Vaisselle
    let propres = 0; S('evier').concat(S('flacons')).forEach(s => { propres += s.n; });
    const pressant = propres <= 1 ? 26 : 0;
    S('evier').forEach(s => { if (s.sales > 0) aj(46 + pressant, s, 'B'); });
    S('retour').forEach(s => { if (s.n > 0) aj(43 + pressant + s.n * 2, s, 'A'); });

    // Ranger un carton quand il ne reste rien de pressé
    Jeu.cartons.forEach((c, i) => { const d = Math.hypot(c.x - j.x, c.z - j.z); opt.push({ pos: c, act: 'carton', cle: 'carton' + i, v: 36 - d }); });

    opt.sort((a, b) => b.v - a.v);
    return opt.find(t => !pris.has(t.cle)) || null;
  }

  agir(dt) {
    const j = this.j;
    j.ax = j.az = 0; j.b = 0;
    if (j.chute > 0) { this.but = null; return; }
    if (this.pause > 0) { this.pause -= dt; return; }
    if (this.ecart > 0) { this.ecart -= dt; j.ax = this.ex; j.az = this.ez; return; }

    if (j.travail) { this.but = this.but || { s: j.travail, act: 'B', cle: 'B' + j.travail.gx + '_' + j.travail.gz }; this.age = 0; j.appuisB = 0; const t = j.travail, m = Math.hypot(t.x - j.x, t.z - j.z); j.ax = (t.x - j.x) / m * 0.25; j.az = (t.z - j.z) / m * 0.25; return; }

    this.refl -= dt;
    if (this.refl <= 0 || !this.but) {
      this.refl = 0.2;
      const n = this.choisir();
      const memeCle = n && this.but && n.cle === this.but.cle;
      // On garde la tâche en cours sauf si une autre est nettement plus utile
      if (!memeCle) {
        const garder = this.but && n && this.valide(this.but) && (n.v !== undefined && this.but.v !== undefined && n.v < this.but.v + 12);
        if (!garder) { this.but = n; this.age = 0; }
      } else { this.but.act = n.act; this.but.s = n.s; }
    }
    if (!this.but) { this.freiner(); return; }
    this.age += dt;
    if (this.age > 9) { this.but = null; this.age = 0; this.ecart = 0.45; const a = Math.random() * 6.28; this.ex = Math.cos(a); this.ez = Math.sin(a); return; }

    const t = this.but;
    if (t.act === 'sol' || t.act === 'carton') {
      const p = t.act === 'sol' ? t.s : t.pos, d = Math.hypot(p.x - j.x, p.z - j.z);
      if (t.act === 'sol' && Jeu.sol.indexOf(p) < 0 || t.act === 'carton' && Jeu.cartons.indexOf(p) < 0) { this.but = null; return; }
      if (d < (t.act === 'sol' ? 0.75 : 1.15)) {
        j.ax = (p.x - j.x) / d * 0.3; j.az = (p.z - j.z) / d * 0.3;
        if ((j.dirX * (p.x - j.x) + j.dirZ * (p.z - j.z)) / d > 0.8) { j.appuisA = 1; this.fait(); }
      } else this.versCase(Math.floor(p.x), Math.floor(p.z), t.act === 'carton');
      return;
    }
    const s = t.s, gx = Math.floor(j.x), gz = Math.floor(j.z);
    if (t.act === 'feu') {
      if (s.feu <= 0) { this.but = null; return; }
      const ex = s.x - j.x, ez = s.z - j.z, d = Math.hypot(ex, ez);
      if (d < 1.9) { j.ax = ex / d * 0.3; j.az = ez / d * 0.3; j.b = 1; this.age = 0; return; }
    }
    if (Math.abs(gx - s.gx) + Math.abs(gz - s.gz) === 1) {
      // Devant le meuble : on se recale au milieu de la case et on lui fait face
      const fx = s.gx - gx, fz = s.gz - gz, lat = fx ? gz + 0.5 - j.z : gx + 0.5 - j.x, vl = fx ? j.vz : j.vx;
      const l = Math.abs(lat) < 0.28 && !Jeu.N.glace ? 0 : borne(lat * 3 - (Jeu.N.glace ? vl * 0.9 : 0), -0.8, 0.8);
      j.ax = fx ? fx * 0.4 : l; j.az = fx ? l : fz * 0.4;
      if (j.cible === s && Math.abs(lat) < 0.38) {
        if (t.act === 'rien') { j.ax *= 0.3; j.az *= 0.3; this.age = Math.min(this.age, 5); return; }
        if (t.act === 'A') { if (j.action) { j.appuisA = 1; this.fait(); } else { this.but = null; this.pause = 0.1; } }
        else if (t.act === 'B') { if (travailPossible(s)) j.appuisB = 1; else { this.but = null; } }
      }
      return;
    }
    this.versMeuble(s);
  }
  valide(t) {
    if (t.act === 'rien') return false;
    if (t.act === 'sol') return Jeu.sol.indexOf(t.s) >= 0;
    if (t.act === 'carton') return Jeu.cartons.indexOf(t.pos) >= 0;
    if (t.act === 'B') return !!travailPossible(t.s);
    return t.act === 'A' && !!interaction(this.j, t.s);
  }
  fait() { this.but = null; this.age = 0; this.pause = this.reaction * hasard(0.7, 1.5); }
  freiner(f) { if (Jeu.N.glace) { this.j.ax = borne(-this.j.vx * 0.5, -(f || 1), f || 1); this.j.az = borne(-this.j.vz * 0.5, -(f || 1), f || 1); } }

  versMeuble(s) {
    const j = this.j, champ = distances(borne(Math.floor(j.x), 0, Jeu.L - 1), borne(Math.floor(j.z), 0, Jeu.H - 1), j);
    const a = acces(s, champ);
    if (a.k < 0 || a.d > 1e8) { this.but = null; this.pause = 0.3; return; }
    this.suivre(a.k, champ);
  }
  versCase(x, z, voisin) {
    const j = this.j, champ = distances(borne(Math.floor(j.x), 0, Jeu.L - 1), borne(Math.floor(j.z), 0, Jeu.H - 1), j);
    let k = z * Jeu.L + x;
    if (voisin) k = acces({ gx: x, gz: z }, champ).k;
    if (k < 0 || champ.D[k] > 1e8) { this.but = null; this.pause = 0.3; return; }
    this.suivre(k, champ);
  }
  suivre(k, champ) {
    const jj = this.j;
    // Face à face dans un passage : au bout d'une demi-seconde sans avancer, on s'écarte
    if (Math.hypot(jj.x - (this.px || 0), jj.z - (this.pz || 0)) > 0.25) { this.px = jj.x; this.pz = jj.z; this.fige = 0; } else this.fige = (this.fige || 0) + 1 / 60;
    if (this.fige > 0.5 + (jj.place % 4) * 0.12) {
      this.fige = 0; this.ecart = hasard(0.2, 0.45);
      const l = Math.hypot(jj.ax0 || 0, jj.az0 || 0) || 1, sens = Math.random() < 0.7 ? 1 : -1;
      this.ex = -(jj.az0 || 1) / l * sens; this.ez = (jj.ax0 || 0) / l * sens; return;
    }
    const j = this.j, ici = Math.floor(j.z) * Jeu.L + Math.floor(j.x);
    let p = k, avant = -1;
    while (p !== ici && champ.prec[p] >= 0) { avant = p; p = champ.prec[p]; }
    const c = avant >= 0 ? avant : k, cx = c % Jeu.L, cz = (c / Jeu.L) | 0;
    let tx = cx + 0.5, tz = cz + 0.5;
    const t = caseA(cx, cz);
    if (estPorte(t) && (!Jeu.ponts[t].ouvert || Jeu.ponts[t].reste < 0.9) && !'1234'.includes(caseA(Math.floor(j.x), Math.floor(j.z)))) {
      tx = Math.floor(j.x) + 0.5; tz = Math.floor(j.z) + 0.5; this.age = Math.min(this.age, 4);
    }
    j.ax0 = tx - j.x; j.az0 = tz - j.z;
    // Rester au milieu du couloir avant de changer de direction
    const dx = tx - j.x, dz = tz - j.z;
    if (Jeu.N.glace) {
      const vx = borne(dx * 3.2, -3.6, 3.6), vz = borne(dz * 3.2, -3.6, 3.6);
      j.ax = borne((vx - j.vx) * 0.6, -1, 1); j.az = borne((vz - j.vz) * 0.6, -1, 1);
    } else { j.ax = borne(dx * 5, -1, 1); j.az = borne(dz * 5, -1, 1); }
  }
}

function majStagiaires(dt) {
  const bots = Array.from(Jeu.joueurs.values()).filter(j => j.bot);
  if (!bots.length) return;
  Tableau.t -= dt;
  if (Tableau.t <= 0) { Tableau.t = 0.08; analyser(); }
  bots.forEach(j => j.bot.agir(dt));
}
