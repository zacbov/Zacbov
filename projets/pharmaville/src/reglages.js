// RÉGLAGES — changer une valeur, relancer construire.py (ou modifier directement ce bloc dans index.html), recharger.
const REGLAGES = {
  // ── Règles ──
  // Argent de départ, en euros. 3 = règle d'origine ; 5 = début plus rapide
  argentDepart: 3,
  // Exemplaires de chaque carte en boutique, partagés entre les deux joueurs. 6 = origine ; 3 = plus disputé
  stockCarte: 6,
  // Cartes de la boutique que l'on peut remplacer par tour. 1 = conseillé ; 0 = jamais ; 99 = sans limite (ancienne version)
  remplacementsParTour: 1,
  // Terminer le tour tout seul après un achat. true = rythme rapide ; false = il faut cliquer sur « Finir le tour »
  finAuto: true,
  // ── Rythme ──
  // Vitesse des animations. 1 = normale ; 1.6 = rapide ; 0.8 = démonstration en classe (aussi réglable en jeu)
  vitesse: 1,
  // Temps de réflexion de l'IA, en secondes. 0.4 = nerveux ; 0.9 = conseillé ; 2 = lent
  reflexionIA: 0.9,
  // Tours pour faire un jour complet (matin → nuit → matin). 14 = conseillé ; 6 = très rapide ; 1000 = lumière fixe
  toursParJour: 14,
  // Saison : "hasard", "printemps", "ete", "automne", "hiver"
  saison: "hasard",
  // ── Image ──
  // "auto" s'adapte à la machine ; sinon "basse", "moyenne", "haute" (aussi par l'adresse : ?qualite=basse)
  qualite: new URLSearchParams(location.search).get("qualite") || "auto",
  // Images par seconde visées par la qualité automatique. 60 = ordinateur ; 40 = vieux téléphones
  imagesParSeconde: 55,
  // Clarté générale. 0.8 = sombre ; 1 = conseillé ; 1.3 = vidéoprojecteur faible
  exposition: 1,
  // Halos des lumières. 0 = aucun ; 0.08 = conseillé ; 0.2 = très diffus
  halo: 0.08,
  // Flou de maquette devant et derrière. 0 = net partout ; 1 = conseillé ; 2 = très marqué
  flou: 1,
  // Contraste (1.2 conseillé) et saturation (1.25 conseillée)
  contraste: 1.2,
  saturation: 1.25,
  // Coins sombres. 0 = aucun ; 0.3 = conseillé
  vignettage: 0.3,
  // Secousses et mouvements de caméra. 0 = caméra fixe (mal de mer) ; 1 = normal
  secousses: 1,
  // ── Son, de 0 à 1 ──
  musique: 0.35,
  effets: 0.8,
};
