/** Relief de la campagne autour de la cité : fonctions pures (testables), le plateau de jeu restant parfaitement plat. */
const hash = (x: number, y: number, seed: number): number => {
  const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return h - Math.floor(h)
}
const smooth = (t: number): number => t * t * (3 - 2 * t)
const clamp01 = (value: number): number => Math.max(0, Math.min(1, value))

/** Bruit de valeur lissé, entre 0 et 1. */
export function valueNoise(x: number, y: number, seed = 0): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy)
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed)
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}

/** Bruit fractal à trois octaves, entre 0 et 1. */
export function fbm(x: number, y: number, seed = 0): number {
  return (valueNoise(x, y, seed) * 0.57 + valueNoise(x * 2.1, y * 2.1, seed + 1) * 0.29 + valueNoise(x * 4.3, y * 4.3, seed + 2) * 0.14)
}

/** Hauteur maximale des collines, en unités du monde : assez basse pour ne jamais masquer la cité depuis la caméra. */
export const RELIEF_MAX = 2.4

/**
 * Hauteur du sol au point (x, z), centre de la cité à l'origine. Nulle jusqu'à `flatRadius` (le plateau et ses remparts),
 * puis les collines montent doucement sur `ramp` unités.
 */
export function reliefHeight(x: number, z: number, flatRadius: number, seed = 0, ramp = 10): number {
  const outside = Math.hypot(x, z) - flatRadius
  if (outside <= 1e-6) return 0
  const rise = smooth(clamp01(outside / ramp))
  const hills = fbm(x * 0.09 + 5, z * 0.09 - 3, seed)
  return rise * Math.min(1, Math.max(0, (hills - 0.28) * 1.9)) * RELIEF_MAX
}

/** Multiplicateur de couleur du sol (autour de 1) : sommets éclaircis et secs, creux plus sombres et verts. */
export function reliefTint(height: number, x: number, z: number, seed = 0): [number, number, number] {
  const lift = clamp01(height / RELIEF_MAX), patch = fbm(x * 0.35, z * 0.35, seed + 9) - 0.5
  return [0.9 + 0.2 * lift + 0.1 * patch, 0.94 + 0.1 * lift + 0.12 * patch, 0.88 + 0.04 * lift - 0.06 * patch]
}

export type SceneryTree = { x: number; z: number; y: number; scale: number; tone: number; pine: boolean }

/**
 * Arbres décoratifs de la campagne, groupés en bosquets : ni sur le plateau ni sur ses remparts, tous dans le rectangle `half` (demi-largeur, demi-profondeur).
 * Déterministe pour une graine donnée.
 */
export function sceneryTrees(flatRadius: number, half: { x: number; z: number }, seed: number, count: number): SceneryTree[] {
  let state = (seed * 2654435761 + 12345) >>> 0
  const random = (): number => { state = (state + 0x6d2b79f5) >>> 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const trees: SceneryTree[] = []
  for (let attempt = 0; attempt < count * 12 && trees.length < count; attempt += 1) {
    const x = (random() * 2 - 1) * (half.x - 1), z = (random() * 2 - 1) * (half.z - 1)
    if (Math.hypot(x, z) < flatRadius + 2.5) continue
    const grove = fbm(x * 0.07 + 11, z * 0.07 + 4, seed + 4)
    if (grove < 0.5 + random() * 0.12) continue
    const y = reliefHeight(x, z, flatRadius, seed)
    trees.push({ x, z, y, scale: 0.8 + random() * 0.9, tone: random(), pine: grove > 0.62 && random() < 0.6 })
  }
  return trees
}
