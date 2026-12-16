import { describe, expect, it } from 'vitest'
import { DEFAULT_SOUND, DORIAN, ambientMix, chordNotes, melodyNote, noteHz, sanitizeSound } from '../src/game/camelot-sound-mix'

describe('mixage sonore', () => {
  it('oiseaux le jour au printemps, grillons les nuits d’été, rien l’hiver', () => {
    const spring = ambientMix({ day: 1, season: 0, rain: 0, snow: 0, battle: false })
    const summerNight = ambientMix({ day: 0.1, season: 1, rain: 0, snow: 0, battle: false })
    const winterDay = ambientMix({ day: 1, season: 3, rain: 0, snow: 0.6, battle: false })
    expect(spring.birds > 0.5 && spring.crickets === 0).toBe(true)
    expect(summerNight.crickets > 0.5 && summerNight.birds === 0).toBe(true)
    expect(winterDay.birds === 0 && winterDay.crickets === 0 && winterDay.wind > spring.wind).toBe(true)
  })

  it('la pluie couvre les oiseaux et les grillons, renforce le vent ; la musique s’efface en bataille', () => {
    const dry = ambientMix({ day: 1, season: 1, rain: 0, snow: 0, battle: false })
    const wet = ambientMix({ day: 1, season: 1, rain: 1, snow: 0, battle: false })
    expect(wet.rain > 0.5 && dry.rain === 0).toBe(true)
    expect(wet.birds < dry.birds / 3).toBe(true)
    expect(wet.wind > dry.wind).toBe(true)
    expect(ambientMix({ day: 1, season: 1, rain: 0, snow: 0, battle: true }).music < 0.3).toBe(true)
  })

  it('tous les gains restent entre 0 et 1, pour toutes les entrées', () => {
    for (const day of [-1, 0, 0.5, 1, 4]) for (const season of [0, 1, 2, 3]) for (const rain of [0, 0.5, 1, 3]) {
      for (const gain of Object.values(ambientMix({ day, season, rain, snow: rain, battle: rain > 1 }))) expect(gain >= 0 && gain <= 1).toBe(true)
    }
  })

  it('la musique reste dans le mode dorien et dans une tessiture douce', () => {
    expect(Math.round(noteHz(69))).toBe(440)
    for (let i = 0; i < 4; i += 1) {
      const notes = chordNotes(i)
      expect(notes.length).toBe(3)
      for (const note of notes) { const pitch = (note - 50) % 12; expect(DORIAN.some(step => step === ((pitch + 12) % 12))).toBe(true); expect(note >= 45 && note <= 80).toBe(true) }
    }
    expect(chordNotes(4)).toEqual(chordNotes(0))
    for (let degree = -3; degree < 10; degree += 1) expect(melodyNote(degree) >= 74 && melodyNote(degree) <= 86).toBe(true)
  })

  it('les réglages abîmés sont assainis', () => {
    expect(sanitizeSound(null)).toEqual(DEFAULT_SOUND)
    expect(sanitizeSound({ muted: true, volume: 7, music: false })).toEqual({ muted: true, volume: 1, music: false })
    expect(sanitizeSound({ muted: 'oui', volume: 'fort' }).volume).toBe(DEFAULT_SOUND.volume)
  })
})
