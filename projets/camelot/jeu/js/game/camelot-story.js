import { countBuildings, population } from './camelot-rules.js';
export const STORY_SAVE_KEY = 'camelot.story.v1';
export const STORY_TICK_SECONDS = 36;
const RESOURCES = [
    'wood',
    'stone',
    'food',
    'gold'
];
const GAUGES = [
    'honneur',
    'piete',
    'concorde'
];
const clamp = (value, min, max)=>Math.max(min, Math.min(max, value));
export const ENDINGS = [
    'sarras',
    'avalon',
    'apaise',
    'usurpation',
    'salesbieres'
];
export const CHAPTERS = [
    {
        volume: 'Estoire del Saint Graal',
        title: 'Les premières pierres',
        goal: 'Achever une scierie, une carrière, une ferme et quatre chaumières, puis laisser mûrir le règne.'
    },
    {
        volume: 'Estoire de Merlin',
        title: 'Le donjon d’Arthur',
        goal: 'Achever le donjon (Lancelot), un marché et 30 habitants, puis laisser mûrir le règne.'
    },
    {
        volume: 'Lancelot en prose',
        title: 'La Table Ronde',
        goal: 'Achever la cathédrale (Galaad), une taverne, la salle de la Table et 60 habitants, puis laisser mûrir le règne.'
    },
    {
        volume: 'Queste del Saint Graal',
        title: 'La Queste',
        goal: 'Mener la Queste du Graal à son terme, puis laisser mûrir le règne.'
    },
    {
        volume: 'Mort le Roi Artu',
        title: 'Le crépuscule',
        goal: 'Traverser la chute du royaume jusqu’à Salesbières.'
    }
];
export const CHAPTER_MIN_TICK = {
    2: 50,
    3: 180,
    4: 320,
    5: 450
};
export const ENDING_MIN_TICK = 540;
export const CYCLE_SECONDS = 10;
export function wastelandLevel(story, city) {
    if (story.era < 4 || story.flags.includes('queste-achevee')) return 0;
    const growth = Math.max(0.15, Math.min(1, ((city.tick ?? 0) - (CHAPTER_MIN_TICK[4] ?? 0)) / 120));
    const relief = story.flags.filter((flag)=>flag.startsWith('soulage-')).length;
    return Math.round(Math.max(0, Math.min(1, growth - 0.2 * relief)) * 100);
}
export function objectivesFor(story, city) {
    const has = (kind, label, count = 1)=>({
            label,
            done: countBuildings(city, kind) >= count
        });
    const people = (count)=>({
            label: `Atteindre ${count} habitants`,
            done: population(city) >= count,
            note: `${population(city)}/${count}`
        });
    const tick = city.tick ?? 0;
    const gate = (era)=>{
        const left = Math.max(0, (CHAPTER_MIN_TICK[era] ?? 0) - tick);
        return {
            label: 'Laisser mûrir le règne',
            done: left === 0,
            note: left ? `≈ ${Math.ceil(left * CYCLE_SECONDS / 60)} min` : undefined
        };
    };
    switch(story.era){
        case 1:
            return [
                has('sawmill', 'Établir une scierie'),
                has('quarry', 'Ouvrir une carrière'),
                has('farm', 'Cultiver une ferme'),
                has('cottage', 'Bâtir quatre chaumières', 4),
                gate(2)
            ];
        case 2:
            return [
                has('keep', 'Ériger le donjon'),
                has('market', 'Ouvrir un marché'),
                people(30),
                gate(3)
            ];
        case 3:
            return [
                has('cathedral', 'Élever la cathédrale'),
                has('tavern', 'Ouvrir une taverne'),
                has('hall', 'Dresser la salle de la Table'),
                people(60),
                gate(4)
            ];
        case 4:
            return [
                {
                    label: 'Mener la Queste du Graal à son terme',
                    done: story.flags.includes('queste-achevee')
                },
                gate(5)
            ];
        default:
            return [
                {
                    label: 'Traverser la chute du royaume',
                    done: !!story.ending
                }
            ];
    }
}
export function advanceChapter(story, city) {
    if (story.era >= CHAPTERS.length) return story;
    return objectivesFor(story, city).every((objective)=>objective.done) ? {
        ...story,
        era: story.era + 1
    } : story;
}
export function endingFor(story) {
    const found = story.flags.includes('graal-trouve'), truth = story.flags.includes('verite-dite');
    if (found && truth && story.gauges.piete >= 80 && story.gauges.concorde >= 55) return 'sarras';
    if (found && truth && story.gauges.piete >= 60) return 'avalon';
    if (story.gauges.concorde >= 65 && !story.flags.includes('rumeur-etouffee')) return 'apaise';
    if (story.gauges.honneur < 35 && story.gauges.concorde < 35) return 'usurpation';
    return 'salesbieres';
}
export const LEGACY_KEY = 'camelot.legacy.v1';
export const LEGACY_ORDER = [
    'graal',
    'excalibur',
    'fourreau',
    'lance',
    'harpe'
];
export const legacyRelic = (relics)=>LEGACY_ORDER.find((id)=>relics.includes(id)) ?? null;
export const initialStory = ()=>({
        era: 1,
        gauges: {
            honneur: 50,
            piete: 50,
            concorde: 50
        },
        flags: [],
        seen: []
    });
export function isEligible(event, story, city) {
    if (story.seen.includes(event.id) || event.era > story.era) return false;
    if (event.choices.some((choice)=>choice.effects.ending) && (city.tick ?? 0) < ENDING_MIN_TICK) return false;
    const need = event.requires ?? {};
    return Object.entries(need.buildings ?? {}).every(([kind, count])=>countBuildings(city, kind) >= (count ?? 0)) && (need.flags ?? []).every((flag)=>story.flags.includes(flag)) && (need.seen ?? []).every((id)=>story.seen.includes(id)) && !(need.notFlags ?? []).some((flag)=>story.flags.includes(flag));
}
export function pickEvent(events, story, city, random = Math.random) {
    for (const era of [
        story.era,
        story.era + 1
    ]){
        const pool = events.filter((event)=>isEligible(event, {
                ...story,
                era
            }, city));
        if (pool.length) return pool[Math.floor(random() * pool.length)];
    }
    return null;
}
export function canChoose(choice, resources) {
    return RESOURCES.every((resource)=>resources[resource] + (choice.effects[resource] ?? 0) >= 0);
}
export function applyChoice(event, choice, resources, story) {
    const nextResources = {
        ...resources
    };
    for (const resource of RESOURCES)nextResources[resource] = clamp(resources[resource] + (choice.effects[resource] ?? 0), 0, 999);
    const gauges = {
        ...story.gauges
    };
    for (const gauge of GAUGES)gauges[gauge] = clamp(gauges[gauge] + (choice.effects[gauge] ?? 0), 0, 100);
    const flags = [
        ...new Set([
            ...story.flags,
            ...(choice.effects.flag ?? '').split(',').filter(Boolean)
        ])
    ];
    const next = {
        era: Math.max(story.era, choice.effects.era ?? 0),
        gauges,
        flags,
        seen: [
            ...story.seen,
            event.id
        ]
    };
    if (choice.effects.ending) next.ending = endingFor(next);
    else if (story.ending) next.ending = story.ending;
    return {
        resources: nextResources,
        story: next
    };
}
export function restoreStory(raw) {
    const fallback = initialStory();
    try {
        const data = JSON.parse(raw ?? 'null');
        if (!data || typeof data !== 'object') return fallback;
        const gauges = {
            ...fallback.gauges
        };
        for (const gauge of GAUGES){
            const value = data.gauges?.[gauge];
            if (typeof value === 'number' && Number.isFinite(value)) gauges[gauge] = clamp(Math.round(value), 0, 100);
        }
        const strings = (list)=>Array.isArray(list) ? list.filter((item)=>typeof item === 'string') : [];
        return {
            era: clamp(Number.isInteger(data.era) ? data.era : 1, 1, 5),
            gauges,
            flags: strings(data.flags),
            seen: strings(data.seen),
            ...typeof data.ending === 'string' && ENDINGS.includes(data.ending) ? {
                ending: data.ending
            } : {}
        };
    } catch  {
        return fallback;
    }
}
