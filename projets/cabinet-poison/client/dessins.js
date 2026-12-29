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
