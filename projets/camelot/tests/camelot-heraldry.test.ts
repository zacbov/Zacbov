import { describe, expect, it } from 'vitest'
import { KNIGHTS } from '../src/game/camelot-rules'
import { ARMS, armsOf, lettrine, shieldSvg } from '../src/game/camelot-heraldry'

describe('armoiries', () => {
  it('Arthur et chacun des douze chevaliers ont leurs armes, aux charges toutes différentes', () => {
    expect(ARMS.length).toBe(13)
    expect(armsOf('arthur')?.charge).toBe('crowns')
    for (const knight of KNIGHTS) expect(armsOf(knight.id)?.name.length).toBeGreaterThan(2)
    expect(new Set(ARMS.map(arms => arms.charge)).size).toBe(13)
    for (const arms of ARMS) expect(/^#[0-9a-f]{6}$/i.test(arms.field) && /^#[0-9a-f]{6}$/i.test(arms.metal) && arms.field !== arms.metal).toBe(true)
  })

  it('seules les armes d’Arthur, de Galaad et de Gauvain sont dites traditionnelles', () => {
    expect(ARMS.filter(arms => arms.attested).map(arms => arms.id).sort()).toEqual(['arthur', 'galaad', 'gauvain'])
    expect(armsOf('galaad')).toMatchObject({ field: '#f2efe6', metal: '#b3262a', charge: 'cross' })
    expect(armsOf('gauvain')).toMatchObject({ field: '#b3262a', charge: 'pentangle' })
  })

  it('le dessin est un SVG autonome avec la couleur du champ, la charge et un identifiant de découpe propre', () => {
    const ids = new Set<string>()
    for (const arms of ARMS) {
      const svg = shieldSvg(arms, 30)
      expect(svg.startsWith('<svg') && svg.endsWith('</svg>')).toBe(true)
      expect(svg.includes(arms.field) && svg.includes(arms.metal)).toBe(true)
      expect(svg.includes(`aria-label="Armoiries de ${arms.name}"`)).toBe(true)
      const id = svg.match(/clipPath id="([^"]+)"/)?.[1] ?? ''
      expect(id.length > 3 && !ids.has(id)).toBe(true)
      ids.add(id)
    }
    expect(shieldSvg(ARMS[0], 40)).toContain('width="40" height="48"')
  })
})

describe('lettrine', () => {
  it('sépare la première lettre, en ignorant espaces et guillemets, et gère les accents', () => {
    expect(lettrine('Les cloches sonnent.')).toEqual({ initial: 'L', rest: 'es cloches sonnent.' })
    expect(lettrine('  « Écoutez », dit-il.')).toEqual({ initial: 'É', rest: '  « coutez », dit-il.' })
    expect(lettrine('1 000 hommes')).toEqual({ initial: '', rest: '1 000 hommes' })
    expect(lettrine('')).toEqual({ initial: '', rest: '' })
  })
})
