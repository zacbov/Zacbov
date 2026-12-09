# Clairière — espace de relaxation VR (Quest) + AR téléphone

Une forêt vivante autour de toi : un **décor vidéo 360° en boucle**, les chants
d'oiseaux réels de Xeno-canto (avec fiche : photo, sonogramme, lieu d'enregistrement),
un papillon et une libellule en vol, une plante en gaussian splat, des sons de forêt.
Aucun déplacement requis.

## Ce qui a changé : plus de HDRI, une seule vidéo
Les cinq décors EXR statiques, le menu de choix, la touche `N` / la gâchette qui
changeaient de décor et le fondu croisé entre HDRI sont **retirés**. Le décor est
maintenant **un seul fichier vidéo équirectangulaire**, rendu comme dans Respire :

- **Dans le casque : couche média WebXR** (`USE_XR_MEDIA_LAYER = true`). La vidéo est
  confiée au compositeur du Quest au lieu d'être recopiée à chaque image dans une
  texture WebGL (c'est ce qui évite les artefacts/scintillements en haute résolution).
- **Repli automatique sur une sphère WebGL** : aperçu sur PC, AR téléphone, navigateur
  sans couches WebXR, ou `VIDEO_LETTERBOX` > 0.
- Réglages en haut du bloc « DÉCOR VIDÉO » de `index.html`, **repris tels quels de ta
  version de Respire** : `VIDEO_YAW_DEG` (orientation), `VIDEO_BRIGHTNESS`,
  `VIDEO_LETTERBOX`, `VIDEO_STEREO`. Orientation ou luminosité à ajuster : c'est là.

### Où mettre la vidéo
Un dossier **`asset/`** (ou `assets/`, `assets/video/`, `video/`) à côté de
`index.html`, avec l'un de ces noms :

| Nom de fichier | Remarque |
|---|---|
| `clairiere.webm` / `clairière.webm` | recommandé |
| `foret.webm` | aussi accepté |

`.mp4` accepté aussi, majuscule initiale tolérée (`Clairiere.webm`), accents
tolérés (forme macOS ou Windows). **Pour un autre nom, ajoute-le dans `names`** (liste
`DECORS`) — mais garde la liste courte : chaque combinaison dossier × nom × orthographe ×
extension est testée par une requête, toutes lancées en parallèle (64 aujourd'hui).
Un fichier absent ou illisible affiche un avertissement orange sur l'écran d'accueil
et la scène reste sur un fond sombre.

### Format, codec, résolution
- 3840×2160 (4K) fonctionne dans le casque. Au-delà (8K), ce qui compte est le
  décodeur matériel du Quest et le codec, **pas le poids du fichier** (un fichier de
  30 Mo peut être illisible, un de 300 Mo parfaitement lu). La couche média est
  précisément ce qui évite les scintillements en 8K en mode sphère (voir le README de
  Respire). Si une vidéo ne se lit pas, essaie un autre codec (VP9, H.264, H.265) ou une
  résolution plus basse (5760×2880).
- Vidéo 16:9 (1920×1080, 3840×2160) : étirée sur toute la sphère, ce qui est correct si
  elle a été exportée ainsi depuis du 360° (cas le plus courant). Si elle contient du
  2:1 avec des bandes noires, règle `VIDEO_LETTERBOX`.
- La vidéo se charge dès l'ouverture de la page (muette, donc lecture automatique
  autorisée) ; la barre de chargement suit le téléchargement. Appuyer sur « Entrer »
  avant la fin n'est pas bloquant : le décor apparaît en fondu dès qu'il est prêt.

### Éclairage des modèles 3D (sans HDRI)
Les HDRI servaient aussi d'éclairage ambiant aux modèles 3D. À la place :
une lumière hémisphérique (un peu plus forte qu'avant) **teintée par la vidéo** :
la zone devant toi est échantillonnée dans une miniature de 16×8 px, une première fois
avant l'entrée en VR puis toutes les 15 s (jamais plus souvent, pour ne pas provoquer
d'à-coup dans le casque). `AMBIENT_FROM_VIDEO = false` désactive ; si la lecture de
l'image est impossible (couche média), les couleurs par défaut restent.

## Ce qui n'a pas changé
Oiseaux (36 espèces, Xeno-canto, un nouvel oiseau toutes les 20 s, ordre aléatoire,
fiche avec photo Wikipedia + sonogramme), papillon et libellule `.glb` (battement
d'ailes par calcul des sommets, trajectoire de vol), gaussian splat (fraxinelle),
pollen, rayons de lumière, ombres de contact, sons de forêt avec fondus, mode AR
téléphone, qualité réduite sur mobile, service worker.

Les rayons de lumière (`godRaysGroup`) sont orientés vers un « soleil » fixe : ils ne
suivent pas la lumière de la vidéo. Si ça jure avec ton décor, mets `rayCount` à 0 dans l'objet `QUALITY` (en haut de `index.html`).

## Fichiers inutiles maintenant
`assets/env/*.exr` et `assets/env/thumbs/` ne sont plus utilisés : tu peux les
supprimer du dépôt (ce sont les plus gros fichiers du projet).

## Service worker
Pages en « réseau d'abord » (une mise à jour arrive tout de suite, au lieu de
l'ancienne version restée en cache), Three.js en « cache d'abord ». Les médias
(vidéo, `.mp3`) ne passent pas par le service worker : il gère mal les requêtes
Range, et le cache HTTP du navigateur s'en occupe très bien. Cache : `clairiere-v16`.

## Ce qui n'a pas pu être testé (à valider sur le casque)
Pas de casque ici : la logique est vérifiée par analyse statique (aucun identifiant
non défini, aucune erreur d'ordre d'initialisation, ids HTML présents) et par
simulation pour la recherche du fichier. À vérifier : que la vidéo s'affiche et
tourne en boucle, son orientation, la lisibilité des fiches d'oiseaux sur le nouveau
fond, et l'éclairage des modèles 3D.

## Oiseaux modélisés sur la branche (novembre 2026)

Chaque espèce appelée via Xeno-canto a maintenant son oiseau 3D : il arrive en vol, se
pose sur la branche, vit (regarde, se lisse, sautille), ouvre le bec en rythme avec
l'enregistrement, puis s'envole avant le suivant.

- `assets/oiseaux/oiseaux.js` : le moteur (plumes, squelette, comportements, branche) et les
  36 espèces. Aucun fichier de modèle : tout est généré, d'où un seul fichier de 260 Ko.
  Il utilise le Three.js 0.160 déjà chargé par la page.
- `oiseaux.html` : banc d'essai pour regarder chaque espèce de près sur ordinateur.
- La branche prend la taille de l'oiseau et le perchoir se place plus ou moins loin
  (roitelet à 0,8 m, buse à 2,2 m). Réglages en tête de la section « PERCHOIR » de
  `index.html` : `PERCH_DIRECTION`, `PERCH_HEIGHT`, `PERCH_TURN_DEG`.
- Deux versions : complète (ordinateur, ~110 000 triangles) et allégée (casque et
  téléphone, ~55 000). Choix automatique ; forcer avec `?oiseaux=leger` ou `?oiseaux=complet`.
- `?oiseau=merle` : toujours la même espèce, pour l'examiner.
- Ordinateur : glisser pour tourner la tête, molette pour zoomer.
- AR : le décor vidéo est coupé et la scène est recalée devant soi au lancement.

## Vidéo en casque et sur téléphone, fraxinelle fixe, papillons (17 novembre 2026)

- **Vidéo 360° en VR (Quest)** : le rendu est maintenant transparent (`alpha: true`). La vidéo
  passe par une couche média WebXR placée *derrière* le rendu ; un rendu opaque la recouvrait
  entièrement.
- **Vidéo sur la sphère (téléphone, AR, casque sans couche média)** : la texture est rafraîchie à
  chaque image vidéo. Three.js comptait sur `requestVideoFrameCallback`, qui ne se déclenche pas
  pendant une session immersive.
- **AR** : la vidéo s'affiche aussi (sur la sphère), et la scène est recalée devant soi.
- **Trois versions de la vidéo** : `assets/clairiere.webm` (8K VP9, ordinateur),
  `assets/clairiere-4k.mp4` (H.264, casque), `assets/clairiere-2k.mp4` (H.264, téléphone). Si une
  version ne se lit pas, la suivante est essayée. Forcer : `?video=8k`, `?video=4k` ou `?video=2k`.
  Plus de rafale de 404 au démarrage : 3 ou 4 requêtes suffisent.
- **Fraxinelle** : le splat est remplacé par une touffe modélisée, fixe, à taille réelle, à gauche
  de la branche (`assets/nature/nature.js`). Réglages : `PLANT_TURN_DEG`, `PLANT_DISTANCE`,
  `PLANT_BASE_Y` (0 = posée au sol), `PLANT_HEIGHT`. `assets/models/fraxinelle.ksplat` n'est plus
  utilisé et peut être supprimé du dépôt.
- **Papillons du kit fable-butterfly** (ky-zo/fable-butterfly, copié dans
  `assets/nature/nature.js`) : glasswing, longwing orange et piéride. Ils volent par salves de
  battements, se posent sur les fleurs et les folioles, ouvrent et ferment les ailes, repartent.
  Choix des espèces : `BUTTERFLY_SPECIES`.
- **Papillon et libellule GLB** : battement d'ailes refait. Les deux ailes montent et descendent
  ensemble autour d'une charnière le long du corps, dans le shader (l'ancien code les faisait
  tourner en sens opposés, selon le mauvais axe, et recalculait 300 000 sommets par image sur le
  processeur). L'orientation en vol se règle par `axes: { forward, up }`, plus par tâtonnement.
- **Casque et téléphone** : `papillon-leger.glb` (51 000 triangles au lieu de 326 000) et
  `libellule-leger.glb` (79 000 au lieu de 305 000), même scan simplifié. Scène complète en mode
  casque : environ 365 000 triangles (1,19 million sur ordinateur).
- `?debug` dans l'adresse : `window.__pr` donne accès à la scène depuis la console.

## Mise à jour du 2 décembre 2026 — fiche des oiseaux

- **Tout en français.** Le titre vient de notre liste d'espèces (avant : nom anglais de Xeno-canto). Le type d'enregistrement (chant, cri d'alarme, tambourinage…), le sexe et l'âge, le pays (via les codes ISO du navigateur) et la date (« 17 avril 2021 ») sont traduits.
- **Description de l'espèce** tirée de Wikipédia FR (2 à 3 phrases), avec la photo en 640 px. À défaut de page française : phrase sur l'enregistrement, et photo de la page anglaise (jamais de texte anglais).
- **Nouveau design** façon guide de terrain : papier crème, titres en Fraunces (serif), étiquettes en JetBrains Mono, photo dans une fenêtre en arc, fiche technique (lieu, date, durée, qualité), sonogramme recoloré. La couleur d'accent est tirée de la photo de l'oiseau ; le badge prend la couleur du type de cri.
- La fiche n'est plus ternie par l'éclairage de la scène (`toneMapped: false`, texture sRGB) et se rapproche un peu de l'oiseau.
- Polices chargées depuis Google Fonts ; hors-ligne, repli sur Georgia et une police mono système.

## Mise à jour du 9 décembre 2026 — chant, photos, sonogramme

- **Le chant ne jouait plus** : Xeno-canto n'envoie pas d'en-tête CORS sur ses fichiers audio, donc le chargement Web Audio échouait. Le chant passe maintenant par un simple élément `<audio>` (autorisé sans CORS) : il joue toujours, mais n'est plus spatialisé et le bec suit un rythme simulé.
- **Pour retrouver le son 3D et le bec synchronisé** : déployer `tools/xc-audio-proxy.js` comme Worker Cloudflare (gratuit), puis renseigner `XC_AUDIO_PROXY` dans `index.html`. En cas d'échec du proxy, retour automatique à la lecture simple.
- **Choix de l'enregistrement** : un vrai « song » (A ou B) en priorité ; « subsong » (babil) n'est plus pris pour un chant.
- **Photos** : Wikimedia ne sert plus que des largeurs standard ; on demande 500 px (avant : 640 px, refusé avec une erreur 400), et plus de passage inutile par le proxy d'images.
- **Sonogramme** : grande taille Xeno-canto et niveaux automatiques (il était presque invisible).
- **Description** : les phrases de nomenclature (orthographe, ancienne famille…) sont écartées.
- Le grain du papier de la fiche est calculé une seule fois (redessin plus léger).

## Mise à jour du 9 décembre 2026 (2) — Worker audio

- Le relais Xeno-canto est un Worker Cloudflare : **pharma-relax-audio** (`https://pharma-relax-audio.zacharybov.workers.dev/`), code dans le dossier `workers/pharma-relax-audio/` (à déployer à part, pas sur GitHub Pages).
- `index.html` l'utilise pour le chant (son 3D, bec synchronisé sur le vrai chant) et pour le sonogramme (plus besoin d'images.weserv.nl).
- Worker en panne ou pas encore déployé : lecture simple du chant et proxy d'images public, automatiquement.
- `tools/xc-audio-proxy.js` est remplacé par ce dossier : on peut le supprimer du dépôt.
