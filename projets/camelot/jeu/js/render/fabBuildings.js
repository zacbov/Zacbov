import * as THREE from 'three';
import { customPart } from './animatedParts.js';
import { UNITS_PER_METER, fabObject } from './fabrique.js';
const PLANS = {
    cottage: (seed)=>[
            [
                'maison',
                {
                    graine: seed,
                    largeur: 5.4,
                    profondeur: 4.4,
                    etage: false
                },
                0,
                0
            ]
        ],
    tavern: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 3,
                    largeur: 5.8,
                    profondeur: 4.8,
                    etage: true
                },
                0,
                0
            ],
            [
                'tonneau',
                {
                    graine: seed
                },
                3.6,
                1.2
            ],
            [
                'tonneau',
                {
                    graine: seed + 1
                },
                3.9,
                0.3
            ],
            [
                '@enseigne',
                {},
                2.9,
                0.2
            ]
        ],
    warehouse: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 5,
                    largeur: 5.6,
                    profondeur: 4.2,
                    matiere: 'brique',
                    etage: false
                },
                0,
                0
            ],
            [
                'caisse_bois',
                {
                    graine: seed
                },
                3.6,
                0.9
            ],
            [
                'tonneau',
                {
                    graine: seed + 2
                },
                3.6,
                -0.9
            ]
        ],
    fishery: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 9,
                    largeur: 4.2,
                    profondeur: 3.4,
                    etage: false
                },
                0,
                0
            ],
            [
                'tonneau',
                {
                    graine: seed
                },
                2.8,
                0.6
            ],
            [
                'caisse_bois',
                {
                    graine: seed + 1
                },
                -2.8,
                0.4
            ]
        ],
    bakery: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 11,
                    largeur: 4.6,
                    profondeur: 3.8,
                    etage: false
                },
                0,
                0
            ],
            [
                'caisse_bois',
                {
                    graine: seed
                },
                3,
                0.8
            ],
            [
                '@moulin',
                {
                    echelle: 0.7
                },
                -3.6,
                -0.5
            ]
        ],
    carpentry: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 13,
                    largeur: 5,
                    profondeur: 4,
                    etage: false
                },
                0,
                0
            ],
            [
                'etabli',
                {
                    graine: seed
                },
                3.4,
                0.4
            ],
            [
                'caisse_bois',
                {
                    graine: seed + 1
                },
                -3.2,
                0.6
            ]
        ],
    lodge: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 15,
                    largeur: 4.2,
                    profondeur: 3.6,
                    etage: false
                },
                0,
                0
            ],
            [
                'tonneau',
                {
                    graine: seed
                },
                2.9,
                0.5
            ]
        ],
    farm: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 17,
                    largeur: 5.2,
                    profondeur: 3.6,
                    etage: false,
                    matiere: 'pierre'
                },
                0,
                0
            ],
            [
                'tonneau',
                {
                    graine: seed
                },
                2.9,
                0.7
            ],
            [
                'caisse_bois',
                {
                    graine: seed + 1
                },
                1.2,
                2.5
            ],
            [
                '@moulin',
                {},
                -4.2,
                -0.4
            ]
        ],
    pasture: (seed)=>[
            [
                'mur_pierre',
                {
                    graine: seed,
                    largeur: 5.2,
                    hauteur: 1,
                    epaisseur: 0.5,
                    creneaux: false
                },
                0,
                -2.4
            ],
            [
                'mur_pierre',
                {
                    graine: seed + 1,
                    largeur: 5.2,
                    hauteur: 1,
                    epaisseur: 0.5,
                    creneaux: false
                },
                0,
                2.4
            ],
            [
                'mur_pierre',
                {
                    graine: seed + 2,
                    largeur: 4.4,
                    hauteur: 1,
                    epaisseur: 0.5,
                    creneaux: false
                },
                -2.6,
                0,
                Math.PI / 2
            ],
            [
                'mur_pierre',
                {
                    graine: seed + 3,
                    largeur: 4.4,
                    hauteur: 1,
                    epaisseur: 0.5,
                    creneaux: false
                },
                2.6,
                0,
                Math.PI / 2
            ],
            [
                'tonneau',
                {
                    graine: seed
                },
                0,
                0
            ]
        ],
    hall: (seed)=>[
            [
                'maison',
                {
                    graine: seed + 7,
                    largeur: 9,
                    profondeur: 6.5,
                    etage: true
                },
                0,
                0
            ]
        ],
    ramparts: (seed)=>[
            [
                'tour_ronde',
                {
                    graine: seed,
                    rayon: 2.2,
                    hauteur: 9
                },
                0,
                0
            ],
            [
                '@fanion',
                {
                    couleur: '#b0332a'
                },
                0,
                0
            ]
        ],
    keep: (seed)=>[
            [
                'tour_ronde',
                {
                    graine: seed,
                    rayon: 4,
                    hauteur: 15
                },
                0,
                0
            ],
            [
                '@fanion',
                {
                    couleur: '#c9a227'
                },
                0,
                0
            ],
            [
                'tour_ronde',
                {
                    graine: seed + 1,
                    rayon: 1.5,
                    hauteur: 7
                },
                5.2,
                5.2
            ],
            [
                '@fanion',
                {
                    couleur: '#b0332a'
                },
                5.2,
                5.2
            ],
            [
                'tour_ronde',
                {
                    graine: seed + 2,
                    rayon: 1.5,
                    hauteur: 7
                },
                -5.2,
                5.2
            ],
            [
                '@fanion',
                {
                    couleur: '#b0332a'
                },
                -5.2,
                5.2
            ],
            [
                'tour_ronde',
                {
                    graine: seed + 3,
                    rayon: 1.5,
                    hauteur: 7
                },
                5.2,
                -5.2
            ],
            [
                'tour_ronde',
                {
                    graine: seed + 4,
                    rayon: 1.5,
                    hauteur: 7
                },
                -5.2,
                -5.2
            ]
        ],
    cathedral: (seed)=>[
            [
                'eglise',
                {
                    graine: seed
                },
                0,
                0
            ]
        ],
    market: (seed)=>[
            [
                'comptoir',
                {
                    graine: seed
                },
                -1.7,
                0
            ],
            [
                'comptoir',
                {
                    graine: seed + 1
                },
                1.7,
                0
            ],
            [
                'tonneau',
                {
                    graine: seed
                },
                0,
                2.3
            ],
            [
                'caisse_bois',
                {
                    graine: seed + 2
                },
                0,
                -2.3
            ]
        ]
};
export function fabBuilding(kind, seed) {
    const plan = PLANS[kind];
    if (!plan) return null;
    const group = new THREE.Group();
    let top = 0;
    for (const [index, [name, options, x, z, ry = 0]] of plan(seed).entries()){
        let object;
        if (name.startsWith('@')) {
            object = customPart(name, options, top);
            if (!object) continue;
        } else {
            object = fabObject(name, options);
            if (!object) {
                if (index === 0) return null;
                continue;
            }
            top = new THREE.Box3().setFromObject(object).max.y;
        }
        object.position.set(x, 0, z);
        object.rotation.y = ry;
        group.add(object);
    }
    group.scale.setScalar(UNITS_PER_METER);
    group.userData.natural = true;
    return group;
}
