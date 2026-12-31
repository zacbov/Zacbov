/* Gestes des joueurs. La simulation décide QUEL geste et quand ; le rendu
   (render/poses.js) décide à quoi il ressemble. Le geste fait partie de l'état,
   donc le ralenti le rejoue à l'identique. */

export const ACT = {
  NONE: 0, KICK: 1, PASS: 2, VOLLEY: 3, HEADER: 4, CONTROL: 5, CHEST: 6,
  SLIDE: 7, FALL: 8, CALL: 9, GK_CATCH: 10, GK_PARRY: 11, GK_DIVE: 12,
  GK_THROW: 13, JOY_ARMS: 14, JOY_FIST: 15, JOY_JUMP: 16, SAD: 17, POKE: 18,
  // gestes techniques (voir skills.js)
  STEPOVER: 19, CROQUETA: 20, DRAGBACK: 21, FAKE: 22, RAINBOW: 23, ELASTICO: 24, ROULETTE: 25,
  STUMBLE: 26
};

/* Durée de chaque geste, en secondes (même ordre que ACT). */
export const ACT_DUR = [0, 0.46, 0.34, 0.52, 0.5, 0.26, 0.42, 0.78, 0.95, 0.8, 0.5, 0.45, 1.05, 0.5, 1.9, 1.6, 1.8, 2.4, 0.3,
  0.52, 0.44, 0.56, 0.52, 0.62, 0.56, 0.84, 0.75];

export function setAct(p, act, side) {
  p.act = act;
  p.actT = 0;
  p.actSide = side == null ? (p.footSide || 1) : side;
}

export function tickAct(p, dt) {
  if (!p.act) return;
  p.actT += dt;
  if (p.actT >= ACT_DUR[p.act]) { p.act = 0; p.actT = 0; }
}
