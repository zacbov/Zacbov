// Assemble les pages autonomes de public/ : npm run build. Chaque page contient tout (three.js, Fabrique, polices).
// Deux pages : l'inspecteur (la scène) et les archives (les dossiers). Elles doivent être déployées ensemble.
import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { voix, bruits } from './catalogue.mjs'
import { AFFAIRES } from '../client/affaires/index.js'
// ---- les enregistrements : tout fichier déposé dans enregistrements/ est copié dans public/sons/ et relié à sa réplique ou à son geste
const audio = d => (fs.existsSync(d) ? fs.readdirSync(d) : []).filter(f => /\.(mp3|m4a|ogg|wav)$/i.test(f)).sort(), nu = f => f.replace(/\.\w+$/, '')
fs.rmSync('public/sons', { recursive: true, force: true }); const VOIX = {}, BRUITS = {}, perdus = [], cat = new Map(voix().map(v => [v.fichier, v]))
const poser = (d, f) => { fs.mkdirSync('public/sons', { recursive: true }); fs.copyFileSync(`enregistrements/${d}/${f}`, `public/sons/${f}`); return './sons/' + encodeURIComponent(f) }
for (const f of audio('enregistrements/voix')) { const v = cat.get(nu(f)); v ? VOIX[v.cle] = poser('voix', f) : perdus.push(f) }
for (const f of audio('enregistrements/bruitages')) (BRUITS[nu(f).replace(/_\d+$/, '')] ||= []).push(poser('bruitages', f))   // pas_bois_1, pas_bois_2… : une version au hasard
const connus = new Set(bruits().map(b => b.nom)), inconnus = Object.keys(BRUITS).filter(n => !connus.has(n)); if (inconnus.length) console.warn('Bruitages au nom inconnu :', inconnus.join(', '))
if (perdus.length) console.warn('Voix sans réplique (nom inconnu) :', perdus.join(', '))
console.log(`enregistrements : ${Object.keys(VOIX).length} voix sur ${cat.size}, ${Object.keys(BRUITS).length} bruitages`)
const sonsVirtuels = { name: 'sons', setup(b) { b.onResolve({ filter: /^virtuel:sons$/ }, a => ({ path: a.path, namespace: 'sons' })); b.onLoad({ filter: /.*/, namespace: 'sons' }, () => ({ contents: `export const VOIX = ${JSON.stringify(VOIX)}, BRUITS = ${JSON.stringify(BRUITS)}` })) } }
// la version, écrite au bas de l'accueil : on sait d'un coup d'œil si la page en ligne est la bonne
const VERSION = `Version du ${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date())} · ${AFFAIRES.length} affaires : ${AFFAIRES.map(a => a.sous_titre.split(' ').at(-1)).join(', ')}`
const police = (nom, paquet, style = 'normal') => `@font-face{font-family:"${nom}";font-style:${style};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${paquet}/files/${paquet}-latin-400-${style}.woff2`).toString('base64')}) format("woff2")}`
const base = [police('IM Fell English', 'im-fell-english'), police('IM Fell English SC', 'im-fell-english-sc'), police('Courier Prime', 'courier-prime')], mains = [police('Homemade Apple', 'homemade-apple'), police('Pinyon Script', 'pinyon-script'), police('Reenie Beanie', 'reenie-beanie')]
const css = fs.readFileSync('client/style.css', 'utf8')
for (const [src, js, sortie, polices] of [['inspecteur.html', 'inspecteur.js', 'inspecteur.html', [...base, ...mains]], ['archiviste.html', 'archiviste.js', 'archives.html', [...base, ...mains]], ['accueil.html', null, 'accueil.html', base]]) {
  let h = fs.readFileSync(`client/${src}`, 'utf8')
  if (!h.includes('/*STYLE*/')) throw new Error(`${src} : repère STYLE manquant`)
  h = h.replace('/*STYLE*/', () => polices.join('\n') + '\n' + css).replace('{{VERSION}}', () => VERSION)
  if (js) {
    const r = await build({ entryPoints: [`client/${js}`], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, logLevel: 'error', charset: 'utf8', plugins: [sonsVirtuels], loader: { '.bin': 'binary', '.mp3': 'binary', '.webp': 'dataurl' } }), code = r.outputFiles[0].text.replaceAll('</script', '<\\/script')
    if (!h.includes('/*SCRIPT*/')) throw new Error(`${src} : repère SCRIPT manquant`)
    const tmp = path.join(os.tmpdir(), 'poisons-verif.mjs'); fs.writeFileSync(tmp, code); execFileSync(process.execPath, ['--check', tmp]); h = h.replace('/*SCRIPT*/', () => code)
  }
  fs.writeFileSync(`public/${sortie}`, h); console.log(`public/${sortie} : ${Math.round(h.length / 1024)} Ko`)
}
