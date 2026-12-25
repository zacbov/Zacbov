# Sources de L'Herbe rouge

## Utilisées dans le fichier livré

| Nom et lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| [three.js r188](https://github.com/mrdoob/three.js) | bibliothèque (npm), embarquée | MIT (lue dans le paquet) | rendu WebGL 2, lumière solaire à deux cascades d'ombres | aucune |
| *La Guerre des mondes*, H. G. Wells, 1898 | œuvre littéraire | domaine public (auteur mort en 1946) | univers : tripodes, herbe rouge, rayon ardent, fumée noire, Thunder Child | |

Tout le reste (modèles, matières, ciel, effets, musique, bruitages) est calculé par le code du jeu.

## Outils de fabrication, absents du fichier livré

| Nom et lien | Type | Licence | Rôle |
|---|---|---|---|
| [esbuild](https://github.com/evanw/esbuild) | outil npm | MIT (lue dans le paquet) | assemble les modules en un seul fichier |
| [Playwright](https://github.com/microsoft/playwright) | outil | Apache-2.0 (lue dans le paquet) | parties d'essai et captures dans Chrome |

## Examinées, non intégrées

| Nom et lien | Type | Licence | Remarque |
|---|---|---|---|
| `claude/fabrique.js` (votre projet) | bibliothèque maison | la vôtre | ses modèles coûtent 7 à 14 dessins chacun, trop pour 300 maisons ; un atelier plus léger a été écrit |
| [ambientCG](https://ambientcg.com) | textures | CC0, vérifiée le 25/12/2026 | pour remplir `textures/` |
| [MatSynth](https://huggingface.co/datasets/gvecchio/MatSynth) | dataset Hugging Face | CC0 et, pour une partie, CC-BY (crédit obligatoire), vérifiée le 25/12/2026 | pour remplir `textures/` |

## À vérifier

| Nom et lien | Type | Licence | Piste |
|---|---|---|---|
| [emnh/rts](https://github.com/emnh/rts) | dépôt GitHub | licence à vérifier | RTS Three.js, projet inachevé |
| [Poly Haven](https://polyhaven.com) | textures | licence à vérifier | autre source pour `textures/` |

## Fonctionnement

```mermaid
flowchart LR
  E[Clavier, souris, tactile, manette] --> R[Règles du jeu]
  R -->|positions| M[Modèles et foule]
  R -->|carte d'herbe et de vision| S[Sol, frondes, brouillard de guerre]
  R -->|événements| F[Particules, son, secousses]
  M --> I[Image HDR]
  S --> I
  F --> I
  I --> P[Occlusion, brume, halo, étalonnage, lissage]
  P --> X[Écran]
```

## Reconstruire

`npm install`, puis `node construire.mjs` : le résultat est dans `dist/herbe-rouge.html`.
