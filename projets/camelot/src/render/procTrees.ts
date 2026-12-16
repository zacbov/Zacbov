import * as THREE from 'three'
import { PROC_TREE_BUDGET_MS, PROC_TREE_DETAIL, PROC_TREE_PROBE_MS, PROC_TREE_RESOLUTION, TREE_SPECIES, instanceScale, type TreeInstance } from '../game/camelot-proctrees'

type Model = THREE.Group & { updateWind?: (seconds: number, amount?: number) => void; dispose?: () => void }

/**
 * Arbres du générateur ProcThreeTree (MIT) : un modèle par espèce, créé une fois à bas niveau de détail, puis semé en maillages instanciés
 * (écorce et feuillage), avec le vent du générateur. Le générateur est chargé à la demande ; s'il échoue (ou manque), l'appelant garde ses arbres simples.
 */
export class ProcTrees {
  /** Dernier bilan de génération : durée, espèces réussies, et abandon si la première espèce (la plus légère) a été trop lente. */
  static lastReport: { ms: number; made: number; aborted: boolean } = { ms: 0, made: 0, aborted: false }

  private constructor(private readonly models: Model[], private readonly heights: number[]) {}

  /** Génère les espèces une à une, en rendant la main au navigateur entre deux pour ne pas figer l'écran. */
  static async create(onProgress?: (done: number, total: number, species: string) => void): Promise<ProcTrees | null> {
    try {
      const { createForestModel } = await import('../vendor/procthreetree/forest/model.js') as { createForestModel: (input: Record<string, unknown>, options: Record<string, unknown>) => Model }
      const models: Model[] = TREE_SPECIES.map(() => null as unknown as Model), heights: number[] = TREE_SPECIES.map(() => 0)
      const started = performance.now()
      // L'espèce la plus petite d'abord : c'est la sonde. Si elle dépasse son délai, la machine est trop lente pour les autres, qui ne sont pas lancées.
      const order = TREE_SPECIES.map((_, index) => index).sort((a, b) => (a === b ? 0 : TREE_SPECIES[a].height - TREE_SPECIES[b].height))
      ProcTrees.lastReport = { ms: 0, made: 0, aborted: false }
      // Sonde préalable : un arbre minuscule (détail 0,02, textures de 128 px). S'il met plus de PROC_TREE_PROBE_MS, la machine ne suivrait pas les huit arbres complets.
      const smallest = TREE_SPECIES[order[0]]
      const probeStart = performance.now()
      const probe = createForestModel({ species: smallest.species, seed: 1, height: smallest.height }, { detail: 0.02, resolution: 128, meshlets: false })
      try { probe.dispose?.() } catch { /* sonde libérée */ }
      const probeMs = performance.now() - probeStart
      if (probeMs > PROC_TREE_PROBE_MS) {
        console.warn(`Arbres détaillés abandonnés : la sonde a pris ${Math.round(probeMs)} ms (limite ${PROC_TREE_PROBE_MS} ms)`)
        ProcTrees.lastReport = { ms: probeMs, made: 0, aborted: true }
        return null
      }
      for (const [rank, index] of order.entries()) {
        const spec = TREE_SPECIES[index]
        if (rank > 0 && performance.now() - started > PROC_TREE_BUDGET_MS) break
        onProgress?.(rank, TREE_SPECIES.length, spec.species)
        await new Promise(resolve => setTimeout(resolve, 0))
        try {
          const model = createForestModel({ species: spec.species, seed: 3300 + index * 911, height: spec.height }, { detail: PROC_TREE_DETAIL, resolution: PROC_TREE_RESOLUTION, meshlets: false })
          models[index] = model
          heights[index] = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y
          ProcTrees.lastReport.made += 1
        } catch (error) { console.warn(`Arbre ${spec.species} ignoré`, error) }
        if (rank === 0 && performance.now() - started > PROC_TREE_PROBE_MS * 4) {
          console.warn(`Génération des arbres abandonnée : ${Math.round(performance.now() - started)} ms pour une seule espèce`)
          for (const model of models) { try { model?.dispose?.() } catch { /* déjà libéré */ } }
          ProcTrees.lastReport = { ms: performance.now() - started, made: 0, aborted: true }
          return null
        }
      }
      ProcTrees.lastReport.ms = performance.now() - started
      onProgress?.(TREE_SPECIES.length, TREE_SPECIES.length, 'terminé')
      return models.some(Boolean) ? new ProcTrees(models, heights) : null
    } catch (error) { console.warn('Générateur d’arbres indisponible', error); return null }
  }

  /** Sème les exemplaires : un maillage instancié par partie (écorce, feuilles) et par espèce. */
  scatter(instances: readonly TreeInstance[]): THREE.Group {
    const group = new THREE.Group()
    const matrix = new THREE.Matrix4(), rotation = new THREE.Matrix4(), tint = new THREE.Color()
    this.models.forEach((model, modelIndex) => {
      if (!model) return
      const mine = instances.filter(item => item.model === modelIndex)
      if (!mine.length) return
      for (const part of model.children as THREE.Mesh[]) {
        if (!part.geometry?.index || !part.geometry.index.count) continue
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, mine.length)
        mesh.customDepthMaterial = (part as THREE.Mesh).customDepthMaterial
        mesh.customDistanceMaterial = (part as THREE.Mesh).customDistanceMaterial
        mesh.name = `${model.name} ${part.name}`
        mesh.castShadow = mesh.receiveShadow = true
        mine.forEach((item, i) => {
          const scale = instanceScale(TREE_SPECIES[modelIndex], this.heights[modelIndex], item.variation)
          matrix.makeTranslation(item.x, item.y - 0.03, item.z).multiply(rotation.makeRotationY(item.yaw)).multiply(new THREE.Matrix4().makeScale(scale, scale, scale))
          mesh.setMatrixAt(i, matrix)
          if (part.name === 'leaf') mesh.setColorAt(i, tint.setRGB(item.tint[0], item.tint[1], item.tint[2]))
        })
        mesh.instanceMatrix.needsUpdate = true
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
        mesh.frustumCulled = false
        group.add(mesh)
      }
    })
    return group
  }

  /** Vent : à appeler à chaque image avec le temps écoulé en secondes et une force entre 0 et 1. */
  update(seconds: number, amount: number): void {
    for (const model of this.models) { try { model?.updateWind?.(seconds, amount) } catch { /* vent suspendu */ } }
  }

  dispose(): void { for (const model of this.models) { try { model?.dispose?.() } catch { /* déjà libéré */ } } }
}
