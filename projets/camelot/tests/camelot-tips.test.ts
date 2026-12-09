import { describe, expect, it } from 'vitest'
import { initialCityState } from '../src/game/camelot-rules'
import { initialStory } from '../src/game/camelot-story'
import { TIPS, nextTip, sanitizeTips } from '../src/game/camelot-tips'

describe('conseils contextuels', () => {
  it('chaque conseil a un identifiant unique, un titre et un texte utile', () => {
    expect(new Set(TIPS.map(tip => tip.id)).size).toBe(TIPS.length)
    for (const tip of TIPS) { expect(tip.title.length > 4).toBe(true); expect(tip.text.length > 60).toBe(true) }
  })

  it('au tout début, le premier conseil est la scierie et la carrière', () => {
    const tip = nextTip(initialCityState(), initialStory(), { seen: [], off: false })
    expect(tip?.id).toBe('bienvenue')
  })

  it('un conseil vu ne revient pas, et la suite apparaît quand sa condition est remplie', () => {
    const city = initialCityState()
    const first = nextTip(city, initialStory(), { seen: [], off: false })
    const next = nextTip(city, initialStory(), { seen: [first!.id], off: false })
    expect(next?.id !== first?.id).toBe(true)
    city.tick = 60
    const later = nextTip(city, initialStory(), { seen: TIPS.map(tip => tip.id).filter(id => id !== 'sauvegarde'), off: false })
    expect(later?.id).toBe('sauvegarde')
  })

  it('les conseils désactivés ne s’affichent plus, et une mémoire abîmée est assainie', () => {
    expect(nextTip(initialCityState(), initialStory(), { seen: [], off: true })).toBe(null)
    expect(sanitizeTips({ seen: ['bienvenue', 'inconnu', 4, 'bienvenue'], off: 'oui' })).toEqual({ seen: ['bienvenue'], off: false })
    expect(sanitizeTips(null)).toEqual({ seen: [], off: false })
  })

  it('l’hiver ne se déclenche qu’en automne et les réserves pleines seulement si elles le sont', () => {
    const city = initialCityState()
    const seen = TIPS.map(tip => tip.id).filter(id => id !== 'reserves-pleines' && id !== 'hiver')
    expect(nextTip(city, initialStory(), { seen, off: false })).toBe(null)
    city.resources.wood = 100000
    expect(nextTip(city, initialStory(), { seen, off: false })?.id).toBe('reserves-pleines')
  })
})
