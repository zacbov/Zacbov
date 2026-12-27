# Sources — Pharma of the Dead

Mis à jour le 27 décembre 2026. « Vérifiée » : la licence a été lue pendant la fabrication de ce jeu ou de Pharma Kart, dont vient le décor. « À vérifier » : pas confirmée.

## Fonctionnement

```mermaid
flowchart LR
  O[L'officine<br/>achats, carnet] -->|partir| E[Un des 8 départs<br/>18 minutes avant l'aube]
  E --> R[Rallumer un lieu<br/>+ une page du carnet]
  E --> F[Fouiller<br/>munitions, soins, butin]
  E --> C[Prendre un composant<br/>de l'antidote]
  R -->|bruit| Z[Infectés]
  C -->|bruit| Z
  Z -->|cognent| P[Porte fermée]
  P -->|silence : ils se lassent| T[À l'abri<br/>la vie remonte]
  P -->|bruit : elle finit par céder| Z
  T --> S
  F --> S[Sonner la cloche<br/>tenir 35 s]
  S -->|vivant| O
  Z -->|mort : sac perdu| O
  O -->|5 composants| A[L'antidote est prêt]
```

```mermaid
flowchart LR
  L[Plan 3D v54<br/>pièces, murs, portes, escaliers] --> G[atelier/monde<br/>murs, portes, fenêtres, mobilier]
  K[Décor de Pharma Kart<br/>cour, halls, jardin, sans les ajouts de course] --> G
  G --> N[Sols et chemins<br/>pour les pas et les infectés]
  G --> B[Lumière calculée<br/>nuit bleue + lampes]
  N --> M[monde.bin]
  B --> M
  M --> J[construire.py]
  X[jeu/*.js, textes, réglages] --> J --> H[pharma_of_the_dead.html]
```

```mermaid
flowchart LR
  V[Visiter avec la clef] --> D[Regarder un défaut] -->|N| Q[Texte + image + position]
  Q -->|page en ligne| B[(Remarques enregistrées)] --> C[Claude les lit et corrige]
  Q -->|fichier hors ligne| K[Copier] --> C
```

Version 5 : armes, coffres, mallettes, objets et appliques ajoutés sont modelés pour ce jeu, sans ressource extérieure.

## Le bâtiment

| Nom et lien | Type | Licence | Rôle et dépendances |
|---|---|---|---|
| Plan 3D de la faculté (Pharma3D, version 54) | Fichier du projet | Usage du projet, **diffusion restreinte** | Pièces, murs, portes, fenêtres, escaliers et noms des huit niveaux. Les armoires électriques, alarmes et détecteurs du plan ne sont ni copiés ni placés dans le jeu, et les tableaux électriques à rallumer sont à des endroits inventés ; seuls les emplacements d'extincteurs sont repris. Les locaux techniques, électriques ou de produits s'appellent simplement « Local » |
| Décor cuit de Pharma Kart | Fichier du projet | Usage du projet | Cour, hall d'honneur, galeries, jardin, bibliothèque et CROUS. Rampe vers le jardin, ouverture du mur du CROUS, tyrolienne, cordons, trottoirs et barrières retirés |
| Dix photos des lieux (décembre) | Images fournies par l'auteur du jeu | **Licence à vérifier** : auteur des photos non précisé | Modèle de la pierre et du mobilier ; tableaux recadrés |
| Dix-huit photos des lieux (24 décembre) | Images fournies par l'auteur du jeu | **Licence à vérifier** : auteur des photos non précisé | Cinq Gromaire, galerie nord et son vitrail, vitrail du grand escalier, cabine téléphonique, hall des étudiants, salle des actes, galerie des pots, jardin. Redressées par `atelier/monde/images_lieux.py` ; les originaux ne sont pas modifiés |

**Avant de partager le jeu largement :** il contient la disposition réelle de toute la faculté (accès, couloirs, sous-sols). Le plan 3D n'est confié qu'à des personnes de confiance ; le jeu devrait suivre la même règle tant que la faculté n'a pas donné son accord.

### Écarts voulus avec le plan

Le plan 3D n'est pas exact partout : quand il contredit les photos ou le bon sens, le jeu suit les photos.

- **Limite sur la rue d'Assas** : grille sur muret, et long portail fermé au bout de la rampe. La rangée d'immeubles du décor de Pharma Kart, plantée au milieu du jardin, est passée de l'autre côté de la rue.
- **Cour d'honneur** : murs du plan retirés sous les arcades ; restent les alcôves, leurs fenêtres et leurs murets.
- **Combles** : l'ancien toit de la cour traversait les TP 42 et la bibliothèque ; il est redressé devant leurs façades.
- **Hall des étudiants** : deux massifs lus comme des murs sont redevenus des colonnes. La porte « Amphithéâtre Henri Moissan » est dans l'axe, devant un passage qui mène à l'amphithéâtre et à l'escalier ; ce passage est une déduction, à confirmer sur place.
- **Escaliers jumeaux de l'espace Gromaire** : refaits, on peut enfin les monter.
- **Grands escaliers** : murs de pierre, d'après la photo de la cabine téléphonique.
- **Murs et portes** : 48 bouts de mur isolés retirés avec les portes qu'ils portaient, trois passages élargis, quatre portes sans rien derrière fermées.
- **Fenêtres** : celles qui donnaient sur un mur sont ouvertes sur l'extérieur, rebouchées, ou posées en verre dépoli derrière les façades de la cour.
- **Douve** le long des salles Quinine et Aspirine : muret ouvert au droit du perron.
- Portes ajoutées aux amphithéâtres Moissan, Guignard et Bussy ; ouverture ajoutée au bout de l'aile d'Assas (rez-de-chaussée), où le plan ne laisse que 27 cm.
- Une centaine d'emplacements de porte du plan restent sans vantail : passages à l'intérieur d'une même pièce, ou mur plein devant une pièce fermée.
- Galerie des pots, salle des actes, jardin, formation continue : volumes du plan, décor d'après photo. Les faïences, l'ordre des portraits et les plantes sont inventés.
- Mobilier, façades hors de la cour, fenêtres allumées, couleurs des lampes et sols : inventés par programme. Ce n'est pas un relevé.

## Personnages et mouvements

| Nom et lien | Type | Licence | Rôle et dépendances |
|---|---|---|---|
| [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | Dépôt GitHub | MIT (vérifiée) | Huit silhouettes allégées et « infectées » par programme : `Male_Adult_06`, `_09`, `_13`, `Female_Adult_08`, `Medical_Male_03`, `Medical_Female_02`, `Security_Male_01`, `Gardener_Male_01` ; quelques animations |
| [100STYLE](https://www.ianxmason.com/100style/), Ian Mason, Sebastian Starke, Taku Komura | Jeu de données | CC BY 4.0 (vérifiée) : **auteurs à citer** | Démarches « Zombie », recalées sur les silhouettes |
| [codepawl/100style-glb](https://huggingface.co/datasets/codepawl/100style-glb) | Dataset Hugging Face | CC BY 4.0 (vérifiée) | Copie d'où viennent les fichiers |

Attaques, chocs, chutes et relevés ont été composés à la main pour ce jeu.

## Objets, matières et ciel du décor

Scans et modèles Sketchfab, téléchargés par [Objaverse](https://huggingface.co/datasets/allenai/objaverse). **CC-BY : auteurs à citer.** Ils le sont en bas du carnet du jeu.

| Nom et lien | Auteur | Licence | Rôle |
|---|---|---|---|
| [Hygieia](https://sketchfab.com/3d-models/c339fb40190a45ca8d5e09fc7adb85aa) | Virtual Museums of Małopolska | CC0 | Façade de la cour |
| [Buste d'Auguste](https://sketchfab.com/3d-models/6ccc01ad1cda47f3b2511ef6fbf07e0b), [buste de Marc Aurèle](https://sketchfab.com/3d-models/a7e0a77f81f74c80b15ba64164e14c03) | Musée Saint-Raymond | CC0 | Bustes, médaillons |
| [Bust of a rhetorician](https://sketchfab.com/3d-models/6a08e5177c594f13b9da79c59287f1f3) | Geoffrey Marchal | CC-BY | Bustes, têtes des statues |
| [Chandelier lowpoly](https://sketchfab.com/3d-models/e7a99b9024904ce3ac60c8831acd0418) | Vyacheslav_SD | CC-BY | Lustres |
| [Vintage lamp post](https://sketchfab.com/3d-models/56f6dcb3865144cd84e049ca6a736fae) | dasmodal | CC-BY | Lampadaires |
| [Park Bench](https://sketchfab.com/3d-models/84426d6537ac4cdc837d602ccabe7036) | DutraBR98 | CC-BY | Bancs |
| [Fire Extinguisher](https://sketchfab.com/3d-models/5676b179b3b744c0aaae53a3dcea2300) | Loïc | CC-BY | Extincteurs |
| [Poly Haven](https://polyhaven.com/license) | Poly Haven | CC0 (vérifiée) | Matières (le ciel de nuit est fait par programme), téléchargées par [hanshuo123i/polyhaven-textures-1k](https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k) |

Les statues de Vauquelin et de Parmentier sont des interprétations faites par programme. Auteurs des originaux à vérifier.

Mobilier, portes, fenêtres, plaques et blocs de secours sont dessinés par programme. Les portraits de la salle des actes sont huit tableaux recadrés des photos, répétés sur les murs.

## Tableaux : à régler avant une diffusion publique

| Fichiers | Œuvre | Droits |
|---|---|---|
| `gromaire_*.jpg` | Cinq tableaux de [Marcel Gromaire](https://pharmacie.u-paris.fr/marcel-gromaire/) (1892-1971) | **Protégés jusqu'à fin 2041**, accord nécessaire |
| `dufresne_*.jpg` | Hall des étudiants, [Charles Dufresne](https://www.larousse.fr/encyclopedie/peinture/Dufresne/151994) (1876-1938), signature visible sur la photo | Domaine public (mort depuis plus de 70 ans) ; droits de la photo à vérifier. L'attribution à Despierre notée avant était fausse |
| `vitrail_*.jpg` | Vitraux d'[Émile Hirsch](https://en.wikipedia.org/wiki/Emile_Hirsch_(painter)) (1832-1904), Paris, 1884 | Domaine public ; droits de la photo à vérifier |
| `actes_cheminee.jpg`, `actes_porte.jpg`, `actes_portraits.jpg` | Boiseries, tableaux et portraits de la salle des actes | Anciens pour la plupart ; **auteurs et dates des portraits récents à vérifier** |
| `actes_convalescence.jpg`, `actes_malade.jpg` | Panneaux d'Albert Besnard (1849-1934) | Domaine public ; droits de la photo à vérifier |
| `affiche_fluor.jpg`, `faience.jpg`, `insc_*.jpg`, `verre_*.jpg` | Affiche, décor des pots, inscriptions, verres | Création du projet |

## Code, polices et outils

| Nom et lien | Type | Licence | Rôle |
|---|---|---|---|
| [Three.js r160](https://github.com/mrdoob/three.js) | Bibliothèque | MIT (vérifiée) | Affichage 3D, incluse dans le fichier |
| [Fraunces](https://fontsource.org/fonts/fraunces), [IBM Plex Mono](https://fontsource.org/fonts/ibm-plex-mono) | Polices | OFL 1.1 (vérifiée) | Titres et textes, incluses |
| [meshoptimizer](https://github.com/zeux/meshoptimizer), [esbuild](https://github.com/evanw/esbuild) | Outils | MIT (vérifiée) | Allègement des silhouettes, assemblage |

| [Embree](https://github.com/RenderKit/embree) par [embreex](https://github.com/trimesh/embreex) 4.4 | Bibliothèque (atelier seulement) | Embree : Apache 2.0 (vérifiée) ; embreex : BSD 2 clauses (vérifiée) | Calcul de la lumière et de ce qui est visible |
| [Shapely](https://github.com/shapely/shapely) 2.2, [trimesh](https://github.com/mikedh/trimesh) 5.2, [Numba](https://github.com/numba/numba) 0.68, NumPy, SciPy, Pillow | Bibliothèques (atelier seulement) | BSD 3 clauses, MIT, BSD, BSD, BSD, MIT-CMU (vérifiées) | Murs, mobilier, chemins, images. Rien n'en est inclus dans le jeu |

Armes, trousses, caisses, tableaux électriques, cloches et tous les sons sont faits par programme pour ce jeu.

## Faits cités dans le carnet

Relus les 23 et 24 décembre 2026 sur ces pages.

| Page | Ce qui en vient |
|---|---|
| [Les 140 ans de la faculté](https://u-paris.fr/bibliotheques/faculte-pharmacie-paris-140-ans/), Université Paris Cité | Installation avenue de l'Observatoire, rue de l'Arbalète, Gromaire restauré, vitraux d'Émile Hirsch, photographies anciennes |
| [Nos espaces](https://pharmacie.u-paris.fr/wp-content/uploads/sites/2/2019/12/Nos-espaces.pdf), faculté de pharmacie | Hall d'honneur, 92 portraits de la salle des Actes, 3 436 m² de jardin |
| [Le jardin botanique](https://u-paris.fr/sante/le-jardin-botanique/), Université Paris Cité | 400 espèces, jardin de 1628, serres refaites en 2001-2002 |
| [Ce trésor méconnu](https://www.lequotidiendupharmacien.fr/exercice-pro/la-faculte-de-pharmacie-ce-tresor-meconnu), Le Quotidien du pharmacien | 36 médaillons, 1 500 à 2 000 étudiants par jour, panneaux de Besnard |
| [Musée François-Tillequin](https://www.pariszigzag.fr/insolite/lieux-insolites/musee-francois-tillequin-faculte-pharmacie/), Paris ZigZag | Près de 25 000 échantillons |
| [Codex de 1818](https://www.historyofmedicine.com/id/12459), History of Medicine | Première pharmacopée nationale française |
| [Quinine, 1820](https://www.universalis.fr/encyclopedie/joseph-bienaime-caventou/2-l-isolement-de-la-quinine-et-la-lutte-contre-le-paludisme/), Universalis ; [fluor, 1886](https://www.lequotidiendupharmacien.fr/services/evenements/henri-moissan-1852-1907-les-diamants-sont-eternels), Le Quotidien du pharmacien | Vérifiés pour Pharma Kart |
| [Henri Moissan](https://www.nobelprize.org/prizes/chemistry/1906/moissan/biographical/), NobelPrize.org | Fluor et chaire de toxicologie en 1886, Nobel 1906 |
| [Léon Guignard](https://fr.wikipedia.org/wiki/L%C3%A9on_Guignard), Wikipédia | Double fécondation en 1899, direction de l'École de 1900 à 1910 |
| [Antoine Bussy](https://en.wikipedia.org/wiki/Antoine_Bussy), [Émile Bourquelot](https://en.wikipedia.org/wiki/%C3%89mile_Bourquelot), [Émile Boudier](https://en.wikipedia.org/wiki/Jean_Louis_%C3%89mile_Boudier), [Bernard Courtois](https://en.wikipedia.org/wiki/Bernard_Courtois), Wikipédia | Dates, magnésium en 1828 et béryllium, glucosides et enzymes, pharmacie d'Enghien et *Icones mycologicae*, iode fin 1811 |
| [Galerie des pots](https://pharmacie.u-paris.fr/wp-content/uploads/sites/2/2019/12/Galerie-des-pots.pdf), faculté de pharmacie | Origine des faïences, don de Charles Fialon |
| [Si loin, si proches](https://www.larevuedupraticien.fr/article/si-loin-si-proches-la-societe-dhistoire-de-la-pharmacie-et-la-societe-francaise-dhistoire), La Revue du praticien | Paul Dorveaux, Société d'histoire de la pharmacie en 1913 |
| [Deux thérapies CAR-T autorisées](https://www.pei.de/EN/newsroom/hp-news/2018-2015/180831-european-commission-authorises-two-car-t-cell-therapies.html), Paul-Ehrlich-Institut | Premières autorisations européennes, août 2018 |
| Antoine-Augustin Parmentier (1737-1813) | Dates et captivité en Prusse : relues, adresse de la page non conservée |

## Pistes à vérifier

- Une cinquième peinture murale de Dufresne est citée par le Larousse ; les photos en montrent quatre.
- L'emplacement exact de la cabine téléphonique et du second vitrail dans le grand escalier.
- Le scénario, les noms et les voix du film Pharma of the Dead : absents du projet, les textes actuels sont inventés.
- Les fichiers de l'ancienne version du jeu : introuvables dans le projet, rien n'en a été repris.
