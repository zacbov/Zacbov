/** Caméra orbitale de Camelot : logique pure (sans Three.js), pour rester testable. */
export type CameraView = { yaw: number; pitch: number; zoom: number }

/** Direction d'origine de la caméra : celle de l'ancienne vue isométrique fixe. */
const BASE = { x: 15.5, y: 23.5, z: 17.5 }
export const BASE_DISTANCE = Math.hypot(BASE.x, BASE.y, BASE.z)
export const DEFAULT_VIEW: Readonly<CameraView> = { yaw: Math.atan2(BASE.x, BASE.z), pitch: Math.atan2(BASE.y, Math.hypot(BASE.x, BASE.z)), zoom: 1.45 }
/** Zoom : 1 = 33 unités du point visé. 0,09 donne environ 3 unités (un villageois en gros plan), 2,3 une vue d'ensemble de la campagne. */
export const ZOOM_MIN = 0.09
export const ZOOM_MAX = 2.3
/** Inclinaison : de 11° (presque à l'horizon) à 83° (presque à la verticale). */
export const PITCH_MIN = 0.2
export const PITCH_MAX = 1.45
/** Le point visé reste dans cette distance du centre de la cité, pour ne jamais perdre la ville de vue. */
export const TARGET_RADIUS = 18

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value))
const wrap = (angle: number): number => { const turn = Math.PI * 2; return ((angle % turn) + turn) % turn }

export const clampView = (view: CameraView): CameraView => ({ yaw: wrap(view.yaw), pitch: clamp(view.pitch, PITCH_MIN, PITCH_MAX), zoom: clamp(view.zoom, ZOOM_MIN, ZOOM_MAX) })

/** Position de la caméra par rapport au point visé. */
export function cameraOffset(view: CameraView): { x: number; y: number; z: number } {
  const distance = BASE_DISTANCE * view.zoom
  return { x: distance * Math.cos(view.pitch) * Math.sin(view.yaw), y: distance * Math.sin(view.pitch), z: distance * Math.cos(view.pitch) * Math.cos(view.yaw) }
}

/** Axes au sol suivant la vue : `right` vers la droite de l'écran, `forward` vers le fond de l'écran. */
export function groundAxes(view: CameraView): { right: { x: number; z: number }; forward: { x: number; z: number } } {
  return { right: { x: Math.cos(view.yaw), z: -Math.sin(view.yaw) }, forward: { x: -Math.sin(view.yaw), z: -Math.cos(view.yaw) } }
}

/** Glisser le décor avec la souris : le point visé se déplace dans le sens opposé du geste, selon l'orientation de la vue. */
export function dragPan(view: CameraView, dx: number, dy: number, scale = 0.014): { x: number; z: number } {
  const { right, forward } = groundAxes(view), s = scale * view.zoom
  return { x: -right.x * dx * s + forward.x * dy * s, z: -right.z * dx * s + forward.z * dy * s }
}

/** Déplacement au clavier ou à la manette : `x` vers la droite de l'écran, `y` vers le fond. */
export function stickPan(view: CameraView, x: number, y: number, speed: number): { x: number; z: number } {
  const { right, forward } = groundAxes(view), s = speed * Math.max(0.35, view.zoom / DEFAULT_VIEW.zoom)
  return { x: (right.x * x + forward.x * y) * s, z: (right.z * x + forward.z * y) * s }
}

export const rotateView = (view: CameraView, dyaw: number, dpitch = 0): CameraView => clampView({ ...view, yaw: view.yaw + dyaw, pitch: view.pitch + dpitch })
export const zoomView = (view: CameraView, factor: number): CameraView => clampView({ ...view, zoom: view.zoom * factor })

/** Ramène le point visé dans le disque autorisé autour du centre de la cité. */
export function clampTarget(x: number, z: number, radius = TARGET_RADIUS): { x: number; z: number } {
  const length = Math.hypot(x, z)
  return length <= radius ? { x, z } : { x: (x / length) * radius, z: (z / length) * radius }
}

/** Geste à deux doigts : zoom par l'écart, rotation par l'angle, déplacement par le milieu. */
export type Touches = { distance: number; angle: number; cx: number; cy: number }
export function pinch(view: CameraView, before: Touches, after: Touches): { view: CameraView; pan: { x: number; z: number } } {
  const factor = after.distance > 1 ? before.distance / after.distance : 1
  const turned = rotateView(zoomView(view, clamp(factor, 0.5, 2)), after.angle - before.angle)
  return { view: turned, pan: dragPan(turned, after.cx - before.cx, after.cy - before.cy) }
}
