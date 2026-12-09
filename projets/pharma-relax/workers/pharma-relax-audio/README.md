# pharma-relax-audio

Relais Xeno-canto pour PharmaRelax. Ajoute l'en-tête CORS qui manque aux fichiers de Xeno-canto, pour que
le chant soit spatialisé (il vient de la branche), que le bec suive le vrai chant, et que le sonogramme
de la fiche se charge sans proxy tiers.

Adresse : **https://pharma-relax-audio.zacharybov.workers.dev/**

## Déployer — option 1 : tableau de bord (sans rien installer)

1. dash.cloudflare.com → **Workers & Pages** → **Créer** → **Créer un Worker**
2. Nom : `pharma-relax-audio` → **Déployer**
3. **Modifier le code** → remplacer tout par le contenu de `src/index.js` → **Déployer**

## Déployer — option 2 : ligne de commande

```bash
cd pharma-relax-audio
npm install
npx wrangler login
npm run deploy
```

## Vérifier

- Ouvrir https://pharma-relax-audio.zacharybov.workers.dev/ → le texte « pharma-relax-audio : relais Xeno-canto… » s'affiche.
- Ouvrir PharmaRelax : la console ne montre plus d'erreur « blocked by CORS policy » sur `xeno-canto.org/…/download`,
  et la fiche n'appelle plus `images.weserv.nl`.
- Test hors ligne du code : `node test.mjs`

## Sécurité et quotas

- Ne relaie que `xeno-canto.org`, et seulement pour les pages listées dans `ALLOWED_ORIGINS`
  (`https://zacbov.github.io` + localhost). Une autre URL de site → ajoutez-la à cette liste.
- Offre gratuite Cloudflare : 100 000 requêtes par jour. Chaque oiseau coûte 2 requêtes (chant + sonogramme),
  mises en cache 7 jours.
- Si le Worker est en panne, PharmaRelax repasse tout seul en lecture simple du chant.
