import { population, restoreCityState } from './camelot-rules.js';
import { CHAPTERS, CYCLE_SECONDS, restoreStory } from './camelot-story.js';
export const SAVE_FORMAT = 'camelot-save';
export const SAVE_VERSION = 1;
export const SLOT_IDS = [
    'slot1',
    'slot2',
    'slot3'
];
export const AUTO_IDS = [
    'auto',
    'auto-prev'
];
export const ALL_SLOTS = [
    ...AUTO_IDS,
    ...SLOT_IDS
];
export const isSlotId = (value)=>ALL_SLOTS.includes(value);
export const slotKey = (id)=>`camelot.save.${id}.v${SAVE_VERSION}`;
export function summarize(city, story) {
    const tick = Math.max(0, Math.floor(city.tick ?? 0));
    return {
        era: story.era,
        chapter: CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, story.era - 1))].title,
        population: population(city),
        tick,
        playMinutes: Math.floor(tick * CYCLE_SECONDS / 60),
        lost: !!city.lost
    };
}
export function makeEnvelope(city, story, label, now = new Date()) {
    return {
        format: SAVE_FORMAT,
        version: SAVE_VERSION,
        savedAt: now.toISOString(),
        label: label.slice(0, 60),
        summary: summarize(city, story),
        city: JSON.parse(JSON.stringify(city)),
        story: JSON.parse(JSON.stringify(story))
    };
}
export function parseEnvelope(raw) {
    if (!raw) return {
        ok: false,
        reason: 'Sauvegarde vide.'
    };
    if (raw.length > 5_000_000) return {
        ok: false,
        reason: 'Fichier trop volumineux pour une sauvegarde de Camelot.'
    };
    let data;
    try {
        data = JSON.parse(raw);
    } catch  {
        return {
            ok: false,
            reason: 'Ce fichier n’est pas une sauvegarde lisible.'
        };
    }
    if (!data || typeof data !== 'object') return {
        ok: false,
        reason: 'Ce fichier n’est pas une sauvegarde de Camelot.'
    };
    const record = data;
    if (record.format !== SAVE_FORMAT) return {
        ok: false,
        reason: 'Ce fichier n’est pas une sauvegarde de Camelot.'
    };
    if (typeof record.version !== 'number' || record.version > SAVE_VERSION) return {
        ok: false,
        reason: 'Cette sauvegarde vient d’une version plus récente du jeu.'
    };
    if (!record.city || typeof record.city !== 'object' || !record.story || typeof record.story !== 'object') return {
        ok: false,
        reason: 'Sauvegarde incomplète.'
    };
    const city = restoreCityState(JSON.stringify(record.city)), story = restoreStory(JSON.stringify(record.story));
    const savedAt = typeof record.savedAt === 'string' && !Number.isNaN(Date.parse(record.savedAt)) ? record.savedAt : new Date(0).toISOString();
    const label = typeof record.label === 'string' ? record.label.slice(0, 60) : '';
    return {
        ok: true,
        envelope: {
            format: SAVE_FORMAT,
            version: SAVE_VERSION,
            savedAt,
            label,
            summary: summarize(city, story),
            city,
            story
        }
    };
}
export function writeSlot(store, id, envelope) {
    try {
        store.setItem(slotKey(id), JSON.stringify(envelope));
        return {
            ok: true
        };
    } catch  {
        return {
            ok: false,
            reason: 'Le stockage du navigateur est plein ou indisponible.'
        };
    }
}
export function readSlot(store, id) {
    try {
        return parseEnvelope(store.getItem(slotKey(id)));
    } catch  {
        return {
            ok: false,
            reason: 'Stockage indisponible.'
        };
    }
}
export function deleteSlot(store, id) {
    try {
        store.removeItem(slotKey(id));
    } catch  {}
}
export function listSlots(store) {
    return ALL_SLOTS.map((id)=>{
        const read = readSlot(store, id);
        return read.ok ? {
            id,
            empty: false,
            label: read.envelope.label,
            savedAt: read.envelope.savedAt,
            summary: read.envelope.summary
        } : {
            id,
            empty: true
        };
    });
}
export function autosave(store, city, story, now = new Date()) {
    if (city.lost) return {
        ok: false,
        reason: 'partie perdue'
    };
    const previous = readSlot(store, 'auto');
    if (previous.ok) writeSlot(store, 'auto-prev', previous.envelope);
    return writeSlot(store, 'auto', makeEnvelope(city, story, 'Autosauvegarde', now));
}
export const slotName = (id)=>id === 'auto' ? 'Autosauvegarde' : id === 'auto-prev' ? 'Autosauvegarde précédente' : `Emplacement ${id.slice(4)}`;
export const playTimeText = (minutes)=>minutes >= 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`;
export function exportFileName(envelope) {
    const slug = envelope.summary.chapter.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `camelot-chapitre-${envelope.summary.era}-${slug}-${envelope.savedAt.slice(0, 10)}.json`;
}
