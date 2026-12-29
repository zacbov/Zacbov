import { build } from 'esbuild'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const pw = createRequire('/opt/npm-tools/node_modules/')('playwright')
await build({ entryPoints: ['tools/studio.js'], bundle: true, format: 'iife', outfile: 'cuisson/tmp/s.js', logLevel: 'error', loader: { '.bin': 'binary', '.webp': 'dataurl' } }); fs.writeFileSync('cuisson/tmp/s.html', '<!doctype html><meta charset="utf-8"><body><script src="s.js"></script>')
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), p = await b.newPage({ viewport: { width: 640, height: 480 } }); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 900)))
await p.goto('file://' + process.cwd() + '/cuisson/tmp/s.html'); fs.mkdirSync('captures/studio', { recursive: true })
for (const n of process.argv[2].split(',')) { const [q, t] = n.split('@'); console.log(n, await p.evaluate(([q, t]) => montrer(q, t), [q, t ? +t : 3]), 'triangles'); await p.screenshot({ path: `captures/studio/${n}.png` }) }
await b.close()
