// Exécute les tests de tests/*.test.ts sans vitest ni réseau (Node >= 22.13) : transpile les tests et fournit
// describe, it et expect minimaux. Il faut avoir lancé `node tools/construire.mjs` avant. Usage : npm run test:rapide
import fs from 'node:fs'
import path from 'node:path'
import { stripTypeScriptTypes } from 'node:module'

const root = process.cwd(), out = path.join(root, '.tests-tmp')
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out)
fs.writeFileSync(path.join(out, 'vitest.mjs'), `import assert from 'node:assert/strict'
const subset = (a, e) => e && typeof e === 'object' ? Object.entries(e).every(([k, v]) => subset(a?.[k], v)) : Object.is(a, e)
export let failed = 0
export const pending = []
const fail = (name, error) => { failed++; console.log('  ECHEC', name, '\\n   ', String(error?.message ?? error).split('\\n').slice(0, 5).join('\\n    ')) }
export const describe = (name, body) => { console.log(name); body() }
export const it = (name, body) => {
  try {
    const result = body()
    if (result && result.then) pending.push(result.then(() => console.log('  ok  ', name), error => fail(name, error)))
    else console.log('  ok  ', name)
  } catch (error) { fail(name, error) }
}
const matchers = (a, negate) => {
  const check = (condition, message) => assert.ok(negate ? !condition : condition, message)
  return {
    toBe: e => check(Object.is(a, e), 'attendu ' + JSON.stringify(e) + ' reçu ' + JSON.stringify(a)),
    toEqual: e => { if (negate) assert.notDeepEqual(a, e); else assert.deepEqual(a, e) },
    toMatchObject: e => check(subset(a, e), JSON.stringify(a) + ' ≠ ' + JSON.stringify(e)),
    toHaveLength: n => check(a.length === n, 'longueur ' + a.length + ' ≠ ' + n),
    toContain: x => check(a.includes(x), 'contenu : ' + x),
    toBeLessThan: n => check(a < n, a + ' ≥ ' + n),
    toBeLessThanOrEqual: n => check(a <= n, a + ' > ' + n),
    toBeGreaterThan: n => check(a > n, a + ' ≤ ' + n),
  }
}
export const expect = a => ({ ...matchers(a, false), not: matchers(a, true) })
`)
for (const file of fs.readdirSync('tests').filter(name => name.endsWith('.test.ts'))) {
  const js = stripTypeScriptTypes(fs.readFileSync(path.join('tests', file), 'utf8'), { mode: 'transform' })
    .replace(/'\.\.\/src\/([^']+)'/g, `'${root}/jeu/js/$1.js'`)
    .replace(/'\.\.\/tools\/([^']+)'/g, `'${root}/tools/$1'`)
    .replace("'vitest'", `'${out}/vitest.mjs'`)
  fs.writeFileSync(path.join(out, `${file}.mjs`), js)
}
for (const file of fs.readdirSync(out).filter(name => name.endsWith('.test.ts.mjs'))) {
  console.log('==', file)
  await import(path.join(out, file))
}
const shim = await import(path.join(out, 'vitest.mjs'))
await Promise.all(shim.pending)
fs.rmSync(out, { recursive: true, force: true })
console.log(shim.failed ? `${shim.failed} ÉCHEC(S)` : 'TOUS LES TESTS PASSENT')
process.exit(shim.failed ? 1 : 0)
