# Le Cabinet des poisons

Enquêtes écrites, d'après des affaires d'empoisonnement réelles. Deux joueurs, deux écrans :
l'un fouille la scène (casque VR, ordinateur ou téléphone), l'autre tient les archives (au téléphone).
Aucun des deux ne peut conclure seul. En solo, les archives sont dans le carnet, onglet « Archives ».

On ne compare pas des fiches : on relève des **constats**, on en tire des **déductions** — chacune
exige au moins une pièce de la scène **et** une pièce d'archive — puis on signe un **réquisitoire**.
Les mauvais raisonnements ont leur propre réponse : le carnet explique pourquoi ils ne tiennent pas.

## Déroulé d'une partie

```mermaid
flowchart LR
  subgraph Scene["Enquêteur — la scène"]
    P[Objets à manipuler] --> C1[Constats]
  end
  subgraph Archives["Archiviste — les dossiers"]
    D[Documents] --> C2[Constats]
  end
  C1 & C2 --> K[Carnet]
  K -->|rapprochement juste| DE[Déduction écrite]
  K -->|rapprochement faux| PI[Le carnet explique l'erreur]
  PI --> K
  DE --> S[Synthèse]
  DE --> R{Réquisitoire}
  R -->|5 réponses justes| F[Épilogue : ce qui s'est vraiment passé]
  R -->|trop d'erreurs| N[Non-lieu]
```

## Ce qui existe

| Fichier | Rôle |
|---|---|
| `client/affaire.js` | moteur de déduction, sans dépendance à l'écran |
| `client/frottement.js` | le geste « dégager une surface », calculé à part pour être mesurable |
| `client/affaires/girard.js` | affaire I — *Le bouillon de onze heures* (Paris, 1918), jouable |
| `client/affaires/noziere.js` | affaire II — *Le verre d'eau du soir* (Paris, 1933), écrite ; sa scène reste à bâtir |
| `client/appartement.js` | l'appartement de Girard : salon, arrière-pièce, bibliothèque pivotante |
| `client/examen.js` | les examens rapprochés : tourner, tirer, frotter, toucher, remuer, observer, choisir |
| `client/lumiere.js` | la lumière cuite : découpage, matière cuite, sondes de reflets |
| `client/verrerie.js`, `client/labo/` | verrerie et liquides simulés du projet de laboratoire |
| `client/flammes.js` | feu volumétrique, braises, bougies |
| `client/livres.js`, `client/redingote.js`, `client/champignon.js` | bibliothèque et reliures, vêtement drapé, champignons scannés |
| `client/mobilier.js` | étuve, lampe à pétrole, microscope, trébuchet, loupe, encrier, fauteuil |
| `client/peintures.js` | toiles, tapis et façade d'en face, peints par programme |
| `cuisson/` | export vers Blender et calcul de la lumière |
| `client/planches.js` | planches de sciences, écritures et pièces d'archives, dessinées au canevas |
| `client/casque.js` | le mode casque (WebXR) : manettes, panneaux flottants, carnet redessiné ; réglages en tête de fichier |
| `client/carnet.js` | le carnet, commun aux deux joueurs |
| `client/inspecteur.js`, `client/archiviste.js` | les deux écrans |
| `src/` | le relais Cloudflare (Durable Object), une salle par code à quatre chiffres |

## À deux, casque et téléphone

```mermaid
flowchart LR
  I[Inspecteur<br>casque VR ou écran] <-->|constats, déductions, réponses| W[Worker Cloudflare<br>une salle par code]
  W <--> A[Archiviste<br>téléphone]
```

1. L'archiviste ouvre `/archives` sur son téléphone : un code à quatre chiffres s'affiche.
2. Dans le navigateur du casque, ouvrir `/inspecteur`, taper le code, « Rejoindre », puis « Dans le casque ».
3. L'archiviste choisit la difficulté : l'affaire s'ouvre des deux côtés.

Manettes : stick gauche marcher, stick droit pivoter, gâchette examiner et manipuler, A ou X le carnet, B ou Y reposer.
Le casque exige une adresse **https** : celle du Worker convient, un fichier ouvert localement non.

## La lumière cuite

```mermaid
flowchart LR
  A[appartement.js<br>meubles et sources] -->|exporter.mjs| B[scene.bin]
  B -->|cuire.py<br>Blender Cycles| C[murs.webp<br>meubles.bin]
  C -->|npm run build| D[inspecteur.html]
  D --> E[lumiere.js<br>pose la lumière, prend les reflets]
```

Tout changement de **plan, de meuble ou de lampe** demande `npm run cuire` (une vingtaine de minutes sur deux cœurs ;
il faut `pip install bpy pyoidn pillow` avec Python 3.13). Sinon le jeu détecte l'écart et se replie sur un éclairage simple.
Les réglages de `LUMIERE` (vacillement, force du jour, des feux, des reflets) agissent sans recuire.

## Construire et déployer

```sh
npm install
npm test          # 32 épreuves, sans navigateur
npm run build     # public/inspecteur.html, public/archives.html, public/accueil.html
npm run deploy    # construit puis déploie le Worker et les trois pages ensemble
```

Les deux pages et le relais doivent être déployés **ensemble** : un ancien relais ne comprendra pas
les nouveaux messages.

## Ce qui a été vérifié

- `npm test` : 32 épreuves. L'affaire se résout entièrement ; aucune déduction ne se fait d'un seul
  côté ; aucune réponse juste n'est acceptée sans la déduction qui la fonde ; chaque piège est reconnu
  et ne coûte rien ; le frottement se dégage en moins de 7 secondes et jamais avec un doigt immobile.
- `node tools/partie.mjs` : une partie solo complète par l'interface, en 640 × 400 et au format téléphone 390 × 760 :
  huit examens, six archives, déductions, synthèse, réquisitoire. Aucun constat forcé ; chaque bouton doit être touchable.
- `node tools/casque.mjs` : la même partie au casque, par les manettes seules, sur un Quest 3 **émulé** (iwer).
  Avec `DUO=ws://127.0.0.1:8787` et `npx wrangler dev`, l'archiviste joue sur un téléphone à travers le vrai Worker.
- `node tools/cadre.mjs` : le jeu dans un cadre qui refuse la manette (SecurityError reproduite), sans erreur.
- `node tools/plan.mjs` : aucun meuble ne se chevauche.

## Ce qui ne l'a pas été

La fluidité sur une vraie carte graphique, un vrai téléphone, le jeu à deux avec le relais déployé,
et un vrai casque : confort, taille des textes et fluidité y restent à juger.

Les faits retenus et ce qui est inventé sont listés dans `SOURCES.md`.
