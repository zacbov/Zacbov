import { mulberry } from './camelot-rock.js';
export const TREE_SPECIES = [
    {
        species: 'English Oak',
        weight: 4,
        height: 15,
        target: 2.4
    },
    {
        species: 'Sessile Oak',
        weight: 3,
        height: 16,
        target: 2.5
    },
    {
        species: 'European Beech',
        weight: 3,
        height: 18,
        target: 2.7
    },
    {
        species: 'Silver Birch',
        weight: 3,
        height: 14,
        target: 2.2
    },
    {
        species: 'Scots Pine',
        weight: 3,
        height: 17,
        target: 2.6
    },
    {
        species: 'Wych Elm',
        weight: 2,
        height: 17,
        target: 2.5
    },
    {
        species: 'Black Alder',
        weight: 2,
        height: 13,
        target: 2.1
    },
    {
        species: 'Goat Willow',
        weight: 1,
        height: 9,
        target: 1.6
    }
];
export const PROC_TREE_COUNT = 150;
export const PROC_TREE_DETAIL = 0.035;
export const PROC_TREE_RESOLUTION = 256;
export const PROC_TREE_PROBE_MS = 700;
export const PROC_TREE_BUDGET_MS = 9000;
export function planProcTrees(spots, seed, species = TREE_SPECIES) {
    const random = mulberry(seed + 77), total = species.reduce((sum, item)=>sum + item.weight, 0);
    return spots.map((spot)=>{
        let roll = random() * total, model = species.length - 1;
        for(let i = 0; i < species.length; i += 1){
            roll -= species[i].weight;
            if (roll < 0) {
                model = i;
                break;
            }
        }
        const warmth = (random() - 0.5) * 0.16, shade = 0.92 + random() * 0.12;
        return {
            model,
            x: spot.x,
            y: spot.y,
            z: spot.z,
            yaw: spot.rotation,
            variation: 0.8 + random() * 0.5,
            tint: [
                shade + warmth,
                shade,
                shade - warmth
            ]
        };
    });
}
export const instanceScale = (spec, measuredHeight, variation)=>measuredHeight > 1e-6 ? spec.target / measuredHeight * variation : variation;
