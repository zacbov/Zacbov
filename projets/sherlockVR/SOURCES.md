# Sources

| Nom et lien | Type | Licence | Rôle et dépendances |
|---|---|---|---|
| [three.js 0.160.0](https://github.com/mrdoob/three.js) | Bibliothèque (chargée via jsDelivr) | MIT (licence à revérifier sur le dépôt) | Rendu 3D et WebXR, avec `VRButton` et `ARButton` |
| [Cloudflare Workers et Durable Objects](https://developers.cloudflare.com/durable-objects/) | API / hébergement | Conditions de service Cloudflare | Relais WebSocket entre casque et téléphone ; outil `wrangler` |
| [ws](https://github.com/websockets/ws) | Bibliothèque (ancien relais Node, facultatif) | MIT (à revérifier) | `relay-server.js` |

```mermaid
flowchart LR
  T[Téléphone AR - Watson] <--> W[Worker Cloudflare : une salle par code]
  W <--> C[Quest 3 VR - Holmes]
```
