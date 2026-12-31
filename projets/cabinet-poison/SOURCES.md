# Sources et licences

## Code repris

| Nom & lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | bibliothèque | MIT | rendu 3D, WebXR | aucune |
| Fabrique (`client/fabrique.js`) | bibliothèque maison | à nous | matières, objets et personnages procéduraux | three.js |
| Moteur de L'Enquête Miroir (`image.js`, `son.js`, `reseau.js`, `dessins.js`, `style.css`) | code maison | à nous | post-traitement, sons, relais, dessins au canevas | three.js |
| [esbuild](https://github.com/evanw/esbuild) | outil de construction | MIT | assemble chaque page en un seul fichier | aucune |
| [Fontsource](https://github.com/fontsource/fontsource) — IM Fell English, Courier Prime | polices | SIL OFL 1.1 | typographie, intégrées en base64 | aucune |
| [Cloudflare Workers + Durable Objects](https://developers.cloudflare.com/workers/) | hébergement | service | relais entre les deux joueurs | wrangler |
| [iwer](https://github.com/meta-quest/immersive-web-emulation-runtime) (Meta) | outil d'essai | MIT | émule un casque Quest 3 pour `tools/casque.mjs` ; absent du jeu livré | aucune |

Les scans de champignons et les planches extérieures sont listés plus bas, avec leurs licences. Le reste est dessiné ou synthétisé.
Le scan de l'amanite rougissante est **non commercial** : à remplacer si le jeu devait être vendu.

## Affaire I — Henri Girard (1912-1918)

Faits établis retenus dans le jeu :

| Fait | Source |
|---|---|
| Girard assurait la vie de ses relations à son profit | [Murderpedia — Henri Girard](https://murderpedia.org/male.G/g/girard-henri.htm) |
| Louis Pernotte meurt en 1912 d'une typhoïde ; Mme Monin visée en 1918 et survivante | idem |
| Cultures de germes cultivées chez lui, amanites, laboratoire clandestin | idem ; [Vice — « L'assureur qui tuait avec des champignons »](https://www.vice.com/fr/article/m7emkp/henri-girard-lassureur-qui-tuait-avec-des-champignons) |
| Il se suicide en prison en mai 1921, avant son procès, en avalant une culture | Murderpedia ; [Find a Grave](https://www.findagrave.com/memorial/111134784/henri-girard) |
| Bacille d'Eberth : culture à 37 °C, incubation de 7 à 14 jours | connaissance médicale courante ; à recouper avec un manuel avant diffusion |
| Amanite phalloïde : volve, anneau, lamelles blanches, latence de 10 à 12 h | idem |

**Inventé pour le jeu**, et signalé comme tel dans l'épilogue : les montants des polices, le nom du prête-nom
(Louis Delpierre), la concierge (Mme Vasseur), le détail des pièces à conviction et la chronologie à l'heure près.

*Licence des faits : les faits historiques et judiciaires ne sont pas protégés. Les textes du jeu sont rédigés
d'après ces faits, sans reprendre la formulation des ouvrages et articles modernes consultés.*

## Précautions

- **Marie Besnard** a été **acquittée** (12 décembre 1961) et **Violette Nozière réhabilitée** (1963).
  Si ces affaires sont adaptées, le jeu doit poser la question et laisser le joueur trancher, jamais affirmer.
- **Marcel Petiot** : victimes juives fuyant la Gestapo. Écarté du projet.
- **Crippen** : l'identité des restes de la cave est contestée depuis une analyse ADN de 2007
  ([Michigan State University](https://msutoday.msu.edu/news/2007/csi-east-lansing--1/)). À traiter comme un doute, pas comme un fait.

## Affaire II — Violette Nozière (1933)

| Fait | Source |
|---|---|
| Soménal (et non Véronal), trois tubes, fausse ordonnance au nom du docteur Déron | [Wikipédia — Violette Nozière](https://fr.wikipedia.org/wiki/Violette_Nozi%C3%A8re) |
| Première tentative en mars 1933, conclue à une intoxication par la fumée | idem |
| Nuit du 21 août 1933 : le père meurt, la mère survit ; le gaz ouvert ensuite | idem |
| Le relevé du compteur montre une quantité de gaz insuffisante pour asphyxier le couple | idem |
| Condamnée à mort en 1934, peine commuée, libérée en 1945, réhabilitée en 1963 | idem ; [Wikipedia (en)](https://en.wikipedia.org/wiki/Violette_Nozi%C3%A8re_(murderer)) |

**Inventé pour le jeu** : le détail des pièces à conviction, les noms des officines, la formulation des
dépositions. **Laissé ouvert, délibérément** : l'accusation d'inceste portée par Violette contre son père
au procès. La justice ne l'a jamais établie ni réfutée ; le réquisitoire du jeu ne porte que sur les faits
matériels, et l'épilogue dit où s'arrête le dossier.

## Rendu

| Nom & lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| *Pharma of the Dead / Pharma-Kart* (`public.zip` fourni par Tice) | code maison | à nous | **méthode** de la lumière cuite dans Blender (`matCuite` : lumière lue par sommet, sondes de reflets), transposée dans `client/lumiere.js` ; aucune texture ni image n'en est reprise | three.js |
| Simulation de laboratoire (`client/labo/liquide.js`, `client/labo/fluide.js`, fournis par Tice) | code maison | à nous | liquides simulés et réfractés ; repris tels quels, seul l'import de three.js a changé | three.js |
| [Blender / Cycles, module `bpy` 5.3](https://pypi.org/project/bpy/) | outil hors ligne | GPL-3.0-or-later | calcule la lumière (`cuisson/cuire.py`) ; il n'est **pas** livré dans le jeu, et les données qu'il produit ne sont pas soumises à la GPL | Python 3.13 |
| [pyoidn](https://pypi.org/project/pyoidn/) / [Intel Open Image Denoise](https://github.com/RenderKit/oidn) | outil hors ligne | OIDN : Apache-2.0 ; paquet pyoidn : *licence à vérifier* | débruite la carte de lumière des murs ; non livré dans le jeu | numpy |
| [Amanita phalloides](https://sketchfab.com/3d-models/3-12-2022-amanita-phalloides-red-f0b9d92ab0b741e0b2e3e2cf4bddcdca) — cesar.lomas | scan 3D | **CC-BY 4.0** : crédit obligatoire | la phalloïde (panier, examen, planche peinte) | aucune |
| [Amanita rubescens](https://sketchfab.com/3d-models/amanita-rubescens-real-fungi-3d-scan-03c4d57714314821975e2c9d696ed305) — Vincent Lagardère | scan 3D | **CC-BY-NC 4.0** : crédit obligatoire, **non commercial** | l'amanite rougissante | aucune |
| [Closed Cap Mushroom Scan](https://sketchfab.com/3d-models/d501d5f9c5c34d5db1b92b5d3b640116) — james___uk | scan 3D | **CC-BY 4.0** | le champignon de couche | aucune |
| [Fly agaric — photogrammetry scan](https://sketchfab.com/3d-models/46a74e2eddb64b0ea5283c09c8704178) — luke_gibbs | scan 3D | **CC-BY 4.0** | l'amanite tue-mouches | aucune |
| [Objaverse](https://huggingface.co/datasets/allenai/objaverse) (allenai) | catalogue | ODC-BY 1.0 ; chaque modèle garde sa licence | a servi à trouver les quatre scans ci-dessus | aucune |
| Anna Maria Hussey, *Illustrations of British Mycology* (1847), via [wombat-26/Mycologia](https://github.com/wombat-26/Mycologia) (planches d'Artvee / Biodiversity Heritage Library) | planches peintes | **domaine public** (le code du dépôt est MIT, non repris) | planches de l'atlas : tue-mouches (pl. I), rougissante (pl. XXIII), champignon de couche (pl. XC) | aucune |
| Planche de la phalloïde (`cuisson/planches.py`) | code maison | à nous | aucune planche ancienne ne la montre dans ce recueil : elle est peinte par le calcul d'après le scan ci-dessus | numpy, Blender |
| Mobilier, étuve, instruments (`client/mobilier.js`) | code maison | à nous | étuve, lampes, microscope, trébuchet, loupe, fauteuil | three.js |
| Reliures, acajou (`cuisson/textures.py`), redingote (`cuisson/redingote.py`), flammes (`client/flammes.js`) | code maison | à nous | textures calculées, tissu simulé dans Blender, feu volumétrique | numpy, scipy, Blender |
| Toiles, tapis, façade (`client/peintures.js`) | code maison | à nous | peints par programme, sans modèle existant | three.js |
| Logement et mobilier de 1933 (`client/logement.js`, `client/mobilier33.js`) | code maison | à nous | cuisinière à gaz, poêle de fonte, buffet, coiffeuse, lits de fer, toile cirée : tout est bâti par programme, aucun modèle ni texture repris de l'extérieur | three.js |
| Le Glandier et mobilier de 1840 (`client/glandier.js`, `client/mobilier40.js`) | code maison | à nous | décor, piano carré, boîte de malachite, appareil de Marsh : bâtis par programme, aucun modèle repris | three.js |
| [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 | bibliothèque npm | MIT | dessine le QR code qui relie l'enquêteur et l'archiviste (`client/qr.js`) | aucune |

Les tableaux du dossier `public/tableaux` de POD (Gromaire, etc.) n'ont pas été repris : *licence à vérifier*.

### Scans reçus mais non intégrés

| Nom & lien | Licence | Raison |
|---|---|---|
| [Agaricus sp.](https://sketchfab.com/3d-models/agaricus-sp-real-fungus-3d-scan-c9b892a75b2b4b09beffe17b53918e7b), Vincent Lagardère | CC-BY-NC-**ND** 4.0 | ND interdit de diffuser une version modifiée (allégée, recadrée) ; accord de l'auteur nécessaire |
| [Amanita muscaria](https://sketchfab.com/3d-models/amanita-muscaria-real-fungus-3d-scan-02982521778e4b0fae60bdfcf8d78605), Vincent Lagardère | CC-BY-NC-**ND** 4.0 | idem ; et aucune confusion possible avec la phalloïde |
| `Amanita_Amerovirosa.zip` | *Licence à vérifier* | aucune mention d'auteur ni de licence dans l'archive |

## Affaire III — Marie Lafarge : sources des faits

Faits historiques seulement, aucun texte repris. Consultées le 29 décembre 2026.

| Source | Type | Licence | Ce qu'elle établit |
|---|---|---|---|
| [Marie Lafarge — Wikipédia FR](https://fr.wikipedia.org/wiki/Marie_Lafarge) | encyclopédie | CC BY-SA 4.0 | pharmacie Eyssartier à Uzerche, gâteaux et portrait, quatre jours de diligence, Raspail en retard, grâce de 1852, thèse de la typhoïde (1978), demande de révision (2011) |
| [Marie Lafarge — Wikipedia EN](https://en.wikipedia.org/wiki/Marie_Lafarge) | encyclopédie | CC BY-SA 4.0 | dot, deux testaments, Anna Brun, boîte de malachite, chaux du plafond, pâte sans arsenic, « dix personnes », verdict du 19 septembre |
| [Visible Proofs — National Library of Medicine](https://www.nlm.nih.gov/exhibition/visibleproofs/galleries/cases/orfila.html) | exposition | licence à vérifier (non repris) | expertises contradictoires, analyse de la terre par Orfila |
| [Marsh test — Wikipedia EN](https://en.wikipedia.org/wiki/Marsh_test) | encyclopédie | CC BY-SA 4.0 | principe de l'appareil, tache dissoute par l'hypochlorite, distinction avec l'antimoine |
| [Lafarge, Marie — Encyclopedia.com](https://encyclopedia.com/women/encyclopedias-almanacs-transcripts-and-maps/lafarge-marie-1816-1852) | encyclopédie | licence à vérifier (non repris) | bicarbonate de soude à la place de l'arsenic dans la pâte |
| [JSTOR Daily](https://daily.jstor.org/the-arsenic-cake-of-madame-lafarge) | article | licence à vérifier (non repris) | état de la controverse |
| [*Procès de Madame Lafarge* (compte rendu d'audience, 1840)](https://archive.org/stream/procsdemadamel00pari/procsdemadamel00pari_djvu.txt) | source d'époque | domaine public (non repris mot à mot) | les trois fournitures d'arsenic avec leurs dates et leurs quantités : 31 g le 12 décembre 1839 et 4 g le 5 janvier 1840 chez Eyssartier à Uzerche, 64 g le 9 janvier chez Lafosse à Brive par le commis Denis ; pâte à rats au bicarbonate de soude |

Les trois achats et leurs quantités servent à la déduction « L'arsenic n'est pas allé aux rats » ; le jeu les compare
à ce que contenait la pâte posée pour les rats, et jamais à une dose. L'analyse de la terre du cercueil par Orfila
(soucoupe restée blanche) vient de la NLM et du II de ses conclusions.

Les sources divergent sur deux points : la mort est datée du 13 ou du 14 janvier 1840 (le jeu dit « janvier »),
et la NLM parle d'une condamnation à mort là où les autres donnent les travaux forcés à perpétuité (retenu ici).

## Affaire IV — Hawley Harvey Crippen : sources des faits

Faits historiques seulement, aucun texte repris. Consultées le 30 décembre 2026.

| Source | Type | Licence | Ce qu'elle établit |
|---|---|---|---|
| [Hawley Harvey Crippen — Wikipedia EN](https://en.wikipedia.org/wiki/Hawley_Harvey_Crippen) | encyclopédie | CC BY-SA 4.0 | adresse, soirée du 31 janvier, visites de Dew, fouille du 13 juillet, bigoudi et cheveux décolorés, pantalon retrouvé dans la chambre, 27 minutes de délibéré, exécution, étude d'ADN de 2007, refus de 2009 |
| [*Poison Mysteries in History, Romance and Crime*, C. J. S. Thompson](https://www.gutenberg.org/cache/epub/78589/pg78589-images.html) | livre, Project Gutenberg | domaine public aux États-Unis ; *à vérifier* ailleurs (non repris) | registre signé le 19 janvier 1910, motif « homéopathique », identification de l'hyoscine par Willcox |
| [History Room](https://history-room.co.uk/2021/03/09/hawley-harvey-crippen/) | article | licence à vérifier (non repris) | lettres du 2 février, gages de 80 et 115 livres, bal du 20 février et broche, étoffe arrivée fin 1908, trois pyjamas livrés en janvier 1909, bail de septembre 1905 |
| [John Lewis Memory Store](https://johnlewismemorystore.org.uk/content/branch_finder/branches_i-n/jones_brothers-2/dr_crippen_downed_by_jones_brothers_buyer) | archives d'entreprise | licence à vérifier (non repris) | texte de l'étiquette, « Ltd » depuis 1906, déposition de l'acheteur Chilvers |
| [Crime Library](https://crimelibrary.org/notorious_murders/family/crippen/7.html) et [SS Montrose — Wikipedia EN](https://en.wikipedia.org/wiki/SS_Montrose_(1897)) | articles | licence à vérifier ; CC BY-SA 4.0 (non repris) | noms d'emprunt, épingle de sûreté, départ d'Anvers le 20 juillet, portée du poste de 150 milles, Laurentic le 23 |
| [Historic Mysteries](https://www.historicmysteries.com/history/crippen-dna-doubt/40364/) | article | licence à vérifier (non repris) | avis contraire du docteur Turnbull sur la cicatrice, arguments pour et contre l'étude d'ADN |

Non confirmé par ces sources : le détail des essais de Willcox. La couleur violette et la forme des cristaux
(billes ou aiguilles) reprennent la chimie connue de cette famille de poisons, simplifiée pour le jeu.
Les libertés prises (analyses faites sur place, TSF dans la maison, buvard, liste des passagers) sont en tête de `client/affaires/crippen.js`.

## Affaire V — William Palmer : sources des faits

Faits historiques seulement, aucun texte repris. Consultées le 30 décembre 2026.

| Source | Type | Licence | Ce qu'elle établit |
|---|---|---|---|
| [William Palmer (murderer) — Wikipedia EN](https://en.wikipedia.org/wiki/William_Palmer_(murderer)) | encyclopédie | CC BY-SA 4.0 | polices d'Ann (13 000 £), de Walter (14 000 £) et de Bate (10 000 £), dates des décès, 9 £ en banque, exécution |
| [*Trial of William Palmer*, éd. G. H. Knott](https://www.gutenberg.org/cache/epub/52264/pg52264-images.html) | compte rendu, Project Gutenberg | domaine public aux États-Unis ; *à vérifier* ailleurs (non repris) | dépositions de Taylor, Rees, Newton, des chirurgiens ; 900 £ encaissées et 450 £ versées à Pratt ; plaidoirie de Shee sur l'heure du retour ; chimistes de la défense |
| [*The Most Extraordinary Trial of William Palmer*](https://www.gutenberg.org/files/51135/51135-h/51135-h.htm) | compte rendu, Project Gutenberg | domaine public aux États-Unis ; *à vérifier* ailleurs (non repris) | recoupement des dépositions |
| [Staffordshire Past Track](http://palmer.staffspasttrack.org.uk/?page_id=138) | archives locales | licence à vérifier (non repris) | lieux de Rugeley, chronologie |
| [PMC5091168](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5091168/) | article médical d'époque | licence à vérifier (non repris) | discussion médicale du cas |

Les sources divergent sur la date du verdict du coroner (14 ou 15 décembre 1855) : le jeu dit « à la mi-décembre ».
**Reconstitué ou inventé** : les horaires exacts de la carte, le coffret et son chiffre, la valise et l'étui, les cinq feuillets
de la femme de chambre, l'essai du cuivre fait sur place et simplifié. La liste complète est en tête de `client/affaires/palmer.js`.
Aucune ressource 3D ou image extérieure : décor, estampes de courses et carte sont dessinés par programme.

## Tissus et papiers

Aucune ressource extérieure : étoffes simulées par `cuisson/tissus.py`, feuilles calculées par `client/papier.js`.

| Outil de fabrication (hors du jeu) | Type | Licence | Rôle |
|---|---|---|---|
| [NumPy](https://github.com/numpy/numpy) | bibliothèque Python | BSD-3-Clause | calcul des étoffes |
| [SciPy](https://github.com/scipy/scipy) | bibliothèque Python | BSD-3-Clause | voisinages, lissage |
| [Numba](https://github.com/numba/numba) | bibliothèque Python | BSD-2-Clause | accélère la simulation |

## Effets et accessoires

Fumée, effervescence, feu, flamme de gaz (`client/effets.js`, `client/flammes.js`) et objets refaits (`client/accessoires.js`) : écrits pour
le jeu, sans ressource extérieure. Dépendance : [Three.js](https://github.com/mrdoob/three.js) (bibliothèque, MIT), déjà citée.

## Musique

| Nom | Type | Licence | Rôle et dépendances |
|---|---|---|---|
| *Shadows In Amber*, hazygroove (30 décembre 2026) | musique, MP3 fourni par Tice | ***Licence à vérifier*** : le fichier n'en indique aucune | fond sonore de l'inspecteur, réencodé à 96 kb/s dans `client/audio/`, lu par `client/musique.js` (Web Audio, aucune bibliothèque) |
