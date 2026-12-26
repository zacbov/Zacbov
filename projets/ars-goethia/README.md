# Goétie : Les 72 domaines

Tower defense. `dist/goetie.html` est autonome : ni réseau, ni CDN.

## Modifier
`npm install`, éditer `src/`, puis `npm run build`.

| Fichier | Rôle |
|---|---|
| `src/jeu.js` | Moteur d'origine : chemins, combat, démons, réactions, pièges, reliques |
| `src/image.js` | Chaîne HDR, qualité, résolution dynamique, caméra (`IMG`, `QUAL`, `VUE`) |
| `src/decor.js` | Dallage, murets, sanctuaire, portail, brume |
| `src/partie.js` | Vagues (`VAGUES`), difficulté (`MONTEE`), pouvoirs du boss, musique |
| `src/interface.js` | Titre, cartes, fiche, commandes |
| `src/demons.json`, `src/sceaux.json` | Les 72 démons et leurs sceaux |

Paramètres d'adresse : `?domaine=12`, `?q=0|1|2`, `?dyn=0` (finesse fixe), `?ips` (temps par image).
