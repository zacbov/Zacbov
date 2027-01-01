// Assemble tout dans public/index.html (fichier unique)
import { build } from 'esbuild'; import fs from 'fs'; import { gzipSync } from 'zlib';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.argv.includes('--clair'), format: 'iife', write: false, target: 'es2022', legalComments: 'none', banner: { js: '' } });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'); const res = {}; for (const f of fs.readdirSync('res')) { if (/\.bin$/.test(f) && f !== 'anims.bin') res[f + '.gz'] = gzipSync(fs.readFileSync('res/' + f), { level: 9 }).toString('base64'); else if (/\.(webp|mp3|bin)$/.test(f)) res[f] = fs.readFileSync('res/' + f).toString('base64'); else if (/^(cuisson|anims|modeles)\.json$/.test(f)) res[f] = fs.readFileSync('res/' + f, 'utf8'); }
let h = fs.readFileSync('src/page.html', 'utf8'); const css = fs.existsSync('src/style.css') ? fs.readFileSync('src/style.css', 'utf8') : ''; h = h.replace('/*STYLE*/', () => css).replace('/*RES*/', () => 'window.RES=' + JSON.stringify(res)).replace('/*JS*/', () => js); fs.mkdirSync('public', { recursive: true }); fs.writeFileSync('public/index.html', h); console.log('public/index.html', (h.length / 1e6).toFixed(2), 'Mo, code', (js.length / 1e3).toFixed(0), 'Ko');

// variante pour la page publiée : même contenu, sans l'enveloppe html/head/body
fs.writeFileSync('public/artefact.html', h.replace(/<!doctype html>\s*<html[^>]*><head>/i, '').replace(/<meta charset[^>]*>/, '').replace(/<meta name="viewport"[^>]*>/, '').replace('</head><body>', '').replace(/<\/body><\/html>\s*$/, ''));
