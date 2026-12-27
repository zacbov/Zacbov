// =====================================================================
//  RÉGLAGES FACILES À MODIFIER
//  Changer une valeur, enregistrer, recharger la page.
// =====================================================================
const REGLAGES={
  // ---------- Partie ----------
  // Durée d'une sortie avant l'aube, en minutes. 10 = nerveux, 18 = conseillé, 40 = visite tranquille
  dureeSortie: 18,
  // Nombre maximal d'infectés présents en même temps. 0 = visite sans danger, 10 = calme, 18 = conseillé, 28 = très dur (et plus lourd pour la carte graphique)
  infectesMax: 18,
  // Difficulté générale : multiplie les dégâts reçus. 0.6 = facile, 1 = normal, 1.5 = difficile
  difficulte: 1.0,
  // Indulgence des premières sorties : dégâts reçus à la 1re, puis à la 2e sortie ; ensuite 1. [1,1] = aucune indulgence, [0.6,0.8] = conseillé
  premieresSorties: [0.6,0.8],
  // Durée pendant laquelle il faut tenir à la sortie après l'appel, en secondes. 20 = court, 35 = conseillé, 60 = long
  dureeAppel: 35,
  // ---------- Objets à trouver (le détail de chaque meuble est dans CONTENANTS, plus bas) ----------
  // Multiplie toutes les munitions trouvées. 0.6 = pénurie, 1 = conseillé, 2 = abondance
  munitionsTrouvees: 1.0,
  // Multiplie les chances de tomber sur un meuble vide. 0 = jamais vide, 1 = conseillé, 1.8 = pillé avant toi
  meublesVides: 1.0,
  // Coffres rouges (une arme garantie dedans) répartis dans la faculté à chaque sortie. 0 à 15, 6 = conseillé
  coffres: 6,
  // Adrénaline : durée de l'effet, en secondes. 8 = bref, 14 = conseillé, 30 = très long
  dureeAdrenaline: 14,
  // Réveil lancé : durée de la sonnerie (secondes) et distance à laquelle il attire (mètres). 9 et 24 = conseillé
  dureeReveil: 9,
  porteeReveil: 24,
  // Mallettes cachées dans les pièces fermées à clef. 0 à 60, 24 = conseillé
  mallettes: 24,

  // ---------- Visite avec la clef ----------
  // Lumière du dehors pendant la visite. 1 = nuit de jeu, 3.2 = conseillé (on voit bien les murs), 6 = presque le jour
  visiteClarte: 3.2,
  // Vitesses de marche et de course en visite, en mètres par seconde. [3.6, 9] = conseillé
  visiteVitesse: [3.6,9],
  // Les noms et textes des lieux sont dans LIEUX, ceux de l'histoire dans SCENARIO.

  // ---------- Commandes ----------
  // Sensibilité de la souris. 0.5 = lente, 1 = normale, 2 = rapide (aussi réglable dans le menu)
  souris: 1.0,
  // Champ de vision, en degrés. 65 = serré, 74 = conseillé, 95 = très large
  champ: 74,
  // Balancement de la caméra en marchant. 0 = aucun (conseillé si l'on a le mal de mer), 1 = normal
  balancement: 1.0,

  // ---------- Portes ----------
  // Solidité d'une porte fermée que l'on martèle, en secondes de coups pour un seul infecté. 0 = incassable (tranquillité totale), 80 = conseillé, 25 = fragile
  resistancePortes: 80,
  // Temps au bout duquel les infectés se lassent d'une porte fermée s'ils n'entendent plus rien, en secondes. 6 = vite, 12 = conseillé, 40 = tenaces
  patiencePortes: 12,

  // ---------- Lumière ----------
  // Couleur de la nuit (rouge, vert, bleu). [.045,.085,.175] = bleu de pluie, conseillé ; [.10,.10,.10] = nuit grise ; [.10,.05,.16] = violette
  nuit: [.045,.085,.175],
  // Clarté de cette nuit au départ de la sortie, puis juste avant l'aube. [1, 0.7] = conseillé ; [2, 2] = pleine lune ; [0.4, 0.3] = presque noir
  clarteNuit: [1.0, 0.70],
  // Couleur des lampes, lieu par lieu (rouge, vert, bleu ; 1 = normal). Mettre [1,1,1] partout = éclairage neutre
  lampes: {
    "honneur|gromaire|actes|arcades":[1.18,.86,.52],            // or chaud des lustres
    "biblio|boudier|parmentier":[1.12,.90,.50],                 // bois et abat-jour
    "moissan|guignard|bussy|bourquelot":[1.20,.74,.46],         // orange des amphis
    "resto|restosud|etudiants":[1.10,.92,.62],
    "galerie|musee|fialon":[1.15,.80,.50],
    "quinine|bolet|acip":[.72,1.05,.82],                        // vert de pharmacie
    "labos|labo|tp42|tp43|galamphis|cart|ctac":[.66,.98,1.12],  // blanc bleuté des paillasses
    "parking":[1.20,.52,.34],                                   // rouge de sécurité
    "combles|parasito":[1.05,.62,.86],
    reste:[[1.06,.92,.66],[.78,1.0,.88],[1.12,.82,.54]] },      // couloirs : ces teintes reviennent tour à tour
  // Lumière qui reste dans les lieux sans courant. 0 = lampes toutes mortes, 0.14 = conseillé, 0.5 = éclairage de secours
  lumierePanne: 0.14,
  // Puissance de la lampe torche. 0.5 = faible, 1 = conseillé, 2 = phare
  torche: 1.0,
  // Luminosité générale de l'image. 1.2 = sombre, 1.9 = conseillé, 2.8 = clair (utile sur un vidéoprojecteur) ; aussi réglable dans le menu Pause
  exposition: 1.9,

  // ---------- Couleurs ----------
  // Saturation des couleurs. 0.62 = fade, 1 = naturelles, 1.12 = conseillé (nuit colorée), 1.35 = très coloré
  saturation: 1.12,
  // Voile gris sur les noirs, comme une pellicule passée. 0 = noirs profonds (conseillé), 0.09 = très délavé
  delavage: 0.0,
  // Contraste. 0.9 = plat, 1.10 = conseillé, 1.25 = dur
  contraste: 1.10,
  // Grain de pellicule. 0 = aucun, 0.030 = conseillé, 0.09 = très visible
  grain: 0.030,
  // Assombrissement des coins. 0 = aucun, 0.42 = conseillé, 0.8 = très marqué
  vignettage: 0.42,
  // Halos autour des lumières. 0 = aucun, 0.10 = conseillé, 0.2 = très diffus
  halo: 0.10,
  // Saleté : peinture écaillée, coulures, poussière, rouille. 0 = faculté propre, 0.35 = conseillé, 0.8 = à l'abandon
  salete: 0.35,
  // Pluie : nombre de gouttes autour de soi. 0 = temps sec, 2600 = conseillé, 6000 = déluge (plus lourd)
  pluie: 2600,
  // Reflets sur les sols. 0 = mat, 1 = conseillé (sols mouillés), 1.6 = miroir
  reflets: 1.0,
  // Lumières jaunies et ombres verdies, comme une vieille pellicule. 0 = aucune (conseillé), 1 = marqué
  jauni: 0.0,
  // Flaques dehors. 0 = sol à peine humide, 0.60 = conseillé, 1 = presque inondé
  flaques: 0.60,
  // Brume de l'air. 0.004 = air pur, 0.012 = conseillé, 0.04 = brouillard épais
  brume: 0.012,
  // Clarté de cette brume. 0 = noire, 0.5 = conseillé, 1 = laiteuse
  voile: 0.5,
  // Éclairs d'orage une fois la nuit tombée : temps moyen entre deux, en secondes. 0 = jamais, 40 = conseillé
  orage: 40,
  // Volume du son entre 0 et 1
  volume: 0.8,

  // ---------- Image ----------
  // Qualité : "auto" s'adapte à la carte graphique ; sinon "haute", "moyenne" ou "basse" (aussi par l'adresse : ?qualite=haute)
  qualite: "auto",
  // Images par seconde visées par la qualité automatique
  imagesParSeconde: 60
};
