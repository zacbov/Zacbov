import { BUILDINGS, checkPlacement, countBuildings, definition, isUnlocked, type BuildingId, type CityState } from './camelot-rules'
import type { StoryState } from './camelot-story'

/** Bâtiments à poser pour avancer dans le chapitre courant (seuls ceux qui exigent un secteur ou une grande parcelle posent problème). */
export const CHAPTER_BUILDINGS: Readonly<Record<number, readonly BuildingId[]>> = {
  1: ['sawmill', 'quarry', 'farm'],
  2: ['keep', 'market'],
  3: ['cathedral', 'tavern', 'hall'],
}

const RICH = { wood: 9999, stone: 9999, food: 9999, gold: 9999 }
const GRID = 23

/** Vrai s'il reste au moins une parcelle où le bâtiment peut se poser (directement ou après une route). Les réserves sont ignorées. */
export function hasRoomFor(city: CityState, kind: BuildingId): boolean {
  const rich = { ...city, resources: RICH }
  for (let x = 0; x < GRID; x += 1) for (let z = 0; z < GRID; z += 1) {
    const check = checkPlacement(rich, kind, x, z)
    if (check.ok || check.reason === 'road') return true
  }
  return false
}

/**
 * Bâtiments d'objectif du chapitre qu'il reste à poser, qui sont débloqués, et pour lesquels la cité n'a plus aucune parcelle.
 * Ce serait un blocage : il faut alors démolir un bâtiment du secteur concerné.
 */
export function unplaceableObjectives(city: CityState, story: StoryState, room: (city: CityState, kind: BuildingId) => boolean = hasRoomFor): BuildingId[] {
  return (CHAPTER_BUILDINGS[story.era] ?? []).filter(kind => countBuildings(city, kind) === 0 && isUnlocked(city, kind) && !room(city, kind))
}

export const objectiveName = (kind: BuildingId): string => definition(kind).name

/** Tous les bâtiments connus par le conseil : garde la cohérence avec la liste du jeu (utilisé par les tests). */
export const knownKinds = (): BuildingId[] => BUILDINGS.map(building => building.id)
