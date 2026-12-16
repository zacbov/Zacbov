/**
 * Régulateur de fluidité du décor. La résolution dynamique existante règle la netteté de l'image ; celui-ci règle le contenu de la scène
 * (arbres détaillés, ombres des arbres, rochers) quand l'ordinateur ne suit pas, en quelques dixièmes de seconde, et le rétablit si la machine a de la marge.
 * Logique pure : on lui donne la durée réelle de chaque image, il répond par un niveau d'allègement.
 */
export type SceneStep = { name: string; trees: number; treeShadows: boolean; rocks: number }
/** Niveau 0 : tout. Niveau 4 : les arbres détaillés disparaissent au profit des arbres simples. */
export const SCENE_STEPS: readonly SceneStep[] = [
  { name: 'complet', trees: 1, treeShadows: true, rocks: 1 },
  { name: 'léger', trees: 0.6, treeShadows: true, rocks: 1 },
  { name: 'économe', trees: 0.35, treeShadows: false, rocks: 0.7 },
  { name: 'minimal', trees: 0.15, treeShadows: false, rocks: 0.4 },
  { name: 'simple', trees: 0, treeShadows: false, rocks: 0.3 },
]
export const MAX_STEP = SCENE_STEPS.length - 1
/** À partir de ce niveau, on ne génère même plus les arbres détaillés au chargement. */
export const SKIP_GENERATION_STEP = 3
export const QUALITY_KEY = 'camelot.quality.v1'

export type GovernorResult = { step: number; changed: boolean; reason?: 'panne' | 'lent' | 'marge' }

export class SceneGovernor {
  step: number
  /** Niveau minimal d'allègement qu'un rétablissement raté nous interdit de quitter. */
  private floor = 0
  private frames: number[] = []
  private lastChange = -Infinity
  private lastDrop = -Infinity
  private lastRaise = -Infinity
  private slowRun = 0
  private fastSince = 0
  /** Réglage manuel du joueur : le régulateur ne touche plus à rien. */
  locked = false

  constructor(startStep = 0, private readonly startSeconds = 0, private readonly warmup = 2.5) {
    this.step = Math.max(0, Math.min(MAX_STEP, Math.round(startStep)))
  }

  /** `ms` : durée réelle de l'image (non plafonnée, au plus 2 s) ; `seconds` : horloge de la page. */
  push(ms: number, seconds: number): GovernorResult {
    if (this.locked || seconds - this.startSeconds < this.warmup) return { step: this.step, changed: false }
    const frame = Math.max(0, Math.min(2000, ms))
    this.frames.push(frame)
    if (this.frames.length > 30) this.frames.shift()
    // Panne : trois images de plus d'un quart de seconde d'affilée. On coupe les arbres détaillés tout de suite.
    this.slowRun = frame > 250 ? this.slowRun + 1 : 0
    if (this.slowRun >= 3 && this.step < MAX_STEP) return this.move(MAX_STEP, seconds, 'panne')
    if (seconds - this.lastChange < 1.2 || this.frames.length < 8) return { step: this.step, changed: false }
    const recent = this.frames.slice(-12), average = recent.reduce((sum, value) => sum + value, 0) / recent.length
    // Un pic isolé n'est pas une lenteur : il faut qu'au moins la moitié des dernières images dépasse 33 ms.
    const sustained = recent.filter(value => value > 33).length >= Math.ceil(recent.length / 2)
    if (sustained && average > 120 && this.step < MAX_STEP) return this.move(Math.min(MAX_STEP, this.step + 2), seconds, 'lent')
    if (sustained && average > 40 && this.step < MAX_STEP) return this.move(this.step + 1, seconds, 'lent')
    // Marge : 15 secondes sous 14 ms, et jamais juste après un allègement ; un rétablissement suivi d'un nouvel allègement fixe le plancher.
    if (average < 14) this.fastSince ||= seconds; else this.fastSince = 0
    if (this.step > this.floor && this.fastSince && seconds - this.fastSince >= 15 && seconds - this.lastDrop >= 30) return this.move(this.step - 1, seconds, 'marge')
    return { step: this.step, changed: false }
  }

  private move(step: number, seconds: number, reason: GovernorResult['reason']): GovernorResult {
    const from = this.step
    if (step > from) {
      // Un allègement qui suit de près un rétablissement : on s'interdit désormais de remonter plus haut.
      if (seconds - this.lastRaise < 40) this.floor = Math.max(this.floor, step)
      this.lastDrop = seconds
    } else this.lastRaise = seconds
    this.step = step
    this.lastChange = seconds
    this.fastSince = 0
    this.frames = []
    return { step, changed: step !== from, reason }
  }
}

export type KeyValueLike = { getItem(key: string): string | null; setItem(key: string, value: string): void }
/** Dernier niveau mémorisé (0 si rien, ou si la valeur est invalide). */
export function readSavedStep(store: KeyValueLike | null): number {
  try { const raw = store?.getItem(QUALITY_KEY); const parsed = raw ? JSON.parse(raw) as { step?: unknown } : null; return typeof parsed?.step === 'number' && Number.isFinite(parsed.step) ? Math.max(0, Math.min(MAX_STEP, Math.round(parsed.step))) : 0 } catch { return 0 }
}
export function writeSavedStep(store: KeyValueLike | null, step: number): void {
  try { store?.setItem(QUALITY_KEY, JSON.stringify({ step })) } catch { /* mémoire indisponible : le régulateur recommencera */ }
}
