import { ouvrir, err } from './essai.mjs'
const AFF = process.env.AFFAIRE || 'girard'
const { b, p } = await ouvrir('inspecteur.html', '&q=basse&a=' + AFF, { w: 700, h: 500 })
await p.waitForFunction(() => window.__jeu, null, { timeout: 180000 })
await p.evaluate(() => document.getElementById('seul').click())
await p.waitForFunction(() => __jeu.partie, null, { timeout: 180000 })
console.log(AFF, '— chevauchements :', await p.evaluate(() => __jeu.chevauchements()))
console.log('erreurs', err(p)); await b.close()
