// Assemble src/ en un seul fichier autonome : dist/goetie.html. Usage : npm install && npm run build
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const L = f => fs.readFileSync(f, 'utf8'), pol = (n, p, s = 'normal') => `@font-face{font-family:"${n}";font-style:${s};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-400-${s}.woff2`).toString('base64')}) format("woff2")}`
const css = [pol('Almendra', 'almendra'), pol('Almendra', 'almendra', 'italic'), pol('Almendra SC', 'almendra-sc'), pol('Cutive Mono', 'cutive-mono'), L('src/style.css')].join('\n')
const erreurs = '(function(){const put=m=>{const d=document.getElementById("dbg");if(d)d.textContent=(d.textContent+"\\n"+m).split("\\n").slice(-4).join("\\n")};addEventListener("error",e=>put("Erreur : "+e.message+" (ligne "+(e.lineno||"?")+")"))})();'
// Ordre : données, moteur d'origine, puis couches ajoutées par-dessus (chacune enveloppe des fonctions de la précédente).
const jeu = [erreurs, 'const DEM=' + JSON.stringify(JSON.parse(L('src/demons.json'))) + ';', 'const SDF=' + L('src/sceaux.json') + ';', ...['jeu', 'image', 'decor', 'partie', 'interface'].map(f => L(`src/${f}.js`))].join('\n').replaceAll('</script', '<\\/script')
const tmp = path.join(os.tmpdir(), 'goetie-verif.js'); fs.writeFileSync(tmp, jeu); execFileSync(process.execPath, ['--check', tmp], { stdio: 'inherit' })
let h = L('src/page.html'); for (const [k, v] of [['STYLE', css], ['TROIS', L('node_modules/three/build/three.min.js')], ['JEU', jeu]]) { if (!h.includes(`/*${k}*/`)) throw new Error('repère manquant : ' + k); h = h.replace(`/*${k}*/`, () => v) }
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/goetie.html', h); console.log(`dist/goetie.html : ${Math.round(h.length / 1024)} Ko`)
