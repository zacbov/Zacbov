/* Toutes les valeurs de réglage du jeu, en un seul endroit (méthode §2).
   Unités : mètres et secondes. Le terrain est en X (longueur) / Z (largeur). */

export const FIELD = {
  W: 72, H: 46,          // longueur, largeur
  GW: 11, GH: 3.6, GD: 2.6,   // largeur / hauteur / profondeur du but
  BOXX: 12, BOXZ: 24,    // surface de réparation
  SIXX: 5, SIXZ: 12,     // surface de but
  PEN: 9,                // point de penalty depuis la ligne
  WALL: 1.6              // bandes (futsal) au-delà des lignes de touche
};

export const PLAYER = {
  R: 0.62,               // rayon de collision
  ACC: 52,               // accélération
  MAX: 9.0,              // vitesse de base
  SPRINT: 1.26,          // facteur de sprint
  TIRED: 0.86,           // facteur quand l'endurance est vide
  FRIC: 8.5,
  VMAX: 17,              // plafond absolu (anti-accumulation d'impulsions)
  CTRL: 1.35,            // rayon de contrôle du ballon
  DRIB: 0.92,            // distance du ballon devant le porteur
  TOUCH_SPRINT: 1.35,    // contrôle plus lâche en sprint
  STAM: 3.2,             // secondes de sprint
  STAM_REGEN: 5.8,
  TURN: 14,              // vitesse de rotation (rad/s équivalent)
  TURN_AIM: 9,
  CHARGE: 0.95,          // secondes pour une jauge pleine
  TACKLE_T: 0.34,        // durée de la glissade
  TACKLE_SPD: 15,
  TACKLE_CD: 1.25,
  TACKLE_REACH: 1.7,
  RECOVER: 0.4,          // temps au sol après un tacle manqué
  STUN: 0.85             // temps au sol du joueur taclé
};

export const BALL = {
  R: 0.36,
  G: -22,
  DRAG: 0.02,
  BOUNCE: 0.55,
  ROLL: 0.988,
  WALL: 0.72,            // restitution sur les bandes
  MAGNUS: 6.0,           // effet latéral
  SPIN_DECAY: 0.965,
  SHOT_BASE: 14, SHOT_GAIN: 25,   // vitesse = BASE + GAIN × puissance
  LOFT_BASE: 1.0, LOFT_GAIN: 12,
  VOLLEY: 1.18           // bonus de frappe de volée
};

export const AI = {
  easy:   { spd: 0.86, react: 0.42, err: 3.0, shoot: 0.55, press: 0.75 },
  normal: { spd: 0.95, react: 0.26, err: 1.7, shoot: 0.75, press: 1.0 },
  hard:   { spd: 1.02, react: 0.13, err: 0.9, shoot: 0.92, press: 1.25 }
};

export const RULES = {
  FOUL_CD: 6,            // temporisation entre deux fautes
  BEHIND: 0.55,          // produit scalaire au-delà duquel le tacle est « par derrière »
  AWAY_BALL: 6.5,        // tacle à plus de X m du ballon = faute
  SET_T: 2.0, PEN_T: 2.4,
  GOAL_T: 2.0,           // célébration avant le ralenti
  KICKOFF_T: 2.2, KICKOFF_FIRST: 3.2,
  WALL_DIST: 7.5, MATE_DIST: 3.5,
  GK_HOLD: 1.1,
  REPLAY_RATE: 0.4, REPLAY_LEN: 80   // images à 30 Hz
};

/* Postes : x et z normalisés par rapport au terrain, côté « défend en −X ». */
export const FORMATIONS = [
  [[-0.10, 0]],
  [[-0.28, -0.20], [-0.06, 0.20]],
  [[-0.32, 0], [-0.08, -0.26], [-0.08, 0.26]],
  [[-0.34, -0.20], [-0.34, 0.20], [-0.08, -0.24], [-0.08, 0.24]],
  [[-0.36, 0], [-0.28, -0.28], [-0.28, 0.28], [-0.06, -0.20], [-0.06, 0.20]]
];

export const KITS = [
  { a: '#2f6bff', b: '#e0353f', na: 'BLEUS', nb: 'ROUGES' },
  { a: '#12b886', b: '#f76707', na: 'VERTS', nb: 'ORANGE' },
  { a: '#e9e9ea', b: '#13161c', na: 'BLANCS', nb: 'NOIRS' },
  { a: '#f2c94c', b: '#7048e8', na: 'JAUNES', nb: 'VIOLETS' },
  { a: '#0ea5e9', b: '#f43f5e', na: 'CIEL', nb: 'GRENAT' }
];

export const SKINS = ['#f7ddc2', '#e0b48a', '#c98d5f', '#9c6238', '#6b422a', '#4a2c1a'];
export const HAIRS = ['#15100e', '#4a2c17', '#8a5a2b', '#c9a227', '#d94f2b', '#e8e8e8'];

export const DEFAULT_SETTINGS = {
  fmt: 3, dur: 240, diff: 'normal', gk: true, fouls: true,
  mode: 'coop', kit: 0, halves: true
};
