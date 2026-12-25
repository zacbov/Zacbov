import { BUILDINGS, checkPlacement, countBuildings, definition, isUnlocked } from './camelot-rules.js';
export const CHAPTER_BUILDINGS = {
    1: [
        'sawmill',
        'quarry',
        'farm'
    ],
    2: [
        'keep',
        'market'
    ],
    3: [
        'cathedral',
        'tavern',
        'hall'
    ]
};
const RICH = {
    wood: 9999,
    stone: 9999,
    food: 9999,
    gold: 9999
};
const GRID = 23;
export function hasRoomFor(city, kind) {
    const rich = {
        ...city,
        resources: RICH
    };
    for(let x = 0; x < GRID; x += 1)for(let z = 0; z < GRID; z += 1){
        const check = checkPlacement(rich, kind, x, z);
        if (check.ok || check.reason === 'road') return true;
    }
    return false;
}
export function unplaceableObjectives(city, story, room = hasRoomFor) {
    return (CHAPTER_BUILDINGS[story.era] ?? []).filter((kind)=>countBuildings(city, kind) === 0 && isUnlocked(city, kind) && !room(city, kind));
}
export const objectiveName = (kind)=>definition(kind).name;
export const knownKinds = ()=>BUILDINGS.map((building)=>building.id);
