/** Animations d'ambiance : logique pure (sans Three.js), testable. Les angles sont en radians. */
export type Axis = 'x' | 'y' | 'z'
/** Ce qu'un objet de modèle déclare dans `userData.anim` (sérialisable, donc conservé par `clone`). */
export type AnimSpec =
  | { kind: 'spin'; axis: Axis; speed: number }
  | { kind: 'sway'; axis: Axis; amplitude: number; speed: number }

/** Force du vent (autour de 0,9) : varie lentement, avec des rafales. */
export const windStrength = (time: number): number => 0.9 + 0.35 * Math.sin(time * 0.13) + 0.15 * Math.sin(time * 0.41 + 1.7)

/** Rotation continue : la vitesse suit le vent sans saut d'angle (on intègre, on ne multiplie pas le temps). */
export const advanceSpin = (angle: number, dt: number, speed: number, wind: number): number => (angle + dt * speed * wind) % (Math.PI * 2)

/** Balancement (fanion, enseigne) : amplitude proportionnelle au vent. */
export const swayAngle = (spec: { amplitude: number; speed: number }, time: number, phase: number, wind: number): number =>
  Math.sin(time * spec.speed + phase) * spec.amplitude * wind

/** Inclinaison d'un arbre autour de son pied : deux fréquences, déphasées selon la position. */
export function treeSway(time: number, x: number, z: number, wind: number): { x: number; z: number } {
  const phase = x * 0.7 + z * 0.9
  return {
    z: (Math.sin(time * 1.3 + phase) + 0.5 * Math.sin(time * 2.7 + phase * 1.7)) * 0.022 * wind,
    x: Math.cos(time * 1.1 + phase * 1.3) * 0.014 * wind,
  }
}

/** Oiseau `index` : orbite lente autour de la cité, à hauteur variable ; `heading` est l'angle de cap (avant = +z). */
export function birdPose(index: number, time: number): { x: number; y: number; z: number; heading: number; flap: number } {
  const direction = index % 2 ? 1 : -1
  const radius = 9 + (index % 4) * 2.2 + 1.2 * Math.sin(time * 0.3 + index)
  const angle = time * (0.07 + 0.012 * (index % 3)) * direction + index * 1.1
  return {
    x: Math.cos(angle) * radius,
    y: 5.5 + (index % 3) * 1.2 + 0.5 * Math.sin(time * 0.7 + index * 2),
    z: Math.sin(angle) * radius,
    heading: Math.atan2(-Math.sin(angle) * direction, Math.cos(angle) * direction),
    flap: Math.sin(time * (8 + (index % 3)) + index) * 0.7,
  }
}

/** Luciole `index` : flâne dans un rayon d'environ un mètre autour de son point d'ancrage et clignote. */
export function fireflyPose(index: number, time: number, anchor: readonly [number, number]): { x: number; y: number; z: number; glow: number } {
  const phase = index * 1.7
  return {
    x: anchor[0] + 0.7 * Math.sin(time * 0.4 + phase) + 0.3 * Math.sin(time * 1.1 + phase * 2),
    y: 0.25 + 0.2 * Math.sin(time * 0.8 + phase),
    z: anchor[1] + 0.7 * Math.cos(time * 0.35 + phase * 1.3) + 0.3 * Math.cos(time * 0.9 + phase),
    glow: 0.5 + 0.5 * Math.sin(time * 2.2 + phase * 3),
  }
}
