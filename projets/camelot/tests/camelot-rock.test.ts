import { describe, expect, it } from 'vitest'
import { CAMELOT_ROCKS, rockProportions } from '../src/game/camelot-rocks'
import { noise3, rockColor, rockPlanes, rockRadius, strataTerrace } from '../src/game/camelot-rock'

const directions = (count: number): Array<[number, number, number]> => Array.from({ length: count }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a), y, r * Math.sin(a)] })

describe('catalogue de rochers', () => {
  it('neuf roches aux paramètres bornés et aux noms uniques', () => {
    expect(CAMELOT_ROCKS.length).toBe(9)
    expect(new Set(CAMELOT_ROCKS.map(rock => rock.id)).size).toBe(9)
    for (const rock of CAMELOT_ROCKS) {
      for (const value of [rock.roundness, rock.fractures, rock.layers, rock.pores, rock.roughness, rock.lichen]) expect(value >= 0 && value <= 1).toBe(true)
      expect(/^#[0-9a-f]{6}$/i.test(rock.matrix) && /^#[0-9a-f]{6}$/i.test(rock.mineral)).toBe(true)
      expect(rock.size > 0.1 && rock.size < 1).toBe(true)
      const [x, y, z] = rockProportions(rock)
      expect(Math.max(x, y, z)).toBe(1)
      expect(Math.min(x, y, z) > 0).toBe(true)
    }
  })

  it('la dalle d’ardoise est plate et le bloc erratique est trapu', () => {
    const slate = rockProportions(CAMELOT_ROCKS.find(rock => rock.id === 'ardoise')!)
    expect(slate[1] < 0.3 && slate[0] === 1).toBe(true)
    const boulder = rockProportions(CAMELOT_ROCKS.find(rock => rock.id === 'erratique')!)
    expect(boulder[1] > 0.5).toBe(true)
  })
})

describe('forme et couleur d’une roche', () => {
  it('les plans sont déterministes, plus nombreux avec les fractures', () => {
    expect(rockPlanes(3, 0.2).length < rockPlanes(3, 0.9).length).toBe(true)
    expect(JSON.stringify(rockPlanes(3, 0.5))).toBe(JSON.stringify(rockPlanes(3, 0.5)))
    expect(JSON.stringify(rockPlanes(3, 0.5))).not.toBe(JSON.stringify(rockPlanes(4, 0.5)))
  })

  it('le rayon reste fini et borné dans toutes les directions, et un galet est plus rond qu’un bloc fracturé', () => {
    const planes = rockPlanes(11, 0.8)
    const spread = (roundness: number) => { const radii = directions(300).map(([x, y, z]) => rockRadius(x, y, z, planes, roundness)); expect(radii.every(r => Number.isFinite(r) && r > 0.35 && r <= 1.06)).toBe(true); return Math.max(...radii) - Math.min(...radii) }
    expect(spread(0.95) < spread(0.1) + 0.05).toBe(true)
    expect(spread(0.95) < 0.6).toBe(true)
  })

  it('les gradins du litage ne s’appliquent qu’aux roches litées', () => {
    expect(strataTerrace(0.4, 0)).toBe(1)
    let low = 2, high = 0
    for (let y = 0; y < 1; y += 0.01) { const value = strataTerrace(y, 0.9); low = Math.min(low, value); high = Math.max(high, value) }
    expect(high - low > 0.02).toBe(true)
  })

  it('les couleurs restent dans [0, 1], le lichen verdit le dessus et pas le dessous', () => {
    const erratic = CAMELOT_ROCKS.find(rock => rock.id === 'erratique')!
    for (const rock of CAMELOT_ROCKS) for (const [x, y, z] of directions(60)) { const color = rockColor(rock, x, y, z, y, 5); expect(color.every(channel => channel >= -0.05 && channel <= 1.05)).toBe(true) }
    const greenness = (ny: number) => { let sum = 0; for (const [x, y, z] of directions(200)) { const c = rockColor(erratic, x, y, z, ny, 9); sum += c[1] - c[0] }; return sum }
    expect(greenness(0.95) > greenness(-0.9)).toBe(true)
    const smooth = noise3(0.3, 0.3, 0.3, 1)
    expect(smooth >= 0 && smooth <= 1).toBe(true)
  })
})
