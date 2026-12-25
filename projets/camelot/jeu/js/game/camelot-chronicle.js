import { KNIGHTS, REALMS, RELATION_ALLY, RELATION_FOE, RELICS, population, seated } from './camelot-rules.js';
import { CHAPTERS, CYCLE_SECONDS } from './camelot-story.js';
import { playTimeText } from './camelot-saves.js';
export function reignSummary(city, story) {
    const feasts = story.seen.filter((id)=>id.startsWith('fete-')).length;
    const episodes = story.seen.filter((id)=>!id.startsWith('fete-') && id !== 'tournoi').length;
    const seatedCount = KNIGHTS.filter((knight)=>seated(city, knight.id)).length;
    const relics = (city.relics ?? []).map((id)=>RELICS[id]?.name).filter(Boolean);
    const relations = Object.keys(REALMS).map((id)=>({
            name: REALMS[id].name,
            value: city.relations?.[id] ?? 0
        }));
    const allies = relations.filter((item)=>item.value >= RELATION_ALLY).map((item)=>item.name), foes = relations.filter((item)=>item.value <= RELATION_FOE).map((item)=>item.name);
    const lines = [
        {
            label: 'Durée du règne',
            value: playTimeText(Math.floor((city.tick ?? 0) * CYCLE_SECONDS / 60))
        },
        {
            label: 'Chapitre atteint',
            value: `${story.era} · ${CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, story.era - 1))].title}`
        },
        {
            label: 'Habitants',
            value: String(population(city))
        },
        {
            label: 'Crises traversées',
            value: String(city.crises)
        },
        {
            label: 'Épisodes vécus',
            value: String(episodes)
        },
        {
            label: 'Fêtes célébrées',
            value: String(feasts)
        },
        {
            label: 'Chevaliers à la Table',
            value: `${seatedCount} / ${KNIGHTS.length}`
        },
        {
            label: 'Reliques',
            value: relics.length ? relics.join(', ') : 'aucune'
        },
        {
            label: 'Alliés',
            value: allies.length ? allies.join(', ') : 'aucun'
        },
        {
            label: 'Ennemis',
            value: foes.length ? foes.join(', ') : 'aucun'
        },
        {
            label: 'Honneur · piété · concorde',
            value: `${story.gauges.honneur} · ${story.gauges.piete} · ${story.gauges.concorde}`
        }
    ];
    return lines;
}
export function defeatAdvice(reason, city) {
    const advice = [];
    if (reason === 'walls') {
        advice.push('Élevez les remparts (menu Royaume, Défense) avant que la force des assauts ne dépasse votre défense.');
        advice.push('Logez une garnison dans une tour ou un donjon et choisissez la posture « tenir ».');
        if (!city.buildings.some((building)=>building.kind === 'ramparts')) advice.push('Bâtissez des tours des remparts : chacune ajoute de la défense et annonce les crises plus tôt.');
    } else {
        if (city.report?.starving) advice.push('La famine a frappé : ajoutez des fermes et stockez des vivres avant l’hiver, quand elles rendent le quart.');
        if (city.report?.cold) advice.push('Le froid a frappé : gardez du bois pour l’hiver, chaque chaumière en brûle un par cycle.');
        if (city.report?.unpaid) advice.push('La caisse était vide : un marché et des chaumières rapportent des deniers ; évitez trop de bâtiments à entretien.');
        advice.push('Surveillez l’espoir et la colère en haut de l’écran : les sorts de Merlin, les fêtes et la loi du Codex les redressent.');
    }
    return advice.slice(0, 3);
}
