/* Paramètres d'URL et réglages persistants.
   Chaque effet coûteux a son interrupteur : c'est le seul moyen de mesurer
   ce qu'il apporte et ce qu'il coûte (méthode §9). */

const Q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');

function flag(name, def) {
  if (!Q.has(name)) return def;
  const v = Q.get(name);
  return !(v === '0' || v === 'false' || v === 'non');
}
function num(name, def) {
  if (!Q.has(name)) return def;
  const v = parseFloat(Q.get(name));
  return isFinite(v) ? v : def;
}
function str(name, def) { return Q.has(name) ? Q.get(name) : def; }

export const PARAMS = {
  // rendu
  quality: str('q', null),              // low | medium | high | ultra
  dynres: flag('dynres', true),         // résolution dynamique
  ao: flag('ao', true),
  bloom: flag('bloom', true),
  sky: flag('sky', true),
  shadows: flag('shadows', true),
  pcss: flag('pcss', true),
  grain: flag('grain', true),
  fxaa: flag('fxaa', true),
  autoexp: flag('autoexp', true),
  crowd: flag('crowd', true),
  post: flag('post', true),             // ?post=0 : rendu direct, sans chaîne HDR
  // debug
  stats: flag('stats', false),          // compteur détaillé visible
  fixedCam: flag('fixedcam', false),
  seed: num('seed', 0),
  room: str('room', null),
  autostart: flag('autostart', false),  // démarre un match seul (captures)
  showcase: flag('showcase', false),    // scène vitrine : matières et ombres de près
  shot: flag('shot', false)             // mode capture : pas de dynres, dt fixe
};

const LS_KEY = 'pf_settings_v2';
const DEFAULTS = { quality: null, volume: 0.9, grade: 'broadcast', voice: 'voice' };

export function loadSettings() {
  const out = Object.assign({}, DEFAULTS);
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    if (['low', 'medium', 'high', 'ultra'].includes(raw.quality)) out.quality = raw.quality;
    if (typeof raw.volume === 'number' && raw.volume >= 0 && raw.volume <= 1) out.volume = raw.volume;
    if (['voice', 'text', 'off'].includes(raw.voice)) out.voice = raw.voice;
    if (typeof raw.grade === 'string') out.grade = raw.grade;
  } catch (e) { /* réglages illisibles : on garde les valeurs par défaut */ }
  return out;
}
export function saveSettings(s) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch (e) {}
}
