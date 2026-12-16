/** Mixage sonore de Camelot : règles pures (gains d'ambiance selon l'heure, la saison, la météo ; gammes de la musique). Le moteur audio est dans src/render/audio.ts. */
export type AmbientInputs = { day: number; season: number; rain: number; snow: number; battle: boolean }
export type AmbientMix = { wind: number; birds: number; crickets: number; rain: number; music: number }
export const SOUND_KEY = 'camelot.sound.v1'
export type SoundSettings = { muted: boolean; volume: number; music: boolean }
export const DEFAULT_SOUND: SoundSettings = { muted: false, volume: 0.6, music: true }

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value))

export function sanitizeSound(raw: unknown): SoundSettings {
  const record = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  return {
    muted: record.muted === true,
    volume: typeof record.volume === 'number' && Number.isFinite(record.volume) ? clamp01(record.volume) : DEFAULT_SOUND.volume,
    music: record.music === false ? false : true,
  }
}

/**
 * Gains de l'ambiance, entre 0 et 1 : du vent toujours (plus fort en hiver et sous la pluie), des oiseaux le jour au printemps et en été,
 * des grillons les nuits chaudes, de la pluie, et une musique qui s'efface pendant les combats.
 * `season` : 0 printemps, 1 été, 2 automne, 3 hiver ; `day` : 0 nuit noire, 1 plein jour.
 */
export function ambientMix(input: AmbientInputs): AmbientMix {
  const day = clamp01(input.day), rain = clamp01(input.rain), snow = clamp01(input.snow)
  const warm = input.season === 0 || input.season === 1 ? 1 : input.season === 2 ? 0.35 : 0
  const wind = clamp01(0.16 + (input.season === 3 ? 0.14 : 0) + rain * 0.18 + snow * 0.14)
  const birds = clamp01(warm * Math.max(0, day - 0.35) * 1.5 * (1 - rain * 0.85))
  const crickets = clamp01((input.season === 1 ? 1 : input.season === 0 || input.season === 2 ? 0.45 : 0) * Math.max(0, 0.45 - day) * 2.2 * (1 - rain))
  return { wind, birds, crickets, rain: clamp01(rain * 0.9), music: input.battle ? 0.15 : 1 }
}

/** Fréquence d'une note MIDI (la 440 Hz = 69). */
export const noteHz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12)

/** Mode dorien sur ré (D3 = 50) : la couleur de la musique, en demi-tons depuis la tonique. */
export const DORIAN = [0, 2, 3, 5, 7, 9, 10] as const
export const TONIC = 50
/** Accords de la boucle (degrés du mode, empilés par tierces) : ré mineur, do, si bémol-ish (VI), la mineur. */
export const PROGRESSION: ReadonlyArray<readonly number[]> = [[0, 2, 4], [6, 1, 3], [5, 0, 2], [4, 6, 1]]

/** Hauteurs MIDI d'un accord de la progression, en octave de pad (grave). */
export function chordNotes(index: number): number[] {
  const chord = PROGRESSION[((index % PROGRESSION.length) + PROGRESSION.length) % PROGRESSION.length]
  return chord.map((degree, position) => TONIC + DORIAN[degree % 7] + 12 * Math.floor(degree / 7) + (degree < chord[0] && position > 0 ? 12 : 0))
}

/** Note de mélodie : un degré du mode, dans l'octave au-dessus, pour les cordes pincées. */
export const melodyNote = (degree: number): number => TONIC + 24 + DORIAN[((degree % 7) + 7) % 7]
