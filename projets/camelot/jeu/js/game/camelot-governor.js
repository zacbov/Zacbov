export const SCENE_STEPS = [
    {
        name: 'complet',
        trees: 1,
        treeShadows: true,
        rocks: 1
    },
    {
        name: 'léger',
        trees: 0.6,
        treeShadows: true,
        rocks: 1
    },
    {
        name: 'économe',
        trees: 0.35,
        treeShadows: false,
        rocks: 0.7
    },
    {
        name: 'minimal',
        trees: 0.15,
        treeShadows: false,
        rocks: 0.4
    },
    {
        name: 'simple',
        trees: 0,
        treeShadows: false,
        rocks: 0.3
    }
];
export const MAX_STEP = SCENE_STEPS.length - 1;
export const SKIP_GENERATION_STEP = 3;
export const QUALITY_KEY = 'camelot.quality.v1';
export class SceneGovernor {
    startSeconds;
    warmup;
    step;
    floor = 0;
    frames = [];
    lastChange = -Infinity;
    lastDrop = -Infinity;
    lastRaise = -Infinity;
    slowRun = 0;
    fastSince = 0;
    locked = false;
    constructor(startStep = 0, startSeconds = 0, warmup = 2.5){
        this.startSeconds = startSeconds;
        this.warmup = warmup;
        this.step = Math.max(0, Math.min(MAX_STEP, Math.round(startStep)));
    }
    push(ms, seconds) {
        if (this.locked || seconds - this.startSeconds < this.warmup) return {
            step: this.step,
            changed: false
        };
        const frame = Math.max(0, Math.min(2000, ms));
        this.frames.push(frame);
        if (this.frames.length > 30) this.frames.shift();
        this.slowRun = frame > 250 ? this.slowRun + 1 : 0;
        if (this.slowRun >= 3 && this.step < MAX_STEP) return this.move(MAX_STEP, seconds, 'panne');
        if (seconds - this.lastChange < 1.2 || this.frames.length < 8) return {
            step: this.step,
            changed: false
        };
        const recent = this.frames.slice(-12), average = recent.reduce((sum, value)=>sum + value, 0) / recent.length;
        const sustained = recent.filter((value)=>value > 33).length >= Math.ceil(recent.length / 2);
        if (sustained && average > 120 && this.step < MAX_STEP) return this.move(Math.min(MAX_STEP, this.step + 2), seconds, 'lent');
        if (sustained && average > 40 && this.step < MAX_STEP) return this.move(this.step + 1, seconds, 'lent');
        if (average < 14) this.fastSince ||= seconds;
        else this.fastSince = 0;
        if (this.step > this.floor && this.fastSince && seconds - this.fastSince >= 15 && seconds - this.lastDrop >= 30) return this.move(this.step - 1, seconds, 'marge');
        return {
            step: this.step,
            changed: false
        };
    }
    move(step, seconds, reason) {
        const from = this.step;
        if (step > from) {
            if (seconds - this.lastRaise < 40) this.floor = Math.max(this.floor, step);
            this.lastDrop = seconds;
        } else this.lastRaise = seconds;
        this.step = step;
        this.lastChange = seconds;
        this.fastSince = 0;
        this.frames = [];
        return {
            step,
            changed: step !== from,
            reason
        };
    }
}
export function readSavedStep(store) {
    try {
        const raw = store?.getItem(QUALITY_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return typeof parsed?.step === 'number' && Number.isFinite(parsed.step) ? Math.max(0, Math.min(MAX_STEP, Math.round(parsed.step))) : 0;
    } catch  {
        return 0;
    }
}
export function writeSavedStep(store, step) {
    try {
        store?.setItem(QUALITY_KEY, JSON.stringify({
            step
        }));
    } catch  {}
}
