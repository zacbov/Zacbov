/** Mise en scène d'un assaut sur les remparts : logique pure (sans Three.js), pour rester testable. */
export type BattleMove = 'repos' | 'marche' | 'course' | 'attaque' | 'garde' | 'gisant'
export type Fighter = { side: 'defender' | 'attacker'; lane: number; delay: number; fall: number | null }
export type BattleSpec = { duration: number; angle: number; repelled: boolean; fighters: Fighter[] }
export type Pose = { radius: number; angle: number; move: BattleMove; facing: 'inward' | 'outward'; down: boolean }

/** Durée d'un assaut à l'écran, en secondes. */
export const BATTLE_SECONDS = 16
/** Rayons exprimés en fraction du rayon des remparts (1 = le mur). */
const START = 1.9, CONTACT = 1.12, FRONT = 0.9, FALLBACK = 0.55

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/**
 * Prépare la scène : `seated` chevaliers assis et `garrison` soldats défendent, des pillards en nombre proportionnel à `strength`
 * attaquent. Si l'assaut est repoussé, les pillards tombent ou fuient ; sinon les défenseurs reculent dans la cité.
 */
export function planBattle(options: { seated: number; garrison: number; strength: number; repelled: boolean; angle: number }, random: () => number = Math.random): BattleSpec {
  const defenders = clamp(Math.round(options.seated) + Math.min(4, Math.max(0, Math.round(options.garrison))), 2, 9)
  const attackers = clamp(Math.round(options.strength / 6), 3, 9)
  const fighters: Fighter[] = []
  for (let i = 0; i < defenders; i += 1) fighters.push({ side: 'defender', lane: i - (defenders - 1) / 2, delay: 0, fall: !options.repelled && i % 3 === 2 ? 0.8 + random() * 0.1 : null })
  for (let i = 0; i < attackers; i += 1) fighters.push({ side: 'attacker', lane: i - (attackers - 1) / 2, delay: random() * 0.12, fall: options.repelled ? 0.55 + random() * 0.3 : null })
  return { duration: BATTLE_SECONDS, angle: options.angle, repelled: options.repelled, fighters }
}

/** Pose d'un combattant au temps `t` (secondes depuis le début) ; `radius` en fraction du rayon des remparts. */
export function fighterPose(spec: BattleSpec, fighter: Fighter, t: number): Pose {
  const u = clamp(t / spec.duration - fighter.delay, 0, 1)
  const angle = spec.angle + fighter.lane * 0.11
  const attacker = fighter.side === 'attacker'
  const facing = attacker ? 'inward' : 'outward'
  const base = { angle, facing } as const
  if (fighter.fall !== null && u >= fighter.fall) {
    const at = attacker ? CONTACT : FRONT
    return { ...base, radius: at, move: 'gisant', down: true }
  }
  if (attacker) {
    if (u < 0.34) return { ...base, radius: START + (CONTACT - START) * (u / 0.34), move: 'course', down: false }
    if (!spec.repelled && u > 0.75) return { ...base, radius: CONTACT - (CONTACT - 0.8) * ((u - 0.75) / 0.25), move: 'marche', down: false }
    if (spec.repelled && u > 0.85) return { ...base, radius: CONTACT + (START - CONTACT) * ((u - 0.85) / 0.15), move: 'course', down: false }
    return { ...base, radius: CONTACT, move: 'attaque', down: false }
  }
  if (u < 0.2) return { ...base, radius: FRONT, move: 'garde', down: false }
  if (!spec.repelled && u > 0.75) return { ...base, radius: FRONT - (FRONT - FALLBACK) * ((u - 0.75) / 0.25), move: 'course', down: false }
  return { ...base, radius: FRONT, move: u < 0.85 || spec.repelled ? 'attaque' : 'garde', down: false }
}

/** Vrai quand la scène est terminée et peut disparaître. */
export const battleOver = (spec: BattleSpec, t: number): boolean => t >= spec.duration

/** Une flèche en vol : `radius` en fraction du rayon des remparts, `lift` entre 0 (au sol) et 1 (sommet de la trajectoire). */
export type ArrowFlight = { key: string; radius: number; angle: number; lift: number }

const VOLLEY_PERIOD = 1.6, FLIGHT_SECONDS = 0.85

/**
 * Flèches tirées par les défenseurs encore debout pendant la mêlée (de 8 % à 70 % de la scène), chacune sur une trajectoire en cloche
 * qui retombe vers l'assaillant de tête. `key` identifie une flèche d'une image à l'autre (pour estimer sa direction).
 */
export function arrowsInFlight(spec: BattleSpec, t: number): ArrowFlight[] {
  const u = t / spec.duration
  if (u < 0.08 || u > 0.7) return []
  const lead = spec.fighters.find(f => f.side === 'attacker')
  const landing = lead ? Math.max(CONTACT, fighterPose(spec, lead, t).radius) : CONTACT
  const flights: ArrowFlight[] = []
  let index = 0
  for (const fighter of spec.fighters) {
    if (fighter.side !== 'defender') continue
    index += 1
    if (fighterPose(spec, fighter, t).down) continue
    const local = t - 0.08 * spec.duration - ((index * 0.37) % VOLLEY_PERIOD)
    if (local < 0) continue
    const shot = Math.floor(local / VOLLEY_PERIOD), progress = (local - shot * VOLLEY_PERIOD) / FLIGHT_SECONDS
    if (progress >= 1) continue
    flights.push({ key: `${index}:${shot}`, radius: FRONT + (landing - FRONT) * progress, angle: spec.angle + fighter.lane * 0.11, lift: 4 * progress * (1 - progress) })
  }
  return flights
}
