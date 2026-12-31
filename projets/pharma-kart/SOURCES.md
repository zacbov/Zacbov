# Sources — Pharma Kart, la faculté

Mis à jour le 25 décembre 2026. « Vérifiée » : la licence a été lue pendant la fabrication du jeu.

## Le bâtiment

| Nom | Type | Licence | Rôle dans le projet |
|---|---|---|---|
| Plan 3D de la faculté (`index.html` du projet Pharma3D) | Fichier fourni par l'auteur du jeu | Usage du projet | Rez-de-chaussée, cour de Bussy, restaurant universitaire, grand escalier, bibliothèque, jardin et serres, amphithéâtres Moissan et Guignard, rampe des pompiers, galerie du −2 et parking du −3, à l'échelle ; noms des salles |
| Capture annotée de flèches rouges | Image fournie par l'auteur du jeu | Usage du projet | Tracé du circuit « Tour d'honneur » |
| Dix photos des lieux (hall d'honneur, Salle des Actes, espace Gromaire, hall des étudiants, arcades, cour d'honneur, statue de Vauquelin, bibliothèque, buste de Pelletier), 23 décembre 2026 | Images fournies par l'auteur du jeu | **Licence à vérifier** : auteur des photos non précisé ; une photo du mur Gromaire vient de la CPU | Modèle de la pierre, des arcs, du mobilier et de la façade ; les tableaux du jeu en sont recadrés |
| Description écrite des parcours | Fournie par l'auteur du jeu | Usage du projet | Circuits « Rush au restaurant universitaire » et « Détente à la bibliothèque » |

## Bibliothèques, matières et ciel

| Nom et lien | Type | Licence | Rôle et dépendances |
|---|---|---|---|
| [Three.js r160](https://github.com/mrdoob/three.js) | Bibliothèque JavaScript | MIT (vérifiée) | Rendu WebGL ; chargée depuis jsDelivr par `game.html` |
| [Poly Haven — textures](https://polyhaven.com/license) : `painted_plaster_wall`, `oak_wood_planks`, `wood_planks`, `large_grey_tiles`, `leafy_grass`, `gravel_floor`, `marble_01`, et celles du témoin (`large_sandstone_blocks_01`, `concrete_wall_008`, `grey_roof_01`, `bark_platanus`) | Matières photo | CC0 (vérifiée) | Murs, parquets, planches, dalles, herbe, gravier, marbre, pierre, toits, écorce |
| [Poly Haven — Solitude Night](https://polyhaven.com/a/solitude_night) | Ciel panoramique | CC0 (vérifiée) | `nuit/ciel.webp` |
| [hanshuo123i/polyhaven-textures-1k](https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k) | Dataset Hugging Face | Aucune licence indiquée sur le dépôt ; contenu Poly Haven en CC0 | Copie d'où les textures ont été téléchargées |
| [Playfair Display](https://fontsource.org/fonts/playfair-display), [Orbitron](https://fontsource.org/fonts/orbitron), [Oswald](https://fontsource.org/fonts/oswald) | Polices (Fontsource) | OFL 1.1 (vérifiée) | Plaques et panneaux dessinés dans l'image `atlas` |

## Objets 3D

Scans et modèles publiés sur Sketchfab, téléchargés par [Objaverse](https://huggingface.co/datasets/allenai/objaverse) (dataset Hugging Face). La licence est celle indiquée pour chaque objet dans ce dataset. **CC-BY : les auteurs doivent rester cités si le jeu est diffusé.** Tous ont été allégés et leurs couleurs refaites.

| Nom et lien | Auteur | Licence | Rôle |
|---|---|---|---|
| [Hygieia](https://sketchfab.com/3d-models/c339fb40190a45ca8d5e09fc7adb85aa) | Virtual Museums of Małopolska | CC0 | Groupes sculptés de la façade de la cour |
| [Buste d'Auguste couronné de chêne](https://sketchfab.com/3d-models/6ccc01ad1cda47f3b2511ef6fbf07e0b) | Musée Saint-Raymond | CC0 | Bustes, médaillons de la façade |
| [Buste cuirassé de Marc Aurèle âgé](https://sketchfab.com/3d-models/a7e0a77f81f74c80b15ba64164e14c03) | Musée Saint-Raymond | CC0 | Bustes, médaillons, tête de l'orateur drapé |
| [Bust of a rhetorician](https://sketchfab.com/3d-models/6a08e5177c594f13b9da79c59287f1f3) | Geoffrey Marchal | CC-BY | Bustes, médaillons, têtes de Vauquelin, de Parmentier et du professeur en robe |
| [Chandelier lowpoly](https://sketchfab.com/3d-models/e7a99b9024904ce3ac60c8831acd0418) | Vyacheslav_SD | CC-BY | Lustres |
| [Vintage lamp post](https://sketchfab.com/3d-models/56f6dcb3865144cd84e049ca6a736fae) | dasmodal | CC-BY | Lampadaires du jardin |
| [Park Bench](https://sketchfab.com/3d-models/84426d6537ac4cdc837d602ccabe7036) | DutraBR98 | CC-BY | Bancs |
| [Fire Extinguisher](https://sketchfab.com/3d-models/5676b179b3b744c0aaae53a3dcea2300) | Loïc | CC-BY | Extincteurs |

## Statues, véhicules, livres et mobilier

Vauquelin, Parmentier, les deux statues en robe et la souche de bronze ont été sculptés par programme d'après les photos ; seules les têtes viennent des scans ci-dessus. Ce sont des interprétations, pas des copies des œuvres. **Auteurs des originaux à vérifier** ([François Stahly et Parvine Curie](https://u-paris.fr/bibliotheques/faculte-pharmacie-paris-140-ans/) sont cités parmi les sculpteurs présents à la faculté).

Les six véhicules, leurs pilotes et leur habillage, le mobilier du restaurant, les rayonnages et les livres de la bibliothèque ont été modelés par programme pour ce jeu (`atelier/decor`). Aucun modèle extérieur n'a été repris. Les inscriptions sont dessinées avec les polices citées plus haut.

## Vrais tableaux de la faculté

Recadrés et redressés à partir des photos fournies. Les parties cachées par une colonne, une rampe ou une statue ont été complétées par calcul : ce ne sont pas des reproductions fidèles.

| Fichier | Œuvre et auteur | Droits |
|---|---|---|
| `gromaire_zoologie.jpg`, `gromaire_chimiste.jpg`, `gromaire_plantes.jpg` | Trois des cinq tableaux de [Marcel Gromaire](https://pharmacie.u-paris.fr/marcel-gromaire/) (1892-1971), commande de 1937. Titres attribués d'après les sujets : *La Zoologie médicale*, *Le Chimiste*, *Les Plantes médicinales* | **Protégés en France jusqu'à fin 2041.** Accord nécessaire avant une diffusion publique |
| `actes_convalescence.jpg`, `actes_malade.jpg` | Panneaux d'[Albert Besnard](https://www.lequotidiendupharmacien.fr/exercice-pro/la-faculte-de-pharmacie-ce-tresor-meconnu) (1849-1934), hall d'honneur | Domaine public ; droits de la photo à vérifier |
| `etudiants_dissection.jpg`, `etudiants_officine.jpg` | Peintures du hall des étudiants, **auteur à confirmer** : [Jacques Despierre](https://u-paris.fr/bibliotheques/faculte-pharmacie-paris-140-ans/) (1912-1995) ou Charles Dufresne (1876-1938), tous deux cités par l'université ; tes notes de Pharma of the Dead retiennent Dufresne | Despierre : protégées jusqu'à fin 2065, accord nécessaire avant une diffusion publique. Dufresne : durée légale écoulée, à vérifier |

## Tableaux et affiches provisoires

| Fichier | Contenu | Licence |
|---|---|---|
| `hall_nord_1.jpg`, `escalier_nord_est.jpg` | [Cider](https://www.metmuseum.org/art/collection/search/437345), Pierre Puvis de Chavannes | CC0, Open Access du Met |
| `hall_nord_2.jpg` | [Ludus pro patria](https://www.metmuseum.org/art/collection/search/437347), Pierre Puvis de Chavannes | CC0, Open Access du Met |
| `affiche_quinine.jpg`, `affiche_codeine.jpg`, `affiche_fluor.jpg` | Affiches dessinées pour le jeu, à la place des tableaux du mur nord de l'espace Gromaire. Dates : [quinine, 1820](https://www.universalis.fr/encyclopedie/joseph-bienaime-caventou/2-l-isolement-de-la-quinine-et-la-lutte-contre-le-paludisme/) ; [codéine, 1832](https://en.wikipedia.org/wiki/Pierre_Jean_Robiquet) ; [fluor, 1886, et prix Nobel 1906](https://www.lequotidiendupharmacien.fr/services/evenements/henri-moissan-1852-1907-les-diamants-sont-eternels) | Création du projet |

Les tableaux du Met ont été téléchargés depuis le dataset Hugging Face [metmuseum/openaccess](https://huggingface.co/datasets/metmuseum/openaccess).

## Tableaux noirs et décor des trois nouveaux circuits

Plantes, serres, gradins, verrerie, avions de papier, voitures garées et portail ont été modelés par programme pour ce jeu (`atelier/circuits`). Aucun modèle extérieur n'a été repris.

| Texte affiché | Source | Vérifié |
|---|---|---|
| Moissan : fluor isolé le 26 juin 1886 par électrolyse du fluorure d'hydrogène | [Société chimique de France, C. Viel](https://new.societechimiquedefrance.fr/wp-content/uploads/2019/12/2006-301-302-octnov-Viel-p.8.pdf) | Oui |
| Guignard : double fécondation, 1899 | [Encyclopedia.com](https://www.encyclopedia.com/science/dictionaries-thesauruses-pictures-and-press-releases/guignard-jean-louis-leon), [Wikipédia](https://en.wikipedia.org/wiki/L%C3%A9on_Guignard) | Oui. L'espèce étudiée n'est pas affichée : les sources lues ne s'accordent pas |

## Outils

| Nom et lien | Type | Licence | Rôle |
|---|---|---|---|
| [Blender 5.3 (module `bpy`)](https://pypi.org/project/bpy/) | Outil | GPL ; ne s'applique pas aux images produites | Calcul de la lumière |
| [Open Image Denoise](https://github.com/RenderKit/oidn) | Outil | Apache 2.0 | Nettoyage du grain dans la lumière calculée |
| [scikit-image](https://scikit-image.org) | Outil | BSD 3 clauses (vérifiée) | Surfaces des véhicules et des statues à partir des volumes |
| [OpenCV](https://opencv.org) | Outil | Apache 2.0 (à vérifier) | Redressement des tableaux photographiés |
| [RDKit](https://github.com/rdkit/rdkit) | Outil | BSD 3 clauses (à vérifier) | Dessin des molécules des affiches |
| [Shapely](https://github.com/shapely/shapely) et [mapbox_earcut](https://github.com/skogler/mapbox_earcut_python) | Outils | BSD 3 clauses, ISC (à vérifier) | Inscriptions en relief |
| [fast-simplification](https://github.com/pyvista/fast-simplification) | Outil | MIT (vérifiée) | Allègement des modèles |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | Outil | MIT (vérifiée) | Décor simplifié de la version téléphone (`atelier/salle/alleger.mjs`) |
| [Miniflare](https://github.com/cloudflare/workers-sdk) | Outil | MIT (vérifiée) | Essais : exécute le vrai relais sur l'ordinateur. Non livré avec le jeu |
| [rectpack](https://github.com/secnot/rectpack) | Outil | Apache 2.0 (vérifiée) | Rangement des habillages dans une seule image |

## Consulté, ou retiré du jeu

| Nom et lien | Licence | Raison |
|---|---|---|
| [pmndrs/racing-game](https://github.com/pmndrs/racing-game) | MIT | Exemple de jeu de voitures en Three.js ; aucun code repris |
| [Kart Chaos](https://discourse.threejs.org/t/kart-chaos-browser-kart-racer-with-online-multiplayer/95309), [multiplayer-racer](https://awesome.ecosyste.ms/projects/github.com%2Fcdilga%2Fmultiplayer-racer) | Licence à vérifier | Autres courses à plusieurs dans le navigateur, repérées pour comparaison ; pages non étudiées, aucun code repris |
| Scans [Venus de Milo](https://sketchfab.com/3d-models/2983d92ac4e744f485492580ca7629f2), [Cupid and Hygieia](https://sketchfab.com/3d-models/b8d4bde0991c409c8a0ed81d07381de7), [Young man](https://sketchfab.com/3d-models/d34d277d63e14bdda7229c5fdb530f9f), [Corinthian Pillar Pedestal](https://sketchfab.com/3d-models/3f5afc34f74c40b28a072a46281b6321) | CC0 ou CC-BY | Remplacés par les statues et les chapiteaux modelés d'après les photos |
