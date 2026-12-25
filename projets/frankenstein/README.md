# Frankenstein's Lab

Jeu coopératif de 1 à 4 joueurs : un grand écran, des téléphones comme manettes.

```
worker/   → le relais (Cloudflare Worker)       : worker.js, wrangler.toml
public/   → les pages à mettre en ligne (Pages) : index.html, controller.html, js/, polices/
tests/    → partie réelle automatisée (à ne pas mettre en ligne)
```

## Mettre en ligne

**1. Le relais.** Il n'a changé que de détails ; ton relais actuel fonctionne aussi avec les nouvelles pages.

```
cd worker
npx wrangler deploy
```

Lance la commande **depuis `worker/`**, jamais depuis la racine : sinon Wrangler crée un autre Worker sans salon.

**2. Les pages.** Envoie tout le dossier, pas seulement les deux fichiers HTML.

```
cd ../public
npx wrangler pages deploy . --project-name frankenstein-lab
```

L'adresse du relais est écrite en haut d'`index.html` et de `controller.html` (`RELAY_PAR_DEFAUT`).

## Comment ça circule

```mermaid
flowchart LR
  T[Téléphones<br>controller.html] -- stick, A, B --> W[Relais<br>worker/]
  W --> E[Grand écran<br>index.html]
  E -- libellés, vibrations, scores --> W
  W --> T
  E --> J[jeu.js : règles] --> M[modeles.js + monde.js] --> R[rendu.js : image]
```

## Touches du grand écran

| Touche | Effet | Touche | Effet |
|---|---|---|---|
| Entrée | lancer | V | qualité : élevée, moyenne, économe |
| ← → | chapitre | C | caméra fixe ou qui suit |
| T | joueur au clavier (ZQSD, Espace = A, E = B) | N | musique |
| Échap | retour à la sélection | M, −, + | son |
| F2 | infos de débogage | | |

Réglages faciles (durée, difficulté, luminosité, volumes) : en bas d'`index.html`, commentés un par un.
Couper un effet pour comparer : `?ao=0`, `?bloom=0`, `?brume=0`, `?adapt=0`, `?qualite=economie`.
