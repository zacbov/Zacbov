'use strict';
/* =======================================================================
   PHARMA-COOK — écran de jeu
   Les téléphones n'envoient que des entrées ; toute la partie est calculée ici.

   ┌─────────────────────────────────────────────────────────────────────┐
   │  RÉGLAGES : tout ce qui se modifie facilement est dans ce bloc.      │
   │  1. REGLAGES   vitesses, durées, pénalités, sons                     │
   │  2. PLANTES    noms et couleurs des ingrédients                      │
   │  3. RECETTES   formes, ingrédients, points                           │
   │  4. NIVEAUX    plans des cuisines, commandes, seuils d'étoiles       │
   │  5. SAVIEZ     phrases affichées sur le bilan                        │
   └─────────────────────────────────────────────────────────────────────┘
   ======================================================================= */

const REGLAGES = {
  /* --- Réseau --- */
  // Adresse du relais, par ex. 'wss://pharma-cook.moncompte.workers.dev'.
  // Vide = le relais est à la même adresse que la page. ?relay=... reste prioritaire.
  relais: '',

  /* --- Affichage --- */
  // 'auto' baisse la finesse puis les ombres si l'ordinateur peine. 'haute' ou 'basse' : fixe.
  qualite: 'auto',

  /* --- Progression --- */
  // true : toutes les officines sont ouvertes dès le départ (pratique en démonstration).
  // false : il faut une étoile pour ouvrir la suivante. ?tout=1 dans l'adresse force l'ouverture.
  toutDebloquer: false,

  /* --- Personnages --- */
  vitesse: 4.7,            // cases par seconde. 4 = posé, 5.5 = nerveux
  elanVitesse: 12.5,       // vitesse au début d'un élan
  elanDuree: 0.17,         // durée d'un élan, en secondes
  elanRepos: 0.55,         // attente entre deux élans
  adherence: 17,           // réactivité au sol. Plus bas = plus de glisse
  adherenceGlace: 1.9,     // la même chose sur le verglas
  tapisSol: 2.1,           // poussée des tapis roulants au sol, cases par seconde
  chuteEau: 2.4,           // secondes avant de revenir après un plongeon

  /* --- Préparations (en secondes) --- */
  broyage: 1.7,            // mortier
  pressage: 2.2,           // gélulier
  lavage: 1.6,             // évier, par flacon
  cuissonParDose: 4.2,     // temps de cuisson pour chaque ingrédient versé
  delaiAlerte: 4.0,        // « prêt » → début de l'alerte
  delaiBrule: 9.5,         // « prêt » → départ de feu (ou tisane trop infusée)
  prise: 7.5,              // moule réfrigéré : temps pour qu'un suppositoire prenne
  pneumatique: 1.0,        // trajet d'un objet dans le pneumatique

  /* --- Feu --- */
  propagation: 6.0,        // secondes entre deux sauts de flammes
  feuMax: 7,               // nombre maximal de meubles en feu
  extinction: 0.8,         // secondes de mousse pour éteindre un meuble

  /* --- Souris échappée (niveaux qui ont une ligne « souris ») --- */
  sourisRepos: [11, 19],   // secondes entre deux sorties, au hasard entre ces deux valeurs
  sourisVitesse: 2.9,      // cases par seconde. 2 = facile à rattraper, 4 = presque impossible
  sourisPeur: 0.95,        // distance à laquelle elle lâche son butin et s'enfuit, en cases

  /* --- Lancer --- */
  lancerMin: 1.6,          // portée d'un lancer bref, en cases
  lancerMax: 6.0,          // portée d'un lancer chargé
  lancerCharge: 0.75,      // secondes pour charger au maximum

  /* --- Commandes et score --- */
  serieMax: 4,             // multiplicateur de pourboire maximal (servir dans l'ordre)
  pourboire: 0.5,          // part du prix gagnée en plus si l'on sert tout de suite
  penalitePerdue: 0.5,     // part du prix retirée quand un patient s'en va
  retourFlacon: 6,         // secondes avant qu'un flacon servi revienne
  // Rythme des commandes selon le nombre de joueurs (1, 2, 3, 4). Plus grand = plus calme.
  rythme: [1.85, 1.15, 0.92, 0.78],
  // Patience des patients selon le nombre de joueurs. Plus grand = ils attendent plus longtemps.
  patience: [1.3, 1.1, 1, 1],

  /* --- Sons (0 à 1) --- */
  volumeEffets: 0.55,
  volumeMusique: 0.30
};

/* c = couleur, brut = s'utilise sans passer au mortier, m = nom masculin (« broyé ») */
const PLANTES = {
  camomille:  { n: 'Camomille',      c: '#FFC42E' },
  eucalyptus: { n: 'Eucalyptus',     c: '#27B58B', m: true },
  reglisse:   { n: 'Réglisse',       c: '#A35A2C' },
  lavande:    { n: 'Lavande',        c: '#8A63E6' },
  souci:      { n: 'Souci',          c: '#FF7426', m: true },
  cire:       { n: 'Cire d’abeille', c: '#F7DE8E', brut: true },
  menthe:     { n: 'Menthe',         c: '#5CC44A' },
  tilleul:    { n: 'Tilleul',        c: '#D3DB5A', m: true },
  marron:     { n: 'Marron d’Inde',  c: '#8A3F22', m: true },
  cacao:      { n: 'Beurre de cacao', c: '#F6E7C4', brut: true }
};

/* Les formes galéniques : chacune a son appareil. inc = nom d'un mélange raté */
const FORMES = {
  sirop:   { n: 'Sirop',   appareil: 'ballon', inc: 'Sirop inconnu' },         // cuit dans le ballon
  pommade: { n: 'Pommade', appareil: 'casserole', inc: 'Pommade inconnue' },   // fond dans la casserole
  gelules: { n: 'Gélules', appareil: 'gélulier', inc: 'Gélules inconnues' },   // pressées au gélulier
  tisane:  { n: 'Tisane',  appareil: 'théière', inc: 'Tisane inconnue' },      // plantes entières, infusées sans broyer
  suppos:  { n: 'Suppositoires', appareil: 'moule froid', inc: 'Suppositoires inconnus' }   // coulés, prennent tout seuls au froid
};

const RECETTES = {
  sCam:  { n: 'Sirop de camomille',  forme: 'sirop',   ing: ['camomille', 'camomille'],              pts: 40 },
  sEuc:  { n: 'Sirop d’eucalyptus',  forme: 'sirop',   ing: ['eucalyptus', 'eucalyptus'],            pts: 40 },
  sToux: { n: 'Sirop pour la toux',  forme: 'sirop',   ing: ['eucalyptus', 'eucalyptus', 'reglisse'], pts: 60 },
  elix:  { n: 'Élixir complet',      forme: 'sirop',   ing: ['camomille', 'eucalyptus', 'reglisse'], pts: 60 },
  gDet:  { n: 'Gélules détente',     forme: 'gelules', ing: ['lavande', 'camomille'],                pts: 50 },
  gDig:  { n: 'Gélules digestion',   forme: 'gelules', ing: ['camomille', 'reglisse'],               pts: 50 },
  pSou:  { n: 'Pommade au souci',    forme: 'pommade', ing: ['souci', 'cire'],                       pts: 50 },
  pLav:  { n: 'Baume à la lavande',  forme: 'pommade', ing: ['lavande', 'lavande', 'cire'],          pts: 70 },
  tNuit: { n: 'Tisane du soir',      forme: 'tisane',  ing: ['camomille', 'tilleul'],                pts: 40 },
  tDig:  { n: 'Tisane digestive',    forme: 'tisane',  ing: ['menthe', 'menthe', 'reglisse'],        pts: 50 },
  oCam:  { n: 'Suppos à la camomille', forme: 'suppos', ing: ['camomille', 'cacao'],                 pts: 50 },
  oMar:  { n: 'Suppos au marron',    forme: 'suppos',  ing: ['marron', 'marron', 'cacao'],        pts: 70 }
};

/* ------------------------------ PLANS ---------------------------------
   #  mur                 .  sol                 =  plan de travail
   c e r l u w  bacs : camomille, eucalyptus, réglisse, lavande, souci, cire
   m t n b      bacs : menthe, tilleul, marron d'Inde, beurre de cacao
   M  mortier             R  réchaud + ballon    P  réchaud + casserole
   I  réchaud + théière   Q  moule réfrigéré     U  pneumatique (toujours deux par plan)
   G  gélulier            F  flacons propres     S  évier (flacons propres après lavage)
   D  retour des flacons sales                   K  comptoir de délivrance
   O  guichet (ordonnances à prendre)            T  tableau (ordonnances à épingler)
   X  bac à déchets       E  extincteur          A  obstacle décoratif
   > < ^ v  tapis roulant au sol                 } { tapis roulant à hauteur de plan
   ~  eau                 1 2  passerelles, ouvertes à tour de rôle
   3 4  rayonnages mobiles, ouverts à tour de rôle (autant de 3 que de 4, à la suite)
   Z  début d'un rail de self, Y  sa trappe de fin ; entre les deux, des }

   Options d'un niveau, en secondes : passerelle, rayons (durée d'un tour) ;
   rail { cadence, vitesse } ; soufflerie { tous, duree, force } ; souris [colonne, ligne] du trou.

   Pour créer un niveau : copier un bloc, garder toutes les lignes à la même
   longueur, entourer la cuisine de murs ou de meubles, placer les K en haut.
   Un plan mal formé est signalé dans la console du navigateur (F12).
   --------------------------------------------------------------------- */
/* etoiles : [1re, 2e, 3e étoile] pour 1, 2, 3 puis 4 joueurs. Étalonnées sur des parties
   simulées avec les stagiaires : environ 28, 55 et 82 % de leur score moyen. */
const NIVEAUX = [
  {
    id: 'officine', nom: 'L’officine du coin', lieu: 'Une rue tranquille',
    nouveau: 'Broyer, cuire, mettre en flacon, servir. Un ballon oublié prend feu.',
    plan: [
      '#==F=KKK==E=#',
      '=...........R',
      'c...........R',
      'c...=MMM=...=',
      'e...=====...X',
      'e...........=',
      '#===========#'
    ],
    recettes: ['sCam', 'sEuc'],
    duree: 180, intervalle: 15, patience: 78, commandesMax: 4, flacons: 4,
    evenements: [], decor: 'rue', etoiles: [[200, 400, 600], [260, 520, 770], [330, 660, 980], [380, 750, 1120]]
  },
  {
    id: 'comptoir', nom: 'Derrière le comptoir', lieu: 'Le labo d’un côté, les patients de l’autre',
    nouveau: 'Les ordonnances se prennent au guichet et s’épinglent au tableau. Les tapis font le voyage à votre place.',
    plan: [
      '#=MM=F#####OKKK#',
      'T.....}}}}=....=',
      'c.....####.....=',
      'e..............=',
      'e..............=',
      'r.....####.....=',
      '=....={{{{.....E',
      '#XRR==####=====#'
    ],
    recettes: ['sCam', 'sToux'], ordonnances: true,
    duree: 200, intervalle: 19, patience: 105, commandesMax: 4, flacons: 4,
    evenements: ['livraison'], decor: 'carrelage', etoiles: [[220, 430, 640], [290, 570, 850], [370, 730, 1090], [430, 850, 1260]]
  },
  {
    id: 'serre', nom: 'La serre tropicale', lieu: 'Le jardin botanique',
    nouveau: 'Le sol avance tout seul. Les gélules se pressent au gélulier, sans feu.',
    plan: [
      '#==F==KKK==GG=#',
      '=>>>>>>>>>>>>v=',
      'c^...........vR',
      'l^..=MMMM=...vR',
      'r^..======...v=',
      '=^...........vX',
      '=^<<<<<<<<<<<<E',
      '#=============#'
    ],
    recettes: ['gDet', 'gDig', 'sCam'],
    duree: 200, intervalle: 15, patience: 82, commandesMax: 5, flacons: 4,
    evenements: ['rush'], decor: 'serre', etoiles: [[160, 310, 460], [290, 570, 850], [470, 920, 1370], [570, 1110, 1660]]
  },
  {
    id: 'verglas', nom: 'La cour d’honneur', lieu: 'Un matin de verglas',
    nouveau: 'Ça glisse ! Les flacons reviennent sales : il faut les laver à l’évier.',
    plan: [
      '#==S=KKKK=D==#',
      '=............=',
      'c.....A......=',
      'l............R',
      'e...=MMGG=...R',
      'r............X',
      '=.....A......E',
      '#============#'
    ],
    recettes: ['sCam', 'gDet', 'sToux'], glace: true, lavage: true,
    duree: 210, intervalle: 16, patience: 90, commandesMax: 5, flacons: 4,
    evenements: ['rush', 'livraison'], decor: 'neige', etoiles: [[50, 110, 160], [130, 260, 390], [160, 320, 470], [200, 390, 580]]
  },
  {
    id: 'peniche', nom: 'La péniche', lieu: 'Amarrée en bord de Seine',
    nouveau: 'Deux ponts, deux passerelles, jamais ouvertes ensemble longtemps. Lancez-vous les ingrédients ! Les pommades fondent à la casserole.',
    plan: [
      '#=w===~~=KKK=D=#',
      '=.....~~.......=',
      'u.....11.......P',
      'u.....~~.......P',
      'l.....~~.......=',
      'l.....22.......X',
      '=.....~~.......E',
      '#=MMM=~~==S====#'
    ],
    recettes: ['pSou', 'pLav'], lavage: true, passerelle: 9,
    duree: 210, intervalle: 18, patience: 100, commandesMax: 5, flacons: 4,
    evenements: ['rush'], decor: 'eau', etoiles: [[150, 300, 450], [360, 710, 1050], [480, 940, 1400], [550, 1090, 1620]]
  },
  {
    id: 'garde', nom: 'La nuit de garde', lieu: 'Trois heures du matin, tout le quartier est malade',
    nouveau: 'Toutes les recettes, presque pas de lumière, et un matériel capricieux.',
    plan: [
      '#=S==KKKK==D=E=#',
      '=..............=',
      'c..=MM=..=GG=..R',
      'e..............R',
      'l...###..###...P',
      'r..............=',
      'u..====..=X==..=',
      'w..............=',
      '#==============#'
    ],
    recettes: ['sToux', 'elix', 'gDet', 'pSou'], lavage: true, nuit: true,
    duree: 240, intervalle: 15, patience: 95, commandesMax: 5, flacons: 5,
    evenements: ['rush', 'panne', 'livraison'], decor: 'nuit', etoiles: [[140, 270, 410], [260, 510, 770], [310, 600, 900], [370, 730, 1090]]
  },

  /* ----------------------------- La faculté ----------------------------- */
  {
    id: 'tp', nom: 'Le labo de TP 42', lieu: 'Quatrième étage, un matin de travaux pratiques',
    nouveau: 'Une cloison coupe le labo en deux. Le détour est long : le pneumatique expédie plantes, poudres et flacons de l’autre côté.',
    plan: [
      '#=MMM=U#U=KKK=F#',
      'c......#.......=',
      'e......#.......R',
      'l......#.......R',
      'r......#.......=',
      '=......#.......G',
      '=..............G',
      '=..............X',
      '#======E=======#'
    ],
    recettes: ['sToux', 'gDet', 'sCam'],
    duree: 210, intervalle: 16, patience: 92, commandesMax: 5, flacons: 4,
    evenements: ['livraison'], decor: 'tp', etoiles: [[100, 190, 290], [280, 550, 820], [440, 860, 1280], [490, 960, 1430]]
  },
  {
    id: 'restou', nom: 'Le restaurant universitaire', lieu: 'Midi pile, la file remonte jusqu’au jardin',
    nouveau: 'Les plantes défilent sur le rail du self : attrapez-les au passage. Les tisanes s’infusent sans broyer, mais pas trop longtemps.',
    plan: [
      '#==F==KKKK==X=E#',
      '=..............=',
      'I..............I',
      '=..............=',
      '=..Z}}}}}}}}Y..=',
      '=..............=',
      'R..............R',
      '=..............=',
      '#===MMM==MM====#'
    ],
    recettes: ['tNuit', 'tDig', 'sCam'], rail: { cadence: 1.6, vitesse: 0.8 },
    duree: 210, intervalle: 14, patience: 80, commandesMax: 5, flacons: 5,
    evenements: ['rush'], decor: 'restou', etoiles: [[250, 490, 730], [500, 980, 1460], [610, 1200, 1790], [720, 1420, 2110]]
  },
  {
    id: 'biblio', nom: 'La bibliothèque', lieu: 'Salle Dorveaux, en pleines révisions',
    nouveau: 'Les rayonnages coulissent : le passage du haut s’ouvre quand celui du bas se ferme. Ils tremblent juste avant de bouger.',
    plan: [
      '#=MM=#=GG=#KKK=#',
      'c....3....4....=',
      'l....3....4....R',
      'e....3....4....R',
      'r....4....3....=',
      '=....4....3....X',
      '=....4....3....E',
      '#====#==F=#====#'
    ],
    recettes: ['gDet', 'gDig', 'sToux'], rayons: 11,
    duree: 210, intervalle: 16, patience: 92, commandesMax: 5, flacons: 4,
    evenements: ['rush'], decor: 'biblio', etoiles: [[120, 240, 360], [280, 560, 830], [390, 770, 1140], [440, 870, 1300]]
  },
  {
    id: 'froid', nom: 'La chambre froide', lieu: 'Entre deux et huit degrés, en principe',
    nouveau: 'Le sol gèle et la soufflerie vous pousse : calez-vous contre un meuble. Les suppositoires prennent tout seuls dans le moule froid.',
    plan: [
      '#==F=KKKK=QQ=#',
      '=............=',
      'n............=',
      'n............R',
      'b...=MMM=....R',
      'c............=',
      '=............X',
      '#=====E======#'
    ],
    recettes: ['oMar', 'oCam', 'sCam'], glace: true, soufflerie: { tous: 14, duree: 3.2, force: 2.0 },
    duree: 210, intervalle: 16, patience: 95, commandesMax: 5, flacons: 4,
    evenements: ['rush', 'livraison'], decor: 'froid', etoiles: [[60, 120, 180], [130, 260, 390], [240, 480, 720], [250, 490, 730]]
  },
  {
    id: 'soussol', nom: 'Les sous-sols', lieu: 'Niveau moins deux, la lumière a sauté',
    nouveau: 'Une souris de laboratoire s’est échappée. Elle vole ce qui traîne sur les plans et par terre : foncez dessus, elle lâche tout.',
    plan: [
      '#=S==KKKK==D=E=#',
      '=..............=',
      'c..##......##..R',
      'e..##.=MM=.##..R',
      'l..............P',
      'r..##.=GG=.##..=',
      'u..##......##..=',
      'w..............X',
      '#==============#'
    ],
    recettes: ['sToux', 'gDet', 'pSou'], lavage: true, nuit: true, souris: [4, 4],
    duree: 220, intervalle: 16, patience: 98, commandesMax: 5, flacons: 5,
    evenements: ['panne', 'rush', 'livraison'], decor: 'soussol', etoiles: [[130, 260, 380], [310, 610, 910], [450, 890, 1320], [480, 940, 1410]]
  },
  {
    id: 'amphi', nom: 'L’amphi Guignard', lieu: 'Le grand oral, devant toute la promotion',
    nouveau: 'La finale. Les tableaux coulissent, la vaisselle s’empile d’un côté et l’évier est de l’autre. Quatre formes à préparer, et le public vous regarde.',
    plan: [
      '#=S=KKKK#=U==D=#',
      'c.......3......R',
      'c.......3......R',
      'l.......3......I',
      't.......4......=',
      'n.......4......Q',
      'b.......4......Q',
      '=.......#......X',
      '#=MMM=U=#=GG=E=#'
    ],
    recettes: ['sCam', 'gDet', 'tNuit', 'oMar'], lavage: true, rayons: 10,
    duree: 240, intervalle: 15, patience: 100, commandesMax: 5, flacons: 5,
    evenements: ['rush', 'panne', 'livraison'], decor: 'amphi', etoiles: [[80, 150, 220], [210, 410, 610], [390, 770, 1150], [540, 1060, 1580]]
  }
];

/* Une phrase au hasard sur l'écran de bilan */
const SAVIEZ = [
  'Broyer une plante augmente la surface en contact avec le solvant : l’extraction est plus rapide et plus complète.',
  'La réglisse contient de la glycyrrhizine : en excès, elle fait monter la tension et baisser le potassium.',
  'À la Pharmacopée européenne, une pommade a un excipient à une seule phase, une crème en a plusieurs.',
  'Le souci des jardins s’appelle Calendula officinalis. Son usage traditionnel : les petites inflammations de la peau.',
  'L’enveloppe d’une gélule est en gélatine, ou en hypromellose pour les formules sans produit d’origine animale.',
  'Les suppositoires à base de dérivés terpéniques, comme le cinéole de l’eucalyptus, sont contre-indiqués avant 30 mois.',
  'Le verre brun protège les principes actifs sensibles à la lumière.',
  'Une odeur de lavande ne suffit pas : c’est la fleur, Lavandulae flos, qui est inscrite à la Pharmacopée.',
  'Officinalis dans un nom de plante rappelle l’officina, l’atelier où l’on préparait et conservait les remèdes.',
  'Le beurre de cacao fond vers 34 °C, juste sous la température du corps : c’est un excipient classique des suppositoires.',
  'On infuse les fleurs et les feuilles. Les racines et les écorces, plus dures, se préparent plutôt en décoction.',
  'La menthe poivrée est un hybride : menthe aquatique et menthe verte.',
  'La chaîne du froid des vaccins et des insulines se tient entre 2 et 8 °C.',
  'La graine de marronnier d’Inde contient de l’escine. À ne pas confondre avec la châtaigne : elle est toxique.'
];

const COULEURS_J = ['#1F5BD8', '#F0442E', '#12A150', '#F2A900'];
const NOMS_COULEURS = ['bleu', 'rouge', 'vert', 'jaune'];
