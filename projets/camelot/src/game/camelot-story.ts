import { countBuildings, population, type KnightId, type BuildingId, type CityState, type Resources } from './camelot-rules'

export const STORY_SAVE_KEY = 'camelot.story.v1'
/** Intervalle entre deux événements, en secondes de jeu : les 100 événements s'étalent sur toute la campagne. */
export const STORY_TICK_SECONDS = 36

export type Gauges = { honneur: number; piete: number; concorde: number }
export type StoryState = { era: number; gauges: Gauges; flags: string[]; seen: string[]; ending?: string }
/** `flag` accepte plusieurs drapeaux séparés par des virgules ; `ending: 'auto'` déclenche la fin du jeu. */
export type Effects = Partial<Resources & Gauges> & { flag?: string; era?: number; loyalty?: Partial<Record<KnightId, number>>; fall?: KnightId; hope?: number; discontent?: number; refugees?: number; relic?: string; merlin?: number; relation?: Record<string, number>; ending?: string }
export type StoryChoice = { label: string; result: string; effects: Effects }
export type StoryEvent = {
  id: string; volume: string; era: number; title: string; text: string
  requires?: { buildings?: Partial<Record<BuildingId, number>>; flags?: string[]; notFlags?: string[]; seen?: string[] }
  choices: StoryChoice[]
}

const RESOURCES = ['wood', 'stone', 'food', 'gold'] as const
const GAUGES = ['honneur', 'piete', 'concorde'] as const
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export const ENDINGS = ['sarras', 'avalon', 'apaise', 'usurpation', 'salesbieres']
/** Les cinq volumes du cycle, comme cinq chapitres de la partie. */
export const CHAPTERS = [
  { volume: 'Estoire del Saint Graal', title: 'Les premières pierres', goal: 'Achever une scierie, une carrière, une ferme et quatre chaumières, puis laisser mûrir le règne.' },
  { volume: 'Estoire de Merlin', title: 'Le donjon d’Arthur', goal: 'Achever le donjon (Lancelot), un marché et 30 habitants, puis laisser mûrir le règne.' },
  { volume: 'Lancelot en prose', title: 'La Table Ronde', goal: 'Achever la cathédrale (Galaad), une taverne, la salle de la Table et 60 habitants, puis laisser mûrir le règne.' },
  { volume: 'Queste del Saint Graal', title: 'La Queste', goal: 'Mener la Queste du Graal à son terme, puis laisser mûrir le règne.' },
  { volume: 'Mort le Roi Artu', title: 'Le crépuscule', goal: 'Traverser la chute du royaume jusqu’à Salesbières.' },
] as const
/**
 * Cycle (10 s de jeu à vitesse ×1) avant lequel un chapitre ne peut pas s'ouvrir : même une cité bâtie en hâte doit laisser mûrir son règne.
 * Une partie dure au moins ENDING_MIN_TICK cycles (90 min à vitesse normale ; 45 min à ×2).
 */
export const CHAPTER_MIN_TICK: Readonly<Record<number, number>> = { 2: 50, 3: 180, 4: 320, 5: 450 }
export const ENDING_MIN_TICK = 540
export const CYCLE_SECONDS = 10

/**
 * Terre gaste (0 à 100) : à partir du chapitre 4, la blessure du Roi Pêcheur dessèche le pays et les terres cultivées rendent jusqu'à moitié moins.
 * Elle croît pendant vingt minutes de jeu, chaque épisode qui soulage le royaume (drapeaux « soulage-… ») la réduit de 20 points, et la fin de la Queste la guérit.
 */
export function wastelandLevel(story: StoryState, city: CityState): number {
  if (story.era < 4 || story.flags.includes('queste-achevee')) return 0
  const growth = Math.max(0.15, Math.min(1, ((city.tick ?? 0) - (CHAPTER_MIN_TICK[4] ?? 0)) / 120))
  const relief = story.flags.filter(flag => flag.startsWith('soulage-')).length
  return Math.round(Math.max(0, Math.min(1, growth - 0.2 * relief)) * 100)
}

export type Objective = { label: string; done: boolean; note?: string }

/** Objectifs du chapitre courant, dans l'ordre ; le dernier est le temps de maturation avant le chapitre suivant. */
export function objectivesFor(story: StoryState, city: CityState): Objective[] {
  const has = (kind: BuildingId, label: string, count = 1): Objective => ({ label, done: countBuildings(city, kind) >= count })
  const people = (count: number): Objective => ({ label: `Atteindre ${count} habitants`, done: population(city) >= count, note: `${population(city)}/${count}` })
  const tick = city.tick ?? 0
  const gate = (era: number): Objective => {
    const left = Math.max(0, (CHAPTER_MIN_TICK[era] ?? 0) - tick)
    return { label: 'Laisser mûrir le règne', done: left === 0, note: left ? `≈ ${Math.ceil((left * CYCLE_SECONDS) / 60)} min` : undefined }
  }
  switch (story.era) {
    case 1: return [has('sawmill', 'Établir une scierie'), has('quarry', 'Ouvrir une carrière'), has('farm', 'Cultiver une ferme'), has('cottage', 'Bâtir quatre chaumières', 4), gate(2)]
    case 2: return [has('keep', 'Ériger le donjon'), has('market', 'Ouvrir un marché'), people(30), gate(3)]
    case 3: return [has('cathedral', 'Élever la cathédrale'), has('tavern', 'Ouvrir une taverne'), has('hall', 'Dresser la salle de la Table'), people(60), gate(4)]
    case 4: return [{ label: 'Mener la Queste du Graal à son terme', done: story.flags.includes('queste-achevee') }, gate(5)]
    default: return [{ label: 'Traverser la chute du royaume', done: !!story.ending }]
  }
}

/** Passe au chapitre suivant quand tous les objectifs du chapitre courant sont atteints (le dernier chapitre ne s'achève que par la fin du règne). */
export function advanceChapter(story: StoryState, city: CityState): StoryState {
  if (story.era >= CHAPTERS.length) return story
  return objectivesFor(story, city).every(objective => objective.done) ? { ...story, era: story.era + 1 } : story
}
export type EndingId = 'sarras' | 'avalon' | 'apaise' | 'usurpation' | 'salesbieres'
/**
 * Les cinq fins, de la plus haute à la plus sombre : Sarras (Galaad et le Graal montent au ciel : Graal trouvé, vérité dite, grande piété et concorde),
 * Avalon (le roi blessé guéri), un règne apaisé, l'usurpation de Mordred (honneur et concorde effondrés), Salesbières.
 */
export function endingFor(story: StoryState): EndingId {
  const found = story.flags.includes('graal-trouve'), truth = story.flags.includes('verite-dite')
  if (found && truth && story.gauges.piete >= 80 && story.gauges.concorde >= 55) return 'sarras'
  if (found && truth && story.gauges.piete >= 60) return 'avalon'
  if (story.gauges.concorde >= 65 && !story.flags.includes('rumeur-etouffee')) return 'apaise'
  if (story.gauges.honneur < 35 && story.gauges.concorde < 35) return 'usurpation'
  return 'salesbieres'
}

export const LEGACY_KEY = 'camelot.legacy.v1'
/** Relique de l'héritage : celle qu'un nouveau règne recevra (le roi qui reviendra), la plus précieuse d'abord. */
export const LEGACY_ORDER = ['graal', 'excalibur', 'fourreau', 'lance', 'harpe'] as const
export const legacyRelic = (relics: readonly string[]): string | null => LEGACY_ORDER.find(id => relics.includes(id)) ?? null

export const initialStory = (): StoryState => ({ era: 1, gauges: { honneur: 50, piete: 50, concorde: 50 }, flags: [], seen: [] })

export function isEligible(event: StoryEvent, story: StoryState, city: CityState): boolean {
  if (story.seen.includes(event.id) || event.era > story.era) return false
  if (event.choices.some(choice => choice.effects.ending) && (city.tick ?? 0) < ENDING_MIN_TICK) return false
  const need = event.requires ?? {}
  return Object.entries(need.buildings ?? {}).every(([kind, count]) => countBuildings(city, kind as BuildingId) >= (count ?? 0))
    && (need.flags ?? []).every(flag => story.flags.includes(flag))
    && (need.seen ?? []).every(id => story.seen.includes(id))
    && !(need.notFlags ?? []).some(flag => story.flags.includes(flag))
}

/** Tire un événement du chapitre courant ; s'il n'en reste aucun, une rumeur du chapitre suivant évite le silence. */
export function pickEvent(events: StoryEvent[], story: StoryState, city: CityState, random = Math.random): StoryEvent | null {
  for (const era of [story.era, story.era + 1]) {
    const pool = events.filter(event => isEligible(event, { ...story, era }, city))
    if (pool.length) return pool[Math.floor(random() * pool.length)]
  }
  return null
}

/** Un choix est jouable si les réserves couvrent ses coûts. */
export function canChoose(choice: StoryChoice, resources: Resources): boolean {
  return RESOURCES.every(resource => resources[resource] + (choice.effects[resource] ?? 0) >= 0)
}

export function applyChoice(event: StoryEvent, choice: StoryChoice, resources: Resources, story: StoryState): { resources: Resources; story: StoryState } {
  const nextResources = { ...resources }
  for (const resource of RESOURCES) nextResources[resource] = clamp(resources[resource] + (choice.effects[resource] ?? 0), 0, 999)
  const gauges = { ...story.gauges }
  for (const gauge of GAUGES) gauges[gauge] = clamp(gauges[gauge] + (choice.effects[gauge] ?? 0), 0, 100)
  const flags = [...new Set([...story.flags, ...(choice.effects.flag ?? '').split(',').filter(Boolean)])]
  const next: StoryState = { era: Math.max(story.era, choice.effects.era ?? 0), gauges, flags, seen: [...story.seen, event.id] }
  if (choice.effects.ending) next.ending = endingFor(next)
  else if (story.ending) next.ending = story.ending
  return { resources: nextResources, story: next }
}

export function restoreStory(raw: string | null): StoryState {
  const fallback = initialStory()
  try {
    const data = JSON.parse(raw ?? 'null') as Partial<StoryState> | null
    if (!data || typeof data !== 'object') return fallback
    const gauges = { ...fallback.gauges }
    for (const gauge of GAUGES) {
      const value = (data.gauges as Record<string, unknown> | undefined)?.[gauge]
      if (typeof value === 'number' && Number.isFinite(value)) gauges[gauge] = clamp(Math.round(value), 0, 100)
    }
    const strings = (list: unknown) => Array.isArray(list) ? list.filter((item): item is string => typeof item === 'string') : []
    return { era: clamp(Number.isInteger(data.era) ? data.era! : 1, 1, 5), gauges, flags: strings(data.flags), seen: strings(data.seen), ...(typeof data.ending === 'string' && ENDINGS.includes(data.ending) ? { ending: data.ending } : {}) }
  } catch { return fallback }
}
