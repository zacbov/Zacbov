// Le casque (WebXR) : le même appartement, à l'échelle, manipulé aux manettes.
// Tout ce que l'écran affiche en HTML (examen, carnet, archives, sous-titres) est redessiné ici
// sur des panneaux flottants, parce qu'une page HTML n'existe plus une fois dans le casque.
// L'inspecteur au casque et l'archiviste au téléphone jouent la même partie : le relais ne voit aucune différence.

import * as THREE from 'three'
import { toile, ecrire } from './dessins.js'
import { presenter, constat, sourceDe, requisitoireOuvert, repondre, relever, aRapprocher, DIFFICULTES } from './affaire.js'
import { sons } from './son.js'

/* RÉGLAGES DU CASQUE
   marche   : vitesse au stick (m/s)                      cran : rotation par cran du stick droit (degrés)
   portee   : distance à laquelle on peut viser un objet (m)
   panneau  : distance (d) et largeur des panneaux devant le joueur (m)
   zone     : rayon de visée autour d'une pastille (m) — plus grand = plus facile à pointer */
export const CASQUE = { marche: 1.5, cran: 32, portee: 6, panneau: { d: .82, large: 1.02 }, zone: .17, mort: .2 }

const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
const NOIR = '#2a1c12', PAGE = '#e9dab2', SANG = '#b5372f', OR = '#d8a84e'
const fell = (g, px, sc = false) => { g.font = `${px}px "IM Fell English${sc ? ' SC' : ''}", Georgia, serif` }
const mono = (g, px) => { g.font = `${px}px "Courier Prime", monospace` }

/** Un panneau : un quad, sa toile, et les zones où le rayon peut cliquer. */
function panneau(l, h, pl, ph, { fond = true } = {}) {
  const c = toile(pl, ph, () => {}), t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const o = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthTest: false }))
  o.renderOrder = 30
  const zones = []
  return {
    o, c, zones, get g() { return c.getContext('2d') },
    dessiner(f) { const g = c.getContext('2d'); g.clearRect(0, 0, pl, ph); zones.length = 0; if (fond) { g.fillStyle = PAGE; g.fillRect(0, 0, pl, ph) } f(g, pl, ph, zones); t.needsUpdate = true },
    /** uv -> zone visée */
    viser(u, v) { const x = u * pl, y = (1 - v) * ph; return zones.find(z => x > z[0] && x < z[0] + z[2] && y > z[1] && y < z[1] + z[3]) || null },
    taille: [pl, ph],
  }
}

/**
 * Monte le mode casque. `jeu` donne au module ce que l'écran manipule déjà :
 * partie(), mode(), lieux, agir(id), examen, app, pos, conseil(), present(), deduit(), repond().
 */
export function creerCasque(renderer, scene, socle, camera, jeu) {
  const g = new THREE.Group(); g.visible = false; if (scene) scene.add(g)
  const ray = new THREE.Raycaster(), v = new THREE.Vector3(), v2 = new THREE.Vector3(), tete = new THREE.Vector3()
  const aspect = () => Math.max(1.2, Math.min(1.9, innerWidth / Math.max(1, innerHeight)))

  /* ---------- les deux mains ---------- */
  const mains = [0, 1].map(i => {
    const c = renderer.xr.getController(i); socle.add(c)
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: '#ffd88a', transparent: true, opacity: .55, depthTest: false }))
    l.scale.z = 3; l.renderOrder = 29
    const gant = new THREE.Mesh(new THREE.CapsuleGeometry(.016, .05, 4, 12), new THREE.MeshStandardMaterial({ color: '#2b1c14', roughness: .75 }))
    gant.rotation.x = Math.PI / 2; gant.position.z = .032
    c.add(l, gant)
    const point = new THREE.Mesh(new THREE.CircleGeometry(.008, 20), new THREE.MeshBasicMaterial({ color: '#b5372f', depthTest: false, toneMapped: false })); point.renderOrder = 40; point.visible = false; g.add(point)
    const m = { c, l, point, source: null, presse: false, pointe: null, a: false, b: false }
    c.addEventListener('connected', e => { m.source = e.data; m.gauche = e.data.handedness === 'left' })
    c.addEventListener('disconnected', () => { m.source = null })
    c.addEventListener('selectstart', () => { m.presse = true; presser(m) })
    c.addEventListener('selectend', () => { m.presse = false; relacher(m) })
    return m
  })
  const vibrer = (m, f = .5, ms = 40) => { try { m.source?.gamepad?.hapticActuators?.[0]?.pulse(f, ms) } catch { /* sans retour */ } }

  /* ---------- les panneaux ---------- */
  const A = aspect(), LX = CASQUE.panneau.large * 1.18
  const pExamen = panneau(LX, LX / A, 8, 8, { fond: false })
  // L'examen est rendu en lumière brute (demi-flottants) : c'est le panneau qui lui applique le développement, comme à l'écran.
  const rt = new THREE.WebGLRenderTarget(1280, Math.round(1280 / A), { type: THREE.HalfFloatType, samples: 4 })
  pExamen.o.material.map = rt.texture; pExamen.o.material.blending = THREE.NoBlending;   // opaque, mais dessiné après les verres de la pièce
  pExamen.o.material.toneMapped = true
  const pOutils = panneau(LX, LX * .24, 1200, 288, { fond: false })   // les choix, la jauge et « Reposer », sous l'examen
  const pCarnet = panneau(1.42, .95, 1512, 1008)
  const pHud = panneau(.96, .36, 1152, 432, { fond: false })
  pHud.o.renderOrder = 34; pCarnet.o.renderOrder = 32
  g.add(pExamen.o, pOutils.o, pCarnet.o, pHud.o)
  pExamen.o.visible = pOutils.o.visible = pCarnet.o.visible = false

  /** Pose un panneau devant le regard, une fois pour toutes : collé à la tête, on ne pourrait ni le viser ni s'en détourner. */
  const poser = (p, d = CASQUE.panneau.d, dy = 0) => {
    tete.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(v2)
    const a = Math.atan2(v2.x, v2.z), bas = Math.max(-.42, Math.min(.12, v2.y * d))   // il suit aussi un regard baissé, sans aller jusqu'au sol
    p.o.position.set(tete.x + Math.sin(a) * d, tete.y + dy + bas, tete.z + Math.cos(a) * d)
    p.o.lookAt(tete.x, tete.y, tete.z); p.o.updateMatrixWorld()
  }
  /** Accroche un panneau au bord de l'examen, dans son plan. */
  const accoler = (p, y, a = pExamen) => { p.o.quaternion.copy(a.o.quaternion); p.o.position.set(0, y, 0).applyQuaternion(p.o.quaternion).add(a.o.position); p.o.updateMatrixWorld() }
  const poserExamen = () => { poser(pExamen, CASQUE.panneau.d + .12, .02); accoler(pOutils, -LX / A / 2 - LX * .12 - .012) }

  /* ---------- sous-titres et consigne ---------- */
  let dit = '', consigne = '', ditFin = 0, hHud = 0
  const lignes = (x, texte, larg) => { const o = []; let l = ''; for (const m of texte.split(/\s/)) { if (l && x.measureText(l + m).width > larg) { o.push(l.trim()); l = '' } l += m + ' ' } o.push(l.trim()); return o }
  const majHud = () => pHud.dessiner((x, w, h) => {
    if (!dit && !consigne) return
    // la taille du texte s'adapte : rien ne doit être coupé, même un long constat
    let px = 42, a, b
    do { px -= 2; fell(x, px); a = consigne ? lignes(x, consigne, w - 70) : []; b = dit ? lignes(x, dit, w - 70) : [] } while ((a.length + b.length) * px * 1.18 + 44 > h && px > 18)
    const li = px * 1.18, H = (a.length + b.length) * li + 34
    hHud = .36 * (1 - H / h)
    x.fillStyle = 'rgba(12,10,16,.86)'; x.fillRect(0, 0, w, H); x.textAlign = 'center'; let y = 14 + px
    for (const t of a) { x.fillStyle = OR; x.fillText(t, w / 2, y); y += li }
    for (const t of b) { x.fillStyle = PAGE; x.fillText(t, w / 2, y); y += li }
    x.textAlign = 'left'
  })

  /* ---------- sous l'examen : choix illustrés, jauge, Reposer ---------- */
  let choix = [], jauge = 0
  const dessinerOutils = () => pOutils.dessiner((x, w, h, Z) => {
    x.fillStyle = 'rgba(12,10,16,.86)'; x.fillRect(0, 0, w, h)
    if (jauge) { x.fillStyle = 'rgba(233,218,178,.25)'; x.fillRect(24, 14, w - 48, 10); x.fillStyle = OR; x.fillRect(24, 14, (w - 48) * jauge, 10) }
    const L = Math.min(210, (w - 260) / Math.max(1, choix.length))
    choix.forEach((o, k) => {
      const X = 24 + k * L, el = o.bouton, bon = el?.classList.contains('bon'), faux = el?.classList.contains('faux'), H = 190, l = Math.min(L - 30, H * o.image.width / o.image.height)
      x.fillStyle = bon ? '#4a7a3a' : faux ? SANG : PAGE; x.fillRect(X, 36, L - 14, h - 50)
      x.drawImage(o.image, X + (L - 14 - l) / 2, 42, l, H)
      x.fillStyle = bon || faux ? PAGE : NOIR; x.textAlign = 'center'; let px = 28; do fell(x, --px); while (x.measureText(o.nom).width > L - 24 && px > 13)
      x.fillText(o.nom, X + (L - 14) / 2, h - 24); x.textAlign = 'left'
      Z.push([X, 36, L - 14, h - 50, { choix: k }])
    })
    bouton(x, Z, 'Reposer', w - 206, h / 2 - 24, 182, { reposer: 1 })
  })

  /* ---------- le carnet, redessiné à la main ---------- */
  let page = null   // une page imposée : le dossier d'ouverture ou la fin
  let onglet = 'constats', dossier = null, verdict = '', choisis = new Set(), images = {}
  const titre = id => constat(jeu.partie().affaire, id)?.titre || jeu.partie().affaire.deductions.find(d => d.id === id)?.titre || id

  function dessinerCarnet() {
    const p = jeu.partie(); if (!p) return
    if (page) return pCarnet.dessiner(page)
    pCarnet.dessiner((x, w, h, Z) => {
      // onglets
      const ONG = [['constats', 'Constats'], ...(jeu.solo() ? [['archives', 'Archives']] : []), ['deductions', 'Déductions'], ['requisitoire', 'Réquisitoire'], ['fermer', 'Refermer']]
      let ox = w - 40
      for (let i = ONG.length - 1; i >= 0; i--) {
        const [k, n] = ONG[i]; fell(x, 30, true)
        const lw = x.measureText(n).width + 34, bx = ox - lw
        const actif = k === onglet, ferme = k === 'requisitoire' && !requisitoireOuvert(p)
        x.fillStyle = actif ? NOIR : 'rgba(42,28,18,.12)'; x.fillRect(bx, 22, lw, 52)
        x.fillStyle = actif ? PAGE : ferme ? 'rgba(42,28,18,.4)' : NOIR; x.fillText(n, bx + 17, 58)
        Z.push([bx, 22, lw, 52, { onglet: k }]); ox = bx - 8
      }
      { let px = 54; do fell(x, --px); while (x.measureText(p.affaire.titre).width > ox - 60 && px > 20); x.fillStyle = NOIR; x.fillText(p.affaire.titre, 40, 64) }
      x.lineWidth = 2; x.strokeStyle = 'rgba(42,28,18,.4)'; x.beginPath(); x.moveTo(40, 92); x.lineTo(w - 40, 92); x.stroke()
      if (onglet === 'constats') carnetConstats(x, w, h, Z, p)
      else if (onglet === 'archives') carnetArchives(x, w, h, Z, p)
      else if (onglet === 'deductions') carnetDeductions(x, w, h, Z, p)
      else carnetRequisitoire(x, w, h, Z, p)
    })
  }

  const ligne = (x, Z, texte, sous, y, w, pris, action, H = 64) => {
    x.fillStyle = pris ? '#fff6dd' : 'rgba(255,248,222,.6)'; x.fillRect(40, y, w, H)
    x.strokeStyle = pris ? SANG : 'rgba(42,28,18,.25)'; x.lineWidth = pris ? 4 : 2; x.strokeRect(40, y, w, H)
    mono(x, 18); const ls = sous ? x.measureText(sous).width + 16 : 0
    if (sous) { x.fillStyle = '#6a5a3a'; x.fillText(sous, 40 + w - ls, y + H / 2 + 6) }
    x.fillStyle = NOIR; let px = Math.min(31, H * .72); do fell(x, --px); while (x.measureText(texte).width > w - ls - 34 && px > 14)
    x.fillText(texte, 56, y + H / 2 + px * .32)
    Z.push([40, y, w, H, action])
    return y + H + 6
  }
  const bouton = (x, Z, texte, bx, by, bw, action, { creux = false } = {}) => {
    x.fillStyle = creux ? 'rgba(42,28,18,.08)' : OR; x.fillRect(bx, by, bw, 60)
    x.strokeStyle = NOIR; x.lineWidth = 2; x.strokeRect(bx, by, bw, 60)
    x.fillStyle = creux ? NOIR : '#1d1206'; fell(x, 30, true); x.textAlign = 'center'; x.fillText(texte, bx + bw / 2, by + 40); x.textAlign = 'left'
    Z.push([bx, by, bw, 60, action])
    return by + 70
  }

  function carnetConstats(x, w, h, Z, p) {
    const cw = (w - 100) * .56
    let y = 112
    fell(x, 34); x.fillStyle = NOIR; x.fillText('Ce que vous avez relevé', 40, y + 14); y += 34
    if (!p.constats.length) { mono(x, 21); x.fillStyle = '#6d5c3c'; x.fillText('Rien encore. Fouillez, et lisez les dossiers.', 40, y + 24); y += 40 }
    const tous = [...aRapprocher(p), ...p.deductions], H = Math.min(64, (h - y - 24) / Math.max(1, tous.length) - 6)   // tout tient toujours sur la page
    for (const id of [...choisis]) if (!tous.includes(id)) choisis.delete(id)
    for (const id of tous) {
      const est = p.deductions.includes(id)
      y = ligne(x, Z, titre(id), est ? 'déduction' : sourceDe(p.affaire, id) === 'piece' ? 'sur place' : 'aux archives', y, cw, choisis.has(id), { cocher: id }, H)
    }
    // colonne de droite : rapprocher
    const rx = 40 + cw + 30, rw = w - 70 - rx
    fell(x, 34); x.fillStyle = NOIR; x.fillText('Rapprocher', rx, 126)
    mono(x, 20); x.fillStyle = '#6d5c3c'
    ecrire(x, choisis.size < 2 ? 'Cochez deux constats ou plus, puis présentez-les.' : `${choisis.size} éléments retenus.`, rx, 160, rw, 28)
    let by = 214
    if (choisis.size >= 2) by = bouton(x, Z, 'Présenter au carnet', rx, by, rw, { presenter: 1 })
    by = bouton(x, Z, 'Un conseil', rx, by, rw, { conseil: 1 }, { creux: true })
    if (verdict) { mono(x, 21); x.fillStyle = NOIR; x.fillStyle = 'rgba(42,28,18,.08)'; x.fillRect(rx, by + 10, rw, h - by - 50); x.fillStyle = NOIR; ecrire(x, verdict, rx + 14, by + 46, rw - 28, 28) }
  }

  function carnetArchives(x, w, h, Z, p) {
    if (dossier) {
      const im = images[dossier.id] || (images[dossier.id] = jeu.pieceArchive(dossier.type, p.affaire.id))
      const lu = (dossier.donne || []).every(c => p.constats.includes(c))
      fell(x, 36); x.fillStyle = NOIR; x.fillText(dossier.nom, 40, 130)
      const H = h - 240, L = H * im.width / im.height
      x.drawImage(im, 40, 150, L, H)
      let by = 150
      if (!lu) by = bouton(x, Z, 'Noter au carnet', 60 + L, by, w - 100 - L, { noter: dossier })
      bouton(x, Z, 'Remettre au rayon', 60 + L, by, w - 100 - L, { dossier: null }, { creux: true })
      return
    }
    fell(x, 34); x.fillStyle = NOIR; x.fillText('Les dossiers de l’enquête', 40, 130)
    let y = 158; const ro = p.affaire.role; if (ro) { mono(x, 19); x.fillStyle = '#6d5c3c'; const l = lignes(x, `${ro.qui} ${ro.pourquoi}`, w - 80); l.forEach((t, k) => x.fillText(t, 40, y + 4 + k * 25)); y += l.length * 25 + 8 }
    const H = Math.min(64, (h - y - 16) / p.affaire.documents.length - 6)
    for (const d of p.affaire.documents) {
      const lu = (d.donne || []).every(c => p.constats.includes(c))
      y = ligne(x, Z, d.nom, lu ? 'déjà lu' : 'à lire', y, w - 80, false, { dossier: d }, H)
    }
  }

  function carnetDeductions(x, w, h, Z, p) {
    fell(x, 34); x.fillStyle = NOIR; x.fillText('Ce qui tient debout', 40, 130)
    let y = 158
    if (!p.deductions.length) { mono(x, 21); x.fillStyle = '#6d5c3c'; x.fillText('Le carnet est vierge. Rapprochez d’abord vos constats.', 40, y + 10) }
    const H = Math.min(150, (h - y - 20) / Math.max(1, p.deductions.length) - 8)
    for (const id of p.deductions) {
      const d = p.affaire.deductions.find(q => q.id === id)
      x.fillStyle = 'rgba(255,248,222,.7)'; x.fillRect(40, y, w - 80, H)
      x.fillStyle = d.estSynthese ? OR : SANG; x.fillRect(40, y, 6, H)
      x.fillStyle = NOIR; fell(x, 29); x.fillText(d.titre, 60, y + 31)
      let px = 21, l; do { mono(x, --px); l = lignes(x, d.texte, w - 130) } while (l.length * px * 1.2 > H - 46 && px > 12)
      l.forEach((t, k) => x.fillText(t, 60, y + 56 + k * px * 1.2)); y += H + 8
    }
  }

  function carnetRequisitoire(x, w, h, Z, p) {
    if (!requisitoireOuvert(p)) {
      fell(x, 34); x.fillStyle = NOIR; x.fillText('Le juge ne vous recevra pas encore', 40, 136)
      mono(x, 21); x.fillStyle = '#6d5c3c'; ecrire(x, 'Il manque au moins une déduction pour soutenir chaque point de l’accusation.', 40, 178, w - 80, 30)
      return
    }
    const q = p.affaire.requisitoire.find(k => !p.reponses[k.id]) || p.affaire.requisitoire[0]
    fell(x, 34); x.fillStyle = NOIR; ecrire(x, q.question, 40, 136, w - 80, 42)
    let y = 230
    for (const o of q.options) {
      const signee = p.reponses[q.id] === o.id
      x.fillStyle = signee ? '#4a7a3a' : 'rgba(42,28,18,.06)'; x.fillRect(40, y, w - 80, 72)
      x.strokeStyle = 'rgba(42,28,18,.3)'; x.lineWidth = 2; x.strokeRect(40, y, w - 80, 72)
      x.fillStyle = signee ? '#f4f0dc' : NOIR; mono(x, 26); ecrire(x, o.texte, 58, y + (x.measureText(o.texte).width > w - 120 ? 30 : 44), w - 120, 30)
      if (!p.reponses[q.id] && !p.fini) Z.push([40, y, w - 80, 72, { repondre: [q.id, o.id] }])
      y += 82
    }
    const max = DIFFICULTES[p.difficulte].essais
    mono(x, 20); x.fillStyle = '#6d5c3c'; x.fillText(p.fini ? '' : `Vous pouvez vous tromper encore ${Math.max(0, max - p.erreurs)} fois.`, 40, y + 28)
    if (verdict) { mono(x, 21); x.fillStyle = NOIR; ecrire(x, verdict, 40, y + 66, w - 80, 28) }
  }

  /* ---------- actions du carnet ---------- */
  function agirCarnet(zone) {
    const a = zone?.[4]
    const p = jeu.partie(); if (!p || !a) return
    if (a.faire) { a.faire(); return }
    if (a.onglet === 'fermer') { pCarnet.o.visible = false; verdict = ''; sons.page(); return }
    if (a.onglet) { onglet = a.onglet; dossier = null; verdict = ''; sons.page() }
    else if (a.cocher) { choisis.has(a.cocher) ? choisis.delete(a.cocher) : choisis.add(a.cocher); sons.survol() }
    else if (a.presenter) {
      const r = presenter(p, [...choisis]); verdict = r.texte
      if (r.etat === 'etablie') { choisis.clear(); sons.indice(); jeu.deduit(r.deduction) } else sons.erreur()
    } else if (a.conseil) { verdict = jeu.conseil(); sons.page() }
    else if ('dossier' in a) { dossier = a.dossier; sons.page(); if (dossier) jeu.lire?.(dossier) }
    else if (a.noter) { for (const c of a.noter.donne) { const n = relever(p, c); if (n) jeu.note(n) } dossier = null; onglet = 'constats'; sons.indice() }
    else if (a.repondre) {
      const [qi, oi] = a.repondre, q = p.affaire.requisitoire.find(k => k.id === qi), o = q.options.find(k => k.id === oi)
      const r = repondre(p, qi, oi); verdict = r.texte; r.juste ? sons.declic() : sons.erreur()
      jeu.repond(q, o, r.juste)
      if (r.fini) { jeu.fin(r.gagne); return }
    }
    dessinerCarnet()
  }

  /* ---------- viser ---------- */
  const quad = (m, p) => {   // intersection du rayon avec un panneau visible
    if (!p.o.visible) return null
    m.c.getWorldPosition(ray.ray.origin); ray.ray.direction.set(0, 0, -1).transformDirection(m.c.matrixWorld)
    const h = ray.intersectObject(p.o, false)[0]
    return h ? { u: h.uv.x, v: h.uv.y, d: h.distance, p: h.point, o: p.o } : null
  }
  const lieuVise = m => {
    if (jeu.mode() !== 'jeu') return null
    m.c.getWorldPosition(ray.ray.origin); ray.ray.direction.set(0, 0, -1).transformDirection(m.c.matrixWorld)
    let best = null, bd = CASQUE.portee
    for (const l of jeu.lieux()) {
      if (!jeu.visible(l)) continue
      v.copy(l.p).sub(ray.ray.origin)
      const t = v.dot(ray.ray.direction); if (t < .1 || t > bd) continue
      v2.copy(ray.ray.origin).addScaledVector(ray.ray.direction, t)
      if (v2.distanceTo(l.p) < CASQUE.zone) { bd = t; best = l }
    }
    return best
  }

  function presser(m) {
    if (!g.visible) return
    const qc = quad(m, pCarnet); if (qc) { agirCarnet(pCarnet.viser(qc.u, qc.v)); vibrer(m, .4, 25); return }
    if (jeu.mode() === 'examen') {
      const qo = quad(m, pOutils), z = qo && pOutils.viser(qo.u, qo.v)?.[4]
      if (z) {
        vibrer(m, .4, 25)
        if (z.reposer) { jeu.fermerExamen(); sons.prendre() } else { choix[z.choix]?.bouton.click(); dessinerOutils() }
        return
      }
      const qe = quad(m, pExamen)
      if (qe) { jeu.examen.bas({ clientX: qe.u * innerWidth, clientY: (1 - qe.v) * innerHeight }); m.surExamen = true; vibrer(m, .3, 20) }
      return
    }
    if (m.pointe) { pCarnet.o.visible = false; jeu.allerA(m.pointe); vibrer(m, .6, 50); sons.survol() }
  }
  function relacher(m) { if (m.surExamen) { jeu.examen.haut(); m.surExamen = false } }
  const basculerCarnet = () => {
    if (page || jeu.mode() !== 'jeu' || !jeu.partie()) return
    pCarnet.o.visible = !pCarnet.o.visible; sons.page()
    if (pCarnet.o.visible) { poser(pCarnet, 1.05, -.05); dessinerCarnet() }
  }
  /** A ou X : le carnet. B ou Y : reposer l'objet, refermer le carnet. */
  function boutons() {
    for (const m of mains) {
      const b = m.source?.gamepad?.buttons, a = !!b?.[4]?.pressed, r = !!b?.[5]?.pressed
      if (a && !m.a) basculerCarnet()
      if (r && !m.b) { if (jeu.mode() === 'examen') { jeu.fermerExamen(); sons.prendre() } else if (!page) pCarnet.o.visible = false }
      m.a = a; m.b = r
    }
  }

  /* ---------- déplacement ---------- */
  let cran = 0
  function sticks(dt) {
    const s = renderer.xr.getSession(); if (!s) return
    let ax = 0, az = 0, tourne = 0
    for (const src of s.inputSources) {
      const a = src.gamepad?.axes; if (!a) continue
      const x = a.length > 2 ? a[2] : a[0], y = a.length > 3 ? a[3] : a[1]
      if (src.handedness === 'right') { if (Math.abs(x) > CASQUE.mort) tourne = x }
      else { if (Math.abs(x) > CASQUE.mort) ax += x; if (Math.abs(y) > CASQUE.mort) az += y }
    }
    if (tourne) { if (!cran) { tourner(-Math.sign(tourne) * CASQUE.cran * Math.PI / 180); cran = 1 } } else cran = 0
    if (ax || az) {
      // devant = là où l'on regarde ; à droite = perpendiculaire
      camera.getWorldDirection(v); const a = Math.atan2(v.x, v.z), k = CASQUE.marche * dt, S = Math.sin(a), C = Math.cos(a)
      jeu.avancer((-S * az - C * ax) * k, (-C * az + S * ax) * k)
    }
  }
  /** Pivoter sur place : le monde tourne autour de la tête, pas autour du centre de la pièce réelle. */
  function tourner(a) {
    tete.setFromMatrixPosition(camera.matrixWorld); const x = tete.x - socle.position.x, z = tete.z - socle.position.z, S = Math.sin(a), C = Math.cos(a)
    socle.rotation.y += a; jeu.avancer(x - (x * C + z * S), z - (z * C - x * S))
  }

  /* ---------- la boucle ---------- */
  let avantMode = '', aPoser = null, images_ = 0
  return {
    get actif() { return g.visible },
    entrer() {
      g.visible = true; images_ = 0; onglet = 'constats'; dossier = null; verdict = ''; choisis.clear(); page = null
      pCarnet.o.visible = false; majHud()
    },
    sortir() { g.visible = false; page = null; pCarnet.o.visible = pExamen.o.visible = pOutils.o.visible = false },
    /** Nouvelle partie : le carnet repart de zéro. */
    neuf(lacet = 0) { socle.rotation.y = lacet; choisis.clear(); page = null; dossier = null; verdict = ''; onglet = 'constats'; pCarnet.o.visible = false },
    dire(t, ms) { dit = t; ditFin = performance.now() + ms; majHud() },
    consigne(t) { consigne = t; majHud() },
    jauge(k) { const q = Math.round(k * 50) / 50; if (q !== jauge) { jauge = q; if (g.visible) dessinerOutils() } },
    choix(l) { choix = l; if (g.visible) dessinerOutils() },
    rafraichir() { if (pCarnet.o.visible) dessinerCarnet() },
    /** Impose une page : `titre`, `texte`, `image` facultative, `actions` [[nom, fonction], …]. null la retire. */
    page(d) {
      if (!d) { page = null; pCarnet.o.visible = false; return }
      const suite = !!page
      page = (x, w, h, Z) => {
        x.fillStyle = NOIR; fell(x, 52); x.fillText(d.titre, 40, 72)
        const im = d.image, H = h - 130, li = im ? Math.min(w * .5, H * im.width / im.height) : 0, X = im ? li + 80 : 40, L = w - X - 40
        if (im) { const hi = li * im.height / im.width; x.drawImage(im, 40, 100 + (H - hi) / 2, li, hi) }
        let px = 46, l; do { fell(x, --px); l = d.texte.split('\n').flatMap(t => lignes(x, t, L)) } while (l.length * px * 1.25 > h - 250 && px > 15)
        x.fillStyle = NOIR; l.forEach((t, k) => x.fillText(t, X, 130 + px + k * px * 1.25))
        d.actions.forEach(([n, f], k) => bouton(x, Z, n, X + k * 250, h - 96, 230, { faire: f }, { creux: k > 0 }))
      }
      if (!suite) aPoser = pCarnet
      pCarnet.o.visible = true; dessinerCarnet()
    },
    ouvrirCarnet: basculerCarnet, panneaux: { pExamen, pOutils, pCarnet, pHud },
    /** La scène change d'une affaire à l'autre : les panneaux suivent. */
    rattacher(s) { s.add(g) },
    maj(dt) {
      if (!g.visible) return
      camera.updateWorldMatrix(true, false)
      if (jeu.mode() === 'examen') { let y = 0; for (const s of renderer.xr.getSession()?.inputSources || []) { const a = s.gamepad?.axes; if (a) { const q = a.length > 3 ? a[3] : a[1]; if (Math.abs(q) > CASQUE.mort) y = q } } if (y) { const m = mains.find(m => m.surExamen), q = m && quad(m, pExamen); jeu.examen.zoomer(Math.exp(-y * dt * 1.4), q ? q.u * innerWidth : undefined, q ? (1 - q.v) * innerHeight : undefined) } }   // un stick en avant : la loupe
      sticks(jeu.mode() === 'jeu' ? dt : 0); boutons()
      const mo = jeu.mode(), ex = mo === 'examen'
      if (ex && avantMode !== 'examen') { pCarnet.o.visible = false; poserExamen(); dessinerOutils() }
      avantMode = mo; pExamen.o.visible = pOutils.o.visible = ex
      images_++; if (aPoser && images_ > 4) { poser(aPoser, 1.05, -.05); aPoser = null }   // les premières images n'ont pas encore la vraie position de la tête
      if (aPoser) pCarnet.o.visible = false; else if (page) pCarnet.o.visible = true
      if (dit && performance.now() > ditFin) { dit = ''; majHud() }
      // Les sous-titres suivent le regard avec retard ; pendant un examen ils se tiennent au-dessus du panneau.
      pHud.o.visible = !!(dit || consigne) && !page
      if (ex) accoler(pHud, LX / A / 2 + .19 - hHud)
      else if (pCarnet.o.visible) accoler(pHud, .95 / 2 + .19 - hHud, pCarnet)
      else {
        const o = pHud.o, x = o.position.x, y = o.position.y, z = o.position.z; poser(pHud, 1, -.52)
        const k = Math.exp(-4 * dt); o.position.set(o.position.x + (x - o.position.x) * k, o.position.y + (y - o.position.y) * k, o.position.z + (z - o.position.z) * k)
        o.lookAt(tete.x, tete.y, tete.z)
      }
      for (const m of mains) {
        const q = quad(m, pCarnet) || quad(m, pOutils) || quad(m, pExamen), qe = m.surExamen && quad(m, pExamen)
        if (qe) jeu.examen.bouge({ clientX: qe.u * innerWidth, clientY: (1 - qe.v) * innerHeight })
        const l = q ? null : lieuVise(m)
        if (l !== m.pointe) { m.pointe = l; if (l) vibrer(m, .25, 18) }
        m.l.material.color.set(l || q ? '#8affb0' : '#ffd88a')
        m.l.scale.z = q ? q.d : l ? l.p.distanceTo(m.c.getWorldPosition(v)) : 3
        m.point.visible = !!q; if (q) { m.point.position.copy(q.p); m.point.quaternion.copy(q.o.quaternion) }
      }
    },
    /** L'examen est une seconde scène : on la dessine dans une image, qui sert de texture au panneau. */
    dessinerExamen(dt) {
      if (!g.visible || jeu.mode() !== 'examen') return
      // En pleine session, three.js dessine tout à travers les yeux du casque : on le suspend le temps
      // de photographier la scène de l'examen avec sa propre caméra.
      const a = renderer.getRenderTarget(), xr = renderer.xr.enabled
      renderer.xr.enabled = false
      renderer.setRenderTarget(rt); renderer.setClearColor('#0b0909', 1); renderer.clear(); jeu.examen.redimensionner(A)
      jeu.examen.dessinerVers(dt)
      renderer.setRenderTarget(a); renderer.xr.enabled = xr
    },
    mains, rt,
  }
}
