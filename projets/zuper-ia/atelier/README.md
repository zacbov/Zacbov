# Atelier — agent autonome

Tu décris un projet dans l'app Routeur IA. L'agent le découpe en étapes, écrit les fichiers, les ouvre dans un vrai navigateur, corrige les erreurs et recommence jusqu'à la fin.

```mermaid
flowchart LR
  A[App Routeur IA] -->|demande| W[Worker Cloudflare]
  W -->|écrit la demande| D[(Dépôt atelier)]
  C[Cron Cloudflare] -->|ping| G[GitHub Actions]
  W -->|lancer| G
  G --> P[Planifier] --> E[Écrire une étape] --> T{Test dans Chromium}
  T -->|erreur| R[Réparer] --> T
  T -->|pire qu'avant| B[Revenir en arrière]
  T -->|bon| D
  E <-->|modèles gratuits| W
  D -->|avancement| A
```

## Installation

1. **Crée le dépôt** `atelier` sur GitHub (public) et envoie tout le contenu de ce dossier, y compris `.github`.
2. **Secrets du dépôt** : Settings → Secrets and variables → Actions
   - `WORKER_URL` : `https://routeur-ia-proxy.zacharybov.workers.dev`
   - `APP_SECRET` : le mot de passe de ton Worker
3. **Jeton GitHub** : [nouveau jeton « fine-grained »](https://github.com/settings/personal-access-tokens/new), limité à `atelier` (et `workplace` si tu veux aussi le ping), droits *Contents* et *Actions* en lecture et écriture.
4. **Worker** : déploie `worker-v4.9.js`, puis Settings → Variables and Secrets
   - secret `GITHUB_TOKEN` : le jeton de l'étape 3
   - variable `ATELIER_REPO` : `zacbov/atelier`
   - variable facultative `PING_WORKFLOWS` : `zacbov/workplace/plan.yml`
5. **Ping** : dans le Worker, Settings → Triggers → Cron Triggers, ajoute `*/30 * * * *`.
6. **Voir les projets en ligne** : dans le dépôt, Settings → Pages → Deploy from a branch → `main`, dossier `/ (root)`.

## Où sont les choses

| Chemin | Rôle |
|---|---|
| `agent/reglages.mjs` | nombre d'étapes par passage, essais, ordre des moteurs |
| `AGENTS.md` | consignes permanentes de l'agent |
| `chantiers/<nom>/` | demande, avancement, journal, capture d'écran |
| `projets/<nom>/` | le projet lui-même |

## Limites

- L'agent ouvre les pages web dans un navigateur. Pour du Python, il contrôle seulement la syntaxe, il n'exécute pas.
- Il ne peut écrire que dans `projets/<nom>/`, et jamais toucher aux workflows.
- La vitesse dépend des quotas gratuits. Quand ils sont vides, il s'arrête et reprend au passage suivant.
- En dépôt privé, GitHub limite les minutes gratuites : espace alors le cron (toutes les 2 heures par exemple).
