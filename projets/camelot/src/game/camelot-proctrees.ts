import { mulberry } from './camelot-rock'
import type { Placement } from './camelot-models'

/**
 * Arbres procéduraux de la campagne : espèces de la Bretagne arthurienne tirées du générateur ProcThreeTree (licence MIT, voir SOURCES.md).
 * `height` est la hauteur de l'arbre adulte en mètres pour le générateur ; `target` la hauteur d'affichage dans le monde, en unités
 * (les remparts font 0,9 ; un villageois 0,3). Logique pure : le placement et les variations.
 */
export type TreeSpec = { species: string; weight: number; height: number; target: number }
export const TREE_SPECIES: readonly TreeSpec[] = [
  { species: 'English Oak', weight: 4, height: 15, target: 2.4 },
  { species: 'Sessile Oak', weight: 3, height: 16, target: 2.5 },
  { species: 'European Beech', weight: 3, height: 18, target: 2.7 },
  { species: 'Silver Birch', weight: 3, height: 14, target: 2.2 },
  { species: 'Scots Pine', weight: 3, height: 17, target: 2.6 },
  { species: 'Wych Elm', weight: 2, height: 17, target: 2.5 },
  { species: 'Black Alder', weight: 2, height: 13, target: 2.1 },
  { species: 'Goat Willow', weight: 1, height: 9, target: 1.6 },
]

/** Nombre d'arbres semés et part de triangles conservée par le niveau de détail : le budget de fluidité du décor lointain. */
export const PROC_TREE_COUNT = 150
export const PROC_TREE_DETAIL = 0.035
/** Résolution des textures d'écorce et de feuilles (pixels). */
export const PROC_TREE_RESOLUTION = 256
/** Délai de la sonde (un arbre minuscule généré avant les vrais) et budget total de génération, en millisecondes : au-delà, les arbres détaillés sont abandonnés. */
export const PROC_TREE_PROBE_MS = 700
export const PROC_TREE_BUDGET_MS = 9000

export type TreeInstance = { model: number; x: number; y: number; z: number; yaw: number; variation: number; tint: [number, number, number] }

/** Répartit les arbres entre les espèces selon leurs poids, avec orientation, variation de taille et légère teinte propres à chacun. Déterministe. */
export function planProcTrees(spots: readonly Placement[], seed: number, species: readonly TreeSpec[] = TREE_SPECIES): TreeInstance[] {
  const random = mulberry(seed + 77), total = species.reduce((sum, item) => sum + item.weight, 0)
  return spots.map(spot => {
    let roll = random() * total, model = species.length - 1
    for (let i = 0; i < species.length; i += 1) { roll -= species[i].weight; if (roll < 0) { model = i; break } }
    const warmth = (random() - 0.5) * 0.16, shade = 0.92 + random() * 0.12
    return { model, x: spot.x, y: spot.y, z: spot.z, yaw: spot.rotation, variation: 0.8 + random() * 0.5, tint: [shade + warmth, shade, shade - warmth] as [number, number, number] }
  })
}

/** Échelle d'un exemplaire : hauteur d'affichage de l'espèce divisée par la hauteur mesurée du modèle, fois la variation. */
export const instanceScale = (spec: TreeSpec, measuredHeight: number, variation: number): number => (measuredHeight > 1e-6 ? (spec.target / measuredHeight) * variation : variation)
