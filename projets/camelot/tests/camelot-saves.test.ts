import { describe, expect, it } from 'vitest'
import { checkPlacement, initialCityState, restoreCityState } from '../src/game/camelot-rules'
import { initialStory } from '../src/game/camelot-story'
import { ALL_SLOTS, autosave, deleteSlot, exportFileName, listSlots, makeEnvelope, parseEnvelope, playTimeText, readSlot, slotKey, writeSlot, type KeyValueStore } from '../src/game/camelot-saves'

const memory = (limit = Infinity): KeyValueStore & { data: Map<string, string> } => {
  const data = new Map<string, string>()
  return { data, getItem: key => data.get(key) ?? null, removeItem: key => { data.delete(key) }, setItem: (key, value) => { if (value.length > limit) throw new Error('quota'); data.set(key, value) } }
}
const played = () => { const city = initialCityState(); city.tick = 361; city.resources.wood = 77; city.won = true; const spot = (() => { for (let x = 0; x < 23; x += 1) for (let z = 0; z < 23; z += 1) if (checkPlacement(city, 'cottage', x, z).ok) return [x, z]; throw new Error('aucune parcelle') })(); city.buildings.push({ id: 900, kind: 'cottage', x: spot[0], z: spot[1] } as never); const story = { ...initialStory(), era: 3, flags: ['merlin-ecoute'], seen: ['table-ronde'] }; return { city, story } }

describe('sauvegardes', () => {
  it('un emplacement conserve la partie à l’identique, résumé compris', () => {
    const store = memory(), { city, story } = played()
    expect(writeSlot(store, 'slot2', makeEnvelope(city, story, 'Avant la Queste', new Date('2026-12-07T10:30:00Z'))).ok).toBe(true)
    const read = readSlot(store, 'slot2')
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.envelope.label).toBe('Avant la Queste')
    expect(read.envelope.summary.era).toBe(3)
    expect(read.envelope.summary.playMinutes).toBe(60)
    expect(read.envelope.city.tick).toBe(361)
    expect(read.envelope.city.resources.wood).toBe(77)
    expect(read.envelope.story.flags).toEqual(['merlin-ecoute'])
    const shape = (buildings: Array<{ kind: string; x: number; z: number }>) => JSON.stringify(buildings.map(building => [building.kind, building.x, building.z]))
    expect(shape(restoreCityState(JSON.stringify(read.envelope.city)).buildings)).toBe(shape(city.buildings))
    expect(shape(read.envelope.city.buildings)).toBe(shape(city.buildings))
  })

  it('une sauvegarde est une copie : continuer à jouer ne la modifie pas', () => {
    const { city, story } = played(), envelope = makeEnvelope(city, story, 'x')
    city.resources.wood = 5; story.flags.push('autre')
    expect(envelope.city.resources.wood).toBe(77)
    expect(envelope.story.flags).toEqual(['merlin-ecoute'])
  })

  it('rejette les fichiers qui ne sont pas des sauvegardes, avec une raison lisible', () => {
    for (const raw of [null, '', 'pas du json', '42', '{"format":"autre"}', JSON.stringify({ format: 'camelot-save', version: 99, city: {}, story: {} }), JSON.stringify({ format: 'camelot-save', version: 1 })]) {
      const result = parseEnvelope(raw)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.reason.length > 5).toBe(true)
    }
  })

  it('assainit un fichier trafiqué : ressources et tick restent dans des bornes saines', () => {
    const { city, story } = played(), envelope = makeEnvelope(city, story, 'trafiquée')
    const hacked = { ...envelope, city: { ...envelope.city, resources: { wood: 1e12, stone: -50, food: 'beaucoup', gold: 1e9 }, tick: -4 } }
    const result = parseEnvelope(JSON.stringify(hacked))
    expect(result.ok).toBe(true)
    if (!result.ok) return
    for (const value of Object.values(result.envelope.city.resources)) { expect(typeof value).toBe('number'); expect(value >= 0).toBe(true); expect(value < 1e7).toBe(true) }
    expect(result.envelope.summary.tick >= 0).toBe(true)
  })

  it('la liste présente cinq emplacements, vides ou pleins, et ignore un emplacement corrompu', () => {
    const store = memory(), { city, story } = played()
    expect(listSlots(store).map(slot => slot.id)).toEqual([...ALL_SLOTS])
    expect(listSlots(store).every(slot => slot.empty)).toBe(true)
    writeSlot(store, 'slot1', makeEnvelope(city, story, 'Un'))
    store.setItem(slotKey('slot3'), '{corrompu')
    const slots = listSlots(store)
    expect(slots.find(slot => slot.id === 'slot1')?.empty).toBe(false)
    expect(slots.find(slot => slot.id === 'slot3')?.empty).toBe(true)
    deleteSlot(store, 'slot1')
    expect(listSlots(store).find(slot => slot.id === 'slot1')?.empty).toBe(true)
  })

  it('l’autosauvegarde garde la précédente, et n’écrase jamais une bonne partie par une partie perdue', () => {
    const store = memory(), { city, story } = played()
    autosave(store, city, story, new Date('2026-12-07T10:00:00Z'))
    city.tick = 500
    autosave(store, city, story, new Date('2026-12-07T10:05:00Z'))
    const auto = readSlot(store, 'auto'), previous = readSlot(store, 'auto-prev')
    expect(auto.ok && auto.envelope.city.tick).toBe(500)
    expect(previous.ok && previous.envelope.city.tick).toBe(361)
    city.lost = 'discontent'; city.tick = 520
    expect(autosave(store, city, story).ok).toBe(false)
    const after = readSlot(store, 'auto')
    expect(after.ok && after.envelope.city.tick).toBe(500)
  })

  it('un stockage plein est signalé sans planter', () => {
    const { city, story } = played()
    const result = writeSlot(memory(50), 'slot1', makeEnvelope(city, story, 'trop gros'))
    expect(result.ok).toBe(false)
  })

  it('durées et noms de fichier lisibles', () => {
    expect(playTimeText(45)).toBe('45 min')
    expect(playTimeText(72)).toBe('1 h 12')
    expect(playTimeText(120)).toBe('2 h 00')
    const name = exportFileName(makeEnvelope(played().city, played().story, 'x', new Date('2026-12-07T10:00:00Z')))
    expect(name).toBe('camelot-chapitre-3-la-table-ronde-2026-12-07.json')
  })
})
