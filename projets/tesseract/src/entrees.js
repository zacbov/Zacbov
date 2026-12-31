// ENTRÉES — clavier (touches physiques), souris, manette. Le jeu ne lit que ENT, jamais les événements.
const ENT = { x: 0, y: 0, tir: false, dx: 0, dy: 0 },
  _k = {},
  _presse = {};
const TOUCHES = {
  haut: ["KeyW", "ArrowUp"],
  bas: ["KeyS", "ArrowDown"],
  gauche: ["KeyA", "ArrowLeft"],
  droite: ["KeyD", "ArrowRight"],
}; // KeyW = Z sur un clavier français
let _clic = false;
const tenue = (a) => TOUCHES[a].some((c) => _k[c]);
const pressee = (c, duree = 0.12) => {
  const t = _presse[c];
  if (t === undefined || performance.now() - t > duree * 1000) return false;
  delete _presse[c];
  return true;
}; // mémorise un appui trop précoce
addEventListener("keydown", (e) => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
  if (!e.repeat) _presse[e.code] = performance.now();
  _k[e.code] = true;
});
addEventListener("keyup", (e) => {
  _k[e.code] = false;
});
addEventListener("mousedown", (e) => {
  if (e.button === 0) _clic = true;
});
addEventListener("mouseup", (e) => {
  if (e.button === 0) _clic = false;
});
addEventListener("mousemove", (e) => {
  if (document.pointerLockElement) {
    ENT.dx += e.movementX;
    ENT.dy += e.movementY;
  }
});
const relacher = () => {
  for (const c in _k) _k[c] = false;
  _clic = false;
  ENT.dx = ENT.dy = 0;
};
addEventListener("blur", relacher); // sinon une touche reste enfoncée
function capturer() {
  try {
    const p = $("c").requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}
function lireEntrees() {
  let x = (tenue("droite") ? 1 : 0) - (tenue("gauche") ? 1 : 0),
    y = (tenue("haut") ? 1 : 0) - (tenue("bas") ? 1 : 0),
    t = _clic;
  const g = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const m of g) {
    if (!m) continue;
    const z = (v) => (Math.abs(v) < 0.15 ? 0 : v);
    x += z(m.axes[0] || 0);
    y -= z(m.axes[1] || 0);
    ENT.dx += z(m.axes[2] || 0) * 14;
    ENT.dy += z(m.axes[3] || 0) * 9;
    if (m.buttons[7] && m.buttons[7].pressed) t = true;
    break;
  }
  const l = Math.hypot(x, y);
  if (l > 1) {
    x /= l;
    y /= l;
  }
  ENT.x = x;
  ENT.y = y;
  ENT.tir = t;
}
