'use strict';
/* ===========================================================================
   L'HERBE ROUGE — noyau logique
   Aucune dépendance : ni THREE, ni DOM. Testable tel quel sous Node.
   =========================================================================== */

function alea(g) {
  return function () {
    g |= 0; g = (g + 0x6D2B79F5) | 0;
    var t = Math.imul(g ^ (g >>> 15), 1 | g);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var MONDE = 1040;           // le terrain va de -520 à +520
var N = 260;                // cellules d'herbe par côté
var CELL = MONDE / N;       // 4 unités par cellule
var OBJECTIF = 0.48;        // couverture à atteindre

var REGLES = {
  tripodePv: 260,
  tripodeVitesse: 15,
  tripodeRotation: 1.9,
  rayonPortee: 78,
  rayonDegatsBati: 70,      // par seconde
  rayonChauffe: 0.34,       // par seconde de tir
  rayonRefroidit: 0.26,
  saisiePortee: 11,
  saisieRepos: 1.6,
  sangCivil: 14, sangSoldat: 9,
  coutSpores: 16, coutFumee: 45,
  rayonSpores: 9,
  rayonFumee: 26, dureeFumee: 9,
  regenHerbe: 2.3,          // pv/s en se nourrissant dans l'herbe dense
  cargoMax: 6, portaitCylindre: 26, sangParLivraison: 16, serumParLivraison: 0.012,
  maladieParSeconde: 1 / 430, maladieSeuil: 0.55, maladieDegats: 9,
  soldatPortee: 42, soldatDps: 0.95, soldatPv: 3,
  canonPortee: 128, canonDegats: 11, canonRecharge: 4.0, canonPv: 110, canonAllure: 11,
  batimentPv: 100,
  // l'ennemi s'adapte
  incendiaireRayon: 15, incendiaireChance: 0.22,
  bunkerPv: 300, bunkerPortee: 72, bunkerDps: 2.8,
  navirePv: 380, navirePortee: 122, navireDegats: 15, navireRecharge: 4.4,
  // nos moyens
  tripodeMax: 3, coutTripode: 9, dureeEclosion: 32,
  droneMax: 3, droneCadence: 26, droneVitesse: 26, dronePv: 14, droneVision: 52,
  droneSemis: 7, droneRepos: 14,
  coutCuve: 45, cuvePv: 190, cuveVision: 46, cuveAura: 62, cuveMax: 3
};

/* Trois allures de partie. degats : ce que nous encaissons ; maladie : vitesse des bactéries ;
   vagues : ampleur des renforts. */
var DIFFICULTES = {
  recit:     { nom: 'Récit',     degats: 0.65, maladie: 0.8,  vagues: 0.7 },
  normal:    { nom: 'Invasion',  degats: 1,    maladie: 1,    vagues: 1 },
  difficile: { nom: 'Massacre',  degats: 1.3,  maladie: 1.12, vagues: 1.3 }
};
/* À chaque palier de couverture, l'organisme martien mute : on choisit une carte sur trois. */
var PALIERS = [0.05, 0.12, 0.21, 0.32];
var MUTATIONS = [
  { id: 'tendons',  nom: 'Tendons de course', txt: 'Les machines marchent 22 % plus vite.', f: function (m) { m.vitesse *= 1.22; } },
  { id: 'lentille', nom: 'Lentille taillée', txt: 'Rayon : portée +18 %, brûlure +45 %.', f: function (m) { m.rayonPortee *= 1.18; m.rayonDegats *= 1.45; } },
  { id: 'froid',    nom: 'Sang froid', txt: 'Le rayon refroidit 60 % plus vite.', f: function (m) { m.froid *= 1.6; } },
  { id: 'vorace',   nom: 'Herbe vorace', txt: 'L’herbe rouge gagne du terrain 18 % plus vite.', f: function (m) { m.pousse *= 1.18; } },
  { id: 'lourdes',  nom: 'Spores lourdes', txt: 'Chaque crachat couvre un rayon de moitié plus large.', f: function (m) { m.spores *= 1.5; } },
  { id: 'carapace', nom: 'Carapace feuilletée', txt: 'Les machines encaissent 24 % de dégâts en moins.', f: function (m) { m.blindage *= 0.76; } },
  { id: 'nasse',    nom: 'Grande nasse', txt: 'Trois places de plus dans la soute, saisie plus rapide.', f: function (m) { m.soute += 3; m.saisie *= 0.62; } },
  { id: 'filtre',   nom: 'Filtre à humeurs', txt: 'Les bactéries progressent 20 % moins vite.', f: function (m) { m.maladie *= 0.8; } },
  { id: 'etrangle', nom: 'Herbe étrangleuse', txt: 'L’herbe dense étouffe les soldats cinq fois plus vite.', f: function (m) { m.etrangle *= 5; } },
  { id: 'fumee',    nom: 'Fumée tenace', txt: 'La fumée noire s’étend et dure moitié plus.', f: function (m) { m.fumee *= 1.5; } }
];
function tirerMutations(M) {
  var prises = {}, libres;
  M.mutations.forEach(function (id) { prises[id] = 1; });
  libres = MUTATIONS.filter(function (m) { return !prises[m.id]; });
  for (var i = libres.length - 1; i > 0; i--) { var j = Math.floor(M.rng() * (i + 1)); var t = libres[i]; libres[i] = libres[j]; libres[j] = t; }
  return libres.slice(0, 3);
}
function muter(M, id) {
  var m = MUTATIONS.find(function (x) { return x.id === id; });
  if (!m || M.mutationsDues <= 0 || M.mutations.indexOf(id) >= 0) return false;
  m.f(M.mod); M.mutations.push(id); M.mutationsDues--;
  journal(M, 'Mutation : ' + m.nom.toLowerCase() + '.');
  return true;
}
/* canal d'événements pour l'image et le son : la logique signale, l'affichage dispose */
function signaler(M, type, x, z, a) { if (M.fx.length < 400) M.fx.push({ type: type, x: x, z: z, a: a }); }
function soute(M) { return REGLES.cargoMax + M.mod.soute; }

/* ------------------------------------------------------------------ OUTILS */
function borne(v, a, b) { return v < a ? a : (v > b ? b : v); }
function dist2(ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }
function dist(ax, az, bx, bz) { return Math.sqrt(dist2(ax, az, bx, bz)); }
function angleVers(ax, az, bx, bz) { return Math.atan2(bx - ax, bz - az); }
function ecartAngle(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
function idx(i, j) { return j * N + i; }
function cellDe(x, z) {
  return [borne(Math.floor((x + MONDE / 2) / CELL), 0, N - 1),
          borne(Math.floor((z + MONDE / 2) / CELL), 0, N - 1)];
}
function centreCell(i, j) { return [(i + 0.5) * CELL - MONDE / 2, (j + 0.5) * CELL - MONDE / 2]; }

/* ----------------------------------------------------- RELIEF ET RIVIÈRE
   Le même relief doit être calculé par la logique et par l'affichage :
   une seule fonction, appelée des deux côtés.
---------------------------------------------------------------------------- */
function riviereX(z) { return 150 + Math.sin(z * 0.008) * 92 + Math.sin(z * 0.0027 + 1.3) * 44; }
function hauteur(x, z) {
  var h = Math.sin(x * 0.0075) * 7.5 + Math.cos(z * 0.0085) * 6.5
        + Math.sin((x + z) * 0.0038) * 5.0
        + Math.sin(x * 0.021 + 1.7) * 2.2 + Math.cos(z * 0.019) * 1.9
        + Math.sin((x - z) * 0.0016) * 8.0;
  // les collines de craie, au nord-ouest
  var cr = Math.exp(-Math.pow((x + 330) / 190, 2) - Math.pow((z + 300) / 230, 2));
  h += cr * 34;
  // le plateau de bruyère, à l'est
  var pl = Math.exp(-Math.pow((x - 400) / 210, 2) - Math.pow((z - 210) / 200, 2));
  h += pl * 20;
  var d = Math.abs(x - riviereX(z));
  if (d < 46) h -= (1 - d / 46) * (1 - d / 46) * 14;    // la vallée creuse
  var r = distRoute(x, z);
  if (r < 6) h = h * (1 - (1 - r / 6) * 0.4);           // la route s'aplanit
  return h;
}

/* ------------------------------------------------------------------ BIOMES
   Six pays pour une vallée : chacun porte l'herbe rouge à sa façon.
---------------------------------------------------------------------------- */
var BOCAGE = 0, FORET = 1, LANDE = 2, MARAIS = 3, CRAIE = 4, VILLE = 5;
var NOMS_BIOMES = ['bocage', 'forêt', 'lande', 'marais', 'craie', 'bourg'];
var POUSSE_BIOME = [1.0, 0.78, 0.58, 1.55, 0.34, 0.5];
var BOIS = [
  { x: -300, z: 150, r: 175 }, { x: 330, z: -230, r: 150 },
  { x: -80, z: -380, r: 140 }, { x: 400, z: 330, r: 165 }
];
function biomeEn(x, z) {
  if (Math.abs(x - riviereX(z)) < 52 && z > -140) return MARAIS;
  for (var i = 0; i < BOIS.length; i++) {
    var b = BOIS[i];
    var d = Math.sqrt((x - b.x) * (x - b.x) + (z - b.z) * (z - b.z));
    if (d < b.r * (0.78 + 0.22 * Math.sin(Math.atan2(z - b.z, x - b.x) * 3))) return FORET;
  }
  if (x < -230 && z < -180) return CRAIE;
  if (x > 330 || (x > 200 && z > 240)) return LANDE;
  return BOCAGE;
}

/* Le réseau de chemins : sert au relief, au sol et à l'affichage. */
var ROUTES = [
  [[-500, -330], [-330, -250], [-160, -200], [10, -160], [180, -110], [340, -60]],
  [[10, -160], [40, 30], [30, 220], [20, 400]],
  [[340, -60], [420, 80], [450, 280], [380, 460]],
  [[-470, 130], [-300, 110], [-140, 120], [40, 30]],
  [[20, 400], [200, 430], [380, 460]],
  [[-330, -250], [-380, -40], [-300, 110]],
  [[-140, 120], [-90, 300], [20, 400]],
  [[180, -110], [230, 60], [200, 240], [200, 430]]
];
function distSegment(px, pz, ax, az, bx, bz) {
  var dx = bx - ax, dz = bz - az;
  var l2 = dx * dx + dz * dz;
  var t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = t < 0 ? 0 : (t > 1 ? 1 : t);
  var qx = ax + dx * t, qz = az + dz * t;
  return Math.sqrt((px - qx) * (px - qx) + (pz - qz) * (pz - qz));
}
function distRoute(x, z) {
  var best = 1e9;
  for (var i = 0; i < ROUTES.length; i++) {
    var r = ROUTES[i];
    for (var j = 0; j < r.length - 1; j++) {
      var d = distSegment(x, z, r[j][0], r[j][1], r[j + 1][0], r[j + 1][1]);
      if (d < best) best = d;
      if (best < 2) return best;
    }
  }
  return best;
}
function dansRiviere(x, z) { return Math.abs(x - riviereX(z)) < 7.5; }

/* --------------------------------------------------------------- LE MONDE */
function creerMonde(graine, difficulte) {
  var R = alea(graine >>> 0), i, j, k;
  var M = {
    t: 0, graine: graine, rng: R, fini: null, cause: '',
    herbe: new Float32Array(N * N),
    humidite: new Float32Array(N * N),
    sol: new Uint8Array(N * N),        // 0 champ, 1 route/pierre, 2 eau, 3 cendres
    tripodes: [], tripode: null, eclosion: 0,
    cylindre: { x: -150, z: -140 },
    connu: new Uint8Array(N * N), visible: new Uint8Array(N * N),
    sang: 45, serum: 0, maladie: 0, livraisons: 0,
    drones: [], cuves: [], bunkers: [], navire: null,
    rayonUtilise: 0, bunkersEnvoyes: 0, droneCd: 8,
    humains: [], batiments: [], canons: [], fumees: [], feux: [], evenements: [],
    ecrases: 0, poussieres: [], tuesVague: 0, couverture: 0, vagues: 0, prochaineVague: 95, tues: 0, batisDetruits: 0
  };

  M.diff = DIFFICULTES[difficulte] || DIFFICULTES.normal;
  M.difficulte = DIFFICULTES[difficulte] ? difficulte : 'normal';
  M.mod = { vitesse: 1, rayonDegats: 1, rayonPortee: 1, froid: 1, pousse: 1, spores: 1, blindage: 1,
    soute: 0, saisie: 1, maladie: 1, etrangle: 1, fumee: 1 };
  M.obus = []; M.fx = []; M.mutations = []; M.mutationsDues = 0; M._palier = 0;
  M.tripodes.push(creerTripode(-150, -140, 0.9));
  M.tripode = M.tripodes[0];

  // sol, biome et humidité
  M.biome = new Uint8Array(N * N);
  for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
    var c = centreCell(i, j), x = c[0], z = c[1];
    var k = idx(i, j);
    var bi = biomeEn(x, z);
    M.biome[k] = bi;
    var d = Math.abs(x - riviereX(z));
    if (d < 11) { M.sol[k] = 2; M.humidite[k] = 0.2; M.biome[k] = MARAIS; }
    else {
      M.humidite[k] = POUSSE_BIOME[bi] * borne(1.35 - d / 420, 0.7, 1.35);
      if (distRoute(x, z) < 7) { M.sol[k] = 1; M.humidite[k] *= 0.5; }
    }
  }

  // trois bourgs le long de la vallée
  var bourgs = [
    { x: 10, z: -160, n: 34, eglise: true, nom: 'Shepperton' },
    { x: 340, z: -60, n: 26, eglise: true, nom: 'Weybridge' },
    { x: 40, z: 30, n: 42, eglise: true, nom: 'Woking' },
    { x: -140, z: 120, n: 24, eglise: false, nom: 'Byfleet' },
    { x: 200, z: 430, n: 30, eglise: true, nom: 'Chertsey' },
    { x: -330, z: -250, n: 18, eglise: false, nom: 'Ottershaw' },
    { x: 450, z: 280, n: 20, eglise: false, nom: 'Addlestone' },
    { x: -380, z: -40, n: 16, eglise: false, nom: 'Ripley' },
    { x: 230, z: 60, n: 28, eglise: true, nom: 'Walton' },
    { x: -90, z: 300, n: 22, eglise: false, nom: 'Pyrford' },
    { x: -470, z: 130, n: 14, eglise: false, nom: 'Send' },
    { x: 380, z: 460, n: 18, eglise: true, nom: 'Laleham' }
  ];
  bourgs.forEach(function (b) {
    if (b.eglise) {
      M.batiments.push({ x: b.x, z: b.z + 11, cap: 0, type: 'eglise', l: 9, p: 14, h: 9,
        pv: REGLES.batimentPv * 2.2, feu: 0, detruit: false, bourg: b.nom });
    }
    for (k = 0; k < b.n; k++) {
      var grange = R() < 0.22, a, r, bx, bz, libre = false;
      // une place où l'on ne mord ni sur le voisin, ni sur la route, ni sur l'église
      for (var ess = 0; ess < 40 && !libre; ess++) {
        a = R() * Math.PI * 2; r = 12 + R() * (22 + b.n * 0.55 + ess * 0.5);
        bx = b.x + Math.cos(a) * r; bz = b.z + Math.sin(a) * r * 0.85;
        libre = Math.abs(bx - riviereX(bz)) > 17 && distRoute(bx, bz) > 6.5;
        for (var v = 0; v < M.batiments.length && libre; v++) {
          var w = M.batiments[v], e2 = (grange ? 12.5 : 9.6) + (w.type === 'grange' ? 2.5 : w.type === 'eglise' ? 6 : 0);
          if (dist2(bx, bz, w.x, w.z) < e2 * e2) libre = false;
        }
      }
      if (!libre) continue;
      var ames = grange ? 2 + Math.floor(R() * 3) : 3 + Math.floor(R() * 5);
      M.batiments.push({
        x: bx, z: bz, cap: b.x * 0.7 + Math.floor(R() * 4) * Math.PI / 2 + (R() - 0.5) * 0.35, type: grange ? 'grange' : 'maison',
        l: grange ? 9 + R() * 5 : 5 + R() * 3.5, p: grange ? 6 + R() * 3 : 4 + R() * 3,
        h: grange ? 6 + R() * 2 : 4.5 + R() * 3,
        pv: REGLES.batimentPv, feu: 0, detruit: false, bourg: b.nom, ames: ames
      });
      // les habitants dehors, devant chez eux
      var n = 2 + Math.floor(R() * 3);
      for (var q = 0; q < n; q++) {
        M.humains.push(creerHumain('civil', bx + (R() - 0.5) * 11, bz + (R() - 0.5) * 11, R));
      }
    }
    // une pierre sous les bourgs : l'herbe y pousse mal
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
      var cc = centreCell(i, j);
      if (dist(cc[0], cc[1], b.x, b.z) < 16 + b.n * 1.3) {
        var kv = idx(i, j);
        M.sol[kv] = M.sol[kv] === 2 ? 2 : 1;
        M.biome[kv] = M.sol[kv] === 2 ? MARAIS : VILLE;
        M.humidite[kv] = POUSSE_BIOME[VILLE];
      }
    }
  });

  // les routes charrient déjà des colonnes de fuyards
  ROUTES.forEach(function (route) {
    for (var q = 0; q < route.length - 1; q++) {
      var a0 = route[q], a1 = route[q + 1];
      var pas2 = 26;
      for (var t = 0; t < 1; t += 1 / pas2) {
        if (R() < 0.45) continue;
        var rx = a0[0] + (a1[0] - a0[0]) * t + (R() - 0.5) * 12;
        var rz = a0[1] + (a1[1] - a0[1]) * t + (R() - 0.5) * 12;
        var grappe = 2 + Math.floor(R() * 5);
        for (var g2 = 0; g2 < grappe; g2++) {
          M.humains.push(creerHumain('civil', rx + (R() - 0.5) * 9, rz + (R() - 0.5) * 9, R));
        }
      }
    }
  });

  // garnison de départ
  bourgs.forEach(function (b, bi) {
    if (bi % 2) return;
    for (k = 0; k < 7; k++) {
      var a2 = R() * Math.PI * 2;
      M.humains.push(creerHumain('soldat', b.x + Math.cos(a2) * 48, b.z + Math.sin(a2) * 48, R));
    }
  });
  bourgs.forEach(function (b, bi) {
    if (bi % 4 !== 0) return;
    poserBatterie(M, b.x + (R() - 0.5) * 90, b.z + (R() - 0.5) * 90);
  });

  // le cylindre a atterri : premier foyer d'herbe
  for (j = 0; j < N; j++) for (i = 0; i < N; i++) {      // le choc a calciné la lande
    var cq = centreCell(i, j);
    if (dist(cq[0], cq[1], M.cylindre.x, M.cylindre.z) < 25) M.sol[idx(i, j)] = 3;
  }
  semer(M, M.tripode.x, M.tripode.z, 16, 1);
  M.couverture = mesurerCouverture(M);
  return M;
}

function creerTripode(x, z, cap) {
  return {
    x: x, z: z, cap: cap || 0, pv: REGLES.tripodePv, pvMax: REGLES.tripodePv,
    chaleur: 0, tire: false, viseX: 0, viseZ: 0,
    butX: null, butZ: null, saisieCd: 0, proie: null, vx: 0, vz: 0,
    cargo: 0, livres: 0, effondre: false, dansHerbe: true, livraisonCd: 0, abattu: false,
    mode: 'moisson', minuteur: 0,
    pattes: [{ pv: 115, pvMax: 115 }, { pv: 115, pvMax: 115 }, { pv: 115, pvMax: 115 }]
  };
}
function tripodeProche(M, x, z) {
  var best = null, bd = 1e18;
  for (var i = 0; i < M.tripodes.length; i++) {
    var T = M.tripodes[i];
    if (T.abattu) continue;
    var d = dist2(x, z, T.x, T.z);
    if (d < bd) { bd = d; best = T; }
  }
  return best;
}
function eclore(M) {
  if (M.eclosion > 0) return false;
  if (M.tripodes.filter(function (t) { return !t.abattu; }).length >= REGLES.tripodeMax) return false;
  if (M.serum < REGLES.coutTripode) return false;
  M.serum -= REGLES.coutTripode;
  M.eclosion = REGLES.dureeEclosion;
  journal(M, 'Le sérum est versé dans une cuve de croissance. Une machine s’y forme.');
  return true;
}

/* Ordre permanent des machines qu'on ne pilote pas : moissonner, tenir, suivre. */
function ordreAuto(M, T, dt) {
  var cmd = {}, i;
  T.minuteur -= dt;

  // se replier dans l'herbe quand la coque faiblit
  if (T.pv < T.pvMax * 0.45) {
    var refuge = herbeProche(M, T.x, T.z);
    if (refuge) { T.butX = refuge[0]; T.butZ = refuge[1]; T.tire = false; return cmd; }
  }
  // rentrer la moisson
  if (T.cargo >= soute(M) - 1) {
    var quai = pointLivraison(M);
    T.butX = quai.x; T.butZ = quai.z; T.tire = false;
    return cmd;
  }
  if (T.mode === 'tenir') { T.butX = null; T.butZ = null; }
  else if (T.mode === 'suivre') {
    var chef = M.tripode;
    if (chef && !chef.abattu) {
      T.butX = chef.x - Math.sin(chef.cap) * 34;
      T.butZ = chef.z - Math.cos(chef.cap) * 34;
    }
  } else {
    // moisson : le civil vivant le plus proche
    var proie = null, pd = 1e18;
    for (i = 0; i < M.humains.length; i++) {
      var h = M.humains[i];
      if (h.mort || h.type !== 'civil') continue;
      var d = dist2(T.x, T.z, h.x, h.z);
      if (d < pd) { pd = d; proie = h; }
    }
    if (proie) { T.butX = proie.x; T.butZ = proie.z; }
    else if (T.minuteur <= 0) {
      T.minuteur = 6;
      T.butX = borne(T.x + (M.rng() - 0.5) * 110, -MONDE / 2 + 20, MONDE / 2 - 20);
      T.butZ = borne(T.z + (M.rng() - 0.5) * 110, -MONDE / 2 + 20, MONDE / 2 - 20);
    }
  }
  // elle se défend seule : soldats et canons à portée
  var menace = null, md = REGLES.rayonPortee * REGLES.rayonPortee;
  for (i = 0; i < M.humains.length; i++) {
    var s2 = M.humains[i];
    if (s2.mort || s2.type !== 'soldat') continue;
    var d2 = dist2(T.x, T.z, s2.x, s2.z);
    if (d2 < md) { md = d2; menace = s2; }
  }
  for (i = 0; i < M.canons.length; i++) {
    var c = M.canons[i];
    if (c.detruit) continue;
    var d3 = dist2(T.x, T.z, c.x, c.z);
    if (d3 < md) { md = d3; menace = c; }
  }
  if (menace && T.chaleur < 0.8) { T.viseX = menace.x; T.viseZ = menace.z; T.tire = true; }
  else T.tire = false;
  return cmd;
}
function herbeProche(M, x, z) {
  var best = null, bd = 1e18;
  var c = cellDe(x, z), r = 16, i, j;
  for (j = c[1] - r; j <= c[1] + r; j++) for (i = c[0] - r; i <= c[0] + r; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    if (M.herbe[idx(i, j)] < 0.65) continue;
    var cc = centreCell(i, j), d = dist2(x, z, cc[0], cc[1]);
    if (d < bd) { bd = d; best = cc; }
  }
  return best;
}

function creerHumain(type, x, z, R) {
  return {
    type: type, x: x, z: z, cap: (R ? R() : 0) * Math.PI * 2,
    pv: type === 'soldat' ? REGLES.soldatPv : 1,
    etat: 'vaque', vitesse: type === 'soldat' ? 7.5 : 5.5,
    cd: (R ? R() : 0) * 2, ancreX: x, ancreZ: z, mort: false, saisi: false, panique: 0
  };
}
function poserCanon(M, x, z) {
  M.canons.push({ x: x, z: z, cap: 0, pv: REGLES.canonPv, cd: 2 + M.rng() * 3, detruit: false, tir: 0 });
}
function poserBatterie(M, x, z) {
  var a = M.rng() * Math.PI * 2;
  for (var i = 0; i < 3; i++) {
    poserCanon(M, x + Math.cos(a) * (i - 1) * 13, z + Math.sin(a) * (i - 1) * 13);
  }
  for (var k = 0; k < 4; k++) {
    M.humains.push(creerHumain('soldat', x + (M.rng() - 0.5) * 26, z + (M.rng() - 0.5) * 26, M.rng));
  }
}

/* ------------------------------------------------------------------ HERBE */
function semer(M, x, z, rayon, force) {
  var c = cellDe(x, z), r = Math.ceil(rayon / CELL);
  for (var j = c[1] - r; j <= c[1] + r; j++) for (var i = c[0] - r; i <= c[0] + r; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    var cc = centreCell(i, j), d = dist(cc[0], cc[1], x, z);
    if (d > rayon) continue;
    if (M.sol[idx(i, j)] === 2) continue;
    var v = force * (1 - d / rayon);
    if (v > M.herbe[idx(i, j)]) M.herbe[idx(i, j)] = Math.min(1, v);
  }
}

function propager(M, dt) {
  var h = M.herbe, sang = borne(M.sang / 120, 0, 1);
  var vigueur = 0.14 + 1.15 * sang;
  var i, j, k, d;
  var neuf = M._tampon || (M._tampon = new Float32Array(N * N)); vigueur *= M.mod.pousse;
  neuf.set(h);
  var cuves = M.cuves.filter(function (c) { return !c.detruite; });
  for (j = 0; j < N; j++) {
    for (i = 0; i < N; i++) {
      k = idx(i, j);
      d = h[k];
      if (d <= 0.02) continue;
      if (d < 1) neuf[k] = Math.min(1, d + 0.12 * dt * M.humidite[k] * vigueur);
      if (d < 0.34) continue;                       // trop maigre pour essaimer
      var bonus = 1;
      if (cuves.length) {
        var cc2 = centreCell(i, j);
        for (var q = 0; q < cuves.length; q++) {
          if (dist(cc2[0], cc2[1], cuves[q].x, cuves[q].z) < REGLES.cuveAura) { bonus = 1.45; break; }
        }
      }
      var pousse = 0.041 * dt * vigueur * bonus * (0.45 + d * 0.75);
      if (i > 0) essaimer(M, neuf, idx(i - 1, j), pousse);
      if (i < N - 1) essaimer(M, neuf, idx(i + 1, j), pousse);
      if (j > 0) essaimer(M, neuf, idx(i, j - 1), pousse);
      if (j < N - 1) essaimer(M, neuf, idx(i, j + 1), pousse);
    }
  }
  h.set(neuf);
}
function essaimer(M, neuf, k, pousse) {
  if (M.sol[k] === 2) return;                       // l'eau arrête l'herbe
  var f = M.humidite[k] * (M.sol[k] === 1 ? 0.45 : 1) * (M.sol[k] === 3 ? 1.25 : 1);
  var v = neuf[k] + pousse * f;
  if (v > neuf[k]) neuf[k] = Math.min(1, v);
}
function pointLivraison(M) {
  var best = M.cylindre, bd = dist(M.tripode.x, M.tripode.z, M.cylindre.x, M.cylindre.z);
  for (var i = 0; i < M.cuves.length; i++) {
    var c = M.cuves[i];
    if (c.detruite) continue;
    var d = dist(M.tripode.x, M.tripode.z, c.x, c.z);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function poserCuve(M) {
  var T = M.tripode;
  if (M.sang < REGLES.coutCuve) return false;
  if (M.cuves.filter(function (c) { return !c.detruite; }).length >= REGLES.cuveMax) return false;
  if (herbeEn(M, T.x, T.z) < 0.5) return false;
  var a = T.cap + Math.PI, x = T.x + Math.sin(a) * 20, z = T.z + Math.cos(a) * 20;
  M.sang -= REGLES.coutCuve;
  M.cuves.push({ x: x, z: z, pv: REGLES.cuvePv, pvMax: REGLES.cuvePv, detruite: false, pulse: 0 });
  journal(M, 'Une cuve de traitement pousse hors de l’herbe.');
  return true;
}
function envoyerDrone(M, x, z) {
  for (var i = 0; i < M.drones.length; i++) {
    var d = M.drones[i];
    if (d.mort || d.etat === 'va') continue;
    d.etat = 'va'; d.versX = x; d.versZ = z;
    return true;
  }
  return false;
}

function majVision(M) {
  var i, j, k;
  M.visible.fill(0);
  for (var m = 0; m < M.tripodes.length; m++) {
    if (!M.tripodes[m].abattu) marquerVu(M, M.tripodes[m].x, M.tripodes[m].z, 105);
  }
  // l'herbe rouge voit pour nous : c'est le réseau qui donne la carte
  for (k = 0; k < N * N; k++) {
    if (M.herbe[k] > 0.28) { M.visible[k] = 1; M.connu[k] = 1; }
  }
  for (var q = 0; q < M.drones.length; q++) {
    var dr = M.drones[q];
    if (dr.mort) continue;
    marquerVu(M, dr.x, dr.z, REGLES.droneVision);
  }
  for (var w = 0; w < M.cuves.length; w++) {
    if (!M.cuves[w].detruite) marquerVu(M, M.cuves[w].x, M.cuves[w].z, REGLES.cuveVision);
  }
  // le cylindre veille sur ses abords
  var cz = cellDe(M.cylindre.x, M.cylindre.z), rc = Math.ceil(34 / CELL);
  for (j = cz[1] - rc; j <= cz[1] + rc; j++) for (i = cz[0] - rc; i <= cz[0] + rc; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    M.visible[idx(i, j)] = 1; M.connu[idx(i, j)] = 1;
  }
}
function marquerVu(M, x, z, rayon) {
  var c = cellDe(x, z), r = Math.ceil(rayon / CELL), i, j;
  for (j = c[1] - r; j <= c[1] + r; j++) for (i = c[0] - r; i <= c[0] + r; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    var cc = centreCell(i, j);
    if (dist(cc[0], cc[1], x, z) < rayon) { M.visible[idx(i, j)] = 1; M.connu[idx(i, j)] = 1; }
  }
}
function vuEn(M, x, z) { var c = cellDe(x, z); return M.visible[idx(c[0], c[1])]; }
function connuEn(M, x, z) { var c = cellDe(x, z); return M.connu[idx(c[0], c[1])]; }

function mesurerCouverture(M) {
  var n = 0, total = 0;
  for (var k = 0; k < N * N; k++) {
    if (M.sol[k] === 2) continue;
    total++;
    if (M.herbe[k] > 0.5) n++;
  }
  return n / total;
}
function herbeEn(M, x, z) { var c = cellDe(x, z); return M.herbe[idx(c[0], c[1])]; }

/* ---------------------------------------------------------- JAMBES (IK) */
/* Deux segments, un genou qui plie vers l'extérieur. Renvoie le point du genou. */
function genou(hx, hy, hz, fx, fy, fz, L1, L2, ox, oy, oz) {
  var dx = fx - hx, dy = fy - hy, dz = fz - hz;
  var d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
  var dmax = (L1 + L2) * 0.999, dmin = Math.abs(L1 - L2) * 1.001 + 0.001;
  var dc = borne(d, dmin, dmax);
  var ux = dx / d, uy = dy / d, uz = dz / d;
  var a = (dc * dc + L1 * L1 - L2 * L2) / (2 * dc);
  var hh = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  // composante perpendiculaire : on projette l'indice « vers l'extérieur »
  var pd = ox * ux + oy * uy + oz * uz;
  var px = ox - ux * pd, py = oy - uy * pd, pz = oz - uz * pd;
  var pl = Math.sqrt(px * px + py * py + pz * pz);
  if (pl < 1e-6) { px = 0; py = 1; pz = 0; pl = 1; }
  px /= pl; py /= pl; pz /= pl;
  return { x: hx + ux * a + px * hh, y: hy + uy * a + py * hh, z: hz + uz * a + pz * hh };
}

/* Démarche : trois appuis, un seul pied en l'air à la fois. */
function creerDemarche() {
  var pieds = [];
  for (var i = 0; i < 3; i++) pieds.push({ x: 0, y: 0, z: 0, deX: 0, deZ: 0, versX: 0, versZ: 0, pas: 1, phase: 0 });
  return { pieds: pieds, enVol: -1, init: false };
}
function majDemarche(d, corpsX, corpsZ, cap, vx, vz, dt, rayon, hauteurSol) {
  var i, p, cible;
  if (!d.init) {
    for (i = 0; i < 3; i++) {
      cible = pointRepos(corpsX, corpsZ, cap, i, rayon, 0, 0);
      p = d.pieds[i];
      p.x = cible[0]; p.z = cible[1]; p.y = hauteurSol(p.x, p.z);
      p.deX = p.x; p.deZ = p.z; p.versX = p.x; p.versZ = p.z; p.pas = 1;
    }
    d.init = true;
    return;
  }
  // avancement du pied en vol
  if (d.enVol >= 0) {
    p = d.pieds[d.enVol];
    p.pas = Math.min(1, p.pas + dt * 3.2);
    var e = p.pas;
    p.x = p.deX + (p.versX - p.deX) * e;
    p.z = p.deZ + (p.versZ - p.deZ) * e;
    p.y = hauteurSol(p.x, p.z) + Math.sin(e * Math.PI) * 7.5;
    if (p.pas >= 1) { p.y = hauteurSol(p.x, p.z); d.enVol = -1; d.vientDePoser = { x: p.x, y: p.y, z: p.z }; }
  }
  for (i = 0; i < 3; i++) {                        // un pied trop loin est raccroché d'office
    p = d.pieds[i];
    if (dist(p.x, p.z, corpsX, corpsZ) > rayon * 2.2) {
      cible = pointRepos(corpsX, corpsZ, cap, i, rayon, 0, 0);
      p.x = cible[0]; p.z = cible[1]; p.y = hauteurSol(p.x, p.z);
      p.deX = p.x; p.deZ = p.z; p.versX = p.x; p.versZ = p.z; p.pas = 1;
      if (d.enVol === i) d.enVol = -1;
    }
  }
  if (d.enVol < 0) {
    var pire = -1, pireD = 0;
    for (i = 0; i < 3; i++) {
      cible = pointRepos(corpsX, corpsZ, cap, i, rayon, vx, vz);
      var dd = dist(d.pieds[i].x, d.pieds[i].z, cible[0], cible[1]);
      if (dd > pireD) { pireD = dd; pire = i; }
    }
    if (pireD > rayon * 0.42) {
      cible = pointRepos(corpsX, corpsZ, cap, pire, rayon, vx, vz);
      p = d.pieds[pire];
      p.deX = p.x; p.deZ = p.z; p.versX = cible[0]; p.versZ = cible[1];
      p.pas = 0; d.enVol = pire;
    }
  }
}
function pointRepos(x, z, cap, i, rayon, vx, vz) {
  var a = cap + i * (Math.PI * 2 / 3) + Math.PI / 6;
  return [x + Math.sin(a) * rayon + vx * 0.3, z + Math.cos(a) * rayon + vz * 0.3];
}

/* ------------------------------------------------------------ COMMANDES */
function ordonnerDeplacement(M, x, z) { M.tripode.butX = x; M.tripode.butZ = z; }
function viser(M, x, z) { M.tripode.viseX = x; M.tripode.viseZ = z; }
function cracherSpores(M) {
  var T = M.tripode;
  if (M.sang < REGLES.coutSpores) return false;
  M.sang -= REGLES.coutSpores;
  semer(M, T.x, T.z, REGLES.rayonSpores * M.mod.spores, 1);
  signaler(M, 'spores', T.x, T.z, REGLES.rayonSpores * M.mod.spores);
  journal(M, 'Les spores mordent la terre.');
  return true;
}
function lacherFumee(M, x, z) {
  var T = M.tripode;
  if (M.sang < REGLES.coutFumee) return false;
  M.sang -= REGLES.coutFumee;
  M.fumees.push({ x: x, z: z, r: REGLES.rayonFumee * Math.sqrt(M.mod.fumee), t: REGLES.dureeFumee * M.mod.fumee });
  journal(M, 'La fumée noire roule au ras du sol.');
  return true;
}
function journal(M, txt) {
  M.evenements.push({ t: M.t, txt: txt });
  if (M.evenements.length > 40) M.evenements.shift();
}

/* ------------------------------------------------------------------- PAS */
function majUnTripode(M, T, dt, commandes) {
  var i, h;
  commandes = commandes || {};
  /* --- déplacement du tripode --- */
  T.dansHerbe = herbeEn(M, T.x, T.z) > 0.35;

  var but = null;
  if (T.effondre) { T.vx = T.vz = 0; T.butX = null; }
  else if (commandes.dirX !== undefined && (commandes.dirX || commandes.dirZ)) {
    but = [T.x + commandes.dirX * 40, T.z + commandes.dirZ * 40];
    T.butX = null;
  } else if (T.butX !== null) but = [T.butX, T.butZ];

  if (but && !T.effondre) {
    var aVoulu = angleVers(T.x, T.z, but[0], but[1]);
    var e = ecartAngle(T.cap, aVoulu);
    var vir = borne(e, -REGLES.tripodeRotation * dt, REGLES.tripodeRotation * dt);
    T.cap += vir;
    var reste = dist(T.x, T.z, but[0], but[1]);
    var allure = REGLES.tripodeVitesse * M.mod.vitesse * borne(1 - Math.abs(e) / 1.6, 0.15, 1);
    if (reste < 3 && T.butX !== null) { T.butX = null; allure = 0; }
    var nx = T.x + Math.sin(T.cap) * allure * dt;
    var nz = T.z + Math.cos(T.cap) * allure * dt;
    if (Math.abs(nx) < MONDE / 2 - 12 && Math.abs(nz) < MONDE / 2 - 12) {
      T.vx = (nx - T.x) / dt; T.vz = (nz - T.z) / dt; T.x = nx; T.z = nz;
      ecraser(M, T);
    } else { T.vx = T.vz = 0; }
  } else { T.vx *= 0.7; T.vz *= 0.7; }

  /* --- rayon ardent --- */
  if (T.tire && T.chaleur < 1) {
    T.chaleur = Math.min(1, T.chaleur + REGLES.rayonChauffe * dt * (T.dansHerbe ? 1 : 1.4));
    var px = T.viseX, pz = T.viseZ;
    var portee = REGLES.rayonPortee * M.mod.rayonPortee;
    if (dist(T.x, T.z, px, pz) > portee) {
      var a = angleVers(T.x, T.z, px, pz);
      px = T.x + Math.sin(a) * portee; pz = T.z + Math.cos(a) * portee;
    }
    T.impactX = px; T.impactZ = pz;
    brulerZone(M, px, pz, 7.5, dt);
  } else {
    T.chaleur = Math.max(0, T.chaleur - REGLES.rayonRefroidit * M.mod.froid * dt * (T.dansHerbe ? 1 : 0.55));
    T.impactX = undefined;
  }

  /* --- saisir et dévorer --- */
  T.saisieCd -= dt;
  if (T.proie) {
    T.proie.t -= dt;
    if (T.proie.t <= 0) {
      if (T.cargo < soute(M) && T.proie.type === 'civil') {
        T.cargo++;                                   // vivant : il ira au cylindre
        M.sang = Math.min(160, M.sang + 5);
      } else {
        M.sang = Math.min(160, M.sang + (T.proie.type === 'soldat' ? REGLES.sangSoldat : REGLES.sangCivil));
      }
      M.tues++;
      T.proie = null;
    }
  } else if (T.saisieCd <= 0) {
    var proche = null, pd = REGLES.saisiePortee * REGLES.saisiePortee;
    for (i = 0; i < M.humains.length; i++) {
      h = M.humains[i];
      if (h.mort || h.saisi) continue;
      var dd = dist2(T.x, T.z, h.x, h.z);
      if (dd < pd) { pd = dd; proche = h; }
    }
    if (proche) {
      proche.saisi = true; proche.mort = true;
      T.proie = { x: proche.x, z: proche.z, type: proche.type, t: REGLES.saisieRepos * M.mod.saisie, duree: REGLES.saisieRepos * M.mod.saisie };
      signaler(M, 'saisie', proche.x, proche.z);
      T.saisieCd = REGLES.saisieRepos * M.mod.saisie + 0.5;
      affoler(M, proche.x, proche.z, 55);
    }
  }

  /* --- livrer la moisson --- */
  T.livraisonCd -= dt;
  var quai = pointLivraison(M);
  if (T.cargo > 0 && dist(T.x, T.z, quai.x, quai.z) < REGLES.portaitCylindre && T.livraisonCd <= 0) {
    T.cargo--; T.livres++; M.livraisons++;
    T.livraisonCd = 0.7;
    M.sang = Math.min(160, M.sang + REGLES.sangParLivraison);
    M.maladie = Math.max(0, M.maladie - REGLES.serumParLivraison);
    M.serum++;
    signaler(M, 'livraison', quai.x, quai.z);
    journal(M, 'Un vivant descend dans le cylindre. Le sérum coule.');
  }

  /* --- les bactéries travaillent dans cette machine-ci --- */
  if (M.maladie > REGLES.maladieSeuil) {
    T.pv -= (M.maladie - REGLES.maladieSeuil) * REGLES.maladieDegats * dt;
  }

  /* --- les pattes se ressoudent dans l'herbe --- */
  var repare = T.dansHerbe ? 16 : 5.5;
  var toutesDebout = true;
  for (i = 0; i < 3; i++) {
    var p = T.pattes[i];
    if (p.pv < p.pvMax) p.pv = Math.min(p.pvMax, p.pv + repare * dt);
    if (p.pv < p.pvMax * 0.3) toutesDebout = false;
  }
  if (T.effondre && toutesDebout) {
    T.effondre = false;
    journal(M, 'La machine se redresse.');
  }

  /* --- se nourrir dans l'herbe --- */
  if (T.dansHerbe && herbeEn(M, T.x, T.z) > 0.6 && M.sang > 1 && T.pv < T.pvMax) {
    var soin = Math.min(REGLES.regenHerbe * dt, T.pvMax - T.pv);
    T.pv += soin; M.sang -= soin * 1.5;
  }


  if (T.pv <= 0 && !T.abattu) {
    T.abattu = true; T.pv = 0;
    signaler(M, 'machine_abattue', T.x, T.z);
    journal(M, 'Une machine s’abat dans un hurlement de métal.');
  }
}

function pas(M, dt, commandes) {
  var T = M.tripode, i, h, d;
  M.t += dt;
  commandes = commandes || {};

  /* --- une machine sort du cylindre --- */
  if (M.eclosion > 0) {
    M.eclosion -= dt;
    if (M.eclosion <= 0) {
      M.eclosion = 0;
      var neuf = creerTripode(M.cylindre.x + 18, M.cylindre.z + 18, 0.9);
      M.tripodes.push(neuf);
      signaler(M, 'eclosion', neuf.x, neuf.z);
      journal(M, 'Le capot s’ouvre : une nouvelle machine se dresse.');
    }
  }

  /* --- chaque machine joue son tour --- */
  // chaque machine debout est une paire de poumons de plus offerte aux bactéries
  var vivantes = 0;
  for (i = 0; i < M.tripodes.length; i++) if (!M.tripodes[i].abattu) vivantes++;
  // les bactéries se multiplient aussi : le temps joue contre nous
  M.maladie = Math.min(1.3, M.maladie + REGLES.maladieParSeconde * M.diff.maladie * M.mod.maladie * dt *
    (0.55 + 0.35 * vivantes) * (1 + M.t / 430));
  for (i = 0; i < M.tripodes.length; i++) {
    var U = M.tripodes[i];
    if (U.abattu) continue;
    majUnTripode(M, U, dt, U === M.tripode ? commandes : ordreAuto(M, U, dt));
  }

  /* --- fumée noire --- */
  for (i = M.fumees.length - 1; i >= 0; i--) {
    var f = M.fumees[i];
    f.t -= dt;
    for (var q = 0; q < M.humains.length; q++) {
      h = M.humains[q];
      if (h.mort) continue;
      if (dist2(f.x, f.z, h.x, h.z) < f.r * f.r) { h.pv -= 4 * dt; if (h.pv <= 0) tuer(M, h); }
    }
    for (var q2 = 0; q2 < M.canons.length; q2++) {
      var cn = M.canons[q2];
      if (!cn.detruit && dist2(f.x, f.z, cn.x, cn.z) < f.r * f.r) {
        cn.pv -= 7 * dt;
        if (cn.pv <= 0) { cn.detruit = true; journal(M, 'Une batterie tousse et se tait.'); }
      }
    }
    if (f.t <= 0) M.fumees.splice(i, 1);
  }

  /* --- incendies --- */
  for (i = 0; i < M.batiments.length; i++) {
    var b = M.batiments[i];
    if (b.feu > 0 && !b.detruit) {
      b.pv -= 16 * dt;
      if (b.pv <= 0) effondrer(M, b);
    }
  }

  /* --- humains --- */
  majHumains(M, dt);
  majCanons(M, dt);
  majObus(M, dt);
  majDrones(M, dt);
  majBunkers(M, dt);
  majNavire(M, dt);
  for (i = M.feux.length - 1; i >= 0; i--) { M.feux[i].t -= dt; if (M.feux[i].t <= 0) M.feux.splice(i, 1); }
  if (M.poussieres) for (i = M.poussieres.length - 1; i >= 0; i--) {
    M.poussieres[i].t -= dt; if (M.poussieres[i].t <= 0) M.poussieres.splice(i, 1);
  }
  if (T.tire) M.rayonUtilise += dt;

  /* --- l'herbe --- */
  M._horloge = (M._horloge || 0) + dt;
  if (M._horloge >= 0.2) {
    propager(M, M._horloge);
    M._horloge = 0;
    M.couverture = mesurerCouverture(M);
    if (M._palier < PALIERS.length && M.couverture >= PALIERS[M._palier]) { M._palier++; M.mutationsDues++; }
    majVision(M);
  }

  /* --- renforts --- */
  if (M.t > M.prochaineVague) {
    M.vagues++;
    M.prochaineVague = M.t + Math.max(38, 70 - M.vagues * 4);
    envoyerRenforts(M);
  }

  if (M.tripode && M.tripode.abattu) {
    var suivant = M.tripodes.find(function (t) { return !t.abattu; });
    if (suivant) M.tripode = suivant;
  }

  /* --- issue --- */
  if (!M.fini) {
    if (M.maladie >= 1) { M.fini = 'bacteries'; M.cause = 'Les plus humbles créatures de cette planète ont eu raison de vous.'; }
    else if (M.tripodes.every(function (t) { return t.abattu; })) {
      M.fini = 'humains';
      M.cause = 'Les capots sont éventrés. Plus une machine debout dans la vallée.';
    }
    else if (M.couverture >= OBJECTIF) { M.fini = 'mars'; M.cause = 'La vallée entière respire l’herbe rouge.'; }
  }
  return M;
}

function encaisser(M, T, montant, viseLesPattes) {
  if (!T || T.abattu) return;
  montant *= M.diff.degats * M.mod.blindage;
  if (!T.dansHerbe) montant *= 1.25;          // hors du réseau, les boucliers faiblissent
  if (viseLesPattes && M.rng() < 0.55) {
    var p = T.pattes[Math.floor(M.rng() * 3)];
    p.pv -= montant;
    if (p.pv <= 0) {
      p.pv = 0;
      if (!T.effondre) {
        T.effondre = true;
        signaler(M, 'affaisse', T.x, T.z);
        journal(M, 'Une patte cède. La machine s’affaisse sur le flanc.');
      }
    }
  } else T.pv -= montant;
}

function brulerZone(M, x, z, r, dt) {
  var i, h, b;
  for (i = 0; i < M.humains.length; i++) {
    h = M.humains[i];
    if (h.mort) continue;
    if (dist2(x, z, h.x, h.z) < r * r) { signaler(M, 'cendre', h.x, h.z); tuer(M, h); affoler(M, x, z, 70); }
  }
  for (i = 0; i < M.batiments.length; i++) {
    b = M.batiments[i];
    if (b.detruit) continue;
    if (dist2(x, z, b.x, b.z) < (r + b.l) * (r + b.l)) {
      b.pv -= REGLES.rayonDegatsBati * M.mod.rayonDegats * dt;
      if (b.feu <= 0) b.feu = 1;
      if (b.pv <= 0) effondrer(M, b);
    }
  }
  for (i = 0; i < M.canons.length; i++) {
    var c = M.canons[i];
    if (c.detruit) continue;
    if (dist2(x, z, c.x, c.z) < (r + 3) * (r + 3)) {
      c.pv -= REGLES.rayonDegatsBati * M.mod.rayonDegats * dt;
      if (c.pv <= 0) { c.detruit = true; signaler(M, 'canon_detruit', c.x, c.z); journal(M, 'Une batterie part en éclats.'); }
    }
  }
  for (i = 0; i < M.bunkers.length; i++) {
    var bk = M.bunkers[i];
    if (bk.detruit) continue;
    if (dist2(x, z, bk.x, bk.z) < (r + 7) * (r + 7)) {
      bk.pv -= REGLES.rayonDegatsBati * M.mod.rayonDegats * 0.5 * dt;     // le béton tient mieux
      if (bk.pv <= 0) { bk.detruit = true; signaler(M, 'bunker_detruit', bk.x, bk.z); journal(M, 'Le blockhaus s’ouvre comme une noix.'); }
    }
  }
  if (M.navire && !M.navire.detruit && dist2(x, z, M.navire.x, M.navire.z) < (r + 12) * (r + 12)) {
    M.navire.pv -= REGLES.rayonDegatsBati * M.mod.rayonDegats * 0.8 * dt;
    if (M.navire.pv <= 0) {
      M.navire.detruit = true;
      signaler(M, 'navire_detruit', M.navire.x, M.navire.z); journal(M, 'Le cuirassé se casse en deux et coule.');
    }
  }
  for (i = 0; i < M.cuves.length; i++) { /* nos cuves ne craignent pas notre rayon */ }
  // la terre brûlée nourrit l'herbe
  var cc = cellDe(x, z);
  var k = idx(cc[0], cc[1]);
  if (M.sol[k] !== 2) { M.sol[k] = 3; M.humidite[k] = Math.max(M.humidite[k], 1.1); }
}
function tuer(M, h) {
  h.mort = true; h.pv = 0; M.tues++;
  // le sang nourrit la cellule
  var c = cellDe(h.x, h.z), k = idx(c[0], c[1]);
  if (M.sol[k] !== 2) M.herbe[k] = Math.min(1, M.herbe[k] + 0.25);
}
/* Le tripode marche sur un toit : il l'ouvre, et ce qui était dedans se répand. */
function ecraser(M, T) {
  for (var i = 0; i < M.batiments.length; i++) {
    var b = M.batiments[i];
    if (b.detruit) continue;
    if (dist2(T.x, T.z, b.x, b.z) > 210) continue;         // un pas de tripode
    b.detruit = true; b.feu = 0; M.batisDetruits++;
    M.ecrases = (M.ecrases || 0) + 1;
    semer(M, b.x, b.z, 9, 0.5);
    var n = b.ames || 3;
    for (var q = 0; q < n; q++) {
      var h = creerHumain('civil', b.x + (M.rng() - 0.5) * 10, b.z + (M.rng() - 0.5) * 10, M.rng);
      h.panique = 14;
      M.humains.push(h);
    }
    affoler(M, b.x, b.z, 110);
    signaler(M, 'ecrase', b.x, b.z, b);
    M.poussieres = M.poussieres || [];
    M.poussieres.push({ x: b.x, z: b.z, t: 2.4, l: b.l, h: b.h });
    if (M.poussieres.length > 24) M.poussieres.shift();
    if (!M._dernierEcras || M.t - M._dernierEcras > 6) {
      M._dernierEcras = M.t;
      journal(M, 'Un toit crève sous le pied. Ce qui logeait dessous se répand dans la rue.');
    }
  }
}

function effondrer(M, b) {
  b.detruit = true; b.feu = 0; M.batisDetruits++;
  semer(M, b.x, b.z, 7, 0.55);
  affoler(M, b.x, b.z, 60);
  signaler(M, 'effondre', b.x, b.z, b);
  if (b.type === 'eglise') journal(M, 'Le clocher s’abat. Le bourg se vide.');
}
function affoler(M, x, z, r) {
  for (var i = 0; i < M.humains.length; i++) {
    var h = M.humains[i];
    if (h.mort) continue;
    if (dist2(x, z, h.x, h.z) < r * r) { h.panique = Math.max(h.panique, 9); }
  }
}

function majHumains(M, dt) {
  for (var i = 0; i < M.humains.length; i++) {
    var h = M.humains[i];
    if (h.mort) continue;
    var T = tripodeProche(M, h.x, h.z);
    if (!T) { h.etat = 'vaque'; continue; }
    var dT = dist(h.x, h.z, T.x, T.z);
    if (h.panique > 0) h.panique -= dt;

    if (h.type === 'soldat' && h.panique <= 0 && dT < 110) {
      // le soldat tient sa ligne et tire
      h.etat = 'tire';
      var but = REGLES.soldatPortee * 0.85;
      var dir = dT > but ? 1 : (dT < but * 0.7 ? -1 : 0);
      if (dir) avancer(h, T.x, T.z, dir, h.vitesse * 0.55, dt);
      h.cap = angleVers(h.x, h.z, T.x, T.z);
      if (dT < REGLES.soldatPortee) {
        encaisser(M, T, REGLES.soldatDps * dt, false);
        h.tir = 1;
      }
      if (herbeEn(M, h.x, h.z) > 0.7) { h.pv -= 0.5 * M.mod.etrangle * dt; if (h.pv <= 0) tuer(M, h); }
    } else if (dT < 85 || h.panique > 0) {
      h.etat = 'fuit';
      avancer(h, T.x, T.z, -1, h.vitesse * (h.type === 'civil' ? 1.25 : 1), dt);
      h.cap = angleVers(T.x, T.z, h.x, h.z);
    } else {
      h.etat = 'vaque';
      h.cd -= dt;
      if (h.cd <= 0) {
        h.cd = 2 + M.rng() * 4;
        h.versX = h.ancreX + (M.rng() - 0.5) * 22;
        h.versZ = h.ancreZ + (M.rng() - 0.5) * 22;
      }
      if (h.versX !== undefined) {
        var dd = dist(h.x, h.z, h.versX, h.versZ);
        if (dd > 1.5) {
          h.cap = angleVers(h.x, h.z, h.versX, h.versZ);
          h.x += Math.sin(h.cap) * h.vitesse * 0.35 * dt;
          h.z += Math.cos(h.cap) * h.vitesse * 0.35 * dt;
        }
      }
    }
    h.x = borne(h.x, -MONDE / 2 + 4, MONDE / 2 - 4);
    h.z = borne(h.z, -MONDE / 2 + 4, MONDE / 2 - 4);
  }
}
function avancer(h, cx, cz, sens, vitesse, dt) {
  var a = angleVers(h.x, h.z, cx, cz);
  h.x += Math.sin(a) * sens * vitesse * dt;
  h.z += Math.cos(a) * sens * vitesse * dt;
}

function majDrones(M, dt) {
  var T = (M.tripode && !M.tripode.abattu) ? M.tripode : tripodeProche(M, M.cylindre.x, M.cylindre.z);
  var i;
  if (!T) T = { x: M.cylindre.x, z: M.cylindre.z, cap: 0 };
  M.droneCd -= dt;
  var vivants = M.drones.filter(function (d) { return !d.mort; }).length;
  if (M.droneCd <= 0 && vivants < REGLES.droneMax) {
    M.droneCd = REGLES.droneCadence;
    M.drones.push({ x: M.cylindre.x + 12, z: M.cylindre.z + 12, cap: 0, pv: REGLES.dronePv,
      etat: 'suit', versX: 0, versZ: 0, mort: false, repos: 0, bob: M.rng() * 6 });
    journal(M, 'Une araignée de manœuvre sort du cylindre.');
  }
  for (i = 0; i < M.drones.length; i++) {
    var d = M.drones[i];
    if (d.mort) continue;
    if (d.repos > 0) d.repos -= dt;
    var bx, bz;
    if (d.etat === 'va') { bx = d.versX; bz = d.versZ; }
    else { bx = T.x - Math.sin(T.cap) * 22; bz = T.z - Math.cos(T.cap) * 22; }
    var reste = dist(d.x, d.z, bx, bz);
    if (reste > 2.5) {
      d.cap = angleVers(d.x, d.z, bx, bz);
      d.x += Math.sin(d.cap) * REGLES.droneVitesse * dt;
      d.z += Math.cos(d.cap) * REGLES.droneVitesse * dt;
    } else if (d.etat === 'va') {
      if (d.repos <= 0) {
        semer(M, d.x, d.z, REGLES.droneSemis, 0.85);
        d.repos = REGLES.droneRepos;
        signaler(M, 'bouture', d.x, d.z);
        journal(M, 'L’araignée plante une bouture.');
      }
      d.etat = 'suit';
    }
    // les soldats tirent sur ce qui passe à leur portée
    for (var q = 0; q < M.humains.length; q++) {
      var h = M.humains[q];
      if (h.mort || h.type !== 'soldat') continue;
      if (dist2(h.x, h.z, d.x, d.z) < 34 * 34) { d.pv -= 1.5 * dt; }
    }
    if (d.pv <= 0) { d.mort = true; signaler(M, 'araignee', d.x, d.z); journal(M, 'Une araignée est abattue.'); }
  }
}

function majBunkers(M, dt) {
  var T = M.tripode;
  for (var i = 0; i < M.bunkers.length; i++) {
    var b = M.bunkers[i];
    if (b.detruit) continue;
    var vise = tripodeProche(M, b.x, b.z);
    if (vise && dist(b.x, b.z, vise.x, vise.z) < REGLES.bunkerPortee) encaisser(M, vise, REGLES.bunkerDps * dt, false);
  }
}

function majNavire(M, dt) {
  var T = M.tripode && !M.tripode.abattu ? M.tripode : tripodeProche(M, riviereX(0), 0);
  if (!T) return;
  // le Thunder Child remonte la rivière quand l'herbe gagne
  if (!M.navire && (M.couverture > 0.26 || M.t > 235)) {
    M.navire = { z: -MONDE / 2 + 10, x: riviereX(-MONDE / 2 + 10), pv: REGLES.navirePv,
      pvMax: REGLES.navirePv, cd: 6, tir: 0, detruit: false };
    journal(M, 'Une fumée noire descend la rivière : un cuirassé remonte le courant.');
  }
  var n = M.navire;
  if (!n || n.detruit) return;
  var voulu = borne(T.z, -MONDE / 2 + 14, MONDE / 2 - 14);
  n.z += borne(voulu - n.z, -13 * dt, 13 * dt);
  n.x = riviereX(n.z);
  n.cap = angleVers(n.x, n.z, T.x, T.z);
  n.tir = Math.max(0, n.tir - dt);
  n.cd -= dt;
  if (n.cd <= 0 && dist(n.x, n.z, T.x, T.z) < REGLES.navirePortee) {
    n.cd = REGLES.navireRecharge;
    n.tir = 0.4;
    tirerObus(M, n.x, n.z, T, 'marine');
  }
}

function majCanons(M, dt) {
  for (var i = 0; i < M.canons.length; i++) {
    var c = M.canons[i];
    if (c.detruit) continue;
    var T = tripodeProche(M, c.x, c.z);
    if (!T) continue;
    var cible = T;
    c.tir = Math.max(0, c.tir - dt);
    var d = dist(c.x, c.z, T.x, T.z);
    c.cap = angleVers(c.x, c.z, T.x, T.z);
    if (d > REGLES.canonPortee) {
      // on attelle et on suit, mais on ne traverse pas le pays pour autant
      if (d < 340) {
        c.x += Math.sin(c.cap) * REGLES.canonAllure * dt;
        c.z += Math.cos(c.cap) * REGLES.canonAllure * dt;
        c.route = true;
      }
      continue;
    }
    c.route = false;
    c.cd -= dt;
    if (c.cd <= 0) {
      c.cd = REGLES.canonRecharge;
      c.tir = 0.35;
      var feu = M.vagues > 0 && M.rng() < REGLES.incendiaireChance && herbeEn(M, T.x, T.z) > 0.4;
      tirerObus(M, c.x, c.z, T, feu ? 'feu' : 'campagne');
    }
  }
}

/* Un obus vole : il part vers l'endroit où la machine sera, si elle ne change pas d'avis.
   Le point de chute est connu dès le départ, donc visible, donc esquivable. */
var OBUS = {
  campagne: { vitesse: 88,  rayon: 9,  degats: REGLES.canonDegats,  ecart: 7 },
  feu:      { vitesse: 80,  rayon: 9,  degats: 0,                   ecart: 30 },
  marine:   { vitesse: 105, rayon: 12, degats: REGLES.navireDegats, ecart: 8 }
};
function tirerObus(M, x, z, T, genre) {
  var o = OBUS[genre], duree = Math.max(0.75, dist(x, z, T.x, T.z) / o.vitesse);
  var avance = 0.35 + M.rng() * 0.65, ang = M.rng() * Math.PI * 2, e = Math.sqrt(M.rng()) * o.ecart;
  M.obus.push({ x0: x, z0: z, genre: genre, t: 0, duree: duree, rayon: o.rayon,
    x: T.x + T.vx * duree * avance + Math.cos(ang) * e, z: T.z + T.vz * duree * avance + Math.sin(ang) * e });
  signaler(M, genre === 'marine' ? 'tir_marine' : 'tir', x, z, angleVers(x, z, T.x, T.z));
}
function majObus(M, dt) {
  for (var i = M.obus.length - 1; i >= 0; i--) {
    var o = M.obus[i], k = OBUS[o.genre];
    o.t += dt;
    if (o.t < o.duree) continue;
    M.obus.splice(i, 1);
    var touche = false;
    if (o.genre === 'feu') incendier(M, o.x, o.z);
    else for (var q = 0; q < M.tripodes.length; q++) {
      var T = M.tripodes[q];
      if (T.abattu || dist2(T.x, T.z, o.x, o.z) > k.rayon * k.rayon) continue;
      encaisser(M, T, k.degats, true); touche = true;
      if (T === M.tripode) { M.touches = (M.touches || 0) + 1; M.dernierCoup = { x: o.x0, z: o.z0, t: M.t }; }
    }
    if (!touche && o.genre !== 'feu') M.esquives = (M.esquives || 0) + 1;
    signaler(M, 'impact', o.x, o.z, { genre: o.genre, touche: touche });
  }
}

function incendier(M, x, z) {
  var c = cellDe(x, z), r = Math.ceil(REGLES.incendiaireRayon / CELL), i, j, n = 0;
  for (j = c[1] - r; j <= c[1] + r; j++) for (i = c[0] - r; i <= c[0] + r; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue;
    var cc = centreCell(i, j);
    if (dist(cc[0], cc[1], x, z) > REGLES.incendiaireRayon) continue;
    var k = idx(i, j);
    if (M.herbe[k] > 0.05) { M.herbe[k] = 0; M.humidite[k] *= 0.8; n++; }
  }
  if (n > 4) journal(M, 'Un obus incendiaire ouvre une plaie dans l’herbe.');
  M.feux.push({ x: x, z: z, r: REGLES.incendiaireRayon, t: 4 });
  if (M.feux.length > 30) M.feux.shift();
}

function envoyerRenforts(M) {
  var R = M.rng;
  M.tuesVague = M.tues - (M._tuesPrecedent || 0);
  M._tuesPrecedent = M.tues;
  // l'armée marche sur les machines : on débarque à portée de marche, pas au bord du monde
  var vise = M.tripodes.find(function (t) { return !t.abattu; }) || { x: 0, z: 0 };
  var ang = R() * Math.PI * 2, loin = 190 + R() * 90;
  var bx = borne(vise.x + Math.cos(ang) * loin, -MONDE / 2 + 40, MONDE / 2 - 40);
  var bz = borne(vise.z + Math.sin(ang) * loin, -MONDE / 2 + 40, MONDE / 2 - 40);
  // une colonne proportionnelle à la saignée : on répond à ce qu'on subit
  var ampleur = borne(M.tuesVague / 45, 0, 4);
  var n = Math.round((12 + M.vagues * 4 + ampleur * 14) * M.diff.vagues);
  for (var i = 0; i < n; i++) {
    M.humains.push(creerHumain('soldat', bx + (R() - 0.5) * 40, bz + (R() - 0.5) * 40, R));
  }
  var batteries = Math.max(1, Math.round((1 + ampleur) * M.diff.vagues));
  signaler(M, 'renforts', bx, bz);
  for (var b2 = 0; b2 < batteries; b2++) {
    poserBatterie(M, bx + (R() - 0.5) * 170, bz + (R() - 0.5) * 170);
  }
  journal(M, 'Des colonnes débouchent sur nos arrières. Les canons s’installent.');
  // plus on a brûlé, plus ils s'enterrent
  if (M.rayonUtilise > 26 + M.bunkersEnvoyes * 34) {
    M.bunkersEnvoyes++;
    var cible = M.batiments.filter(function (b) { return !b.detruit; });
    var ancre = cible.length ? cible[Math.floor(R() * cible.length)] : { x: 0, z: 0 };
    M.bunkers.push({ x: ancre.x + (R() - 0.5) * 30, z: ancre.z + (R() - 0.5) * 30,
      pv: REGLES.bunkerPv, pvMax: REGLES.bunkerPv, detruit: false });
    journal(M, 'Ils coulent du béton : un blockhaus sort de terre.');
  }
}

var LOGIQUE = { alea: alea, MONDE: MONDE, N: N, CELL: CELL, OBJECTIF: OBJECTIF, REGLES: REGLES,
  hauteur: hauteur, riviereX: riviereX, dansRiviere: dansRiviere, creerMonde: creerMonde, pas: pas, DIFFICULTES: DIFFICULTES, MUTATIONS: MUTATIONS, PALIERS: PALIERS,
  tirerMutations: tirerMutations, muter: muter, soute: soute, OBUS: OBUS,
  semer: semer, propager: propager, mesurerCouverture: mesurerCouverture, herbeEn: herbeEn,
  cellDe: cellDe, centreCell: centreCell, idx: idx, genou: genou, creerDemarche: creerDemarche,
  majDemarche: majDemarche, ordonnerDeplacement: ordonnerDeplacement, viser: viser,
  cracherSpores: cracherSpores, lacherFumee: lacherFumee, dist: dist, borne: borne,
  majVision: majVision, vuEn: vuEn, connuEn: connuEn, encaisser: encaisser,
  poserCuve: poserCuve, envoyerDrone: envoyerDrone, pointLivraison: pointLivraison,
  incendier: incendier, eclore: eclore, creerTripode: creerTripode, tripodeProche: tripodeProche,
  ROUTES: ROUTES, distRoute: distRoute, biomeEn: biomeEn, NOMS_BIOMES: NOMS_BIOMES,
  BOCAGE: BOCAGE, FORET: FORET, LANDE: LANDE, MARAIS: MARAIS, CRAIE: CRAIE, VILLE: VILLE, BOIS: BOIS };
if (typeof module !== 'undefined' && module.exports) module.exports = LOGIQUE;
if (typeof window !== 'undefined') window.LOGIQUE = LOGIQUE;

