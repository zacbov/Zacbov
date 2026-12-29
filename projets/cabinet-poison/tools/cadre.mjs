// Le jeu dans un cadre qui refuse la manette (Permissions-Policy: gamepad=()), comme chez certains hébergeurs :
// navigator.getGamepads() y lève une SecurityError. On vérifie que l'erreur existe bien, puis que le jeu y survit.
import http from 'node:http'
import fs from 'node:fs'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
let pw; try { pw = require('playwright') } catch { pw = createRequire('/opt/npm-tools/node_modules/')('playwright') }
const cible = process.argv[2] || 'public/inspecteur.html'
const s = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.setHeader('Permissions-Policy', 'gamepad=()'); r.end(q.url.startsWith('/jeu') ? fs.readFileSync(cible) : '<!doctype html><iframe id=f src="/jeu?test=1&q=basse&dyn=0" allow="gamepad \'none\'" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>') }).listen(8791)
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'] }), p = await b.newPage({ viewport: { width: 480, height: 300 } }), er = []
p.on('pageerror', e => er.push(String(e.message).slice(0, 160)))
await p.goto('http://localhost:8791/'); await p.waitForTimeout(1500); const f = p.frames().find(x => x.url().includes('/jeu'))
console.log('manette refusée ici :', await f.evaluate(() => { try { navigator.getGamepads(); return 'non' } catch (e) { return e.name } }))
await f.waitForFunction(() => !document.getElementById('accueil').hidden, null, { timeout: 150000 }).catch(() => {})
await f.evaluate(() => document.getElementById('seul').click()); await p.waitForTimeout(8000)
console.log(cible, await f.evaluate(() => ({ mode: window.__jeu?.mode, images: window.__jeu?.renderer.info.render.frame, masque: !document.getElementById('fondu').classList.contains('parti'), message: document.getElementById('fondu').textContent.slice(0, 70) })), 'erreurs :', er.length, [...new Set(er)].slice(0, 2))
await b.close(); s.close()
