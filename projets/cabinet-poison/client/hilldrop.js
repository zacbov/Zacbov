// 39 Hilldrop Crescent, Londres, juillet 1910 : le salon rose de Belle Elmore, sa chambre, la cave à charbon,
// et derrière, l'office où Willcox et Spilsbury ont posé leurs tables, puis l'arrière-cuisine où grésille un poste de TSF.
import * as THREE from 'three'
import FAB from './fabrique.js'
import { eclairer, LUMIERE, DECOUPE } from './lumiere.js'
import { imageSuivante } from './verrerie.js'
import { avancerFlammes } from './flammes.js'
import { lampe, feuille, encrier, microscope, balance, fauteuil, portoirFlacons, flacon } from './mobilier.js'
import { matieresPretes, livre, matiereLivres } from './livres.js'
import { etagereBois, chaisePaille, litFer } from './mobilier33.js'
import { flacon40, soucoupe, chevet } from './mobilier40.js'
import { tabouretPiano, applique, pianoDroit, gramophone, commode, posteTSF, tasCharbon, fouille, affiche, carteAtlantique } from './mobilier10.js'
import { ecriture, etiquette, champ, planchesPretes } from './planches.js'
import { facade, tapisPersan } from './peintures.js'
import { outils, circulation, V3 } from './batir.js'
import carteCuite from './cuit/crippen/murs.webp'
import sommetsCuits from './cuit/crippen/meubles.bin'

/* RÉGLAGES DU RENDU — exposition : luminosité générale (0,8 sombre à 1,6 claire) ; poussieres : particules en suspension */
export const RENDU = { exposition: 1.15, poussieres: 130 }

/* LES SOURCES, telles que Blender les calcule. Toute modification demande de recuire (SCENE=crippen). */
export const SOURCES = {
  ciel:   { couleur: '#cfd8e2', force: 330 },                // un ciel blanc sur Holloway
  rayon:  { couleur: '#ffe0b4', force: 380 },                // le soleil de juillet, à travers la suie
  gaz:    { couleur: '#ffca8a', force: 42, rayon: .06 },     // les appliques à gaz du salon et de la chambre
  labo:   { couleur: '#ffdcae', force: 46, rayon: .06 },
  cave:   { couleur: '#ffb874', force: 78, rayon: .07 },     // deux lampes à pétrole : sur la caisse, et au ras des briques
  poste:  { couleur: '#ffd09a', force: 58, rayon: .06 },
}

/* LE PLAN — trois pièces en enfilade d'ouest en est ; l'office et le poste, au sud. */
export const PLAN = {
  chambre: { x0: -5.1, x1: -1.7, z0: -1.9, z1: 1.9 },
  salon:   { x0: -1.7, x1: 2.1, z0: -1.9, z1: 1.9 },
  cave:    { x0: 2.1, x1: 5.0, z0: -1.9, z1: 1.9 },
  labo:    { x0: -1.7, x1: 2.1, z0: 1.9, z1: 5.0 },
  poste:   { x0: 2.1, x1: 5.0, z0: 1.9, z1: 5.0 },
  plafond: 2.7,
}
const PORTES = [
  { axe: 'z', fixe: -1.7, c: .95, l: .95 }, { axe: 'z', fixe: 2.1, c: .95, l: .95 }, { axe: 'x', fixe: 1.9, c: .20, l: 1.0 }, { axe: 'z', fixe: 2.1, c: 3.05, l: .95 },
]
const ZONES = (({ plafond, ...z }) => z)(PLAN)

export const matieres = () => Promise.all([planchesPretes, matieresPretes()])

export function construireHilldrop(renderer, { qualite = 'haute' } = {}) {
  const basse = qualite === 'basse', H = PLAN.plafond
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1c2026')
  const fab = FAB.creer(THREE, basse ? { qualite: 'basse' } : {}), reperes = {}, anims = []
  let cuite = null
  LUMIERE.flamme = .025; LUMIERE.foyer = 0; DECOUPE.carte = 1536   // le gaz tremble à peine
  const M = (n, o) => fab.mat(n, { espace: 'monde', ...o })
  const { plan, poser, pose, sol, plafond, cloison, colliders, boites } = outils(scene, fab, H)
  const placer = (o, x, y, z, rx = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); return o }
  const mettre = (o, x, y, z, ry = 0) => { placer(o, x, y, z, 0, ry); scene.add(o); return o }
  const CH = PLAN.chambre, S = PLAN.salon, K = PLAN.cave, LA = PLAN.labo, PO = PLAN.poste

  /* ---------- sols, plafonds, murs ---------- */
  const plancher = M('bois', { couleur: '#5a3a26', axe: 'x', planche: .14, etat: .5 })
  const pave = M('carrelage', { couleur: '#7c5342', couleur2: '#6a4436', carreau: .22, etat: .35 })
  const tomettes = M('carrelage', { couleur: '#b9ad98', couleur2: '#5d4a42', carreau: .30, etat: .2 })
  const platre = M('beton', { couleur: '#cbc0aa', etat: .25, echelle: .06, salete: .30, usure: .25, rouille: .03 })
  const suie = M('beton', { couleur: '#6f665a', etat: .6, echelle: .07, salete: .8, usure: .5, rouille: .08 }), brique = M('brique', { couleur: '#7a4a38', couleur2: '#847a6c', etat: .6 })
  const creme = M('beton', { couleur: '#b9b194', etat: .3, echelle: .06, salete: .4, usure: .3, rouille: .04 })
  // Cora tenait au rose : elle croyait que le vert portait malheur
  const rose = M('damas', { couleur: '#8d5058', couleur2: '#c79a92', motif: .15, etat: .3 })
  const rosePale = M('damas', { couleur: '#a8777a', couleur2: '#d2b4a6', motif: .12, etat: .35 })
  sol(CH, plancher); sol(S, plancher); sol(K, pave); sol(LA, tomettes); sol(PO, tomettes)
  for (const p of [CH, S, LA, PO]) plafond(p, platre); plafond(K, suie)

  const F = { mur: 'nord', x: .20, z: S.z0, w: 1.25, y: .75, h: 1.70 }, F2 = { x: CH.x0, z: .95, w: .85, y: .95, h: 1.30 }
  const [P1, P2, P3, P4] = PORTES.map(p => ({ c: p.c, l: p.l, y1: 2.06 }))
  cloison(rosePale, 'z', CH.x0, CH.z0, CH.z1, Math.PI / 2, [{ c: F2.z, l: F2.w, y0: F2.y, y1: F2.y + F2.h }])
  cloison(rosePale, 'x', CH.z0, CH.x0, CH.x1, 0); cloison(rosePale, 'x', CH.z1, CH.x0, CH.x1, Math.PI); cloison(rosePale, 'z', CH.x1 - .04, CH.z0, CH.z1, -Math.PI / 2, [P1])
  cloison(rose, 'z', S.x0 + .04, S.z0, S.z1, Math.PI / 2, [P1]); cloison(rose, 'z', S.x1 - .04, S.z0, S.z1, -Math.PI / 2, [P2])
  cloison(rose, 'x', S.z0, S.x0, S.x1, 0, [{ c: F.x, l: F.w, y0: F.y, y1: F.y + F.h }]); cloison(rose, 'x', S.z1 - .04, S.x0, S.x1, Math.PI, [P3])
  cloison(brique, 'z', K.x0 + .04, K.z0, K.z1, Math.PI / 2, [P2]); cloison(brique, 'z', K.x1, K.z0, K.z1, -Math.PI / 2); cloison(brique, 'x', K.z0, K.x0, K.x1, 0); cloison(brique, 'x', K.z1 - .04, K.x0, K.x1, Math.PI)
  cloison(creme, 'x', LA.z0 + .04, LA.x0, LA.x1, 0, [P3]); cloison(creme, 'x', LA.z1, LA.x0, LA.x1, Math.PI); cloison(creme, 'z', LA.x0, LA.z0, LA.z1, Math.PI / 2); cloison(creme, 'z', LA.x1 - .04, LA.z0, LA.z1, -Math.PI / 2, [P4])
  cloison(creme, 'z', PO.x0 + .04, PO.z0, PO.z1, Math.PI / 2, [P4]); cloison(creme, 'z', PO.x1, PO.z0, PO.z1, -Math.PI / 2); cloison(creme, 'x', PO.z0 + .04, PO.x0, PO.x1, 0); cloison(creme, 'x', PO.z1, PO.x0, PO.x1, Math.PI)

  {
    // Chambranles, plinthes, cimaises ; solives apparentes dans la cave
    const b = fab.constructeur(3, .5), bl = fab.mat('peinture_creme', { usure: .18, salete: .35, rouille: 0 }), po = fab.mat('bois_sombre', { axe: 'z', planche: 9, couleur: '#3a2c20', etat: .7 })
    for (const p of PORTES) {
      const T = .13, h = 2.07
      if (p.axe === 'z') { for (const s of [-1, 1]) b.boite(bl, T, h, .06, p.fixe, h / 2, p.c + s * (p.l / 2 + .012), { r: .006 }); b.boite(bl, T, .07, p.l + .14, p.fixe, h + .02, p.c, { r: .006 }) }
      else { for (const s of [-1, 1]) b.boite(bl, .06, h, T, p.c + s * (p.l / 2 + .012), h / 2, p.fixe, { r: .006 }); b.boite(bl, p.l + .14, .07, T, p.c, h + .02, p.fixe, { r: .006 }) }
    }
    const bande = (p, y, h, e, d0 = .04, d1 = .04) => { // une bande horizontale tout autour d'une pièce, interrompue aux portes
      for (const [axe, fixe, n, a0, a1] of [['z', p.x0 + d0, 1, p.z0, p.z1], ['z', p.x1 - d1, -1, p.z0, p.z1], ['x', p.z0, 1, p.x0, p.x1], ['x', p.z1 - .04, -1, p.x0, p.x1]]) {
        const T = y > 2.1 ? [] : PORTES.filter(q => q.axe === axe && Math.abs(q.fixe - fixe) < .1 && q.c > a0 && q.c < a1), W = axe === 'x' && n === 1 && p === S && y > F.y - .1 && y < 2.1 ? [{ c: F.x, l: F.w + .2 }] : axe === 'z' && n === 1 && p === CH && y > F2.y - .1 && y < 2.1 ? [{ c: F2.z, l: F2.w + .2 }] : []
        let u = a0; for (const t of [...T, ...W, { c: a1 + .5, l: 1 }].sort((q, r) => q.c - r.c)) { const v = Math.min(a1, t.c - t.l / 2 - (T.includes(t) ? .04 : 0)); if (v - u > .03) axe === 'z' ? b.boite(bl, e, h, v - u, fixe + n * e / 2, y, (u + v) / 2, { r: .004 }) : b.boite(bl, v - u, h, e, (u + v) / 2, y, fixe + n * e / 2, { r: .004 }); u = t.c + t.l / 2 + .04 }
      }
    }
    for (const p of [CH, S]) { bande(p, .075, .15, .018); bande(p, H - .04, .08, .06) } bande(S, 1.98, .035, .022)
    for (let x = K.x0 + .5; x < K.x1 - .2; x += .56) b.boite(po, .09, .15, K.z1 - K.z0, x, H - .075, 0, { r: .008 })
    const o = b.fin('charpente'); scene.add(o); o.updateMatrixWorld(true)
  }

  /* ---------- dehors : les briques d'en face ---------- */
  const ciel = new THREE.MeshBasicMaterial({ map: facade(), fog: false, color: new THREE.Color(1.7, 1.7, 1.75) })
  plan(13, 9, ciel, F.x, 2.4, S.z0 - 6, 0, 0, false); plan(12, 8.5, ciel, CH.x0 - 6, 2.3, F2.z, 0, Math.PI / 2, false)
  pose('fenetre', { largeur: F.w, hauteur: F.h, rideaux: true, couleur: '#7a3440' }, F.x, F.y, S.z0 + .03, 0, false)
  pose('fenetre', { largeur: F2.w, hauteur: F2.h, rideaux: true, couleur: '#94606a' }, CH.x0 + .03, F2.y, F2.z, Math.PI / 2, false)

  const flammes = [], allumer = (id, src, p) => flammes.push({ id, src, p })
  let nb = 0
  /** Une applique au mur : (x, y, z) sur le mur, ry vers la pièce. */
  const gaz = (id, src, x, y, z, ry) => { const o = mettre(applique(), x, y, z, ry); o.updateMatrixWorld(true); allumer(id, src, o.localToWorld(V3(...o.userData.flamme))) }
  const poseLampe = (id, src, x, y, z) => { mettre(lampe({ graine: ++nb, basse }), x, y, z); allumer(id, src, V3(x, y + .265, z)) }
  const pile = (n, graine, x, y, z, ry) => { const g = new THREE.Group(); let Y = 0; for (let i = 0; i < n; i++) { const e = .024 + ((graine + i) % 3) * .006, h = .21 - i * .014, q = new THREE.Mesh(livre(e, h, .145, (graine * 5 + i * 11) % 32), matiereLivres()), p = new THREE.Group(); q.rotation.z = Math.PI / 2; q.position.set(h / 2, e / 2, .07); p.position.y = Y; p.rotation.y = ((graine + i * 3) % 5 - 2) * .08; p.add(q); g.add(p); Y += e + .0006 } mettre(g, x, y, z, ry) }
  const cadre = (image, l, h, x, y, z, ry, rug = .5) => { const o = pose('cadre', { contenu: 'portrait', graine: ++nb, largeur: l, hauteur: h }, x, y, z, ry, false); const t = new THREE.CanvasTexture(image); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    o.traverse(m => { if (m.isMesh && m.material.map) { m.material = new THREE.MeshStandardMaterial({ map: t, roughness: rug }); const u = m.geometry.attributes.uv; let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < u.count; i++) { a = Math.min(a, u.getX(i)); b = Math.max(b, u.getX(i)); c = Math.min(c, u.getY(i)); d = Math.max(d, u.getY(i)) } for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - a) / (b - a), (u.getY(i) - c) / (d - c)) } }); return o }

  /* ---------- le salon de Belle Elmore ---------- */
  {
    const o = new THREE.Group(); o.name = 'tapis'; o.position.set(.20, .006, -.05); scene.add(o)
    const d = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.1), new THREE.MeshStandardMaterial({ map: tapisPersan(), roughness: 1 })); d.rotation.x = -Math.PI / 2; d.rotation.z = Math.PI / 2; d.position.y = .004
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.1, .008, 1.6), new THREE.MeshStandardMaterial({ color: '#2a1a16', roughness: 1 })); b.position.y = -.001; o.add(d, b)
  }
  reperes.bureau = pose('bureau', { graine: 5 }, S.x0 + .42, 0, -.72, Math.PI / 2, true); const HB = .766
  {
    const o = new THREE.Group(); o.position.set(S.x0 + .44, HB, -.72); o.rotation.y = Math.PI / 2; scene.add(o)
    const s = new THREE.Mesh(new THREE.BoxGeometry(.46, .008, .32), new THREE.MeshStandardMaterial({ color: '#2c3a2e', roughness: .6 })); s.position.set(0, .005, .02); const bu = feuille(ecriture('buvard', 0), .38, .25); placer(bu, 0, .010, .02)
    o.add(s, bu, placer(feuille(ecriture('main', 1), .14, .19), .33, .003, .03, 0, -.25), placer(encrier(), -.35, 0, -.06))
  }
  poser(chaisePaille({}), S.x0 + 1.05, 0, -.56, -1.75, true, 'chaise')
  reperes.piano = poser(pianoDroit({}), S.x1 - .34, 0, -.80, -Math.PI / 2, true, 'piano')
  { const l = feuille(ecriture('partition', 0), .20, .27); l.position.set(S.x1 - .40, .955, -.80); l.rotation.set(0, 0, 0); l.geometry.rotateX(Math.PI / 2 - .18); l.rotation.y = -Math.PI / 2; scene.add(l) }
  poser(tabouretPiano(), S.x1 - 1.02, 0, -.80, 0, true, 'tabouret')
  const gu = poser(chevet({ L: .46, P: .46 }), S.x1 - .30, 0, 1.58, Math.PI, true, 'gueridon'); reperes.gramophone = mettre(gramophone(), S.x1 - .32, gu.userData.dessus, 1.58, Math.PI + .5)
  gaz('salon', 'gaz', S.x0 + .045, 1.72, -.05, Math.PI / 2); gaz('salon2', 'gaz', S.x1 - .045, 1.72, .22, -Math.PI / 2)
  cadre(affiche(0), .46, .66, S.x0 + .055, 1.52, -.78, Math.PI / 2); cadre(affiche(1), .42, .60, S.x1 - .055, 1.60, -.80, -Math.PI / 2); cadre(affiche(2), .40, .57, -1.02, 1.52, S.z1 - .055, Math.PI)
  reperes.fauteuil = poser(fauteuil(fab, { couleur: '#6a3440' }), .06, 0, -1.34, .3, true, 'fauteuil')

  /* ---------- la chambre ---------- */
  reperes.lit = poser(litFer({ l: 1.35 }), CH.x0 + .78, 0, -.90, 0, true, 'lit')
  reperes.commode = poser(commode({}), -2.55, 0, CH.z0 + .27, 0, true, 'commode'); const HC = reperes.commode.userData.dessus
  { const t = flacon40({ image: etiquette('Eau', 'de Cologne'), couleur: '#d8c48a' }); mettre(t, -2.26, HC, CH.z0 + .22, .2); pile(2, 9, -2.95, HC, CH.z0 + .20, .3) }
  reperes.armoire = pose('armoire_bois', { graine: 3 }, -3.35, 0, CH.z1 - .34, Math.PI, true)
  pose('coffre', { graine: 8 }, -4.62, 0, CH.z1 - .36, Math.PI, true)
  gaz('chambre', 'gaz', -3.42, 1.70, CH.z0 + .005, 0); cadre(affiche(0), .36, .52, -2.55, 1.62, CH.z0 + .012, 0)

  /* ---------- la cave à charbon ---------- */
  reperes.fouille = poser(fouille(), 3.55, 0, -.62, 0, false)
  poser(tasCharbon({}), K.x1 - .62, 0, 1.24, 0, true, 'charbon')
  pose('caisse_bois', { texte: 'COLLINS & Cie' }, 2.62, 0, -1.46, .15, true); poseLampe('cave', 'cave', 2.62, .62, -1.46); poseLampe('cave2', 'cave', 4.36, 0, -.10)
  reperes.etagere = poser(etagereBois({ L: .9 }), K.x1 - .17, 0, -1.02, -Math.PI / 2, true, 'etagere')
  for (let i = 0; i < 5; i++) pose('bocal', { texte: ['PÊCHES', 'PRUNES', 'SEL', 'CIRE', 'SODA'][i] }, K.x1 - .18, reperes.etagere.userData.rayons[i > 2 ? 2 : 1], -1.28 + (i % 3) * .26, -Math.PI / 2 + .1 * (i - 2), false)
  { const p = pose('pelle', {}, 3.5, 0, K.z1 - .12, 0, false), b = new THREE.Box3().setFromObject(p), t = b.getSize(V3()); if (t.x > t.y) p.rotation.z = Math.PI / 2; p.updateMatrixWorld(true); const c = new THREE.Box3().setFromObject(p); p.position.y -= c.min.y; p.position.z += K.z1 - .06 - c.max.z }

  /* ---------- l'office : Spilsbury à gauche, Willcox à droite ---------- */
  const ZL = LA.z1 - .46
  reperes.table1 = pose('table_banquet', { longueur: 1.25 }, -.98, 0, ZL, 0, true); const TL = reperes.table1.userData.taille[1]
  reperes.microscope = mettre(microscope(), -.98, TL, ZL - .05, Math.PI + .25); pile(3, 6, -1.30, TL, ZL + .06, 2.6)
  mettre(feuille(ecriture('main', 0), .15, .20), -.62, TL + .002, ZL - .06, Math.PI + .3)
  reperes.table2 = pose('table_banquet', { longueur: 1.25 }, .80, 0, ZL, 0, true)
  { const p = mettre(portoirFlacons(4), .80, TL, ZL + .13, Math.PI); ['#8a5a2a', '#caa35a', '#5a6a4a', '#7a2c18'].forEach((c, i) => { const f = flacon({ couleur: c }); f.position.set(-.078 + i * .052, .010, 0); p.add(f) }) }
  mettre(flacon40({ image: etiquette('Extrait', 'restes, 13 juil.'), couleur: '#8a6a3c' }), .52, TL, ZL - .02, Math.PI + .2); mettre(soucoupe({ R: .045 }), .80, TL, ZL - .10); mettre(balance(), 1.14, TL, ZL + .02, Math.PI)
  pose('etagere_bocaux', { largeur: 1.1, hauteur: 1.9, rayons: 4 }, LA.x0 + .17, 0, 3.0, Math.PI / 2, true)
  cadre(champ('saine', true), .42, .42, -.98, 1.62, LA.z1 - .012, Math.PI, .9); cadre(champ('spheres', true), .42, .42, .80, 1.62, LA.z1 - .012, Math.PI, .9)
  const et2 = poser(etagereBois({ L: .7 }), LA.x1 - .19, 0, 4.10, -Math.PI / 2, true, 'etagere'); for (let i = 0; i < 6; i++) pose('bocal', { texte: ['ÉTHER', 'ALCOOL', 'IODE', 'BROME', 'ACIDE', 'SOUDE'][i] }, LA.x1 - .20, et2.userData.rayons[i > 2 ? 2 : 1], 3.88 + (i % 3) * .22, -Math.PI / 2 + .1 * (i - 2), false)
  gaz('labo', 'labo', -.02, 1.75, LA.z1 - .005, Math.PI); poser(chaisePaille({}), 1.72, 0, 2.28, -.6, true, 'chaise')

  /* ---------- l'arrière-cuisine : le poste Marconi ---------- */
  reperes.table3 = pose('table_banquet', { longueur: 1.55 }, PO.x1 - .48, 0, 3.50, -Math.PI / 2, true)
  reperes.tsf = mettre(posteTSF(), PO.x1 - .46, TL, 3.50, -Math.PI / 2)
  { const l = new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: .8 }), f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[PO.x1 - .30, TL + .30, 3.10], [PO.x1 - .10, TL + .55, 3.05], [PO.x1 - .03, 2.0, 3.02], [PO.x1 - .02, H, 3.0]].map(q => V3(...q))), 40, .004, 8), l); scene.add(f) }
  cadre(carteAtlantique(), 1.28, .82, 3.55, 1.55, PO.z0 + .05, 0, .9)
  poser(chaisePaille({}), 3.72, 0, 3.92, Math.PI / 2 + .3, true, 'chaise'); pose('caisse_bois', { texte: 'MARCONI Co' }, 2.62, 0, PO.z1 - .42, .1, true)
  gaz('poste', 'poste', PO.x1 - .005, 1.75, 4.15, -Math.PI / 2)

  /* ---------- poussières ---------- */
  const N = basse ? 45 : RENDU.poussieres, pts = new Float32Array(N * 3); for (let i = 0; i < N; i++) pts.set([-1.2 + Math.random() * 3, Math.random() * 2.4, -1.7 + Math.random() * 3], i * 3)
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  const gr = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); return c })())
  const poussiere = new THREE.Points(pg, new THREE.PointsMaterial({ map: gr, color: '#fff0d8', size: .006, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(poussiere)
  const eti = reperes.tsf.userData.parties.etincelle, disque = reperes.gramophone.userData.parties.disque; disque.userData.sansCuisson = false
  anims.push(t => { cuite?.maj(t); poussiere.position.y = Math.sin(t * .12) * .05
    // le poste grésille de temps en temps, tout seul : c'est ce qui attire l'œil
    const k = t % 7; eti.material.opacity = k < 1.1 && Math.sin(t * 61) > -.2 ? .9 : 0 })

  const { libre, pieceDe, devant } = circulation(ZONES, PORTES, colliders)
  const points = [
    { id: 'cave', p: V3(3.55, .06, -.62), salle: 'cave' }, { id: 'commode', p: V3(-2.55, .24, CH.z0 + .52), salle: 'chambre' },
    { id: 'bureau', p: V3(S.x0 + .46, HB + .03, -.72), salle: 'salon' }, { id: 'microscope', p: V3(-.98, TL + .15, ZL - .06), salle: 'labo' },
    { id: 'extrait', p: V3(.74, TL + .07, ZL - .06), salle: 'labo' }, { id: 'tsf', p: V3(PO.x1 - .56, TL + .10, 3.50), salle: 'poste' },
  ]
  for (const q of points) q.pied = devant(q.p, q.salle)

  return {
    scene, fab, colliders, boites, reperes, points, flammes, fenetre: F, fenetre2: F2, PLAN, SOURCES, get cuite() { return cuite },
    depart: { x: .20, z: 1.30, lacet: .1 }, accueil: [.35, 1.5, .95, .45, .35, .3, 1.05, -1.6], pieceDe, libre,
    async eclairer() {
      const lp = (id, k = .06) => { const f = flammes.find(x => x.id === id), c = SOURCES[f.src]; return { p: f.p, c: c.couleur, i: c.force * k } }, m = p => V3((p.x0 + p.x1) / 2, 1.45, (p.z0 + p.z1) / 2)
      const salle = (p, lampes) => ({ min: V3(p.x0, 0, p.z0), max: V3(p.x1, H, p.z1), centre: m(p), lampes })
      try {
        cuite = await eclairer(renderer, scene, { carte: carteCuite, sommets: sommetsCuits, atre: null, finesse: basse ? 256 : 512, salles: [
          salle(CH, [lp('chambre'), { p: V3(CH.x0 + .1, F2.y + F2.h * .6, F2.z), c: SOURCES.ciel.couleur, i: 1.8 }]), salle(S, [lp('salon'), { p: V3(F.x, F.y + F.h * .6, S.z0 + .1), c: SOURCES.ciel.couleur, i: 3 }]), salle(K, [lp('cave', .04), lp('cave2', .04)]), salle(LA, [lp('labo')]), salle(PO, [lp('poste')]),
        ], boites: [CH, S, K, LA, PO].map((p, i) => ({ min: V3(p.x0, -.1, p.z0), max: V3(p.x1, H + .1, p.z1), salle: i })) })
      } catch (e) {
        console.warn('Lumière cuite indisponible :', e.message); scene.environment = fab.environnement(renderer, 'atelier'); scene.environmentIntensity = .5; scene.add(new THREE.HemisphereLight('#aab4c4', '#584a38', 1.1))
        for (const f of flammes) { const l = new THREE.PointLight(SOURCES[f.src].couleur, 2.8, 6, 1.6); l.position.copy(f.p); scene.add(l) }
      }
      return cuite
    },
    ouvrirPassage() {},
    maj(t, dt) { fab.maj(t); avancerFlammes(t); imageSuivante(basse); for (const a of anims) a(t, dt) },
  }
}
