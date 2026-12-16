import { describe, expect, it } from 'vitest'
import { FEASTS, FIRST_FEAST_TICK, YEAR_TICKS, feastDue, feastEvent, feastTick } from '../src/game/camelot-feasts'
import { TOURNAMENT_COOLDOWN, TOURNAMENT_COST, prowessOf, resolveTournament, tournamentBlock } from '../src/game/camelot-tournament'
import { initialCityState, type CityState } from '../src/game/camelot-rules'

const withHall = (): CityState => { const city = initialCityState(); city.resources.gold = 200; city.resources.food = 200; city.tick = 100; city.buildings.push({ id: 900, kind: 'hall', x: 3, z: 3 } as never); return city }
const sequence = (...values: number[]) => { let i = 0; return () => values[i++ % values.length] }

describe('fêtes de l’année', () => {
  it('quatre fêtes par an, dans l’ordre du calendrier', () => {
    expect(FEASTS.map(feast => feast.id)).toEqual(['paques', 'pentecote', 'toussaint', 'noel'])
    const ticks = FEASTS.map(feast => feastTick(feast, 2))
    expect([...ticks].sort((a, b) => a - b)).toEqual(ticks)
    expect(ticks[0] >= 2 * YEAR_TICKS).toBe(true)
    expect(ticks[3] < 3 * YEAR_TICKS).toBe(true)
  })

  it('une fête arrive le bon jour, une seule fois, et jamais avant les premiers cycles', () => {
    const day = feastTick(FEASTS[0], 1)
    expect(feastDue(day - 1, 0)).toBe(null)
    const due = feastDue(day, 0)
    expect(due?.feast.id).toBe('paques')
    expect(feastDue(day + 2, due!.tick)).toBe(null)
    expect(feastTick(FEASTS[0], 0) < FIRST_FEAST_TICK).toBe(true)
    expect(feastDue(feastTick(FEASTS[0], 0), 0)).toBe(null)
  })

  it('une partie chargée tard ne rejoue pas des années de fêtes', () => {
    const due = feastDue(10 * YEAR_TICKS + 3, 0)
    expect(due === null || due.tick >= 10 * YEAR_TICKS - 12).toBe(true)
  })

  it('chaque fête propose deux choix dont un sans coût, avec des dépenses qui suivent la cité', () => {
    const city = initialCityState()
    for (const feast of FEASTS) {
      const event = feastEvent({ feast, year: 3 }, city, 3)
      expect(event.choices.length).toBe(2)
      expect(event.id).toBe(`fete-${feast.id}-3`)
      expect(event.choices.some(choice => !['wood', 'stone', 'food', 'gold'].some(key => ((choice.effects as Record<string, number>)[key] ?? 0) < 0))).toBe(true)
      expect(event.text.length > 60).toBe(true)
    }
    const small = feastEvent({ feast: FEASTS[3], year: 1 }, initialCityState(), 3).choices[0].effects.food as number
    const big = initialCityState(); for (let i = 0; i < 20; i += 1) big.buildings.push({ id: 500 + i, kind: 'cottage', x: 1, z: 1 } as never)
    const large = feastEvent({ feast: FEASTS[3], year: 1 }, big, 3).choices[0].effects.food as number
    expect(large < small).toBe(true)
  })
})

describe('tournoi aux lices', () => {
  it('exige la salle de la Table, des deniers, des vivres et du repos des lices', () => {
    const city = withHall()
    expect(tournamentBlock(city, 'lancelot', true)).toBe(null)
    expect(tournamentBlock(initialCityState(), 'lancelot', true)).toBe('hall')
    city.resources.gold = TOURNAMENT_COST.gold - 1
    expect(tournamentBlock(city, 'lancelot', true)).toBe('gold')
    city.resources.gold = 200; city.resources.food = 1
    expect(tournamentBlock(city, 'lancelot', true)).toBe('food')
    city.resources.food = 200; city.lastTournament = city.tick! - (TOURNAMENT_COOLDOWN - 1)
    expect(tournamentBlock(city, 'lancelot', true)).toBe('cooldown')
    city.lastTournament = city.tick! - TOURNAMENT_COOLDOWN
    expect(tournamentBlock(city, 'lancelot', false)).toBe('knight')
  })

  it('le meilleur chevalier gagne plus souvent, et le résultat suit l’écart avec le rival', () => {
    const city = withHall()
    expect(prowessOf('lancelot') > prowessOf('bohort')).toBe(true)
    expect(resolveTournament(city, 'lancelot', 'Lancelot', sequence(1, 0)).result).toBe('triomphe')
    expect(resolveTournament(city, 'bohort', 'Bohort', sequence(0, 1)).result).toBe('blessure')
    const middle = resolveTournament(city, 'gauvain', 'Gauvain', sequence(0.5, 0.5))
    expect(['victoire', 'honorable', 'triomphe'].includes(middle.result)).toBe(true)
    let lancelot = 0, bohort = 0
    let seed = 7; const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    for (let i = 0; i < 400; i += 1) { if (['triomphe', 'victoire'].includes(resolveTournament(city, 'lancelot', 'L', rng).result)) lancelot += 1; if (['triomphe', 'victoire'].includes(resolveTournament(city, 'bohort', 'B', rng).result)) bohort += 1 }
    expect(lancelot > bohort + 40).toBe(true)
  })

  it('une victoire rapporte des deniers et de l’honneur, une blessure coûte de la loyauté', () => {
    const city = withHall()
    const win = resolveTournament(city, 'lancelot', 'Lancelot', sequence(1, 0)).effects
    expect((win.gold ?? 0) > 0 && (win.honneur ?? 0) > 0 && (win.loyalty.lancelot ?? 0) > 0).toBe(true)
    const loss = resolveTournament(city, 'bohort', 'Bohort', sequence(0, 1)).effects
    expect((loss.loyalty.bohort ?? 0) < 0).toBe(true)
  })
})
