import * as THREE from 'three'
import { readData } from '../engine/data'
import { base64ToBytes, parseManifest, type ModelEntry, type ModelKind, type Placement } from '../game/camelot-models'

type Part = { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4 }
type Loaded = { entry: ModelEntry; parts: Part[] }

/**
 * Modèles GLB importés (arbres, arbustes, rochers, fleurs) : chargés une fois depuis le manifeste `assets/models/manifest.json`
 * (intégrés au fichier HTML unique, ou servis à côté), redimensionnés à la hauteur voulue, posés sur le sol, puis semés en maillages instanciés :
 * un appel de dessin par pièce et par variante, quel que soit le nombre d'exemplaires. Sans manifeste, la bibliothèque est vide et le jeu garde ses arbres procéduraux.
 */
export class ModelLibrary {
  private constructor(private readonly loaded: Loaded[]) {}

  get size(): number { return this.loaded.length }
  has(kind: ModelKind): boolean { return this.loaded.some(model => model.entry.kind === kind) }
  entries(kind: ModelKind): ModelEntry[] { return this.loaded.filter(model => model.entry.kind === kind).map(model => model.entry) }

  static empty(): ModelLibrary { return new ModelLibrary([]) }

  static async load(): Promise<ModelLibrary> {
    try {
      const raw = (await readData('models', 'assets/models/manifest.json')) as { models?: unknown; files?: Record<string, string> } | null
      const entries = parseManifest(raw)
      if (!entries.length) return ModelLibrary.empty()
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
      const loader = new GLTFLoader()
      const loaded: Loaded[] = []
      for (const entry of entries) {
        try {
          const embedded = raw?.files?.[entry.file]
          const buffer = embedded ? (base64ToBytes(embedded).buffer as ArrayBuffer) : await (await fetch(`assets/models/${entry.file}`)).arrayBuffer()
          const gltf = await loader.parseAsync(buffer, '')
          loaded.push(ModelLibrary.prepare(entry, gltf.scene))
        } catch (error) { console.warn(`Modèle ${entry.file} ignoré`, error) }
      }
      return new ModelLibrary(loaded)
    } catch { return ModelLibrary.empty() }
  }

  /** Aplatit le modèle en pièces (géométrie, matériau, matrice) ramenées à la hauteur voulue, pied au sol et centré. */
  private static prepare(entry: ModelEntry, root: THREE.Object3D): Loaded {
    root.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3())
    const scale = size.y > 1e-6 ? entry.height / size.y : 1
    const normalize = new THREE.Matrix4().makeScale(scale, scale, scale).multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z))
    const parts: Part[] = []
    root.traverse(node => {
      const mesh = node as THREE.Mesh
      if (!mesh.isMesh || !mesh.geometry || Array.isArray(mesh.material)) return
      const material = (mesh.material as THREE.MeshStandardMaterial).clone()
      // Feuillage en cartes : découpe franche au lieu de transparence (pas de tri, pas de halo).
      if (material.alphaMap || material.transparent || material.alphaTest > 0) { material.transparent = false; material.alphaTest = material.alphaTest || 0.5; material.side = THREE.DoubleSide; material.depthWrite = true }
      parts.push({ geometry: mesh.geometry, material, matrix: new THREE.Matrix4().multiplyMatrices(normalize, mesh.matrixWorld) })
    })
    return { entry, parts }
  }

  /** Sème les exemplaires d'un type : `variant[i]` choisit le modèle (indice parmi `entries(kind)`) du placement i. */
  scatter(kind: ModelKind, placements: readonly Placement[], variant: readonly number[]): THREE.Group {
    const group = new THREE.Group()
    const models = this.loaded.filter(model => model.entry.kind === kind)
    models.forEach((model, modelIndex) => {
      const mine = placements.filter((_, i) => variant[i] === modelIndex)
      if (!mine.length) return
      for (const part of model.parts) {
        const instanced = new THREE.InstancedMesh(part.geometry, part.material, mine.length)
        const place = new THREE.Matrix4(), rotate = new THREE.Matrix4(), full = new THREE.Matrix4()
        mine.forEach((spot, i) => {
          place.makeTranslation(spot.x, spot.y - 0.02, spot.z).multiply(rotate.makeRotationY(spot.rotation)).multiply(new THREE.Matrix4().makeScale(spot.scale, spot.scale, spot.scale))
          instanced.setMatrixAt(i, full.multiplyMatrices(place, part.matrix))
        })
        instanced.instanceMatrix.needsUpdate = true
        instanced.castShadow = kind === 'tree' || kind === 'rock'
        instanced.receiveShadow = true
        instanced.frustumCulled = false
        group.add(instanced)
      }
    })
    return group
  }
}
