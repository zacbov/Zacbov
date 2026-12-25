# PHARMA-FOOT

Foot arcade multijoueur local : **un seul écran** (PC / TV), les téléphones en
manettes, relais WebSocket Cloudflare.

Cette version est une **reconstruction** suivant `claude/methode-rendu-et-fluidite.md`
du projet. L'ancien build (three r128 en CDN, un fichier de 1 750 lignes modifié
par remplacements de chaînes) ne pouvait pas atteindre ce niveau par retouches :
r128 n'a ni la courbe AgX ni les morceaux de shader nécessaires aux ombres douces,
et la méthode interdit explicitement les deux pratiques. Le gameplay déjà validé
a été porté tel quel, puis complété.

---

## Déploiement

Le worker n'a pas changé. Le dossier `public/` ne contient plus que **deux
fichiers autonomes** : tout est embarqué, three.js compris.

```powershell
cd worker
npx wrangler deploy                     # relais, uniquement si pas déjà fait
cd ..
npm install                             # three + esbuild (développement)
npm run build                           # -> public/index.html + public/controller.html
npx wrangler pages deploy public --project-name pharmafoot
```

Contrôle du relais : `https://pharmafoot.zacharybov.workers.dev/health` → `ok`.
Si le worker porte un autre nom, changer `RELAY` dans `src/engine/net.js` et
`src/controller/main.js`, puis réassembler.

---

## Arborescence

```
src/
  engine/   params, bus d'événements, qualité, boucle, réseau, encodeur QR
  game/     SIMULATION PURE — config, état, physique, IA, règles, ralenti
  render/   renderer HDR, ciel, lumière, matières, stade, joueurs, effets,
            caméra, HUD, post/ (occlusion, bloom, exposition, composite)
  audio/    synthèse, bus, réverbération, spatialisation
  controller/  page manette
build/      gabarits HTML + assemblage esbuild
tools/      sim.mjs (headless), shot.py (captures), bench.py (mesures)
public/     SORTIE : index.html (605 Ko) + controller.html (18 Ko)
worker/     relais Durable Object (inchangé)
```

`src/game/` n'importe pas three : la simulation tourne telle quelle sous Node,
donc les tests ne reposent sur aucun simulacre de moteur 3D.

---

## Conformité à la méthode

| § | Exigence | État |
|---|---|---|
| 1 | Un seul HTML, aucune ressource externe | ✅ sauf Google Fonts (exception tolérée) |
| 2 | Modules ES par domaine, three par npm (r180), build esbuild | ✅ |
| 2 | Bus d'événements, contexte unique, `update(dt)`, try/catch par système | ✅ |
| 2 | Réglages en tables de tête de module | ✅ `game/config.js`, `engine/quality.js` |
| 3 | Ordre socle → budget → ressenti → lumière → matières → monde | ✅ suivi, chaque étape mesurée |
| 4 | Niveaux de qualité + résolution dynamique | ✅ valeurs de la méthode |
| 4 | Amortissement exponentiel, pas de `lerp` à facteur fixe | ✅ caméra, foule, HUD |
| 4 | Aucune allocation en jeu, bassins préalloués | ✅ particules, traînée, traces, ralenti (Float32Array) |
| 4 | Géométrie fusionnée, InstancedMesh, compilation au chargement | ✅ gradins fusionnés, public instancié, `renderer.compile` |
| 4 | HUD en DOM, écrit seulement quand la valeur change | ✅ |
| 5 | HDR linéaire + MSAA + texture de profondeur, repli en direct | ✅ |
| 5 | Ciel procédural capté au PMREM | ✅ |
| 5 | Un seul soleil, ombres PCSS greffées dans le shader | ✅ 8 occulteurs / 16 filtrage |
| 5 | Occlusion demi-résolution, remontée bilatérale, atténuée à la lumière | ✅ |
| 5 | Exposition automatique pondérée au centre, 1,5 s, bornée | ✅ 0,55–1,35 (ajusté pour le nocturne) |
| 5 | Bloom conservant l'énergie, Karis au premier niveau, 0,065 | ✅ |
| 5 | ACES tirée vers AgX (0,25) | ✅ |
| 5 | Étalonnage, vignette, aberration, grain, netteté, tramage, FXAA | ✅ une seule direction de couleur |
| 5 | Un paramètre d'URL par effet | ✅ voir tableau plus bas |
| 6 | Tout procédural, usure en coordonnées monde | ✅ **le marquage du terrain est un champ de distance dans le shader** : net au ras du sol |
| 6 | La rugosité raconte la surface | ✅ bandes de tonte, usure, pourtour |
| 7 | Trois retours par action, préavis, HUD minimal | ✅ image + son + vibration sur chaque action |
| 8 | Aucun fichier audio, bus séparés, réverbération, spatialisation | ✅ 8 générateurs, 14 voix, convolution synthétique |
| 9 | Paramètres d'URL, scènes vitrines, captures, mesures, panneau d'erreur | ✅ `?showcase=1`, `tools/shot.py`, `tools/bench.py` |
| 11 | Trois polices max, couleurs en variables CSS, encoches, mouvement réduit | ✅ serif + mono, `env(safe-area-inset-*)`, `prefers-reduced-motion` |

Non fait, et assumé : brume volumétrique, reflets planaires, flou de mouvement
(§5 « atmosphère », à n'ajouter qu'ensuite) et musique en couches (§8).

---

## Ce que le jeu gagne

**Rendu** — ciel procédural capté en carte d'environnement, ombres douces à
pénombre variable, occlusion ambiante, bloom, exposition automatique, courbe
ACES→AgX, étalonnage nocturne, nappes de lumière des quatre mâts calculées sur
la pelouse, pourtour sombre, public assis en rangées animé dans le shader
(un seul appel de dessin), gradins fusionnés, panneaux publicitaires.

**Terrain** — plus aucune texture de marquage : lignes, rond central, surfaces,
arcs, points de penalty et corners sont des champs de distance évalués par pixel.
Ils restent nets quand la caméra du ralenti descend à hauteur de pelouse, et
s'effacent là où la pelouse est piétinée.

**Jeu** — ajouts à la simulation déjà validée :
- **deux périodes avec changement de camp** (tout le code de direction passe par `attackDir`) ;
- **volée** : bouton tir sur un ballon aérien à portée, frappe plus puissante et plus tendue ;
- **premier contact lourd** : récupérer une balle rapide en pleine course la fait fuir devant au lieu de la coller au pied ;
- **statistiques de fin de match** : possession, tirs, cadrés, tacles, fautes, arrêts, passes ;
- endurance qui pèse sur la vitesse une fois vide.

**Manette** — même protocole, interface refaite (serif + mono, pastille d'équipe,
jauge de charge, vibrations graduées), toujours 18 Ko.

---

## Paramètres d'URL

| Paramètre | Effet |
|---|---|
| `?q=low\|medium\|high\|ultra` | force le niveau de qualité |
| `?dynres=0` | fige la résolution (captures, mesures) |
| `?ao=0` `?bloom=0` `?shadows=0` `?pcss=0` `?autoexp=0` `?grain=0` `?fxaa=0` `?crowd=0` `?sky=0` | coupe un effet |
| `?post=0` | rendu direct, sans chaîne HDR (repli) |
| `?stats=1` | compteur images/s, échelle, résolution, appels de dessin |
| `?showcase=1` | scène vitrine : une rangée de joueurs, tous les motifs, caméra rapprochée |
| `?autostart=1` | lance un match sans manette |
| `?fixedcam=1` | caméra fixe pour comparer deux versions |
| `?room=ABCD` | force le code de salon |

---

## Mesures

`python3 tools/bench.py`, 900×506, **rendu logiciel** (llvmpipe) : les valeurs
absolues ne disent rien de ta machine, seul le **coût relatif** est exploitable.

| Cas | ms/image | Appels | Écart |
|---|---|---|---|
| tout (high) | 300 | 534 | — |
| sans ombres | 216 | 272 | −28 % |
| sans occlusion | 250 | 462 | −17 % |
| sans bloom | 283 | 414 | −6 % |
| sans public | 283 | 480 | −6 % |
| sans chaîne HDR | 150 | 468 | −50 % |
| tout (medium) | 183 | 488 | −39 % |
| tout (low) | 100 | 290 | −67 % |

Les ombres sont le poste le plus lourd (passe de carte + filtrage PCSS 16 taps) ;
c'est le premier levier si ça rame. La résolution dynamique a été vérifiée de
bout en bout : échelle 1,00 → 0,80 → plancher, puis rétrogradation automatique
high → medium, sans aucune erreur.

---

## Validation

- **Simulation sans affichage** (`npm run sim`) : 8 configurations, matchs
  complets de 4 minutes en deux périodes. Invariants vérifiés à chaque image —
  aucune exception, aucune position NaN, ballon jamais hors terrain, jamais
  inerte plus de 6 s, vitesse joueur ≤ 17 u/s, tout ralenti démarré se termine,
  tous les matchs atteignent la fin du temps réglementaire.
- **Captures réelles** en Chrome headless (WebGL2 + cibles flottantes), regardées
  une par une : salon, scène vitrine, phase de jeu, coup franc, but, ralenti,
  manette. C'est ce qui a fait apparaître les défauts corrigés ci-dessous.
- **Syntaxe** : `node --check` sur les deux bundles livrés.

Défauts trouvés et corrigés pendant cette session :
1. deux mots réservés GLSL (`patch`, `half`) empêchaient la compilation du shader de pelouse ;
2. le ralenti dérivait la vitesse de deux images encadrant un replacement → jambes affolées (bornage en norme + remise à zéro du tampon) ;
3. la séparation des joueurs s'appliquait après le plafonnement de vitesse → 24 u/s possibles ;
4. l'exposition automatique plafonnée à 2,0 délavait complètement une scène nocturne ;
5. la caméra se retrouvait **à l'intérieur des gradins** : un tiers du cadre était une masse noire ;
6. le salon débordait sous 600 px de haut.

---

## Ce qui n'a pas pu être vérifié ici

- **Les images par seconde réelles** sur ta machine et sur téléphone : le conteneur
  n'a pas de GPU, tout est rendu en logiciel. Lance le jeu avec `?stats=1` et
  dis-moi ce qu'affiche le compteur en `high` ; j'ajusterai les niveaux.
- **Le relais et les manettes** : le réseau sortant est bloqué ici, le WebSocket
  n'a jamais pu s'ouvrir. La logique est inchangée par rapport à la version qui
  fonctionnait, mais le va-et-vient réel reste à confirmer.
- **Les polices Google** : bloquées aussi, les captures utilisent les polices de
  repli. Chez toi le titrage sera en Instrument Serif.
- **Le son** : généré et branché sur le bus d'événements, mais jamais entendu
  (pas de sortie audio). Le banc audio hors ligne de la méthode §9 reste à écrire.
- **Le tactile** : la manette a été ouverte en navigateur de bureau, pas sur un
  téléphone.

---

## Suites possibles

- Banc audio hors ligne (rendu d'une séquence scriptée, mesure des crêtes).
- Brume volumétrique par marche de rayons dans la carte d'ombres, en demi-résolution.
- Cartons après deux fautes, remises en jeu sur touche, corners.
- Manette : prise en charge des manettes physiques via l'API Gamepad.
- Classement multi-matchs stocké dans le Durable Object.
