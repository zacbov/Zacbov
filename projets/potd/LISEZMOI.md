# Pharma of the Dead

Ouvrir `pharma_of_the_dead.html` dans Chrome, Edge ou Firefox, sur un ordinateur avec souris. Aucune connexion n'est nécessaire.

## Commandes
ZQSD ou flèches : marcher · Maj : courir · C : s'accroupir · Espace : sauter · Clic : tirer · Clic droit : viser · R : recharger · F : pilon · G : éther · H : se soigner · **E : ouvrir ou fermer une porte** ; maintenu : fouiller, prendre, rallumer · T : torche · 1 2 3 : armes · Tab : plan (molette : changer d'étage) · J : carnet · Échap : pause · I : images par seconde

## Se mettre à l'abri
Fermer toutes les portes de la pièce. « À l'abri » s'affiche en haut à droite quand plus rien ne peut entrer sans casser une porte : la vie remonte alors jusqu'à 60. Un infecté qui t'a vu vient cogner. Sans bruit, il se lasse au bout de quelques secondes ; sinon la porte finit par céder.

## Modifier le jeu
- `jeu/reglages.js` : durée, difficulté, solidité des portes, couleur de la nuit et des lampes, pluie, reflets, saturation, brume, son, qualité. Chaque réglage indique ses valeurs conseillées.
- `jeu/textes.js` : histoire (`SCENARIO`), radio, composants, textes des 35 lieux.
- `jeu/donnees/*.jpg` : tableaux. Remplacer l'image en gardant le même nom.
- Puis, dans `jeu` : `python3 construire.py`. Le fichier à jouer est recréé à côté du dossier `jeu`.

- `atelier/monde/corrige.py` : liste des murs, fenêtres et portes du plan retirés ou remplacés, avec leurs coordonnées. `atelier/monde/photos.py` : un lieu par fonction, d'après les photos.

On peut aussi modifier directement `pharma_of_the_dead.html` : chercher `const REGLAGES` ou `const SCENARIO`.

`atelier/` garde les scripts qui ont préparé le bâtiment (`atelier/monde`), les silhouettes et les essais. Leurs chemins sont à adapter ; ils ne servent pas à jouer.

## Diffusion
Le jeu contient la disposition réelle de la faculté et des tableaux protégés. Lire `SOURCES.md` avant de le partager au-delà des personnes de confiance.
