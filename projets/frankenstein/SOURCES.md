# Sources

| Nom et lien | Type | Licence | Rôle |
|---|---|---|---|
| [Three.js r180](https://github.com/mrdoob/three.js) | bibliothèque (npm `three@0.180.0`) | MIT | Rendu 3D. Embarqué dans `public/js/three-r180.min.js` (avec RoundedBoxGeometry et BufferGeometryUtils) |
| [IM Fell English / SC](https://fontsource.org/fonts/im-fell-english) | police (`@fontsource` 5.3.1) | OFL 1.1 | Titres et lettres |
| [JetBrains Mono](https://fontsource.org/fonts/jetbrains-mono) | police (`@fontsource` 5.3.1) | OFL 1.1 | Chiffres et petites mentions |
| *Frankenstein*, Mary Shelley, 1818 | roman | domaine public | Univers. Les lettres de Walton du jeu sont des textes originaux inspirés du récit |

Modèles, textures, sons et musique : générés par le code du projet. Aucun fichier tiers.

Refaire le fichier Three.js : `npx esbuild sources/three-entree.js --bundle --minify --format=iife --outfile=public/js/three-r180.min.js`
(après `npm i three180@npm:three@0.180.0 esbuild`).
