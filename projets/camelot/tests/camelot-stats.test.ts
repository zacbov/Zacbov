import { describe, expect, it } from 'vitest'
import { HISTORY_LENGTH, recordSample, sanitizeHistory, seriesOf, sparkPath, trendArrow, type Sample } from '../src/game/camelot-stats'

const sample = (tick: number, wood = 10): Sample => ({ tick, wood, stone: 5, food: 20, gold: 30, pop: 8, hope: 60, anger: 10 })

describe('courbes du royaume', () => {
  it('un relevé par cycle, borné aux plus récents', () => {
    let history: Sample[] = []
    for (let tick = 1; tick <= HISTORY_LENGTH + 50; tick += 1) history = recordSample(history, sample(tick))
    expect(history.length).toBe(HISTORY_LENGTH)
    expect(history[0].tick).toBe(51)
    const again = recordSample(history, sample(HISTORY_LENGTH + 50, 99))
    expect(again.length).toBe(HISTORY_LENGTH)
    expect(again[again.length - 1].wood).toBe(99)
  })

  it('un historique abîmé est assaini, sans relevé non croissant', () => {
    const raw = [sample(1), { tick: 'x' }, null, 4, sample(3), sample(2), { ...sample(5), wood: 1e12 }]
    const clean = sanitizeHistory(raw)
    expect(clean.map(item => item.tick)).toEqual([1, 3, 5])
    expect(clean[2].wood).toBe(1e6)
    expect(sanitizeHistory('rien')).toEqual([])
  })

  it('séries, tracés et tendances', () => {
    const history = [10, 12, 14, 20, 30].map((wood, index) => sample(index + 1, wood))
    const series = seriesOf(history, 'wood')
    expect(series.last).toBe(30)
    expect(series.min).toBe(10)
    expect(series.max).toBe(30)
    expect(trendArrow(series)).toBe('▲')
    expect(trendArrow(seriesOf(history.map(item => ({ ...item, wood: 7 })), 'wood'))).toBe('▬')
    expect(trendArrow(seriesOf([...history].reverse().map((item, index) => ({ ...item, tick: index + 1 })), 'wood'))).toBe('▼')
    const path = sparkPath(series.values, 100, 20)
    expect(path.startsWith('M')).toBe(true)
    expect(path.split('L').length).toBe(5)
    expect(sparkPath([5], 100, 20)).toBe('')
    expect(sparkPath([4, 4, 4], 100, 20)).toBe('M2.0 10.0 L50.0 10.0 L98.0 10.0')
    expect(seriesOf([], 'gold').last).toBe(0)
  })
})
