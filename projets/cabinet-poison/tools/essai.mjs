// Essai automatique : charge une page, exécute un script, rapporte les erreurs et prend une capture.
import { createRequire } from 'module'
const require = createRequire(import.meta.url)
let pw; try { pw = require('playwright') } catch { pw = createRequire('/opt/npm-tools/node_modules/')('playwright') }

export async function ouvrir(fichier, q = '', { w = 1280, h = 720 } = {}) {
  const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  p.er = []
  p.on('pageerror', e => p.er.push(String(e.message).slice(0, 220)))
  p.on('console', m => m.type() === 'error' && p.er.push(m.text().slice(0, 220)))
  await p.goto(`file:///home/claude/poisons/public/${fichier}?test=1${q}`, { timeout: 180000 })
  return { b, p }
}
export const err = p => [...new Set(p.er)]
