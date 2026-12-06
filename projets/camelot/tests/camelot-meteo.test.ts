import { describe, expect, it } from 'vitest'
import { advanceSpin, birdPose, fireflyPose, swayAngle, treeSway, windStrength } from '../src/render/animation'
import { initialWeather, stepWeather, weatherOdds } from '../src/render/weather'
import { seededRandom } from '../src/render/shapes'

describe('météo aléatoire', () => {
  it('neige l’hiver seulement, jamais en même temps que la pluie, avec des transitions douces', () => {
    for (const season of [0, 1, 2]) expect(weatherOdds(season).neige).toBe(0)
    expect(weatherOdds(3).neige).toBeGreaterThan(0.3)
    const random = seededRandom(5)
    let state = initialWeather()
    const seen = new Set<string>()
    let previous = 0, biggestJump = 0
    for (let step = 0; step < 6000; step += 1) {
      state = stepWeather(state, 1, 3, random)
      seen.add(state.kind)
      expect(state.intensity >= 0 && state.intensity <= 1).toBe(true)
      biggestJump = Math.max(biggestJump, Math.abs(state.intensity - previous))
      previous = state.intensity
      if (state.kind === 'clair') expect(state.intensity).toBe(0)
    }
    expect(seen.has('neige') && seen.has('clair')).toBe(true)
    expect(biggestJump).toBeLessThan(0.2)
  })

  it('au printemps il pleut parfois et il ne neige jamais ; un temps forcé s’installe progressivement', () => {
    const random = seededRandom(9)
    let state = initialWeather()
    const seen = new Set<string>()
    for (let step = 0; step < 8000; step += 1) { state = stepWeather(state, 1, 0, random); seen.add(state.kind) }
    expect(seen.has('pluie')).toBe(true)
    expect(seen.has('neige')).toBe(false)
    let forced = initialWeather()
    for (let step = 0; step < 3; step += 1) forced = stepWeather(forced, 1, 0, seededRandom(1), 'pluie')
    expect(forced.kind).toBe('pluie')
    expect(forced.intensity).toBeGreaterThan(0)
    expect(forced.intensity).toBeLessThan(1)
    for (let step = 0; step < 10; step += 1) forced = stepWeather(forced, 1, 0, seededRandom(1), 'pluie')
    expect(forced.intensity).toBe(1)
  })
})

describe('animations d’ambiance', () => {
  it('le vent reste dans une plage douce et les moulins tournent sans saut', () => {
    for (let t = 0; t < 600; t += 0.5) expect(windStrength(t) > 0.35 && windStrength(t) < 1.45).toBe(true)
    let angle = 0
    for (let i = 0; i < 100; i += 1) {
      const next = advanceSpin(angle, 0.016, 0.9, windStrength(i * 0.016))
      expect(Math.abs(next - angle) < 0.05 || next < angle).toBe(true)
      angle = next
    }
    expect(angle).toBeGreaterThan(1)
  })

  it('arbres, fanions, oiseaux et lucioles bougent doucement', () => {
    const a = treeSway(10, 0, 0, 1), b = treeSway(10, 5, 3, 1)
    expect(Math.abs(a.z) < 0.04 && Math.abs(a.x) < 0.02).toBe(true)
    expect(a.z === b.z).toBe(false)
    expect(Math.abs(swayAngle({ amplitude: 0.5, speed: 1.6 }, 3, 0, 1.3)) <= 0.65).toBe(true)
    for (let index = 0; index < 7; index += 1) {
      const pose = birdPose(index, 40), later = birdPose(index, 40.1)
      const radius = Math.hypot(pose.x, pose.z)
      expect(radius > 7 && radius < 17).toBe(true)
      expect(pose.y > 4.5 && pose.y < 9).toBe(true)
      expect(Math.hypot(later.x - pose.x, later.z - pose.z)).toBeLessThan(0.5)
    }
    const fly = fireflyPose(3, 12, [4, -2])
    expect(Math.hypot(fly.x - 4, fly.z + 2) < 1.5 && fly.y > 0 && fly.glow >= 0 && fly.glow <= 1).toBe(true)
  })
})
