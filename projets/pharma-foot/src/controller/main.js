/* Manette téléphone. Page autonome : aucune dépendance à three.
   Envoie des entrées à 30 Hz, reçoit couleur d'équipe, vibrations et phases. */

const RELAY = 'wss://pharmafoot.zacharybov.workers.dev/ws';
const $ = (id) => document.getElementById(id);

let MYID = null;
try { MYID = localStorage.getItem('pf_pid'); } catch (e) {}
if (!MYID) {
  MYID = 'p' + Math.random().toString(36).slice(2, 10);
  try { localStorage.setItem('pf_pid', MYID); } catch (e) {}
}

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

const S = {
  room: '',
  name: store.get('pf_name', ''),
  num: parseInt(store.get('pf_num', '9')) || 9,
  custom: (() => {
    try { return JSON.parse(store.get('pf_custom', 'null')) || null; } catch (e) { return null; }
  })() || { skin: '#e0b48a', hair: '#2b1d16', accent: '#ffffff', shorts: '#ffffff', shoes: '#111111', pattern: 'plain' },
  photo: store.get('pf_photo', null),
  teamColor: '#2f6bff', team: 0, mode: 'coop', joined: false
};

function show(id) {
  for (const s of ['s1', 's2', 's3']) $(s).classList.toggle('on', s === id);
  $('pad').classList.remove('on');
}
function showPad() {
  for (const s of ['s1', 's2', 's3']) $(s).classList.remove('on');
  $('pad').classList.add('on');
}

/* ------------------------------------------------------------- réseau */
let ws = null, wsOpen = false, tries = 0;
function connect() {
  const url = RELAY + '?room=' + encodeURIComponent(S.room) + '&role=ctrl&id=' + encodeURIComponent(MYID);
  try { ws = new WebSocket(url); } catch (e) { retry(); return; }
  ws.onopen = () => { wsOpen = true; tries = 0; stat('connecté'); sendJoin(); };
  ws.onclose = () => { wsOpen = false; stat('reconnexion…'); retry(); };
  ws.onerror = () => stat('erreur réseau');
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } onMsg(m); };
}
function retry() { tries++; setTimeout(connect, Math.min(5000, 600 * tries)); }
function send(o) { if (wsOpen) { try { ws.send(JSON.stringify(o)); } catch (e) {} } }
function stat(s) { for (const id of ['st2', 'st3', 'padStat']) { const e = $(id); if (e) e.textContent = s; } }
function sendJoin() {
  send({ t: 'join', name: S.name || 'Joueur', num: S.num, custom: S.custom });
  if (S.photo) setTimeout(() => send({ t: 'photo', d: S.photo }), 220);
}

function onMsg(m) {
  if (m.t === 'hello') { stat(m.screen ? 'écran détecté' : 'écran absent…'); return; }
  if (m.t === 'ok') {
    S.joined = true;
    S.teamColor = m.color || S.teamColor;
    if (m.team != null) S.team = m.team;
    if (m.mode) S.mode = m.mode;
    const badge = $('teamBadge');
    badge.textContent = 'ÉQUIPE ' + (S.team === 1 ? 'B' : 'A');
    badge.style.background = S.teamColor;
    badge.style.color = isLight(S.teamColor) ? '#10140f' : '#fff';
    $('padTeam').style.background = S.teamColor;
    $('padName').textContent = (S.name || 'Joueur') + ' #' + S.num;
    $('swapTeam').style.display = 'block';
    drawShirt();
    if (m.phase === 'play') showPad(); else show('s3');
    return;
  }
  if (m.t === 'phase') {
    if (m.p === 'play') showPad();
    else if (m.p === 'lobby') { show('s3'); $('waitTitle').textContent = 'EN ATTENTE'; $('waitSub').textContent = 'LE COUP D\'ENVOI VA ÊTRE DONNÉ'; }
    else if (m.p === 'end') { show('s3'); $('waitTitle').textContent = 'FIN DU MATCH'; $('waitSub').textContent = m.a + ' – ' + m.b; }
    return;
  }
  // ballon au pied : le bouton de tacle devient le bouton des gestes
  if (m.t === 'own') {
    $('bTackle').classList.toggle('own', !!m.o); $('tackleTxt').textContent = m.o ? 'GESTE' : 'TACLE';
    if (!m.o) IN.g = 0;
    return;
  }
  if (m.t === 'buzz') { buzz(m.ms || 40); return; }
  if (m.t === 'goal') { buzz(m.me ? [60, 50, 60, 50, 180] : [30, 40, 30]); return; }
}
function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function isLight(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16 & 255) * 0.299 + (n >> 8 & 255) * 0.587 + (n & 255) * 0.114) > 150;
}

/* ------------------------------------------------------------- écran 1 */
(function initS1() {
  const h = (location.hash || '').replace('#', '').toUpperCase().slice(0, 4);
  if (h) $('code').value = h;
  $('pseudo').value = S.name;
  $('num').value = S.num;
  $('code').addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('next1').onclick = () => {
    const c = $('code').value.trim().toUpperCase();
    if (c.length !== 4) { $('code').classList.add('bad'); setTimeout(() => $('code').classList.remove('bad'), 600); return; }
    S.room = c;
    S.name = ($('pseudo').value || 'Joueur').slice(0, 12);
    S.num = Math.max(1, Math.min(99, parseInt($('num').value) || 9));
    store.set('pf_name', S.name); store.set('pf_num', S.num);
    show('s2'); buildCustom(); startCam();
  };
})();

/* ------------------------------------------------------------- écran 2 */
const SKINS = ['#f7ddc2', '#e0b48a', '#c98d5f', '#9c6238', '#6b422a', '#4a2c1a'];
const HAIRS = ['#15100e', '#4a2c17', '#8a5a2b', '#c9a227', '#d94f2b', '#e8e8e8'];
const COLORS = ['#ffffff', '#101010', '#e0353f', '#2f6bff', '#f2c94c', '#2ecb7a', '#f76707', '#9b59b6'];
const PATS = [['plain', 'Uni'], ['stripes', 'Rayures'], ['hoops', 'Cercles'], ['sash', 'Écharpe'], ['half', 'Bicolore']];

function swatchRow(rowId, colors, key) {
  const row = $(rowId); row.innerHTML = '';
  for (const c of colors) {
    const d = document.createElement('div');
    d.className = 'sw' + (S.custom[key] === c ? ' sel' : '');
    d.style.background = c;
    d.onclick = () => { S.custom[key] = c; buildCustom(); saveCustom(); buzz(8); };
    row.appendChild(d);
  }
}
function buildCustom() {
  swatchRow('accRow', COLORS, 'accent');
  swatchRow('shoRow', COLORS, 'shorts');
  swatchRow('skinRow', SKINS, 'skin');
  swatchRow('hairRow', HAIRS, 'hair');
  swatchRow('shoeRow', COLORS, 'shoes');
  const row = $('patRow'); row.innerHTML = '';
  for (const p of PATS) {
    const d = document.createElement('div');
    d.className = 'opt' + (S.custom.pattern === p[0] ? ' sel' : '');
    d.textContent = p[1];
    d.onclick = () => { S.custom.pattern = p[0]; buildCustom(); saveCustom(); buzz(8); };
    row.appendChild(d);
  }
  drawShirt();
}
function saveCustom() {
  store.set('pf_custom', JSON.stringify(S.custom));
  if (S.joined) send({ t: 'join', name: S.name, num: S.num, custom: S.custom });
}
function drawShirt() {
  const c = $('shirt'); if (!c) return;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 120, 150);
  const base = S.teamColor, acc = S.custom.accent;
  const path = () => {
    x.beginPath();
    x.moveTo(30, 24); x.lineTo(48, 16); x.lineTo(72, 16); x.lineTo(90, 24);
    x.lineTo(106, 44); x.lineTo(92, 56); x.lineTo(92, 112); x.lineTo(28, 112);
    x.lineTo(28, 56); x.lineTo(14, 44); x.closePath();
  };
  x.save(); path(); x.clip();
  x.fillStyle = base; x.fillRect(0, 0, 120, 150);
  x.fillStyle = acc;
  const p = S.custom.pattern;
  if (p === 'stripes') { for (let i = 8; i < 120; i += 26) x.fillRect(i, 0, 12, 150); }
  else if (p === 'hoops') { for (let i = 20; i < 150; i += 26) x.fillRect(0, i, 120, 12); }
  else if (p === 'sash') { x.save(); x.translate(60, 65); x.rotate(-0.7); x.fillRect(-100, -11, 200, 22); x.restore(); }
  else if (p === 'half') { x.fillRect(60, 0, 60, 150); }
  else { x.fillRect(0, 100, 120, 8); }
  x.restore();
  x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 2; path(); x.stroke();
  x.fillStyle = S.custom.shorts; x.fillRect(34, 114, 52, 22);
  x.strokeRect(34, 114, 52, 22);
  x.fillStyle = isLight(base) ? 'rgba(20,20,20,.9)' : 'rgba(255,255,255,.92)';
  x.font = 'bold 26px ui-monospace, monospace';
  x.textAlign = 'center';
  x.fillText(String(S.num), 60, 92);
}

/* ------------------------------------------------------------- photo */
let stream = null;
async function startCam() {
  if (S.photo) {
    $('shot').src = S.photo; $('shot').style.display = 'block';
    $('cam').style.display = 'none'; $('retake').style.display = 'block'; $('snap').style.display = 'none';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 480, height: 480 }, audio: false });
    $('cam').srcObject = stream;
  } catch (e) {
    $('cam').style.display = 'none';
    $('snap').textContent = 'CHOISIR UNE PHOTO';
    $('snap').onclick = () => $('filePick').click();
  }
}
function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
function setPhoto(dataUrl) {
  S.photo = dataUrl;
  store.set('pf_photo', dataUrl);
  $('shot').src = dataUrl; $('shot').style.display = 'block';
  $('cam').style.display = 'none'; $('snap').style.display = 'none'; $('retake').style.display = 'block';
  if (S.joined) send({ t: 'photo', d: dataUrl });
}
function shrink(src, cb) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 224;
    const x = c.getContext('2d');
    const side = Math.min(img.width, img.height);
    x.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 224, 224);
    cb(c.toDataURL('image/jpeg', 0.72));
  };
  img.src = src;
}
$('snap').onclick = () => {
  const v = $('cam');
  if (!v.videoWidth) { $('filePick').click(); return; }
  const c = document.createElement('canvas'); c.width = c.height = 224;
  const x = c.getContext('2d');
  const side = Math.min(v.videoWidth, v.videoHeight);
  x.translate(224, 0); x.scale(-1, 1);
  x.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, 224, 224);
  setPhoto(c.toDataURL('image/jpeg', 0.72));
  stopCam(); buzz(20);
};
$('retake').onclick = () => {
  S.photo = null; store.del('pf_photo');
  $('shot').style.display = 'none'; $('cam').style.display = 'block';
  $('snap').style.display = 'block'; $('retake').style.display = 'none';
  startCam();
};
$('filePick').onchange = (e) => {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => shrink(r.result, setPhoto);
  r.readAsDataURL(f);
};
$('back2').onclick = () => { stopCam(); show('s1'); };
$('ready').onclick = () => { stopCam(); saveCustom(); show('s3'); if (!ws) connect(); else sendJoin(); };
$('edit3').onclick = () => { show('s2'); buildCustom(); startCam(); };
$('startBtn').onclick = () => { send({ t: 'start' }); buzz(30); };
$('swapTeam').onclick = () => { send({ t: 'team' }); buzz(20); };

/* ------------------------------------------------------------- manette */
const IN = { x: 0, y: 0, s: 0, k: 0, g: 0, p: 0 };   // k : tacle (une fois) · g : geste (tant qu'on appuie)
// un appui très bref entre deux envois est mémorisé pour ne jamais être perdu
const HIT = { s: 0, p: 0, g: 0 };
let stickId = null, baseX = 0, baseY = 0;
const RAD = 64;

function placeBase(x, y) {
  baseX = x; baseY = y;
  const b = $('stickBase');
  b.style.transform = 'translate(' + (x - 75) + 'px,' + (y - 75) + 'px)';
  setKnob(0, 0);
}
function setKnob(dx, dy) {
  $('stickKnob').style.transform = 'translate(' + (baseX + dx - 35) + 'px,' + (baseY + dy - 35) + 'px)';
}
function resetStick() { placeBase(112, window.innerHeight - 112); IN.x = 0; IN.y = 0; }
addEventListener('resize', resetStick);

const zone = $('stickZone');
zone.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  stickId = t.identifier;
  placeBase(t.clientX, t.clientY);
  e.preventDefault();
}, { passive: false });
zone.addEventListener('touchmove', (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier !== stickId) continue;
    let dx = t.clientX - baseX, dy = t.clientY - baseY;
    const d = Math.hypot(dx, dy);
    if (d > RAD) { dx = dx / d * RAD; dy = dy / d * RAD; }
    setKnob(dx, dy);
    IN.x = dx / RAD; IN.y = dy / RAD;
  }
  e.preventDefault();
}, { passive: false });
function endStick(e) {
  for (const t of e.changedTouches) if (t.identifier === stickId) { stickId = null; resetStick(); }
}
zone.addEventListener('touchend', endStick);
zone.addEventListener('touchcancel', endStick);

function bindBtn(el, onDown, onUp) {
  el.addEventListener('touchstart', (e) => { el.classList.add('down'); onDown(); e.preventDefault(); }, { passive: false });
  const up = () => { el.classList.remove('down'); if (onUp) onUp(); };
  el.addEventListener('touchend', up);
  el.addEventListener('touchcancel', up);
}
let chargeStart = 0;
bindBtn($('bShoot'), () => { IN.s = 1; HIT.s = 1; chargeStart = performance.now(); buzz(10); },
  () => { IN.s = 0; chargeStart = 0; $('chargeFill').style.transform = 'scaleX(0)'; });
let passStart = 0;
bindBtn($('bPass'), () => { IN.p = 1; HIT.p = 1; passStart = performance.now(); buzz(14); },
  () => { IN.p = 0; passStart = 0; $('bPass').style.setProperty('--c', 0); });
bindBtn($('bTackle'), () => { IN.k = 1; IN.g = 1; HIT.g = 1; buzz(28); }, () => { IN.g = 0; });

let lastSent = 0, lastKey = '';
function loop() {
  requestAnimationFrame(loop);
  if (chargeStart) {
    const c = Math.min(1, (performance.now() - chargeStart) / 950);
    $('chargeFill').style.transform = 'scaleX(' + c + ')';
  }
  if (passStart) $('bPass').style.setProperty('--c', Math.min(1, (performance.now() - passStart) / 700));
  const t = performance.now();
  const s = IN.s || HIT.s, p = IN.p || HIT.p, g = IN.g || HIT.g;
  const key = IN.x.toFixed(2) + ',' + IN.y.toFixed(2) + ',' + s + ',' + p + ',' + g;
  if (t - lastSent > 33 && (key !== lastKey || IN.k || t - lastSent > 250)) {
    lastSent = t; lastKey = key;
    send({ t: 'in', x: IN.x, y: IN.y, s, k: IN.k, g, p });
    IN.k = 0; HIT.s = 0; HIT.p = 0; HIT.g = 0;
  }
}
resetStick();
loop();

/* reprise directe si le code est dans l'adresse et le pseudo déjà connu */
(function auto() {
  const h = (location.hash || '').replace('#', '').toUpperCase().slice(0, 4);
  if (h.length === 4 && S.name) { S.room = h; show('s2'); buildCustom(); startCam(); }
})();
