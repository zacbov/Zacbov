# L'Enquête Miroir

Jeu d'enquête au 221B Baker Street. Seul sur ordinateur, téléphone ou casque ; à deux avec Watson sur son téléphone.

## Jouer
- `public/index-vr.html` : **Holmes**. Souris ou doigt (glisser pour regarder, toucher pour marcher ou examiner), ZQSD ou flèches, manette, casque Quest. Le mode solo marche sans réseau.
- `public/index-ar.html` : **Watson**. Affiche le code de salle et garde les dossiers ; réalité augmentée si l'appareil la permet.
- `public/accueil.html` : choix du rôle.

Paramètres d'adresse : `?q=basse|moyenne|haute`, `?dyn=0` (finesse fixe), `?graine=42` (affaire fixe, en solo), `?code=1234`.

## Règle
Quatre indices donnent chacun un fait. Un seul suspect réunit les quatre. À deux, Holmes voit les faits et Watson les dossiers : il faut se parler.

## Modifier
`npm install`, éditer `client/`, puis `npm run build` et `npm test`.

| Fichier | Rôle |
|---|---|
| `client/enquete.js` | Suspects, traits, difficultés (règles pures, testées) |
| `client/piece.js` | Salon, lumières, météo (`RENDU`) |
| `client/examen.js` | Les quatre examens à l'écran |
| `client/casque.js` | Palais mental aux manettes (tolérances en tête) |
| `client/watson.js` | Page de Watson |
| `client/son.js` | Sons synthétisés (`VOLUMES`) |
| `src/session.js` | Relais Cloudflare |

## Déployer
`npm run deploy` publie le relais et les pages ensemble. Holmes et Watson doivent venir de la **même version** : l'ancienne page de l'un ne comprend pas la nouvelle de l'autre.
