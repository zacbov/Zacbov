import { describe, expect, it } from 'vitest'
import { DEFAULT_HEIGHT, assignVariants, base64ToBytes, parseManifest, scatterSpots } from '../src/game/camelot-models'

describe('modèles importés', () => {
  it('le manifeste n’accepte que des fichiers .glb simples de type connu, aux valeurs bornées', () => {
    const entries = parseManifest({ models: [
      { file: 'chene.glb', kind: 'tree', name: 'Chêne', height: 2.4, weight: 3 },
      { file: '../secret.glb', kind: 'tree' },
      { file: 'pierre.png', kind: 'rock' },
      { file: 'buisson.glb', kind: 'shrub', height: 900, weight: 0 },
      { file: 'x.glb', kind: 'dragon' },
      null,
      { file: 'rocher.glb', kind: 'rock' },
    ] })
    expect(entries.map(entry => entry.file)).toEqual(['chene.glb', 'buisson.glb', 'rocher.glb'])
    expect(entries[0]).toMatchObject({ name: 'Chêne', height: 2.4, weight: 3 })
    expect(entries[1].height).toBe(6)
    expect(entries[1].weight).toBe(1)
    expect(entries[2].height).toBe(DEFAULT_HEIGHT.rock)
    expect(parseManifest(null)).toEqual([])
    expect(parseManifest({ models: 'non' })).toEqual([])
  })

  it('les variantes sont réparties selon leurs poids, de façon déterministe', () => {
    const entries = parseManifest({ models: [{ file: 'a.glb', kind: 'tree', weight: 8 }, { file: 'b.glb', kind: 'tree', weight: 2 }] })
    const picks = assignVariants(entries, 1000, 4)
    const a = picks.filter(index => index === 0).length
    expect(a > 700 && a < 900).toBe(true)
    expect(assignVariants(entries, 50, 4)).toEqual(assignVariants(entries, 50, 4))
    expect(assignVariants([], 10, 1)).toEqual([])
  })

  it('les placements restent hors de la cité, dans le sol, et diffèrent selon le type', () => {
    const half = { x: 30, z: 28 }
    for (const kind of ['tree', 'shrub', 'rock', 'flower'] as const) {
      const spots = scatterSpots(kind, 20, half, 5, 80)
      expect(spots.length > 10).toBe(true)
      expect(spots.every(spot => Math.hypot(spot.x, spot.z) >= 22.2 && Math.abs(spot.x) < half.x && Math.abs(spot.z) < half.z && spot.y >= 0)).toBe(true)
      expect(JSON.stringify(scatterSpots(kind, 20, half, 5, 80))).toBe(JSON.stringify(spots))
    }
    expect(JSON.stringify(scatterSpots('tree', 20, half, 5, 40))).not.toBe(JSON.stringify(scatterSpots('rock', 20, half, 5, 40)))
  })

  it('le base64 se décode en octets', () => {
    expect(Array.from(base64ToBytes('AAEC/w=='))).toEqual([0, 1, 2, 255])
  })
})
