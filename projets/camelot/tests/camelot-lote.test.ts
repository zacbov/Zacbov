import { describe, expect, it } from 'vitest'
import { forecast, produceResources, GIFT_GAIN, RELATION_ALLY, RELATION_FOE, REALMS, applyCityEffects, giftCost, giveGift, initialCityState, relationOf, restoreCityState, type CityState } from '../src/game/camelot-rules'

const rich = (): CityState => { const city = initialCityState(); city.resources.gold = 500; return city }

describe('relations avec les voisins', () => {
  it('quatre royaumes, chacun avec un bienfait d’allié et une nuisance d’ennemi décrits', () => {
    expect(Object.keys(REALMS).sort()).toEqual(['galles', 'gorre', 'orcanie', 'rome'])
    for (const realm of Object.values(REALMS)) { expect(realm.name.length > 3 && realm.ruler.length > 3).toBe(true); expect(realm.friend.length > 20 && realm.foe.length > 20).toBe(true) }
  })

  it('un présent coûte des deniers, améliore la relation, et coûte plus cher quand la relation est bonne', () => {
    const city = rich()
    const first = giveGift(city, 'galles')
    expect(first.ok).toBe(true)
    expect(relationOf(first.state, 'galles')).toBe(GIFT_GAIN)
    expect(first.state.resources.gold).toBe(500 - giftCost(city, 'galles'))
    expect(relationOf(city, 'galles')).toBe(0)
    const strong = rich(); strong.relations = { galles: 80 }
    expect(giftCost(strong, 'galles') > giftCost(city, 'galles')).toBe(true)
    expect(giveGift({ ...city, resources: { ...city.resources, gold: 5 } }, 'galles')).toMatchObject({ ok: false, reason: 'gold' })
    strong.relations = { galles: 100 }
    expect(giveGift(strong, 'galles')).toMatchObject({ ok: false, reason: 'max' })
  })

  it('les épisodes font varier les relations, bornées entre −100 et 100, et ignorent les royaumes inconnus', () => {
    const city = initialCityState()
    applyCityEffects(city, { relation: { rome: 250, gorre: -250, bretagne: 10 } } as never)
    expect(relationOf(city, 'rome')).toBe(100)
    expect(relationOf(city, 'gorre')).toBe(-100)
    expect(Object.keys(city.relations ?? {}).sort()).toEqual(['gorre', 'rome'])
  })

  it('la sauvegarde conserve les relations et écarte les valeurs invalides', () => {
    const city = rich(); city.relations = { orcanie: 42, rome: -17 }
    const restored = restoreCityState(JSON.stringify(city))
    expect(restored.relations).toEqual({ orcanie: 42, rome: -17 })
    const raw = JSON.parse(JSON.stringify(city)); raw.relations = { orcanie: 'beaucoup', galles: 900, inconnu: 5 }
    expect(restoreCityState(JSON.stringify(raw)).relations).toEqual({ galles: 100 })
  })

  it('seuils d’alliance et d’hostilité cohérents', () => {
    expect(RELATION_ALLY > 0 && RELATION_FOE < 0).toBe(true)
    expect(GIFT_GAIN * 5 >= RELATION_ALLY).toBe(true)
  })

  it('un allié rapporte et un ennemi coûte à chaque cycle', () => {
    const base = initialCityState(), friend = initialCityState(), foe = initialCityState()
    friend.relations = { galles: 70, rome: 70 }
    foe.relations = { galles: -60, rome: -60 }
    const gold = (city: CityState) => forecast(city).gold
    expect(gold(friend) - gold(base)).toBe(5)
    expect(gold(foe) - gold(base)).toBe(-1)
  })

  it('les relations dérivent d’un point vers 0 tous les douze cycles', () => {
    const city = initialCityState(); city.tick = 11; city.relations = { galles: 50, rome: -30, gorre: 0 }
    produceResources(city)
    expect(city.relations).toEqual({ galles: 49, rome: -29, gorre: 0 })
    produceResources(city)
    expect(city.relations).toEqual({ galles: 49, rome: -29, gorre: 0 })
  })
})
