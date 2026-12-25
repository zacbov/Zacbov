/* Assemblage : esbuild empaquette les sources (three compris) et le résultat
   est injecté dans un seul HTML déployable tel quel. */

import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const dev = process.argv.includes('--dev');
/* PF_MODULES permet de pointer un node_modules situé ailleurs
   (utile en atelier ; en local, `npm i` dans le dossier suffit). */
const extraPaths = process.env.PF_MODULES ? [process.env.PF_MODULES] : [];
/* PF_ESBUILD : chemin direct vers esbuild quand il n'est pas installé ici. */
const esbuild = await import(process.env.PF_ESBUILD || 'esbuild');

async function bundle(entry) {
  const r = await esbuild.build({
    entryPoints: [resolve(root, entry)],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: !dev,
    sourcemap: false,
    legalComments: 'none',
    write: false,
    nodePaths: extraPaths,
    logLevel: 'warning'
  });
  return r.outputFiles[0].text;
}

async function page(entry, template, out) {
  const js = await bundle(entry);
  const html = readFileSync(resolve(root, template), 'utf8')
    .replace('/*BUNDLE*/', () => js.replace(/<\/script>/gi, '<\\/script>'));
  mkdirSync(dirname(resolve(root, out)), { recursive: true });
  writeFileSync(resolve(root, out), html);
  const kb = (statSync(resolve(root, out)).size / 1024).toFixed(0);
  console.log(out.padEnd(26) + kb.padStart(6) + ' Ko');
  return html;
}

await page('src/main.js', 'build/index.template.html', 'public/index.html');
await page('src/controller/main.js', 'build/controller.template.html', 'public/controller.html');
console.log('assemblage terminé' + (dev ? ' (dev, non minifié)' : ''));
