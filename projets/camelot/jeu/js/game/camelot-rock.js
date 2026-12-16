export function mulberry(seed) {
    let state = seed * 2654435761 + 12345 >>> 0;
    return ()=>{
        state = state + 0x6d2b79f5 >>> 0;
        let t = state;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
export function rockPlanes(seed, fractures) {
    const random = mulberry(seed), count = Math.round(7 + 11 * Math.max(0, Math.min(1, fractures)));
    const planes = [];
    for(let i = 0; i < count; i += 1){
        const z = random() * 2 - 1, angle = random() * Math.PI * 2, ring = Math.sqrt(1 - z * z);
        planes.push({
            nx: ring * Math.cos(angle),
            ny: z,
            nz: ring * Math.sin(angle),
            offset: 0.72 + random() * 0.26
        });
    }
    return planes;
}
export function rockRadius(dx, dy, dz, planes, roundness) {
    const sharpness = 36 - 30 * Math.max(0, Math.min(1, roundness)), tolerance = 1e-3;
    let sum = Math.pow(1.05, -sharpness);
    for (const plane of planes){
        const dot = dx * plane.nx + dy * plane.ny + dz * plane.nz;
        const reach = dot > tolerance ? plane.offset / dot : 4;
        sum += Math.pow(Math.min(reach, 4), -sharpness);
    }
    return Math.pow(sum, -1 / sharpness);
}
export const strataTerrace = (y, layers)=>{
    if (layers <= 0.15) return 1;
    const steps = 7 + layers * 9, v = y * steps, step = Math.floor(v), frac = v - step;
    return 1 + layers * 0.045 * (Math.min(1, frac * 3) - 0.5);
};
export function noise3(x, y, z, seed) {
    const hash = (a, b, c)=>{
        const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + seed * 19.19) * 43758.5453;
        return h - Math.floor(h);
    };
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const fx = x - ix, fy = y - iy, fz = z - iz;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
    const lerp = (a, b, t)=>a + (b - a) * t;
    const layer = (zz)=>lerp(lerp(hash(ix, iy, zz), hash(ix + 1, iy, zz), sx), lerp(hash(ix, iy + 1, zz), hash(ix + 1, iy + 1, zz), sx), sy);
    return lerp(layer(iz), layer(iz + 1), sz);
}
export const hexToRgb = (hex)=>{
    const value = parseInt(hex.replace('#', ''), 16);
    return [
        (value >> 16 & 255) / 255,
        (value >> 8 & 255) / 255,
        (value & 255) / 255
    ];
};
const LICHEN = [
    0.52,
    0.6,
    0.32
];
export function rockColor(rock, x, y, z, ny, seed) {
    const matrix = hexToRgb(rock.matrix), mineral = hexToRgb(rock.mineral);
    const grain = noise3(x * 9, y * 9, z * 9, seed) * 0.55 + noise3(x * 22, y * 22, z * 22, seed + 1) * 0.45;
    let inclusion = 0;
    switch(rock.pattern){
        case 'granite':
        case 'diorite':
            inclusion = grain > 0.62 ? 0.75 : 0;
            break;
        case 'clasts':
            inclusion = noise3(x * 5, y * 5, z * 5, seed + 2) > 0.58 ? 0.9 : 0;
            break;
        case 'karst':
            inclusion = noise3(x * 4, y * 14, z * 4, seed + 3) > 0.6 ? 0.55 : 0;
            break;
        case 'flint':
            inclusion = grain > 0.7 ? 0.6 : 0;
            break;
        case 'schist':
            inclusion = Math.abs(noise3(x * 3, y * 3 + z * 2, z * 3, seed + 4) - 0.5) < 0.05 ? 1 : 0;
            break;
        case 'folds':
            inclusion = Math.sin((y + noise3(x * 3, 0, z * 3, seed) * 0.35) * 24) > 0.4 ? 0.7 : 0;
            break;
        case 'slate':
        case 'strata':
            inclusion = Math.sin(y * (rock.pattern === 'slate' ? 70 : 34) + noise3(x * 2, 0, z * 2, seed) * 2) > 0.55 ? 0.55 : 0;
            break;
        default:
            inclusion = grain > 0.8 ? 0.3 : 0;
    }
    const shade = 0.82 + grain * 0.3;
    const color = [
        matrix[0] * shade + (mineral[0] - matrix[0]) * inclusion,
        matrix[1] * shade + (mineral[1] - matrix[1]) * inclusion,
        matrix[2] * shade + (mineral[2] - matrix[2]) * inclusion
    ];
    const moss = rock.lichen * Math.max(0, ny - 0.15) * (0.5 + noise3(x * 6, y * 6, z * 6, seed + 7));
    const amount = Math.max(0, Math.min(0.85, (moss - 0.12) * 2.2));
    return [
        color[0] + (LICHEN[0] - color[0]) * amount,
        color[1] + (LICHEN[1] - color[1]) * amount,
        color[2] + (LICHEN[2] - color[2]) * amount
    ];
}
