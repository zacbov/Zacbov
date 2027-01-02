// Commandes du clavier : chaque action, son nom, sa touche par défaut (position physique, donc identique en AZERTY et QWERTY).
export const TOUCHES = {
  avant: ['Avancer', 'KeyW'], arriere: ['Reculer', 'KeyS'], gauche: ['Aller à gauche', 'KeyA'], droite: ['Aller à droite', 'KeyD'],
  cours: ['Courir, retenir son souffle à la lunette', 'ShiftLeft'], saut: ['Sauter, franchir un muret ou une fenêtre', 'Space'], acc: ['S’accroupir', 'KeyC'], couche: ['Se coucher', 'KeyZ'],
  pg: ['Se pencher à gauche', 'KeyQ'], pd: ['Se pencher à droite', 'KeyE'], rech: ['Recharger', 'KeyR'], act: ['Relever un blessé, servir une mitrailleuse', 'KeyF'], soin: ['Se panser', 'KeyB'],
  gren: ['Grenade (maintenir, puis relâcher)', 'KeyG'], fumi: ['Fumigène (maintenir, puis relâcher)', 'KeyT'], melee: ['Coup de crosse', 'KeyV'], a1: ['Arme principale', 'Digit1'], a2: ['Pistolet', 'Digit2'], arme: ['Changer d’arme (ou la molette)', 'KeyX']
};
const AUTRES = { ArrowUp: 'avant', ArrowDown: 'arriere', ArrowLeft: 'gauche', ArrowRight: 'droite', ShiftRight: 'cours', ControlLeft: 'acc' };   // doublures, tant que la touche n'est pas prise
const NOMS = { Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl', ControlRight: 'Ctrl droite', AltLeft: 'Alt', AltRight: 'Alt Gr', Enter: 'Entrée', Backspace: 'Retour', CapsLock: 'Verr. maj', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse1: 'Clic molette', Mouse3: 'Souris 4', Mouse4: 'Souris 5' };
const AZERTY = { KeyQ: 'A', KeyA: 'Q', KeyW: 'Z', KeyZ: 'W', Semicolon: 'M', KeyM: ',' }; let plan = null;
export const INTERDITES = new Set(['Escape', 'Tab', 'F5', 'F11', 'F12', 'MetaLeft', 'MetaRight']);
export async function lirePlan() { try { plan = await navigator.keyboard.getLayoutMap(); } catch (e) { } }
export function nom(code) { if (!code) return '—'; if (NOMS[code]) return NOMS[code]; const p = plan && plan.get(code); if (p && !/^Digit/.test(code)) return p.toUpperCase(); if (!plan && /^fr/i.test(navigator.language || '') && AZERTY[code]) return AZERTY[code]; return code.replace(/^(Key|Digit)/, '').replace('Numpad', 'Pavé '); }
export const defaut = () => Object.fromEntries(Object.entries(TOUCHES).map(([k, v]) => [k, v[1]]));
export const inverse = t => { const m = { ...AUTRES }; for (const a in t) if (t[a]) m[t[a]] = a; return m; };
