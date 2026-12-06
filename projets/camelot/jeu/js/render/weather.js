export const initialWeather = ()=>({
        kind: 'clair',
        next: 'clair',
        intensity: 0,
        timer: 80
    });
export function weatherOdds(season) {
    return [
        {
            clair: 0.6,
            pluie: 0.4,
            neige: 0
        },
        {
            clair: 0.8,
            pluie: 0.2,
            neige: 0
        },
        {
            clair: 0.55,
            pluie: 0.45,
            neige: 0
        },
        {
            clair: 0.45,
            pluie: 0.05,
            neige: 0.5
        }
    ][Math.max(0, Math.min(3, Math.floor(season)))];
}
const duration = (kind, random)=>kind === 'clair' ? 100 + random() * 160 : kind === 'pluie' ? 50 + random() * 70 : 70 + random() * 90;
export function stepWeather(state, dt, season, random, forced = null) {
    let { kind, next, intensity, timer } = state;
    if (forced) next = forced;
    else if (kind === next) {
        timer -= dt;
        if (timer <= 0) {
            const odds = weatherOdds(season), roll = random();
            next = roll < odds.clair ? 'clair' : roll < odds.clair + odds.pluie ? 'pluie' : 'neige';
            if (next === kind) timer = duration(kind, random);
        }
    }
    const rate = dt / 6;
    if (kind !== next) {
        intensity = Math.max(0, intensity - rate);
        if (intensity === 0) {
            kind = next;
            timer = duration(kind, random);
        }
    } else {
        intensity = kind === 'clair' ? 0 : Math.min(1, intensity + rate);
    }
    return {
        kind,
        next,
        intensity,
        timer
    };
}
