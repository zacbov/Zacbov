const AZURE = '#25479b', OR = '#e3b93c', GULES = '#b3262a', ARGENT = '#f2efe6', SABLE = '#2a2a2e', VERT = '#2f6b3a';
export const ARMS = [
    {
        id: 'arthur',
        name: 'Arthur',
        field: AZURE,
        metal: OR,
        charge: 'crowns',
        attested: true
    },
    {
        id: 'galaad',
        name: 'Galaad',
        field: ARGENT,
        metal: GULES,
        charge: 'cross',
        attested: true
    },
    {
        id: 'gauvain',
        name: 'Gauvain',
        field: GULES,
        metal: OR,
        charge: 'pentangle',
        attested: true
    },
    {
        id: 'lancelot',
        name: 'Lancelot',
        field: ARGENT,
        metal: GULES,
        charge: 'bends',
        attested: false
    },
    {
        id: 'tristan',
        name: 'Tristan',
        field: SABLE,
        metal: ARGENT,
        charge: 'chevron',
        attested: false
    },
    {
        id: 'perceval',
        name: 'Perceval',
        field: VERT,
        metal: ARGENT,
        charge: 'saltire',
        attested: false
    },
    {
        id: 'bohort',
        name: 'Bohort',
        field: OR,
        metal: SABLE,
        charge: 'bordure',
        attested: false
    },
    {
        id: 'keu',
        name: 'Keu',
        field: GULES,
        metal: OR,
        charge: 'bars',
        attested: false
    },
    {
        id: 'yvain',
        name: 'Yvain',
        field: OR,
        metal: GULES,
        charge: 'chief',
        attested: false
    },
    {
        id: 'erec',
        name: 'Érec',
        field: SABLE,
        metal: OR,
        charge: 'roundels',
        attested: false
    },
    {
        id: 'pellinore',
        name: 'Pellinore',
        field: VERT,
        metal: OR,
        charge: 'star',
        attested: false
    },
    {
        id: 'bedivere',
        name: 'Bédivier',
        field: AZURE,
        metal: ARGENT,
        charge: 'sword',
        attested: false
    },
    {
        id: 'gareth',
        name: 'Gareth',
        field: ARGENT,
        metal: AZURE,
        charge: 'pale',
        attested: false
    }
];
export const armsOf = (id)=>ARMS.find((arms)=>arms.id === id);
const star = (cx, cy, outer, inner, points)=>Array.from({
        length: points * 2
    }, (_, i)=>{
        const radius = i % 2 === 0 ? outer : inner, angle = -Math.PI / 2 + i * Math.PI / points;
        return `${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`;
    }).join(' ');
function chargeMarkup(charge, color, shape) {
    switch(charge){
        case 'cross':
            return `<rect x="17" y="2" width="6" height="46" fill="${color}"/><rect x="2" y="16" width="36" height="6" fill="${color}"/>`;
        case 'saltire':
            return `<path d="M5 5 L35 41 M35 5 L5 41" stroke="${color}" stroke-width="6" fill="none"/>`;
        case 'pentangle':
            {
                const points = Array.from({
                    length: 5
                }, (_, i)=>{
                    const angle = -Math.PI / 2 + i * 2 * Math.PI / 5;
                    return [
                        20 + Math.cos(angle) * 13.5,
                        23 + Math.sin(angle) * 13.5
                    ];
                });
                const order = [
                    0,
                    2,
                    4,
                    1,
                    3
                ];
                return `<path d="M${order.map((i)=>`${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)}`).join(' L')} Z" stroke="${color}" stroke-width="2.4" fill="none" stroke-linejoin="miter"/><circle cx="20" cy="23" r="14.5" stroke="${color}" stroke-width="1.2" fill="none"/>`;
            }
        case 'bends':
            return [
                -14,
                0,
                14
            ].map((offset)=>`<line x1="${offset}" y1="0" x2="${40 + offset}" y2="48" stroke="${color}" stroke-width="5"/>`).join('');
        case 'chevron':
            return `<path d="M3 36 L20 14 L37 36" stroke="${color}" stroke-width="6.5" fill="none"/>`;
        case 'crowns':
            return [
                [
                    12,
                    16
                ],
                [
                    28,
                    16
                ],
                [
                    20,
                    33
                ]
            ].map(([x, y])=>`<path transform="translate(${x} ${y})" d="M-6 5 L-6 -3 L-3 0 L0 -6 L3 0 L6 -3 L6 5 Z" fill="${color}"/>`).join('');
        case 'bars':
            return [
                9,
                21,
                33
            ].map((y)=>`<rect x="2" y="${y}" width="36" height="6" fill="${color}"/>`).join('');
        case 'pale':
            return `<rect x="16" y="2" width="8" height="46" fill="${color}"/>`;
        case 'star':
            return `<polygon points="${star(20, 24, 13, 5.5, 6)}" fill="${color}"/>`;
        case 'bordure':
            return `<path d="${shape}" fill="none" stroke="${color}" stroke-width="9"/>`;
        case 'chief':
            return `<rect x="2" y="2" width="36" height="15" fill="${color}"/>`;
        case 'sword':
            return `<rect x="18.4" y="7" width="3.2" height="31" fill="${color}"/><rect x="11" y="17" width="18" height="3.4" fill="${color}"/><circle cx="20" cy="41" r="2.6" fill="${color}"/>`;
        default:
            return [
                [
                    12,
                    16
                ],
                [
                    28,
                    16
                ],
                [
                    20,
                    33
                ]
            ].map(([x, y])=>`<circle cx="${x}" cy="${y}" r="5.5" fill="${color}"/>`).join('');
    }
}
const SHIELD = 'M3 3 H37 V25 C37 36 27 43 20 46 C13 43 3 36 3 25 Z';
export function shieldSvg(arms, size = 28) {
    const clip = `shield-${arms.id}`;
    return `<svg class="shield" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48" width="${size}" height="${Math.round(size * 48 / 40)}" role="img" aria-label="Armoiries de ${arms.name}"><defs><clipPath id="${clip}"><path d="${SHIELD}"/></clipPath></defs><path d="${SHIELD}" fill="${arms.field}"/><g clip-path="url(#${clip})">${chargeMarkup(arms.charge, arms.metal, SHIELD)}</g><path d="${SHIELD}" fill="none" stroke="#3a2e1a" stroke-width="1.6"/></svg>`;
}
export function lettrine(text) {
    const chars = Array.from(text);
    let index = 0;
    while(index < chars.length && /[\s«“"‘'(]/u.test(chars[index]))index += 1;
    if (index >= chars.length || !/\p{L}/u.test(chars[index])) return {
        initial: '',
        rest: text
    };
    return {
        initial: chars[index],
        rest: chars.slice(0, index).join('') + chars.slice(index + 1).join('')
    };
}
