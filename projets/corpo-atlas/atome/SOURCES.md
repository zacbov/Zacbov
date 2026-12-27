# Sources des plongées PharmAtlas

État au 26 décembre 2026.

## Fonctionnement

```mermaid
flowchart LR
  A[Structures PDB] --> B[data.py : tri, orientation, compression]
  C[RDKit : petites molécules] --> B
  B --> D[data/*.json]
  E[kit.js : formes et matières] --> G[build.mjs]
  F[engine.js : zoom, curseur, interface] --> G
  D --> G
  H[src/p/sujet.js : scènes et textes] --> G
  G --> I[Une page HTML autonome par sujet]
```

## Ressources utilisées et vérifiées pendant la session

| Nom et lien | Type | Licence | Rôle | Dépendances |
|---|---|---|---|---|
| [LiteFold/PDB](https://huggingface.co/datasets/LiteFold/PDB) | Dataset Hugging Face, miroir de la PDB | CC0-1.0 (déclarée par le dépôt) | Fichiers mmCIF des structures ci-dessous | gemmi |
| [three.js](https://github.com/mrdoob/three.js) 0.188 | Bibliothèque JavaScript | MIT | Rendu 3D, inclus dans chaque page | aucune |
| [RDKit](https://www.rdkit.org) | Bibliothèque Python | BSD-3-Clause | Géométrie de l'ATP, du paracétamol, du NAPQI, du glutathion, de la naloxone et du copolymère | préparation seulement |
| [gemmi](https://github.com/project-gemmi/gemmi) | Bibliothèque Python | MPL-2.0 ou LGPL-3.0 | Lecture des mmCIF | préparation seulement, non distribué |
| [esbuild](https://github.com/evanw/esbuild) | Outil | MIT | Assemblage des pages | préparation seulement, non distribué |
| [Instrument Serif](https://fontsource.org/fonts/instrument-serif) et [DM Mono](https://fontsource.org/fonts/dm-mono) | Polices, via Fontsource | SIL OFL 1.1 | Typographie, incluse dans les pages : aucun appel à Google Fonts | aucune |

## Structures expérimentales (PDB)

Références lues dans les fichiers mmCIF eux-mêmes.

| Page | PDB | Référence |
|---|---|---|
| Hématologie | [2HHB](https://www.rcsb.org/structure/2HHB) | Fermi et al., J. Mol. Biol. 1984, 10.1016/0022-2836(84)90472-8 |
| Hématologie | [1HHO](https://www.rcsb.org/structure/1HHO) | Shaanan, J. Mol. Biol. 1983, 10.1016/S0022-2836(83)80313-1 |
| Mycologie | [1K83](https://www.rcsb.org/structure/1K83) | Bushnell et al., PNAS 2002, 10.1073/pnas.251664698 |
| Microbiologie | [1VQQ](https://www.rcsb.org/structure/1VQQ), [1MWU](https://www.rcsb.org/structure/1MWU) | Lim et Strynadka, Nat. Struct. Biol. 2002 |
| Histologie | [1AO6](https://www.rcsb.org/structure/1AO6) | Sugio et al., Protein Eng. 1999, 10.1093/protein/12.6.439 |
| Biochimie | [5ARA](https://www.rcsb.org/structure/5ARA) | Zhou et al., eLife 2015, 10.7554/eLife.10180 |
| Génétique | [1KX5](https://www.rcsb.org/structure/1KX5) | Davey et al., J. Mol. Biol. 2002, 10.1016/S0022-2836(02)00386-8 |
| Pharmacognosie | [8EF6](https://www.rcsb.org/structure/8EF6) | Zhuang et al., Cell 2022, 10.1016/j.cell.2022.09.041 |
| Oncologie | [5SYF](https://www.rcsb.org/structure/5SYF) | Kellogg et al., J. Mol. Biol. 2017, 10.1016/j.jmb.2017.01.001 |
| Oncologie | [1JFF](https://www.rcsb.org/structure/1JFF) | Löwe et al., J. Mol. Biol. 2001, 10.1006/jmbi.2001.5077 |
| Toxicologie | [3E4E](https://www.rcsb.org/structure/3E4E) | Porubsky et al., J. Biol. Chem. 2008, 10.1074/jbc.M805999200 |
| Optique | [1U19](https://www.rcsb.org/structure/1U19) | Okada et al., J. Mol. Biol. 2004, 10.1016/j.jmb.2004.07.044 |

## Inspiration

- [歯の中へもぐる](https://claude.ai/artifact/9dWSMD2uPVPUJADhM4RhHL) : principe du zoom continu et du curseur. **Aucun code repris.** Licence non trouvée dans la partie lue.

## À vérifier

- Textes, ordres de grandeur et seuils : rédigés à partir de connaissances générales, sans source citée ligne à ligne. **Relecture par un enseignant nécessaire.**
- Licence déclarée du miroir LiteFold/PDB : cohérente avec la politique CC0 de la wwPDB, à confirmer sur le site de la wwPDB, inaccessible depuis cette session.
- Pistes non utilisées ni évaluées : Mol*, 3Dmol.js, NGL (les deux derniers sont déjà dans PharmAtlas).
