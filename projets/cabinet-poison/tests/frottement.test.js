import test from 'node:test'
import assert from 'node:assert/strict'
import { creerFrottement, REGLAGES } from '../client/frottement.js'

/** Frotte en va-et-vient sur toute la surface ; renvoie les secondes de frottement nécessaires. */
function frotterTout(f, { ips = 60, passes = 9, points = 24, max = 40 } = {}) {
  const dt = 1 / ips; let s = 0
  for (let tour = 0; tour < max && !f.fini; tour++)
    for (let k = 0; k < passes && !f.fini; k++) {
      const v = (k + .5) / passes
      for (let i = 0; i <= points && !f.fini; i++) { f.toucher(i / points, v, dt); s += dt }
    }
  return s
}

test('frotter la surface entière la dégage', () => {
  const f = creerFrottement()
  const s = frotterTout(f)
  assert.ok(f.fini, 'la surface n’a jamais été dégagée')
  assert.ok(s < 7, `trop long : ${s.toFixed(1)} s de frottement`)
  assert.ok(s > .5, `trop facile : ${s.toFixed(1)} s suffisent`)
})

test('un seul point, même longtemps, ne suffit pas', () => {
  const f = creerFrottement()
  for (let i = 0; i < 900; i++) f.toucher(.5, .5, 1 / 60)
  assert.equal(f.fini, false)
  assert.ok(f.part < .2, 'un doigt immobile ne devrait dégager qu’un disque')
})

test('la part dégagée ne recule jamais', () => {
  const f = creerFrottement(); let p = 0
  for (let i = 0; i < 400 && !f.fini; i++) { f.toucher((i % 40) / 40, (i / 400), 1 / 60); assert.ok(f.part >= p); p = f.part }
})

test('un seuil plus bas se franchit plus vite', () => {
  const a = creerFrottement({ seuil: .3 }), b = creerFrottement({ seuil: .7 })
  assert.ok(frotterTout(a) < frotterTout(b))
})

test('les réglages restent jouables', () => {
  assert.ok(REGLAGES.rayon >= 3 && REGLAGES.rayon <= 9)
  assert.ok(REGLAGES.mordant > .15 && REGLAGES.mordant < .7)
  assert.ok(REGLAGES.seuil > .2 && REGLAGES.seuil < .8)
})
