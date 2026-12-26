// Palais mental : les quatre indices grandeur nature sur guéridons, manipulés aux manettes du casque.
import * as THREE from 'three'
import { tiroir, livreOuvert, bouton, boue, botteMarquee, texture } from './objets.js'
import { toile, ecrire, papier } from './dessins.js'
import { preuve, INDICES, TRAITS, hasard } from './enquete.js'
import { sons } from './son.js'

/* RÉGLAGES DE TOLÉRANCE (mètres et degrés : plus grand = plus facile) */
const PRISE = .24, RETOURNE = 125, FUSION = .10, FOUILLE = .07, BOTTE = { ecart: .14, angle: 35 }
const PANNEAU = [0, 1.78, -1.05]   // place du panneau de texte : largeur, hauteur, profondeur

export function creerPalais({ renderer, scene, socle, camera, fab, etat, trouver, accuser, dire, rejouer }) {
  const g = new THREE.Group(); g.visible = false; scene.add(g)
  const v = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Quaternion(), ray = new THREE.Raycaster(), e = new THREE.Euler()
  const monde = o => o.getWorldPosition(new THREE.Vector3())
  let objs = null, contenu = null, noms = [], message = '', t = 0
  const mains = [0, 1].map(i => {
    const c = renderer.xr.getController(i); socle.add(c)
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1.6)]), new THREE.LineBasicMaterial({ color: '#ffd88a', transparent: true, opacity: .6 }))
    const gant = new THREE.Mesh(new THREE.CapsuleGeometry(.022, .07, 4, 10), new THREE.MeshStandardMaterial({ color: '#2b1c14', roughness: .7 })); gant.rotation.x = Math.PI / 2; gant.position.z = .035; c.add(l, gant)
    const m = { c, l, source: null, tenu: null }
    c.addEventListener('connected', x => { m.source = x.data }); c.addEventListener('disconnected', () => { m.source = null; lacher(m) })
    c.addEventListener('squeezestart', () => saisir(m)); c.addEventListener('squeezeend', () => lacher(m)); c.addEventListener('selectstart', () => presser(m)); return m
  })
  const vibrer = (m, f, ms) => { try { m.source?.gamepad?.hapticActuators?.[0]?.pulse(f, ms) } catch { /* sans vibration */ } }
  const panneau = (l, h, pl, ph) => { const c = toile(pl, ph, () => {}), x = texture(c), o = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: x, toneMapped: false, transparent: true })); return { o, dessiner(f) { f(c.getContext('2d'), pl, ph); x.needsUpdate = true } } }
  const hud = panneau(1.15, .42, 1150, 420), tableau = panneau(1.5, 1.05, 1500, 1050); hud.o.position.set(...PANNEAU); tableau.o.position.set(1.62, 1.5, -.35); tableau.o.rotation.y = -1.15; g.add(hud.o, tableau.o)

  function preparer() {
    if (contenu) { g.remove(contenu); contenu.traverse(o => o.geometry?.dispose()) }
    contenu = new THREE.Group(); g.add(contenu); noms = []; const a = etat.affaire
    const table = (x, z, h, r = .17) => { const b = fab.constructeur(3, .4), bo = fab.mat('bois_sombre', { planche: 9 }), la = fab.mat('laiton'); b.cyl(bo, r, .025, 0, h - .013, 0, { seg: 32 }); b.tore(la, r, .005, 0, h - .013, 0, { vers: 'y+', seg: 36, seg2: 6 }); b.cyl(bo, .022, h - .05, 0, h / 2, 0, { seg: 12 }); b.cyl(bo, .13, .03, 0, .015, 0, { seg: 24 }); const o = b.fin('gueridon'); o.position.set(x, 0, z); contenu.add(o) }
    const T1 = tiroir(fab); T1.scale.setScalar(.72); T1.position.set(-.2, .97, -.55); table(-.2, -.55, .92, .2)
    const L = livreOuvert(fab); L.scale.setScalar(.8); L.position.set(.27, .935, -.5); table(.27, -.5, .92, .2); const F = L.userData.fragment; contenu.add(T1, L); L.updateMatrixWorld(true); contenu.attach(F); F.position.set(.62, .96, -.25); F.rotation.z = .8; table(.62, -.25, .94, .1)
    const cendres = new THREE.Group(); { const geo = new THREE.SphereGeometry(.2, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), P = geo.attributes.position, r = hasard(a.graine); for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * .28 + r() * .004); geo.computeVertexNormals(); const tx = texture(toile(256, 256, (x, w) => { x.fillStyle = '#4c4744'; x.fillRect(0, 0, w, w); for (let i = 0; i < 5000; i++) { const k = 30 + Math.random() * 130 | 0; x.fillStyle = `rgba(${k},${k},${k},.35)`; x.fillRect(Math.random() * w, Math.random() * w, 2, 2) } })); cendres.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tx, roughness: 1 }))) }
    cendres.position.set(-.66, .89, -.32); contenu.add(cendres); table(-.66, -.32, .89, .23); const point = new THREE.Object3D(); point.position.set(a.foyer[0] * .2, .03, a.foyer[1] * .3); cendres.add(point); const bt = bouton(a.preuves.bouton, .035); bt.visible = false; contenu.add(bt)
    const gabarit = boue(a.preuves.semelle, .3, .46, a.graine); gabarit.rotation.x = -Math.PI / 2; gabarit.position.set(.95, .02, -.05); gabarit.material.uniforms.uL.value.set(1.3, .8, .4); gabarit.material.uniforms.amb.value = .35; contenu.add(gabarit)
    const types = Object.keys(TRAITS.semelle.valeurs), bottes = types.map((x, i) => { const b = botteMarquee(fab, x, ['#1c1612', '#3a2616', '#2a2a2c', '#4a3422'][i]); b.position.set(.86 + i * .15, .5, -.62); b.userData = { type: x, depart: b.position.clone() }; contenu.add(b); return b }); { const b = fab.constructeur(2, .5), bo = fab.mat('bois_sombre', { axe: 'x', planche: 9 }); b.boite(bo, .68, .03, .36, 0, .485, 0, { r: .006 }); for (const s of [-1, 1]) b.boite(bo, .03, .47, .32, s * .3, .235, 0, { r: .005 }); const o = b.fin('etagere'); o.position.set(1.085, 0, -.56); contenu.add(o) }
    objs = { T1, L, F, cendres, point, bt, gabarit, bottes, retourne: false, ouvert: 0, colle: 0 }; actualiser()
  }
  const saisissables = () => objs ? [!etat.trouves.includes(1) && objs.T1, !objs.colle && objs.F, ...(etat.trouves.includes(4) ? [] : objs.bottes)].filter(Boolean) : []
  const proche = (m, d = PRISE) => { m.c.getWorldPosition(v); let b = null; for (const o of saisissables()) { o.getWorldPosition(v2); if (o.userData.type) v2.y += .12; const k = v.distanceTo(v2); if (k < d) { d = k; b = o } } return b }
  function saisir(m) { if (!g.visible || m.tenu) return; const o = proche(m); if (!o) return; for (const n of mains) if (n.tenu === o) n.tenu = null; m.c.attach(o); m.tenu = o; sons.prendre(); vibrer(m, .5, 40) }
  function lacher(m) { const o = m.tenu; if (!o) return; m.tenu = null; contenu.attach(o); if (o.userData.type) poserBotte(m, o); if (o.position.y < .02) o.position.y = .05 }
  function poserBotte(m, b) {
    if (etat.trouves.includes(4)) return
    const but = objs.gabarit.position; b.getWorldQuaternion(q); e.setFromQuaternion(q, 'YXZ'); const pres = Math.hypot(b.position.x - but.x, b.position.z - but.z) < BOTTE.ecart && b.position.y < .3; if (!pres) return
    // L'empreinte est orientée dans l'axe de la pièce ; une botte posée tête-bêche compte aussi.
    const lac = Math.abs(THREE.MathUtils.radToDeg(Math.atan2(Math.sin(e.y), Math.cos(e.y)))), droit = Math.min(lac, 180 - lac) < BOTTE.angle && Math.abs(THREE.MathUtils.radToDeg(e.x)) < 45 && Math.abs(THREE.MathUtils.radToDeg(e.z)) < 45
    if (!droit) return dire('Holmes', 'Redressez la botte, pointe dans l’axe de l’empreinte.')
    if (b.userData.type === etat.affaire.preuves.semelle) { b.position.set(but.x, .02, but.z - .03); b.quaternion.identity(); vibrer(m, 1, 160); trouver(4) } else { sons.erreur(); vibrer(m, .8, 300); b.position.copy(b.userData.depart); b.quaternion.identity(); dire('Holmes', 'Le motif ne concorde pas. Regardez sous les autres semelles.') }
  }
  function presser(m) {
    if (!g.visible) return
    if (etat.fini) { if (performance.now() - etat.finA > 2500) rejouer(); return }
    m.c.getWorldPosition(ray.ray.origin); ray.ray.direction.set(0, 0, -1).transformDirection(m.c.matrixWorld)
    const h = noms.length && ray.intersectObjects(noms.map(n => n.o))[0]; if (h) { const n = noms.find(x => x.o === h.object); if (n && accuser(n.nom) === false) { g.remove(n.o); noms = noms.filter(x => x !== n) } else if (etat.fini) { noms.forEach(x => g.remove(x.o)); noms = [] } return }
    if (!objs) return
    if (!etat.trouves.includes(1) && objs.retourne && !objs.ouvert && ray.intersectObject(objs.T1.userData.platine, true)[0]) { objs.ouvert = .001; objs.T1.userData.billet.visible = true; sons.declic(); vibrer(m, .8, 60); return }
    if (!etat.trouves.includes(3) && ray.ray.origin.distanceTo(monde(objs.point)) < FOUILLE) { objs.bt.position.copy(monde(objs.point)); contenu.worldToLocal(objs.bt.position); objs.bt.visible = true; objs.monte = .001; vibrer(m, 1, 180); trouver(3) }
  }
  function accusation() { noms.forEach(n => g.remove(n.o)); noms = etat.affaire.suspects.map((s, i) => { const p = panneau(.52, .12, 780, 180); p.dessiner((x, w, h) => { x.fillStyle = '#e9dab2'; x.fillRect(0, 0, w, h); x.drawImage(etat.tetes[s.nom], 6, 6, 168, 168); x.fillStyle = '#2a1c12'; x.font = '62px "IM Fell English",serif'; x.fillText(s.nom, 196, 110, 566) }); p.o.position.set(i % 2 ? .29 : -.29, 1.44 - (i >> 1) * .15, -.86); p.nom = s.nom; g.add(p.o); return p }) }
  function ecrireHud() { hud.dessiner((x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(14,10,16,.88)'; x.fillRect(0, 0, w, h); x.font = '44px "IM Fell English SC",serif'; x.textAlign = 'center'; ['i', 'ii', 'iii', 'iv'].forEach((n, i) => { const k = etat.trouves.includes(i + 1); x.fillStyle = k ? '#e9dab2' : '#3a3038'; x.fillRect(w / 2 - 170 + i * 90, 26, 70, 78); x.fillStyle = k ? '#b5372f' : '#8f8265'; x.fillText(n, w / 2 - 135 + i * 90, 78) }); x.fillStyle = '#efe3c4'; x.font = '45px "IM Fell English",serif'; ecrire(x, message || 'Retournez le tiroir, recollez la page, fouillez les cendres, comparez les bottes.', w / 2, 178, w - 90, 56) }) }
  function actualiser() {
    if (!etat.affaire) return
    ecrireHud(); tableau.dessiner((x, w, h) => {
      papier(x, w, h, '#e9dab2'); x.fillStyle = '#2a1c12'; x.font = '60px "IM Fell English",serif'; x.fillText('Constats', 50, 82); x.font = '32px "IM Fell English",serif'
      INDICES.forEach((i, k) => { const o = etat.trouves.includes(i.n); x.fillStyle = o ? '#b5372f' : '#8a764e'; x.fillText(`${i.lieu} : ${o ? preuve(etat.affaire, i.n).court : 'rien encore'}`, 50 + (k % 2) * 720, 136 + (k >> 1) * 46) })
      const S = etat.affaire.suspects, col = S.length > 4 ? 3 : 2, cw = (w - 80) / col, ch = 800 / Math.ceil(S.length / col)
      S.forEach((s, k) => { const X = 50 + (k % col) * cw, Y = 236 + Math.floor(k / col) * ch, q = col === 3 ? 96 : 130; x.drawImage(etat.tetes[s.nom], X, Y, q, q); x.fillStyle = '#2a1c12'; x.font = `${col === 3 ? 34 : 42}px "IM Fell English",serif`; x.fillText(s.nom, X + q + 14, Y + 36, cw - q - 24); x.font = `${col === 3 ? 21 : 24}px "Courier Prime",monospace`; let y = Y + (col === 3 ? 122 : 68); const lx = col === 3 ? X : X + q + 14, lw = col === 3 ? cw - 22 : cw - q - 30; if (etat.duo) ecrire(x, 'Dossier chez Watson.', lx, y, lw, 28); else for (const i of INDICES) y = ecrire(x, TRAITS[i.trait].valeurs[s.traits[i.trait]].dossier, lx, y, lw, col === 3 ? 25 : 28) + 6 })
    })
  }
  function maj(temps, dt) {
    if (!objs || !g.visible) return
    t = temps; const o = objs
    for (const m of mains) { const p = m.tenu ? null : proche(m); if (p !== m.pres) { m.pres = p; if (p) vibrer(m, .3, 25) } m.l.material.color.set(p ? '#8affb0' : '#ffd88a') }
    if (!etat.trouves.includes(1)) { o.T1.getWorldQuaternion(q); v.set(0, 1, 0).applyQuaternion(q); const ang = THREE.MathUtils.radToDeg(v.angleTo(v2.set(0, 1, 0))); if (!o.retourne && ang > RETOURNE) { o.retourne = true; dire('Holmes', 'Une platine de laiton, sous le tiroir. Visez-la et pressez la gâchette.') } }
    if (o.ouvert && o.ouvert < 1) { o.ouvert = Math.min(1, o.ouvert + dt); o.T1.userData.trappe.rotation.x = o.ouvert * 1.9; if (o.ouvert === 1) trouver(1) }
    if (!o.colle) { v.copy(o.L.userData.ancrage); o.L.localToWorld(v); if (o.F.getWorldPosition(v2).distanceTo(v) < FUSION) { for (const m of mains) if (m.tenu === o.F) { m.tenu = null; vibrer(m, .9, 120) } o.L.attach(o.F); o.colle = 1; sons.page(); trouver(2) } } else { o.F.position.lerp(o.L.userData.ancrage, 1 - Math.exp(-8 * dt)); o.F.quaternion.slerp(q.setFromEuler(e.set(-Math.PI / 2, 0, 0)), 1 - Math.exp(-8 * dt)) }
    if (!etat.trouves.includes(3)) { const p = monde(o.point); for (const m of mains) { const d = m.c.getWorldPosition(v).distanceTo(p); if (d < .26) { m.vib = (m.vib || 0) - dt; if (m.vib <= 0) { const k = 1 - d / .26; m.vib = .07; vibrer(m, k * k, 60); if (Math.random() < .3) sons.chaud(k) } } } }
    if (o.monte && o.monte < 1) { o.monte = Math.min(1, o.monte + dt * .9); o.bt.position.y += dt * .3 * (1 - o.monte); o.bt.rotation.y = (1 - o.monte) * 9 }
  }
  return { preparer, actualiser, accusation, maj, dire(x) { message = x; if (g.visible) ecrireHud() }, entrer() { g.visible = true; actualiser() }, sortir() { g.visible = false; for (const m of mains) lacher(m); socle.position.set(0, 0, 0) }, get objets() { return objs }, get noms() { return noms }, mains }
}
