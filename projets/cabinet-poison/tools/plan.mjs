import { ouvrir, err } from './essai.mjs'
const AFF = process.env.AFFAIRE || 'girard'
const { b, p } = await ouvrir('inspecteur.html', '&chauffe=0&q=basse&a=' + AFF, { w: 700, h: 500 })
await p.waitForFunction(() => window.__jeu, null, { timeout: 180000 })
await p.evaluate(() => document.getElementById('seul').click())
await p.waitForFunction(() => __jeu.partie, null, { timeout: 180000 })
console.log(AFF, '— chevauchements :', await p.evaluate(() => __jeu.chevauchements()))
const c = await p.evaluate(() => __jeu.circulation()), d = await p.evaluate(() => __jeu.debords())
console.log('circulation :', JSON.stringify(c)); console.log('meubles qui dépassent d’un mur :', JSON.stringify(d))
if (!c.depart || c.inaccessibles.length || d.length) process.exitCode = 1
console.log('erreurs', err(p)); await b.close()
