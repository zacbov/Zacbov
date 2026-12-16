import { describe, expect, it } from 'vitest'
import { PROC_TREE_COUNT, PROC_TREE_DETAIL, TREE_SPECIES, instanceScale, planProcTrees } from '../src/game/camelot-proctrees'
import { scatterSpots } from '../src/game/camelot-models'

describe('arbres procéduraux', () => {
  it('huit espèces de la Bretagne, aux tailles et poids bornés, et un budget de triangles modeste', () => {
    expect(TREE_SPECIES.length).toBe(8)
    expect(new Set(TREE_SPECIES.map(spec => spec.species)).size).toBe(8)
    for (const spec of TREE_SPECIES) { expect(spec.height >= 3 && spec.height <= 30).toBe(true); expect(spec.target > 1 && spec.target < 3.5).toBe(true); expect(spec.weight >= 1).toBe(true) }
    expect(PROC_TREE_COUNT <= 200 && PROC_TREE_DETAIL <= 0.06).toBe(true)
  })

  it('le plan répartit les arbres selon les poids, de façon déterministe, avec des teintes proches du blanc', () => {
    const spots = scatterSpots('tree', 20, { x: 30, z: 28 }, 5, 300)
    const plan = planProcTrees(spots, 5)
    expect(plan.length).toBe(spots.length)
    expect(JSON.stringify(planProcTrees(spots, 5))).toBe(JSON.stringify(plan))
    const counts = TREE_SPECIES.map((_, i) => plan.filter(item => item.model === i).length)
    expect(counts.every(count => count > 0)).toBe(true)
    expect(counts[0] > counts[7]).toBe(true)
    for (const item of plan) { expect(item.tint.every(channel => channel > 0.75 && channel < 1.2)).toBe(true); expect(item.variation >= 0.8 && item.variation <= 1.3).toBe(true) }
  })

  it('l’échelle ramène chaque modèle à la hauteur d’affichage voulue', () => {
    expect(Math.abs(instanceScale(TREE_SPECIES[0], 15, 1) * 15 - TREE_SPECIES[0].target) < 1e-9).toBe(true)
    expect(instanceScale(TREE_SPECIES[0], 15, 1.2) > instanceScale(TREE_SPECIES[0], 15, 1)).toBe(true)
    expect(instanceScale(TREE_SPECIES[0], 0, 1.1)).toBe(1.1)
  })
})
