# Sherlock VR/AR — Déploiement Cloudflare (Worker + Pages)

Cette approche remplace `Server/relay-server.js` (Node.js, à héberger toi-même)
par un **Worker Cloudflare** avec **Durable Objects** : HTTPS/WSS automatique,
pas de serveur à maintenir, quota gratuit largement suffisant pour un prototype.

## Pourquoi ça marche bien ici

- Un Durable Object = une instance isolée avec sa propre mémoire, adressée par
  un nom (ici le code de session). C'est exactement le modèle "une session =
  deux joueurs (ar + vr) qui partagent un état" qu'on avait avec `sessions`
  (une `Map`) dans le serveur Node — sauf que Cloudflare gère la distribution,
  la persistance du process et le HTTPS à ta place.
- Les Workers supportent nativement les connexions WebSocket entrantes, donc
  le protocole (mêmes types d'événements : `start_game`, `session_seed`,
  `clue_revealed_vr`, etc.) reste identique à celui déjà utilisé par les deux
  clients — aucun changement côté logique de jeu.

## 1. Déployer le Worker

Prérequis : un compte Cloudflare (gratuit) et Node.js installé en local.

```bash
cd cf-worker
npm install -g wrangler   # CLI officielle Cloudflare (une seule fois)
wrangler login             # ouvre une fenêtre de connexion Cloudflare
wrangler deploy
```

À la fin du déploiement, Wrangler affiche une URL du type :

```
https://sherlock-vr-relay.zacharybov.workers.dev
```

Note-la : c'est ton adresse de relais. Pour les WebSocket, remplace `https://`
par `wss://`.

## 2. Brancher les deux clients sur le Worker

Dans **les deux fichiers HTML** (`sherlock-ar-prototype-zone1.html` et
`sherlock-vr-client.html`), remplace la constante `RELAY_URL` par l'URL
obtenue à l'étape 1, en `wss://` :

```js
const RELAY_URL = "wss://sherlock-vr-relay.zacharybov.workers.dev";
```

## 3. Héberger les deux pages HTML (Cloudflare Pages)

Pas besoin de CLI pour cette partie :

1. Va sur [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Créer une application** → **Pages** → **Upload assets**
2. Glisse-dépose un dossier contenant les deux fichiers HTML (renomme
   éventuellement `sherlock-ar-prototype-zone1.html` en `index.html` si tu
   veux une URL racine propre, ou garde les deux noms et partage les deux
   liens séparément — un pour le téléphone, un pour le casque)
3. Cloudflare te donne une URL `https://xxxxx.pages.dev` — utilisable
   immédiatement sur téléphone (Chrome Android) et sur Quest 3 (son navigateur intégré)

## 4. Tester

1. Ouvre le lien `.pages.dev` du fichier AR sur ton téléphone
2. Ouvre le lien `.pages.dev` du fichier VR dans le navigateur du Quest 3
3. Choisis une difficulté côté téléphone — les deux appareils doivent se
   synchroniser via le Worker (vérifiable dans les logs Cloudflare : Workers
   & Pages → ton Worker → onglet **Logs**)

## Limites à connaître

- **Quota gratuit** : largement suffisant pour tester (100 000 requêtes/jour,
  Durable Objects inclus dans le plan gratuit avec quelques limites de temps
  de calcul) — pas un souci pour un prototype ou une partie entre amis
- **Une session = un couple ar/vr fixe** : si un troisième client se connecte
  avec le même code de session et le même rôle (ex: deux "vr"), le nouveau
  remplace l'ancien dans le Durable Object (pas de gestion de file d'attente)
- Je n'ai **pas pu déployer ni tester ce Worker moi-même** (pas d'accès à un
  compte Cloudflare depuis cet environnement) — la logique reproduit fidèlement
  celle du serveur Node déjà utilisé, et la syntaxe est validée, mais un test
  réel après déploiement reste à faire de ton côté
