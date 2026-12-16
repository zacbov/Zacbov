import { describe, expect, it } from 'vitest'
import { SPELLS, applyCityEffects, castSpell, initialCityState, nextThreat, restoreCityState, warningLead, type CityState } from '../src/game/camelot-rules'

const rich = (): CityState => { const city = initialCityState(); city.resources.gold = 200; city.tick = 100; city.next = { kind: 'raid', at: 160 }; return city }

describe('enchantements de Merlin', () => {
  it('six enchantements, chacun avec un nom et un effet décrit', () => {
    expect(Object.keys(SPELLS).sort()).toEqual(['brume', 'guerison', 'moisson', 'muraille', 'prophetie', 'serenite'])
    for (const spell of Object.values(SPELLS)) expect(spell.name.length > 4 && spell.text.length > 20).toBe(true)
  })

  it('la Brume d’Avalon repousse la prochaine crise de douze cycles', () => {
    const city = rich()
    const result = castSpell(city, 'brume')
    expect(result.ok).toBe(true)
    expect(result.state.next.at).toBe(172)
    expect(result.state.merlin).toBe(city.merlin - 1)
    expect(result.state.resources.gold).toBe(185)
    expect(city.next.at).toBe(160)
  })

  it('la Prophétie annonce la crise même hors de la période d’alerte, jusqu’à ce qu’elle arrive', () => {
    const city = rich()
    expect(warningLead(city) >= 0).toBe(true)
    expect(nextThreat({ ...city, next: { kind: 'raid', at: 400 } })).toBe(null)
    const result = castSpell({ ...city, next: { kind: 'plague', at: 400 } }, 'prophetie')
    expect(result.ok && result.state.foresight).toBe(true)
    expect(nextThreat(result.state)).toEqual({ kind: 'plague', inTicks: 300 })
    expect(result.state.mood.hope >= city.mood.hope).toBe(true)
  })

  it('la Guérison remonte l’espoir, apaise la colère et répare à moitié l’usure', () => {
    const city = rich()
    city.mood = { hope: 50, discontent: 40 }
    city.buildings.push({ id: 700, kind: 'warehouse', x: 14, z: 13, wear: 60 } as never, { id: 701, kind: 'warehouse', x: 15, z: 13 } as never)
    const result = castSpell(city, 'guerison')
    expect(result.ok).toBe(true)
    expect(result.state.mood).toEqual({ hope: 58, discontent: 32 })
    expect(result.state.buildings.find(b => b.id === 700)?.wear).toBe(30)
    expect(result.state.buildings.find(b => b.id === 701)?.wear ?? 0).toBe(0)
  })

  it('les charges se partagent entre les six enchantements, et les événements peuvent en donner ou les retirer', () => {
    let city = rich()
    for (const id of ['brume', 'prophetie', 'guerison'] as const) { const result = castSpell(city, id); expect(result.ok).toBe(true); city = result.state }
    expect(city.merlin).toBe(0)
    expect(castSpell(city, 'moisson')).toMatchObject({ ok: false, reason: 'gone' })
    applyCityEffects(city, { merlin: 2 })
    expect(city.merlin).toBe(2)
    applyCityEffects(city, { merlin: 99 })
    expect(city.merlin).toBe(6)
    applyCityEffects(city, { merlin: -9 })
    expect(city.merlin).toBe(0)
  })

  it('la sauvegarde conserve les charges et la prescience', () => {
    const city = rich(); city.merlin = 5; city.foresight = true
    const restored = restoreCityState(JSON.stringify(city))
    expect(restored.merlin).toBe(5)
    expect(restored.foresight).toBe(true)
  })
})
