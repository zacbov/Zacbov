# Sources et licences

## Code repris

| Nom & lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | bibliothèque | MIT | rendu 3D, WebXR | aucune |
| Fabrique (`client/fabrique.js`) | bibliothèque maison | à nous | matières, objets et personnages procéduraux | three.js |
| Moteur de L'Enquête Miroir (`image.js`, `son.js`, `reseau.js`, `dessins.js`, `style.css`) | code maison | à nous | post-traitement, sons, relais, dessins au canevas | three.js |
| [esbuild](https://github.com/evanw/esbuild) | outil de construction | MIT | assemble chaque page en un seul fichier | aucune |
| [Fontsource](https://github.com/fontsource/fontsource) — IM Fell English, Courier Prime | polices | SIL OFL 1.1 | typographie, intégrées en base64 | aucune |
| [Cloudflare Workers + Durable Objects](https://developers.cloudflare.com/workers/) | hébergement | service | relais entre les deux joueurs | wrangler |
| [iwer](https://github.com/meta-quest/immersive-web-emulation-runtime) (Meta) | outil d'essai | MIT | émule un casque Quest 3 pour `tools/casque.mjs` ; absent du jeu livré | aucune |

Les scans de champignons et les planches extérieures sont listés plus bas, avec leurs licences. Le reste est dessiné ou synthétisé.
Le scan de l'amanite rougissante est **non commercial** : à remplacer si le jeu devait être vendu.

## Affaire I — Henri Girard (1912-1918)

Faits établis retenus dans le jeu :

| Fait | Source |
|---|---|
| Girard assurait la vie de ses relations à son profit | [Murderpedia — Henri Girard](https://murderpedia.org/male.G/g/girard-henri.htm) |
| Louis Pernotte meurt en 1912 d'une typhoïde ; Mme Monin visée en 1918 et survivante | idem |
| Cultures de germes cultivées chez lui, amanites, laboratoire clandestin | idem ; [Vice — « L'assureur qui tuait avec des champignons »](https://www.vice.com/fr/article/m7emkp/henri-girard-lassureur-qui-tuait-avec-des-champignons) |
| Il se suicide en prison en mai 1921, avant son procès, en avalant une culture | Murderpedia ; [Find a Grave](https://www.findagrave.com/memorial/111134784/henri-girard) |
| Bacille d'Eberth : culture à 37 °C, incubation de 7 à 14 jours | connaissance médicale courante ; à recouper avec un manuel avant diffusion |
| Amanite phalloïde : volve, anneau, lamelles blanches, latence de 10 à 12 h | idem |

**Inventé pour le jeu**, et signalé comme tel dans l'épilogue : les montants des polices, le nom du prête-nom
(Louis Delpierre), la concierge (Mme Vasseur), le détail des pièces à conviction et la chronologie à l'heure près.

*Licence des faits : les faits historiques et judiciaires ne sont pas protégés. Les textes du jeu sont rédigés
d'après ces faits, sans reprendre la formulation des ouvrages et articles modernes consultés.*

## Précautions

- **Marie Besnard** a été **acquittée** (12 décembre 1961) et **Violette Nozière réhabilitée** (1963).
  Si ces affaires sont adaptées, le jeu doit poser la question et laisser le joueur trancher, jamais affirmer.
- **Marcel Petiot** : victimes juives fuyant la Gestapo. Écarté du projet.
- **Crippen** : l'identité des restes de la cave est contestée depuis une analyse ADN de 2007
  ([Michigan State University](https://msutoday.msu.edu/news/2007/csi-east-lansing--1/)). À traiter comme un doute, pas comme un fait.

## Affaire II — Violette Nozière (1933)

| Fait | Source |
|---|---|
| Soménal (et non Véronal), trois tubes, fausse ordonnance au nom du docteur Déron | [Wikipédia — Violette Nozière](https://fr.wikipedia.org/wiki/Violette_Nozi%C3%A8re) |
| Première tentative en mars 1933, conclue à une intoxication par la fumée | idem |
| Nuit du 21 août 1933 : le père meurt, la mère survit ; le gaz ouvert ensuite | idem |
| Le relevé du compteur montre une quantité de gaz insuffisante pour asphyxier le couple | idem |
| Condamnée à mort en 1934, peine commuée, libérée en 1945, réhabilitée en 1963 | idem ; [Wikipedia (en)](https://en.wikipedia.org/wiki/Violette_Nozi%C3%A8re_(murderer)) |

**Inventé pour le jeu** : le détail des pièces à conviction, les noms des officines, la formulation des
dépositions. **Laissé ouvert, délibérément** : l'accusation d'inceste portée par Violette contre son père
au procès. La justice ne l'a jamais établie ni réfutée ; le réquisitoire du jeu ne porte que sur les faits
matériels, et l'épilogue dit où s'arrête le dossier.

## Rendu

| Nom & lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| *Pharma of the Dead / Pharma-Kart* (`public.zip` fourni par Tice) | code maison | à nous | **méthode** de la lumière cuite dans Blender (`matCuite` : lumière lue par sommet, sondes de reflets), transposée dans `client/lumiere.js` ; aucune texture ni image n'en est reprise | three.js |
| Simulation de laboratoire (`client/labo/liquide.js`, `client/labo/fluide.js`, fournis par Tice) | code maison | à nous | liquides simulés et réfractés ; repris tels quels, seul l'import de three.js a changé | three.js |
| [Blender / Cycles, module `bpy` 5.3](https://pypi.org/project/bpy/) | outil hors ligne | GPL-3.0-or-later | calcule la lumière (`cuisson/cuire.py`) ; il n'est **pas** livré dans le jeu, et les données qu'il produit ne sont pas soumises à la GPL | Python 3.13 |
| [pyoidn](https://pypi.org/project/pyoidn/) / [Intel Open Image Denoise](https://github.com/RenderKit/oidn) | outil hors ligne | OIDN : Apache-2.0 ; paquet pyoidn : *licence à vérifier* | débruite la carte de lumière des murs ; non livré dans le jeu | numpy |
| [Amanita phalloides](https://sketchfab.com/3d-models/3-12-2022-amanita-phalloides-red-f0b9d92ab0b741e0b2e3e2cf4bddcdca) — cesar.lomas | scan 3D | **CC-BY 4.0** : crédit obligatoire | la phalloïde (panier, examen, planche peinte) | aucune |
| [Amanita rubescens](https://sketchfab.com/3d-models/amanita-rubescens-real-fungi-3d-scan-03c4d57714314821975e2c9d696ed305) — Vincent Lagardère | scan 3D | **CC-BY-NC 4.0** : crédit obligatoire, **non commercial** | l'amanite rougissante | aucune |
| [Closed Cap Mushroom Scan](https://sketchfab.com/3d-models/d501d5f9c5c34d5db1b92b5d3b640116) — james___uk | scan 3D | **CC-BY 4.0** | le champignon de couche | aucune |
| [Fly agaric — photogrammetry scan](https://sketchfab.com/3d-models/46a74e2eddb64b0ea5283c09c8704178) — luke_gibbs | scan 3D | **CC-BY 4.0** | l'amanite tue-mouches | aucune |
| [Objaverse](https://huggingface.co/datasets/allenai/objaverse) (allenai) | catalogue | ODC-BY 1.0 ; chaque modèle garde sa licence | a servi à trouver les quatre scans ci-dessus | aucune |
| Anna Maria Hussey, *Illustrations of British Mycology* (1847), via [wombat-26/Mycologia](https://github.com/wombat-26/Mycologia) (planches d'Artvee / Biodiversity Heritage Library) | planches peintes | **domaine public** (le code du dépôt est MIT, non repris) | planches de l'atlas : tue-mouches (pl. I), rougissante (pl. XXIII), champignon de couche (pl. XC) | aucune |
| Planche de la phalloïde (`cuisson/planches.py`) | code maison | à nous | aucune planche ancienne ne la montre dans ce recueil : elle est peinte par le calcul d'après le scan ci-dessus | numpy, Blender |
| Mobilier, étuve, instruments (`client/mobilier.js`) | code maison | à nous | étuve, lampes, microscope, trébuchet, loupe, fauteuil | three.js |
| Reliures, acajou (`cuisson/textures.py`), redingote (`cuisson/redingote.py`), flammes (`client/flammes.js`) | code maison | à nous | textures calculées, tissu simulé dans Blender, feu volumétrique | numpy, scipy, Blender |
| Toiles, tapis, façade (`client/peintures.js`) | code maison | à nous | peints par programme, sans modèle existant | three.js |

Les tableaux du dossier `public/tableaux` de POD (Gromaire, etc.) n'ont pas été repris : *licence à vérifier*.

### Scans reçus mais non intégrés

| Nom & lien | Licence | Raison |
|---|---|---|
| [Agaricus sp.](https://sketchfab.com/3d-models/agaricus-sp-real-fungus-3d-scan-c9b892a75b2b4b09beffe17b53918e7b), Vincent Lagardère | CC-BY-NC-**ND** 4.0 | ND interdit de diffuser une version modifiée (allégée, recadrée) ; accord de l'auteur nécessaire |
| [Amanita muscaria](https://sketchfab.com/3d-models/amanita-muscaria-real-fungus-3d-scan-02982521778e4b0fae60bdfcf8d78605), Vincent Lagardère | CC-BY-NC-**ND** 4.0 | idem ; et aucune confusion possible avec la phalloïde |
| `Amanita_Amerovirosa.zip` | *Licence à vérifier* | aucune mention d'auteur ni de licence dans l'archive |
