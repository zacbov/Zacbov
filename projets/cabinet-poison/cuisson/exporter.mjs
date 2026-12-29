// 1re étape de « npm run cuire » : l'appartement sort du jeu vers cuisson/scene.json et cuisson/scene.bin.
import { build } from 'esbuild'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
let pw; try { pw = require('playwright') } catch { pw = createRequire('/opt/npm-tools/node_modules/')('playwright') }
const SCENE = process.env.SCENE || process.argv[2] || 'girard'
const dossier = SCENE === 'girard' ? 'client/cuit' : `client/cuit/${SCENE}`
fs.mkdirSync(dossier, { recursive: true })
for (const f of ['murs.webp', 'meubles.bin']) if (!fs.existsSync(`${dossier}/${f}`)) fs.writeFileSync(`${dossier}/${f}`, '')
await build({ entryPoints: ['cuisson/exporter.js'], bundle: true, format: 'iife', outfile: 'cuisson/tmp/x.js', logLevel: 'error', loader: { '.bin': 'binary', '.webp': 'dataurl' } })
fs.writeFileSync('cuisson/tmp/x.html', '<!doctype html><meta charset="utf-8"><script src="x.js"></script>')
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), p = await b.newPage()
p.on('pageerror', e => { console.error(e.stack); process.exitCode = 1 })
await p.goto('file://' + process.cwd() + '/cuisson/tmp/x.html?scene=' + SCENE); await p.waitForFunction(() => window.__export, null, { timeout: 60000 })
const j = await p.evaluate(() => window.__export.j); fs.writeFileSync('cuisson/tmp/scene.json', j); fs.writeFileSync('cuisson/tmp/scene.bin', Buffer.from(await p.evaluate(() => window.__export.b64()), 'base64')); await b.close()
const J = JSON.parse(j); console.log(`scène « ${SCENE} » :`,`${J.coque.length} murs, ${J.objets.length} maillages, ${J.objets.reduce((s, o) => s + o.n, 0)} sommets`)
