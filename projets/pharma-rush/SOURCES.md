# Sources de Pharma Rush v8

Le jeu tient dans un seul fichier et ne charge rien depuis internet. Dessins, sons et musique sont fabriqués par le code du jeu.

## Ressources intégrées

| Nom et lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| [Young Serif](https://github.com/noirblancrouge/YoungSerif) | Police, paquet npm `@fontsource/young-serif` | SIL Open Font License 1.1 (vérifiée dans le paquet) | Titres | Aucune, intégrée au fichier |
| [Red Hat Mono](https://github.com/RedHatOfficial/RedHatFont) | Police, paquet npm `@fontsource/red-hat-mono` | SIL Open Font License 1.1 | Textes et chiffres | Aucune, intégrée au fichier |

La licence OFL permet d'intégrer et de diffuser ces polices, y compris dans un cours. Elle interdit seulement de les vendre seules.

## Inspiration (rien n'a été copié)

| Nom et lien | Type | Ce qui a servi |
|---|---|---|
| The King is Watching (Hypnohead) | Jeu commercial | Principes de jeu : regard, plans à usage unique, prévisions au choix |
| [Guide des bâtiments](https://gameplay.tips/guides/the-king-is-watching-all-buildings-and-upgrades-guide.html) | Guide | Ordres de grandeur des coûts et des cycles |
| [Guide du débutant](https://steamcommunity.com/sharedfiles/filedetails/?id=3535016247) | Guide | Épuisement des bâtiments, améliorations permanentes |

Aucun dessin, son, texte ni code du jeu d'origine n'est utilisé.

## Fonctionnement

```mermaid
flowchart LR
  R[Regard] --> A[Stations de ressources]
  A --> S[Eau, plantes, molécules, flacons, visas]
  S --> B[Stations de médicaments]
  R --> B
  B --> T[Tapis roulant] --> V[Vitrine]
  V --> P[Pharmaciens] --> F[File de patients]
  F -->|soignés| E[Recette] --> U[Regard plus large, pharmaciens, vitrine]
  U --> R
  F -->|fâchés| Q[Réputation en baisse]
```
