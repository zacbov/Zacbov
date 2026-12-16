# Modèles 3D importés (facultatif)

Déposez ici des fichiers `.glb` et un `manifest.json` : le jeu les sème dans la campagne (arbres, arbustes, rochers, fleurs) à la place de ses arbres coniques. Sans manifeste, rien ne change.

## Obtenir des arbres de ProcThreeTree (licence MIT, voir `SOURCES.md`)
1. Ouvrez https://samg-coder.github.io/ProcThreeTree/ (ou le ZIP hors ligne, `TreeGen.html`).
2. Choisissez une espèce, changez la graine pour varier, puis **Shape → Mesh detail → Mobile · low poly** (ou Game) et une taille de texture de 256 ou 512 : les modèles sont instanciés des centaines de fois.
3. **Export → Tree model** (GLB). Un fichier par espèce ; quatre à huit arbres suffisent pour varier.
4. Posez les `.glb` ici et écrivez `manifest.json` :

```json
{
  "models": [
    { "file": "chene.glb",   "kind": "tree",   "name": "Chêne anglais", "height": 1.9, "weight": 4 },
    { "file": "epicea.glb",  "kind": "tree",   "name": "Épicéa",        "height": 2.2, "weight": 3 },
    { "file": "buisson.glb", "kind": "shrub",  "height": 0.5 },
    { "file": "rocher.glb",  "kind": "rock",   "height": 0.45 },
    { "file": "marguerite.glb", "kind": "flower", "height": 0.2 }
  ]
}
```

- `kind` : `tree`, `shrub`, `rock` ou `flower`. `height` : hauteur d'affichage en unités du monde (un villageois fait environ 0,3 ; défaut : arbre 1,7, arbuste 0,55, rocher 0,5, fleur 0,22). `weight` : fréquence relative (1 à 10).
- Budget : environ 420 arbres, 220 arbustes, 70 rochers et 260 fleurs sont semés. Visez moins de 2 000 triangles par arbre (préréglage Mobile) et moins de 400 Ko par fichier, car `npm run build` les intègre en base64 au fichier HTML unique.
- Les rochers du jeu sont déjà calculés à partir du catalogue de ProcThreeTree (voir `SOURCES.md`) ; un rocher GLB déposé ici les remplacerait dans le décor lointain.
