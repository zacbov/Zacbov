import { describe, expect, it } from 'vitest'
import { RELIEF_MAX, fbm, reliefHeight, reliefTint } from '../src/render/relief'

describe('relief de la campagne', () => {
  it('le plateau de la cité reste parfaitement plat', () => {
    for (let angle = 0; angle < 6.3; angle += 0.3) for (const r of [0, 5, 12, 20]) expect(reliefHeight(Math.cos(angle) * r, Math.sin(angle) * r, 20, 3)).toBe(0)
  })

  it('les collines restent bornées, déterministes, et montent progressivement', () => {
    let highest = 0
    for (let x = -60; x <= 60; x += 1.5) for (let z = -60; z <= 60; z += 1.5) {
      const h = reliefHeight(x, z, 20, 7)
      expect(h >= 0).toBe(true)
      expect(h <= RELIEF_MAX).toBe(true)
      expect(reliefHeight(x, z, 20, 7)).toBe(h)
      highest = Math.max(highest, h)
    }
    expect(highest).toBeGreaterThan(0.5)
    let previous = reliefHeight(20, 0, 20, 7)
    for (let r = 20.1; r < 40; r += 0.1) { const h = reliefHeight(r, 0, 20, 7); expect(Math.abs(h - previous)).toBeLessThan(0.25); previous = h }
  })

  it('le bruit reste entre 0 et 1 et les teintes autour de 1', () => {
    for (let i = 0; i < 400; i += 1) {
      const value = fbm(i * 0.37, i * 0.91, 2)
      expect(value >= 0).toBe(true)
      expect(value <= 1).toBe(true)
      for (const channel of reliefTint(i % 3, i * 0.5, i * 0.2, 2)) { expect(channel).toBeGreaterThan(0.75); expect(channel).toBeLessThan(1.25) }
    }
  })
})

import { sceneryTrees } from '../src/render/relief'

describe('arbres de la campagne', () => {
  it('restent hors de la cité, dans le sol, groupés en bosquets et déterministes', () => {
    const half = { x: 30, z: 28 }
    const trees = sceneryTrees(20, half, 5, 300)
    expect(trees.length).toBeGreaterThan(60)
    expect(trees.every(t => Math.hypot(t.x, t.z) >= 22.5)).toBe(true)
    expect(trees.every(t => Math.abs(t.x) < half.x && Math.abs(t.z) < half.z)).toBe(true)
    expect(trees.every(t => t.y >= 0 && t.scale >= 0.8 && t.scale <= 1.7)).toBe(true)
    expect(JSON.stringify(sceneryTrees(20, half, 5, 300))).toBe(JSON.stringify(trees))
    expect(JSON.stringify(sceneryTrees(20, half, 6, 300))).not.toBe(JSON.stringify(trees))
  })
})
