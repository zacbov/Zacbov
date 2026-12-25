'use strict';

/* =======================================================================
   FRANKENSTEIN'S LAB — Écran de jeu (autoritatif)
   Les téléphones n'envoient que des entrées ; toute la simulation
   tourne ici. Aucune prédiction, aucune réconciliation nécessaire.
   ======================================================================= */

/* ----------------------------- Réglages ----------------------------- */
const REGL = {
  duree: 240,            // durée d'un service, en secondes
  vitesse: 4.3,          // vitesse des personnages (cases/s)
  rayonJoueur: 0.34,
  porteeAction: 1.35,
  tapisVitesse: 2.7,     // cases/s — il faut suivre le rythme
  poussetapis: 0.8,      // le tapis pousse aussi les joueurs qui marchent dessus
  broyage: 1.5,          // secondes de maintien B au mortier
  melange: 2.0,          // secondes de maintien B à l'alambic
  cuisson: 6.0,          // secondes avant "prêt"
  fenetrePrete: 5.0,     // secondes avant que ça brûle
  clientsMax: 3,
  patienceMin: 46,
  patienceMax: 64,
  pileTable: 2,          // boîtes empilables en bout de tapis
  penaliteChute: 40,     // boîte tombée en bout de tapis
  // Lancer
  seuilLancer: 0.32,     // maintien de A au-delà duquel on charge un lancer
  chargeMax: 0.9,        // maintien pour une portée maximale
  porteeMin: 2.2,
  porteeMax: 5.8,
  // Événements de service
  premierEvenement: 45,
  ecartEvenement: 34,
  dureePanne: 11,
  dureeRush: 24,
  // Combos
  comboMax: 4,
  // Monstre incomplet (assemblage raté qui se réanime)
  monstreVitesse: 2.5,
  monstreRayon: 0.4,
  monstrePortee: 1.6,
  monstreApaisement: 2.4    // secondes de B cumulées, à portée, pour la calmer
};

Object.assign(REGL, window.REGLAGES_JEU || (typeof REGLAGES_JEU !== 'undefined' ? REGLAGES_JEU : {}));   // réglages d'index.html

/* Seuils de médaille, annoncés dès le lobby : sans repère, un score
   ne veut rien dire et on ne relance pas de partie. */
const OBJECTIFS = [
  { n: 'Apprenti',             s: 420,  c: '#c98a4b' },
  { n: 'Assistant',            s: 760,  c: '#b9c6cc' },
  { n: 'Docteur Frankenstein', s: 1150, c: '#c8ff3f' }
];

const PLANTES = [
  { n: 'Vagabond', c: 0xcfc3a8 },
  { n: 'Soldat',   c: 0x8fae6a },
  { n: 'Noble',    c: 0x9b7fd0 }
];

const RECETTES = [
  { n: 'Monstre Agile',      ing: [0, 1],    c: 0x9fef5f, pts: 90 },
  { n: 'Colosse de Fosse',   ing: [1, 2],    c: 0x8b3fbf, pts: 90 },
  { n: 'Rôdeur Silencieux',  ing: [0, 2],    c: 0x4bd1ff, pts: 90 },
  { n: 'Abomination Totale', ing: [0, 1, 2], c: 0xe0523c, pts: 160, tardif: true }
];
const CLE_RECETTE = {};
RECETTES.forEach((r, i) => { CLE_RECETTE[r.ing.slice().sort().join('-')] = i; });

const COULEURS_J = ['#c8ff3f', '#8b3fbf', '#4bd1ff', '#e0523c'];

/* ------------------------------- Plan -------------------------------
   #  mur       .  sol           >  tapis roulant
   1/2/3 fosse du cimetière      M  table de découpe    A  cuve de formol
   E  tour Tesla   X  fosse à rebuts   I  trappe d'expédition
   B  tableau des contrats       O  table de réception   K  portail
--------------------------------------------------------------------- */
/* ======================== NIVEAUX ========================
   Chaque niveau fournit son plan, ses points d'apparition, la ligne
   de son tapis et son ambiance. `mode` déclenche la mécanique
   spéciale du monde (voir majMode ci-dessous).
   Tous les plans ont été validés par script : dimensions homogènes,
   connectivité totale, aucun poste isolé, tapis contigu.
   ======================================================== */
const NIVEAUX = {
  labo: {
    eclairage: { ambiante: [0x6a5a8f, 0.5], soleil: [0xcdd8ff, 0.75], appoint: [0x8b3fbf, 0.4] },
    id: 'labo', mur: 0x12151a, titre: "Le Laboratoire d'Ingolstadt", resume: "La nuit o\u00f9 tout a commenc\u00e9. Assemblez et livrez.",
    accent: '#c8ff3f', fond: 0x0a0f14, sol: 0x968c80, damier: 0x7c746e,
    mode: 'aucun',
    plan: [
      '#####################',
      '#.11.....22.....33.G#',
      '#...................#',
      '#...M.A.E.X.E.A.M...#',
      '#...................#',
      '###I###.......#######',
      '#>>>>>>>>>>>>>>>>O..#',
      '#...................#',
      '#..K....B...K....K..#',
      '#####################'
    ],
    spawns: [[3.5, 2.5], [7.5, 4.5], [13.5, 4.5], [17.5, 2.5]],
    tapis: { x0: 1.5, x1: 16.5, z: 6.5 },
    points: [[2.5, 7.5], [18.5, 4.5], [6.5, 2.5], [14.5, 7.5], [12.5, 2.5]]
  },
  banquise: {
    eclairage: { ambiante: [0x7fa8c4, 0.62], soleil: [0xeaf6ff, 0.85], appoint: [0x4bd1ff, 0.3] },
    id: 'banquise', mur: 0x2b4356, titre: "La Banquise", resume: "Deux rives, un chenal, un radeau. L'eau ne pardonne pas.",
    accent: '#8fd8ff', fond: 0x0b1620, sol: 0x1b2a36, damier: 0x22333f,
    mode: 'glace',
    blocs: [{ cx: 5.2, cz: 2.5, w: 9.0, h: 3.7 }, { cx: 5.2, cz: 7.0, w: 9.0, h: 4.4 }, { cx: 15.8, cz: 2.5, w: 9.0, h: 3.7 }, { cx: 15.8, cz: 7.0, w: 9.0, h: 4.4 }],
    ponts: [[4.5, 4.5], [16.5, 4.5]],
    // '~' = la seule br\u00e8che du chenal s\u00e9parant les deux rives : de l'eau
    // en permanence, jamais un mur. Le radeau (voir `radeau` ci-dessous)
    // est l'unique moyen de la franchir sans tomber.
    // Rang\u00e9e 7 : mur plein sur chaque rive (aucun passage), sauf la
    // colonne du chenal -- on ne relie le haut et le bas d'une rive
    // qu'en passant par le radeau, jamais \u00e0 pied.
    plan: [
      '#####################',
      '#G.1.2.3..~........G#',
      '#.........~.........#',
      '#..M..A...~..E......#',
      '###...####~####...###',
      '#.........~.........#',
      '#..M..A...~.IE......#',
      '#..X......~.>>>>>>>O#',
      '#.........~..K.B.K..#',
      '#####################'
    ],
    spawns: [[4.5, 2.5], [7.5, 7.5], [15.5, 2.5], [14.5, 5.5]],
    tapis: { x0: 12.5, x1: 18.5, z: 7.5 },
    points: [[2.5, 7.5], [18.5, 3.5], [4.5, 2.5], [16.5, 7.5], [8.5, 6.5]],
    // Ponton sûr où l'on réapparaît après une chute à l'eau (rive gauche, loin du chenal).
    abri: [5.5, 7.5],   // corrigé : l'ancienne valeur (z = 12.5) tombait HORS de la carte, le joueur restait coincé
    // Trajet du radeau : parcourt tout le chenal de haut en bas, en
    // continu -- c'est lui qui relie les 4 zones entre elles.
    radeau: { x: 10.5, z0: 1.5, z1: 8.5 },
  },
  village: {
    eclairage: { ambiante: [0x6b5535, 0.42], soleil: [0xffb877, 0.55], appoint: [0xff8a3d, 0.28] },
    id: 'village', mur: 0x2a2016, titre: "Le Village", resume: "Travaillez en silence : les villageois patrouillent.",
    accent: '#f0b429', fond: 0x120d0a, sol: 0x8a5f3c, damier: 0x7a5232,
    mode: 'discretion',
    lanternes: [[4, 2], [10, 4], [8, 5]],
    grange: { x0: 0.5, x1: 11.5 },
    plan: [
      '#####################',
      '#.1..2..3.G.........#',
      '#...................#',
      '#..M.A.E....#..#..#.#',
      '#...........#..#.X#.#',
      '#I..................#',
      '#>>>>>>>>>>>>>>>>>O.#',
      '#...................#',
      '#...K....B.....K....#',
      '#####################'
    ],
    spawns: [[3.5, 2.5], [10.5, 4.5], [4.5, 7.5], [15.5, 7.5]],
    tapis: { x0: 1.5, x1: 17.5, z: 6.5 },
    points: [[5.5, 4.5], [9.5, 5.5], [7.5, 2.5], [15.5, 7.5], [3.5, 5.5]]
  },
  geneve: {
    eclairage: { ambiante: [0x4a1e2a, 0.4], soleil: [0xffc98a, 0.4], appoint: [0xe0523c, 0.35] },
    id: 'geneve', mur: 0x241b2e, titre: "Gen\u00e8ve", resume: "Tenez jusqu'\u00e0 l'aube. La cr\u00e9ature approche.",
    accent: '#e0523c', fond: 0x0d0a12, sol: 0x8a7266, damier: 0x6e564e,
    mode: 'defense',
    plan: [
      '#####################',
      '#......1..2..3.....G#',
      '#...................#',
      '#..M..#.......#..E..#',
      '#..A.............X..#',
      '###I###.......##...##',
      '#>>>>>>>>>>>>>>>>O..#',
      '#...................#',
      '#..K......B......K..#',
      '#####################'
    ],
    spawns: [[5.5, 2.5], [15.5, 2.5], [7.5, 7.5], [13.5, 7.5]],
    tapis: { x0: 1.5, x1: 16.5, z: 6.5 },
    points: [[4.5, 2.5], [16.5, 2.5], [10.5, 4.5], [5.5, 7.5], [15.5, 7.5]]
  },
  orcades: {
    eclairage: { ambiante: [0x4a5560, 0.5], soleil: [0xb8c8cf, 0.6], appoint: [0xb07de0, 0.32] },
    id: 'orcades', mur: 0x1e2a30, titre: "Les Orcades", resume: "D\u00e9montez la Fianc\u00e9e avant qu'elle ne s'\u00e9veille.",
    accent: '#b07de0', fond: 0x0a1014, sol: 0x76868e, damier: 0x66767e,
    mode: 'demontage',
    maree: { z0: 7, z1: 8 },
    plan: [
      '#####################',
      '#..................G#',
      '#..1......2......3..#',
      '#..M..A..####..A..M.#',
      '#...E...X#..#...E...#',
      '###I###.......#######',
      '#>>>>>>>>>>>>>>>>>O.#',
      '#...................#',
      '#..K......B......K..#',
      '#####################'
    ],
    spawns: [[2.5, 4.5], [18.5, 4.5], [5.5, 7.5], [15.5, 7.5]],
    tapis: { x0: 1.5, x1: 17.5, z: 6.5 },
    points: [[2.5, 7.5], [19.5, 1.5], [2.5, 1.5], [18.5, 7.5], [10.5, 1.5]]
  }
};
/* Ordre du roman (récit de Victor) : la création, la mort de William à Genève,
   la chaumière des De Lacey, la seconde créature aux Orcades, la poursuite
   dans les glaces. */

const ORDRE_NIVEAUX = ['labo', 'geneve', 'village', 'orcades', 'banquise'];
const CHAPITRES = {
  labo: 'Chapitre I · Ingolstadt', geneve: 'Chapitre II · Genève', village: 'Chapitre III · La chaumière',
  orcades: 'Chapitre IV · Les Orcades', banquise: 'Chapitre V · Les glaces du pôle'
};
/* Lettres du capitaine Walton à sa sœur, Mme Saville : cadre du roman. Textes
   originaux, inspirés du récit de Victor (Mary Shelley, 1818, domaine public). */
const LETTRES = {
  labo: ['Ingolstadt, tel que me le conte mon hôte',
    'Frankenstein a repris son récit. Il parle d\'une nuit de novembre : deux années de veilles, des charniers visités en secret, et une chandelle presque consumée quand son ouvrage ouvrit un œil terne. Songez, ma sœur, à ce qu\'eût été cette nuit s\'il avait eu des mains pour l\'aider.'],
  geneve: ['Genève, de la même veillée',
    'On lui a écrit la mort de son plus jeune frère, William. Sur la route, un éclair lui a montré une silhouette immense qui se glissait entre les arbres, et il s\'est tu. La servante Justine fut condamnée à sa place. Tenez jusqu\'à l\'aube, dit-il, comme on conseille un équipage dans la tempête.'],
  village: ['La chaumière, selon la créature',
    'Il tient ceci de la bouche même de son œuvre : une chaumière, un vieillard aveugle, son fils, sa fille. L\'être se cachait, coupait du bois la nuit pour les ménager et apprenait leur langue en les écoutant. Quand il se montra, on le chassa. Travaillez sans bruit : ceux qui veillent n\'aiment pas ce qu\'ils ne comprennent pas.'],
  orcades: ['Une île nue, au nord de l\'Écosse',
    'Pressé par la créature, Victor a commencé une compagne pour elle. Une nuit, voyant à la fenêtre le visage de l\'autre qui guettait, il a déchiré l\'ouvrage et jeté ses restes à la mer. La créature a juré d\'être près de lui le soir de ses noces. Je crois qu\'il ne s\'est jamais pardonné ce geste.'],
  banquise: ['Notre navire, pris dans les glaces',
    'Un traîneau a passé au loin, tiré par des chiens. Le lendemain nous avons recueilli un homme à bout de forces : mon hôte. Il poursuit, dit-il, ce qu\'il a lui-même mis au monde jusqu\'au pôle. Les chenaux se ferment, la glace craque : serrons les coudes, ou nous n\'y survivrons pas.']
};
function psWalton(score) {
  if (score < 100) return 'P.-S. — La nuit fut rude : mes hommes disent qu\'on a vu mieux.';
  if (score < 300) return 'P.-S. — Honorable ouvrage ; l\'équipage tient bon.';
  return 'P.-S. — Admirable. Si tous mes marins travaillaient ainsi, je serais déjà au pôle.';
}
let niveauCourant = NIVEAUX.labo;

let PLAN = niveauCourant.plan;
let LARG = PLAN[0].length, HAUT = PLAN.length;
const SOLIDE = new Set(['#', '1', '2', '3', 'M', 'A', 'E', 'X', 'I', 'O', 'K', 'B', 'G']);
const caseA = (gx, gz) => (gx < 0 || gz < 0 || gx >= LARG || gz >= HAUT) ? '#' : PLAN[gz][gx];
// L'eau de la banquise n'est PAS un mur : on doit pouvoir y marcher --
// et y tomber. C'est majMode('glace') qui détecte la noyade, pas la
// collision. estSolide ne gère que les vrais murs/postes.
const estSolide = (gx, gz) => SOLIDE.has(caseA(gx, gz));

let SPAWNS = niveauCourant.spawns;

/* --------------------------- État de la partie --------------------- */
const Jeu = {
  phase: 'lobby',        // lobby | jeu | fin
  temps: REGL.duree,
  score: 0,
  servis: 0,
  rates: 0,
  joueurs: new Map(),    // padId -> joueur
  parJeton: new Map(),   // jeton de session -> joueur, pour la reconnexion
  postes: [],
  tapis: [],             // { objet, x }
  projectiles: [],       // objets en vol
  ausol: [],             // objets tombés, ramassables
  obstacles: [],         // cartons de livraison qui bloquent le passage
  clients: [],
  prochainClient: 3,
  combo: 0,
  dernierServi: -1,
  prochainEvenement: 0,
  rushReste: 0,
  dernierTic: -1,
  salon: '',
  rateSuite: 0,
  intro: 0,               // secondes restantes du carton de chapitre
  monstre: null
};

/* ------------------------------ Objets ------------------------------
   { k:'plante'|'poudre'|'mixture'|'ratee'|'boite'|'brulee', p:plante, r:recette }
--------------------------------------------------------------------- */
function nomObjet(o) {
  if (!o) return '';
  switch (o.k) {
    case 'plante':  return 'Corps — ' + PLANTES[o.p].n;
    case 'poudre':  return 'Membre (' + PLANTES[o.p].n.toLowerCase() + ')';
    case 'mixture': return 'Assemblage — ' + RECETTES[o.r].n;
    case 'ratee':   return 'Assemblage difforme';
    case 'brulee':  return 'Reste calciné';
    case 'boite':   return 'Caisse — ' + RECETTES[o.r].n;
    case 'ticket':  return 'Contrat';
    case 'offrande': return 'Glands, baies et racines';
  }
  return '';
}
function couleurObjet(o) {
  if (!o) return 0xffffff;
  if (o.k === 'offrande') return 0xa0662b;
  if (o.k === 'plante' || o.k === 'poudre') return PLANTES[o.p].c;
  if (o.k === 'ratee') return 0x6b7a72;
  if (o.k === 'brulee') return 0x2b2b2b;
  if (o.k === 'ticket') return 0xf2ead8;
  return RECETTES[o.r].c;
}

/* ============================== AUDIO ==============================
   Tout est synthétisé : aucun fichier à charger, aucune latence de
   téléchargement. Sans retour sonore, une étuve peut brûler sans que
   personne ne s'en aperçoive — c'est le sens de toute cette section.
=================================================================== */
const Son = (function () {
  let ctx = null, maitre = null, actif = true, vol = 0.32;   // vol : gain maître (0-0,6)

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { actif = false; return; }
    ctx = new AC();
    maitre = ctx.createGain();
    maitre.gain.value = actif ? vol : 0;
    // Réverbération de pierre, elle aussi synthétisée, puis un compresseur
    const comp = ctx.createDynamicsCompressor(), rev = ctx.createConvolver(), rg = ctx.createGain();
    const n = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
    rev.buffer = ir; rg.gain.value = 0.16;
    maitre.connect(comp); maitre.connect(rev); rev.connect(rg); rg.connect(comp); comp.connect(ctx.destination);
  }
  function reprendre() {
    init();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  /* Note synthétisée avec enveloppe et glissando optionnel */
  function ton(freq, duree, o) {
    if (!actif) return;
    init();
    if (!ctx) return;
    o = o || {};
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    if (o.vers) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.vers), t + duree);
    const vol = (o.vol === undefined ? 0.5 : o.vol);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, duree * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    osc.connect(g); g.connect(maitre);
    osc.start(t); osc.stop(t + duree + 0.02);
  }

  /* Bruit filtré, pour les matières : poudre, carton, chute */
  function bruit(duree, o) {
    if (!actif) return;
    init();
    if (!ctx) return;
    o = o || {};
    const t = ctx.currentTime;
    const n = Math.floor(ctx.sampleRate * duree);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.value = o.freq || 900;
    f.Q.value = o.q || 1.1;
    const g = ctx.createGain();
    g.gain.value = o.vol === undefined ? 0.35 : o.vol;
    src.connect(f); f.connect(g); g.connect(maitre);
    src.start(t); src.stop(t + duree);
  }

  const apres = (ms, f) => setTimeout(f, ms);

  return {
    reprendre: reprendre,
    sortie: () => ctx ? { ctx: ctx, maitre: maitre } : null,
    muet: (v) => { actif = !v; if (maitre) maitre.gain.value = v ? 0 : vol; },
    volume: () => vol,
    regler: (v) => { vol = Math.max(0.04, Math.min(0.6, v)); if (maitre && actif) maitre.gain.value = vol; },
    estMuet: () => !actif,

    prendre:  () => ton(620, 0.07, { type: 'square', vol: 0.22 }),
    poser:    () => ton(330, 0.09, { type: 'square', vol: 0.2, vers: 260 }),
    refus:    () => ton(150, 0.12, { type: 'sawtooth', vol: 0.18, vers: 110 }),
    pilon:    () => bruit(0.07, { freq: 420, q: 0.8, vol: 0.22 }),
    bulle:    () => ton(240 + Math.random() * 120, 0.06, { type: 'sine', vol: 0.16, vers: 400 }),
    ticket:   () => bruit(0.12, { freq: 2600, q: 0.9, vol: 0.2 }),

    pret: () => { ton(880, 0.1, { vol: 0.4 }); apres(105, () => ton(1320, 0.16, { vol: 0.4 })); },
    brule: () => {
      bruit(0.5, { freq: 380, q: 0.5, vol: 0.4 });
      ton(190, 0.4, { type: 'sawtooth', vol: 0.25, vers: 80 });
    },
    servi: (combo) => {
      const base = 660 * Math.pow(1.06, combo || 0);
      [0, 90, 180].forEach((d, i) => apres(d, () => ton(base * [1, 1.26, 1.5][i], 0.15, { vol: 0.36 })));
    },
    rate: () => { ton(300, 0.18, { type: 'sawtooth', vol: 0.3, vers: 120 }); apres(120, () => ton(180, 0.24, { type: 'sawtooth', vol: 0.26, vers: 90 })); },
    chute: () => { bruit(0.22, { freq: 260, q: 0.7, vol: 0.42 }); ton(120, 0.2, { type: 'square', vol: 0.2, vers: 60 }); },
    lancer: () => ton(300, 0.16, { type: 'sine', vol: 0.26, vers: 780 }),
    atterrit: () => bruit(0.1, { freq: 700, q: 1.2, vol: 0.24 }),
    charge: () => ton(520, 0.05, { type: 'sine', vol: 0.12 }),

    client:  () => { ton(520, 0.09, { vol: 0.22 }); apres(95, () => ton(700, 0.12, { vol: 0.22 })); },
    impatient: () => ton(400, 0.1, { type: 'square', vol: 0.16, vers: 300 }),
    annonce: () => { ton(440, 0.12, { type: 'square', vol: 0.3 }); apres(130, () => ton(587, 0.2, { type: 'square', vol: 0.3 })); },
    panne:   () => { ton(240, 0.3, { type: 'sawtooth', vol: 0.28, vers: 120 }); bruit(0.3, { freq: 300, q: 0.6, vol: 0.2 }); },
    reveil:  () => { bruit(0.55, { freq: 90, q: 0.4, vol: 0.4 }); ton(70, 0.6, { type: 'sawtooth', vol: 0.3, vers: 40 }); },
    apaise:  () => { ton(300, 0.14, { type: 'sine', vol: 0.3 }); apres(120, () => ton(200, 0.3, { type: 'sine', vol: 0.28, vers: 140 })); },
    tonnerre: () => { bruit(0.9, { freq: 70, q: 0.35, vol: 0.35 }); ton(55, 0.8, { type: 'sawtooth', vol: 0.22, vers: 30 }); },

    tic:     () => ton(1000, 0.06, { vol: 0.3 }),
    depart:  () => [0, 140, 280, 460].forEach((d, i) => apres(d, () => ton([440, 554, 659, 880][i], i === 3 ? 0.45 : 0.13, { vol: 0.36 }))),
    fin:     () => [0, 160, 320, 520].forEach((d, i) => apres(d, () => ton([880, 740, 587, 440][i], i === 3 ? 0.7 : 0.16, { vol: 0.34 })))
  };
})();

/* Chaque son grave s'accompagne d'une secousse : un seul endroit à régler */
Object.entries({ brule: 0.45, rate: 0.32, chute: 0.34, panne: 0.6, reveil: 1, tonnerre: 0.22 }).forEach(([k, f]) => {
  const jouer = Son[k]; Son[k] = (...a) => { secouer(f); return jouer(...a); };
});

/* Le navigateur exige un geste avant de laisser sortir du son */
['pointerdown', 'keydown', 'touchstart'].forEach(e =>
  addEventListener(e, () => Son.reprendre(), { once: false }));

/* ============================== RENDU ============================== */
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 160);

/* Vue nettement plus plongeante (≈68° depuis l'horizontale) et cadrage
   calculé pour que le laboratoire remplisse l'écran quel que soit le format. */
const PITCH = 1.07;                      // ≈ 61° : on voit les volumes, les murs bas ne masquent presque rien
const CENTRE = new THREE.Vector3(LARG / 2, 0, HAUT / 2 + 0.2);
/* Caméra de suivi : zoom maximal quand les joueurs sont proches (×2 : une case
   paraît deux fois plus grande), dézoom automatique pour garder TOUS les joueurs
   à l'écran, jamais au-delà des bords du monde. Touche C : plan fixe ⇄ suivi. */
const Cam = { suivre: true, zoom: 1, cx: 0, cz: 0, dFit: 20, zoomMax: 2, marge: 2.5, secousse: 0, decal: -0.42 };
function secouer(f) { Cam.secousse = Math.min(1, Math.max(Cam.secousse, f * ((window.REGLAGES_JEU || {}).secousses === undefined ? 1 : REGLAGES_JEU.secousses))); }
try { Cam.suivre = localStorage.getItem('frankencook_camera') === 'suivi'; } catch (e) {}   // plan fixe par défaut
function appliquerCamera() {
  const d = Cam.dFit / Cam.zoom;
  // Secousse : amortie, et jamais plus de quelques centimètres (lisible sur une TV)
  const t = performance.now() / 1000, q = Cam.secousse * Cam.secousse * 0.22;
  const ox = Math.sin(t * 47) * q, oz = Math.sin(t * 39 + 2) * q;
  camera.position.set(Cam.cx + ox, Math.sin(PITCH) * d, Cam.cz + Cam.decal + Math.cos(PITCH) * d + oz);
  camera.lookAt(Cam.cx + ox, 0, Cam.cz + Cam.decal + oz);
  camera.updateProjectionMatrix();
}
function suivreCamera(dt) {
  let zc = 1, cx = LARG / 2, cz = HAUT / 2 + 0.2;
  const actifs = [];
  Jeu.joueurs.forEach(j => { if (!j.deconnecte) actifs.push(j); });
  if (Cam.suivre && Jeu.phase === 'jeu' && actifs.length) {
    let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
    actifs.forEach(j => { mnx = Math.min(mnx, j.x); mxx = Math.max(mxx, j.x); mnz = Math.min(mnz, j.z); mxz = Math.max(mxz, j.z); });
    const w = (mxx - mnx) + 2 * Cam.marge, h = (mxz - mnz) + 2 * Cam.marge;
    zc = Math.max(1, Math.min(Cam.zoomMax, LARG / w, HAUT / h));
    const visL = LARG / zc, visH = HAUT / zc;
    cx = Math.max(visL / 2, Math.min(LARG - visL / 2, (mnx + mxx) / 2));
    cz = Math.max(visH / 2, Math.min(HAUT - visH / 2, (mnz + mxz) / 2)) + 0.2;
  }
  Cam.secousse = Math.max(0, Cam.secousse - dt * 1.7);
  // Ouverture de chapitre : la caméra part d'un plan serré et recule
  if (Jeu.phase === 'jeu' && Jeu.intro > 0) { zc = 1 + Math.max(0, Jeu.intro - 0.9) * 0.28; cz -= (zc - 1) * 1.6; }
  const k = 1 - Math.exp(-Math.min(dt, 0.1) * 4);       // lissage
  Cam.zoom += (zc - Cam.zoom) * k;
  Cam.cx += (cx - Cam.cx) * k;
  Cam.cz += (cz - Cam.cz) * k;
  appliquerCamera();
}
function basculerCamera() {
  Cam.suivre = !Cam.suivre;
  try { localStorage.setItem('frankencook_camera', Cam.suivre ? 'suivi' : 'fixe'); } catch (e) {}
  annoncer('Caméra : ' + (Cam.suivre ? 'suit les joueurs' : 'plan fixe'), '#c8ff3f');
}

function cadrerCamera() {
  CENTRE.set(LARG / 2, 0, HAUT / 2 + 0.2);
  Cam.zoom = 1; Cam.cx = CENTRE.x; Cam.cz = CENTRE.z;
  ajusterCamera();
}

function ajusterCamera() {
  camera.aspect = innerWidth / innerHeight;
  const marge = 1.03;
  const fov = camera.fov * Math.PI / 180;
  // Emprise projetée du plan une fois incliné, plus la hauteur des décors.
  const demiH = (HAUT * Math.sin(PITCH) + 2.5) / 2 * marge;
  const demiL = (LARG / 2) * marge;
  const distV = demiH / Math.tan(fov / 2);
  const distH = demiL / Math.tan(fov / 2) / camera.aspect;
  const d = Math.max(distV, distH);
  Cam.dFit = d;
  if (!Cam.cx) { Cam.cx = CENTRE.x; Cam.cz = CENTRE.z; }
  appliquerCamera();
}
ajusterCamera();

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.localClippingEnabled = true;     // plans de découpe par matériau (silhouettes)
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const Rendu = creerRendu(renderer);

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  Rendu.dimensionner();
  ajusterCamera();
});

// Ces trois lumières sont réglées par monde (voir `eclairage` sur chaque
// niveau et `appliquerEclairageNiveau()`) : c'est la vraie raison pour
// laquelle un décor différent "sentait" quand même le labo -- l'ambiance
// lumineuse, elle, ne changeait jamais.
const ambiante = new THREE.AmbientLight(0x6a5a8f, 0.5);
scene.add(ambiante);
const soleil = new THREE.DirectionalLight(0xcdd8ff, 0.75);
soleil.position.set(-9, 17, 7);
soleil.castShadow = true;
soleil.shadow.mapSize.set(2048, 2048);
soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.03; soleil.shadow.radius = 3;
const dc = soleil.shadow.camera;
dc.left = -16; dc.right = 16; dc.top = 16; dc.bottom = -16; dc.near = 1; dc.far = 45;
scene.add(soleil);
scene.add(soleil.target);
const appoint = new THREE.DirectionalLight(0x8b3fbf, 0.4);
appoint.position.set(10, 8, -6);
scene.add(appoint, appoint.target);

/* Étiquette texte flottante (sprite : toujours face caméra) */
function etiquette(texte, couleur, echelle) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 64;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(14,11,16,.82)';
  g.beginPath();
  if (g.roundRect) { g.roundRect(4, 12, 248, 40, 10); } else { g.rect(4, 12, 248, 40); }
  g.fill();
  let corps = 30;
  do { g.font = corps + 'px "IM Fell English SC", Georgia, serif'; corps -= 2; } while (g.measureText(texte).width > 236 && corps > 14);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = couleur || '#e8f0ea';
  g.fillText(texte, 128, 33);
  const tex = new THREE.CanvasTexture(cv);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  const e = echelle || 1;
  sp.scale.set(2.0 * e, 0.5 * e, 1);
  sp.renderOrder = 30;
  return surcouche(sp);
}

/* Barre de progression : dessinée sur un canvas, portée par un sprite.
   Un sprite fait toujours face à la caméra et se dessine par-dessus le
   décor, ce qui règle les problèmes de recouvrement. */
function coinsArrondis(g, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.lineTo(x + w - rr, y);
  g.quadraticCurveTo(x + w, y, x + w, y + rr);
  g.lineTo(x + w, y + h - rr);
  g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  g.lineTo(x + rr, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - rr);
  g.lineTo(x, y + rr);
  g.quadraticCurveTo(x, y, x + rr, y);
  g.closePath();
}

const JAUGE_L = 320, JAUGE_H = 56;

function jauge3d(largeur, couleur) {
  const cv = document.createElement('canvas');
  cv.width = JAUGE_L; cv.height = JAUGE_H;
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthTest: false, depthWrite: false
  }));
  sp.scale.set(largeur, largeur * JAUGE_H / JAUGE_L, 1);
  sp.renderOrder = 40;
  surcouche(sp);
  sp.userData = { cv: cv, ctx: cv.getContext('2d'), tex: tex, val: -1, col: -1 };
  sp.visible = false;
  majJauge(sp, 0, couleur);
  return sp;
}

function majJauge(sp, ratio, couleur) {
  const u = sp.userData;
  const r = Math.max(0, Math.min(1, ratio));
  const c = couleur === undefined ? u.col : couleur;
  // On ne redessine que si ça a bougé de façon visible
  if (Math.abs(r - u.val) < 0.004 && c === u.col) return;
  u.val = r; u.col = c;

  const g = u.ctx;
  const hex = '#' + (c < 0 ? 0x3fbf8f : c).toString(16).padStart(6, '0');
  const pad = 5, h = JAUGE_H - pad * 2, w = JAUGE_L - pad * 2, ray = h / 2;

  g.clearRect(0, 0, JAUGE_L, JAUGE_H);

  // Contour sombre, pour détacher la barre de n'importe quel fond
  coinsArrondis(g, 1, 1, JAUGE_L - 2, JAUGE_H - 2, (JAUGE_H - 2) / 2);
  g.fillStyle = 'rgba(6,13,11,.92)';
  g.fill();
  g.lineWidth = 2.5;
  g.strokeStyle = 'rgba(232,240,234,.28)';
  g.stroke();

  // Rail
  coinsArrondis(g, pad, pad, w, h, ray);
  g.fillStyle = '#16241f';
  g.fill();

  // Remplissage, avec une capsule pleinement arrondie même à faible valeur
  if (r > 0.001) {
    const lw = Math.max(h, w * r);
    g.save();
    coinsArrondis(g, pad, pad, w, h, ray);
    g.clip();
    coinsArrondis(g, pad, pad, lw, h, ray);
    const grad = g.createLinearGradient(0, pad, 0, pad + h);
    grad.addColorStop(0, hex);
    grad.addColorStop(1, ombrer(hex, 0.62));
    g.fillStyle = grad;
    g.fill();
    // Reflet supérieur
    coinsArrondis(g, pad + 3, pad + 3, Math.max(0, lw - 6), h * 0.32, h * 0.16);
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.fill();
    g.restore();
  }

  u.tex.needsUpdate = true;
}

function ombrer(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * f);
  const v = Math.round(((n >> 8) & 255) * f);
  const b = Math.round((n & 255) * f);
  return 'rgb(' + r + ',' + v + ',' + b + ')';
}

/* Le personnage lui-même (humanoide) est dans modeles.js. */
const ECH_LARG = 1.14, ECH_HAUT = 1.14;
const RATIO_ECH = ECH_LARG / ECH_HAUT;

/* Visage photo : un disque légèrement basculé vers la caméra.
   Avec une vue plongeante à 68°, un visage plaqué à la verticale serait
   écrasé à quelques pixels ; l'inclinaison le rend lisible en permanence,
   tout en tournant avec le personnage pour garder le sens d'orientation. */
const INCLINAISON_VISAGE = 0.62;   // ≈ 35°

function visagePhoto(photo, couleurHex) {
  const T = 256;
  const cv = document.createElement('canvas');
  cv.width = T; cv.height = T;
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;

  function dessiner(img) {
    const g = cv.getContext('2d');
    g.clearRect(0, 0, T, T);
    g.save();
    g.beginPath();
    g.arc(T / 2, T / 2, T / 2 - 10, 0, Math.PI * 2);
    g.closePath();
    g.clip();
    if (img) {
      const c = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - c) / 2, (img.height - c) / 2, c, c, 0, 0, T, T);
    } else {
      g.fillStyle = '#e8c4a0';
      g.fillRect(0, 0, T, T);
    }
    g.restore();
    // Liseré à la couleur du joueur, pour la lisibilité de loin
    g.beginPath();
    g.arc(T / 2, T / 2, T / 2 - 9, 0, Math.PI * 2);
    g.lineWidth = 12;
    g.strokeStyle = couleurHex;
    g.stroke();
    tex.needsUpdate = true;
  }

  dessiner(null);
  if (photo) {
    const img = new Image();
    img.onload = () => dessiner(img);
    img.src = photo;
  }

  const disque = new THREE.Mesh(
    new THREE.CircleGeometry(0.175, 28),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.85 })
  );
  // Posé tangentiellement à la surface du crâne, le long de la normale
  // du disque, pour qu'aucun bord ne s'enfonce dans la sphère.
  const dist = 0.215, cy = 0;              // repère de la tête
  disque.position.set(0, cy + Math.sin(INCLINAISON_VISAGE) * dist, Math.cos(INCLINAISON_VISAGE) * dist);
  disque.rotation.x = -INCLINAISON_VISAGE;
  return disque;
}

/* Cycle de marche / posture de portage */
function animerHumanoide(g, vitesse, phase, porte) {
  const m = g.userData.membres;
  if (!m) return;
  // Le corps penche dans la course, la tête reste droite ; on cligne des yeux
  const u = g.userData, tt = performance.now() / 1000 + (u.offsetIdle || 0);
  if (u.torse) { u.torse.rotation.x = Math.min(vitesse, 1) * 0.13; u.torse.rotation.z = Math.sin(phase) * 0.05 * Math.min(vitesse, 1); }
  if (u.tete) { u.tete.rotation.z = -Math.sin(phase) * 0.04 * Math.min(vitesse, 1); if (vitesse > 0.95) u.tete.rotation.y *= 0.8; }
  if (u.paupieres && !u.photo) u.paupieres.forEach(p => { p.visible = (tt % 3.7) < 0.11; });
  const amp = Math.min(vitesse, 1);
  m.jambeG.rotation.x = Math.sin(phase) * 0.62 * amp;
  m.jambeD.rotation.x = -Math.sin(phase) * 0.62 * amp;
  if (porte) {
    // Les deux bras tendus devant, léger ballant
    const s = Math.sin(phase) * 0.06 * amp;
    m.brasG.rotation.x = -1.28 + s;
    m.brasD.rotation.x = -1.28 - s;
    m.brasG.rotation.z = 0.3;
    m.brasD.rotation.z = -0.3;
  } else {
    m.brasG.rotation.x = -Math.sin(phase) * 0.5 * amp;
    m.brasD.rotation.x = Math.sin(phase) * 0.5 * amp;
    m.brasG.rotation.z = -0.16;
    m.brasD.rotation.z = 0.16;
  }
  // Respiration et regard au repos : disparaissent dès qu'on se déplace,
  // pour ne jamais interférer avec le cycle de marche.
  const repos = 1 - amp;
  if (repos > 0.01) {
    const t = performance.now() / 1000 + (g.userData.offsetIdle || 0);
    if (g.userData.torse) {
      const resp = 1 + Math.sin(t * 1.15) * 0.02 * repos;
      g.userData.torse.scale.set(resp, 1 + Math.sin(t * 1.15) * 0.012 * repos, resp * 0.9);
    }
    if (g.userData.tete) {
      g.userData.tete.rotation.y = Math.sin(t * 0.45) * 0.16 * repos;
    }
  } else if (g.userData.torse) {
    g.userData.torse.scale.set(1, 1, 0.9);
  }
}

/* ------------------------ Construction du décor --------------------- */
const groupeMonde = new THREE.Group();
scene.add(groupeMonde);

/* Les acteurs (joueurs, créature) survivent au changement de monde : ils
   vivent dans leur propre groupe, que construireMonde() ne purge jamais.
   Sans ça, changer de niveau détruisait les personnages déjà connectés. */
const groupeActeurs = new THREE.Group();
scene.add(groupeActeurs);

/* --------------------------- Ambiance vivante -------------------------
   Purement décoratif : ne touche à aucune règle de jeu. Bougies et
   lanternes qui vacillent, éclairs d'orage occasionnels, vapeur qui
   s'échappe des cuves, arcs de la tour Tesla qui crépitent en continu,
   chauve-souris qui traverse le labo de temps en temps.
------------------------------------------------------------------------- */
const Ambiance = {
  temps: 0,
  flammes: [],                 // { flamme, lumiere, dephasage, base }
  vapeurs: [],                 // { mesh, offset, base, dx, dz }
  prochainEclair: 5 + Math.random() * 6,
  eclairIntensite: 0,
  prochaineChauveSouris: 9 + Math.random() * 10,
  chauveSouris: null
};

const FOND_BASE = new THREE.Color(0x0a0f14);

/* Une flamme = un cœur lumineux + un halo. Seules quelques-unes portent une
   vraie lumière (reelle = true) : chaque lumière dynamique coûte sur tous
   les pixels, alors que le halo est presque gratuit. */
function creerFlamme(couleur, intensite, portee, reelle, taille) {
  const g = vif(new THREE.Group()), k = taille || 1;
  const coeur = vif(new THREE.Mesh(new THREE.SphereGeometry(0.036 * k, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(couleur).lerp(new THREE.Color(0xffffff), 0.12).multiplyScalar(3.4) })));
  coeur.scale.set(1, 2, 1); coeur.position.y = 0.07 * k;
  const h = halo(couleur, 0.95 * k, 0.55); h.position.y = 0.08 * k;
  g.add(coeur, h);
  let lumiere = null;
  if (reelle) { lumiere = new THREE.PointLight(couleur, intensite, portee, 1.8); lumiere.position.y = 0.35; g.add(lumiere); }
  Ambiance.flammes.push({ flamme: coeur, halo: h, lumiere: lumiere, dephasage: Math.random() * 10, base: intensite, k: k });
  return g;
}

function creerVapeur(hauteurBase) {
  const groupe = vif(new THREE.Group());
  for (let i = 0; i < 5; i++) {
    const p = halo(0xbfe8c0, 0.34 + Math.random() * 0.2, 0.32);
    p.material.opacity = 0;
    const dx = (Math.random() - 0.5) * 0.2, dz = (Math.random() - 0.5) * 0.2;
    groupe.add(p);
    Ambiance.vapeurs.push({ mesh: p, offset: Math.random() * 2.4, base: hauteurBase, dx: dx, dz: dz });
  }
  return groupe;
}

function eclatEclair() {
  Ambiance.eclairIntensite = 1;
  if (niveauCourant.mode === 'glace') return;          // pas d'orage au pôle
  setTimeout(() => Son.tonnerre(), 280 + Math.random() * 900);
  if (Math.random() < 0.45) setTimeout(() => { Ambiance.eclairIntensite = 1; }, 110 + Math.random() * 60);
}

function creerChauveSouris() {
  const g = new THREE.Group();
  const corps = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0x0c0c0e }));
  g.add(corps);
  const ailes = [];
  [-1, 1].forEach(s => {
    const aile = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.05, 4), new THREE.MeshBasicMaterial({ color: 0x0c0c0e }));
    aile.rotation.z = s * Math.PI / 2;
    aile.rotation.y = Math.PI / 2;
    aile.position.set(s * 0.16, 0, 0);
    g.add(aile);
    ailes.push(aile);
  });
  g.userData.ailes = ailes;
  g.userData.vol = null;
  g.visible = false;
  scene.add(g);
  return g;
}

function majAmbiance(dt) {
  Ambiance.temps += dt;

  // Le tapis roulant défile en continu, pour qu'on comprenne que ça bouge
  texTapis.offset.x = (texTapis.offset.x - dt * REGL.tapisVitesse) % 1;     // même vitesse que les caisses
  MAT_EAU.uniforms.temps.value += dt;

  // Bougies / lanternes : vacillement organique (fréquences superposées)
  Ambiance.flammes.forEach(f => {
    const t = Ambiance.temps * 9 + f.dephasage;
    const vacille = 0.72 + Math.sin(t) * 0.18 + Math.sin(t * 2.7) * 0.08 + (Math.random() - 0.5) * 0.06;
    const v = Math.max(0.4, vacille);
    f.flamme.scale.set(1, 1.3 + v, 1);
    f.halo.material.opacity = v;
    if (f.lumiere) f.lumiere.intensity = f.base * v;
  });

  // Vapeur des cuves de formol : montée continue, boucle en fondu
  Ambiance.vapeurs.forEach(v => {
    const cycle = 2.4;
    const p = ((Ambiance.temps * 0.35 + v.offset) % cycle) / cycle;
    v.mesh.position.set(v.dx * (1 + p * 0.6), v.base + p * 0.75, v.dz * (1 + p * 0.6));
    v.mesh.material.opacity = Math.sin(p * Math.PI) * 0.35;
  });

  // Arcs de la tour Tesla : rotation + crépitement continus, intensifiés
  // pendant la charge (retour visuel gratuit sur l'état du poste)
  Jeu.postes.forEach(p => {
    if (p.t !== 'etuve' || !p.mesh || !p.mesh.userData.arcs) return;
    const actif = p.etat === 'cuisson' || p.etat === 'pret';
    const charge = p.etat === 'cuisson' ? Math.min(1, p.t0 / REGL.cuisson) : (p.etat === 'pret' ? 1 : 0);
    p.mesh.userData.arcs.forEach((arc) => {
      if (Math.random() < 0.35) { arc.rotation.y = Math.random() * 6.28; arc.rotation.x = (Math.random() - 0.5) * 0.7; arc.scale.setScalar(0.7 + Math.random() * (actif ? 0.9 : 0.3)); }
      arc.material.opacity = Math.random() < (actif ? 0.35 + charge * 0.5 : 0.07) ? 0.6 + Math.random() * 0.4 : 0;
    });
    const lum = p.mesh.userData.lum;
    if (lum) lum.intensity += ((actif ? 3 + charge * 7 * (0.6 + Math.random() * 0.8) : 0.8) - lum.intensity) * 0.5;
  });

  // Éclairs d'orage occasionnels
  Ambiance.prochainEclair -= dt;
  if (Ambiance.prochainEclair <= 0) {
    eclatEclair();
    Ambiance.prochainEclair = 9 + Math.random() * 14;
  }
  Ambiance.eclairIntensite = Math.max(0, Ambiance.eclairIntensite - dt * 4.5);
  // L'éclair passe par le soleil et l'exposition : ombres nettes, aucune lumière en plus
  Rendu.U.eclair.value = Ambiance.eclairIntensite * (niveauCourant.mode === 'glace' ? 0 : 0.75);
  soleil.intensity = (soleil.userData.base || 1) * (1 + Rendu.U.eclair.value * 1.6);
  const cibleAlarme = Jeu.phase === 'jeu' && Jeu.monstre && Jeu.monstre.actif ? 0.75 + Math.sin(Ambiance.temps * 5) * 0.25 : 0;
  Rendu.U.alarme.value += (cibleAlarme - Rendu.U.alarme.value) * Math.min(1, dt * 4);

  // Chauve-souris traversant le labo de temps en temps -- pas sur la
  // banquise, une chauve-souris au-dessus d'un lac gelé n'a pas de sens.
  if (niveauCourant.mode !== 'glace') {
  if (!Ambiance.chauveSouris) Ambiance.chauveSouris = creerChauveSouris();
  const cs = Ambiance.chauveSouris;
  Ambiance.prochaineChauveSouris -= dt;
  if (!cs.userData.vol && Ambiance.prochaineChauveSouris <= 0) {
    const gauche = Math.random() < 0.5;
    cs.userData.vol = {
      t: 0, duree: 5 + Math.random() * 2,
      x0: gauche ? -1.5 : LARG + 1.5, x1: gauche ? LARG + 1.5 : -1.5,
      z0: 2 + Math.random() * (HAUT - 4), z1: 2 + Math.random() * (HAUT - 4),
      h: 4.2 + Math.random() * 1.4
    };
    cs.visible = true;
    Ambiance.prochaineChauveSouris = 14 + Math.random() * 18;
  }
  if (cs.userData.vol) {
    const v = cs.userData.vol;
    v.t += dt;
    const p = Math.min(1, v.t / v.duree);
    cs.position.set(
      v.x0 + (v.x1 - v.x0) * p,
      v.h + Math.sin(Ambiance.temps * 7) * 0.18,
      v.z0 + (v.z1 - v.z0) * p
    );
    cs.rotation.y = Math.atan2(v.x1 - v.x0, v.z1 - v.z0);
    cs.userData.ailes.forEach((aile, i) => {
      aile.rotation.x = Math.sin(Ambiance.temps * 16 + i * Math.PI) * 0.7;
    });
    if (p >= 1) { cs.visible = false; cs.userData.vol = null; }
  }
  }
}

// Texture à chevrons pour le tapis : une seule instance, son décalage
// (offset) est animé en continu dans majAmbiance() pour que le tapis se
// lise clairement comme en mouvement, y compris au lobby.
/* Bruit déterministe (hash), pas des sinus superposés : des sinus, même
   combinés, produisent toujours des courbes lisses et finissent par
   ressembler à des ronds. Un vrai floe de banquise fracturée est
   anguleux et imprévisible -- on a besoin de vraies irrégularités. */
function bruitHash(x) {
  const s = Math.sin(x * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}
function creerTextureTapis() {
  const T = 128, cv = document.createElement('canvas'); cv.width = cv.height = T;
  const g = cv.getContext('2d');
  g.fillStyle = '#5a4636'; g.fillRect(0, 0, T, T);
  for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? 'rgba(255,230,200,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(Math.random() * T, Math.random() * T, 5, 2); }
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, 5, T); g.fillStyle = '#c79a4e'; g.fillRect(5, 0, 9, T); g.fillStyle = 'rgba(255,240,200,.6)'; g.fillRect(6, 0, 2, T);
  // Chevrons : le sens de marche se lit même à l'arrêt
  g.strokeStyle = 'rgba(232,196,120,.5)'; g.lineWidth = 7; g.lineJoin = 'miter';
  g.beginPath(); g.moveTo(56, 30); g.lineTo(80, 64); g.lineTo(56, 98); g.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 4;
  return tex;
}
const texTapis = creerTextureTapis();

function ajouterPoste(p) { Jeu.postes.push(p); return p; }

/* Aide aux nouveaux joueurs : une flèche flotte au-dessus des postes où
   l'objet qu'un joueur porte peut être utile (même test que le libellé
   d'action), tant qu'il n'est pas déjà à portée. Couleur = celle du joueur. */
let texFleche = null;
const LIBELLES_SANS_AIDE = ['', 'Jeter', 'En panne', 'Contrat non lu', 'Maintenir pour lancer'];
function majAides() {
  const t = performance.now() / 1000;
  Jeu.postes.forEach(p => {
    let qui = null;
    if (Jeu.phase === 'jeu') {
      for (const j of Jeu.joueurs.values()) {
        if (!j.objet || j.deconnecte) continue;
        if (Math.hypot(p.centre.x - j.x, p.centre.z - j.z) <= REGL.porteeAction + 0.4) continue;
        if (!LIBELLES_SANS_AIDE.includes(libelleAction(j, p))) { qui = j; break; }
      }
    }
    if (!qui) { if (p.marqueur) p.marqueur.visible = false; return; }
    if (!p.marqueur) {
      if (!texFleche) {
        const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d');
        g.beginPath(); [[34, 8], [62, 8], [62, 44], [84, 44], [48, 88], [12, 44], [34, 44]].forEach(([x, y], n) => n ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
        g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#120d16'; g.stroke(); g.fillStyle = '#fff'; g.fill();
        texFleche = new THREE.CanvasTexture(cv);
      }
      p.marqueur = surcouche(new THREE.Sprite(new THREE.SpriteMaterial({ map: texFleche, transparent: true, depthTest: false })));
      p.marqueur.scale.set(0.5, 0.5, 1); p.marqueur.renderOrder = 48;
      groupeMonde.add(p.marqueur);
    }
    p.marqueur.material.color.set(qui.couleur);
    p.marqueur.visible = true;
    p.marqueur.position.set(p.centre.x, (p.t === 'etuve' || p.t === 'alambic' ? 2.35 : 1.7) + Math.sin(t * 5) * 0.12, p.centre.z);
  });
}
let tablePoste = null;

/* Construit (ou reconstruit) tout le décor du niveau courant. Appelée au
   chargement et à chaque changement de monde depuis le sélecteur. */
/* ---- Sols procéduraux : dalles de labo, pavés de Genève, ardoise des Orcades.
   Dessin 2D pur (testable hors Three.js). L'échelle est de 1 case = P pixels. ---- */
function rngSol(graine) {
  let a = graine >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function teinteSol(hex, k) {            // k < 1 assombrit, k > 1 éclaircit
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * k));
  const b = Math.min(255, Math.round((hex & 255) * k));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function dessinerSol(cv, mode, L, H, base, alt, estSolideFn) {
  const P = 48, SS = 2;
  cv.width = L * P * SS; cv.height = H * P * SS;
  const g = cv.getContext('2d');
  g.scale(SS, SS);
  g.fillStyle = teinteSol(base, 1); g.fillRect(0, 0, L * P, H * P);
  for (let z = 0; z < H; z++) {
    for (let x = 0; x < L; x++) {
      if (estSolideFn && estSolideFn(x, z)) continue;
      const r = rngSol(x * 7919 + z * 104729 + 17);
      const px = x * P, pz = z * P;
      const damier = (x + z) % 2 === 0;
      const teinte = (damier ? alt : base);
      const vari = 0.94 + r() * 0.12;
      if (mode === 'defense') {
        // pavés : 2×2 pierres irrégulières, joints sombres
        const cx = [0, 0.38 + r() * 0.24, 1], cz = [0, 0.38 + r() * 0.24, 1];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          const x0 = px + cx[i] * P, x1 = px + cx[i + 1] * P, z0 = pz + cz[j] * P, z1 = pz + cz[j + 1] * P;
          g.fillStyle = teinteSol(teinte, vari * (0.9 + r() * 0.22));
          g.fillRect(x0 + 1.5, z0 + 1.5, x1 - x0 - 3, z1 - z0 - 3);
          g.fillStyle = 'rgba(255,255,255,0.045)';          // arête éclairée
          g.fillRect(x0 + 1.5, z0 + 1.5, x1 - x0 - 3, 1.5);
        }
        g.fillStyle = 'rgba(0,0,0,0.38)';                    // joints
        g.fillRect(px + cx[1] * P - 1, pz, 2.5, P); g.fillRect(px, pz + cz[1] * P - 1, P, 2.5);
        g.fillRect(px, pz, P, 2); g.fillRect(px, pz, 2, P);
      } else if (mode === 'demontage') {
        // grandes dalles d'ardoise, fissures, plaques d'humidité
        g.fillStyle = teinteSol(teinte, vari);
        g.fillRect(px + 1, pz + 1, P - 2, P - 2);
        g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(px + 1, pz + 1, P - 2, 2);
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2; g.strokeRect(px + 1, pz + 1, P - 2, P - 2);
        if (r() < 0.45) {                                     // fissure
          g.strokeStyle = 'rgba(0,0,0,0.42)'; g.lineWidth = 1.2; g.beginPath();
          let fx = px + r() * P, fz = pz;
          g.moveTo(fx, fz);
          for (let s = 0; s < 4; s++) { fx += (r() - 0.5) * 14; fz += P / 4; g.lineTo(fx, Math.min(pz + P, fz)); }
          g.stroke();
        }
        if (r() < 0.35) {                                     // humidité
          g.fillStyle = 'rgba(70,120,150,' + (0.05 + r() * 0.05) + ')';
          g.beginPath(); g.ellipse(px + P * (0.3 + r() * 0.4), pz + P * (0.3 + r() * 0.4), P * (0.18 + r() * 0.2), P * (0.12 + r() * 0.14), r() * 3, 0, 6.3); g.fill();
        }
      } else {
        // dalles de laboratoire : bord biseauté, joint, griffures, taches
        g.fillStyle = teinteSol(teinte, vari);
        g.fillRect(px + 1, pz + 1, P - 2, P - 2);
        g.fillStyle = 'rgba(255,255,255,0.055)'; g.fillRect(px + 1, pz + 1, P - 2, 1.5); g.fillRect(px + 1, pz + 1, 1.5, P - 2);
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(px + 1, pz + P - 2.5, P - 2, 1.5); g.fillRect(px + P - 2.5, pz + 1, 1.5, P - 2);
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1.6; g.strokeRect(px + 0.8, pz + 0.8, P - 1.6, P - 1.6);
        for (let k = 0; k < 3; k++) {                          // griffures
          if (r() > 0.5) continue;
          g.strokeStyle = 'rgba(255,255,255,' + (0.03 + r() * 0.04) + ')'; g.lineWidth = 1;
          g.beginPath(); const sx = px + 4 + r() * (P - 12), sz = pz + 4 + r() * (P - 12);
          g.moveTo(sx, sz); g.lineTo(sx + (r() - 0.5) * 16, sz + (r() - 0.5) * 16); g.stroke();
        }
        if (r() < 0.12) {                                      // tache
          g.fillStyle = 'rgba(30,70,45,0.10)'; g.beginPath();
          g.ellipse(px + P * 0.5, pz + P * 0.5, P * (0.14 + r() * 0.2), P * (0.1 + r() * 0.16), r() * 3, 0, 6.3); g.fill();
        }
      }
      // grain fin
      for (let k = 0; k < 14; k++) {
        g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
        g.fillRect(px + r() * P, pz + r() * P, 1.5, 1.5);
      }
    }
  }
  // Ombre d'occlusion au pied des murs et des postes : ancre les objets au sol
  if (estSolideFn) {
    for (let z = 0; z < H; z++) for (let x = 0; x < L; x++) {
      if (estSolideFn(x, z)) continue;
      const px = x * P, pz = z * P, e = 20, a = 0.42;
      const bord = (cond, x0, z0, x1, z1, w, h) => {
        if (!cond) return;
        const gr = g.createLinearGradient(x0, z0, x1, z1);
        gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(Math.min(x0, x1), Math.min(z0, z1), w, h);
      };
      bord(estSolideFn(x - 1, z), px, pz, px + e, pz, e, P);
      bord(estSolideFn(x + 1, z), px + P, pz, px + P - e, pz, e, P);
      bord(estSolideFn(x, z - 1), px, pz, px, pz + e, P, e);
      bord(estSolideFn(x, z + 1), px, pz + P, px, pz + P - e, P, e);
    }
  }
  return cv;
}

function texCanvas(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  t.jetable = true;       // libérée à la reconstruction du monde
  return t;
}
/* Qualité graphique (touche V) : élevée → moyenne → économe. En plus de ce
   choix, la résolution s'adapte seule si la machine peine (voir rendu.js). */
const Qualite = { haute: true };
const hemisphere = new THREE.HemisphereLight(0x9fb4ff, 0x241a20, 1);
scene.add(hemisphere);
Rendu.surNiveau = (q) => {
  if (soleil.shadow.mapSize.x !== q.ombres) { soleil.shadow.mapSize.set(q.ombres, q.ombres); if (soleil.shadow.map) { soleil.shadow.map.dispose(); soleil.shadow.map = null; } }
};
(function qualiteInitiale() {
  let n = new URLSearchParams(location.search).get('qualite');
  if (!n) try { n = localStorage.getItem('frankencook_qualite3'); } catch (e) {}
  if (!NIVEAUX_QUALITE[n]) {
    // Première visite : on lit la puce graphique pour partir du bon pied
    n = 'haute';
    try {
      const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
      const nom = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
      if (/Mali|Adreno|PowerVR|Intel(?!.*Arc)|SwiftShader|llvmpipe/i.test(nom)) n = 'moyenne';
    } catch (e) {}
  }
  Rendu.niveau(n);
})();
function basculerQualite() {
  const suite = { haute: 'moyenne', moyenne: 'economie', economie: 'haute' }[Rendu.nomNiveau()];
  Rendu.niveau(suite);
  try { localStorage.setItem('frankencook_qualite3', suite); } catch (e) {}
  annoncer('Qualité graphique : ' + NIVEAUX_QUALITE[suite].nom, '#c8ff3f');
}

/* ===================================================================================
   EFFETS (qualité « élevée ») : indicateurs sur les postes, silhouette des joueurs
   derrière les murs, décor du pourtour, particules et animations. Chaque partie est
   protégée : en cas d'erreur, les effets se coupent seuls et le jeu continue.
   ================================================================================== */
const Fx = { ok: true, groupe: new THREE.Group(), actifs: [], libres: [], horloge: 0, tex: null };
scene.add(Fx.groupe);

function creerTexturesFx() {
  const mk = (taille, dessiner) => {
    const cv = document.createElement('canvas'); cv.width = taille; cv.height = taille;
    dessiner(cv.getContext('2d'), taille);
    return new THREE.CanvasTexture(cv);
  };
  const disque = mk(64, (g, T) => {
    const gr = g.createRadialGradient(T / 2, T / 2, 2, T / 2, T / 2, T / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, T, T);
  });
  const rond = (couleur) => (g, T) => {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(T / 2 + 2, T / 2 + 4, T * 0.42, 0, 6.3); g.fill();
    g.fillStyle = couleur; g.beginPath(); g.arc(T / 2, T / 2, T * 0.42, 0, 6.3); g.fill();
    g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke();
  };
  const alerte = mk(96, (g, T) => {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(T / 2 + 2, 10); g.lineTo(T - 6, T - 12); g.lineTo(10, T - 12); g.closePath(); g.fill();
    g.fillStyle = '#e0323c'; g.beginPath(); g.moveTo(T / 2, 6); g.lineTo(T - 8, T - 16); g.lineTo(8, T - 16); g.closePath(); g.fill();
    g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.fillText('!', T / 2, T - 26);
  });
  const pret = mk(96, (g, T) => {
    rond('#2fae7a')(g, T);
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(T * 0.3, T * 0.52); g.lineTo(T * 0.45, T * 0.66); g.lineTo(T * 0.72, T * 0.36); g.stroke();
  });
  const maintenir = mk(96, (g, T) => {
    rond('#f0b429')(g, T);
    g.fillStyle = '#10161a'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.fillText('B', T / 2, T * 0.64);
  });
  return { disque: disque, alerte: alerte, pret: pret, maintenir: maintenir };
}

const PRESETS_FX = {
  vapeur:    { coul: 0xe8f0f4, t0: 0.22, t1: 0.75, vie: [0.9, 1.4], vy: [0.5, 0.9], derive: 0.18, opa: 0.42, add: false, g: 0 },
  fumee:     { coul: 0x25252b, t0: 0.28, t1: 0.95, vie: [1.0, 1.6], vy: [0.6, 1.0], derive: 0.22, opa: 0.62, add: false, g: 0 },
  etincelle: { coul: 0xd8b0ff, t0: 0.12, t1: 0.04, vie: [0.35, 0.6], vy: [1.2, 2.2], derive: 1.0, opa: 0.95, add: true, g: -5 },
  poussiere: { coul: 0xb9a78a, t0: 0.12, t1: 0.32, vie: [0.35, 0.5], vy: [0.2, 0.45], derive: 0.45, opa: 0.42, add: false, g: 0 },
  colere:    { coul: 0xe0523c, t0: 0.14, t1: 0.42, vie: [0.6, 0.9], vy: [0.5, 0.8], derive: 0.3, opa: 0.55, add: false, g: 0 },
  confetti:  { coul: 0xffffff, t0: 0.17, t1: 0.05, vie: [0.6, 1.1], vy: [2.4, 4.6], derive: 1.9, opa: 1, add: true, g: -7.5 },
  bulle:     { coul: 0x9fef5f, t0: 0.08, t1: 0.17, vie: [0.5, 0.8], vy: [0.6, 1.0], derive: 0.25, opa: 0.85, add: true, g: 0 }
};
function creerPoolFx(n) {
  Fx.tex = creerTexturesFx();
  for (let i = 0; i < n; i++) {
    const m = new THREE.SpriteMaterial({ map: Fx.tex.disque, transparent: true, depthWrite: false, opacity: 0 });
    const sp = new THREE.Sprite(m);
    sp.visible = false; sp.renderOrder = 40;
    Fx.groupe.add(sp);
    Fx.libres.push({ sp: sp, vie: 0, vie0: 1, vx: 0, vy: 0, vz: 0, pr: null });
  }
}
const hasard = (a, b) => a + Math.random() * (b - a);
function emettre(type, x, y, z) {
  const pr = PRESETS_FX[type], e = Fx.libres.pop();
  if (!pr || !e) return;
  e.pr = pr; e.vie0 = e.vie = hasard(pr.vie[0], pr.vie[1]);
  e.vx = hasard(-1, 1) * pr.derive; e.vz = hasard(-1, 1) * pr.derive; e.vy = hasard(pr.vy[0], pr.vy[1]);
  e.sp.material.color.setHex(pr.coul);
  e.sp.material.blending = pr.add ? THREE.AdditiveBlending : THREE.NormalBlending;
  e.sp.position.set(x, y, z);
  e.sp.scale.set(pr.t0, pr.t0, 1);
  e.sp.material.opacity = 0; e.sp.visible = true;
  Fx.actifs.push(e);
}
function majFx(dt) {
  for (let i = Fx.actifs.length - 1; i >= 0; i--) {
    const e = Fx.actifs[i], pr = e.pr;
    e.vie -= dt;
    if (e.vie <= 0) { e.sp.visible = false; Fx.libres.push(e); Fx.actifs.splice(i, 1); continue; }
    const t = 1 - e.vie / e.vie0;
    e.vy += pr.g * dt;
    e.sp.position.x += e.vx * dt; e.sp.position.y = Math.max(0.05, e.sp.position.y + e.vy * dt); e.sp.position.z += e.vz * dt;
    const tail = pr.t0 + (pr.t1 - pr.t0) * t;
    e.sp.scale.set(tail, tail, 1);
    e.sp.material.opacity = pr.opa * Math.min(1, t * 6) * Math.min(1, (1 - t) * 2.2);
  }
}
function gerbe(c, couleur) {
  if (!Fx.ok || !Fx.tex) return;
  for (let k = 0; k < 26; k++) { emettre('confetti', c.x + hasard(-0.3, 0.3), 1.2, c.z + hasard(-0.2, 0.2)); const e = Fx.actifs[Fx.actifs.length - 1]; if (e) e.sp.material.color.setHex(k % 3 ? couleur : 0xffe6a0).multiplyScalar(2); }
}
function effetRamassage(j) {
  if (!Fx.ok || !Qualite.haute) return;
  j.rebond = 0.32;
  for (let k = 0; k < 3; k++) emettre('poussiere', j.x + hasard(-0.2, 0.2), 0.12, j.z + hasard(-0.2, 0.2));
  for (let k = 0; k < 2; k++) emettre('etincelle', j.x, 1.2, j.z);
}
function animerJoueursFx(dt) {
  Jeu.joueurs.forEach(j => {
    if (!j.mesh) return;
    let kx = 1, ky = 1;
    if (j.rebond > 0) {                           // écrasement puis étirement
      j.rebond = Math.max(0, j.rebond - dt);
      const t = 1 - j.rebond / 0.32, k = Math.sin(t * Math.PI * 2) * (1 - t);
      kx = 1 + 0.16 * k; ky = 1 - 0.2 * k;
    }
    j.mesh.scale.set(ECH_LARG * kx, ECH_HAUT * ky, ECH_LARG * kx);
    const hc = Jeu.phase === 'jeu' ? hauteurCachee(j) : 0;
    if (hc > 0 && j.mesh.userData.planFantome) j.mesh.userData.planFantome.constant = hc;
    fantomesDe(j).forEach(f => { f.visible = hc > 0; });
    const vit = Math.hypot(j.x - (j.xPrec === undefined ? j.x : j.xPrec), j.z - (j.zPrec === undefined ? j.z : j.zPrec)) / Math.max(dt, 1e-3);
    j.xPrec = j.x; j.zPrec = j.z;
    j.fxT = (j.fxT || 0) - dt;
    if (Jeu.phase === 'jeu' && vit > 2.6 && j.fxT <= 0) { emettre('poussiere', j.x, 0.1, j.z); j.fxT = 0.17; }
  });
}
function emissionsFx(dt) {
  Jeu.postes.forEach(p => {
    p.fxT = (p.fxT || 0) - dt;
    if (p.fxT > 0 || !p.centre) return;
    const cx = p.centre.x + hasard(-0.2, 0.2), cz = p.centre.z + hasard(-0.2, 0.2);
    if (p.t === 'etuve' && p.objet && !(p.panne > 0)) {
      if (p.etat === 'cuisson') { emettre('etincelle', cx, 1.3, cz); if (Math.random() < 0.45) emettre('vapeur', cx, 1.4, cz); p.fxT = 0.2; }
      else if (p.etat === 'brule') { emettre('fumee', cx, 1.4, cz); p.fxT = 0.1; }
      else if (p.etat === 'pret') {
        const reste = 1 - (p.t0 - REGL.cuisson) / REGL.fenetrePrete;
        if (reste < 0.4) { emettre('fumee', cx, 1.4, cz); p.fxT = 0.25; }
      }
    } else if (p.t === 'alambic' && p.prog > 0 && !p.sortie) {
      emettre('bulle', cx, 1.15, cz); p.fxT = 0.14;
    } else if (p.t === 'mortier' && p.objet && p.objet.k === 'plante' && p.prog > 0) {
      emettre('poussiere', cx, 1.05, cz); p.fxT = 0.18;
    }
  });
  Jeu.clients.forEach(cl => {
    if (!cl.mesh) return;
    if (cl.reste / cl.total < 0.3) {
      cl.fxT = (cl.fxT || 0) - dt;
      if (cl.fxT <= 0) { emettre('colere', cl.mesh.position.x + hasard(-0.15, 0.15), 2.3, cl.mesh.position.z); cl.fxT = 0.33; }
    }
  });
}
/* Pastille d'état au-dessus des machines : « ! » (va brûler / en panne), ✓ (à prendre),
   B (maintenir B pour travailler). */
function majIndicateurs(dt) {
  Jeu.postes.forEach(p => {
    if (p.t !== 'etuve' && p.t !== 'alambic' && p.t !== 'mortier') return;
    let etat = null;
    if (p.panne > 0) etat = 'alerte';
    else if (p.t === 'etuve') {
      if (p.objet) {
        if (p.etat === 'brule') etat = 'alerte';
        else if (p.etat === 'pret') etat = (1 - (p.t0 - REGL.cuisson) / REGL.fenetrePrete) < 0.4 ? 'alerte' : 'pret';
      }
    } else if (p.t === 'alambic') {
      if (p.sortie) etat = 'pret';
      else if (p.contenu.length >= 2 && !(p.prog > 0)) etat = 'maintenir';
    } else if (p.objet) {
      if (p.objet.k === 'poudre') etat = 'pret';
      else if (p.objet.k === 'plante' && !(p.prog > 0)) etat = 'maintenir';
    }
    if (etat === 'maintenir') {                    // seulement si quelqu'un est près : pas de bruit visuel inutile
      let pres = false;
      Jeu.joueurs.forEach(j => { if (Math.hypot(j.x - p.centre.x, j.z - p.centre.z) < 4) pres = true; });
      if (!pres) etat = null;
    }
    if (!p.indic) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: Fx.tex.pret, transparent: true, depthTest: false, depthWrite: false }));
      surcouche(sp); sp.renderOrder = 50; sp.visible = false; sp.scale.set(0.62, 0.62, 1);
      groupeMonde.add(sp); p.indic = sp;
    }
    const sp = p.indic;
    if (!etat) { sp.visible = false; return; }
    if (p.etatIndic !== etat) { sp.material.map = Fx.tex[etat]; p.etatIndic = etat; }
    sp.visible = true;
    sp.position.set(p.centre.x, 2.35 + Math.sin(Fx.horloge * 5 + p.centre.x) * 0.06, p.centre.z);
    const pulse = etat === 'alerte' ? 0.62 * (1 + 0.16 * Math.sin(Fx.horloge * 12)) : 0.62;
    sp.scale.set(pulse, pulse, 1);
  });
}
function masquerFx() {
  while (Fx.actifs.length) { const e = Fx.actifs.pop(); e.sp.visible = false; Fx.libres.push(e); }
  Jeu.postes.forEach(p => { if (p.indic) p.indic.visible = false; });
  Jeu.joueurs.forEach(j => { if (j.mesh) { j.mesh.scale.set(ECH_LARG, ECH_HAUT, ECH_LARG); fantomesDe(j).forEach(f => { f.visible = false; }); } });
}
function effetsFrame(dt) {
  if (!Fx.ok) return;
  try {
    if (!Qualite.haute) { masquerFx(); return; }
    if (!Fx.tex) creerPoolFx(220);
    Fx.horloge += dt;
    animerJoueursFx(dt);
    if (Jeu.phase === 'jeu') { emissionsFx(dt); majIndicateurs(dt); }
    else Jeu.postes.forEach(p => { if (p.indic) p.indic.visible = false; });
    majFx(dt);
  } catch (e) {
    Fx.ok = false;
    console.warn('Effets désactivés :', e);
    try { masquerFx(); } catch (e2) {}
  }
}

/* Silhouette des joueurs cachés. Copie de chaque pièce du personnage, dessinée PAR-DESSUS
   le reste (depthTest désactivé) mais DÉCOUPÉE par un plan horizontal (clippingPlanes) à la
   hauteur exacte que l'obstacle cache : seule cette partie-là est teintée. Aucune comparaison
   de profondeur. (La première version utilisait depthFunc = GreaterDepth ; un test WebGL a
   montré qu'avec deux shaders différents la copie passe sur TOUT le modèle, même avec un
   polygonOffset de -4.) Enfant de la pièce d'origine : suit toutes les animations. */
function ajouterSilhouette(racine, couleurHex, liste, plan) {
  try {
    const c = parseInt(String(couleurHex).replace('#', ''), 16);
    const pieces = [];
    racine.traverse(o => { if (o.isMesh && !o.userData.fantome) pieces.push(o); });
    pieces.forEach(o => {
      const f = new THREE.Mesh(o.geometry, new THREE.MeshBasicMaterial({
        color: c, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false,
        clippingPlanes: [plan]
      }));
      f.userData.fantome = true; f.renderOrder = 60; f.visible = false;
      o.add(f);
      if (liste) liste.push(f);
    });
  } catch (e) { console.warn('Silhouette indisponible :', e); }
}
const TAN_PITCH = Math.tan(PITCH);
/* Hauteur (unités du monde) sous laquelle le corps du joueur est caché par l'obstacle situé
   juste au sud (côté caméra) ; 0 si rien n'est caché. Le rayon vers la caméra monte de
   tan(angle) par unité de distance : un obstacle de hauteur H, à distance horizontale d du
   point, cache ce point s'il est plus bas que H − d·tan(angle). Mur = 1,5 ; poste ≈ 1,0.
   On retire 0,2 à la distance : la face avant du corps est plus près du mur que son centre. */
function hauteurCachee(j) {
  const gz = Math.floor(j.z);
  let meilleure = 0;
  for (const dx of [-0.28, 0, 0.28]) {
    const cx = Math.floor(j.x + dx), cz = gz + 1;
    if (!estSolide(cx, cz)) continue;
    const H = caseA(cx, cz) === '#' ? hauteurMur(cx, cz) + 0.12 : 1.0;
    const d = Math.max(0, cz - j.z - 0.2);
    meilleure = Math.max(meilleure, H - TAN_PITCH * d);
  }
  return meilleure > 0.03 ? meilleure : 0;
}
function fantomesDe(j) {
  const l = (j.mesh && j.mesh.userData.fantomes) || [];
  return (j.accessoire && j.accessoire.userData.fantomes) ? l.concat(j.accessoire.userData.fantomes) : l;
}

function construireMonde() {
  Jeu.dejaJoue = false;   // monde tout neuf : rien à remettre à zéro au prochain départ
  // Purge du monde précédent (les matières partagées sont conservées)
  for (let i = groupeMonde.children.length - 1; i >= 0; i--) {
    const o = groupeMonde.children[i];
    groupeMonde.remove(o);
    o.traverse(n => {
      if (n.isSprite) { if (n.material.map && n.material.map !== texHaloFx && n.material.map !== texFleche && !(Fx.tex && Object.values(Fx.tex).includes(n.material.map))) n.material.map.dispose(); n.material.dispose(); return; }
      if (n.geometry) n.geometry.dispose();
      if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => {
        if (m.userData.partage) return;
        [m.map, m.normalMap].forEach(t => { if (t && t.jetable) t.dispose(); });
        m.dispose();
      });
    });
  }
  Jeu.postes.length = 0; flottants.length = 0;
  Ambiance.flammes.length = 0; Ambiance.vapeurs.length = 0;
  Mode.derive.length = 0;
  while (Fx.actifs.length) { const e = Fx.actifs.pop(); e.sp.visible = false; Fx.libres.push(e); }

  const fixe = new THREE.Group();          // tout ce qui ne bougera jamais : fusionné à la fin
  construireSol(fixe); construireMurs(fixe); construireTapis(fixe); construireExterieur(fixe); construireDecorFond(fixe);

  let nTesla = 0, nCuve = 0;
  for (let z = 0; z < HAUT; z++) for (let x = 0; x < LARG; x++) {
    const c = PLAN[z][x], cx = x + 0.5, cz = z + 0.5;
    let m = null, poste = null, nom = null;
    if (c === '1' || c === '2' || c === '3') {
      const p = +c - 1;
      m = Modeles.tombe(p, PLANTES[p].c, x + z * 7);
      const f = creerFlamme(PLANTES[p].c, 0, 0, false, 0.9); f.position.set(-0.3, 0.2, 0.32); m.add(f);
      poste = { t: 'etagere', p: p }; nom = [PLANTES[p].n, '#' + PLANTES[p].c.toString(16).padStart(6, '0'), 1.5];
    } else if (c === 'M') {
      m = Modeles.table();
      const l = creerFlamme(0xffb860, 0, 0, false, 1.1); l.position.set(0.35, 1.12, -0.35); m.add(l);
      poste = { t: 'mortier', objet: null, prog: 0, panne: 0 }; nom = ['Découpe', '#ffd9a0', 1.7];
    } else if (c === 'A') {
      m = Modeles.cuve(); m.add(creerVapeur(1.7));
      if (nCuve++ < 2) { const l = new THREE.PointLight(0x7dffb0, 2.4, 4.5, 1.8); l.position.set(0, 1.1, 0.55); vif(l); m.add(l); }
      poste = { t: 'alambic', contenu: [], sortie: null, prog: 0 }; nom = ['Formol', '#a8ffc8', 1.9];
    } else if (c === 'E') {
      m = Modeles.tesla();
      if (nTesla++ < 2) { const l = new THREE.PointLight(0xa070ff, 1, 6, 1.7); l.position.set(0, 1.75, 0.2); vif(l); m.add(l); m.userData.lum = l; }
      const lampe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), new THREE.MeshBasicMaterial({ color: 0x2a2430 }));
      lampe.position.set(cx + 0.36, 0.66, cz + 0.38); groupeMonde.add(lampe);
      poste = { t: 'etuve', objet: null, etat: 'vide', t0: 0, panne: 0, lampe: lampe }; nom = ['Tour Tesla', '#cdb0ff', 2.0];
    } else if (c === 'G') { m = Modeles.panier(); poste = { t: 'panier' }; nom = ['Glands & baies', '#e8c070', 1.05];
    } else if (c === 'X') { m = Modeles.fosse(); poste = { t: 'poubelle' }; nom = ['Restes', '#ff9a86', 1.05];
    } else if (c === 'I') { m = Modeles.trappe(); poste = { t: 'passe' }; nom = ['Trappe', '#d8ff7a', 1.9];
    } else if (c === 'O') { m = Modeles.reception(); poste = { t: 'table', pile: [] }; nom = ['Réception', '#f0ead8', 1.55];
    } else if (c === 'K') { m = Modeles.portail(); if (niveauCourant.mode !== 'glace') { const pl = Modeles.piliers(); pl.position.set(cx, 0, cz); fixe.add(pl); } poste = { t: 'comptoir', client: null };
    } else if (c === 'B') { m = Modeles.tableau(); poste = { t: 'tableau', fiches: [] }; nom = ['Contrats', '#ffd070', 1.95]; }
    if (!m) continue;
    fusionner(m);
    m.position.set(cx, 0, cz);
    m.traverse(o => { if (o.isMesh && !o.material.transparent) { o.castShadow = true; o.receiveShadow = true; } });
    groupeMonde.add(m);
    Object.assign(poste, { gx: x, gz: z, mesh: m, centre: new THREE.Vector3(cx, 0, cz), ancre: new THREE.Vector3(cx, 1.28, cz) });
    if (nom) { poste.nom = etiquette(nom[0], nom[1], 0.62); poste.nom.position.set(cx - (cx > LARG - 2 ? 0.45 : 0) + (cx < 2 ? 0.4 : 0), nom[2], cz); groupeMonde.add(poste.nom); }
    ajouterPoste(poste);
  }

  /* Jauges, objets posés et anneaux de visée */
  Jeu.postes.forEach(p => {
    if (p.t === 'mortier' || p.t === 'alambic' || p.t === 'etuve') {
      p.jauge = jauge3d(0.95, 0x3fbf8f);
      p.jauge.position.set(p.centre.x, 2.0, p.centre.z);
      groupeMonde.add(p.jauge);
    }
    p.visuels = new THREE.Group();
    groupeMonde.add(p.visuels);
    p.surbrillance = new THREE.Mesh(
      new THREE.RingGeometry(0.77, 0.87, 4, 1, Math.PI / 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    );
    p.surbrillance.rotation.x = -Math.PI / 2;
    p.surbrillance.position.set(p.centre.x, 0.05, p.centre.z);
    p.surbrillance.visible = false;
    groupeMonde.add(p.surbrillance);
  });

  tablePoste = Jeu.postes.find(p => p.t === 'table');
  construireDecorNiveau(fixe);
  fusionner(fixe); groupeMonde.add(fixe);
  appliquerAtmosphere();
  cadrerCamera();
  renderer.compile(scene, camera);         // pas de saccade à la première image
}

/* Les noms des postes s'effacent dès qu'on connaît le labo : visibles à
   l'ouverture, puis seulement quand un joueur s'approche. */
function majNoms(dt) {
  const debut = Jeu.phase !== 'jeu' || (REGL.duree - Jeu.temps) < 25;
  Jeu.postes.forEach(p => {
    if (!p.nom) return;
    let pres = debut;
    if (!pres) for (const j of Jeu.joueurs.values()) if (Math.hypot(j.x - p.centre.x, j.z - p.centre.z) < 1.9) { pres = true; break; }
    if (p.jauge && p.jauge.visible) pres = false;
    const m = p.nom.material; m.opacity += ((pres ? 1 : 0) - m.opacity) * Math.min(1, dt * 7); p.nom.visible = m.opacity > 0.02;
  });
}

/* --------------------- Représentation d'un objet -------------------- */
function meshObjet(o) {
  const g = new THREE.Group();
  const c = couleurObjet(o);
  if (o.k === 'plante') {
    // Corps enroulé dans son linceul, ruban à la couleur du donneur
    const toile = 0xe8dec6;
    g.add(pose(sph(0.13, toile, 0.95, 0, 1.75, 0.85, 1), 0.03, 0.14, 0), pose(sph(0.1, toile, 0.95), -0.27, 0.15, 0), pose(sph(0.075, toile, 0.95, 0, 1.5, 0.8, 1), 0.27, 0.11, 0));
    [-0.13, 0.0, 0.18].forEach((x, i) => g.add(pose(tore(0.122 - Math.abs(x - 0.02) * 0.12, i === 1 ? 0.03 : 0.013, i === 1 ? c : 0xb09a70, 0.8), x, 0.14, 0, 0, ROT90, 0)));
    g.add(pose(sph(0.035, c, 0.4), 0.0, 0.27, 0.03));

  } else if (o.k === 'poudre') {
    // Membre découpé, bandé, teinté du donneur d'origine
    const membre = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.3, 10), mat(0xcfc9b8, 0.85));
    membre.rotation.z = Math.PI / 2.4;
    membre.position.y = 0.16;
    g.add(membre);
    for (let k = 0; k < 3; k++) {
      const bande = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 6, 12), mat(0x8f8a78, 0.9));
      bande.rotation.y = Math.PI / 2.4;
      bande.position.set(-0.09 + k * 0.09, 0.16 + k * 0.008, 0);
      g.add(bande);
    }
    const os = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 10), mat(0xe8e0cf, 0.6));
    os.rotation.z = Math.PI / 2.4;
    os.position.set(0.19, 0.235, 0.075);
    g.add(os);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.01), mat(c, 0.55));
    tag.position.set(-0.17, 0.09, -0.05);
    tag.rotation.y = 0.4;
    g.add(tag);

  } else if (o.k === 'offrande') {
    const coupe = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.12, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x7a5a2e, roughness: 0.95, side: THREE.DoubleSide }));
    coupe.position.y = 0.12;
    g.add(coupe);
    for (let k = 0; k < 5; k++) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(k % 2 ? 0x7a1f3d : 0xa0662b, 0.6));
      fruit.position.set(Math.cos(k * 1.3) * 0.07, 0.19 + (k % 2) * 0.02, Math.sin(k * 1.3) * 0.07);
      g.add(fruit);
    }

  } else if (o.k === 'mixture' || o.k === 'ratee') {
    // Bocal de formol : verre cylindrique cerclé de fer, spécimen flottant
    const verre = new THREE.MeshStandardMaterial({
      color: 0xb9d9a0, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42, side: THREE.DoubleSide
    });
    const bocal = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.135, 0.32, 16, 1, true), verre);
    bocal.position.y = 0.22;
    const fond = new THREE.Mesh(new THREE.CircleGeometry(0.125, 16), mat(0x9fb896, 0.3));
    fond.rotation.x = -Math.PI / 2;
    fond.position.y = 0.06;
    const couvercle = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.02, 8, 20), mat(C_LAITON, 0.3, 0.9)); couvercle.rotation.x = ROT90;
    couvercle.position.y = 0.395;
    g.add(bocal, fond, couvercle);
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.12, 0.24, 16), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.8 }));
    liq.position.y = 0.19; g.add(liq);
    const specimen = new THREE.Mesh(new THREE.IcosahedronGeometry(0.072, 1), mat(0xe8d8c0, 0.5));
    specimen.position.y = 0.22;
    specimen.rotation.set(0.4, 0.6, 0.2);
    g.add(specimen);

  } else if (o.k === 'brulee') {
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17), mat(0x1c1714, 1));
    b.position.y = 0.18;
    b.rotation.set(0.3, 0.6, 0.1);
    const braise = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshBasicMaterial({ color: 0xe0523c }));
    braise.position.set(0.06, 0.25, 0.05);
    const fumee = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({
      color: 0x4a3a55, transparent: true, opacity: 0.32
    }));
    fumee.position.y = 0.4;
    g.add(b, braise, fumee);

  } else if (o.k === 'boite') {
    // Caisse d'expédition en bois clouée, sceau coloré du monstre commandé
    const caisse = boite(0.4, 0.3, 0.3, 0xa87848, 0.8);
    caisse.position.y = 0.15;
    const planche1 = boite(0.43, 0.06, 0.33, 0x6b4a2e, 0.8);
    planche1.position.y = 0.05;
    const planche2 = boite(0.43, 0.06, 0.33, 0x6b4a2e, 0.8);
    planche2.position.y = 0.25;
    g.add(caisse, planche1, planche2);
    const sceau = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), mat(c, 0.55));
    sceau.position.set(0, 0.16, 0.156);
    g.add(sceau);
    // Bande et cachet dessus : la caméra voit surtout le dessus de la caisse
    g.add(pose(boite(0.13, 0.035, 0.345, c, 0.5), 0, 0.285, 0), pose(cyl(0.075, 0.08, 0.03, c, 0.3, 0.1, 18), 0, 0.305, 0));
    [[-0.16, -0.1], [0.16, -0.1], [-0.16, 0.1], [0.16, 0.1]].forEach(([dx, dz]) => {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.31, 6), mat(0x1c1a17, 0.6, 0.6));
      coin.position.set(dx, 0.15, dz);
      g.add(coin);
    });

  } else if (o.k === 'ticket') {
    // Contrat sur parchemin, cachet de cire
    const feuille = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.012, 0.34), mat(0xd8c9a0, 0.95));
    feuille.position.y = 0.11;
    feuille.rotation.set(0.28, 0.2, 0);
    g.add(feuille);
    for (let k = 0; k < 3; k++) {
      const ligne = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.014, 0.014), mat(0x6a5f4a, 1));
      ligne.position.set(0, 0.122, -0.06 + k * 0.06);
      ligne.rotation.copy(feuille.rotation);
      g.add(ligne);
    }
    const cachet = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.016, 14), mat(0xa3273f, 0.4));
    cachet.rotation.x = Math.PI / 2;
    cachet.rotation.z = feuille.rotation.z;
    cachet.position.set(0.06, 0.132, 0.11);
    g.add(cachet);
  }
  fusionner(g, MAT_FUSION_PERSO);
  g.scale.setScalar(1.3);
  g.traverse(m => { if (m.isMesh) m.castShadow = !m.material.transparent; });
  return g;
}

/* Badge flottant au-dessus du joueur : photo ronde + nom.
   Sans photo, on affiche l'initiale sur une pastille de sa couleur. */
function badgeJoueur(nom, couleurHex, photo) {
  const L = 460, H = 128;
  const cv = document.createElement('canvas');
  cv.width = L; cv.height = H;
  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthTest: false, depthWrite: false
  }));
  sp.scale.set(1.55, 1.55 * H / L, 1);
  sp.renderOrder = 45;
  surcouche(sp);

  function dessiner(img) {
    const g = cv.getContext('2d');
    g.clearRect(0, 0, L, H);
    const r = 58, cxA = 66, cyA = H / 2;

    // Plaque
    coinsArrondis(g, 8, 14, L - 16, H - 28, (H - 28) / 2);
    g.fillStyle = 'rgba(8,17,14,.86)';
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = couleurHex;
    g.stroke();

    // Pastille photo
    g.save();
    g.beginPath();
    g.arc(cxA, cyA, r - 6, 0, Math.PI * 2);
    g.closePath();
    g.clip();
    if (img) {
      // Recadrage carré centré, quelle que soit la photo envoyée
      const c = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - c) / 2, (img.height - c) / 2, c, c,
                  cxA - r + 6, cyA - r + 6, (r - 6) * 2, (r - 6) * 2);
    } else {
      g.fillStyle = couleurHex;
      g.fillRect(cxA - r, cyA - r, r * 2, r * 2);
      g.fillStyle = '#07100c';
      g.font = '700 56px "JetBrains Mono", ui-monospace, monospace';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText((nom[0] || '?').toUpperCase(), cxA, cyA + 2);
    }
    g.restore();

    // Anneau de couleur
    g.beginPath();
    g.arc(cxA, cyA, r - 4, 0, Math.PI * 2);
    g.lineWidth = 5;
    g.strokeStyle = couleurHex;
    g.stroke();

    // Nom, réduit s'il déborde
    g.fillStyle = '#e8f0ea';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    let taille = 46;
    do {
      g.font = '600 ' + taille + 'px "JetBrains Mono", ui-monospace, monospace';
      taille -= 3;
    } while (g.measureText(nom).width > L - 160 && taille > 20);
    g.fillText(nom, 140, H / 2 + 2);

    tex.needsUpdate = true;
  }

  dessiner(null);
  if (photo) {
    const img = new Image();
    img.onload = () => dessiner(img);
    img.src = photo;
  }
  return sp;
}

/* ============================== JOUEURS ============================== */
function creerJoueur(padId, nom, place, photo) {
  const couleurHex = COULEURS_J[place % 4];
  const couleur = parseInt(couleurHex.slice(1), 16);

  const TEINTS = [0xe8c4a0, 0xc98d63, 0x8d5a3b, 0xf0d3b4];
  const g = humanoide({
    peau: TEINTS[place % 4],
    tenue: 0xf2f6f3,          // blouse blanche
    pantalon: 0x2b3a33,
    accent: couleur,
    cheveux: [0x4a3020, 0x1c1614, 0x8a4a26, 0xc89a50][place % 4],
    charlotte: true
  });
  g.scale.set(ECH_LARG, ECH_HAUT, ECH_LARG);
  g.userData.fantomes = [];
  g.userData.planFantome = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);   // garde y ≤ constante
  ajouterSilhouette(g, couleurHex, g.userData.fantomes, g.userData.planFantome);

  if (photo) {
    // La photo remplace les traits dessinés, sinon le nez traverse le disque
    g.userData.traits.forEach(t => { t.visible = false; });
    g.userData.photo = true;
    g.userData.tete.add(visagePhoto(photo, couleurHex));
  }

  const et = badgeJoueur(nom, couleurHex, photo);
  et.position.y = 2.12;
  et.scale.multiplyScalar(0.56);
  et.scale.y *= RATIO_ECH;
  g.add(et);

  g.add(ombreContact(0.5));
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.47, 32),
    new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03; halo.userData.fantome = true;
  g.add(halo);

  const sp = SPAWNS[place % 4];
  g.position.set(sp[0], 0, sp[1]);
  groupeActeurs.add(g);

  // Les mains portent l'objet devant le torse
  const porteAncre = new THREE.Group();
  porteAncre.position.set(0, 0.8, 0.47);
  porteAncre.scale.set(1, RATIO_ECH, 1);      // l'objet porté garde des proportions normales
  g.add(porteAncre);

  const jaugeCharge = jauge3d(0.9, 0xf0b429);
  jaugeCharge.position.y = 1.95;
  jaugeCharge.scale.y = RATIO_ECH;
  g.add(jaugeCharge);

  return {
    id: padId, nom: nom, place: place, couleur: couleurHex, photo: photo || null,
    mesh: g, ancre: porteAncre, halo: halo, jaugeCharge: jaugeCharge,
    x: sp[0], z: sp[1], dirX: 0, dirZ: 1,
    ax: 0, az: 0, a: 0, b: 0, aPrec: 0, charge: 0, chargeSonne: false,
    objet: null, meshObjet: null, cible: null, dernierHud: '', dernierLib: '',
    deconnecte: false, jeton: null,
    stats: { servis: 0, erreurs: 0, brules: 0, lancers: 0 },
    balancement: 0
  };
}

function poser(j, o) {
  if (o) effetRamassage(j);
  if (j.meshObjet) { j.ancre.remove(j.meshObjet); j.meshObjet = null; }
  j.objet = o;
  if (o) { j.meshObjet = meshObjet(o); j.ancre.add(j.meshObjet); }
  envoyerHud(j);
}

/* ============================== RÉSEAU ============================== */
// Le relais vit sur le Worker, pas sur le domaine de la page : RELAY_PAR_DEFAUT
// est réglé en haut d'index.html ; ?relay=wss://… reste prioritaire.
const params = new URLSearchParams(location.search);
const RELAY = params.get('relay') || RELAY_PAR_DEFAUT;
const DEBUG_FLOES = params.get('debugfloes') === '1';
function ajouterContourDebug(mesh, geometrie, couleur) {
  if (!DEBUG_FLOES) return;
  const trait = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometrie),
    new THREE.LineBasicMaterial({ color: couleur })
  );
  trait.position.z = 0.002;
  mesh.add(trait);
}
let salonMemo = null;
try { salonMemo = sessionStorage.getItem('fl_salon'); } catch (e) {}
Jeu.salon = (params.get('room') || salonMemo || codeAleatoire()).toUpperCase();   // un rechargement garde le même salon
try { sessionStorage.setItem('fl_salon', Jeu.salon); } catch (e) {}

function codeAleatoire() {
  const lettres = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += lettres[Math.floor(Math.random() * lettres.length)];
  return s;
}

let sock = null;
const $reseau = document.getElementById('reseau');

function connecter() {
  sock = new WebSocket(RELAY + '/ws?room=' + Jeu.salon + '&role=host');
  sock.onopen = () => { $reseau.textContent = 'relais connecté · ' + Jeu.salon; $reseau.classList.remove('ko'); };
  sock.onclose = () => {
    $reseau.textContent = 'relais perdu — reconnexion';
    $reseau.classList.add('ko');
    setTimeout(connecter, 1500);
  };
  sock.onerror = () => { $reseau.classList.add('ko'); };
  sock.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === 'padjoin') { if (!Jeu.joueurs.has(m.id)) versPad(m.id, { t: 'qui' }); return; }   // écran rechargé : la manette se représente
    if (m.t === 'padleave') { retirerJoueur(m.id); return; }
    if (m.t === 'perso') { persoDepuisManette(m); return; }
    if (m.t === 'cmd') { commandeDepuisManette(m); return; }
    if (m.t === 'join') { accueillir(m.id, (m.nom || 'Joueur').slice(0, 10), m.photo, m.jeton); return; }
    if (m.t === 'in') {
      const j = Jeu.joueurs.get(m.id);
      if (!j) return;
      j.ax = m.x || 0; j.az = m.z || 0;
      if (m.a && !j.a) j.tapA = true;      // un appui très bref ne doit jamais se perdre entre deux images
      j.a = m.a || 0; j.b = m.b || 0;
    }
  };
}
connecter();

function versPad(id, obj) {
  if (!sock || sock.readyState !== 1) return;
  obj.to = id;
  sock.send(JSON.stringify(obj));
}
function diffuserPad(obj) {
  if (!sock || sock.readyState !== 1) return;
  sock.send(JSON.stringify(obj));
}
function envoyerHud(j) {
  if (j.local) return;
  const txt = nomObjet(j.objet);
  if (txt === j.dernierHud) return;
  j.dernierHud = txt;
  versPad(j.id, { t: 'hud', porte: txt });
}
function buzz(j, fort) { if (!j.local) versPad(j.id, { t: 'buzz', fort: !!fort }); }

function accueillir(padId, nom, photo, jeton) {
  if (Jeu.joueurs.has(padId)) return;

  // Reconnexion : le téléphone renvoie son jeton, on lui rend son personnage
  if (jeton && Jeu.parJeton.has(jeton)) {
    const j = Jeu.parJeton.get(jeton);
    Jeu.joueurs.delete(j.id);
    j.id = padId;
    j.deconnecte = false;
    j.dernierHud = ''; j.dernierLib = '';
    Jeu.joueurs.set(padId, j);
    versPad(padId, { t: 'assigne', place: j.place + 1, couleur: j.couleur, reprise: true });
    envoyerHud(j);
    annoncer(j.nom + ' est de retour', j.couleur);
    majEquipe();
    if (Jeu.phase === 'fin') envoyerFinPads();
    return;
  }

  if (Jeu.joueurs.size >= 4) { versPad(padId, { t: 'hud', porte: 'Table complète' }); return; }
  const places = new Set(Array.from(Jeu.joueurs.values()).map(j => j.place));
  let place = 0; while (places.has(place)) place++;
  const j = creerJoueur(padId, nom, place, photo);
  accessoireInitial(j);
  colorisInitial(j);
  j.role = lireRoles()[j.nom] || null;
  j.jeton = jeton || null;
  Jeu.joueurs.set(padId, j);
  if (jeton) Jeu.parJeton.set(jeton, j);
  versPad(padId, { t: 'assigne', place: place + 1, couleur: j.couleur });
  majEquipe();
}

function retirerJoueur(padId) {
  const j = Jeu.joueurs.get(padId);
  if (!j) return;
  // En pleine partie on garde le personnage en place : il attend son joueur
  if (Jeu.phase === 'jeu' && j.jeton) {
    j.deconnecte = true;
    annoncer(j.nom + ' a perdu le réseau', '#e0523c');
    majEquipe();
    return;
  }
  if (j.objet) poser(j, null);
  if (j.jeton) Jeu.parJeton.delete(j.jeton);
  groupeActeurs.remove(j.mesh);      // corrigé : visait groupeMonde, le personnage restait planté dans le décor
  Jeu.joueurs.delete(padId);
  majEquipe();
}

/* Réglages du son (M muet · - / + volume), mémorisés dans le navigateur. */
function reglerSon(action) {
  if (action === 'muet') Son.muet(true);
  else if (action === 'son') Son.muet(false);
  else {
    Son.muet(false);
    Son.regler(Son.volume() + (action === 'plus' ? 0.06 : -0.06));
  }
  const pct = Math.round(Son.volume() / 0.6 * 100);
  annoncer(Son.estMuet() ? 'Son coupé' : 'Volume ' + pct + ' %', '#c8ff3f');
  try { localStorage.setItem('frankencook_son', JSON.stringify({ muet: Son.estMuet(), vol: Son.volume() })); } catch (e) {}
}
try {
  const prefs = JSON.parse(localStorage.getItem('frankencook_son') || 'null');
  if (prefs) { Son.regler(prefs.vol); Son.muet(!!prefs.muet); }
} catch (e) {}

/* Mode debug (F2) : état du monde en direct + raccourcis de test.
   1-5 monde (hors partie) · F fin dans 5 s · G +300 pts · H remet à zéro
   la jauge de menace du monde · R rallume tout / remet les mèches. */
const Debug = { on: false, el: null };
function toucheDebug(e) {
  const n = parseInt((e.code.match(/^Digit(\d)$/) || [])[1], 10);
  if (n >= 1 && n <= ORDRE_NIVEAUX.length && Jeu.phase !== 'jeu') choisirNiveau(ORDRE_NIVEAUX[n - 1]);
  if (e.code === 'KeyF' && Jeu.phase === 'jeu') Jeu.temps = Math.min(Jeu.temps, 5);
  if (e.code === 'KeyG') Jeu.score += 300;
  if (e.code === 'KeyH') { Mode.menace = 0; Mode.alerte = 0; Mode.conscience = 0; }
  if (e.code === 'KeyR' && Mode.bougies) {
    Mode.bougies.forEach(b => { b.allumee = true; b.meche = 1; b.reserve = 1; b.flamme.visible = true; });
  }
}
function majDebug() {
  if (!Debug.el) {
    Debug.el = document.createElement('div');
    Debug.el.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:30;padding:8px 10px;' +
      'font:11px/1.5 ui-monospace,monospace;color:#c8ff3f;background:rgba(0,0,0,.72);' +
      'border:1px solid #c8ff3f55;border-radius:6px;white-space:pre;pointer-events:none';
    document.body.appendChild(Debug.el);
  }
  Debug.el.style.display = Debug.on ? 'block' : 'none';
  if (!Debug.on) return;
  const m = niveauCourant.mode;
  let l = ['DEBUG · ' + niveauCourant.id + ' · ' + Jeu.phase + ' · joueurs ' + Jeu.joueurs.size,
    'temps ' + Math.round(Jeu.temps) + 's · score ' + Jeu.score + ' · servis ' + Jeu.servis + ' · ratés ' + Jeu.rates];
  if (m === 'defense') l.push('menace ' + Mode.menace.toFixed(0) + ' · barricades ' + Mode.barricades + ' · bougies ' +
    Mode.bougies.map(b => b.allumee ? Math.round(b.meche * 100) + '%' : '×').join(' '));
  if (m === 'demontage') l.push('conscience ' + Mode.conscience.toFixed(0) + ' · membres ' + Mode.membresRestants +
    (Mode.maree ? ' · marée ' + Mode.maree.etat : ''));
  if (m === 'discretion') l.push('alerte ' + (Mode.alerte * 100).toFixed(0) + '%');
  l.push(Rendu.nomNiveau() + ' ' + Rendu.taille() + ' · ' + (Rendu.appels || 0) + ' dessins · ' + Math.round((Rendu.triangles || 0) / 1000) + 'k tri · ' + Rendu.adapt.ms.toFixed(1) + ' ms');
  l.push('1-5 monde · F fin · G +300 · H jauges 0 · R bougies');
  Debug.el.textContent = l.join('\n');
}

/* Joueur clavier local, pour tester sans téléphone (touche T) */
let joueurLocal = null;
const touches = {};
addEventListener('keydown', (e) => {
  touches[e.code] = true;
  if (e.code === 'KeyT') basculerLocal();
  if (e.code === 'KeyV') basculerQualite();
  if (e.code === 'KeyC') basculerCamera();
  if (e.code === 'KeyN' && typeof Musique !== 'undefined') Musique.basculer();
  if (e.code === 'KeyM') reglerSon(Son.estMuet() ? 'son' : 'muet');
  if (e.code === 'Minus' || e.code === 'NumpadSubtract') reglerSon('moins');
  if (e.code === 'Equal' || e.code === 'NumpadAdd') reglerSon('plus');
  if (e.code === 'Escape' && Jeu.phase === 'fin') retourMenu();
  if (e.code === 'F2') { e.preventDefault(); Debug.on = !Debug.on; majDebug(); }
  if (Debug.on) toucheDebug(e);
  if (e.code === 'Enter' && Jeu.phase !== 'jeu') demarrer();
  // Flèches gauche/droite : changer de monde depuis le lobby
  if (Jeu.phase !== 'jeu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    const i = ORDRE_NIVEAUX.indexOf(niveauCourant.id);
    const d = e.code === 'ArrowRight' ? 1 : -1;
    choisirNiveau(ORDRE_NIVEAUX[(i + d + ORDRE_NIVEAUX.length) % ORDRE_NIVEAUX.length]);
  }
});

/* ------------------------- Sélecteur de niveau ----------------------- */
function choisirNiveau(id) {
  if (Jeu.phase === 'jeu') return;           // jamais en pleine partie
  const n = NIVEAUX[id];
  if (!n || n === niveauCourant) { majSelecteur(); return; }
  niveauCourant = n;

  // Toutes les données dérivées du plan doivent suivre
  PLAN = n.plan;
  LARG = PLAN[0].length; HAUT = PLAN.length;
  SPAWNS = n.spawns;
  TAPIS_X0 = n.tapis.x0; TAPIS_X1 = n.tapis.x1; TAPIS_Z = n.tapis.z;
  FOND_BASE.setHex(n.fond);

  construireMonde();

  // Les joueurs déjà connectés sont replacés dans le nouveau monde
  let k = 0;
  Jeu.joueurs.forEach(j => {
    const s = SPAWNS[k++ % SPAWNS.length];
    j.x = s[0]; j.z = s[1];
    if (j.objet) poser(j, null);
    if (j.mesh) j.mesh.position.set(j.x, 0, j.z);
  });
  majSelecteur();
}

function majSelecteur() {
  const el = document.getElementById('niveaux');
  if (!el) return;
  if (Jeu.phase === 'jeu') { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  el.innerHTML = '';
  ORDRE_NIVEAUX.forEach((id, i) => {
    const n = NIVEAUX[id];
    const d = document.createElement('div');
    d.className = 'nivCarte' + (n === niveauCourant ? ' actif' : '');
    d.style.setProperty('--acc', n.accent);
    d.innerHTML = '<div class="num">' + CHAPITRES[id] + '</div>' +
                  '<div class="tt">' + n.titre + '</div>' +
                  '<div class="ds">' + n.resume + '</div>';
    d.addEventListener('click', () => choisirNiveau(id));
    el.appendChild(d);
  });
  const l = document.getElementById('lettre');
  if (l) {
    const lt = LETTRES[niveauCourant.id];
    l.innerHTML = lt ? '<div class="lt-ent">À Mme Saville, Angleterre — ' + lt[0] + '</div><div class="lt-txt">' + lt[1] +
      '</div><div class="lt-sig">— R. Walton</div>' : '';
  }
}
addEventListener('keyup', (e) => { touches[e.code] = false; });

function basculerLocal() {
  if (joueurLocal) { retirerJoueur(joueurLocal.id); joueurLocal = null; return; }
  const id = -1;
  if (Jeu.joueurs.has(id)) return;
  const places = new Set(Array.from(Jeu.joueurs.values()).map(j => j.place));
  let place = 0; while (places.has(place)) place++;
  const j = creerJoueur(id, 'Clavier', place);
  accessoireInitial(j);
  colorisInitial(j);
  j.role = lireRoles()[j.nom] || null;
  j.local = true;
  Jeu.joueurs.set(id, j);
  joueurLocal = j;
  majEquipe();
}
function lireClavier() {
  if (!joueurLocal) return;
  const g = (touches.KeyA || touches.KeyQ || touches.ArrowLeft) ? -1 : 0;
  const d = (touches.KeyD || touches.ArrowRight) ? 1 : 0;
  const h = (touches.KeyW || touches.KeyZ || touches.ArrowUp) ? -1 : 0;
  const b = (touches.KeyS || touches.ArrowDown) ? 1 : 0;
  joueurLocal.ax = g + d;
  joueurLocal.az = h + b;
  joueurLocal.a = touches.Space ? 1 : 0;
  joueurLocal.b = touches.KeyE ? 1 : 0;
}

/* ============================== CLIENTS ============================== */
/* Les postes sont reconstruits à chaque changement de monde : on relit la liste à
   chaque appel. (Avant : copie prise une seule fois au chargement, quand la liste
   était encore vide, donc aucun client n'apparaissait jamais.) */
function creerClient() {
  const libres = Jeu.postes.filter(p => p.t === 'comptoir' && !p.client);
  if (!libres.length) return;
  const poste = libres[Math.floor(Math.random() * libres.length)];

  const dispo = RECETTES.map((r, i) => i)
    .filter(i => !RECETTES[i].tardif || (REGL.duree - Jeu.temps) > 55);
  const r = dispo[Math.floor(Math.random() * dispo.length)];
  const patience = REGL.patienceMin + Math.random() * (REGL.patienceMax - REGL.patienceMin);

  const MANTEAUX = [0x51636f, 0x7a4a52, 0x4d5b3a, 0x6b5a7d, 0x8a6a45, 0x3f5a6b];
  const PEAUX = [0xdcb491, 0xc08a5f, 0x8a5a3a, 0xefd6bb];
  const CHEVEUX = [0x2a1f18, 0x50331f, 0x8a7a5c, 0x3a3a3a, 0xa9a29b];
  const pioche = (a) => a[Math.floor(Math.random() * a.length)];

  const g = humanoide({
    peau: pioche(PEAUX),
    tenue: pioche(MANTEAUX),
    pantalon: pioche([0x2e3540, 0x3f3630, 0x24303a]),
    accent: pioche([0xa3273f, 0xd9a94a, 0x3f6a8a, 0xe8e0d0]),
    cheveux: pioche(CHEVEUX),
    charlotte: false,
    chapeau: Math.random() < 0.6 ? pioche([0x2a2c34, 0x4a3426, 0x3a2438]) : 0, hautChapeau: pioche([0.12, 0.28]), long: Math.random() < 0.35
  });
  g.position.set(poste.centre.x, 0, poste.centre.z + 1.15);
  g.rotation.y = Math.PI;   // face au comptoir, donc dos à la caméra
  g.scale.setScalar(1.1);
  g.add(ombreContact(0.5));

  /* L'étiquette mesure 0,675 de haut et la jauge 0,23 : il faut au moins
     0,45 d'écart entre leurs centres pour qu'elles ne se chevauchent pas. */
  const carte = etiquette('Contrat ?', '#f2ead8', 0.72);
  carte.position.set(0, 2.42, 0);
  g.add(carte);
  const carteRevelee = etiquette(RECETTES[r].n, '#' + RECETTES[r].c.toString(16).padStart(6, '0'), 0.72);
  carteRevelee.position.set(0, 2.42, 0);
  carteRevelee.visible = false;
  g.add(carteRevelee);

  const jg = jauge3d(0.85, 0x3fbf8f);
  jg.position.set(0, 2.02, 0);
  jg.visible = true;
  g.add(jg);

  groupeMonde.add(g);

  const cl = {
    r: r, poste: poste, reste: patience, total: patience,
    mesh: g, jauge: jg, phase: Math.random() * 6.28,
    revelee: false, ticketDispo: true, plainte: false, arrivee: 0,
    carte: carte, carteRevelee: carteRevelee
  };
  const recul = poste.centre.x < 4.5 ? 0.6 : (poste.centre.x > LARG - 4.5 ? -0.6 : 0);
  [carte, carteRevelee, jg].forEach(o => { o.position.x = -recul; });      // le client est tourné vers le comptoir : axe x inversé
  poste.client = cl;
  Jeu.clients.push(cl);
  Son.client();
  majCommandes();
  annoncer('Nouveau contrat au comptoir', '#c8ff3f');
}

function retirerClient(cl) {
  cl.poste.client = null;
  // Il repart à pied au lieu de s'évaporer
  cl.jauge.visible = cl.carte.visible = cl.carteRevelee.visible = false;
  Departs.push({ mesh: cl.mesh, t: 0, content: cl.reste > 0 });
  const i = Jeu.clients.indexOf(cl);
  if (i >= 0) Jeu.clients.splice(i, 1);
  majCommandes();
}

/* =========================== INTERACTIONS =========================== */
function posteVise(j) {
  let meilleur = null, meilleurScore = 1e9;
  for (const p of Jeu.postes) {
    const dx = p.centre.x - j.x, dz = p.centre.z - j.z;
    const d = Math.hypot(dx, dz);
    if (d > REGL.porteeAction) continue;
    const dot = (dx / d) * j.dirX + (dz / d) * j.dirZ;
    const s = d - dot * 0.9;      // on privilégie ce qui est devant
    if (s < meilleurScore) { meilleurScore = s; meilleur = p; }
  }
  return meilleur;
}

function actionA(j, p) {
  // Actions propres au monde courant, prioritaires sur les postes
  const cm = cibleMode(j);
  if (cm) {
    if (cm.t === 'offrande') { poser(j, null); apaiserMonstre('offrande'); buzz(j, true); return; }
    if (cm.t === 'bougie') {
      const neuf = cm.b.meche <= 0.02;
      if (neuf) { cm.b.meche = cm.b.reserve; cm.b.reserve = Math.max(0.4, cm.b.reserve - 0.12); }
      cm.b.allumee = true;
      cm.b.flamme.visible = true;
      flotter(new THREE.Vector3(cm.b.x, 0, cm.b.z), neuf ? 'Cierge remplacé' : 'Rallumée', '#ffc46b');
      Son.pret();
      return;
    }
    if (cm.t === 'barricade') {
      const f = cm.f; f.planches[f.n].visible = true; f.n++;
      Mode.barricades = Mode.fenetres.reduce((a, x) => a + x.n, 0);
      flotter(new THREE.Vector3(f.x, 0, 1.6), 'Planche ' + f.n + '/3', '#e8b070');
      for (let k = 0; k < 6; k++) emettre('poussiere', f.x + hasard(-0.6, 0.6), 0.9 + f.n * 0.35, 1.4);
      Son.atterrit(); secouer(0.2); buzz(j, true);
      return;
    }
    if (cm.t === 'membre') {
      Mode.membresRestants--;
      // Le membre retiré disparaît vraiment du modèle
      const mb = Mode.fiancee.mesh.userData.membres;
      const ordre = [mb.brasG, mb.brasD, mb.jambeG, mb.jambeD];
      const reste = ordre.filter(x => x && x.visible);
      if (reste.length) reste[0].visible = false;
      // Retirer un membre la réveille : c'est le retournement du roman
      Mode.conscience = Math.min(100, Mode.conscience + 16);
      poser(j, { k: 'poudre', p: Math.floor(Math.random() * PLANTES.length) });
      flotter(Mode.fiancee.mesh.position.clone().setY(0), 'Membre retiré', '#b07de0');
      Son.rate();
      buzz(j, true);
      if (Mode.membresRestants <= 0) {
        Jeu.score += 240;
        annoncer('La Fiancée est démontée', '#c8ff3f');
        Son.apaise();
        if (Mode.fiancee.mesh) Mode.fiancee.mesh.visible = false;
      }
      return;
    }
  }
  if (!p) return;
  const o = j.objet;

  if (p.t === 'panier') {
    if (!o) { poser(j, { k: 'offrande' }); Son.prendre(); buzz(j); }
    else if (o.k === 'offrande') { poser(j, null); Son.poser(); }
    else Son.refus();
    return;
  }

  if (p.t === 'etagere') {
    if (!o) { poser(j, { k: 'plante', p: p.p }); Son.prendre(); buzz(j); }
    else Son.refus();
    return;
  }

  if (p.t === 'mortier') {
    if (p.panne > 0) { Son.refus(); return; }
    if (!o && p.objet) { poser(j, p.objet); p.objet = null; p.prog = 0; Son.prendre(); buzz(j); }
    else if (o && o.k === 'plante' && !p.objet) { p.objet = o; p.prog = 0; poser(j, null); Son.poser(); buzz(j); }
    else Son.refus();
    return;
  }

  if (p.t === 'alambic') {
    if (!o && p.sortie) { poser(j, p.sortie); p.sortie = null; Son.prendre(); buzz(j); }
    else if (o && o.k === 'poudre' && !p.sortie && p.contenu.length < 3) {
      p.contenu.push(o.p); poser(j, null); p.prog = 0; Son.poser(); buzz(j);
    } else if (!o && !p.sortie && p.contenu.length) {
      poser(j, { k: 'poudre', p: p.contenu.pop() }); Son.prendre(); buzz(j);
    } else Son.refus();
    return;
  }

  if (p.t === 'etuve') {
    if (p.panne > 0) { Son.refus(); return; }
    if (!o && p.objet) {
      let sortie;
      if (p.etat === 'pret') sortie = { k: 'boite', r: p.objet.r };
      else if (p.etat === 'brule') sortie = { k: 'brulee' };
      else sortie = p.objet;
      poser(j, sortie);
      p.objet = null; p.etat = 'vide'; p.t0 = 0;
      Son.prendre(); buzz(j);
    } else if (o && o.k === 'mixture' && !p.objet) {
      p.objet = o; p.etat = 'cuisson'; p.t0 = 0; poser(j, null);
      Son.poser(); buzz(j);
    }
    return;
  }

  if (p.t === 'tableau') {
    // On épingle le contrat : c'est ce qui révèle la recette au back
    if (o && o.k === 'ticket') {
      if (o.cl && Jeu.clients.indexOf(o.cl) >= 0) {
        o.cl.revelee = true;
        flotter(p.centre, RECETTES[o.cl.r].n, '#f0b429');
        Son.ticket();
        majCommandes();
      } else {
        flotter(p.centre, 'Commanditaire parti', '#e0523c');
        Son.refus();
      }
      poser(j, null);
      buzz(j);
    }
    return;
  }

  if (p.t === 'passe') {
    if (o && o.k === 'boite' && placeSurTapis(4.5)) {
      deposerSurTapis(o); poser(j, null); Son.poser(); buzz(j);
    } else if (o) Son.refus();
    return;
  }

  if (p.t === 'table') {
    if (!o && p.pile.length) { poser(j, p.pile.pop().objet); rangerPile(p); Son.prendre(); buzz(j); }
    else if (o && o.k === 'boite' && p.pile.length < REGL.pileTable) { empiler(p, o); poser(j, null); Son.poser(); buzz(j); }
    return;
  }

  if (p.t === 'poubelle') {
    if (o) { poser(j, null); Son.poser(); buzz(j); }
    return;
  }

  if (p.t === 'comptoir') {
    const cl = p.client;
    // Livraison
    if (o && o.k === 'boite' && cl) {
      if (!cl.revelee) {
        flotter(p.centre, 'Contrat non lu', '#f0b429');
        Son.refus();
        return;
      }
      if (cl.r === o.r) {
        Jeu.combo = (Jeu.dernierServi === cl.r) ? Math.min(Jeu.combo + 1, REGL.comboMax) : 0;
        Jeu.dernierServi = cl.r;
        const mult = 1 + 0.25 * Jeu.combo;
        const bonus = Math.round(RECETTES[cl.r].pts * (0.55 + 0.45 * (cl.reste / cl.total)) * mult);
        Jeu.score += bonus; Jeu.servis++;
        j.stats.servis++;
        flotter(p.centre, '+' + bonus + (Jeu.combo ? '  x' + (1 + Jeu.combo) : ''), '#3fbf8f');
        Son.servi(Jeu.combo);
        gerbe(p.centre, RECETTES[cl.r].c);
        retirerClient(cl);
        poser(j, null);
        buzz(j);
      } else {
        Jeu.score = Math.max(0, Jeu.score - 30);
        Jeu.rates++; Jeu.combo = 0; Jeu.dernierServi = -1;
        j.stats.erreurs++;
        flotter(p.centre, 'Mauvaise caisse', '#e0523c');
        Son.rate();
        poser(j, null);
        buzz(j, true);
      }
      majHud();
      return;
    }
    // Récupération du contrat à porter au tableau
    if (!o && cl && cl.ticketDispo) {
      cl.ticketDispo = false;
      poser(j, { k: 'ticket', r: cl.r, cl: cl });
      Son.ticket(); buzz(j);
      majCommandes();
    }
  }
}

/* On peut se pencher sur le tapis pour cueillir une boîte au passage,
   ou en reposer une dessus si on est à portée. */
function actionTapis(j) {
  if (Math.abs(j.z - TAPIS_Z) > 1.15) return;
  if (!j.objet) {
    let best = null, bd = 1.1;
    for (const e of Jeu.tapis) {
      if (e.chute) continue;
      const d = Math.hypot(e.x - j.x, TAPIS_Z - j.z);
      if (d < bd) { bd = d; best = e; }
    }
    if (best) {
      groupeMonde.remove(best.mesh);
      Jeu.tapis.splice(Jeu.tapis.indexOf(best), 1);
      poser(j, best.objet);
      buzz(j);
    }
  } else if (j.objet.k === 'boite') {
    const x = Math.max(TAPIS_X0, Math.min(TAPIS_X1 - 0.5, j.x));
    if (placeSurTapis(x)) { deposerSurTapis(j.objet, x); poser(j, null); buzz(j); }
  }
}

/* ====================== LANCER ET OBJETS AU SOL ======================
   Le lancer transforme la géographie : avec un seul passage entre le
   back et la salle, pouvoir envoyer une boîte par-dessus la cloison
   change complètement la circulation.
==================================================================== */
function lancer(j, charge) {
  const o = j.objet;
  if (!o) return;
  const t = Math.min(1, Math.max(0, (charge - REGL.seuilLancer) / (REGL.chargeMax - REGL.seuilLancer)));
  const portee = REGL.porteeMin + t * (REGL.porteeMax - REGL.porteeMin);
  const m = meshObjet(o);
  m.position.set(j.x, 1.0, j.z);
  groupeMonde.add(m);
  Jeu.projectiles.push({
    objet: o, mesh: m,
    x: j.x, z: j.z, y: 1.0,
    vx: j.dirX * portee / 0.85, vz: j.dirZ * portee / 0.85,
    vy: 3.4, tourne: (Math.random() - 0.5) * 8
  });
  poser(j, null);
  j.stats.lancers++;
  Son.lancer();
}

function majProjectiles(dt) {
  for (let i = Jeu.projectiles.length - 1; i >= 0; i--) {
    const p = Jeu.projectiles[i];
    p.vy -= 9.4 * dt;
    p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
    p.mesh.position.set(p.x, p.y, p.z);
    p.mesh.rotation.y += p.tourne * dt;
    p.mesh.rotation.x += p.tourne * dt * 0.6;

    if (p.y <= 0.1) {
      groupeMonde.remove(p.mesh);
      Jeu.projectiles.splice(i, 1);
      atterrir(p.objet, p.x, p.z);
      Son.atterrit();
    }
  }
}

/* Un objet qui retombe cherche une case libre ; s'il tombe sur le tapis
   il y est déposé, s'il tombe dans un mur il glisse vers la case libre
   la plus proche plutôt que de disparaître. */
function atterrir(o, x, z) {
  if (caseA(Math.floor(x), Math.floor(z)) === '>' && o.k === 'boite') {
    const px = Math.max(TAPIS_X0, Math.min(TAPIS_X1 - 0.5, x));
    if (placeSurTapis(px)) { deposerSurTapis(o, px); return; }
  }
  let bx = x, bz = z;
  if (estSolide(Math.floor(bx), Math.floor(bz))) {
    let trouve = false;
    for (let r = 1; r <= 4 && !trouve; r++) {
      for (const [dx, dz] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]) {
        const nx = bx + dx * r * 0.6, nz = bz + dz * r * 0.6;
        if (!estSolide(Math.floor(nx), Math.floor(nz))) { bx = nx; bz = nz; trouve = true; break; }
      }
    }
    if (!trouve) return;   // rien de jouable autour, l'objet est perdu
  }
  const m = meshObjet(o);
  m.position.set(bx, 0.04, bz);
  groupeMonde.add(m);
  Jeu.ausol.push({ objet: o, x: bx, z: bz, mesh: m });
}

function ramasserAuSol(j) {
  let best = null, bd = 0.85;
  for (const e of Jeu.ausol) {
    const d = Math.hypot(e.x - j.x, e.z - j.z);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return false;
  groupeMonde.remove(best.mesh);
  Jeu.ausol.splice(Jeu.ausol.indexOf(best), 1);
  poser(j, best.objet);
  Son.prendre(); buzz(j);
  return true;
}

/* Libellé renvoyé au téléphone : c'est lui qui rend l'action lisible */
/* Cible de mode la plus proche (bougie éteinte, membre de la Fiancée).
   Renvoie null si le monde courant n'en propose pas. */
function cibleMode(j) {
  const mo = Jeu.monstre;
  if (mo && mo.actif && j.objet && j.objet.k === 'offrande' &&
      Math.hypot(j.x - mo.x, j.z - mo.z) < REGL.monstrePortee + 0.5) return { t: 'offrande' };
  if (niveauCourant.mode === 'defense') {
    let best = null, bd = 1.5;
    Mode.bougies.forEach(b => {
      if (b.allumee) return;
      const d = Math.hypot(j.x - b.x, j.z - b.z);
      if (d < bd) { bd = d; best = { t: 'bougie', b: b }; }
    });
    // Seulement collé à la fenêtre : on ne gêne pas les postes voisins
    if (!best && !j.objet && j.z < 2.05) Mode.fenetres.forEach(f => { if (f.n < 3 && Math.abs(j.x - f.x) < 0.85) best = { t: 'barricade', f: f }; });
    return best;
  }
  if (niveauCourant.mode === 'demontage' && Mode.fiancee && Mode.membresRestants > 0) {
    const d = Math.hypot(j.x - Mode.fiancee.x, j.z - Mode.fiancee.z);
    if (d < 1.9 && !j.objet) return { t: 'membre' };
  }
  return null;
}

/* Ce que fait B ici (maintenir). Vide = rien à travailler. */
function libelleB(j, p) {
  const mo = Jeu.monstre;
  if (mo && mo.actif && Math.hypot(j.x - mo.x, j.z - mo.z) < REGL.monstrePortee) return 'Apaiser';
  if (!p || p.panne > 0) return '';
  if (p.t === 'mortier' && p.objet && p.objet.k === 'plante') return 'Découper';
  if (p.t === 'alambic' && !p.sortie && p.contenu.length >= 2) return 'Assembler';
  return '';
}
function libelleAction(j, p) {
  const o = j.objet;
  const cm = cibleMode(j);
  if (cm && cm.t === 'offrande') return 'Offrir à la créature';
  if (cm && cm.t === 'barricade') return 'Clouer une planche';
  if (cm) return cm.t === 'bougie' ? (cm.b.meche <= 0.02 ? 'Remplacer le cierge' : 'Rallumer la bougie') : 'Retirer un membre';
  if (!p) {
    if (!o && Jeu.ausol.some(e => Math.hypot(e.x - j.x, e.z - j.z) < 0.85)) return 'Ramasser';
    if (Math.abs(j.z - TAPIS_Z) < 1.15) {
      if (!o && Jeu.tapis.some(e => !e.chute && Math.hypot(e.x - j.x, TAPIS_Z - j.z) < 1.1)) return 'Attraper';
      if (o && o.k === 'boite') return 'Poser sur le tapis';
    }
    if (Jeu.obstacles.some(ob => Math.hypot(ob.x - j.x, ob.z - j.z) < 1.15)) return 'Dégager les gravats';
    return o ? 'Maintenir pour lancer' : '';
  }
  switch (p.t) {
    case 'etagere': return o ? '' : 'Déterrer ' + PLANTES[p.p].n;
    case 'mortier': if (p.panne > 0) return 'En panne'; return !o && p.objet ? 'Prendre' : (o && o.k === 'plante' && !p.objet ? 'Poser sur la table' : '');
    case 'alambic':
      if (!o && p.sortie) return 'Prendre';
      if (o && o.k === 'poudre' && !p.sortie && p.contenu.length < 3) return 'Plonger';
      if (!o && p.contenu.length) return 'Reprendre';
      return '';
    case 'etuve':
      if (p.panne > 0) return 'En panne';
      if (!o && p.objet) return p.etat === 'pret' ? 'Sortir la caisse' : 'Reprendre';
      if (o && o.k === 'mixture' && !p.objet) return 'Brancher';
      return '';
    case 'tableau': return o && o.k === 'ticket' ? 'Signer' : '';
    case 'passe':   return o && o.k === 'boite' ? 'Expédier' : '';
    case 'table':   return !o && p.pile.length ? 'Prendre la caisse' : (o && o.k === 'boite' ? 'Déposer' : '');
    case 'poubelle':return o ? 'Jeter' : '';
    case 'panier':  return !o ? 'Cueillir glands et baies' : (o.k === 'offrande' ? 'Reposer' : '');
    case 'comptoir':
      if (o && o.k === 'boite' && p.client) return p.client.revelee ? 'Livrer' : 'Contrat non lu';
      if (!o && p.client && p.client.ticketDispo) return 'Prendre le contrat';
      return '';
  }
  return '';
}

/* ---------------------------- Tapis roulant ------------------------- */
let TAPIS_X0 = niveauCourant.tapis.x0, TAPIS_X1 = niveauCourant.tapis.x1, TAPIS_Z = niveauCourant.tapis.z;
function placeSurTapis(x) {
  return !Jeu.tapis.some(e => Math.abs(e.x - x) < 0.72);
}
function deposerSurTapis(o, x) {
  const px = x === undefined ? TAPIS_X0 : x;
  const m = meshObjet(o);
  m.position.set(px, 0.1, TAPIS_Z);
  groupeMonde.add(m);
  Jeu.tapis.push({ objet: o, x: px, mesh: m, chute: 0 });
}
function empiler(p, o) {
  const m = meshObjet(o);
  groupeMonde.add(m);
  p.pile.push({ objet: o, mesh: m });
  rangerPile(p);
}
function rangerPile(p) {
  p.pile.forEach((e, i) => e.mesh.position.set(p.centre.x, 0.92 + i * 0.28, p.centre.z));
}

/* --------------------------- Texte flottant ------------------------- */
const flottants = [];
function flotter(pos, texte, couleur) {
  const sp = etiquette(texte, couleur, 0.95);
  sp.position.set(pos.x, 2.1, pos.z);
  groupeMonde.add(sp);
  flottants.push({ sp: sp, t: 0 });
}

/* ============================== BOUCLE ============================== */
let dernier = performance.now();

function boucle() {
  requestAnimationFrame(boucle);
  const now = performance.now();
  let dt = (now - dernier) / 1000;
  dernier = now;
  if (dt > 0.1) dt = 0.1;

  lireClavier();
  majJoueurs(dt);
  majAmbiance(dt);

  if (Jeu.phase === 'jeu' && Jeu.intro > 0) {
    Jeu.intro -= dt;                        // carton de chapitre : le chrono attend
    if (Jeu.intro <= 0) { Jeu.intro = 0; cartonChapitre(false); Son.depart(); }
  } else if (Jeu.phase === 'jeu') {
    majPostes(dt);
    majTapis(dt);
    majProjectiles(dt);
    majClients(dt);
    majEvenements(dt);
    majMonstre(dt);
    majMode(dt);
    majBandeauMode();
    majAides();
    if (Debug.on) majDebug();
    Jeu.temps -= dt;
    // Décompte sonore des dix dernières secondes
    const s = Math.ceil(Jeu.temps);
    if (s <= 10 && s !== Jeu.dernierTic && s > 0) { Jeu.dernierTic = s; Son.tic(); }
    if (Jeu.temps <= 0) { Jeu.temps = 0; terminer(); }
    majHud();
  }

  // Surbrillance : on éteint tout, puis on rallume les postes visés
  Jeu.postes.forEach(p => { p.surbrillance.visible = false; });
  Jeu.joueurs.forEach(j => {
    if (j.cible && !j.deconnecte) {
      const s = j.cible.surbrillance;
      s.visible = true;
      s.material.color.set(j.couleur);
      s.material.opacity = 0.55 + Math.sin(performance.now() / 190) * 0.25;
    }
  });

  // Textes flottants
  for (let i = flottants.length - 1; i >= 0; i--) {
    const f = flottants[i];
    f.t += dt;
    f.sp.position.y += dt * 0.9;
    f.sp.material.opacity = Math.max(0, 1 - f.t / 1.5);
    if (f.t > 1.5) { groupeMonde.remove(f.sp); flottants.splice(i, 1); }
  }

  // Les jauges sont des sprites : elles s'orientent d'elles-mêmes.

  majNoms(dt);
  effetsFrame(dt);
  suivreCamera(dt);
  Rendu.image(scene, camera, dt);
}

function majJoueurs(dt) {
  Jeu.joueurs.forEach(j => {
    // Un joueur déconnecté reste sur place, grisé, en attendant son retour
    if (j.deconnecte) {
      j.ax = 0; j.az = 0; j.a = 0; j.b = 0;
      j.halo.material.opacity = 0.12;
      j.jaugeCharge.visible = false;
      j.cible = null;
      animerHumanoide(j.mesh, 0, 0, !!j.objet);
      return;
    }
    const aRecu = j.a;
    if (j.tapA) { j.a = 1; j.tapA = false; }
    // Direction
    let ax = j.ax, az = j.az;
    const n = Math.hypot(ax, az);
    if (n > 1) { ax /= n; az /= n; }
    if (n > 0.08) { j.dirX = ax / Math.max(n, 0.001); j.dirZ = az / Math.max(n, 0.001); }

    if (Jeu.phase === 'jeu') {
      let vx, vz;
      if (niveauCourant.mode === 'glace') {
        // La glace : on pousse, on ne pilote plus. Inertie + friction faible.
        j.gx = (j.gx || 0) + (ax * REGL.vitesse - (j.gx || 0)) * Math.min(1, dt * 2.1);
        j.gz = (j.gz || 0) + (az * REGL.vitesse - (j.gz || 0)) * Math.min(1, dt * 2.1);
        vx = j.gx * dt; vz = j.gz * dt;
      } else {
        j.gx = 0; j.gz = 0;
        const fv = facteurSol(j);
        vx = ax * REGL.vitesse * fv * dt;
        vz = az * REGL.vitesse * fv * dt;
      }
      if (caseA(Math.floor(j.x), Math.floor(j.z)) === '>') vx += REGL.tapisVitesse * REGL.poussetapis * dt;
      // Monter sur un radeau, c'est se déplacer avec lui -- toujours
      // vers le haut, c'est vz (négative) qui est emportée.
      if (Mode.radeaux && Mode.radeaux.length) {
        const rp = Mode.radeaux.find(rr =>
          Math.floor(j.x) === Math.floor(rr.x) && Math.abs(j.z - rr.z) < 1.25);
        if (rp) vz -= rp.vitesse * dt;
      }
      deplacer(j, vx, vz);
      j.balancement += Math.min(n, 1) * dt * 11;
    }

    j.mesh.position.set(j.x, Math.abs(Math.sin(j.balancement)) * 0.035, j.z);
    j.mesh.rotation.y = Math.atan2(j.dirX, j.dirZ);
    animerHumanoide(j.mesh, Math.min(n, 1), j.balancement, !!j.objet);

    // Poste visé
    const cible = Jeu.phase === 'jeu' ? posteVise(j) : null;
    j.cible = cible;
    j.halo.material.opacity = cible ? 0.9 : 0.35;

    /* Bouton A : appui court = agir, maintien = charger un lancer.
       On ne déclenche l'action qu'au relâchement pour pouvoir
       distinguer les deux sans latence perçue. */
    if (Jeu.phase === 'jeu') {
      if (j.a && !j.aPrec) { j.charge = 0; j.chargeSonne = false; }
      if (j.a) {
        j.charge += dt;
        if (j.objet && j.charge > REGL.seuilLancer && !j.chargeSonne) { Son.charge(); j.chargeSonne = true; }
      }
      if (!j.a && j.aPrec) {
        /* Priorité à l'action du poste visé. Sinon enfourner une mixture
           exigeait un appui plus court que le seuil de lancer, et l'objet
           partait au sol au lieu d'entrer dans l'étuve. On ne lance donc
           que si aucune action n'est possible là où on se trouve. */
        const action = libelleAction(j, cible);
        if ((cible || cibleMode(j)) && action) {
          actionA(j, cible);
        } else if (rangerObstacle(j)) {
          /* rangé */
        } else if (j.objet && j.charge >= REGL.seuilLancer) {
          lancer(j, j.charge);
        } else if (!ramasserAuSol(j)) {
          if (cible) actionA(j, cible);
          else actionTapis(j);
        }
        j.charge = 0;
      }
      // Jauge de charge : uniquement quand le lancer est réellement possible
      const peutLancer = j.objet && !(cible && libelleAction(j, cible));
      const charge = (j.a && peutLancer && j.charge > REGL.seuilLancer)
        ? Math.min(1, (j.charge - REGL.seuilLancer) / (REGL.chargeMax - REGL.seuilLancer)) : 0;
      j.jaugeCharge.visible = charge > 0;
      if (charge > 0) majJauge(j.jaugeCharge, charge, 0xf0b429);

      // Libellé d'action renvoyé au téléphone
      const lib = libelleAction(j, cible);
      const libB = libelleB(j, cible), cleLib = lib + '|' + libB;
      if (cleLib !== j.dernierLib) { j.dernierLib = cleLib; if (!j.local) versPad(j.id, { t: 'action', txt: lib, b: libB }); }
    }
    j.aPrec = j.a;
    j.a = aRecu;
  });
}

function deplacer(j, vx, vz) {
  const r = REGL.rayonJoueur;
  // Axe X
  let nx = j.x + vx;
  if (!bloque(nx, j.z, r)) j.x = nx;
  // Axe Z
  let nz = j.z + vz;
  if (!bloque(j.x, nz, r)) j.z = nz;
  // Séparation douce entre joueurs
  Jeu.joueurs.forEach(k => {
    if (k === j) return;
    const dx = j.x - k.x, dz = j.z - k.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.001 && d < 0.62) {
      const pousse = (0.62 - d) * 0.5;
      const px = dx / d * pousse, pz = dz / d * pousse;
      if (!bloque(j.x + px, j.z, r)) j.x += px;
      if (!bloque(j.x, j.z + pz, r)) j.z += pz;
    }
  });
}
function bloque(x, z, r) {
  for (const [ox, oz] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
    if (estSolide(Math.floor(x + ox), Math.floor(z + oz))) return true;
  }
  // Cartons de livraison : obstacles dynamiques
  for (const ob of Jeu.obstacles) {
    if (Math.hypot(x - ob.x, z - ob.z) < ob.r + r) return true;
  }
  return false;
}

function majPostes(dt) {
  // Qui maintient B sur quoi ?
  const aide = new Map();
  Jeu.joueurs.forEach(j => {
    if (!j.b || !j.cible) return;
    aide.set(j.cible, (aide.get(j.cible) || 0) + 1);
  });

  Jeu.postes.forEach(p => {
    p.aRendre = [];

    if (p.t === 'mortier') {
      if (p.objet && p.objet.k === 'plante' && !(p.panne > 0)) {
        const mains = aide.get(p) || 0;
        if (mains) {
          p.prog += dt * mains / REGL.broyage;
          p.tic = (p.tic || 0) + dt;
          if (p.tic > 0.13) { p.tic = 0; Son.pilon(); }
          if (p.prog >= 1) {
            p.objet = { k: 'poudre', p: p.objet.p };
            p.prog = 0;
            flotter(p.centre, 'Débité', '#e4ecec');
            Son.pret();
          }
        }
        p.jauge.visible = p.prog > 0;
        majJauge(p.jauge, p.prog, 0x9fef5f);
        if (p.mesh && p.mesh.userData.pilon && mains) {
          const t = performance.now() / 1000;
          p.mesh.userData.pilon.position.y = 1.13 + Math.abs(Math.sin(t * 11)) * 0.13;
          p.mesh.userData.pilon.rotation.z = -0.55 + Math.sin(t * 11) * 0.22;
        }
      } else {
        p.prog = 0;
        p.jauge.visible = false;
        if (p.mesh && p.mesh.userData.pilon) {
          p.mesh.userData.pilon.position.y = 1.13;
          p.mesh.userData.pilon.rotation.z = -0.55;
        }
      }
      if (p.objet) poserVisuel(p, p.objet, 0);

    } else if (p.t === 'alambic') {
      if (!p.sortie && p.contenu.length >= 2) {
        const mains = aide.get(p) || 0;
        if (mains) {
          p.prog += dt * mains / REGL.melange;
          p.tic = (p.tic || 0) + dt;
          if (p.tic > 0.2) { p.tic = 0; Son.bulle(); }
          if (p.prog >= 1) {
            const cle = p.contenu.slice().sort().join('-');
            const idx = CLE_RECETTE[cle];
            p.sortie = (idx === undefined) ? { k: 'ratee' } : { k: 'mixture', r: idx };
            p.contenu = [];
            p.prog = 0;
            flotter(p.centre, idx === undefined ? 'Difforme' : RECETTES[idx].n,
                    idx === undefined ? '#e0523c' : '#c8ff3f');
            if (idx === undefined) {
              Son.rate();
              Jeu.rateSuite = (Jeu.rateSuite || 0) + 1;
              if (Jeu.rateSuite >= 2 && !(Jeu.monstre && Jeu.monstre.actif)) {
                Jeu.rateSuite = 0;
                reveillerMonstre();
              }
            } else {
              Son.pret();
              Jeu.rateSuite = 0;
            }
          }
        }
        p.jauge.visible = p.prog > 0;
        majJauge(p.jauge, p.prog, 0xf0b429);
      } else {
        p.prog = 0;
        p.jauge.visible = false;
      }
      // Le ballon se remplit et se teinte selon ce qu'on y a versé
      if (p.mesh) {
        const liq = p.mesh.userData.liquide, fl = p.mesh.userData.flamme;
        if (liq) {
          const n = p.contenu.length;
          liq.visible = n > 0 || !!p.sortie;
          if (p.sortie) {
            liq.material.color.setHex(couleurObjet(p.sortie)); liq.material.emissive.copy(liq.material.color);
            liq.scale.set(1, 1, 1); liq.position.y = 0.94;
          } else if (n) {
            // Moyenne des teintes des poudres versées
            const c = new THREE.Color(0, 0, 0);
            p.contenu.forEach(pl => c.add(new THREE.Color(PLANTES[pl].c)));
            c.multiplyScalar(1 / n);
            liq.material.color.copy(c); liq.material.emissive.copy(c);
            const hl = 0.4 + n * 0.2; liq.scale.set(1, hl, 1); liq.position.y = 0.68 + 0.26 * hl;
          }
        }
        if (fl) {
          const chauffe = (aide.get(p) || 0) > 0;
          fl.scale.setScalar(chauffe ? 1 + Math.sin(performance.now() / 60) * 0.28 : 0.55);
          fl.material.color.setHex(chauffe ? 0xffb547 : 0x5fb8ff).multiplyScalar(chauffe ? 5 : 2);
        }
      }
      if (p.sortie) poserVisuel(p, p.sortie, 0);
      else p.contenu.forEach((pl, i) => poserVisuel(p, { k: 'poudre', p: pl }, i));

    } else if (p.t === 'etuve') {
      if (p.objet && p.panne <= 0) {
        p.t0 += dt;
        if (p.etat === 'cuisson' && p.t0 >= REGL.cuisson) {
          p.etat = 'pret'; buzzTous(); Son.pret(); flotter(p.centre, 'Chargé', '#f0b429');
        } else if (p.etat === 'pret' && p.t0 >= REGL.cuisson + REGL.fenetrePrete) {
          p.etat = 'brule';
          flotter(p.centre, 'Surcharge !', '#e0523c');
          Son.brule();
        }
        p.jauge.visible = true;
        if (p.etat === 'cuisson') {
          majJauge(p.jauge, p.t0 / REGL.cuisson, 0x4bb4ff);
          p.lampe.material.color.setHex(0x4bb4ff);
        } else if (p.etat === 'pret') {
          const reste = 1 - (p.t0 - REGL.cuisson) / REGL.fenetrePrete;
          majJauge(p.jauge, reste, reste < 0.35 ? 0xe0523c : 0xf0b429);
          p.lampe.material.color.setHex(Math.floor(p.t0 * 6) % 2 ? 0xf0b429 : 0x3a2f14);
        } else {
          majJauge(p.jauge, 1, 0x3a2f2a);
          p.lampe.material.color.setHex(0xe0523c);
        }
        if (p.mesh && p.mesh.userData.vitre) {
          p.mesh.userData.vitre.material.color.setHex(
            p.etat === 'brule' ? 0x3a1410 : (p.etat === 'pret' ? 0x6b4a12 : 0x241a30)
          );
        }
        poserVisuel(p, p.etat === 'brule' ? { k: 'brulee' } : p.objet, 0);
      } else {
        p.jauge.visible = false;
        p.lampe.material.color.setHex(0x2a2430);
        if (p.mesh && p.mesh.userData.vitre) p.mesh.userData.vitre.material.color.setHex(0x241a30);
      }
    }

    rendreVisuels(p);
  });
}

/* On accumule les objets à afficher, et on ne reconstruit les meshes
   que si l'état du poste a réellement changé. */
function poserVisuel(p, o) { p.aRendre.push(o); }

function signature(liste) {
  return liste.map(o => o.k + (o.p === undefined ? '' : o.p) + (o.r === undefined ? '' : 'r' + o.r)).join('|');
}
function rendreVisuels(p) {
  const liste = p.aRendre || [];
  const sig = signature(liste);
  if (sig === p.sig) return;
  p.sig = sig;
  while (p.visuels.children.length) p.visuels.remove(p.visuels.children[0]);
  liste.forEach((o, i) => {
    const m = meshObjet(o);
    const h = p.t === 'mortier' ? 0.9 : (p.t === 'alambic' ? (p.sortie ? 0.78 : 0.76) : 1.68);
    m.position.set(p.centre.x + (i - (liste.length - 1) / 2) * 0.24, h, p.centre.z);
    m.scale.setScalar(p.t === 'alambic' && !p.sortie ? 0.85 : 1.05);
    p.visuels.add(m);
  });
}
function buzzTous() { Jeu.joueurs.forEach(j => buzz(j)); }

function majTapis(dt) {
  for (let i = Jeu.tapis.length - 1; i >= 0; i--) {
    const e = Jeu.tapis[i];
    if (!e.chute) {
      // Blocage si l'objet devant n'a pas avancé
      let limite = TAPIS_X1;
      for (const autre of Jeu.tapis) {
        if (autre !== e && !autre.chute && autre.x > e.x) limite = Math.min(limite, autre.x - 0.72);
      }
      e.x = Math.min(limite, e.x + REGL.tapisVitesse * dt);
      e.mesh.position.set(e.x, 0.1, TAPIS_Z);
    }

    // Arrivée en bout de course
    if (e.x >= TAPIS_X1 - 0.01) {
      if (tablePoste && tablePoste.pile.length < REGL.pileTable) {
        groupeMonde.remove(e.mesh);
        Jeu.tapis.splice(i, 1);
        empiler(tablePoste, e.objet);
      } else if (!e.chute) {
        // Plus de place : la boîte bascule au sol et se perd
        e.chute = 0.01;
      }
    }
    if (e.chute) {
      e.chute += dt;
      e.mesh.position.y = Math.max(0, 0.1 - e.chute * e.chute * 3.5);
      e.mesh.rotation.z += dt * 6;
      e.mesh.position.x = e.x + e.chute * 0.9;
      if (e.chute > 0.55) {
        groupeMonde.remove(e.mesh);
        Jeu.tapis.splice(i, 1);
        Jeu.score = Math.max(0, Jeu.score - REGL.penaliteChute);
        Jeu.rates++; Jeu.combo = 0; Jeu.dernierServi = -1;
        flotter(tablePoste.centre, 'Caisse au sol', '#e0523c');
        Son.chute();
        buzzTous();
      }
    }
  }
}

const Departs = [];
function majClients(dt) {
  for (let i = Departs.length - 1; i >= 0; i--) {
    const d = Departs[i]; d.t += dt;
    d.mesh.rotation.y += (0 - d.mesh.rotation.y) * Math.min(1, dt * 8);
    d.mesh.position.z += dt * 2.2 * Math.min(1, d.t * 3);
    d.mesh.position.y = Math.abs(Math.sin(d.t * 9)) * (d.content ? 0.14 : 0.04);
    animerHumanoide(d.mesh, 1, d.t * 11, false);
    if (d.t > 1.7) { groupeMonde.remove(d.mesh); Departs.splice(i, 1); }
  }
  Jeu.clients.forEach(cl => {
    cl.reste -= dt;
    const r = cl.reste / cl.total;
    majJauge(cl.jauge, r, r < 0.25 ? 0xe0523c : (r < 0.5 ? 0xf0b429 : 0x3fbf8f));
    // Plus l'attente dure, plus le client piétine et se balance
    const nervosite = r > 0.6 ? 0.12 : (r > 0.3 ? 0.4 : 1);
    cl.phase += dt * (2.2 + nervosite * 7);
    animerHumanoide(cl.mesh, nervosite, cl.phase, false);
    cl.mesh.rotation.y = Math.PI + Math.sin(cl.phase * 0.5) * 0.22 * nervosite;
    cl.mesh.position.y = Math.abs(Math.sin(cl.phase)) * 0.03 * nervosite;
    if (cl.arrivee < 1) { cl.arrivee = Math.min(1, cl.arrivee + dt * 1.5); cl.mesh.position.z = cl.poste.centre.z + 1.15 + (1 - cl.arrivee) * (1 - cl.arrivee) * 2.4; animerHumanoide(cl.mesh, 1, cl.arrivee * 14, false); }
    cl.carte.visible = !cl.revelee;
    cl.carteRevelee.visible = cl.revelee;
    if (r < 0.25 && !cl.plainte) { cl.plainte = true; Son.impatient(); }
  });
  for (let i = Jeu.clients.length - 1; i >= 0; i--) {
    const cl = Jeu.clients[i];
    if (cl.reste <= 0) {
      Jeu.score = Math.max(0, Jeu.score - 25);
      Jeu.rates++; Jeu.combo = 0; Jeu.dernierServi = -1;
      flotter(cl.poste.centre, 'Commanditaire furieux', '#e0523c');
      Son.rate();
      retirerClient(cl);
    }
  }

  Jeu.prochainClient -= dt;
  if (Jeu.prochainClient <= 0 && Jeu.clients.length < REGL.clientsMax) {
    creerClient();
    const avancement = 1 - Jeu.temps / REGL.duree;
    const rush = Jeu.rushReste > 0 ? 0.5 : 1;   // coup de feu : deux fois plus de monde
    Jeu.prochainClient = (13 - avancement * 6 + Math.random() * 4) * rush;
  }
}

/* ========================= ÉVÉNEMENTS DE SERVICE =====================
   Trois perturbations, tirées au sort, pour que deux services ne se
   ressemblent pas et que l'équipe doive se réorganiser en cours de route.
==================================================================== */
function declencherEvenement() {
  const choix = [];
  const etuves = Jeu.postes.filter(p => p.t === 'etuve' && p.panne <= 0);
  if (etuves.length > 1) choix.push('panne');
  if (Jeu.obstacles.length < 2) choix.push('livraison');
  if (!(Jeu.monstre && Jeu.monstre.actif)) choix.push('reveil');
  choix.push('rush');
  const type = choix[Math.floor(Math.random() * choix.length)];

  if (type === 'panne') {
    const e = etuves[Math.floor(Math.random() * etuves.length)];
    e.panne = REGL.dureePanne;
    if (e.objet) { e.objet = null; e.etat = 'vide'; e.t0 = 0; }
    annoncer('Tour Tesla en panne', '#e0523c');
    Son.panne();

  } else if (type === 'livraison') {
    /* Un amas de gravats tombe et gêne la circulation, mais jamais dans
       les arches de passage : un amas dans le seul goulet couperait le
       labo en deux et rendrait la partie irrécupérable.
       Les points sont calculés sur le plan du monde : seulement des cases dont le
       voisinage 3×3 est entièrement libre (hors tapis), donc jamais dans une porte. */
    const ouverts = [];
    for (let z = 2; z < HAUT - 2; z++) for (let x = 2; x < LARG - 2; x++) {
      let ok = true;
      for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (estSolide(x + dx, z + dz) || caseA(x + dx, z + dz) === '>') { ok = false; break; }
      }
      if (ok) ouverts.push([x + 0.5, z + 0.5]);
    }
    const pasPts = Math.max(1, Math.floor(ouverts.length / 6));
    const points = ouverts.filter((_, i) => i % pasPts === 0);
    const libres = points.filter(p =>
      !Jeu.obstacles.some(o => Math.hypot(o.x - p[0], o.z - p[1]) < 1.2) &&
      !Array.from(Jeu.joueurs.values()).some(j => Math.hypot(j.x - p[0], j.z - p[1]) < 0.9));
    if (!libres.length) { Jeu.rushReste = REGL.dureeRush; annoncer('Nuit de pleine lune', '#4bd1ff'); Son.annonce(); return; }
    const pt = libres[Math.floor(Math.random() * libres.length)];
    const m = new THREE.Group();
    const carton = boite(0.72, 0.62, 0.72, 0x9a7748, 0.95);
    carton.position.y = 0.31;
    const ruban = boite(0.74, 0.09, 0.1, 0xc9b283, 0.9);
    ruban.position.y = 0.44;
    m.add(carton, ruban);
    m.traverse(o => { if (o.isMesh) o.castShadow = true; });
    m.position.set(pt[0], 0, pt[1]);
    m.rotation.y = Math.random() * 0.6 - 0.3;
    groupeMonde.add(m);
    Jeu.obstacles.push({ x: pt[0], z: pt[1], r: 0.42, mesh: m });
    annoncer('Éboulement à dégager', '#f0b429');
    Son.annonce();

  } else if (type === 'reveil') {
    reveillerMonstre();

  } else {
    Jeu.rushReste = REGL.dureeRush;
    annoncer('Nuit de pleine lune', '#4bd1ff');
    Son.annonce();
  }
}

function rangerObstacle(j) {
  for (let i = 0; i < Jeu.obstacles.length; i++) {
    const ob = Jeu.obstacles[i];
    if (Math.hypot(ob.x - j.x, ob.z - j.z) < 1.15) {
      groupeMonde.remove(ob.mesh);
      Jeu.obstacles.splice(i, 1);
      Jeu.score += 15;
      flotter(new THREE.Vector3(ob.x, 0, ob.z), 'Dégagé +15', '#c8ff3f');
      Son.poser(); buzz(j);
      return true;
    }
  }
  return false;
}

/* --------------------------- Monstre incomplet -----------------------
   Deux assemblages ratés d'affilée à la cuve de formol (ou, plus
   rarement, un tirage aléatoire comme les autres événements) réveillent
   la créature : elle erre dans le labo, bouscule les assistants sur son
   passage — ils lâchent ce qu'ils portent — et piétine les gravats. Il
   faut l'approcher et maintenir B pour l'apaiser ; personne ne s'en
   occupe, elle finit par se calmer d'elle-même.
------------------------------------------------------------------------- */
function creerMonstreMesh() {
  // D'après le roman : peau jaunâtre, longs cheveux noirs et lustrés, yeux
  // délavés, lèvres noires. (Les boulons au cou viennent du film de 1931.)
  const g = humanoide({
    peau: 0xc9b878, tenue: 0x4c4450, accent: 0x6a2434, cheveux: 0x0e0c12,
    pantalon: 0x3a352f, charlotte: false, creature: true
  });
  g.scale.set(1.6, 1.78, 1.6);             // huit pieds de haut
  g.add(ombreContact(0.55));
  g.visible = false;
  groupeActeurs.add(g);
  return g;
}

/* Poursuite de la créature : recherche de chemin sur la grille (elle contourne
   les murs et passe les portes au lieu de foncer contre le premier mur).
   Un joueur sur un radeau ou de l'autre côté de l'eau est inaccessible : elle
   reste alors sur place. */
function cheminMonstre(mo) {
  const sx = Math.floor(mo.x), sz = Math.floor(mo.z), cle = (x, z) => x * 64 + z;
  const parent = new Map([[cle(sx, sz), null]]), q = [[sx, sz]];
  const cibles = new Map();
  Jeu.joueurs.forEach(j => { if (!j.deconnecte) cibles.set(cle(Math.floor(j.x), Math.floor(j.z)), j); });
  let trouve = null;
  for (let i = 0; i < q.length && !trouve; i++) {
    const [x, z] = q[i];
    if (cibles.has(cle(x, z))) { trouve = [x, z]; break; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = z + dz, k = cle(a, b);
      if (a < 0 || b < 0 || a >= LARG || b >= HAUT || parent.has(k) || estSolide(a, b)) continue;
      parent.set(k, [x, z]); q.push([a, b]);
    }
  }
  if (!trouve) return null;
  let c = trouve, pr = parent.get(cle(c[0], c[1]));
  while (pr && !(pr[0] === sx && pr[1] === sz)) { c = pr; pr = parent.get(cle(c[0], c[1])); }
  return { pas: c, cible: cibles.get(cle(trouve[0], trouve[1])), memeCase: trouve[0] === sx && trouve[1] === sz };
}
/* Distance de marche (en cases) depuis le joueur le plus proche, pour chaque case accessible. */
function distancesDepuisJoueurs() {
  const cle = (x, z) => x * 64 + z, dist = new Map(), q = [];
  Jeu.joueurs.forEach(j => {
    const x = Math.floor(j.x), z = Math.floor(j.z);
    if (!estSolide(x, z) && !dist.has(cle(x, z))) { dist.set(cle(x, z), 0); q.push([x, z]); }
  });
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i], d = dist.get(cle(x, z));
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = x + dx, b = z + dz, k = cle(a, b);
      if (a < 0 || b < 0 || a >= LARG || b >= HAUT || dist.has(k) || estSolide(a, b)) continue;
      dist.set(k, d + 1); q.push([a, b]);
    }
  }
  return dist;
}

function reveillerMonstre() {
  if (Jeu.monstre && Jeu.monstre.actif) return;
  if (!Jeu.monstre) Jeu.monstre = { actif: false, mesh: null };
  if (!Jeu.monstre.mesh) Jeu.monstre.mesh = creerMonstreMesh();
  // Apparaît dans la salle de dissection, au point le plus loin de tout le monde
  const candidats = [];
  for (let gz = 2; gz < HAUT - 1; gz += 2) for (let gx = 2; gx < LARG - 1; gx += 2) {
    if (!estSolide(gx, gz) && !estSolide(gx - 1, gz) && !estSolide(gx + 1, gz) &&
        !estSolide(gx, gz - 1) && !estSolide(gx, gz + 1)) candidats.push([gx + 0.5, gz + 0.5]);
  }
  if (!candidats.length) candidats.push([SPAWNS[0][0], SPAWNS[0][1]]);
  let pt = candidats[0], meilleure = -1;
  const marche = distancesDepuisJoueurs();
  candidats.forEach(c => {
    const d = marche.get(Math.floor(c[0]) * 64 + Math.floor(c[1]));
    if (d !== undefined && d > meilleure) { meilleure = d; pt = c; }
  });
  Object.assign(Jeu.monstre, {
    actif: true, x: pt[0], z: pt[1], dirX: 0, dirZ: 1,
    apaisement: 0, choc: new Map(), balancement: 0
  });
  Jeu.monstre.mesh.visible = true;
  annoncer('La créature s\'est réveillée !', '#a3273f');
  Son.reveil();
  buzzTous();
  diffuserPad({ t: 'monstre_etat', phase: 'eveille' });
  diffuserPad({ t: 'alerte', texte: 'La créature rôde ! Portez-lui glands et baies (panier), ou maintenez B' });
}

function apaiserMonstre(bonus) {
  const mo = Jeu.monstre;
  if (!mo || !mo.actif) return;
  mo.actif = false;
  if (mo.mesh) mo.mesh.visible = false;
  if (bonus === 'offrande') {
    Jeu.score += 100;
    flotter(new THREE.Vector3(mo.x, 0, mo.z), 'Elle accepte l\'offrande +100', '#c9a24a');
    annoncer('La créature mange les glands et s\'éloigne', '#c9a24a');
  } else if (bonus) {
    Jeu.score += 60;
    flotter(new THREE.Vector3(mo.x, 0, mo.z), 'Apaisée +60', '#c8ff3f');
    annoncer('La créature s\'est calmée', '#c8ff3f');
  } else {
    annoncer('La créature s\'est calmée', '#c8ff3f');
  }
  Son.apaise();
  diffuserPad({ t: 'monstre_etat', phase: 'calme' });
}

function majMonstre(dt) {
  const mo = Jeu.monstre;
  if (!mo || !mo.actif) return;
  const r = REGL.monstreRayon;

  // Marche vers l'assistant le plus proche (par le chemin, pas à vol d'oiseau)
  const ch = cheminMonstre(mo);
  let vx = 0, vz = 0;
  if (ch) {
    let wx, wz;
    if (ch.memeCase) { wx = ch.cible.x; wz = ch.cible.z; }
    else { wx = ch.pas[0] + 0.5; wz = ch.pas[1] + 0.5; }
    let dx = wx - mo.x, dz = wz - mo.z;
    // s'aligner sur le centre de la case avant de s'engager dans un couloir
    if (!ch.memeCase) {
      if (Math.abs(dz) >= Math.abs(dx)) { if (Math.abs(dx) > 0.12) dz *= 0.15; }
      else if (Math.abs(dz) > 0.12) dx *= 0.15;
    }
    const n = Math.hypot(dx, dz) || 1;
    vx = dx / n; vz = dz / n;
    mo.dirX = vx; mo.dirZ = vz;
  }
  const libre = (x, z) => !['-1', '1'].some(sx => ['-1', '1'].some(sz =>
    estSolide(Math.floor(x + Number(sx) * r), Math.floor(z + Number(sz) * r))));
  const pas = REGL.monstreVitesse * dt;
  const nx = mo.x + vx * pas;
  if (libre(nx, mo.z)) mo.x = nx;
  const nz = mo.z + vz * pas;
  if (libre(mo.x, nz)) mo.z = nz;

  // Piétine les gravats sur son passage
  for (let i = Jeu.obstacles.length - 1; i >= 0; i--) {
    const ob = Jeu.obstacles[i];
    if (Math.hypot(ob.x - mo.x, ob.z - mo.z) < ob.r + r) {
      groupeMonde.remove(ob.mesh);
      Jeu.obstacles.splice(i, 1);
    }
  }

  mo.balancement += dt * 9;
  mo.mesh.position.set(mo.x, 0, mo.z);
  mo.mesh.rotation.y = Math.atan2(mo.dirX, mo.dirZ);
  animerHumanoide(mo.mesh, 1, mo.balancement, false);

  // Bouscule les assistants trop proches : ils lâchent ce qu'ils portent
  Jeu.joueurs.forEach(j => {
    if (j.deconnecte) return;
    const d = Math.hypot(j.x - mo.x, j.z - mo.z);
    const dernier = mo.choc.get(j.id) || 0;
    if (d < r + REGL.rayonJoueur + 0.15 && performance.now() - dernier > 1400) {
      mo.choc.set(j.id, performance.now());
      if (j.objet) { const o = j.objet; poser(j, null); atterrir(o, j.x, j.z); }
      const dx = j.x - mo.x, dz = j.z - mo.z, n = Math.hypot(dx, dz) || 1;
      const px = j.x + dx / n * 0.8, pz = j.z + dz / n * 0.8;
      if (!estSolide(Math.floor(px), Math.floor(j.z))) j.x = px;
      if (!estSolide(Math.floor(j.x), Math.floor(pz))) j.z = pz;
      buzz(j, true);
      flotter(j.mesh.position.clone(), 'Repoussé !', '#a3273f');
      Son.chute();
    }
  });

  // Apaisement collectif : maintenir B à portée
  let aidants = 0;
  Jeu.joueurs.forEach(j => {
    if (!j.deconnecte && j.b && Math.hypot(j.x - mo.x, j.z - mo.z) < REGL.monstrePortee) aidants++;
  });
  if (aidants > 0) {
    mo.apaisement += dt * aidants;
    if (mo.apaisement >= REGL.monstreApaisement) apaiserMonstre(true);
  } else if (mo.apaisement > 0) {
    mo.apaisement = Math.max(0, mo.apaisement - dt * 0.4);
  }
}


/* ==================== DÉCOR & MÉCANIQUES PAR NIVEAU ====================
   Chaque monde garde la même chaîne de production (déterrer → découper →
   tremper → charger → expédier). Ce qui change, c'est la contrainte
   posée par-dessus — le principe d'Overcooked : on ne change pas la
   recette, on change ce qui empêche d'y accéder.
   ====================================================================== */
const Mode = {
  lanternes: [],      // village : cônes de patrouille
  alerte: 0,          // village : jauge de bruit
  derive: [],         // banquise : icebergs qui tanguent
  radeaux: [],        // banquise : flux continu, toujours bas vers haut
  casesEauChenal: [], // banquise : toutes les cases d'eau du chenal (sûres seulement près du radeau)
  eclaboussures: [],  // banquise : anneaux au moment d'une émergence/immersion
  bougies: [],        // genève
  fenetres: [],       // genève : à barricader, trois planches chacune
  menace: 0,          // genève : progression de la créature
  ventProchain: 7,    // genève : compte à rebours avant la prochaine bourrasque
  barricades: 0,
  fiancee: null,      // orcades
  maree: null,        // orcades : bande de marée qui ralentit
  conscience: 0,
  membresRestants: 0
};

/* Marée haute aux Orcades : on patauge à 55 % de la vitesse dans la bande. */
function facteurSol(j) {
  const M = Mode.maree;
  if (M && M.etat === 'haute' && j.z >= M.z0 && j.z < M.z1) return 0.55;
  return 1;
}

/* Vrai si aucun mur/poste solide entre (x0,z0) et (x1,z1) : un joueur caché
   derrière une stalle n'est pas vu par la lanterne. */
function ligneLibre(x0, z0, x1, z1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (estSolide(Math.floor(x0 + (x1 - x0) * t), Math.floor(z0 + (z1 - z0) * t))) return false;
  }
  return true;
}

function construireDecorNiveau(fixe) {
  Mode.lanternes.length = 0; Mode.bougies.length = 0; Mode.fenetres.length = 0;
  Mode.eclaboussures.length = 0; Mode.radeaux.length = 0; Mode.casesEauChenal.length = 0;
  Mode.alerte = 0; Mode.menace = 0; Mode.barricades = 0; Mode.ventProchain = 7;
  Mode.fiancee = null; Mode.conscience = 0; Mode.maree = null;
  const m = niveauCourant.mode;

  if (m === 'glace') {
    if (Ambiance.chauveSouris) { Ambiance.chauveSouris.visible = false; Ambiance.chauveSouris.userData.vol = null; }
    for (let z = 0; z < HAUT; z++) for (let x = 0; x < LARG; x++) if (caseA(x, z) === '~') Mode.casesEauChenal.push([x, z]);
    /* Deux radeaux de rondins remontent le chenal en continu : c'est
       l'unique lien entre les deux rives. */
    const cfg = niveauCourant.radeau, NB_RADEAUX = 2;     // à 3, ils se touchaient : l'eau n'était plus un danger
    for (let i = 0; i < NB_RADEAUX; i++) {
      const bloc = new THREE.Group();           // rondins liés : se distingue de la banquise au premier coup d'œil
      for (let k = 0; k < 9; k++) bloc.add(pose(cyl(0.135, 0.135, 1.3 + bruitHash(k + i) * 0.14, [0x9a6b42, 0x86583a, 0xa87850][k % 3], 0.9, 0, 10), 0, -0.1, -1.1 + k * 0.275, 0, 0, ROT90));
      [-0.42, 0.42].forEach(x => bloc.add(pose(boite(0.11, 0.05, 2.5, 0xd8b878, 1), x, 0.05, 0)));
      fusionner(bloc);
      bloc.add(pose(cyl(0.025, 0.03, 0.85, C_BOIS_S, 0.9), 0.52, 0.42, -1.05));
      const fanion = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.2), new THREE.MeshStandardMaterial({ color: 0xe0523c, side: THREE.DoubleSide, roughness: 0.8 }));
      fanion.geometry.translate(0.17, 0, 0); fanion.position.set(0.53, 0.72, -1.05); bloc.add(fanion);
      groupeMonde.add(bloc);
      Mode.radeaux.push({ mesh: bloc, fanion: fanion, x: cfg.x, z: cfg.z1 - i * ((cfg.z1 - cfg.z0 + 1.2) / NB_RADEAUX), vitesse: (cfg.z1 - cfg.z0) / 6.5 });
    }
  }

  if (m === 'discretion') {
    /* Villageois en ronde : travailler dans leur halo fait monter l'alerte */
    niveauCourant.lanternes.forEach(([x, z], i) => {
      const h = new THREE.Mesh(new THREE.CircleGeometry(1.8, 40), new THREE.MeshBasicMaterial({ map: textureHaloSol(), color: 0xffd98a, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      h.rotation.x = -Math.PI / 2; h.position.set(x + 0.5, 0.03, z + 0.5); groupeMonde.add(h);
      const lum = new THREE.PointLight(0xffb860, 6, 5.5, 1.7); lum.position.set(x + 0.5, 1.25, z + 0.7); groupeMonde.add(lum);
      let gx = x, dx = x;
      while (!estSolide(gx - 1, z) && x - gx < 5) gx--;       // patrouille bornée (±5 cases), jamais à travers les murs
      while (!estSolide(dx + 1, z) && dx - x < 5) dx++;
      const v = humanoide({ peau: 0xe0b48f, tenue: [0x7a5a3a, 0x5a6a4a, 0x6a4a4a][i % 3], accent: 0xd8c8a0, cheveux: 0x3a2618, pantalon: 0x4a3a2c, charlotte: false, chapeau: 0x5a4028, hautChapeau: 0.1 });
      v.scale.setScalar(1.12); v.add(ombreContact(0.5));
      const lant = new THREE.Group(); lant.add(pose(boite(0.13, 0.03, 0.13, C_FER, 0.4, 0.8), 0, -0.1, 0), pose(boite(0.13, 0.03, 0.13, C_FER, 0.4, 0.8), 0, 0.1, 0), pose(tore(0.05, 0.01, C_FER, 0.4, 0.8), 0, 0.15, 0));
      const f = creerFlamme(0xffb850, 0, 0, false, 1.6); f.position.y = -0.09; lant.add(f); lant.position.set(0, -0.52, 0.06); v.userData.membres.brasD.add(lant);
      v.position.set(x + 0.5, 0, z + 0.5); groupeMonde.add(v);
      Mode.lanternes.push({ mesh: h, lum: lum, phase: i * 2.1, marche: 0, vil: v, dir: 1, x0: gx + 0.9, x1: dx + 0.1, z: z + 0.5, x: x + 0.5, vue: false });
    });
  }

  if (m === 'defense') {
    /* Bougies : le vent les éteint, la créature accélère dans le noir. */
    niveauCourant.points.slice(0, 5).forEach(([x, z]) => {
      const g = new THREE.Group();
      g.add(pose(tour([[0.17, 0], [0.16, 0.04], [0.05, 0.08], [0.035, 0.3], [0.06, 0.34], [0.12, 0.38], [0.12, 0.41], [0, 0.41]], C_LAITON, 0.28, 0.95), 0, 0, 0)); fusionner(g);
      const cire = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.34, 12), mat(0xf4ead4, 0.6)); cire.castShadow = true;
      const fl = creerFlamme(0xffb45a, 5, 5.5, true, 1.5);
      g.add(cire, fl); g.position.set(x, 0, z); groupeMonde.add(g);
      Mode.bougies.push({ x: x, z: z, groupe: g, flamme: fl, cire: cire, allumee: true, meche: 1, reserve: 1 });
    });
    /* Fenêtres à barricader (A, les mains vides) : les planches freinaient
       déjà la créature dans les calculs, mais rien ne permettait d'en poser. */
    [4.4, 16.4].forEach(x => {
      const planches = [0, 1, 2].map(k => { const p = new THREE.Group(); p.add(pose(boite(1.35, 0.17, 0.06, [0x9a6b42, 0x86583a, 0xa87850][k], 0.9), 0, 0, 0), pose(sph(0.025, C_FER, 0.4, 0.8), -0.58, 0, 0.035), pose(sph(0.025, C_FER, 0.4, 0.8), 0.58, 0, 0.035)); fusionner(p); p.position.set(x, 1.0 + k * 0.38, 1.22); p.rotation.z = [0.09, -0.12, 0.06][k]; p.visible = false; groupeMonde.add(p); return p; });
      Mode.fenetres.push({ x: x, z: 1.5, planches: planches, n: 0, repos: 0 });
    });
  }

  if (m === 'demontage') {
    /* La Fiancée : chaque membre retiré la réveille un peu. */
    const cx = LARG / 2, cz = HAUT * 0.47;
    const f = humanoide({ peau: 0xd2c8a8, tenue: 0xe2dcea, accent: 0xb07de0, cheveux: 0x3a2630, pantalon: 0x8a80a0, charlotte: false, long: true });
    f.scale.set(1.4, 1.55, 1.4); f.position.set(cx, 0.1, cz); groupeMonde.add(f);
    fixe.add(pose(cyl(0.62, 0.7, 0.12, 0x93a4ac, 0.8, 0, 28), cx, 0.06, cz)); [-1, 1].forEach(s => fixe.add(pose(cyl(0.035, 0.05, 1.5, C_FER, 0.4, 0.8), cx + s * 0.62, 0.85, cz - 0.3)));
    fixe.add(pose(cyl(0.03, 0.03, 1.3, C_FER, 0.4, 0.8), cx, 1.58, cz - 0.3, 0, 0, ROT90));
    [-1, 1].forEach(s => { const c = creerFlamme(0xc89aff, 3.2, 4.5, s > 0, 1.3); c.position.set(cx + s * 0.62, 1.62, cz - 0.3); groupeMonde.add(c); });
    Mode.fiancee = { mesh: f, x: cx, z: cz };
    Mode.membresRestants = 4;
    const b = niveauCourant.maree || { z0: 7, z1: 8 };
    const nappe = new THREE.Mesh(new THREE.PlaneGeometry(LARG - 2, b.z1 - b.z0 + 0.5), new THREE.MeshStandardMaterial({ color: 0x3f93ad, roughness: 0.08, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 2.5 }));
    nappe.rotation.x = -Math.PI / 2; nappe.position.set(LARG / 2, 0.1, (b.z0 + b.z1) / 2); groupeMonde.add(nappe);
    Mode.maree = { mesh: nappe, z0: b.z0, z1: b.z1, etat: 'basse', reste: 26 };
  }
}
let texHaloSol = null;
function textureHaloSol() {
  if (texHaloSol) return texHaloSol;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), gr = g.createRadialGradient(128, 128, 10, 128, 128, 127);
  gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(0.86, 'rgba(255,255,255,.42)'); gr.addColorStop(0.93, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return (texHaloSol = new THREE.CanvasTexture(cv));
}

/* ------------------------- Mécaniques par monde ---------------------- */
function majMode(dt) {
  const m = niveauCourant.mode;
  if (m === 'aucun') return;

  if (m === 'glace') {
    // Les icebergs tanguent doucement : la banquise dérive, elle est vivante
    Mode.derive.forEach(d => {
      d.ph += dt * 0.5;
      d.mesh.position.y = d.base + Math.sin(d.ph) * 0.09;
      d.mesh.rotation.z = Math.sin(d.ph * 0.7) * 0.035;
    });
    const H_BLOC = 0.5;
    const Y_HAUT = -H_BLOC / 2 + 0.04, Y_BAS = -H_BLOC / 2 - 0.62;

    function eclabousser(x, z, montante) {
      const anneau = new THREE.Mesh(
        new THREE.RingGeometry(0.05, 0.16, 20),
        new THREE.MeshBasicMaterial({
          color: montante ? 0xdff3ff : 0x8fbdd6, transparent: true, opacity: 0.85, side: THREE.DoubleSide
        })
      );
      anneau.rotation.x = -Math.PI / 2;
      anneau.position.set(x, 0.06, z);
      groupeMonde.add(anneau);
      Mode.eclaboussures.push({ mesh: anneau, t: 0 });
    }

    // Noyade unifiée : toute case du chenal sans plateforme émergée
    // dessous en ce moment précis fait tomber à l'eau -- on perd ce
    // qu'on porte et on réapparaît au ponton sûr.
    function noyer(j, x, z) {
      if (j.graceGlace > 0) return;
      eclabousser(x + 0.5, z + 0.5, false);
      Son.chute(); buzz(j, true);
      if (j.objet) { poser(j, null); }
      flotter(new THREE.Vector3(x + 0.5, 0, z + 0.5), 'À l\'eau !', '#8fd8ff');
      const abri = niveauCourant.abri;
      j.x = abri[0]; j.z = abri[1];
      j.gx = 0; j.gz = 0;
      j.graceGlace = 1.4;
    }

    Jeu.joueurs.forEach(j => { if (j.graceGlace > 0) j.graceGlace -= dt; });

    // Flux continu : chaque radeau monte, toujours dans le même sens --
    // jamais d'aller-retour. Une fois sorti du chenal par le haut, il
    // réapparaît aussitôt tout en bas pour repartir.
    const cfgR = niveauCourant.radeau;
    Mode.radeaux.forEach(r => {
      r.z -= r.vitesse * dt;
      if (r.z < cfgR.z0 - 0.6) r.z = cfgR.z1 + 0.6;
      const bout = Math.max(0, cfgR.z0 - r.z, r.z - cfgR.z1);           // plonge aux deux bouts au lieu d'apparaître d'un coup
      r.mesh.position.set(r.x, 0.02 + Math.sin(performance.now() / 700 + r.z) * 0.025 - bout * 0.8, r.z);
      r.mesh.rotation.z = Math.sin(performance.now() / 900 + r.z) * 0.012;
      r.fanion.rotation.y = Math.sin(performance.now() / 260) * 0.5;
    });

    // Une case du chenal n'est sûre que si un radeau s'y trouve
    // précisément en ce moment -- ailleurs, c'est de l'eau nue.
    Mode.casesEauChenal.forEach(([x, z]) => {
      const sur = Mode.radeaux.some(r => Math.abs(r.z - (z + 0.5)) < 1.25);
      Jeu.joueurs.forEach(j => {
        if (!j.deconnecte && Math.floor(j.x) === x && Math.floor(j.z) === z && !sur) noyer(j, x, z);
      });
    });

    for (let i = Mode.eclaboussures.length - 1; i >= 0; i--) {
      const e = Mode.eclaboussures[i];
      e.t += dt;
      e.mesh.scale.setScalar(1 + e.t * 7);
      e.mesh.material.opacity = Math.max(0, 0.85 - e.t * 1.7);
      if (e.t > 0.5) { groupeMonde.remove(e.mesh); Mode.eclaboussures.splice(i, 1); }
    }
  }

  if (m === 'discretion') {
    Mode.lanternes.forEach(l => {
      l.phase += dt * 0.55;
      const xPrec = l.x;
      l.x = l.x0 + (l.x1 - l.x0) * (0.5 + Math.sin(l.phase) * 0.5);
      l.mesh.position.x = l.x;
      l.lum.position.x = l.x;
      if (l.vil) {
        // Le villageois porte la lanterne : il marche, tourné vers son sens de patrouille
        const v = (l.x - xPrec) / Math.max(dt, 1e-4);
        if (Math.abs(v) > 0.05) l.dir = v > 0 ? 1 : -1;
        l.marche += dt * 6;
        l.vil.position.set(l.x - l.dir * 0.35, 0, l.z);
        l.vil.rotation.y = l.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        animerHumanoide(l.vil, Math.min(Math.abs(v) / 1.2, 1), l.marche, false);
      }
    });
    // Le bruit ne compte que si quelqu'un travaille dans un faisceau
    let bruit = 0;
    Jeu.joueurs.forEach(j => {
      if (!j.b) return;
      const p = posteVise(j);
      if (!p) return;
      const fort = (p.t === 'mortier') ? 1 : (p.t === 'etuve' ? 0.7 : 0.15);
      Mode.lanternes.forEach(l => {
        if (Math.hypot(j.x - l.x, j.z - l.z) < 1.8 && ligneLibre(l.x, l.z, j.x, j.z)) { bruit += fort; l.vue = true; }
      });
    });
    // Retour visuel : le halo vire au rouge tant qu'on travaille dedans
    Mode.lanternes.forEach(l => {
      l.mesh.material.color.setHex(l.vue ? 0xff5a3c : 0xffd98a);
      l.mesh.material.opacity = l.vue ? 0.75 : 0.3;
      l.vue = false;
    });
    Mode.alerte = Math.max(0, Math.min(1, Mode.alerte + (bruit > 0 ? bruit * dt * 0.22 : -dt * 0.12)));
    if (Mode.alerte >= 1) {
      Mode.alerte = 0;
      // Les villageois jettent des pierres : des stations cassent un moment
      const cassables = Jeu.postes.filter(p => p.t === 'etuve' || p.t === 'mortier');
      const cible = cassables[Math.floor(Math.random() * cassables.length)];
      if (cible) { cible.panne = REGL.dureePanne; flotter(cible.centre, 'Pierre !', '#e0523c'); }
      annoncer('Les villageois vous ont entendus !', '#e0523c');
      Son.panne(); buzzTous();
      diffuserPad({ t: 'alerte', texte: 'Repérés ! Travaillez dans l\'ombre' });
    }
  }

  if (m === 'defense') {
    // La mèche se consume : la cire raccourcit, la flamme rétrécit, puis
    // le cierge s'éteint pour de bon (il faut le remplacer par un plus court)
    Mode.bougies.forEach(b => {
      if (b.allumee) {
        b.meche -= dt / 90;
        if (b.meche <= 0) {
          b.meche = 0; b.allumee = false; b.flamme.visible = false;
          flotter(new THREE.Vector3(b.x, 0, b.z), 'Consumée', '#c9a24a');
        }
      }
      const h = 0.25 + 0.75 * Math.max(0, b.meche);
      b.cire.scale.y = h;
      b.cire.position.y = 0.4 + 0.17 * h;
      b.flamme.position.y = 0.4 + 0.34 * h;
      b.flamme.scale.setScalar(0.45 + 0.55 * Math.max(0, b.meche));
    });
    // Le vent souffle les bougies une à une
    Mode.ventProchain -= dt;
    if (Mode.ventProchain <= 0) {
      const vives = Mode.bougies.filter(b => b.allumee);
      if (vives.length) {
        const b = vives[Math.floor(Math.random() * vives.length)];
        b.allumee = false; b.flamme.visible = false;
        flotter(new THREE.Vector3(b.x, 0, b.z), 'Soufflée', '#7d8b93');
      }
      Mode.ventProchain = 11 + Math.random() * 7;
    }
    // Plus il fait noir, plus elle avance vite
    const allumees = Mode.bougies.filter(b => b.allumee).length;
    const noir = 1 - allumees / Math.max(1, Mode.bougies.length);
    Mode.menace += dt * (0.55 + noir * 1.5) * (1 - Math.min(0.75, Mode.barricades * 0.12));
    if (Mode.menace >= 100) {
      Mode.menace = 60;
      let aRetirer = 2;
      Mode.fenetres.forEach(f => { while (aRetirer > 0 && f.n > 0) { f.n--; f.planches[f.n].visible = false; aRetirer--; } });
      Mode.barricades = Mode.fenetres.reduce((a, f) => a + f.n, 0);
      annoncer('Elle a forcé une barricade !', '#e0523c');
      Son.reveil(); buzzTous();
    }
  }

  if (m === 'demontage' && Mode.maree) {
    const M = Mode.maree;
    M.reste -= dt;
    if (M.etat === 'basse' && M.reste <= 0) {
      M.etat = 'alerte'; M.reste = 3;
      annoncer('La marée monte !', '#4aa3c7');
    } else if (M.etat === 'alerte' && M.reste <= 0) {
      M.etat = 'haute'; M.reste = 8;
    } else if (M.etat === 'haute' && M.reste <= 0) {
      M.etat = 'basse'; M.reste = 30 + Math.random() * 12;
    }
    const cible = M.etat === 'haute' ? 0.72
      : M.etat === 'alerte' ? 0.1 + 0.08 * Math.sin(performance.now() / 120) : 0;
    M.mesh.material.opacity += (cible - M.mesh.material.opacity) * Math.min(1, dt * 5);
  }

  if (m === 'demontage') {
    if (!Mode.fiancee) return;
    // Démontée : plus rien à réveiller (avant, la jauge continuait de monter
    // et rappelait le monstre alors que le modèle était masqué)
    if (Mode.membresRestants <= 0) { Mode.conscience = 0; return; }
    // Elle se réveille toute seule, lentement ; chaque membre retiré accélère
    Mode.conscience = Math.min(100, Mode.conscience + dt * (1.1 + (4 - Mode.membresRestants) * 0.9));
    const f = Mode.fiancee.mesh;
    const t = performance.now() / 1000;
    f.position.y = 0.12 + Math.sin(t * 2) * 0.02 * (Mode.conscience / 100);
    f.rotation.y = Math.sin(t * 0.7) * 0.25 * (Mode.conscience / 100);
    if (Mode.conscience >= 100 && !(Jeu.monstre && Jeu.monstre.actif)) {
      Mode.conscience = 35;
      reveillerMonstre();
    }
  }
}

/* Bandeau d'état propre à chaque monde, sous le chrono. */
function majBandeauMode() {
  const el = document.getElementById('bandeauMode');
  if (!el) return;
  const m = niveauCourant.mode;
  if (m === 'aucun' || Jeu.phase !== 'jeu') { el.style.display = 'none'; return; }
  el.style.display = 'flex';
  let lib = '', val = 0, coul = niveauCourant.accent;
  if (m === 'glace') {
    // Plus de jauge de radeau ici : l'indicateur partagé de risque de
    // réveil de la créature (Jeu.rateSuite, global à tous les mondes)
    // prend sa place.
    lib = 'Risque de réveil · ' + (Jeu.rateSuite || 0) + '/2 ratés';
    val = (Jeu.rateSuite || 0) / 2; coul = '#a3273f';
  } else if (m === 'discretion') {
    lib = 'Attention du village'; val = Mode.alerte; coul = '#f0b429';
  } else if (m === 'defense') {
    const a = Mode.bougies.filter(b => b.allumee).length;
    lib = 'Elle approche · ' + a + '/' + Mode.bougies.length + ' bougies · ' + Mode.barricades + '/6 planches';
    val = Mode.menace / 100; coul = '#e0523c';
  } else if (m === 'demontage') {
    lib = 'Conscience de la Fiancée · ' + Mode.membresRestants + ' membres';
    val = Mode.conscience / 100; coul = '#b07de0';
  }
  el.querySelector('.libelle').textContent = lib;
  const b = el.querySelector('.remplissage');
  b.style.width = Math.round(Math.max(0, Math.min(1, val)) * 100) + '%';
  b.style.background = coul;
}

function majEvenements(dt) {
  if (Jeu.rushReste > 0) {
    Jeu.rushReste -= dt;
    if (Jeu.rushReste <= 0) { Jeu.rushReste = 0; annoncer('Le calme revient', '#c8ff3f'); }
  }
  Jeu.postes.forEach(p => {
    if (p.panne > 0) {
      p.panne -= dt;
      if (p.lampe) p.lampe.material.color.setHex(Math.floor(performance.now() / 220) % 2 ? 0xe0523c : 0x2a1a18);
      if (p.panne <= 0) { p.panne = 0; flotter(p.centre, 'Réparée', '#c8ff3f'); Son.pret(); }
    }
  });
  Jeu.prochainEvenement -= dt;
  if (Jeu.prochainEvenement <= 0 && Jeu.temps > 20) {
    declencherEvenement();
    Jeu.prochainEvenement = REGL.ecartEvenement * (0.75 + Math.random() * 0.5);
  }
}

/* Bandeau d'annonce */
let annonceTimer = null;
function annoncer(texte, couleur) {
  const el = document.getElementById('annonce');
  el.textContent = texte;
  el.style.color = couleur;
  el.classList.add('visible');
  clearTimeout(annonceTimer);
  annonceTimer = setTimeout(() => el.classList.remove('visible'), 2600);
}

/* =============================== HUD =============================== */
const $chrono = document.getElementById('chrono');
const $score = document.getElementById('score');
const $equipe = document.getElementById('equipe');
const $commandes = document.getElementById('commandes');
const $voile = document.getElementById('voile');
const $code = document.getElementById('code');
const $lien = document.getElementById('lien');
const $listeJ = document.getElementById('liste');
const $consigne = document.getElementById('consigne');

$code.textContent = Jeu.salon;

/* Lien de la manette + QR code à scanner */
const base = ((location.origin && location.origin !== 'null') ? location.origin + location.pathname : location.href.split(/[?#]/)[0]).replace(/[^/]*$/, '');
let urlManette = base + 'controller.html?room=' + Jeu.salon;
if (params.get('relay')) urlManette += '&relay=' + encodeURIComponent(params.get('relay'));

$lien.innerHTML = 'Scanne le code, ou va sur<br><b>' + urlManette + '</b>';

(function dessinerQR() {
  const cv = document.getElementById('qr');
  try {
    const q = qrEncoder()(urlManette);
    const marge = 4, n = q.taille, cote = n + marge * 2, ech = 8;
    cv.width = cote * ech; cv.height = cote * ech;
    const g = cv.getContext('2d');
    g.fillStyle = '#f4f7f4';
    g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#0b1310';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (q.modules[y][x]) g.fillRect((x + marge) * ech, (y + marge) * ech, ech, ech);
      }
    }
  } catch (e) {
    // Si l'URL est trop longue pour un QR, on retombe sur le lien écrit
    document.getElementById('cadreQR').style.display = 'none';
  }
})();

const $combo = document.getElementById('combo');
const $barreObj = document.querySelector('#barreObj i');
const $prochainObj = document.getElementById('prochainObj');

function majHud() {
  document.body.classList.toggle('enjeu', Jeu.phase === 'jeu');
  document.body.classList.toggle('glace', niveauCourant.mode === 'glace');
  const m = Math.floor(Jeu.temps / 60), s = Math.floor(Jeu.temps % 60);
  $chrono.textContent = m + ':' + String(s).padStart(2, '0');
  $chrono.classList.toggle('urgent', Jeu.temps < 30);
  if (Jeu.scoreAffiche !== Jeu.score) {
    const ecart = Jeu.score - (Jeu.scoreAffiche || 0), v = Math.abs(ecart) < 3 ? Jeu.score : Math.round((Jeu.scoreAffiche || 0) + ecart * 0.16 + Math.sign(ecart));
    if (Jeu.scoreVise !== Jeu.score) { Jeu.scoreVise = Jeu.score; $score.className = ''; void $score.offsetWidth; $score.className = ecart > 0 ? 'saut' : 'perte'; }
    Jeu.scoreAffiche = v; $score.textContent = v;
  }
  const leg = document.getElementById('legende');
  if (leg) leg.classList.toggle('cache', Jeu.phase !== 'jeu' || Jeu.intro > 0 || REGL.duree - Jeu.temps > 30);

  $combo.textContent = 'série x' + (1 + Jeu.combo);
  $combo.classList.toggle('on', Jeu.combo > 0);

  const max = OBJECTIFS[OBJECTIFS.length - 1].s;
  $barreObj.style.width = Math.min(100, Jeu.score / max * 100) + '%';
  const suivant = OBJECTIFS.find(o => Jeu.score < o.s);
  if (suivant) {
    $prochainObj.textContent = suivant.n + ' ' + suivant.s;
    $barreObj.style.background = suivant.c;
  } else {
    $prochainObj.textContent = 'tous les paliers atteints';
    $barreObj.style.background = OBJECTIFS[2].c;
  }
}

/* Crans des paliers sur la jauge d'objectif */
(function cransObjectif() {
  const cont = document.getElementById('barreObj');
  const max = OBJECTIFS[OBJECTIFS.length - 1].s;
  OBJECTIFS.slice(0, -1).forEach(o => {
    const c = document.createElement('span');
    c.className = 'cran';
    c.style.left = (o.s / max * 100) + '%';
    cont.appendChild(c);
  });
})();

/* Personnalisation légère : un accessoire de tête par joueur, qu'on change
   d'un clic sur sa fiche au lobby. Mémorisé par nom dans le navigateur. */
const ACCESSOIRES = [
  { id: 'bonnet', nom: 'Bonnet' },
  { id: 'hautdeforme', nom: 'Haut-de-forme' },
  { id: 'lunettes', nom: 'Lunettes' },
  { id: 'ruban', nom: 'Ruban' },
  { id: 'marin', nom: 'Bonnet de marin' },
  { id: 'foulard', nom: 'Foulard' }
];
/* Costumes : les personnages du roman (Mary Shelley, 1818). Chacun règle un
   accessoire et un coloris (le coloris n'est pris que s'il est libre). */
const ROLES = [
  { id: 'victor',    nom: 'Victor Frankenstein', acc: 'lunettes',    col: 'noir' },
  { id: 'clerval',   nom: 'Henry Clerval',       acc: 'bonnet',      col: 'vert' },
  { id: 'elizabeth', nom: 'Elizabeth Lavenza',   acc: 'ruban',       col: 'rose' },
  { id: 'justine',   nom: 'Justine Moritz',      acc: 'ruban',       col: 'jaune' },
  { id: 'walton',    nom: 'Robert Walton',       acc: 'marin',       col: 'bleu' },
  { id: 'waldman',   nom: 'M. Waldman',          acc: 'hautdeforme', col: 'violet' },
  { id: 'safie',     nom: 'Safie',               acc: 'foulard',     col: 'orange' }
];
function lireRoles() {
  try { return JSON.parse(localStorage.getItem('frankencook_role') || '{}') || {}; } catch (e) { return {}; }
}
function lirePersos() {
  try { return JSON.parse(localStorage.getItem('frankencook_perso') || '{}') || {}; } catch (e) { return {}; }
}
function appliquerAccessoire(j, id) {
  if (!ACCESSOIRES.some(a => a.id === id)) id = 'bonnet';
  if (j.accessoire) { j.mesh.userData.tete.remove(j.accessoire); j.accessoire = null; }
  const coiffe = j.mesh.userData.coiffe || [];
  const sansBonnet = ['hautdeforme', 'ruban', 'marin', 'foulard'];
  coiffe.forEach(m => { m.visible = sansBonnet.indexOf(id) < 0; });
  const c = parseInt(j.couleur.slice(1), 16);
  const cc = (typeof COLORIS !== 'undefined' && COLORIS.find(x => x.id === j.coloris) || { haut: c }).haut;
  const acc = new THREE.Group();
  if (id === 'hautdeforme') {
    const noir = mat(0x1d1f24, 0.6);
    const bord = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 20), noir);
    bord.position.y = 1.58;
    const haut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.3, 18), noir);
    haut.position.y = 1.74;
    const ruban = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.06, 18), mat(c, 0.5));
    ruban.position.y = 1.64;
    acc.add(bord, haut, ruban);
  } else if (id === 'lunettes') {
    const cadre = mat(c, 0.4), verre = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.55 });
    [-0.08, 0.08].forEach(x => {
      const anneau = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 8, 16), cadre);
      anneau.position.set(x, 1.435, 0.2);
      const disque = new THREE.Mesh(new THREE.CircleGeometry(0.056, 14), verre);
      disque.position.set(x, 1.435, 0.202);
      acc.add(anneau, disque);
    });
    const sangle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 24), mat(0x1d1f24, 0.8));
    sangle.position.y = 1.43; sangle.rotation.x = Math.PI / 2; sangle.scale.set(1, 1, 0.9);
    acc.add(sangle);
  } else if (id === 'ruban') {
    const cheveux = new THREE.Mesh(
      new THREE.SphereGeometry(0.192, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.2), mat(0x4a3222, 0.95)
    );
    cheveux.position.y = 1.4;
    const noeud = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), mat(cc, 0.5));
    noeud.position.set(0.15, 1.53, 0.07);
    acc.add(cheveux, noeud);
    [-1, 1].forEach(sg => {
      const aile = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 8), mat(cc, 0.5));
      aile.rotation.z = sg * Math.PI / 2;
      aile.position.set(0.15 + sg * 0.07, 1.53, 0.07);
      acc.add(aile);
    });
  } else if (id === 'marin') {
    const laine = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.1), mat(0x1f3550, 0.95));
    laine.position.y = 1.4;
    const revers = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.035, 8, 20), mat(0x2d4a6e, 0.9));
    revers.rotation.x = Math.PI / 2; revers.position.y = 1.47;
    const pompon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(0xf2f6f3, 0.9));
    pompon.position.y = 1.62;
    acc.add(laine, revers, pompon);
  } else if (id === 'foulard') {
    const tissu = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.0), mat(cc, 0.85));
    tissu.position.y = 1.4;
    const noeud = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(cc, 0.85));
    noeud.position.set(0, 1.5, -0.2);
    acc.add(tissu, noeud);
    [-1, 1].forEach(sg => {
      const pan = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), mat(cc, 0.85));
      pan.rotation.x = Math.PI; pan.rotation.z = sg * 0.4;
      pan.position.set(sg * 0.05, 1.4, -0.22);
      acc.add(pan);
    });
  }
  acc.traverse(m => { if (m.isMesh) m.castShadow = true; });
  acc.userData.fantomes = [];
  ajouterSilhouette(acc, j.couleur, acc.userData.fantomes, j.mesh.userData.planFantome);
  acc.position.y = -Y_TETE;          // dessiné en repère du corps, accroché à la tête
  j.mesh.userData.tete.add(acc);
  j.accessoire = acc;
  j.accessoireId = id;
}
/* Aperçu 3D d'un joueur pour l'écran d'accueil : un second petit rendu
   (créé à la demande) photographie une copie du personnage. */
const Apercu = { rend: null, scene: null, cam: null, ok: true };
function apercuJoueur(j) {
  if (!Apercu.ok || !j.mesh) return '';
  try {
    if (!Apercu.rend) {
      Apercu.rend = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      Apercu.rend.setPixelRatio(1);
      Apercu.rend.setSize(208, 264);
      Apercu.rend.setClearColor(0x000000, 0);
      Apercu.scene = new THREE.Scene();
      Apercu.scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x5a4048, 2.2));
      const contre = new THREE.DirectionalLight(0xb48cff, 2.4); contre.position.set(-3, 2, -3); Apercu.scene.add(contre);
      const d = new THREE.DirectionalLight(0xfff0dc, 2.8);
      d.position.set(2, 3, 3);
      Apercu.scene.add(d);
      Apercu.cam = new THREE.PerspectiveCamera(30, 208 / 264, 0.1, 30);
      Apercu.cam.position.set(0, 1.35, 4.1);
      Apercu.cam.lookAt(0, 0.92, 0);
      Apercu.rend.toneMapping = THREE.ACESFilmicToneMapping; Apercu.rend.toneMappingExposure = 1.15;
    }
    const ud = j.mesh.userData; j.mesh.userData = {};       // clone() sérialise userData : inutile et lent
    const copie = j.mesh.clone(true); j.mesh.userData = ud;
    copie.scale.setScalar(1);
    copie.traverse(o => { if (o.material && o.material.clippingPlanes && o.material.clippingPlanes.length) o.visible = false; });
    copie.position.set(0, 0, 0);
    copie.rotation.set(0, 0.45, 0);
    Apercu.scene.add(copie);
    Apercu.rend.render(Apercu.scene, Apercu.cam);
    const url = Apercu.rend.domElement.toDataURL('image/png');
    Apercu.scene.remove(copie);
    return url;
  } catch (e) {
    Apercu.ok = false;      // pas de second contexte WebGL : on se passe d'aperçu
    return '';
  }
}

/* Coloris des habits : blouse + pantalon. Une couleur ne peut être portée que
   par un seul joueur à la fois, pour qu'on les reconnaisse d'un coup d'œil. */
const COLORIS = [
  { id: 'blanc',  nom: 'Blanc',  haut: 0xf2f6f3, bas: 0x2b3a33 },
  { id: 'rouge',  nom: 'Rouge',  haut: 0xc8392b, bas: 0x2a2024 },
  { id: 'bleu',   nom: 'Bleu',   haut: 0x2f6fb0, bas: 0x1f2a3a },
  { id: 'vert',   nom: 'Vert',   haut: 0x3f9a5a, bas: 0x1f2e24 },
  { id: 'jaune',  nom: 'Jaune',  haut: 0xe0b13a, bas: 0x3a3220 },
  { id: 'violet', nom: 'Violet', haut: 0x7a4fb0, bas: 0x2a2236 },
  { id: 'orange', nom: 'Orange', haut: 0xe07a30, bas: 0x3a2a20 },
  { id: 'rose',   nom: 'Rose',   haut: 0xd96fa0, bas: 0x35222c },
  { id: 'noir',   nom: 'Noir',   haut: 0x2b2f33, bas: 0x15181a }
];
const COLORIS_DEFAUT = ['vert', 'violet', 'bleu', 'rouge'];
function lireColoris() {
  try { return JSON.parse(localStorage.getItem('frankencook_coloris') || '{}') || {}; } catch (e) { return {}; }
}
function colorisPris(sauf) {
  const pris = new Set();
  Jeu.joueurs.forEach(o => { if (o !== sauf && o.coloris) pris.add(o.coloris); });
  return pris;
}
function appliquerColoris(j, id) {
  const c = COLORIS.find(x => x.id === id) || COLORIS[0];
  const u = j.mesh.userData;
  if (u.tenueMat) u.tenueMat.color.setHex(c.haut);
  if (u.pantalonMat) u.pantalonMat.color.setHex(c.bas);
  j.coloris = c.id;
  if (j.accessoireId) appliquerAccessoire(j, j.accessoireId);   // ruban / foulard prennent la couleur
}
function colorisInitial(j) {
  const pris = colorisPris(j);
  const voulu = [lireColoris()[j.nom], COLORIS_DEFAUT[j.place % 4]];
  let id = voulu.find(x => x && COLORIS.some(c => c.id === x) && !pris.has(x));
  if (!id) { const libre = COLORIS.find(c => !pris.has(c.id)); id = libre ? libre.id : 'blanc'; }
  appliquerColoris(j, id);
}
function choisirColoris(j, id) {
  if (Jeu.phase === 'jeu' || colorisPris(j).has(id)) return;
  oublierRole(j);
  appliquerColoris(j, id);
  try {
    const m = lireColoris(); m[j.nom] = id;
    localStorage.setItem('frankencook_coloris', JSON.stringify(m));
  } catch (e) {}
  majEquipe();
}

function oublierRole(j) {
  if (!j.role) return;
  j.role = null;
  try { const r = lireRoles(); delete r[j.nom]; localStorage.setItem('frankencook_role', JSON.stringify(r)); } catch (e) {}
}
function definirRole(j, id) {
  const r = ROLES.find(x => x.id === id);
  if (!r || Jeu.phase === 'jeu') return;
  appliquerAccessoire(j, r.acc);
  if (!colorisPris(j).has(r.col)) appliquerColoris(j, r.col);
  j.role = r.id;
  try {
    const p = lirePersos(); p[j.nom] = j.accessoireId; localStorage.setItem('frankencook_perso', JSON.stringify(p));
    const c = lireColoris(); c[j.nom] = j.coloris; localStorage.setItem('frankencook_coloris', JSON.stringify(c));
    const ro = lireRoles(); ro[j.nom] = r.id; localStorage.setItem('frankencook_role', JSON.stringify(ro));
  } catch (e) {}
  majEquipe();
}
function roleSuivant(j) {
  const i = ROLES.findIndex(x => x.id === j.role);
  definirRole(j, ROLES[(i + 1) % ROLES.length].id);
}
function accessoireInitial(j) {
  appliquerAccessoire(j, lirePersos()[j.nom]);
}
function definirAccessoire(j, id) {
  if (Jeu.phase === 'jeu' || !ACCESSOIRES.some(a => a.id === id)) return;
  oublierRole(j);
  appliquerAccessoire(j, id);
  try {
    const p = lirePersos(); p[j.nom] = id;
    localStorage.setItem('frankencook_perso', JSON.stringify(p));
  } catch (e) {}
  majEquipe();
}
function changerAccessoire(j) {
  const i = ACCESSOIRES.findIndex(a => a.id === j.accessoireId);
  definirAccessoire(j, ACCESSOIRES[(i + 1) % ACCESSOIRES.length].id);
}

/* ---- Manette téléphone ------------------------------------------------
   Protocole (le contrôleur n'a qu'à l'utiliser) :
   manette → écran :  { t:'perso', acc?:'hautdeforme', col?:'rouge' }
   écran → manette :  { t:'perso_etat', acc, col, pris:[ids pris par les
     AUTRES joueurs], accessoires:[{id,nom}], coloris:[{id,nom,hex}],
     apercu?:'data:image/png…' }   (apercu seulement quand l'apparence change)
   Envoyé à chaque rafraîchissement de l'accueil ; ignoré en pleine partie. */
function diffuserPersos() {
  if (Jeu.phase !== 'lobby') return;
  const listeAcc = ACCESSOIRES.map(a => ({ id: a.id, nom: a.nom }));
  const listeCol = COLORIS.map(c => ({ id: c.id, nom: c.nom, hex: '#' + c.haut.toString(16).padStart(6, '0') }));
  const humains = [...Jeu.joueurs.values()].filter(j => !j.local && !j.deconnecte);
  Jeu.joueurs.forEach(j => {
    if (j.local || j.deconnecte) return;
    const msg = {
      t: 'perso_etat', acc: j.accessoireId, col: j.coloris, role: j.role || '',
      roles: ROLES.map(r => ({ id: r.id, nom: r.nom })),
      pris: Array.from(colorisPris(j)), accessoires: listeAcc, coloris: listeCol,
      pret: !!j.pret, prets: humains.filter(h => h.pret).length, total: humains.length
    };
    const cle = j.accessoireId + '|' + j.coloris + '|' + (j.role || '');
    if (j.persoCle !== cle) {
      const img = apercuJoueur(j);
      if (img) msg.apercu = img;
      j.persoCle = cle;
    }
    versPad(j.id, msg);
  });
}
function persoDepuisManette(m) {
  const j = Jeu.joueurs.get(m.id);
  if (!j) return;
  if (Jeu.phase === 'lobby') {
    if (typeof m.role === 'string') definirRole(j, m.role);
    if (typeof m.acc === 'string') definirAccessoire(j, m.acc);
    if (typeof m.col === 'string') choisirColoris(j, m.col);
  }
  j.persoCle = null;          // force le renvoi de l'aperçu (même si refusé)
  diffuserPersos();
}

function vignette(j, cls) {
  if (j.photo) {
    return '<img class="avatar ' + cls + '" style="border-color:' + j.couleur + '" src="' + j.photo + '">';
  }
  return '<span class="avatar ' + cls + '" style="border-color:' + j.couleur +
         ';background:' + j.couleur + ';color:#07100c">' + (j.nom[0] || '?').toUpperCase() + '</span>';
}

function majEquipe() {
  $equipe.innerHTML = '';
  $listeJ.innerHTML = '';
  Array.from(Jeu.joueurs.values()).sort((a, b) => a.place - b.place).forEach(j => {
    const d = document.createElement('div');
    d.className = 'jeton' + (j.deconnecte ? ' absent' : '');
    d.innerHTML = vignette(j, '') + j.nom + (j.deconnecte ? ' (hors ligne)' : '');
    $equipe.appendChild(d);

    const c = document.createElement('div');
    c.className = 'carteJ';
    c.style.setProperty('--cj', j.couleur);
    const acc = ACCESSOIRES.find(a => a.id === j.accessoireId);
    const img = Jeu.phase === 'lobby' ? apercuJoueur(j) : '';
    c.innerHTML = (img ? '<img class="apercu" alt="" src="' + img + '">' : '') +
      vignette(j, '') + j.nom +
      '<span class="perso">' + (j.role ? ROLES.find(x => x.id === j.role).nom : (acc ? acc.nom : 'Bonnet')) + '</span>' +
      (j.pret ? '<span class="pretok">Prêt ✓</span>' : '');
    const pris = colorisPris(j);
    const pastilles = document.createElement('div');
    pastilles.className = 'coloris';
    COLORIS.forEach(co => {
      const b = document.createElement('button');
      b.className = 'pastille' + (co.id === j.coloris ? ' sel' : '') + (pris.has(co.id) ? ' pris' : '');
      b.style.background = '#' + co.haut.toString(16).padStart(6, '0');
      b.title = co.nom + (pris.has(co.id) ? ' (déjà pris)' : '');
      b.onclick = ev => { ev.stopPropagation(); choisirColoris(j, co.id); };
      pastilles.appendChild(b);
    });
    c.appendChild(pastilles);
    const bR = document.createElement('button');
    bR.className = 'roleBtn'; bR.textContent = 'Changer de rôle';
    bR.onclick = ev => { ev.stopPropagation(); roleSuivant(j); };
    c.appendChild(bR);
    c.title = 'Clic : changer d\'accessoire';
    c.onclick = () => changerAccessoire(j);
    $listeJ.appendChild(c);
  });
  if (Jeu.phase === 'lobby') {
    const n = Jeu.joueurs.size;
    $consigne.textContent = n ? 'Appuyez sur Entrée, ou tous sur « Prêt », pour ouvrir le laboratoire' :
      '← → pour choisir le chapitre';
    $consigne.classList.toggle('pret', n > 0);
    diffuserPersos();
  }
}

/* Icônes des étapes (broyer → mélanger → charger) et du contrat */
const SVG_ETAPE = {
  mortier: '<svg viewBox="0 0 24 24"><path d="M3 10h18l-2 9a3 3 0 0 1-3 2H8a3 3 0 0 1-3-2z" fill="currentColor"/><rect x="12.5" y="1.5" width="3.4" height="12" rx="1.7" transform="rotate(24 14 8)" fill="currentColor"/></svg>',
  alambic: '<svg viewBox="0 0 24 24"><path d="M9 2h6v2h-1v5l5.2 9.2A2 2 0 0 1 17.4 21H6.6a2 2 0 0 1-1.8-2.8L10 9V4H9z" fill="currentColor"/></svg>',
  etuve: '<svg viewBox="0 0 24 24"><path d="M13.5 2 4.5 14H10l-1.2 8L19 10h-5.8z" fill="currentColor"/></svg>',
  contrat: '<svg viewBox="0 0 24 24"><path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z" fill="currentColor"/></svg>'
};
function majCommandes() {
  $commandes.innerHTML = '';
  Jeu.clients.forEach(cl => {
    const r = RECETTES[cl.r];
    const d = document.createElement('div');
    d.className = 'cmd';
    d.style.setProperty('--c', cl.revelee ? '#' + r.c.toString(16).padStart(6, '0') : '#8b6b4a');
    let corps;
    if (cl.revelee) {
      const pastilles = r.ing.map(i => '<span class="pl" style="background:#' + PLANTES[i].c.toString(16).padStart(6, '0') +
        '" title="' + PLANTES[i].n + '">' + PLANTES[i].n.charAt(0) + '</span>').join('<span class="plus">+</span>');
      corps = '<div class="nom">' + r.n + '</div>' +
        '<div class="ligne">' + pastilles + '<span class="etapes">' + SVG_ETAPE.mortier + '<span class="fl">›</span>' +
        SVG_ETAPE.alambic + '<span class="fl">›</span>' + SVG_ETAPE.etuve + '</span></div>';
    } else {
      corps = '<div class="nom">Contrat scellé</div>' +
        '<div class="ticket">' + SVG_ETAPE.contrat + '<span>' + (cl.ticketDispo ? 'À prendre au comptoir' : 'À lire au tableau') + '</span></div>';
    }
    d.innerHTML = corps + '<div class="jauge"><i style="width:100%"></i></div>';
    cl.carteDom = d;
    cl.dom = d.querySelector('i');
    cl.domJauge = d.querySelector('.jauge');
    if (cl.arrivee === 0) d.classList.add('nouveau');
    $commandes.appendChild(d);
  });
}
setInterval(() => {
  Jeu.clients.forEach(cl => {
    if (!cl.dom) return;
    const r = Math.max(0, cl.reste / cl.total);
    cl.dom.style.width = (r * 100) + '%';
    cl.domJauge.classList.toggle('chaud', r < 0.3);
    if (cl.carteDom) cl.carteDom.classList.toggle('chaud', r < 0.3);
  });
}, 120);

/* ============================ DÉROULEMENT =========================== */
function demarrer() {
  if (Jeu.phase === 'jeu') return;
  if (!Jeu.joueurs.size) return;
  Son.reprendre();
  // Rejouer le même monde : l'état propre au mode (menace, mèches, conscience,
  // alerte, radeaux, marée) n'était jamais remis à zéro. On reconstruit.
  if (Jeu.dejaJoue) construireMonde();
  Jeu.dejaJoue = true;
  // Les manettes referment leur écran « Apparence »
  Jeu.joueurs.forEach(j => { j.pret = false; if (!j.local) versPad(j.id, { t: 'perso_fin' }); });
  // Remise à zéro
  Jeu.clients.slice().forEach(retirerClient);
  Departs.forEach(d => groupeMonde.remove(d.mesh)); Departs.length = 0;
  Jeu.tapis.forEach(e => groupeMonde.remove(e.mesh));
  Jeu.tapis = [];
  Jeu.projectiles.forEach(e => groupeMonde.remove(e.mesh));
  Jeu.projectiles = [];
  Jeu.ausol.forEach(e => groupeMonde.remove(e.mesh));
  Jeu.ausol = [];
  Jeu.obstacles.forEach(e => groupeMonde.remove(e.mesh));
  Jeu.obstacles = [];
  Jeu.postes.forEach(p => {
    if (p.t === 'mortier') { p.objet = null; p.prog = 0; p.panne = 0; }
    if (p.t === 'alambic') { p.contenu = []; p.sortie = null; p.prog = 0; }
    if (p.t === 'etuve') { p.objet = null; p.etat = 'vide'; p.t0 = 0; p.panne = 0; }
    if (p.t === 'table') { p.pile.forEach(e => groupeMonde.remove(e.mesh)); p.pile = []; }
    p.sig = null;
  });
  Jeu.joueurs.forEach(j => {
    poser(j, null);
    const sp = SPAWNS[j.place % 4];
    j.x = sp[0]; j.z = sp[1];
    j.charge = 0; j.dernierLib = '';
    j.stats = { servis: 0, erreurs: 0, brules: 0, lancers: 0 };
  });
  Jeu.score = 0; Jeu.servis = 0; Jeu.rates = 0;
  Jeu.combo = 0; Jeu.dernierServi = -1;
  Jeu.temps = REGL.duree;
  Jeu.prochainClient = 2.5;
  Jeu.prochainEvenement = REGL.premierEvenement;
  Jeu.rushReste = 0;
  Jeu.dernierTic = -1;
  Jeu.rateSuite = 0;
  if (Jeu.monstre) { Jeu.monstre.actif = false; if (Jeu.monstre.mesh) Jeu.monstre.mesh.visible = false; }
  diffuserPad({ t: 'monstre_etat', phase: 'calme' });
  Jeu.phase = 'jeu';
  majSelecteur();
  $voile.style.display = 'none';
  Jeu.scoreAffiche = Jeu.scoreVise = 0; $score.textContent = '0';
  Jeu.intro = 3.4;
  cartonChapitre(true);
  Son.annonce();
  majHud();
}

function cartonChapitre(montrer) {
  const c = document.getElementById('carton'); if (!c) return;
  if (montrer) {
    c.style.setProperty('--acc', niveauCourant.accent);
    c.querySelector('.chap').textContent = CHAPITRES[niveauCourant.id];
    c.querySelector('.tit').textContent = niveauCourant.titre;
    c.querySelector('.res').textContent = niveauCourant.resume;
  }
  c.classList.toggle('visible', montrer);
}

function monderSuivant() {
  if (Jeu.phase !== 'fin') return;
  const i = ORDRE_NIVEAUX.indexOf(niveauCourant.id);
  choisirNiveau(ORDRE_NIVEAUX[(i + 1) % ORDRE_NIVEAUX.length]);
  envoyerFinPads();         // les manettes affichent le nouveau monde
}

/* Tableau des scores sur les manettes : { t:'fin_partie', score, record,
   neuf, monde }. Retour : { t:'cmd', c:'rejouer' | 'suivant' | 'menu' }. */
function envoyerFinPads() {
  if (Jeu.phase !== 'fin') return;
  const b = Jeu.bilan || { record: 0, neuf: false };
  Jeu.joueurs.forEach(j => {
    if (j.local || j.deconnecte) return;
    versPad(j.id, { t: 'fin_partie', score: Jeu.score, record: b.record, neuf: b.neuf, monde: niveauCourant.titre, ps: b.ps || '' });
  });
}
/* Lobby : chaque téléphone appuie sur « Prêt » ; la partie démarre quand tous
   les téléphones connectés le sont (un joueur clavier ne bloque pas). */
function verifierPrets() {
  if (Jeu.phase !== 'lobby') return;
  const humains = [...Jeu.joueurs.values()].filter(j => !j.local && !j.deconnecte);
  if (humains.length && humains.every(j => j.pret)) demarrer();
}
function commandeDepuisManette(m) {
  const jm = Jeu.joueurs.get(m.id);
  if (jm && Jeu.phase === 'lobby') {
    if (m.c === 'pret') { jm.pret = !jm.pret; majEquipe(); verifierPrets(); }
    return;
  }
  if (!jm || Jeu.phase !== 'fin') return;   // sinon : seulement au tableau des scores
  if (m.c === 'rejouer') demarrer();
  else if (m.c === 'suivant') monderSuivant();
  else if (m.c === 'menu') retourMenu();
}

let lobbyNoeuds = null;   // écran d'accueil mis de côté pendant le tableau des scores
function retourMenu() {
  if (Jeu.phase !== 'fin' || !lobbyNoeuds) return;
  $voile.classList.add('accueil');
  $voile.replaceChildren(...lobbyNoeuds);
  lobbyNoeuds = null;
  Jeu.phase = 'lobby';
  $voile.style.display = 'flex';
  majEquipe();
  majSelecteur();
}

function terminer() {
  Jeu.phase = 'fin';
  document.body.classList.remove('enjeu');
  cartonChapitre(false);
  Departs.length = 0;
  const elMode = document.getElementById('bandeauMode');
  if (elMode) elMode.style.display = 'none';
  Son.fin();

  // Médaille obtenue
  let medaille = null;
  OBJECTIFS.forEach(o => { if (Jeu.score >= o.s) medaille = o; });

  const joueurs = Array.from(Jeu.joueurs.values())
    .sort((a, b) => (b.stats.servis - a.stats.servis) || (a.stats.erreurs - b.stats.erreurs));

  const fiches = joueurs.map((j, i) => {
    const couronne = i === 0 && joueurs.length > 1 && j.stats.servis > 0 ? ' 🥇' : '';
    return '<div class="fiche" style="border-top-color:' + j.couleur + '">' +
      '<div class="tete">' + vignette(j, '') + j.nom + couronne + '</div>' +
      '<div class="stat"><span>Commanditaires livrés</span><b>' + j.stats.servis + '</b></div>' +
      '<div class="stat"><span>Erreurs de livraison</span><b>' + j.stats.erreurs + '</b></div>' +
      '<div class="stat"><span>Lancers</span><b>' + j.stats.lancers + '</b></div>' +
      '</div>';
  }).join('');

  // Record par monde (stocké dans le navigateur de l'écran principal)
  let record = 0, neuf = false;
  try {
    const cle = 'frankencook_record_' + niveauCourant.id;
    record = parseInt(localStorage.getItem(cle) || '0', 10) || 0;
    if (Jeu.score > record) { neuf = record > 0; record = Jeu.score; localStorage.setItem(cle, String(record)); }
  } catch (e) { /* stockage indisponible : on n'affiche pas de record */ }

  const ps = psWalton(Jeu.score);
  // On garde l'écran d'accueil (QR, joueurs) pour pouvoir y revenir
  if (!lobbyNoeuds) lobbyNoeuds = Array.from($voile.childNodes);
  $voile.classList.remove('accueil');
  $voile.innerHTML =
    '<h1>Nuit terminée</h1>' +
    '<div id="bilan">' + Jeu.score + '</div>' +
    (record ? '<div id="record" class="' + (neuf ? 'neuf' : '') + '">' +
      (neuf ? 'Nouveau record !' : 'Record de ce monde : ' + record) + '</div>' : '') +
    '<div id="medaille" style="color:' + (medaille ? medaille.c : '#7d8b93') + '">' +
      (medaille ? medaille.n : 'Recalé') + '</div>' +
    '<div id="mention">' + Jeu.servis + (Jeu.servis > 1 ? ' commanditaires livrés · ' : ' commanditaire livré · ') + Jeu.rates + (Jeu.rates > 1 ? ' ratés' : ' raté') +
      (medaille && medaille.n === 'Docteur Frankenstein' ? '' :
        ' · ' + (OBJECTIFS.find(o => Jeu.score < o.s).s - Jeu.score) + ' points pour le palier suivant') +
    '</div>' +
    '<div id="podium">' + fiches + '</div>' +
    '<div id="ps">' + ps + '</div>' +
    '<div id="niveaux"></div>' +
    '<div id="lettre"></div>' +
    '<div id="actionsFin"><button id="btnRejouer">Rejouer ce monde</button>' +
      '<button id="btnSuivant">Monde suivant ▸</button>' +
      '<button id="btnMenu">Retour à la sélection</button></div>' +
    '<div id="consigne" class="pret">Entrée pour relancer · ← → monde · Échap sélection</div>';
  $voile.style.display = 'flex';
  Jeu.bilan = { record: record, neuf: neuf, ps: ps };
  envoyerFinPads();
  document.getElementById('btnRejouer').onclick = () => demarrer();
  document.getElementById('btnMenu').onclick = () => retourMenu();
  document.getElementById('btnSuivant').onclick = () => monderSuivant();
  majSelecteur();
}

construireMonde();
majSelecteur();
majEquipe();
majHud();
boucle();
// Les étiquettes sont dessinées sur canvas : on les refait quand la police est là
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('20px "IM Fell English SC"'), document.fonts.load('20px "IM Fell English"')])
  .then(() => { if (Jeu.phase === 'lobby') { construireMonde(); majEquipe(); } }).catch(() => {});
