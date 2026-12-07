import { population, restoreCityState, type CityState } from './camelot-rules'
import { CHAPTERS, CYCLE_SECONDS, restoreStory, type StoryState } from './camelot-story'

/** Sauvegardes de Camelot : emplacements nommés, autosauvegarde en deux exemplaires, export et import de fichier. Logique pure : le stockage est injecté. */
export const SAVE_FORMAT = 'camelot-save'
export const SAVE_VERSION = 1
export const SLOT_IDS = ['slot1', 'slot2', 'slot3'] as const
export const AUTO_IDS = ['auto', 'auto-prev'] as const
export const ALL_SLOTS = [...AUTO_IDS, ...SLOT_IDS] as const
export type SlotId = (typeof ALL_SLOTS)[number]
export const isSlotId = (value: unknown): value is SlotId => (ALL_SLOTS as readonly unknown[]).includes(value)
export const slotKey = (id: SlotId): string => `camelot.save.${id}.v${SAVE_VERSION}`

/** Interface minimale de localStorage (permet de tester sans navigateur). */
export type KeyValueStore = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }

export type SaveSummary = { era: number; chapter: string; population: number; tick: number; playMinutes: number; lost: boolean }
export type SaveEnvelope = { format: typeof SAVE_FORMAT; version: number; savedAt: string; label: string; summary: SaveSummary; city: CityState; story: StoryState }
export type SlotInfo = { id: SlotId; empty: boolean; label?: string; savedAt?: string; summary?: SaveSummary }

export function summarize(city: CityState, story: StoryState): SaveSummary {
  const tick = Math.max(0, Math.floor(city.tick ?? 0))
  return { era: story.era, chapter: CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, story.era - 1))].title, population: population(city), tick, playMinutes: Math.floor((tick * CYCLE_SECONDS) / 60), lost: !!city.lost }
}

/** Copie profonde du monde à l'instant t, prête à être écrite. */
export function makeEnvelope(city: CityState, story: StoryState, label: string, now = new Date()): SaveEnvelope {
  return { format: SAVE_FORMAT, version: SAVE_VERSION, savedAt: now.toISOString(), label: label.slice(0, 60), summary: summarize(city, story), city: JSON.parse(JSON.stringify(city)), story: JSON.parse(JSON.stringify(story)) }
}

export type ParseResult = { ok: true; envelope: SaveEnvelope } | { ok: false; reason: string }

/** Lit et assainit une sauvegarde (fichier importé ou emplacement) : rien d'invalide n'entre dans le jeu. */
export function parseEnvelope(raw: string | null): ParseResult {
  if (!raw) return { ok: false, reason: 'Sauvegarde vide.' }
  if (raw.length > 5_000_000) return { ok: false, reason: 'Fichier trop volumineux pour une sauvegarde de Camelot.' }
  let data: unknown
  try { data = JSON.parse(raw) } catch { return { ok: false, reason: 'Ce fichier n’est pas une sauvegarde lisible.' } }
  if (!data || typeof data !== 'object') return { ok: false, reason: 'Ce fichier n’est pas une sauvegarde de Camelot.' }
  const record = data as Record<string, unknown>
  if (record.format !== SAVE_FORMAT) return { ok: false, reason: 'Ce fichier n’est pas une sauvegarde de Camelot.' }
  if (typeof record.version !== 'number' || record.version > SAVE_VERSION) return { ok: false, reason: 'Cette sauvegarde vient d’une version plus récente du jeu.' }
  if (!record.city || typeof record.city !== 'object' || !record.story || typeof record.story !== 'object') return { ok: false, reason: 'Sauvegarde incomplète.' }
  const city = restoreCityState(JSON.stringify(record.city)), story = restoreStory(JSON.stringify(record.story))
  const savedAt = typeof record.savedAt === 'string' && !Number.isNaN(Date.parse(record.savedAt)) ? record.savedAt : new Date(0).toISOString()
  const label = typeof record.label === 'string' ? record.label.slice(0, 60) : ''
  return { ok: true, envelope: { format: SAVE_FORMAT, version: SAVE_VERSION, savedAt, label, summary: summarize(city, story), city, story } }
}

export function writeSlot(store: KeyValueStore, id: SlotId, envelope: SaveEnvelope): { ok: true } | { ok: false; reason: string } {
  try { store.setItem(slotKey(id), JSON.stringify(envelope)); return { ok: true } } catch { return { ok: false, reason: 'Le stockage du navigateur est plein ou indisponible.' } }
}

export function readSlot(store: KeyValueStore, id: SlotId): ParseResult {
  try { return parseEnvelope(store.getItem(slotKey(id))) } catch { return { ok: false, reason: 'Stockage indisponible.' } }
}

export function deleteSlot(store: KeyValueStore, id: SlotId): void {
  try { store.removeItem(slotKey(id)) } catch { /* stockage indisponible : rien à effacer */ }
}

/** Les cinq emplacements dans l'ordre d'affichage, vides ou non. Un emplacement illisible est présenté comme vide. */
export function listSlots(store: KeyValueStore): SlotInfo[] {
  return ALL_SLOTS.map(id => {
    const read = readSlot(store, id)
    return read.ok ? { id, empty: false, label: read.envelope.label, savedAt: read.envelope.savedAt, summary: read.envelope.summary } : { id, empty: true }
  })
}

/**
 * Autosauvegarde à deux exemplaires : l'ancien « auto » devient « auto-prev » avant d'être remplacé, pour pouvoir revenir en arrière
 * si la dernière autosauvegarde est mauvaise. Une partie perdue n'est jamais autosauvegardée.
 */
export function autosave(store: KeyValueStore, city: CityState, story: StoryState, now = new Date()): { ok: boolean; reason?: string } {
  if (city.lost) return { ok: false, reason: 'partie perdue' }
  const previous = readSlot(store, 'auto')
  if (previous.ok) writeSlot(store, 'auto-prev', previous.envelope)
  return writeSlot(store, 'auto', makeEnvelope(city, story, 'Autosauvegarde', now))
}

export const slotName = (id: SlotId): string => id === 'auto' ? 'Autosauvegarde' : id === 'auto-prev' ? 'Autosauvegarde précédente' : `Emplacement ${id.slice(4)}`

/** « 1 h 12 », « 45 min » : durée de jeu à vitesse normale. */
export const playTimeText = (minutes: number): string => minutes >= 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`

/** Nom de fichier d'export : chapitre, durée de jeu et date. */
export function exportFileName(envelope: SaveEnvelope): string {
  const slug = envelope.summary.chapter.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `camelot-chapitre-${envelope.summary.era}-${slug}-${envelope.savedAt.slice(0, 10)}.json`
}
