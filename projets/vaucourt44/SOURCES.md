# Sources

Vérifié pendant la session du 1er janvier 2027 : ressource téléchargée, licence lue sur sa fiche ou son dépôt.

## Utilisées

| Nom et lien | Type | Licence | Rôle dans le projet |
|---|---|---|---|
| [Poly Haven](https://polyhaven.com/license), via [hanshuo123i/polyhaven-textures-1k](https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k) | HF Dataset | CC0 | 20 matières : pierre, crépi, ardoise, tuile, pavés, boue, herbe, bois, tôle, jute, brique… La liste exacte est dans `outils/ressources.py` |
| « Evening Road 01 (Pure Sky) », Poly Haven, via [leodriesch/open-hdri-1k](https://huggingface.co/datasets/leodriesch/open-hdri-1k) | HF Dataset | CC0 | Ciel, reflets et lumière d'ambiance |
| [Universal Animation Library](https://github.com/J-Ponzo/gltf-universal-animation-library) (Quaternius) | dépôt GitHub | CC0 | 10 animations, reportées sur le squelette de la Fabrique |
| [Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library), via [petroulacl/fps-asset-kit](https://github.com/petroulacl/fps-asset-kit) | dépôt GitHub | CC0 | Tirs enregistrés. Armes de substitution : Tikka .30-06 pour le Garand, Mosin-Nagant pour le Kar98k, Carl Gustav M45 pour la Thompson, PPSh pour le MP 40, Savage 10 (.300 Blackout) pour la carabine M1 et le StG 44, Enfield 1917 pour le Springfield et les tirs lointains. BAR, MG 42, Colt et Luger reprennent ces prises à une autre hauteur |
| [Fantozzi's Footsteps](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone), via le même dépôt | dépôt GitHub | CC0 | Bruits de pas |
| Fabrique (`claude/fabrique.js`) | bibliothèque de Tice | à Tice | Constructeur de formes, paquetage des soldats, squelette |
| [Three.js](https://github.com/mrdoob/three.js) r188 | bibliothèque | MIT | Rendu 3D |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | bibliothèque | MIT | Collisions, tirs, ligne de vue, cuisson de la lumière |
| [esbuild](https://github.com/evanw/esbuild) | outil | MIT | Assemblage |
| Playfair Display, IBM Plex Mono (Google Fonts) | polices | OFL | Interface. Sans connexion, le jeu passe sur Georgia et une police à chasse fixe |

La licence MIT demande de conserver la mention de copyright de Three.js et de three-mesh-bvh avec le jeu : ce fichier en tient lieu.

## Sons personnels

| Nom et lien | Type | Licence | Rôle dans le projet |
|---|---|---|---|
| Dossier `sons/` | fichiers générés par Tice | Licence à vérifier selon l'outil utilisé | Remplacent les bruitages intégrés |

## Modèles 3D importés

Tous viennent de Sketchfab, téléchargés via l'archive [allenai/objaverse](https://huggingface.co/datasets/allenai/objaverse) (HF Dataset). Licence lue dans les métadonnées de chaque modèle : **CC BY 4.0**. Usage commercial permis, à condition de **citer l'auteur et de signaler les modifications** : c'est fait dans Réglages, Crédits. Ne retirez pas cette liste si vous diffusez le jeu.

| Nom et lien | Type | Licence | Auteur | Rôle et modifications |
|---|---|---|---|---|
| [WW2 US Army Ranger](https://sketchfab.com/3d-models/dcbe89cd5de243af8e4677b769a831c6) | modèle 3D | CC BY 4.0 | Tactical_Beard | soldat américain : casque sans losange, couleurs, pose et squelette refaits |
| [WW2 -Soldier](https://sketchfab.com/3d-models/cfaa6e4bae134662988ac7190b8b3e5d) | modèle 3D | CC BY 4.0 | stefan.lengyel1 | soldat allemand : tête, vareuse, culotte et bottes. Drap refait en feldgrau, brassard, calot, baudrier et insignes retirés |
| [WW2 German Helmet](https://sketchfab.com/3d-models/d2306e219d214473b5cdc189a58c3ad7) | modèle 3D | CC BY 4.0 | mangel.jimenez | casque allemand, repeint, sans insigne |
| [M1 Garand ( US Rifle, Caliber .30, M1)](https://sketchfab.com/3d-models/1be4bb0f8c05423abdccb50b779de6e6) | modèle 3D | CC BY 4.0 | Sky_Hunter | M1 Garand et sa lame-chargeur |
| [Kar98k (Mauser Karabiner 98k) bolt action rifle](https://sketchfab.com/3d-models/d2e0c38707c742d88ed4bd85df4ec8bf) | modèle 3D | CC BY 4.0 | rivetech | Karabiner 98k, hausse et guidon légèrement relevés |
| [Thompson M1A1 V2](https://sketchfab.com/3d-models/c206d286719e49fb8a0c1e90bb45e435) | modèle 3D | CC BY 4.0 | FJH | Thompson M1A1, métal assombri |
| [WW2 German MP40](https://sketchfab.com/3d-models/527929dafda34929a1e87031c8ddf689) | modèle 3D | CC BY 4.0 | Tactical_Beard | MP 40 |
| [Rigged Arms](https://sketchfab.com/3d-models/76f4c7ae0b3e4cf9a57613ab991fad06) | modèle 3D | CC BY 4.0 | mrgyarmati | mains, doigts posés sur chaque arme |
| [FPS Arms](https://sketchfab.com/3d-models/e80b230722904f9a9b44d50c647a7a9f) | modèle 3D | CC BY 4.0 | Tactical_Beard | manches à la première personne |
| [BAR](https://sketchfab.com/3d-models/027745f8b9fd44d0aedcfe814c8f6bd1) | modèle 3D | CC BY 4.0 | Tactical_Beard | BAR M1918A2, poignée de transport retirée |
| [MG42](https://sketchfab.com/3d-models/325abbe1c6614dd58480db5557c4c7a2) | modèle 3D | CC BY 4.0 | AlbertoGalindo3D | MG 42, allégée, tambour ajouté |
| [M1 Carbine](https://sketchfab.com/3d-models/381b165320b84debbb12488ef08f5724) | modèle 3D | CC BY 4.0 | MaX3Dd | carabine M1 |
| [WWII Stg-44 German Rifle](https://sketchfab.com/3d-models/99e0c531259d43ada21e4a721ac8a0a7) | modèle 3D | CC BY 4.0 | danscrivy | StG 44 |
| [M1903 Springfield](https://sketchfab.com/3d-models/a5b4ea23042345149e9cd83f500125d9) | modèle 3D | CC BY 4.0 | JohnInglis | Springfield M1903, lunette ajoutée |
| [Karabiner 98 Sniper Scope](https://sketchfab.com/3d-models/37874b9b907f444e84a0451523192ed2) | modèle 3D | CC BY 4.0 | creationwasteland | lunette des deux fusils de précision, montage refait |
| [M1911 pistol](https://sketchfab.com/3d-models/80a0b8a6c4314da4a7b3a7cfe6cec1d4) | modèle 3D | CC BY 4.0 | egorbelous | Colt M1911 |
| [Luger - Game ready asset](https://sketchfab.com/3d-models/365c3bfd19494dfea145fb4e5d15d0bc) | modèle 3D | CC BY 4.0 | Burdock | Luger P08, allégé |
| [Panzer IV Medium Tank - Toshueyi](https://sketchfab.com/3d-models/14c74d148326448c8edb5fee81be3894) | modèle 3D | CC BY 4.0 | jonathanto99 | Panzer IV : épave de la place, peinture noircie |

Conversion : `python3 outils/modeles3.py`, à partir des fichiers de `modeles-source/` ([meshoptimizer](https://github.com/zeux/meshoptimizer), MIT, pour alléger les maillages).
Poly Haven a une rubrique d'armes mais aucun soldat : d'où le choix de Sketchfab.

## Repérées, non utilisées

| Nom et lien | Licence | Pourquoi |
|---|---|---|
| [Kenton-GMI/muster-ww2](https://github.com/Kenton-GMI/muster-ww2) | MIT | Fantassins, armes et blindés WWII en Three.js, très détaillés. Son exécution a été bloquée pendant la session. Piste pour la suite (Jeep, Opel Blitz, Panzer IV) |
| [nyuuzyou/ambientcg](https://huggingface.co/datasets/nyuuzyou/ambientcg) | CC0 | 6 Go d'archives, pas nécessaire |

## Modélisé pour ce jeu

Village, tranchées, sucrerie, grenades, fumigène, brassard, accessoires des soldats (lunettes, moustaches, filets, feuillages, blouses camouflées), pluie, paquetage des soldats, wagons, Traction, mobilier, végétation, interface, explosions et sons mécaniques.
Vaucourt-sur-Vire n'existe pas. Les 29e division américaine et 352e division allemande ont bien combattu dans ce secteur en juin 1944.
