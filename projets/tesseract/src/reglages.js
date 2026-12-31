// RÉGLAGES — changer une valeur, reconstruire, recharger. Chaque ligne : rôle, valeurs conseillées, effet.
const REGLAGES = {
  // Pas de calcul du jeu, en secondes. 1/60 = conseillé ; 1/120 = collisions plus fines mais deux fois plus de calcul
  pas: 1 / 60,
  // Pas rattrapés au plus par image. 5 = conseillé ; au-delà, le jeu ralentit au lieu de se figer
  pasMax: 5,
  // "auto" s'adapte à la machine ; sinon "basse", "moyenne", "haute" (aussi par l'adresse : ?qualite=basse)
  qualite: new URLSearchParams(location.search).get("qualite") || "auto",
  // Images par seconde visées par la qualité automatique. 60 = ordinateur, 50 = téléphone
  imagesParSeconde: 60,
  // Clarté générale. 1.2 = sombre, 1.9 = conseillé, 2.8 = vidéoprojecteur
  exposition: 1.75,
  // Halos autour des lumières. 0 = aucun, 0.10 = conseillé, 0.2 = très diffus
  halo: 0.18,
  // Contraste (0.9 plat, 1.08 conseillé, 1.25 dur) et saturation (0.6 fade, 1.12 conseillé, 1.4 criard)
  contraste: 1.12,
  saturation: 1.12,
  // Coins sombres (0 à 0.8, 0.35 conseillé) et grain de pellicule (0 à 0.06, 0.022 conseillé)
  vignettage: 0.58,
  grain: 0.022,
  // Champ de vision en degrés. 55 = serré, 66 = conseillé en vue arrière, 74 = première personne
  champ: 66,
  // Sensibilité de la souris. 0.5 = lente, 1 = normale, 2 = rapide
  souris: 1,
  // Secousses de caméra. 0 = aucune (mal de mer), 1 = normal
  secousses: 1,
  // Volume, de 0 à 1
  volume: 0.7,
  // Vitesse de marche (m/s). 3 = lent, 4 = conseillé, 6 = vif
  vitesse: 6,
  // Salles par côté du complexe. 3 = court, 5 = conseillé, 8 = long
  grille: 5,
  // Durée d'ouverture d'une trappe (valve puis glissement), en secondes. 0.8 = vif, 1.8 = conseillé, 3 = pesant
  ouverture: 1.8,
  // Hauteur des yeux (m). Trappes des murs : de 6 à 9 m, centre à 7.5. 1.7 = taille humaine, 6.5 = conseillé (trappe un peu au-dessus), 7.5 = face au centre
  yeux: 6.5,
  // Attentes possibles avec R. 0 = interdit, 3 = conseillé, 20 = libre
  attentes: 3,
  // Durée d'une montée à l'échelle (s). 1 = vive, 2.2 = conseillé, 4 = lente
  montee: 2.8,
  // Épaisseur entre deux salles = longueur du sas (m). 1 = mince, 3 = cubique (conseillé), 6 = long couloir
  paroi: 3,
  // Part de salles étranges (gravité, miroir). 0 = aucune, 0.16 = rare (conseillé), 0.5 = fréquent
  anomalies: 0.16,
  // Gaz : durée du vertige (s), puis instant où le nuage apparaît. Garder gazNuage un peu avant gazDuree
  gazDuree: 4.5,
  gazNuage: 3.8,
  // Passages avant que la loi change. 2 = dur, 4 = conseillé, 8 = facile à observer
  mutation: 4,
  // Part de salles avec un cadavre et un indice. 0 = aucune, 0.25 = conseillé, 1 = partout
  cadavres: 0.25,
  // Bottes pour tester les salles. 0 = expert, 5 = conseillé, 20 = détente
  bottes: 5,
};
