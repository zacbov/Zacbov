import { BUILD_TIME, DEPOSITS, FARM_SEASON, JOBS, UPKEEP, definition, depositCells, efficiency, isComplete, jobCategory, levelOf, repairCost, seasonOf, staffingByCategory, upgradeCost, wearOf, MAX_LEVEL, upgradeRequirement } from './camelot-rules.js';
const RES = [
    'wood',
    'stone',
    'food',
    'gold'
];
const pick = (value)=>{
    const out = {};
    for (const resource of RES)if (value?.[resource]) out[resource] = value[resource];
    return out;
};
export function inspectBuilding(state, building) {
    const def = definition(building.kind), built = isComplete(building), level = levelOf(building);
    const staffs = staffingByCategory(state), category = JOBS[building.kind] ? jobCategory(building.kind) : null;
    const factors = {
        level: 1 + 0.5 * (level - 1),
        road: building.kind === 'road' ? 1 : efficiency(state, building),
        staff: category ? staffs[category] : 1,
        wear: 1 - wearOf(building) / 200,
        season: building.kind === 'farm' ? FARM_SEASON[seasonOf(state)] : 1,
        land: building.kind === 'farm' || building.kind === 'pasture' ? 1 - 0.5 * (state.wasteland ?? 0) / 100 : 1
    };
    const rate = built ? factors.level * factors.road * factors.staff * factors.wear * factors.season * factors.land : 0;
    const output = {};
    for (const resource of RES)if (def.output?.[resource]) output[resource] = Math.round(def.output[resource] * rate * 10) / 10;
    const found = depositCells(state, building.kind, building.x, building.z);
    const deposit = found ? {
        resource: DEPOSITS[found.terrain].resource,
        stock: Math.round(found.cells.reduce((sum, cell)=>sum + cell.stock, 0))
    } : undefined;
    const refund = {
        wood: 0,
        stone: 0,
        food: 0,
        gold: 0
    };
    for (const resource of RES)refund[resource] = Math.floor((def.cost[resource] ?? 0) / 2);
    return {
        id: building.id,
        name: def.name,
        subtitle: def.subtitle,
        description: def.description,
        level,
        maxLevel: MAX_LEVEL,
        built,
        progress: BUILD_TIME[building.kind] ? Math.min(100, Math.round((building.progress ?? BUILD_TIME[building.kind]) / BUILD_TIME[building.kind] * 100)) : 100,
        wear: Math.round(wearOf(building)),
        output,
        input: pick(def.input),
        factors,
        jobs: JOBS[building.kind] ?? 0,
        upkeep: UPKEEP[building.kind] ?? 0,
        housing: building.kind === 'cottage' && built ? 4 + 2 * (level - 1) : 0,
        ...deposit ? {
            deposit
        } : {},
        upgrade: built && building.kind !== 'road' && level < MAX_LEVEL && !upgradeRequirement(state, building) ? upgradeCost(building) : null,
        ...built && building.kind !== 'road' && level < MAX_LEVEL && upgradeRequirement(state, building) ? {
            upgradeLock: upgradeRequirement(state, building) === 'keep' ? 'Le niveau suivant exige un donjon.' : 'Le niveau suivant exige une cathédrale.'
        } : {},
        repair: built && wearOf(building) > 0 ? repairCost(building) : null,
        refund
    };
}
export const RESOURCE_NAMES = {
    wood: 'bois',
    stone: 'pierre',
    food: 'vivres',
    gold: 'deniers'
};
export function signedList(values) {
    return Object.entries(values).map(([resource, amount])=>`${amount >= 0 ? '+' : '−'}${Math.abs(amount)} ${RESOURCE_NAMES[resource]}`).join(', ');
}
export function costText(cost) {
    if (!cost) return '—';
    const parts = RES.filter((resource)=>cost[resource] > 0).map((resource)=>`${cost[resource]} ${RESOURCE_NAMES[resource]}`);
    return parts.length ? parts.join(', ') : 'gratuit';
}
