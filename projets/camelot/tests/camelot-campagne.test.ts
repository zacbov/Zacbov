import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { initialCityState, population } from '../src/game/camelot-rules'
import { CHAPTERS, CHAPTER_MIN_TICK, CYCLE_SECONDS, ENDING_MIN_TICK, STORY_TICK_SECONDS, advanceChapter, initialStory, isEligible, objectivesFor, type StoryEvent } from '../src/game/camelot-story'

const events: StoryEvent[] = JSON.parse(readFileSync('jeu/assets/data/evenements.json', 'utf8'))

describe('durée de la campagne', () => {
  it('la fin du règne ne peut pas survenir avant 90 minutes à vitesse normale', () => {
    expect((ENDING_MIN_TICK * CYCLE_SECONDS) / 60 >= 90).toBe(true)
    const endings = events.filter(event => event.choices.some(choice => choice.effects.ending))
    expect(endings.length > 0).toBe(true)
    const city = initialCityState()
    const story = { ...initialStory(), era: 5, seen: events.map(event => event.id).filter(id => !endings.some(event => event.id === id)) }
    for (const event of endings) {
      city.tick = ENDING_MIN_TICK - 1
      expect(isEligible(event, story, city)).toBe(false)
      city.tick = ENDING_MIN_TICK
      expect(isEligible(event, story, city)).toBe(true)
    }
  })

  it('les chapitres sont étalés : le temps de maturation augmente et chaque chapitre dure au moins 10 minutes', () => {
    let previous = 0
    for (const era of [2, 3, 4, 5]) {
      expect(CHAPTER_MIN_TICK[era] > previous).toBe(true)
      expect(era === 2 || ((CHAPTER_MIN_TICK[era] - previous) * CYCLE_SECONDS) / 60 >= 10).toBe(true)
      previous = CHAPTER_MIN_TICK[era]
    }
    expect(ENDING_MIN_TICK > previous).toBe(true)
  })

  it('une cité bâtie en hâte n’avance pas : tout construire au premier cycle ne saute aucun chapitre', () => {
    const city = initialCityState()
    for (const kind of ['sawmill', 'quarry', 'farm', 'keep', 'market', 'cathedral', 'tavern', 'hall']) city.buildings.push({ id: city.buildings.length + 50, kind, x: 2, z: 2 } as never)
    for (let i = 0; i < 20; i += 1) city.buildings.push({ id: 300 + i, kind: 'cottage', x: 3, z: 3 } as never)
    city.won = true
    city.tick = 0
    expect(advanceChapter(initialStory(), city).era).toBe(1)
  })

  it('chaque chapitre affiche ses objectifs, le dernier étant le temps de maturation avec les minutes restantes', () => {
    const city = initialCityState()
    for (const era of [1, 2, 3, 4]) {
      const steps = objectivesFor({ ...initialStory(), era }, city)
      expect(steps.length >= 2).toBe(true)
      const gate = steps[steps.length - 1]
      expect(gate.label).toBe('Laisser mûrir le règne')
      expect(gate.done).toBe(false)
      expect(gate.note?.startsWith('≈ ')).toBe(true)
    }
    expect(objectivesFor({ ...initialStory(), era: 5 }, city).length).toBe(1)
    expect(CHAPTERS.length).toBe(5)
  })

  it('les épisodes ne s’épuisent pas : un événement toutes les 36 s remplit chaque chapitre sans le dépasser de beaucoup', () => {
    expect(STORY_TICK_SECONDS).toBe(36)
    const counts = [1, 2, 3, 4, 5].map(era => events.filter(event => event.era === era).length)
    const spans = [CHAPTER_MIN_TICK[2], CHAPTER_MIN_TICK[3] - CHAPTER_MIN_TICK[2], CHAPTER_MIN_TICK[4] - CHAPTER_MIN_TICK[3], CHAPTER_MIN_TICK[5] - CHAPTER_MIN_TICK[4], ENDING_MIN_TICK - CHAPTER_MIN_TICK[5]]
    counts.forEach((count, index) => expect(count * STORY_TICK_SECONDS <= spans[index] * CYCLE_SECONDS * 2.2).toBe(true))
    expect(population(initialCityState()) >= 0).toBe(true)
  })
})
