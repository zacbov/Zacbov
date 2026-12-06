import * as THREE from 'three';
import { fabEffect } from './fabrique.js';
import { flags } from './flags.js';
import { initialWeather, stepWeather } from './weather.js';
const OPACITY = {
    pluie: 0.55,
    neige: 0.9
};
const OPTIONS = {
    pluie: {
        volume: [
            46,
            18,
            46
        ],
        nombre: 2600,
        vitesse: [
            0.9,
            -10,
            0.3
        ],
        longueur: 0.8,
        suivre: false
    },
    neige: {
        volume: [
            46,
            14,
            46
        ],
        nombre: 1800,
        vitesse: [
            0.3,
            -1.6,
            0.2
        ],
        taille: 0.05,
        suivre: false
    }
};
export class WeatherFx {
    scene;
    random;
    forced;
    state = initialWeather();
    effects = {};
    constructor(scene, random, forced){
        this.scene = scene;
        this.random = random;
        this.forced = forced;
    }
    effect(kind) {
        if (this.effects[kind] === undefined) {
            const options = OPTIONS[kind];
            const effect = fabEffect(kind, options);
            if (effect) {
                effect.position.set(0, options.volume[1] / 2, 0);
                effect.frustumCulled = false;
                effect.visible = false;
                this.scene.add(effect);
            }
            this.effects[kind] = effect;
        }
        return this.effects[kind] ?? null;
    }
    update(dt, season) {
        this.state = stepWeather(this.state, dt, season, this.random, flags.anim ? this.forced() : 'clair');
        for (const kind of [
            'pluie',
            'neige'
        ]){
            const active = this.state.kind === kind && this.state.intensity > 0.01;
            const effect = active ? this.effect(kind) : this.effects[kind] ?? null;
            if (!effect) continue;
            effect.visible = active;
            const uniforms = effect.material && effect.material.uniforms;
            if (uniforms?.uI) uniforms.uI.value = OPACITY[kind] * this.state.intensity;
        }
        return {
            kind: this.state.kind,
            intensity: this.state.intensity
        };
    }
}
