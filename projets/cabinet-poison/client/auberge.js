// Le Talbot Arms, Rugeley, décembre 1855 : la salle de l'auberge, la chambre dix où John Cook est mort, l'office où l'on a gardé le bocal,
// et le cabinet du docteur Palmer, qui en réalité était juste en face, de l'autre côté de la rue.
import * as THREE from 'three'
import FAB from './fabrique.js'
import { eclairer, LUMIERE, DECOUPE } from './lumiere.js'
import { imageSuivante } from './verrerie.js'
import { feu, braises, etincelles, bougie, avancerFlammes } from './flammes.js'
import { lampe, feuille, encrier, balance, fauteuil } from './mobilier.js'
import { matieresPretes, livre, matiereLivres, matiereAcajou, bois, bibliotheque } from './livres.js'
import { chaisePaille, etagereBois } from './mobilier33.js'
import { chevet, flacon40 } from './mobilier40.js'
import { chope, comptoirAuberge, bancHaut, toilette, valise, bocalAutopsie, verreLampe, coupeCourse, sonnettes, estampe, carteTrains } from './mobilier55.js'
import { ecriture, etiquette, planchesPretes } from './planches.js'
import { campagne } from './peintures.js'
import { litBaldaquin } from './tissus.js'
import { outils, circulation, V3 } from './batir.js'
import carteCuite from './cuit/palmer/murs.webp'
import sommetsCuits from './cuit/palmer/meubles.bin'

/* RÉGLAGES DU RENDU — exposition : luminosité générale (0,8 sombre à 1,6 claire) ; poussieres : particules en suspension */
export const RENDU = { exposition: 1.18, poussieres: 130 }

/* LES SOURCES, telles que Blender les calcule. Toute modification demande de recuire (SCENE=palmer). */
export const SOURCES = {
  ciel:    { couleur: '#b4c4dc', force: 330 },                // un après-midi de décembre, bas et gris
  rayon:   { couleur: '#ffcf9a', force: 70 },                // un reste de soleil d'hiver
  foyer:   { couleur: '#ff8a3a', force: 78, rayon: .13 },     // le feu de la salle
  lampe:   { couleur: '#ffc488', force: 48, rayon: .075 },
  chambre: { couleur: '#ffc890', force: 78, rayon: .075 },
  cabinet: { couleur: '#ffcb92', force: 92, rayon: .08 },
  office:  { couleur: '#ffd2a0', force: 27, rayon: .08 },
  bougie:  { couleur: '#ffb878', force: 9, rayon: .03 },
}

/* LE PLAN — trois pièces en enfilade d'ouest en est ; l'office au sud de la salle. */
export const PLAN = {
  chambre: { x0: -5.0, x1: -1.7, z0: -1.9, z1: 1.9 },
  salon:   { x0: -1.7, x1: 2.4, z0: -1.9, z1: 1.9 },
  cabinet: { x0: 2.4, x1: 5.7, z0: -1.9, z1: 1.9 },
  labo:    { x0: -1.7, x1: 2.4, z0: 1.9, z1: 4.9 },
  plafond: 2.6,
}
const PORTES = [{ axe: 'z', fixe: -1.7, c: 1.05, l: .95 }, { axe: 'z', fixe: 2.4, c: 1.05, l: .95 }, { axe: 'x', fixe: 1.9, c: .35, l: 1.0 }]
const ZONES = (({ plafond, ...z }) => z)(PLAN)

export const matieres = () => Promise.all([planchesPretes, matieresPretes()])

export function construireAuberge(renderer, { qualite = 'haute' } = {}) {
  const basse = qualite === 'basse', H = PLAN.plafond
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1e26')
  const fab = FAB.creer(THREE, basse ? { qualite: 'basse' } : {}), reperes = {}, anims = []
  let cuite = null
  LUMIERE.flamme = .05; LUMIERE.foyer = .20; DECOUPE.carte = 1536
  const M = (n, o) => fab.mat(n, { espace: 'monde', ...o })
  const { plan, poser, pose, sol, plafond, cloison, colliders, boites } = outils(scene, fab, H)
  const placer = (o, x, y, z, rx = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); return o }
  const mettre = (o, x, y, z, ry = 0) => { placer(o, x, y, z, 0, ry); scene.add(o); return o }
  const CH = PLAN.chambre, S = PLAN.salon, K = PLAN.cabinet, LA = PLAN.labo

  /* ---------- sols, plafonds, murs ---------- */
  const plancher = M('bois', { couleur: '#6a4a30', axe: 'x', planche: .22, etat: .75 }), parquet = M('bois', { couleur: '#54341f', axe: 'z', planche: .12, etat: .4 })
  const dalles = M('carrelage', { couleur: '#8a8072', couleur2: '#6d645a', carreau: .45, etat: .3 })
  const chaux = M('beton', { couleur: '#d2c4a2', etat: .3, echelle: .06, salete: .45, usure: .25, rouille: .04 }), fume = M('beton', { couleur: '#b89f74', etat: .35, echelle: .06, salete: .55, usure: .3, rouille: .06 }), office = M('beton', { couleur: '#b4ac98', etat: .35, echelle: .06, salete: .45, usure: .35, rouille: .05 })
  const papierVert = M('damas', { couleur: '#3f5a4a', couleur2: '#7f9478', motif: .13, etat: .3 }), papierFleur = M('damas', { couleur: '#7d7a5c', couleur2: '#b3a882', motif: .10, etat: .4 })
  const lambris = M('bois', { couleur: '#4a2e1c', axe: 'y', planche: .16, etat: .45 })
  sol(CH, plancher); sol(S, plancher); sol(K, parquet); sol(LA, dalles); for (const p of [CH, K]) plafond(p, chaux); plafond(S, fume); plafond(LA, office)
  const F = { mur: 'nord', x: .30, z: S.z0, w: 1.30, y: 1.00, h: 1.20 }, F2 = { x: CH.x0, z: 1.05, w: .80, y: 1.00, h: 1.20 }
  const [P1, P2, P3] = PORTES.map(p => ({ c: p.c, l: p.l, y1: 2.02 }))
  cloison(papierFleur, 'z', CH.x0, CH.z0, CH.z1, Math.PI / 2, [{ c: F2.z, l: F2.w, y0: F2.y, y1: F2.y + F2.h }])
  cloison(papierFleur, 'x', CH.z0, CH.x0, CH.x1, 0); cloison(papierFleur, 'x', CH.z1, CH.x0, CH.x1, Math.PI); cloison(papierFleur, 'z', CH.x1 - .04, CH.z0, CH.z1, -Math.PI / 2, [P1])
  cloison(fume, 'z', S.x0 + .04, S.z0, S.z1, Math.PI / 2, [P1]); cloison(fume, 'z', S.x1 - .04, S.z0, S.z1, -Math.PI / 2, [P2])
  cloison(fume, 'x', S.z0, S.x0, S.x1, 0, [{ c: F.x, l: F.w, y0: F.y, y1: F.y + F.h }]); cloison(fume, 'x', S.z1 - .04, S.x0, S.x1, Math.PI, [P3])
  cloison(papierVert, 'z', K.x0 + .04, K.z0, K.z1, Math.PI / 2, [P2]); cloison(papierVert, 'z', K.x1, K.z0, K.z1, -Math.PI / 2); cloison(papierVert, 'x', K.z0, K.x0, K.x1, 0); cloison(papierVert, 'x', K.z1, K.x0, K.x1, Math.PI)
  cloison(office, 'x', LA.z0 + .04, LA.x0, LA.x1, 0, [P3]); cloison(office, 'x', LA.z1, LA.x0, LA.x1, Math.PI); cloison(office, 'z', LA.x0, LA.z0, LA.z1, Math.PI / 2); cloison(office, 'z', LA.x1, LA.z0, LA.z1, -Math.PI / 2)
  {
    // chambranles, poutres noircies par la fumée, et un lambris bas tout autour de la salle
    const b = fab.constructeur(3, .5), bo = fab.mat('bois_sombre', { axe: 'y', planche: 9, couleur: '#3c2818', etat: .5 }), pz = fab.mat('bois_sombre', { axe: 'z', planche: 9, couleur: '#33231a', etat: .7 }), px = fab.mat('bois_sombre', { axe: 'x', planche: 9, couleur: '#33231a', etat: .7 })
    for (const p of PORTES) { const T = .13, h = 2.03
      if (p.axe === 'z') { for (const s of [-1, 1]) b.boite(bo, T, h, .055, p.fixe, h / 2, p.c + s * (p.l / 2 + .01), { r: .005 }); b.boite(bo, T, .06, p.l + .13, p.fixe, h + .01, p.c, { r: .005 }) }
      else { for (const s of [-1, 1]) b.boite(bo, .055, h, T, p.c + s * (p.l / 2 + .01), h / 2, p.fixe, { r: .005 }); b.boite(bo, p.l + .13, .06, T, p.c, h + .01, p.fixe, { r: .005 }) } }
    for (let x = S.x0 + .45; x < S.x1 - .2; x += .80) b.boite(pz, .14, .16, S.z1 - S.z0, x, H - .08, 0, { r: .012 }); b.boite(px, S.x1 - S.x0, .20, .20, (S.x0 + S.x1) / 2, H - .10, .25, { r: .015 })
    for (let x = CH.x0 + .6; x < CH.x1 - .2; x += .90) b.boite(pz, .11, .12, CH.z1 - CH.z0, x, H - .06, 0, { r: .01 })
    const bas = (axe, fixe, n, a0, a1, trous = []) => { let u = a0; for (const t of [...trous, { c: a1 + .5, l: 1 }]) { const v = Math.min(a1, t.c - t.l / 2 - .04); if (v - u > .03) { axe === 'z' ? (b.boite(lambris, .02, .92, v - u, fixe + n * .01, .46, (u + v) / 2, { r: .003 }), b.boite(bo, .045, .035, v - u, fixe + n * .022, .935, (u + v) / 2, { r: .005 })) : (b.boite(lambris, v - u, .92, .02, (u + v) / 2, .46, fixe + n * .01, { r: .003 }), b.boite(bo, v - u, .035, .045, (u + v) / 2, .935, fixe + n * .022, { r: .005 })) } u = t.c + t.l / 2 + .04 } }
    bas('z', S.x0 + .04, 1, S.z0, S.z1, [P1]); bas('z', S.x1 - .04, -1, S.z0, S.z1, [P2]); bas('x', S.z0, 1, S.x0, S.x1); bas('x', S.z1 - .04, -1, S.x0, S.x1, [P3])
    const o = b.fin('charpente'); scene.add(o); o.updateMatrixWorld(true)
  }
  /* ---------- dehors : la campagne d'hiver ---------- */
  const ciel = new THREE.MeshBasicMaterial({ map: campagne(), fog: false, color: new THREE.Color(.92, 1.0, 1.18) })
  plan(20, 10, ciel, F.x, 2.5, S.z0 - 5.5, 0, 0, false); plan(18, 9, ciel, CH.x0 - 5, 2.4, F2.z, 0, Math.PI / 2, false)
  pose('fenetre', { largeur: F.w, hauteur: F.h, rideaux: true, couleur: '#5c2c28' }, F.x, F.y, S.z0 + .03, 0, false); pose('fenetre', { largeur: F2.w, hauteur: F2.h, rideaux: true, couleur: '#4a5a4a' }, CH.x0 + .03, F2.y, F2.z, Math.PI / 2, false)

  const flammes = [], allumer = (id, src, p) => flammes.push({ id, src, p }); let nb = 0
  const poseBougie = (id, x, y, z) => { mettre(bougie(fab, { graine: ++nb }), x, y, z); allumer('bougie_' + id, 'bougie', V3(x, y + .215, z)) }
  const poseLampe = (id, src, x, y, z) => { mettre(lampe({ graine: ++nb, basse }), x, y, z); allumer(id, src, V3(x, y + .265, z)) }
  const pile = (n, graine, x, y, z, ry) => { const g = new THREE.Group(); let Y = 0; for (let i = 0; i < n; i++) { const e = .024 + ((graine + i) % 3) * .006, h = .21 - i * .014, q = new THREE.Mesh(livre(e, h, .145, (graine * 5 + i * 11) % 32), matiereLivres()), p = new THREE.Group(); q.rotation.z = Math.PI / 2; q.position.set(h / 2, e / 2, .07); p.position.y = Y; p.rotation.y = ((graine + i * 3) % 5 - 2) * .08; p.add(q); g.add(p); Y += e + .0006 } mettre(g, x, y, z, ry) }
  const cadre = (image, l, h, x, y, z, ry) => { const o = pose('cadre', { contenu: 'portrait', graine: ++nb, largeur: l, hauteur: h }, x, y, z, ry, false), t = new THREE.CanvasTexture(image); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    o.traverse(m => { if (m.isMesh && m.material.map) { m.material = new THREE.MeshStandardMaterial({ map: t, roughness: .7 }); const u = m.geometry.attributes.uv; let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < u.count; i++) { a = Math.min(a, u.getX(i)); b = Math.max(b, u.getX(i)); c = Math.min(c, u.getY(i)); d = Math.max(d, u.getY(i)) } for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - a) / (b - a), (u.getY(i) - c) / (d - c)) } }) }

  /* ---------- la salle ---------- */
  reperes.cheminee = pose('cheminee', { matiere: 'brique', allumee: true }, S.x1 - .02, 0, -.62, -Math.PI / 2, true)
  {
    const f = new THREE.Group(); f.position.set(S.x1 - .02, .045, -.62); f.rotation.y = -Math.PI / 2; scene.add(f)
    reperes.cheminee.traverse(m => { if (m.name === 'effet_feu' || (m.isMesh && m.material.defines?.FAB_F === 16)) m.visible = false })
    const o = new THREE.Group(); o.position.z = .205; o.add(braises({ basse })); const v = feu({ basse }); v.position.y = .05; o.scale.set(1.16, 1.14, 1.1); o.add(v, etincelles(basse ? 12 : 22)); f.add(o); allumer('foyer', 'foyer', V3(S.x1 - .32, .33, -.62))
  }
  reperes.comptoir = poser(comptoirAuberge({ L: 1.5 }), S.x0 + .74, 0, -.95, Math.PI / 2, true, 'comptoir'); const HC = reperes.comptoir.userData.dessus
  for (const [z, x] of [[-1.42, .78], [-.50, .70], [-.40, .84]]) mettre(chope({ h: .12 }), S.x0 + x, HC, z, z * 5); poseLampe('salon', 'lampe', S.x0 + .66, HC, -1.52)
  mettre(sonnettes(), S.x0 + .046, 1.86, -.95, Math.PI / 2)
  reperes.table = pose('table_banquet', { longueur: 1.25 }, .36, 0, -1.16, 0, true); const TB = reperes.table.userData.taille[1]
  { const c = feuille(carteTrains(), .80, .5625); c.material.color.set('#5e5a52'); mettre(c, .36, TB + .002, -1.14, .04); mettre(chope({ h: .11 }), .88, TB, -1.38, 2); mettre(encrier(), -.14, TB, -1.38, .4) }
  poser(chaisePaille({}), .10, 0, -.44, Math.PI - .25, true, 'chaise')
  poser(bancHaut({ L: 1.0 }), 1.34, 0, S.z1 - .28, Math.PI, true, 'banc')
  cadre(estampe(0), .54, .39, -1.0, 1.52, S.z1 - .05, Math.PI); cadre(estampe(1), .48, .345, 1.62, 1.72, S.z1 - .05, Math.PI)
  reperes.horloge = pose('horloge', { heure: 10.25 }, 1.62, 0, S.z0 + .25, 0, true)

  /* ---------- la chambre dix ---------- */
  reperes.lit = poser(litBaldaquin(fab, { couleur: '#3a4a3a' }), CH.x0 + 1.10, 0, -1.02, Math.PI / 2, true, 'lit_baldaquin')
  reperes.chevet = poser(chevet({}), CH.x0 + .26, 0, .16, Math.PI / 2, true, 'chevet'); const HV = reperes.chevet.userData.dessus
  for (let i = 0; i < 4; i++) mettre(feuille(ecriture('notes', i), .085, .115), CH.x0 + .30 + (i % 2) * .03, HV + .001 + i * .0012, .04 + i * .035, Math.PI / 2 + (i - 1.5) * .3)
  poseBougie('chambre', CH.x0 + .14, HV, .31)
  poser(toilette({}), -2.16, 0, CH.z0 + .24, 0, true, 'toilette'); poseLampe('chambre', 'chambre', -1.90, .78, CH.z0 + .20)
  reperes.coffre = pose('coffre', { graine: 6 }, -3.35, 0, CH.z1 - .36, Math.PI, true); const HF = new THREE.Box3().setFromObject(reperes.coffre).max.y
  reperes.valise = mettre(valise({}), -3.35, HF, CH.z1 - .38, Math.PI)
  poser(chaisePaille({}), -4.55, 0, 1.52, 2.5, true, 'chaise'); cadre(estampe(1), .46, .33, -3.35, 1.62, CH.z1 - .012, Math.PI); cadre(estampe(2), .44, .32, -2.16, 1.62, CH.z0 + .012, 0)

  /* ---------- le cabinet du docteur Palmer ---------- */
  reperes.bureau = pose('bureau', { graine: 9 }, K.x1 - .42, 0, -.55, -Math.PI / 2, true); const HB = .766
  {
    const o = new THREE.Group(); o.position.set(K.x1 - .44, HB, -.55); o.rotation.y = -Math.PI / 2; scene.add(o); const s = new THREE.Mesh(new THREE.BoxGeometry(.40, .008, .29), new THREE.MeshStandardMaterial({ color: '#3a1d14', roughness: .55 })); s.position.set(-.04, .005, .04)
    o.add(s, placer(feuille(ecriture('police', 0), .15, .20), -.13, .010, .04, 0, .12), placer(feuille(ecriture('police', 1), .15, .20), .03, .012, .05, 0, -.10), placer(encrier(), -.42, 0, -.06)); const c = coupeCourse(); c.position.set(.40, c.userData.socle, -.12); o.add(c)
  }
  poseLampe('cabinet', 'cabinet', K.x1 - .34, HB, -1.10)
  reperes.fauteuil = poser(fauteuil(fab, { couleur: '#2c3a2c' }), 4.13, 0, 1.34, Math.PI + .34, true, 'fauteuil')
  { const c = poser(chevet({}), 3.36, 0, K.z1 - .22, Math.PI, true, 'gueridon'); poseLampe('cabinet2', 'cabinet', 3.36, c.userData.dessus, K.z1 - .20) }
  poser(bibliotheque({ l: 1.05, graine: 11 }), 3.35, 0, K.z0 + .20, 0, true, 'bibliotheque')
  pose('etagere_bocaux', { largeur: .9, hauteur: 1.9, rayons: 4 }, 5.12, 0, K.z1 - .18, Math.PI, true)
  cadre(estampe(2), .46, .33, K.x1 - .012, 1.62, .75, -Math.PI / 2); cadre(estampe(0), .60, .43, K.x1 - .012, 1.62, -.50, -Math.PI / 2); poseBougie('cabinet', K.x1 - .60, HB, -.98)

  /* ---------- l'office : le bocal, et l'essai de Taylor ---------- */
  const ZL = LA.z1 - .46
  reperes.table1 = pose('table_banquet', { longueur: 1.25 }, -.92, 0, ZL, 0, true); const TL = reperes.table1.userData.taille[1]
  reperes.bocal = mettre(bocalAutopsie({}), -.92, TL, ZL - .05, Math.PI + .3); mettre(feuille(ecriture('notes', 2), .13, .18), -.56, TL + .002, ZL - .04, Math.PI + .3); mettre(encrier(), -1.34, TL, ZL + .04, 2.8)
  reperes.table2 = pose('table_banquet', { longueur: 1.25 }, 1.18, 0, ZL, 0, true)
  mettre(verreLampe({ teinte: '#e8e2cc' }), 1.30, TL, ZL - .04, 0); mettre(verreLampe({ teinte: '#b98f5c' }), 1.12, TL, ZL - .04, 0); mettre(flacon40({ image: etiquette('Acide', 'pur'), couleur: '#dfe6e2' }), .80, TL, ZL, Math.PI + .2); mettre(balance(), 1.62, TL, ZL + .04, Math.PI)
  poseLampe('labo', 'office', -.52, TL, ZL + .16); poseLampe('labo2', 'office', .72, TL, ZL + .17)
  const et = poser(etagereBois({ L: .9 }), LA.x0 + .17, 0, 2.86, Math.PI / 2, true, 'etagere'); for (let i = 0; i < 6; i++) i % 2 ? mettre(chope({ h: .13 }), LA.x0 + .19, et.userData.rayons[1 + (i / 3 | 0)], 2.56 + (i % 3) * .28, i) : pose('bocal', { texte: ['MIEL', '', 'THÉ', '', 'SEL'][i] }, LA.x0 + .19, et.userData.rayons[1 + (i / 3 | 0)], 2.56 + (i % 3) * .28, Math.PI / 2, false)
  // une tablette au mur, au-dessus des lampes : les pots de l'office
  { const t = new THREE.Mesh(bois(2.0, .028, .20, 0, 0, 0, 'x'), matiereAcajou()); t.position.set(.10, 1.62, LA.z1 - .10); scene.add(t); for (let i = 0; i < 7; i++) i % 3 === 1 ? mettre(chope({ h: .12 + (i % 2) * .02 }), -.72 + i * .27, 1.634, LA.z1 - .11, i * 2) : pose('bocal', { texte: ['RIZ', '', 'ORGE', 'SUCRE', '', 'CLOUS', 'POIVRE'][i] }, -.72 + i * .27, 1.634, LA.z1 - .11, Math.PI, false) }
  pose('tonneau', {}, LA.x1 - .40, 0, 2.42, .4, true); pose('tonneau', {}, LA.x1 - .40, 0, 3.22, 1.2, true)

  /* ---------- poussières ---------- */
  const N = basse ? 45 : RENDU.poussieres, pts = new Float32Array(N * 3); for (let i = 0; i < N; i++) pts.set([-1.2 + Math.random() * 3.2, Math.random() * 2.3, -1.7 + Math.random() * 3], i * 3)
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  const gr = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32); return c })())
  const poussiere = new THREE.Points(pg, new THREE.PointsMaterial({ map: gr, color: '#fff0d8', size: .006, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(poussiere)
  anims.push(t => { const b = reperes.horloge?.userData.parties?.balancier; if (b) b.rotation.z = .12 * Math.sin(t * Math.PI) })   // un battement par seconde, comme le tic-tac
  anims.push(t => { cuite?.maj(t); poussiere.position.y = Math.sin(t * .12) * .05 })

  const { libre, pieceDe, devant } = circulation(ZONES, PORTES, colliders)
  const points = [
    { id: 'chevet', p: V3(CH.x0 + .32, HV + .03, .10), salle: 'chambre' }, { id: 'valise', p: V3(-3.35, HF + .12, CH.z1 - .40), salle: 'chambre' }, { id: 'carte', p: V3(.36, TB + .03, -1.10), salle: 'salon' },
    { id: 'bureau', p: V3(K.x1 - .48, HB + .03, -.55), salle: 'cabinet' }, { id: 'bocal', p: V3(-.92, TL + .12, ZL - .06), salle: 'labo' }, { id: 'cuivre', p: V3(1.21, TL + .13, ZL - .06), salle: 'labo' },
  ]
  for (const q of points) q.pied = devant(q.p, q.salle)
  return {
    scene, fab, colliders, boites, reperes, points, flammes, fenetre: F, fenetre2: F2, PLAN, SOURCES, get cuite() { return cuite },
    depart: { x: .10, z: 1.10, lacet: 0 }, accueil: [.35, 1.5, 1.0, .45, .35, .75, 1.0, -1.5], pieceDe, libre,
    async eclairer() {
      const lp = (id, k = .06) => { const f = flammes.find(x => x.id === id), c = SOURCES[f.src]; return { p: f.p, c: c.couleur, i: c.force * k } }, m = p => V3((p.x0 + p.x1) / 2, 1.45, (p.z0 + p.z1) / 2)
      const salle = (p, lampes) => ({ min: V3(p.x0, 0, p.z0), max: V3(p.x1, H, p.z1), centre: m(p), lampes })
      try {
        cuite = await eclairer(renderer, scene, { carte: carteCuite, sommets: sommetsCuits, atre: flammes.find(f => f.id === 'foyer').p, finesse: basse ? 256 : 512, salles: [
          salle(CH, [lp('chambre'), { p: V3(CH.x0 + .1, F2.y + F2.h * .6, F2.z), c: SOURCES.ciel.couleur, i: 1.8 }]), salle(S, [lp('foyer', .05), lp('salon')]), salle(K, [lp('cabinet', .045), lp('cabinet2', .045)]), salle(LA, [lp('labo', .045), lp('labo2', .045)]),
        ], boites: [CH, S, K, LA].map((p, i) => ({ min: V3(p.x0, -.1, p.z0), max: V3(p.x1, H + .1, p.z1), salle: i })) })
        // Le balancier de laiton pend tout contre l'âtre : la lumière cuite le faisait briller comme une lampe.
        // ECLAT_BALANCIER : 1 = lumière cuite telle quelle, .4 à .6 = laiton éclairé par le feu, 0 = noir.
        const ECLAT_BALANCIER = .5
        reperes.horloge?.userData.parties?.balancier?.traverse(o => { const l = o.geometry?.attributes.aL; if (!l) return; for (let i = 0; i < l.count; i++) for (let k = 0; k < 3; k++) l.array[i * 4 + k] *= ECLAT_BALANCIER; l.needsUpdate = true })
      } catch (e) {
        console.warn('Lumière cuite indisponible :', e.message); scene.environment = fab.environnement(renderer, 'atelier'); scene.environmentIntensity = .5; scene.add(new THREE.HemisphereLight('#aab4c4', '#584a38', 1.1))
        for (const f of flammes) if (SOURCES[f.src].force > 10) { const l = new THREE.PointLight(SOURCES[f.src].couleur, 2.8, 6, 1.6); l.position.copy(f.p); scene.add(l) }
      }
      return cuite
    },
    ouvrirPassage() {},
    maj(t, dt) { fab.maj(t); avancerFlammes(t); imageSuivante(basse); for (const a of anims) a(t, dt) },
  }
}
