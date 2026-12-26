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
public/     SORTIE : index.html (637 Ko) + controller.html (19 Ko)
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

## Prise en main

| Commande | Avec le ballon | Sans le ballon |
|---|---|---|
| Stick | se déplacer, viser | se déplacer ; le receveur d'une passe est aidé vers le ballon |
| **PASSE** | bref = court, long = loin ou en profondeur ; un losange montre le receveur | appelle le partenaire qui a le ballon |
| **TIR** | maintenir pour charger, relâcher pour frapper ; la courbe affichée est la vraie | sprint ; volée ou tête si le ballon arrive en l'air |
| **TACLE** | — | glissade ; par derrière = faute |

Un tir ou une passe demandé un peu trop tôt part tout seul au contrôle (0,9 s de mémoire).
Pendant un ralenti, TIR ou PASSE saute au plan suivant.

## Où régler quoi

| Sujet | Fichier | Réglages |
|---|---|---|
| Passes, mémoire des boutons, aide au tir, conduite | `src/game/config.js` | `PASS`, `BUFFER`, `AIM`, `DRIBBLE` |
| Difficulté de l'IA et du gardien | `src/game/config.js` | `AI` |
| Rôles de l'IA | `src/game/ai.js` | `defend`, `attack` |
| Gardien | `src/game/keeper.js` | |
| Gestes (18) | `src/render/poses.js` | `CLIPS` : poses-clés par geste |
| Ralenti | `src/game/replay.js`, `src/render/camera.js` | `ANGLES`, `replayCam` |
| Phrases du commentateur | `src/audio/commentary.js` | `LINES` |
| Chants et clameurs | `src/audio/crowd.js` | `CROWD` |
| Photo du joueur | `src/render/face.js` | `GRID`, `LEVELS`, `SATURATION`, `OVAL` |

## Fonctionnement

```mermaid
flowchart LR
  T[Téléphones] -->|stick, boutons, photo| R[Relais Cloudflare]
  R --> E[Écran]
  subgraph E[Écran]
    I[Intentions + mémoire] --> S[Simulation 60 pas/s]
    A[IA + gardien] --> S
    S -->|événements| B[Rendu, gestes, ralenti]
    S -->|événements| C[Sons, foule, commentateur]
  end
  E -->|vibrations, équipe| R
```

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

## Validation

- `npm run sim` : 9 matchs complets (dont un à 20 images/s) et un test par mécanique :
  passes, mémoire des boutons, tir, conduite, IA, gardien, ralenti.
- `python3 tools/look.py portrait.jpg sortie/` : captures des gestes, de la photo et des trois angles.
- `python3 tools/bench.py` : coût relatif de chaque effet.

Équilibre mesuré, IA contre IA, 3 contre 3, 4 minutes (12 matchs par niveau) :

| | Buts | Tirs | Tacles réussis |
|---|---|---|---|
| Facile | 7,8 | 16 | 13 |
| Normal | 5,8 | 18 | 18 |
| Difficile | 6,6 | 20 | 17 |

## Non vérifié

Fluidité sur une vraie carte graphique, rendu sonore à l'oreille, voix française
du commentateur (aucune voix installée sur la machine de test : seuls les
sous-titres y ont été vus), manette sur un téléphone physique.
