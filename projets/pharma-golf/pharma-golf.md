# Pharma-Golf — version 1 (29 décembre 2026)

Golf à 1-4 joueurs dans le décor cuit de Pharma Kart. Écran commun, chaque téléphone sert de club (gyroscope). Livré dans `Pharma-Golf.zip`.

## Demandes de Tice
- Réutiliser le décor de la faculté de Pharma Kart ; club contrôlé par le téléphone, comme une manette Wii ou Switch.
- 4 joueurs par salle, par QR code ; relais https://pharma-golf.tice-pharma.workers.dev/
- Un dossier pour la page, un dossier pour le worker, avec leurs commandes.

## Structure
- `page/` (Cloudflare Pages) : `index.html` (écran), `manette.html` (téléphone), `js/` : `reglages` (tout ce qui se règle, dont les trous), `physique` (balle, sans affichage), `elan` (gyroscope → force et torsion), `jeu` (salle, tours, scores), `vue` (golfeur, caméras), `moteur` (extrait du Kart), `son`.
- `relais/` : `worker.js` (Durable Object `Salle`, 4 places, place gardée après coupure), `wrangler.toml`.
- `atelier/robot.mjs` : un joueur automatique vérifie que les trous sont faisables.

## Parcours
La faculté (9 trous, circuits A, B, C), Les serres (4, D), Les amphis (4, E), Le parking (4, F). Un trou = deux points du tracé d'un circuit du Kart.

## Choix faits par Claude, à confirmer
Tour par tour (balle la plus loin d'abord), un seul QR code par salle, trois clubs, pouce sur le bouton pour frapper et pouce levé pour s'entraîner, pars calés sur le robot, golfeur en blouse et casquette.

## Vérifié
21 trous finis par le robot. Relais réel exécuté en local : 4 téléphones simulés, 5e refusé, reconnexion, changement de parcours. Un trou joué à quatre jusqu'au score, avec des gestes simulés.

## Non vérifié
Vrais iPhone et Android, relais et page en ligne, images par seconde sur une vraie carte graphique, son écouté, dosage de la force avec de vrais gestes (`ELAN.fort` dans `elan.js`).

## Repère technique
Le décor du Kart se récupère dans la page publiée « Pharma Kart à la faculté » (artifact 9d3gtGumquPecZBib5tpDD) : `window.__RES` et `nuit/pack_*.bin`.
