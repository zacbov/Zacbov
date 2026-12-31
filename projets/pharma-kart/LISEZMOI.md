# Pharma Kart — la faculté

Six circuits, six véhicules, un seul univers : la faculté, de nuit, après la pluie.

## Essayer
- **Tout de suite** : ouvrir `Pharma_Kart_faculte.html` (un seul fichier, fonctionne hors ligne, clavier seulement).
- **En ligne, avec les téléphones et les joueurs à distance** : envoyer le contenu de `public/` sur Cloudflare Pages (tout le dossier, avec le nouveau dossier `leger/`). Le relais déjà en ligne suffit. La nouvelle version de `worker.js` est facultative : elle rend sa place à un téléphone dont la connexion a coupé (`npx wrangler deploy` pour la mettre en ligne). Un double-clic sur `public/game.html` ne suffit pas, car le navigateur bloque la lecture des dossiers `nuit/` et `tableaux/`.

## Jouer à plusieurs

| Tu veux | Comment |
|---|---|
| Jouer devant le grand écran avec un téléphone | Scanner le QR code. Le téléphone se tient à l'horizontale : on l'incline comme un volant, gaz sous le pouce droit, frein et objet sous le pouce gauche |
| Faire venir un joueur d'une autre pièce ou de chez lui | « Copier le lien d'invitation » dans la salle d'attente, et le lui envoyer. Ou lui dicter le code : il le tape dans « rejoindre la salle d'un ami » |
| Jouer entièrement sur un téléphone | Ouvrir `game.html` sur le téléphone, ou ouvrir le lien d'invitation. L'image et les commandes sont sur le même écran |
| Passer de la manette au jeu sur le téléphone | Bouton « Voir le jeu ici » de la manette |
| Ne pas attendre un absent | « Partir sans attendre » |

L'écran qui a créé la salle calcule la course : il doit rester ouvert jusqu'à la fin. Une salle compte quatre joueurs au plus, manettes et joueurs à distance confondus. Elle reste la même après « Rejouer » ou un changement de circuit.

```mermaid
flowchart LR
  H[Écran hôte : calcule la course] <--> R((Relais Cloudflare))
  M[Manette : téléphone] -->|volant, pédales| R
  R -->|objet, vibrations| M
  I[Joueur à distance : ordinateur ou téléphone] -->|volant, pédales| R
  R -->|état de la course, 20 fois par seconde| I
```

## Version téléphone
Elle se choisit toute seule sur un petit écran tactile (`?mobile=1` pour la forcer, `?mobile=0` pour l'éviter).

- Décor simplifié : deux à quatre fois moins de triangles (295 000 au lieu de 872 000 pour les trois premiers circuits, 83 000 à 111 000 pour les nouveaux). Images réduites, sol sans miroir aux premiers niveaux de qualité. La qualité s'adapte ensuite au téléphone.
- L'iPhone demande une autorisation pour l'inclinaison, au premier « Je suis prêt ». Si elle est refusée, deux flèches remplacent le volant.
- La fiche du joueur propose : incliner ou flèches, sensibilité douce, normale ou vive, gaz au pouce ou automatique.
- L'image se met à l'horizontale même si la rotation du téléphone est verrouillée.

## Les circuits

| Circuit | Parcours | Longueur réelle | Point haut |
|---|---|---|---|
| **Tour d'honneur** | Hall d'honneur → Gromaire → jardin → terrasse → galerie → arcades | 254 m | rez-de-chaussée |
| **Rush au restaurant universitaire** | Cour de Bussy → escalier métallique → cour d'honneur → hall d'honneur → restaurant CROUS → terrasse → galerie → saut par la baie dans la cour de Bussy | 240 m | rez-de-chaussée |
| **Détente à la bibliothèque** | Arcades → grand escalier (dix demi-volées) → bibliothèque → saut par la fenêtre → matelas de la cour d'honneur → arcades | 250 m | 15,3 m |
| **Les serres** | Terrasse → pergola → escalier du jardin → cinq serres en enfilade (orchidées, palmiers, cactus, fougères, nénuphars) → bassin → rampe de planches → terrasse | 209 m | rez-de-chaussée |
| **Amphis en folie** | Moissan → espace Gromaire → escalier sud → haut de Guignard → descente des gradins → Gromaire → escalier nord → haut de Moissan → descente des gradins | 153 m | 3,5 m |
| **Parking et rampes** | Rampe des pompiers → galerie du −2 → rampe des voitures → parking du −3 → remontée → rampe des pompiers → rue d'Assas | 301 m | niveau de la rue ; point bas 7,5 m dessous |

- Dans **Les serres**, l'image se couvre de buée en entrant, puis de gouttes ; elles sèchent dehors.
- **Amphis en folie** est un huit : les coureurs se croisent dans l'espace Gromaire.
- Dans **Parking et rampes**, le −3 est presque noir. Les phares éclairent les murs, les piliers et les voitures garées.

## Commandes
- Clavier : `Entrée` pour être prêt, `Z` `S` `Q` `D` pour conduire, `Espace` pour l'objet.
- `I` : compteur d'images par seconde.
- Adresse : `?track=0` à `5` pour ouvrir directement un circuit ; `?tours=5` ; `?qualite=basse`, `moyenne` ou `haute` pour bloquer la qualité ; `?taille=0.64` pour essayer des véhicules plus gros.

## Réglages
Trois blocs commentés s'ajoutent à `REGLAGES` : `REGLAGES.mobile` (poids de la version téléphone), `VOLANT` (angle, zone neutre, lissage ; il est aussi dans `controller.html`) et `RESEAU` (envois par seconde, retard d'affichage, rattrapage). La taille des boutons tactiles se règle dans le style, à la ligne `#tactile{--gaz…}`.

Le bloc `REGLAGES`, au début du script de `game.html`, rassemble la taille des véhicules, le nombre de tours, la vitesse, la luminosité, les reflets, la brume, la caméra et la qualité. Chaque ligne indique son effet et ses valeurs conseillées.

Inclinaison des véhicules sur les escaliers et les rampes : `DEMI_EMPATTEMENT` et `PENTE_MAX`.

Réglages des nouveaux circuits : `buee` et `gouttes` dans `REGLAGES` (serres), `PORTEE_PHARES` et `FORCE_PHARES` (parking). Les noms, couleurs et descriptions du menu sont dans `CATALOGUE`.

Le bloc `OBJETS` (« objets placés sur chaque circuit ») donne l'emplacement des plaques de boost, des boîtes et des obstacles, en pixels du plan 3D. On peut ajouter, déplacer ou retirer des points sans rien recalculer.

## Changer un tableau
Remplacer l'image du dossier `public/tableaux/` en gardant **le même nom**. Le cadrage est automatique : prendre la photo bien de face, 1 000 pixels de haut suffisent. Aucun recalcul n'est nécessaire.

| Fichier | Emplacement | Largeur × hauteur dans le décor (m) | État |
|---|---|---|---|
| `gromaire_zoologie.jpg`, `gromaire_chimiste.jpg`, `gromaire_plantes.jpg` | Espace Gromaire, mur sud | 2,1 × 3,4 | Vrais tableaux |
| `actes_convalescence.jpg`, `actes_malade.jpg` | Hall d'honneur, de part et d'autre de la Salle des Actes | 2,1 × 3,7 | Vraies peintures |
| `etudiants_dissection.jpg` | Hall des étudiants, mur est | 2,8 × 2,7 | Vraie peinture |
| `etudiants_officine.jpg` | Hall des étudiants, mur sud | 2,4 × 2,5 | Vraie peinture, floue : prise de trop loin sur la photo |
| `affiche_quinine.jpg`, `affiche_codeine.jpg`, `affiche_fluor.jpg` | Espace Gromaire, mur nord | 2,0 × 3,3 | Provisoires |
| `hall_nord_1.jpg` | Hall d'honneur, mur nord, image coupée en deux panneaux | 2,6 × 3,5 chacun | Provisoire |
| `hall_nord_2.jpg` | Hall d'honneur, mur nord, image coupée en quatre panneaux | 3 × 3,5 environ chacun | Provisoire |
| `escalier_nord_est.jpg` | Palier du 4e étage, devant la bibliothèque | 2,65 × 1,4 | Provisoire |

## Fonctionnement

```mermaid
flowchart LR
  A[Plan 3D de la faculté] --> B[Zones roulables et tracés, étage par étage]
  B --> C[Blender : décor et lumière calculée]
  V[Modèles des véhicules] --> D
  C --> D[Dossiers nuit et tableaux]
  B --> D
  D --> L[Dossier leger et décor simplifié pour téléphone]
  D --> F[game.html]
  L --> F
  F --> M{Circuit choisi au menu}
  M -->|A, B, C| N[faculte.bin]
  M -->|D, E ou F| Q[pack_D, pack_E ou pack_F]
  N --> G[Écran de chaque joueur]
  Q --> G
```

## Différences avec le vrai bâtiment
- Statues, bustes et chapiteaux interprétés d'après les photos ; les deux statues du hall des étudiants sont répétées pour faire les quatre.
- Façade de la cour un peu moins haute que la vraie, pour rester au niveau de la bibliothèque ; les ailes nord et sud reprennent le même dessin.
- Pelouses réduites et statues rapprochées de l'allée pour laisser passer la piste et rester visibles.
- Hall des étudiants : la seconde peinture est sur le mur sud au lieu du mur est.
- Certaines portes sont élargies pour laisser passer deux véhicules.
- Le jardin est 3,3 m sous le rez-de-chaussée, moins que dans la réalité, pour que les rampes restent roulables. La cour anglaise de Bussy est à la même profondeur.
- L'escalier métallique de Bussy est élargi à toute la cour anglaise et prolongé vers le sud.
- Les escaliers sont des plans inclinés dessinés en marches : les véhicules les montent comme une rampe.
- Le grand escalier Vauquelin est régulier : dix demi-volées de 1,5 m jusqu’à la bibliothèque, au 4e étage, en passant par l’entresol.
- Dans la bibliothèque, il n'y a que deux grandes tables au centre pour dégager la piste, et une grande fenêtre ouvre sur la cour d'honneur.
- La baie au bout de la galerie est ouverte au-dessus de la cour de Bussy.
- Le bassin du jardin est décalé d'environ 1,8 m pour dégager le virage.
- **Serres** : l'emplacement et la taille des serres viennent du plan ; leur intérieur, les plantes et les passages vitrés sont inventés, faute de photo. La seconde rampe de planches et la grande pergola sont ajoutées.
- **Amphis** : la salle, sa taille et sa place viennent du plan ; les gradins, les lambris, le tableau et le décor sont interprétés, faute de photo. Guignard est le miroir de Moissan. Chaque amphi s'ouvre sur l'espace Gromaire à la place d'une arcature, et le couloir du 1er est élargi.
- **Parking** : la rampe des pompiers, la galerie, la rampe des voitures et la salle viennent du plan. La remontée directe du −3 au −2, le virage dans la rue d'Assas, les deux voies séparées et les profondeurs (−4 m et −7,5 m sous la rue) sont inventés.
- Les rampes de planches, les cordons, les boudins et le matelas ont été ajoutés pour les circuits.

## Refaire le décor
`atelier/` garde les scripts qui ont produit le jeu : `plan` (circuits, étages et zones roulables), `decor` (décor, statues, véhicules, tableaux redressés et lumière, en Python et Blender), `jeu` (morceaux de `game.html`), `salle` (salle partagée, manette et version téléphone). `circuits` contient les trois derniers circuits : tracés, décors, cuisson et export. Ils ne servent pas à jouer. Les scans et les textures d'origine n'y sont pas : leurs liens sont dans `SOURCES.md`.
