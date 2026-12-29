# Pharma-Golf

Golf à 1-4 joueurs dans la faculté. Le jeu s'affiche sur un grand écran, chaque téléphone est un club.

| Dossier | Contenu | Où il va |
|---|---|---|
| `page/` | Le jeu (`index.html`) et la manette (`manette.html`) | Cloudflare Pages |
| `relais/` | Le relais entre l'écran et les téléphones | Cloudflare Workers |
| `atelier/` | Contrôle automatique des trous. Ne sert pas à jouer | Nulle part |

## Mettre en ligne

Il faut [Node.js](https://nodejs.org) 22 ou plus. La première commande ouvre le navigateur pour se connecter à Cloudflare.

**1. Le relais** (remplace le « Hello World! » actuel)

```bash
cd relais
npx wrangler login
npx wrangler deploy
```

Vérification : https://pharma-golf.tice-pharma.workers.dev/ doit afficher « Relais Pharma-Golf : en marche. »

**2. La page**

```bash
cd page
npx wrangler pages project create pharma-golf --production-branch main   # la première fois seulement
npx wrangler pages deploy . --project-name pharma-golf --branch main
```

Wrangler affiche l'adresse de la page à la fin. Il faut une adresse en `https` : sans elle, les téléphones refusent l'accès au gyroscope. Un double-clic sur `index.html` ne suffit pas.

## Jouer

1. Ouvrir la page sur le grand écran et choisir un parcours.
2. Chaque joueur scanne le même QR code, écrit son nom et touche « Prendre mon club ». Sur iPhone, accepter l'accès aux mouvements.
3. Tenir le téléphone comme un manche, **le haut vers le sol**. L'écran peut être tourné dans n'importe quel sens, droitier ou gaucher.
4. À son tour : viser avec ◀ ▶, choisir le club, **garder le pouce sur le grand bouton**, reculer puis traverser la balle.

- Sans le pouce, c'est un coup d'essai : la jauge montre la force, la balle ne bouge pas.
- Le trait noir de la jauge indique la force pour atteindre le trou.
- Tourner le poignet pendant l'élan dévie la balle.
- « Voir le trou » : tenir appuyé.
- Un téléphone déconnecté retrouve sa place. Après 20 secondes d'absence, son tour est passé.
- Sans gyroscope : le grand bouton fait monter et descendre la jauge, on lâche au bon moment.
- Au clavier, sans téléphone : `Entrée` pour entrer puis commencer, `←` `→` viser, `1` `2` `3` club, `V` voir le trou, `Espace` tenir puis lâcher. `I` affiche les images par seconde.

**Sécurité** : bien serrer le téléphone et laisser de la place autour de chaque joueur.

## Régler

Tout est commenté dans `page/js/reglages.js` : adresse du relais, clubs, taille du trou, aide à la visée, frottement des sols, luminosité, position et par de chaque trou. La force des gestes est dans `page/js/elan.js`.

Dans l'adresse de la page : `?clarte=3.6` (vidéoprojecteur), `?qualite=basse`, `?parcours=0` à `3`, `?relais=…`.

Après avoir déplacé un trou : `node atelier/robot.mjs` vérifie qu'il reste faisable.

## Fonctionnement

```mermaid
flowchart LR
  T[Téléphone : manette.html] -->|gyroscope| E[elan.js : force et torsion]
  E --> R((Relais : salle de 4 places))
  R --> J[Écran : jeu.js, tours et scores]
  J --> P[physique.js : balle, murs, pentes]
  P --> V[vue.js et moteur.js : image]
  J -->|à qui le tour, repère de force| R
  R --> T
```

Le coup est calculé dans le téléphone : le retard du réseau ne change ni la force ni la direction.
