# Camelot : La Première Pierre

Citybuilder arthurien en Three.js, avec des événements à choix tirés du cycle en prose du XIIIe siècle.

## Jouer
Double-clic sur `lancer.bat` (Windows) ou `./lancer.sh` (Mac/Linux), ou `python3 serveur.py`.
Le navigateur s'ouvre sur http://localhost:8000. Python 3 suffit. Au premier lancement, three.js est
téléchargé dans `jeu/vendor/` (connexion requise une fois), puis le jeu fonctionne hors ligne.

## Architecture
| Dossier | Rôle |
| --- | --- |
| `jeu/` | Racine du mini serveur : `index.html`, `styles/`, `fonts/`, `assets/`, `js/` (généré) |
| `jeu/assets/data/evenements.json` | Événements et choix du récit : à éditer sans toucher au code |
| `src/game/camelot-rules.ts` | Règles pures : grille 16×12, coûts, production, sauvegarde |
| `src/game/camelot-story.ts` | Moteur d'événements pur : ères, jauges, drapeaux, effets |
| `src/game/camelot-world.ts` | Scène 3D, caméra, placement, boucle économique et narrative |
| `src/game/camelot-assets.ts` | Table des modèles 3D par bâtiment |
| `src/ui/camelot-ui.ts` | Interface HTML/CSS (ressources, jauges, quête, événements) |
| `src/engine/` | Rendu, entrées, boucle fixe, sauvegarde, chargement d'assets |
| `tests/` | Tests des règles et du récit |
| `tools/construire.mjs` | Transpile `src/` vers `jeu/js/` |

## Modifier le jeu
1. Éditez `src/` (TypeScript) ou `jeu/assets/data/evenements.json`.
2. `node tools/construire.mjs` (Node ≥ 22.13) régénère `jeu/js/`.
3. Rechargez la page. Pour les tests : `npm install && npm test`.


## Ères et récit
Ère 1 Estoire de Merlin et Estoire del Saint Graal, ère 2 Lancelot (après le donjon), ère 3 Queste, ère 4 Mort le Roi Artu.
Un événement a une ère, des conditions (`requires`) et des choix aux effets (ressources, jauges Honneur/Piété/Concorde, drapeaux, `era`).
Chaque événement doit garder au moins un choix sans coût (vérifié par les tests).

## Licences
Polices ManusCC0 : CC0. three.js : MIT. Tous les bâtiments sont générés par le code (aucun modèle 3D importé, donc aucune question de licence). Textes : adaptations originales.

## Cité ronde (lot 1)
- La cité est un cercle autour de la Table Ronde : trois anneaux (le 2e s'ouvre à 6 bâtiments, le 3e à 14), puis les remparts.
- Six secteurs de 60°, un par chevalier : Gauvain (tour des remparts), Lancelot (donjon), Galaad (cathédrale), Tristan (port et tavernes), Perceval (marché), Bohort (hôtel de ville). Chaque structure ne se pose que dans le secteur de son chevalier.
- Tout bâtiment doit toucher une route reliée à la Table Ronde. Terrain : forêts (scierie à proximité), rochers (carrière dessus), eau (port à proximité).
- Au placement : aperçu fantôme, cercle d'influence et raison du refus près du curseur.
- Les remparts de base (`walls` dans `CityState`) sont posés d'office, prêts pour les événements extérieurs et les améliorations.

## Économie (lot 3)
- Un cycle dure 7 s ; une saison dure 12 cycles, une année 48. Les fermes rendent ×1 au printemps, ×1,3 l'été, ×1,6 à l'automne, ×0,25 l'hiver.
- Chaque tranche de 4 habitants mange 1 vivre par cycle ; en hiver, chaque chaumière brûle 1 bois par cycle.
- Trésor en deniers : impôts (1 par 2 habitants), marché (+4), taverne (+3), moins l'entretien des bâtiments (`UPKEEP`).
- Pénalités au cycle suivant : famine ×0,6, froid ×0,8, caisse vide ×0,7.
- Chaînes : boulangerie (6 vivres vers 10 vivres et 2 deniers) et charpenterie (8 bois vers 9 deniers), limitées par les matières disponibles.

## Tension (lot 4)
- **Espoir et Colère** (0–100) évoluent à chaque cycle : famine, froid et caisse vide les abîment ; cathédrale et taverne remontent l'espoir. Colère ≥ 70 : production ×0,85. Espoir à 0 ou colère à 100 : défaite.
- **Codex des Lois** (bouton Codex, Hôtel de Ville requis) : une loi définitive par groupe (Travail, Greniers, Ordre). Les lois sont dans `LAWS` (`camelot-rules.ts`).
- **Crises** : assaut saxon, tempête, fièvre noire, toutes les 30 à 44 cycles environ (la première au cycle 40). Seules les tours de guet (Gauvain) les annoncent, 8 cycles plus 2 par tour à l'avance.
- **Remparts** : défense = (25 × niveau des murs + 10 × niveaux des tours + 20 avec un donjon) × état des murs. Un assaut plus fort que la défense pille les stocks et entame les murs ; murs à 0 : Camelot est prise. Les murs se réparent de 1 point par cycle (+1 par tour).

## Récit (lot 5)
- **Cinq chapitres, un par volume** : Estoire del Saint Graal (une scierie et une carrière), Estoire de Merlin (le donjon), Lancelot en prose (la cathédrale), Queste del Saint Graal (la Queste), Mort le Roi Artu (Salesbières). Les objectifs sont dans `CHAPTERS` / `advanceChapter` (`camelot-story.ts`).
- **Table Ronde** (bouton Table) : un chevalier siège quand sa structure est achevée, qu'il est vivant et que sa loyauté est d'au moins 30. Chaque siège donne un pouvoir (`KNIGHT_POWERS`). Les événements peuvent changer la loyauté (`loyalty`) ou tuer un chevalier (`fall`).
- **Merlin** (dès le chapitre 2) : trois enchantements à 15 deniers (moisson, muraille, sérénité), puis Viviane l'enferme.
- **Fins** : `ending: "auto"` dans un choix déclenche la fin, calculée par `endingFor` : Avalon (Graal trouvé, vérité dite, piété ≥ 60), règne apaisé (concorde ≥ 65, rumeur non étouffée) ou Salesbières.
- **Écrire vos événements** : `jeu/assets/data/evenements.json`. Champs : `id`, `volume`, `era` (chapitre 1 à 5), `title`, `text`, `requires` (`buildings`, `flags`, `notFlags`, `seen`), `choices` (`label`, `result`, `effects`). Effets : `wood`, `stone`, `food`, `gold`, `honneur`, `piete`, `concorde`, `hope`, `discontent`, `flag` (plusieurs séparés par des virgules), `loyalty` (par chevalier), `fall`, `era`, `ending`. Chaque événement doit garder un choix sans coût (vérifié par les tests).

## Interface et données (lot 6)
- **Temps** : boutons ⏸ ×1 ×2 ×3 (ou Espace, touches 1 à 3). La partie se fige pendant un événement ; on peut bâtir en pause.
- **Tendances** : chaque réserve affiche sa variation prévue au prochain cycle (`forecast`). **Alertes** cliquables sous la barre du haut : famine, caisse ou bois épuisés dans moins de 6 cycles, entrepôts pleins, colère, crise annoncée (un clic sélectionne le bâtiment utile).
- **Calques** : « Trajets » (disque vert, jaune ou rouge selon le rendement logistique de chaque atelier) et « Secteurs » (les six sièges des chevaliers).
- **Jour et nuit** : un jour dure 8 cycles ; lumière, ombres et ciel suivent l'heure et la saison.
- **Équilibrage par données** : `jeu/assets/data/batiments.json` (nom, coût, production, intrant, influence, `buildTime`, `upkeep`) et `lois.json` (le Codex) sont chargés au démarrage. Modifiez-les sans recompiler ; seuls les bâtiments existants sont concernés (leur emplacement, leur chevalier et leur terrain restent dans `camelot-rules.ts`). `node tools/exporter-donnees.mjs` régénère ces fichiers depuis le code (après `node tools/construire.mjs`).

## Main-d'œuvre, réfugiés, déménagements
- **Main-d'œuvre** : les habitants (4 par chaumière, +2 par niveau, plus les réfugiés) se partagent entre **bâtisseurs** (seulement s'il y a des chantiers ; part réglable à 25, 50 ou 75 %) et **ouvriers**. Chaque atelier a des postes (`JOBS`) ; si les ouvriers manquent, tous les ateliers produisent proportionnellement moins. Le pavé « Travail » indique ouvriers / postes.
- **Réfugiés** : les événements `refugies-saxons` et `refugies-famine` (effet `refugees`) ajoutent des habitants, donc des bras et des bouches à nourrir.
- **Déplacer** (bouton Déplacer) : un clic sur un bâtiment achevé, un second sur la nouvelle parcelle (mêmes règles que pour bâtir). Coût : 25 % du prix de base ; le bâtiment redevient un chantier mais garde son niveau. Routes et donjon ne se déplacent pas.

## Forêts et gisements finis
- Chaque parcelle de forêt contient 90 bois, chaque parcelle de rocher 400 pierres (`DEPOSITS` dans `camelot-rules.ts`). Une scierie puise dans les forêts à sa portée, une carrière dans les rochers à sa portée, en commençant par la parcelle la plus riche ; sans stock, l'atelier chôme et un message l'annonce.
- La forêt repousse de 2 par cycle et par parcelle ; le rocher ne repousse pas. Les arbres et rochers rapetissent à vue d'œil quand leur stock baisse.
- Au placement d'une scierie ou d'une carrière, l'infobulle indique la réserve à portée. Le calque « Réserves » colore chaque parcelle (vert, jaune, rouge) selon son stock.

## Secteurs des chevaliers : comment ça marche
- La carte est divisée en six zones colorées autour de la Table Ronde, chacune portant le nom d'un chevalier et de sa structure.
- Sélectionner une structure de chevalier (Tour des remparts, Donjon, Cathédrale, Port et tavernes, Marché, Hôtel de Ville) **surligne automatiquement sa zone** : elle ne se bâtit que là.
- Une fois la structure **achevée**, le chevalier prend son siège à la Table et son **bonus** s'applique tant qu'il est vivant et loyal (au moins 30). Le détail est dans le bouton Table et dans l'infobulle de chaque carte.
- Les autres bâtiments (chaumière, ferme, scierie, carrière, entrepôt, etc.) se posent dans n'importe quel secteur.

## Rythme
- Un cycle d'économie dure 10 s (`ECONOMY_TICK_SECONDS`) et un événement du récit survient toutes les 24 s environ (`STORY_TICK_SECONDS`), soit un peu moins de trois cycles. Les vitesses ×2 et ×3 accélèrent les deux ensemble.
- Nouveaux bâtiments de vivres : Pêcherie (près de l'eau), Élevage (demande une ferme), Pavillon de chasse (près d'une forêt, sans l'épuiser).

## Commerce et usure
- **Caravanes** : avec un marché achevé, des marchands s'installent 6 cycles sur 20 (bouton Commerce). On achète ou vend par lots de 10 unités (achat à 115 % du prix, vente à 80 %). Les prix varient avec la saison : les vivres sont chers l'hiver et bon marché à l'automne.
- **Usure** : chaque bâtiment achevé gagne de l'usure à chaque cycle (1 pour un atelier, 0,4 pour les autres, 0,3 pour une chaumière, 0 pour routes et remparts). À 100 d'usure, la production est amputée de moitié. Le bouton Réparer remet à neuf pour 30 % du prix de base au prorata de l'usure ; améliorer rénove aussi. Le calque « Usure » et une alerte (à partir de 70) aident à repérer les bâtiments fatigués.

## Expéditions de chevaliers
- Bouton **Expéditions** : envoyez un chevalier vivant et loyal (au moins 30) vers l'une de quatre destinations (`DESTINATIONS` dans `camelot-rules.ts`) : forêt profonde (3 cycles, bois et vivres), ruines saxonnes (5 cycles, pierre et deniers), hameau isolé (4 cycles, +4 habitants et espoir), chapelle perdue (6 cycles, espoir et deniers).
- Pendant son absence, le chevalier ne siège plus : son bonus et la défense qu'il apporte disparaissent (attention aux crises). Au retour, un jet décide : butin, blessure (loyauté −10) ou mort (définitive). Le risque baisse avec la loyauté et monte en hiver ; il est affiché à côté de chaque destination.

## Modes de jeu et affichage
- **Contempler** (mode par défaut, touche Échap pour y revenir) : aucun aperçu de construction, aucun marqueur, aucun cercle d'influence, aucun voile sur les anneaux verrouillés, clics sans effet sur le terrain. Choisir un bâtiment (ou un bouton Bâtir, Améliorer, Démolir, Déplacer, Réparer) passe en mode d'action.
- **Quadrillage** : visible uniquement quand un calque est actif (Trajets, Secteurs, Réserves, Usure). Sans calque, le sol est continu.
- **Noms des secteurs** : affichés uniquement avec le calque Secteurs (ou en sélectionnant une structure de chevalier), au-dessus des remparts et du décor.
- **Interface** : tout élément fixe de l'interface doit réactiver `pointer-events:auto` (la couche `#ui` laisse passer les clics vers le terrain) ; un test (`camelot-interface.test.ts`) le vérifie pour la barre de vitesse et les pastilles.

## Défense
- Bouton **Défense** : défense totale = (25 × niveau des murs + 10 × niveaux des tours + 20 avec un donjon + bonus des chevaliers assis) × solidité des murs, plus 8 par soldat de la garnison et le bonus d'attitude.
- **Garnison** : recrutez des soldats (15 vivres, 10 deniers, 1 denier d'entretien par cycle) avec une tour des remparts ou un donjon ; plafond 2 + 2 par tour + 2 avec un donjon (10 au maximum).
- **Attitude face au prochain assaut** (remise à « Tenir les murs » après chaque assaut) : Sortie (+20 de défense, mais 2 soldats perdus en cas d'échec, et un succès remonte davantage l'espoir) ou Barricades (+10 de défense, et la moitié du pillage évitée en cas d'échec). Tout assaut qui perce les murs coûte au moins 1 soldat.
- **Murs** : renforcer (niveau +1 jusqu'à 5, 30 bois et 60 pierre par niveau actuel, solidité remise à 100) et réparer (0,4 bois et 0,4 pierre par point manquant). La force d'un assaut est de 20 + 12 par crise déjà subie ; elle n'est connue que si une tour de guet annonce la menace.

## Priorités de main-d'œuvre
- Trois boutons (Vivres, Matériaux, Services) cyclent entre priorité basse, normale et haute. Quand les ouvriers manquent, les catégories prioritaires sont servies d'abord (pondération 0,5, 1 ou 2).

## Ambiance
- **Fumées** : des volutes montent des cheminées des boulangeries et pavillons de chasse, et, dès l'automne, des chaumières et tavernes (logique pure dans `camelot-fx.ts`, testée).
- **Eau** : la surface du lac scintille doucement ; au loin, des collines décoratives bordent l'horizon. Les échafaudages des chantiers palpitent légèrement.

## Test de fumée (sans navigateur)
- `npm run fumee` (après `node tools/construire.mjs`) exécute la couche 3D du jeu avec un faux Three.js (`tools/fumee/`) : construction, chantiers, tous les outils, calques, défense, commerce, expéditions, lois, et 198 cycles de simulation (saisons, caravanes, crises). Il détecte les erreurs d'exécution (variable inconnue, appel impossible), mais pas les défauts de rendu (couleurs, positions, performances) : seul un vrai navigateur les montre.
- Quand les événements du chapitre courant sont épuisés, une rumeur du chapitre suivant peut survenir, pour éviter de longs silences.

## Écrire de nouveaux événements
- `jeu/assets/data/evenements.json` contient 100 événements répartis sur les cinq chapitres (dont plusieurs qui dépendent de vos choix précédents). Un événement par ligne, deux choix, chacun avec au moins un choix sans coût. Les tests vérifient les identifiants uniques, les chaînes `seen` et la présence d'un choix gratuit.
- Pour ajouter un épisode de vos volumes : copiez une ligne, changez `id`, `volume`, `era` (1 à 5), `title`, `text`, `choices`, puis relancez `npm test` (ou simplement le jeu).

## Directives de rendu et de fluidité (document « méthode-rendu-et-fluidité »)
Livrable : **un seul fichier HTML** sans ressource externe. `npm install && npm run build` produit `dist/camelot.html` (esbuild, Three.js ^0.180 embarqué, CSS, polices en base64 et données du jeu intégrées, vérification de syntaxe, refus de toute référence externe). Pour le développement : `lancer.bat` / `./lancer.sh` (serveur local, sources transpilées par `node tools/construire.mjs`).

| Directive | État |
| --- | --- |
| Tout procédural, aucune ressource externe | **Fait** : les trois modèles `.glb` du brouillon sont retirés ; bâtiments en boîtes à arêtes chanfreinées fusionnées en un maillage, couleurs de sommet, variation par graine et rotation par exemplaire (`src/render/`) ; polices et données intégrées au HTML |
| Bus d'événements, domaines séparés | **Fait** : `engine/events.ts` ; le monde émet, l'interface écoute |
| Gardes par sous-système, panneau d'erreur à l'écran | **Fait** : `engine/guard.ts`, `engine/fatal.ts` (une erreur est journalisée une fois et n'arrête pas le jeu) |
| Pas de temps plafonné à 50 ms, pas d'allocation dans la boucle | **Fait** pour la boucle, les villageois et l'ambiance ; le reste des pointeurs reste à auditer |
| Budget d'images : niveaux de qualité, résolution dynamique | **Fait** (logique testée) : 4 niveaux (low, medium, high, ultra), choix selon l'appareil, 45 images, stabilisation de 3,5 s, seuils 21,5 / 17,4 / 26 ms, plancher 0,6, délai doublant jusqu'à 60 s, rétrogradation après deux passages au plancher |
| Compilation des shaders pendant le chargement | **Fait** (`renderer.compile`) ; non mesuré sur une vraie carte graphique |
| Paramètres d'URL de débogage | **Fait** : `?q=low|medium|high|ultra`, `?dyn=0`, `?bloom=0`, `?fps=1`, `?seed=42` |
| Chaîne de lumière | **Fait, non vérifié à l'image** : ciel procédural (dégradé, soleil, nuages) cuit en éclairage d'environnement (PMREM) ; un soleil ; ombres douces par variance (VSM, dès 2048) à la place du PCSS ; cadre d'ombre recalé sur la ville (il couvrait par erreur 10 × 10 unités) ; ombres de contact sous bâtiments et arbres à la place de l'occlusion ambiante d'écran ; exposition automatique mesurée ; scène en HDR avec anticrénelage ; passe finale (mélange ACES et neutre, étalonnage, aberration, vignette, grain, netteté, tramage) ; repli sur le rendu direct si la chaîne échoue |
| Scènes de démonstration, captures, mesures | **Prêt, non exécuté** : `?vue=plan|table|foret|lac|remparts|batiments`, `?heure=0..1`, `?saison=0..3` et `npm run captures` (Playwright : captures et temps par image dans `captures/`) |
| Textures procédurales avec usure | **Fait, non vérifié à l'image** : bruit en coordonnées du monde (herbe, terre, pierre, feuillage), salissure à la base des murs et coulures ; `?tex=0` pour les couper |
| Sons procéduraux | **Non demandé** : vous aviez exclu l'audio (n° 47) |

Mesure disponible : `npm run fumee` donne le temps de calcul de la logique et de la scène (faux Three.js, sans carte graphique) ; ce n'est pas un temps d'image réel.

## Situer un défaut d'image
Chaque étape de la chaîne se coupe par l'adresse : `?light=0` (ciel et éclairage d'environnement), `?ao=0` (ombres de contact), `?tex=0` (motifs de surface), `?grade=0` (passe finale), `?exposure=0` (exposition automatique), `?soft=0` (ombres douces), `?bloom=0`, `?anim=0` (animations d'ambiance), `?meteo=pluie|neige|clair`, `?dyn=0` (résolution dynamique), `?q=low|medium|high|ultra`. Réglages : `?key=0.25` (gris moyen visé : plus bas = image plus sombre), `?heure=0.3` (0,3 = midi), `?saison=2`. Les captures d'une même vue avec un seul interrupteur à la fois montrent quelle étape est en cause. Un shader qui ne compile pas déclenche un bandeau d'erreur et le repli sur le rendu direct.

Non fait : occlusion ambiante d'écran (SSAO), ombres PCSS à pénombre variable, FXAA, mesures sur carte graphique réelle.

## La Fabrique (bibliothèque d'objets et de matériaux procéduraux)
`src/vendor/fabrique.js` est votre bibliothèque (149 objets, personnages animés, matériaux calculés dans le shader) ; elle est importée comme module et embarquée dans le fichier unique. Elle remplace les modèles de base, qui servent de repli si un objet manque ou échoue (ou avec `?fab=0`) :
- **Bâtiments** (`src/render/fabBuildings.ts`, positions en mètres, 1 unité du monde ≈ 6,5 m) : chaumière, taverne, entrepôt, pêcherie, boulangerie, charpenterie et pavillon de chasse = `maison` (dimensions, étage et matière selon le bâtiment) avec leurs accessoires (`tonneau`, `caisse_bois`, `etabli`) ; tour des remparts = `tour_ronde` ; donjon = grande `tour_ronde` et quatre petites ; cathédrale = `eglise` ; Hôtel de Ville = grande `maison` ; marché = deux `comptoir`, un `tonneau`, une `caisse_bois`. ferme = `maison` de pierre avec tonneau et caisse ; élevage = enclos de quatre `mur_pierre` bas. Scierie, carrière et routes gardent les modèles de base (la Fabrique n'a ni rondins, ni échafaudage de carrière).
- **Arbres** (`arbre`, 8 variantes feuillus et sapins, clonées) et **rochers** (`rocher`, 5 variantes) ; leur taille suit toujours le stock de la parcelle.
- **Villageois** : `villageois` et `villageoise`, animés (`marche` en déplacement, `repos` à l'arrêt) par `fab.animer`. Si les personnages marchent à reculons, le seul réglage à changer est la rotation dans `moveVillagers`.
- `fab.maj(temps)` est appelé à chaque image (flammes et effets animés de la bibliothèque).
- Pas encore utilisés : les matériaux de la Fabrique pour le sol (le sol garde le bruit procédural du jeu), `fab.environnement`, les objets d'ambiance autres que les quatre braseros de la Table Ronde (`torche`, `feu_de_camp`, `fumee`, `bassin`) et la vitrine. Attention : `char` est un char d'assaut dans le catalogue, pas une charrette.

## Tests sans réseau
`npm run test:rapide` construit le jeu puis exécute tous les tests avec un lanceur minimal (`tools/tests-sans-vitest.mjs`, Node 22.13 ou plus), sans installer vitest. `npm test` utilise vitest, et `npm run fumee` fait tourner le jeu avec un faux Three.js (généré à partir des sources).

## Animations d'ambiance, météo et décor vivant
- **Pièces animées des bâtiments** (`src/render/animatedParts.ts`, déclarées par `userData.anim`, qui survit au clonage) : moulin à vent aux ailes de toile qui tournent au rythme du vent (ferme et boulangerie), fanions qui flottent sur les tours des remparts et le donjon, enseigne de la taverne qui se balance. Le vent varie lentement, avec des rafales (`windStrength`).
- **Arbres** : chacun s'incline doucement autour de son pied, déphasé selon sa position ; le vent forcit par mauvais temps.
- **Oiseaux** : sept silhouettes tournent autour de la cité le jour (elles disparaissent la nuit et sous la pluie). **Lucioles** : 48 points lumineux dans les bois la nuit.
- **Météo aléatoire** (`src/render/weather.ts`, effets `pluie` et `neige` de la Fabrique) : pluie au printemps, en été et à l'automne, neige l'hiver, par transitions de six secondes ; elle assombrit un peu la lumière. `?meteo=pluie|neige|clair` impose le temps.
- **Porte sud des remparts** : `herse` de la Fabrique dans la brèche du mur ; la grille se lève le jour et par beau temps, et retombe la nuit ou quand une menace annoncée par une tour de guet approche (deux cycles ou moins).
- **Moines** : deux `moine` de la Fabrique vont et viennent entre la Table Ronde et la cathédrale dès qu'elle est achevée.
- **Eau** : l'effet `eau` de la Fabrique remplace les carreaux du lac (repli sur l'ancien scintillement).
- `?anim=0` fige toutes ces animations (utile pour situer un défaut ou prendre une capture).
- La bibliothèque `src/vendor/fabrique.js` est la version de la dernière vitrine (143 objets, dont des armes modernes que le jeu n'utilise pas). Pas encore utilisés : `chevalier` (pour les batailles, avec ses animations et ses armes), les textures PBR (`chargerPBR`, qui demandent des fichiers).

## Simulateur d'équilibrage
`node tools/construire.mjs && node tools/simulation.mjs [parties] [cycles]` fait jouer trois joueurs automatiques (prudent, moyen, laxiste) sur les règles pures et mesure les issues, les cycles des chapitres, les assauts repoussés et le gaspillage de ressources. C'est un outil de réglage, pas un verdict : les robots jouent autrement qu'un humain.
Les robots préparent l'hiver (réserves de vivres et de bois, entrepôts), épargnent pour le projet prioritaire, cherchent une parcelle reliable par route quand la plus proche est enclavée, et ne précipitent le donjon et la cathédrale qu'une fois leur entretien payable. Mesure (8 graines × 3 joueurs, 800 cycles max) : toutes les parties finissent à Avalon, chapitres 2 / 3 / 4 / 5 aux cycles 49 / 179 / 319 / 449, fin au cycle 540 (90 min à vitesse ×1) ; un assaut par partie en moyenne et aucun ne perce les murs. Avant la correction, 77 à 90 % des parties se perdaient par la colère vers le cycle 60 à 100 : c'était le comportement des robots, pas les règles.

## Batailles visibles
- Chaque assaut saxon déclenche une scène de 16 s sur les remparts (`src/game/camelot-battle.ts`, logique pure et testée ; `src/render/battle.ts`, rendu). Défenseurs : un chevalier par siège occupé plus jusqu'à 4 soldats de la garnison (2 à 9 au total), `chevalier` de la Fabrique avec `epee` et `bouclier`. Assaillants : 3 à 9 pillards (force de l'assaut ÷ 6), `villageois` armés d'une `epee`.
- Assaut repoussé : les pillards courent au mur, se battent, puis tombent (`gisant`) ou fuient. Assaut qui perce : les défenseurs reculent dans la cité et certains tombent.
- Orientation : si les personnages se battent dos à dos, inverser le `+ Math.PI` dans `Battle.update` (`src/render/battle.ts`). Sans la Fabrique (`?fab=0`), simples silhouettes immobiles.
- `npm run fumee` force deux assauts (repoussé, percé) et vérifie que la scène naît, s'anime et disparaît.

## Campagne vallonnée
- Le sol n'est plus un plan : `src/render/relief.ts` (fonctions pures, testées) soulève des collines de 2,4 unités au plus, à partir de 1,5 unité au-delà des remparts, et teinte les sommets (plus clairs) et les creux (plus verts) par couleurs de sommets. Le plateau et ses remparts restent plats.
- Réglages : `RELIEF_MAX` et le rayon plat (`shapeRelief` dans `camelot-world.ts`). Si la mesure sur navigateur est mauvaise, réduire les 80 × 80 segments du sol. Un échec de construction du relief est absorbé : le sol reste plat.
- Bosquets décoratifs (`sceneryTrees`, `plantScenery`) : jusqu'à 420 arbres répartis en groupes hors des remparts, dessinés en deux appels (troncs, cimes). Réduire le nombre (420 dans `plantScenery`) si la mesure sur navigateur le demande ; un échec est absorbé.
- Villageois au travail : `animate(villager, move, vitesse, amplitude)` ; sur un chantier ou un site de production ils rejouent l'animation `attaque` à 55 % de vitesse et 50 % d'amplitude, chargés ils marchent à 0,85 de la vitesse normale. La Fabrique n'a pas d'animation de travail propre : si le geste paraît faux, repasser à `repos` dans `moveVillagers`.
- Outils : `WORK_TOOLS` (`camelot-world.ts`) associe un bâtiment à un objet de la Fabrique (`hache`, `masse`, `pelle`) ; `showTool` l'attache à la main droite à l'aller et le masque au retour, chaque outil n'étant créé qu'une fois par villageois. Aucun effet sans la Fabrique.
- Effets de bataille (`Battle.addEffects`) : effets `fumee` et `feu` de la Fabrique posés au pied du mur, retirés par `Battle.update` à l'échéance (`effectsLeft`) ou par `reset()` à la nouvelle partie. Sans `fab.effet`, la scène se joue sans eux.
- Flèches : `arrowsInFlight` (logique pure, testée) donne les flèches en vol à l'instant t ; `Battle.flyArrows` les affiche avec des `fleche` de la Fabrique (boîte de repli sans elle) et les oriente par différence de deux instants. Si les pointes regardent en arrière, inverser `ARROW_AXIS` dans `src/render/battle.ts`.

## Menu (refonte)
- Avant : un panneau de 300 px avec 21 boutons d'outils et la liste de 17 bâtiments, plus une barre d'humeur, une barre d'alertes et 7 pastilles en haut. Maintenant, trois zones (`src/ui/camelot-ui.ts`, `src/ui/camelot-menu.ts`, `src/styles/camelot.css`) :
  1. Barre du haut : réserves et tendances, habitants, espoir et colère, saison et chapitre, pause et vitesses, bouton ☰.
  2. Barre de construction en bas : outils en icônes (contempler, améliorer, déplacer, réparer, démolir), 4 catégories qui déplient une rangée de cartes (coût en pastilles, description en infobulle), un bouton de calques qui fait défiler Vue normale, Trajets, Secteurs, Réserves, Usure.
  3. Menu « Royaume » (☰ ou M) : Table Ronde, Codex, Défense, Expéditions, Commerce, part de bâtisseurs, priorités, travail, menace, honneur, piété, concorde, aide, recommencer (avec confirmation en deux clics).
- Raccourcis : Espace pause, 1 2 3 vitesses, B catégories, M menu, Échap annuler. Les alertes sont limitées à trois (« +n » ouvre le menu).
- `BUILD_CATEGORIES` doit couvrir chaque bâtiment une seule fois : `tests/camelot-menu.test.ts` le vérifie, à relancer en ajoutant un bâtiment.
- Contempler : la grille carrée de construction (`syncGrid`, `camelot-world.ts`) est masquée dans ce mode, même avec un calque actif ; curseur, fantôme, voiles d'anneaux et cercle d'influence l'étaient déjà. `npm run fumee` le vérifie.

## Durée de la campagne
- Constat : l'écran « Camelot est née » s'ouvrait dès le donjon achevé et le panneau d'objectif s'arrêtait là, alors que l'histoire continuait derrière. Il n'y a plus d'écran de victoire à mi-parcours : seule la fin du règne (Avalon, règne apaisé, Salesbières) conclut la partie.
- Chaque chapitre a ses objectifs affichés dans le panneau (bâtiments, habitants) et un temps de maturation (`CHAPTER_MIN_TICK` dans `camelot-story.ts`, en cycles de 10 s) : chapitres 2 / 3 / 4 / 5 au plus tôt aux cycles 50 / 180 / 320 / 450 (8 min, 30 min, 53 min, 75 min). La fin du règne n'est jamais éligible avant `ENDING_MIN_TICK` = 540 cycles : 90 minutes à vitesse ×1, 45 à ×2, 30 à ×3. Construire tout d'un coup ne fait sauter aucun chapitre (testé).
- Un événement toutes les 36 s de jeu (`STORY_TICK_SECONDS`) étale les 153 épisodes sur toute la partie. Pour allonger ou raccourcir la campagne, modifier ces trois constantes ; `tests/camelot-campagne.test.ts` garde les proportions.
- Mesure du simulateur : les robots saturent leurs réserves (90 % des cycles) pendant l'attente, signe que le milieu de partie manque de dépenses utiles pour un humain ; des bâtiments chers, des améliorations ou des assauts plus nombreux le combleraient.

## Sauvegardes
- Menu ☰ puis « Sauvegardes » (`src/game/camelot-saves.ts` pour la logique, `showSaves` dans `camelot-ui.ts`). Trois emplacements manuels, une autosauvegarde et l'autosauvegarde précédente, chacun avec chapitre, habitants, durée de jeu et date.
- Autosauvegarde toutes les deux minutes (temps réel) et à chaque chapitre, en deux exemplaires ; une partie perdue n'est jamais autosauvegardée. Charger une partie met d'abord la partie en cours de côté dans l'autosauvegarde : un chargement ne détruit rien. Écraser, charger et supprimer demandent un second clic.
- Export en fichier `.json` (nom : chapitre, titre, date) et import : le fichier est assaini (`restoreCityState`, `restoreStory`) puis proposé au chargement, sans rien changer tant qu'on ne confirme pas ; il peut être rangé dans un emplacement libre.
- Les clés de stockage sont `camelot.save.<emplacement>.v1` ; la partie courante garde ses clés historiques (`camelot.city.v2`, `camelot.story.v1`) pour reprendre au rechargement de la page.

## Histoire étoffée (153 épisodes)
- `jeu/assets/data/evenements.json` passe de 100 à 153 épisodes (16 / 37 / 38 / 37 / 25 par chapitre), au rythme d'un toutes les 36 s de jeu. Les nouveaux tirent du cycle arthurien libre de droits : Merlin enfant, Urien, Keu, Nimue, Morgane, Pellinore, Lot, Beaumains, le Chevalier vert, Yvain, Érec, Tristan et Iseut, le Siège périlleux, la nef de Salomon, le roi blessé, la lance sanglante, la vengeance de Gauvain, la comète, Bédivier.
- Règles que `tests/camelot-events.test.ts` garde : deux choix par épisode, effets parmi la liste autorisée, drapeaux exigés posés par un autre épisode, identifiants uniques, au moins 150 épisodes et un minimum par chapitre.
- Simulateur : les robots achètent maintenant au marché, gardent du bois pour l'hiver, multiplient scieries et fermes avec la population et gardent de la place pour la cathédrale. Limite connue : après ces changements ils n'atteignent plus tous la fin du règne (les robots remplissent la cité ou manquent de pierre), la dernière mesure complète de la fin de partie date d'avant ces réglages (4 parties sur 6 à Avalon, les pertes venant du froid).

## Vue 3D : rotation, inclinaison, zoom
- La caméra n'est plus fixée à l'angle isométrique : `src/game/camelot-camera.ts` (logique pure, testée) en fait une caméra orbitale autour d'un point visé. Vue d'origine inchangée (`DEFAULT_VIEW`, touche V ou bouton ⌂).
- Souris : clic droit glissé = tourner et incliner ; Maj + clic droit, ou clic molette glissé = déplacer ; molette = zoom. Tactile : un doigt pour viser, deux doigts pour zoomer, tourner et déplacer. Clavier : Q et E tournent, R et F inclinent, + et − zooment, V revient à la vue d'origine ; ZQSD ou flèches déplacent en suivant la rotation. Sept boutons à droite de l'écran font la même chose.
- Zoom : de 0,09 (environ 3 unités du point visé, un villageois en gros plan) à 2,3 (vue d'ensemble) ; avant, de 0,68 à 1,62. Inclinaison : de 11° à 83°. Le point visé reste à 18 unités du centre de la cité au plus. Réglages : `ZOOM_MIN`, `ZOOM_MAX`, `PITCH_MIN`, `PITCH_MAX`, `TARGET_RADIUS`.
- Un geste à deux doigts, ou les 300 ms qui le suivent, ne pose aucun bâtiment par erreur.

## Fiche de bâtiment
- En mode Contempler (☞, ou Échap), un clic sur un bâtiment ouvre sa fiche (`src/game/camelot-inspect.ts`, logique pure et testée ; `updateInspector` dans `camelot-ui.ts`) : état ou avancement du chantier, usure, production estimée par cycle, consommation, rendement détaillé (niveau, route, personnel, usure, saison), gisement restant à proximité, logement, postes, entretien, et les actions Améliorer, Réparer, Démolir avec leur coût ou ce qu'elles rendent. Démolir demande un second clic. Cliquer le sol nu ou une route ferme la fiche.
- La production affichée ignore les lois et les pénalités du royaume (famine, froid, deniers impayés) : c'est une estimation, d'où le « ≈ » à garder en tête.

## Courbes du royaume et sélection
- Menu ☰ puis « Courbes du royaume » : bois, pierre, vivres, deniers, habitants, espoir et colère dessinés sur les 240 derniers cycles (40 minutes de jeu à vitesse normale), avec la valeur actuelle, l'amplitude et une flèche de tendance sur douze cycles (`src/game/camelot-stats.ts`, logique pure et testée ; `showStats` dans `camelot-ui.ts`). L'historique est gardé dans `camelot.history.v1` et repart à zéro à la nouvelle partie ou au chargement d'une sauvegarde.
- Le bâtiment dont la fiche est ouverte est entouré d'un anneau doré qui pulse (`updateSelection`, `camelot-world.ts`).

## Niveaux d'amélioration (milieu de partie)
- `MAX_LEVEL` passe de 3 à 5 (`camelot-rules.ts`) : les niveaux 1 à 3 restent libres, le niveau 4 exige un donjon achevé, le niveau 5 une cathédrale achevée (`upgradeRequirement`). Chaque niveau coûte 0,6 × niveau × le prix de base (de 1,8× au niveau 3 à 2,4× au niveau 4), augmente le rendement de 50 % du rendement de base et loge deux habitants de plus par chaumière. La fiche de bâtiment et le message de refus disent ce qui manque.
- But : donner des dépenses utiles pendant les 90 minutes de la campagne, alors que les réserves saturaient. Les robots du simulateur n'améliorent rien : leur mesure ne montre donc pas encore cet effet.

## Conseils contextuels (didacticiel)
- 14 conseils (`src/game/camelot-tips.ts`, logique pure et testée) apparaissent un à la fois, chacun une seule fois, quand ils servent : premières pierres, routes, chaumières, fiche de bâtiment (☞), vue 3D, hiver qui approche, réserves pleines, vivres qui baissent, usure, assaut imminent, Table Ronde, améliorations, sauvegardes, chapitres.
- Règles d'affichage (`maybeShowTip`, `camelot-ui.ts`) : jamais pendant un événement, une fenêtre ou le chargement, jamais après une défaite, au plus un toutes les 40 secondes réelles (`TIP_COOLDOWN`). Boutons « Compris » et « Plus de conseils » ; la mémoire est dans `camelot.tips.v1`.
- Pour ajouter un conseil : une entrée dans `TIPS` avec sa condition ; `tests/camelot-tips.test.ts` garde l'unicité et la longueur des textes.

## Rendu : réutilisation de la Fabrique (Vitrine)
- La Vitrine fournie contient la même bibliothèque que `src/vendor/fabrique.js` (143 objets, aucun de plus) : il n'y avait pas de modèle ou de texture nouveaux à importer, mais des objets médiévaux que le jeu n'exploitait pas pour ses remparts.
- Remparts : l'enceinte n'est plus faite de 56 boîtes grises et de cylindres. Elle utilise `mur_pierre` (pierre texturée, créneaux, `buildFabRamparts` dans `camelot-world.ts`) pour les 55 pans et `tour_ronde` (toit compris) pour les six tours, fusionnés par matériau (`src/render/mergeObject.ts`) : quelques appels de dessin au lieu d'environ 70. Les matériaux sont copiés pour que le mur rougisse quand ses points de solidité baissent. Sans la Fabrique, ou en cas d'erreur, l'ancien mur de boîtes revient automatiquement.
- Table Ronde : douze tabourets (`tabouret`) l'entourent, un par chevalier de la légende (`seatTheTable`).
- Cadre jaune de chantier : il n'apparaît plus en mode Contempler (il restait visible autour des bâtiments en construction).
- Objets de la Fabrique encore inutilisés qui conviendraient : `chateau`, `porte_bois`, `torche`, `drapeau`, `colonne`, `escalier`, `gargouille`, `tribune`, `table_banquet`, `autel`, `chandelier`, `bibliotheque`, `feu_de_camp`, `lampadaire`, `croix`.

## Son et musique (généré, sans fichier)
- `src/render/audio.ts` (WebAudio) : ambiance de vent, d'oiseaux le jour au printemps et en été, de grillons les nuits chaudes, de pluie ; une musique lente en mode dorien (pad par accords de 16 s et notes pincées) ; des bruitages (clic, chantier posé et achevé, cloche de chapitre, événement, cor et cliquetis de bataille, avertissement). `src/game/camelot-sound-mix.ts` (logique pure, testée) règle les gains selon l'heure, la saison et la météo, et fait taire la musique pendant les combats.
- Le son ne démarre qu'au premier clic ou à la première touche (règle des navigateurs). Menu ☰ puis « Son » : ambiance et musique, ambiance seule, coupé. Réglage mémorisé dans `camelot.sound.v1`. Sans `AudioContext`, tout est sans effet.
- Réglages à ajuster à l'oreille : les gains dans `applyMix`, les durées et volumes dans `sfx`, `chirp`, `padChord` de `audio.ts`.

## Lot A (légendes arthuriennes) : Terre Gaste et reliques
- Sources : Chrétien de Troyes et la Vulgate (le Roi Pêcheur blessé, la Terre gaste), Robert de Boron et Malory (l'épée dans la pierre, Excalibur et son fourreau, la Dame du Lac), la Vulgate (la Lance sanglante, le Graal), les récits de Tristan (la harpe). Tous du domaine public.
- Terre gaste (`wastelandLevel`, `camelot-story.ts`) : de 0 à 100. À partir du chapitre 4 elle croît pendant 20 minutes de jeu (15 au départ), réduit de moitié au plus les récoltes des fermes et des pâturages, ocre le sol de la campagne, et se guérit avec la fin de la Queste. Chaque épisode qui soulage le royaume (Roi blessé secouru, Lance rapportée, feu sacré, chapelle périlleuse, pèlerin aveugle : drapeaux `soulage-…`) retire 20 points. Alerte à 25 %, ligne dédiée dans la fiche de bâtiment et dans le menu Royaume.
- Reliques (`RELICS`, `camelot-rules.ts`) : Excalibur (+20 défense), Fourreau (+10 défense, +1 espoir par cycle ; Morgane peut le voler au chapitre 3), Lance sanglante (+1 espoir, colère −1), Saint Graal (+3 espoir, +4 vivres, Terre gaste guérie), Harpe de Tristan (+2 deniers, +1 espoir). Elles se gagnent par l'effet `relic` des épisodes (préfixe `-` pour en perdre une), sont sauvegardées avec la cité et listées dans le menu Royaume avec leur effet en infobulle.
- 4 nouveaux épisodes : « L'épée que nul ne tire » (ou la demande à la Dame du Lac), « Le fourreau de la Dame », « Le fourreau dérobé », « La terre se dessèche ».

## Lot B (légendes arthuriennes) : fêtes et tournois
- Fêtes (`src/game/camelot-feasts.ts`, logique pure et testée) : Pâques, Pentecôte (la coutume d'Arthur, qui ne s'assoit pas avant qu'une aventure arrive), Toussaint et Noël reviennent chaque année (48 cycles), au même moment de la saison, et passent avant les épisodes du récit. Aucune avant le cycle 24 ; une partie chargée tard ne rejoue pas les années écoulées. Deux choix chacune, dont un sans coût ; les dépenses suivent la taille de la cité. Le jour de la dernière fête est mémorisé dans la sauvegarde (`lastFeast`).
- Tournoi aux lices (`src/game/camelot-tournament.ts`) : depuis l'écran Table Ronde (menu Royaume), un chevalier assis à la Table affronte un rival. Il faut la salle de la Table achevée, 20 deniers et 15 vivres, et 24 cycles (4 minutes de jeu) entre deux tournois. Le score vaut la prouesse (Lancelot 96, Galaad 92, Tristan 90, Gauvain 88, Perceval 78, Bohort 76), plus la loyauté, plus 4 avec Excalibur, plus de la chance, contre un rival de 55 à 90. Quatre issues : triomphe, victoire, défaite honorable, blessure d'orgueil, avec leurs deniers, espoir, honneur et loyauté.
- Pas de bâtiment « lices » à part : il aurait demandé un modèle 3D et une icône ; les lices restent une action de la Table Ronde.

## Lot C (légendes arthuriennes) : douze chevaliers
- Six chevaliers rejoignent la Table (`KNIGHTS`, `SEATS`, `KNIGHT_POWERS`, `camelot-rules.ts`) : Keu l'intendant (fournil : +3 vivres, +1 colère), Yvain au lion (pêcherie : +12 défense, +1 espoir), Érec (pavillon de chasse : +1 espoir, −1 colère), Pellinore (scierie : +2 vivres, +2 deniers), Bédivier (carrière : +5 défense, +20 avec Excalibur), Gareth-Beaumains (charpenterie : production +5 %, +1 espoir). Sources : Chrétien de Troyes (Érec et Énide, Yvain), Malory (Pellinore, Gareth, Bédivier, Keu).
- Ils ne siègent que si leur structure est bâtie **et** si la salle de la Table l'est aussi (`TABLE_KNIGHTS`), ce qui garde leurs pouvoirs pour le milieu de partie : la scierie et la carrière existent dès le chapitre 1. Une ancienne sauvegarde se recharge avec eux à loyauté 70.
- Six épisodes existants font maintenant varier leur loyauté (Keu et les mots, Beaumains, Yvain et le lion, Érec et Énide, Pellinore, la promesse de Bédivier) et trois épisodes nouveaux les mettent en scène : la fontaine de Barenton, la Bête Glatissante, Keu et les marmites. L'histoire compte 160 épisodes.
- Prouesse au tournoi : Yvain 86, Érec 84, Gareth 82, Pellinore 80, Bédivier 72, Keu 62.

## Lot D (légendes arthuriennes) : les enchantements de Merlin
- Trois nouveaux enchantements, à 15 deniers chacun, qui se partagent les charges de Merlin (trois au départ, six au plus) : Brume d'Avalon (la prochaine crise est repoussée de 12 cycles), Prophétie (la nature et la date de la prochaine crise sont annoncées quelle que soit la distance, espoir +2) et Guérison de Viviane (espoir +8, colère −8, usure de tous les bâtiments réduite de moitié). Avec Moisson, Muraille et Sérénité, six sorts pour trois charges : il faut choisir.
- Nouvel effet d'épisode `merlin` (nombre de charges ajoutées ou retirées) : « Les livres de Merlin » (chapitre 3, −15 deniers, +1 charge) et « Merlin et Viviane en Brocéliande » (chapitre 4) où l'on laisse partir l'enchanteur avec Viviane (plus de charges, +honneur, +espoir) ou où on le retient un dernier hiver (+2 charges, mais −piété et −concorde). Sources : Vulgate et Robert de Boron (Merlin enfermé par Viviane en Brocéliande), Malory (Nimue).
- L'histoire compte 162 épisodes.

## Modèles importés et rochers (ProcThreeTree, licence MIT)
- Rochers : repris du dépôt, en données. Le fichier `rocks.js` fourni donne 26 préréglages ; neuf d'entre eux (granit, calcaire, bloc erratique, gneiss, poudingue, ardoise, schiste, galet, silex) forment le catalogue `src/game/camelot-rocks.ts`. Le jeu calcule lui-même leur forme (`camelot-rock.ts`, testé : intersection de plans de fracture lissée par la rondeur, gradins du litage, rugosité) et leurs couleurs de sommets (matrice, inclusions selon le motif, lichen sur les faces tournées vers le ciel) ; `src/render/rockMesh.ts` les transforme en maillages. Ils remplacent les rochers de la Fabrique pour les gisements de pierre du plateau (un tirage de gros blocs) et sèment environ 90 rochers sur les collines autour de la cité (maillages instanciés, deux graines par roche).
- Arbres : repris, code compris (l'archive complète du dépôt a été fournie ensuite). Le générateur est copié sans modification dans `src/vendor/procthreetree/` (licence MIT, `LICENSE` et `LISEZMOI.md` y figurent). `src/render/procTrees.ts` crée huit espèces de la Bretagne (`src/game/camelot-proctrees.ts` : chêne pédonculé et sessile, hêtre, bouleau, pin sylvestre, orme des montagnes, aulne, saule marsault) avec `createForestModel` à très bas niveau de détail (`PROC_TREE_DETAIL` 0,035, textures de 256 px), une espèce après l'autre en laissant la main au navigateur, puis sème 150 arbres sur les collines en maillages instanciés (écorce et feuillage, ombres, vent du générateur lié à la météo). Pendant la génération, ou si elle échoue, les arbres coniques simples restent affichés.
- Coût : environ 0,6 Mo de plus dans le fichier HTML unique (de 0,56 à 1,17 Mo de JavaScript hors Three.js). `CAMELOT_SANS_ARBRES=1 npm run build` les retire et garde les arbres simples. Budget d'images : 150 arbres × environ 3 000 à 7 000 triangles ; à mesurer sur navigateur, puis ajuster `PROC_TREE_COUNT` et `PROC_TREE_DETAIL`.
- Limite : le dépôt demande Three.js ^0.187.0 et le projet ^0.180.0 ; je n'ai pas pu exécuter le générateur ici (pas de Three.js installé), donc il n'a jamais tourné. Le build, lui, a été vérifié (tous les imports se résolvent). Si `npm run build` ou le premier lancement échoue, passer `three` à ^0.187.0 dans `package.json`.
- Correction : j'avais écrit que le dépôt ne contenait pas de rochers. C'était faux, il en contient 26 préréglages ; l'erreur venait d'un README qui ne les citait pas.
- `npm run build` intègre les GLB du manifeste en base64 dans `dist/camelot.html`. `SOURCES.md` liste toutes les sources externes et leurs licences.

## Écran de chargement
- L'écran existait (barre et phrase d'étape) mais le jeu s'ouvrait avant d'avoir fini : arbres, rochers et modèles importés arrivaient ensuite, en apparaissant d'un coup. Désormais `CamelotCity.load` prépare tout avant l'ouverture, avec une barre qui ne recule jamais (testé) :
  1. 4 à 44 % : les prototypes de chaque bâtiment (comme avant) ;
  2. 45 à 85 % : les chroniques, les roches calculées (`warmRocks`), les huit espèces d'arbres du générateur une à une avec leur nom, les modèles GLB importés, puis la plantation du décor ;
  3. 88 à 96 % : le ciel, la compilation des ombres et lumières (`renderer.compile`), trois images dessinées à l'abri de l'écran pour envoyer textures et tampons à la carte graphique ;
  4. 100 % : le bouton « Entrer dans Camelot » (clic, Entrée ou Espace) remplace la barre. Il laisse lire l'écran jusqu'au bout et sert de geste qui débloque le son.
- Les vues de débogage et de capture (`?vue`, `?heure`, `?saison`, `?fps`) sautent le bouton. Une phrase tirée des récits arthuriens change à chaque chargement (`LOADING_LINES`, `camelot-ui.ts`).
- Si un module échoue (arbres, modèles, roches), le chargement continue avec les décors simples au lieu de bloquer.
- Limite : tout ce qui est généré s'ajoute au temps d'attente. Le générateur d'arbres n'a jamais été chronométré ; si l'attente dépasse quelques secondes, réduire `TREE_SPECIES` ou `PROC_TREE_DETAIL`.

## Fluidité : régulateur automatique du décor
- Constat : le jeu se figeait avec les arbres du générateur (génération synchrone lourde au chargement, puis beaucoup de triangles dessinés). La résolution dynamique existante règle la netteté de l'image mais lentement (45 images) et plafonne les durées à 50 ms : elle ne voit pas un gel. Un second régulateur règle maintenant le **contenu** de la scène.
- Régulateur (`src/game/camelot-governor.ts`, logique pure et testée, appliqué par `CamelotCity.regulate` avec la vraie durée de chaque image) : cinq niveaux, du « complet » (150 arbres détaillés avec ombres, tous les rochers) à « simple » (arbres coniques seuls) : trois images de plus d'un quart de seconde coupent tout de suite les arbres détaillés ; une lenteur soutenue (images à plus de 40 ms) allège d'un niveau, ou de deux sous 8 images par seconde, à raison d'un changement toutes les 1,2 s ; un pic isolé ne déclenche rien, ni les 2,5 premières secondes. Après 15 s à plus de 70 images par seconde, un niveau est rétabli ; si cela provoque un nouvel allègement, le niveau atteint devient un plancher (pas d'oscillation). Un message prévient à chaque changement.
- Mémoire : le dernier niveau est dans `camelot.quality.v1`. À partir du niveau 3, le chargement ne génère plus du tout les arbres détaillés (plus de gel au démarrage) ; ils ne reviennent pas tant que le niveau mémorisé reste lourd.
- Chargement : une sonde génère d'abord un arbre minuscule (détail 0,02, textures de 128 px). Si elle dépasse 700 ms (`PROC_TREE_PROBE_MS`), les arbres détaillés sont abandonnés et le niveau « simple » est mémorisé ; sinon les espèces sont générées une à une, avec un budget total de 9 s (`PROC_TREE_BUDGET_MS`), le reste étant ignoré.
- Menu ☰ : « Décor » fait tourner automatique, complet, économe, simple. Sorties de secours dans l'adresse : `?arbres=0` coupe les arbres détaillés, `?decor=0` à `?decor=4` fixe le niveau.
- Limite : le générateur est synchrone et ne peut pas être interrompu pendant un arbre. La sonde protège contre une machine lente, pas contre un arbre isolé qui prendrait des dizaines de secondes. Aucun de ces seuils n'a pu être mesuré sur un navigateur : à ajuster selon ton retour.

## Lot E (légendes arthuriennes) : voisins et diplomatie
- Quatre royaumes voisins (`REALMS`, `camelot-rules.ts`) : Orcanie (le roi Lot), Galles (le roi Urien), Gorre (Méléagant), Rome (l'empereur Lucius), tirés de Geoffroy de Monmouth, Chrétien de Troyes et Malory. Relation de −100 à 100, mémorisée dans la sauvegarde (`relations`), qui dérive d'un point vers 0 tous les douze cycles.
- Alliés (60 et plus) : Orcanie +8 défense, Galles +2 deniers, Gorre +1 espoir, Rome +3 deniers par cycle. Ennemis (−40 et moins) : Orcanie +1 colère, Galles −1 vivre, Gorre −1 espoir, Rome −1 denier par cycle.
- Menu ☰ puis « Diplomatie » : barre de relation, effet en vigueur et bouton « Offrir un présent » (20 deniers, plus un demi-denier par point de relation positive ; +12 de relation).
- Nouvel effet d'épisode `relation` (par royaume) et neuf épisodes qui le font varier : trois existants (Les envoyés d'Urien, La querelle de préséance, Les envoyés de Rome) et six nouveaux (Les marchands de Galles, Une alliance par le mariage, La reine enlevée, Le complot d'Orcanie, Les prisonniers de Gorre, Le défi de Lucius). L'histoire compte 168 épisodes.
- Pas de nouvelles crises dans le calendrier de crises (assaut, tempête, peste) : les enlèvements et ambassades sont des épisodes du récit, qui s'appuient sur les relations. Ajouter un type de crise demanderait des changements de la résolution, des alertes et de l'équilibrage.

## Lot F (légendes arthuriennes) : l'affaire de la reine, cinq fins, héritage
- Trois épisodes suivent la liaison de Guenièvre et de Lancelot : « Les soupçons d'Agravain » (chapitre 4 ; l'écarter ou écouter ses preuves), « L'embuscade d'Agravain » (chapitre 5 ; prévenir Lancelot ou laisser faire) et « La reine devant la loi » (chapitre 5 ; bûcher ou couvent). Ils s'enchaînent par des drapeaux (`preuves-reunies`, `agravain-ecarte`, `scandale-public`…) et font varier honneur, concorde et loyautés. Sources : Chrétien de Troyes (le Chevalier de la charrette) et la Vulgate (la Mort le Roi Artu). L'histoire compte 171 épisodes.
- Cinq fins (`endingFor`, `camelot-story.ts`), de la plus haute à la plus sombre : **Sarras** (Graal trouvé, vérité dite, piété 80 et concorde 55 : Galaad monte au ciel), **Avalon** (Graal trouvé, vérité dite, piété 60), **règne apaisé** (concorde 65 sans rumeur étouffée), **l'usurpation de Mordred** (honneur et concorde sous 35), **Salesbières**. La sauvegarde reconnaît les cinq.
- Héritage du roi qui reviendra : à la fin d'un règne, la plus précieuse relique possédée (Graal, puis Excalibur, Fourreau, Lance, Harpe) est mémorisée (`camelot.legacy.v1`) et donnée à qui recommence une partie. L'écran de fin l'annonce. Pour s'en passer, effacer cette clé.

## Lot G (légendes arthuriennes) : armoiries et manuscrit enluminé
- Armoiries (`src/game/camelot-heraldry.ts`, logique pure et testée) : treize écus dessinés en SVG, sans image (Arthur et les douze chevaliers, chacun avec une charge différente : couronnes, croix, pentacle, bandes, chevron, sautoir, bordure, burelles, chef, tourteaux, étoile, épée, pal). Seules trois armes sont traditionnelles : Arthur (trois couronnes d'or sur azur), Galaad (croix de gueules sur argent) et Gauvain (le pentacle d'or sur gueules du poème anglais *Sir Gauvain et le Chevalier vert*). Les dix autres sont des armes d'invention, inspirées du caractère du chevalier, et signalées comme telles dans l'infobulle. Les écus apparaissent dans la liste des chevaliers de la Table, sur les boutons de tournoi et, pour Arthur, sur l'écran de chargement.
- Manuscrit enluminé : les cartes d'événements prennent l'allure d'une page de manuscrit : double filet et fleurons aux angles, rubrique (le nom du volume) en rouge, titre souligné, texte justifié et lettrine rouge et or (`lettrine`, qui saute espaces et guillemets, gère les accents et ne fait rien si le texte commence par un chiffre). Le décor est en CSS seul.
- Bannières armoriées en 3D (`src/game/camelot-banners.ts`, placements purs et testés ; `src/render/banners.ts`, rendu) : sept toiles de 0,44 × 0,66 unité suspendues à l'extérieur du mur, une par tour (Gauvain, Lancelot, Galaad, Tristan, Perceval, Bohort) et celle d'Arthur à la porte. L'écu SVG est dessiné sur une toile (`CanvasTexture`) une fois l'image décodée ; le vent les fait osciller. Elles ne servent pas la `drapeau` de la Fabrique : l'écu y aurait demandé une texture sur mesure.

## Vérification de bout en bout par le simulateur
- Après les lots A à G, un joueur automatique (`tools/simulation.mjs`, politique « moyen ») a mené une partie complète jusqu'à la fin : chapitres aux cycles 49, 179, 319 et 449, 164 épisodes vus, quatre reliques (Excalibur, Harpe, Lance, Graal), fin **Sarras** au cycle 540 (le plus tôt possible), sans défaite ni erreur. Une autre graine est restée au chapitre 2 : le robot remplit la cité avant de poser le donjon dans son secteur, un défaut du robot, mais aussi un piège possible pour un joueur, d'où le conseil « Garder de la place pour les chevaliers ».
- Ce que cela ne prouve pas : le simulateur ignore la diplomatie, les tournois, les fêtes et les sorts de Merlin (ses choix d'épisodes sont automatiques), et Sarras arrive facilement à un robot qui prend toujours le Graal ; les seuils des fins sont à régler avec des joueurs.

## Alerte « plus de place » (anti-blocage)
- `src/game/camelot-space.ts` (logique pure, testée) : pour les bâtiments d'objectif du chapitre courant (donjon et marché au chapitre 2 ; cathédrale, taverne et salle de la Table au chapitre 3) qui ne sont pas encore posés et sont débloqués, il cherche une parcelle où les poser (directement ou après une route). S'il n'y en a plus, une alerte « Plus de place pour : … Démolissez une maison » apparaît en tête des alertes (un clic sélectionne l'outil de démolition). Le contrôle se fait une fois par cycle.

## Chronique du règne
- Les cartes de fin et de chute montrent la chronique du règne (`src/game/camelot-chronicle.ts`, logique pure et testée) : durée, chapitre atteint, habitants, crises, épisodes et fêtes vécus, chevaliers à la Table, reliques, alliés et ennemis, honneur, piété et concorde.
- En cas de chute, deux ou trois conseils suivent la cause (remparts, famine, froid, caisse vide) pour le règne suivant.

## Version 0.4 : premiers essais dans un vrai navigateur (26/12/2026)
Le jeu n'avait été vérifié qu'avec un faux Three.js. Vu à l'écran, il révélait plusieurs défauts, corrigés ici.
- **Écran d'entrée invisible** (bloquant) : il était placé dans `.game-shell`, dont l'opacité restait à 0 jusqu'à l'ouverture. Le bouton « Entrer dans Camelot » ne se voyait pas.
- **Installation impossible** : `esbuild` 0.25 entrait en conflit avec `vitest` 5. Passé à 0.28.
- **Remparts blancs** : `Material.clone()` ne copie ni le shader ni ses définitions, et la teinte était remplacée par du blanc. La fusion garde aussi l'attribut `aFab` et se fait en mètres (`src/render/mergeObject.ts`).
- **Sol** (`src/render/plateau.ts`) : les parcelles carrées sont toujours la règle du jeu, mais le sol est continu : rives d'étang creusées, sous-bois, éboulis, terre battue, pavés. Le quadrillage apparaît avec un calque.
- **Saisons au sol et dans les arbres** : neige et roux gagnent en quelques secondes ; la Terre gaste assèche l'herbe.
- **Horizon** : campagne prolongée et couronne de montagnes ; le bord du monde n'est plus visible.
- **Table Ronde** (`src/render/roundTable.ts`) : plateau peint à douze noms, estrade, douze sièges.
- **Nuit** : lune plus claire, feu de la Table.

Réglages : couleurs du sol dans `groundMaterial`, profondeur des étangs `LAKE_DEPTH`, montagnes `buildHorizon(seed, rayon intérieur, rayon extérieur)`, noms des sièges `SEATS`.
