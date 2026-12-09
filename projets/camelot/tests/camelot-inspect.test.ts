import { describe, expect, it } from 'vitest'
import { BUILDINGS, checkPlacement, initialCityState, placeBuilding, type CityState } from '../src/game/camelot-rules'
import { costText, inspectBuilding, signedList } from '../src/game/camelot-inspect'

const withBuilding = (kind: string, patch: Record<string, unknown> = {}): { city: CityState; id: number } => {
  const city = initialCityState()
  city.resources = { wood: 900, stone: 900, food: 900, gold: 900 }
  for (let x = 0; x < 23; x += 1) for (let z = 0; z < 23; z += 1) {
    if (!checkPlacement(city, kind as never, x, z).ok) continue
    const step = placeBuilding(city, kind as never, x, z)
    if (!step.result.ok) continue
    Object.assign(city, step.state)
    const building = city.buildings[city.buildings.length - 1]
    Object.assign(building, patch)
    return { city, id: building.id }
  }
  throw new Error('aucune parcelle pour ' + kind)
}

describe('fiche de bâtiment', () => {
  it('une ferme achevée produit des vivres, avec ses facteurs, ses postes et son coût d’amélioration', () => {
    const { city, id } = withBuilding('farm', { progress: 99 })
    const info = inspectBuilding(city, city.buildings.find(b => b.id === id)!)
    expect(info.name).toBe('Ferme')
    expect(info.built).toBe(true)
    expect((info.output.food ?? 0) > 0).toBe(true)
    expect(info.jobs).toBe(2)
    expect(info.level).toBe(1)
    expect(info.upgrade !== null && info.upgrade.wood > 0).toBe(true)
    expect(info.repair).toBe(null)
    expect(info.factors.road > 0.5 && info.factors.road <= 1).toBe(true)
    expect(info.factors.level).toBe(1)
  })

  it('un chantier ne produit rien et montre son avancement ; une route ne s’améliore pas', () => {
    const { city, id } = withBuilding('sawmill', { progress: 1 })
    const site = inspectBuilding(city, city.buildings.find(b => b.id === id)!)
    expect(site.built).toBe(false)
    expect(site.progress > 0 && site.progress < 100).toBe(true)
    expect(Object.values(site.output).every(value => value === 0)).toBe(true)
    expect(site.upgrade).toBe(null)
    const road = inspectBuilding(city, city.buildings.find(b => b.kind === 'road')!)
    expect(road.upgrade).toBe(null)
    expect(road.upkeep).toBe(0)
  })

  it('l’usure réduit le rendement et ouvre une réparation chiffrée', () => {
    const fresh = withBuilding('warehouse', { progress: 99 })
    const worn = withBuilding('warehouse', { progress: 99, wear: 60 })
    const a = inspectBuilding(fresh.city, fresh.city.buildings.find(b => b.id === fresh.id)!)
    const b = inspectBuilding(worn.city, worn.city.buildings.find(x => x.id === worn.id)!)
    expect(b.factors.wear < a.factors.wear).toBe(true)
    expect(b.repair !== null).toBe(true)
    expect(b.wear).toBe(60)
  })

  it('la démolition rend la moitié du coût, la chaumière loge ses habitants, le niveau augmente le rendement', () => {
    const { city, id } = withBuilding('cottage', { progress: 99, level: 2 })
    const info = inspectBuilding(city, city.buildings.find(b => b.id === id)!)
    expect(info.housing).toBe(6)
    expect(info.factors.level).toBe(1.5)
    const cost = BUILDINGS.find(b => b.id === 'cottage')!.cost
    expect(info.refund.wood).toBe(Math.floor(cost.wood / 2))
  })

  it('les textes sont lisibles', () => {
    expect(signedList({ food: 11, wood: -2 })).toBe('+11 vivres, −2 bois')
    expect(costText({ wood: 30, stone: 8, food: 0, gold: 0 })).toBe('30 bois, 8 pierre')
    expect(costText({ wood: 0, stone: 0, food: 0, gold: 0 })).toBe('gratuit')
    expect(costText(null)).toBe('—')
  })
})
