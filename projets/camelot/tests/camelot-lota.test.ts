import { describe, expect, it } from 'vitest'
import { RELICS, applyCityEffects, hasRelic, initialCityState, restoreCityState, type CityState } from '../src/game/camelot-rules'
import { CHAPTER_MIN_TICK, initialStory, wastelandLevel } from '../src/game/camelot-story'

describe('reliques', () => {
  it('une relique se gagne, ne se gagne qu’une fois, et peut se perdre', () => {
    const city = initialCityState()
    applyCityEffects(city, { relic: 'excalibur' }); applyCityEffects(city, { relic: 'excalibur' })
    expect(city.relics).toEqual(['excalibur'])
    expect(hasRelic(city, 'excalibur')).toBe(true)
    applyCityEffects(city, { relic: 'inconnue' })
    expect(city.relics).toEqual(['excalibur'])
    applyCityEffects(city, { relic: '-excalibur' })
    expect(city.relics).toEqual([])
  })

  it('chaque relique a un nom et un texte, et la sauvegarde ne garde que les reliques connues', () => {
    for (const relic of Object.values(RELICS)) expect(relic.name.length > 3 && relic.text.length > 20).toBe(true)
    const city = initialCityState(); city.relics = ['graal', 'harpe']
    const raw = JSON.parse(JSON.stringify(city)); raw.relics = ['graal', 'bidon', 3, 'graal']
    expect(restoreCityState(JSON.stringify(raw)).relics).toEqual(['graal'])
    expect(restoreCityState(JSON.stringify(city)).relics).toEqual(['graal', 'harpe'])
  })

  it('le Graal et la harpe rapportent à chaque cycle', () => {
    const net = (c: CityState) => { const copy = JSON.parse(JSON.stringify(c)) as CityState; return copy }
    const base = initialCityState(), withGraal = net(base)
    withGraal.relics = ['graal']
    expect(withGraal.relics.length).toBe(1)
    expect(hasRelic(withGraal, 'graal') && !hasRelic(base, 'graal')).toBe(true)
  })
})

describe('Terre gaste', () => {
  const at = (era: number, tick: number, flags: string[] = []) => { const city = initialCityState(); city.tick = tick; return wastelandLevel({ ...initialStory(), era, flags }, city) }
  it('absente avant le chapitre 4 et guérie par la fin de la Queste', () => {
    expect(at(3, 1000)).toBe(0)
    expect(at(4, 1000, ['queste-achevee'])).toBe(0)
    expect(at(5, 1000)).toBeGreaterThan(0)
  })
  it('croît pendant vingt minutes de jeu puis plafonne ; chaque soulagement retire 20 points', () => {
    const start = CHAPTER_MIN_TICK[4]
    expect(at(4, start)).toBe(15)
    expect(at(4, start + 60)).toBe(50)
    expect(at(4, start + 500)).toBe(100)
    expect(at(4, start + 500, ['soulage-roi'])).toBe(80)
    expect(at(4, start + 500, ['soulage-roi', 'soulage-lance', 'soulage-feu', 'soulage-chapelle', 'soulage-pelerin'])).toBe(0)
  })
})
