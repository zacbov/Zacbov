import { ouvrir, err } from './essai.mjs'
const { b, p } = await ouvrir('inspecteur.html', '&q=basse', { w: 700, h: 500 })
await p.waitForFunction(() => window.__jeu, null, { timeout: 180000 })
console.log('chevauchements :', await p.evaluate(() => __jeu.chevauchements()))
console.log('erreurs', err(p)); await b.close()
