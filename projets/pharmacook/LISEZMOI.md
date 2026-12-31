# Pharma-Cook

## Mettre en ligne

Remplacez **les deux pages ensemble**, `index.html` et `controller.html`, là où elles sont déjà hébergées. Les étoiles déjà gagnées sont conservées. `worker.js` et `wrangler.toml` n'ont pas changé : le relais en place continue de servir.

Si les pages et le relais ne sont pas à la même adresse, deux possibilités :
- ouvrir `index.html?relay=wss://adresse-du-relais` ; le QR code transmet l'adresse aux téléphones ;
- ou écrire cette adresse dans `REGLAGES.relais`, en tête du script de `index.html`.

Sans relais, `index.html` s'ouvre d'un double-clic et se joue au clavier ou à la manette.

## La manette se tient à l'horizontale

- Le stick est sous le pouce gauche, les boutons sous le pouce droit.
- Sur Android, la page passe en plein écran et verrouille le paysage quand le navigateur l'accepte.
- Sur iPhone, ou si la rotation est bloquée, c'est la manette qui se couche. Le bouton aux deux flèches la retourne si vous tenez le téléphone dans l'autre sens.
- Boutons trop petits ou trop gros : ligne `--bt` en tête de `controller.html`.

## Les douze officines

| | Lieu | Nouveauté |
|---|---|---|
| 1 | L'officine du coin | Broyer, cuire, servir ; le feu |
| 2 | Derrière le comptoir | Ordonnances à épingler, tapis |
| 3 | La serre tropicale | Sol roulant, gélules |
| 4 | La cour d'honneur | Verglas, vaisselle |
| 5 | La péniche | Passerelles, pommades |
| 6 | La nuit de garde | Obscurité, pannes |
| 7 | Le labo de TP 42 | Pneumatique entre deux salles |
| 8 | Le restaurant universitaire | Rail du self, tisanes (plantes entières, sans broyer) |
| 9 | La bibliothèque | Rayonnages qui coulissent |
| 10 | La chambre froide | Soufflerie sur sol gelé, suppositoires au moule froid |
| 11 | Les sous-sols | Souris échappée qui vole ce qui traîne |
| 12 | L'amphi Guignard | Tableaux coulissants, quatre formes, public |

Une officine s'ouvre dès que la précédente a une étoile.

## Commandes

| | Téléphone | Clavier 1 | Clavier 2 | Manette |
|---|---|---|---|---|
| Bouger | stick | Z Q S D | flèches | stick gauche |
| Prendre, poser | A | Espace | J | A |
| Travailler ; objet en main : tenir pour viser, lâcher pour lancer | B | E | K | X |
| Élan | Élan | R | L | B |
| Valider dans les menus | gros bouton | Entrée | Entrée | A ou Start |

P : pause. M : son. B, dans l'accueil : ajouter un stagiaire.

## Adresse de la page

- `?tout=1` ouvre les douze officines tout de suite.
- `?room=ABCD` impose le code du salon.
- `?relay=wss://…` impose le relais.

## Comment ça circule

```mermaid
flowchart LR
  T[Téléphones<br>controller.html] -- stick et boutons --> R[Relais<br>worker.js]
  R -- entrées --> E[Écran<br>index.html]
  E -- libellés, vibrations --> R
  R --> T
  C[Clavier, manettes] --> E
  S[Stagiaires automatiques] --> E
```

## La préparation

```mermaid
flowchart LR
  P[Bac de plantes] --> M[Mortier]
  M --> B[Ballon<br>sirops]
  M --> G[Gélulier<br>gélules]
  M --> K[Casserole<br>pommades]
  M --> Q[Moule froid<br>suppositoires]
  P -- sans broyer --> I[Théière<br>tisanes]
  C[Beurre de cacao] --> Q
  W[Cire] --> K
  B --> F[Flacon propre]
  G --> F
  K --> F
  Q --> F
  I --> F
  F --> D[Comptoir]
  D -. flacon sale .-> L[Évier]
  L -.-> F
```

## Modifier le jeu

Tout est en tête du script de `index.html`, commenté : `REGLAGES` (vitesses, durées, rythme, sons), `PLANTES`, `RECETTES`, `NIVEAUX` (plans dessinés en caractères, durées, seuils d'étoiles), `SAVIEZ`. Un plan mal formé est signalé dans la console du navigateur (F12).

Le dossier `atelier/` ne sert pas à jouer. Il contient les sources découpées et les essais : `node atelier/test/regles.js` vérifie les 59 règles, `node atelier/test/sim.js` fait jouer les stagiaires sur chaque niveau.
