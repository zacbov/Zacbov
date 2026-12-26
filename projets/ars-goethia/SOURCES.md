# Sources

| Nom et lien | Type | Licence | Rôle |
|---|---|---|---|
| [three.js r128](https://github.com/mrdoob/three.js/tree/r128) | Bibliothèque | MIT | Rendu, embarqué dans le fichier |
| [Fontsource : Almendra, Almendra SC, Cutive Mono](https://fontsource.org) | Polices | OFL 1.1 | Interface, embarquées |
| Lemegeton (Ars Goetia) | Texte | Domaine public | Noms, rangs, apparences |
| Images des sceaux (`src/sceaux.json`) | Données du fichier fourni | Licence à vérifier : origine non indiquée | Sceaux des 72 démons |

```mermaid
flowchart LR
  T[Titre] --> P[Lier des démons]
  P --> V[Vague]
  V -->|appel anticipé, prime d'âmes| V
  V --> A[Améliorer, pièges, légions]
  A --> R[Relique toutes les 2 vagues]
  R --> V
  V --> B[Boss, vague 9]
  B --> G[Le démon rejoint le grimoire]
  G --> T
```
