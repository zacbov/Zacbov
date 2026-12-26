# Sources

Licences relevées dans les fichiers `package.json` et `LICENSE` des paquets installés le 26/12/2026.

| Nom et lien | Type | Licence | Rôle et dépendances |
|---|---|---|---|
| [three.js 0.180](https://github.com/mrdoob/three.js) | Bibliothèque | MIT | Rendu 3D et WebXR, embarqué dans les pages |
| Fabrique (`client/fabrique.js`) | Bibliothèque personnelle | Projet de Tice | Mobilier, matériaux, personnages |
| [Fontsource : IM Fell English, IM Fell English SC, Courier Prime, Pinyon Script, Reenie Beanie](https://fontsource.org) | Polices | OFL 1.1 | Interface et écritures du billet, embarquées |
| [Fontsource : Homemade Apple](https://fontsource.org/fonts/homemade-apple) | Police | Apache 2.0 | Écriture du suspect gaucher, embarquée |
| [esbuild](https://github.com/evanw/esbuild) | Outil | MIT | Assemblage des pages, absent du jeu livré |
| [IWER](https://github.com/meta-quest/immersive-web-emulation-runtime) | Outil de test | MIT | Émulateur Quest 3, absent du jeu livré |
| [Cloudflare Workers et Durable Objects](https://developers.cloudflare.com/durable-objects/) | Hébergement | Conditions Cloudflare | Relais entre Holmes et Watson |
| Personnages d'Arthur Conan Doyle | Textes | Domaine public à vérifier selon le pays | Noms et allusions ; textes du jeu originaux |

```mermaid
flowchart LR
  A[accueil.html] --> H[Holmes : écran, téléphone ou Quest]
  A --> W[Watson : dossiers et RA]
  W <--> R[Worker : une salle par code, graine et journal]
  R <--> H
  G[Graine] --> E[enquete.js : même affaire des deux côtés]
```
