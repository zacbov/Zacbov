import * as THREE from 'three';
import { CONFIG } from './camelot-config.js';
import { EventBus } from '../engine/events.js';
import { guard, reportOnce } from '../engine/guard.js';
import { stepExposure, targetExposure } from '../engine/exposure.js';
import { flags } from '../render/flags.js';
import { skyColors } from '../render/palette.js';
import { SkyRig } from '../render/sky.js';
import { UNITS_PER_METER, fabEffect, fabObject, getFab } from '../render/fabrique.js';
import { seededRandom } from '../render/shapes.js';
import { WeatherFx } from '../render/weatherFx.js';
import { Ambient } from '../render/ambient.js';
import { Battle } from '../render/battle.js';
import { LEGACY_KEY, legacyRelic } from './camelot-story.js';
import { MAX_STEP, SCENE_STEPS, SKIP_GENERATION_STEP, SceneGovernor, readSavedStep, writeSavedStep } from './camelot-governor.js';
import { feastDue, feastEvent } from './camelot-feasts.js';
import { ModelLibrary } from '../render/modelLibrary.js';
import { depositRock, scatterRocks, warmRocks } from '../render/rockMesh.js';
import { ProcTrees } from '../render/procTrees.js';
import { Banners } from '../render/banners.js';
import { PROC_TREE_COUNT, planProcTrees } from './camelot-proctrees.js';
import { assignVariants, scatterSpots } from './camelot-models.js';
import { TOURNAMENT_COST, TOURNAMENT_REASONS, resolveTournament, tournamentBlock } from './camelot-tournament.js';
import { mergeByMaterial } from '../render/mergeObject.js';
import { HISTORY_KEY, recordSample, sanitizeHistory } from './camelot-stats.js';
import { DEFAULT_VIEW, clampTarget, clampView, dragPan, pinch, rotateView, stickPan, cameraOffset, zoomView } from './camelot-camera.js';
import { autosave, deleteSlot, listSlots, makeEnvelope, readSlot, writeSlot } from './camelot-saves.js';
import { reliefHeight, reliefTint, sceneryTrees } from '../render/relief.js';
import { planBattle } from './camelot-battle.js';
import { applySurface } from '../render/surface.js';
import { readData } from '../engine/data.js';
import { proceduralModel } from '../render/procedural.js';
import { createSmoke, smokeAlpha, smokeSize, stepSmoke } from './camelot-fx.js';
import { AVAILABLE_BUILDINGS } from './camelot-assets.js';
import { CHAPTERS, advanceChapter, wastelandLevel, STORY_SAVE_KEY, STORY_TICK_SECONDS, applyChoice, canChoose as storyCanChoose, initialStory, pickEvent, restoreStory } from './camelot-story.js';
import { BUILDINGS, CITY_SAVE_KEY, ECONOMY_TICK_SECONDS, GRID_HEIGHT, GRID_WIDTH, canAfford, checkPlacement, definition, initialCityState, isUnlocked, placeBuilding, population, produceResources, restoreCityState, LAWS, SEASONS, SPELLS, adoptLaw, applyCityEffects, castSpell as castSpellRule, seasonOf, giveGift, REALMS, RELICS, upgradeRequirement, BUILD_TIME, CENTER, DEPOSITS, fortifyWalls, mendWalls, recruitSoldier, setStance, DESTINATIONS, sendExpedition as sendRule, caravanOpen, checkMove, repairBuilding, repairCost, trade as tradeRule, wearOf, depositAt, efficiency, moveBuilding, moveCost, roadDistances, MAX_LEVEL, accessCell, advanceConstruction, demolishBuilding, isComplete, levelOf, roadPath, upgradeBuilding, upgradeCost, CRISES, KNIGHTS, RADIUS, countBuildings, seated as seatedRule, isAway, nextThreat, ringOf, ringUnlocked, sectorOf, terrainAt } from './camelot-rules.js';
const CELL = 1.15;
const clamp = (value, min, max)=>Math.max(min, Math.min(max, value));
const TERRAIN_NAMES = {
    forest: 'une forêt à défricher',
    rock: 'un rocher',
    water: 'de l’eau',
    plain: 'une plaine'
};
const NEAR_NAMES = {
    forest: 'Il faut une forêt à proximité.',
    water: 'Il faut un point d’eau à proximité.',
    rock: 'Il faut un rocher à proximité.'
};
const costText = (cost)=>[
        cost.wood && `${cost.wood} bois`,
        cost.stone && `${cost.stone} pierre`,
        cost.food && `${cost.food} vivres`
    ].filter(Boolean).join(', ');
const SEASON_NOTES = [
    'les champs reverdissent.',
    'les moissons approchent.',
    'récolte : les fermes donnent leur maximum.',
    'le bois de chauffe s’épuise et les champs dorment.'
];
const SEASON_LOOKS = [
    {
        tint: '#ffffff',
        sky: '#b9c7a4'
    },
    {
        tint: '#f6f0c8',
        sky: '#c4cf9b'
    },
    {
        tint: '#eab27c',
        sky: '#c9b08a'
    },
    {
        tint: '#dce8f5',
        sky: '#cdd9e6'
    }
];
const WORK_TOOLS = {
    sawmill: 'hache',
    quarry: 'masse',
    farm: 'pelle'
};
const DAY_TICKS = 8;
const NOON = new THREE.Color('#fff2d2');
const SECTOR_COLORS = [
    '#d9a441',
    '#c1504a',
    '#e6e2d3',
    '#4f86b8',
    '#6fa860',
    '#8c6bb1'
];
const VILLAGER_COLORS = {
    builder: '#c8913f',
    worker: '#5f8a56'
};
const materialsOf = (material)=>Array.isArray(material) ? material : [
        material
    ];
export function describe(check) {
    if (check.ok) return '';
    const detail = check.detail ?? '';
    switch(check.reason){
        case 'won':
            return 'Camelot n’a qu’un seul donjon.';
        case 'outside':
            return 'Cette parcelle se trouve hors de la cité.';
        case 'plaza':
            return 'La Table Ronde occupe le cœur de la cité.';
        case 'wall':
            return 'Les remparts occupent cette zone.';
        case 'ring':
            return `Cet anneau s’ouvrira avec ${detail} bâtiments.`;
        case 'terrain':
            return detail === 'plain' ? 'Ce bâtiment demande un rocher.' : `Impossible de bâtir ici : c’est ${TERRAIN_NAMES[detail]}.`;
        case 'near':
            return NEAR_NAMES[detail];
        case 'sector':
            return `Cette structure revient à ${detail} : posez-la dans la zone colorée à son nom (surlignée sur la carte).`;
        case 'occupied':
            return 'Cette parcelle est déjà occupée.';
        case 'requirements':
            return `Il faut d’abord : ${detail}.`;
        case 'road':
            return 'Il faut une route reliée à la Table Ronde.';
        case 'immovable':
            return 'Seul un bâtiment achevé (ni route, ni donjon) peut être déplacé.';
        default:
            return 'Les réserves sont insuffisantes pour bâtir ici.';
    }
}
export class CamelotCity {
    canvas;
    renderer;
    input;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    state;
    selectedBuilding = 'sawmill';
    ghost = null;
    ghostKind = null;
    influence = null;
    lockRings = [];
    ghostCheck = {
        ok: true
    };
    tool = 'view';
    speed = 1;
    smoke = createSmoke(48);
    smokeSprites = [];
    smokeSources = [];
    waterMaterial = null;
    clock = 0;
    caravan = null;
    focusSector = null;
    depositMeshes = new Map();
    ghostInfo = null;
    moveSource = null;
    overlay = 'none';
    overlayGroup = new THREE.Group();
    hemi = null;
    sun = null;
    tiles = null;
    tilesFull = null;
    sectorLabels = [];
    wallMaterial = null;
    fabWallMaterials = [];
    defeated = false;
    angry = false;
    season = -1;
    lastReport = null;
    toolHint = null;
    villagers = [];
    story = restoreStory(safeRead(STORY_SAVE_KEY));
    events = [];
    pendingEvent = null;
    storyClock = 0;
    bus = new EventBus();
    seed = 1;
    fixedTime = null;
    debugSeason = null;
    exposureKey = 0.32;
    exposure = 1;
    exposureTarget = 1;
    exposureClock = 0;
    exposureBroken = false;
    sky = null;
    environmentClock = 0;
    bakedLight = -1;
    blobGeometry = null;
    blobMaterial = null;
    treeVariants = null;
    ambient = null;
    weatherFx = null;
    weatherIntensity = 0;
    forcedWeather = null;
    gate = null;
    monks = [];
    battle = null;
    everyone = [];
    dayLight = 1;
    treeObjects = [];
    rockVariants = null;
    scratch = new THREE.Vector3();
    prototypes = new Map();
    placedMeshes = new Map();
    raycaster = new THREE.Raycaster();
    pointer = new THREE.Vector2(-2, -2);
    groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    hoverMarker;
    target = new THREE.Vector3(0, 0, 0);
    hoverCell = null;
    view = {
        ...DEFAULT_VIEW
    };
    economyClock = 0;
    ready = false;
    saveTimer = 0;
    constructor(canvas, renderer, input){
        this.canvas = canvas;
        this.renderer = renderer;
        this.input = input;
        this.state = restoreCityState(safeRead(CITY_SAVE_KEY));
        this.setupScene();
        this.hoverMarker = new THREE.Mesh(new THREE.PlaneGeometry(CELL - 0.1, CELL - 0.1), new THREE.MeshBasicMaterial({
            color: '#83a96b',
            transparent: true,
            opacity: 0.38,
            depthWrite: false,
            side: THREE.DoubleSide
        }));
        this.hoverMarker.rotation.x = -Math.PI / 2;
        this.hoverMarker.position.y = 0.05;
        this.hoverMarker.visible = false;
        this.scene.add(this.hoverMarker);
        this.bindPointer();
        this.updateCamera();
    }
    async load(onProgress) {
        const tasks = [];
        for (const definition of BUILDINGS){
            tasks.push({
                label: `Préparation : ${definition.name.toLowerCase()}`,
                run: async ()=>{
                    const model = proceduralModel(definition.id, this.seed);
                    model.traverse((object)=>{
                        if (object.isMesh) {
                            const mesh = object;
                            mesh.castShadow = true;
                            mesh.receiveShadow = true;
                            mesh.frustumCulled = true;
                        }
                    });
                    this.prototypes.set(definition.id, model);
                }
            });
        }
        let finished = 0;
        onProgress(0.04, 'Le conseil prépare les plans…');
        await Promise.all(tasks.map(async (task)=>{
            await task.run();
            finished += 1;
            onProgress(0.04 + 0.4 * (finished / tasks.length), task.label);
        }));
        try {
            this.events = await readData('evenements', 'assets/data/evenements.json');
        } catch  {
            this.events = [];
        }
        onProgress(0.45, 'Les chroniques sont copiées…');
        await this.preloadScenery((fraction, label)=>onProgress(0.45 + 0.4 * fraction, label));
        this.ready = true;
        this.syncMeshes();
        onProgress(0.88, 'Le ciel se peint…');
        guard('ciel', ()=>{
            this.updateLight(0);
            this.sky?.bake(this.scene);
        });
        await new Promise((resolve)=>setTimeout(resolve, 0));
        onProgress(0.92, 'Les ombres et les lumières se préparent…');
        guard('compilation', ()=>this.renderer.gl?.compile(this.scene, this.camera));
        this.updateHover();
        onProgress(0.96, 'Le soleil se lève sur Camelot…');
        for(let frame = 0; frame < 3; frame += 1){
            guard('échauffement', ()=>this.render(1, 0.016));
            await new Promise((resolve)=>setTimeout(resolve, 16));
        }
        onProgress(1, 'Les portes de la cité sont ouvertes.');
        this.bus.emit('change');
    }
    get buildingCount() {
        return this.state.buildings.filter((building)=>building.kind !== 'road').length;
    }
    get residents() {
        return population(this.state);
    }
    cellScreenPosition(x, z) {
        const size = definition(this.selectedBuilding).footprint;
        this.camera.updateProjectionMatrix();
        this.camera.updateMatrixWorld(true);
        const point = new THREE.Vector3((x + size / 2 - GRID_WIDTH / 2) * CELL, 0.1, (z + size / 2 - GRID_HEIGHT / 2) * CELL).project(this.camera);
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: rect.left + (point.x + 1) / 2 * rect.width,
            y: rect.top + (1 - point.y) / 2 * rect.height
        };
    }
    isAvailable(kind) {
        return AVAILABLE_BUILDINGS.has(kind);
    }
    resolveEvent(index) {
        const event = this.pendingEvent, choice = event?.choices[index];
        if (!event || !choice || !storyCanChoose(choice, this.state.resources)) return;
        const next = applyChoice(event, choice, this.state.resources, this.story);
        this.state.resources = next.resources;
        this.story = next.story;
        applyCityEffects(this.state, choice.effects);
        while(this.checkChapter()){}
        this.pendingEvent = null;
        this.save();
        this.bus.emit('toast', choice.result, 'good');
        if (choice.effects.ending && next.story.ending) {
            const relic = legacyRelic(this.state.relics ?? []);
            if (relic) {
                try {
                    localStorage.setItem(LEGACY_KEY, relic);
                } catch  {}
            }
            this.bus.emit('ending', next.story.ending);
        }
        this.bus.emit('change');
    }
    giftToRealm(id) {
        if (this.state.lost || this.pendingEvent) return;
        const result = giveGift(this.state, id);
        if (!result.ok) {
            this.bus.emit('toast', result.reason === 'max' ? `${REALMS[id].name} ne peut vous aimer davantage.` : 'Pas assez de deniers pour un présent digne de ce nom.', 'warn');
            return;
        }
        Object.assign(this.state, {
            resources: result.state.resources,
            relations: result.state.relations
        });
        this.bus.emit('sfx', 'coin');
        this.bus.emit('toast', `${REALMS[id].name} apprécie votre présent.`, 'good');
        this.save();
        this.bus.emit('change');
    }
    holdTournament(id) {
        const knight = KNIGHTS.find((entry)=>entry.id === id);
        if (!knight || this.state.lost || this.pendingEvent) return;
        const block = tournamentBlock(this.state, id, seatedRule(this.state, id) && !isAway(this.state, id));
        if (block) {
            this.bus.emit('toast', TOURNAMENT_REASONS[block], 'warn');
            return;
        }
        this.state.resources.gold -= TOURNAMENT_COST.gold;
        this.state.resources.food -= TOURNAMENT_COST.food;
        const outcome = resolveTournament(this.state, id, knight.name, Math.random);
        const choice = {
            label: 'Tournoi',
            result: outcome.text,
            effects: outcome.effects
        };
        const next = applyChoice({
            id: 'tournoi',
            volume: 'La vie de Camelot',
            era: this.story.era,
            title: 'Tournoi',
            text: '',
            choices: [
                choice
            ]
        }, choice, this.state.resources, this.story);
        this.state.resources = next.resources;
        this.story = next.story;
        applyCityEffects(this.state, choice.effects);
        this.state.lastTournament = this.state.tick ?? 0;
        this.bus.emit('sfx', outcome.result === 'blessure' ? 'warn' : 'horn');
        this.bus.emit('toast', `${outcome.text}`, outcome.result === 'blessure' ? 'warn' : 'good');
        this.save();
        this.bus.emit('change');
    }
    canChoose(kind) {
        return isUnlocked(this.state, kind) && canAfford(this.state, kind);
    }
    selectBuilding(kind) {
        this.selectedBuilding = kind;
        this.tool = 'build';
        this.moveSource = null;
        const owner = definition(kind).knight;
        this.focusSector = owner ? KNIGHTS.findIndex((knight)=>knight.id === owner) : null;
        if (owner) this.overlay = 'sectors';
        else if (this.overlay === 'sectors') this.overlay = 'none';
        this.refreshOverlay();
        this.updateHover();
        this.bus.emit('change');
    }
    setSpeed(speed) {
        this.speed = Math.max(0, Math.min(3, Math.round(speed)));
        this.bus.emit('change');
    }
    setOverlay(mode) {
        this.overlay = mode;
        this.refreshOverlay();
        this.bus.emit('change');
    }
    syncGrid() {
        const gridOn = this.overlay !== 'none' && this.tool !== 'view';
        if (this.tiles) this.tiles.visible = gridOn;
        if (this.tilesFull) this.tilesFull.visible = !gridOn;
    }
    refreshOverlay() {
        for (const child of [
            ...this.overlayGroup.children
        ]){
            this.overlayGroup.remove(child);
            const mesh = child;
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
        this.syncGrid();
        for (const label of this.sectorLabels)label.visible = this.overlay === 'sectors';
        const paint = (color, opacity)=>new THREE.MeshBasicMaterial({
                color,
                transparent: true,
                opacity,
                depthWrite: false,
                side: THREE.DoubleSide
            });
        if (this.overlay === 'logistics') {
            const dist = roadDistances(this.state);
            for (const building of this.state.buildings){
                const def = definition(building.kind);
                if (building.kind === 'road' || !isComplete(building) || !Object.keys(def.output).length && !def.input) continue;
                const rate = efficiency(this.state, building, dist);
                const disc = new THREE.Mesh(new THREE.CircleGeometry(0.55 * def.footprint * CELL, 24), paint(rate >= 0.9 ? '#6fbf73' : rate >= 0.75 ? '#e6c84f' : '#d9604f', 0.65));
                disc.rotation.x = Math.PI / 2;
                disc.position.copy(this.cellCenter(building.x, building.z, def.footprint)).setY(0.09);
                this.overlayGroup.add(disc);
            }
        } else if (this.overlay === 'resources') {
            for (const [cellKey, deposit] of this.depositMeshes){
                const [x, z] = cellKey.split(',').map(Number), ratio = (this.state.deposits[cellKey] ?? deposit.max) / deposit.max;
                const disc = new THREE.Mesh(new THREE.CircleGeometry(0.42 * CELL, 16), paint(ratio >= 0.6 ? '#6fbf73' : ratio >= 0.3 ? '#e6c84f' : '#d9604f', 0.6));
                disc.rotation.x = Math.PI / 2;
                disc.position.copy(this.cellCenter(x, z, 1)).setY(0.085);
                this.overlayGroup.add(disc);
            }
        } else if (this.overlay === 'wear') {
            for (const building of this.state.buildings){
                if (building.kind === 'road' || !isComplete(building)) continue;
                const wear = wearOf(building), size = definition(building.kind).footprint;
                const disc = new THREE.Mesh(new THREE.CircleGeometry(0.55 * size * CELL, 24), paint(wear < 30 ? '#6fbf73' : wear < 60 ? '#e6c84f' : '#d9604f', 0.65));
                disc.rotation.x = Math.PI / 2;
                disc.position.copy(this.cellCenter(building.x, building.z, size)).setY(0.09);
                this.overlayGroup.add(disc);
            }
        } else if (this.overlay === 'sectors') {
            KNIGHTS.forEach((_, index)=>{
                const wedge = new THREE.Mesh(new THREE.CircleGeometry(9.5 * CELL, 24, (index * 60 - 30) * Math.PI / 180, Math.PI / 3), paint(SECTOR_COLORS[index], this.focusSector === null ? 0.28 : index === this.focusSector ? 0.42 : 0.06));
                wedge.rotation.x = Math.PI / 2;
                wedge.position.y = 0.075;
                this.overlayGroup.add(wedge);
            });
        }
    }
    seasonIndex() {
        return this.debugSeason ?? seasonOf(this.state);
    }
    updateLight(dt) {
        if (!this.sun || !this.hemi) return;
        const t = this.fixedTime ?? (((this.state.tick ?? 0) + this.economyClock / ECONOMY_TICK_SECONDS) % DAY_TICKS / DAY_TICKS + 0.1) % 1;
        const u = t / 0.6;
        const day = u <= 1 ? Math.sin(Math.PI * u) : 0;
        const light = Math.min(1, day * 1.6);
        this.dayLight = light;
        if (u <= 1) {
            this.sun.position.set(-20 * Math.cos(Math.PI * u), 6 + 16 * Math.sin(Math.PI * u), 13);
            this.sun.color.set('#ffb36b').lerp(NOON, Math.min(1, day * 2));
        } else {
            this.sun.position.set(0, 14, 10);
            this.sun.color.set('#7f95d6');
        }
        const season = this.seasonIndex();
        const sky = this.sky;
        if (!sky) {
            this.sun.intensity = 0.25 + 2.85 * light;
            this.hemi.intensity = 0.55 + 1.6 * light;
            const tint = SEASON_LOOKS[season].sky;
            this.scene.background.set(tint).multiplyScalar(0.18 + 0.82 * light);
            this.scene.fog?.color.set(tint).multiplyScalar(0.18 + 0.82 * light);
            return;
        }
        this.sun.intensity = (0.15 + 2.7 * light) * (1 - 0.45 * this.weatherIntensity);
        this.hemi.intensity = 0.25 + 0.45 * light;
        const palette = skyColors(u <= 1 ? Math.sin(Math.PI * u) * 0.95 - 0.04 : -0.35, season);
        const direction = this.scratch.copy(this.sun.position).normalize();
        if (u > 1) direction.set(0, -0.4, 0.3).normalize();
        sky.update(direction, palette, this.clock);
        this.scene.fog?.color.setRGB(...palette.horizon);
        this.scene.environmentIntensity = (0.2 + 0.7 * light) * (1 - 0.25 * this.weatherIntensity);
        this.environmentClock += dt;
        if (this.environmentClock > 1.5 && Math.abs(light - this.bakedLight) > 0.06) {
            this.environmentClock = 0;
            this.bakedLight = light;
            sky.bake(this.scene);
        }
    }
    updateExposure(dt) {
        const renderer = this.renderer;
        if (!flags.exposure || this.exposureBroken || !renderer.postProcessing) return;
        this.exposureClock += dt;
        if (this.exposureClock >= 0.5) {
            this.exposureClock = 0;
            try {
                this.exposureTarget = targetExposure(renderer.measureLuminance(this.scene, this.camera), this.exposureKey);
            } catch (error) {
                this.exposureBroken = true;
                reportOnce('exposition', error);
            }
        }
        this.exposure = stepExposure(this.exposure, this.exposureTarget, dt);
        renderer.setExposure(this.exposure);
    }
    debugView(name) {
        const views = {
            plan: [
                0,
                0,
                1.45
            ],
            table: [
                0,
                0,
                0.62
            ],
            foret: [
                6.5,
                4,
                0.62
            ],
            lac: [
                -8,
                1.2,
                0.62
            ],
            remparts: [
                11,
                0,
                0.7
            ],
            batiments: [
                0,
                7,
                0.95
            ]
        };
        const view = views[name];
        if (!view) return;
        this.target.set(view[0], 0, view[1]);
        this.view = clampView({
            ...DEFAULT_VIEW,
            zoom: view[2]
        });
        this.updateCamera();
        if (name === 'batiments') this.showcase();
    }
    showcase() {
        BUILDINGS.forEach((entry, index)=>{
            const root = this.makeRoot(entry.id);
            if (!root) return;
            root.position.set((index - (BUILDINGS.length - 1) / 2) * 1.5, 0.05, 7);
            this.scene.add(root);
            this.ambient?.register(-1 - index, root);
        });
    }
    setTool(tool) {
        this.tool = tool;
        this.moveSource = null;
        if (tool === 'view' && this.focusSector !== null) {
            this.focusSector = null;
            this.overlay = 'none';
            this.refreshOverlay();
        }
        this.syncGrid();
        this.updateHover();
        this.bus.emit('change');
    }
    checkChapter() {
        const next = advanceChapter(this.story, this.state);
        if (next.era === this.story.era) return false;
        this.story = next;
        const chapter = CHAPTERS[next.era - 1];
        this.bus.emit('toast', `Chapitre ${next.era} : ${chapter.volume}. ${chapter.goal}`, 'good');
        this.tickAutosave(0, true);
        this.bus.emit('sfx', 'bell');
        return true;
    }
    castSpell(id) {
        if (this.story.era < 2) {
            this.bus.emit('toast', 'Merlin n’est pas encore venu à Camelot.', 'warn');
            return;
        }
        const result = castSpellRule(this.state, id);
        if (!result.ok) {
            this.bus.emit('toast', result.reason === 'gone' ? 'Merlin n’est plus là.' : 'Il faut 15 deniers pour payer l’enchanteur.', 'warn');
            return;
        }
        Object.assign(this.state, {
            resources: result.state.resources,
            walls: result.state.walls,
            mood: result.state.mood,
            merlin: result.state.merlin,
            next: result.state.next,
            buildings: result.state.buildings,
            foresight: result.state.foresight
        });
        this.bus.emit('toast', `${SPELLS[id].name} !`, 'good');
        if (id === 'prophetie') {
            const threat = nextThreat(this.state);
            if (threat) this.bus.emit('toast', `Merlin voit : ${CRISES[threat.kind].toLowerCase()} dans ${Math.max(1, Math.round(threat.inTicks * 10 / 60))} min de jeu.`, 'good');
        }
        if (this.state.merlin === 0) this.bus.emit('toast', 'Viviane referme son cercle d’air : Merlin ne reviendra pas.', 'warn');
        this.save();
        this.bus.emit('change');
    }
    adoptLaw(id) {
        const result = adoptLaw(this.state, id);
        if (!result.ok) {
            this.bus.emit('toast', result.reason === 'hall' ? 'Le Codex se rédige à l’Hôtel de Ville.' : 'Une loi de ce groupe est déjà adoptée.', 'warn');
            return;
        }
        this.state.laws = result.state.laws;
        this.bus.emit('toast', `Loi adoptée : ${LAWS.find((law)=>law.id === id).name}.`, 'good');
        this.save();
        this.bus.emit('change');
    }
    step(dt) {
        guard('simulation', ()=>this.stepUnsafe(dt));
    }
    stepUnsafe(dt) {
        if (!this.ready) return;
        if (this.state.lost) {
            if (!this.defeated) {
                this.defeated = true;
                this.pendingEvent = null;
                this.save();
                this.bus.emit('defeat', this.state.lost);
            }
            return;
        }
        this.state.wasteland = wastelandLevel(this.story, this.state);
        if (this.pendingEvent) return;
        const scaled = dt * this.speed;
        if (!this.pendingEvent && this.storyClock > 2) {
            const due = feastDue(this.state.tick ?? 0, this.state.lastFeast ?? 0);
            if (due) {
                this.state.lastFeast = due.tick;
                this.pendingEvent = feastEvent(due, this.state, this.story.era);
                this.bus.emit('event', this.pendingEvent);
            }
        }
        this.storyClock += scaled;
        if (this.storyClock >= STORY_TICK_SECONDS && !this.pendingEvent) {
            this.storyClock = 0;
            this.pendingEvent = pickEvent(this.events, this.story, this.state);
            if (this.pendingEvent) this.bus.emit('event', this.pendingEvent);
        }
        this.economyClock += scaled;
        if (this.economyClock >= ECONOMY_TICK_SECONDS) {
            this.economyClock %= ECONOMY_TICK_SECONDS;
            const finished = advanceConstruction(this.state);
            const produced = produceResources(this.state, CONFIG.economy.productionMultiplier);
            for (const building of finished){
                if (building.kind === 'keep') {
                    this.story.era = Math.max(this.story.era, 2);
                    this.bus.emit('toast', 'Le donjon est dressé. Camelot peut grandir.', 'good');
                    this.bus.emit('win');
                } else {
                    this.bus.emit('toast', `${definition(building.kind).name} achevé.`, 'good');
                }
            }
            const report = this.state.report;
            if (report && this.lastReport) {
                if (report.season !== this.lastReport.season) this.bus.emit('toast', `${SEASONS[report.season]} : ${SEASON_NOTES[report.season]}`, 'good');
                if (report.starving && !this.lastReport.starving) this.bus.emit('toast', 'Famine : les villageois ont faim, la production ralentit.', 'warn');
                if (report.cold && !this.lastReport.cold) this.bus.emit('toast', 'Le bois de chauffe manque : le froid ralentit le travail.', 'warn');
                if (report.unpaid && !this.lastReport.unpaid) this.bus.emit('toast', 'La caisse est vide : l’entretien n’est plus payé.', 'warn');
                for (const kind of report.exhausted ?? [])if (!this.lastReport.exhausted?.includes(kind)) this.bus.emit('toast', kind === 'sawmill' ? 'La forêt voisine est épuisée : la scierie chôme.' : 'Le rocher est épuisé : la carrière chôme.', 'warn');
            }
            if (report?.crisis) {
                const { kind, repelled } = report.crisis;
                if (kind === 'raid') guard('assaut', ()=>{
                    this.battle ??= new Battle(this.scene, new THREE.Vector3(0, 0, 0), 10.1 * CELL);
                    const seatedKnights = KNIGHTS.filter((knight)=>seatedRule(this.state, knight.id)).length;
                    this.bus.emit('sfx', 'horn');
                    this.battle.start(planBattle({
                        seated: seatedKnights,
                        garrison: this.state.garrison,
                        strength: 20 + 12 * Math.max(0, this.state.crises - 1),
                        repelled: !!repelled,
                        angle: Math.random() * Math.PI * 2
                    }));
                });
                if (kind === 'raid') this.bus.emit('toast', repelled ? 'Assaut saxon repoussé par vos remparts.' : 'Les remparts cèdent : l’assaut saxon pille la cité !', repelled ? 'good' : 'warn');
                else this.bus.emit('toast', kind === 'storm' ? 'Grande tempête : une partie des stocks est perdue.' : 'La fièvre noire frappe le peuple.', 'warn');
            }
            for (const trip of report?.expeditions ?? []){
                const name = KNIGHTS.find((entry)=>entry.id === trip.knight).name, place = DESTINATIONS[trip.dest].name.toLowerCase();
                this.bus.emit('toast', trip.outcome === 'success' ? `${name} revient de l’expédition (${place}) avec du butin.` : trip.outcome === 'wounded' ? `${name} revient blessé de l’expédition (${place}), les mains vides.` : `${name} ne reviendra pas de l’expédition (${place}).`, trip.outcome === 'success' ? 'good' : 'warn');
            }
            const angry = this.state.mood.discontent >= 70;
            if (angry && !this.angry) this.bus.emit('toast', 'Le peuple gronde : la production baisse.', 'warn');
            this.angry = angry;
            const open = caravanOpen(this.state);
            if (this.caravan !== null && open !== this.caravan) this.bus.emit('toast', open ? 'Une caravane de marchands s’installe près du marché : le commerce est ouvert.' : 'La caravane repart.', 'good');
            this.caravan = open;
            while(this.checkChapter()){}
            this.lastReport = report ?? null;
            this.recordHistory();
            this.syncMeshes();
            if (finished.length || produced.wood || produced.stone || produced.food) {
                this.save();
                this.updateHover();
                this.bus.emit('change');
            }
        }
        this.saveTimer += dt;
        if (this.saveTimer >= 30) {
            this.saveTimer = 0;
            this.save();
        }
    }
    render(_alpha, frameSeconds) {
        if (this.input.move.x || this.input.move.y) {
            const speed = CONFIG.camera.panSpeed * frameSeconds;
            const step = stickPan(this.view, this.input.move.x, this.input.move.y, speed);
            this.moveTarget(step.x, step.z);
            this.updateCamera();
        }
        guard('villageois', ()=>this.moveVillagers(frameSeconds * this.speed));
        guard('lumière', ()=>this.updateLight(frameSeconds));
        guard('ambiance', ()=>this.updateAtmosphere(frameSeconds));
        guard('exposition', ()=>this.updateExposure(frameSeconds));
        this.sky?.follow(this.camera.position);
        this.renderer.render(this.scene, this.camera, frameSeconds);
    }
    reset() {
        this.state.resources = initialCityState().resources;
        this.state.buildings = initialCityState().buildings;
        Object.assign(this.state, initialCityState());
        delete this.state.lost;
        delete this.state.report;
        this.state.won = false;
        this.story = initialStory();
        this.selectedBuilding = 'sawmill';
        let legacy = null;
        try {
            legacy = localStorage.getItem(LEGACY_KEY);
        } catch  {
            legacy = null;
        }
        if (legacy) applyCityEffects(this.state, {
            relic: legacy
        });
        this.resetTransient();
        this.bus.emit('toast', legacy && (this.state.relics ?? []).includes(legacy) ? `Un nouveau plan de ville vous attend. Le roi qui reviendra apporte : ${RELICS[legacy].name}.` : 'Un nouveau plan de ville vous attend.', 'good');
    }
    resetTransient() {
        this.lastReport = null;
        this.defeated = false;
        this.angry = false;
        this.caravan = null;
        this.season = -1;
        this.pendingEvent = null;
        this.inspectedId = null;
        this.history = [];
        this.economyClock = 0;
        this.storyClock = 0;
        for (const mesh of this.placedMeshes.values())this.scene.remove(mesh);
        for (const id of this.placedMeshes.keys())this.ambient?.unregister(id);
        this.placedMeshes.clear();
        for (const villager of this.villagers)this.scene.remove(villager.mesh);
        for (const monk of this.monks)this.scene.remove(monk.mesh);
        this.villagers = [];
        this.monks = [];
        this.battle?.reset();
        this.everyone = [];
        this.syncMeshes();
        this.save();
        this.updateHover();
        this.bus.emit('change');
    }
    groundMaterial = null;
    greenGround = new THREE.Color('#718d60');
    dryGround = new THREE.Color('#b09a5c');
    autosaveClock = 0;
    soundClock = 0;
    clashClock = 0;
    store() {
        try {
            return localStorage;
        } catch  {
            return null;
        }
    }
    listSaves() {
        const store = this.store();
        return store ? listSlots(store) : [];
    }
    snapshot(label) {
        return makeEnvelope(this.state, this.story, label);
    }
    saveToSlot(id, label) {
        const store = this.store();
        const result = store ? writeSlot(store, id, this.snapshot(label)) : {
            ok: false,
            reason: 'Le stockage du navigateur est indisponible.'
        };
        this.bus.emit('toast', result.ok ? 'Partie sauvegardée.' : `Sauvegarde impossible : ${result.reason}`, result.ok ? 'good' : 'warn');
        return result.ok;
    }
    putSave(id, envelope) {
        const store = this.store();
        return !!store && writeSlot(store, id, envelope).ok;
    }
    removeSlot(id) {
        const store = this.store();
        if (store) deleteSlot(store, id);
    }
    readSave(id) {
        const store = this.store();
        const read = store ? readSlot(store, id) : null;
        return read && read.ok ? read.envelope : null;
    }
    loadEnvelope(envelope) {
        const store = this.store();
        if (store && !this.state.lost) autosave(store, this.state, this.story);
        for (const key of Object.keys(this.state))delete this.state[key];
        Object.assign(this.state, JSON.parse(JSON.stringify(envelope.city)));
        this.story = JSON.parse(JSON.stringify(envelope.story));
        this.selectedBuilding = 'sawmill';
        this.resetTransient();
        this.bus.emit('toast', `Partie chargée : chapitre ${envelope.summary.era}, ${envelope.summary.population} habitants.`, 'good');
    }
    tickAutosave(dt, force = false) {
        this.autosaveClock += dt;
        if (!force && this.autosaveClock < 120) return;
        this.autosaveClock = 0;
        const store = this.store();
        if (store) autosave(store, this.state, this.story);
    }
    dispose() {
        this.sky?.dispose();
        this.canvas.removeEventListener('pointermove', this.handlePointerMove);
        this.canvas.removeEventListener('pointermove', this.handleDragMove);
        this.canvas.removeEventListener('click', this.handleCanvasClick);
        this.canvas.removeEventListener('wheel', this.handleWheel);
        this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
        this.canvas.removeEventListener('pointerup', this.handlePointerUp);
        this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
        this.canvas.removeEventListener('contextmenu', this.preventContextMenu);
        this.input.dispose();
    }
    setupScene() {
        this.scene.background = new THREE.Color('#b9c7a4');
        this.scene.fog = new THREE.Fog('#b9c7a4', 62, 118);
        if (flags.light) {
            this.sky = new SkyRig(this.renderer.gl);
            this.scene.add(this.sky.mesh);
        }
        if (flags.ao) {
            this.blobGeometry = new THREE.PlaneGeometry(1, 1);
            this.blobMaterial = new THREE.MeshBasicMaterial({
                map: makeBlobTexture(),
                transparent: true,
                depthWrite: false,
                opacity: 0.55,
                polygonOffset: true,
                polygonOffsetFactor: -2
            });
        }
        this.hemi = new THREE.HemisphereLight('#f9eed2', '#52674a', 2.15);
        this.scene.add(this.hemi, this.overlayGroup);
        const sun = new THREE.DirectionalLight('#fff2d2', 3.1);
        this.sun = sun;
        sun.position.set(-11, 22, 13);
        sun.castShadow = true;
        sun.shadow.mapSize.set(this.renderer.shadowMapSize, this.renderer.shadowMapSize);
        sun.shadow.camera.left = -14;
        sun.shadow.camera.right = 14;
        sun.shadow.camera.top = 14;
        sun.shadow.camera.bottom = -14;
        sun.shadow.camera.near = 1;
        sun.shadow.camera.far = 70;
        sun.shadow.camera.updateProjectionMatrix();
        sun.shadow.bias = -0.00012;
        sun.shadow.normalBias = 0.02;
        sun.shadow.radius = 4;
        sun.shadow.blurSamples = 16;
        this.scene.add(sun);
        const boardWidth = GRID_WIDTH * CELL;
        const boardHeight = GRID_HEIGHT * CELL;
        const groundGeometry = new THREE.PlaneGeometry(boardWidth + 24, boardHeight + 24, 80, 80);
        guard('relief', ()=>this.shapeRelief(groundGeometry));
        const ground = new THREE.Mesh(groundGeometry, this.groundMaterial = applySurface(new THREE.MeshStandardMaterial({
            color: '#718d60',
            roughness: 1,
            vertexColors: true
        }), 'ground'));
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.08;
        ground.receiveShadow = true;
        this.scene.add(ground);
        guard('campagne', ()=>this.plantScenery(boardWidth / 2 + 12, boardHeight / 2 + 12));
        const tileGeometry = new THREE.BoxGeometry(CELL - 0.035, 0.075, CELL - 0.035);
        const tiles = new THREE.InstancedMesh(tileGeometry, applySurface(new THREE.MeshStandardMaterial({
            color: '#ffffff',
            roughness: 1
        }), 'ground'), GRID_WIDTH * GRID_HEIGHT);
        const full = new THREE.InstancedMesh(new THREE.BoxGeometry(CELL, 0.075, CELL), applySurface(new THREE.MeshStandardMaterial({
            color: '#ffffff',
            roughness: 1
        }), 'ground'), GRID_WIDTH * GRID_HEIGHT);
        const matrix = new THREE.Matrix4(), color = new THREE.Color();
        const base = {
            plain: '#8da477',
            forest: '#557a4a',
            rock: '#8d8b84',
            water: '#5d8fa8'
        };
        let instance = 0;
        for(let z = 0; z < GRID_HEIGHT; z += 1){
            for(let x = 0; x < GRID_WIDTH; x += 1){
                const ring = ringOf(x, z);
                if (ring < 0 || ring === 4 && Math.hypot(x - CENTER, z - CENTER) > 10.45) continue;
                const terrain = terrainAt(x, z);
                matrix.makeTranslation((x + 0.5 - GRID_WIDTH / 2) * CELL, terrain === 'water' ? -0.09 : -0.035, (z + 0.5 - GRID_HEIGHT / 2) * CELL);
                tiles.setMatrixAt(instance, matrix);
                full.setMatrixAt(instance, matrix);
                color.set(ring === 0 ? '#cdbf9a' : ring === 4 ? '#6f8159' : base[terrain]).offsetHSL((sectorOf(x, z) - 2.5) * 0.004, 0, 0);
                full.setColorAt(instance, color);
                color.offsetHSL(0, 0, (x + z) % 2 ? 0.012 : -0.012);
                tiles.setColorAt(instance, color);
                instance += 1;
            }
        }
        tiles.count = instance;
        tiles.instanceMatrix.needsUpdate = true;
        if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
        tiles.receiveShadow = true;
        full.count = instance;
        full.instanceMatrix.needsUpdate = true;
        if (full.instanceColor) full.instanceColor.needsUpdate = true;
        full.receiveShadow = true;
        tiles.visible = false;
        this.tiles = tiles;
        this.tilesFull = full;
        this.scene.add(tiles, full);
        this.buildCircle();
        this.plantBorderTrees();
        this.buildAtmosphere();
    }
    plantBorderTrees() {
        const trunkMaterial = applySurface(new THREE.MeshStandardMaterial({
            color: '#73563c',
            roughness: 1
        }), 'foliage');
        const leafMaterials = [
            '#375940',
            '#486b48',
            '#587a4e'
        ].map((color)=>applySurface(new THREE.MeshStandardMaterial({
                color,
                roughness: 1
            }), 'foliage'));
        let seed = 9147;
        const random = ()=>{
            seed = seed * 16807 % 2147483647;
            return (seed - 1) / 2147483646;
        };
        const placeTreeBasic = (x, z, size)=>{
            const tree = new THREE.Group();
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.7, 7), trunkMaterial);
            trunk.position.y = 0.35;
            trunk.castShadow = true;
            tree.add(trunk);
            for(let tier = 0; tier < 3; tier += 1){
                const crown = new THREE.Mesh(new THREE.ConeGeometry(0.54 - tier * 0.09, 0.78, 7), leafMaterials[(seed + tier) % leafMaterials.length]);
                crown.position.y = 0.65 + tier * 0.42;
                crown.castShadow = true;
                crown.receiveShadow = true;
                tree.add(crown);
            }
            tree.position.set(x, 0, z);
            tree.scale.setScalar(size);
            if (this.blobMaterial && this.blobGeometry) {
                const blob = new THREE.Mesh(this.blobGeometry, this.blobMaterial);
                blob.rotation.x = -Math.PI / 2;
                blob.scale.setScalar(1.3);
                blob.position.y = 0.03;
                tree.add(blob);
            }
            this.scene.add(tree);
            return tree;
        };
        const placeTree = (x, z, size)=>{
            const tree = this.fabTree(x, z, size) ?? placeTreeBasic(x, z, size);
            this.treeObjects.push(tree);
            return tree;
        };
        const rockMaterial = applySurface(new THREE.MeshStandardMaterial({
            color: '#8b8a84',
            roughness: 1,
            flatShading: true
        }), 'stone');
        for(let z = 0; z < GRID_HEIGHT; z += 1){
            for(let x = 0; x < GRID_WIDTH; x += 1){
                if (ringOf(x, z) < 0) continue;
                const terrain = terrainAt(x, z);
                const px = (x + 0.5 - GRID_WIDTH / 2) * CELL, pz = (z + 0.5 - GRID_HEIGHT / 2) * CELL;
                if (terrain === 'forest') {
                    const size = 0.75 + random() * 0.5;
                    this.depositMeshes.set(`${x},${z}`, {
                        object: placeTree(px + (random() - 0.5) * 0.4, pz + (random() - 0.5) * 0.4, size),
                        base: size,
                        max: DEPOSITS.forest.max
                    });
                } else if (terrain === 'rock') {
                    let own = null;
                    try {
                        own = depositRock(random);
                    } catch  {
                        own = null;
                    }
                    const fabRock = own ? null : this.fabRock(random);
                    const rock = own ?? fabRock ?? new THREE.Mesh(new THREE.DodecahedronGeometry(0.34 + random() * 0.2), rockMaterial);
                    rock.position.set(px, own || fabRock ? 0 : 0.2, pz);
                    rock.rotation.set(own || fabRock ? 0 : random() * 3, random() * 3, 0);
                    if (!own && !fabRock) rock.castShadow = true;
                    this.scene.add(rock);
                    this.depositMeshes.set(`${x},${z}`, {
                        object: rock,
                        base: 1,
                        max: DEPOSITS.rock.max
                    });
                }
            }
        }
        for(let i = 0; i < 40; i += 1){
            const phi = i / 40 * Math.PI * 2 + random() * 0.1;
            const reach = (12.4 + random() * 2.2) * CELL;
            placeTree(Math.cos(phi) * reach, Math.sin(phi) * reach, 0.8 + random() * 0.7);
        }
    }
    buildAtmosphere() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const context = canvas.getContext('2d');
        const gradient = context.createRadialGradient(32, 32, 2, 32, 32, 30);
        gradient.addColorStop(0, 'rgba(235, 232, 225, 0.9)');
        gradient.addColorStop(1, 'rgba(235, 232, 225, 0)');
        context.fillStyle = gradient;
        context.fillRect(0, 0, 64, 64);
        const texture = new THREE.CanvasTexture(canvas);
        for(let i = 0; i < this.smoke.length; i += 1){
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
                map: texture,
                transparent: true,
                depthWrite: false,
                opacity: 0
            }));
            sprite.visible = false;
            this.scene.add(sprite);
            this.smokeSprites.push(sprite);
        }
        this.waterMaterial = new THREE.MeshBasicMaterial({
            color: '#6aa3bd',
            transparent: true,
            opacity: 0.72
        });
        const surface = new THREE.BoxGeometry(CELL, 0.02, CELL);
        for(let z = 0; z < GRID_HEIGHT; z += 1){
            for(let x = 0; x < GRID_WIDTH; x += 1){
                if (ringOf(x, z) < 0 || terrainAt(x, z) !== 'water') continue;
                const px = (x + 0.5 - GRID_WIDTH / 2) * CELL, pz = (z + 0.5 - GRID_HEIGHT / 2) * CELL;
                const pond = fabEffect('eau', {
                    largeur: CELL,
                    profondeur: CELL
                });
                if (pond) {
                    pond.position.set(px, -0.045, pz);
                    this.scene.add(pond);
                    continue;
                }
                const water = new THREE.Mesh(surface, this.waterMaterial);
                water.position.set(px, -0.045, pz);
                this.scene.add(water);
            }
        }
        const hillMaterial = applySurface(new THREE.MeshStandardMaterial({
            color: '#71906a',
            roughness: 1,
            flatShading: true
        }), 'foliage');
        for(let i = 0; i < 20; i += 1){
            const angle = i / 20 * Math.PI * 2 + i % 3 * 0.11, reach = (19.5 + i % 4 * 2.2) * CELL, size = 1.5 + i % 5 * 0.45;
            const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), hillMaterial);
            hill.scale.set(size * 1.7, size * 0.55, size * 1.4);
            hill.position.set(Math.cos(angle) * reach, -size * 0.18, Math.sin(angle) * reach);
            hill.rotation.y = i;
            hill.receiveShadow = true;
            this.scene.add(hill);
        }
        const anchors = [];
        for (const [cellKey, deposit] of this.depositMeshes){
            if (deposit.max !== DEPOSITS.forest.max) continue;
            const [cx, cz] = cellKey.split(',').map(Number);
            anchors.push([
                (cx + 0.5 - GRID_WIDTH / 2) * CELL,
                (cz + 0.5 - GRID_HEIGHT / 2) * CELL
            ]);
        }
        this.ambient = new Ambient(this.scene, this.treeObjects, anchors);
        this.weatherFx = new WeatherFx(this.scene, seededRandom(this.seed * 31 + 7), ()=>this.forcedWeather);
    }
    scenery = null;
    sceneryHalf = {
        x: 0,
        z: 0
    };
    library = ModelLibrary.empty();
    procTrees = null;
    banners = null;
    sceneStep = (()=>{
        try {
            return readSavedStep(localStorage);
        } catch  {
            return 0;
        }
    })();
    sceneManual = null;
    governor = null;
    applySceneStep() {
        const level = SCENE_STEPS[Math.max(0, Math.min(MAX_STEP, this.sceneStep))];
        const detailed = !!this.procTrees || this.library.has('tree');
        this.scenery?.traverse((node)=>{
            const mesh = node;
            if (!mesh.isInstancedMesh) return;
            const full = typeof mesh.userData.full === 'number' ? mesh.userData.full : mesh.count;
            const kind = mesh.userData.kind;
            if (kind === 'tree') {
                mesh.count = Math.floor(full * level.trees);
                mesh.visible = mesh.count > 0;
                mesh.castShadow = level.treeShadows;
            } else if (kind === 'rock') {
                mesh.count = Math.floor(full * level.rocks);
                mesh.visible = mesh.count > 0;
            } else if (kind === 'cones') mesh.visible = !detailed || level.trees < 0.35;
        });
    }
    setSceneStep(step, remember = true) {
        this.sceneStep = Math.max(0, Math.min(MAX_STEP, Math.round(step)));
        this.applySceneStep();
        if (remember) {
            try {
                writeSavedStep(localStorage, this.sceneStep);
            } catch  {}
        }
    }
    startGovernor(seconds) {
        this.governor = new SceneGovernor(this.sceneStep, seconds);
        if (this.sceneManual !== null) this.governor.locked = true;
    }
    regulate(ms, seconds) {
        if (!this.governor) return;
        const result = this.governor.push(ms, seconds);
        if (!result.changed) return;
        this.setSceneStep(result.step);
        const name = SCENE_STEPS[result.step].name;
        this.bus.emit('toast', result.reason === 'marge' ? `Décor rétabli (niveau ${name}).` : `Décor allégé (niveau ${name}) pour garder la fluidité.`, result.reason === 'marge' ? 'good' : 'warn');
    }
    cycleSceneMode() {
        const choices = [
            null,
            0,
            2,
            4
        ];
        this.sceneManual = choices[(choices.indexOf(this.sceneManual) + 1) % choices.length];
        if (this.governor) this.governor.locked = this.sceneManual !== null;
        if (this.sceneManual !== null) {
            this.setSceneStep(this.sceneManual, false);
            if (this.governor) this.governor.step = this.sceneManual;
        }
        return this.sceneLabel();
    }
    sceneLabel() {
        return this.sceneManual === null ? `Décor : automatique (${SCENE_STEPS[this.sceneStep].name})` : `Décor : ${SCENE_STEPS[this.sceneManual].name} (fixé)`;
    }
    async preloadScenery(report) {
        report(0, 'Les carriers taillent la pierre…');
        guard('rochers', ()=>warmRocks());
        await new Promise((resolve)=>setTimeout(resolve, 0));
        report(0.15, 'Les forêts de Bretagne poussent…');
        if (this.sceneStep >= SKIP_GENERATION_STEP) report(0.75, 'Machine modeste : arbres simples (le régulateur de fluidité reste actif).');
        else {
            try {
                this.procTrees = await ProcTrees.create((done, total, name)=>report(0.15 + 0.6 * (done / total), `Les forêts de Bretagne poussent : ${name}`));
            } catch  {
                this.procTrees = null;
            }
            if (ProcTrees.lastReport.aborted) this.setSceneStep(MAX_STEP);
        }
        report(0.78, 'Les arbres venus d’ailleurs arrivent…');
        try {
            this.library = await ModelLibrary.load();
        } catch  {
            this.library = ModelLibrary.empty();
        }
        report(0.92, 'On plante les collines…');
        guard('décor', ()=>this.plantScenery(this.sceneryHalf.x, this.sceneryHalf.z));
        report(1, 'Les collines sont plantées.');
    }
    plantScenery(halfWidth, halfHeight) {
        this.sceneryHalf = {
            x: halfWidth,
            z: halfHeight
        };
        if (this.scenery) {
            this.scene.remove(this.scenery);
            this.scenery = null;
        }
        const group = new THREE.Group();
        this.scenery = group;
        this.scene.add(group);
        const flat = 10.4 * CELL + 1.5, half = {
            x: halfWidth,
            z: halfHeight
        };
        const tag = (object, kind)=>{
            object.traverse((node)=>{
                const mesh = node;
                if (mesh.isInstancedMesh) {
                    mesh.userData.kind = kind;
                    mesh.userData.full = mesh.count;
                }
            });
            group.add(object);
        };
        for (const [kind, count] of [
            [
                'tree',
                420
            ],
            [
                'shrub',
                220
            ],
            [
                'rock',
                70
            ],
            [
                'flower',
                260
            ]
        ]){
            if (!this.library.has(kind)) continue;
            const spots = scatterSpots(kind, flat, half, this.seed, count);
            tag(this.library.scatter(kind, spots, assignVariants(this.library.entries(kind), spots.length, this.seed + count)), kind === 'rock' ? 'rock' : kind === 'tree' ? 'tree' : 'other');
        }
        if (!this.library.has('rock')) guard('rochers', ()=>tag(scatterRocks(scatterSpots('rock', flat, half, this.seed, 90), this.seed), 'rock'));
        if (!this.library.has('tree') && this.procTrees) {
            const spots = scatterSpots('tree', flat, half, this.seed, PROC_TREE_COUNT);
            guard('arbres procéduraux', ()=>tag(this.procTrees.scatter(planProcTrees(spots, this.seed)), 'tree'));
        }
        const trees = sceneryTrees(10.4 * CELL + 1.5, {
            x: halfWidth,
            z: halfHeight
        }, this.seed, 420);
        if (!trees.length) {
            this.applySceneStep();
            return;
        }
        const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.09, 0.5, 5), new THREE.MeshStandardMaterial({
            color: '#5a4630',
            roughness: 1
        }), trees.length);
        const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 1.15, 7), applySurface(new THREE.MeshStandardMaterial({
            color: '#ffffff',
            roughness: 1,
            flatShading: true
        }), 'foliage'), trees.length);
        const matrix = new THREE.Matrix4(), color = new THREE.Color();
        trees.forEach((tree, index)=>{
            const lean = tree.scale * (tree.pine ? 1.25 : 0.95);
            matrix.makeScale(tree.scale, tree.scale, tree.scale).setPosition(tree.x, tree.y - 0.08 + 0.25 * tree.scale, tree.z);
            trunks.setMatrixAt(index, matrix);
            matrix.makeScale(tree.scale * (tree.pine ? 0.8 : 1.15), lean, tree.scale * (tree.pine ? 0.8 : 1.15)).setPosition(tree.x, tree.y - 0.08 + 0.5 * tree.scale + 0.55 * lean, tree.z);
            crowns.setMatrixAt(index, matrix);
            crowns.setColorAt(index, color.set(tree.pine ? '#3f6244' : '#5f8a49').offsetHSL((tree.tone - 0.5) * 0.04, 0, (tree.tone - 0.5) * 0.08));
        });
        for (const mesh of [
            trunks,
            crowns
        ]){
            mesh.instanceMatrix.needsUpdate = true;
            mesh.frustumCulled = false;
            mesh.userData.kind = 'cones';
            mesh.userData.full = mesh.count;
            group.add(mesh);
        }
        if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
        this.applySceneStep();
    }
    shapeRelief(geometry) {
        const position = geometry.attributes?.position;
        if (!position?.setZ) return;
        const colors = new Float32Array(position.count * 3);
        for(let i = 0; i < position.count; i += 1){
            const x = position.getX(i), z = -position.getY(i);
            const height = reliefHeight(x, z, 10.4 * CELL + 1.5, this.seed);
            position.setZ(i, height);
            colors.set(reliefTint(height, x, z, this.seed), i * 3);
        }
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.computeVertexNormals();
    }
    updateAtmosphere(dt) {
        this.clock += dt;
        getFab()?.maj?.(this.clock);
        const weather = this.weatherFx?.update(dt, this.seasonIndex());
        this.weatherIntensity = weather ? weather.intensity : 0;
        this.ambient?.update(dt, this.clock, this.dayLight, this.weatherIntensity);
        this.battle?.update(dt, this.clock);
        this.procTrees?.update(this.clock, 0.35 + this.weatherIntensity * 0.5);
        this.banners?.update(this.clock, 0.35 + this.weatherIntensity * 0.5);
        this.soundClock += dt;
        if (this.battle?.active) {
            this.clashClock += dt;
            if (this.clashClock >= 0.7) {
                this.clashClock = 0;
                this.bus.emit('sfx', 'clash');
            }
        }
        if (this.soundClock >= 1) {
            this.soundClock = 0;
            this.groundMaterial?.color.copy(this.greenGround).lerp(this.dryGround, (this.state.wasteland ?? 0) / 100 * 0.85);
            this.bus.emit('ambient', {
                day: this.dayLight,
                season: this.seasonIndex(),
                rain: weather?.kind === 'pluie' ? weather.intensity : 0,
                snow: weather?.kind === 'neige' ? weather.intensity : 0,
                battle: !!this.battle?.active
            });
        }
        if (this.selectionMarker?.visible) this.selectionMarker.material.opacity = 0.3 + 0.14 * Math.sin(this.clock * 3.2);
        this.tickAutosave(dt);
        this.updateGate(dt);
        this.waterMaterial?.color.setHSL(0.55, 0.38, 0.52 + 0.04 * Math.sin(this.clock * 1.4));
        stepSmoke(this.smoke, this.smokeSources, dt, 0.22 + 0.08 * Math.sin(this.clock * 0.3));
        this.smoke.forEach((puff, index)=>{
            const sprite = this.smokeSprites[index], alpha = smokeAlpha(puff);
            sprite.visible = alpha > 0.01;
            if (!sprite.visible) return;
            sprite.position.set(puff.x, puff.y, puff.z);
            sprite.scale.setScalar(smokeSize(puff));
            sprite.material.opacity = alpha;
        });
        for (const mesh of this.placedMeshes.values()){
            const frame = mesh.userData.frame;
            if (frame) frame.visible = mesh.userData.done === false && this.tool !== 'view';
            if (frame?.visible) frame.scale.setScalar(1 + 0.02 * Math.sin(this.clock * 6 + mesh.position.x));
        }
    }
    buildGate(reach) {
        const gate = fabObject('herse', {
            largeur: 6.4,
            hauteur: 5
        });
        if (!gate) return false;
        gate.traverse((object)=>{
            const mesh = object;
            if (mesh.isMesh) {
                mesh.castShadow = true;
                mesh.receiveShadow = true;
            }
        });
        const group = new THREE.Group();
        group.add(gate);
        group.scale.setScalar(UNITS_PER_METER);
        group.position.set(0, 0, reach);
        group.rotation.y = -Math.PI;
        this.scene.add(group);
        const grille = gate.userData.parts ?? gate.userData.parties;
        if (grille?.grille) this.gate = {
            grille: grille.grille,
            lift: 4.5,
            open: 1
        };
        return true;
    }
    updateGate(dt) {
        if (!this.gate) return;
        const threat = nextThreat(this.state);
        const target = this.dayLight > 0.2 && !(threat && threat.inTicks <= 2) ? 1 : 0;
        this.gate.open += (target - this.gate.open) * (1 - Math.exp(-dt / 0.7));
        this.gate.grille.position.y = this.gate.open * this.gate.lift;
    }
    buildFabRamparts(reach, segments, gateIndex) {
        try {
            const chord = 2 * reach * Math.sin(Math.PI / segments);
            const parts = [];
            const scale = new THREE.Matrix4().makeScale(UNITS_PER_METER, UNITS_PER_METER, UNITS_PER_METER);
            const place = (x, z, rotation)=>new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(rotation)).multiply(scale);
            for(let i = 0; i < segments; i += 1){
                if (gateIndex !== null && i === gateIndex) continue;
                const phi = i / segments * Math.PI * 2;
                const wall = fabObject('mur_pierre', {
                    graine: this.seed + i,
                    largeur: chord * 1.04 / UNITS_PER_METER,
                    hauteur: 0.9 / UNITS_PER_METER,
                    epaisseur: 0.36 / UNITS_PER_METER,
                    creneaux: true
                });
                if (!wall) return null;
                parts.push({
                    object: wall,
                    matrix: place(Math.cos(phi) * reach, Math.sin(phi) * reach, -phi - Math.PI / 2)
                });
            }
            for(let i = 0; i < 6; i += 1){
                const phi = i * 60 * Math.PI / 180;
                const tower = fabObject('tour_ronde', {
                    graine: this.seed + 100 + i,
                    rayon: 0.46 / UNITS_PER_METER,
                    hauteur: 1.75 / UNITS_PER_METER
                });
                if (!tower) return null;
                parts.push({
                    object: tower,
                    matrix: place(Math.cos(phi) * reach, Math.sin(phi) * reach, 0)
                });
            }
            const meshes = mergeByMaterial(parts);
            if (!meshes.length) return null;
            for (const mesh of meshes){
                const material = mesh.material.clone();
                mesh.material = material;
                this.fabWallMaterials.push(material);
                this.scene.add(mesh);
            }
            return meshes;
        } catch  {
            return null;
        }
    }
    seatTheTable(radius) {
        const scale = new THREE.Matrix4().makeScale(UNITS_PER_METER * 1.3, UNITS_PER_METER * 1.3, UNITS_PER_METER * 1.3);
        const parts = [];
        for(let i = 0; i < 12; i += 1){
            const stool = fabObject('tabouret', {
                graine: this.seed + i
            });
            if (!stool) return;
            const phi = i / 12 * Math.PI * 2 + Math.PI / 12, reach = radius + 0.3;
            parts.push({
                object: stool,
                matrix: new THREE.Matrix4().makeTranslation(Math.cos(phi) * reach, 0, Math.sin(phi) * reach).multiply(new THREE.Matrix4().makeRotationY(-phi)).multiply(scale)
            });
        }
        for (const mesh of mergeByMaterial(parts)){
            mesh.castShadow = true;
            this.scene.add(mesh);
        }
    }
    buildCircle() {
        const wallMaterial = applySurface(new THREE.MeshStandardMaterial({
            color: '#a9a499',
            roughness: 1
        }), 'wall');
        this.wallMaterial = wallMaterial;
        const towerMaterial = applySurface(new THREE.MeshStandardMaterial({
            color: '#8f8a7f',
            roughness: 1
        }), 'wall');
        const capMaterial = applySurface(new THREE.MeshStandardMaterial({
            color: '#7b3f3a',
            roughness: 1
        }), 'wall');
        const reach = 10.3 * CELL, segments = 56;
        const hasGate = this.buildGate(reach);
        const fabRing = this.buildFabRamparts(reach, segments, hasGate ? 14 : null);
        guard('bannières', ()=>{
            this.banners?.dispose(this.scene);
            this.banners = new Banners(this.scene, reach);
        });
        const segment = new THREE.BoxGeometry(2 * Math.PI * reach / segments * 1.03, 0.9, 0.34);
        for(let i = 0; i < segments && !fabRing; i += 1){
            if (hasGate && i === 14) continue;
            const phi = i / segments * Math.PI * 2;
            const wall = new THREE.Mesh(segment, wallMaterial);
            wall.position.set(Math.cos(phi) * reach, 0.45, Math.sin(phi) * reach);
            wall.rotation.y = -phi - Math.PI / 2;
            wall.castShadow = true;
            wall.receiveShadow = true;
            this.scene.add(wall);
        }
        for(let i = 0; i < 6; i += 1){
            const phi = i * 60 * Math.PI / 180, edge = (i * 60 + 30) * Math.PI / 180;
            const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.7, 10), towerMaterial);
            tower.position.set(Math.cos(phi) * reach, 0.85, Math.sin(phi) * reach);
            tower.castShadow = true;
            const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.6, 10), capMaterial);
            cap.position.set(tower.position.x, 2, tower.position.z);
            if (fabRing) {
                tower.visible = false;
                cap.visible = false;
            }
            const line = new THREE.Mesh(new THREE.BoxGeometry(8.2 * CELL, 0.012, 0.045), new THREE.MeshBasicMaterial({
                color: '#f1e3b5',
                transparent: true,
                opacity: 0.4
            }));
            line.position.set(Math.cos(edge) * 5.6 * CELL, 0.03, Math.sin(edge) * 5.6 * CELL);
            line.rotation.y = -edge;
            this.scene.add(tower, cap, line);
            const label = makeLabel(`${KNIGHTS[i].name} · ${KNIGHTS[i].role}`, SECTOR_COLORS[i]);
            label.position.set(Math.cos(phi) * 8.5 * CELL, 1.4, Math.sin(phi) * 8.5 * CELL);
            label.visible = false;
            this.sectorLabels.push(label);
            this.scene.add(label);
        }
        const table = new THREE.Mesh(new THREE.CylinderGeometry(1.4 * CELL, 1.4 * CELL, 0.12, 40), new THREE.MeshStandardMaterial({
            color: '#7a5a3b',
            roughness: 0.9
        }));
        table.position.y = 0.06;
        table.castShadow = true;
        table.receiveShadow = true;
        this.scene.add(table);
        guard('sièges de la Table', ()=>this.seatTheTable(1.4 * CELL));
        this.addAmbience();
        this.lockRings = [
            [
                4.5,
                7.5
            ],
            [
                7.5,
                9.5
            ]
        ].map(([inner, outer])=>{
            const veil = new THREE.Mesh(new THREE.RingGeometry(inner * CELL, outer * CELL, 72), new THREE.MeshBasicMaterial({
                color: '#1d2a22',
                transparent: true,
                opacity: 0.38,
                depthWrite: false,
                side: THREE.DoubleSide
            }));
            veil.rotation.x = -Math.PI / 2;
            veil.position.y = 0.07;
            this.scene.add(veil);
            return veil;
        });
    }
    fabTree(x, z, size) {
        if (!flags.fab) return null;
        this.treeVariants ??= Array.from({
            length: 8
        }, (_, index)=>fabObject('arbre', {
                graine: this.seed + index,
                espece: index % 4 === 3 ? 'sapin' : 'feuillu'
            })).filter((tree)=>tree !== null).map((tree)=>{
            tree.userData.unit = 1.6 / Math.max(new THREE.Box3().setFromObject(tree).getSize(new THREE.Vector3()).y, 0.01);
            tree.traverse((object)=>{
                const mesh = object;
                if (mesh.isMesh) {
                    mesh.castShadow = true;
                    mesh.receiveShadow = true;
                }
            });
            return tree;
        });
        if (!this.treeVariants.length) return null;
        const hash = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
        const source = this.treeVariants[Math.floor(hash * this.treeVariants.length)];
        const child = source.clone(true);
        child.scale.setScalar(source.userData.unit);
        child.rotation.y = hash * Math.PI * 2;
        const tree = new THREE.Group();
        tree.add(child);
        tree.position.set(x, 0, z);
        tree.scale.setScalar(size);
        if (this.blobMaterial && this.blobGeometry) {
            const blob = new THREE.Mesh(this.blobGeometry, this.blobMaterial);
            blob.rotation.x = -Math.PI / 2;
            blob.scale.setScalar(1.3);
            blob.position.y = 0.03;
            tree.add(blob);
        }
        this.scene.add(tree);
        return tree;
    }
    fabRock(random) {
        if (!flags.fab) return null;
        this.rockVariants ??= Array.from({
            length: 5
        }, (_, index)=>fabObject('rocher', {
                graine: this.seed + index,
                taille: 2
            })).filter((rock)=>rock !== null);
        if (!this.rockVariants.length) return null;
        const child = this.rockVariants[Math.floor(random() * this.rockVariants.length)].clone(true);
        const size = new THREE.Box3().setFromObject(child).getSize(new THREE.Vector3());
        child.scale.setScalar(0.7 / Math.max(size.x, size.z, 0.01));
        child.traverse((object)=>{
            const mesh = object;
            if (mesh.isMesh) {
                mesh.castShadow = true;
                mesh.receiveShadow = true;
            }
        });
        const rock = new THREE.Group();
        rock.add(child);
        this.scene.add(rock);
        return rock;
    }
    addAmbience() {
        for (const [sx, sz] of [
            [
                1,
                1
            ],
            [
                1,
                -1
            ],
            [
                -1,
                1
            ],
            [
                -1,
                -1
            ]
        ]){
            const brazier = fabObject('brasero', {
                graine: 1
            });
            if (!brazier) return;
            brazier.scale.setScalar(UNITS_PER_METER * 1.8);
            brazier.position.set(sx * 1.26, 0.12, sz * 1.26);
            brazier.traverse((object)=>{
                const mesh = object;
                if (mesh.isMesh) mesh.castShadow = true;
            });
            this.scene.add(brazier);
        }
    }
    makeRoot(kind) {
        const prototype = this.prototypes.get(kind);
        if (!prototype) return null;
        const size = definition(kind).footprint;
        const root = new THREE.Group();
        const model = prototype.clone(true);
        const dimensions = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
        const fit = size * CELL * (kind === 'road' ? 0.99 : 0.76) / Math.max(dimensions.x, dimensions.z, 0.01);
        model.scale.multiplyScalar(prototype.userData.natural ? Math.min(1, fit) : fit);
        model.updateMatrixWorld(true);
        model.position.y -= new THREE.Box3().setFromObject(model).min.y;
        root.add(model);
        root.traverse((object)=>{
            const mesh = object;
            if (mesh.isMesh) {
                mesh.castShadow = kind !== 'road';
                mesh.receiveShadow = true;
            }
        });
        return root;
    }
    buildingAt(x, z) {
        return this.state.buildings.find((building)=>{
            const size = definition(building.kind).footprint;
            return x >= building.x && x < building.x + size && z >= building.z && z < building.z + size;
        });
    }
    buildingKind(id) {
        return this.state.buildings.find((building)=>building.id === id)?.kind ?? this.selectedBuilding;
    }
    useMove(cell) {
        if (this.moveSource === null) {
            const target = this.buildingAt(cell.x, cell.z);
            if (!target || target.kind === 'keep' || target.kind === 'road' || !isComplete(target)) {
                this.bus.emit('toast', 'Choisissez un bâtiment achevé (ni route, ni donjon).', 'warn');
                return;
            }
            this.moveSource = target.id;
            this.bus.emit('toast', `${definition(target.kind).name} : choisissez la nouvelle parcelle (${costText(moveCost(target))}).`, 'good');
            this.updateHover();
            return;
        }
        const result = moveBuilding(this.state, this.moveSource, cell.x, cell.z);
        if (!result.result.ok) {
            this.bus.emit('toast', describe(result.result), 'warn');
            return;
        }
        const old = this.placedMeshes.get(this.moveSource);
        if (old) {
            this.scene.remove(old);
            this.placedMeshes.delete(this.moveSource);
        }
        this.state.resources = result.state.resources;
        this.state.buildings = result.state.buildings;
        this.moveSource = null;
        this.bus.emit('toast', 'Le chantier de déménagement commence.', 'good');
        this.syncMeshes();
        this.save();
        this.updateHover();
        this.bus.emit('change');
    }
    sendExpedition(knight, dest) {
        const result = sendRule(this.state, knight, dest);
        if (!result.ok) {
            this.bus.emit('toast', result.reason === 'dead' ? 'Ce chevalier n’est plus.' : result.reason === 'loyalty' ? 'Sa loyauté est trop faible pour qu’il accepte.' : 'Il est déjà parti.', 'warn');
            return;
        }
        this.state.expeditions = result.state.expeditions;
        this.bus.emit('toast', `${KNIGHTS.find((entry)=>entry.id === knight).name} part : ${DESTINATIONS[dest].name.toLowerCase()}.`, 'good');
        this.save();
        this.bus.emit('change');
    }
    defend(action) {
        const result = action === 'recruit' ? recruitSoldier(this.state) : action === 'fortify' ? fortifyWalls(this.state) : action === 'mend' ? mendWalls(this.state) : {
            state: setStance(this.state, action),
            ok: true,
            reason: undefined
        };
        if (!result.ok) {
            const reasons = {
                none: 'Il faut une tour des remparts ou un donjon pour loger des soldats.',
                cap: 'La garnison est au complet.',
                resources: 'Les réserves sont insuffisantes.',
                max: 'Les murs ont atteint leur niveau maximal.',
                fine: 'Les murs sont intacts.'
            };
            this.bus.emit('toast', reasons[result.reason ?? 'resources'], 'warn');
            return;
        }
        Object.assign(this.state, {
            resources: result.state.resources,
            walls: result.state.walls,
            garrison: result.state.garrison,
            stance: result.state.stance
        });
        this.syncMeshes();
        this.save();
        this.bus.emit('change');
    }
    cyclePriority(category) {
        this.state.priorities[category] = (this.state.priorities[category] + 1) % 3;
        this.save();
        this.bus.emit('change');
    }
    trade(action, resource) {
        const result = tradeRule(this.state, action, resource);
        if (!result.ok) {
            const reasons = {
                closed: 'Pas de caravane : bâtissez un marché et attendez les marchands.',
                gold: 'Pas assez de deniers.',
                stock: 'Pas assez de stock à vendre.',
                cap: 'Vos entrepôts sont pleins.'
            };
            this.bus.emit('toast', reasons[result.reason ?? 'closed'], 'warn');
            return;
        }
        this.state.resources = result.state.resources;
        this.save();
        this.bus.emit('change');
    }
    setBuilderShare(share) {
        this.state.builderShare = Math.max(0.25, Math.min(0.75, share));
        this.save();
        this.bus.emit('change');
    }
    inspectedId = null;
    selectionMarker = null;
    updateSelection() {
        const building = this.inspected();
        if (!building || this.tool !== 'view') {
            if (this.selectionMarker) this.selectionMarker.visible = false;
            return;
        }
        if (!this.selectionMarker) {
            this.selectionMarker = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
                color: '#e6c872',
                transparent: true,
                opacity: 0.4,
                depthWrite: false,
                side: THREE.DoubleSide
            }));
            this.selectionMarker.rotation.x = -Math.PI / 2;
            this.scene.add(this.selectionMarker);
        }
        const size = definition(building.kind).footprint;
        this.selectionMarker.scale.set(size * CELL + 0.12, size * CELL + 0.12, 1);
        this.selectionMarker.position.copy(this.cellCenter(building.x, building.z, size)).setY(0.07);
        this.selectionMarker.visible = true;
    }
    history = sanitizeHistory((()=>{
        try {
            return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
        } catch  {
            return [];
        }
    })());
    recordHistory() {
        this.history = recordSample(this.history, {
            tick: this.state.tick ?? 0,
            wood: this.state.resources.wood,
            stone: this.state.resources.stone,
            food: this.state.resources.food,
            gold: this.state.resources.gold,
            pop: population(this.state),
            hope: this.state.mood.hope,
            anger: this.state.mood.discontent
        });
        try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(this.history));
        } catch  {}
    }
    inspectCell(cell) {
        const found = cell ? this.buildingAt(cell.x, cell.z) : undefined;
        this.inspectedId = found && found.kind !== 'road' ? found.id : null;
        this.bus.emit('change');
    }
    inspected() {
        return this.inspectedId === null ? null : this.state.buildings.find((building)=>building.id === this.inspectedId) ?? null;
    }
    actOnInspected(action) {
        const building = this.inspected();
        if (!building || this.state.lost) return;
        const previous = this.tool;
        this.tool = action;
        this.useTool({
            x: building.x,
            z: building.z
        });
        this.tool = previous;
        if (action === 'demolish') this.inspectedId = null;
        this.bus.emit('change');
    }
    useTool(cell) {
        if (this.tool === 'move') {
            this.useMove(cell);
            return;
        }
        const target = this.buildingAt(cell.x, cell.z);
        if (!target) {
            this.bus.emit('toast', 'Aucun bâtiment sur cette parcelle.', 'warn');
            return;
        }
        const name = definition(target.kind).name;
        if (this.tool === 'repair') {
            const result = repairBuilding(this.state, target.id);
            if (!result.ok) {
                this.bus.emit('toast', result.reason === 'site' ? 'Le chantier n’est pas terminé.' : result.reason === 'fine' ? 'Ce bâtiment est en bon état.' : 'Les réserves sont insuffisantes.', 'warn');
                return;
            }
            this.state.resources = result.state.resources;
            this.state.buildings = result.state.buildings;
            this.bus.emit('toast', `${name} réparé.`, 'good');
        } else if (this.tool === 'demolish') {
            const result = demolishBuilding(this.state, target.id);
            if (!result.ok) {
                this.bus.emit('toast', 'Ce bâtiment ne peut pas être démoli.', 'warn');
                return;
            }
            this.state.resources = result.state.resources;
            this.state.buildings = result.state.buildings;
            this.bus.emit('toast', `${name} démoli : la moitié des matériaux est récupérée.`, 'good');
        } else {
            const result = upgradeBuilding(this.state, target.id);
            if (!result.ok) {
                const reasons = {
                    max: 'Niveau maximal atteint.',
                    locked: upgradeRequirement(this.state, target) === 'keep' ? 'Le niveau 4 exige un donjon achevé.' : 'Le niveau 5 exige une cathédrale achevée.',
                    site: 'Le chantier n’est pas terminé.',
                    kind: 'Une route ne s’améliore pas.',
                    resources: 'Les réserves sont insuffisantes.'
                };
                this.bus.emit('toast', reasons[result.reason ?? 'resources'], 'warn');
                return;
            }
            this.state.resources = result.state.resources;
            this.state.buildings = result.state.buildings;
            this.state.walls = result.state.walls;
            this.bus.emit('toast', `${name} améliorée : niveau ${levelOf(this.buildingAt(cell.x, cell.z))}.`, 'good');
        }
        this.syncMeshes();
        this.save();
        this.updateHover();
        this.bus.emit('change');
    }
    syncMeshes() {
        const ids = new Set(this.state.buildings.map((building)=>building.id));
        for (const [id, mesh] of this.placedMeshes)if (!ids.has(id)) {
            this.scene.remove(mesh);
            this.placedMeshes.delete(id);
            this.ambient?.unregister(id);
        }
        for (const building of this.state.buildings){
            this.addBuildingMesh(building);
            const mesh = this.placedMeshes.get(building.id);
            if (!mesh) continue;
            const done = isComplete(building);
            const rise = done ? 1 : 0.2 + 0.8 * ((building.progress ?? 0) / BUILD_TIME[building.kind]);
            const grow = 1 + 0.06 * (levelOf(building) - 1), base = mesh.userData.base;
            mesh.children[0].scale.set(base.x * grow, base.y * rise * grow, base.z * grow);
            if (mesh.userData.done === false && done) this.bus.emit('sfx', 'done');
            mesh.userData.done = done;
            mesh.userData.frame.visible = !done && this.tool !== 'view';
        }
        for (const [cellKey, deposit] of this.depositMeshes){
            const ratio = (this.state.deposits[cellKey] ?? deposit.max) / deposit.max;
            deposit.object.visible = ratio > 0.02;
            deposit.object.scale.setScalar(deposit.base * (0.35 + 0.65 * ratio));
        }
        const cold = this.seasonIndex() >= 2;
        this.smokeSources = this.state.buildings.filter((building)=>isComplete(building) && (building.kind === 'bakery' || building.kind === 'lodge' || cold && (building.kind === 'cottage' || building.kind === 'tavern'))).map((building)=>{
            const center = this.cellCenter(building.x, building.z, definition(building.kind).footprint);
            return {
                x: center.x + 0.18,
                y: 1,
                z: center.z + 0.1
            };
        });
        this.syncVillagers();
        this.wallMaterial?.color.set(this.state.walls.hp > 60 ? '#a9a499' : this.state.walls.hp > 30 ? '#b39a86' : '#b8806a');
        for (const material of this.fabWallMaterials)material.color.set(this.state.walls.hp > 60 ? '#ffffff' : this.state.walls.hp > 30 ? '#e8d3c4' : '#e2a98f');
        this.applySeason();
        this.refreshOverlay();
    }
    applySeason() {
        const season = this.seasonIndex();
        if (season === this.season || !this.tiles) return;
        this.season = season;
        const look = SEASON_LOOKS[season];
        this.tiles.material.color.set(look.tint);
        this.tilesFull?.material?.color.set(look.tint);
        this.scene.background.set(look.sky);
        this.scene.fog?.color.set(look.sky);
    }
    syncVillagers() {
        const wanted = Math.min(24, population(this.state));
        const hub = this.cellCenter(CENTER + 2, CENTER, 1);
        while(this.villagers.length < wanted){
            const mesh = makeVillager(this.villagers.length);
            mesh.position.set(hub.x, 0.05, hub.z);
            this.scene.add(mesh);
            this.villagers.push({
                mesh,
                path: [],
                wait: Math.random() * 3,
                phase: 'back',
                role: 'worker',
                cell: [
                    CENTER + 2,
                    CENTER
                ],
                dest: [
                    CENTER + 2,
                    CENTER
                ]
            });
        }
        while(this.villagers.length > wanted)this.scene.remove(this.villagers.pop().mesh);
        const monks = countBuildings(this.state, 'cathedral') > 0 ? 2 : 0;
        while(this.monks.length < monks){
            const mesh = makeVillager(this.monks.length, true);
            mesh.position.set(hub.x, 0.05, hub.z);
            this.scene.add(mesh);
            this.monks.push({
                mesh,
                path: [],
                wait: 1 + this.monks.length * 2,
                phase: 'back',
                role: 'worker',
                cell: [
                    CENTER + 2,
                    CENTER
                ],
                dest: [
                    CENTER + 2,
                    CENTER
                ],
                monk: true
            });
        }
        while(this.monks.length > monks)this.scene.remove(this.monks.pop().mesh);
        this.everyone = [
            ...this.villagers,
            ...this.monks
        ];
    }
    assignVillager(villager) {
        const hub = [
            CENTER + 2,
            CENTER
        ];
        const { body, load } = villager.mesh.userData;
        let dest = hub;
        if (villager.phase === 'back' && villager.monk) {
            const church = this.state.buildings.find((building)=>building.kind === 'cathedral' && isComplete(building));
            const access = church ? accessCell(this.state, church) : null;
            if (!access) {
                villager.wait = 2;
                return;
            }
            villager.role = 'worker';
            dest = access;
        } else if (villager.phase === 'back') {
            const index = this.villagers.indexOf(villager);
            const sites = this.state.buildings.filter((building)=>!isComplete(building));
            const works = this.state.buildings.filter((building)=>isComplete(building) && [
                    'sawmill',
                    'quarry',
                    'farm',
                    'market'
                ].includes(building.kind));
            const builder = sites.length > 0 && (index % 2 === 0 || works.length === 0);
            const target = builder ? sites[index % sites.length] : works[index % Math.max(1, works.length)];
            const access = target ? accessCell(this.state, target) : null;
            if (!access) {
                villager.wait = 2;
                return;
            }
            villager.role = builder ? 'builder' : 'worker';
            villager.job = builder ? 'masse' : target ? WORK_TOOLS[target.kind] ?? null : null;
            dest = access;
        }
        const cells = roadPath(this.state, villager.cell, dest);
        if (!cells) {
            villager.cell = hub;
            villager.phase = 'back';
            const spot = this.cellCenter(hub[0], hub[1], 1);
            villager.mesh.position.set(spot.x, 0.05, spot.z);
            villager.wait = 2;
            return;
        }
        villager.path = cells.slice(1).map(([x, z])=>this.cellCenter(x, z, 1).setY(0.05));
        villager.dest = dest;
        villager.phase = villager.phase === 'back' ? 'out' : 'back';
        this.showTool(villager);
        if (body) body.material.color.set(VILLAGER_COLORS[villager.role]);
        load.visible = villager.phase === 'back' && villager.role === 'worker' && !villager.monk;
        if (!villager.path.length) villager.wait = 1.5;
    }
    showTool(villager) {
        const person = villager.mesh.userData.person;
        const fab = getFab();
        if (!person || !fab?.equiper) return;
        const tools = villager.mesh.userData.tools ??= {};
        const wanted = villager.phase === 'out' && !villager.monk ? villager.job ?? null : null;
        try {
            if (wanted && !(wanted in tools)) {
                const tool = fabObject(wanted);
                tools[wanted] = tool ? fab.equiper(person, tool, 'main_d') : null;
            }
        } catch  {
            tools[wanted ?? ''] = null;
        }
        for (const [name, tool] of Object.entries(tools))if (tool) tool.visible = name === wanted;
    }
    animate(villager, move, speed = 1, amplitude = 1) {
        const person = villager.mesh.userData.person;
        if (person) getFab()?.animer?.(person, move, this.clock + (villager.mesh.id | 0) % 17 * 0.37, {
            vitesse: speed,
            ampleur: amplitude
        });
    }
    moveVillagers(dt) {
        for (const villager of this.everyone){
            if (villager.wait > 0) {
                villager.wait -= dt;
                if (villager.phase === 'out' && !villager.monk && (villager.role === 'worker' || villager.role === 'builder')) this.animate(villager, 'attaque', 0.55, 0.5);
                else this.animate(villager, 'repos');
                villager.mesh.position.y = 0.05 + (villager.phase === 'out' && villager.role === 'builder' ? Math.abs(Math.sin(performance.now() / 130)) * 0.07 : 0);
                continue;
            }
            const next = villager.path[0];
            if (!next) {
                this.assignVillager(villager);
                continue;
            }
            const burdened = villager.phase === 'back' && villager.role === 'worker' && !villager.monk;
            this.animate(villager, 'marche', burdened ? 0.8 : 1, burdened ? 0.85 : 1);
            const delta = this.scratch.copy(next).sub(villager.mesh.position);
            delta.y = 0;
            const step = (burdened ? 0.85 : 1.1) * dt;
            if (delta.length() <= step) {
                villager.mesh.position.set(next.x, 0.05, next.z);
                villager.path.shift();
                if (!villager.path.length) {
                    villager.cell = villager.dest;
                    villager.wait = villager.phase === 'out' ? 3 + Math.random() * 3 : 0.5;
                }
            } else {
                delta.normalize().multiplyScalar(step);
                villager.mesh.position.add(delta);
                villager.mesh.rotation.y = Math.atan2(delta.x, delta.z);
            }
        }
    }
    cellCenter(x, z, size) {
        return new THREE.Vector3((x + size / 2 - GRID_WIDTH / 2) * CELL, 0, (z + size / 2 - GRID_HEIGHT / 2) * CELL);
    }
    addBuildingMesh(building) {
        if (this.placedMeshes.has(building.id)) return;
        const root = this.makeRoot(building.kind);
        if (!root) return;
        const size = definition(building.kind).footprint;
        root.position.copy(this.cellCenter(building.x, building.z, size)).setY(0.015);
        if (building.kind !== 'road') root.rotation.y = (Math.imul(building.id, 2654435761) >>> 0) % 4 * (Math.PI / 2);
        root.userData.base = root.children[0].scale.clone();
        const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(size * CELL * 0.9, 1.9, size * CELL * 0.9)), new THREE.LineBasicMaterial({
            color: '#d9a441'
        }));
        frame.position.y = 0.95;
        root.userData.frame = frame;
        root.add(frame);
        if (this.blobMaterial && this.blobGeometry && building.kind !== 'road') {
            const blob = new THREE.Mesh(this.blobGeometry, this.blobMaterial);
            blob.rotation.x = -Math.PI / 2;
            blob.scale.setScalar(size * CELL * 1.5);
            blob.position.y = 0.01;
            root.add(blob);
        }
        this.scene.add(root);
        this.placedMeshes.set(building.id, root);
        this.ambient?.register(building.id, root);
    }
    handlePointerMove = (event)=>{
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const point = this.raycaster.ray.intersectPlane(this.groundPlane, new THREE.Vector3());
        if (!point) {
            this.hoverCell = null;
        } else {
            const x = Math.floor((point.x + GRID_WIDTH * CELL / 2) / CELL);
            const z = Math.floor((point.z + GRID_HEIGHT * CELL / 2) / CELL);
            this.hoverCell = x >= 0 && z >= 0 && x < GRID_WIDTH && z < GRID_HEIGHT ? {
                x,
                z
            } : null;
        }
        this.updateHover();
        this.bus.emit('hover', this.tool !== 'build' && !(this.tool === 'move' && this.moveSource !== null) ? this.toolHint : this.ghostCheck.ok ? this.ghostInfo : describe(this.ghostCheck), event.clientX, event.clientY);
    };
    handleCanvasClick = (event)=>{
        if (!this.ready || event.button !== 0 || this.state.lost || performance.now() < this.suppressClickUntil) return;
        if (this.tool === 'view') {
            this.inspectCell(this.hoverCell);
            return;
        }
        if (!this.hoverCell) return;
        const cell = this.hoverCell;
        if (this.tool !== 'build') {
            this.useTool(cell);
            return;
        }
        const result = placeBuilding(this.state, this.selectedBuilding, cell.x, cell.z);
        if (!result.result.ok) {
            this.bus.emit('toast', describe(result.result), 'warn');
            return;
        }
        this.bus.emit('sfx', 'build');
        const built = result.state.buildings[result.state.buildings.length - 1];
        this.state.resources = result.state.resources;
        this.state.buildings = result.state.buildings;
        this.state.won = result.state.won;
        this.syncMeshes();
        this.bus.emit('toast', built.kind === 'road' ? 'Route tracée.' : `${definition(built.kind).name} : le chantier commence.`, 'good');
        this.save();
        this.updateHover();
        this.bus.emit('change');
    };
    handleWheel = (event)=>{
        event.preventDefault();
        this.view = zoomView(this.view, Math.exp(event.deltaY * 0.0012 * CONFIG.camera.zoomSpeed));
        this.updateCamera();
    };
    moveTarget(dx, dz) {
        const next = clampTarget(this.target.x + dx, this.target.z + dz);
        this.target.x = next.x;
        this.target.z = next.z;
    }
    cameraCommand(command) {
        const turn = Math.PI / 12;
        if (command === 'rotate-left') this.view = rotateView(this.view, -turn);
        else if (command === 'rotate-right') this.view = rotateView(this.view, turn);
        else if (command === 'tilt-up') this.view = rotateView(this.view, 0, 0.1);
        else if (command === 'tilt-down') this.view = rotateView(this.view, 0, -0.1);
        else if (command === 'zoom-in') this.view = zoomView(this.view, 0.72);
        else if (command === 'zoom-out') this.view = zoomView(this.view, 1.38);
        else {
            this.view = {
                ...DEFAULT_VIEW
            };
            this.target.set(0, 0, 0);
        }
        this.updateCamera();
    }
    dragMode = null;
    dragStart = {
        x: 0,
        y: 0
    };
    suppressClickUntil = 0;
    touches = new Map();
    gesture = null;
    touchState() {
        const points = [
            ...this.touches.values()
        ];
        if (points.length < 2) return null;
        const [a, b] = points;
        return {
            distance: Math.hypot(b.x - a.x, b.y - a.y),
            angle: Math.atan2(b.y - a.y, b.x - a.x),
            cx: (a.x + b.x) / 2,
            cy: (a.y + b.y) / 2
        };
    }
    handlePointerDown = (event)=>{
        if (event.pointerType === 'touch') {
            this.touches.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY
            });
            this.gesture = this.touchState();
            if (this.gesture) this.suppressClickUntil = performance.now() + 400;
            return;
        }
        if (event.button === 2 || event.button === 1) {
            this.dragMode = event.button === 1 || event.shiftKey ? 'pan' : 'rotate';
            this.dragStart = {
                x: event.clientX,
                y: event.clientY
            };
            this.canvas.setPointerCapture?.(event.pointerId);
            this.canvas.classList.add('is-panning');
        }
    };
    handlePointerUp = (event)=>{
        if (event && event.pointerType === 'touch') {
            this.touches.delete(event.pointerId);
            if (this.gesture) this.suppressClickUntil = performance.now() + 300;
            this.gesture = this.touchState();
        }
        this.dragMode = null;
        this.canvas.classList.remove('is-panning');
    };
    handleDragMove = (event)=>{
        if (event.pointerType === 'touch' && this.touches.has(event.pointerId)) {
            this.touches.set(event.pointerId, {
                x: event.clientX,
                y: event.clientY
            });
            const now = this.touchState();
            if (now && this.gesture) {
                const result = pinch(this.view, this.gesture, now);
                this.view = result.view;
                this.moveTarget(result.pan.x, result.pan.z);
                this.gesture = now;
                this.suppressClickUntil = performance.now() + 300;
                this.updateCamera();
            }
            return;
        }
        if (!this.dragMode) return;
        const dx = event.clientX - this.dragStart.x;
        const dy = event.clientY - this.dragStart.y;
        this.dragStart = {
            x: event.clientX,
            y: event.clientY
        };
        if (this.dragMode === 'rotate') this.view = rotateView(this.view, dx * 0.006, dy * 0.005);
        else {
            const pan = dragPan(this.view, dx, dy);
            this.moveTarget(pan.x, pan.z);
        }
        this.updateCamera();
    };
    preventContextMenu = (event)=>event.preventDefault();
    bindPointer() {
        this.canvas.addEventListener('pointermove', this.handlePointerMove);
        this.canvas.addEventListener('click', this.handleCanvasClick);
        this.canvas.addEventListener('wheel', this.handleWheel, {
            passive: false
        });
        this.canvas.addEventListener('pointerdown', this.handlePointerDown);
        this.canvas.addEventListener('pointerup', this.handlePointerUp);
        this.canvas.addEventListener('pointercancel', this.handlePointerUp);
        this.canvas.addEventListener('contextmenu', this.preventContextMenu);
        this.canvas.addEventListener('pointermove', this.handleDragMove);
    }
    updateHover() {
        this.updateSelection();
        this.lockRings.forEach((veil, index)=>{
            veil.visible = this.tool !== 'view' && !ringUnlocked(this.state, index + 2);
        });
        if (this.tool === 'view') {
            this.hoverMarker.visible = false;
            if (this.ghost) this.ghost.visible = false;
            if (this.influence) this.influence.visible = false;
            this.ghostCheck = {
                ok: true
            };
            this.ghostInfo = null;
            this.toolHint = null;
            return;
        }
        if (!this.ready || !this.hoverCell) {
            this.hoverMarker.visible = false;
            if (this.ghost) this.ghost.visible = false;
            if (this.influence) this.influence.visible = false;
            this.ghostCheck = {
                ok: true
            };
            this.ghostInfo = null;
            return;
        }
        if (this.tool !== 'build' && !(this.tool === 'move' && this.moveSource !== null)) {
            const target = this.buildingAt(this.hoverCell.x, this.hoverCell.z);
            const spot = this.cellCenter(this.hoverCell.x, this.hoverCell.z, 1);
            if (this.ghost) this.ghost.visible = false;
            if (this.influence) this.influence.visible = false;
            if (Math.abs(this.hoverMarker.geometry.parameters.width - (CELL - 0.1)) > 0.001) {
                this.hoverMarker.geometry.dispose();
                this.hoverMarker.geometry = new THREE.PlaneGeometry(CELL - 0.1, CELL - 0.1);
            }
            this.hoverMarker.position.set(spot.x, 0.055, spot.z);
            this.hoverMarker.material.color.set(!target ? '#8a8a8a' : this.tool === 'demolish' ? '#d9663f' : this.tool === 'repair' ? '#6fb3e0' : '#7fc18a');
            this.hoverMarker.visible = true;
            this.toolHint = !target ? null : this.tool === 'demolish' ? `Démolir : ${definition(target.kind).name} (la moitié des matériaux est récupérée)` : this.tool === 'repair' ? `Réparer : ${definition(target.kind).name}, usure ${Math.round(wearOf(target))} % (${costText(repairCost(target)) || 'gratuit'})` : this.tool === 'move' ? `Déplacer : ${definition(target.kind).name} (${costText(moveCost(target))}, puis nouveau chantier)` : levelOf(target) >= MAX_LEVEL ? 'Niveau maximal atteint' : `Améliorer : ${definition(target.kind).name}, niveau ${levelOf(target) + 1} (${costText(upgradeCost(target))})`;
            this.ghostCheck = {
                ok: true
            };
            this.ghostInfo = null;
            return;
        }
        const moving = this.tool === 'move' && this.moveSource !== null;
        const kind = moving ? this.buildingKind(this.moveSource) : this.selectedBuilding;
        const def = definition(kind), size = def.footprint;
        const check = moving ? checkMove(this.state, this.moveSource, this.hoverCell.x, this.hoverCell.z) : checkPlacement(this.state, kind, this.hoverCell.x, this.hoverCell.z);
        this.ghostCheck = check;
        const reserve = check.ok ? depositAt(this.state, kind, this.hoverCell.x, this.hoverCell.z) : null;
        this.ghostInfo = reserve ? `Réserve à portée : ${reserve.stock} ${reserve.resource === 'wood' ? 'bois' : 'pierre'}` : null;
        const markerSize = Math.max(0.25, size * CELL - 0.1);
        if (Math.abs(this.hoverMarker.geometry.parameters.width - markerSize) > 0.001) {
            this.hoverMarker.geometry.dispose();
            this.hoverMarker.geometry = new THREE.PlaneGeometry(markerSize, markerSize);
        }
        const center = this.cellCenter(this.hoverCell.x, this.hoverCell.z, size);
        this.hoverMarker.position.set(center.x, 0.055, center.z);
        this.hoverMarker.material.color.set(check.ok ? '#e6c879' : '#bc6e55');
        this.hoverMarker.material.opacity = check.ok ? 0.42 : 0.34;
        this.hoverMarker.visible = true;
        if (this.ghostKind !== kind) {
            if (this.ghost) this.scene.remove(this.ghost);
            this.ghost = this.makeRoot(kind);
            this.ghostKind = kind;
            this.ghost?.traverse((object)=>{
                const mesh = object;
                if (!mesh.isMesh) return;
                mesh.castShadow = false;
                mesh.material = Array.isArray(mesh.material) ? mesh.material.map((material)=>material.clone()) : mesh.material.clone();
                for (const material of materialsOf(mesh.material))Object.assign(material, {
                    transparent: true,
                    opacity: 0.6,
                    depthWrite: false
                });
            });
            if (this.ghost) this.scene.add(this.ghost);
        }
        if (this.ghost) {
            this.ghost.position.copy(center).setY(0.06);
            this.ghost.visible = true;
            this.ghost.traverse((object)=>{
                const mesh = object;
                if (!mesh.isMesh) return;
                for (const material of materialsOf(mesh.material)){
                    if (material.emissive) {
                        material.emissive.set(check.ok ? '#3d7a3a' : '#a8392c');
                        material.emissiveIntensity = 0.55;
                    }
                }
            });
        }
        const radius = def.influence ? (def.influence + size / 2) * CELL : 0;
        if (radius && (!this.influence || this.influence.userData.radius !== radius)) {
            if (this.influence) {
                this.scene.remove(this.influence);
                this.influence.geometry.dispose();
            }
            this.influence = new THREE.Mesh(new THREE.RingGeometry(radius - 0.05, radius, 64), new THREE.MeshBasicMaterial({
                color: '#f1d98a',
                transparent: true,
                opacity: 0.7,
                depthWrite: false,
                side: THREE.DoubleSide
            }));
            this.influence.rotation.x = -Math.PI / 2;
            this.influence.userData.radius = radius;
            this.scene.add(this.influence);
        }
        if (this.influence) {
            this.influence.visible = radius > 0;
            this.influence.position.set(center.x, 0.08, center.z);
        }
    }
    updateCamera() {
        const offset = cameraOffset(this.view);
        this.camera.position.set(this.target.x + offset.x, this.target.y + offset.y, this.target.z + offset.z);
        this.camera.lookAt(this.target);
    }
    save() {
        try {
            localStorage.setItem(CITY_SAVE_KEY, JSON.stringify(this.state));
            localStorage.setItem(STORY_SAVE_KEY, JSON.stringify(this.story));
        } catch  {}
    }
}
function safeRead(key) {
    try {
        return localStorage.getItem(key);
    } catch  {
        return null;
    }
}
function makeVillager(index, monk = false) {
    const paint = (color)=>new THREE.MeshStandardMaterial({
            color,
            roughness: 1
        });
    const group = new THREE.Group();
    const load = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), paint('#8a5a2b'));
    load.position.set(0, 0.3, -0.12);
    load.visible = false;
    const person = fabObject(monk ? 'moine' : index % 2 ? 'villageoise' : 'villageois', {
        graine: index + 1
    });
    if (person) {
        person.scale.setScalar(0.4 / Math.max(new THREE.Box3().setFromObject(person).getSize(new THREE.Vector3()).y, 0.01));
        person.traverse((object)=>{
            object.frustumCulled = false;
            const mesh = object;
            if (mesh.isMesh) mesh.castShadow = true;
        });
        group.add(person, load);
        group.userData = {
            body: null,
            load,
            person
        };
        return group;
    }
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 8), paint('#5f8a56'));
    body.position.y = 0.17;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), paint('#e0b98f'));
    head.position.y = 0.4;
    body.castShadow = true;
    group.add(body, head, load);
    group.userData = {
        body,
        load
    };
    return group;
}
function makeLabel(text, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 96;
    const context = canvas.getContext('2d');
    context.font = '600 42px Georgia, serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineWidth = 8;
    context.strokeStyle = 'rgba(20, 20, 30, 0.75)';
    context.strokeText(text, 192, 48);
    context.fillStyle = color;
    context.fillText(text, 192, 48);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        transparent: true,
        depthWrite: false,
        depthTest: false,
        opacity: 0.95
    }));
    sprite.scale.set(4.4, 1.1, 1);
    sprite.renderOrder = 10;
    return sprite;
}
function makeBlobTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
    gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
}
