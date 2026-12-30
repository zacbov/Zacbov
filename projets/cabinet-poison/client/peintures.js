// Toiles et décors peints par programme : rien n'est copié d'une œuvre existante.
import * as THREE from 'three'
const alea = g => { let a = g * 7919 + 13; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296 } }
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

/** Un petit paysage à l'huile, verni et jauni. graine : change le motif ; heure : 0 = matin, 1 = crépuscule. */
export function paysage(graine = 1, l = 384, h = 512, heure = .7) {
  const c = document.createElement('canvas'); c.width = l; c.height = h; const g = c.getContext('2d'), R = alea(graine)
  const ciel = g.createLinearGradient(0, 0, 0, h * .6); ciel.addColorStop(0, heure > .5 ? '#5b6a78' : '#8496a4'); ciel.addColorStop(.7, heure > .5 ? '#c9a878' : '#cfcdb8'); ciel.addColorStop(1, '#d9c08a')
  g.fillStyle = ciel; g.fillRect(0, 0, l, h)
  const touche = (x, y, w, e, a, coul, op) => { g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = op; g.fillStyle = coul; g.beginPath(); g.ellipse(0, 0, w, e, 0, 0, 7); g.fill(); g.restore() }
  for (let i = 0; i < 260; i++) touche(R() * l, R() * h * .5, 14 + R() * 46, 3 + R() * 9, (R() - .5) * .3, ['#d8c9a4', '#9aa3a2', '#6d7a84', '#e2cf9e'][R() * 4 | 0], .1 + R() * .16)
  const horizon = h * (.5 + R() * .12)
  for (let p = 0; p < 3; p++) { g.fillStyle = ['#5f6a62', '#4a5340', '#333a26'][p]; g.globalAlpha = 1; g.beginPath(); g.moveTo(0, h); let y = horizon + p * h * .05; for (let x = 0; x <= l; x += 12) { y += (R() - .5) * 9; g.lineTo(x, y - Math.sin(x / l * 3 + p * 2 + graine) * h * .035) } g.lineTo(l, h); g.fill() }
  for (let i = 0; i < 620; i++) { const y = horizon + h * .1 + R() * (h * .42), k = (y - horizon) / (h * .5); touche(R() * l, y, 6 + k * 26, 2 + k * 5, (R() - .5) * .5, ['#6d6a38', '#3f4a24', '#8a7a42', '#2c321c', '#7a5a30'][R() * 5 | 0], .16 + R() * .25) }
  const ex = l * (.3 + R() * .4); g.globalAlpha = .55; const eau = g.createLinearGradient(0, horizon + h * .1, 0, h); eau.addColorStop(0, '#d2bd8c'); eau.addColorStop(1, '#4c5048'); g.fillStyle = eau; g.beginPath(); g.moveTo(ex, horizon + h * .09); g.bezierCurveTo(ex + 40, h * .72, ex - 90, h * .8, ex - 30, h); g.lineTo(ex + 120, h); g.bezierCurveTo(ex + 20, h * .82, ex + 80, h * .72, ex + 8, horizon + h * .09); g.fill()
  for (let a = 0; a < 3; a++) { const x = l * (a === 1 ? .82 : .12 + R() * .2 + a * .1), b = h * (.72 + R() * .1), t = h * (.32 + R() * .16); g.globalAlpha = 1; g.strokeStyle = '#2a2116'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, b); g.quadraticCurveTo(x + 8, b - t * .5, x - 4, b - t * .8); g.stroke(); for (let i = 0; i < 190; i++) { const u = R() * 6.28, r = Math.sqrt(R()); touche(x + Math.cos(u) * r * t * .34, b - t * .78 + Math.sin(u) * r * t * .34, 5 + R() * 9, 3 + R() * 4, R() * 3, ['#2c3418', '#4c5426', '#6a6430', '#1e2412', '#8a7434'][R() * 5 | 0], .35 + R() * .4) } }
  // vernis jauni, craquelures, bords assombris
  g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#d9bd85'; g.fillRect(0, 0, l, h); const v = g.createRadialGradient(l / 2, h / 2, h * .2, l / 2, h / 2, h * .7); v.addColorStop(0, '#fff'); v.addColorStop(1, '#6a5030'); g.fillStyle = v; g.fillRect(0, 0, l, h)
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(20,12,4,.16)'; g.lineWidth = .7; for (let i = 0; i < 150; i++) { let x = R() * l, y = R() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - .5) * 26; y += (R() - .5) * 26; g.lineTo(x, y) } g.stroke() }
  return texture(c)
}

/** La façade d'en face, vue par la fenêtre : floue, comme la voit un œil posé sur la pièce. */
export function facade() {
  const f = document.createElement('canvas'); f.width = 1024; f.height = 820; const g = f.getContext('2d'), R = alea(5)
  const d = g.createLinearGradient(0, 0, 0, 820); d.addColorStop(0, '#dfe6ee'); d.addColorStop(1, '#b7c0cc'); g.fillStyle = d; g.fillRect(0, 0, 1024, 820)
  g.fillStyle = '#6e7683'; g.fillRect(0, 120, 1024, 120); for (let x = 60; x < 1024; x += 190) { g.fillStyle = '#7c848f'; g.fillRect(x, 105, 84, 120); g.fillStyle = '#39414d'; g.fillRect(x + 16, 128, 52, 84) } for (const x of [180, 640, 900]) { g.fillStyle = '#84736a'; g.fillRect(x, 20, 54, 110); g.fillStyle = '#a06a4e'; g.fillRect(x + 6, 4, 12, 20); g.fillRect(x + 32, 4, 12, 20) }
  const m = g.createLinearGradient(0, 240, 0, 820); m.addColorStop(0, '#c0bcb0'); m.addColorStop(1, '#8d8b86'); g.fillStyle = m; g.fillRect(0, 240, 1024, 580)
  for (let y = 250; y < 820; y += 22) { g.fillStyle = 'rgba(60,58,54,.14)'; g.fillRect(0, y, 1024, 2) }
  for (const y of [240, 520]) { g.fillStyle = '#d2cec2'; g.fillRect(0, y, 1024, 16); g.fillStyle = 'rgba(40,40,44,.4)'; g.fillRect(0, y + 16, 1024, 10) }
  for (let r = 0; r < 2; r++) for (let x = 40; x < 1024; x += 190) { const y = 290 + r * 280, on = R() < .22; g.fillStyle = '#cfcabd'; g.fillRect(x - 12, y - 14, 118, 206); g.fillStyle = on ? '#c99a55' : '#333b47'; g.fillRect(x, y, 94, 184); g.fillStyle = on ? '#e2bd80' : '#66717f'; g.fillRect(x + 6, y + 6, 38, 60); g.fillStyle = '#d5d2c8'; g.fillRect(x + 44, y, 6, 184); g.fillRect(x, y + 66, 94, 5); g.fillStyle = '#24272c'; g.fillRect(x - 18, y + 146, 130, 5); for (let k = 0; k < 14; k++) g.fillRect(x - 16 + k * 9.6, y + 146, 2.4, 44) }
  const c = document.createElement('canvas'); c.width = 1024; c.height = 820; const h = c.getContext('2d'); h.filter = 'blur(5px)'; h.drawImage(f, 0, 0); return texture(c)
}

/** La campagne de Corrèze au petit matin : collines étagées dans la brume, haies, et la cheminée froide des forges. */
export function campagne(l = 2048, h = 1024) {
  const c = document.createElement('canvas'); c.width = l; c.height = h; const g = c.getContext('2d'), R = alea(41)
  const d = g.createLinearGradient(0, 0, 0, h * .72); d.addColorStop(0, '#8fa6c2'); d.addColorStop(.55, '#d9d3c4'); d.addColorStop(1, '#f3dfbb'); g.fillStyle = d; g.fillRect(0, 0, l, h)
  g.filter = 'blur(16px)'; for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,248,232,${.10 + R() * .16})`; g.beginPath(); g.ellipse(R() * l, R() * h * .46, 90 + R() * 240, 9 + R() * 22, 0, 0, 7); g.fill() } g.filter = 'none'
  const P = [['#a9b3b4', .56, 34, 5], ['#8b9a90', .62, 40, 7], ['#6d8068', .69, 34, 11], ['#4f6446', .78, 26, 16], ['#394a30', .90, 18, 23]]
  P.forEach(([k, y, a, f], n) => {
    g.fillStyle = k; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= l; x += 6) { const u = x / l; let v = y * h - a * Math.sin(u * f + n * 2.1) - a * .5 * Math.sin(u * f * 2.3 + n) - (n > 1 ? (R() * 5 + 5 * Math.abs(Math.sin(u * 90 + n * 3))) : 0); g.lineTo(x, v) } g.lineTo(l, h); g.fill()
    if (n > 1) for (let i = 0; i < 46; i++) { const x = R() * l, u = x / l, v = y * h - a * Math.sin(u * f + n * 2.1) - a * .5 * Math.sin(u * f * 2.3 + n), r = 7 + n * 5 + R() * 10; g.beginPath(); for (let j = 0; j < 7; j++) g.ellipse(x + (R() - .5) * r * 1.6, v - r * .4 + (R() - .5) * r, r * .6, r * .7, 0, 0, 7); g.fill() }
    const b = g.createLinearGradient(0, y * h - 30, 0, y * h + 90); b.addColorStop(0, 'rgba(240,226,198,0)'); b.addColorStop(1, `rgba(240,226,198,${.42 - n * .07})`); g.fillStyle = b; g.fillRect(0, y * h - 30, l, 120)
  })
  g.fillStyle = '#5a5048'; g.fillRect(l * .64, h * .60, 26, 150); g.fillRect(l * .64 - 90, h * .70, 170, 60); g.fillStyle = '#6e4a3a'; g.beginPath(); g.moveTo(l * .64 - 100, h * .70); g.lineTo(l * .64 - 5, h * .66); g.lineTo(l * .64 + 90, h * .70); g.fill()
  const o = document.createElement('canvas'); o.width = l; o.height = h; const q = o.getContext('2d'); q.filter = 'blur(3px)'; q.drawImage(c, 0, 0); return texture(o)
}

/** Un tapis d'Orient : champ rouge garance, médaillon, trois bordures. Dessiné par quarts, comme on les noue. */
export function tapisPersan(l = 768, h = 1024) {
  const c = document.createElement('canvas'); c.width = l; c.height = h; const g = c.getContext('2d'), R = alea(17), L = l / 2, H = h / 2
  const q = document.createElement('canvas'); q.width = L; q.height = H; const x = q.getContext('2d')
  const C = { fond: '#5a1a18', nuit: '#1c2438', ivoire: '#c4ad82', or: '#9a6e34', rose: '#94483a', vert: '#3c4a34' }
  const fleur = (u, v, r, a, b) => { for (let i = 0; i < 8; i++) { const t = i * .785; x.fillStyle = i % 2 ? a : b; x.beginPath(); x.ellipse(u + Math.cos(t) * r * .55, v + Math.sin(t) * r * .55, r * .5, r * .26, t, 0, 7); x.fill() } x.fillStyle = C.ivoire; x.beginPath(); x.arc(u, v, r * .2, 0, 7); x.fill() }
  const tige = (a, b, d, e, f, k) => { x.strokeStyle = f; x.lineWidth = k; x.beginPath(); x.moveTo(a, b); x.bezierCurveTo(a + 30, b - 26, d - 30, e + 26, d, e); x.stroke() }
  x.fillStyle = C.fond; x.fillRect(0, 0, L, H)
  // bordures, de l'extérieur vers le champ (le coin du tapis est en haut à gauche)
  const bandes = [[0, 14, C.nuit], [14, 30, C.or], [30, 96, C.nuit], [96, 112, C.ivoire], [112, 134, C.rose]]
  for (const [a, b, k] of bandes) { x.fillStyle = k; x.fillRect(a, a, L, b - a); x.fillRect(a, a, b - a, H) }
  for (let i = 0; i < 40; i++) { const p = 22 + i * 17; x.fillStyle = C.fond; for (const [u, v] of [[p, 22], [22, p]]) { x.save(); x.translate(u, v); x.rotate(.785); x.fillRect(-4, -4, 8, 8); x.restore() } x.fillStyle = C.nuit; for (const [u, v] of [[p, 104], [104, p]]) if (p > 104) x.fillRect(u - 4, v - 4, 8, 8) }
  for (let i = 0; i < 12; i++) { const p = 63 + i * 54; for (const [u, v] of i ? [[p, 63], [63, p]] : [[63, 63]]) { fleur(u, v, 21, i % 2 ? C.rose : C.or, i % 2 ? C.ivoire : C.rose); if (i) { tige(u - 26, v, u + 26, v, C.vert, 3) } } }
  // champ : rinceaux et fleurettes
  x.save(); x.beginPath(); x.rect(134, 134, L, H); x.clip()
  for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const u = 160 + i * 52 + (j % 2) * 26, v = 160 + j * 46; tige(u, v, u + 52, v + 46 * (i % 2 ? 1 : -1), C.vert, 2.4); tige(u, v, u - 30, v + 40, C.or, 1.6); fleur(u, v, 9 + R() * 5, [C.ivoire, C.rose, C.or][(i + j) % 3], [C.nuit, C.or, C.ivoire][(i * 2 + j) % 3]) }
  // écoinçon et médaillon (centre du tapis en bas à droite)
  const lobe = (u, v, r, n, k) => { x.fillStyle = k; x.beginPath(); for (let t = 0; t <= 6.3; t += .04) { const m = r * (1 + .09 * Math.abs(Math.sin(t * n))); x.lineTo(u + Math.cos(t) * m * .78, v + Math.sin(t) * m) } x.fill() }
  lobe(134, 134, 112, 5, C.nuit); lobe(134, 134, 98, 5, C.vert); lobe(L, H, 218, 8, C.ivoire); lobe(L, H, 208, 8, C.nuit); lobe(L, H, 146, 6, C.or); lobe(L, H, 138, 6, C.fond); lobe(L, H, 66, 4, C.ivoire); lobe(L, H, 58, 4, C.vert)
  for (let i = 0; i < 9; i++) { const t = 3.14 + i * .196; fleur(L + Math.cos(t) * 140, H + Math.sin(t) * 178, 13, C.rose, C.ivoire); fleur(L + Math.cos(t + .1) * 80, H + Math.sin(t + .1) * 102, 10, C.or, C.ivoire) }
  for (const [u, v] of [[176, 176], [214, 160], [160, 214]]) fleur(u, v, 15, C.or, C.rose)
  x.restore()
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.translate(a < 0 ? l : 0, b < 0 ? h : 0); g.scale(a, b); g.drawImage(q, 0, 0); g.restore() }
  // points noués, usure du passage, variations de teinture
  const d = g.getImageData(0, 0, l, h), D = d.data
  for (let j = 0; j < h; j++) { const bain = .93 + .07 * Math.sin(j * .021 + Math.sin(j * .11)); for (let i = 0; i < l; i++) { const k = (j * l + i) * 4, usure = Math.exp(-(((i - l * .62) / 170) ** 2 + ((j - h * .4) / 260) ** 2)) * .16, n = (.86 + .2 * R()) * ((i + j) % 2 ? 1 : .93) * bain; for (let c = 0; c < 3; c++) D[k + c] = (D[k + c] * (1 - usure) + 118 * usure) * n } }
  g.putImageData(d, 0, 0); return texture(c)
}
