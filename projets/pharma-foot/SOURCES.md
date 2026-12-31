# Sources

## Utilisées

| Nom et lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) 0.180 | Bibliothèque | MIT | Rendu 3D, embarquée dans `public/index.html` | aucune |
| [esbuild](https://github.com/evanw/esbuild) 0.28 | Outil | MIT | Assemblage, absent du jeu livré | aucune |
| [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif), [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono) | Polices Google Fonts | SIL OFL 1.1 | Interface | chargées en ligne |
| [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu/) | Base de captures de mouvement (HF/GitHub : [conversion BVH](https://github.com/una-dinosauria/cmu-mocap) de B. Hahne) | **Libre, usage commercial compris** ; mention demandée, voir plus bas — vérifiée | Course, frappes, passe, rotation, feintes, chute, sauts, lancer du gardien (15 extraits) | `tools/modele/captures.py` |
| [MakeHuman](https://github.com/makehumancommunity/makehuman) : corps, morphologies, poids d'os | Données 3D | **CC0 1.0** pour les données — vérifiée. Le code du logiciel est en AGPL : **aucune ligne reprise** | Corps des joueurs, habillé et réduit à 9 800 triangles | `tools/modele/corps.py` |
| numpy, scipy, [fast-simplification](https://github.com/pyvista/fast-simplification) | Outils Python | BSD, BSD, MIT (licence à vérifier) | Préparation du modèle, absents du jeu livré | aucune |
| Web Speech API | API du navigateur | sans objet | Voix du commentateur | voix françaises du système |

Mention demandée par le CMU : « The data used in this project was obtained from
mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. »
Elle figure aussi dans le salon du jeu.

| Extrait CMU | Sert à | | Extrait CMU | Sert à |
|---|---|---|---|---|
| 10_01 | repos | | 78_17 | roulette |
| 35_01, 35_18, 16_55, 102_10 | marche, trot, course, sprint | | 78_20 | passement, double contact, élastico (buste) |
| 10_03, 10_06 | frappe, volée | | 16_08 | râteau |
| 10_02 | passe | | 91_59 | défenseur trompé |
| 16_03, 13_39 | tête, joie | | 90_18, 33_01 | chute, lancer du gardien |

Vêtements, chaussures, cheveux, textures, sons, chant de tribune et phrases : originaux,
faits pour ce projet. Tacle glissé, plongeon du gardien et bras levés restent des
poses faites main : aucune capture libre trouvée.

## Étudiées, rien de repris

| Nom et lien | Type | Licence | Usage |
|---|---|---|---|
| [nova-football-26](https://github.com/coco3271/nova-football-26) | Dépôt GitHub | **Aucune licence : tous droits réservés** | Idées de mécaniques seulement (receveur désigné, mémoire des boutons, rôles défensifs, angles de ralenti). Aucun code, modèle, son ni blason copié. |

## Pistes, à vérifier

| Nom et lien | Type | Licence | Intérêt |
|---|---|---|---|
| Captures de dribbles filmées ou captées | Jeu de données | Licence à vérifier | Aucune base libre de gestes techniques de football trouvée ; elle remplacerait les pieds calculés |
