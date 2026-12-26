import * as THREE from 'three'
import { CAMELOT_ROCKS, rockProportions, type CamelotRock } from '../game/camelot-rocks'
import { mulberry, noise3, rockColor, rockPlanes, rockRadius, strataTerrace } from '../game/camelot-rock'
import type { Placement } from '../game/camelot-models'

/** Matériau commun des roches : couleurs de sommets (matrice, inclusions, lichen), facettes franches. */
let sharedMaterial: THREE.MeshStandardMaterial | null = null
export const rockMaterial = (): THREE.MeshStandardMaterial => sharedMaterial ??= new THREE.MeshStandardMaterial({ color: '#a8a39a', vertexColors: true, roughness: 0.96, metalness: 0, flatShading: true })

/** Géométrie d'une roche (icosaèdre déformé) : plus grand côté = `rock.size`, pied posé à y = 0, couleurs de sommets calculées. */
export function buildRockGeometry(rock: CamelotRock, seed: number): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(1, 3)
  const position = geometry.getAttribute('position') as THREE.BufferAttribute
  const planes = rockPlanes(seed, rock.fractures), [px, py, pz] = rockProportions(rock)
  const rough = 0.02 + rock.roughness * 0.07 + rock.pores * 0.03
  const normals: Array<[number, number, number]> = []
  let minY = Infinity
  for (let i = 0; i < position.count; i += 1) {
    const length = Math.hypot(position.getX(i), position.getY(i), position.getZ(i)) || 1
    const dx = position.getX(i) / length, dy = position.getY(i) / length, dz = position.getZ(i) / length
    let radius = rockRadius(dx, dy, dz, planes, rock.roundness)
    radius *= strataTerrace(dy * 0.5 + 0.5, rock.layers)
    radius *= 1 + (noise3(dx * 3.1 + seed, dy * 3.1, dz * 3.1, seed) - 0.5) * rough * 2 + (noise3(dx * 9, dy * 9, dz * 9, seed + 1) - 0.5) * rough * 0.7
    normals.push([dx, dy, dz])
    const x = dx * radius * px * rock.size * 0.5, y = dy * radius * py * rock.size * 0.5, z = dz * radius * pz * rock.size * 0.5
    position.setXYZ(i, x, y, z)
    minY = Math.min(minY, y)
  }
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i += 1) {
    position.setY(i, position.getY(i) - minY - 0.015)
    const [dx, dy, dz] = normals[i]
    colors.set(rockColor(rock, dx * 0.5 + 0.5, dy * 0.5 + 0.5, dz * 0.5 + 0.5, dy, seed), i * 3)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

const cache = new Map<string, THREE.BufferGeometry>()
/** Géométrie mise en cache : une par roche et par graine (deux graines par roche dans le décor). */
export function rockGeometry(rock: CamelotRock, variant: number): THREE.BufferGeometry {
  const key = `${rock.id}:${variant}`
  let geometry = cache.get(key)
  if (!geometry) { geometry = buildRockGeometry(rock, 4100 + variant * 977 + rock.id.length * 31); cache.set(key, geometry) }
  return geometry
}

/** Une roche pour un gisement de pierre du plateau, tirée selon les poids du catalogue (plutôt des gros blocs). */
export function depositRock(random: () => number): THREE.Mesh {
  const big = CAMELOT_ROCKS.filter(rock => rock.size >= 0.5)
  const total = big.reduce((sum, rock) => sum + rock.weight, 0)
  let roll = random() * total, chosen = big[0]
  for (const rock of big) { roll -= rock.weight; if (roll < 0) { chosen = rock; break } }
  const mesh = new THREE.Mesh(rockGeometry(chosen, Math.floor(random() * 2)), rockMaterial())
  mesh.scale.setScalar(0.9 + random() * 0.5)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** Rochers du décor lointain : un maillage instancié par roche et par graine, répartis selon les poids. */
export function scatterRocks(spots: readonly Placement[], seed: number): THREE.Group {
  const group = new THREE.Group(), random = mulberry(seed + 41)
  const total = CAMELOT_ROCKS.reduce((sum, rock) => sum + rock.weight, 0)
  const buckets = new Map<string, { rock: CamelotRock; variant: number; spots: Placement[] }>()
  for (const spot of spots) {
    let roll = random() * total, rock = CAMELOT_ROCKS[0]
    for (const candidate of CAMELOT_ROCKS) { roll -= candidate.weight; if (roll < 0) { rock = candidate; break } }
    const variant = random() < 0.5 ? 0 : 1, key = `${rock.id}:${variant}`
    if (!buckets.has(key)) buckets.set(key, { rock, variant, spots: [] })
    buckets.get(key)!.spots.push(spot)
  }
  const matrix = new THREE.Matrix4(), rotate = new THREE.Matrix4()
  for (const { rock, variant, spots: mine } of buckets.values()) {
    const instanced = new THREE.InstancedMesh(rockGeometry(rock, variant), rockMaterial(), mine.length)
    mine.forEach((spot, i) => {
      matrix.makeTranslation(spot.x, spot.y, spot.z).multiply(rotate.makeRotationY(spot.rotation)).multiply(new THREE.Matrix4().makeScale(spot.scale * 1.5, spot.scale * 1.5, spot.scale * 1.5))
      instanced.setMatrixAt(i, matrix)
    })
    instanced.instanceMatrix.needsUpdate = true
    instanced.castShadow = true
    instanced.receiveShadow = true
    instanced.frustumCulled = false
    group.add(instanced)
  }
  return group
}

/** Calcule d'avance toutes les géométries de roches (deux graines par roche) : le décor et les gisements n'attendent plus rien. */
export function warmRocks(): number {
  let count = 0
  for (const rock of CAMELOT_ROCKS) for (const variant of [0, 1]) { rockGeometry(rock, variant); count += 1 }
  rockMaterial()
  return count
}
