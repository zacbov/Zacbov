import { describe, expect, it } from 'vitest'
import { battleOver, fighterPose, planBattle } from '../src/game/camelot-battle'

const fixed = () => 0.5

describe('assaut sur les remparts', () => {
  it('le nombre de combattants suit les chevaliers, la garnison et la force de l’assaut, en restant borné', () => {
    const small = planBattle({ seated: 0, garrison: 0, strength: 5, repelled: true, angle: 0 }, fixed)
    expect(small.fighters.filter(f => f.side === 'defender')).toHaveLength(2)
    expect(small.fighters.filter(f => f.side === 'attacker')).toHaveLength(3)
    const big = planBattle({ seated: 6, garrison: 10, strength: 500, repelled: false, angle: 0 }, fixed)
    expect(big.fighters.filter(f => f.side === 'defender')).toHaveLength(9)
    expect(big.fighters.filter(f => f.side === 'attacker')).toHaveLength(9)
  })

  it('assaut repoussé : les pillards arrivent en courant, se battent, puis tombent ; les défenseurs tiennent le mur', () => {
    const spec = planBattle({ seated: 3, garrison: 2, strength: 32, repelled: true, angle: 1 }, fixed)
    const attacker = spec.fighters.find(f => f.side === 'attacker')!, defender = spec.fighters.find(f => f.side === 'defender')!
    expect(fighterPose(spec, attacker, 0).move).toBe('course')
    expect(fighterPose(spec, attacker, 0).radius).toBeGreaterThan(1.5)
    expect(fighterPose(spec, attacker, spec.duration * 0.5).move).toBe('attaque')
    expect(fighterPose(spec, attacker, spec.duration).down).toBe(true)
    expect(fighterPose(spec, defender, spec.duration).down).toBe(false)
    expect(fighterPose(spec, defender, spec.duration).radius).toBe(0.9)
  })

  it('assaut qui perce : les défenseurs reculent dans la cité, certains tombent, aucun pillard ne tombe', () => {
    const spec = planBattle({ seated: 3, garrison: 2, strength: 60, repelled: false, angle: 2 }, fixed)
    const defenders = spec.fighters.filter(f => f.side === 'defender'), attackers = spec.fighters.filter(f => f.side === 'attacker')
    expect(defenders.some(f => fighterPose(spec, f, spec.duration).down)).toBe(true)
    expect(defenders.filter(f => !fighterPose(spec, f, spec.duration).down).every(f => fighterPose(spec, f, spec.duration).radius < 0.9)).toBe(true)
    expect(attackers.every(f => !fighterPose(spec, f, spec.duration).down)).toBe(true)
    expect(attackers.every(f => fighterPose(spec, f, spec.duration).radius < 1.12)).toBe(true)
  })

  it('les poses restent continues (pas de saut de plus de 0,25 en rayon entre deux images) et la scène se termine', () => {
    for (const repelled of [true, false]) {
      const spec = planBattle({ seated: 4, garrison: 3, strength: 44, repelled, angle: 0 }, fixed)
      for (const fighter of spec.fighters) {
        let previous = fighterPose(spec, fighter, 0).radius
        for (let t = 0.05; t <= spec.duration; t += 0.05) {
          const pose = fighterPose(spec, fighter, t)
          expect(Math.abs(pose.radius - previous)).toBeLessThan(0.25)
          previous = pose.radius
        }
      }
      expect(battleOver(spec, spec.duration - 0.01)).toBe(false)
      expect(battleOver(spec, spec.duration)).toBe(true)
    }
  })
})

import { arrowsInFlight } from '../src/game/camelot-battle'

describe('volées de flèches', () => {
  it('partent des défenseurs debout pendant la mêlée seulement, en cloche, vers l’assaillant', () => {
    const spec = planBattle({ seated: 3, garrison: 2, strength: 40, repelled: true, angle: 0 }, fixed)
    expect(arrowsInFlight(spec, 0).length).toBe(0)
    expect(arrowsInFlight(spec, spec.duration * 0.9).length).toBe(0)
    let seen = 0
    for (let t = spec.duration * 0.08; t <= spec.duration * 0.7; t += 0.1) {
      for (const arrow of arrowsInFlight(spec, t)) {
        seen += 1
        expect(arrow.radius > 0.89 && arrow.radius < 1.95).toBe(true)
        expect(arrow.lift >= 0 && arrow.lift <= 1).toBe(true)
      }
    }
    expect(seen).toBeGreaterThan(20)
  })

  it('un défenseur tombé ne tire plus', () => {
    const spec = planBattle({ seated: 3, garrison: 2, strength: 80, repelled: false, angle: 0 }, fixed)
    const late = arrowsInFlight(spec, spec.duration * 0.69)
    const standing = spec.fighters.filter(f => f.side === 'defender' && !fighterPose(spec, f, spec.duration * 0.69).down).length
    expect(late.length <= standing).toBe(true)
  })
})
