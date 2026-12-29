// =====================================================================
//  RÉGLAGES — change une valeur, enregistre, recharge la page.
//  Chaque ligne dit à quoi elle sert, les valeurs conseillées et l'effet.
// =====================================================================
const Q=new URLSearchParams(location.search);

// ---------------------------------------------------------------- RÉSEAU
// Adresse du relais Cloudflare (dossier « relais »). Pour en essayer un autre sans modifier ce fichier : ?relais=http://localhost:8787
export const RELAIS=(Q.get("relais")||"https://pharma-golf.tice-pharma.workers.dev").replace(/\/$/,"");
// Secondes laissées à un joueur déconnecté pour revenir avant que son tour soit passé. 10 = pressé, 20 = conseillé, 60 = patient
export const ABSENCE=20;

// ---------------------------------------------------------------- PARTIE
export const JEU={
  // Coups autorisés au-delà du par avant de passer au joueur suivant. 3 = rapide, 5 = conseillé, 10 = sans pression
  coupsEnPlus:5,
  // Temps pour jouer un coup, en secondes. 0 = sans limite (conseillé en famille), 45 = conseillé avec un groupe
  tempsParCoup:0,
  // Aide à la visée : "longue" (trajet des 8 premiers mètres), "courte" = conseillé (4 m), "aucune" = simple flèche
  aide:"courte",
  // Taille du trou, rayon en mètres. 0.12 = difficile, 0.17 = conseillé, 0.25 = très facile
  rayonTrou:0.17,
  // Vitesse maximale (m/s) à laquelle la balle tombe dans le trou. 1.5 = exigeant, 2.6 = conseillé, 4 = indulgent
  vitesseTrou:2.6,
  // Effet de la torsion du poignet sur la direction. 0 = aucun, 0.45 = conseillé, 1 = réaliste et difficile
  torsion:0.45
};

// ---------------------------------------------------------------- CLUBS
// angle : envol en degrés (0 = roule) ; min, max : vitesse de la balle en m/s pour l'élan le plus doux et le plus fort
// Augmenter max = club plus puissant.
export const CLUBS=[
  {nom:"Putter", detail:"roule",        angle:0,  min:.35, max:6.8},
  {nom:"Fer",    detail:"lève la balle",angle:40, min:1.6, max:8.6},
  {nom:"Bois",   detail:"tape loin",    angle:13, min:2.5, max:12.5}
];

// ---------------------------------------------------------------- PHYSIQUE
export const PHYS={
  // Rayon de la balle en mètres (agrandie pour être visible de loin). 0.045 = petite, 0.06 = conseillé, 0.09 = énorme
  rayon:0.06,
  // Pesanteur, m/s². 9.81 = réelle ; plus petit = balle qui flotte
  g:9.81,
  // Rebond sur les murs. 0.4 = amorti, 0.68 = conseillé, 0.9 = flipper
  mur:0.68,
  // Frein du sol (f, plus grand = s'arrête plus vite) et rebond vertical (r, 0 à 1) pour chaque matière
  sols:{int:{f:.045,r:.50},ext:{f:.06,r:.45},gazon:{f:.085,r:.30},bois:{f:.06,r:.42},eau:{f:.5,r:0},acier:{f:.06,r:.45},tapis:{f:.08,r:.30},parquet:{f:.045,r:.50},carrel:{f:.045,r:.50},matelas:{f:.10,r:.80},beton:{f:.05,r:.50},gradin:{f:.07,r:.38}}
};

// ---------------------------------------------------------------- PARCOURS
// Un trou suit le tracé d'un circuit de Pharma Kart. c = circuit (A à F) ; de, a = points du tracé (départ, trou).
// Pour déplacer un départ ou un trou, change « de » ou « a » de 10 en 10. par = nombre de coups prévu.
// obstacles : [point du tracé, "robot" ou "chariot", débattement en mètres, vitesse]
export const PARCOURS=[
  {nom:"La faculté", detail:"9 trous, du hall d’honneur à la bibliothèque", couleur:"#3fb98f", lettres:"ABC", decor:"faculte", sol:"sol_lum", clarte:1, trous:[
    {nom:"Le hall d’honneur",       c:"A", de:1185, a:95,   par:3},
    {nom:"L’espace Gromaire",       c:"A", de:128,  a:246,  par:3, obstacles:[[188,"robot",1.7,.9]]},
    {nom:"La descente au jardin",   c:"A", de:262,  a:400,  par:3},
    {nom:"La terrasse",             c:"A", de:512,  a:655,  par:3},
    {nom:"Le restaurant du CROUS",  c:"B", de:505,  a:645,  par:4, obstacles:[[578,"chariot",.7,.8]]},
    {nom:"Les marches de Bussy",    c:"B", de:0,    a:108,  par:3},
    {nom:"Le grand escalier",       c:"C", de:372,  a:200,  par:4},
    {nom:"La bibliothèque",         c:"C", de:765,  a:938,  par:4, obstacles:[[888,"robot",.8,1.1]]},
    {nom:"Le saut du 4e étage",     c:"C", de:950,  a:1330, par:4}]},
  {nom:"Les serres", detail:"4 trous, de la terrasse au bassin", couleur:"#ff7ac0", lettres:"D", decor:"pack_D", sol:"sol_D", clarte:1.1, trous:[
    {nom:"La pergola",              c:"D", de:20,   a:165,  par:3},
    {nom:"L’escalier du jardin",    c:"D", de:440,  a:575,  par:3},
    {nom:"Les cinq serres",         c:"D", de:615,  a:760,  par:4, obstacles:[[690,"robot",.6,1]]},
    {nom:"Le tour du bassin",       c:"D", de:795,  a:965,  par:3}]},
  {nom:"Les amphis", detail:"4 trous entre Moissan et Guignard", couleur:"#ffd34d", lettres:"E", decor:"pack_E", sol:"sol_E", clarte:1.05, trous:[
    {nom:"Le tableau de Moissan",   c:"E", de:1105, a:75,   par:3},
    {nom:"Vers le haut de Guignard",c:"E", de:95,   a:262,  par:4},
    {nom:"Les gradins",             c:"E", de:350,  a:560,  par:4, obstacles:[[415,"chariot",.6,.8]]},
    {nom:"La remontée de Moissan",  c:"E", de:1140, a:985,  par:3}]},
  {nom:"Le parking", detail:"4 trous dans la pénombre du −3", couleur:"#b79bff", lettres:"F", decor:"pack_F", sol:"sol_F", clarte:1.7, trous:[
    {nom:"La rampe des pompiers",   c:"F", de:1660, a:180,  par:3},
    {nom:"La galerie du −2",        c:"F", de:262,  a:400,  par:4},
    {nom:"La plongée au −3",        c:"F", de:402,  a:560,  par:3},
    {nom:"Entre les voitures",      c:"F", de:585,  a:745,  par:4, obstacles:[[690,"robot",.8,1]]}]}
];
export const NUM_PARCOURS=Math.max(0,Math.min(PARCOURS.length-1,parseInt(Q.get("parcours")||"0",10)||0));

// Couleur de chaque joueur (balle, tenue, score)
export const COULEURS=["#ff5f4c","#4a94ff","#ffc93c","#c77dff"];

// ---------------------------------------------------------------- IMAGE
export const REGLAGES={
  // Luminosité générale. 1.7 = nuit sombre, 2.3 = conseillé, 3.6 = salle éclairée ou vidéoprojecteur (aussi ?clarte=3.6)
  exposition:(parseFloat(Q.get("clarte"))||2.3)*PARCOURS[NUM_PARCOURS].clarte,
  // Halos autour des lumières. 0 = aucun, 0.09 = conseillé, 0.2 = très diffus
  halo:0.09,
  // Flaques dehors. 0 = sol humide, 0.5 = conseillé, 1 = presque inondé
  flaques:0.5,
  // Reflets au sol. 0 = mat, 1 = conseillé, 1.6 = miroir
  reflets:1.0,
  // Saturation (1 = neutre, 1.14 = conseillé, 1.4 = très coloré) et contraste (1 = doux, 1.06 = conseillé, 1.25 = dur)
  saturation:1.14, contraste:1.06,
  // Coins sombres (0 à 0.7, 0.28 conseillé) et grain (0 à 0.06, 0.018 conseillé)
  vignettage:0.28, grain:0.018,
  flouVitesse:0, brume:0.0028, couleurBrume:[0.017,0.021,0.034],
  // Buée et gouttes sur l'objectif dans les serres. 0 = aucune, 0.6 = conseillé, 1.5 = dense
  buee:0.6, gouttes:0.5,
  // "auto" s'adapte à la carte graphique ; sinon "basse", "moyenne", "haute" (aussi ?qualite=basse)
  qualite:Q.get("qualite")||"auto",
  imagesParSeconde:60, mobile:{}
};
