import { describe, expect, it } from 'vitest'
import { initialCityState, type CityState } from '../src/game/camelot-rules'
import { initialStory } from '../src/game/camelot-story'
import { CHAPTER_BUILDINGS, hasRoomFor, knownKinds, unplaceableObjectives } from '../src/game/camelot-space'

const full = (): CityState => { const city = initialCityState(); city.won = true; for (let x = 0; x < 23; x += 1) for (let z = 0; z < 23; z += 1) city.buildings.push({ id: 1000 + x * 23 + z, kind: 'road', x, z } as never); return city }

describe('place pour les objectifs de chapitre', () => {
  it('les objectifs de chapitre sont des bâtiments connus du jeu', () => {
    const known = new Set(knownKinds())
    for (const kinds of Object.values(CHAPTER_BUILDINGS)) for (const kind of kinds) expect(known.has(kind)).toBe(true)
  })

  it('une cité neuve a de la place pour tout', () => {
    const city = initialCityState()
    expect(hasRoomFor(city, 'sawmill')).toBe(true)
    expect(unplaceableObjectives(city, { ...initialStory(), era: 1 })).toEqual([])
  })

  it('une cité entièrement occupée signale les objectifs sans place, mais pas ceux déjà posés', () => {
    const city = full()
    expect(hasRoomFor(city, 'keep')).toBe(false)
    const blocked = unplaceableObjectives(city, { ...initialStory(), era: 2 })
    expect(blocked.every(kind => ['keep', 'market'].includes(kind))).toBe(true)
    const withMarket = { ...city, buildings: [...city.buildings, { id: 5, kind: 'market', x: 0, z: 0 } as never] }
    expect(unplaceableObjectives(withMarket, { ...initialStory(), era: 2 }).includes('market')).toBe(false)
  })

  it('la logique suit le prédicat de place fourni', () => {
    const city = initialCityState(); city.won = true
    const blocked = unplaceableObjectives(city, { ...initialStory(), era: 3 }, (_, kind) => kind !== 'hall')
    expect(blocked.every(kind => kind === 'hall')).toBe(true)
    expect(unplaceableObjectives(city, { ...initialStory(), era: 5 }, () => false)).toEqual([])
  })
})
