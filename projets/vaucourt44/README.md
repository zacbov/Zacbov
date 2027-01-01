# Vaucourt 44

Jeu de tir à la première personne, seul avec des bots : deux camps, quatre missions, douze armes, un village normand et ses abords (160 m sur 120) le soir du 14 juin 1944.

| Mission | Règle |
|---|---|
| Conquête | Cinq points. Qui en tient le plus use la réserve adverse |
| Attaque | Vous prenez cinq secteurs dans l'ordre, avec une réserve comptée |
| Défense | La même chose, de l'autre côté |
| Mêlée | Sans points, première équipe à cinquante pertes |

`public/index.html` est le jeu complet en un seul fichier. Déploiement : `npx wrangler pages deploy public --project-name <nom>`
(supprimez d'abord `public/artefact.html`, qui est la même page préparée pour claude.ai).

## Fonctionnement

```mermaid
flowchart LR
  M[monde.js<br>le village] --> C[cuire.mjs<br>lumière indirecte et navigation]
  C --> L[soleil.sh<br>ombres du soleil]
  L --> R[res/]
  T[textures, ciel, sons, animations] --> R
  R --> A[assembler.mjs]
  S[src/*.js] --> A
  A --> H[index.html]
```

```mermaid
flowchart LR
  E[Entrées] --> J[Joueur]
  B[Bots : voir, décider, bouger, viser] --> G[Jeu : tirs, dégâts, points]
  J --> G
  G -->|événements| FX[Effets]
  G -->|événements| SO[Son]
  G -->|événements| HU[Interface]
  FX --> I[Image]
```

## Modifier

- **Sans rien réassembler** : le bloc `window.REGLAGES` dans `public/index.html` (durée, vitesse, recul, soleil, brume, image). Les couleurs de l'interface sont les variables `:root` au début du style.
- **Armes, classes, missions, adresse des bots** : `STATS`, `CLASSES`, `MODES`, `SECTEURS` et `NIVEAU` en tête de `src/jeu.js`.
- **Village** : `src/monde.js`. Ensuite, obligatoirement : `node outils/cuire.mjs 128 44` (un quart d'heure environ), puis `outils/soleil.sh` (Chrome requis, chemins à adapter en tête). Si la lumière cuite ne correspond plus au village, le jeu l'ignore et l'écrit dans la console.
- **Assembler** : `npm ci && npm run build`.

Paramètres d'adresse : `?stats=1` (images par seconde), `?q=bas|moyen|haut`, `?ao=0`, `?bloom=0`, `?vol=0`, `?dyn=0`, `?cuit=0` (sans les cartes de lumière).

## Soldats et armes

Modèles Sketchfab sous CC BY 4.0, listés dans `SOURCES.md` et dans Réglages, Crédits (à conserver si vous diffusez le jeu).

```mermaid
flowchart LR
  A[modeles-source, 18 fichiers GLB] --> B[outils/modeles3.py]
  B -->|pose, squelette, doigts, teintes, allègement| C[res/modeles.bin et mod_*.webp]
  C --> D[src/modeles.js] --> E[Jeu]
```

- Les fichiers d'origine ne sont pas dans l'archive (94 Mo) : `python3 outils/telecharger_modeles.py` les récupère.
- Teintes des uniformes : `faire_us()` et `faire_de()` dans `outils/modeles2.py`. Prises de main et lignes de mire : `REG` (même fichier) et `defs()` dans `outils/modeles3.py`. Puis `python3 outils/modeles3.py` et `npm run build`.

