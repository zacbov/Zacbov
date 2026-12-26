// Contrôle du projet : syntaxe de chaque fichier, puis ouverture réelle dans Chromium.
// Le code écrit par l'IA n'est jamais exécuté hors du navigateur, et ne voit aucun secret.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { lister } from './fichiers.mjs';

const ENV_PROPRE = { PATH: process.env.PATH, HOME: process.env.HOME, PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH };
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', webmanifest: 'application/manifest+json' };

function syntaxe(racine) {
  const err = [];
  for (const f of lister(racine)) {
    const abs = path.join(racine, f);
    if (/\.(json|webmanifest)$/.test(f)) { try { JSON.parse(fs.readFileSync(abs, 'utf8')); } catch (e) { err.push(`${f} : JSON invalide (${e.message})`); } }
    if (/\.m?js$/.test(f)) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'syn-')); let dernier = '';
      const ok = ['mjs', 'cjs'].some((ext) => {   // module ou script classique : l'un des deux suffit
        const t = path.join(dir, 'x.' + ext); fs.copyFileSync(abs, t);
        const r = spawnSync(process.execPath, ['--check', t], { env: ENV_PROPRE, encoding: 'utf8' });
        if (r.status) dernier = r.stderr.split('\n').filter((l) => /Error|^\S+:\d+/.test(l)).join(' ').replaceAll(t, f); return !r.status;
      });
      fs.rmSync(dir, { recursive: true, force: true });
      if (!ok) err.push(`${f} : ${dernier.slice(0, 300)}`);
    }
    if (/\.py$/.test(f)) {
      const r = spawnSync('python3', ['-I', '-c', 'import ast,sys;ast.parse(open(sys.argv[1],encoding="utf8").read())', abs], { env: ENV_PROPRE, encoding: 'utf8' });
      if (r.status) err.push(`${f} : ${r.stderr.trim().split('\n').slice(-1)[0]}`);
    }
  }
  return err;
}
export async function tester(racine, capture) {
  const erreurs = syntaxe(racine);
  if (!fs.existsSync(path.join(racine, 'index.html'))) return erreurs;
  const { chromium } = await import('playwright');
  const nav = await chromium.launch({ env: ENV_PROPRE, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const base = path.resolve(racine);
  const srv = http.createServer((q, r) => {
    let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch (e) { p = '/'; }
    if (p.endsWith('/')) p += 'index.html';
    const abs = path.resolve(base, '.' + p);
    if (!abs.startsWith(base + path.sep) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': (TYPES[abs.split('.').pop()] || 'application/octet-stream') + '; charset=utf-8' }); fs.createReadStream(abs).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  try {
    const page = await nav.newPage({ viewport: { width: 412, height: 860 } });
    page.on('pageerror', (e) => erreurs.push('[erreur JS] ' + String(e.stack || e).split('\n').slice(0, 2).join(' ')));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreurs.push('[console] ' + m.text()); });
    page.on('response', (r) => { if (r.status() >= 400 && !/favicon/.test(r.url())) erreurs.push(`[ressource ${r.status()}] ${r.url()}`); });
    page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) erreurs.push(`[ressource injoignable] ${r.url()}`); });
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load', timeout: 30000 }).catch((e) => erreurs.push('[chargement] ' + e.message.split('\n')[0]));
    await page.waitForTimeout(2500);
    const vide = await page.evaluate(() => !document.body || (!document.body.innerText.trim() && !document.querySelector('canvas,svg,img,video,input,button'))).catch(() => false);
    if (vide) erreurs.push('[rendu] la page est entièrement vide');
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 4).catch(() => false)) erreurs.push('[mobile] la page déborde en largeur sur un téléphone (412 px)');
    if (capture) await page.screenshot({ path: capture, type: 'jpeg', quality: 70 }).catch(() => {});
  } finally { await nav.close(); srv.close(); }
  return [...new Set(erreurs)].map((e) => e.replace(/http:\/\/127\.0\.0\.1:\d+/g, '').slice(0, 400)).slice(0, 10);
}
