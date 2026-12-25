# Sources et dépendances

Ressources externes utilisées dans ce projet (licence à vérifier avant toute redistribution quand c'est indiqué).

| Nom et lien | Type | Licence | Rôle dans le projet |
|---|---|---|---|
| [ProcThreeTree / TreeGen](https://github.com/SamG-Coder/ProcThreeTree) (SamG-Coder, v2.7.0) | Dépôt GitHub, bibliothèque | MIT (copie dans `vendor/treegen/LICENSE`) | Génère à pleine qualité arbres, arbustes, fougères, fleurs et cultures avec textures (feuillage, écorce). On en importe les modules `rules`, `grow`, `maps` et `catalog` (76 fichiers, `vendor/treegen/`), sans `tree.js` ni `bark-shader.js` (WebGL). Pont : `treegen-bridge.js`, table : `treegen-map.js`. |
| [EZ-Tree](https://github.com/dgreenheck/ez-tree) (Daniel Greenheck) | Dépôt GitHub, bibliothèque | MIT | Arbres de fond du jardin (`eztree/`, `garden.js`). |
| [three.js](https://github.com/mrdoob/three.js) (commit `4f5d6bc`) | Bibliothèque | MIT | Rendu WebGPU/WebGL, matériaux TSL, chargeurs (`index.html`, importmap). |
| `Plantes.json` (fourni par l'utilisateur) | Jeu de données | Propriété de l'utilisateur | Source des plantes, fiches, descriptions botaniques (`plantes-json.js`, `fiches-json.js`, `detail.js`). |
| [MouseBio_3D](https://qasim-hussain-code.github.io/MouseBio_3D/) (qasim-hussain-code), modèle « living mouse » | Modèle 3D (glb) | **Licence à vérifier** | Extérieur de la souris du jardin (`assets/souris.glb`, `scripts/build_souris.py`). |
| Décodeur Draco (gstatic.com, `three/addons/loaders/DRACOLoader`) | Bibliothèque, chargée à l'exécution | Licence à vérifier | Décompression des fleurs `assets/flower_*.glb`. |

Dépendances associées : TreeGen exige `three` (même version que le projet) et `three/addons/utils/BufferGeometryUtils.js`.
