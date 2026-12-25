# PharmaVille — état au 25 décembre 2026

**À déposer sur le portail :** `index.html` dans `projets/pharmaville/`. Un seul fichier, 4,8 Mo. Internet n'est utile que pour le 1 contre 1.

```mermaid
flowchart LR
  A[Joueur, IA ou invité] -->|action| B[jeu.js : règles]
  B -->|événements| C[partie.js : mise en scène]
  C --> D[ville.js et vue.js : 3D]
  C --> E[interface.js]
  B <-->|état publié par l'hôte| F[(Firestore rooms)]
```

## Modifier
- Réglages commentés : `src/reglages.js`. Cartes, prix et textes : `src/cartes.js`.
- Reconstruire : `python3 construire.py`. Tester : `python3 essai.py` et `node atelier/regles.mjs`.

## Changements de règles par rapport à la version d'août
- Un seul remplacement de carte par tour (`remplacementsParTour: 99` pour l'ancien comportement).
- Le tour se termine seul après un achat (`finAuto: false` pour l'ancien comportement).
- IA difficile réécrite.

## Vérifié (Chromium, rendu logiciel, sans carte graphique)
- 6 000 parties IA contre IA : argent conservé, aucune partie bloquée.
- Partie entière contre l'IA, reprise après rechargement, partie entière en ligne avec un **faux** Firestore.
- Affichage ordinateur, téléphone debout et couché (tailles simulées).

## Non vérifié
- Fluidité sur une vraie carte graphique et sur de vrais téléphones ; Safari et Firefox.
- 1 contre 1 avec le vrai projet Firebase ; écoute des sons.

## Limite
- L'île montre 48 bâtiments par joueur. Au-delà, les cartes comptent mais ne sont plus dessinées.

## Questions ouvertes
1. Gare de tri : les deux dés sont obligatoires. Laisser choisir un ou deux dés ?
2. Tour de pharmacovigilance : la relance s'ajoute aux gains du premier lancer. La faire remplacer ?
