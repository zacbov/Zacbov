import { population, TICKS_PER_SEASON } from './camelot-rules.js';
export const YEAR_TICKS = TICKS_PER_SEASON * 4;
export const FIRST_FEAST_TICK = 24;
export const FEASTS = [
    {
        id: 'paques',
        name: 'Pâques',
        season: 0,
        offset: 5
    },
    {
        id: 'pentecote',
        name: 'Pentecôte',
        season: 1,
        offset: 2
    },
    {
        id: 'toussaint',
        name: 'Toussaint',
        season: 2,
        offset: 8
    },
    {
        id: 'noel',
        name: 'Noël',
        season: 3,
        offset: 2
    }
];
export const feastTick = (feast, year)=>year * YEAR_TICKS + feast.season * TICKS_PER_SEASON + feast.offset;
export function feastDue(tick, lastFeast) {
    const year = Math.floor(tick / YEAR_TICKS);
    const candidates = [];
    for (const y of [
        year - 1,
        year
    ])for (const feast of FEASTS)if (y >= 0) candidates.push({
        feast,
        year: y,
        tick: feastTick(feast, y)
    });
    return candidates.filter((item)=>item.tick > lastFeast && item.tick <= tick && item.tick >= tick - TICKS_PER_SEASON && item.tick >= FIRST_FEAST_TICK).sort((a, b)=>a.tick - b.tick)[0] ?? null;
}
export function feastEvent(due, city, era) {
    const portion = Math.max(6, Math.ceil(population(city) / 4) * 2);
    const base = {
        id: `fete-${due.feast.id}-${due.year}`,
        volume: 'La vie de Camelot',
        era
    };
    switch(due.feast.id){
        case 'paques':
            return {
                ...base,
                title: 'Pâques à Camelot',
                text: 'Les cloches annoncent la Résurrection. La ville entière se presse à la chapelle, et chacun attend du château un signe, une aumône, une procession.',
                choices: [
                    {
                        label: `Procession et aumône (−${portion} deniers)`,
                        result: 'La procession serpente de la chapelle aux remparts. Les pauvres reçoivent du pain et de l’argent, les riches un sermon.',
                        effects: {
                            gold: -portion,
                            piete: 6,
                            hope: 3,
                            discontent: -2
                        }
                    },
                    {
                        label: 'Une messe simple, sans faste',
                        result: 'On prie en silence. C’est suffisant pour ceux qui n’attendaient rien de plus.',
                        effects: {
                            piete: 3,
                            hope: 1
                        }
                    }
                ]
            };
        case 'pentecote':
            return {
                ...base,
                title: 'La Pentecôte du roi',
                text: 'Par ancienne coutume, Arthur ne s’assoit pas à table, à la Pentecôte, avant qu’une aventure ne se présente à sa cour. Les écuyers regardent la porte, le ventre vide.',
                choices: [
                    {
                        label: 'Attendre l’aventure à jeun',
                        result: 'Toute la salle patiente. À la tombée du jour, un messager arrive, essoufflé : le festin peut commencer.',
                        effects: {
                            honneur: 5,
                            hope: 2,
                            discontent: 1
                        }
                    },
                    {
                        label: `Servir le repas sans attendre (−${portion} vivres)`,
                        result: 'On rompt la coutume. Les ventres se réjouissent, les vieux grognent.',
                        effects: {
                            food: -portion,
                            concorde: 4,
                            honneur: -2,
                            hope: 2
                        }
                    }
                ]
            };
        case 'toussaint':
            return {
                ...base,
                title: 'La Toussaint',
                text: 'Les cloches sonnent pour les morts : ceux de la guerre, ceux de la fièvre, ceux dont personne ne se souvient. Le soir, des lumières s’allument aux fenêtres.',
                choices: [
                    {
                        label: 'Veiller les morts et nommer les tombés',
                        result: 'On énumère, un à un, les noms. Quand la liste s’achève, plusieurs pleurent.',
                        effects: {
                            piete: 4,
                            honneur: 2
                        }
                    },
                    {
                        label: `Distribuer des vivres aux pauvres (−${portion} vivres)`,
                        result: 'Les pauvres emportent du pain pour la nuit. On dira que le roi se souvient des vivants.',
                        effects: {
                            food: -portion,
                            discontent: -4,
                            hope: 3,
                            concorde: 2
                        }
                    }
                ]
            };
        default:
            return {
                ...base,
                title: 'La nuit de Noël',
                text: 'Il neige sur Camelot. Les gens se serrent dans la salle, et l’on attend la messe de minuit en regardant le feu.',
                choices: [
                    {
                        label: `Un grand festin (−${portion} vivres)`,
                        result: 'On chante, on mange, on danse jusqu’à l’aube. Le froid reste dehors.',
                        effects: {
                            food: -portion,
                            hope: 5,
                            concorde: 4,
                            discontent: -3,
                            piete: 2
                        }
                    },
                    {
                        label: 'Une veillée sobre à la chapelle',
                        result: 'Les cierges tremblent dans le vent. La nuit passe dans le recueillement.',
                        effects: {
                            piete: 4,
                            hope: 2
                        }
                    }
                ]
            };
    }
}
