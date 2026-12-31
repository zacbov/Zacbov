// Les tissus : rideaux noués, courtepointe, draps, oreillers, nappe. Les formes viennent d'une vraie chute d'étoffe (cuisson/tissus.py) ;
// ici on les habille de velours, de laine ou de lin, et on les pose sur les lits et les fenêtres.
import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ouvrir, geometries } from './paquet.js'
import { etoffe } from './redingote.js'
import { laiton } from './mobilier.js'
import donnees from './matieres/tissus.bin'

/* RÉGLAGES DES ÉTOFFES : duvet = liseré clair des bords (0 = coton, 2 = velours) ; relief = grain du tissage (0 à 1,5) */
const ETOFFES = { velours: { rug: .78, relief: .45, duvet: 2.0 }, laine: { rug: .97, relief: 1.3, duvet: 1.0 }, lin: { rug: .93, relief: .75, duvet: .35 }, soie: { rug: .55, relief: .25, duvet: .5 } }

let pieces = null
/** À attendre avant de bâtir une scène. */
export const tissusPrets = ouvrir(donnees).then(p => { pieces = new Map(geometries(p)) })
/** Une étoffe tombée : toujours une copie, car chaque exemplaire porte sa propre lumière cuite. miroir : retournée de gauche à droite. */
export function drape(nom, { sx = 1, sy = 1, sz = 1, miroir = false } = {}) {
  const g = pieces.get(nom).clone(), P = g.attributes.position, N = g.attributes.normal
  if (miroir) { for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)) } const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t } }
  return g.scale(sx, sy, sz)
}
const image = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t }
const _m = new Map()
/** sorte : velours, laine, lin ou soie. motif : une image répétée, `metre` fois par mètre. */
export function matiereTissu(sorte, couleur, motif = null, metre = 1) {
  const k = sorte + couleur + (motif?.uuid || ''); if (_m.has(k)) return _m.get(k)
  const e = ETOFFES[sorte], m = etoffe(couleur, e.rug, e.relief, e.duvet); m.side = THREE.DoubleSide; if (motif) { motif.repeat.set(metre, metre); m.map = motif } _m.set(k, m); return m
}
const mesh = (g, m, nom) => { const o = new THREE.Mesh(g, m); o.name = nom; return o }
const clair = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color('#d8b46a'), k).getHexString()

/** Une cordelière torsadée autour d'une ellipse, avec son gland. */
function embrasse(a, b, couleur) {
  const pts = [], n = 120; for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, s = t * 16; pts.push(new THREE.Vector3(Math.cos(t) * (a + .003 * Math.cos(s)), .012 * Math.cos(t) + .003 * Math.sin(s), Math.sin(t) * (b + .003 * Math.cos(s)))) }
  const L = [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, .0062, 7)], gl = new THREE.LatheGeometry([[0, 0], [.004, 0], [.010, -.012], [.007, -.022], [.013, -.030], [.016, -.085], [0, -.085]].map(p => new THREE.Vector2(...p)), 14); gl.translate(a * .35, -.015, b + .010); L.push(gl)
  return mesh(fusionner(L.map(g => { const q = g.index ? g.toNonIndexed() : g; return q })), matiereTissu('soie', couleur), 'embrasse')
}
/** Deux rideaux froncés, retenus de chaque côté, sur leur tringle. l, h : la fenêtre ; origine en bas, au nu du mur, comme la fenêtre de la Fabrique. */
export function rideaux({ l, h, couleur, sorte = 'velours' }) {
  const g = new THREE.Group(), m = matiereTissu(sorte, couleur), sy = (h + .30) / 1.45, y0 = h + .105 - 1.45 * sy, X = l / 2 + .235, la = laiton(), sx = Math.min(1.12, .36 + l * .55), T = []; g.name = 'rideaux'
  const tr = new THREE.CylinderGeometry(.012, .012, l + .60, 12); tr.rotateZ(Math.PI / 2); tr.translate(0, h + .115, .115); T.push(tr); for (const s of [-1, 1]) { const b = new THREE.SphereGeometry(.024, 14, 10); b.translate(s * (l / 2 + .31), h + .115, .115); T.push(b); const p = new THREE.CylinderGeometry(.008, .008, .115, 8); p.rotateX(Math.PI / 2); p.translate(s * (l / 2 + .27), h + .115, .057); T.push(p) }
  for (const s of [-1, 1]) {
    g.add(new THREE.Mesh(drape('rideau', { sx, sy, sz: .92, miroir: s > 0 }).translate(s * X, y0, .115), m))
    for (let i = 0; i < 7; i++) { const a = new THREE.TorusGeometry(.019, .0024, 6, 18); a.rotateY(Math.PI / 2); a.translate(s * (X - (.02 + i * .053) * sx), h + .112, .115); T.push(a) }
    const e = embrasse(.064 * sx, .046, clair(couleur, .55)); e.position.set(s * (X - .055 * sx), y0 + (1.45 - .60 * 1.5 + .055) * sy, .115); e.scale.x = s; g.add(e)
  }
  g.add(new THREE.Mesh(fusionner(T.map(q => q.toNonIndexed())), la)); return g
}

/** Une pile de linge plié : des bords ronds, des couches qui bâillent. origine : dessous de la pile. e : épaisseur d'une pièce. */
export function lingePlie(l, p, n, matiere, e = .017) {
  const g = new THREE.Group(); let y = 0
  for (let i = 0; i < n; i++) for (const k of [0, 1]) {   // chaque pièce est pliée en deux : deux nappes, reliées par un bord rond
    const h = e * .5, q = new RoundedBoxGeometry(l - i * .006, h, p - i * .004, 5, h * .49), P = q.attributes.position; q.translate(0, h / 2 + y, 0); y += h * .93
    for (let j = 0; j < P.count; j++) { const x = P.getX(j) / l, z = P.getZ(j) / p; P.setY(j, P.getY(j) + (y > .004 ? .0042 * Math.sin(x * 9 + i * 2 + k) * Math.cos(z * 7 + i) + .0016 * Math.sin(x * 23 + z * 9 + i * 4) : 0) - .010 * (i + 1) / n * (Math.max(0, Math.abs(x) - .32) + Math.max(0, Math.abs(z) - .34)) * 4); P.setX(j, P.getX(j) + .004 * Math.sin(z * 11 + i * 3 + k)); P.setZ(j, P.getZ(j) + .003 * Math.sin(x * 8 + i + k * 2)) }
    q.computeVertexNormals(); g.add(new THREE.Mesh(q, matiere))
  }
  return g
}
/** Un tapis : il ondule à peine, un pli de marche en travers, et ne descend jamais sous sa trame. */
export function tapis(l, p, carte) {
  const g = new THREE.PlaneGeometry(l, p, 44, 58).rotateX(-Math.PI / 2), P = g.attributes.position
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), d = x * .82 + z * .57 - .22 * l; P.setY(i, .0022 * (1 + Math.sin(x * 5.1 + Math.sin(z * 3) * 1.4)) * (1 + .5 * Math.sin(z * 6.3 + x)) + .013 * Math.exp(-(d * d) / .0011) * Math.exp(-((x * .57 - z * .82 + .3) ** 2) / .25)) }
  g.computeVertexNormals(); const m = matiereTissu('laine', '#ffffff').clone(); m.map = carte; return new THREE.Mesh(g, m)
}

const _im = {}
/** La courtepointe : un semis de petits bouquets, pâle sur la couleur du lit. */
const bouquets = c => _im['b' + c] ||= image(256, (x, n) => { x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = 'rgba(40,24,16,.16)'; x.strokeStyle = 'rgba(40,24,16,.20)'; x.lineWidth = 2; for (const [X, Y] of [[64, 64], [192, 192]]) { for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(X + Math.cos(i * 1.047) * 11, Y + Math.sin(i * 1.047) * 11, 9, 5, i * 1.047, 0, 7); x.fill() } x.beginPath(); x.moveTo(X, Y + 16); x.quadraticCurveTo(X + 12, Y + 34, X - 4, Y + 52); x.stroke() } })
const rayee = (a, b) => _im[a + b] ||= image(256, (x, n) => { x.fillStyle = a; x.fillRect(0, 0, n, n); x.fillStyle = b; for (const [y, h] of [[20, 26], [56, 7], [150, 7]]) x.fillRect(0, y, n, h); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(20,14,8,${Math.random() * .10})`; x.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 3, 1) } })
const LINGE = '#d6cfbe'

/** Ce qu'on met sur un matelas de 1,24 × 1,82 m posé à .655 : drap, couverture, revers, traversin ou oreillers. sx : pour un lit plus étroit. */
export function literie({ sx = 1, sz = 1, couverture = '#7a5a44', rayure = null, oreillers = 1 } = {}) {
  const g = new THREE.Group(), li = matiereTissu('lin', LINGE), la = rayure ? matiereTissu('laine', '#ffffff', rayee(couverture, rayure), 1.6) : matiereTissu('laine', couverture); g.name = 'literie'
  g.add(mesh(drape('drap_fer', { sx, sz }), li, 'drap'), mesh(drape('couverture', { sx, sz }), la, 'couverture'), mesh(drape('revers_fer', { sx, sz }).translate(0, .003, 0), li, 'revers'))
  const t = mesh(drape('traversin', { sx: sx * .98, sy: 1.0 }).translate(0, .668, -.78 * sz), li, 'traversin'); g.add(t)
  if (oreillers) for (let i = 0; i < oreillers; i++) { const q = mesh(drape('oreiller', { miroir: i % 2 === 1, sx: Math.min(1, sx * 1.02), sy: 1.08 }).rotateX(.42).rotateY((i % 2 ? -1 : 1) * .05).translate(oreillers > 1 ? (i - .5) * .60 * sx : .02, .735, -.62 * sz), li, 'oreiller'); g.add(q) }
  return g
}

/** Le lit à baldaquin : charpente tournée, ciel froncé, rideaux noués aux quatre coins, courtepointe piquée. Mêmes dimensions que celui de la Fabrique. */
export function litBaldaquin(fab, { couleur = '#6a1420' } = {}) {
  const g = new THREE.Group(), W = 1.6, L = 2.1, H = 2.15, b = fab.constructeur(3, .5), bo = fab.mat('bois_sombre', { axe: 'y', planche: 9 }), ve = matiereTissu('velours', couleur), li = matiereTissu('lin', LINGE); g.name = 'lit_baldaquin'
  for (const sx of [1, -1]) for (const sz of [1, -1]) b.tour(bo, [[.05, 0], [.05, .3], [.035, .36], [.045, .5], [.03, .6], [.03, H - .12], [.045, H - .08], [.045, H]], sx * W / 2, 0, sz * L / 2, { seg: 14, ch: .003 })
  b.boite(bo, W, .22, .05, 0, .36, L / 2, { r: .008 }); b.boite(bo, W, .95, .05, 0, .72, -L / 2, { r: .01 }); for (const s of [1, -1]) { b.boite(bo, .05, .22, L, s * W / 2, .36, 0, { r: .008 }); b.boite(bo, .05, .08, L, s * W / 2, H - .04, 0, { r: .006 }); b.boite(bo, W, .08, .05, 0, H - .04, s * L / 2, { r: .006 }) }
  b.boite(bo, W - .04, .015, L - .04, 0, H - .01, 0, { r: 0 }); b.boite(fab.mat('toile_blanche'), W - .08, .19, L - .08, 0, .555, 0, { r: .05 }); g.add(b.fin('charpente_lit'))
  g.add(mesh(drape('drap'), li, 'drap'), mesh(drape('courtepointe'), matiereTissu('velours', couleur, bouquets(couleur), 2.6), 'courtepointe'), mesh(drape('revers').translate(0, .004, 0), li, 'revers'))
  for (const s of [-1, 1]) {
    g.add(mesh(drape('oreiller', { miroir: s > 0, sy: 1.15 }).rotateX(.40).rotateY(s * -.06).translate(s * .37, .752, -.74), li, 'oreiller'))
    // le lambrequin, sur les quatre côtés
    g.add(mesh(drape('lambrequin_l').rotateY(s * Math.PI / 2).translate(s * (W / 2 + .045), H - .03, 0), ve, 'lambrequin'), mesh(drape('lambrequin_p').rotateY(s > 0 ? 0 : Math.PI).translate(0, H - .03, s * (L / 2 + .045)), ve, 'lambrequin'))
    for (const t of [-1, 1]) {   // un pan noué contre chaque montant, tiré vers lui
      const sy = 1.13, q = drape('rideau_l', { sx: .92, sy, sz: .8, miroir: s * t > 0 }).rotateY(s * Math.PI / 2).translate(s * (W / 2 + .052), H - .10 - 1.45 * sy, t * (L / 2 - .02)); g.add(mesh(q, ve, 'tenture'))
      const e = embrasse(.060, .040, clair(couleur, .55)); e.rotation.y = s * Math.PI / 2; e.position.set(s * (W / 2 + .052), H - .10 - 1.45 * sy + .605 * sy, t * (L / 2 - .075)); g.add(e)
    }
  }
  g.userData = { taille: [1.6, .8, 2.1], dessus: .69 }; return g
}
