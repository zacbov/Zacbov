# URANUS-V — version fluidité

Fichier : URANUS-V_fluidite.html (autonome, à déployer tel quel)

## Changements
1. Bassin de 6 lumières fixes (plus de recompilation de shaders en changeant de salle).
2. Résolution dynamique (fenêtre 45 images, baisse rapide, remontée lente, plancher 0,6).
3. HUD réécrit seulement si son texte change.
4. Fusion du décor statique par matériau et par case de 16 m ; fusion locale des pièces rigides du joueur ; caissons de conteneurs fusionnés (portes séparées).

## Paramètres d'URL
- ?nomerge=1 : désactive la fusion (pour comparer)
- ?dbg=1 : expose window.__prot (objets protégés)

## Non vérifié (à tester en jeu)
- Troisième personne (V) : le navigateur de test plante, même avec l'original.
- Fluidité réelle sur ton matériel, ennemis, portes.

## Non fusionné
- ~485 maillages « fabrique » (un matériau par accessoire).
- Maillages à grime (couleurs de sommet).

## outils-mesure/
Scripts Playwright (Python) utilisés pour compter les appels de dessin. Nécessitent three@0.128 en local (voir m.py).

## Sortie dans le désert (monde ouvert)
- Porte concernée : le sas d'évacuation (celui qui terminait la démo, à l'ouest de la salle des quartiers). Interagir (E) : la trappe s'enfonce dans le sol et un passage de 3 m s'ouvre dans le mur.
- Dehors : désert de dunes (module `DESERT`, voir desert/desert-optimisations.md), plateau plat autour du bâtiment, rochers (les gros bloquent le joueur), herbe sèche, ciel, soleil, brouillard de sable.
- Le joueur suit la hauteur du terrain ; caméra (dessus et 3e personne) et visée suivent. On peut rentrer par le même passage.
- Le bâtiment est visible de loin grâce à une coque simplifiée (les murs fusionnés en 1 objet), affichée seulement quand on est dehors.
- Le désert est caché et ne coûte rien tant que la trappe est fermée ; les shaders sont précompilés au chargement.
- Zone libre : tout l'ouest (x < -47,8). Il n'y a pas de fin de partie sur cette porte ; la fin « radio » dans la serre reste inchangée.

## Pièces de ferraille dans le sable
- 49 pièces (engrenages, écrous, plaques, tuyaux) : 14 devant la porte, le reste dans les dunes, dont 4 petits tas.
- Maintenir E à moins de 1,7 m : +1 Ferraille dans l'inventaire (compteur « FERRAILLE » du HUD). Le sac plein est géré.
- Rendu : 4 objets instanciés (4 appels de dessin au total), la pièce ramassée disparaît.

## Mini-bunkers dans le désert
- 20 abris en béton à demi enterrés (3 variantes), tous à l'ouest ; 14 sont à moins de 900 m de la sortie, 6 sont des repères lointains. Le sol des dunes est aplani sous chaque abri.
- Entrée ouverte, murs qui bloquent le joueur, toit qui s'efface quand on entre. Dans les 14 abris proches : une caisse à fouiller (munitions ou ferraille).
- Coût : 6 objets instanciés (3 variantes × murs et toit).

## Paliers de qualité (méthode Saltline)
- Palier choisi au démarrage : téléphone/tablette → low ; GPU intégré, mobile ou rendu logiciel → medium ; sinon high.
- low : échelle 0,7, pas d'anti-crénelage, pixel ratio 1, ombre de lampe 512, bassin de 4 lumières. medium : 0,85 / ombre 1024 / 6 lumières / ratio 1,5. high : 1,0 / ratio 2.
- Résolution dynamique : fenêtre de 45 images ; baisse au-dessus de 21,5 ms ; remontée sous 17,4 ms après un délai qui double ; deux passages au plancher (0,6) à plus de 26 ms → palier inférieur ; en dernier recours, plus d'ombre de lampe.
- Paramètres d'URL : `?q=low|medium|high` force le palier, `?noadapt=1` fige l'échelle, `?perf=1` affiche images/s, ms par image, temps GPU réel (si le navigateur le permet), appels de dessin, triangles, palier, échelle.

## Ruines de l'âge moderne (désert)
- 4 quartiers abandonnés à l'ouest (environ 240 m, 400 m, 1,1 km et 1,7 km de la sortie). Le sol est aplani dessous. Chaque quartier est une rue avec, de chaque côté, un immeuble, un appartement ou un terrain vague.
- Immeubles (14) : barres et tours en béton armé effondrées en partie, dalles arrachées ou affaissées, façades peintes aux couleurs passées avec fenêtres, balcons, cages d'escalier, fers à béton qui dépassent, sable accumulé contre les pignons. Générés par graine, tous différents. Solides (on ne peut pas y entrer).
- Appartements visitables (15) : une pièce éventrée avec lit, armoire, table, chaise, téléviseur, tapis, papier peint ; le toit s'efface quand on entre ; une caisse à fouiller (munitions ou ferraille) ; les murs bloquent le joueur.
- Épaves (36) : berlines, camionnettes, bus, teintes variées, rouillées, à demi enfoncées dans le sable.
- Mobilier urbain (77) : lampadaires tordus, panneaux, barrières en béton, panneaux publicitaires, pylônes électriques de 26 m.
- Gravats : blocs de béton répartis autour des immeubles.
- Coût : 14 maillages d'immeubles + environ 12 objets instanciés ; 3 programmes de shader en plus.

## Chargement par étapes (écran titre)
- L'écran titre s'affiche d'abord : le script du jeu ne démarre qu'après la première image (`<script type="text/plain" id="game-src">` exécuté après le premier affichage).
- Pendant que tu lis le texte : barre de progression + étape en cours (monde, sons, textures, désert, shaders, dernier rendu). Poids : monde 30 %, sons 15 %, textures 10 %, désert 35 % (construit par morceaux, sans geler la page), shaders 5 %, rendu de préchauffage 5 %.
- Premier clic : la musique démarre aussitôt, même si le chargement n'est pas fini (la musique est décodée en premier ; si elle ne l'est pas encore, elle démarre dès qu'elle l'est).
- Second clic : la descente démarre quand tout est prêt ; un second clic trop tôt est mémorisé (« DESCENTE DÈS QUE C'EST PRÊT ») et lance la partie automatiquement.
- Pas de rendu 3D pendant le chargement (l'écran titre est opaque), donc tout le processeur sert au chargement.
- Dernier rendu de préchauffage : géométries et textures du désert envoyées au GPU avant la sortie, pour éviter l'à-coup à l'ouverture de la porte.
- Pour tester : `window.__boot` (p, done, label) ; `?perf=1` pour les temps par image.

## Univers (clin d'œil à Moebius, sans le trait de bande dessinée)
- Planète géante à anneau dans le ciel, teintes pastel ; 7 planeurs qui tournent très haut (style Arzach).
- 7 arches de pierre géantes érodées, 52 aiguilles en grappes (strates pastel) : repères visibles de très loin.
- 7 petites oasis d'arbres-parasols (91 arbres) : troncs fins, dômes turquoise, bords roses.

Note : les scripts de `outils-mesure/` datent d'avant le chargement différé ; pour les réutiliser, attendre `window.__boot.done` avant de lire la scène.

## Chiens (Hound) et drones (Gull) de Saltline, dans le désert
- 9 chiens et 7 drones répartis dans les quartiers en ruines et près de trois abris. Inactifs tant que la trappe est fermée ; figés au-delà de 130 m ; masqués au-delà de 260 m.
- Paramètres repris du code de Saltline. Drone : 45 PV, rafale de 3 tirs de 7 dégâts (écart 0,12 s, vitesse 70 m/s, annonce 0,55 s), pause de 1,9 à 3,3 s, orbite à 12–25 m du joueur à 4–8 m de haut, portée de tir 42 m, vitesse 3 (patrouille) à 8, explose en tombant (30 dégâts dans 3 m). Chien : 140 PV, rafale de 4 tirs de 5 dégâts (écart 0,11 s, annonce 0,5 s), pause de 1,8 à 3 s, tient 8 à 18 m, vitesses 1,5 / 2 / 4,5, charge au corps-à-corps à moins de 3 m (15 dégâts, élan 0,28 s, bond 0,36 s à 9,5 m/s, repos 3,5 s), fumée sous 40 % de PV.
- Comportement : patrouille autour d'un point d'attache → enquête (bruit de pas, tir du joueur, alerte d'un congénère) → engagement → recherche du dernier point connu → patrouille. Au plus 2 attaquants à la fois. Le chien choisit une position de tir et se repositionne après chaque rafale. Perception avec ligne de vue (les dunes et les immeubles masquent), accroupi = moins visible.
- Le chien marche au trot (pattes à deux segments, paires diagonales en opposition) et suit le relief ; le drone penche selon sa vitesse, rotors animés.
- Effet usé : peinture écaillée laissant voir la rouille, coulures, éraflures de métal nu, sable accumulé sur les surfaces du dessus (motif collé à l'objet).
- Tirs du joueur : le chien tombe en 5 coups, le drone en 2.
- Fumée : le chien fume sous 40 % de points de vie, le drone sous 50 % ; les épaves fument environ 10 s. 40 volutes douces réutilisées (un seul matériau, tournées vers la caméra).

## Pistes de rendu à explorer ensuite
Lumière précalculée dans les sommets, matériaux PBR procéduraux, reflets par pixel sur sols mouillés, lissage temporel, maillages fusionnés par zone avec listes de visibilité précalculées. Voir la réponse dans la conversation pour l'ordre proposé.

## Zones, visibilité précalculée et reflets par zone
- Les 20 zones sont les salles et couloirs marchables du jeu. Au chargement, le jeu calcule pour chaque paire de zones si elles peuvent se voir (9 points d'échantillonnage par zone, rayons contre les 70 murs ; les passages et portes comptent comme ouverts, les zones voisines sont toujours incluses). Résultat : une liste de zones visibles pour chaque zone.
- Le décor fusionné est regroupé par zone (et non plus par case de 16 m). Murs, sols et accessoires non fusionnés sont rattachés aux zones qu'ils touchent. Seules les zones visibles depuis la zone du joueur sont dessinées ; le masquage par distance reste en plus. Le jeu ne rend jamais visible un objet qu'il a lui-même masqué.
- Mesure (rendu logiciel, caméra au centre de chaque salle) : appels de dessin en moyenne 188 → 147, jusqu'à −63 % dans certaines salles, 0 % dans les grandes salles qui voient beaucoup de zones. Comparaisons d'images avec/sans tri : 0,4 à 3 % de pixels différents (les carrés flottants de la grande salle sont animés).
- Reflets par zone : au chargement, une petite caméra cubique (96 px) photographie chaque salle (lumières du bassin placées comme si le joueur y était), plus une photo du désert. Les métaux reflètent la salle où l'on se trouve ; la carte change quand on change de zone ; dehors, c'est la carte du désert. Budget de 7 s : les salles non photographiées prennent les reflets de la plus proche.
- Paramètres d'URL : `?nozone=1` désactive le tri par zone ; `?noenv=1` désactive les reflets ; `?envzones=N` limite le nombre de salles photographiées.

## Lumière précalculée dans les sommets (version « lumière »)
Fichier : URANUS-V_lumiere.html (= version fluidité + ce qui suit).
- Au chargement (≈ 0,5 à 1 s), les 20 lampes fixes sont intégrées dans un attribut de sommet `aBake` du décor fusionné (227 maillages). Éclairage de Lambert, même formule d'atténuation que three r128 : le résultat sous une lampe est identique au temps réel (écart moyen mesuré 0,3 à 1,4 sur 255).
- Les murs masquent la lumière (70 boîtes, test de segment par sommet). Le bassin de 6 lumières, lui, traverse les murs : le précalcul supprime ces fuites.
- Les grands triangles sont découpés (arête max 4 / 3 / 2,5 m selon le palier low / medium / high) pour que l'éclairage par sommet ait de la résolution. Sommets : 93 000 → 270 000 (low), 330 000 (medium), ~600 000 (high).
- Dans le shader des surfaces précalculées, le diffuse des lumières du bassin qui sont déjà précalculées est coupé (masque par emplacement, mis à jour chaque image) ; le spéculaire reste en temps réel. Les lumières animées (néon qui grésille, lampes de porte, lampe d'alarme, lueur) et celles rattachées à des objets mobiles ne sont pas précalculées : elles continuent d'éclairer ces surfaces via le bassin.
- L'intensité précalculée suit le facteur d'éclairage dehors (`LF`) via un uniform.
- Les objets non fusionnés (accessoires « fabrique », portes, ennemis, joueur) restent éclairés par le bassin : le bassin n'a donc pas été réduit.
- Paramètres d'URL : `?nobake=1` désactive le précalcul ; `?bakeedge=N` règle la finesse ; `window.__bake` donne les statistiques.

Limites : nombre de triangles × 3 à 6 (à surveiller sur GPU faibles : essayer `?bakeedge=4` ou `?nobake=1` pour comparer avec `?perf=1`) ; fluidité réelle non mesurée (test en rendu logiciel seulement) ; lumières mobiles non précalculées ; pas d'occlusion ambiante ni de rebonds.
