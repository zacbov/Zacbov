/** Bannières armoriées sur les tours et la porte : placements purs (le dessin et l'animation sont dans src/render/banners.ts). */
export type BannerSpot = { armsId: string; x: number; z: number; yaw: number; y: number }
/** Une tour tous les 60 degrés, la porte à 90 degrés (au sud, côté +z) : Arthur garde la porte, les six premiers chevaliers les tours. */
export const TOWER_KNIGHTS = ['gauvain', 'lancelot', 'galaad', 'tristan', 'perceval', 'bohort'] as const
export const BANNER_HEIGHT = 1.32

/** `reach` : rayon des remparts en unités du monde ; `offset` : distance de la bannière au mur, vers l'extérieur. */
export function bannerSpots(reach: number, offset = 0.58): BannerSpot[] {
  const spots: BannerSpot[] = TOWER_KNIGHTS.map((armsId, i) => {
    const phi = (i * 60 * Math.PI) / 180
    return { armsId, x: Math.cos(phi) * (reach + offset), z: Math.sin(phi) * (reach + offset), yaw: phi, y: BANNER_HEIGHT }
  })
  // La porte : Arthur, à la hauteur du portail, un peu en avant.
  spots.push({ armsId: 'arthur', x: 0, z: reach + offset + 0.15, yaw: Math.PI / 2, y: 1.12 })
  return spots
}
