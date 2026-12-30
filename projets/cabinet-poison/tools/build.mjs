// Assemble les pages autonomes de public/ : npm run build. Chaque page contient tout (three.js, Fabrique, polices).
// Deux pages : l'inspecteur (la scène) et les archives (les dossiers). Elles doivent être déployées ensemble.
import { build } from 'esbuild'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const police = (nom, paquet, style = 'normal') => `@font-face{font-family:"${nom}";font-style:${style};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${paquet}/files/${paquet}-latin-400-${style}.woff2`).toString('base64')}) format("woff2")}`
const base = [police('IM Fell English', 'im-fell-english'), police('IM Fell English SC', 'im-fell-english-sc'), police('Courier Prime', 'courier-prime')], mains = [police('Homemade Apple', 'homemade-apple'), police('Pinyon Script', 'pinyon-script'), police('Reenie Beanie', 'reenie-beanie')]
const css = fs.readFileSync('client/style.css', 'utf8')
for (const [src, js, sortie, polices] of [['inspecteur.html', 'inspecteur.js', 'inspecteur.html', [...base, ...mains]], ['archiviste.html', 'archiviste.js', 'archives.html', [...base, ...mains]], ['accueil.html', null, 'accueil.html', base]]) {
  let h = fs.readFileSync(`client/${src}`, 'utf8')
  if (!h.includes('/*STYLE*/')) throw new Error(`${src} : repère STYLE manquant`)
  h = h.replace('/*STYLE*/', () => polices.join('\n') + '\n' + css)
  if (js) {
    const r = await build({ entryPoints: [`client/${js}`], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, logLevel: 'error', charset: 'utf8', loader: { '.bin': 'binary', '.mp3': 'binary', '.webp': 'dataurl' } }), code = r.outputFiles[0].text.replaceAll('</script', '<\\/script')
    if (!h.includes('/*SCRIPT*/')) throw new Error(`${src} : repère SCRIPT manquant`)
    const tmp = path.join(os.tmpdir(), 'poisons-verif.mjs'); fs.writeFileSync(tmp, code); execFileSync(process.execPath, ['--check', tmp]); h = h.replace('/*SCRIPT*/', () => code)
  }
  fs.writeFileSync(`public/${sortie}`, h); console.log(`public/${sortie} : ${Math.round(h.length / 1024)} Ko`)
}
