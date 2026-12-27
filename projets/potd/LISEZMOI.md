# Pharma of the Dead

Ouvrir `pharma_of_the_dead.html` dans Chrome, Edge ou Firefox, sur un ordinateur avec souris. Aucune connexion n'est nécessaire.

## Commandes
ZQSD ou flèches : marcher · Maj : courir · C : s'accroupir · Espace : sauter · Clic : tirer · Clic droit : viser · R : recharger · F : pilon, ou hache · G : éther · B : acétone (feu) · N : réveil (leurre) · A : adrénaline · H : se soigner · **E : ouvrir ou fermer une porte** ; maintenu : fouiller, prendre, rallumer · T : torche · 1 à 6 : armes · Tab : plan (molette : changer d'étage) · J : carnet · Échap : pause · I : images par seconde

## Visiter avec la clef
Bouton « Visiter la faculté avec la clef » à l'accueil, ou « Visiter avec la clef » dans l'officine. Ni infectés ni chronomètre, tout est allumé.

- **E** ouvre n'importe quelle porte ; **O** les ouvre ou les referme toutes.
- **N** note un défaut : le jeu garde le texte, l'image, l'étage, la pièce, la position sur le plan, la direction du regard et le numéro de la porte la plus proche. Entrée enregistre, Échap annule.
- **V** traverse les murs (Espace monte, C descend). **Maj** va vite.
- **Échap** : cliquer sur le plan pour y aller, relire ou effacer les remarques, les copier d'un clic.

Dans ce fichier, les remarques restent dans le navigateur. Dans la page en ligne, elles sont enregistrées avec leur image.
Restent fermés même avec la clef : locaux techniques, logements, animalerie, réserves de produits, et quelques passages mal définis sur le plan.

## Fouiller
Meubles (armoires, casiers, réfrigérateurs, bureaux, étagères, cartons, chariots, paillasses, hottes, distributeurs, vitrines, poubelles) et sacs, trousses, caisses, boîtes de munitions. Coffres rouges : longs et bruyants à forcer, avec une arme dedans. Pièces fermées à clef : un passe en ouvre une, et casse ; elles sont mieux garnies. Une arme trouvée est gardée si l'on ressort vivant.

## Se mettre à l'abri
Fermer toutes les portes de la pièce. « À l'abri » s'affiche en haut à droite quand plus rien ne peut entrer sans casser une porte : la vie remonte alors jusqu'à 60. Un infecté qui t'a vu vient cogner. Sans bruit, il se lasse au bout de quelques secondes ; sinon la porte finit par céder.

## Modifier le jeu
- `jeu/reglages.js` : durée, difficulté, solidité des portes, couleur de la nuit et des lampes, pluie, reflets, saturation, brume, son, qualité. Chaque réglage indique ses valeurs conseillées.
- `jeu/textes.js` : histoire (`SCENARIO`), radio, composants, textes des 35 lieux, butin (`BUTIN`) et contenu de chaque meuble (`CONTENANTS`).
- `jeu/objets.js` : armes (`ARMES` : dégâts, cadence, réserve, prix, bruit).
- `jeu/visite.js` : visite avec la clef et remarques.
- `jeu/donnees/*.jpg` : tableaux. Remplacer l'image en gardant le même nom.
- Puis, dans `jeu` : `python3 construire.py`. Le fichier à jouer est recréé à côté du dossier `jeu`.

- `atelier/monde/corrige.py` : liste des murs, fenêtres et portes du plan retirés ou remplacés, avec leurs coordonnées. `atelier/monde/photos.py` : un lieu par fonction, d'après les photos.

On peut aussi modifier directement `pharma_of_the_dead.html` : chercher `const REGLAGES` ou `const SCENARIO`.

`atelier/` garde les scripts qui ont préparé le bâtiment (`atelier/monde`), les silhouettes et les essais. Leurs chemins sont à adapter ; ils ne servent pas à jouer.

## Diffusion
Le jeu contient la disposition réelle de la faculté et des tableaux protégés. Lire `SOURCES.md` avant de le partager au-delà des personnes de confiance.
