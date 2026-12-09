/** Courbes du royaume : un relevé par cycle, conservé sur 240 cycles (40 minutes de jeu à vitesse normale). Logique pure. */
export type Sample = { tick: number; wood: number; stone: number; food: number; gold: number; pop: number; hope: number; anger: number }
export const HISTORY_LENGTH = 240
export const HISTORY_KEY = 'camelot.history.v1'
const FIELDS: ReadonlyArray<keyof Sample> = ['tick', 'wood', 'stone', 'food', 'gold', 'pop', 'hope', 'anger']

/** Ajoute un relevé (le même cycle ne s'enregistre qu'une fois) et garde les plus récents. */
export function recordSample(history: readonly Sample[], sample: Sample, max = HISTORY_LENGTH): Sample[] {
  const last = history[history.length - 1]
  const next = last && last.tick === sample.tick ? [...history.slice(0, -1), sample] : [...history, sample]
  return next.length > max ? next.slice(next.length - max) : next
}

/** Relit un historique enregistré : rien d'invalide n'entre, les relevés non croissants sont écartés. */
export function sanitizeHistory(raw: unknown, max = HISTORY_LENGTH): Sample[] {
  if (!Array.isArray(raw)) return []
  const out: Sample[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (!FIELDS.every(field => typeof record[field] === 'number' && Number.isFinite(record[field] as number))) continue
    const sample = Object.fromEntries(FIELDS.map(field => [field, Math.max(-1e6, Math.min(1e6, record[field] as number))])) as Sample
    if (out.length && sample.tick <= out[out.length - 1].tick) continue
    out.push(sample)
  }
  return out.slice(Math.max(0, out.length - max))
}

export type Series = { values: number[]; min: number; max: number; last: number; change: number }

/** Une série pour une courbe, avec sa variation sur les derniers `window` relevés. */
export function seriesOf(history: readonly Sample[], field: Exclude<keyof Sample, 'tick'>, window = 12): Series {
  const values = history.map(sample => sample[field])
  if (!values.length) return { values: [], min: 0, max: 0, last: 0, change: 0 }
  const last = values[values.length - 1], base = values[Math.max(0, values.length - 1 - window)]
  return { values, min: Math.min(...values), max: Math.max(...values), last, change: last - base }
}

/** Tracé SVG (attribut `d`) d'une série dans une boîte w × h ; une série plate est une ligne au milieu. */
export function sparkPath(values: readonly number[], width: number, height: number, pad = 2): string {
  if (values.length < 2) return ''
  const min = Math.min(...values), max = Math.max(...values), span = max - min
  const point = (value: number, index: number) => {
    const x = pad + (index / (values.length - 1)) * (width - pad * 2)
    const y = span === 0 ? height / 2 : height - pad - ((value - min) / span) * (height - pad * 2)
    return `${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return values.map((value, index) => `${index === 0 ? 'M' : 'L'}${point(value, index)}`).join(' ')
}

/** Flèche de tendance : hausse, baisse ou stable (seuil d'un relevé sur vingt de l'amplitude). */
export function trendArrow(series: Series): '▲' | '▼' | '▬' {
  const threshold = Math.max(1, (series.max - series.min) * 0.05)
  return series.change > threshold ? '▲' : series.change < -threshold ? '▼' : '▬'
}
