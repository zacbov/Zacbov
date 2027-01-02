// Assemble le jeu dans public/ : index.html (page et réglages), des fichiers .js (ressources et code), le dossier sons/. node outils/assembler.mjs
import { build } from 'esbuild'; import fs from 'fs'; import { gzipSync } from 'zlib';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: !process.argv.includes('--clair'), format: 'iife', write: false, target: 'es2022', legalComments: 'none' });
// chaque ressource va dans un fichier selon son rôle
const LOTS = [['lumiere', /^(carte_|lsol_|gi\.bin|nav\.bin|cuisson|ciel\.webp)/], ['soldats', /^(modeles\.|anims\.|lod\.|mod_(us|de|mains|panzer)|drap)/], ['armes', /^mod_/], ['bruitages', /\.mp3$/], ['decor', /./]], lots = Object.fromEntries(LOTS.map(l => [l[0], {}]));
for (const f of fs.readdirSync('res')) { let k = f, v; if (/\.bin$/.test(f) && f !== 'anims.bin') { k = f + '.gz'; v = gzipSync(fs.readFileSync('res/' + f), { level: 9 }).toString('base64'); } else if (/\.(webp|mp3|bin)$/.test(f)) v = fs.readFileSync('res/' + f).toString('base64'); else if (/^(cuisson|anims|modeles|lod)\.json$/.test(f)) v = fs.readFileSync('res/' + f, 'utf8'); else continue; lots[LOTS.find(l => l[1].test(f))[0]][k] = v; }
fs.rmSync('public', { recursive: true, force: true }); fs.mkdirSync('public', { recursive: true }); const F = [], MAX = 4.5e6;
for (const n in lots) { const T = [{}]; let t = 0; for (const k in lots[n]) { const l = lots[n][k].length; if (t && t + l > MAX) { T.push({}); t = 0; } T[T.length - 1][k] = lots[n][k]; t += l; } T.forEach((o, i) => { const f = n + (T.length > 1 ? '-' + (i + 1) : '') + '.js', s = 'Object.assign(window.RES,' + JSON.stringify(o) + ');'; fs.writeFileSync('public/' + f, s); F.push([f, s.length]); }); }
fs.copyFileSync('src/mixage.js', 'public/mixage.js'); F.push(['mixage.js', fs.statSync('src/mixage.js').size]);   // lisible et modifiable
fs.writeFileSync('public/jeu.js', r.outputFiles[0].text); F.push(['jeu.js', r.outputFiles[0].text.length]);
let h = fs.readFileSync('src/page.html', 'utf8').replace('/*STYLE*/', () => fs.readFileSync('src/style.css', 'utf8')).replace('/*FICHIERS*/', () => F.map(f => `['${f[0]}', ${f[1]}]`).join(', ')); fs.writeFileSync('public/index.html', h);
if (fs.existsSync('sons')) fs.cpSync('sons', 'public/sons', { recursive: true });
// variante pour la page en ligne : sans l'enveloppe html/head/body, et sans dossier sons/ tant qu'il ne contient que des fichiers muets
const vrais = fs.existsSync('sons') && fs.readdirSync('sons').some(f => f.endsWith('.mp3') && fs.statSync('sons/' + f).size > 1200); fs.mkdirSync('public-page', { recursive: true });
fs.writeFileSync('public-page/artefact.html', h.replace(/<!doctype html>\s*<html[^>]*><head>/i, '').replace(/<meta charset[^>]*>/, '').replace(/<meta name="viewport"[^>]*>/, '').replace('</head><body>', '').replace(/<\/body><\/html>\s*$/, '').replace(/sons: true,/, `sons: ${vrais},`));
for (const f of F) console.log(f[0], (f[1] / 1e6).toFixed(2), 'Mo'); console.log('index.html', (h.length / 1e3).toFixed(0), 'Ko');
