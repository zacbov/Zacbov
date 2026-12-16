import { DEFAULT_SOUND, SOUND_KEY, ambientMix, chordNotes, melodyNote, noteHz, sanitizeSound } from '../game/camelot-sound-mix.js';
export class GameAudio {
    ctx = null;
    master = null;
    sfxBus = null;
    musicBus = null;
    layers = {
        wind: null,
        birds: null,
        crickets: null,
        rain: null
    };
    noise = null;
    timers = [];
    chord = 0;
    mix = ambientMix({
        day: 1,
        season: 0,
        rain: 0,
        snow: 0,
        battle: false
    });
    settings = {
        ...DEFAULT_SOUND
    };
    constructor(){
        try {
            this.settings = sanitizeSound(JSON.parse(localStorage.getItem(SOUND_KEY) ?? 'null'));
        } catch  {
            this.settings = {
                ...DEFAULT_SOUND
            };
        }
    }
    get supported() {
        return typeof AudioContext !== 'undefined';
    }
    get running() {
        return this.ctx?.state === 'running';
    }
    save() {
        try {
            localStorage.setItem(SOUND_KEY, JSON.stringify(this.settings));
        } catch  {}
    }
    unlock() {
        if (!this.supported) return;
        try {
            if (!this.ctx) this.build();
            else if (this.ctx.state === 'suspended') void this.ctx.resume();
        } catch  {
            this.ctx = null;
        }
    }
    setMuted(muted) {
        this.settings.muted = muted;
        this.save();
        this.applyVolume();
    }
    setVolume(volume) {
        this.settings.volume = Math.max(0, Math.min(1, volume));
        this.save();
        this.applyVolume();
    }
    setMusic(on) {
        this.settings.music = on;
        this.save();
        this.applyMix();
    }
    applyVolume() {
        if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.settings.muted ? 0 : this.settings.volume * 0.8, this.ctx.currentTime, 0.05);
    }
    applyMix() {
        if (!this.ctx) return;
        const t = this.ctx.currentTime, mix = this.mix;
        this.layers.wind?.gain.setTargetAtTime(mix.wind * 0.22, t, 1.2);
        this.layers.birds?.gain.setTargetAtTime(mix.birds, t, 1.5);
        this.layers.crickets?.gain.setTargetAtTime(mix.crickets * 0.035, t, 1.5);
        this.layers.rain?.gain.setTargetAtTime(mix.rain * 0.3, t, 1.2);
        this.musicBus?.gain.setTargetAtTime(this.settings.music ? mix.music * 0.5 : 0, t, 2);
    }
    update(inputs) {
        this.mix = ambientMix(inputs);
        this.applyMix();
    }
    noiseSource(loop = true) {
        const source = this.ctx.createBufferSource();
        source.buffer = this.noise;
        source.loop = loop;
        return source;
    }
    build() {
        const ctx = new AudioContext();
        this.ctx = ctx;
        this.master = ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(ctx.destination);
        this.sfxBus = ctx.createGain();
        this.sfxBus.gain.value = 0.9;
        this.sfxBus.connect(this.master);
        this.musicBus = ctx.createGain();
        this.musicBus.gain.value = 0;
        this.musicBus.connect(this.master);
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = this.noise.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for(let i = 0; i < data.length; i += 1){
            const white = Math.random() * 2 - 1;
            b0 = 0.99765 * b0 + white * 0.099046;
            b1 = 0.963 * b1 + white * 0.2965164;
            b2 = 0.57 * b2 + white * 1.0526913;
            data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
        }
        const wind = ctx.createGain();
        wind.gain.value = 0;
        const windFilter = ctx.createBiquadFilter();
        windFilter.type = 'bandpass';
        windFilter.frequency.value = 420;
        windFilter.Q.value = 0.5;
        const windLfo = ctx.createOscillator();
        windLfo.frequency.value = 0.11;
        const windDepth = ctx.createGain();
        windDepth.gain.value = 140;
        windLfo.connect(windDepth);
        windDepth.connect(windFilter.frequency);
        const windSource = this.noiseSource();
        windSource.connect(windFilter);
        windFilter.connect(wind);
        wind.connect(this.master);
        windLfo.start();
        windSource.start();
        this.layers.wind = wind;
        const rain = ctx.createGain();
        rain.gain.value = 0;
        const rainFilter = ctx.createBiquadFilter();
        rainFilter.type = 'highpass';
        rainFilter.frequency.value = 1700;
        const rainSource = this.noiseSource();
        rainSource.connect(rainFilter);
        rainFilter.connect(rain);
        rain.connect(this.master);
        rainSource.start();
        this.layers.rain = rain;
        const crickets = ctx.createGain();
        crickets.gain.value = 0;
        const cricketTone = ctx.createOscillator();
        cricketTone.frequency.value = 4300;
        const cricketPulse = ctx.createGain();
        cricketPulse.gain.value = 0.5;
        const cricketLfo = ctx.createOscillator();
        cricketLfo.type = 'square';
        cricketLfo.frequency.value = 13;
        const cricketDepth = ctx.createGain();
        cricketDepth.gain.value = 0.5;
        cricketLfo.connect(cricketDepth);
        cricketDepth.connect(cricketPulse.gain);
        cricketTone.connect(cricketPulse);
        cricketPulse.connect(crickets);
        crickets.connect(this.master);
        cricketTone.start();
        cricketLfo.start();
        this.layers.crickets = crickets;
        const birds = ctx.createGain();
        birds.gain.value = 0;
        birds.connect(this.master);
        this.layers.birds = birds;
        this.timers.push(window.setTimeout(()=>this.birdLoop(), 2500));
        this.timers.push(window.setTimeout(()=>this.musicLoop(), 1500));
        this.applyVolume();
        this.applyMix();
    }
    birdLoop() {
        if (!this.ctx) return;
        try {
            if (this.mix.birds > 0.05 && this.running) this.chirp();
        } catch  {}
        this.timers.push(window.setTimeout(()=>this.birdLoop(), 1200 + Math.random() * 4500));
    }
    chirp() {
        const ctx = this.ctx, t = ctx.currentTime, base = 2200 + Math.random() * 1800, notes = 2 + Math.floor(Math.random() * 3);
        for(let i = 0; i < notes; i += 1){
            const osc = ctx.createOscillator(), gain = ctx.createGain(), start = t + i * 0.11;
            osc.type = 'sine';
            osc.frequency.setValueAtTime(base * (0.9 + Math.random() * 0.25), start);
            osc.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.4), start + 0.08);
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.exponentialRampToValueAtTime(0.05, start + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
            osc.connect(gain);
            gain.connect(this.layers.birds);
            osc.start(start);
            osc.stop(start + 0.12);
        }
    }
    musicLoop() {
        if (!this.ctx) return;
        try {
            if (this.running && this.settings.music) {
                this.padChord(chordNotes(this.chord++));
                const plucks = 2 + Math.floor(Math.random() * 3);
                for(let i = 0; i < plucks; i += 1)this.timers.push(window.setTimeout(()=>{
                    try {
                        this.pluck(melodyNote(Math.floor(Math.random() * 7)));
                    } catch  {}
                }, 2500 + i * 3200 + Math.random() * 1500));
            }
        } catch  {}
        this.timers.push(window.setTimeout(()=>this.musicLoop(), 16000));
    }
    padChord(notes) {
        const ctx = this.ctx, t = ctx.currentTime;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.16, t + 4);
        gain.gain.setValueAtTime(0.16, t + 11);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 17);
        filter.connect(gain);
        gain.connect(this.musicBus);
        for (const note of notes){
            for (const detune of [
                -5,
                5
            ]){
                const osc = ctx.createOscillator();
                osc.type = 'triangle';
                osc.frequency.value = noteHz(note);
                osc.detune.value = detune;
                osc.connect(filter);
                osc.start(t);
                osc.stop(t + 17.5);
            }
        }
    }
    pluck(midi) {
        const ctx = this.ctx, t = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = noteHz(midi);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
        osc.connect(gain);
        gain.connect(this.musicBus);
        osc.start(t);
        osc.stop(t + 2.5);
    }
    play(name) {
        if (!this.ctx || !this.running || this.settings.muted) return;
        try {
            this.sfx(name);
        } catch  {}
    }
    tone(freq, start, length, type, volume, endFreq) {
        const ctx = this.ctx, osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, start);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + length);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        osc.connect(gain);
        gain.connect(this.sfxBus);
        osc.start(start);
        osc.stop(start + length + 0.05);
    }
    burst(start, length, filterType, frequency, volume) {
        const ctx = this.ctx, source = this.noiseSource(false), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
        filter.type = filterType;
        filter.frequency.value = frequency;
        gain.gain.setValueAtTime(volume, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxBus);
        source.start(start, Math.random() * 1.5, length + 0.05);
    }
    sfx(name) {
        const t = this.ctx.currentTime;
        switch(name){
            case 'click':
                this.tone(900, t, 0.05, 'triangle', 0.12);
                break;
            case 'build':
                this.burst(t, 0.16, 'lowpass', 520, 0.9);
                this.tone(130, t, 0.18, 'sine', 0.5, 55);
                this.burst(t + 0.2, 0.12, 'lowpass', 420, 0.6);
                break;
            case 'done':
                this.tone(523, t, 0.35, 'sine', 0.2);
                this.tone(784, t + 0.12, 0.5, 'sine', 0.18);
                break;
            case 'coin':
                this.tone(1320, t, 0.12, 'sine', 0.14);
                this.tone(1760, t + 0.07, 0.25, 'sine', 0.12);
                break;
            case 'warn':
                this.tone(190, t, 0.16, 'square', 0.09);
                this.tone(160, t + 0.2, 0.22, 'square', 0.09);
                break;
            case 'event':
                this.burst(t, 0.35, 'bandpass', 2200, 0.25);
                this.tone(294, t + 0.05, 0.9, 'triangle', 0.14);
                this.tone(440, t + 0.18, 1.1, 'triangle', 0.1);
                break;
            case 'bell':
                for (const [ratio, volume, decay] of [
                    [
                        1,
                        0.3,
                        4
                    ],
                    [
                        2.76,
                        0.16,
                        2.8
                    ],
                    [
                        5.4,
                        0.08,
                        1.8
                    ],
                    [
                        8.9,
                        0.04,
                        1.1
                    ]
                ])this.tone(196 * ratio, t, decay, 'sine', volume);
                break;
            case 'clash':
                this.burst(t, 0.08, 'highpass', 2500, 0.6);
                this.tone(1700 + Math.random() * 500, t, 0.14, 'square', 0.08, 900);
                this.tone(2400, t + 0.02, 0.2, 'sine', 0.05);
                break;
            case 'horn':
                this.tone(147, t, 1.5, 'sawtooth', 0.14, 165);
                this.tone(220, t + 0.02, 1.4, 'sawtooth', 0.08, 247);
                break;
        }
    }
    dispose() {
        for (const timer of this.timers)window.clearTimeout(timer);
        this.timers = [];
        void this.ctx?.close();
        this.ctx = null;
    }
}
