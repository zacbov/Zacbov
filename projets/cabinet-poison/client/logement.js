// Le logement des Nozière, 9 rue de Madagascar, sixième étage sur cour. Août 1933, une heure du matin.
// Deux pièces, une cuisine, une alcôve : tout y est de série, usé, tenu proprement. Rien de bourgeois.
// Même méthode que l'appartement de Girard : la lumière est cuite d'avance (voir lumiere.js).

import * as THREE from 'three'
import FAB from './fabrique.js'
import { eclairer, LUMIERE, DECOUPE } from './lumiere.js'
import { recipient, imageSuivante } from './verrerie.js'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bois, matiereAcajou, matieresPretes, livre, matiereLivres } from './livres.js'
import { feuille, encrier } from './mobilier.js'
import { cuisiniere, poele, buffet, coiffeuse, evier, ampoule, rideau, tableToile, litFer, chaisePaille, etagereBois, email } from './mobilier33.js'
import { ecriture, planchesPretes } from './planches.js'
import { paysage, facade } from './peintures.js'
import carteCuite from './cuit/noziere/murs.webp'
import sommetsCuits from './cuit/noziere/meubles.bin'

/* RÉGLAGES DU RENDU
   exposition : luminosité générale (0,8 sombre à 1,6 claire) ; poussieres : particules en suspension */
export const RENDU = { exposition: 1.15, poussieres: 90 }

/* LES SOURCES, telles que Blender les calcule. Toute modification demande « npm run cuire noziere ».
   En 1933 le logement est à l'électricité : des ampoules nues, qui ne vacillent pas. */
export const SOURCES = {
  aube:    { couleur: '#4e6a96', force: 120 },                  // la nuit d'août qui pâlit, par la cour
  reverbere:{ couleur: '#ffcf8a', force: 90 },                 // le bec de gaz de la rue, six étages plus bas
  ampoule: { couleur: '#ffd9a4', force: 55, rayon: .035 },     // suspension de la salle à manger
  cuisine: { couleur: '#ffdcb0', force: 58, rayon: .030 },
  chambre: { couleur: '#ffd09a', force: 48, rayon: .030 },
  fille:   { couleur: '#ffd4a2', force: 38, rayon: .026 },
}

/* LE PLAN — quatre zones en enfilade, comme un logement ouvrier de la rue de Madagascar. */
export const PLAN = {
  cuisine: { x0: -4.30, x1: -2.50, z0: -1.30, z1: 1.30 },
  sejour:  { x0: -2.50, x1: 0.60, z0: -2.20, z1: 2.20 },
  chambre: { x0: 0.60, x1: 3.50, z0: -2.20, z1: 0.10 },
  fille:   { x0: 0.60, x1: 3.50, z0: 0.10, z1: 2.20 },
  plafond: 2.55,
  portes: {                                            // [axe fixe, position, centre, largeur]
    cuisine: { x: -2.50, z: .35, l: .90 },
    chambre: { x: 0.60, z: -1.20, l: .92 },
    fille:   { x: 0.60, z: 1.35, l: .92 },             // celle-ci n'a qu'un rideau
  },
}
const ZONES = ['cuisine', 'sejour', 'chambre', 'fille']
const dans = (p, x, z, m = .30) => x > p.x0 + m && x < p.x1 - m && z > p.z0 + m && z < p.z1 - m

/** Tout ce qu'il faut avoir décodé avant de bâtir la scène. */
export const matieres = () => Promise.all([planchesPretes, matieresPretes()])

export function construireLogement(renderer, { qualite = 'haute', vr = false } = {}) {
  const basse = qualite === 'basse'
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#080a10')
  const fab = FAB.creer(THREE, basse ? { qualite: 'basse' } : {})
  let cuite = null
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
  const colliders = [], boites = [], reperes = {}, anims = []
  LUMIERE.flamme = .012; LUMIERE.foyer = 0; DECOUPE.carte = 1280   // l'électricité ne danse pas comme une flamme

  const M = (n, o) => fab.mat(n, { espace: 'monde', ...o })
  const plan = (w, h, mat, x, y, z, rx = 0, ry = 0, cuit = true) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.userData.cuire = cuit
    scene.add(m); return m
  }
  const placer = (o, x, y, z, rx = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0); return o }
  /** Pose un meuble et enregistre son emprise au sol, pour que l'on ne marche pas dedans. */
  const poser = (o, x, y, z, ry = 0, solide = true, nom = '') => {
    o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); o.updateMatrixWorld(true)
    if (solide) {
      const t = o.userData.taille, b = t
        ? new THREE.Box3(V3(-t[0] / 2, 0, -t[2] / 2), V3(t[0] / 2, Math.min(1.3, t[1]), t[2] / 2)).applyMatrix4(o.matrixWorld)
        : new THREE.Box3().setFromObject(o)
      b.max.y = Math.min(b.max.y, 1.3); colliders.push(b); boites.push({ nom: nom || o.name, b })
    }
    return o
  }
  /** `ex` resserre l'objet en largeur (1 = tel quel). */
  const pose = (nom, opts, x, y, z, ry = 0, solide = true, ex = 1) => {
    const o = fab.objet(nom, opts); o.scale.x = ex; o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); o.updateMatrixWorld(true)
    o.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true } })
    if (solide) {
      const union = new THREE.Box3()
      for (const c of o.userData.colliders || []) {
        const b = new THREE.Box3(V3(...c.min), V3(...c.max)).applyMatrix4(o.matrixWorld)
        if (b.min.y < 1.3) { colliders.push(b); union.union(b) }
      }
      if (!union.isEmpty()) boites.push({ nom, b: union })
    }
    return o
  }

  /* ---------- sols, plafonds, murs ---------- */
  const H = PLAN.plafond, C = PLAN.cuisine, S = PLAN.sejour, CH = PLAN.chambre, FI = PLAN.fille
  const parquet = M('bois', { couleur: '#7a5a38', axe: 'z', planche: .11, etat: .78 })
  const tomette = M('carrelage', { couleur: '#9a5f44', couleur2: '#7a5444', carreau: .16, etat: .8 })
  const platre = M('beton', { couleur: '#cdc6b4', etat: .12, echelle: .06, salete: .1, usure: .2 })
  const papierPeint = M('damas', { couleur: '#6e6450', couleur2: '#9a9076', motif: .1, etat: .55 })
  const papierFleur = M('damas', { couleur: '#7e6a62', couleur2: '#a8907e', motif: .22, etat: .5 })
  const peint = M('peinture_creme', { couleur: '#b8bdb2', usure: .35, salete: .3, rouille: 0 })

  const sol = (p, mat) => plan(p.x1 - p.x0, p.z1 - p.z0, mat, (p.x0 + p.x1) / 2, 0, (p.z0 + p.z1) / 2, -Math.PI / 2)
  const plaf = p => plan(p.x1 - p.x0, p.z1 - p.z0, platre, (p.x0 + p.x1) / 2, H, (p.z0 + p.z1) / 2, Math.PI / 2)
  sol(C, tomette); sol(S, parquet); sol(CH, parquet); sol(FI, parquet)
  for (const p of [C, S, CH, FI]) plaf(p)

  // Les fenêtres : une sur la cour dans le mur nord du séjour (F.x : centre), une plus petite à l'ouest dans la cuisine (FC.z)
  const F = { mur: 'nord', x: -1.10, z: S.z0, w: 1.15, y: .95, h: 1.55 }, FC = { z: .10, w: .70, y: 1.05, h: 1.10 }
  /**
   * Un pan de mur percé d'ouvertures. `axe` dit le long de quoi il court ('z' : mur à x fixe).
   * Chaque trou est { c: centre, l: largeur, y0: bas (0 pour une porte), y1: haut }.
   * Le mur est découpé en bandes pleines : rien ne se superpose, rien ne manque.
   */
  const cloison = (mat, axe, fixe, a0, a1, ry, trous = []) => {
    const q = (b0, b1, y0, y1) => { if (b1 - b0 < .004 || y1 - y0 < .004) return
      axe === 'z' ? plan(b1 - b0, y1 - y0, mat, fixe, (y0 + y1) / 2, (b0 + b1) / 2, 0, ry)
                  : plan(b1 - b0, y1 - y0, mat, (b0 + b1) / 2, (y0 + y1) / 2, fixe, 0, ry) }
    let x = a0
    for (const t of [...trous].sort((u, v) => u.c - v.c)) {
      q(x, t.c - t.l / 2, 0, H)
      if ((t.y0 || 0) > 0) q(t.c - t.l / 2, t.c + t.l / 2, 0, t.y0)
      if (t.y1 < H) q(t.c - t.l / 2, t.c + t.l / 2, t.y1, H)
      x = t.c + t.l / 2
    }
    q(x, a1, 0, H)
  }
  const P = PLAN.portes, PORTE = p => ({ c: p.z, l: p.l, y1: 2.05 }), SEP = { c: 2.05, l: 1.25, y1: 2.05 }
  // la cuisine : fenêtre sur cour à l'ouest, porte vers le séjour à l'est
  cloison(peint, 'z', C.x0, C.z0, C.z1, Math.PI / 2, [{ c: FC.z, l: FC.w, y0: FC.y, y1: FC.y + FC.h }])
  cloison(peint, 'x', C.z0, C.x0, C.x1, 0); cloison(peint, 'x', C.z1, C.x0, C.x1, Math.PI)
  cloison(peint, 'z', C.x1 - .015, C.z0, C.z1, -Math.PI / 2, [PORTE(P.cuisine)])
  // le séjour
  cloison(papierPeint, 'z', S.x0 + .015, S.z0, S.z1, Math.PI / 2, [PORTE(P.cuisine)])
  cloison(papierPeint, 'x', S.z0, S.x0, S.x1, 0, [{ c: F.x, l: F.w, y0: F.y, y1: F.y + F.h }])
  cloison(papierPeint, 'x', S.z1, S.x0, S.x1, Math.PI)
  cloison(papierPeint, 'z', S.x1 - .015, S.z0, S.z1, -Math.PI / 2, [PORTE(P.chambre), PORTE(P.fille)])
  // la chambre et celle de la fille, derrière : mêmes ouvertures vues de l'autre côté
  cloison(papierFleur, 'z', CH.x0 + .015, CH.z0, FI.z1, Math.PI / 2, [PORTE(P.chambre), PORTE(P.fille)])
  cloison(papierFleur, 'x', CH.z0, CH.x0, CH.x1, 0)
  cloison(papierFleur, 'z', CH.x1, CH.z0, FI.z1, -Math.PI / 2)
  cloison(papierFleur, 'x', FI.z1, FI.x0, FI.x1, Math.PI)
  cloison(papierFleur, 'x', CH.z1 - .015, CH.x0, CH.x1, Math.PI, [SEP])
  cloison(papierFleur, 'x', FI.z0 + .015, FI.x0, FI.x1, 0, [SEP])

  // l'épaisseur des ouvertures : des chambranles de bois peint
  {
    const b = fab.constructeur(3, .5), bo = fab.mat('bois_sombre', { axe: 'y', planche: 9, couleur: '#6a5438', etat: .5 })
    /** Le chambranle d'une ouverture : deux montants et un linteau, dans l'épaisseur de la cloison. */
    const cham = (x, z, l, selonZ = true) => {
      if (selonZ) { for (const s of [-1, 1]) b.boite(bo, .07, 2.06, .024, x, 1.03, z + s * (l / 2), { r: .003 }); b.boite(bo, .07, .026, l + .048, x, 2.065, z, { r: .003 }) }
      else { for (const s of [-1, 1]) b.boite(bo, .024, 2.06, .07, x + s * (l / 2), 1.03, z, { r: .003 }); b.boite(bo, l + .048, .026, .07, x, 2.065, z, { r: .003 }) }
    }
    cham(C.x1 - .008, P.cuisine.z, P.cuisine.l)
    cham(S.x1 - .008, P.chambre.z, P.chambre.l); cham(S.x1 - .008, P.fille.z, P.fille.l)
    cham(SEP.c, CH.z1 - .008, SEP.l, false)
    const o = b.fin('chambranles'); scene.add(o); o.updateMatrixWorld(true)
  }

  /* ---------- dehors : la cour, six étages plus bas ---------- */
  // Les façades d'en face sont plus larges que ce qu'on voit de biais : aucun bord noir dans l'embrasure.
  plan(15, 12, new THREE.MeshBasicMaterial({ map: facade(), fog: false, color: new THREE.Color(.22, .26, .36) }), F.x, 2.6, S.z0 - 4.2, 0, 0, false)
  plan(13, 10.4, new THREE.MeshBasicMaterial({ map: facade(), fog: false, color: new THREE.Color(.20, .24, .34) }), C.x0 - 3.8, 2.4, FC.z, 0, Math.PI / 2, false)
  reperes.fenetre = pose('fenetre', { largeur: F.w, hauteur: F.h, rideaux: false, couleur: '#7a7466' }, F.x, F.y, S.z0 + .03, 0, false)
  reperes.fenetreCuisine = pose('fenetre', { largeur: FC.w, hauteur: FC.h, rideaux: false, couleur: '#7a7466' }, C.x0 + .03, FC.y, FC.z, Math.PI / 2, false)

  /* ---------- la salle à manger : la table servie, le buffet, la suspension ---------- */
  // TX, TZ : le centre de la table. Tout ce qu'on y a servi, et la suspension, la suivent.
  const TX = -1.0, TZ = 0
  reperes.table = poser(tableToile({}), TX, 0, TZ, .06)
  const TH = reperes.table.userData.dessus
  // Le dossier d'une chaise est du côté -z. La troisième est restée contre le mur : on n'a servi que deux verres.
  for (const [x, z, a] of [[TX, TZ + .74, Math.PI], [TX, TZ - .74, 0], [-2.25, -.78, Math.PI / 2]]) poser(chaisePaille({}), x, 0, z, a, true, 'chaise')
  // Les deux verres servis, et le troisième resté propre sur l'égouttoir de la cuisine.
  reperes.verres = []
  for (const [dx, dz] of [[-.16, -.10], [.17, .06]]) {
    const v = recipient('verre', { ml: 22, couleur: '#efe9d8', distance: .05, trouble: 5.5, depot: 150, couleurDepot: '#fffaf0', basse, k: 1.5 })
    v.position.set(TX + dx, TH, TZ + dz); scene.add(v); reperes.verres.push(v)
  }
  reperes.buffet = poser(buffet({}), -1.84, 0, 1.94, Math.PI, true, 'buffet')
  {
    // Le livret de caisse d'épargne, sorti du buffet et posé dessus : personne ne l'y laisse jamais.
    const d = reperes.buffet.userData.dessus
    const l = feuille(ecriture('livret', 0), .115, .165); placer(l, -1.95, d + .003, 1.84, 0, .2); scene.add(l); reperes.livret = l
    const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .012, .17), matiereAcajou()); placer(p, -1.60, d + .006, 1.86, 0, -.1); scene.add(p)
  }
  reperes.suspension = (() => {
    const o = ampoule({ fil: .62 }); o.position.set(TX, H, TZ); scene.add(o)
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .02, 14), email('#d8d4c8')); r.position.set(TX, H - .01, TZ); scene.add(r)
    return o
  })()
  pose('cadre', { contenu: 'portrait', graine: 11, largeur: .38, hauteur: .48 }, -.45, 1.62, S.z1 - .03, Math.PI, false)

  /* ---------- la cuisine : la cuisinière à gaz, l'évier, le troisième verre ---------- */
  reperes.cuisiniere = poser(cuisiniere({}), -4.02, 0, -.75, Math.PI / 2)
  reperes.evier = poser(evier({}), -4.06, 0, FC.z + .55, Math.PI / 2)
  {
    const [ex, ey] = reperes.evier.userData.egouttoir
    const v = recipient('verre', { ml: 0, couleur: '#efe9d8', distance: .05, trouble: 0, basse, k: 1.5 })
    v.position.set(-4.06, ey, FC.z + .55 - ex); v.rotation.z = Math.PI; scene.add(v); reperes.verrePropre = v
  }
  // L'étagère est posée au sol, le dos contre la cloison, entre le coin et la porte.
  reperes.etagere = poser(etagereBois({}), C.x1 - .02 - .13, 0, -.80, -Math.PI / 2, true, 'etagere')
  for (let i = 0; i < 5; i++) pose('bocal', { texte: ['SEL', 'CAFÉ', 'RIZ', 'SUCRE', 'FARINE'][i] }, C.x1 - .16, reperes.etagere.userData.rayons[i > 2 ? 2 : 1], -1.05 + (i % 3) * .25, -Math.PI / 2 + .1 * (i - 2), false)
  reperes.lampeCuisine = (() => { const o = ampoule({ fil: .40, abat: false }); o.position.set(-3.40, H, 0); scene.add(o); return o })()

  /* ---------- la chambre des parents : le lit, le poêle, l'armoire ---------- */
  // Le lit est rangé dans l'angle du fond, tête au mur de droite : la porte et le passage vers la fille restent libres.
  reperes.lit = poser(litFer({}), CH.x1 - .99, 0, CH.z0 + .70, -Math.PI / 2, true, 'lit')
  reperes.poele = poser(poele({}), .93, 0, -1.90, 0)
  pose('armoire_bois', {}, 3.07, 0, CH.z1 - .37, Math.PI, true, .56)
  poser(chaisePaille({}), .87, 0, -.16, Math.PI, true, 'chaise')
  reperes.lampeChambre = (() => { const o = ampoule({ fil: .34, abat: false }); o.position.set(2.1, H, -1.1); scene.add(o); return o })()
  {
    // Une table de chevet, et le verre d'eau de la mère, renversé
    const t = new THREE.Group(); const m = matiereAcajou(), B = [bois(.34, .024, .30, 0, .55, 0, 'x')]
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.push(bois(.032, .55, .032, sx * .14, .275, sz * .12, 'y'))
    B.push(bois(.30, .018, .26, 0, .22, 0, 'x'))
    t.add(new THREE.Mesh(fusionner(B), m)); poser(t, 1.35, 0, -2.02, 0, true, 'chevet')
  }

  /* ---------- la chambre de la fille : la coiffeuse, le lit étroit, le rideau ---------- */
  reperes.coiffeuse = poser(coiffeuse({}), FI.x1 - .23, 0, .64, -Math.PI / 2)
  {
    const d = reperes.coiffeuse.userData.dessus
    pose('flacon', { forme: 'fiole', couleur: '#b8446a', niveau: .6, graine: 4 }, 3.20, d, .36, .4, false)
    pose('flacon', { forme: 'becher', couleur: '#d8c8a8', niveau: .3, graine: 7 }, 3.36, d, .50, -.3, false)
  }
  reperes.litFille = poser(litFer({ l: .86, L: 1.84 }), FI.x1 - .96, 0, FI.z1 - .47, -Math.PI / 2, true, 'lit_fille')
  reperes.rideau = (() => { // tiré sur le côté de l'embrasure, pendu à sa tringle : on passe à côté
    const r = rideau({ l: .30, h: 1.96, brule: true }); r.position.set(S.x1 + .085, .98 + .03, P.fille.z + P.fille.l / 2 - .13); r.rotation.y = Math.PI / 2; scene.add(r)
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.010, .010, P.fille.l + .16, 10), email('#8a6a34')); tr.rotation.x = Math.PI / 2; tr.position.set(S.x1 + .085, 2.0, P.fille.z); scene.add(tr); return r })()
  reperes.lampeFille = (() => { const o = ampoule({ fil: .30, abat: false }); o.position.set(2.3, H, 1.3); scene.add(o); return o })()
  {
    // Les livres de classe de Violette, en pile : elle disait à ses amies préparer son baccalauréat
    const g = new THREE.Group(), l = []
    let y = 0; for (let i = 0; i < 4; i++) { const e = .024 + (i % 3) * .005, h = .20 - i * .009, q = livre(e, h, .14, (i * 7) % 32); q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, (i % 3 - 1) * .08, Math.PI / 2, 'YZX'))); q.translate(h / 2, y + e / 2, .07); y += e + .0006; l.push(q) }
    g.add(new THREE.Mesh(fusionner(l), matiereLivres())); placer(g, 3.34, reperes.coiffeuse.userData.dessus, .92, 0, .9); scene.add(g)
  }

  /* ---------- la lumière ---------- */
  const flammes = [
    { id: 'sejour', src: 'ampoule', p: V3(TX, H - .62 - .066, TZ) },
    { id: 'cuisine', src: 'cuisine', p: V3(-3.40, H - .40 - .066, 0) },
    { id: 'chambre', src: 'chambre', p: V3(2.1, H - .34 - .066, -1.1) },
    { id: 'fille', src: 'fille', p: V3(2.3, H - .30 - .066, 1.3) },
  ]

  /* ---------- poussières ---------- */
  const N = basse ? 40 : RENDU.poussieres, pts = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) pts.set([-2.4 + Math.random() * 2.6, Math.random() * 2.3, -1.2 + Math.random() * 2.4], i * 3)
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3))
  const grain = new THREE.CanvasTexture((() => {
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')
    const d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = d; g.fillRect(0, 0, 32, 32); return c
  })())
  const poussiere = new THREE.Points(pg, new THREE.PointsMaterial({ map: grain, color: '#ffe8c0', size: .005, transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending }))
  scene.add(poussiere)

  anims.push((t, dt) => {
    cuite?.maj(t)
    poussiere.rotation.y = t * .008; poussiere.position.y = Math.sin(t * .11) * .04
    for (const v of reperes.verres) v.userData.cuve.tick(dt)
  })

  /* ---------- où l'on peut aller, et ce que l'on voit ---------- */
  const pieceDe = (x, z) => {
    for (const n of ZONES) { const p = PLAN[n]; if (x >= p.x0 - .05 && x <= p.x1 + .05 && z >= p.z0 - .05 && z <= p.z1 + .05) return n }
    return 'sejour'
  }
  const estLibre = (x, z) => {
    let ok = ZONES.some(n => dans(PLAN[n], x, z))
    if (!ok) for (const [n, p] of Object.entries(PLAN.portes)) {   // les embrasures
      if (Math.abs(x - p.x) < .30 && Math.abs(z - p.z) < p.l / 2 - .18) { ok = true; break }
    }
    if (!ok && Math.abs(z - PLAN.chambre.z1) < .32 && Math.abs(x - 2.05) < 1.25 / 2 - .18) ok = true
    if (!ok) return false
    for (const b of colliders) if (x > b.min.x - .25 && x < b.max.x + .25 && z > b.min.z - .25 && z < b.max.z + .25) return false
    return true
  }
  const devant = (p, salle) => {
    const q = PLAN[salle], cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2
    let dx = cx - p.x, dz = cz - p.z, d = Math.hypot(dx, dz) || 1
    dx /= d; dz /= d
    for (let r = .42; r < 2.6; r += .05) for (const a of [0, .3, -.3, .6, -.6, 1, -1, 1.5, -1.5]) {
      const c = Math.cos(a), s = Math.sin(a)
      const x = p.x + (dx * c - dz * s) * r, z = p.z + (dz * c + dx * s) * r
      if (estLibre(x, z) && pieceDe(x, z) === salle) return V3(x, 0, z)
    }
    return V3(cx, 0, cz)
  }
  const points = [
    { id: 'verres', p: V3(TX, TH + .05, TZ), salle: 'sejour' },
    { id: 'buffet', p: V3(-1.90, reperes.buffet.userData.dessus + .04, 1.82), salle: 'sejour' },
    { id: 'cuisiniere', p: V3(-3.95, .92, -.75), salle: 'cuisine' },
    { id: 'poele', p: V3(.93, .46, -1.70), salle: 'chambre' },
    { id: 'coiffeuse', p: V3(3.10, .64, .64), salle: 'fille' },
  ]
  for (const q of points) q.pied = devant(q.p, q.salle)

  return {
    scene, fab, colliders, boites, reperes, points, flammes, fenetre: F, fenetre2: { ...FC, x: C.x0 }, PLAN, SOURCES, get cuite() { return cuite },
    depart: { x: .10, z: 1.50, lacet: .75 },
    accueil: [-.35, 1.55, 1.05, .45, .35, -1.9, .95, -1.0],
    pieceDe,
    async eclairer() {
      const lp = (id, k) => { const f = flammes.find(x => x.id === id), c = SOURCES[f.src]; return { p: f.p, c: c.couleur, i: c.force * k } }
      try {
        cuite = await eclairer(renderer, scene, { carte: carteCuite, sommets: sommetsCuits, finesse: basse ? 256 : 512, salles: [
          { min: V3(C.x0, 0, C.z0), max: V3(C.x1, H, C.z1), centre: V3(-3.3, 1.5, 0), lampes: [lp('cuisine', .06), { p: V3(C.x0 + .1, FC.y + FC.h * .6, FC.z), c: SOURCES.aube.couleur, i: .8 }] },
          { min: V3(S.x0, 0, S.z0), max: V3(S.x1, H, S.z1), centre: V3(-1.1, 1.5, .2), lampes: [lp('sejour', .06), { p: V3(F.x, F.y + F.h * .6, S.z0 + .1), c: SOURCES.aube.couleur, i: 1.1 }] },
          { min: V3(CH.x0, 0, CH.z0), max: V3(FI.x1, H, FI.z1), centre: V3(2.1, 1.5, 0), lampes: [lp('chambre', .06), lp('fille', .06)] },
        ], boites: [[C, 0], [S, 1], [CH, 2], [FI, 2]].map(([p, i]) => ({ min: V3(p.x0, -.1, p.z0), max: V3(p.x1, H + .1, p.z1), salle: i })) })
      } catch (e) {
        console.warn('Lumière cuite indisponible :', e.message); scene.environment = fab.environnement(renderer, 'atelier'); scene.environmentIntensity = .45
        scene.add(new THREE.HemisphereLight('#8a94b4', '#4a4030', 1.1))
        for (const f of flammes) { const l = new THREE.PointLight(SOURCES[f.src].couleur, 2.4, 6, 1.6); l.position.copy(f.p); scene.add(l) }
      }
      const clarte = (o, k = 1.5) => { const c = o.userData.cuve, l = cuite?.clarte(o.getWorldPosition(V3())); if (c && l) c.mat.uniforms.ambiant.value.set(l.x, l.y, l.z).multiplyScalar(k) }
      for (const v of reperes.verres) clarte(v)
      return cuite
    },
    libre: (x, z) => estLibre(x, z),
    ouvrirPassage() {},
    maj(t, dt) { fab.maj(t); imageSuivante(basse); for (const a of anims) a(t, dt) },
  }
}
