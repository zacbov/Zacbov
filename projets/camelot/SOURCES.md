# Sources et licences

Chaque ressource externe utilisée ou envisagée, avec sa licence et son rôle. « Licence à vérifier » signifie que je n'ai pas pu la confirmer depuis le projet.

## Vérifiées pendant les sessions

### Three.js
- Lien : https://threejs.org · dépôt https://github.com/mrdoob/three.js
- Type : bibliothèque (dépendance npm `three` ^0.180.0)
- Licence : MIT
- Rôle : moteur 3D du jeu, et `GLTFLoader` pour les modèles importés (`three/examples/jsm/loaders/GLTFLoader.js`).

### ProcThreeTree (TreeGen Studio, ThreeJSTreeGen), par SamG-Coder
- Lien : https://github.com/SamG-Coder/ProcThreeTree · éditeur en ligne https://samg-coder.github.io/ProcThreeTree/
- Type : dépôt GitHub (générateur procédural d'arbres, arbustes, graminées, fleurs et rochers pour Three.js, version 2.7.0).
- Licence : MIT, texte du fichier `LICENSE` relu dans l'archive fournie : « Copyright (c) 2026 SamG-Coder and contributors ». Le dépôt précise que les dépendances qu'il embarque conservent leurs propres licences (voir `studies/NOTICE.md` de l'archive d'origine). Le fichier `LICENSE` est copié dans `src/vendor/procthreetree/`.
- Rôle, trois usages :
  1. **Arbres (code copié, non modifié)** : la fermeture des imports de `src/forest/model.js` (87 fichiers, `createForestModel`) est dans `src/vendor/procthreetree/`. `src/render/procTrees.ts` génère huit espèces de la Bretagne (chêne pédonculé et sessile, hêtre, bouleau, pin sylvestre, orme des montagnes, aulne, saule marsault) à bas niveau de détail, puis les sème en maillages instanciés avec le vent du générateur. Poids du générateur dans le fichier : environ 0,6 Mo minifié ; `CAMELOT_SANS_ARBRES=1 npm run build` le retire.
  2. **Rochers (données)** : les préréglages de `rocks.js` (nom, famille, motif, couleurs, rondeur, fractures, litage, porosité, rugosité, lichen) sont la source du catalogue `src/game/camelot-rocks.ts` (neuf roches de Bretagne) ; la géométrie est calculée par du code écrit pour Camelot.
  3. **Modèles GLB exportés** (facultatif) : lus par `src/render/modelLibrary.ts` depuis `jeu/assets/models/`.
- Dépendances associées : `three` (ici ≥ 0.180 ; le dépôt demande ^0.187.0, donc à vérifier au premier lancement) et `three/addons/utils/BufferGeometryUtils.js`.

### Textes arthuriens (domaine public)
- Geoffroy de Monmouth, *Historia regum Britanniae* (vers 1136) ; Wace, *Roman de Brut* ; Chrétien de Troyes (*Érec et Énide*, *Yvain*, *Lancelot*, *Perceval*) ; Robert de Boron ; le cycle de la Vulgate (*Lancelot-Graal*) ; Thomas Malory, *Le Morte d'Arthur* (1485) ; *Sir Gauvain et le Chevalier vert* (vers 1400) ; les Mabinogion (traduction de lady Charlotte Guest, 1849).
- Type : textes. Licence : domaine public. Rôle : personnages, épisodes, reliques, fêtes et tournois du jeu (les 160 épisodes sont écrits pour Camelot, sans reprendre de traduction moderne).
- À éviter : les adaptations modernes (romans du XXᵉ siècle, films, séries), qui restent protégées.

## Fournies avec le projet

### La Fabrique (`src/vendor/fabrique.js`) et `Vitrine_Fabrique.html`
- Type : bibliothèque d'objets 3D procéduraux (143 objets), fournie par le commanditaire ; la Vitrine embarque la même bibliothèque.
- Licence : à vérifier (aucune mention de licence trouvée dans le fichier fourni).
- Rôle : bâtiments, objets (épée, bouclier, mur de pierre, tour ronde, tabouret…), personnages et effets du jeu.

### Polices Manus (`jeu/fonts/ManusCC0-*.ttf`)
- Type : polices intégrées en base64 au fichier HTML unique.
- Licence : CC0 d'après le fichier `jeu/fonts/ManusCC0-LICENSE.txt` livré avec elles et leur nom (texte du fichier non relu ici en entier).
- Rôle : titres et textes de l'interface.
