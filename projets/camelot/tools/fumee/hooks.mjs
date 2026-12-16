import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const constants = { ACESFilmicToneMapping: 4, PCFSoftShadowMap: 2, VSMShadowMap: 3, RepeatWrapping: 1000, MirroredRepeatWrapping: 1002, ClampToEdgeWrapping: 1001, SRGBColorSpace: 'srgb', LinearSRGBColorSpace: 'srgb-linear', DoubleSide: 2, BackSide: 1, FrontSide: 0, HalfFloatType: 1016, UnsignedByteType: 1009, NoToneMapping: 0, AdditiveBlending: 2, NormalBlending: 1, REVISION: '180', sRGBEncoding: 3001 }
/** Espaces de noms à méthodes statiques (et non classes à instancier). */
const HOLDERS = new Set(['MathUtils', 'ColorManagement', 'Cache'])

/** Faux Three.js : une classe fantôme pour chaque `THREE.Nom` utilisé par les sources et par la Fabrique. */
function stubSource() {
  const found = new Set()
  const scan = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) scan(full)
      else if (/\.(ts|js|mjs)$/.test(entry.name)) for (const match of fs.readFileSync(full, 'utf8').matchAll(/THREE\.([A-Za-z0-9_]+)/g)) found.add(match[1])
    }
  }
  scan(path.join(here, '../../src'))
  let code = "import { ghost } from './ghost.mjs'\nconst ctor = () => class { constructor() { return ghost() } }\n"
  for (const name of [...found].sort()) {
    if (name in constants) continue
    if (name === 'ShapeUtils') { code += 'export const ShapeUtils = { triangulateShape: () => [], area: () => 0, isClockWise: () => false }\n'; continue }
    code += /^[A-Z]/.test(name) && !HOLDERS.has(name) ? `export const ${name} = ctor()\n` : `export const ${name} = ghost()\n`
  }
  for (const [name, value] of Object.entries(constants)) code += `export const ${name} = ${JSON.stringify(value)}\n`
  return code
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'three') {
    const file = path.join(here, 'three-stub.generated.mjs')
    fs.writeFileSync(file, stubSource())
    return { url: pathToFileURL(file).href, shortCircuit: true }
  }
  if (specifier.startsWith('three/examples/jsm/') || specifier.startsWith('three/addons/')) return { url: new URL('./gltf-stub.mjs', import.meta.url).href, shortCircuit: true }
  return nextResolve(specifier, context)
}
