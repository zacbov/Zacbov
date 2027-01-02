// Le Glandier, Corrèze, septembre 1840 : une ancienne chartreuse, dont Marie Lafarge n'a pu rendre habitable qu'un petit salon.
// Autour : la chambre où Charles est mort, la cuisine, et la salle des moines où l'on a monté l'appareil de Marsh.
import * as THREE from 'three'
import FAB from './fabrique.js'
import { eclairer, LUMIERE, DECOUPE } from './lumiere.js'
import { imageSuivante } from './verrerie.js'
import { feu, braises, etincelles, bougie, avancerFlammes } from './flammes.js'
import { lampe, feuille, encrier, balance, fauteuil } from './mobilier.js'
import { matieresPretes, livre, matiereLivres } from './livres.js'
import { etagereBois, chaisePaille } from './mobilier33.js'
import { boiteMalachite, bolLait, assiettePate, chevet, secretaireDame, pianoCarre, appareilMarsh, flacon40, soucoupe } from './mobilier40.js'
import { ecriture, etiquette, planchesPretes } from './planches.js'
import { campagne, paysage, tapisPersan } from './peintures.js'
import { marmite } from './accessoires.js'
import { litBaldaquin, tapis } from './tissus.js'
import { outils, circulation, V3 } from './batir.js'
import carteCuite from './cuit/lafarge/murs.webp'
import sommetsCuits from './cuit/lafarge/meubles.bin'

/* RÉGLAGES DU RENDU — exposition : luminosité générale (0,8 sombre à 1,6 claire) ; poussieres : particules en suspension */
export const RENDU = { exposition: 1.15, poussieres: 150 }

/* LES SOURCES, telles que Blender les calcule. Toute modification demande de recuire (SCENE=lafarge). */
export const SOURCES = {
  ciel:   { couleur: '#c4d2e6', force: 330 },                 // un matin de brume sur la Corrèze
  rayon:  { couleur: '#ffd9a6', force: 420 },                 // le soleil bas de septembre
  foyer:  { couleur: '#ff8a3a', force: 62, rayon: .13 },      // l'âtre de la cuisine
  lampe:  { couleur: '#ffc488', force: 38, rayon: .075 },     // les lampes à huile
  labo:   { couleur: '#ffcf98', force: 52, rayon: .085 },
  bougie: { couleur: '#ffb878', force: 7, rayon: .03 },
}

/* LE PLAN — trois pièces en enfilade d'ouest en est, et la salle des moines au sud du salon. */
export const PLAN = {
  chambre: { x0: -5.0, x1: -1.5, z0: -1.9, z1: 1.9 },
  salon:   { x0: -1.5, x1: 2.3, z0: -1.9, z1: 1.9 },
  cuisine: { x0: 2.3, x1: 5.6, z0: -1.9, z1: 1.9 },
  labo:    { x0: -1.5, x1: 2.3, z0: 1.9, z1: 5.0 },
  plafond: 2.75,
}
const PORTES = [
  { axe: 'z', fixe: -1.5, c: .95, l: .95 }, { axe: 'z', fixe: 2.3, c: .95, l: .95 }, { axe: 'x', fixe: 1.9, c: .40, l: 1.0 },
]
const ZONES = (({ plafond, ...z }) => z)(PLAN)

export const matieres = () => Promise.all([planchesPretes, matieresPretes()])

export function construireGlandier(renderer, { qualite = 'haute' } = {}) {
  const basse = qualite === 'basse', H = PLAN.plafond
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a2028')
  const fab = FAB.creer(THREE, basse ? { qualite: 'basse' } : {}), reperes = {}, anims = []
  let cuite = null
  LUMIERE.flamme = .05; LUMIERE.foyer = .20; DECOUPE.carte = 1536   // quatre grandes pièces : une carte de lumière plus large
  const M = (n, o) => fab.mat(n, { espace: 'monde', ...o })
  const { plan, poser, pose, sol, plafond, cloison, colliders, boites } = outils(scene, fab, H)
  const placer = (o, x, y, z, rx = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); return o }
  const CH = PLAN.chambre, S = PLAN.salon, K = PLAN.cuisine, LA = PLAN.labo

  /* ---------- sols, plafonds, murs ---------- */
  const plancher = M('bois', { couleur: '#6a4c30', axe: 'x', planche: .19, etat: .8 })
  const dalles = M('carrelage', { couleur: '#8d8474', couleur2: '#6f685c', carreau: .42, etat: .85 })
  const chaux = M('beton', { couleur: '#c2b8a0', etat: .3, echelle: .06, salete: .35, usure: .3, rouille: .05 })
  const chauxSale = M('beton', { couleur: '#a89c84', etat: .5, echelle: .06, salete: .6, usure: .4, rouille: .12 })
  const pierre = M('beton', { couleur: '#8c8474', etat: .55, echelle: .10, salete: .55, usure: .5, rouille: .08 })
  const papierBleu = M('damas', { couleur: '#4a5f66', couleur2: '#8a9a94', motif: .11, etat: .35 })
  sol(CH, plancher); sol(S, plancher); sol(K, dalles); sol(LA, dalles)
  for (const p of [CH, S]) plafond(p, chaux); plafond(K, chauxSale); plafond(LA, pierre)

  const F = { mur: 'nord', x: .45, z: S.z0, w: 1.15, y: .85, h: 1.65 }, F2 = { x: CH.x0, z: 1.05, w: .80, y: 1.05, h: 1.25 }
  const [P1, P2, P3] = PORTES.map(p => ({ c: p.c, l: p.l, y1: 2.08 }))
  cloison(chaux, 'z', CH.x0, CH.z0, CH.z1, Math.PI / 2, [{ c: F2.z, l: F2.w, y0: F2.y, y1: F2.y + F2.h }])
  cloison(chaux, 'x', CH.z0, CH.x0, CH.x1, 0); cloison(chaux, 'x', CH.z1, CH.x0, CH.x1, Math.PI); cloison(chaux, 'z', CH.x1 - .04, CH.z0, CH.z1, -Math.PI / 2, [P1])
  cloison(papierBleu, 'z', S.x0 + .04, S.z0, S.z1, Math.PI / 2, [P1]); cloison(papierBleu, 'z', S.x1 - .04, S.z0, S.z1, -Math.PI / 2, [P2])
  cloison(papierBleu, 'x', S.z0, S.x0, S.x1, 0, [{ c: F.x, l: F.w, y0: F.y, y1: F.y + F.h }]); cloison(papierBleu, 'x', S.z1 - .04, S.x0, S.x1, Math.PI, [P3])
  cloison(chauxSale, 'z', K.x0 + .04, K.z0, K.z1, Math.PI / 2, [P2]); cloison(chauxSale, 'z', K.x1, K.z0, K.z1, -Math.PI / 2); cloison(chauxSale, 'x', K.z0, K.x0, K.x1, 0); cloison(chauxSale, 'x', K.z1, K.x0, K.x1, Math.PI)
  cloison(pierre, 'x', LA.z0 + .04, LA.x0, LA.x1, 0, [P3]); cloison(pierre, 'x', LA.z1, LA.x0, LA.x1, Math.PI); cloison(pierre, 'z', LA.x0, LA.z0, LA.z1, Math.PI / 2); cloison(pierre, 'z', LA.x1, LA.z0, LA.z1, -Math.PI / 2)

  {
    // Chambranles épais (les murs d'un couvent), et poutres apparentes
    const b = fab.constructeur(3, .5), bo = fab.mat('bois_sombre', { axe: 'y', planche: 9, couleur: '#4e3a26', etat: .5 }), po = fab.mat('bois_sombre', { axe: 'z', planche: 9, couleur: '#463322', etat: .6 }), px = fab.mat('bois_sombre', { axe: 'x', planche: 9, couleur: '#463322', etat: .6 })
    for (const p of PORTES) {
      const T = .13, h = 2.09
      if (p.axe === 'z') { for (const s of [-1, 1]) b.boite(bo, T, h, .045, p.fixe, h / 2, p.c + s * p.l / 2, { r: .004 }); b.boite(bo, T, .05, p.l + .09, p.fixe, h, p.c, { r: .004 }) }
      else { for (const s of [-1, 1]) b.boite(bo, .045, h, T, p.c + s * p.l / 2, h / 2, p.fixe, { r: .004 }); b.boite(bo, p.l + .09, .05, T, p.c, h, p.fixe, { r: .004 }) }
    }
    for (const z of [CH, K]) for (let x = z.x0 + .55; x < z.x1 - .2; x += .78) b.boite(po, .13, .15, z.z1 - z.z0, x, H - .075, (z.z0 + z.z1) / 2, { r: .01 })
    for (let z = LA.z0 + .6; z < LA.z1 - .2; z += .85) b.boite(px, LA.x1 - LA.x0, .17, .16, (LA.x0 + LA.x1) / 2, H - .085, z, { r: .01 })
    // une corniche toute simple dans le salon : le seul luxe de la maison
    const pl = fab.mat('peinture_creme', { usure: .15, salete: .3, rouille: 0 })
    for (const [z, n] of [[S.z0, 1], [S.z1 - .04, -1]]) b.boite(pl, S.x1 - S.x0 - .08, .07, .07, (S.x0 + S.x1) / 2, H - .035, z + n * .035, { r: .012 }); for (const [x, n] of [[S.x0 + .04, 1], [S.x1 - .04, -1]]) b.boite(pl, .07, .07, S.z1 - S.z0 - .04, x + n * .035, H - .035, 0, { r: .012 })
    const o = b.fin('charpente'); scene.add(o); o.updateMatrixWorld(true)
  }

  /* ---------- dehors : les collines, dans la brume du matin ---------- */
  const ciel = new THREE.MeshBasicMaterial({ map: campagne(), fog: false, color: new THREE.Color(1.05, 1.08, 1.12) })
  plan(20, 10, ciel, F.x, 2.6, S.z0 - 5.5, 0, 0, false); plan(18, 9, ciel, CH.x0 - 5, 2.4, F2.z, 0, Math.PI / 2, false)
  pose('fenetre', { largeur: F.w, hauteur: F.h, rideaux: true, couleur: '#5a3038' }, F.x, F.y, S.z0 + .03, 0, false)
  pose('fenetre', { largeur: F2.w, hauteur: F2.h, rideaux: false }, CH.x0 + .03, F2.y, F2.z, Math.PI / 2, false)

  const flammes = [], allumer = (id, src, p) => flammes.push({ id, src, p })
  let nb = 0
  const poseBougie = (id, x, y, z) => { const o = bougie(fab, { graine: ++nb }); o.position.set(x, y, z); scene.add(o); allumer('bougie_' + id, 'bougie', V3(x, y + .215, z)) }
  const poseLampe = (id, src, x, y, z) => { const o = lampe({ graine: ++nb, basse }); o.position.set(x, y, z); scene.add(o); allumer(id, src, V3(x, y + .265, z)) }
  const pile = (n, graine, x, y, z, ry) => { const g = new THREE.Group(); let Y = 0; for (let i = 0; i < n; i++) { const e = .024 + ((graine + i) % 3) * .006, h = .21 - i * .014, q = new THREE.Mesh(livre(e, h, .145, (graine * 5 + i * 11) % 32), matiereLivres()), p = new THREE.Group(); q.rotation.z = Math.PI / 2; q.position.set(h / 2, e / 2, .07); p.position.y = Y; p.rotation.y = ((graine + i * 3) % 5 - 2) * .08; p.add(q); g.add(p); Y += e + .0006 } placer(g, x, y, z, 0, ry); scene.add(g) }

  /* ---------- le petit salon de Marie ---------- */
  {
    const o = new THREE.Group(); o.name = 'tapis'; o.position.set(.45, .006, .15); scene.add(o)
    const d = tapis(1.75, 2.35, tapisPersan()); d.rotation.y = Math.PI / 2; d.position.y = .004
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.35, .008, 1.75), new THREE.MeshStandardMaterial({ color: '#2a1a16', roughness: 1 })); b.position.y = -.001; o.add(d, b)
  }
  reperes.secretaire = poser(secretaireDame({}), S.x0 + .33, 0, -.72, Math.PI / 2, true, 'secretaire')
  const SH = reperes.secretaire.userData.dessus
  reperes.boite = poser(boiteMalachite({ decor: true }), S.x0 + .47, SH, -.78, Math.PI / 2 - .25, false)
  { const l = feuille(ecriture('entete', 0), .13, .18); placer(l, S.x0 + .48, SH + .002, -.52, 0, Math.PI / 2 + .2); scene.add(l); const e = encrier(); placer(e, S.x0 + .40, SH, -.98, 0, .6); scene.add(e) }
  poseBougie('salon', S.x0 + .20, SH + .215, -1.05)
  poser(chaisePaille({}), S.x0 + 1.12, 0, -1.55, -.35, true, 'chaise')
  reperes.piano = poser(pianoCarre({}), S.x1 - .40, 0, -.72, -Math.PI / 2, true, 'piano')
  poseLampe('salon', 'lampe', S.x1 - .30, reperes.piano.userData.dessus, -1.22); pile(3, 4, S.x1 - .30, reperes.piano.userData.dessus, -.20, 2.2)
  reperes.fauteuil = poser(fauteuil(fab, { couleur: '#3c2430' }), .42, 0, -1.32, .15, true, 'fauteuil')
  const tableau = (g, l, h, x, y, z, ry) => { const o = pose('cadre', { contenu: 'portrait', graine: g, largeur: l, hauteur: h }, x, y, z, ry, false); o.traverse(m => { if (m.isMesh && m.material.map) { m.material = new THREE.MeshStandardMaterial({ map: paysage(g, 384, 512, .4), roughness: .42 }); const u = m.geometry.attributes.uv; let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < u.count; i++) { a = Math.min(a, u.getX(i)); b = Math.max(b, u.getX(i)); c = Math.min(c, u.getY(i)); d = Math.max(d, u.getY(i)) } for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - a) / (b - a), (u.getY(i) - c) / (d - c)) } }) }
  tableau(5, .52, .66, S.x1 - .055, 1.72, -.72, -Math.PI / 2); tableau(12, .40, .52, S.x0 + .055, 1.70, -.72, Math.PI / 2); tableau(23, .44, .56, -.62, 1.62, S.z1 - .055, Math.PI)
  reperes.horloge = pose('horloge', { heure: 7.4 }, 1.72, 0, S.z1 - .28, Math.PI, true)

  /* ---------- la chambre de Charles ---------- */
  reperes.lit = poser(litBaldaquin(fab, { couleur: '#4a2a2a' }), CH.x0 + 1.10, 0, -1.02, Math.PI / 2, true, 'lit_baldaquin')
  reperes.chevet = poser(chevet({}), CH.x0 + .26, 0, .16, Math.PI / 2, true, 'chevet')
  const HV = reperes.chevet.userData.dessus
  reperes.bol = bolLait({ basse }); reperes.bol.position.set(CH.x0 + .30, HV, .08); scene.add(reperes.bol); reperes.bol.userData.lait.userData.sansCuisson = true
  poseBougie('chambre', CH.x0 + .16, HV, .30)
  reperes.bureau = pose('bureau', { graine: 9 }, -3.05, 0, CH.z1 - .42, Math.PI, true)
  {
    const o = new THREE.Group(); o.position.set(-3.05, .766, CH.z1 - .40); o.rotation.y = Math.PI; scene.add(o)
    const s = new THREE.Mesh(new THREE.BoxGeometry(.46, .008, .32), new THREE.MeshStandardMaterial({ color: '#3a1d14', roughness: .55 })); s.position.set(0, .006, .02); s.rotation.x = .018
    o.add(s, placer(feuille(ecriture('billet', 1), .16, .21), .33, .003, .02, 0, -.3), placer(feuille(ecriture('billet', 2), .16, .21), .36, .005, .05, 0, .2), placer(encrier(), -.34, 0, -.08))
  }
  poseLampe('chambre', 'lampe', -3.62, .766, CH.z1 - .30); poser(chaisePaille({}), -4.55, 0, 1.55, 2.5, true, 'chaise')
  pose('coffre', { graine: 6 }, -2.02, 0, -1.58, 0, true)

  /* ---------- la cuisine : l'âtre, la table, l'assiette que les rats dédaignent ---------- */
  reperes.cheminee = pose('cheminee', { matiere: 'pierre', allumee: true }, K.x1 - .02, 0, -.55, -Math.PI / 2, true)
  {
    const f = new THREE.Group(); f.position.set(K.x1 - .02, .045, -.55); f.rotation.y = -Math.PI / 2; scene.add(f)
    reperes.cheminee.traverse(m => { if (m.name === 'effet_feu' || (m.isMesh && m.material.defines?.FAB_F === 16)) m.visible = false })
    const o = new THREE.Group(); o.position.z = .205; o.add(braises({ basse })); const v = feu({ basse }); v.position.y = .05; o.scale.set(1.16, 1.14, 1.1); o.add(v, etincelles(basse ? 12 : 22)); f.add(o); allumer('foyer', 'foyer', V3(K.x1 - .32, .33, -.55))
  }
  reperes.table = pose('table_banquet', { longueur: 1.15 }, 3.72, 0, -1.02, 0, true); const TK = reperes.table.userData.taille[1]
  { const c = marmite({ contenu: '#8a6a3a' }); c.scale.setScalar(.44); c.position.set(3.98, TK + .057, -1.10); c.rotation.y = .3; scene.add(c); pose('bocal', { texte: 'FARINE' }, 3.42, TK, -1.28, .3, false); pose('bocal', { texte: 'SOUDE' }, 3.58, TK, -1.30, -.2, false); pose('mortier', {}, 3.44, TK, -.86, 0, false).scale.setScalar(.7) }
  poseBougie('cuisine', 3.76, TK, -.80)
  reperes.etagere = poser(etagereBois({}), K.x0 + .19, 0, -1.22, Math.PI / 2, true, 'etagere')
  for (let i = 0; i < 6; i++) pose('bocal', { texte: ['SEL', 'MIEL', 'NOIX', 'POIVRE', 'SUCRE', 'ŒUFS'][i] }, K.x0 + .20, reperes.etagere.userData.rayons[i > 2 ? 2 : 1], -1.47 + (i % 3) * .25, Math.PI / 2 + .1 * (i - 2), false)
  pose('tonneau', {}, K.x1 - .38, 0, 1.50, .4, true); pose('tonneau', {}, K.x1 - .38, 0, .70, 1.1, true)
  poseLampe('cuisine', 'lampe', K.x1 - .38, .925, .74)
  reperes.pate = poser(assiettePate(), 3.72, 0, 1.56, 0, false)
  const rat1 = pose('rat', { taille_m: .22 }, 3.36, 0, 1.66, 1.9, false), rat2 = pose('rat', { taille_m: .19, couleur: '#5a4c3c' }, K.x1 - .36, .92, 1.44, -2.2, false); reperes.rats = [rat1, rat2]

  /* ---------- la salle des moines : le laboratoire ---------- */
  reperes.paillasse = pose('table_banquet', { longueur: 1.75 }, .40, 0, LA.z1 - .56, 0, true); const TL = reperes.paillasse.userData.taille[1], ZL = LA.z1 - .56
  reperes.marsh = appareilMarsh({ basse }); reperes.marsh.position.set(.34, TL, ZL - .10); reperes.marsh.rotation.y = Math.PI; scene.add(reperes.marsh)
  const FL = [['Acide', 'sulfurique', '#d6dcd2'], ['Extrait', 'du corps', '#9a7a4a'], ['Lait', 'de poule', '#e6d49c'], ['Chlorure', 'de soude', '#d2dcc4']]
  reperes.flacons = FL.map(([a, b, c], i) => { const f = flacon40({ image: etiquette(a, b), couleur: c }); f.position.set(-.18 - i * .095, TL, ZL + .10 + (i % 2) * .05); f.rotation.y = Math.PI + (i - 1.5) * .15; scene.add(f); return f })
  for (let i = 0; i < 3; i++) { const s = soucoupe(); s.position.set(.74 + i * .13, TL, ZL - .12 + (i % 2) * .09); scene.add(s) }
  { const b = balance(); b.position.set(1.02, TL, ZL + .16); b.rotation.y = Math.PI; scene.add(b) }
  poseLampe('labo', 'labo', .02, TL, ZL + .22); pile(4, 7, -.42, TL, ZL - .20, .4)
  pose('etagere_bocaux', { largeur: 1.1, hauteur: 1.9, rayons: 4 }, LA.x0 + .17, 0, 3.05, Math.PI / 2, true)
  pose('alambic', {}, LA.x1 - .48, 0, 2.62, -Math.PI / 2, true); pose('caisse_bois', { texte: 'VERRERIE' }, LA.x1 - .42, 0, 4.42, .2, true)
  poseBougie('labo', LA.x1 - .42, .62, 4.42)

  /* ---------- poussières dans la lumière du matin ---------- */
  const N = basse ? 50 : RENDU.poussieres, pts = new Float32Array(N * 3); for (let i = 0; i < N; i++) pts.set([-1 + Math.random() * 3, Math.random() * 2.5, -1.7 + Math.random() * 3], i * 3)
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  const gr = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); return c })())
  const poussiere = new THREE.Points(pg, new THREE.PointsMaterial({ map: gr, color: '#fff0d8', size: .006, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(poussiere)

  anims.push(t => { const b = reperes.horloge?.userData.parties?.balancier; if (b) b.rotation.z = .12 * Math.sin(t * Math.PI) })   // un battement par seconde, comme le tic-tac
  anims.push((t, dt) => {
    cuite?.maj(t); poussiere.position.y = Math.sin(t * .12) * .05; reperes.bol.userData.cuve.tick(dt)
    // les rats : un frémissement, rien de plus — ils se portent bien, c'est tout le problème
    reperes.rats.forEach((r, i) => { const k = Math.max(0, Math.sin(t * (.7 + i * .3) + i * 2)); r.rotation.z = .02 * Math.sin(t * 21 + i) * k; r.rotation.x = .03 * k })
  })

  const { libre, pieceDe, devant } = circulation(ZONES, PORTES, colliders)
  const points = [
    { id: 'pate', p: V3(3.72, .05, 1.56), salle: 'cuisine' }, { id: 'chevet', p: V3(CH.x0 + .30, HV + .05, .10), salle: 'chambre' },
    { id: 'boite', p: V3(S.x0 + .47, SH + .04, -.78), salle: 'salon' }, { id: 'ecritoire', p: V3(-3.05, .79, CH.z1 - .42), salle: 'chambre' },
    { id: 'marsh', p: V3(.30, TL + .12, ZL - .10), salle: 'labo' },
  ]
  for (const q of points) q.pied = devant(q.p, q.salle)

  return {
    scene, fab, colliders, boites, reperes, points, flammes, fenetre: F, fenetre2: F2, PLAN, SOURCES, get cuite() { return cuite },
    depart: { x: .45, z: 1.35, lacet: .15 }, accueil: [.55, 1.5, 1.0, .5, .35, .2, 1.05, -1.6], pieceDe, libre,
    async eclairer() {
      const lp = (id, k = .06) => { const f = flammes.find(x => x.id === id), c = SOURCES[f.src]; return { p: f.p, c: c.couleur, i: c.force * k } }, m = p => V3((p.x0 + p.x1) / 2, 1.45, (p.z0 + p.z1) / 2)
      const salle = (p, lampes) => ({ min: V3(p.x0, 0, p.z0), max: V3(p.x1, H, p.z1), centre: m(p), lampes })
      try {
        cuite = await eclairer(renderer, scene, { carte: carteCuite, sommets: sommetsCuits, atre: flammes.find(f => f.id === 'foyer').p, finesse: basse ? 256 : 512, salles: [
          salle(CH, [lp('chambre'), { p: V3(CH.x0 + .1, F2.y + F2.h * .6, F2.z), c: SOURCES.ciel.couleur, i: 1.8 }]), salle(S, [lp('salon'), { p: V3(F.x, F.y + F.h * .6, S.z0 + .1), c: SOURCES.ciel.couleur, i: 3 }]), salle(K, [lp('foyer', .05), lp('cuisine')]), salle(LA, [lp('labo'), lp('bougie_labo')]),
        ], boites: [CH, S, K, LA].map((p, i) => ({ min: V3(p.x0, -.1, p.z0), max: V3(p.x1, H + .1, p.z1), salle: i })) })
      } catch (e) {
        console.warn('Lumière cuite indisponible :', e.message); scene.environment = fab.environnement(renderer, 'atelier'); scene.environmentIntensity = .5; scene.add(new THREE.HemisphereLight('#aab4c4', '#584a38', 1.1))
        for (const f of flammes) if (SOURCES[f.src].force > 9) { const l = new THREE.PointLight(SOURCES[f.src].couleur, 2.8, 6, 1.6); l.position.copy(f.p); scene.add(l) }
      }
      const c = reperes.bol.userData.cuve, l = cuite?.clarte(reperes.bol.getWorldPosition(V3())); if (l) c.mat.uniforms.ambiant.value.set(l.x, l.y, l.z).multiplyScalar(1.5)
      return cuite
    },
    ouvrirPassage() {},
    maj(t, dt) { fab.maj(t); avancerFlammes(t); imageSuivante(basse); for (const a of anims) a(t, dt) },
  }
}
