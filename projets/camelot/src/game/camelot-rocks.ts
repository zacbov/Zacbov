/**
 * Catalogue de rochers de Camelot. Les proportions, couleurs et paramètres de roche viennent de la table de préréglages
 * du dépôt ProcThreeTree (SamG-Coder, licence MIT) : nom, famille, motif, couleur de matrice et d'inclusions, rondeur, fractures, litage,
 * porosité, rugosité, lichen. Seule la sélection (roches plausibles en Bretagne) et la traduction sont ajoutées ; la géométrie est calculée par le jeu (`camelot-rock.ts`).
 * Hauteur en mètres ; largeur et profondeur sont des rapports à la hauteur.
 */
export type RockPattern = 'granite' | 'karst' | 'folds' | 'clasts' | 'slate' | 'schist' | 'river' | 'flint' | 'strata' | 'diorite'
export type CamelotRock = {
  id: string; name: string; family: string; pattern: RockPattern; matrix: string; mineral: string
  height: number; width: number; depth: number; roundness: number; fractures: number; layers: number; pores: number; roughness: number; lichen: number
  /** Taille d'affichage de la plus grande dimension, en unités du monde. */
  size: number
  /** Fréquence relative dans le décor. */
  weight: number
}

export const CAMELOT_ROCKS: readonly CamelotRock[] = [
  { id: 'granit', name: 'Bloc de granit', family: 'Igneous', pattern: 'granite', matrix: '#918b83', mineral: '#e9d2c1', height: 1.45, width: 1.41, depth: 1.17, roundness: 0.52, fractures: 0.67, layers: 0.04, pores: 0, roughness: 0.78, lichen: 0.31, size: 0.62, weight: 4 },
  { id: 'calcaire', name: 'Affleurement calcaire', family: 'Sedimentary', pattern: 'karst', matrix: '#b0a998', mineral: '#dfd7c3', height: 1.58, width: 1.26, depth: 1.06, roundness: 0.17, fractures: 0.89, layers: 0.32, pores: 0.51, roughness: 0.89, lichen: 0.26, size: 0.66, weight: 3 },
  { id: 'erratique', name: 'Bloc erratique', family: 'Igneous', pattern: 'granite', matrix: '#777979', mineral: '#dddcd0', height: 1.92, width: 1.22, depth: 1.14, roundness: 0.74, fractures: 0.43, layers: 0.07, pores: 0, roughness: 0.81, lichen: 0.67, size: 0.74, weight: 2 },
  { id: 'gneiss', name: 'Gneiss rubané', family: 'Metamorphic', pattern: 'folds', matrix: '#67656a', mineral: '#e3d6ba', height: 1.16, width: 1.54, depth: 1.09, roundness: 0.32, fractures: 0.62, layers: 0.85, pores: 0, roughness: 0.71, lichen: 0.14, size: 0.6, weight: 2 },
  { id: 'conglomerat', name: 'Poudingue', family: 'Sedimentary', pattern: 'clasts', matrix: '#886c54', mineral: '#e2c6a4', height: 0.96, width: 1.56, depth: 1.28, roundness: 0.51, fractures: 0.32, layers: 0.17, pores: 0.16, roughness: 0.83, lichen: 0.19, size: 0.5, weight: 2 },
  { id: 'ardoise', name: 'Dalle d’ardoise', family: 'Metamorphic', pattern: 'slate', matrix: '#3c4854', mineral: '#92a5af', height: 0.096, width: 4.6, depth: 3.1, roundness: 0.12, fractures: 0.43, layers: 0.94, pores: 0, roughness: 0.64, lichen: 0.12, size: 0.5, weight: 3 },
  { id: 'schiste', name: 'Schiste veiné de quartz', family: 'Metamorphic', pattern: 'schist', matrix: '#5a574e', mineral: '#efe8d9', height: 0.156, width: 2.16, depth: 1.46, roundness: 0.31, fractures: 0.48, layers: 0.75, pores: 0, roughness: 0.55, lichen: 0.21, size: 0.34, weight: 2 },
  { id: 'galet', name: 'Galet de rivière', family: 'Igneous', pattern: 'river', matrix: '#41484a', mineral: '#d4cdbb', height: 0.035, width: 1.87, depth: 1.56, roundness: 0.96, fractures: 0.05, layers: 0.07, pores: 0, roughness: 0.42, lichen: 0, size: 0.2, weight: 3 },
  { id: 'silex', name: 'Silex des falaises', family: 'Sedimentary', pattern: 'flint', matrix: '#4a4543', mineral: '#d9cec1', height: 0.041, width: 1.54, depth: 1.32, roundness: 0.77, fractures: 0.29, layers: 0.09, pores: 0, roughness: 0.47, lichen: 0, size: 0.18, weight: 2 },
]

export const rockById = (id: string): CamelotRock | undefined => CAMELOT_ROCKS.find(rock => rock.id === id)

/** Dimensions relatives (x, y, z) de la roche : le plus grand côté vaut 1. */
export function rockProportions(rock: CamelotRock): [number, number, number] {
  const w = rock.height * rock.width, d = rock.height * rock.depth, h = rock.height
  const largest = Math.max(w, d, h)
  return [w / largest, h / largest, d / largest]
}
