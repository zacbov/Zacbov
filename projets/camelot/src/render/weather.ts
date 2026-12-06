/** Météo aléatoire : logique pure (sans Three.js). Le temps change rarement, par transitions douces de six secondes. */
export type WeatherKind = 'clair' | 'pluie' | 'neige'
export type WeatherState = { kind: WeatherKind; next: WeatherKind; intensity: number; timer: number }

export const initialWeather = (): WeatherState => ({ kind: 'clair', next: 'clair', intensity: 0, timer: 80 })

/** Probabilités du prochain temps selon la saison (0 printemps, 1 été, 2 automne, 3 hiver). */
export function weatherOdds(season: number): Record<WeatherKind, number> {
  return [
    { clair: 0.6, pluie: 0.4, neige: 0 },
    { clair: 0.8, pluie: 0.2, neige: 0 },
    { clair: 0.55, pluie: 0.45, neige: 0 },
    { clair: 0.45, pluie: 0.05, neige: 0.5 },
  ][Math.max(0, Math.min(3, Math.floor(season)))]
}

const duration = (kind: WeatherKind, random: () => number): number =>
  kind === 'clair' ? 100 + random() * 160 : kind === 'pluie' ? 50 + random() * 70 : 70 + random() * 90

/** Fait avancer la météo de `dt` secondes. `forced` impose un temps (débogage, ?meteo=). */
export function stepWeather(state: WeatherState, dt: number, season: number, random: () => number, forced: WeatherKind | null = null): WeatherState {
  let { kind, next, intensity, timer } = state
  if (forced) next = forced
  else if (kind === next) {
    timer -= dt
    if (timer <= 0) {
      const odds = weatherOdds(season), roll = random()
      next = roll < odds.clair ? 'clair' : roll < odds.clair + odds.pluie ? 'pluie' : 'neige'
      if (next === kind) timer = duration(kind, random)
    }
  }
  const rate = dt / 6
  if (kind !== next) {
    intensity = Math.max(0, intensity - rate)
    if (intensity === 0) { kind = next; timer = duration(kind, random) }
  } else {
    intensity = kind === 'clair' ? 0 : Math.min(1, intensity + rate)
  }
  return { kind, next, intensity, timer }
}
