export const windStrength = (time)=>0.9 + 0.35 * Math.sin(time * 0.13) + 0.15 * Math.sin(time * 0.41 + 1.7);
export const advanceSpin = (angle, dt, speed, wind)=>(angle + dt * speed * wind) % (Math.PI * 2);
export const swayAngle = (spec, time, phase, wind)=>Math.sin(time * spec.speed + phase) * spec.amplitude * wind;
export function treeSway(time, x, z, wind) {
    const phase = x * 0.7 + z * 0.9;
    return {
        z: (Math.sin(time * 1.3 + phase) + 0.5 * Math.sin(time * 2.7 + phase * 1.7)) * 0.022 * wind,
        x: Math.cos(time * 1.1 + phase * 1.3) * 0.014 * wind
    };
}
export function birdPose(index, time) {
    const direction = index % 2 ? 1 : -1;
    const radius = 9 + index % 4 * 2.2 + 1.2 * Math.sin(time * 0.3 + index);
    const angle = time * (0.07 + 0.012 * (index % 3)) * direction + index * 1.1;
    return {
        x: Math.cos(angle) * radius,
        y: 5.5 + index % 3 * 1.2 + 0.5 * Math.sin(time * 0.7 + index * 2),
        z: Math.sin(angle) * radius,
        heading: Math.atan2(-Math.sin(angle) * direction, Math.cos(angle) * direction),
        flap: Math.sin(time * (8 + index % 3) + index) * 0.7
    };
}
export function fireflyPose(index, time, anchor) {
    const phase = index * 1.7;
    return {
        x: anchor[0] + 0.7 * Math.sin(time * 0.4 + phase) + 0.3 * Math.sin(time * 1.1 + phase * 2),
        y: 0.25 + 0.2 * Math.sin(time * 0.8 + phase),
        z: anchor[1] + 0.7 * Math.cos(time * 0.35 + phase * 1.3) + 0.3 * Math.cos(time * 0.9 + phase),
        glow: 0.5 + 0.5 * Math.sin(time * 2.2 + phase * 3)
    };
}
