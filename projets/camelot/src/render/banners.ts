import * as THREE from 'three'
import { ARMS, armsOf, shieldSvg } from '../game/camelot-heraldry'
import { bannerSpots } from '../game/camelot-banners'

/**
 * Bannières armoriées (écus de la Table Ronde) suspendues à l'extérieur des tours et de la porte. Chaque écu est dessiné en SVG
 * puis posé sur une toile ; le vent les fait osciller. Si le navigateur ne sait pas dessiner l'image, la bannière reste unie.
 */
export class Banners {
  private readonly pieces: Array<{ mesh: THREE.Mesh; phase: number; yaw: number }> = []

  constructor(scene: THREE.Scene, reach: number) {
    for (const [index, spot] of bannerSpots(reach).entries()) {
      const arms = armsOf(spot.armsId) ?? ARMS[0]
      const canvas = document.createElement('canvas')
      canvas.width = 128; canvas.height = 192
      const context = canvas.getContext('2d')
      if (!context) continue
      // Toile de la bannière : fond de la couleur du champ, bordure d'or, puis l'écu une fois l'image décodée.
      const paint = (image?: HTMLImageElement): void => {
        context.fillStyle = arms.field; context.fillRect(0, 0, 128, 192)
        context.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < 192; y += 6) context.fillRect(0, y, 128, 1)
        context.strokeStyle = '#d7b873'; context.lineWidth = 6; context.strokeRect(3, 3, 122, 186)
        if (image) context.drawImage(image, 14, 34, 100, 120)
        texture.needsUpdate = true
      }
      const texture = new THREE.CanvasTexture(canvas)
      texture.colorSpace = THREE.SRGBColorSpace
      paint()
      try {
        const image = new Image()
        image.onload = () => paint(image)
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(shieldSvg(arms, 100))}`
      } catch { /* bannière unie */ }
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.66), new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 1 }))
      mesh.position.set(spot.x, spot.y, spot.z)
      // Le plan regarde vers l'extérieur de la cité (sa normale est +z avant rotation).
      mesh.rotation.y = Math.PI / 2 - spot.yaw
      mesh.castShadow = true
      scene.add(mesh)
      this.pieces.push({ mesh, phase: index * 1.3, yaw: mesh.rotation.y })
    }
  }

  /** Oscillation douce, plus forte avec le vent (`amount` entre 0 et 1). */
  update(seconds: number, amount: number): void {
    for (const piece of this.pieces) {
      piece.mesh.rotation.y = piece.yaw + Math.sin(seconds * 1.6 + piece.phase) * (0.06 + amount * 0.1)
      piece.mesh.rotation.x = Math.sin(seconds * 2.1 + piece.phase) * 0.03
    }
  }

  dispose(scene: THREE.Scene): void {
    for (const piece of this.pieces) { scene.remove(piece.mesh); piece.mesh.geometry.dispose(); (piece.mesh.material as THREE.Material).dispose() }
    this.pieces.length = 0
  }
}
