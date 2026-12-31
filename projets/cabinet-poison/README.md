# Le Cabinet des poisons

Enquêtes écrites, d'après des affaires d'empoisonnement réelles. Deux joueurs, deux écrans :
l'un fouille la scène (casque VR, ordinateur ou téléphone), l'autre tient les archives (au téléphone).
Aucun des deux ne peut conclure seul. En solo, les archives sont dans le carnet, onglet « Archives ».

On ne compare pas des fiches : on relève des **constats**, on en tire des **déductions** — chacune
exige au moins une pièce de la scène **et** une pièce d'archive — puis on signe un **réquisitoire**.
Les mauvais raisonnements ont leur propre réponse : le carnet explique pourquoi ils ne tiennent pas.

## Déroulé d'une partie

```mermaid
flowchart LR
  subgraph Scene["Enquêteur — la scène"]
    P[Objets à manipuler] --> C1[Constats]
  end
  subgraph Archives["Archiviste — les dossiers"]
    D[Documents] --> C2[Constats]
  end
  C1 & C2 --> K[Carnet]
  K -->|rapprochement juste| DE[Déduction écrite]
  K -->|rapprochement faux| PI[Le carnet explique l'erreur]
  PI --> K
  DE --> S[Synthèse]
  DE --> R{Réquisitoire}
  R -->|toutes les réponses justes| F[Épilogue : ce qui s'est vraiment passé]
  R -->|trop d'erreurs| N[Non-lieu]
```

## Ce qui existe

| Fichier | Rôle |
|---|---|
| `client/affaire.js` | moteur de déduction, sans dépendance à l'écran |
| `client/frottement.js` | le geste « dégager une surface », calculé à part pour être mesurable |
| `client/affaires/girard.js` | affaire I — *Le bouillon de onze heures* (Paris, 1918), jouable |
| `client/affaires/noziere.js` | affaire II — *Le verre d'eau du soir* (Paris, 1933), jouable |
| `client/logement.js` | le logement Nozière : cuisine, salle à manger, chambre des parents, chambre de la fille |
| `client/mobilier33.js` | le mobilier de 1933 : cuisinière à gaz, poêle, buffet, coiffeuse, lits de fer |
| `client/affaires/lafarge.js` | affaire III — *La boîte de malachite* (Le Glandier, 1840), jouable |
| `client/affaires/crippen.js` | affaire IV — *La cave de Hilldrop Crescent* (Londres, 1910), jouable |
| `client/hilldrop.js`, `client/mobilier10.js` | décor et meubles de l'affaire IV |
| `client/affaires/palmer.js` | affaire V — *Le poison introuvable* (Rugeley, 1855), jouable |
| `client/auberge.js`, `client/mobilier55.js` | décor et meubles de l'affaire V : l'auberge, la chambre dix, le cabinet de Palmer, l'office |
| `tools/solutions.mjs`, `solutions/` | les fiches solution, écrites d'après les affaires elles-mêmes |
| `client/tissus.js`, `cuisson/tissus.py` | les étoffes : rideaux, lits, nappe, linge — formes calculées par une vraie chute de tissu |
| `client/papier.js` | les feuilles : plis, coins relevés, courbure quand on les tourne ; réglages `LEVE`, `PLI`, `SOUPLESSE` |
| `client/enregistrements.js`, `client/bruitages.js`, `enregistrements/` | les voix et bruitages enregistrés, et leur liste |
| `client/musique.js`, `client/audio/` | la musique de fond et ses réglages |
| `client/glandier.js` | le Glandier : petit salon, chambre, cuisine, salle des moines devenue laboratoire |
| `client/mobilier40.js` | le mobilier de 1840 : piano carré, secrétaire, boîte de malachite, appareil de Marsh |
| `client/batir.js` | les outils communs pour bâtir une nouvelle scène : murs percés, meubles, circulation |
| `client/scenes.js` | le registre des scènes : une affaire, un décor |
| `client/appartement.js` | l'appartement de Girard : salon, arrière-pièce, bibliothèque pivotante |
| `client/examen.js` | les examens rapprochés : tourner, tirer, frotter, toucher, remuer, observer, choisir |
| `client/lumiere.js` | la lumière cuite : découpage, matière cuite, sondes de reflets |
| `client/verrerie.js`, `client/labo/` | verrerie et liquides simulés du projet de laboratoire |
| `client/flammes.js` | feu volumétrique, braises, bougies |
| `client/effets.js` | fumée, effervescence, flamme de gaz ; réglages `EFFETS` (épaisseur, volutes, vivacité, gouttelettes) |
| `client/accessoires.js` | objets refaits de près : marmite, braises, gomme arabique, valise, coffret, livret, bigoudi, dessus de table |
| `client/guide.js` | le point lumineux qui mime le geste quand la main hésite ; réglages `GUIDE` (délais, taille, vitesse) |
| `client/livres.js`, `client/redingote.js`, `client/champignon.js` | bibliothèque et reliures, vêtement drapé, champignons scannés |
| `client/mobilier.js` | étuve, lampe à pétrole, microscope, trébuchet, loupe, encrier, fauteuil |
| `client/peintures.js` | toiles, tapis et façade d'en face, peints par programme |
| `cuisson/` | export vers Blender et calcul de la lumière |
| `client/planches.js` | planches de sciences, écritures et pièces d'archives, dessinées au canevas |
| `client/casque.js` | le mode casque (WebXR) : manettes, panneaux flottants, carnet redessiné ; réglages en tête de fichier |
| `client/carnet.js` | le carnet, commun aux deux joueurs |
| `client/inspecteur.js`, `client/archiviste.js` | les deux écrans |
| `src/` | le relais Cloudflare (Durable Object), une salle par code à quatre chiffres |

## Les cinq affaires

L'accueil propose l'une ou l'autre ; `?a=girard`, `?a=noziere` `?a=lafarge`, `?a=crippen` ou `?a=palmer` dans l'adresse ouvre directement celle qu'on veut.
Changer d'affaire change de décor : `chargerScene(id)` détruit l'ancien et bâtit le nouveau, sans recharger la page.

```mermaid
flowchart TB
  A[accueil<br>choix de l'affaire] --> S{scenes.js}
  S -->|girard| G[appartement.js<br>Paris 1918 — pétrole et feu]
  S -->|noziere| N[logement.js<br>Paris 1933 — électricité et gaz]
  S -->|lafarge| L[glandier.js<br>Corrèze 1840 — jour, huile et feu]
  G --> E[inspecteur.js<br>même moteur, mêmes gestes]
  N --> E
  L --> E
  E --> C[affaires/*.js<br>constats, déductions, réquisitoire]
```

L'affaire II se joue en cinq examens : les deux verres, le robinet de la cuisinière, la coiffeuse fermée à clé,
le lit de cendres du poêle, le livret de caisse d'épargne. Six dossiers d'archives les éclairent.
Le réquisitoire porte sur les faits matériels seuls : l'inceste allégué au procès n'a jamais été établi,
et l'épilogue rend au joueur la suite judiciaire, jusqu'à la réhabilitation de 1963.

### Affaire III — ce que chaque preuve dit, et ce qu'elle ne dit pas

```mermaid
flowchart LR
  P[pâte à rats<br>vinaigre et braise] --> D1[arsenic détourné]
  R[livre du pharmacien] --> D1
  L[lait de poule] --> D2[ni sucre ni chaux]
  B[Anna Brun + médecin] --> D2
  G[boîte de malachite] --> D3[la gomme cachait<br>autre chose]
  E[Emma Pontier] --> D3
  M[appareil de Marsh] --> D4[la boisson accuse,<br>le corps murmure]
  X[chimistes + Orfila] --> D4
  T[second testament] --> D5[héritage illusoire]
  N[notaire] --> D5
  D1 & D2 & D3 & D4 & D5 --> F[un faisceau,<br>pas un aveu]
```

L'appareil de Marsh reçoit **quatre** soucoupes : à blanc, le lait de poule, l'extrait du corps, et la terre du cercueil —
celle-ci reste blanche, comme chez Orfila, et ferme l'objection du cimetière.
Le livre du pharmacien donne les trois fournitures avec leurs quantités : la déduction compare ce qui a été acheté
à ce que contenait la pâte posée pour les rats, jamais à une dose.

L'affaire se discute encore : le jeu ne tranche pas la culpabilité. Le réquisitoire signé, **le jury demande son
sentiment au joueur** — coupable, non coupable, ou ne pas se prononcer. Aucune réponse n'est fausse, rien n'est compté,
et l'épilogue dit ensuite ce que le vrai jury a fait. Le bloc `verdict` de l'affaire porte les trois répliques ;
une affaire sans ce bloc va droit à l'épilogue.
Les libertés prises (lieu des analyses, sous-main, dépositions recomposées) sont listées en tête de
`client/affaires/lafarge.js`. Réglages de l'appareil : `TENUE`, `NOIR`, `OMBRE` en tête de l'examen `marsh()`
dans `client/examen.js`.

### Affaire IV — la date, le poison, les mensonges, la fuite… et un point faible

```mermaid
flowchart LR
  C[cave : veste de pyjama] --> D1[le corps est arrivé<br>après eux]
  P[commode : pantalon seul] --> D1
  J[Jones Brothers] --> D1
  W[table de Willcox] --> D2[le poison porte<br>une signature]
  R[registre du pharmacien] --> D2
  B[buvard + écrin vide] --> D3[elle n'est<br>jamais partie]
  G[lettres + gages] --> D3
  S[microscope de Spilsbury] --> D4[Cora,<br>probablement]
  O[dossier médical] --> D4
  T[poste de TSF] --> D5[ils sont à bord<br>du Montrose]
  K[Dew + capitaine Kendall] --> D5
  D1 & D2 & D3 & D4 & D5 --> F[un dossier solide,<br>et un point qui ne l'est pas]
```

L'identité du corps reste ouverte : une étude d'ADN de 2007 l'a contestée, et cette étude est contestée à son tour.
Le jeu le dit dans l'épilogue et laisse le joueur donner son avis (`verdict`).

### Affaire V — prouver un poison que personne n'a trouvé

```mermaid
flowchart LR
  A[essai du cuivre : antimoine] --> D1[on l'a rendu malade<br>avant de le tuer]
  M[Mills a goûté le bouillon] --> D1
  T[rapport de Taylor] --> D1
  C[les cinq feuillets] --> D2[un tétanos d'une heure<br>n'existe pas]
  H[avis des chirurgiens] --> D2
  B[bocal deux fois fendu] --> D3[le silence du bocal<br>n'innocente personne]
  P[procès-verbal] --> D3
  R[carte des chemins de fer] --> D4[deux achats,<br>un seul qui tienne]
  N[Newton et Roberts] --> D4
  E[étui vide + coffret] --> D5[Cook valait<br>plus mort que vif]
  G[gains + assurances] --> D5
  D1 & D2 & D3 & D4 & D5 --> F[le poison manque,<br>sa place est là]
```

Le jeu donne raison à la défense sur un point : l'heure du témoin Newton ne tient pas. Un bon dossier l'écarte.
Le verdict final demande si l'on peut condamner sans avoir trouvé le poison ; aucune réponse n'est comptée.
Réglage dans `client/examen.js` : `VOILE`, secondes que met la lame de cuivre à se couvrir, dans l'examen `cuivre()`.

### Le morse de l'affaire IV

Le **poste de TSF** se manie vraiment : appui bref pour un point, appui long pour un trait, à la souris, au doigt ou à la gâchette.
Réglages dans `client/examen.js` : `MORSE.seuil` (durée qui sépare le point du trait ; 0,2 pour une main vive, 0,35 pour une main lente)
et `MOT`, le nom à transmettre, dans l'examen `tsf()`.

## Les fiches solution

`node tools/solutions.mjs` écrit une fiche par affaire dans `solutions/` (HTML et PDF). Les rapprochements et les réponses
viennent des affaires elles-mêmes ; les gestes sont décrits dans le script, qui s'arrête si une étape a changé.

## Le carnet et le rôle

La première page du dossier dit qui l'on est et pourquoi l'on est là (bloc `role` de chaque affaire). Ce rappel revient en tête des archives,
et sur le téléphone de l'archiviste. Un constat quitte le carnet dès que **toutes** les déductions qui s'appuient sur lui sont écrites ;
s'il sert encore ailleurs, il reste. Les déductions restent en jaune, en bas. L'onglet Déductions rappelle les constats d'origine.

## Enregistrer les voix et les bruitages

```mermaid
flowchart LR
  A[affaires et examens] -->|node tools/enregistrements.mjs| B[Cahier d enregistrement.pdf]
  B --> C[vous enregistrez]
  C --> D[enregistrements/voix<br>enregistrements/bruitages]
  D -->|npm run build| E[public/sons + le jeu]
```

Un fichier par réplique, nommé comme dans le cahier. Ce qui manque reste muet, ou garde son bruit calculé. `node tools/enregistrements.mjs`
coche ce qui est fait. Les numéros sont figés dans `enregistrements/numeros.json`. Réglages : `NIVEAUX` dans `client/enregistrements.js`.

## Les tissus

`python3 cuisson/tissus.py` refait toutes les étoffes (moins de deux minutes) ; `python3 cuisson/tissus.py rideau` n'en refait qu'une.
Demande numpy, scipy et numba. Il faut ensuite recuire la lumière des décors touchés.

## La musique

*Shadows In Amber* joue en fond à l'écran de l'inspecteur et au casque, jamais sur le téléphone de l'archiviste.
Elle part au premier clic, baisse quand on lit ou qu'on tient un objet, et reprend après un silence.
Réglages en tête de `client/musique.js` : `volume`, `examen`, `montee`, `silence`.
Le bouton **Son** fait le tour : tout, bruitages seuls, muet.
Pour changer de morceau, remplacez `client/audio/shadows-in-amber.mp3` puis lancez `npm run build`.

## Au chargement, et pendant un examen

- **Tout se prépare avant d'entrer** : décor, lumière, tour des pièces et examens. `?chauffe=0` dans l'adresse saute cette étape.
- **La note s'affiche à côté de l'objet**, qui reste en main : on le tourne encore, puis on clique « Noter au carnet ».
  Réglages en tête de `tourner()` dans `client/examen.js` : `mini`, `REPOS`, `PAUSE`.
- **QR code** (`client/qr.js`) : chaque page peut ouvrir l'autre, code de salle déjà rempli.

```mermaid
flowchart LR
  I[inspecteur<br>« Afficher un QR code »] -->|archives.html?code=1234| T[téléphone]
  A[archiviste<br>QR affiché d'office] -->|inspecteur.html?code=1234| P[ordinateur ou casque]
  T --> W((salle 1234<br>Worker))
  P --> W
  I --> W
  A --> W
```

## À deux, casque et téléphone

```mermaid
flowchart LR
  I[Inspecteur<br>casque VR ou écran] <-->|constats, déductions, réponses| W[Worker Cloudflare<br>une salle par code]
  W <--> A[Archiviste<br>téléphone]
```

1. L'archiviste ouvre `/archives` sur son téléphone : un code à quatre chiffres s'affiche.
2. Dans le navigateur du casque, ouvrir `/inspecteur`, taper le code, « Rejoindre », puis « Dans le casque ».
3. L'archiviste choisit la difficulté : l'affaire s'ouvre des deux côtés.

Manettes du casque : stick gauche marcher, stick droit pivoter, gâchette examiner et manipuler, A ou X le carnet, B ou Y reposer ; pendant un examen, un stick en avant grossit.
Manette d'ordinateur : A examiner, Y le carnet. Dans les examens et les pages, le stick gauche déplace un pointeur, A appuie ou tient,
le stick droit tourne l'objet ou fait défiler, les gâchettes grossissent, B repose. À la souris : la molette. Au doigt : pincer.
Le casque exige une adresse **https** : celle du Worker convient, un fichier ouvert localement non.

## La lumière cuite

```mermaid
flowchart LR
  A[appartement.js<br>meubles et sources] -->|exporter.mjs| B[scene.bin]
  B -->|cuire.py<br>Blender Cycles| C[murs.webp<br>meubles.bin]
  C -->|npm run build| D[inspecteur.html]
  D --> E[lumiere.js<br>pose la lumière, prend les reflets]
```

Tout changement de **plan, de meuble ou de lampe** demande `npm run cuire` (une vingtaine de minutes sur deux cœurs ;
il faut `pip install bpy pyoidn pillow` avec Python 3.13). Sinon le jeu détecte l'écart et se replie sur un éclairage simple.
Les réglages de `LUMIERE` (vacillement, force du jour, des feux, des reflets) agissent sans recuire.

## Construire et déployer

```sh
npm install
npm test          # 69 épreuves, sans navigateur
npm run build     # public/inspecteur.html, public/archives.html, public/accueil.html
npm run deploy    # construit puis déploie le Worker et les trois pages ensemble
```

Les deux pages et le relais doivent être déployés **ensemble** : un ancien relais ne comprendra pas
les nouveaux messages.

## Ce qui a été vérifié

- `npm test` : 69 épreuves. L'affaire se résout entièrement ; aucune déduction ne se fait d'un seul
  côté ; aucune réponse juste n'est acceptée sans la déduction qui la fonde ; chaque piège est reconnu
  et ne coûte rien ; le frottement se dégage en moins de 7 secondes et jamais avec un doigt immobile.
- `node tools/partie.mjs` : une partie solo complète par l'interface, en 640 × 400 et au format téléphone 390 × 760 :
  les examens, les archives, les déductions, la synthèse, le réquisitoire. Aucun constat forcé ; chaque bouton doit être touchable.
  `AFFAIRE=noziere node tools/partie.mjs` joue la seconde affaire : cinq examens, six archives, cinq déductions,
  quatre questions — gagnée.
- `node tools/casque.mjs` : la même partie au casque, par les manettes seules, sur un Quest 3 **émulé** (iwer),
  pour l'une et l'autre affaire (`AFFAIRE=noziere`).
  Avec `DUO=ws://127.0.0.1:8787` et `npx wrangler dev`, l'archiviste joue sur un téléphone à travers le vrai Worker :
  les cinq affaires ont été jouées ainsi de bout en bout, constats et déductions circulant dans les deux sens.
- `node tools/gestes.mjs` : chaque étape de chaque examen doit se franchir en suivant le seul geste que mime le guide, et chaque cible
  doit être dans l'image et dégagée ; sur ordinateur et au format téléphone (`L=390 H=760`). Une photo par étape avec `PH=dossier`.
- `node tools/manette.mjs` : une manette simulée ouvre l'affaire et tire un tiroir ; molette, pincement et gâchettes grossissent.
- `node tools/cadre.mjs` : le jeu dans un cadre qui refuse la manette (SecurityError reproduite), sans erreur.
- `node tools/plan.mjs` : dans les deux décors (`AFFAIRE=noziere`), aucun meuble ne se chevauche, aucun ne dépasse d'un mur,
  et **à pied depuis l'entrée on atteint chaque pièce et chaque objet**.
- `node tools/accueil.mjs` (avec `npx wrangler dev --local --port 8787`) : la barre de chargement, le décor qui suit l'affaire,
  le QR code relu dans l'image, puis un téléphone qui rejoint la salle par ce lien.
- Le zip livré, décompressé à part : `npm ci && npm test` (69/69) et `npx wrangler deploy --dry-run` passent.

## Ce qui ne l'a pas été

La fluidité sur une vraie carte graphique, un vrai téléphone, le jeu à deux avec le relais déployé,
et un vrai casque : confort, taille des textes et fluidité y restent à juger.

Les faits retenus et ce qui est inventé sont listés dans `SOURCES.md`.
