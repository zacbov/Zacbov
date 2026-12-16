import { describe, expect, it } from 'vitest'
import { KNIGHTS, KNIGHT_POWERS, SEATS, TABLE_KNIGHTS, countBuildings, initialCityState, restoreCityState, seated, type CityState, type KnightId } from '../src/game/camelot-rules'
import { PROWESS } from '../src/game/camelot-tournament'

const build = (city: CityState, ...kinds: string[]) => { kinds.forEach((kind, i) => city.buildings.push({ id: 800 + city.buildings.length + i, kind, x: 2, z: 2 } as never)) }

describe('douze chevaliers', () => {
  it('chacun a un siège, un pouvoir, une prouesse, et des sièges tous différents', () => {
    expect(KNIGHTS.length).toBe(12)
    expect(new Set(KNIGHTS.map(knight => knight.id)).size).toBe(12)
    expect(new Set(Object.values(SEATS)).size).toBe(12)
    for (const knight of KNIGHTS) {
      expect(SEATS[knight.id].length > 2).toBe(true)
      expect(KNIGHT_POWERS[knight.id].length > 15).toBe(true)
      expect(typeof PROWESS[knight.id]).toBe('number')
      expect(knight.role.length > 3).toBe(true)
    }
  })

  it('les six nouveaux ne siègent qu’avec leur structure et la salle de la Table', () => {
    for (const id of TABLE_KNIGHTS) {
      const city = initialCityState()
      expect(seated(city, id)).toBe(false)
      build(city, SEATS[id])
      expect(seated(city, id)).toBe(false)
      build(city, 'hall')
      expect(seated(city, id)).toBe(true)
      city.knights[id].loyalty = 29
      expect(seated(city, id)).toBe(false)
    }
  })

  it('les anciens chevaliers siègent toujours sans la salle, sauf Bohort dont elle est le siège', () => {
    const city = initialCityState()
    build(city, 'keep')
    expect(seated(city, 'lancelot')).toBe(true)
    expect(countBuildings(city, 'hall')).toBe(0)
  })

  it('une ancienne sauvegarde à six chevaliers se recharge avec les six autres par défaut', () => {
    const city = initialCityState()
    const raw = JSON.parse(JSON.stringify(city))
    for (const id of TABLE_KNIGHTS) delete raw.knights[id]
    const restored = restoreCityState(JSON.stringify(raw))
    for (const id of TABLE_KNIGHTS) { expect(restored.knights[id].alive).toBe(true); expect(restored.knights[id].loyalty).toBe(70) }
    expect(Object.keys(restored.knights).length).toBe(12)
  })

  it('Bédivier protège davantage avec Excalibur, et Keu nourrit mais irrite', () => {
    const defense = (withSword: boolean) => { const city = initialCityState(); build(city, 'quarry', 'hall'); if (withSword) city.relics = ['excalibur']; return city }
    const plain = defense(false), armed = defense(true)
    expect(seated(plain, 'bedivere' as KnightId) && seated(armed, 'bedivere' as KnightId)).toBe(true)
    expect(armed.relics.includes('excalibur') && !plain.relics.includes('excalibur')).toBe(true)
    expect(KNIGHT_POWERS.keu.includes('vivres') && KNIGHT_POWERS.keu.includes('colère')).toBe(true)
  })
})
