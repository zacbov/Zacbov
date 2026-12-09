export const HISTORY_LENGTH = 240;
export const HISTORY_KEY = 'camelot.history.v1';
const FIELDS = [
    'tick',
    'wood',
    'stone',
    'food',
    'gold',
    'pop',
    'hope',
    'anger'
];
export function recordSample(history, sample, max = HISTORY_LENGTH) {
    const last = history[history.length - 1];
    const next = last && last.tick === sample.tick ? [
        ...history.slice(0, -1),
        sample
    ] : [
        ...history,
        sample
    ];
    return next.length > max ? next.slice(next.length - max) : next;
}
export function sanitizeHistory(raw, max = HISTORY_LENGTH) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const item of raw){
        if (!item || typeof item !== 'object') continue;
        const record = item;
        if (!FIELDS.every((field)=>typeof record[field] === 'number' && Number.isFinite(record[field]))) continue;
        const sample = Object.fromEntries(FIELDS.map((field)=>[
                field,
                Math.max(-1e6, Math.min(1e6, record[field]))
            ]));
        if (out.length && sample.tick <= out[out.length - 1].tick) continue;
        out.push(sample);
    }
    return out.slice(Math.max(0, out.length - max));
}
export function seriesOf(history, field, window = 12) {
    const values = history.map((sample)=>sample[field]);
    if (!values.length) return {
        values: [],
        min: 0,
        max: 0,
        last: 0,
        change: 0
    };
    const last = values[values.length - 1], base = values[Math.max(0, values.length - 1 - window)];
    return {
        values,
        min: Math.min(...values),
        max: Math.max(...values),
        last,
        change: last - base
    };
}
export function sparkPath(values, width, height, pad = 2) {
    if (values.length < 2) return '';
    const min = Math.min(...values), max = Math.max(...values), span = max - min;
    const point = (value, index)=>{
        const x = pad + index / (values.length - 1) * (width - pad * 2);
        const y = span === 0 ? height / 2 : height - pad - (value - min) / span * (height - pad * 2);
        return `${x.toFixed(1)} ${y.toFixed(1)}`;
    };
    return values.map((value, index)=>`${index === 0 ? 'M' : 'L'}${point(value, index)}`).join(' ');
}
export function trendArrow(series) {
    const threshold = Math.max(1, (series.max - series.min) * 0.05);
    return series.change > threshold ? '▲' : series.change < -threshold ? '▼' : '▬';
}
