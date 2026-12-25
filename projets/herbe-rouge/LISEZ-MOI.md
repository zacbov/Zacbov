# Textures externes de L'Herbe rouge

Posez ce dossier **à côté de `herbe-rouge.html`**, sous le nom `textures/`.
Le jeu essaie de charger chaque fichier au lancement. Ce qui manque n'est pas
une erreur : la matière est alors calculée par la carte graphique.

**La page doit être servie par un site** (Cloudflare Pages, par exemple). Ouverte
en double-cliquant, le navigateur interdit la lecture du dossier et le jeu garde
ses matières calculées.

    votre-dossier/
      herbe-rouge.html
      textures/
        terre_couleur.jpg
        ...

## Fichiers attendus

Trois cartes par matière. Toutes sont facultatives et indépendantes : vous
pouvez ne remplacer que la couleur d'une matière et laisser le reste au
procédural.

| matière | couleur (albédo) | normales | rugosité |
|---|---|---|---|
| terre des champs et chemins | `terre_couleur.jpg` | `terre_normales.jpg` | `terre_rugosite.jpg` |
| murs des maisons | `mur_couleur.jpg` | `mur_normales.jpg` | `mur_rugosite.jpg` |
| toits | `tuile_couleur.jpg` | `tuile_normales.jpg` | `tuile_rugosite.jpg` |
| tôle des machines | `metal_couleur.jpg` | `metal_normales.jpg` | `metal_rugosite.jpg` |
| rivière | `eau_couleur.jpg` | `eau_normales.jpg` | `eau_rugosite.jpg` |
| béton des blockhaus | `beton_couleur.jpg` | `beton_normales.jpg` | `beton_rugosite.jpg` |
| chair de l'herbe rouge | `chair_couleur.jpg` | `chair_normales.jpg` | `chair_rugosite.jpg` |

La couleur de vos images se mélange à celle du jeu : une image de luminosité
moyenne donne le meilleur résultat.

## Ce qu'il faut respecter

- **Format** : JPG ou PNG. Le `.jpg` de la liste est ce que le jeu demande ;
  si vos fichiers sont en `.png`, convertissez-les en `.jpg`.
- **Dimensions** : puissances de deux (1024×1024 ou 2048×2048). C'est
  obligatoire pour que la répétition fonctionne sans couture.
- **Raccord** : les textures doivent être **tileables** (seamless), sinon les
  jointures se verront sur tout le terrain.
- **Normales** : format OpenGL (canal vert vers le haut). Si le relief paraît
  creusé à l'envers, votre carte est en DirectX : inversez le canal vert.
- **Rugosité** : niveaux de gris. Noir = miroir, blanc = mat.

## Où en trouver de libres

- **ambientCG** (https://ambientcg.com) : tout est en CC0, sans crédit à donner.
  Cherchez *ground*, *bricks*, *roofing tiles*, *metal*, *concrete*. Prenez les
  versions 1K ou 2K, avec la carte « NormalGL ».
- **MatSynth** (https://huggingface.co/datasets/gvecchio/MatSynth) : surtout CC0,
  mais une partie est en CC-BY et demande de créditer l'auteur.
- **Poly Haven** (https://polyhaven.com) : licence à vérifier sur leur page.
