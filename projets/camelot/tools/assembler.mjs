// Assemble tout le jeu en UN SEUL fichier HTML (dist/camelot.html), déployable tel quel (Cloudflare Pages).
// Usage : npm install && npm run build   (esbuild et Three.js viennent de npm)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import { assembleHtml, inlineFonts } from './assembler-html.mjs'

const root = 'jeu'
// CAMELOT_SANS_ARBRES=1 npm run build : fichier plus léger (le générateur d'arbres ProcThreeTree pèse environ 0,6 Mo minifié), arbres simples conservés.
const sansArbres = { name: 'sans-arbres-procéduraux', setup(b) { if (!process.env.CAMELOT_SANS_ARBRES) return; b.onLoad({ filter: /procthreetree[\\/]forest[\\/]model\.js$/ }, () => ({ contents: "export const createForestModel = () => { throw new Error('Arbres procéduraux désactivés à la compilation') }", loader: 'js' })) } }
const result = await build({ plugins: [sansArbres], entryPoints: ['src/main-citybuilder.ts'], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' } })
const js = result.outputFiles[0].text
const temp = path.join(os.tmpdir(), 'camelot-bundle.js')
fs.writeFileSync(temp, js)
execFileSync(process.execPath, ['--check', temp]) // erreur de syntaxe : le script s'arrête ici
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'assets/data', name), 'utf8'))
// Modèles GLB importés (facultatifs) : `jeu/assets/models/manifest.json` et les fichiers qu'il cite, intégrés en base64 au fichier unique.
let models
const manifestPath = path.join(root, 'assets/models/manifest.json')
if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  const files = {}
  for (const item of manifest.models ?? []) {
    const file = path.join(root, 'assets/models', path.basename(String(item.file)))
    if (fs.existsSync(file)) files[path.basename(file)] = fs.readFileSync(file).toString('base64')
  }
  models = { models: manifest.models ?? [], files }
}
const html = assembleHtml({
  css: inlineFonts(fs.readFileSync('src/styles/camelot.css', 'utf8'), root),
  js,
  data: { evenements: read('evenements.json'), batiments: read('batiments.json'), lois: read('lois.json'), ...(models ? { models } : {}) },
  favicon: fs.readFileSync(path.join(root, 'favicon.svg'), 'utf8'),
})
if (/(src|href)=["']https?:/i.test(html)) throw new Error('Le fichier final référence une ressource externe.')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/camelot.html', html)
console.log(`dist/camelot.html : ${(html.length / 1024).toFixed(0)} Ko (script ${(js.length / 1024).toFixed(0)} Ko)`)
