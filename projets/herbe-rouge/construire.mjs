/* node construire.mjs → dist/herbe-rouge.html : un seul fichier, sans dépendance à charger */
import { build } from 'esbuild'; import fs from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.argv.includes('--clair'), format: 'iife', target: 'es2022', write: false, legalComments: 'none', charset: 'utf8' });
let js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'); if (!js) throw new Error('paquet vide');
const page = fs.readFileSync('src/ui/page.html', 'utf8'), css = fs.readFileSync('src/ui/style.css', 'utf8'); for (const b of ['/*STYLE*/', '/*CODE*/']) if (page.split(b).length !== 2) throw new Error('balise ' + b);
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/herbe-rouge.html', page.replace('/*STYLE*/', () => css).replace('/*CODE*/', () => '/* L’Herbe rouge. Contient three.js r188, licence MIT, © 2010-2026 three.js authors. */\n' + js)); console.log('dist/herbe-rouge.html', (fs.statSync('dist/herbe-rouge.html').size / 1024).toFixed(0) + ' Ko');
