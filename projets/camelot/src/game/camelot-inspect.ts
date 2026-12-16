import { BUILD_TIME, DEPOSITS, FARM_SEASON, JOBS, UPKEEP, definition, depositCells, efficiency, isComplete, jobCategory, levelOf, repairCost, seasonOf, staffingByCategory, upgradeCost, wearOf, MAX_LEVEL, upgradeRequirement, type Building, type CityState, type Resources } from './camelot-rules'

/** Fiche d'un bâtiment : tout ce que le joueur doit savoir avant d'améliorer, réparer ou démolir. Logique pure. */
export type InspectInfo = {
  id: number
  name: string
  subtitle: string
  description: string
  level: number
  maxLevel: number
  built: boolean
  progress: number
  wear: number
  /** Production estimée par cycle (avant lois et pénalités du royaume) : ressource → quantité signée. */
  output: Partial<Record<keyof Resources, number>>
  input: Partial<Record<keyof Resources, number>>
  /** Facteurs du rendement, de 0 à 1 (ou plus pour le niveau). */
  factors: { level: number; road: number; staff: number; wear: number; season: number; land: number }
  jobs: number
  upkeep: number
  housing: number
  deposit?: { resource: string; stock: number }
  upgrade: Resources | null
  /** Pourquoi l'amélioration est bloquée (donjon ou cathédrale exigés), le cas échéant. */
  upgradeLock?: string
  repair: Resources | null
  refund: Resources
}

const RES = ['wood', 'stone', 'food', 'gold'] as const
const pick = (value: Partial<Resources> | undefined): Partial<Record<keyof Resources, number>> => {
  const out: Partial<Record<keyof Resources, number>> = {}
  for (const resource of RES) if (value?.[resource]) out[resource] = value[resource]
  return out
}

export function inspectBuilding(state: CityState, building: Building): InspectInfo {
  const def = definition(building.kind), built = isComplete(building), level = levelOf(building)
  const staffs = staffingByCategory(state), category = JOBS[building.kind] ? jobCategory(building.kind) : null
  const factors = {
    level: 1 + 0.5 * (level - 1),
    road: building.kind === 'road' ? 1 : efficiency(state, building),
    staff: category ? staffs[category] : 1,
    wear: 1 - wearOf(building) / 200,
    season: building.kind === 'farm' ? FARM_SEASON[seasonOf(state)] : 1,
    land: building.kind === 'farm' || building.kind === 'pasture' ? 1 - (0.5 * (state.wasteland ?? 0)) / 100 : 1,
  }
  const rate = built ? factors.level * factors.road * factors.staff * factors.wear * factors.season * factors.land : 0
  const output: Partial<Record<keyof Resources, number>> = {}
  for (const resource of RES) if (def.output?.[resource]) output[resource] = Math.round(def.output[resource]! * rate * 10) / 10
  const found = depositCells(state, building.kind, building.x, building.z)
  const deposit = found ? { resource: DEPOSITS[found.terrain].resource, stock: Math.round(found.cells.reduce((sum, cell) => sum + cell.stock, 0)) } : undefined
  const refund: Resources = { wood: 0, stone: 0, food: 0, gold: 0 }
  for (const resource of RES) refund[resource] = Math.floor((def.cost[resource] ?? 0) / 2)
  return {
    id: building.id, name: def.name, subtitle: def.subtitle, description: def.description, level, maxLevel: MAX_LEVEL, built,
    progress: BUILD_TIME[building.kind] ? Math.min(100, Math.round(((building.progress ?? BUILD_TIME[building.kind]) / BUILD_TIME[building.kind]) * 100)) : 100, wear: Math.round(wearOf(building)),
    output, input: pick(def.input), factors, jobs: JOBS[building.kind] ?? 0, upkeep: UPKEEP[building.kind] ?? 0,
    housing: building.kind === 'cottage' && built ? 4 + 2 * (level - 1) : 0,
    ...(deposit ? { deposit } : {}),
    upgrade: built && building.kind !== 'road' && level < MAX_LEVEL && !upgradeRequirement(state, building) ? upgradeCost(building) : null,
    ...(built && building.kind !== 'road' && level < MAX_LEVEL && upgradeRequirement(state, building) ? { upgradeLock: upgradeRequirement(state, building) === 'keep' ? 'Le niveau suivant exige un donjon.' : 'Le niveau suivant exige une cathédrale.' } : {}),
    repair: built && wearOf(building) > 0 ? repairCost(building) : null,
    refund,
  }
}

export const RESOURCE_NAMES: Record<keyof Resources, string> = { wood: 'bois', stone: 'pierre', food: 'vivres', gold: 'deniers' }

/** « +11 vivres, −2 bois » : lignes de production lisibles, chaque quantité avec son signe. */
export function signedList(values: Partial<Record<keyof Resources, number>>): string {
  return Object.entries(values).map(([resource, amount]) => `${(amount as number) >= 0 ? '+' : '−'}${Math.abs(amount as number)} ${RESOURCE_NAMES[resource as keyof Resources]}`).join(', ')
}

/** « 30 bois, 8 pierre » : un coût. */
export function costText(cost: Resources | null): string {
  if (!cost) return '—'
  const parts = RES.filter(resource => cost[resource] > 0).map(resource => `${cost[resource]} ${RESOURCE_NAMES[resource]}`)
  return parts.length ? parts.join(', ') : 'gratuit'
}
