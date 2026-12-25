import { countBuildings, seasonOf, storageCap, wearOf, nextThreat, isComplete, population } from './camelot-rules.js';
export const TIPS_KEY = 'camelot.tips.v1';
export const TIP_COOLDOWN = 40;
const complete = (city)=>city.buildings.filter((b)=>b.kind !== 'road' && isComplete(b));
export const TIPS = [
    {
        id: 'bienvenue',
        title: 'Les premières pierres',
        text: 'Ouvrez la catégorie Matériaux en bas, puis posez une scierie près d’une forêt et une carrière près des rochers. Ils produisent le bois et la pierre de tout le reste.',
        when: (city)=>(city.tick ?? 0) < 6 && countBuildings(city, 'sawmill') === 0
    },
    {
        id: 'routes',
        title: 'Relier par des routes',
        text: 'Un bâtiment trop loin d’une route met plus de temps à produire. Reliez chaque nouveau bâtiment à la Table Ronde : la route se prolonge d’une case à la fois.',
        when: (city)=>complete(city).length >= 2 && countBuildings(city, 'road') < 4
    },
    {
        id: 'chaumieres',
        title: 'Des habitants pour travailler',
        text: 'Chaque chaumière loge quatre habitants. Ce sont eux qui occupent les postes des fermes, des scieries et des carrières ; sans assez de bras, la production baisse.',
        when: (city)=>countBuildings(city, 'cottage') >= 1 && population(city) > 0 && (city.tick ?? 0) >= 4
    },
    {
        id: 'contempler',
        title: 'La fiche d’un bâtiment',
        text: 'Cliquez sur l’icône ☞ en bas à gauche pour contempler la cité sans repères, puis sur un bâtiment : sa fiche indique sa production, son rendement et permet de l’améliorer.',
        when: (city)=>complete(city).length >= 5
    },
    {
        id: 'camera',
        title: 'Tourner la vue',
        text: 'Clic droit glissé pour tourner et incliner la vue, molette pour zoomer jusqu’au gros plan, Maj + clic droit pour déplacer. Les boutons à droite de l’écran font la même chose.',
        when: (city)=>(city.tick ?? 0) >= 8
    },
    {
        id: 'hiver',
        title: 'L’hiver approche',
        text: 'En hiver, les fermes ne rendent que le quart et chaque chaumière brûle du bois. Remplissez vos réserves de vivres et de bois avant le froid, et bâtissez des entrepôts pour les contenir.',
        when: (city)=>seasonOf(city) === 2 && (city.tick ?? 0) >= 20
    },
    {
        id: 'reserves-pleines',
        title: 'Réserves pleines',
        text: 'Une réserve qui atteint sa limite ne gagne plus rien. Bâtissez un entrepôt pour augmenter la capacité, ou dépensez le surplus en améliorant vos bâtiments (⇧).',
        when: (city)=>[
                'wood',
                'stone',
                'food'
            ].some((resource)=>city.resources[resource] >= storageCap(city) * 0.95)
    },
    {
        id: 'vivres',
        title: 'Les vivres baissent',
        text: 'Chaque tranche de quatre habitants mange un vivre par cycle. Si le stock fond, ajoutez des fermes ou une pêcherie avant que la famine n’attise la colère.',
        when: (city)=>population(city) >= 12 && city.resources.food < Math.ceil(population(city) / 4) * 3
    },
    {
        id: 'usure',
        title: 'Des bâtiments s’usent',
        text: 'Un bâtiment usé produit moins et finit par tomber. Choisissez l’outil Réparer (🔧 dans la barre du bas) ou ouvrez sa fiche pour le remettre en état.',
        when: (city)=>complete(city).some((b)=>wearOf(b) >= 40)
    },
    {
        id: 'menace',
        title: 'Un assaut se prépare',
        text: 'Les Saxons arrivent bientôt. Relevez vos remparts, logez des soldats dans une tour ou un donjon, et choisissez votre posture dans la fenêtre Défense du menu Royaume.',
        when: (city)=>{
            const threat = nextThreat(city);
            return !!threat && threat.kind === 'raid' && threat.inTicks <= 8;
        }
    },
    {
        id: 'donjon',
        title: 'La Table Ronde',
        text: 'Le donjon accueille la Table Ronde : les chevaliers y siègent dès que leur structure est achevée, et chacun apporte un pouvoir. Ouvrez la Table dans le menu Royaume.',
        when: (city)=>countBuildings(city, 'keep') >= 1
    },
    {
        id: 'ameliorer',
        title: 'Améliorer plutôt que remplir',
        text: 'Quand les réserves débordent, améliorez vos bâtiments : le niveau 4 demande un donjon, le niveau 5 une cathédrale. Le rendement monte de moitié à chaque niveau.',
        when: (city)=>(city.tick ?? 0) >= 120 && complete(city).length >= 12
    },
    {
        id: 'sauvegarde',
        title: 'Sauvegarder la partie',
        text: 'Camelot se sauvegarde seule, mais vous pouvez aussi garder trois parties dans le menu ☰, rubrique Sauvegardes, et exporter un fichier. Une campagne dure plus d’une heure.',
        when: (city)=>(city.tick ?? 0) >= 50
    },
    {
        id: 'secteurs',
        title: 'Garder de la place pour les chevaliers',
        text: 'Le donjon, la salle de la Table, la taverne et plusieurs autres bâtiments ne se posent que dans le secteur de leur chevalier (calque « Secteurs » du bouton en bas à droite). Réservez-leur de la place avant de remplir la cité de chaumières ; sinon, démolissez une maison pour libérer le terrain.',
        when: (city, story)=>story.era >= 2 && (city.tick ?? 0) >= 90
    },
    {
        id: 'chapitres',
        title: 'Les chapitres',
        text: 'Chaque chapitre a ses objectifs, affichés en haut à gauche, et un temps de maturation : bâtir vite ne fait pas avancer l’histoire plus vite. Profitez-en pour fortifier et embellir la cité.',
        when: (city, story)=>story.era >= 2
    }
];
export function sanitizeTips(raw) {
    const record = raw && typeof raw === 'object' ? raw : {};
    const known = new Set(TIPS.map((tip)=>tip.id));
    return {
        seen: Array.isArray(record.seen) ? [
            ...new Set(record.seen.filter((id)=>typeof id === 'string' && known.has(id)))
        ] : [],
        off: record.off === true
    };
}
export function nextTip(city, story, memory) {
    if (memory.off) return null;
    return TIPS.find((tip)=>!memory.seen.includes(tip.id) && tip.when(city, story)) ?? null;
}
