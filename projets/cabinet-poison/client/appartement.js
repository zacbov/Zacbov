// L'appartement d'Henri Girard, rue de Châteaudun, bâti avec la Fabrique. Unités : mètres.
// Deux pièces : le SALON, bourgeois et bien tenu, et l'ARRIÈRE-PIÈCE, sans fenêtre, derrière la bibliothèque.

import * as THREE from 'three'
import FAB from './fabrique.js'
import { eclairer, LUMIERE, DECOUPE } from './lumiere.js'
import { recipient, tubeGelose, imageSuivante } from './verrerie.js'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { feu, braises, etincelles, flamme, bougie, avancerFlammes } from './flammes.js'
import { etuve, lampe, microscope, balance, loupe, encrier, feuille, fauteuil, petri, flacon, portoirFlacons } from './mobilier.js'
import { bois, bibliotheque, livre, matiereLivres, matiereAcajou, matieresPretes } from './livres.js'
import { redingote, redingotePrete } from './redingote.js'
import { scan, scansPrets } from './champignon.js'
import { ecriture, etiquette, planchesPretes } from './planches.js'
import { paysage, facade, tapisPersan } from './peintures.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { marmite } from './accessoires.js'
import { rideaux, literie, matiereTissu, tapis } from './tissus.js'
import carteCuite from './cuit/murs.webp'
import sommetsCuits from './cuit/meubles.bin'

/* RÉGLAGES DU RENDU
   exposition : luminosité générale (0,8 sombre à 1,6 claire)
   poussieres : particules en suspension (0 à 400) */
export const RENDU = { exposition: 1.1, poussieres: 180 }

/* LES SOURCES DE LUMIÈRE, telles que Blender les calcule. Toute modification demande « npm run cuire ».
   couleur ; force en watts de Blender ; rayon : taille de la source, donc douceur de ses ombres (m) */
export const SOURCES = {
  ciel:   { couleur: '#b9cdf0', force: 420 },                 // le jour gris qui entre par la fenêtre
  rayon:  { couleur: '#ffe2b8', force: 300 },                  // un reste de soleil bas, à travers la vitre
  lampe:  { couleur: '#ffc488', force: 26, rayon: .075 },     // la lampe à pétrole du secrétaire
  foyer:  { couleur: '#ff8a3a', force: 60, rayon: .13 },      // le feu dans la cheminée
  bougie: { couleur: '#ffb878', force: 5, rayon: .03 },
  arriere:{ couleur: '#ffd2a0', force: 62, rayon: .09 },      // la suspension de l'arrière-pièce
  paillasse:{ couleur: '#ffc488', force: 16, rayon: .075 },   // la lampe posée sur la paillasse
}

/* PLAN : le salon occupe les x négatifs, l'arrière-pièce les x positifs, la cloison est en x = 0. */
export const PLAN = {
  salon: { x0: -4.6, x1: -0.06, z0: -3.1, z1: 3.1 },
  arriere: { x0: 0.06, x1: 3.3, z0: -2.3, z1: 2.3 },
  plafond: 2.95,
  passage: { z: -1.15, l: 1.0 },   // l'ouverture que masque la bibliothèque
}

const dans = (p, x, z, m = .32) => x > p.x0 + m && x < p.x1 - m && z > p.z0 + m && z < p.z1 - m

/** Tout ce qu'il faut avoir décodé avant de bâtir la scène. */
export const matieres = () => Promise.all([redingotePrete, scansPrets, planchesPretes, matieresPretes()])

export function construireAppartement(renderer, { qualite = 'haute', vr = false } = {}) {
  const basse = qualite === 'basse'
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a0c12')
  const fab = FAB.creer(THREE, basse ? { qualite: 'basse' } : {})
  let cuite = null
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
  LUMIERE.flamme = .05; LUMIERE.foyer = .20; DECOUPE.carte = 1280
  const colliders = [], boites = [], reperes = {}, anims = []   // boites : l'emprise au sol de chaque meuble, pour vérifier le plan

  const M = (n, o) => fab.mat(n, { espace: 'monde', ...o })
  const plan = (w, h, mat, x, y, z, rx = 0, ry = 0, cuit = true) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.receiveShadow = true
    m.userData.cuire = cuit          // sol, murs et plafonds reçoivent l'occlusion cuite
    scene.add(m); return m
  }
  const boite = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m
  }
  // Les objets que l'on a refaits mieux que la Fabrique
  let nb = 0
  const PROPRES = {
    bougie: () => bougie(fab, { graine: ++nb }),
    lampe_petrole: () => lampe({ graine: ++nb, basse }),
    etuve: () => etuve({ basse }),
    microscope: () => microscope(),
    balance: () => balance(),
    loupe: () => loupe(),
    fauteuil: o => fauteuil(fab, o),
    livre: ({ pile = 1, graine = 1 }) => { const g = new THREE.Group(), l = []; let y = 0; for (let i = 0; i < pile; i++) { const e = .026 + ((graine * 7 + i * 5) % 4) * .006, h = .215 - i * .016, q = livre(e, h, .15 - i * .008, (graine * 5 + i * 11) % 32); q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ((graine + i * 3) % 5 - 2) * .09, Math.PI / 2, 'YZX'))); q.translate(h / 2, y + e / 2, .07); y += e + .0005; l.push(q) } g.add(new THREE.Mesh(fusionner(l), matiereLivres())); g.name = 'livre'; return g },
  }
  const placer = (o, x, y, z, rx = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); return o }
  const pose = (nom, opts, x, y, z, ry = 0, solide = true) => {
    const o = PROPRES[nom] ? PROPRES[nom](opts) : fab.objet(nom, opts); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); o.updateMatrixWorld(true)
    o.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true } })
    if (solide) {
      const union = new THREE.Box3()
      for (const c of o.userData.colliders || []) {
        const b = new THREE.Box3(new THREE.Vector3(...c.min), new THREE.Vector3(...c.max)).applyMatrix4(o.matrixWorld)
        if (b.min.y < 1.3) { colliders.push(b); union.union(b) }
      }
      if (!union.isEmpty()) boites.push({ nom, b: union })
    }
    return o
  }

  /* ---------- sols, plafonds, murs ---------- */
  const S = PLAN.salon, A = PLAN.arriere, H = PLAN.plafond
  const parquet = M('bois', { couleur: '#6a4a2c', axe: 'z', planche: .13, etat: .65 })
  const tomette = M('carrelage', { couleur: '#8a5440', couleur2: '#6a5a4a', carreau: .2, etat: .7 })
  const platre = M('beton', { couleur: '#c6bda8', etat: .08, echelle: .06, salete: 0, usure: .12 })
  const tapisserie = M('damas', { couleur: '#5c6750', couleur2: '#8f8858', motif: .15, etat: .35 })
  const nue = M('beton', { couleur: '#a99e89', etat: 0, echelle: .06, salete: .12, usure: 0, rouille: 0 })

  const XC = -.03   // la face salon de la cloison : sols, plafond et murs vont jusque-là, sans joint
  plan(XC - S.x0, S.z1 - S.z0, parquet, (S.x0 + XC) / 2, 0, (S.z0 + S.z1) / 2, -Math.PI / 2)
  plan(A.x1 - .03, A.z1 - A.z0, tomette, (.03 + A.x1) / 2, 0, (A.z0 + A.z1) / 2, -Math.PI / 2)
  plan(XC - S.x0, S.z1 - S.z0, platre, (S.x0 + XC) / 2, H, (S.z0 + S.z1) / 2, Math.PI / 2)
  plan(A.x1 - .03, A.z1 - A.z0, platre, (.03 + A.x1) / 2, H, (A.z0 + A.z1) / 2, Math.PI / 2)

  {
    // L'épaisseur de la cloison, visible quand la bibliothèque a pivoté : seuil, tableaux et linteau
    const q = PLAN.passage, bo = M('bois_sombre', { axe: 'y', planche: 9 })
    boite(.06, .012, q.l, bo, 0, -.004, q.z); for (const s of [-1, 1]) boite(.064, 2.15, .02, bo, 0, 1.075, q.z + s * (q.l / 2 - .009)); boite(.064, .02, q.l, bo, 0, 2.142, q.z)
  }

  // Fenêtre du salon, sur le mur de l'ouest (x = x0)
  const F = { z: .35, w: 1.35, y: .95, h: 1.75 }
  const pan = (z0, z1, y0, y1) => plan(z1 - z0, y1 - y0, tapisserie, S.x0, (y0 + y1) / 2, (z0 + z1) / 2, 0, Math.PI / 2)
  pan(S.z0, F.z - F.w / 2, 0, H); pan(F.z + F.w / 2, S.z1, 0, H)
  pan(F.z - F.w / 2, F.z + F.w / 2, 0, F.y); pan(F.z - F.w / 2, F.z + F.w / 2, F.y + F.h, H)
  plan(XC - S.x0, H, tapisserie, (S.x0 + XC) / 2, H / 2, S.z0)                      // mur nord du salon
  plan(XC - S.x0, H, tapisserie, (S.x0 + XC) / 2, H / 2, S.z1, 0, Math.PI)           // mur sud

  // Cloison en x = 0, percée du passage que masque la bibliothèque
  const P = PLAN.passage
  const cl = (z0, z1, y0, y1, ry, x, mat) => plan(z1 - z0, y1 - y0, mat, x, (y0 + y1) / 2, (z0 + z1) / 2, 0, ry)
  for (const [x, ry, mat] of [[-0.03, -Math.PI / 2, tapisserie], [0.03, Math.PI / 2, nue]]) {
    cl(S.z0, P.z - P.l / 2, 0, H, ry, x, mat); cl(P.z + P.l / 2, S.z1, 0, H, ry, x, mat)
    cl(P.z - P.l / 2, P.z + P.l / 2, 2.15, H, ry, x, mat)
  }
  // Murs de l'arrière-pièce
  plan(A.x1 - .03, H, nue, (.03 + A.x1) / 2, H / 2, A.z0); plan(A.x1 - .03, H, nue, (.03 + A.x1) / 2, H / 2, A.z1, 0, Math.PI)
  plan(A.z1 - A.z0, H, nue, A.x1, H / 2, (A.z0 + A.z1) / 2, 0, -Math.PI / 2)

  /* ---------- dehors : une cour grise de 1918 ---------- */
  plan(7, 5.6, new THREE.MeshBasicMaterial({ map: facade(), fog: false, color: new THREE.Color(1.25, 1.3, 1.4) }), S.x0 - 3.2, 2.3, F.z, 0, Math.PI / 2, false)
  reperes.fenetre = pose('fenetre', { largeur: F.w, hauteur: F.h, rideaux: false }, S.x0, F.y, F.z, Math.PI / 2, false); reperes.fenetre.add(rideaux({ l: F.w, h: F.h, couleur: '#6a6250' }))

  /* ---------- le salon ---------- */
{
    // Le tapis : une dalle de 9 mm et ses franges
    const o = new THREE.Group(); o.name = 'tapis'; o.position.set(-2.5, .006, .3); o.rotation.y = Math.PI / 2; scene.add(o)
    const dessus = tapis(2.3, 3.1, tapisPersan()); dessus.position.y = .004
    const bord = new THREE.Mesh(new THREE.BoxGeometry(2.3, .008, 3.1), new THREE.MeshStandardMaterial({ color: '#2a1a16', roughness: 1 })); bord.position.y = -.001
    const fr = []; for (let i = 0; i < 230; i++) for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(.006, .055 + (i * 37 % 10) * .0016); q.rotateX(-Math.PI / 2); q.rotateY(((i * 53) % 17 - 8) * .022); q.translate(-1.145 + i * .01, 0, s * 1.578); fr.push(q) }
    const franges = new THREE.Mesh(fusionner(fr), new THREE.MeshStandardMaterial({ color: '#a8946c', roughness: 1, side: THREE.DoubleSide })); o.add(dessus, bord, franges)
  }
  reperes.cheminee = pose('cheminee', { matiere: 'marbre', allumee: true }, -4.55, 0, -1.5, Math.PI / 2)
  {
    // Le foyer : bûches et braises, flammes en volume, étincelles ; la grille de la Fabrique reste.
    const f = new THREE.Group(); f.position.set(-4.55, .045, -1.5); f.rotation.y = Math.PI / 2; scene.add(f); reperes.foyer = f
    reperes.cheminee.traverse(m => { if (m.name === 'effet_feu' || (m.isMesh && m.material.defines?.FAB_F === 16)) m.visible = false })
    const o = new THREE.Group(); o.position.z = .205; o.add(braises({ basse })); const v = feu({ basse }); v.position.y = .05; o.scale.set(1.16, 1.14, 1.1); o.add(v, etincelles(basse ? 12 : 22)); f.add(o)
  }
  reperes.secretaire = pose('bureau', { graine: 7 }, -2.75, 0, -2.72, 0)
  pose('chaise', { graine: 4 }, -2.75, 0, -1.95, Math.PI)
  reperes.fauteuil = pose('fauteuil', { couleur: '#3a190f', matiere: 'cuir' }, -1.5, 0, 1.25, -2.2)
  reperes.horloge = pose('horloge', { heure: 10.2 }, -4.35, 0, 2.4, Math.PI / 2)
  reperes.cadre = pose('cadre', { contenu: 'portrait', graine: 5, largeur: .55, hauteur: .72 }, -2.4, 1.78, S.z0 + .02, 0, false)
  pose('lampe_petrole', { allumee: true }, -2.3, .765, -2.76, 0, false)
  pose('livre', { pile: 3, graine: 11 }, -3.25, .765, -2.78, .5, false)
  // Le coin cuisine : table, marmite, bol
  reperes.table = pose('table_banquet', { longueur: 1.15 }, -1.0, 0, -2.5, 0)
  const TH = reperes.table.userData.taille[1]
  reperes.marmite = marmite({ contenu: '#6a5a3a' }); reperes.marmite.scale.setScalar(.50); placer(reperes.marmite, -1.05, TH + .065, -2.5, 0, .3); scene.add(reperes.marmite)
  // L'eau de rinçage y est restée : une vraie cuve, trouble au fond (le faux disque de la Fabrique s'efface).
  reperes.marmite.traverse(m => { if (m.isMesh && m.material.defines?.FAB_F === 6) m.visible = false })
  {
    const eau = recipient([[0, .02], [.03, .2], [.16, .288], [.38, .268]], { k: .48, ml: 1900, couleur: '#8a6a34', distance: .08, trouble: 1.6, depot: 13, couleurDepot: '#6a4a28', paroi: false, basse })
    eau.position.set(-1.05, TH + .14 * .48, -2.5); scene.add(eau); reperes.eauMarmite = eau
  }
  pose('flacon', { forme: 'becher', couleur: '#d8d0b8', niveau: .2, graine: 2 }, -.65, TH, -2.66, 0, false)
  pose('bocal', { texte: 'SEL' }, -.68, TH, -2.3, .4, false)
  pose('chaise', { graine: 9 }, -1.0, 0, -1.72, Math.PI)
  // Le portemanteau et la redingote
  {
    const b = fab.constructeur(3, .4), bo = fab.mat('bois_sombre', { axe: 'y', planche: 9 }), la = fab.mat('laiton')
    b.cyl(bo, .035, 1.78, 0, .89, 0, { seg: 12 }); b.cyl(bo, .22, .04, 0, .02, 0, { seg: 20 })
    for (let i = 0; i < 4; i++) { const a = i * 1.57; b.tuyau(la, [[Math.cos(a) * .04, 1.66, Math.sin(a) * .04], [Math.cos(a) * .15, 1.7, Math.sin(a) * .15], [Math.cos(a) * .17, 1.62, Math.sin(a) * .17]], .012, { coude: .03, seg: 6 }) }
    const o = b.fin('portemanteau'); o.position.set(-.55, 0, 2.55); scene.add(o); reperes.portemanteau = o
    // Suspendue par l'encolure, un peu de biais ; un melon coiffe le mât.
    const manteau = redingote(); manteau.position.set(-.62, .60, 2.44); manteau.rotation.y = 3.7; scene.add(manteau)
    const melon = new THREE.Mesh(new THREE.LatheGeometry([[.150, .012], [.157, .020], [.150, .018], [.112, .004], [.098, .006], [.099, .040], [.097, .070], [.083, .100], [.052, .118], [.001, .122]].map(q => new THREE.Vector2(...q)), basse ? 28 : 48), new THREE.MeshStandardMaterial({ color: '#17161a', roughness: .82, side: THREE.DoubleSide })), ruban = new THREE.Mesh(new THREE.CylinderGeometry(.1003, .0995, .026, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#0c0b0e', roughness: .45 }))
    const ch = new THREE.Group(); ch.name = 'melon'; ruban.position.y = .021; melon.scale.z = 1.14; ruban.scale.z = 1.14; ch.add(melon, ruban); ch.position.set(-.55, 1.745, 2.55); ch.rotation.set(.12, .5, .08); scene.add(ch); reperes.redingote = manteau
  }

  /* ---------- ce qui fait un salon de 1918 : boiseries, corniche, porte, trumeau, objets ---------- */
  const MH = 1.13                    // dessus du manteau de cheminée
  {
    const b = fab.constructeur(12, .35), la = m => fab.mat('bois_sombre', { axe: m, planche: 9, couleur: '#7a5434', etat: .3 }), pl = fab.mat('peinture_creme', { usure: .1, salete: .25, rouille: 0 })
    /** Un pan de soubassement de A à B le long d'un mur. n : normale vers la pièce. */
    const lambris = (ax, x0, x1, fixe, n) => {
      const L = x1 - x0, c = (x0 + x1) / 2, B = (mat, l, h, e, u, y, d, r) => ax === 'x' ? b.boite(mat, l, h, e, u, y, fixe + n * d, { r }) : b.boite(mat, e, h, l, fixe + n * d, y, u, { r })
      const m = la(ax); B(m, L, .86, .012, c, .43, .006, 0); B(m, L, .035, .04, c, .885, .02, 0); B(m, L, .02, .026, c, .855, .013, 0); B(m, L, .17, .026, c, .085, .013, 0)
      const n0 = Math.max(1, Math.round(L / .72)), w = L / n0
      for (let i = 0; i < n0; i++) { const u = x0 + w * (i + .5), a = w - .16; if (a < .1) continue
        for (const y of [.22, .8]) B(m, a, .022, .014, u, y, .018, 0); for (const s of [-1, 1]) B(m, .022, .58, .014, u + s * (a / 2), .51, .018, 0) }
    }
    lambris('x', S.x0, S.x1, S.z0, 1); lambris('x', S.x0, -1.95, S.z1, -1); lambris('x', -.95, S.x1, S.z1, -1)
    lambris('z', S.z0, S.z1, S.x0, 1); lambris('z', S.z0, P.z - P.l / 2, -.03, -1); lambris('z', P.z + P.l / 2, S.z1, -.03, -1)
    // Corniche de plâtre, en trois ressauts
    for (const [h, e, y] of [[.03, .15, H - .015], [.05, .1, H - .05], [.05, .05, H - .1]]) {
      for (const [z, n] of [[S.z0, 1], [S.z1, -1]]) b.boite(pl, S.x1 - S.x0, h, e, (S.x0 + S.x1) / 2, y, z + n * e / 2, { r: 0 })
      for (const [x, n] of [[S.x0, 1], [-.03, -1]]) b.boite(pl, e, h, S.z1 - S.z0, x + n * e / 2, y, (S.z0 + S.z1) / 2, { r: 0 })
    }
    // La rosace du plafond
    b.tore(pl, .34, .022, -2.4, H - .004, .1, { vers: 'y-', seg: 40, seg2: 8 }); b.tore(pl, .2, .014, -2.4, H - .004, .1, { vers: 'y-', seg: 32, seg2: 8 })
    // La porte du palier, à deux vantaux de panneaux
    const po = fab.mat('bois_sombre', { axe: 'y', planche: 9, couleur: '#7a5434', etat: .3 }), lt = fab.mat('laiton'), X = -1.45, W = .86, HP = 2.12, Z = S.z1
    b.boite(po, W, HP, .03, X, HP / 2, Z - .02, { r: .002 }); for (const s of [-1, 1]) b.boite(po, .11, HP + .11, .06, X + s * (W / 2 + .055), (HP + .11) / 2, Z - .03, { r: .008 }); b.boite(po, W + .3, .13, .08, X, HP + .1, Z - .04, { r: .012 })
    for (const s of [-1, 1]) for (const [y, h] of [[.42, .5], [1.42, 1.08]]) { const a = .3, cx = X + s * .2; b.boite(po, a - .06, h - .06, .012, cx, y, Z - .04, { r: .006 }); for (const t of [-1, 1]) { b.boite(po, a, .022, .016, cx, y + t * h / 2, Z - .042, { r: .006 }); b.boite(po, .022, h, .016, cx + t * a / 2, y, Z - .042, { r: .006 }) } }
    b.cyl(lt, .012, .05, X + .37, 1.02, Z - .035, { vers: 'z-', seg: 10 }); b.sphere(lt, .026, X + .37, 1.02, Z - .098, { seg: 14, seg2: 10 })
    const o = b.fin('boiseries'); scene.add(o); o.updateMatrixWorld(true)
  }
  /** Remplace le portrait de série d'un cadre par une petite huile. */
  const toile = (o, graine, heure) => { o.traverse(m => { if (m.isMesh && m.material.map) { m.material = new THREE.MeshStandardMaterial({ map: paysage(graine, 384, 512, heure), roughness: .42 }); const u = m.geometry.attributes.uv; let a = 9, b = -9, c = 9, d = -9; for (let i = 0; i < u.count; i++) { a = Math.min(a, u.getX(i)); b = Math.max(b, u.getX(i)); c = Math.min(c, u.getY(i)); d = Math.max(d, u.getY(i)) } for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) - a) / (b - a), (u.getY(i) - c) / (d - c)) } }); return o }
  toile(reperes.cadre, 3, .8)
  reperes.trumeau = pose('cadre', { contenu: 'miroir', graine: 2, largeur: .95, hauteur: 1.15 }, S.x0 + .02, MH + .68, -1.5, Math.PI / 2, false)
  for (const z of [-2.08, -.92]) pose('bougie', { allumee: true }, -4.36, MH, z, 0, false)
  pose('livre', { pile: 2, graine: 4 }, -4.36, MH, -1.72, .3, false)
  pose('globe', {}, -3.75, 0, -2.72, .6)
  pose('armoire_bois', {}, -2.95, 0, S.z1 - .34, Math.PI)
  toile(pose('cadre', { contenu: 'portrait', graine: 9, largeur: .5, hauteur: .66 }, -.05, 1.72, 1.3, -Math.PI / 2, false), 8, .3)
  toile(pose('cadre', { contenu: 'portrait', graine: 14, largeur: .36, hauteur: .46 }, -.05, 1.66, .45, -Math.PI / 2, false), 21, .6)
  {   // le dessus du secrétaire : un buvard, une lettre, l'encrier et la loupe
    const o = new THREE.Group(); o.position.set(-2.75, .766, -2.62); o.rotation.y = .06; scene.add(o)
    const b = new THREE.Mesh(bois(.40, .006, .28, 0, .003, 0, 'x'), matiereAcajou()); const bu = new THREE.Mesh(new THREE.BoxGeometry(.37, .004, .25), new THREE.MeshStandardMaterial({ color: '#2f4136', roughness: .95 })); bu.position.y = .008
    o.add(b, bu, placer(feuille(ecriture('facture', 2), .21, .29), .03, .011, .02, 0, .18), placer(encrier(), -.30, .004, -.02), placer(loupe(), .27, .004, .09, 0, .9))
  }
  {
    // Le guéridon, près du fauteuil
    const b = fab.constructeur(6, .4), bo = fab.mat('bois_sombre', { axe: 'x', planche: 9 })
    b.tour(bo, [[0, .66], [.24, .66], [.255, .672], [.25, .688], [0, .69]], 0, 0, 0, { seg: 32 }); b.tour(bo, [[.02, .1], [.045, .16], [.022, .26], [.03, .42], [.018, .56], [.05, .66]], 0, 0, 0, { seg: 14 })
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; b.tuyau(bo, [[0, .16, 0], [Math.sin(a) * .12, .13, Math.cos(a) * .12], [Math.sin(a) * .22, .02, Math.cos(a) * .22]], [.022, .014], { coude: .05, seg: 7 }) }
    const o = b.fin('gueridon'); o.position.set(-.6, 0, .55); scene.add(o); o.updateMatrixWorld(true); const c = new THREE.Box3(V3(-.84, 0, .31), V3(-.36, .7, .79)); colliders.push(c); boites.push({ nom: 'gueridon', b: c })
    pose('livre', { graine: 21 }, -.66, .692, .59, .8, false); pose('pipe', {}, -.52, .71, .45, 1.2, false)
  }

  /* ---------- la bibliothèque, qui est une porte ---------- */
  {
    const pivot = new THREE.Group(); pivot.name = 'bibliotheque'; pivot.position.set(.02, 0, P.z + P.l / 2); scene.add(pivot)
    const biblio = bibliotheque({ l: 1.05, h: 2.15, p: .34, graine: 5 })
    biblio.position.set(0, 0, -P.l / 2); biblio.rotation.y = -Math.PI / 2
    { const m = fab.objet('mortier', {}), v = biblio.userData.vide; m.position.set(...v); m.scale.setScalar(.62); biblio.add(m) }   // un mortier d'apothicaire, à la place des livres manquants
    pivot.add(biblio); reperes.bibliotheque = pivot; reperes.biblioMeuble = biblio
    anims.push(() => { })
  }

  /* ---------- l'arrière-pièce ---------- */
  pose('etagere_bocaux', { largeur: 1.1, hauteur: 1.9, rayons: 4 }, 1.15, 0, A.z0 + .18, 0)
  reperes.paillasse = pose('comptoir', { longueur: 1.7, plateau: 'bois_sombre' }, 2.92, 0, .9, -Math.PI / 2)
  const PH = reperes.paillasse.userData.taille[1]
  reperes.etuve = pose('etuve', {}, 2.90, 0, -1.55, -Math.PI / 2)
  reperes.microscope = pose('microscope', {}, 2.95, PH, 1.45, -1.2, false)
  pose('balance', {}, 2.86, PH, .38, -1.4, false)
  /* La verrerie de la paillasse : le moteur de liquides du projet de laboratoire (voir verrerie.js).
     [forme, millilitres, couleur vue à travers `distance` m, distance, trouble, dépôt, x, z] */
  const arriere = new THREE.Group(); arriere.userData.sansCuisson = true; scene.add(arriere); reperes.liquidesArriere = arriere
  const VERRERIE = [
    ['ballon', 150, '#b98a3a', .07, 14, 0, 3.02, .62],            // bouillon de culture, louche
    ['erlenmeyer', 75, '#4f6a2c', .05, 3, 60, 2.84, .78],         // macération de champignons, son dépôt
    ['fiole', 62, '#7a3614', .05, 0, 0, 3.08, .82],                // extrait brun, limpide
    ['becher', 120, '#d8c48c', .06, 46, 0, 2.95, 1.02],            // lait de gélose
    ['bocal', 260, '#c9b26a', .1, 2, 26, 3.08, 1.2],             // spécimen dans l'alcool
  ]
  reperes.verrerie = []
  for (const [forme, ml, couleur, distance, trouble, depot, x, z] of VERRERIE) {
    const v = recipient(forme, { ml: ml * 2.4, couleur, distance: distance * 1.3, trouble, depot, basse, k: 1.34 })
    v.position.set(x, PH + (v.userData.pied || 0), z); arriere.add(v); reperes.verrerie.push(v)
  }
  {
    // Un portoir de bois et ses tubes de gélose.
    const b = fab.constructeur(2, .4), bo = fab.mat('bois_clair', { axe: 'z', planche: 9 })
    b.boite(bo, .05, .012, .2, 0, .006, 0, { r: .002 }); for (const y of [.05, .09]) for (const x of [-.0165, .0165]) b.boite(bo, .012, .008, .2, x, y, 0, { r: .001 })
    for (const z of [-.095, .095]) b.boite(bo, .05, .1, .01, 0, .05, z, { r: .002 })
    const o = b.fin('portoir'); o.position.set(2.72, PH, .98); scene.add(o)
    for (let i = 0; i < 5; i++) { const t = tubeGelose({ basse }); t.position.set(2.72, PH + .014, .98 - .068 + i * .034); t.rotation.y = -1.57 + i * .5; arriere.add(t) }
  }
  reperes.paillasseTable = pose('table_banquet', { longueur: 1.0 }, 1.65, 0, 1.45, Math.PI / 2)
  reperes.panier = (() => {
    const b = fab.constructeur(5, .5), os = fab.mat('corde', { couleur: '#9a7a4a' })
    b.loft(os, [{ y: 0, rx: .16, rz: .13, n: 2 }, { y: .14, rx: .2, rz: .16, n: 2 }], 0, 0, 0, { seg: 20, dessus: false })
    b.tore(os, .19, .012, 0, .14, 0, { vers: 'y+', seg: 22, seg2: 6 })
    const o = b.fin('panier'); o.position.set(1.62, .02, 1.5); scene.add(o)
    // La récolte, pêle-mêle : phalloïdes surtout, et quelques sosies
    const c = new THREE.Group(); c.name = 'recolte'; c.position.set(1.62, .05, 1.5); scene.add(c)
      for (const [q, x, y, z, a, b2, d] of [[scan('phalloide', .105), -.05, .035, .03, 1.25, .4, .2], [scan('phalloide', .09), .07, .05, -.03, 1.0, 2.6, .5], [scan('rougissante', .095), .02, .075, .06, -.5, 1.2, .4], [scan('couche', .07), -.06, .05, -.06, 1.35, 4, .1], [scan('mouches', .10), .04, .055, .07, -1.1, 2.2, .3]]) { q.position.set(x, y, z); q.rotation.set(a, b2, d); c.add(q) }
    return o
  })()
  /* La paillasse de bactériologie : trois boîtes de Petri ensemencées et les flacons de réactifs.
     [milieu, colonies, teinte des colonies] — la troisième est celle du bouillon de Pernotte. */
  {
    const T = reperes.paillasseTable.userData.taille, HT = T[1], x0 = 1.65, z0 = 1.45
    const B = [['#4c5684', 20, '#d8cfae', -.30], ['#4c5684', 14, '#d6ccaa', -.12], ['#4c5684', 9, '#e2dcc6', .07]]
    reperes.petri = []
    B.forEach(([c, n, t, dz], i) => {
      const b = petri({ couleur: c, colonies: n, graine: i + 3, teinte: t })
      b.position.set(x0 - .05 + (i % 2) * .09, HT, z0 + dz); b.rotation.y = i * 1.1
      scene.add(b); reperes.petri.push(b)
    })
    const po = portoirFlacons(4); po.position.set(x0 + .02, HT, z0 + .30); po.rotation.y = -.25; scene.add(po)
    const R = [['Lactose', 'et tournesol', '#2f4a8a'], ['Sérum', 'de Widal', '#7a2c18'], ['Fuchsine', 'phéniquée', '#8a1c3a'], ['Alcool', 'à 90°', '#4a4a3a']]
    R.forEach(([t, s2, c], i) => {
      const f = flacon({ couleur: c, image: etiquette(t, s2) })
      f.position.set(x0 + .02 - Math.sin(-.25) * 0, HT + .010, z0 + .30); f.position.x += Math.cos(-.25) * (-.078 + i * .052); f.position.z += Math.sin(-.25) * (-.078 + i * .052)
      f.rotation.y = -.25 + i * .4; scene.add(f)
    })
  }
  reperes.lit = pose('lit', {}, .62, 0, .95, Math.PI / 2)
  {
    // le sommier de fer reste ; matelas, oreiller et couvertures en vraie étoffe remplacent les pavés de toile
    const ote = []; reperes.lit.traverse(m => { if (m.isMesh && m.material.defines?.FAB_F === fab.mat('toile_kaki').defines.FAB_F) ote.push(m) }); for (const m of ote) m.removeFromParent()
    const mt = new THREE.Mesh(new RoundedBoxGeometry(.78, .13, 1.88, 3, .04), matiereTissu('lin', '#b9b19c')); mt.position.y = .49
    const l = literie({ sx: .64, sz: 1.03, couverture: '#6a6248', oreillers: 0 }); l.position.y = -.098; const q = new THREE.Group(); q.rotation.y = Math.PI / 2; q.add(mt, l); reperes.lit.add(q)
  }
  reperes.malle = pose('coffre', { graine: 6 }, 2.2, 0, -.35, .2)
  pose('lampe_petrole', { allumee: true }, 3.06, PH, .14, 0, false)
  // La suspension : une lampe à pétrole au bout d'une chaîne, sous son abat-jour de tôle émaillée
  pose('lampe_petrole', { allumee: true }, 1.75, 1.72, -.1, 0, false)
  {
    const b = fab.constructeur(9, .4), la = fab.mat('laiton'), em = fab.mat('email', { couleur: '#2f4a3c' })
    for (let i = 0; i < 9; i++) b.tore(la, .017, .0035, 0, 2.36 + i * .032 * 2, 0, { vers: i % 2 ? 'x+' : 'z+', seg: 10, seg2: 5 })
    b.cyl(la, .045, .03, 0, H - .015, 0, { seg: 16 }); b.tuyau(la, [[0, 2.35, 0], [.15, 2.2, 0], [.15, 1.8, 0], [.06, 1.715, 0]], .005, { coude: .05, seg: 6 }); b.tuyau(la, [[0, 2.35, 0], [-.15, 2.2, 0], [-.15, 1.8, 0], [-.06, 1.715, 0]], .005, { coude: .05, seg: 6 })
    b.cyl(la, .07, .008, 0, 1.714, 0, { seg: 18 }); b.tour(em, [[.05, 2.28], [.2, 2.2], [.203, 2.193], [.198, 2.19], [.05, 2.27]], 0, 0, 0, { seg: 32 })
    const o = b.fin('suspension'); o.position.set(1.75, 0, -.1); scene.add(o)
  }
  pose('bougie', { allumee: true }, 1.72, reperes.paillasseTable.userData.taille[1], 1.12, 0, false)

  /* ---------- la lumière : cuite, sauf secours ----------
     flammes : où brûle chaque source ; Blender s'en sert pour cuire, le jeu pour les reflets. */
  const TH2 = reperes.paillasseTable.userData.taille[1]
  const flammes = [
    { id: 'lampe', src: 'lampe', p: V3(-2.3, .765 + .265, -2.76) },
    { id: 'foyer', src: 'foyer', p: V3(-4.55 + .3, .33, -1.5) },
    { id: 'bougie1', src: 'bougie', p: V3(-4.36, MH + .215, -2.08) }, { id: 'bougie2', src: 'bougie', p: V3(-4.36, MH + .215, -.92) },
    { id: 'arriere', src: 'arriere', p: V3(1.75, 1.72 + .265, -.1) }, { id: 'paillasse', src: 'paillasse', p: V3(3.06, PH + .265, .14) }, { id: 'bougie3', src: 'bougie', p: V3(1.72, TH2 + .215, 1.12) },
  ]

  /* ---------- poussières dans le rayon ---------- */
  const N = basse ? 60 : RENDU.poussieres, pts = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) pts.set([-4.4 + Math.random() * 3.4, Math.random() * 2.6, F.z - 1.4 + Math.random() * 2.8], i * 3)
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  const grain = new THREE.CanvasTexture((() => {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')
    const d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = d; g.fillRect(0, 0, 32, 32); return c
  })())
  const poussiere = new THREE.Points(pg, new THREE.PointsMaterial({ map: grain, color: '#ffe8c0', size: .006, transparent: true, opacity: .42, depthWrite: false, blending: THREE.AdditiveBlending }))
  scene.add(poussiere)

  anims.push((t, dt) => {
    cuite?.maj(t)
    poussiere.rotation.y = t * .01; poussiere.position.y = Math.sin(t * .13) * .05
    if (arriere.visible) for (const v of reperes.verrerie) v.userData.cuve.tick(dt)
    reperes.eauMarmite.userData.cuve.tick(dt)
    if (reperes.horloge?.userData.parties?.balancier) reperes.horloge.userData.parties.balancier.rotation.z = .12 * Math.sin(t * Math.PI)
  })

  /* LES LIEUX CLIQUABLES
     p    : le point visé (là où la pastille se poserait)
     pied : où l'enquêteur va se placer pour l'examiner. Les deux suivent les meubles ci-dessus. */
  /** Peut-on se tenir là ? Une seule règle, pour la marche comme pour les points d'approche. */
  const estLibre = (x, z, ouvert) => {
    const ok = dans(S, x, z) || (ouvert && dans(A, x, z)) ||
      (ouvert && Math.abs(x) < .4 && z > P.z - P.l / 2 + .2 && z < P.z + P.l / 2 - .2)
    if (!ok) return false
    for (const b of colliders) if (x > b.min.x - .25 && x < b.max.x + .25 && z > b.min.z - .25 && z < b.max.z + .25) return false
    return true
  }
  /** Où se tenir pour examiner un objet : on recule depuis lui vers le milieu de la pièce jusqu'à trouver de la place. */
  const devant = (p, salle) => {
    const cx = (salle.x0 + salle.x1) / 2, cz = (salle.z0 + salle.z1) / 2
    let dx = cx - p.x, dz = cz - p.z, d = Math.hypot(dx, dz) || 1
    dx /= d; dz /= d
    for (let r = .42; r < 2.6; r += .05) {
      for (const a of [0, .3, -.3, .6, -.6, 1, -1]) {
        const c = Math.cos(a), s2 = Math.sin(a)
        const x = p.x + (dx * c - dz * s2) * r, z = p.z + (dz * c + dx * s2) * r
        if (estLibre(x, z, true)) return V3(x, 0, z)
      }
    }
    return V3(cx, 0, cz)
  }
  const points = [
    { id: 'secretaire', p: V3(-2.75, .78, -2.4), salle: S },
    { id: 'redingote', p: V3(-.55, 1.3, 2.5), salle: S },
    { id: 'cuisine', p: V3(-1.05, TH + .1, -2.5), salle: S },
    { id: 'bibliotheque', p: V3(-.06, 1.2, -1.15), salle: S },
    { id: 'etuve_obj', p: V3(2.78, .72, -1.55), salle: A },
    { id: 'panier_obj', p: V3(1.62, .14, 1.5), salle: A },
    { id: 'petri_obj', p: V3(1.65, reperes.paillasseTable.userData.taille[1] + .05, 1.42), salle: A },
    { id: 'malle', p: V3(2.2, .32, -.35), salle: A },
  ]
  for (const q of points) q.pied = devant(q.p, q.salle)

  const biblio = points.find(q => q.id === 'bibliotheque')
  if (biblio) biblio.pied = V3(-.75, 0, P.z)

  return {
    scene, fab, colliders, boites, reperes, points, flammes, fenetre: F, PLAN, SOURCES, get cuite() { return cuite },
    depart: { x: -2.2, z: 1.6, lacet: -2.5 },
    /** Dans quelle pièce on se tient : la cloison est en x = 0. */
    pieceDe: x => x > .03 ? 'arriere' : 'salon',
    /** L'arrière-pièce n'existe pas tant que la bibliothèque n'a pas pivoté. */
    cachee: (o, passage) => o.piece === 'arriere' && passage < .9,
    /** La bibliothèque ne se signale que vue de face, avant d'être ouverte. */
    devantPassage: (pos, passage) => passage < .05 && pos.z > PLAN.passage.z - 1.3,
    /** Pose la lumière cuite. À attendre avant la première image. */
    async eclairer() {
      const lp = (id, k) => { const f = flammes.find(x => x.id === id), c = SOURCES[f.src]; return { p: f.p, c: c.couleur, i: c.force * k } }
      try {
        cuite = await eclairer(renderer, scene, { carte: carteCuite, sommets: sommetsCuits, atre: flammes.find(f => f.id === 'foyer').p, finesse: basse ? 256 : 512, salles: [
          { min: V3(S.x0, 0, S.z0), max: V3(S.x1, H, S.z1), centre: V3(-2.3, 1.45, -.2), lampes: [{ p: V3(S.x0 + .1, F.y + F.h * .6, F.z), c: SOURCES.ciel.couleur, i: 3.2 }, lp('lampe', .06)] },
          { min: V3(A.x0, 0, A.z0), max: V3(A.x1, H, A.z1), centre: V3(1.75, 1.45, .1), lampes: [lp('arriere', .06), lp('paillasse', .06)] },
        ] })
      } catch (e) {
        // Secours : sans lumière cuite, quelques lampes simples plutôt qu'une pièce noire.
        console.warn('Lumière cuite indisponible :', e.message); scene.environment = fab.environnement(renderer, 'atelier'); scene.environmentIntensity = .5
        scene.add(new THREE.HemisphereLight('#aab0c4', '#584432', 1.2))
        for (const f of flammes) if (SOURCES[f.src].force > 5) { const l = new THREE.PointLight(SOURCES[f.src].couleur, 3, 6, 1.6); l.position.copy(f.p); scene.add(l) }
      }
      // Les liquides troubles prennent la clarté du lieu où ils sont posés.
      const clarte = (o, k = 1.5) => { const c = o.userData.cuve, l = cuite?.clarte(o.getWorldPosition(V3())); if (c && l) c.mat.uniforms.ambiant.value.set(l.x, l.y, l.z).multiplyScalar(k) }
      for (const v of [...reperes.verrerie, reperes.eauMarmite]) clarte(v)
      arriere.traverse(m => { if (m.material?.uniforms?.ambiant && m.material.uniforms.teint) { const l = cuite?.clarte(m.getWorldPosition(V3())); if (l) m.material.uniforms.ambiant.value.copy(l).multiplyScalar(1.5) } })
      arriere.visible = false; return cuite
    },
    /** Vrai si l'on peut se tenir là : dans l'une des deux pièces, ou dans le passage s'il est ouvert. */
    libre: estLibre,
    /** Ouvre la bibliothèque : elle pivote et découvre le passage. */
    ouvrirPassage(k) { reperes.bibliotheque.rotation.y = -k * 1.35; arriere.visible = k > 0 },
    maj(t, dt) { fab.maj(t); avancerFlammes(t); imageSuivante(basse); for (const a of anims) a(t, dt) },
  }
}

/** Portraits dessinés une fois pour le carnet (les suspects de l'affaire, s'il y en a). */
export { FAB }
