import { describe, expect, it } from 'vitest'
import { BASE_DISTANCE, DEFAULT_VIEW, PITCH_MAX, PITCH_MIN, TARGET_RADIUS, ZOOM_MAX, ZOOM_MIN, cameraOffset, clampTarget, clampView, dragPan, groundAxes, pinch, rotateView, stickPan, zoomView } from '../src/game/camelot-camera'

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps

describe('caméra orbitale', () => {
  it('la vue par défaut retrouve exactement l’ancienne vue isométrique', () => {
    const offset = cameraOffset(DEFAULT_VIEW)
    const scale = DEFAULT_VIEW.zoom
    expect(near(offset.x, 15.5 * scale) && near(offset.y, 23.5 * scale) && near(offset.z, 17.5 * scale)).toBe(true)
    expect(near(Math.hypot(offset.x, offset.y, offset.z), BASE_DISTANCE * scale)).toBe(true)
  })

  it('la distance ne dépend que du zoom, quelle que soit la rotation', () => {
    for (let yaw = 0; yaw < 6.3; yaw += 0.7) for (let pitch = PITCH_MIN; pitch <= PITCH_MAX; pitch += 0.3) {
      const o = cameraOffset({ yaw, pitch, zoom: 0.5 })
      expect(near(Math.hypot(o.x, o.y, o.z), BASE_DISTANCE * 0.5)).toBe(true)
    }
  })

  it('zoom : on peut s’approcher à 3 unités et s’éloigner, mais pas au-delà des bornes', () => {
    expect(BASE_DISTANCE * ZOOM_MIN < 3.5).toBe(true)
    expect(ZOOM_MIN < 0.68).toBe(true)
    let view = DEFAULT_VIEW
    for (let i = 0; i < 80; i += 1) view = zoomView(view, 0.8)
    expect(view.zoom).toBe(ZOOM_MIN)
    for (let i = 0; i < 80; i += 1) view = zoomView(view, 1.25)
    expect(view.zoom).toBe(ZOOM_MAX)
  })

  it('rotation : un tour complet revient au point de départ, l’inclinaison reste bornée', () => {
    let view = DEFAULT_VIEW
    for (let i = 0; i < 8; i += 1) view = rotateView(view, Math.PI / 4)
    expect(near(view.yaw, DEFAULT_VIEW.yaw, 1e-9) || near(Math.abs(view.yaw - DEFAULT_VIEW.yaw), Math.PI * 2, 1e-9)).toBe(true)
    expect(rotateView(DEFAULT_VIEW, 0, 5).pitch).toBe(PITCH_MAX)
    expect(rotateView(DEFAULT_VIEW, 0, -5).pitch).toBe(PITCH_MIN)
    const wrapped = clampView({ yaw: -0.5, pitch: 1, zoom: 1 })
    expect(wrapped.yaw >= 0 && wrapped.yaw < Math.PI * 2).toBe(true)
  })

  it('le déplacement suit la rotation : « vers la droite » reste la droite de l’écran', () => {
    for (const yaw of [0, 1, 2.5, 4]) {
      const view = { yaw, pitch: 1, zoom: 1 }
      const { right, forward } = groundAxes(view)
      expect(near(Math.hypot(right.x, right.z), 1) && near(Math.hypot(forward.x, forward.z), 1)).toBe(true)
      expect(near(right.x * forward.x + right.z * forward.z, 0)).toBe(true)
      const camera = cameraOffset(view)
      expect(forward.x * camera.x + forward.z * camera.z < 0).toBe(true)
      const stick = stickPan(view, 1, 0, 2)
      expect(near(stick.x, right.x * 2 * Math.max(0.35, 1 / DEFAULT_VIEW.zoom)) && near(stick.z, right.z * 2 * Math.max(0.35, 1 / DEFAULT_VIEW.zoom))).toBe(true)
    }
  })

  it('glisser vers la droite fait avancer le point visé vers la gauche de l’écran, et zoomer ralentit le glissement', () => {
    const view = { yaw: 0.8, pitch: 1, zoom: 1 }
    const { right } = groundAxes(view)
    const pan = dragPan(view, 100, 0)
    expect(pan.x * right.x + pan.z * right.z < 0).toBe(true)
    const close = dragPan({ ...view, zoom: 0.2 }, 100, 0)
    expect(Math.hypot(close.x, close.z) < Math.hypot(pan.x, pan.z) / 4).toBe(true)
  })

  it('le point visé reste dans le disque autorisé', () => {
    const inside = clampTarget(3, 4)
    expect(inside.x === 3 && inside.z === 4).toBe(true)
    const out = clampTarget(300, -400)
    expect(near(Math.hypot(out.x, out.z), TARGET_RADIUS)).toBe(true)
    expect(out.x > 0 && out.z < 0).toBe(true)
  })

  it('deux doigts : écarter zoome, tourner fait pivoter, glisser déplace', () => {
    const before = { distance: 100, angle: 0, cx: 200, cy: 200 }
    const apart = pinch(DEFAULT_VIEW, before, { ...before, distance: 200 })
    expect(apart.view.zoom < DEFAULT_VIEW.zoom).toBe(true)
    const turned = pinch(DEFAULT_VIEW, before, { ...before, angle: 0.5 })
    expect(near(turned.view.yaw, DEFAULT_VIEW.yaw + 0.5)).toBe(true)
    const moved = pinch(DEFAULT_VIEW, before, { ...before, cx: 260 })
    expect(Math.hypot(moved.pan.x, moved.pan.z) > 0.5).toBe(true)
    expect(ZOOM_MAX > ZOOM_MIN).toBe(true)
  })
})
