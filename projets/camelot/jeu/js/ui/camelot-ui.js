import { BUILDINGS, countBuildings, definition, isUnlocked, population, storageCap, SEASONS, seasonOf, CRISES, LAWS, nextThreat, warningLead, KNIGHTS, KNIGHT_POWERS, SPELLS, seated, forecast, workforceInfo, SEATS, caravanIn, caravanOpen, marketPrice, tradeQuote, wearOf, DESTINATIONS, expeditionRisk, isAway, MAX_WALL_LEVEL, RECRUIT_COST, canGarrison, defense, garrisonCap, wallRepairCost, wallUpgradeCost } from '../game/camelot-rules.js';
import { BUILDING_ICONS } from '../game/camelot-assets.js';
import { CHAPTERS, canChoose as storyCanChoose, objectivesFor } from '../game/camelot-story.js';
import { RELICS } from '../game/camelot-rules.js';
import { defeatAdvice, reignSummary } from '../game/camelot-chronicle.js';
import { objectiveName, unplaceableObjectives } from '../game/camelot-space.js';
import { armsOf, lettrine, shieldSvg } from '../game/camelot-heraldry.js';
import { legacyRelic } from '../game/camelot-story.js';
import { REALMS, RELATION_ALLY, RELATION_FOE, giftCost, relationOf } from '../game/camelot-rules.js';
import { TOURNAMENT_COOLDOWN, TOURNAMENT_COST, TOURNAMENT_REASONS, prowessOf, tournamentBlock } from '../game/camelot-tournament.js';
import { GameAudio } from '../render/audio.js';
import { TIPS_KEY, TIP_COOLDOWN, nextTip, sanitizeTips } from '../game/camelot-tips.js';
import { seriesOf, sparkPath, trendArrow } from '../game/camelot-stats.js';
import { RESOURCE_NAMES, costText, inspectBuilding, signedList } from '../game/camelot-inspect.js';
import { exportFileName, parseEnvelope, playTimeText, slotName, isSlotId } from '../game/camelot-saves.js';
import { BUILD_CATEGORIES, GOVERN_ACTIONS, OVERLAY_LABELS, TOOL_BUTTONS, categoryOf, nextCategory, nextOverlay, visibleAlerts } from './camelot-menu.js';
const RESOURCE_LABELS = {
    wood: 'Bois',
    stone: 'Pierre',
    food: 'Vivres',
    gold: 'Deniers'
};
const mark = (paths)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const RESOURCE_MARKS = {
    wood: mark('<path d="M4 15.500 15 9l5 3-11 6.500Z"/><path d="M4 15.500v3L9 21.500v-3M20 12v3L9 21.500"/><path d="M6 9.500 15 4l4 2.300"/>'),
    stone: mark('<path d="M3 18 6 9l6-4 7 3 2 10Z"/><path d="m6 9 6 3 7-4M12 12l-1 6"/>'),
    food: mark('<path d="M12 21V8M12 8c-2-1-2-4 0-6 2 2 2 5 0 6ZM12 13c-3 0-4-2-4-4 2 0 4 1 4 4ZM12 13c3 0 4-2 4-4-2 0-4 1-4 4ZM12 18c-3 0-4-2-4-4 2 0 4 1 4 4ZM12 18c3 0 4-2 4-4-2 0-4 1-4 4Z"/>'),
    gold: mark('<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.700 3 3 7 3s7-1.300 7-3V7M5 12v5c0 1.700 3 3 7 3s7-1.300 7-3v-5"/>')
};
const PEOPLE_MARK = mark('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6.500 6.500-6.500s6.500 2.500 6.500 6.500M16 5a3.500 3.500 0 0 1 0 6.500M18 14c2.300.8 3.500 3 3.500 6"/>');
const SECTOR_HEX = [
    '#d9a441',
    '#c1504a',
    '#e6e2d3',
    '#4f86b8',
    '#6fa860',
    '#8c6bb1'
];
const knightNote = (id)=>{
    const owner = definition(id).knight, knight = KNIGHTS.find((entry)=>entry.id === owner);
    return knight ? ` Se bâtit uniquement dans le secteur de ${knight.name} (zone colorée à son nom sur la carte). Bonus du siège une fois achevée : ${KNIGHT_POWERS[knight.id]}` : '';
};
const LOADING_LINES = [
    'Arthur, dit Geoffroy de Monmouth, fut couronné roi des Bretons à quinze ans.',
    'La Table Ronde, raconte-t-on, n’avait pas de haut bout : nul chevalier n’y passait avant un autre.',
    'Chrétien de Troyes fit de Lancelot le chevalier de la charrette, et de Perceval le chevalier du Graal.',
    'Selon Malory, nul ne put tirer l’épée de la pierre avant le jeune Arthur.',
    'Merlin, disent les récits, fut enfermé par Viviane dans la forêt de Brocéliande.',
    'Camelot, pour Chrétien de Troyes, était la ville où Arthur tenait sa cour.'
];
export class CamelotUI {
    root;
    city;
    toastTimer = 0;
    openCategory = 'habitat';
    restartTimer = 0;
    pendingImport = null;
    spaceCheck = {
        tick: -1,
        era: 0,
        kinds: []
    };
    audio = new GameAudio();
    unlockAudio = ()=>this.audio.unlock();
    tipMemory = sanitizeTips((()=>{
        try {
            return JSON.parse(localStorage.getItem(TIPS_KEY) ?? 'null');
        } catch  {
            return null;
        }
    })());
    currentTip = null;
    lastTipAt = 0;
    constructor(root, city){
        this.root = root;
        this.city = city;
        this.root.innerHTML = this.template();
        this.root.addEventListener('click', this.handleClick);
        this.city.bus.on('sfx', (name)=>this.audio.play(name));
        this.city.bus.on('ambient', (inputs)=>this.audio.update(inputs));
        window.addEventListener('pointerdown', this.unlockAudio);
        window.addEventListener('keydown', this.unlockAudio);
        this.city.bus.on('change', ()=>this.update());
        this.city.bus.on('toast', (message, tone = 'good')=>{
            if (tone === 'warn') this.audio.play('warn');
            this.toast(message, tone);
        });
        this.city.bus.on('win', ()=>this.update());
        this.city.bus.on('event', (event)=>{
            this.audio.play('event');
            this.showEvent(event);
        });
        this.city.bus.on('hover', (text, x, y)=>this.hint(text, x, y));
        this.city.bus.on('defeat', (reason)=>this.showDefeat(reason));
        this.city.bus.on('ending', (ending)=>this.showEnding(ending));
        window.addEventListener('keydown', (event)=>{
            if (event.code === 'Space') {
                event.preventDefault();
                this.city.setSpeed(this.city.speed === 0 ? 1 : 0);
                this.update();
            } else if (event.code === 'Escape') {
                this.closeMenu();
                this.city.setTool('view');
                this.update();
            } else if (event.code === 'KeyM') this.toggleMenu();
            else if (event.code === 'KeyQ') this.city.cameraCommand('rotate-left');
            else if (event.code === 'KeyE') this.city.cameraCommand('rotate-right');
            else if (event.code === 'KeyR') this.city.cameraCommand('tilt-up');
            else if (event.code === 'KeyF') this.city.cameraCommand('tilt-down');
            else if (event.code === 'KeyV' || event.code === 'Home') this.city.cameraCommand('reset');
            else if (event.code === 'Equal' || event.code === 'NumpadAdd') this.city.cameraCommand('zoom-in');
            else if (event.code === 'Minus' || event.code === 'NumpadSubtract') this.city.cameraCommand('zoom-out');
            else if (event.code === 'KeyB') this.setCategory(nextCategory(this.openCategory));
            else if ([
                'Digit1',
                'Digit2',
                'Digit3'
            ].includes(event.code)) {
                this.city.setSpeed(Number(event.code.slice(5)));
                this.update();
            }
        });
        this.root.addEventListener('pointerover', (event)=>{
            if (event.target.closest('.parchment-panel, .topbar')) this.hint(null, 0, 0);
        });
        this.update();
    }
    setLoading(fraction, label) {
        const loader = this.root.querySelector('.loading-card');
        if (!loader) return;
        loader.classList.remove('is-hidden');
        const bar = loader.querySelector('.loading-progress i');
        const copy = loader.querySelector('.loading-copy');
        if (bar) bar.style.transform = `scaleX(${Math.max(0.04, Math.min(1, fraction))})`;
        if (copy) copy.textContent = label;
    }
    awaitStart() {
        const loader = this.root.querySelector('.loading-card');
        const button = loader?.querySelector('.loading-start');
        if (!loader || !button) return Promise.resolve();
        const copy = loader.querySelector('.loading-copy');
        if (copy) copy.textContent = 'Tout est prêt : les chemins, les forêts, les remparts et le ciel.';
        loader.querySelector('.loading-progress')?.classList.add('is-done');
        button.hidden = false;
        if (this.city.buildingCount > 1) button.textContent = 'Reprendre le règne';
        button.focus();
        return new Promise((resolve)=>{
            const go = ()=>{
                window.removeEventListener('keydown', onKey);
                button.removeEventListener('click', go);
                this.audio.unlock();
                resolve();
            };
            const onKey = (event)=>{
                if (event.code === 'Enter' || event.code === 'Space') {
                    event.preventDefault();
                    go();
                }
            };
            button.addEventListener('click', go);
            window.addEventListener('keydown', onKey);
        });
    }
    ready() {
        this.root.querySelector('.loading-screen')?.classList.add('is-hidden');
        this.root.querySelector('.game-shell')?.classList.add('is-ready');
        this.update();
    }
    failure(message) {
        const loader = this.root.querySelector('.loading-card');
        if (!loader) return;
        loader.classList.remove('is-hidden');
        const copy = loader.querySelector('.loading-copy');
        if (copy) copy.textContent = message;
        const button = loader.querySelector('.loading-retry');
        if (button) button.hidden = false;
    }
    dispose() {
        this.root.removeEventListener('click', this.handleClick);
        window.clearTimeout(this.toastTimer);
        window.clearTimeout(this.restartTimer);
        window.removeEventListener('pointerdown', this.unlockAudio);
        window.removeEventListener('keydown', this.unlockAudio);
        this.audio.dispose();
    }
    update() {
        const state = this.city.state;
        for (const resource of [
            'wood',
            'stone',
            'food',
            'gold'
        ]){
            const amount = this.root.querySelector(`[data-resource="${resource}"] .resource-amount`);
            if (amount) amount.textContent = String(state.resources[resource]);
        }
        for (const mood of [
            'hope',
            'discontent'
        ]){
            const node = this.root.querySelector(`[data-mood="${mood}"]`);
            if (node) node.textContent = String(this.city.state.mood[mood]);
        }
        const chapter = CHAPTERS[this.city.story.era - 1], chapterNode = this.root.querySelector('[data-chapter]');
        if (chapterNode && chapter) {
            chapterNode.textContent = String(this.city.story.era);
            chapterNode.parentElement.title = `${chapter.volume} : ${chapter.goal}`;
        }
        const threatNode = this.root.querySelector('[data-threat]');
        if (threatNode) {
            const threat = nextThreat(this.city.state);
            threatNode.textContent = threat ? `${CRISES[threat.kind]} dans ${threat.inTicks}` : warningLead(this.city.state) ? 'Calme' : 'Sans guet';
        }
        const net = forecast(state), cap = storageCap(state);
        for (const resource of [
            'wood',
            'stone',
            'food',
            'gold'
        ]){
            const trend = this.root.querySelector(`[data-resource="${resource}"] [data-trend]`);
            if (trend) {
                trend.textContent = `${net[resource] > 0 ? '+' : ''}${net[resource]}`;
                trend.className = `trend ${net[resource] < 0 ? 'neg' : net[resource] > 0 ? 'pos' : ''}`;
            }
        }
        this.root.querySelectorAll('[data-speed]').forEach((button)=>button.classList.toggle('is-active', Number(button.dataset.speed) === this.city.speed));
        const overlayLabel = this.root.querySelector('[data-overlay-label]');
        if (overlayLabel) overlayLabel.textContent = OVERLAY_LABELS[this.city.overlay] ?? 'Vue normale';
        this.root.querySelector('.dock-view')?.classList.toggle('is-active', this.city.overlay !== 'none');
        this.root.querySelectorAll('[data-overlay]').forEach((button)=>button.classList.toggle('is-active', button.dataset.overlay === this.city.overlay));
        const runway = (stock, delta)=>delta < 0 ? Math.floor(stock / -delta) : Infinity;
        const alerts = [];
        const turn = state.tick ?? 0;
        if (this.spaceCheck.tick !== turn || this.spaceCheck.era !== this.city.story.era) this.spaceCheck = {
            tick: turn,
            era: this.city.story.era,
            kinds: unplaceableObjectives(state, this.city.story)
        };
        for (const kind of this.spaceCheck.kinds)alerts.push([
            'data-tool="demolish"',
            `Plus de place pour : ${objectiveName(kind).toLowerCase()}. Démolissez une maison.`
        ]);
        if (runway(state.resources.food, net.food) <= 6) alerts.push([
            'data-build="farm"',
            `Vivres : famine dans ${runway(state.resources.food, net.food)} cycles`
        ]);
        if (runway(state.resources.gold, net.gold) <= 6) alerts.push([
            'data-build="market"',
            `Deniers : caisse vide dans ${runway(state.resources.gold, net.gold)} cycles`
        ]);
        if (runway(state.resources.wood, net.wood) <= 6) alerts.push([
            'data-build="sawmill"',
            `Bois : épuisé dans ${runway(state.resources.wood, net.wood)} cycles`
        ]);
        if ([
            'wood',
            'stone',
            'food',
            'gold'
        ].some((resource)=>state.resources[resource] >= cap * 0.95)) alerts.push([
            'data-build="warehouse"',
            'Entrepôts presque pleins'
        ]);
        if (state.mood.discontent >= 60) alerts.push([
            'data-action="codex"',
            'Colère du peuple : voir le Codex'
        ]);
        if ((state.wasteland ?? 0) >= 25) alerts.push([
            'data-build="farm"',
            `Terre gaste : cultures −${Math.round((state.wasteland ?? 0) / 2)} %`
        ]);
        if (state.buildings.some((building)=>wearOf(building) >= 70)) alerts.push([
            'data-tool="repair"',
            'Bâtiments très usés : réparez-les'
        ]);
        const incoming = nextThreat(state);
        if (incoming) alerts.push([
            'data-build="ramparts"',
            `${CRISES[incoming.kind]} dans ${incoming.inTicks} cycles`
        ]);
        const bar = this.root.querySelector('.alert-bar'), signature = alerts.map((alert)=>alert.join('|')).join(';');
        if (bar && bar.dataset.signature !== signature) {
            bar.dataset.signature = signature;
            const { shown, hidden } = visibleAlerts(alerts, 3);
            bar.innerHTML = shown.map(([attribute, text])=>`<button class="alert-pill" type="button" ${attribute} data-nav>${text}</button>`).join('') + (hidden ? `<button class="alert-pill" type="button" data-action="menu" data-nav>+${hidden}</button>` : '');
        }
        const work = workforceInfo(state), workNode = this.root.querySelector('[data-work]');
        if (workNode) {
            workNode.textContent = `${work.workers}/${work.jobs}`;
            workNode.style.color = work.staffing < 1 ? '#f0a58f' : '';
        }
        this.root.querySelectorAll('[data-share]').forEach((button)=>button.classList.toggle('is-active', Number(button.dataset.share) === state.builderShare));
        const priorityNames = {
            food: 'Vivres',
            materials: 'Matériaux',
            services: 'Services'
        };
        this.root.querySelectorAll('[data-priority]').forEach((button)=>{
            const category = button.dataset.priority;
            button.textContent = `${priorityNames[category]} : ${[
                'basse',
                'normale',
                'haute'
            ][state.priorities[category]]}`;
            button.classList.toggle('is-active', state.priorities[category] === 2);
        });
        const seasonNode = this.root.querySelector('[data-season]');
        if (seasonNode) seasonNode.textContent = SEASONS[seasonOf(this.city.state)];
        this.root.querySelectorAll('[data-tool]').forEach((button)=>button.classList.toggle('is-active', button.dataset.tool === this.city.tool));
        this.root.querySelectorAll('[data-resource]').forEach((node)=>{
            node.title = `Capacité de stockage : ${storageCap(this.city.state)}`;
        });
        for (const gauge of [
            'honneur',
            'piete',
            'concorde'
        ]){
            const node = this.root.querySelector(`[data-gauge="${gauge}"]`);
            if (node) node.textContent = String(this.city.story.gauges[gauge]);
        }
        const populationNode = this.root.querySelector('[data-population]');
        if (populationNode) populationNode.textContent = String(population(state));
        const buildingTotal = this.root.querySelector('[data-building-total]');
        if (buildingTotal) buildingTotal.textContent = String(this.city.buildingCount);
        for (const building of BUILDINGS){
            const button = this.root.querySelector(`[data-build="${building.id}"]`);
            if (!button) continue;
            const count = countBuildings(state, building.id);
            const available = this.city.isAvailable(building.id);
            const countNode = button.querySelector('.build-count');
            if (countNode) countNode.textContent = count ? `×${count}` : '';
            const prereq = !isUnlocked(state, building.id);
            const canUse = this.city.canChoose(building.id);
            button.disabled = !available || !canUse && !prereq;
            button.classList.toggle('is-locked', !available || prereq);
            button.classList.toggle('is-selected', this.city.selectedBuilding === building.id);
            button.setAttribute('aria-pressed', String(this.city.selectedBuilding === building.id));
            const status = button.querySelector('.build-status');
            if (status) status.textContent = !available ? 'À VENIR' : prereq ? 'VERROUILLÉ' : state.won && building.id === 'keep' ? 'ACCOMPLI' : count ? `×${count} BÂTI` : '';
            const cost = button.querySelector('.build-cost');
            if (cost) cost.innerHTML = available ? this.costMarkup(building.id) : '<span class="cost-free">Démo partielle</span>';
            button.title = available ? `${building.description}${knightNote(building.id)}` : 'Le donjon n’est pas jouable dans cette version partielle.';
        }
        this.updateObjectives();
        this.updateInspector();
        this.refreshSoundLabel();
        this.refreshSceneLabel();
        this.refreshRelics();
        this.maybeShowTip();
    }
    objectivesSignature = '';
    updateObjectives() {
        const era = this.city.story.era, chapter = CHAPTERS[era - 1];
        const steps = objectivesFor(this.city.story, this.city.state);
        const signature = `${era}|${steps.map((step)=>`${step.label}:${step.done ? 1 : 0}:${step.note ?? ''}`).join('|')}`;
        if (signature === this.objectivesSignature) return;
        this.objectivesSignature = signature;
        const setText = (selector, text)=>{
            const node = this.root.querySelector(selector);
            if (node) node.textContent = text;
        };
        setText('[data-objective-kicker]', `CHAPITRE ${era} · ${chapter.volume.toUpperCase()}`);
        setText('[data-objective-title]', chapter.title);
        const done = steps.filter((step)=>step.done).length;
        setText('[data-progress]', era >= CHAPTERS.length ? 'Fin du règne' : `${done}/${steps.length}`);
        const fill = this.root.querySelector('.objective-fill');
        if (fill) fill.style.transform = `scaleX(${steps.length ? done / steps.length : 0})`;
        const list = this.root.querySelector('[data-objective-steps]');
        if (list) list.innerHTML = steps.map((step)=>`<div class="objective-step${step.done ? ' is-done' : ''}"><i></i><span>${step.label}</span><b>${step.done ? 'FAIT' : step.note ?? 'À FAIRE'}</b></div>`).join('');
    }
    cycleSound() {
        const settings = this.audio.settings;
        if (settings.muted) {
            this.audio.setMuted(false);
            this.audio.setMusic(true);
        } else if (settings.music) this.audio.setMusic(false);
        else this.audio.setMuted(true);
        this.audio.unlock();
        this.refreshSoundLabel();
        this.audio.play('click');
    }
    refreshSceneLabel() {
        const label = this.root.querySelector('[data-scene-label]');
        if (label) label.textContent = this.city.sceneLabel();
    }
    refreshSoundLabel() {
        const settings = this.audio.settings;
        const label = this.root.querySelector('[data-sound-label]'), hint = this.root.querySelector('[data-sound-hint]');
        if (label) label.textContent = settings.muted ? 'Son : coupé' : settings.music ? 'Son : ambiance et musique' : 'Son : ambiance seule';
        if (hint) hint.textContent = this.audio.supported ? 'Cliquer pour changer (ambiance, musique et bruitages générés par le jeu)' : 'Ce navigateur ne gère pas le son';
    }
    relicsSignature = '';
    refreshRelics() {
        const box = this.root.querySelector('[data-relics]');
        if (!box) return;
        const owned = this.city.state.relics ?? [], land = this.city.state.wasteland ?? 0;
        const signature = `${owned.join(',')}|${land}`;
        if (signature === this.relicsSignature) return;
        this.relicsSignature = signature;
        const relics = owned.length ? owned.map((id)=>`<span class="relic" title="${RELICS[id].text}">${RELICS[id].name}</span>`).join('') : '<span class="relic-none">Aucune relique pour l’instant</span>';
        box.innerHTML = `<span class="panel-kicker">RELIQUES</span><div class="relic-list">${relics}</div>${land > 0 ? `<p class="land-note">Terre gaste : ${land} % (cultures et pâturages −${Math.round(land / 2)} %)</p>` : ''}`;
    }
    showDiplomacy() {
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const state = this.city.state;
        const rows = Object.keys(REALMS).map((id)=>{
            const realm = REALMS[id], relation = relationOf(state, id), cost = giftCost(state, id);
            const mood = relation >= RELATION_ALLY ? 'allié' : relation <= RELATION_FOE ? 'hostile' : relation > 15 ? 'amical' : relation < -15 ? 'méfiant' : 'indifférent';
            const effect = relation >= RELATION_ALLY ? realm.friend : relation <= RELATION_FOE ? realm.foe : `À ${RELATION_ALLY} d’amitié : ${realm.friend.charAt(0).toLowerCase()}${realm.friend.slice(1)}`;
            const left = Math.max(0, Math.min(50, 50 - relation / 2)), width = Math.abs(relation) / 2;
            return `<div class="realm-row-card"><div class="realm-title"><b>${realm.name}</b><span>${realm.ruler} · ${mood} (${relation})</span></div><div class="relation-bar" role="img" aria-label="Relation ${relation} sur 100"><i class="${relation < 0 ? 'neg' : 'pos'}" style="left:${relation < 0 ? 50 - width : 50}%;width:${width}%"></i></div><p class="realm-effect${relation >= RELATION_ALLY || relation <= RELATION_FOE ? ' is-active' : ''}">${effect}</p><button class="text-button" type="button" data-gift="${id}" data-nav${relation >= 100 ? ' disabled' : ''}>Offrir un présent (−${cost} deniers)</button></div>`;
        }).join('');
        box.innerHTML = `<span class="panel-kicker">DIPLOMATIE</span><h2>Les royaumes voisins</h2><p>Les relations vont de −100 à 100 et dérivent lentement vers l’indifférence. Alliés (${RELATION_ALLY} et plus) ils vous servent chaque cycle ; ennemis (${RELATION_FOE} et moins) ils vous nuisent. Les épisodes du récit les font varier.</p><div class="realm-list">${rows}</div><button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    saveTips() {
        try {
            localStorage.setItem(TIPS_KEY, JSON.stringify(this.tipMemory));
        } catch  {}
    }
    maybeShowTip() {
        const card = this.root.querySelector('.tip-card');
        if (this.currentTip || this.city.state.lost) return;
        const now = performance.now();
        if (this.lastTipAt && now - this.lastTipAt < TIP_COOLDOWN * 1000) return;
        if (this.root.querySelector('.event-overlay')?.classList.contains('is-visible') === true) return;
        if (this.root.querySelector('.loading-screen')?.classList.contains('is-hidden') === false) return;
        const tip = nextTip(this.city.state, this.city.story, this.tipMemory);
        if (!tip) return;
        this.currentTip = tip;
        if (!card) return;
        card.innerHTML = `<span class="panel-kicker">CONSEIL</span><h2>${tip.title}</h2><p>${tip.text}</p><div class="tip-actions"><button class="text-button" type="button" data-tip="ok" data-nav>Compris</button><button class="text-button" type="button" data-tip="off" data-nav>Plus de conseils</button></div>`;
        card.hidden = false;
    }
    dismissTip(disableAll) {
        if (this.currentTip && !this.tipMemory.seen.includes(this.currentTip.id)) this.tipMemory.seen.push(this.currentTip.id);
        if (disableAll) this.tipMemory.off = true;
        this.saveTips();
        this.currentTip = null;
        this.lastTipAt = performance.now();
        const card = this.root.querySelector('.tip-card');
        if (card) card.hidden = true;
    }
    inspectorSignature = '';
    updateInspector() {
        const panel = this.root.querySelector('.inspector');
        if (!panel) return;
        const building = this.city.inspected();
        if (!building) {
            if (!panel.hidden) panel.hidden = true;
            this.inspectorSignature = '';
            return;
        }
        const info = inspectBuilding(this.city.state, building);
        const number = (value)=>value.toFixed(2).replace('.', ',');
        const rows = [];
        rows.push([
            'État',
            !info.built ? `Chantier : ${info.progress} %` : info.wear > 0 ? `Usé à ${info.wear} %` : 'En bon état'
        ]);
        if (info.built && Object.keys(info.output).length) rows.push([
            'Produit',
            `${signedList(info.output)} par cycle`
        ]);
        if (info.built && Object.keys(info.input).length) rows.push([
            'Consomme',
            `${Object.entries(info.input).map(([resource, amount])=>`${amount} ${RESOURCE_NAMES[resource]}`).join(', ')} par cycle`
        ]);
        if (info.built && Object.keys(info.output).length) rows.push([
            'Rendement',
            `×${number(info.factors.level * info.factors.road * info.factors.staff * info.factors.wear * info.factors.season * info.factors.land)} (route ×${number(info.factors.road)}, personnel ×${number(info.factors.staff)}, usure ×${number(info.factors.wear)}${info.factors.season !== 1 ? `, saison ×${number(info.factors.season)}` : ''}${info.factors.land !== 1 ? `, Terre gaste ×${number(info.factors.land)}` : ''})`
        ]);
        if (info.deposit) rows.push([
            'Gisement',
            `${info.deposit.stock} ${info.deposit.resource} restants à proximité`
        ]);
        if (info.housing) rows.push([
            'Logement',
            `${info.housing} habitants`
        ]);
        if (info.jobs) rows.push([
            'Postes',
            String(info.jobs)
        ]);
        if (info.upkeep) rows.push([
            'Entretien',
            `${info.upkeep} denier${info.upkeep > 1 ? 's' : ''} par cycle`
        ]);
        if (info.upgradeLock) rows.push([
            'Amélioration',
            info.upgradeLock
        ]);
        const html = `<span class="panel-kicker">${info.subtitle}</span><h2>${info.name} <small>niveau ${info.level}/${info.maxLevel}</small></h2><p class="inspector-desc">${info.description}</p><dl class="inspector-rows">${rows.map(([label, value])=>`<dt>${label}</dt><dd>${value}</dd>`).join('')}</dl><div class="inspector-actions"><button class="text-button" type="button" data-inspect="upgrade" data-nav ${info.upgrade ? '' : 'disabled'} title="${info.upgrade ? `Coût : ${costText(info.upgrade)}` : info.upgradeLock ?? 'Aucune amélioration possible'}">Améliorer${info.upgrade ? ` · ${costText(info.upgrade)}` : ''}</button><button class="text-button" type="button" data-inspect="repair" data-nav ${info.repair ? '' : 'disabled'} title="${info.repair ? `Coût : ${costText(info.repair)}` : 'Rien à réparer'}">Réparer${info.repair ? ` · ${costText(info.repair)}` : ''}</button><button class="text-button danger" type="button" data-inspect="demolish" data-nav title="Rend ${costText(info.refund)}">Démolir</button><button class="text-button" type="button" data-inspect="close" data-nav>Fermer</button></div>`;
        const signature = `${building.id}|${html}`;
        if (signature !== this.inspectorSignature) {
            this.inspectorSignature = signature;
            panel.innerHTML = html;
        }
        panel.hidden = false;
    }
    handleInspect(button) {
        const action = button.dataset.inspect;
        if (action === 'close') {
            this.city.inspectedId = null;
            this.update();
            return;
        }
        if (action !== 'upgrade' && action !== 'repair' && action !== 'demolish') return;
        if (action === 'demolish' && button.dataset.armed !== '1') {
            button.dataset.armed = '1';
            button.textContent = 'Démolir ? (récupère la moitié)';
            window.setTimeout(()=>{
                button.dataset.armed = '';
                button.textContent = 'Démolir';
            }, 3500);
            return;
        }
        this.city.actOnInspected(action);
    }
    showStats() {
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const history = this.city.history;
        const rows = [
            [
                'Bois',
                'wood',
                '#9a6b35'
            ],
            [
                'Pierre',
                'stone',
                '#7d8793'
            ],
            [
                'Vivres',
                'food',
                '#6f9a4a'
            ],
            [
                'Deniers',
                'gold',
                '#c9a23f'
            ],
            [
                'Habitants',
                'pop',
                '#4a7aa0'
            ],
            [
                'Espoir',
                'hope',
                '#5f9a8a'
            ],
            [
                'Colère',
                'anger',
                '#b5503f'
            ]
        ];
        const minutes = history.length ? Math.round((history[history.length - 1].tick - history[0].tick) * 10 / 60) : 0;
        const line = ([label, field, color])=>{
            const series = seriesOf(history, field), path = sparkPath(series.values, 220, 36);
            return `<div class="stat-row"><span class="stat-name">${label}</span><svg class="stat-spark" viewBox="0 0 220 36" role="img" aria-label="Courbe : ${label}">${path ? `<path d="${path}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : ''}</svg><span class="stat-value"><b>${Math.round(series.last)}</b> <i class="stat-trend">${path ? trendArrow(series) : ''}</i></span><small>${path ? `${Math.round(series.min)} – ${Math.round(series.max)}` : ''}</small></div>`;
        };
        box.innerHTML = `<span class="panel-kicker">COURBES DU ROYAUME</span><h2>Chroniques de l’économie</h2><p>${history.length > 1 ? `Les ${minutes} dernières minutes de jeu, un relevé par cycle. La flèche compare aux douze derniers cycles.` : 'Les courbes se dessinent à mesure que les cycles passent.'}</p><div class="stat-list">${rows.map(line).join('')}</div><button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    showSaves(notice = '') {
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const when = (iso)=>new Date(iso).toLocaleString('fr-FR', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        const line = (envelope)=>{
            const summary = envelope.summary;
            return summary ? `Chapitre ${summary.era} · ${summary.chapter} · ${summary.population} habitants · ${playTimeText(summary.playMinutes)} de jeu${summary.lost ? ' · perdue' : ''}` : '';
        };
        const row = (slot)=>{
            const manual = slot.id.startsWith('slot');
            const actions = [
                manual ? `<button class="text-button" type="button" data-action="save-slot" data-slot="${slot.id}" data-nav>Sauvegarder ici</button>` : '',
                slot.empty ? '' : `<button class="text-button" type="button" data-action="load-slot" data-slot="${slot.id}" data-nav>Charger</button>`,
                slot.empty || !manual ? '' : `<button class="text-button danger" type="button" data-action="delete-slot" data-slot="${slot.id}" data-nav>Supprimer</button>`
            ].join('');
            return `<div class="save-row${slot.empty ? ' is-empty' : ''}"><div class="save-meta"><b>${slotName(slot.id)}</b>${slot.empty ? '<span>Vide</span>' : `<span>${line(slot)}</span><small>${slot.savedAt ? when(slot.savedAt) : ''}</small>`}</div><div class="save-actions">${actions}</div></div>`;
        };
        const imported = this.pendingImport ? `<div class="save-row is-import"><div class="save-meta"><b>Fichier importé</b><span>${line(this.pendingImport)}</span><small>${when(this.pendingImport.savedAt)}</small></div><div class="save-actions"><button class="text-button" type="button" data-action="load-slot" data-slot="import" data-nav>Charger</button><button class="text-button" type="button" data-action="save-slot" data-slot="import" data-nav>Ranger dans un emplacement libre</button></div></div>` : '';
        box.innerHTML = `<span class="panel-kicker">SAUVEGARDES</span><h2>Chroniques du règne</h2><p>Camelot se sauvegarde seule toutes les deux minutes et à chaque chapitre, en gardant l’autosauvegarde précédente. Charger une partie met d’abord la vôtre de côté dans l’autosauvegarde.</p>${notice ? `<p class="save-notice">${notice}</p>` : ''}${imported}<div class="save-list">${this.city.listSaves().map(row).join('')}</div><div class="save-tools"><button class="text-button" type="button" data-action="export-save" data-nav>Exporter la partie (fichier)</button><button class="text-button" type="button" data-action="import-pick" data-nav>Importer un fichier</button><input type="file" accept=".json,application/json" data-import-file hidden></div><button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('[data-import-file]')?.addEventListener('change', (event)=>{
            void this.importFile(event.target.files?.[0]);
        });
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    handleSaveAction(button) {
        const action = button.dataset.action, id = button.dataset.slot;
        const imported = id === 'import';
        if (!imported && !isSlotId(id)) return;
        const slot = id;
        const existing = !imported && !!this.city.readSave(slot);
        const needsConfirm = action === 'delete-slot' || action === 'load-slot' || action === 'save-slot' && existing;
        if (needsConfirm && button.dataset.armed !== '1') {
            const original = button.textContent ?? '';
            button.dataset.armed = '1';
            button.textContent = action === 'delete-slot' ? 'Effacer ?' : action === 'load-slot' ? 'Charger ? (la partie en cours est mise de côté)' : 'Écraser ?';
            window.setTimeout(()=>{
                button.dataset.armed = '';
                button.textContent = original;
            }, 3500);
            return;
        }
        if (action === 'delete-slot') {
            this.city.removeSlot(slot);
            this.showSaves();
            return;
        }
        if (action === 'load-slot') {
            const envelope = imported ? this.pendingImport : this.city.readSave(slot);
            if (!envelope) {
                this.showSaves('Cette sauvegarde est illisible.');
                return;
            }
            this.pendingImport = null;
            this.root.querySelector('.event-overlay')?.classList.remove('is-visible');
            this.city.loadEnvelope(envelope);
            return;
        }
        if (imported) {
            const free = [
                'slot1',
                'slot2',
                'slot3'
            ].find((candidate)=>!this.city.readSave(candidate));
            if (!free || !this.pendingImport) {
                this.showSaves('Aucun emplacement libre : supprimez-en un d’abord.');
                return;
            }
            if (!this.city.putSave(free, this.pendingImport)) {
                this.showSaves('Le stockage du navigateur est plein : libérez de la place.');
                return;
            }
            this.pendingImport = null;
            this.showSaves(`Fichier rangé dans ${slotName(free).toLowerCase()}.`);
            return;
        }
        const story = this.city.story, chapter = CHAPTERS[story.era - 1];
        this.city.saveToSlot(slot, `Chapitre ${story.era} · ${chapter.title}`);
        this.showSaves();
    }
    exportSave() {
        const envelope = this.city.snapshot('Export');
        const url = URL.createObjectURL(new Blob([
            JSON.stringify(envelope, null, 1)
        ], {
            type: 'application/json'
        }));
        const link = document.createElement('a');
        link.href = url;
        link.download = exportFileName(envelope);
        link.click();
        window.setTimeout(()=>URL.revokeObjectURL(url), 2000);
    }
    async importFile(file) {
        if (!file) return;
        const result = parseEnvelope(await file.text());
        if (!result.ok) {
            this.pendingImport = null;
            this.showSaves(result.reason);
            return;
        }
        this.pendingImport = result.envelope;
        this.showSaves('Fichier lu. Rien n’est changé tant que vous ne chargez pas.');
    }
    showCodex() {
        if (this.city.pendingEvent) {
            this.toast('Réglez d’abord l’événement en cours.', 'warn');
            return;
        }
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const state = this.city.state, hall = countBuildings(state, 'hall') > 0;
        const body = [
            ...new Set(LAWS.map((law)=>law.group))
        ].map((group)=>{
            const taken = state.laws.some((id)=>LAWS.find((law)=>law.id === id)?.group === group);
            const buttons = LAWS.filter((law)=>law.group === group).map((law)=>`<button class="text-button event-choice${state.laws.includes(law.id) ? ' is-adopted' : ''}" type="button" data-law="${law.id}" data-nav${!hall || taken ? ' disabled' : ''}><b>${law.name}</b> : ${law.text}</button>`).join('');
            return `<div class="law-group"><span class="panel-kicker">${group}</span>${buttons}</div>`;
        }).join('');
        box.innerHTML = `<span class="panel-kicker">Codex d’Arthur</span><h2>Les lois du royaume</h2><p>${hall ? 'Chaque loi est définitive : une fois choisie, elle ne se retire pas.' : 'Le Codex se rédige à l’Hôtel de Ville (Bohort) : bâtissez-le d’abord.'}</p>${body}<button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    showTable() {
        if (this.city.pendingEvent) {
            this.toast('Réglez d’abord l’événement en cours.', 'warn');
            return;
        }
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const state = this.city.state, story = this.city.story, chapter = CHAPTERS[story.era - 1];
        const knights = KNIGHTS.map((knight)=>{
            const knightState = state.knights[knight.id];
            const status = !knightState.alive ? 'mort' : isAway(state, knight.id) ? 'en expédition' : knightState.loyalty < 30 ? 'a quitté la Table' : seated(state, knight.id) ? 'siège à la Table, bonus actif' : `siège vide : bâtissez ${definition(SEATS[knight.id]).name.toLowerCase()} dans son secteur`;
            const arms = armsOf(knight.id);
            return `<li class="knight-row" style="border-left:4px solid ${SECTOR_HEX[KNIGHTS.indexOf(knight)]};padding-left:.5rem">${arms ? `<span class="shield-mini" title="${arms.attested ? 'Armes traditionnelles' : 'Armes inspirées, propres à ce jeu'}">${shieldSvg(arms, 26)}</span>` : ''}<span class="knight-copy"><b>${knight.name}</b> : ${status} (loyauté ${knightState.loyalty}).<br>Bonus : ${KNIGHT_POWERS[knight.id]}</span></li>`;
        }).join('');
        const closed = state.merlin <= 0 || story.era < 2;
        const waiting = Math.max(0, TOURNAMENT_COOLDOWN - ((state.tick ?? 0) - (state.lastTournament ?? -1e9)));
        const tournament = KNIGHTS.map((knight)=>{
            const sits = seated(state, knight.id) && !isAway(state, knight.id), block = tournamentBlock(state, knight.id, sits);
            return `<button class="text-button event-choice" type="button" data-tournament="${knight.id}" data-nav${block ? ' disabled' : ''} title="${block ? TOURNAMENT_REASONS[block] : ''}"><span class="shield-mini">${armsOf(knight.id) ? shieldSvg(armsOf(knight.id), 18) : ''}</span> <b>${knight.name}</b> : prouesse ${prowessOf(knight.id)}${block === 'knight' ? ' (ne siège pas)' : ''}</button>`;
        }).join('');
        const tournamentHtml = `<h3>Tournoi aux lices</h3><p>Un chevalier assis à la Table affronte un rival. Coût : ${TOURNAMENT_COST.gold} deniers et ${TOURNAMENT_COST.food} vivres ; la salle de la Table est requise. ${waiting > 0 ? `Prochain tournoi possible dans ${Math.ceil(waiting / 6)} min de jeu.` : 'Les lices sont prêtes.'}</p>${tournament}`;
        const spells = Object.keys(SPELLS).map((id)=>`<button class="text-button event-choice" type="button" data-spell="${id}" data-nav${closed ? ' disabled' : ''}><b>${SPELLS[id].name}</b> : ${SPELLS[id].text}</button>`).join('');
        box.innerHTML = `<span class="panel-kicker">Chapitre ${story.era} · ${chapter.volume}</span><h2>${chapter.title}</h2><p>Objectif : ${chapter.goal}</p><p>Chaque chevalier bâtit un type de structure, <b>uniquement dans son secteur</b> (la zone à son nom et à sa couleur sur la carte). Une fois la structure achevée, il prend son siège à la Table et son bonus s’applique, tant qu’il est vivant et loyal (au moins 30).</p><ul class="knight-list">${knights}</ul><span class="panel-kicker">Merlin : ${state.merlin} enchantement(s) restant(s), 15 deniers l’unité${story.era < 2 ? ' (il arrive au chapitre 2)' : ''}</span>${spells}${tournamentHtml}<button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    showDefense() {
        if (this.city.pendingEvent) {
            this.toast('Réglez d’abord l’événement en cours.', 'warn');
            return;
        }
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const state = this.city.state, threat = nextThreat(state);
        const price = (cost)=>[
                cost.wood && `${cost.wood} bois`,
                cost.stone && `${cost.stone} pierre`,
                cost.food && `${cost.food} vivres`,
                cost.gold && `${cost.gold} deniers`
            ].filter(Boolean).join(', ');
        const enemy = threat?.kind === 'raid' ? `Force ennemie estimée : ${20 + 12 * state.crises}.` : warningLead(state) ? 'Aucun assaut annoncé pour le moment.' : 'Sans tour de guet, la force ennemie est inconnue.';
        const stances = [
            [
                'hold',
                'Tenir les murs',
                'aucun changement'
            ],
            [
                'sortie',
                'Sortie',
                '+20 de défense, mais 2 soldats perdus en cas d’échec'
            ],
            [
                'barricade',
                'Barricades',
                '+10 de défense, et la moitié du pillage évitée en cas d’échec'
            ]
        ];
        const stanceButtons = stances.map(([id, name, text])=>`<button class="text-button event-choice${state.stance === id ? ' is-adopted' : ''}" type="button" data-defense="${id}" data-nav><b>${name}</b> : ${text}</button>`).join('');
        const cap = garrisonCap(state), canRecruit = canGarrison(state) && state.garrison < cap;
        box.innerHTML = `<span class="panel-kicker">Défense</span><h2>Les remparts de Camelot</h2><p>Murs niveau ${state.walls.level}/${MAX_WALL_LEVEL}, solidité ${state.walls.hp} %. Garnison ${state.garrison}/${cap} (1 denier d’entretien par soldat). <b>Défense totale : ${defense(state)}.</b> ${enemy}</p><div class="law-group"><span class="panel-kicker">Attitude face au prochain assaut</span>${stanceButtons}</div><div class="law-group"><button class="text-button event-choice" type="button" data-defense="recruit" data-nav${canRecruit ? '' : ' disabled'}>Recruter un soldat (${price(RECRUIT_COST)}) : +8 de défense</button><button class="text-button event-choice" type="button" data-defense="fortify" data-nav${state.walls.level >= MAX_WALL_LEVEL ? ' disabled' : ''}>Renforcer les murs au niveau ${state.walls.level + 1} (${price(wallUpgradeCost(state))}) : +25 de défense</button><button class="text-button event-choice" type="button" data-defense="mend" data-nav${state.walls.hp >= 100 ? ' disabled' : ''}>Réparer les murs (${price(wallRepairCost(state))})</button></div><button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    showExpeditions() {
        if (this.city.pendingEvent) {
            this.toast('Réglez d’abord l’événement en cours.', 'warn');
            return;
        }
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const state = this.city.state;
        const legend = Object.keys(DESTINATIONS).map((id)=>`<li><b>${DESTINATIONS[id].name}</b> : ${DESTINATIONS[id].duration} cycles, butin ${DESTINATIONS[id].text}.</li>`).join('');
        const rows = KNIGHTS.map((knight)=>{
            const knightState = state.knights[knight.id], trip = state.expeditions.find((entry)=>entry.knight === knight.id);
            const able = knightState.alive && knightState.loyalty >= 30 && !trip;
            const status = !knightState.alive ? 'mort' : trip ? `en expédition (${DESTINATIONS[trip.dest].short}), retour dans ${Math.max(0, trip.back - state.tick)} cycles` : knightState.loyalty < 30 ? 'a quitté la Table' : `disponible (loyauté ${knightState.loyalty})`;
            const buttons = Object.keys(DESTINATIONS).map((id)=>`<button class="text-button event-choice" type="button" data-expedition="${knight.id}:${id}" data-nav${able ? '' : ' disabled'}>${DESTINATIONS[id].short} · risque ${Math.round(expeditionRisk(state, knight.id, id) * 100)} %</button>`).join('');
            return `<div class="law-group"><span class="panel-kicker">${knight.name} : ${status}</span><div class="exp-row">${buttons}</div></div>`;
        }).join('');
        box.innerHTML = `<span class="panel-kicker">Expéditions</span><h2>Envoyer un chevalier hors de la carte</h2><p>Pendant son absence, le chevalier ne siège plus (son bonus est perdu). Au retour : butin, ou blessure (loyauté en baisse), ou mort. Le risque baisse avec la loyauté et monte en hiver.</p><ul class="knight-list">${legend}</ul>${rows}<button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    showTrade() {
        if (this.city.pendingEvent) {
            this.toast('Réglez d’abord l’événement en cours.', 'warn');
            return;
        }
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const state = this.city.state, open = caravanOpen(state), hasMarket = countBuildings(state, 'market') > 0;
        const header = open ? `Une caravane est installée : encore ${caravanIn(state)} cycles.` : hasMarket ? `Prochaine caravane dans ${caravanIn(state)} cycles.` : 'Bâtissez un marché (Perceval) pour attirer les caravanes.';
        const names = {
            wood: 'bois',
            stone: 'pierre',
            food: 'vivres'
        };
        const lines = [
            'wood',
            'stone',
            'food'
        ].map((resource)=>{
            const buy = `<button class="text-button event-choice" type="button" data-trade="buy:${resource}" data-nav${open ? '' : ' disabled'}>Acheter 10 ${names[resource]} (${tradeQuote(state, 'buy', resource)} deniers)</button>`;
            const sell = `<button class="text-button event-choice" type="button" data-trade="sell:${resource}" data-nav${open ? '' : ' disabled'}>Vendre 10 ${names[resource]} (+${tradeQuote(state, 'sell', resource)} deniers)</button>`;
            return `<div class="law-group"><span class="panel-kicker">${names[resource]} : stock ${state.resources[resource]}, prix du jour ${marketPrice(state, resource).toFixed(2)} denier l’unité</span>${buy}${sell}</div>`;
        }).join('');
        box.innerHTML = `<span class="panel-kicker">Commerce</span><h2>Les marchands de passage</h2><p>${header} Les vivres sont chers l’hiver et bon marché à l’automne : achetez quand c’est bon marché, vendez quand c’est cher. Vos deniers : ${state.resources.gold}.</p>${lines}<button class="text-button" type="button" data-action="close-card" data-nav>Fermer</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    showEnding(ending) {
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const texts = {
            avalon: [
                'Avalon',
                'Le roi blessé est emporté vers l’île d’Avalon, et la coupe a guéri le royaume : les conteurs diront qu’Arthur dort, non qu’il est mort.'
            ],
            apaise: [
                'Un règne apaisé',
                'Mordred reste un nom que l’on murmure. La Table Ronde tient, la cité prospère et chacun garde son siège.'
            ],
            sarras: [
                'Sarras',
                'Galaad contemple le Graal et s’élève, et avec lui la vérité que le royaume a eu le courage de dire. Camelot ne sera plus une cité, mais une promesse.'
            ],
            usurpation: [
                'L’usurpation',
                'Mordred pose la couronne sur son front, et personne n’ose le contredire : la cour est trop divisée, l’honneur trop bas. On dira longtemps que le royaume s’est défait de lui-même.'
            ],
            salesbieres: [
                'Salesbières',
                'La plaine boit le sang des chevaliers. Il ne restera de Camelot qu’un chant et quelques pierres.'
            ]
        };
        const [title, textBase] = texts[ending] ?? texts.salesbieres;
        const heir = legacyRelic(this.city.state.relics ?? []);
        const text = heir ? `${textBase} <br><br><i>Le roi qui reviendra : ${RELICS[heir].name} sera confiée à votre prochain règne.</i>` : textBase;
        box.innerHTML = `<span class="panel-kicker">FIN DU RÈGNE</span><h2>${title}</h2><p>${text}</p>${this.chronicleHtml()}<button class="primary-button" type="button" data-action="close-card" data-nav>Poursuivre le règne</button><button class="text-button" type="button" data-action="restart" data-nav>Tracer un nouveau plan</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    showDefeat(reason) {
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const causes = {
            hope: 'Le désespoir a gagné Camelot : plus personne ne croit à la Table Ronde.',
            discontent: 'Le peuple se révolte et chasse son roi.',
            walls: 'Les remparts sont tombés : Camelot est prise.'
        };
        box.innerHTML = `<span class="panel-kicker">LE ROYAUME SUCCOMBE</span><h2>Camelot est tombée.</h2><p>${causes[reason] ?? 'Camelot a succombé.'}</p><h3>Pour le prochain règne</h3><ul class="advice">${defeatAdvice(reason, this.city.state).map((line)=>`<li>${line}</li>`).join('')}</ul>${this.chronicleHtml()}<button class="primary-button" type="button" data-action="restart" data-nav>Tracer un nouveau plan</button>`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    chronicleHtml() {
        return `<h3>Chronique du règne</h3><dl class="chronicle">${reignSummary(this.city.state, this.city.story).map((line)=>`<dt>${line.label}</dt><dd>${line.value}</dd>`).join('')}</dl>`;
    }
    hint(text, x, y) {
        const tip = this.root.querySelector('.ghost-tip');
        if (!tip) return;
        tip.hidden = !text;
        if (text) {
            tip.textContent = text;
            tip.style.transform = `translate(${x + 16}px, ${y + 16}px)`;
        }
    }
    showEvent(event) {
        const box = this.root.querySelector('.event-card');
        if (!box) return;
        const list = event.choices.map((choice, index)=>`<button class="text-button event-choice" type="button" data-choice="${index}" data-nav${storyCanChoose(choice, this.city.state.resources) ? '' : ' disabled'}>${choice.label}</button>`).join('');
        const { initial, rest } = lettrine(event.text);
        box.classList.add('manuscript-card');
        box.innerHTML = `<span class="panel-kicker">${event.volume}</span><h2>${event.title}</h2><p class="manuscript">${initial ? `<span class="lettrine" aria-hidden="true">${initial}</span><span class="sr-only">${initial}</span>` : ''}${rest}</p>${list}`;
        this.root.querySelector('.event-overlay')?.classList.add('is-visible');
    }
    costMarkup(kind) {
        const cost = definition(kind).cost;
        return [
            'wood',
            'stone',
            'food'
        ].filter((resource)=>cost[resource] > 0).map((resource)=>`<span class="cost-chip"><i class="resource-mark ${resource}">${RESOURCE_MARKS[resource]}</i>${cost[resource]}</span>`).join('') || '<span class="cost-free">Sans coût</span>';
    }
    template() {
        const card = (id)=>{
            const building = BUILDINGS.find((entry)=>entry.id === id);
            return `
        <button class="build-card" type="button" data-build="${building.id}" aria-pressed="false" data-nav>
          <span class="building-icon">${BUILDING_ICONS[building.id]}</span>
          <span class="build-copy"><b>${building.name}</b><span class="build-cost"></span></span>
          <span class="build-meta"><span class="build-count"></span><span class="build-status"></span></span>
        </button>`;
        };
        const strips = BUILD_CATEGORIES.map((category)=>`<div class="build-strip${category.id === this.openCategory ? ' is-open' : ''}" data-strip="${category.id}" role="group" aria-label="${category.label}">${category.buildings.map(card).join('')}</div>`).join('');
        const tabs = BUILD_CATEGORIES.map((category)=>`<button class="dock-tab${category.id === this.openCategory ? ' is-active' : ''}" type="button" data-category="${category.id}" aria-expanded="${category.id === this.openCategory}" data-nav><span class="dock-glyph" aria-hidden="true">${category.glyph}</span><span class="dock-label">${category.label}</span></button>`).join('');
        const tools = TOOL_BUTTONS.map(([tool, glyph, label])=>`<button class="dock-tool" type="button" data-tool="${tool}" title="${label}" aria-label="${label}" data-nav>${glyph}</button>`).join('');
        const govern = GOVERN_ACTIONS.map(([action, name, text])=>`<button class="realm-item" type="button" data-action="${action}" data-nav><b>${name}</b><small>${text}</small></button>`).join('');
        const shares = [
            [
                0.25,
                '25 %'
            ],
            [
                0.5,
                '50 %'
            ],
            [
                0.75,
                '75 %'
            ]
        ].map(([share, label])=>`<button class="tool-button" type="button" data-share="${share}" data-nav title="Part des habitants affectée aux chantiers">${label}</button>`).join('');
        const priorities = [
            'food',
            'materials',
            'services'
        ].map((category)=>`<button class="tool-button" type="button" data-priority="${category}" data-nav title="Priorité des ouvriers en cas de pénurie : basse, normale ou haute"></button>`).join('');
        return `
      <div class="game-shell">
        <header class="topbar">
          <div class="brand-lockup">
            <span class="brand-seal" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M5 25 8 8l8 7 8-7 3 17H5Z"/><path d="M9 25v3h14v-3M9 22h14"/></svg></span>
            <span class="brand-name"><strong>CAMELOT</strong><small>LA PREMIÈRE PIERRE</small></span>
          </div>
          <div class="resource-ribbon" role="status" aria-label="Réserves de la cité">
            ${[
            'wood',
            'stone',
            'food',
            'gold'
        ].map((resource)=>`<div class="resource-pill ${resource}" data-resource="${resource}" title="${RESOURCE_LABELS[resource]}"><i class="resource-mark ${resource}">${RESOURCE_MARKS[resource]}</i><b class="resource-amount">0</b><small class="trend" data-trend></small></div>`).join('')}
            <div class="resource-pill people" title="Habitants"><i class="people-mark">${PEOPLE_MARK}</i><b class="resource-amount" data-population>0</b></div>
          </div>
          <div class="mood-pill" title="Espoir et colère du peuple : si l’un des deux atteint sa limite, Camelot succombe.">Espoir <b data-mood="hope">60</b><span class="mood-sep">·</span>Colère <b data-mood="discontent">10</b></div>
          <div class="season-pill" title="Saison et chapitre en cours"><span data-season>Printemps</span><span class="mood-sep">·</span>Chap. <b data-chapter>1</b></div>
          <div class="speed-bar">${[
            0,
            1,
            2,
            3
        ].map((n)=>`<button class="tool-button speed-button" type="button" data-speed="${n}" data-nav title="${n ? 'Vitesse ×' + n : 'Pause (Espace)'}">${n ? '×' + n : '⏸'}</button>`).join('')}</div>
          <button class="menu-button" type="button" data-action="menu" aria-expanded="false" aria-label="Royaume" title="Royaume (M)" data-nav>☰</button>
        </header>

        <nav class="realm-menu parchment-panel" hidden aria-label="Royaume">
          <span class="panel-kicker">GOUVERNER</span>
          <div class="realm-grid">${govern}</div>
          <button class="realm-item wide" type="button" data-action="saves" data-nav><b>Sauvegardes</b><small>Emplacements, export et import de fichier</small></button>
          <button class="realm-item wide" type="button" data-action="sound" data-nav><b data-sound-label>Son et musique</b><small data-sound-hint>Ambiance, musique et bruitages générés par le jeu</small></button>
          <button class="realm-item wide" type="button" data-action="scene" data-nav><b data-scene-label>Décor : automatique</b><small>Cliquer pour fixer : complet, économe, simple. L’automatique allège seul si le jeu ralentit.</small></button>
          <button class="realm-item wide" type="button" data-action="stats" data-nav><b>Courbes du royaume</b><small>Réserves, habitants, espoir et colère dans le temps</small></button>
          <span class="panel-kicker">GESTION</span>
          <div class="realm-row"><span>Bâtisseurs</span><div class="tool-row">${shares}</div></div>
          <div class="realm-row"><span>Priorités</span><div class="tool-row">${priorities}</div></div>
          <div class="realm-stats">
            <span title="Ouvriers disponibles / postes à pourvoir">Travail <b data-work>0/0</b></span>
            <span>Menace <b data-threat>—</b></span>
            ${[
            'honneur',
            'piete',
            'concorde'
        ].map((gauge)=>`<span>${gauge === 'piete' ? 'Piété' : gauge[0].toUpperCase() + gauge.slice(1)} <b data-gauge="${gauge}">50</b></span>`).join('')}
          </div>
          <div class="realm-relics" data-relics></div>
          <div class="realm-foot">
            <button class="text-button" type="button" data-action="help" data-nav>Aide</button>
            <button class="text-button" type="button" data-action="restart-ask" data-nav>Recommencer</button>
            <small>Sauvegarde automatique sur cet appareil</small>
          </div>
        </nav>

        <section class="objective-panel parchment-panel" aria-label="Objectifs du chapitre">
          <div class="objective-top"><div><span class="panel-kicker" data-objective-kicker>CHAPITRE 1</span><h2 data-objective-title>Les premières pierres</h2></div><span class="progress-label" data-progress>0/5</span></div>
          <div class="objective-track"><i class="objective-fill"></i></div>
          <div class="objective-steps" data-objective-steps></div>
        </section>
        <div class="alert-bar"></div>

        <aside class="tip-card parchment-panel" hidden role="status" aria-live="polite"></aside>

        <aside class="inspector parchment-panel" hidden aria-label="Fiche du bâtiment"></aside>

        <div class="camera-rail" role="group" aria-label="Caméra">
          ${[
            [
                'zoom-in',
                '＋',
                'Rapprocher (+ ou molette)'
            ],
            [
                'zoom-out',
                '－',
                'Éloigner (− ou molette)'
            ],
            [
                'rotate-left',
                '↺',
                'Tourner à gauche (Q)'
            ],
            [
                'rotate-right',
                '↻',
                'Tourner à droite (E)'
            ],
            [
                'tilt-up',
                '▲',
                'Plus à la verticale (R)'
            ],
            [
                'tilt-down',
                '▼',
                'Plus rasant (F)'
            ],
            [
                'reset',
                '⌂',
                'Vue d’origine (V)'
            ]
        ].map(([command, glyph, label])=>`<button class="camera-button" type="button" data-camera="${command}" title="${label}" aria-label="${label}" data-nav>${glyph}</button>`).join('')}
        </div>

        <div class="build-dock" role="region" aria-label="Construction">
          <div class="dock-strips">${strips}</div>
          <div class="dock-bar">
            <div class="dock-tools" role="toolbar" aria-label="Outils">${tools}</div>
            <div class="dock-tabs" role="tablist" aria-label="Catégories de bâtiments">${tabs}</div>
            <button class="dock-view" type="button" data-action="cycle-overlay" title="Calques de la carte" data-nav>◎ <span data-overlay-label>Vue normale</span></button>
          </div>
        </div>

        <div class="toast" aria-live="polite" role="status"></div>
        <div class="loading-screen"><div class="loading-card"><div class="loading-seal">${shieldSvg(armsOf('arthur'), 64)}</div><h1>Camelot</h1><p class="loading-sub">La Première Pierre</p><div class="loading-progress"><i></i></div><p class="loading-copy">Le conseil prépare les plans…</p><p class="loading-tip">${LOADING_LINES[Math.floor(Math.random() * LOADING_LINES.length)]}</p><button class="loading-start primary-button" type="button" hidden>Entrer dans Camelot</button><button class="loading-retry" type="button" hidden onclick="location.reload()">Réessayer</button></div></div>
        <div class="ghost-tip" hidden></div>
        <div class="event-overlay"><div class="event-card parchment-panel"></div></div>
        <div class="help-popover" hidden><b>Un village devient royaume</b><p>Bâtissez une scierie et une carrière. Chaque atelier ajoute des ressources à la cloche. Avec assez de bois, de pierre et de vivres, le donjon se déverrouille.</p><p><b>Vue 3D</b> : clic droit glissé pour tourner et incliner, Maj + clic droit (ou clic molette) glissé pour déplacer, molette pour zoomer jusqu’au gros plan ; au tactile, deux doigts pour zoomer, tourner et déplacer ; boutons à droite de l’écran, ou <b>Q E</b> tourner, <b>R F</b> incliner, <b>+ −</b> zoomer, <b>V</b> vue d’origine. <b>Commandes</b> : clic gauche pour bâtir, <b>Espace</b> pause, <b>1 2 3</b> vitesses, <b>B</b> catégories, <b>M</b> menu Royaume, <b>Échap</b> annuler.</p></div>
      </div>`;
    }
    handleClick = (event)=>{
        const target = event.target.closest('[data-build], [data-gift], [data-tournament], [data-tip], [data-inspect], [data-camera], [data-category], [data-action], [data-choice], [data-tool], [data-law], [data-spell], [data-speed], [data-overlay], [data-share], [data-trade], [data-expedition], [data-priority], [data-defense]');
        if (!target) return;
        if (target.dataset.tip) {
            this.dismissTip(target.dataset.tip === 'off');
            return;
        }
        if (target.dataset.nav !== undefined) this.audio.play('click');
        if (target.dataset.inspect) {
            this.handleInspect(target);
            return;
        }
        if (target.dataset.camera) {
            this.city.cameraCommand(target.dataset.camera);
            return;
        }
        if (target.dataset.category) {
            const id = target.dataset.category;
            this.setCategory(this.openCategory === id ? null : id);
            return;
        }
        if (target.dataset.action === 'menu') {
            this.toggleMenu();
            return;
        }
        if (target.dataset.action === 'cycle-overlay') {
            this.city.setOverlay(nextOverlay(this.city.overlay));
            this.update();
            return;
        }
        if (target.dataset.action === 'restart-ask') {
            this.askRestart(target);
            return;
        }
        if (GOVERN_ACTIONS.some(([action])=>action === target.dataset.action)) this.closeMenu();
        if (target.dataset.action === 'scene') {
            this.city.cycleSceneMode();
            this.refreshSceneLabel();
            return;
        }
        if (target.dataset.action === 'sound') {
            this.cycleSound();
            return;
        }
        if (target.dataset.action === 'stats') {
            this.closeMenu();
            this.showStats();
            return;
        }
        if (target.dataset.action === 'saves') {
            this.closeMenu();
            this.showSaves();
            return;
        }
        if (target.dataset.action === 'save-slot' || target.dataset.action === 'load-slot' || target.dataset.action === 'delete-slot') {
            this.handleSaveAction(target);
            return;
        }
        if (target.dataset.action === 'export-save') {
            this.exportSave();
            return;
        }
        if (target.dataset.action === 'import-pick') {
            this.root.querySelector('[data-import-file]')?.click();
            return;
        }
        if (target.dataset.action === 'diplomacy') {
            this.showDiplomacy();
            return;
        }
        if (target.dataset.action === 'codex') {
            this.showCodex();
            return;
        }
        if (target.dataset.action === 'table') {
            this.showTable();
            return;
        }
        if (target.dataset.gift) {
            this.city.giftToRealm(target.dataset.gift);
            this.showDiplomacy();
            return;
        }
        if (target.dataset.tournament) {
            this.city.holdTournament(target.dataset.tournament);
            this.showTable();
            return;
        }
        if (target.dataset.spell) {
            this.city.castSpell(target.dataset.spell);
            this.showTable();
            return;
        }
        if (target.dataset.action === 'close-card') {
            this.root.querySelector('.event-overlay')?.classList.remove('is-visible');
            return;
        }
        if (target.dataset.action === 'restart') this.root.querySelector('.event-overlay')?.classList.remove('is-visible');
        if (target.dataset.law) {
            this.city.adoptLaw(target.dataset.law);
            this.showCodex();
            return;
        }
        if (target.dataset.priority) {
            this.city.cyclePriority(target.dataset.priority);
            this.update();
            return;
        }
        if (target.dataset.defense) {
            this.city.defend(target.dataset.defense);
            this.showDefense();
            return;
        }
        if (target.dataset.action === 'defense') {
            this.showDefense();
            return;
        }
        if (target.dataset.expedition) {
            const [knight, dest] = target.dataset.expedition.split(':');
            this.city.sendExpedition(knight, dest);
            this.showExpeditions();
            return;
        }
        if (target.dataset.action === 'expeditions') {
            this.showExpeditions();
            return;
        }
        if (target.dataset.trade) {
            const [action, resource] = target.dataset.trade.split(':');
            this.city.trade(action, resource);
            this.showTrade();
            return;
        }
        if (target.dataset.action === 'trade') {
            this.showTrade();
            return;
        }
        if (target.dataset.share) {
            this.city.setBuilderShare(Number(target.dataset.share));
            this.update();
            return;
        }
        if (target.dataset.speed) {
            this.city.setSpeed(Number(target.dataset.speed));
            this.update();
            return;
        }
        if (target.dataset.overlay) {
            this.city.setOverlay(target.dataset.overlay);
            this.update();
            return;
        }
        if (target.dataset.tool) {
            this.city.setTool(target.dataset.tool);
            this.update();
            return;
        }
        if (target.dataset.choice !== undefined) {
            this.root.querySelector('.event-overlay')?.classList.remove('is-visible');
            this.city.resolveEvent(Number(target.dataset.choice));
            if (this.city.pendingEvent) this.showEvent(this.city.pendingEvent);
            return;
        }
        const kind = target.dataset.build;
        if (kind) {
            if (target instanceof HTMLButtonElement && target.disabled) {
                if (!isUnlocked(this.city.state, kind)) this.toast('Ce bâtiment n’est pas encore débloqué.', 'warn');
                else this.toast('Les réserves ne suffisent pas encore.', 'warn');
                return;
            }
            this.city.selectBuilding(kind);
            const owner = categoryOf(kind);
            if (owner && owner !== this.openCategory) this.setCategory(owner);
            const building = definition(kind);
            this.toast(`${building.name} sélectionnée — choisissez une parcelle libre.`, 'good');
            return;
        }
        switch(target.dataset.action){
            case 'restart':
                this.city.reset();
                break;
            case 'help':
                {
                    const help = this.root.querySelector('.help-popover');
                    if (help) help.hidden = !help.hidden;
                    break;
                }
            default:
                break;
        }
    };
    setCategory(category) {
        this.openCategory = category;
        this.root.querySelectorAll('[data-strip]').forEach((strip)=>strip.classList.toggle('is-open', strip.dataset.strip === category));
        this.root.querySelectorAll('[data-category]').forEach((tab)=>{
            const active = tab.dataset.category === category;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-expanded', String(active));
        });
    }
    toggleMenu() {
        const menu = this.root.querySelector('.realm-menu');
        if (!menu) return;
        if (menu.hidden) this.openMenu(menu);
        else this.closeMenu();
    }
    openMenu(menu) {
        menu.hidden = false;
        this.root.querySelector('.menu-button')?.setAttribute('aria-expanded', 'true');
    }
    closeMenu() {
        const menu = this.root.querySelector('.realm-menu');
        if (menu) menu.hidden = true;
        this.root.querySelector('.menu-button')?.setAttribute('aria-expanded', 'false');
        const help = this.root.querySelector('.help-popover');
        if (help) help.hidden = true;
    }
    askRestart(button) {
        if (this.restartTimer) {
            window.clearTimeout(this.restartTimer);
            this.restartTimer = 0;
            button.textContent = 'Recommencer';
            this.closeMenu();
            this.city.reset();
            return;
        }
        button.textContent = 'Confirmer : tout effacer ?';
        this.restartTimer = window.setTimeout(()=>{
            this.restartTimer = 0;
            button.textContent = 'Recommencer';
        }, 4000);
    }
    toast(message, tone) {
        const toast = this.root.querySelector('.toast');
        if (!toast) return;
        toast.textContent = message;
        toast.dataset.tone = tone;
        toast.classList.add('is-visible');
        window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(()=>toast.classList.remove('is-visible'), 2600);
    }
}
