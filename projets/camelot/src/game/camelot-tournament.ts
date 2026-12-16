import { hasRelic, isComplete, type CityState, type KnightId } from './camelot-rules'

/** Tournois aux lices : un chevalier assis à la Table affronte un rival ; la prouesse, la loyauté et les reliques décident. Logique pure (le hasard est injecté). */
export const TOURNAMENT_COST = { gold: 20, food: 15 } as const
/** Cycles à attendre entre deux tournois (4 minutes de jeu à vitesse normale). */
export const TOURNAMENT_COOLDOWN = 24

/** Prouesse des chevaliers, d'après leur réputation dans les textes (Lancelot, le meilleur chevalier du monde, avant Galaad). */
export const PROWESS: Readonly<Record<string, number>> = { lancelot: 96, galaad: 92, tristan: 90, gauvain: 88, perceval: 78, bohort: 76, yvain: 86, erec: 84, gareth: 82, pellinore: 80, bedivere: 72, keu: 62 }
export const prowessOf = (id: string): number => PROWESS[id] ?? 70

export type TournamentReason = 'hall' | 'gold' | 'food' | 'cooldown' | 'knight'
export function tournamentBlock(state: CityState, knight?: KnightId, seatedOk = true): TournamentReason | null {
  if (!state.buildings.some(building => building.kind === 'hall' && isComplete(building))) return 'hall'
  if ((state.tick ?? 0) - (state.lastTournament ?? -1e9) < TOURNAMENT_COOLDOWN) return 'cooldown'
  if (state.resources.gold < TOURNAMENT_COST.gold) return 'gold'
  if (state.resources.food < TOURNAMENT_COST.food) return 'food'
  if (knight !== undefined && !seatedOk) return 'knight'
  return null
}

export const TOURNAMENT_REASONS: Record<TournamentReason, string> = {
  hall: 'Il faut d’abord dresser la salle de la Table.',
  cooldown: 'Un tournoi a eu lieu il y a peu : les lices doivent se refaire.',
  gold: 'Pas assez de deniers pour les prix.',
  food: 'Pas assez de vivres pour le banquet.',
  knight: 'Ce chevalier ne siège pas à la Table.',
}

export type TournamentResult = 'triomphe' | 'victoire' | 'honorable' | 'blessure'
export type TournamentOutcome = { result: TournamentResult; score: number; rival: number; text: string; effects: { gold?: number; hope?: number; discontent?: number; honneur?: number; concorde?: number; loyalty: Partial<Record<KnightId, number>> } }

/** Résout un tournoi : `random` donne un nombre entre 0 et 1. Score du chevalier = prouesse + loyauté + reliques + chance ; rival = 55 à 90. */
export function resolveTournament(state: CityState, knight: KnightId, name: string, random: () => number): TournamentOutcome {
  const loyalty = state.knights[knight]?.loyalty ?? 50
  const score = prowessOf(knight) + (loyalty - 50) / 5 + (hasRelic(state, 'excalibur') ? 4 : 0) + (random() - 0.5) * 30
  const rival = 55 + random() * 35
  const gap = score - rival
  if (gap >= 18) return { result: 'triomphe', score, rival, text: `${name} désarçonne tous ses rivaux et reçoit la couronne du tournoi sous les acclamations.`, effects: { gold: 40, hope: 6, honneur: 8, concorde: 3, loyalty: { [knight]: 6 } } }
  if (gap >= 0) return { result: 'victoire', score, rival, text: `${name} remporte la finale d’une courte tête. La foule applaudit longtemps.`, effects: { gold: 25, hope: 4, honneur: 5, loyalty: { [knight]: 3 } } }
  if (gap >= -15) return { result: 'honorable', score, rival, text: `${name} s’incline en finale après un beau combat. On le salue autant que le vainqueur.`, effects: { gold: 10, hope: 2, honneur: 2, loyalty: { [knight]: -1 } } }
  return { result: 'blessure', score, rival, text: `${name} tombe dès les premières passes et se relève blessé dans son orgueil. Quelques rires, vite étouffés.`, effects: { hope: -1, discontent: 1, honneur: -2, loyalty: { [knight]: -6 } } }
}
