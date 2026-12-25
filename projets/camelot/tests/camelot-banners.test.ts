import { describe, expect, it } from 'vitest'
import { armsOf } from '../src/game/camelot-heraldry'
import { BANNER_HEIGHT, TOWER_KNIGHTS, bannerSpots } from '../src/game/camelot-banners'

describe('bannières des remparts', () => {
  it('sept bannières : six tours aux chevaliers, la porte à Arthur, toutes armoriées', () => {
    const spots = bannerSpots(11.8)
    expect(spots.length).toBe(7)
    expect(spots.slice(0, 6).map(spot => spot.armsId)).toEqual([...TOWER_KNIGHTS])
    expect(spots[6].armsId).toBe('arthur')
    for (const spot of spots) expect(armsOf(spot.armsId) !== undefined).toBe(true)
  })

  it('elles pendent à l’extérieur du mur, à bonne hauteur, et regardent vers l’extérieur', () => {
    const reach = 11.8
    for (const spot of bannerSpots(reach).slice(0, 6)) {
      expect(Math.hypot(spot.x, spot.z) > reach).toBe(true)
      expect(spot.y).toBe(BANNER_HEIGHT)
      expect(Math.abs(Math.cos(spot.yaw) - spot.x / Math.hypot(spot.x, spot.z)) < 1e-9).toBe(true)
    }
    const gate = bannerSpots(reach)[6]
    expect(gate.z > reach && Math.abs(gate.x) < 1e-9).toBe(true)
  })
})
