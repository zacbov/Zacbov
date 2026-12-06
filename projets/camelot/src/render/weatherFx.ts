import * as THREE from 'three'
import { fabEffect } from './fabrique'
import { flags } from './flags'
import { initialWeather, stepWeather, type WeatherKind, type WeatherState } from './weather'

/** Opacité maximale de chaque effet (uniforme `uI` de la Fabrique). */
const OPACITY = { pluie: 0.55, neige: 0.9 }
const OPTIONS = {
  pluie: { volume: [46, 18, 46], nombre: 2600, vitesse: [0.9, -10, 0.3], longueur: 0.8, suivre: false },
  neige: { volume: [46, 14, 46], nombre: 1800, vitesse: [0.3, -1.6, 0.2], taille: 0.05, suivre: false },
}

/** Pluie et neige de la Fabrique, au-dessus de la cité : créées à la demande, densité réglée par l'intensité. */
export class WeatherFx {
  private state: WeatherState = initialWeather()
  private readonly effects: Partial<Record<'pluie' | 'neige', THREE.Object3D | null>> = {}

  constructor(private readonly scene: THREE.Scene, private readonly random: () => number, private readonly forced: () => WeatherKind | null) {}

  private effect(kind: 'pluie' | 'neige'): THREE.Object3D | null {
    if (this.effects[kind] === undefined) {
      const options = OPTIONS[kind]
      const effect = fabEffect(kind, options)
      if (effect) {
        effect.position.set(0, options.volume[1] / 2, 0)
        effect.frustumCulled = false
        effect.visible = false
        this.scene.add(effect)
      }
      this.effects[kind] = effect
    }
    return this.effects[kind] ?? null
  }

  /** Renvoie le temps courant et son intensité (0 à 1) pour que l'éclairage et les oiseaux s'y adaptent. */
  update(dt: number, season: number): { kind: WeatherKind; intensity: number } {
    this.state = stepWeather(this.state, dt, season, this.random, flags.anim ? this.forced() : 'clair')
    for (const kind of ['pluie', 'neige'] as const) {
      const active = this.state.kind === kind && this.state.intensity > 0.01
      const effect = active ? this.effect(kind) : this.effects[kind] ?? null
      if (!effect) continue
      effect.visible = active
      const uniforms = (effect as THREE.Mesh).material && ((effect as THREE.Mesh).material as THREE.ShaderMaterial).uniforms
      if (uniforms?.uI) uniforms.uI.value = OPACITY[kind] * this.state.intensity
    }
    return { kind: this.state.kind, intensity: this.state.intensity }
  }
}
