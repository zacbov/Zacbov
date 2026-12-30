// Partie solo COMPLÈTE, par l'interface seule : on marche, on clique, on manipule, on lit les archives, on raisonne, on accuse.
// Aucun constat n'est forcé : si une étape est infranchissable en solo, cette épreuve échoue.
import { ouvrir, err } from './essai.mjs'
import { solveur } from './solveur.mjs'
const AFF = process.env.AFFAIRE || 'girard'
const { b, p } = await ouvrir('inspecteur.html', '&chauffe=0&q=basse&dyn=0&a=' + AFF, { w: +process.env.L || 640, h: +process.env.H || 400 })
await p.waitForFunction(() => window.__jeu && !document.getElementById('accueil').hidden, null, { timeout: 240000 })
await p.evaluate(() => { window.touchable = e => { if (!e) return false; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y); if (!h || !(e === h || e.contains(h))) { (window.__caches ||= []).push((e.textContent || '').slice(0, 40)); return false } return true } })
await p.evaluate(() => document.getElementById('seul').click())
await p.waitForFunction(() => __jeu.partie, null, { timeout: 180000 }); await p.waitForTimeout(600)
// le dossier d'ouverture : on le feuillette page à page, comme un joueur pressé
for (let i = 0; i < 12 && await p.evaluate(() => __jeu.mode === 'lecture'); i++) { await p.evaluate(() => { const b = document.querySelector('#lecture .btn'); if (touchable(b)) b.click() }); await p.waitForTimeout(260) }
await p.waitForFunction(() => __jeu.mode === 'jeu', null, { timeout: 60000 })

const LIEUX = await p.evaluate(() => __jeu.partie.affaire.pieces.map(x => x.id))
for (const id of LIEUX) {
  const t0 = Date.now(), j = await p.evaluate(`(${solveur})(${JSON.stringify(id)})`)
  console.log(j.includes('terminé') ? 'OK   ' : 'ÉCHEC', id, ((Date.now() - t0) / 1000).toFixed(0) + ' s', j.includes('terminé') ? '' : j)
  if (process.env.IMAGES) await p.screenshot({ path: `captures/partie-${id}.png` })
  await p.evaluate(() => { const l = document.getElementById('lecture'); if (!l.hidden) { const b = l.querySelector('button'); if (touchable(b)) b.click() } }); await p.waitForTimeout(300)
}
console.log('constats de la scène :', await p.evaluate(() => __jeu.partie.constats.length))
await p.evaluate(() => { const b = document.getElementById('b-carnet'); if (touchable(b)) b.click() }); await p.waitForTimeout(300)
const NA = await p.evaluate(() => __jeu.partie.affaire.documents.length)
for (let i = 0; i < NA; i++) {
  const n = await p.evaluate(async i => {
    const frame = () => new Promise(r => setTimeout(r, 60)); [...document.querySelectorAll('.onglet')].find(b => b.textContent === 'Archives').click(); await frame()
    const d = document.querySelectorAll('.dos')[i]; if (!d || !touchable(d)) return 'dossier absent ou caché'; const nom = d.textContent; d.click(); await frame()
    const w = document.querySelector('.dossier-ouvert img'); { const n = [...document.querySelectorAll('#carnet button')].find(b => b.textContent === 'Noter au carnet'); if (touchable(n)) n.click() }; await frame(); return nom + (w ? '' : ' (sans image)') }, i)
  console.log('archive :', n)
}
console.log('constats en tout :', await p.evaluate(() => __jeu.partie.constats.length + ' / ' + __jeu.partie.affaire.constats.length))
const titres = () => p.evaluate(() => [...document.querySelectorAll('#carnet .constat b')].map(e => e.textContent))
const presenter = async ids => {
  // on décoche tout, puis on coche les titres voulus
  await p.evaluate(() => { for (const e of document.querySelectorAll('#carnet .constat.pris')) e.click() })
  await p.waitForTimeout(120)
  for (const t of ids) {
    const ok = await p.evaluate(t => {
      const e = [...document.querySelectorAll('#carnet .constat')].find(x => x.querySelector('b').textContent === t)
      if (!e) return false; e.click(); return true
    }, t)
    if (!ok) return { etat: 'titre introuvable : ' + t }
    await p.waitForTimeout(80)
  }
  await p.evaluate(() => [...document.querySelectorAll('#carnet button')].find(b => b.textContent.startsWith('Présenter')).click())
  await p.waitForTimeout(350)
  return p.evaluate(() => {
    const v = document.querySelector('#carnet .verdict')
    return { etat: v ? v.className.replace('verdict ', '') : 'rien', texte: (v?.textContent || '').slice(0, 70) }
  })
}
const nom = id => p.evaluate(i => (__jeu.partie.affaire.constats.find(c => c.id === i) || __jeu.partie.affaire.deductions.find(d => d.id === i)).titre, id)

// 1. un piège
const piege = await p.evaluate(() => __jeu.partie.affaire.pieges[0].exige)
const rp = await presenter(await Promise.all(piege.map(nom)))
console.log('piège      →', rp.etat, '|', rp.texte)

// 2. les quatre déductions, puis la synthèse
const deds = await p.evaluate(() => __jeu.partie.affaire.deductions.map(d => ({ id: d.id, exige: d.exige, s: !!d.estSynthese })))
for (const d of deds) {
  const r = await presenter(await Promise.all(d.exige.map(nom)))
  console.log((d.s ? 'synthèse   →' : 'déduction  →'), d.id, r.etat, '|', (r.texte || JSON.stringify(r)).slice(0, 90))
}
console.log('déductions au carnet :', await p.evaluate(() => __jeu.partie.deductions.length))

// 3. le réquisitoire
await p.evaluate(() => [...document.querySelectorAll('.onglet')].find(b => b.textContent === 'Réquisitoire').click())
await p.waitForTimeout(350)
const ouvertQ = await p.evaluate(() => document.querySelectorAll('.question').length)
console.log('questions ouvertes :', ouvertQ)
// une mauvaise réponse d'abord
const faux = await p.evaluate(() => {
  const q = __jeu.partie.affaire.requisitoire[0], o = q.options.find(x => !x.juste)
  const nx = t => t.replace(/\u00a0/g, ' ')
    const e = [...document.querySelectorAll('.option')].find(b => nx(b.textContent) === nx(o.texte))
  if (!e) return 'option introuvable'; e.click(); return o.texte
})
await p.waitForTimeout(350)
console.log('réponse fausse :', faux, '→ erreurs =', await p.evaluate(() => __jeu.partie.erreurs))
// puis les bonnes
for (let i = 0; i < 8; i++) {
  const r = await p.evaluate(() => {
    const q = __jeu.partie.affaire.requisitoire.find(q => !__jeu.partie.reponses[q.id]); if (!q) return 'fini'
    const o = q.options.find(x => x.juste)
    const nx = t => t.replace(/\u00a0/g, ' ')
    const e = [...document.querySelectorAll('.option')].find(b => nx(b.textContent) === nx(o.texte))
    if (!e || !touchable(e)) return 'option introuvable ou cachée : ' + o.texte
    e.click(); return q.id
  })
  await p.waitForTimeout(400)
  console.log('  réponse juste :', r)
}
console.log('fin :', await p.evaluate(() => ({ fini: __jeu.partie.fini, gagne: __jeu.partie.gagne, erreurs: __jeu.partie.erreurs, mode: __jeu.mode })))
await p.waitForTimeout(600)
// 4. le verdict, quand l'affaire en demande un : aucune réponse n'est fausse, mais le bouton doit être atteignable
if (await p.evaluate(() => !!__jeu.partie.affaire.verdict)) {
  if (process.env.IMAGES) await p.screenshot({ path: 'captures/partie-verdict.png' })
  console.log('verdict :', await p.evaluate(() => {
    const b = [...document.querySelectorAll('#fin button')]
    if (!b.length) return 'aucun bouton de verdict'
    if (!touchable(b[0])) return 'bouton de verdict caché'
    const t = b[0].textContent; b[0].click(); return t
  }))
  await p.waitForTimeout(600)
  console.log('épilogue affiché :', await p.evaluate(() => /Rejouer/.test(document.getElementById('fin').textContent)))
}
await p.screenshot({ path: 'captures/partie-fin.png' })
console.log('boutons cachés :', await p.evaluate(() => window.__caches || []), '| erreurs', err(p))
if (!await p.evaluate(() => __jeu.partie.gagne)) process.exitCode = 1
await b.close()
