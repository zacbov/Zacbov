import { describe, expect, it } from 'vitest'
import { MAX_STEP, SCENE_STEPS, SKIP_GENERATION_STEP, SceneGovernor, readSavedStep, writeSavedStep } from '../src/game/camelot-governor'

/** Fait tourner le régulateur sur `seconds` secondes d'images de `ms` millisecondes et rend la liste des changements. */
const run = (governor: SceneGovernor, from: number, seconds: number, ms: number) => {
  const changes: Array<{ at: number; step: number; reason?: string }> = []
  let now = from
  while (now < from + seconds) { const result = governor.push(ms, now); if (result.changed) changes.push({ at: now, step: result.step, reason: result.reason }); now += Math.max(ms, 1) / 1000 }
  return { changes, end: now }
}

describe('régulateur de fluidité', () => {
  it('les niveaux vont du complet au simple, de plus en plus légers', () => {
    expect(SCENE_STEPS[0]).toMatchObject({ trees: 1, treeShadows: true, rocks: 1 })
    expect(SCENE_STEPS[MAX_STEP].trees).toBe(0)
    for (let i = 1; i < SCENE_STEPS.length; i += 1) { expect(SCENE_STEPS[i].trees < SCENE_STEPS[i - 1].trees).toBe(true); expect(SCENE_STEPS[i].rocks <= SCENE_STEPS[i - 1].rocks).toBe(true) }
    expect(SKIP_GENERATION_STEP >= 3 && SKIP_GENERATION_STEP <= MAX_STEP).toBe(true)
  })

  it('sur une machine fluide, rien ne change', () => {
    const governor = new SceneGovernor(0, 0)
    expect(run(governor, 0, 60, 12).changes).toEqual([])
    expect(governor.step).toBe(0)
  })

  it('un gel (images de plus d’un quart de seconde) coupe les arbres détaillés en trois images', () => {
    const governor = new SceneGovernor(0, 0)
    run(governor, 0, 3, 16)
    const { changes } = run(governor, 3, 2, 600)
    expect(changes[0]).toMatchObject({ step: MAX_STEP, reason: 'panne' })
    expect(changes[0].at - 3 < 2).toBe(true)
  })

  it('une machine lente (25 i/s) s’allège progressivement, sans jamais dépasser le niveau maximal', () => {
    const governor = new SceneGovernor(0, 0)
    const { changes } = run(governor, 0, 40, 50)
    expect(changes.length >= 2).toBe(true)
    expect(changes.every((change, i) => i === 0 || change.step > changes[i - 1].step)).toBe(true)
    expect(governor.step <= MAX_STEP).toBe(true)
    expect(changes.every(change => change.reason === 'lent' || change.reason === 'panne')).toBe(true)
  })

  it('ne réagit pas pendant l’échauffement, et un réglage manuel le fige', () => {
    const governor = new SceneGovernor(0, 10, 2.5)
    expect(run(governor, 10, 2, 600).changes).toEqual([])
    governor.locked = true
    expect(run(governor, 13, 5, 600).changes).toEqual([])
    expect(governor.step).toBe(0)
  })

  it('rétablit un niveau après 15 s de marge, puis s’interdit de remonter plus haut si cela échoue', () => {
    const governor = new SceneGovernor(2, 0)
    const up = run(governor, 3, 25, 8)
    expect(up.changes.length >= 1 && up.changes[0].reason === 'marge' && up.changes[0].step === 1).toBe(true)
    const slow = run(governor, up.end, 6, 60)
    expect(slow.changes.length >= 1).toBe(true)
    const after = governor.step
    const calm = run(governor, slow.end, 200, 8)
    expect(governor.step >= after - 0).toBe(true)
    expect(calm.changes.every(change => change.step <= after)).toBe(true)
  })

  it('le dernier niveau est mémorisé et relu, avec des valeurs invalides ignorées', () => {
    const memory = new Map<string, string>()
    const store = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value) } }
    expect(readSavedStep(store)).toBe(0)
    writeSavedStep(store, 3)
    expect(readSavedStep(store)).toBe(3)
    memory.set('camelot.quality.v1', '{"step":99}')
    expect(readSavedStep(store)).toBe(MAX_STEP)
    memory.set('camelot.quality.v1', 'pas du json')
    expect(readSavedStep(store)).toBe(0)
    expect(readSavedStep(null)).toBe(0)
  })
})
