/* =======================================================================
   SIMULATION — règles du jeu, sans aucun dessin.
   Les fonctions Fx.* (effets) et Son.* (audio) ne font que raconter ce qui
   se passe ; on peut les vider sans casser la partie.
   ======================================================================= */
const params = new URLSearchParams(location.search);
const borne = (v, a, b) => v < a ? a : (v > b ? b : v);
const hasard = (a, b) => a + Math.random() * (b - a);
const pioche = (t) => t[Math.floor(Math.random() * t.length)];

const Jeu = {
  phase: 'lobby',          // lobby | carte | intro | decompte | jeu | fin | bilan
  pause: false,
  indice: 0,               // niveau courant
  N: NIVEAUX[0],
  L: 0, H: 0,              // dimensions de la cuisine, en cases
  cases: [],               // caractères du plan
  stations: [],            // meubles
  joueurs: new Map(),      // id -> joueur
  parJeton: new Map(),     // jeton de session -> joueur (reconnexion)
  sol: [],                 // objets par terre
  vol: [],                 // objets lancés
  cartons: [],             // livraisons qui gênent le passage
  commandes: [],
  retours: [],             // flacons partis chez les patients : secondes avant retour
  temps: 0, ecoule: 0,
  score: 0, serie: 0,
  bilan: null,
  prochaineCommande: 0, prochainEvenement: 0, rush: 0, feuTic: 0,
  ponts: { 1: { ouvert: true, reste: 99, h: 0 }, 2: { ouvert: true, reste: 99, h: 0 },      // passerelles
    3: { ouvert: true, reste: 99, h: 0 }, 4: { ouvert: true, reste: 99, h: 0 } },           // rayonnages
  glisse: 0,               // position des rayonnages : 0 = devant les 4, 1 = devant les 3
  vent: { f: 0, sens: 1, tic: 0, alerte: false },
  souris: null,
  numero: 0
};

const TYPES = {
  '=': 'plan', c: 'bac', e: 'bac', r: 'bac', l: 'bac', u: 'bac', w: 'bac',
  m: 'bac', t: 'bac', n: 'bac', b: 'bac', I: 'rechaud', Q: 'moule', U: 'tube', Z: 'distributeur', Y: 'trappe',
  M: 'mortier', R: 'rechaud', P: 'rechaud', G: 'gelulier', F: 'flacons', S: 'evier',
  D: 'retour', K: 'comptoir', O: 'guichet', T: 'tableau', X: 'poubelle', E: 'plan',
  '}': 'tapis', '{': 'tapis'
};
const BACS = { c: 'camomille', e: 'eucalyptus', r: 'reglisse', l: 'lavande', u: 'souci', w: 'cire', m: 'menthe', t: 'tilleul', n: 'marron', b: 'cacao' };
const CUVES = { R: 'sirop', P: 'pommade', I: 'tisane' };
const VENTS = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], v: [0, 1] };

const caseA = (gx, gz) => (gz < 0 || gx < 0 || gz >= Jeu.H || gx >= Jeu.L) ? '#' : Jeu.cases[gz][gx];
const estSol = (c) => c === '.' || c === '>' || c === '<' || c === '^' || c === 'v';
const estPorte = (c) => c === '1' || c === '2' || c === '3' || c === '4';      // cases ouvertes par moments
const estMur = (gx, gz) => { const c = caseA(gx, gz); return !(estSol(c) || c === '~' || estPorte(c)); };
const estSolide = (gx, gz) => { const c = caseA(gx, gz); return (c === '3' || c === '4') ? !Jeu.ponts[c].ouvert : estMur(gx, gz); };
const estEau = (gx, gz) => { const c = caseA(gx, gz); return c === '~' || ((c === '1' || c === '2') && !Jeu.ponts[c].ouvert); };
const stationA = (gx, gz) => (gz < 0 || gx < 0 || gz >= Jeu.H || gx >= Jeu.L) ? null : Jeu.grille[gz * Jeu.L + gx];

/* ------------------------------ Objets ------------------------------
   { k:'plante', p }                       brute (la cire s'utilise ainsi)
   { k:'poudre', p }                       broyée
   { k:'cuve', forme, contenu, cuisson }   ballon ou casserole, se transporte
   { k:'flacon', forme, contenu }          propre s'il est vide
   { k:'sales', n }                        pile de flacons sales
   { k:'extincteur' }   { k:'ordonnance', cmd }
--------------------------------------------------------------------- */
function creer(o) { o.id = ++Jeu.numero; Fx.objetCree(o); return o; }
function detruire(o) { if (o) Fx.objetDetruit(o); }

const besoinCuisson = (c) => c.contenu.length * REGLAGES.cuissonParDose;
const cle = (forme, ing) => forme + ':' + ing.slice().sort().join('+');
const PAR_CLE = {};
Object.keys(RECETTES).forEach(id => { PAR_CLE[cle(RECETTES[id].forme, RECETTES[id].ing)] = id; });
const recetteDe = (forme, contenu) => { const r = PAR_CLE[cle(forme, contenu)]; return r && Jeu.N.recettes.includes(r) ? r : null; };
/* Prête = cuite ET complète : un mélange incomplet ne se met pas en flacon */
const cuvePrete = (c) => c.contenu.length > 0 && c.cuisson >= besoinCuisson(c) && !c.brulee && !!recetteDe(c.forme, c.contenu);
const nomMelange = (forme, contenu) => { const r = recetteDe(forme, contenu); return r ? RECETTES[r].n : FORMES[forme].inc; };
const minus = (t) => t[0].toLowerCase() + t.slice(1);

function nomObjet(o) {
  if (!o) return '';
  switch (o.k) {
    case 'plante': return PLANTES[o.p].n;
    case 'poudre': return PLANTES[o.p].n + (PLANTES[o.p].m ? ' broyé' : ' broyée');
    case 'cuve': return (o.forme === 'sirop' ? 'Ballon' : o.forme === 'tisane' ? 'Théière' : 'Casserole') +
      (o.brulee ? (o.forme === 'sirop' ? ' brûlé' : o.forme === 'tisane' ? ' trop infusée' : ' brûlée') : o.contenu.length ? '' : ' vide');
    case 'flacon': return o.forme ? nomMelange(o.forme, o.contenu) : 'Flacon vide';
    case 'sales': return o.n > 1 ? o.n + ' flacons sales' : 'Flacon sale';
    case 'extincteur': return 'Extincteur';
    case 'ordonnance': return 'Ordonnance';
  }
  return '';
}

/* ------------------------- Chargement d'un niveau ------------------------- */
function verifierPlan(N) {
  const l = N.plan[0].length, err = [];
  N.plan.forEach((r, z) => {
    if (r.length !== l) err.push('ligne ' + z + ' : ' + r.length + ' cases au lieu de ' + l);
    for (const c of r) if (!TYPES[c] && !'#.A~1234><^v'.includes(c)) err.push('symbole inconnu « ' + c + ' » ligne ' + z);
  });
  if (!err.length) N.plan.forEach((r, z) => { for (let x = 0; x < l; x++) {
    const sol = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(d => '.><^v1234'.includes((N.plan[z + d[1]] || '')[x + d[0]] || '#'));
    if (TYPES[r[x]] && !'=}{ZY'.includes(r[x]) && !sol) err.push('« ' + r[x] + ' » ligne ' + z + ', colonne ' + x + ' : aucun sol à côté, personne ne peut l’atteindre');
  } });
  const nb = (c) => N.plan.join('').split(c).length - 1;
  if (nb('U') && nb('U') !== 2) err.push('il faut exactement deux pneumatiques U');
  if (nb('3') !== nb('4')) err.push('il faut autant de 3 que de 4');
  if (err.length) console.error('Plan « ' + N.nom + ' » :\n' + err.join('\n'));
  return err;
}

function charger(indice) {
  viderCuisine();
  const N = NIVEAUX[indice];
  verifierPlan(N);
  Jeu.indice = indice; Jeu.N = N;
  Jeu.cases = N.plan.slice();
  Jeu.L = N.plan[0].length; Jeu.H = N.plan.length;
  Jeu.stations = []; Jeu.grille = new Array(Jeu.L * Jeu.H).fill(null);

  for (let z = 0; z < Jeu.H; z++) for (let x = 0; x < Jeu.L; x++) {
    const c = caseA(x, z), t = TYPES[c];
    if (!t) continue;
    const s = { t: t, c: c, gx: x, gz: z, x: x + 0.5, z: z + 0.5, objet: null, prog: 0, feu: 0, mains: 0, panne: 0, mousse: 0 };
    // Côté d'accès : le meuble regarde la première case de sol voisine (le bas d'abord)
    const cotes = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(d => !estSolide(x + d[0], z + d[1]) && x + d[0] >= 0 && x + d[0] < Jeu.L && z + d[1] >= 0 && z + d[1] < Jeu.H);
    s.face = cotes[0] || [0, 1];
    if (t === 'bac') s.p = BACS[c];
    if (t === 'tapis') { s.dir = c === '}' ? 1 : -1; s.av = 0.5; }
    if (t === 'gelulier' || t === 'moule') { s.forme = t === 'moule' ? 'suppos' : 'gelules'; s.contenu = []; s.pret = false; }
    if (t === 'tube') s.arrive = null;
    if (t === 'distributeur') { s.tic = 0; s.sac = []; }
    if (t === 'flacons') s.n = N.flacons;
    if (t === 'evier') { s.n = N.lavage ? N.flacons : 0; s.sales = 0; }
    if (t === 'retour') s.n = 0;
    if (t === 'guichet') s.pile = [];
    Jeu.stations.push(s);
    Jeu.grille[z * Jeu.L + x] = s;
  }
  Jeu.stations.forEach(s => {
    if (s.t === 'rechaud') s.objet = creer({ k: 'cuve', forme: CUVES[s.c], contenu: [], cuisson: 0, brulee: false, origine: s });
    if (s.c === 'E') s.objet = creer({ k: 'extincteur', origine: s });
  });
  Jeu.parType = {};
  Jeu.stations.forEach(s => { (Jeu.parType[s.t] = Jeu.parType[s.t] || []).push(s); });
  const U = Jeu.parType.tube; if (U && U.length === 2) { U[0].lien = U[1]; U[1].lien = U[0]; }
  // Le rail du self commence garni
  (Jeu.parType.distributeur || []).forEach(z => { for (let x = z.gx + 1, k = 0; ; x++, k++) { const v = stationA(x, z.gz); if (!v || v.t !== 'tapis') break; if (k % 2) v.objet = creer({ k: 'plante', p: tirer(z) }); } });

  // Points de départ : quatre cases de sol bien réparties
  const libres = [];
  for (let z = 1; z < Jeu.H - 1; z++) for (let x = 1; x < Jeu.L - 1; x++) if (caseA(x, z) === '.') libres.push([x + 0.5, z + 0.5]);
  const vises = [[0.3, 0.55], [0.7, 0.55], [0.22, 0.8], [0.8, 0.8]];
  Jeu.departs = vises.map(v => libres.slice().sort((a, b) =>
    Math.hypot(a[0] - v[0] * Jeu.L, a[1] - v[1] * Jeu.H) - Math.hypot(b[0] - v[0] * Jeu.L, b[1] - v[1] * Jeu.H))[0]);

  Object.assign(Jeu, {
    temps: N.duree, ecoule: 0, score: 0, serie: 0, rush: 0, feuTic: 0,
    prochaineCommande: 1.2, prochainEvenement: 48, retours: []
  });
  Jeu.bilan = { servis: 0, perdus: 0, ventes: 0, pourboires: 0, penalites: 0, serieMax: 0, feux: 0, casses: 0, voles: 0 };
  Jeu.vent = { f: 0, sens: 1, tic: N.soufflerie ? N.soufflerie.tous * 0.7 : 0, alerte: false };
  Jeu.souris = N.souris ? { trou: { x: N.souris[0] + 0.5, z: N.souris[1] + 0.5 }, x: 0, z: 0, etat: 'dort', tic: hasard(9, 13), objet: null, proie: null, chemin: [], t: 0, dx: 0, dz: 1 } : null;
  majPonts(0);
  Fx.niveauCharge();
  Jeu.joueurs.forEach(replacer);
}

function viderCuisine() {
  Jeu.stations.forEach(s => { detruire(s.objet); s.objet = null; if (s.arrive) { detruire(s.arrive.o); s.arrive = null; } });
  if (Jeu.souris) { detruire(Jeu.souris.objet); Jeu.souris = null; }
  Jeu.sol.forEach(e => detruire(e.o)); Jeu.vol.forEach(e => detruire(e.o));
  Jeu.cartons.forEach(c => Fx.cartonRetire(c, true));
  Jeu.commandes.slice().forEach(c => Fx.commandeRetiree(c, 'efface'));
  Jeu.joueurs.forEach(j => { detruire(j.objet); j.objet = null; });
  Jeu.sol = []; Jeu.vol = []; Jeu.cartons = []; Jeu.commandes = []; Jeu.stations = [];
}

/* ------------------------------ Joueurs ------------------------------ */
function creerJoueur(id, nom, place, photo) {
  const j = {
    id: id, nom: nom, place: place, couleur: COULEURS_J[place], photo: photo || null,
    x: 1.5, z: 1.5, vx: 0, vz: 0, dirX: 0, dirZ: 1,
    ax: 0, az: 0, b: 0,             // entrées continues : direction, bouton B tenu
    appuisA: 0, appuisB: 0, relB: 0, appuisE: 0,   // appuis en attente de traitement
    objet: null, cible: null, action: null, travail: null, vise: 0,
    elan: 0, repos: 0, chute: 0, marche: 0, sonde: 0,
    deconnecte: false, jeton: null, bot: null,
    dernierPorte: null, dernierLib: null
  };
  j.stats = statsVides();
  replacer(j);
  Fx.joueurCree(j);
  return j;
}
const statsVides = () => ({ servis: 0, broyes: 0, lances: 0, recus: 0, feux: 0, laves: 0, plongeons: 0, elans: 0, prepares: 0, souris: 0, envois: 0 });
function replacer(j) {
  const d = Jeu.departs ? Jeu.departs[j.place % 4] : [1.5, 1.5];
  j.x = d[0]; j.z = d[1]; j.vx = j.vz = 0; j.dirX = 0; j.dirZ = 1;
  j.chute = 0; j.travail = null; j.vise = 0; j.elan = 0; j.cible = null; j.action = null;
  j.appuisA = j.appuisB = j.relB = j.appuisE = 0;
}
function saisir(j, o) { j.objet = o; }

/* ---------------------------- Interactions ----------------------------
   interaction(j, s) dit ce que ferait le bouton A devant le meuble s :
   { txt, faire }. Le même résultat sert au libellé du téléphone et à
   l'action : les deux ne peuvent pas se contredire.
----------------------------------------------------------------------- */
function interaction(j, s) {
  if (!s || s.feu > 0) return null;
  return j.objet ? poserSur(j, s, j.objet) : prendreSur(j, s);
}

function prendreSur(j, s) {
  const pris = (o) => { saisir(j, o); Son.prendre(); };
  switch (s.t) {
    case 'mortier':
      return s.objet ? { txt: 'Prendre', faire() { pris(s.objet); s.objet = null; s.prog = 0; } } : null;
    case 'gelulier': case 'moule':
      return (!s.pret && s.contenu.length) ? { txt: 'Reprendre', faire() { const p = s.contenu.pop(); pris(creer({ k: PLANTES[p].brut ? 'plante' : 'poudre', p: p })); s.prog = 0; } } : null;
    case 'flacons': case 'evier':
      return s.n > 0 ? { txt: 'Prendre un flacon', faire() { s.n--; pris(creer({ k: 'flacon', forme: null, contenu: [] })); } } : null;
    case 'retour':
      return s.n > 0 ? { txt: 'Prendre les sales', faire() { pris(creer({ k: 'sales', n: s.n })); s.n = 0; } } : null;
    case 'guichet':
      return s.pile.length ? { txt: 'Prendre l’ordonnance', faire() { pris(creer({ k: 'ordonnance', cmd: s.pile.shift() })); Son.papier(); } } : null;
    case 'bac':
      if (s.objet) break;
      return { txt: 'Prendre ' + minus(PLANTES[s.p].n), faire() { pris(creer({ k: 'plante', p: s.p })); Fx.bac(s); } };
    case 'comptoir': case 'tableau': case 'poubelle': case 'distributeur': case 'trappe': return null;
  }
  return s.objet ? { txt: 'Prendre', faire() { pris(s.objet); s.objet = null; } } : null;
}

const versable = (o) => o.k === 'poudre' || (o.k === 'plante' && PLANTES[o.p].brut);
/* Ce qu'une forme accepte : la tisane veut des plantes entières, les autres de la poudre ;
   cire et beurre de cacao fondent tels quels */
const accepte = (forme, o) => forme === 'tisane' ? o.k === 'plante' && !PLANTES[o.p].brut
  : o.k === 'poudre' || (o.k === 'plante' && !!PLANTES[o.p].brut && (forme === 'pommade' || forme === 'suppos'));
const cuveAccepte = (c, o) => accepte(c.forme, o) && !c.brulee && c.contenu.length < 3;

function verser(c, o) { c.contenu.push(o.p); detruire(o); Son.verser(); Fx.verse(c); }
function transvaser(c, f) {
  f.forme = c.forme; f.contenu = c.contenu.slice(); c.contenu = []; c.cuisson = 0;
  Son.verser(); Fx.verse(f);
}

/* Deux objets l'un contre l'autre : o en main, d sur le meuble */
function combiner(j, s, o, d) {
  if (d.k === 'cuve' && cuveAccepte(d, o)) return { txt: d.forme === 'tisane' ? 'Infuser' : 'Verser', faire() { saisir(j, null); verser(d, o); } };
  if (o.k === 'cuve' && cuveAccepte(o, d)) return { txt: 'Verser', faire() { s.objet = null; s.prog = 0; verser(o, d); } };
  if (d.k === 'cuve' && o.k === 'flacon' && !o.forme && cuvePrete(d)) return { txt: 'Remplir', faire() { transvaser(d, o); j.stats.prepares++; } };
  if (o.k === 'cuve' && d.k === 'flacon' && !d.forme && cuvePrete(o)) return { txt: 'Remplir', faire() { transvaser(o, d); j.stats.prepares++; } };
  return null;
}

function poserSur(j, s, o) {
  const pose = (txt) => ({ txt: txt || 'Poser', faire() { saisir(j, null); s.objet = o; s.prog = 0; if (s.t === 'tapis') s.av = 0.5; Son.poser(); Fx.pose(s); } });
  switch (s.t) {
    case 'poubelle':
      if (o.k === 'extincteur' || o.k === 'sales') return null;
      if (o.k === 'cuve' || o.k === 'flacon') {
        if (!o.contenu.length) return null;
        return { txt: 'Vider', faire() { o.contenu = []; if (o.k === 'cuve') { o.cuisson = 0; o.brulee = false; } else o.forme = null; Son.jeter(); Fx.jete(s); } };
      }
      return { txt: 'Jeter', faire() { saisir(j, null); if (o.k === 'ordonnance') redonner(o.cmd); detruire(o); Son.jeter(); Fx.jete(s); } };
    case 'comptoir':
      if (o.k !== 'flacon' || !o.forme) return null;
      return { txt: 'Délivrer', faire() { delivrer(j, s, o); } };
    case 'evier':
      if (o.k === 'sales') return { txt: 'Mettre à l’évier', faire() { s.sales += o.n; saisir(j, null); detruire(o); Son.eau(); Fx.eau(s.x, s.z); } };
      if (o.k === 'flacon' && !o.forme) return { txt: 'Ranger', faire() { s.n++; saisir(j, null); detruire(o); Son.poser(); } };
      return null;
    case 'flacons':
      if (o.k === 'flacon' && !o.forme) return { txt: 'Ranger', faire() { s.n++; saisir(j, null); detruire(o); Son.poser(); } };
      return null;
    case 'retour': case 'guichet': case 'distributeur': case 'trappe': return null;
    case 'tube':
      if (o.k === 'cuve' || o.k === 'extincteur' || !s.lien || s.objet || s.lien.objet || s.lien.arrive) return null;
      return { txt: 'Expédier', faire() { saisir(j, null); s.lien.arrive = { o: o, t: REGLAGES.pneumatique, de: s }; j.stats.envois++; Son.tube(); Fx.pose(s); } };
    case 'tableau':
      if (o.k !== 'ordonnance') return null;
      return { txt: 'Épingler', faire() {
        saisir(j, null); detruire(o);
        if (Jeu.commandes.indexOf(o.cmd) >= 0) {
          o.cmd.revelee = true; Son.papier(); Fx.revelee(o.cmd);
          Fx.texte(s.x, s.z, RECETTES[o.cmd.r].n, '#1F5BD8');
        } else Son.refus();
      } };
    case 'mortier':
      if (s.objet) return combiner(j, s, o, s.objet);
      return o.k === 'plante' && !PLANTES[o.p].brut ? pose('Au mortier') : null;
    case 'gelulier': case 'moule':
      if (accepte(s.forme, o) && !s.pret && s.contenu.length < 3) return { txt: 'Verser', faire() { s.contenu.push(o.p); s.prog = 0; saisir(j, null); detruire(o); Son.verser(); } };
      if (o.k === 'flacon' && !o.forme && s.pret) return { txt: 'Remplir', faire() { o.forme = s.forme; o.contenu = s.contenu; s.contenu = []; s.pret = false; s.prog = 0; j.stats.prepares++; Son.gelules(); Fx.verse(o); } };
      return null;
    case 'rechaud':
      if (s.objet) return combiner(j, s, o, s.objet);
      return o.k === 'cuve' ? pose('Sur le feu') : null;
  }
  // plan, bac, tapis
  return s.objet ? combiner(j, s, o, s.objet) : pose();
}

/* Délivrance : seule une préparation inscrite sur une ordonnance lue est acceptée */
function delivrer(j, s, f) {
  const k = cle(f.forme, f.contenu);
  const lues = Jeu.commandes.filter(c => c.revelee);
  const cmd = lues.find(c => cle(RECETTES[c.r].forme, RECETTES[c.r].ing) === k);
  if (!cmd) {
    Fx.texte(s.x, s.z, Jeu.commandes.some(c => !c.revelee) && !lues.length ? 'Ordonnance non lue' : 'Pas sur l’ordonnance', '#F0442E');
    Son.refus(); Fx.refus(s);
    return;
  }
  const premier = cmd === lues[0];
  Jeu.serie = premier ? Math.min(REGLAGES.serieMax, Jeu.serie + 1) : 1;
  Jeu.bilan.serieMax = Math.max(Jeu.bilan.serieMax, Jeu.serie);
  const R = RECETTES[cmd.r];
  const tip = Math.round(R.pts * REGLAGES.pourboire * (cmd.reste / cmd.total)) * Jeu.serie;
  Jeu.score += R.pts + tip;
  Jeu.bilan.servis++; Jeu.bilan.ventes += R.pts; Jeu.bilan.pourboires += tip;
  j.stats.servis++;
  saisir(j, null); detruire(f);
  Jeu.retours.push(REGLAGES.retourFlacon);
  Jeu.commandes.splice(Jeu.commandes.indexOf(cmd), 1);
  Fx.commandeRetiree(cmd, 'servie', s);
  Fx.gain(s, R.pts, tip, Jeu.serie);
  Son.servi(Jeu.serie);
}

function redonner(cmd) {
  // Une ordonnance perdue n'est jamais bloquante : le patient en redonne un exemplaire
  if (!cmd || cmd.revelee || Jeu.commandes.indexOf(cmd) < 0) return;
  const g = (Jeu.parType.guichet || [])[0];
  if (g && g.pile.indexOf(cmd) < 0) g.pile.push(cmd);
}

/* Un objet indispensable (cuve, extincteur) revient toujours à sa place */
function perdre(o) {
  if (o.k === 'cuve' || o.k === 'extincteur') {
    if (o.k === 'cuve') { o.contenu = []; o.cuisson = 0; o.brulee = false; }
    const libre = !o.origine.objet ? o.origine : Jeu.stations.find(s => s.t === 'plan' && !s.objet);
    if (libre) { libre.objet = o; libre.prog = 0; Fx.pouf(libre.x, 1.1, libre.z); return; }
  }
  if (o.k === 'ordonnance') redonner(o.cmd);
  if (o.k === 'flacon') Jeu.retours.push(REGLAGES.retourFlacon);
  if (o.k === 'sales') for (let i = 0; i < o.n; i++) Jeu.retours.push(REGLAGES.retourFlacon);
  detruire(o);
}

/* ----------------------- Travail au bouton B ----------------------- */
function travailPossible(s) {
  if (!s || s.feu > 0) return '';
  if (s.t === 'rechaud' && s.panne > 0) return 'Réparer';
  if (s.t === 'mortier' && s.objet && s.objet.k === 'plante') return 'Broyer';
  if (s.t === 'gelulier' && !s.pret && recetteDe('gelules', s.contenu)) return 'Presser';
  if (s.t === 'evier' && s.sales > 0) return 'Laver';
  return '';
}
const lancable = (o) => !!o && o.k !== 'cuve' && o.k !== 'extincteur' && o.k !== 'sales';

/* ------------------------------ Boucle ------------------------------ */
function avancer(dt) {
  Jeu.ecoule += dt;
  Jeu.stations.forEach(s => { s.mains = 0; });
  if (Jeu.N.passerelle || Jeu.N.rayons) majPonts(dt);
  if (Jeu.N.soufflerie) majVent(dt);
  Jeu.joueurs.forEach(j => majJoueur(j, dt));
  majStations(dt);
  majFeu(dt);
  majTapisPlan(dt);
  majTubes(dt);
  majVol(dt);
  majSol(dt);
  majSouris(dt);
  majCommandes(dt);
  if (Jeu.phase === 'jeu') majEvenements(dt);
}

/* Deux groupes de cases ouverts à tour de rôle.
   Passerelles : 2,2 s ouvertes ensemble. Rayonnages : 0,9 s fermés ensemble, le temps de coulisser. */
const COULISSE = 0.9;
function majPonts(dt) {
  alterner(1, 2, Jeu.N.passerelle, 2.2, dt);
  const P = Jeu.N.rayons;
  alterner(3, 4, P, -COULISSE, dt);
  if (P) { const e = Jeu.ecoule % (2 * P); Jeu.glisse = e < P - COULISSE ? 0 : e < P ? (e - P + COULISSE) / COULISSE : e < 2 * P - COULISSE ? 1 : 1 - (e - 2 * P + COULISSE) / COULISSE; } else Jeu.glisse = 0;
}
function alterner(a, b, P, commun, dt) {
  if (!P) { Jeu.ponts[a].ouvert = Jeu.ponts[b].ouvert = true; Jeu.ponts[a].reste = Jeu.ponts[b].reste = 99; return; }
  const cycle = P * 2;
  [a, b].forEach((g, i) => {
    const p = Jeu.ponts[g], t = (Jeu.ecoule + i * P) % cycle, avant = p.ouvert;
    p.ouvert = t < P + commun;
    p.reste = p.ouvert ? P + commun - t : cycle - t;
    if (avant !== p.ouvert && dt) { if (a === 1) Son.pont(p.ouvert); else if (!p.ouvert) Son.rayon(); }
    p.h += ((p.ouvert ? 0 : 1) - p.h) * Math.min(1, dt * 7);
  });
}

/* Soufflerie : un avertissement, puis une rafale vers la droite ou vers la gauche */
function majVent(dt) {
  const V = Jeu.vent, S = Jeu.N.soufflerie;
  V.tic -= dt;
  if (V.f > 0) { Son.boucle({ id: 'vent' }, 'vent', 0.28, dt); if (V.tic <= 0) { V.f = 0; V.sens = -V.sens; V.tic = S.tous; V.alerte = false; } return; }
  if (!V.alerte && V.tic < 1.4) { V.alerte = true; Son.soufflerie(); Fx.annonce(V.sens > 0 ? 'Ça souffle vers la droite' : 'Ça souffle vers la gauche', 'bleu'); }
  if (V.tic <= 0) { V.f = S.force; V.tic = S.duree; }
}

/* Pneumatique : l'objet arrive de l'autre côté dès que la place est libre */
function majTubes(dt) {
  for (const s of Jeu.parType.tube || []) {
    const e = s.arrive;
    if (!e) continue;
    e.t = Math.max(0, e.t - dt);
    if (e.t <= 0 && !s.objet) { s.objet = e.o; s.arrive = null; Son.arrive(); Fx.pose(s); Fx.pouf(s.x, 1.3, s.z); }
  }
}

/* Le rail du self tire ses plantes d'un sac : chaque recette y met les siennes, aucune ne manque longtemps */
function tirer(z) {
  if (!z.sac.length) { Jeu.N.recettes.forEach(r => RECETTES[r].ing.forEach(p => { if (!PLANTES[p].brut) z.sac.push(p); })); z.sac.sort(() => Math.random() - 0.5); }
  return z.sac.pop();
}

function majJoueur(j, dt) {
  if (j.chute > 0) {
    j.chute -= dt;
    j.appuisA = j.appuisB = j.relB = j.appuisE = 0;
    if (j.chute <= 0) { replacer(j); Fx.pouf(j.x, 0.6, j.z); Son.prendre(); }
    return;
  }
  if (j.deconnecte) { j.ax = j.az = 0; j.b = 0; }

  let ax = j.ax, az = j.az, n = Math.hypot(ax, az);
  if (n > 1) { ax /= n; az /= n; n = 1; }
  if (n > 0.15) {
    // Le regard suit le stick, avec un léger amorti pour que viser reste précis
    const k = Math.min(1, dt * 16), dx = ax / n, dz = az / n;
    j.dirX += (dx - j.dirX) * k; j.dirZ += (dz - j.dirZ) * k;
    const m = Math.hypot(j.dirX, j.dirZ) || 1; j.dirX /= m; j.dirZ /= m;
  }

  // Élan
  j.repos = Math.max(0, j.repos - dt);
  if (j.appuisE) {
    j.appuisE = 0;
    if (j.repos <= 0) {
      j.elan = REGLAGES.elanDuree; j.repos = REGLAGES.elanRepos; j.travail = null;
      if (n > 0.15) { j.dirX = ax / n; j.dirZ = az / n; }
      j.stats.elans++; Son.elan(); Fx.elan(j);
    }
  }

  // Vitesse
  const vise = j.vise > 0 ? 0 : 1;        // on s'arrête pour viser
  const charge = j.objet && j.objet.k === 'cuve' ? 0.9 : 1;
  const V = REGLAGES.vitesse * charge * (j.bot ? j.bot.allure : 1);
  const adh = Jeu.N.glace ? REGLAGES.adherenceGlace * (n > 0.15 ? 1.5 : 1) : REGLAGES.adherence;
  const k = 1 - Math.exp(-adh * dt);
  if (j.elan > 0) {
    j.elan -= dt; j.vx = j.dirX * REGLAGES.elanVitesse; j.vz = j.dirZ * REGLAGES.elanVitesse;
    if (j.elan <= 0 && !Jeu.N.glace) { j.vx *= 0.45; j.vz *= 0.45; }
  } else {
    j.vx += (ax * V * vise - j.vx) * k; j.vz += (az * V * vise - j.vz) * k;
  }
  let dx = j.vx * dt, dz = j.vz * dt;
  const vent = VENTS[caseA(Math.floor(j.x), Math.floor(j.z))];
  // Au travail, ou appuyé contre un meuble, on tient bon : le tapis glisse sous les pieds
  const c = j.cible;
  const cale = j.travail || (c && n > 0.15 && ((c.x - j.x) * j.dirX + (c.z - j.z) * j.dirZ) / (Math.hypot(c.x - j.x, c.z - j.z) || 1) > 0.88);
  if (vent && !cale) {
    dx += vent[0] * REGLAGES.tapisSol * dt; dz += vent[1] * REGLAGES.tapisSol * dt; }
  if (Jeu.vent.f && !cale) dx += Jeu.vent.f * Jeu.vent.sens * dt;
  deplacer(j, dx, dz);
  j.marche += Math.hypot(j.vx, j.vz) * dt;

  // Plongeon
  if (estEau(Math.floor(j.x), Math.floor(j.z))) {
    if (j.objet) { const o = j.objet; j.objet = null; perdre(o); }
    j.chute = REGLAGES.chuteEau; j.travail = null; j.vise = 0; j.stats.plongeons++;
    j.cible = null; j.action = null;
    Fx.plouf(j.x, j.z); Son.plouf(); Fx.vibrer(j, true);
    return;
  }

  // Meuble visé et action possible
  j.cible = viser(j);
  j.action = interaction(j, j.cible);
  const o = j.objet;
  const lib = travailPossible(j.cible);

  // B : travailler, viser pour lancer, ou pulvériser
  if (j.appuisB) {
    j.appuisB = 0;
    if (!o && lib) j.travail = j.cible;
    else if (!o && !lib) Fx.salut(j);
    else if (lancable(o)) j.vise = 0.0001;
  }
  if (o && o.k === 'extincteur' && j.b) pulveriser(j, dt); else j.jet = false;
  if (j.vise > 0) {
    if (!lancable(j.objet)) j.vise = 0;
    else {
      j.vise += dt;
      if (j.relB || !j.b) { const c = j.vise; j.vise = 0; lancer(j, c); }
    }
  }
  j.relB = 0;

  /* Un appui suffit pour travailler : on continue tant qu'on reste devant
     le meuble. Bouger, prendre un objet ou s'élancer interrompt. */
  if (j.travail) {
    if (j.objet || !travailPossible(j.travail) || (n > 0.45 && !j.b) || j.cible !== j.travail) j.travail = null;
    else j.travail.mains += j.bot ? j.bot.adresse : 1;
  } else if (j.b && !j.objet && lib) j.travail = j.cible;

  // A : prendre ou poser, à l'appui et sans délai
  if (j.appuisA) {
    j.appuisA = 0;
    j.vise = 0;
    const solProche = !j.objet && objetAuSol(j);
    if (j.action && !(solProche && solProche.d < 0.5)) { j.action.faire(); Fx.main(j); }
    else if (solProche) { Jeu.sol.splice(Jeu.sol.indexOf(solProche.e), 1); saisir(j, solProche.e.o); Son.prendre(); Fx.main(j); }
    else if (!j.objet && rangerCarton(j)) { /* rangé */ }
    else if (j.objet && !(j.cible && j.cible.feu > 0)) {
      const c = j.cible;
      if (c) Son.refus();              // un meuble est visé mais n'accepte pas l'objet
      else { poserParTerre(j.objet, j.x + j.dirX * 0.55, j.z + j.dirZ * 0.55, j); saisir(j, null); Son.poser(); }
    } else Son.refus();
    j.action = interaction(j, j.cible);
  }
}

/* Collision cercle / cases : on glisse le long des meubles et des angles */
function deplacer(j, dx, dz) {
  const r = 0.3, pas = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.2));
  for (let i = 0; i < pas; i++) {
    j.x += dx / pas; j.z += dz / pas;
    repousser(j, r);
  }
  Jeu.joueurs.forEach(k => {
    if (k === j || k.chute > 0) return;
    let ex = j.x - k.x, ez = j.z - k.z, d = Math.hypot(ex, ez);
    if (d > 0.58) return;
    if (d < 0.001) { ex = 0.01; ez = 0; d = 0.01; }
    const p = (0.58 - d) / d;
    j.x += ex * p * 0.5; j.z += ez * p * 0.5; k.x -= ex * p * 0.5; k.z -= ez * p * 0.5;
    if (j.elan > 0) { k.vx = j.vx * 0.7; k.vz = j.vz * 0.7; if (!k.heurt) { k.heurt = 0.4; Son.choc(); Fx.vibrer(k); } }
    repousser(j, r); repousser(k, r);
  });
  if (j.heurt) j.heurt = Math.max(0, j.heurt - 0.016);
}
function repousser(j, r) {
  const gx = Math.floor(j.x), gz = Math.floor(j.z);
  for (let z = gz - 1; z <= gz + 1; z++) for (let x = gx - 1; x <= gx + 1; x++) {
    if (!estSolide(x, z)) continue;
    const px = borne(j.x, x, x + 1), pz = borne(j.z, z, z + 1);
    let ex = j.x - px, ez = j.z - pz; const d = Math.hypot(ex, ez);
    if (d >= r) continue;
    if (d > 1e-5) { j.x = px + ex / d * r; j.z = pz + ez / d * r; }
    else {   // centre entré dans la case : on sort par le bord libre le plus proche
      const s = [[j.x - x, -1, 0], [x + 1 - j.x, 1, 0], [j.z - z, 0, -1], [z + 1 - j.z, 0, 1]]
        .filter(c => !estSolide(x + c[1], z + c[2])).sort((a, b) => a[0] - b[0])[0];
      if (s) { j.x += s[1] * (s[0] + r); j.z += s[2] * (s[0] + r); }
    }
  }
  for (const c of Jeu.cartons) {
    const ex = j.x - c.x, ez = j.z - c.z, d = Math.hypot(ex, ez), m = 0.42 + r;
    if (d < m && d > 1e-5) { j.x = c.x + ex / d * m; j.z = c.z + ez / d * m; }
  }
}

function viser(j) {
  let mieux = null, score = 1e9;
  const gx = Math.floor(j.x), gz = Math.floor(j.z);
  for (let z = gz - 1; z <= gz + 1; z++) for (let x = gx - 1; x <= gx + 1; x++) {
    const s = stationA(x, z);
    if (!s) continue;
    const px = borne(j.x, x, x + 1), pz = borne(j.z, z, z + 1), d = Math.hypot(j.x - px, j.z - pz);
    if (d > 0.62) continue;
    const ex = s.x - j.x, ez = s.z - j.z, m = Math.hypot(ex, ez) || 1;
    const face = (ex * j.dirX + ez * j.dirZ) / m;
    if (face < 0.35) continue;
    const v = d - face * 1.4;
    if (v < score) { score = v; mieux = s; }
  }
  return mieux;
}

/* ------------------------- Par terre, en l'air ------------------------- */
function objetAuSol(j) {
  let e = null, d = 0.95;
  for (const k of Jeu.sol) {
    const v = Math.hypot(k.x - (j.x + j.dirX * 0.3), k.z - (j.z + j.dirZ * 0.3));
    if (v < d) { d = v; e = k; }
  }
  return e ? { e: e, d: d } : null;
}
function poserParTerre(o, x, z) {
  if (estSolide(Math.floor(x), Math.floor(z))) {
    let m = null, md = 1e9;
    for (let gz = 0; gz < Jeu.H; gz++) for (let gx = 0; gx < Jeu.L; gx++) {
      if (!estSol(caseA(gx, gz))) continue;
      const px = borne(x, gx + 0.2, gx + 0.8), pz = borne(z, gz + 0.2, gz + 0.8), d = Math.hypot(x - px, z - pz);
      if (d < md) { md = d; m = [px, pz]; }
    }
    x = m[0]; z = m[1];
  }
  if (estEau(Math.floor(x), Math.floor(z))) { Fx.plouf(x, z); Son.plouf(); perdre(o); return; }
  Jeu.sol.push({ o: o, x: x, z: z });
}
function majSol(dt) {
  for (let i = Jeu.sol.length - 1; i >= 0; i--) {
    const e = Jeu.sol[i];
    const v = VENTS[caseA(Math.floor(e.x), Math.floor(e.z))];
    if (v) {
      const nx = e.x + v[0] * REGLAGES.tapisSol * dt, nz = e.z + v[1] * REGLAGES.tapisSol * dt;
      if (!estSolide(Math.floor(nx + v[0] * 0.2), Math.floor(nz + v[1] * 0.2))) { e.x = nx; e.z = nz; }
    }
    if (Jeu.vent.f) { const nx = e.x + Jeu.vent.f * Jeu.vent.sens * 0.7 * dt; if (!estSolide(Math.floor(nx + Jeu.vent.sens * 0.2), Math.floor(e.z))) e.x = nx; }
    if (estSolide(Math.floor(e.x), Math.floor(e.z))) { Jeu.sol.splice(i, 1); poserParTerre(e.o, e.x, e.z); continue; }      // poussé par un rayonnage
    if (estEau(Math.floor(e.x), Math.floor(e.z))) { Jeu.sol.splice(i, 1); Fx.plouf(e.x, e.z); Son.plouf(); perdre(e.o); }
  }
}

const porteeLancer = (t) => REGLAGES.lancerMin + (REGLAGES.lancerMax - REGLAGES.lancerMin) * borne(t / REGLAGES.lancerCharge, 0, 1);
const GRAVITE = 15;
function lancer(j, charge) {
  const o = j.objet, d = porteeLancer(charge), T = 0.36 + d * 0.065;
  saisir(j, null);
  Jeu.vol.push({
    o: o, x: j.x, y: 1.15, z: j.z, vx: j.dirX * d / T, vz: j.dirZ * d / T,
    vy: (0.75 - 1.15) / T + GRAVITE * T / 2, par: j, t: 0, tour: hasard(-9, 9)
  });
  j.stats.lances++;
  Son.lancer(); Fx.main(j);
}
function majVol(dt) {
  for (let i = Jeu.vol.length - 1; i >= 0; i--) {
    const v = Jeu.vol[i];
    v.t += dt; v.vy -= GRAVITE * dt;
    v.x += v.vx * dt; v.z += v.vz * dt; v.y += v.vy * dt;
    const fini = () => Jeu.vol.splice(i, 1);

    // Attrapé au vol par un équipier aux mains libres
    let pris = null;
    if (v.t > 0.1 && v.y < 1.9) Jeu.joueurs.forEach(k => {
      if (!pris && k !== v.par && !k.objet && k.chute <= 0 && !k.deconnecte && Math.hypot(k.x - v.x, k.z - v.z) < 0.62) pris = k;
    });
    if (pris) {
      fini(); saisir(pris, v.o); pris.travail = null; pris.stats.recus++;
      Son.attraper(); Fx.main(pris); Fx.texte(pris.x, pris.z, 'Attrapé !', '#12A150'); Fx.vibrer(pris);
      continue;
    }
    const gx = Math.floor(v.x), gz = Math.floor(v.z);
    if (v.vy < 0 && v.y < 1.05 && estSolide(gx, gz)) {
      fini();
      const s = stationA(gx, gz);
      const main = { objet: v.o, stats: v.par.stats };         // le meuble reçoit l'objet comme d'une main
      const act = s && interaction(main, s);
      if (act) { act.faire(); if (main.objet) poserParTerre(main.objet, v.x, v.z); }
      else { poserParTerre(v.o, v.x - v.vx * 0.05, v.z - v.vz * 0.05); Son.atterrir(); }
    } else if (v.y < 0.12) {
      fini();
      if (estEau(gx, gz)) { Fx.plouf(v.x, v.z); Son.plouf(); perdre(v.o); }
      else if (v.o.k === 'flacon') { Fx.casse(v.x, v.z); Son.casse(); Jeu.bilan.casses++; perdre(v.o); }
      else { poserParTerre(v.o, v.x, v.z); Son.atterrir(); Fx.pouf(v.x, 0.1, v.z); }
    }
  }
}

/* ------------------------------ Meubles ------------------------------ */
function majStations(dt) {
  for (const s of Jeu.stations) {
    s.mousse = Math.max(0, s.mousse - dt * 0.35);
    if (s.t === 'mortier') {
      if (s.mains && s.objet && s.objet.k === 'plante') {
        s.prog += dt * s.mains / REGLAGES.broyage;
        Son.boucle(s, 'pilon', 0.17, dt);
        if (s.prog >= 1) {
          const o = s.objet; s.objet = creer({ k: 'poudre', p: o.p, dest: o.dest }); detruire(o); s.prog = 0;
          crediter(s, 'broyes'); Son.fait(); Fx.fait(s);
        }
      }
    } else if (s.t === 'gelulier') {
      if (s.mains && !s.pret && recetteDe('gelules', s.contenu)) {
        s.prog += dt * s.mains / REGLAGES.pressage;
        Son.boucle(s, 'presse', 0.24, dt);
        if (s.prog >= 1) { s.pret = true; s.prog = 0; Son.pret(); Fx.fait(s); }
      }
    } else if (s.t === 'moule') {
      if (!s.pret && recetteDe('suppos', s.contenu)) {
        s.prog += dt / REGLAGES.prise;
        if (s.prog >= 1) { s.pret = true; s.prog = 0; Son.pret(); Fx.fait(s); }
      } else s.prog = 0;
    } else if (s.t === 'evier') {
      if (s.mains && s.sales > 0) {
        s.prog += dt * s.mains / REGLAGES.lavage;
        Son.boucle(s, 'eau', 0.2, dt); Fx.bulles(s, dt);
        if (s.prog >= 1) { s.sales--; s.n++; s.prog = 0; crediter(s, 'laves'); Son.fait(); Fx.fait(s); }
      }
    } else if (s.t === 'rechaud') {
      if (s.panne > 0) {
        s.panne -= dt * 0.35 + (s.mains ? dt * s.mains * 4 : 0);
        if (s.mains) Son.boucle(s, 'cle', 0.2, dt);
        if (s.panne <= 0) { s.panne = 0; Son.pret(); Fx.fait(s); Fx.texte(s.x, s.z, 'Réparé', '#12A150'); }
      }
      const c = s.objet;
      s.chauffe = !!(c && c.k === 'cuve' && c.contenu.length && !c.brulee && s.panne <= 0 && s.feu <= 0);
      if (s.chauffe) {
        const avant = c.cuisson, b = besoinCuisson(c);
        // Un mélange incomplet mijote sans brûler : seul un mélange prêt et oublié prend feu
        c.cuisson = cuvePrete(c) ? c.cuisson + dt : Math.min(b, c.cuisson + dt);
        if (avant < b && c.cuisson >= b && cuvePrete(c)) { Son.pret(); Fx.fait(s); }
        if (c.cuisson > b + REGLAGES.delaiAlerte) Son.boucle(s, 'alerte', c.cuisson > b + REGLAGES.delaiBrule - 2.5 ? 0.28 : 0.55, dt);
        if (c.cuisson >= b + REGLAGES.delaiBrule) {
          c.brulee = true;
          if (c.forme === 'tisane') { Son.refus(); Fx.texte(s.x, s.z, 'Trop infusée', '#F0442E'); } else allumer(s);
        }
      }
    }
  }
  // Flacons rendus par les patients
  for (let i = Jeu.retours.length - 1; i >= 0; i--) {
    Jeu.retours[i] -= dt;
    if (Jeu.retours[i] > 0) continue;
    Jeu.retours.splice(i, 1);
    const s = Jeu.N.lavage ? Jeu.parType.retour[0] : (Jeu.parType.flacons || Jeu.parType.evier)[0];
    s.n++; Son.poser(); Fx.pose(s);
  }
}
function crediter(s, quoi) {
  Jeu.joueurs.forEach(j => { if (j.travail === s) { j.stats[quoi]++; Fx.vibrer(j); } });
}

/* Tapis à hauteur de plan : l'objet glisse de meuble en meuble */
function majTapisPlan(dt) {
  const T = Jeu.parType.tapis, R = Jeu.N.rail;
  if (!T) return;
  for (const z of Jeu.parType.distributeur || []) {
    const v = stationA(z.gx + 1, z.gz);
    z.tic -= dt;
    if (z.tic <= 0 && !v.objet) { v.objet = creer({ k: 'plante', p: tirer(z) }); v.av = 0; z.tic = R.cadence; }
  }
  for (const s of T) {
    if (!s.objet) { s.av = 0; continue; }
    s.av = Math.min(1, s.av + dt * (R ? R.vitesse : 1.7));
    if (s.av < 1) continue;
    const v = stationA(s.gx + s.dir, s.gz);
    if (v && v.t === 'trappe') { const o = s.objet; s.objet = null; s.av = 0; if (o.k === 'plante' || o.k === 'poudre') detruire(o); else perdre(o); Fx.jete(v); continue; }
    if (v && !v.objet && (v.t === 'tapis' || v.t === 'plan') && v.feu <= 0) { v.objet = s.objet; v.av = 0; v.prog = 0; s.objet = null; s.av = 0; }
  }
}

/* -------------------------------- Feu -------------------------------- */
function allumer(s) {
  if (s.feu > 0) return;
  s.feu = 1; Jeu.feuTic = REGLAGES.propagation;
  Jeu.bilan.feux++;
  Son.feu(); Fx.feu(s);
}
function majFeu(dt) {
  const feux = Jeu.stations.filter(s => s.feu > 0);
  Son.crepiter(feux.length);
  if (!feux.length) return;
  Jeu.feuTic -= dt;
  if (Jeu.feuTic > 0) return;
  Jeu.feuTic = REGLAGES.propagation;
  if (feux.length >= REGLAGES.feuMax) return;
  const cand = [];
  feux.forEach(f => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => {
    const v = stationA(f.gx + d[0], f.gz + d[1]);
    if (v && v.feu <= 0 && v.mousse <= 0.05 && v.t !== 'evier' && !(v.objet && v.objet.k === 'extincteur')) cand.push(v);
  }));
  if (cand.length) allumer(pioche(cand));
}
function pulveriser(j, dt) {
  j.jet = true;
  Son.boucle(j, 'mousse', 0.09, dt); Fx.mousse(j, dt);
  for (const s of Jeu.stations) {
    if (s.feu <= 0) continue;
    const ex = s.x - j.x, ez = s.z - j.z, d = Math.hypot(ex, ez);
    if (d > 2.5 || (ex * j.dirX + ez * j.dirZ) / d < 0.6) continue;
    s.feu -= dt / REGLAGES.extinction; s.mousse = 1;
    if (s.feu <= 0) { s.feu = 0; j.stats.feux++; Son.eteint(); Fx.eteint(s); }
  }
}

/* ----------------------------- Commandes ----------------------------- */
const effectif = () => borne(Jeu.joueurs.size, 1, 4);
function majCommandes(dt) {
  const N = Jeu.N;
  for (let i = Jeu.commandes.length - 1; i >= 0; i--) {
    const c = Jeu.commandes[i];
    if (Jeu.phase === 'jeu') c.reste -= dt;
    if (!c.alerte && c.reste / c.total < 0.25) { c.alerte = true; Son.impatient(); }
    if (c.reste > 0) continue;
    Jeu.commandes.splice(i, 1);
    const p = Math.round(RECETTES[c.r].pts * REGLAGES.penalitePerdue);
    const reel = Math.min(p, Jeu.score);
    Jeu.score -= reel; Jeu.bilan.penalites += reel; Jeu.bilan.perdus++; Jeu.serie = 0;
    const g = (Jeu.parType.guichet || [])[0];
    if (g) g.pile = g.pile.filter(k => k !== c);
    Son.perdu(); Fx.commandeRetiree(c, 'perdue'); Fx.perte(reel);
  }
  Jeu.prochaineCommande -= dt;
  const vide = !Jeu.commandes.length;
  if (vide && Jeu.prochaineCommande > 1.5) Jeu.prochaineCommande = 1.5;
  if (Jeu.prochaineCommande > 0 || Jeu.commandes.length >= N.commandesMax) return;
  const cad = N.intervalle * REGLAGES.rythme[effectif() - 1] * (Jeu.rush > 0 ? 0.5 : 1);
  Jeu.prochaineCommande = cad * hasard(0.85, 1.15) * (Jeu.ecoule < 3 ? 0.4 : 1);
  // Pas trois fois la même recette d'affilée
  const derniers = Jeu.commandes.slice(-2).map(c => c.r);
  const choix = N.recettes.filter(r => !(derniers.length === 2 && derniers[0] === r && derniers[1] === r));
  const pa = N.patience * REGLAGES.patience[effectif() - 1];
  const c = { id: ++Jeu.numero, r: pioche(choix), total: pa, reste: pa, revelee: !N.ordonnances, alerte: false };
  Jeu.commandes.push(c);
  if (N.ordonnances) Jeu.parType.guichet[0].pile.push(c);
  Son.commande(); Fx.commandeAjoutee(c);
}

/* ----------------------------- Imprévus ----------------------------- */
function majEvenements(dt) {
  if (Jeu.rush > 0) { Jeu.rush -= dt; if (Jeu.rush <= 0) Fx.annonce('Le calme revient', 'vert'); }
  if (!Jeu.N.evenements.length) return;
  Jeu.prochainEvenement -= dt;
  if (Jeu.prochainEvenement > 0 || Jeu.temps < 30) return;
  Jeu.prochainEvenement = hasard(34, 48);
  const possibles = Jeu.N.evenements.filter(e => e !== 'livraison' || Jeu.cartons.length < 2);
  const e = pioche(possibles.length ? possibles : ['rush']);
  if (e === 'rush') {
    Jeu.rush = 22; Jeu.prochaineCommande = Math.min(Jeu.prochaineCommande, 2);
    Fx.annonce('Coup de feu !', 'rouge'); Son.annonce();
  } else if (e === 'panne') {
    const r = pioche(Jeu.parType.rechaud.filter(s => s.panne <= 0));
    if (r) { r.panne = 10; Fx.annonce('Réchaud en panne', 'rouge'); Son.panne(); Fx.pouf(r.x, 1.2, r.z); }
  } else {
    const p = caseCarton();
    if (p) { const c = { x: p[0], z: p[1] }; Jeu.cartons.push(c); Fx.cartonPose(c); Fx.annonce('Livraison à ranger', 'bleu'); Son.annonce(); }
  }
}
/* Un carton ne tombe jamais là où il couperait la cuisine en deux */
function caseCarton() {
  const cand = [];
  for (let z = 1; z < Jeu.H - 1; z++) for (let x = 1; x < Jeu.L - 1; x++) {
    if (caseA(x, z) !== '.') continue;
    if (Array.from(Jeu.joueurs.values()).some(j => Math.hypot(j.x - x - 0.5, j.z - z - 0.5) < 1.1)) continue;
    if (Jeu.cartons.some(c => Math.hypot(c.x - x - 0.5, c.z - z - 0.5) < 2)) continue;
    if (accessible(x, z)) cand.push([x + 0.5, z + 0.5]);
  }
  return cand.length ? pioche(cand) : null;
}
function accessible(bx, bz) {
  const libre = (x, z) => !estMur(x, z) && caseA(x, z) !== '~' && !(x === bx && z === bz) &&
    !Jeu.cartons.some(c => Math.floor(c.x) === x && Math.floor(c.z) === z);
  let total = 0, dep = null;
  for (let z = 0; z < Jeu.H; z++) for (let x = 0; x < Jeu.L; x++) if (libre(x, z)) { total++; dep = dep || [x, z]; }
  const vu = new Set([dep[1] * Jeu.L + dep[0]]), file = [dep];
  while (file.length) {
    const [x, z] = file.pop();
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => {
      const a = x + d[0], b = z + d[1], k = b * Jeu.L + a;
      if (a < 0 || b < 0 || a >= Jeu.L || b >= Jeu.H || vu.has(k) || !libre(a, b)) return;
      vu.add(k); file.push([a, b]);
    });
  }
  // Tous les meubles qui étaient atteignables doivent le rester
  return vu.size === total && Jeu.stations.every(s => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => vu.has((s.gz + d[1]) * Jeu.L + s.gx + d[0])) ||
    ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => !estMur(s.gx + d[0], s.gz + d[1]) && caseA(s.gx + d[0], s.gz + d[1]) !== '~'));
}
function rangerCarton(j) {
  const c = Jeu.cartons.find(k => Math.hypot(k.x - j.x, k.z - j.z) < 1.25);
  if (!c) return false;
  Jeu.cartons.splice(Jeu.cartons.indexOf(c), 1);
  Jeu.score += 15; Jeu.bilan.ventes += 15;
  Fx.cartonRetire(c); Fx.texte(c.x, c.z, 'Rangé +15', '#12A150'); Son.fait();
  return true;
}

/* ------------------------- La souris du laboratoire -------------------------
   Elle sort de son trou, vole ce qui traîne (plan de travail ou sol) et rentre
   avec. Dès qu'un joueur approche, elle lâche tout. Un flacon volé finit par
   revenir, comme un flacon cassé : elle ne peut pas bloquer une partie.
----------------------------------------------------------------------------- */
const volable = (o) => !!o && (o.k === 'plante' || o.k === 'poudre' || o.k === 'flacon');
function proieSouris() {
  const loin = (x, z) => !Array.from(Jeu.joueurs.values()).some(j => j.chute <= 0 && Math.hypot(j.x - x, j.z - z) < 1.8);
  const c = [];
  Jeu.sol.forEach(e => { if (volable(e.o) && loin(e.x, e.z)) c.push({ e: e, o: e.o, x: e.x, z: e.z }); });
  Jeu.stations.forEach(s => {
    if (s.t !== 'plan' || !volable(s.objet) || s.feu > 0 || !loin(s.x, s.z)) return;
    const d = [[0, 1], [0, -1], [1, 0], [-1, 0]].find(d => estSol(caseA(s.gx + d[0], s.gz + d[1])));
    if (d) c.push({ s: s, o: s.objet, x: s.x + d[0] * 0.72, z: s.z + d[1] * 0.72 });
  });
  return c.length ? pioche(c) : null;
}
function versSouris(S, x, z, v, dt) {        // avance vers un point en suivant le sol ; vrai à l'arrivée
  S.t -= dt;
  if (S.t <= 0 || !S.chemin.length) {
    S.t = 0.3;
    const ch = distances(borne(Math.floor(S.x), 0, Jeu.L - 1), borne(Math.floor(S.z), 0, Jeu.H - 1));
    let k = Math.floor(z) * Jeu.L + Math.floor(x); S.chemin = [[x, z]];
    const ici = Math.floor(S.z) * Jeu.L + Math.floor(S.x);
    if (ch.D[k] > 1e8) { S.chemin = []; return true; }
    while (k !== ici && ch.prec[k] >= 0) { k = ch.prec[k]; if (k !== ici) S.chemin.unshift([k % Jeu.L + 0.5, ((k / Jeu.L) | 0) + 0.5]); }
  }
  let reste = v * dt;
  while (reste > 0 && S.chemin.length) {
    const p = S.chemin[0], dx = p[0] - S.x, dz = p[1] - S.z, d = Math.hypot(dx, dz);
    if (d > 0.01) { S.dx = dx / d; S.dz = dz / d; }
    if (d <= reste) { S.x = p[0]; S.z = p[1]; reste -= d; S.chemin.shift(); } else { S.x += dx / d * reste; S.z += dz / d * reste; reste = 0; }
  }
  return !S.chemin.length;
}
function majSouris(dt) {
  const S = Jeu.souris;
  if (!S || Jeu.phase !== 'jeu') return;
  if (S.etat === 'dort') {
    S.tic -= dt;
    if (S.tic > 0) return;
    S.proie = proieSouris();
    if (!S.proie) { S.tic = 1.5; return; }
    S.etat = 'cherche'; S.x = S.trou.x; S.z = S.trou.z; S.chemin = []; S.t = 0; S.pose = 0;
    Son.couic(); return;
  }
  if (S.etat !== 'fuit') {
    let peur = null;
    Jeu.joueurs.forEach(j => { if (j.chute <= 0 && Math.hypot(j.x - S.x, j.z - S.z) < REGLAGES.sourisPeur * (j.elan > 0 ? 1.4 : 1)) peur = j; });
    if (peur) {
      if (S.objet) { poserParTerre(S.objet, S.x, S.z); S.objet = null; peur.stats.souris++; Fx.texte(S.x, S.z, 'Lâche ça !', '#12A150'); Fx.vibrer(peur); }
      S.etat = 'fuit'; S.chemin = []; Son.couic(); Fx.pouf(S.x, 0.15, S.z);
    }
  }
  if (S.etat === 'cherche') {
    const p = S.proie, la = p.s ? p.s.objet === p.o : Jeu.sol.indexOf(p.e) >= 0;
    if (!la) { S.proie = proieSouris(); S.chemin = []; S.pose = 0; if (!S.proie) S.etat = 'rentre'; return; }
    if (versSouris(S, p.s ? p.x : p.e.x, p.s ? p.z : p.e.z, REGLAGES.sourisVitesse, dt)) {
      S.pose += dt;
      if (S.pose > 0.55) {
        if (p.s) { p.s.objet = null; p.s.prog = 0; } else Jeu.sol.splice(Jeu.sol.indexOf(p.e), 1);
        S.objet = p.o; S.etat = 'rentre'; S.chemin = []; Son.couic(); Fx.annonce('Au voleur !', 'rouge');
      }
    }
  } else if (versSouris(S, S.trou.x, S.trou.z, REGLAGES.sourisVitesse * (S.etat === 'fuit' ? 1.9 : 0.9), dt)) {
    if (S.objet) { const o = S.objet; S.objet = null; perdre(o); Fx.texte(S.x, S.z, 'Volé !', '#F0442E'); Son.perdu(); Jeu.bilan.voles++; }
    S.etat = 'dort'; S.tic = hasard(REGLAGES.sourisRepos[0], REGLAGES.sourisRepos[1]);
  }
}

/* Libellés envoyés au téléphone */
function libelles(j) {
  let a = '', b = '';
  if (j.chute > 0) return ['', ''];
  if (j.action) a = j.action.txt;
  else if (!j.objet && objetAuSol(j)) a = 'Ramasser';
  else if (!j.objet && Jeu.cartons.some(k => Math.hypot(k.x - j.x, k.z - j.z) < 1.25)) a = 'Ranger le carton';
  else if (j.objet && !j.cible) a = 'Poser par terre';
  if (j.objet) b = j.objet.k === 'extincteur' ? 'Éteindre' : lancable(j.objet) ? 'Lancer' : '';
  else b = travailPossible(j.cible);
  return [a, b];
}

/* Étoiles : une ligne de seuils par effectif, de 1 à 4 joueurs */
const seuilsEtoiles = (N, n) => N.etoiles[borne(n, 1, 4) - 1];
