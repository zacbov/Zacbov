export const BUILD_CATEGORIES = [
    {
        id: 'habitat',
        label: 'Habitat',
        glyph: '⌂',
        buildings: [
            'cottage',
            'road',
            'warehouse'
        ]
    },
    {
        id: 'vivres',
        label: 'Vivres',
        glyph: '❦',
        buildings: [
            'farm',
            'fishery',
            'pasture',
            'lodge',
            'bakery'
        ]
    },
    {
        id: 'materiaux',
        label: 'Matériaux',
        glyph: '⚒',
        buildings: [
            'sawmill',
            'quarry',
            'carpentry'
        ]
    },
    {
        id: 'table',
        label: 'Table Ronde',
        glyph: '♞',
        buildings: [
            'ramparts',
            'keep',
            'cathedral',
            'tavern',
            'market',
            'hall'
        ]
    }
];
export const categoryOf = (id)=>BUILD_CATEGORIES.find((category)=>category.buildings.includes(id))?.id;
export function nextCategory(current) {
    if (current === null) return BUILD_CATEGORIES[0].id;
    const index = BUILD_CATEGORIES.findIndex((category)=>category.id === current);
    return index + 1 < BUILD_CATEGORIES.length ? BUILD_CATEGORIES[index + 1].id : null;
}
export const TOOL_BUTTONS = [
    [
        'view',
        '☞',
        'Contempler : cliquer un bâtiment pour sa fiche (Échap)'
    ],
    [
        'upgrade',
        '⇧',
        'Améliorer un bâtiment'
    ],
    [
        'move',
        '✥',
        'Déplacer un bâtiment'
    ],
    [
        'repair',
        '⚒',
        'Réparer un bâtiment usé'
    ],
    [
        'demolish',
        '✕',
        'Démolir un bâtiment'
    ]
];
export const OVERLAY_ORDER = [
    'none',
    'logistics',
    'sectors',
    'resources',
    'wear'
];
export const OVERLAY_LABELS = {
    none: 'Vue normale',
    logistics: 'Trajets',
    sectors: 'Secteurs',
    resources: 'Réserves',
    wear: 'Usure'
};
export const nextOverlay = (current)=>OVERLAY_ORDER[(Math.max(0, OVERLAY_ORDER.indexOf(current)) + 1) % OVERLAY_ORDER.length];
export const GOVERN_ACTIONS = [
    [
        'table',
        'Table Ronde',
        'Chevaliers, sièges et sortilèges'
    ],
    [
        'codex',
        'Codex',
        'Lois du royaume'
    ],
    [
        'defense',
        'Défense',
        'Remparts, garnison, posture'
    ],
    [
        'expeditions',
        'Expéditions',
        'Envoyer un chevalier au loin'
    ],
    [
        'trade',
        'Commerce',
        'Acheter et vendre aux marchands'
    ],
    [
        'diplomacy',
        'Diplomatie',
        'Orcanie, Galles, Gorre et Rome'
    ]
];
export function visibleAlerts(alerts, max = 3) {
    return {
        shown: alerts.slice(0, max),
        hidden: Math.max(0, alerts.length - max)
    };
}
