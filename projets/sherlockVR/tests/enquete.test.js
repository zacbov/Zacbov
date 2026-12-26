import test from 'node:test'
import assert from 'node:assert/strict'
import { creerAffaire, compatibles, DIFFICULTES, INDICES, TRAITS, SUSPECTS, rang } from '../client/enquete.js'

for (const d of Object.keys(DIFFICULTES)) test(`${d} : quatre indices désignent toujours un seul coupable`, () => {
  for (let g = 0; g < 5000; g++) {
    const a = creerAffaire(g, d)
    assert.equal(a.suspects.length, DIFFICULTES[d].suspects)
    assert.deepEqual(compatibles(a, [1, 2, 3, 4]).map(s => s.nom), [a.coupable])
  }
})
test('un seul indice ne suffit jamais au niveau normal et difficile', () => {
  for (const d of ['normal', 'difficile']) for (let g = 0; g < 2000; g++) for (const i of INDICES)
    assert.ok(compatibles(creerAffaire(g, d), [i.n]).length > 1, `${d} ${g} ${i.id}`)
})
test('en difficile, chacun des quatre indices est nécessaire', () => {
  for (let g = 0; g < 2000; g++) for (const i of INDICES)
    assert.ok(compatibles(creerAffaire(g, 'difficile'), [1, 2, 3, 4].filter(n => n !== i.n)).length > 1)
})
test('les deux appareils obtiennent la même affaire', () => assert.deepEqual(creerAffaire(4242, 'normal'), creerAffaire(4242, 'normal')))
test('la place du coupable dans la liste ne le trahit pas', () => {
  const c = [0, 0, 0, 0]
  for (let g = 0; g < 8000; g++) { const a = creerAffaire(g, 'normal'); c[a.suspects.findIndex(s => s.nom === a.coupable)]++ }
  c.forEach(n => assert.ok(n > 1700 && n < 2300, String(c)))
})
test('chaque valeur a une preuve et un dossier, chaque suspect un mobile', () => {
  for (const t of Object.values(TRAITS)) for (const v of Object.values(t.valeurs)) assert.ok(v.court && v.preuve && v.dossier)
  for (const s of SUSPECTS) assert.ok(s.mobile && s.role)
})
test('une difficulté inconnue retombe sur normal', () => assert.equal(creerAffaire(1, 'xx').difficulte, 'normal'))
test('le rang baisse avec les erreurs', () => assert.ok(rang({ secondes: 200, erreurs: 0, aides: 0 }).points > rang({ secondes: 200, erreurs: 1, aides: 0 }).points))
