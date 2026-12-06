const hash = (x, y, seed)=>{
    const h = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return h - Math.floor(h);
};
const smooth = (t)=>t * t * (3 - 2 * t);
const clamp01 = (value)=>Math.max(0, Math.min(1, value));
export function valueNoise(x, y, seed = 0) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
    const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
export function fbm(x, y, seed = 0) {
    return valueNoise(x, y, seed) * 0.57 + valueNoise(x * 2.1, y * 2.1, seed + 1) * 0.29 + valueNoise(x * 4.3, y * 4.3, seed + 2) * 0.14;
}
export const RELIEF_MAX = 2.4;
export function reliefHeight(x, z, flatRadius, seed = 0, ramp = 10) {
    const outside = Math.hypot(x, z) - flatRadius;
    if (outside <= 1e-6) return 0;
    const rise = smooth(clamp01(outside / ramp));
    const hills = fbm(x * 0.09 + 5, z * 0.09 - 3, seed);
    return rise * Math.min(1, Math.max(0, (hills - 0.28) * 1.9)) * RELIEF_MAX;
}
export function reliefTint(height, x, z, seed = 0) {
    const lift = clamp01(height / RELIEF_MAX), patch = fbm(x * 0.35, z * 0.35, seed + 9) - 0.5;
    return [
        0.9 + 0.2 * lift + 0.1 * patch,
        0.94 + 0.1 * lift + 0.12 * patch,
        0.88 + 0.04 * lift - 0.06 * patch
    ];
}
export function sceneryTrees(flatRadius, half, seed, count) {
    let state = seed * 2654435761 + 12345 >>> 0;
    const random = ()=>{
        state = state + 0x6d2b79f5 >>> 0;
        let t = state;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    const trees = [];
    for(let attempt = 0; attempt < count * 12 && trees.length < count; attempt += 1){
        const x = (random() * 2 - 1) * (half.x - 1), z = (random() * 2 - 1) * (half.z - 1);
        if (Math.hypot(x, z) < flatRadius + 2.5) continue;
        const grove = fbm(x * 0.07 + 11, z * 0.07 + 4, seed + 4);
        if (grove < 0.5 + random() * 0.12) continue;
        const y = reliefHeight(x, z, flatRadius, seed);
        trees.push({
            x,
            z,
            y,
            scale: 0.8 + random() * 0.9,
            tone: random(),
            pine: grove > 0.62 && random() < 0.6
        });
    }
    return trees;
}
