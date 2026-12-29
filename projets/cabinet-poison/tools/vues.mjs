// Captures de l'appartement sous plusieurs angles, sans jouer : node tools/vues.mjs [dossier] [qualité] [noms]
import fs from 'node:fs'
import { ouvrir, err } from './essai.mjs'
const VUES = { // x, z, lacet, tangage, passage ouvert
  entree: [-2.0, 2.3, .28, -.08], cheminee: [-2.2, -.4, 1.25, -.08], bureau: [-2.3, -.9, .12, -.25], fenetre: [-1.1, .1, 1.62, -.05], porte: [-3.2, -.9, 3.6, -.05], redingote: [-.9, 1.35, 3.0, -.28], feu: [-3.1, -1.5, 1.57, -.62], bougie: [-3.75, -1.0, 1.3, -.42], marmite: [-1.05, -1.65, 0, -.72],
  arriere: [2.6, -1.9, 2.5, -.12, 1], fond: [.45, -1.7, -2.3, -.1, 1], livres: [-1.1, -1.15, -1.57, -.05], atre: [-3.3, -1.5, 1.57, -.55], verrerie: [2.42, .78, -1.57, -.95, 1], fauteuil: [-3.4, -.3, 3.9, -.2], paillasse: [2.25, .85, -1.57, -.42, 1], etuve: [1.9, -1.5, -1.57, -.35, 1], etagere: [1.15, -.9, 0, -.1, 1],
}
const [d = 'captures/bake', q = 'haute', noms = ''] = process.argv.slice(2); fs.mkdirSync(d, { recursive: true })
const { b, p } = await ouvrir('inspecteur.html', `&q=${q}&dyn=0`, { w: 1100, h: 620 }); const t0 = Date.now()
await p.waitForFunction(() => window.__jeu && !document.getElementById('accueil').hidden, null, { timeout: 240000 })
console.log('prêt en', ((Date.now() - t0) / 1000).toFixed(1), 's', await p.evaluate(() => ({ ...__jeu.app.cuite, salles: 0, maj: 0 })))
await p.evaluate(() => { document.getElementById('seul').click(); document.getElementById('hud').style.opacity = 0; document.getElementById('fondu').remove() })
for (const [n, [x, z, l, t, ouvert]] of Object.entries(VUES)) { if (noms && !noms.split(',').includes(n)) continue
  await p.evaluate(([x, z, l, t, o]) => { __jeu.vue(x, z, l, t); __jeu.app.ouvrirPassage(o || 0) }, [x, z, l, t, ouvert]); const f = await p.evaluate(() => __jeu.renderer.info.render.frame)
  await p.waitForFunction(f => __jeu.renderer.info.render.frame > f + 24, f, { timeout: 90000 }).catch(() => {}); await p.screenshot({ path: `${d}/${n}.png` }) }
console.log('erreurs', err(p)); await b.close()
