// Captures des examens à leur moment le plus parlant : node tools/gros-plans.mjs [noms]
import { ouvrir, err } from './essai.mjs'
const ESP = process.env.ESP || 3
const { b, p } = await ouvrir('inspecteur.html', '&q=basse&dyn=0', { w: 800, h: 500 }), noms = (process.argv[2] || 'marmite,champignons,verres').split(',')
await p.waitForFunction(() => window.__jeu && !document.getElementById('accueil').hidden, null, { timeout: 240000 })
await p.evaluate(() => { document.getElementById('seul').click(); document.querySelector('#lecture .btn.creux')?.click(); document.getElementById('soustitre').style.display = 'none' })
for (const n of noms) {
  await p.evaluate(`window.ESP = ${ESP}`); await p.evaluate(async n => {
    const J = __jeu, f = () => new Promise(r => requestAnimationFrame(r)); J.examen.ouvrir(n, () => {}); document.getElementById('hud').hidden = true
    for (let i = 0; i < 12; i++) await f()
    const c = document.querySelector('canvas#jeu'), ev = (x, y) => ({ clientX: x, clientY: y })
    J.examen.bas(ev(innerWidth / 2 + 80, innerHeight / 2))
    if (n === 'champignons') { document.querySelectorAll('#choix button')[ESP].click(); for (let i = 0; i < 9; i++) { J.examen.bouge(ev(innerWidth / 2 + 80, innerHeight / 2 - i * 14)); await f() } }
    else if (n !== 'porte_derobee' && n !== 'poches') for (let i = 0; i < 26; i++) { J.examen.bouge(ev(innerWidth / 2 + Math.cos(i * .5) * 80, innerHeight / 2 + Math.sin(i * .5) * 50)); await f() }
  }, n)
  await p.screenshot({ path: `captures/plan-${n}.png` }); await p.evaluate(() => __jeu.examen.fermer())
}
console.log('erreurs', err(p)); await b.close()
