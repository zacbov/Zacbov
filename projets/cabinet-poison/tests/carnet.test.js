// Le carnet allégé, la page de rôle, et la liste des enregistrements.
import test from 'node:test'
import assert from 'node:assert/strict'
import { TOUTES } from '../client/affaires/index.js'
import { creerPartie, relever, presenter, aRapprocher, aServi, dossierOuverture } from '../client/affaire.js'
import { ETAPES, QUOI } from '../client/bruitages.js'
import { voix } from '../tools/catalogue.mjs'

for (const a of TOUTES) test(`${a.id} : un constat quitte le carnet quand il a fini de servir, jamais avant`, () => {
  const p = creerPartie(a); for (const c of a.constats) relever(p, c.id)
  assert.equal(aRapprocher(p).length, a.constats.length)
  for (const d of [...a.deductions].sort((x, y) => !!x.estSynthese - !!y.estSynthese)) {
    // tout ce dont une déduction à venir a besoin est encore là
    for (const e of d.exige) assert.ok(aRapprocher(p).includes(e) || p.deductions.includes(e), `${e} manque pour ${d.id}`)
    assert.equal(presenter(p, d.exige).etat, 'etablie')
    for (const c of a.constats) assert.equal(aServi(p, c.id), a.deductions.filter(x => x.exige.includes(c.id)).every(x => p.deductions.includes(x.id)), c.id)
  }
  assert.equal(aRapprocher(p).length, 0); assert.equal(p.deductions.length, a.deductions.length)
})
test('Girard : le traité sert deux fois, il reste après sa première déduction', () => {
  const p = creerPartie(TOUTES[0]); for (const c of TOUTES[0].constats) relever(p, c.id)
  presenter(p, ['etuve', 'traite', 'rapport']); assert.ok(aRapprocher(p).includes('traite')); assert.ok(!aRapprocher(p).includes('etuve'))
  presenter(p, ['cultures', 'traite']); assert.ok(!aRapprocher(p).includes('traite'))
})
test('chaque affaire dit d’abord qui l’on est, seul comme à deux', () => {
  for (const a of TOUTES) { for (const k of ['autorite', 'fonction', 'qui', 'pourquoi', 'archiviste']) assert.ok(a.role?.[k], a.id + ' ' + k); for (const s of [true, false]) assert.equal(dossierOuverture(a, s)[0].page, 'ordre') }
})
test('chaque bruit demandé par un examen est décrit, et chaque voix a un nom unique', () => {
  const N = new Set(Object.values(QUOI).flatMap(f => Object.keys(f))); for (const [e, l] of Object.entries(ETAPES)) for (const n of l) assert.ok(!n || N.has(n), `${e} : ${n}`)
  const V = voix(); assert.equal(new Set(V.map(v => v.fichier)).size, V.length); assert.ok(V.every(v => v.texte.trim().length > 3))
})
