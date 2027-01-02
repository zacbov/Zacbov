// Épreuve de prise en main : chaque objet d'enquête doit se laisser manipuler en suivant le guide, du premier coup.
// On clique l'objet dans le décor, puis, à chaque étape, on fait UN SEUL geste : celui que le guide mime.
// On vérifie aussi que l'endroit à toucher est dans l'image, et que rien ne passe devant (bouton, consigne).
//   node tools/gestes.mjs            les cinq affaires, écran d'ordinateur
//   A=palmer L=390 H=760 node tools/gestes.mjs       une affaire, sur un téléphone ; IDS=… pour quelques objets ; PH=dossier pour les photos
import { ouvrir, err } from './essai.mjs'
const W = +(process.env.L || 960), H = +(process.env.H || 540), PH = process.env.PH, IDS = process.env.IDS?.split(',')
let rates = 0
for (const A of (process.env.A || 'girard,noziere,lafarge,crippen,palmer').split(',')) {
  const { b, p } = await ouvrir('inspecteur.html', `&q=basse&dyn=0&chauffe=0&a=${A}`, { w: W, h: H })
  await p.waitForFunction(() => window.__jeu && !document.getElementById('accueil').hidden, null, { timeout: 280000 })
  await p.evaluate(() => document.getElementById('seul').click()); await p.waitForFunction(() => __jeu.partie && __jeu.mode === 'lecture', null, { timeout: 180000 }); await p.evaluate(() => [...document.querySelectorAll('#lecture .btn')].at(-1).click())
  const L = (await p.evaluate(() => __jeu.partie.affaire.pieces.map(o => [o.id, o.examen, o.piece]))).sort((a, b) => (a[2] === 'arriere') - (b[2] === 'arriere')).filter(x => !IDS || IDS.includes(x[0]) || IDS.includes(x[1]))
  await p.evaluate(() => {
    const J = __jeu, c = document.querySelector('canvas#jeu'), im = () => new Promise(r => requestAnimationFrame(r)), att = ms => new Promise(r => setTimeout(r, ms))
    const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, bubbles: true, pointerId: 1, pointerType: 'mouse', buttons: t === 'pointerup' ? 0 : 1 }))
    const consigne = () => document.getElementById('consigne').textContent
    window.__ouvre = async (id, arriere) => { if (arriere) for (let i = 0; i < 1500 && J.passage < .98; i++) await im()
      const l = J.LIEUX.find(x => x.id === id); if (!l) return 'absent du décor'; for (let i = 0; i < 400 && J.passage > .02 && J.passage < .98; i++) await im()
      const dx = l.p.x - l.pied.x, dz = l.p.z - l.pied.z; J.vue(l.pied.x, l.pied.z, Math.atan2(-dx, -dz), Math.atan2(l.p.y - 1.64, Math.hypot(dx, dz))); await im(); await im()
      const v = l.p.clone().project(J.camera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; ev('pointerdown', x, y); await im(); ev('pointerup', x, y); for (let i = 0; i < 120 && J.mode === 'jeu'; i++) await im()
      return J.mode === 'examen' ? '' : 'ne s’ouvre pas (' + J.mode + ')'
    }
    window.__etape = async () => {
      const E = J.examen, e0 = E.etape, R = [], fini = () => E.etape !== e0 || J.mode !== 'examen' || J.revue, attendre = async ms => { const t = performance.now(); while (performance.now() - t < ms && !fini()) await im() }
      const nom = E.geste, dire = consigne().slice(0, 60); let essais = 0
      const boutons = () => [...document.querySelectorAll('#choix button')]
      for (; essais < 4 && !fini(); essais++) {
        if (E.attendu) { for (let k = 0; k < 80 && E.attendu; k++) { const s = E.attendu; ev('pointerdown', innerWidth / 2, innerHeight * .55); await att(s === '.' ? 20 : 420); ev('pointerup', innerWidth / 2, innerHeight * .55); await att(50) } await attendre(6000); break }
        if (E.prochain) { for (let k = 0; k < 12 && E.prochain; k++) { const v = E.prochain.getWorldPosition(new E.camera.position.constructor()).project(E.camera), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; if (x < 8 || y < 8 || x > innerWidth - 8 || y > innerHeight - 8) R.push('feuillet hors de l’image'); const d = document.elementFromPoint(x, y); if (d !== c) R.push('feuillet caché par ' + (d?.id || d?.tagName)); ev('pointerdown', x, y); await im(); ev('pointerup', x, y); await im() } await attendre(7000); break }
        const g = E.guide
        if (g?.touche) {
          const [x, y] = g.touche, n = E.reste; if (!(x > 8 && y > 8 && x < innerWidth - 8 && y < innerHeight - 8)) R.push(`cible hors de l’image (${x | 0}, ${y | 0})`)
          const d = document.elementFromPoint(x, y); if (d !== c) R.push('cible cachée par ' + (d?.id || d?.tagName))
          ev('pointermove', x, y); ev('pointerdown', x, y); await im(); ev('pointerup', x, y); await im(); await attendre(700); if (!fini() && E.reste === n) R.push('touché sans effet'); else if (!fini()) essais--
        } else if (g?.pts) {
          const P = g.pts; if (P.some(([x, y]) => !(x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight))) R.push('geste hors de l’image'); if (document.elementFromPoint(...P[0]) !== c) R.push('départ du geste caché par ' + document.elementFromPoint(...P[0])?.id)
          ev('pointermove', ...P[0]); ev('pointerdown', ...P[0]); await im()
          for (let i = 1; i < P.length; i++) { const n = P.length > 6 ? 5 : 24; for (let k = 1; k <= n; k++) { ev('pointermove', P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / n, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / n); await im() } }
          if (g.tenir) { const t = performance.now(); while (performance.now() - t < g.tenir * 6000 && E.guide) await im() }
          ev('pointerup', ...P.at(-1)); { const t = performance.now(); await attendre(nom === 'observer' ? 3200 : 1500); while (!E.guide && nom !== 'observer' && !fini() && performance.now() - t < 40000) await im() } if (nom === 'observer' && !fini()) essais -= .7
        } else if (boutons().length) {
          const bs = boutons(), obs = nom === 'observer'; for (const q of bs) { const r = q.getBoundingClientRect(), d = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); if (!q.contains(d)) R.push('bouton caché : ' + q.textContent.slice(0, 20)); if (r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) R.push('bouton hors de l’image : ' + q.textContent.slice(0, 20)) }
          if (obs) { const k = bs.findIndex(q => !/✓/.test(q.textContent)); if (k >= 0) { bs[k].click(); await im(); await im(); essais -= .7 } else await attendre(9000) }
          else { for (let k = 0; k < bs.length && boutons().length; k++) { boutons()[k]?.click(); await im() } await attendre(6000) }
        } else await attendre(3000)
      }
      if (nom && !fini()) R.push('BLOQUÉ'); return { nom, dire, essais: Math.max(1, Math.round(essais)), R: [...new Set(R)], fin: E.etape >= E.etapes || J.mode !== 'examen' || !!J.revue }
    }
  })
  for (const [id, ex, pi] of L) {
    const o = await p.evaluate(([id, a]) => __ouvre(id, a), [id, pi === 'arriere']); if (o) { console.log(`✗ ${A} / ${ex} : ${o}`); rates++; continue }
    const mal = [], suite = []
    for (let k = 0; k < 14; k++) { await p.waitForTimeout(500); if (PH) await p.screenshot({ path: `${PH}/g_${A}_${ex}_${k}_${W}.png` }); const r = await p.evaluate(() => __etape()); suite.push((r.nom || 'choisir') + (r.essais > 1 && r.nom !== 'toucher' ? '×' + r.essais : '')); if (r.R.length) mal.push(`« ${r.dire} » [${r.nom || 'choisir'}] ${r.R.join(' ; ')}`); if (r.fin || r.R.includes('BLOQUÉ')) break }
    await p.waitForFunction(() => __jeu.mode !== 'examen' || __jeu.revue, null, { timeout: 20000 }).catch(() => mal.push('la note n’arrive pas'))
    if (mal.length) rates++; console.log(`${mal.length ? '✗' : '✓'} ${A} / ${ex} : ${suite.join(' · ')}${mal.map(m => '\n     ' + m).join('')}`)
    await p.evaluate(() => { document.querySelector('#lecture:not([hidden]) .btn')?.click(); if (__jeu.mode === 'examen') document.getElementById('fermer').click() }); await p.waitForTimeout(400)
  }
  const e = err(p); if (e.length) { console.log('erreurs', e.slice(0, 4)); rates++ } await b.close()
}
console.log(rates ? `${rates} défaut(s)` : 'TOUT SE MANIPULE'); process.exitCode = rates ? 1 : 0
