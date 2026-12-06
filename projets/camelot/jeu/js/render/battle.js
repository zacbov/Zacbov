import * as THREE from 'three';
import { arrowsInFlight, battleOver, fighterPose } from '../game/camelot-battle.js';
import { fabEffect, fabObject, getFab } from './fabrique.js';
const HEIGHT = 0.44;
const ARROW_AXIS = new THREE.Vector3(0, 0, 1);
export class Battle {
    scene;
    center;
    wallRadius;
    actors = [];
    spec = null;
    time = 0;
    effects = [];
    arrows = [];
    effectsLeft = 0;
    constructor(scene, center, wallRadius){
        this.scene = scene;
        this.center = center;
        this.wallRadius = wallRadius;
    }
    get active() {
        return this.spec !== null;
    }
    start(spec) {
        this.reset();
        this.spec = spec;
        this.time = 0;
        this.addEffects(spec);
        spec.fighters.forEach((fighter, index)=>{
            const defender = fighter.side === 'defender';
            const group = new THREE.Group();
            const person = fabObject(defender ? 'chevalier' : 'villageois', {
                graine: 100 + index
            });
            if (person) {
                person.scale.setScalar(HEIGHT / Math.max(new THREE.Box3().setFromObject(person).getSize(new THREE.Vector3()).y, 0.01));
                person.traverse((object)=>{
                    object.frustumCulled = false;
                    const mesh = object;
                    if (mesh.isMesh) mesh.castShadow = true;
                });
                const fab = getFab();
                try {
                    const sword = fabObject('epee');
                    if (sword && fab?.equiper) fab.equiper(person, sword, 'main_d');
                    const shield = defender ? fabObject('bouclier') : null;
                    if (shield && fab?.equiper) fab.equiper(person, shield, 'avant_bras_g');
                } catch  {}
                group.add(person);
            } else {
                const body = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.36, 8), new THREE.MeshStandardMaterial({
                    color: defender ? '#8c1c1c' : '#3b3a36',
                    roughness: 1
                }));
                body.position.y = 0.18;
                group.add(body);
            }
            group.visible = false;
            this.scene.add(group);
            this.actors.push({
                fighter,
                group,
                person
            });
        });
    }
    update(dt, clock) {
        if (this.effects.length && (this.effectsLeft -= dt) <= 0) this.clearEffects();
        if (!this.spec) return;
        this.time += dt;
        if (battleOver(this.spec, this.time)) {
            this.clear();
            return;
        }
        try {
            this.flyArrows();
        } catch  {}
        const fab = getFab();
        for (const actor of this.actors){
            const pose = fighterPose(this.spec, actor.fighter, this.time);
            const reach = pose.radius * this.wallRadius;
            actor.group.visible = true;
            actor.group.position.set(this.center.x + Math.cos(pose.angle) * reach, 0.05, this.center.z + Math.sin(pose.angle) * reach);
            const outward = Math.atan2(Math.cos(pose.angle), Math.sin(pose.angle));
            actor.group.rotation.y = pose.facing === 'outward' ? outward : outward + Math.PI;
            if (actor.person) {
                try {
                    fab?.animer?.(actor.person, pose.move, clock + actor.fighter.lane);
                } catch  {}
            }
        }
    }
    flyArrows() {
        const spec = this.spec;
        if (!spec) return;
        const now = arrowsInFlight(spec, this.time), next = new Map(arrowsInFlight(spec, this.time + 0.04).map((arrow)=>[
                arrow.key,
                arrow
            ]));
        while(this.arrows.length < now.length){
            const arrow = fabObject('fleche') ?? new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.3), new THREE.MeshStandardMaterial({
                color: '#8a6a43'
            }));
            arrow.scale.setScalar(0.55);
            arrow.frustumCulled = false;
            this.scene.add(arrow);
            this.arrows.push(arrow);
        }
        const place = (flight, into)=>into.set(this.center.x + Math.cos(flight.angle) * flight.radius * this.wallRadius, 0.12 + flight.lift * 1.1, this.center.z + Math.sin(flight.angle) * flight.radius * this.wallRadius);
        const from = new THREE.Vector3(), to = new THREE.Vector3();
        this.arrows.forEach((arrow, index)=>{
            const flight = now[index];
            arrow.visible = !!flight;
            if (!flight) return;
            place(flight, from);
            arrow.position.copy(from);
            const ahead = next.get(flight.key);
            if (ahead) arrow.quaternion.setFromUnitVectors(ARROW_AXIS, place(ahead, to).sub(from).normalize());
        });
    }
    addEffects(spec) {
        const at = (offset, name, options, y = 0.05)=>{
            const effect = fabEffect(name, options);
            if (!effect) return;
            const angle = spec.angle + offset;
            effect.position.set(this.center.x + Math.cos(angle) * this.wallRadius * 1.02, y, this.center.z + Math.sin(angle) * this.wallRadius * 1.02);
            effect.frustumCulled = false;
            this.scene.add(effect);
            this.effects.push(effect);
        };
        if (spec.repelled) {
            at(0, 'fumee', {
                rayon: 0.3,
                hauteur: 0.9,
                opacite: 0.45,
                couleur1: '#a39275',
                couleur2: '#c9bfa6',
                nombre: 24
            });
            this.effectsLeft = spec.duration + 4;
        } else {
            for (const offset of [
                -0.2,
                0.05,
                0.28
            ]){
                at(offset, 'feu', {
                    rayon: 0.12,
                    hauteur: 0.55,
                    nombre: 26
                });
                at(offset, 'fumee', {
                    rayon: 0.2,
                    hauteur: 2.2,
                    opacite: 0.6,
                    couleur1: '#3a3632',
                    couleur2: '#6b665e',
                    nombre: 30
                }, 0.5);
            }
            this.effectsLeft = spec.duration + 16;
        }
    }
    clearEffects() {
        for (const effect of this.effects)this.scene.remove(effect);
        this.effects = [];
        this.effectsLeft = 0;
    }
    clear() {
        for (const actor of this.actors)this.scene.remove(actor.group);
        for (const arrow of this.arrows)this.scene.remove(arrow);
        this.arrows = [];
        this.actors = [];
        this.spec = null;
    }
    reset() {
        this.clear();
        this.clearEffects();
    }
}
