import { describe, expect, it } from 'vitest'
import { initialCityState } from '../src/game/camelot-rules'
import { initialStory } from '../src/game/camelot-story'
import { defeatAdvice, reignSummary } from '../src/game/camelot-chronicle'

describe('chronique du règne', () => {
  it('résume la durée, le chapitre, les reliques et les voisins', () => {
    const city = initialCityState(); city.tick = 540; city.relics = ['excalibur', 'graal']; city.relations = { galles: 80, rome: -70 }; city.crises = 9
    const story = { ...initialStory(), era: 5, seen: ['table-ronde', 'fete-noel-3', 'tournoi', 'vision-graal'] }
    const lines = Object.fromEntries(reignSummary(city, story).map(line => [line.label, line.value]))
    expect(lines['Durée du règne']).toBe('1 h 30')
    expect(lines['Chapitre atteint'].startsWith('5 · ')).toBe(true)
    expect(lines.Reliques).toBe('Excalibur, Saint Graal')
    expect(lines['Alliés']).toBe('Galles')
    expect(lines.Ennemis).toBe('Rome')
    expect(lines['Épisodes vécus']).toBe('2')
    expect(lines['Fêtes célébrées']).toBe('1')
  })

  it('une cité neuve n’a ni reliques ni alliés', () => {
    const lines = Object.fromEntries(reignSummary(initialCityState(), initialStory()).map(line => [line.label, line.value]))
    expect(lines.Reliques).toBe('aucune')
    expect(lines['Alliés']).toBe('aucun')
  })

  it('les conseils suivent la cause de la chute, trois au plus', () => {
    const city = initialCityState()
    expect(defeatAdvice('walls', city).length).toBe(3)
    city.report = { starving: true, cold: true, unpaid: true } as never
    const advice = defeatAdvice('discontent', city)
    expect(advice.length).toBe(3)
    expect(advice[0].includes('famine')).toBe(true)
    city.report = {} as never
    expect(defeatAdvice('hope', city).length).toBe(1)
  })
})
