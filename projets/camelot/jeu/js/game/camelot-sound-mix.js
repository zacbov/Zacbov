export const SOUND_KEY = 'camelot.sound.v1';
export const DEFAULT_SOUND = {
    muted: false,
    volume: 0.6,
    music: true
};
const clamp01 = (value)=>Math.max(0, Math.min(1, value));
export function sanitizeSound(raw) {
    const record = raw && typeof raw === 'object' ? raw : {};
    return {
        muted: record.muted === true,
        volume: typeof record.volume === 'number' && Number.isFinite(record.volume) ? clamp01(record.volume) : DEFAULT_SOUND.volume,
        music: record.music === false ? false : true
    };
}
export function ambientMix(input) {
    const day = clamp01(input.day), rain = clamp01(input.rain), snow = clamp01(input.snow);
    const warm = input.season === 0 || input.season === 1 ? 1 : input.season === 2 ? 0.35 : 0;
    const wind = clamp01(0.16 + (input.season === 3 ? 0.14 : 0) + rain * 0.18 + snow * 0.14);
    const birds = clamp01(warm * Math.max(0, day - 0.35) * 1.5 * (1 - rain * 0.85));
    const crickets = clamp01((input.season === 1 ? 1 : input.season === 0 || input.season === 2 ? 0.45 : 0) * Math.max(0, 0.45 - day) * 2.2 * (1 - rain));
    return {
        wind,
        birds,
        crickets,
        rain: clamp01(rain * 0.9),
        music: input.battle ? 0.15 : 1
    };
}
export const noteHz = (midi)=>440 * Math.pow(2, (midi - 69) / 12);
export const DORIAN = [
    0,
    2,
    3,
    5,
    7,
    9,
    10
];
export const TONIC = 50;
export const PROGRESSION = [
    [
        0,
        2,
        4
    ],
    [
        6,
        1,
        3
    ],
    [
        5,
        0,
        2
    ],
    [
        4,
        6,
        1
    ]
];
export function chordNotes(index) {
    const chord = PROGRESSION[(index % PROGRESSION.length + PROGRESSION.length) % PROGRESSION.length];
    return chord.map((degree, position)=>TONIC + DORIAN[degree % 7] + 12 * Math.floor(degree / 7) + (degree < chord[0] && position > 0 ? 12 : 0));
}
export const melodyNote = (degree)=>TONIC + 24 + DORIAN[(degree % 7 + 7) % 7];
