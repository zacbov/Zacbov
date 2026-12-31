// Dessins partagés (canvas) : semelles, blasons, billet, page, panneaux. Servent au casque, à l'écran et au téléphone.
export function toile(l, h, dessiner) {
  const c = document.createElement('canvas'); c.width = l; c.height = h
  dessiner(c.getContext('2d'), l, h); return c
}
const contourSemelle = (g, w, h) => {
  g.beginPath(); g.moveTo(w * .5, h * .04)
  g.bezierCurveTo(w * .86, h * .04, w * .92, h * .3, w * .8, h * .5)
  g.bezierCurveTo(w * .74, h * .6, w * .76, h * .68, w * .78, h * .8)
  g.bezierCurveTo(w * .8, h * .98, w * .24, h * .98, w * .26, h * .8)
  g.bezierCurveTo(w * .28, h * .68, w * .3, h * .62, w * .22, h * .5)
  g.bezierCurveTo(w * .06, h * .28, w * .16, h * .04, w * .5, h * .04); g.closePath()
}
/** Semelle en niveaux : fond, forme et motif reçoivent les couleurs données (sert de carte de hauteur ou de vignette). */
export function semelle(g, w, h, type, { fond, forme, motif } = {}) {
  if (fond) { g.fillStyle = fond; g.fillRect(0, 0, w, h) }
  g.save(); g.fillStyle = forme || '#888'; contourSemelle(g, w, h); g.fill(); g.clip()
  g.strokeStyle = g.fillStyle = motif || '#fff'; g.lineWidth = w * .035
  if (type === 'losanges') { g.lineWidth = w * .028; for (let i = -12; i < 24; i++) { g.beginPath(); g.moveTo(i * w * .14, 0); g.lineTo(i * w * .14 + h * .6, h); g.moveTo(i * w * .14 + h * .6, 0); g.lineTo(i * w * .14, h); g.stroke() } }
  else {
    g.lineWidth = w * .02; g.beginPath(); g.moveTo(0, h * .64); g.lineTo(w, h * .64); g.stroke()
    if (type === 'croix') { g.fillRect(w * .46, h * .7, w * .09, h * .2); g.fillRect(w * .34, h * .765, w * .33, h * .055) }
    if (type === 'clous') for (let i = 0; i < 15; i++) { const y = h * (.12 + i * .057), d = y < h * .55 ? .27 : .17; for (const s of [-1, 1]) { g.beginPath(); g.arc(w * (.51 + s * d * (i === 0 ? .5 : 1)), y, w * .032, 0, 7); g.fill() } }
    if (type === 'fer') { g.lineWidth = w * .1; g.beginPath(); g.ellipse(w * .52, h * .8, w * .17, h * .1, 0, 0, Math.PI); g.stroke() }
  }
  g.restore()
}
/** Blason de bouton, centré, en traits. */
export function blason(g, cx, cy, r, type, couleur) {
  g.save(); g.translate(cx, cy); g.scale(r, r); g.strokeStyle = g.fillStyle = couleur; g.lineWidth = .11; g.lineCap = g.lineJoin = 'round'
  const p = new Path2D(({
    ancre: 'M0 -.62V.6 M-.3 -.3H.3 M-.58 .18C-.5 .52 -.2 .62 0 .62C.2 .62 .5 .52 .58 .18 M-.58 .18L-.68 .36 M-.58 .18L-.4 .3 M.58 .18L.68 .36 M.58 .18L.4 .3',
    couronne: 'M-.58 .38L-.66 -.28L-.3 .04L0 -.5L.3 .04L.66 -.28L.58 .38Z M-.56 .56H.56',
    lys: 'M0 -.66C.26 -.36 .2 -.1 0 .14C-.2 -.1 -.26 -.36 0 -.66Z M0 .14C.14 -.3 .62 -.34 .58 0C.55 .2 .36 .16 .34 .04 M0 .14C-.14 -.3 -.62 -.34 -.58 0C-.55 .2 -.36 .16 -.34 .04 M-.3 .26H.3 M0 .14V.62 M0 .3L.22 .52 M0 .3L-.22 .52',
    cor: 'M-.62 -.3L-.46 -.2C-.5 .34 -.2 .5 .04 .44C.34 .36 .4 .06 .34 -.2 M.14 -.2L.56 -.3L.7 -.02L.42 .12Z M-.44 -.16C-.2 -.62 .1 -.66 .36 -.24 M0 .46V.68 M0 .52L-.16 .7 M0 .52L.16 .7',
  })[type])
  if (type === 'ancre') { g.beginPath(); g.arc(0, -.68, .12, 0, 7); g.stroke() }
  g.stroke(p); g.restore()
}
/** Papier vieilli. */
export function papier(g, w, h, teinte = '#e6d7ae', r = Math.random) {
  g.fillStyle = teinte; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + r() * 40 | 0},${66 + r() * 30 | 0},30,${r() * .07})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2) }
  for (let i = 0; i < 5; i++) { const x = r() * w, y = r() * h, q = w * (.08 + r() * .2), d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, 'rgba(120,80,30,.13)'); d.addColorStop(.85, 'rgba(120,80,30,.10)'); d.addColorStop(1, 'rgba(120,80,30,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h) }
  const b = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .72); b.addColorStop(0, 'rgba(70,40,10,0)'); b.addColorStop(1, 'rgba(70,40,10,.35)'); g.fillStyle = b; g.fillRect(0, 0, w, h)
}
/** Texte à la ligne ; renvoie l'ordonnée suivante. */
export function ecrire(g, texte, x, y, largeur, interligne) {
  let l = ''
  for (const m of String(texte).split(' ')) { if (l && g.measureText(l + m).width > largeur) { g.fillText(l.trim(), x, y); y += interligne; l = '' } l += m + ' ' }
  g.fillText(l.trim(), x, y); return y + interligne
}

/** Où passent les plis, de -1 à 1 : [à plat le long de x], [le long de y]. */
export const PLIS = { lettre: [[-.34, .32], []], quatre: [[.01], [-.01]], deux: [[], [.02]], aucun: [[], []] }
/** Marque les plis sur l'image elle-même : l'encre et la crasse s'y logent. Rend une copie. */
export function plier(image, pli = 'lettre') {
  const c = document.createElement('canvas'), w = c.width = image.width, h = c.height = image.height, g = c.getContext('2d'); g.drawImage(image, 0, 0); const [H, V] = PLIS[pli]
  const trait = (x, y, l, k, debout) => { const d = debout ? g.createLinearGradient(x - l, 0, x + l, 0) : g.createLinearGradient(0, y - l, 0, y + l); d.addColorStop(0, 'rgba(60,40,20,0)'); d.addColorStop(.46, `rgba(60,40,20,${.16 * k})`); d.addColorStop(.5, `rgba(60,40,20,${.34 * k})`); d.addColorStop(.53, `rgba(255,250,232,${.38 * k})`); d.addColorStop(1, 'rgba(255,250,232,0)'); g.fillStyle = d; debout ? g.fillRect(x - l, 0, l * 2, h) : g.fillRect(0, y - l, w, l * 2) }
  for (const f of H) trait(0, (1 - f) / 2 * h, h * .022, 1, false); for (const f of V) trait((1 + f) / 2 * w, 0, w * .026, 1, true); return c
}
/** Une pièce d'archive a vécu : plis, froissures, bord mangé, un coin corné. Le tour devient transparent. graine : toujours la même usure pour la même pièce. */
export function vieillir(image, graine = 1) {
  let s = graine * 7919 + 17; const r = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r()
  const c = plier(image, ['lettre', 'quatre', 'lettre', 'deux'][r() * 4 | 0]), w = c.width, h = c.height, g = c.getContext('2d')
  for (let i = 0; i < 34; i++) {   // froissures : des facettes un peu plus claires, un peu plus sombres
    const x = r() * w, y = r() * h, a = r() * 6.28, l = w * (.10 + r() * .26), b = a + .5 + r() * .9, k = g.createLinearGradient(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l), o = r() < .5 ? '255,250,232' : '70,46,22'
    k.addColorStop(0, `rgba(${o},${.05 + r() * .09})`); k.addColorStop(1, `rgba(${o},0)`); g.fillStyle = k; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.lineTo(x + Math.cos(b) * l * .8, y + Math.sin(b) * l * .8); g.fill()
  }
  // le bord : presque droit, avec de petites déchirures
  const bord = [], pas = 9, creux = k => 2.5 + 1.6 * Math.sin(k * .7 + graine) + r() * 2 + (r() < .035 ? 4 + r() * 9 : 0)
  for (let x = 0; x < w; x += pas) bord.push([x, creux(x)]); for (let y = 0; y < h; y += pas) bord.push([w - creux(y), y]); for (let x = w; x > 0; x -= pas) bord.push([x, h - creux(x)]); for (let y = h; y > 0; y -= pas) bord.push([creux(y), y])
  g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-in'; g.beginPath(); bord.forEach(([x, y]) => g.lineTo(x, y)); g.fill()
  // le coin corné, en bas : on l'ôte, puis on le rabat
  const d = r() < .5, t = w * (.055 + r() * .05), X = d ? w - 3 : 3, e = d ? -1 : 1; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(X + e * t, h); g.lineTo(X - e * 9, h + 9); g.lineTo(X, h - t * 1.15); g.fill(); g.globalCompositeOperation = 'source-over'
  g.save(); g.shadowColor = 'rgba(40,24,10,.5)'; g.shadowBlur = 9; g.shadowOffsetX = e * 2; g.shadowOffsetY = -3; const f = g.createLinearGradient(X, h, X + e * t, h - t); f.addColorStop(0, '#d8c8a0'); f.addColorStop(.55, '#f0e6c8'); f.addColorStop(1, '#cdbb92'); g.fillStyle = f; g.beginPath(); g.moveTo(X + e * t, h - 4); g.lineTo(X + e * t * .93, h - t * 1.04); g.lineTo(X + e * 1, h - t * 1.15); g.fill(); g.restore(); return c
}
