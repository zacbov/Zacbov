import type { BuildingId } from '../game/camelot-rules'

/** Organisation du menu, à la manière des citybuilders modernes : une barre de construction par catégories, des outils discrets, un menu « Royaume » pour gouverner. */
export type BuildCategory = 'habitat' | 'vivres' | 'materiaux' | 'table'

export const BUILD_CATEGORIES: ReadonlyArray<{ id: BuildCategory; label: string; glyph: string; buildings: readonly BuildingId[] }> = [
  { id: 'habitat', label: 'Habitat', glyph: '⌂', buildings: ['cottage', 'road', 'warehouse'] },
  { id: 'vivres', label: 'Vivres', glyph: '❦', buildings: ['farm', 'fishery', 'pasture', 'lodge', 'bakery'] },
  { id: 'materiaux', label: 'Matériaux', glyph: '⚒', buildings: ['sawmill', 'quarry', 'carpentry'] },
  { id: 'table', label: 'Table Ronde', glyph: '♞', buildings: ['ramparts', 'keep', 'cathedral', 'tavern', 'market', 'hall'] },
]

/** Catégorie d'un bâtiment (undefined s'il n'est dans aucune : un test garantit que ce n'est jamais le cas). */
export const categoryOf = (id: BuildingId): BuildCategory | undefined => BUILD_CATEGORIES.find(category => category.buildings.includes(id))?.id

/** Catégorie suivante dans l'ordre ; après la dernière, la barre se referme (null). */
export function nextCategory(current: BuildCategory | null): BuildCategory | null {
  if (current === null) return BUILD_CATEGORIES[0].id
  const index = BUILD_CATEGORIES.findIndex(category => category.id === current)
  return index + 1 < BUILD_CATEGORIES.length ? BUILD_CATEGORIES[index + 1].id : null
}

export const TOOL_BUTTONS = [
  ['view', '☞', 'Contempler : cliquer un bâtiment pour sa fiche (Échap)'],
  ['upgrade', '⇧', 'Améliorer un bâtiment'],
  ['move', '✥', 'Déplacer un bâtiment'],
  ['repair', '⚒', 'Réparer un bâtiment usé'],
  ['demolish', '✕', 'Démolir un bâtiment'],
] as const

export const OVERLAY_ORDER = ['none', 'logistics', 'sectors', 'resources', 'wear'] as const
export type OverlayId = (typeof OVERLAY_ORDER)[number]
export const OVERLAY_LABELS: Record<OverlayId, string> = { none: 'Vue normale', logistics: 'Trajets', sectors: 'Secteurs', resources: 'Réserves', wear: 'Usure' }
export const nextOverlay = (current: string): OverlayId => OVERLAY_ORDER[(Math.max(0, OVERLAY_ORDER.indexOf(current as OverlayId)) + 1) % OVERLAY_ORDER.length]

/** Les cinq fenêtres de gouvernement, regroupées dans le menu « Royaume ». */
export const GOVERN_ACTIONS = [
  ['table', 'Table Ronde', 'Chevaliers, sièges et sortilèges'],
  ['codex', 'Codex', 'Lois du royaume'],
  ['defense', 'Défense', 'Remparts, garnison, posture'],
  ['expeditions', 'Expéditions', 'Envoyer un chevalier au loin'],
  ['trade', 'Commerce', 'Acheter et vendre aux marchands'],
  ['diplomacy', 'Diplomatie', 'Orcanie, Galles, Gorre et Rome'],
] as const

/** Alertes affichées : les plus urgentes d'abord (l'ordre reçu), au plus `max`, et le nombre de celles qu'on masque. */
export function visibleAlerts<T>(alerts: readonly T[], max = 3): { shown: T[]; hidden: number } {
  return { shown: alerts.slice(0, max), hidden: Math.max(0, alerts.length - max) }
}
