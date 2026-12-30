// Accueil : la barre de chargement avance, le décor change avec l'affaire, le QR code se lit et relie vraiment un téléphone.
// À lancer avec « npx wrangler dev --local --port 8787 ». QRLIRE=script qui décode une image (facultatif).
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
const req = createRequire(import.meta.url)
let pw; try { pw = req('playwright') } catch { pw = createRequire('/opt/npm-tools/node_modules/')('playwright') }
const B = process.env.BASE || 'http://127.0.0.1:8787', R = encodeURIComponent(B.replace(/^http/, 'ws')), dossier = process.env.IMAGES || 'captures'
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] }), er = []
let echecs = 0; const dit = (ok, ...x) => { if (!ok) echecs++; console.log(ok ? 'OK   ' : 'ÉCHEC', ...x) }
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => er.push(e.message.slice(0, 200)))
await p.addInitScript(() => { window.__barre = []; addEventListener('DOMContentLoaded', () => { const i = document.querySelector('#fondu .barre i'), s = document.querySelector('.charge span'); new MutationObserver(() => __barre.push([+(i.style.transform.match(/[\d.]+/)?.[0] ?? 0), s.textContent])).observe(document.getElementById('fondu'), { subtree: true, attributes: true }) }) })
await p.goto(`${B}/inspecteur.html?test=1&q=basse&dyn=0&relais=${R}`); await p.waitForTimeout(1500); await p.screenshot({ path: `${dossier}/accueil-chargement.png`, timeout: 200000 })
await p.waitForFunction(() => window.__jeu && !document.getElementById('accueil').hidden, null, { timeout: 400000 })
const bar = await p.evaluate(() => __barre); dit(bar.length > 8 && bar.every((x, i) => !i || x[0] >= bar[i - 1][0]) && bar.at(-1)[0] === 1, 'la barre avance sans reculer :', bar.length, 'pas,', [...new Set(bar.map(x => x[1]))].join(' › '))
await p.waitForTimeout(1500); await p.screenshot({ path: `${dossier}/accueil-girard.png` })
await p.evaluate(() => document.querySelectorAll('#affaires button')[1].click())
await p.waitForFunction(() => __jeu.sceneEnCours === 'noziere' && !__jeu.chargement && !document.body.classList.contains('decor-change'), null, { timeout: 400000 }); await p.waitForTimeout(1500)
dit(true, 'le décor suit l’affaire choisie'); await p.screenshot({ path: `${dossier}/accueil-noziere.png` })
// deux clics coup sur coup : on doit retomber sur le dernier choix, décor visible
await p.evaluate(() => { const a = document.querySelectorAll('#affaires button'); a[0].click(); a[1].click() }); await p.waitForTimeout(1500)
dit(await p.evaluate(() => __jeu.sceneEnCours === 'noziere' && !document.body.classList.contains('decor-change')), 'deux clics rapides : le dernier choix reste')
await p.click('#b-qr'); await p.waitForTimeout(2500); await p.screenshot({ path: `${dossier}/accueil-qr.png` })
let lien = await p.evaluate(() => document.querySelector('#qr .dessin').dataset.adresse); const code = await p.evaluate(() => document.getElementById('code').value)
if (process.env.QRLIRE) { const lu = execFileSync('python3', [process.env.QRLIRE, `${dossier}/accueil-qr.png`]).toString().trim(); dit(lu === lien, 'le QR code relu dans l’image donne', lu); }
console.log('      adresse :', lien)
const t = await b.newPage({ viewport: { width: 390, height: 760 } }); t.on('pageerror', e => er.push('téléphone ' + e.message.slice(0, 200)))
if (!lien.startsWith(B)) lien = B + '/' + new URL(lien).pathname.slice(1) + new URL(lien).search
await t.goto(lien + '&test=1'); await t.waitForFunction(() => /inspecteur est là/.test(document.getElementById('liaison').textContent), null, { timeout: 30000 })
dit((await t.textContent('#code-salle')).trim() === code, 'le téléphone ouvre la même salle :', code)
dit(/archiviste est là/i.test(await p.textContent('#qr .etat')), 'l’inspecteur voit arriver l’archiviste'); await t.screenshot({ path: `${dossier}/accueil-telephone.png` })
await t.evaluate(() => { document.querySelector('[data-id=noziere]').click(); document.querySelectorAll('#diff button')[1].click() })
await p.waitForFunction(() => __jeu.partie?.affaire.id === 'noziere' && __jeu.mode === 'lecture', null, { timeout: 120000 }); dit(true, 'la partie à deux s’ouvre sur les deux écrans')
console.log('erreurs', er); if (er.length || echecs) process.exitCode = 1; await b.close()
