import { describe, expect, it } from 'vitest'
import { ghost } from '../tools/fumee/ghost.mjs'

/** Objets de la Fabrique utilisés par le jeu (voir src/render/fabBuildings.ts, le monde et les villageois). */
const USED = ['maison', 'tour_ronde', 'eglise', 'comptoir', 'tonneau', 'caisse_bois', 'etabli', 'arbre', 'rocher', 'villageois', 'villageoise', 'herse', 'moine']

describe('la Fabrique', () => {
  it('fournit tous les objets que le jeu demande, et une interface d’animation', async () => {
    ;(globalThis as any).window = globalThis
    ;(globalThis as any).document = { createElement: () => ({ getContext: () => ghost(), width: 0, height: 0 }) }
    const { default: FAB } = await import('../src/vendor/fabrique')
    const fab = FAB.creer(ghost())
    for (const name of USED) expect(Object.keys(fab.catalogue)).toContain(name)
    expect(typeof fab.objet).toBe('function')
    expect(typeof fab.animer).toBe('function')
    expect(typeof fab.maj).toBe('function')
    expect(Object.keys(fab.catalogue).length).toBeGreaterThan(100)
  })
})
