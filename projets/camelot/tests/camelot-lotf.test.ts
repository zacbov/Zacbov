import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ENDINGS, LEGACY_ORDER, endingFor, initialStory, legacyRelic, type StoryEvent, type StoryState } from '../src/game/camelot-story'

const story = (flags: string[], gauges: Partial<StoryState['gauges']> = {}): StoryState => ({ ...initialStory(), era: 5, flags, gauges: { honneur: 50, piete: 50, concorde: 50, ...gauges } })

describe('cinq fins', () => {
  it('Sarras exige le Graal, la vérité, une grande piété et la concorde ; Avalon se contente d’une piété moyenne', () => {
    expect(endingFor(story(['graal-trouve', 'verite-dite'], { piete: 85, concorde: 60 }))).toBe('sarras')
    expect(endingFor(story(['graal-trouve', 'verite-dite'], { piete: 85, concorde: 40 }))).toBe('avalon')
    expect(endingFor(story(['graal-trouve', 'verite-dite'], { piete: 65, concorde: 90 }))).toBe('avalon')
    expect(endingFor(story(['graal-trouve'], { piete: 95, concorde: 90 }))).toBe('apaise')
  })

  it('un royaume uni est apaisé, un royaume sans honneur ni concorde est usurpé, le reste tombe à Salesbières', () => {
    expect(endingFor(story([], { concorde: 70 }))).toBe('apaise')
    expect(endingFor(story(['rumeur-etouffee'], { concorde: 70 }))).toBe('salesbieres')
    expect(endingFor(story([], { honneur: 30, concorde: 30 }))).toBe('usurpation')
    expect(endingFor(story([], { honneur: 30, concorde: 50 }))).toBe('salesbieres')
    expect(endingFor(story([]))).toBe('salesbieres')
  })

  it('toutes les fins sont connues de la sauvegarde', () => {
    expect([...ENDINGS].sort()).toEqual(['apaise', 'avalon', 'salesbieres', 'sarras', 'usurpation'])
    for (const state of [story(['graal-trouve', 'verite-dite'], { piete: 90, concorde: 60 }), story([], { honneur: 10, concorde: 10 })]) expect(ENDINGS.includes(endingFor(state))).toBe(true)
  })
})

describe('héritage du roi qui reviendra', () => {
  it('donne la plus précieuse des reliques possédées, et rien si l’on n’en a pas', () => {
    expect(legacyRelic([])).toBe(null)
    expect(legacyRelic(['harpe'])).toBe('harpe')
    expect(legacyRelic(['harpe', 'excalibur'])).toBe('excalibur')
    expect(legacyRelic(['lance', 'graal', 'excalibur'])).toBe('graal')
    expect(LEGACY_ORDER[0]).toBe('graal')
  })
})

describe('l’affaire de la reine', () => {
  const events: StoryEvent[] = JSON.parse(readFileSync('jeu/assets/data/evenements.json', 'utf8'))
  const byId = (id: string) => events.find(event => event.id === id)!
  it('la chaîne Agravain → embuscade → bûcher existe et ses drapeaux sont posés par les épisodes précédents', () => {
    expect(byId('agravain-soupcons').requires?.flags).toEqual(['secret-couvert'])
    const preuves = byId('agravain-soupcons').choices.some(choice => String(choice.effects.flag).includes('preuves-reunies'))
    expect(preuves).toBe(true)
    expect(byId('agravain-embuscade').requires).toMatchObject({ flags: ['preuves-reunies'], notFlags: ['agravain-ecarte'] })
    expect(byId('guenievre-bucher').requires?.flags).toEqual(['scandale-public'])
    for (const id of ['agravain-soupcons', 'agravain-embuscade', 'guenievre-bucher']) expect(byId(id).choices.length).toBe(2)
  })
})
