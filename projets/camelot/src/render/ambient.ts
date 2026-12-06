import * as THREE from 'three'
import { advanceSpin, birdPose, fireflyPose, swayAngle, treeSway, windStrength, type AnimSpec } from './animation'
import { flags } from './flags'

const BIRDS = 7
const FIREFLIES = 48

/**
 * Vie du décor : pièces animées des bâtiments (moulins, fanions, enseignes), arbres qui plient dans le vent,
 * oiseaux qui tournent autour de la cité le jour, lucioles dans les bois la nuit.
 */
export class Ambient {
  private readonly animated = new Map<number, THREE.Object3D[]>()
  private readonly birds: Array<{ group: THREE.Group; wings: THREE.Object3D[] }> = []
  private readonly fireflyPoints: Float32Array
  private readonly fireflies: THREE.Points | null
  private readonly fireflyMaterial: THREE.PointsMaterial | null
  private readonly anchors: Array<[number, number]>

  /** `trees` : arbres (groupes posés au pied) à incliner ; `anchors` : points de forêt où naissent les lucioles. */
  constructor(private readonly scene: THREE.Scene, private readonly trees: THREE.Object3D[], anchors: Array<[number, number]>) {
    this.anchors = anchors
    const body = new THREE.ConeGeometry(0.045, 0.2, 5)
    body.rotateX(Math.PI / 2)
    const wing = new THREE.BoxGeometry(0.2, 0.01, 0.07)
    const dark = new THREE.MeshBasicMaterial({ color: '#2c2f33' })
    for (let i = 0; i < BIRDS; i += 1) {
      const group = new THREE.Group()
      group.add(new THREE.Mesh(body, dark))
      const wings = [-1, 1].map(side => {
        const pivot = new THREE.Group()
        const blade = new THREE.Mesh(wing, dark)
        blade.position.x = side * 0.1
        pivot.add(blade)
        group.add(pivot)
        return pivot
      })
      group.visible = false
      scene.add(group)
      this.birds.push({ group, wings })
    }
    this.fireflyPoints = new Float32Array(FIREFLIES * 3)
    if (anchors.length) {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.fireflyPoints, 3))
      this.fireflyMaterial = new THREE.PointsMaterial({ color: '#d8f08a', size: 0.11, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
      this.fireflies = new THREE.Points(geometry, this.fireflyMaterial)
      this.fireflies.frustumCulled = false
      this.fireflies.visible = false
      scene.add(this.fireflies)
    } else {
      this.fireflyMaterial = null
      this.fireflies = null
    }
  }

  /** Repère les pièces animées d'un modèle posé (`userData.anim`) pour les faire vivre. */
  register(id: number, root: THREE.Object3D): void {
    const found: THREE.Object3D[] = []
    root.traverse(object => {
      const spec = object.userData?.anim as AnimSpec | undefined
      if (!spec) return
      object.userData.baseRotation = object.rotation[spec.axis]
      object.userData.phase = (id * 0.37) % (Math.PI * 2)
      object.userData.angle = object.userData.phase
      found.push(object)
    })
    if (found.length) this.animated.set(id, found)
  }

  unregister(id: number): void {
    this.animated.delete(id)
  }

  /** `time` : horloge réelle en secondes ; `daylight` : 0 (nuit) à 1 (plein jour). */
  update(dt: number, time: number, daylight: number, weather = 0): void {
    if (!flags.anim) return
    const wind = windStrength(time) * (1 + 0.6 * weather)
    for (const objects of this.animated.values()) {
      for (const object of objects) {
        const spec = object.userData.anim as AnimSpec
        if (spec.kind === 'spin') {
          object.userData.angle = advanceSpin(object.userData.angle, dt, spec.speed, wind)
          object.rotation[spec.axis] = object.userData.baseRotation + object.userData.angle
        } else {
          object.rotation[spec.axis] = object.userData.baseRotation + swayAngle(spec, time, object.userData.phase, wind)
        }
      }
    }
    for (const tree of this.trees) {
      if (!tree.visible) continue
      const sway = treeSway(time, tree.position.x, tree.position.z, wind)
      tree.rotation.x = sway.x
      tree.rotation.z = sway.z
    }
    const birdsVisible = daylight > 0.2 && weather < 0.3
    this.birds.forEach(({ group, wings }, index) => {
      group.visible = birdsVisible
      if (!birdsVisible) return
      const pose = birdPose(index, time)
      group.position.set(pose.x, pose.y, pose.z)
      group.rotation.y = pose.heading
      wings[0].rotation.z = pose.flap
      wings[1].rotation.z = -pose.flap
    })
    if (this.fireflies && this.fireflyMaterial) {
      const night = Math.max(0, Math.min(1, (0.3 - daylight) / 0.25))
      this.fireflies.visible = night > 0.02
      if (this.fireflies.visible) {
        this.fireflyMaterial.opacity = night * (0.55 + 0.35 * Math.sin(time * 2.1))
        for (let i = 0; i < FIREFLIES; i += 1) {
          const pose = fireflyPose(i, time, this.anchors[i % this.anchors.length])
          this.fireflyPoints[i * 3] = pose.x
          this.fireflyPoints[i * 3 + 1] = pose.y
          this.fireflyPoints[i * 3 + 2] = pose.z
        }
        const attribute = this.fireflies.geometry.getAttribute('position') as THREE.BufferAttribute
        attribute.needsUpdate = true
      }
    }
  }
}
