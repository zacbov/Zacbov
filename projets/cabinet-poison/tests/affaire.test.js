import test from 'node:test'
import assert from 'node:assert/strict'
import { creerPartie, relever, presenter, ouvertes, repondre, requisitoireOuvert, restantes, conseil, rang, DIFFICULTES, sourceDe } from '../client/affaire.js'
import { AFFAIRES, TOUTES } from '../client/affaires/index.js'

/* Les examens que la scène sait jouer. Une affaire qui en demande un autre n'est pas jouable. */
const EXAMENS = ['tiroir', 'poches', 'marmite', 'porte_derobee', 'etuve', 'champignons', 'reactifs', 'liasse', 'verres', 'robinet', 'cendres', 'coiffeuse', 'livret', 'pate', 'lait', 'malachite', 'testament', 'marsh', 'cave', 'commode', 'buvard', 'cicatrice', 'willcox', 'tsf', 'crise', 'valise', 'trajet', 'polices', 'bocal', 'cuivre']

/** Relève tout ce qui est relevable, dans l'ordre du dossier. */
const toutRelever = p => { for (const c of p.affaire.constats) relever(p, c.id) }

for (const a of TOUTES) {
  test(`${a.id} : chaque constat a une source dans la scène ou dans les archives`, () => {
    const donnes = new Set([...a.pieces, ...a.documents].flatMap(x => x.donne || []))
    for (const c of a.constats) assert.ok(donnes.has(c.id), `constat sans source : ${c.id}`)
    for (const x of [...a.pieces, ...a.documents]) for (const d of x.donne || [])
      assert.ok(a.constats.some(c => c.id === d), `${x.id} donne un constat inconnu : ${d}`)
  })

  test(`${a.id} : les deux côtés sont nécessaires`, () => {
    const p = creerPartie(a)
    toutRelever(p)
    for (const d of a.deductions.filter(x => !x.estSynthese)) {
      const s = new Set(d.exige.map(c => sourceDe(a, c)))
      assert.ok(s.size === 2, `la déduction ${d.id} se fait d’un seul côté (${[...s]})`)
    }
  })

  test(`${a.id} : toute déduction ne demande que des constats ou des déductions existants`, () => {
    for (const d of a.deductions) for (const e of [...d.exige, ...(d.apres || [])])
      assert.ok(a.constats.some(c => c.id === e) || a.deductions.some(x => x.id === e), `${d.id} exige ${e}`)
    for (const g of a.pieges || []) for (const e of g.exige)
      assert.ok(a.constats.some(c => c.id === e), `piège inconnu : ${e}`)
  })

  test(`${a.id} : aucun piège ne porte le même jeu qu’une déduction`, () => {
    const cle = l => [...l].sort().join('|')
    const vraies = new Set(a.deductions.map(d => cle(d.exige)))
    for (const g of a.pieges || []) assert.ok(!vraies.has(cle(g.exige)), `piège identique à une déduction : ${g.exige}`)
  })

  test(`${a.id} : l’affaire se résout entièrement`, () => {
    const p = creerPartie(a, 'difficile')
    toutRelever(p)
    let tour = 0
    while (ouvertes(p).length && tour++ < 20) {
      const d = ouvertes(p)[0]
      assert.equal(presenter(p, d.exige).etat, 'etablie', d.id)
    }
    assert.equal(p.deductions.length, a.deductions.length, 'toutes les déductions sont atteignables')
    assert.ok(requisitoireOuvert(p))
    for (const q of a.requisitoire) {
      const bonne = q.options.find(o => o.juste)
      assert.ok(bonne, `${q.id} n’a pas de bonne réponse`)
      assert.equal(q.options.filter(o => o.juste).length, 1, `${q.id} a plusieurs bonnes réponses`)
      assert.ok(repondre(p, q.id, bonne.id).juste, `${q.id} refusée alors que la déduction est établie`)
    }
    assert.ok(p.fini && p.gagne)
    assert.equal(p.erreurs, 0)
  })

  test(`${a.id} : on ne peut pas répondre juste sans avoir déduit`, () => {
    const p = creerPartie(a, 'facile')
    toutRelever(p)
    for (const q of a.requisitoire) {
      const bonne = q.options.find(o => o.juste)
      assert.equal(repondre(p, q.id, bonne.id).juste, false, `${q.id} acceptée sans déduction`)
    }
    assert.equal(Object.keys(p.reponses).length, 0)
  })

  test(`${a.id} : les pièges sont reconnus et ne comptent pas comme des erreurs`, () => {
    const p = creerPartie(a)
    toutRelever(p)
    for (const g of a.pieges || []) {
      const r = presenter(p, g.exige)
      assert.equal(r.etat, 'piege', `${g.exige} n’est pas reconnu comme piège`)
      assert.ok(r.texte.length > 40, 'un piège doit expliquer pourquoi il est faux')
    }
    assert.equal(p.erreurs, 0)
  })

  test(`${a.id} : textes présents et insécables bien placés`, () => {
    assert.ok(a.ouverture && a.epilogue && a.echec && a.titre && a.date)
    for (const c of a.constats) assert.ok(c.titre && c.texte && c.ou, `constat incomplet : ${c.id}`)
    for (const d of a.deductions) assert.ok(d.titre && d.texte && d.indice, `déduction incomplète : ${d.id}`)
    for (const q of a.requisitoire) { assert.ok(q.question); for (const o of q.options) assert.ok(o.texte && (o.juste ? o.suite : o.refus), `option incomplète : ${q.id}/${o.id}`) }
  })

  test(`${a.id} : le verdict, s’il existe, n’a ni bonne ni mauvaise réponse`, () => {
    const v = a.verdict
    if (!v) return
    assert.ok(v.question && v.options.length >= 2, 'un verdict a une question et au moins deux avis')
    const ids = new Set()
    for (const o of v.options) {
      assert.ok(o.id && o.texte && o.suite && o.suite.length > 40, `avis incomplet : ${o.id}`)
      assert.ok(!('juste' in o) && !('refus' in o) && !('exige' in o), `${o.id} : le verdict ne se corrige pas`)
      assert.ok(!ids.has(o.id), `avis en double : ${o.id}`); ids.add(o.id)
    }
  })
}

test('toute affaire jouable n’emploie que des examens existants', () => {
  for (const a of AFFAIRES) for (const p of a.pieces)
    assert.ok(EXAMENS.includes(p.examen), `${a.id} : examen inconnu « ${p.examen} » pour ${p.id}`)
})
test('chaque affaire en chantier dit lesquels lui manquent', () => {
  for (const a of TOUTES.filter(x => !AFFAIRES.includes(x))) {
    const manque = [...new Set(a.pieces.map(p => p.examen))].filter(e => !EXAMENS.includes(e))
    assert.ok(manque.length >= 0)
    if (manque.length) console.log(`  (${a.id} : examens à écrire — ${manque.join(', ')})`)
  }
})
test('un constat seul ne prouve rien', () => {
  const p = creerPartie(AFFAIRES[0]); relever(p, AFFAIRES[0].constats[0].id)
  assert.equal(presenter(p, [AFFAIRES[0].constats[0].id]).etat, 'rien')
})
test('on ne peut pas présenter un constat qu’on n’a pas relevé', () => {
  const a = AFFAIRES[0], p = creerPartie(a), d = a.deductions[0]
  assert.notEqual(presenter(p, d.exige).etat, 'etablie')
})
test('un sous-ensemble d’une déduction est signalé comme incomplet', () => {
  const a = AFFAIRES[0], p = creerPartie(a), d = a.deductions.find(x => !x.estSynthese && x.exige.length > 2)
  for (const c of d.exige) relever(p, c)
  assert.equal(presenter(p, d.exige.slice(0, 2)).etat, 'manque')
})
test('la synthèse se refuse tant que ses étapes manquent', () => {
  const a = AFFAIRES[0], s = a.deductions.find(x => x.estSynthese)
  if (!s) return
  const p = creerPartie(a); toutRelever(p)
  assert.notEqual(presenter(p, s.exige).etat, 'etablie')
  for (const d of a.deductions.filter(x => !x.estSynthese)) presenter(p, d.exige)
  assert.equal(presenter(p, s.exige).etat, 'etablie')
})
test('trop d’erreurs ferme l’affaire', () => {
  const a = AFFAIRES[0], p = creerPartie(a, 'difficile'); toutRelever(p)
  const q = a.requisitoire[0], faux = q.options.find(o => !o.juste)
  assert.equal(repondre(p, q.id, faux.id).fini, true)
  assert.equal(p.gagne, false)
})
test('une difficulté inconnue retombe sur normal', () => assert.equal(creerPartie(AFFAIRES[0], 'xx').difficulte, 'normal'))
test('le conseil nomme d’abord un endroit à fouiller, puis un rapprochement', () => {
  const a = AFFAIRES[0], p = creerPartie(a)
  assert.ok(conseil(p).length > 10)
  toutRelever(p)
  assert.ok(conseil(p).length > 10)
  assert.equal(p.aides, 2)
})
test('le rang baisse avec les erreurs et les aides', () => {
  const base = rang({ secondes: 900, erreurs: 0, aides: 0 }).points
  assert.ok(base > rang({ secondes: 900, erreurs: 1, aides: 0 }).points)
  assert.ok(base > rang({ secondes: 900, erreurs: 0, aides: 1 }).points)
  assert.equal(base, 100)
})
test('chaque difficulté a un nom et un texte', () => {
  for (const d of Object.values(DIFFICULTES)) assert.ok(d.nom && d.texte && typeof d.essais === 'number')
})
