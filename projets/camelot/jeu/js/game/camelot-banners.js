export const TOWER_KNIGHTS = [
    'gauvain',
    'lancelot',
    'galaad',
    'tristan',
    'perceval',
    'bohort'
];
export const BANNER_HEIGHT = 1.32;
export function bannerSpots(reach, offset = 0.58) {
    const spots = TOWER_KNIGHTS.map((armsId, i)=>{
        const phi = i * 60 * Math.PI / 180;
        return {
            armsId,
            x: Math.cos(phi) * (reach + offset),
            z: Math.sin(phi) * (reach + offset),
            yaw: phi,
            y: BANNER_HEIGHT
        };
    });
    spots.push({
        armsId: 'arthur',
        x: 0,
        z: reach + offset + 0.15,
        yaw: Math.PI / 2,
        y: 1.12
    });
    return spots;
}
