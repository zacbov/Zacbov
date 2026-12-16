import { fbm, reliefHeight } from '../render/relief.js';
export const MODEL_KINDS = [
    'tree',
    'shrub',
    'rock',
    'flower'
];
export const DEFAULT_HEIGHT = {
    tree: 1.7,
    shrub: 0.55,
    rock: 0.5,
    flower: 0.22
};
export function parseManifest(raw) {
    const list = raw && typeof raw === 'object' ? raw.models : null;
    if (!Array.isArray(list)) return [];
    const entries = [];
    for (const item of list.slice(0, 64)){
        if (!item || typeof item !== 'object') continue;
        const record = item;
        if (typeof record.file !== 'string' || !/^[A-Za-z0-9_\-.]+\.glb$/i.test(record.file)) continue;
        const kind = MODEL_KINDS.find((candidate)=>candidate === record.kind);
        if (!kind) continue;
        const height = typeof record.height === 'number' && Number.isFinite(record.height) ? Math.max(0.05, Math.min(6, record.height)) : DEFAULT_HEIGHT[kind];
        const weight = typeof record.weight === 'number' && Number.isFinite(record.weight) ? Math.max(1, Math.min(10, Math.round(record.weight))) : 1;
        entries.push({
            file: record.file,
            name: typeof record.name === 'string' ? record.name.slice(0, 60) : record.file.replace(/\.glb$/i, ''),
            kind,
            height,
            weight
        });
    }
    return entries;
}
export function base64ToBytes(base64) {
    const text = atob(base64);
    const bytes = new Uint8Array(text.length);
    for(let i = 0; i < text.length; i += 1)bytes[i] = text.charCodeAt(i);
    return bytes;
}
const lcg = (seed)=>{
    let state = seed * 2654435761 + 97 >>> 0;
    return ()=>{
        state = state + 0x6d2b79f5 >>> 0;
        let t = state;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
};
export function assignVariants(entries, count, seed) {
    if (!entries.length) return [];
    const total = entries.reduce((sum, entry)=>sum + entry.weight, 0), random = lcg(seed + 5);
    return Array.from({
        length: count
    }, ()=>{
        let roll = random() * total;
        for(let i = 0; i < entries.length; i += 1){
            roll -= entries[i].weight;
            if (roll < 0) return i;
        }
        return entries.length - 1;
    });
}
export function scatterSpots(kind, flatRadius, half, seed, count) {
    const random = lcg(seed * 3 + MODEL_KINDS.indexOf(kind) * 101), spots = [];
    for(let attempt = 0; attempt < count * 14 && spots.length < count; attempt += 1){
        const x = (random() * 2 - 1) * (half.x - 1), z = (random() * 2 - 1) * (half.z - 1);
        if (Math.hypot(x, z) < flatRadius + 2.2) continue;
        const grove = fbm(x * 0.07 + 11, z * 0.07 + 4, seed + 4);
        const rocky = fbm(x * 0.05 - 7, z * 0.05 + 2, seed + 8);
        const accepted = kind === 'tree' ? grove > 0.52 + random() * 0.1 : kind === 'shrub' ? grove > 0.4 && grove < 0.62 : kind === 'rock' ? rocky > 0.58 : grove < 0.46;
        if (!accepted) continue;
        spots.push({
            x,
            y: reliefHeight(x, z, flatRadius, seed),
            z,
            scale: 0.75 + random() * 0.55,
            rotation: random() * Math.PI * 2
        });
    }
    return spots;
}
