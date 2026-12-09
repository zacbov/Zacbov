import { describe, expect, it } from 'vitest'
import { MAX_LEVEL, initialCityState, levelOf, upgradeBuilding, upgradeCost, upgradeRequirement, type CityState } from '../src/game/camelot-rules'

const rich = (): CityState => { const city = initialCityState(); city.resources = { wood: 9000, stone: 9000, food: 9000, gold: 9000 }; city.buildings.push({ id: 700, kind: 'warehouse', x: 14, z: 13 } as never); return city }

describe('niveaux d’amélioration', () => {
  it('cinq niveaux : le 4 exige un donjon, le 5 une cathédrale', () => {
    expect(MAX_LEVEL).toBe(5)
    let city = rich()
    const target = () => city.buildings.find(b => b.id === 700)!
    for (let level = 1; level < 3; level += 1) { const up = upgradeBuilding(city, 700); expect(up.ok).toBe(true); city = up.state }
    expect(levelOf(target())).toBe(3)
    expect(upgradeRequirement(city, target())).toBe('keep')
    expect(upgradeBuilding(city, 700)).toMatchObject({ ok: false, reason: 'locked' })
    city.buildings.push({ id: 701, kind: 'keep', x: 1, z: 1 } as never)
    expect(upgradeRequirement(city, target())).toBe(null)
    const four = upgradeBuilding(city, 700)
    expect(four.ok).toBe(true)
    city = four.state
    expect(levelOf(target())).toBe(4)
    expect(upgradeRequirement(city, target())).toBe('cathedral')
    expect(upgradeBuilding(city, 700)).toMatchObject({ ok: false, reason: 'locked' })
    city.buildings.push({ id: 702, kind: 'cathedral', x: 2, z: 2 } as never)
    const five = upgradeBuilding(city, 700)
    expect(five.ok).toBe(true)
    city = five.state
    expect(levelOf(target())).toBe(5)
    expect(upgradeBuilding(city, 700)).toMatchObject({ ok: false, reason: 'max' })
  })

  it('chaque niveau coûte plus cher que le précédent', () => {
    const base = { id: 1, kind: 'farm', x: 1, z: 1 } as never
    const costs = [1, 2, 3, 4].map(level => upgradeCost({ ...(base as object), level } as never).wood)
    for (let i = 1; i < costs.length; i += 1) expect(costs[i] > costs[i - 1]).toBe(true)
  })
})
