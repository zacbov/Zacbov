import { describe, expect, it } from 'vitest'
import { BUILDINGS } from '../src/game/camelot-rules'
import { BUILD_CATEGORIES, GOVERN_ACTIONS, OVERLAY_ORDER, categoryOf, nextCategory, nextOverlay, visibleAlerts } from '../src/ui/camelot-menu'

describe('menu de construction par catégories', () => {
  it('chaque bâtiment du jeu est dans une catégorie, et une seule', () => {
    for (const building of BUILDINGS) expect(BUILD_CATEGORIES.filter(category => category.buildings.includes(building.id)).length).toBe(1)
    const listed = BUILD_CATEGORIES.flatMap(category => category.buildings)
    expect(listed.length).toBe(BUILDINGS.length)
    expect(listed.every(id => BUILDINGS.some(building => building.id === id))).toBe(true)
  })

  it('aucune catégorie ne déborde : 3 à 6 bâtiments, de quoi tenir sur une barre', () => {
    for (const category of BUILD_CATEGORIES) { expect(category.buildings.length >= 3).toBe(true); expect(category.buildings.length <= 6).toBe(true) }
    expect(categoryOf('keep')).toBe('table')
    expect(categoryOf('farm')).toBe('vivres')
  })

  it('B fait défiler les catégories puis referme la barre', () => {
    let current = nextCategory(null)
    const seen: Array<string | null> = [current]
    while (current !== null) { current = nextCategory(current); seen.push(current) }
    expect(seen.length).toBe(BUILD_CATEGORIES.length + 1)
    expect(seen[seen.length - 1]).toBe(null)
  })

  it('les calques tournent en boucle et les alertes sont limitées', () => {
    let overlay: string = 'none'
    for (let i = 0; i < OVERLAY_ORDER.length; i += 1) overlay = nextOverlay(overlay)
    expect(overlay).toBe('none')
    expect(nextOverlay('inconnu')).toBe('logistics')
    expect(visibleAlerts([1, 2, 3, 4, 5], 3)).toEqual({ shown: [1, 2, 3], hidden: 2 })
    expect(visibleAlerts([1], 3)).toEqual({ shown: [1], hidden: 0 })
    expect(GOVERN_ACTIONS.length).toBe(5)
  })
})
