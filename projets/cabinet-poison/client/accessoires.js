// Les accessoires d'enquête refaits de près : la marmite, les braises, la gomme arabique, la valise, le bigoudi.
import * as THREE from 'three'
import { mergeGeometries as fusionner, mergeVertices as souder } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { laiton } from './mobilier.js'
import { matiereBraise } from './flammes.js'
import { toile, papier } from './dessins.js'

const V2 = l => l.map(q => new THREE.Vector2(...q)), alea = s => () => (s = (s * 16807) % 2147483647) / 2147483647
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const tube = (pts, r, m, n = 40) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, 10), m)
/** Une carte de relief tirée d'une hauteur h(x, y) périodique. */
function relief(n, h, k) {
  const H = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = h(x / n, y / n)
  const o = new Uint8Array(n * n * 4), at = (x, y) => H[((y + n) % n) * n + (x + n) % n]
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, a = (at(x - 1, y) - at(x + 1, y)) * k, b = (at(x, y - 1) - at(x, y + 1)) * k, l = Math.hypot(a, b, 1); o[i] = (a / l * .5 + .5) * 255; o[i + 1] = (b / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = 255 }
  const t = new THREE.DataTexture(o, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t
}
/** Des cellules : le grain d'un cuir (creux) ou d'une fonte de sable (bosses). Rend la distance au bord de cellule. */
const cellules = (n, s) => { const r = alea(s), P = Array.from({ length: n }, () => [r(), r()]); return (x, y) => { let a = 9, b = 9; for (const [u, v] of P) { let dx = Math.abs(x - u), dy = Math.abs(y - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = dx * dx + dy * dy; if (d < a) { b = a; a = d } else if (d < b) b = d } return Math.sqrt(b) - Math.sqrt(a) } }
let _grainFonte, _grainCuir
const grainFonte = () => _grainFonte ||= (() => { const c = cellules(240, 5), r = alea(9); return relief(192, (x, y) => Math.min(.05, c(x, y)) * 9 + r() * .10, 1.1) })()
const grainCuir = () => _grainCuir ||= (() => { const c = cellules(420, 3); return relief(256, (x, y) => Math.min(.022, c(x, y)) * 34, 1.5) })()

/** Une marmite de fonte. Le profil intérieur épouse l'eau simulée de l'examen (rayon .27 à mi-hauteur). y = 0 : l'intérieur du fond. */
export function marmite({ contenu = null } = {}) {
  const g = new THREE.Group(), u = grainFonte().clone(); u.repeat.set(9, 5); u.needsUpdate = true; g.name = 'marmite'
  const m = new THREE.MeshStandardMaterial({ color: '#2b2a2b', roughness: .58, metalness: .45, normalMap: u, normalScale: new THREE.Vector2(.55, .55) })
  g.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0], [.10, .001], [.165, .010], [.212, .034], [.250, .075], [.280, .130], [.291, .185], [.288, .240], [.277, .288], [.281, .306], [.298, .316], [.312, .312], [.316, .300], [.306, .288], [.304, .270], [.312, .240], [.317, .185], [.306, .122], [.274, .058], [.226, .008], [.160, -.020], [.08, -.030], [0, -.031]]), 96), m))
  const co = new THREE.TorusGeometry(.3165, .0035, 8, 96); co.rotateX(Math.PI / 2); co.translate(0, .188, 0); g.add(new THREE.Mesh(co, m))   // le joint de coulée
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5, s = Math.sin(a), c = Math.cos(a); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.196, -.016], [.216, -.042], [.225, -.085], [.236, -.118]].map(([r, y]) => new THREE.Vector3(s * r, y, c * r))), 14, .017, 12), m)); const p = new THREE.SphereGeometry(.0215, 14, 10); p.scale(1, .55, 1); p.translate(s * .236, -.118, c * .236); g.add(new THREE.Mesh(p, m)) }
  for (const s of [-1, 1]) { g.add(tube([[s * .300, .262, -.052], [s * .345, .268, -.044], [s * .362, .272, 0], [s * .345, .268, .044], [s * .300, .262, .052]], .0095, m, 30)); for (const z of [-1, 1]) { const b = new THREE.SphereGeometry(.018, 14, 10); b.translate(s * .306, .262, z * .050); g.add(new THREE.Mesh(b, m)) } }
  if (contenu) g.add(placer(new THREE.Mesh(new THREE.CircleGeometry(.286, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: contenu, roughness: .12 })), 0, .20, 0))
  g.userData = { taille: [.72, .45, .64], pied: .13 }; return g
}

/** Un éclat rocheux : une boule que l'on casse en facettes molles. */
function eclat(r, graine, dur = .32, d = 3) {
  let q = new THREE.IcosahedronGeometry(1, d); q.deleteAttribute('uv'); q.deleteAttribute('normal'); q = souder(q, 1e-4)   // sommets partagés : arêtes adoucies
  const P = q.attributes.position, h = alea(graine * 131 + 7), F = Array.from({ length: 11 }, () => { const v = new THREE.Vector3(h() - .5, h() - .5, h() - .5).normalize(); return [v, 1 - dur * (.35 + h() * .9)] }), v = new THREE.Vector3()
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); for (const [n, k] of F) { const s = v.dot(n); if (s > k) v.addScaledVector(n, (k - s) * .92) } v.multiplyScalar(r * (1 + .035 * Math.sin(v.x * 9 + graine) * Math.sin(v.y * 11) + .02 * Math.sin(v.z * 23 + v.x * 17))); P.setXYZ(i, v.x, v.y, v.z) }
  q.computeVertexNormals(); return q
}
/** Une coupelle de fonte pleine de charbons rouges, sur leur cendre. Ils respirent (voir avancerFlammes). */
export function coupelleBraises() {
  const g = new THREE.Group(), E = 6.5, fo = new THREE.MeshStandardMaterial({ color: '#262425', roughness: .6, metalness: .45, normalMap: grainFonte(), normalScale: new THREE.Vector2(.4, .4) }); g.name = 'braises40'
  g.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[0, 0], [.028, 0], [.031, .002], [.030, .005], [.040, .012], [.049, .024], [.0515, .0275], [.0495, .0295], [.0465, .0265], [.037, .0145], [.026, .0085], [0, .0075]]), 72), fo)); for (const s of [-1, 1]) g.add(tube([[s * .048, .025, -.011], [s * .0585, .0275, -.007], [s * .0585, .0275, .007], [s * .048, .025, .011]], .0021, fo, 18))
  const k = new THREE.Group(); k.scale.setScalar(1 / E); g.add(k); const h = alea(41), m = matiereBraise()   // la matière est réglée pour un âtre : on la travaille en grand, puis on réduit
  const pose = (q, b, x, y, z) => { q.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(b), 1)); k.add(placer(new THREE.Mesh(q, m), x * E, y * E, z * E, h() * 6, h() * 6, h() * 6)) }
  for (let i = 0; i < 17; i++) { const bas = i < 11, a = i * 2.4, d = bas ? .0088 * Math.sqrt(i) + .002 : .0062 * Math.sqrt(i - 11); pose(eclat((bas ? .0084 : .0078) * E * (.85 + h() * .4), i + 1), bas ? .95 : .45 + h() * .4, Math.cos(a) * d, bas ? .0155 : .0262, Math.sin(a) * d) }
  const c = new THREE.CircleGeometry(.043 * E, 48).rotateX(-Math.PI / 2), P = c.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, .02 * Math.sin(P.getX(i) * 40) * Math.sin(P.getZ(i) * 37)); c.computeVertexNormals(); c.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(P.count).fill(.7), 1)); k.add(placer(new THREE.Mesh(c, m), 0, .0175 * E, 0))
  g.userData = { taille: [.12, .034, .1] }; return g
}

/** Des larmes de gomme arabique : ambrées, fendillées, plus claires où la lumière traverse. Emplit la boîte autour de y0. */
export function gomme(n, y0) {
  const g = new THREE.Group(), h = alea(77), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color()
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .20, clearcoat: .55, clearcoatRoughness: .25 })
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float tr = pow(1. - abs(dot(normalize(vNormal), normalize(vViewPosition))), 1.6); outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.5, 1.15, .62), tr * .55) + diffuseColor.rgb * vec3(.20, .11, .02);\n#include <opaque_fragment>') }; m.customProgramCacheKey = () => 'gomme'
  const V = 5, I = Array.from({ length: V }, (_, k) => new THREE.InstancedMesh(eclat(1, k * 3 + 2, k < 4 ? .10 : .34, 3), m, Math.ceil(n / V)))
  I.forEach(o => { for (let i = 0; i < o.count; i++) { const k = .0023 + h() * h() * .0046; M.compose(new THREE.Vector3((h() - .5) * .088, y0 + .0018 + h() * .0082, (h() - .5) * .054), Q.setFromEuler(E.set(h() * 6, h() * 6, h() * 6)), new THREE.Vector3(k, k * (.62 + h() * .3), k * (.8 + h() * .5))); o.setMatrixAt(i, M); o.setColorAt(i, C.setHSL(.095 + h() * .025, .62 + h() * .25, .38 + h() * .26)) } g.add(o) }); return g
}

/** Le bigoudi de corne et sa mèche : blonde, brune à la racine, quelques cheveux échappés. */
export function bigoudi() {
  const g = new THREE.Group(), os = new THREE.MeshStandardMaterial({ color: '#4a3527', roughness: .38 }), L = [], C = [], blond = new THREE.Color('#cfa85e'), brun = new THREE.Color('#3e2616'), c = new THREE.Color(), h = alea(19)
  g.add(new THREE.Mesh(new THREE.LatheGeometry(V2([[0, -.036], [.0046, -.0352], [.0062, -.0325], [.0052, -.0295], [.0040, -.027], [.0036, 0], [.0040, .027], [.0052, .0295], [.0062, .0325], [.0046, .0352], [0, .036]]), 28).rotateZ(Math.PI / 2), os))
  for (let k = 0; k < 34; k++) {
    const P = [], r0 = .0046 + h() * .0034, n = 90, ph = k * .185, l = h() * .004; for (let i = 0; i <= n; i++) { const t = i / n, a = t * 6.2832 * 6.5 + ph, r = r0 + .0009 * Math.sin(t * 9 + k) + .0010 * Math.sin(t * Math.PI); P.push(new THREE.Vector3(-.021 + t * .040 + Math.sin(a * .5 + k) * .0006 + l * .3, Math.cos(a) * r, Math.sin(a) * r)) }
    if (k % 4 === 0) for (let i = 1; i < 9; i++) { const q = P.at(-1).clone(); q.x += .0016 + h() * .001; q.y -= .0009 * i * .5; q.z += (h() - .4) * .0024; P.push(q) }   // une pointe qui s'échappe
    const q = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 150, .00052, 4), N = q.attributes.position.count, co = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const t = Math.floor(i / 5) / 150; c.copy(blond).lerp(brun, THREE.MathUtils.smoothstep(t, .70, .86)).multiplyScalar(.75 + .45 * ((k * 7) % 10) / 10); c.toArray(co, i * 3) } q.setAttribute('color', new THREE.BufferAttribute(co, 3)); L.push(q)
  }
  g.add(new THREE.Mesh(fusionner(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42 }))); return g
}

/* ---------- la valise ---------- */
/** Cuir : havane, plus sombre dans les creux, frotté aux arêtes, avec ses coutures. */
const peau = (w, h, teinte, couture = true) => { const t = new THREE.CanvasTexture(toile(w, h, (x) => { x.fillStyle = teinte; x.fillRect(0, 0, w, h); const r = alea(w + h * 3); for (let i = 0; i < 70; i++) { const X = r() * w, Y = r() * h, q = 20 + r() * w * .22, d = x.createRadialGradient(X, Y, 0, X, Y, q), o = r() < .55 ? '24,10,4' : '190,120,70'; d.addColorStop(0, `rgba(${o},${.05 + r() * .10})`); d.addColorStop(1, `rgba(${o},0)`); x.fillStyle = d; x.fillRect(0, 0, w, h) }
  for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(${r() < .5 ? '30,12,6' : '205,150,100'},${.05 + r() * .16})`; x.lineWidth = .6 + r() * 1.2; x.beginPath(); const X = r() * w, Y = r() * h, a = r() * 6.28, l = 10 + r() * 70; x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * l * .5 + 5, Y + Math.sin(a) * l * .5, X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke() }
  const b = Math.min(w, h) * .05; x.strokeStyle = 'rgba(214,160,110,.30)'; x.lineWidth = b * .6; x.strokeRect(0, 0, w, h); if (couture) { x.setLineDash([7, 5]); x.lineWidth = 2.4; x.strokeStyle = 'rgba(28,12,6,.55)'; x.strokeRect(b * 1.4, b * 1.4 + 1.5, w - b * 2.8, h - b * 2.8); x.strokeStyle = 'rgba(226,190,138,.85)'; x.strokeRect(b * 1.4, b * 1.4, w - b * 2.8, h - b * 2.8) } })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const cuir = (map, couleur = '#ffffff', rep = 5) => { const n = grainCuir().clone(); n.repeat.set(rep, rep); n.needsUpdate = true; return new THREE.MeshStandardMaterial({ map, color: couleur, roughness: .54, normalMap: n, normalScale: new THREE.Vector2(.45, .45) }) }
/** Un contour à coins ronds, extrudé vers le haut. e : épaisseur de la paroi. */
function cadre(L, P, H, r, e) {
  const tour = (s, l, p, q) => { const a = l / 2, b = p / 2; s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.absarc(a - q, -b + q, q, -Math.PI / 2, 0); s.lineTo(a, b - q); s.absarc(a - q, b - q, q, 0, Math.PI / 2); s.lineTo(-a + q, b); s.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI); s.lineTo(-a, -b + q); s.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5); return s }
  const s = tour(new THREE.Shape(), L, P, r); s.holes.push(tour(new THREE.Path(), L - e * 2, P - e * 2, r - e * .6)); const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); const U = g.attributes.uv, Q = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < U.count; i++) U.setXY(i, Math.abs(N.getY(i)) > .5 ? .5 : Math.abs(N.getX(i)) > Math.abs(N.getZ(i)) ? Q.getZ(i) / P + .5 : Q.getX(i) / L + .5, Q.getY(i) / H); return g
}
/** La valise de Cook. parties = { couvercle } : rotation.x négative pour ouvrir. userData.fond : hauteur du fond. */
export function valise({ L = .56, P = .36, H = .17 } = {}) {
  const g = new THREE.Group(), la = laiton(), D = .056, r = .028, flanc = cuir(peau(1024, 320, '#7a4426')), haut = cuir(peau(1024, 660, '#824a2a')), sang = cuir(peau(64, 256, '#3a2012', false), '#ffffff', 3), coin = cuir(peau(128, 128, '#4a2816', false), '#ffffff', 4); g.name = 'valise'
  const toileT = new THREE.CanvasTexture(toile(256, 256, (x, w) => { x.fillStyle = '#a08a66'; x.fillRect(0, 0, w, w); for (let i = 0; i < w; i += 16) { x.fillStyle = 'rgba(90,50,40,.30)'; x.fillRect(i, 0, 2, w); x.fillRect(i + 5, 0, 1, w) } for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(60,40,20,${Math.random() * .10})`; x.fillRect(Math.random() * w, Math.random() * w, 2, 1) } })); toileT.colorSpace = THREE.SRGBColorSpace; toileT.wrapS = toileT.wrapT = THREE.RepeatWrapping; toileT.repeat.set(3, 2); const doublure = new THREE.MeshStandardMaterial({ map: toileT, roughness: .95 })
  const plaque = (y, m, mm) => { const q = new RoundedBoxGeometry(L, .010, P, 4, .0045); return placer(new THREE.Mesh(q, m), 0, y, mm || 0) }
  g.add(new THREE.Mesh(cadre(L, P, H, r, .009), flanc), plaque(.005, haut), placer(new THREE.Mesh(new THREE.PlaneGeometry(L - .02, P - .02).rotateX(-Math.PI / 2), doublure), 0, .0118, 0), new THREE.Mesh(cadre(L - .018, P - .018, H - .012, r - .008, .002).translate(0, .011, 0), doublure))
  g.add(new THREE.Mesh(cadre(L + .003, P + .003, .007, r + .001, .012).translate(0, H - .0065, 0), sang))   // la lèvre
  const pieds = (o, y0, h, z0) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const q = new THREE.CylinderGeometry(r + .0022, r + .0022, h, 14, 1, true, 0, Math.PI / 2); o.add(placer(new THREE.Mesh(q, coin), sx * (L / 2 - r), y0 + h / 2, z0 + sz * (P / 2 - r), 0, sx > 0 ? (sz > 0 ? 0 : Math.PI / 2) : (sz > 0 ? -Math.PI / 2 : Math.PI))); for (const y of [.25, .75]) for (const a of [.3, .7]) { const t = (sx > 0 ? (sz > 0 ? 0 : Math.PI / 2) : (sz > 0 ? -Math.PI / 2 : Math.PI)) + a * Math.PI / 2, n = new THREE.SphereGeometry(.0028, 8, 6); o.add(placer(new THREE.Mesh(n, la), sx * (L / 2 - r) + Math.sin(t) * (r + .002), y0 + h * y, z0 + sz * (P / 2 - r) + Math.cos(t) * (r + .002))) } } }
  pieds(g, .004, .050, 0)
  for (const s of [-1, 1]) {   // les deux courroies, leur boucle et leur passant
    const x = s * L * .28; g.add(placer(new THREE.Mesh(new RoundedBoxGeometry(.034, H - .012, .005, 2, .002), sang), x, H / 2, P / 2 + .0025)); const b = new THREE.Group(); b.position.set(x, H - .045, P / 2 + .008); g.add(b)
    for (const [w, h, X, Y] of [[.046, .0045, 0, .017], [.046, .0045, 0, -.017], [.0045, .038, .021, 0], [.0045, .038, -.021, 0]]) b.add(placer(new THREE.Mesh(new RoundedBoxGeometry(w, h, .0045, 2, .0018), la), X, Y, 0)); b.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0014, .036, 8), la), 0, 0, .003)); g.add(placer(new THREE.Mesh(new RoundedBoxGeometry(.044, .012, .010, 2, .003), sang), x, H - .086, P / 2 + .004))
  }
  // la serrure et la poignée, cousue sur ses anneaux
  g.add(placer(new THREE.Mesh(new RoundedBoxGeometry(.050, .034, .005, 2, .002), la), 0, H - .022, P / 2 + .003), placer(new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, .003, 16), new THREE.MeshStandardMaterial({ color: '#1a120a' })), 0, H - .022, P / 2 + .006, Math.PI / 2))
  const y = H * .42; g.add(tube([[-.066, y, P / 2 + .012], [-.060, y - .010, P / 2 + .030], [-.030, y - .020, P / 2 + .040], [.030, y - .020, P / 2 + .040], [.060, y - .010, P / 2 + .030], [.066, y, P / 2 + .012]], .0078, sang, 34)); for (const s of [-1, 1]) g.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.0105, .0022, 8, 22), la), s * .067, y + .003, P / 2 + .009, 0, Math.PI / 2), placer(new THREE.Mesh(new RoundedBoxGeometry(.020, .026, .004, 2, .0016), la), s * .067, y + .016, P / 2 + .002))
  const k = new THREE.Group(); k.position.set(0, H + .001, -P / 2 + .002); const z = P / 2 - .002
  k.add(placer(new THREE.Mesh(cadre(L, P, D - .004, r, .009), flanc), 0, 0, z), plaque(D - .003, haut, z), placer(new THREE.Mesh(new THREE.PlaneGeometry(L - .02, P - .02).rotateX(Math.PI / 2), doublure), 0, D - .0095, z), placer(new THREE.Mesh(cadre(L - .018, P - .018, D - .012, r - .008, .002), doublure), 0, 0, z)); pieds(k, .012, D - .010, z)
  for (const s of [-1, 1]) k.add(placer(new THREE.Mesh(new RoundedBoxGeometry(.034, .0042, P + .004, 2, .0018), sang), s * L * .28, D + .0035, z), placer(new THREE.Mesh(new RoundedBoxGeometry(.034, D - .002, .005, 2, .002), sang), s * L * .28, D / 2, P + .0005)); for (const s of [-1, 1]) k.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .060, 12), la), s * L * .30, 0, -.003, 0, 0, Math.PI / 2))
  const T = new THREE.CanvasTexture(toile(256, 128, (x, w, h) => { papier(x, w, h, '#e2d6b6'); x.strokeStyle = '#5a3a20'; x.lineWidth = 3; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = '#2a1a10'; x.font = '50px "IM Fell English SC", serif'; x.textAlign = 'center'; x.fillText('J. P. Cook', w / 2, 78) })); T.colorSpace = THREE.SRGBColorSpace; k.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(.11, .055).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: T, roughness: .9 })), 0, D + .0024, P * .62))
  g.add(k); g.userData = { taille: [L, H + .065, P + .05], parties: { couvercle: k }, fond: .013, L, P, H }; return g
}

/* ---------- la table des examens ---------- */
let _bois = null
/** Un vieux noyer ciré : veines qui serpentent, pores courts, quelques rayures. 1 m × 25 cm de bois, en miroir. */
function noyer() {
  if (_bois) return _bois
  const W = 1024, H = 512, r = alea(23), G = new Float32Array(65536); for (let i = 0; i < 65536; i++) G[i] = r()
  const n = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (i, j) => G[((j & 255) << 8) | (i & 255)]; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v }
  const c = new Uint8Array(W * H * 4), h = new Float32Array(W * H), nn = new Uint8Array(W * H * 4), A = [50, 27, 16], B = [122, 74, 44]
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x / W, Y = y / H * .25, q = Y * 62 + 3.2 * n(X * 1.6, Y * 9) + .9 * n(X * 5 + 9, Y * 38), veine = Math.pow(.5 + .5 * Math.sin(q * 6.283), 1.5), fil = n(X * 12, Y * 700) * .6 + n(X * 34, Y * 1500) * .4, pore = Math.max(0, n(X * 130, Y * 1900) - .72) * 2.2, nuage = n(X * 3 + 40, Y * 12 + 7)
    let k = .36 + .20 * veine + .26 * (fil - .5) + .34 * (nuage - .4) - pore * .34; k = Math.max(0, Math.min(1, k)); const i = (y * W + x) * 4; for (let j = 0; j < 3; j++) c[i + j] = A[j] + (B[j] - A[j]) * k; c[i + 3] = 255; h[y * W + x] = fil * .22 - pore * .55 + veine * .10
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const g = (i, j) => h[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))], a = g(x - 1, y) - g(x + 1, y), b = g(x, y - 1) - g(x, y + 1), l = Math.hypot(a, b, 1), i = (y * W + x) * 4; nn[i] = (a / l * .5 + .5) * 255; nn[i + 1] = (b / l * .5 + .5) * 255; nn[i + 2] = (1 / l * .5 + .5) * 255; nn[i + 3] = 255 }
  const t = (d, s) => { const q = new THREE.DataTexture(d, W, H); q.wrapS = q.wrapT = THREE.MirroredRepeatWrapping; q.magFilter = THREE.LinearFilter; q.minFilter = THREE.LinearMipmapLinearFilter; q.generateMipmaps = true; q.anisotropy = 8; if (s) q.colorSpace = THREE.SRGBColorSpace; q.needsUpdate = true; return q }
  return _bois = new THREE.MeshStandardMaterial({ map: t(c, true), normalMap: t(nn), normalScale: new THREE.Vector2(.5, .5), roughness: .46, vertexColors: true })
}
/** Un dessus de table : des planches jointives, chacune sa veine et sa teinte, arêtes adoucies. y : le dessus. large : largeur d'une planche (m). */
export function dessusTable(l, p, { y = -.001, ep = .03, large = .17 } = {}) {
  const N = Math.max(1, Math.round(p / large)), w = p / N, L = [], h = alea(Math.round(l * 100 + p * 37) + 5)
  for (let i = 0; i < N; i++) {
    const q = new RoundedBoxGeometry(l, ep, w - .0012, 2, .0016), P = q.attributes.position, V = q.attributes.normal, U = q.attributes.uv, u0 = h() * 3, v0 = h() * 5, k = .84 + h() * .30, c = new Float32Array(P.count * 3), s = h() < .5 ? -1 : 1
    for (let j = 0; j < P.count; j++) { U.setXY(j, u0 + P.getX(j) * s, v0 + (Math.abs(V.getY(j)) > .5 ? P.getZ(j) : P.getY(j) + P.getZ(j)) * 4); c[j * 3] = k; c[j * 3 + 1] = k * (.97 + .03 * s); c[j * 3 + 2] = k * .97 }
    q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.translate(0, y - ep / 2, -p / 2 + (i + .5) * w); L.push(q)
  }
  const o = new THREE.Mesh(fusionner(L), noyer()); o.name = 'table'; return o
}

/** Le coffret de Palmer : tôle laquée, filets d'or, charnières, plaque de laiton pour les molettes. parties = { couvercle }. L .30, P .19. */
export function coffret() {
  const g = new THREE.Group(), cv = new THREE.Group(), la = laiton(), L = .30, P = .19, H = .085; g.name = 'coffret'
  const laque = (w, h, titre) => { const t = new THREE.CanvasTexture(toile(Math.round(w * 3000), Math.round(h * 3000), (x, W, K) => { x.fillStyle = '#15191b'; x.fillRect(0, 0, W, K); const r = alea(W + K); for (let i = 0; i < 240; i++) { x.fillStyle = `rgba(${r() < .6 ? '90,96,96' : '120,62,30'},${.04 + r() * .16})`; const X = r() < .5 ? r() * W : (r() < .5 ? r() * 14 : W - r() * 14), Y = r() * K; x.fillRect(X, Y, 1 + r() * 7, 1 + r() * 1.6) } const m = Math.min(W, K) * .10; x.strokeStyle = '#b8924a'; x.lineWidth = 3.4; x.strokeRect(m, m, W - 2 * m, K - 2 * m); x.lineWidth = 1.2; x.strokeRect(m * 1.45, m * 1.45, W - 2.9 * m, K - 2.9 * m); for (const [X, Y, a] of [[m, m, 0], [W - m, m, 1], [W - m, K - m, 2], [m, K - m, 3]]) { x.save(); x.translate(X, Y); x.rotate(a * Math.PI / 2); x.lineWidth = 1.6; x.beginPath(); x.arc(m * 1.1, m * 1.1, m * .7, 0, 7); x.moveTo(m * .4, m * 2.3); x.quadraticCurveTo(m * .4, m * .4, m * 2.3, m * .4); x.stroke(); x.restore() } if (titre) { x.fillStyle = '#b8924a'; x.textAlign = 'center'; x.font = `${K * .13}px "IM Fell English SC", serif`; x.fillText('W. Palmer', W / 2, K * .80) } })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .34, metalness: .30 }) }
  const cote = laque(L, H), bout = laque(P, H), dessus = laque(L, P, true), nu = new THREE.MeshStandardMaterial({ color: '#15191b', roughness: .4, metalness: .35 }), drap = matFeutre('#4a1a1c')
  g.add(new THREE.Mesh(cadre(L, P, H, .010, .006), nu), placer(new THREE.Mesh(new RoundedBoxGeometry(L, .008, P, 3, .003), nu), 0, .004, 0), placer(new THREE.Mesh(new THREE.PlaneGeometry(L - .012, P - .012).rotateX(-Math.PI / 2), drap), 0, .0090, 0), new THREE.Mesh(cadre(L - .012, P - .012, H - .010, .005, .0015).translate(0, .009, 0), drap))
  g.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(L - .02, H - .004), cote), 0, H / 2, P / 2 + .0004)); for (const s of [-1, 1]) { g.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(P - .02, H - .004), bout), s * (L / 2 + .0004), H / 2, 0, 0, s * Math.PI / 2)); g.add(tube([[s * (L / 2 + .002), .050, -.030], [s * (L / 2 + .014), .046, -.026], [s * (L / 2 + .017), .036, 0], [s * (L / 2 + .014), .046, .026], [s * (L / 2 + .002), .050, .030]], .0026, la, 26)) }
  g.add(placer(new THREE.Mesh(new RoundedBoxGeometry(.112, .044, .003, 2, .0014), la), 0, .046, P / 2 + .0016)); for (const x of [-.050, .050]) for (const y of [.030, .062]) g.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.0020, 8, 6), la), x, y, P / 2 + .0034))
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const q = new THREE.SphereGeometry(.0075, 14, 10); q.scale(1, .7, 1); g.add(placer(new THREE.Mesh(q, la), x * (L / 2 - .016), -.001, z * (P / 2 - .016))) }
  cv.position.set(0, .087, -P / 2); const z = P / 2 + .001; cv.add(placer(new THREE.Mesh(new RoundedBoxGeometry(L + .008, .016, P + .008, 4, .005), nu), 0, .007, z), placer(new THREE.Mesh(new THREE.PlaneGeometry(L - .006, P - .006).rotateX(-Math.PI / 2), dessus), 0, .0153, z), placer(new THREE.Mesh(new THREE.PlaneGeometry(L - .014, P - .014).rotateX(Math.PI / 2), drap), 0, -.0014, z))
  cv.add(tube([[-.034, .016, z], [-.031, .030, z], [0, .036, z], [.031, .030, z], [.034, .016, z]], .0032, la, 30)); for (const s of [-1, 1]) cv.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0078, .0088, .003, 20), la), s * .034, .0168, z), placer(new THREE.Mesh(new THREE.CylinderGeometry(.0042, .0042, .046, 12), la), s * .09, -.001, -.003, 0, 0, Math.PI / 2), placer(new THREE.Mesh(new RoundedBoxGeometry(.034, .0025, .026, 2, .001), la), s * .09, .0162, .012))
  g.add(cv); g.userData = { taille: [L + .04, .13, P + .02], parties: { couvercle: cv } }; return g
}
const matFeutre = c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 })

/** Le livret de caisse d'épargne : percaline verte, dos arrondi, coins frottés, tranche de papier. Rend le corps et la couverture articulée. */
export function reliureLivret(L, H) {
  const t = new THREE.CanvasTexture(toile(512, 740, (x, w, h) => { x.fillStyle = '#44573f'; x.fillRect(0, 0, w, h); const r = alea(61); for (let y = 0; y < h; y += 3) for (let X = 0; X < w; X += 3) { x.fillStyle = `rgba(${(X + y) / 3 & 1 ? '20,28,16' : '150,170,130'},${.08 + r() * .13})`; x.fillRect(X, y, 2, 2) } for (const [X, Y] of [[0, 0], [w, 0], [w, h], [0, h]]) { const d = x.createRadialGradient(X, Y, 4, X, Y, 60); d.addColorStop(0, 'rgba(178,160,120,.85)'); d.addColorStop(.5, 'rgba(120,120,90,.35)'); d.addColorStop(1, 'rgba(120,120,90,0)'); x.fillStyle = d; x.fillRect(0, 0, w, h) } x.strokeStyle = 'rgba(16,22,14,.55)'; x.lineWidth = 5; x.strokeRect(26, 26, w - 52, h - 52); x.lineWidth = 1.5; x.strokeRect(38, 38, w - 76, h - 76); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(20,20,10,${r() * .16})`; x.beginPath(); x.ellipse(r() * w, r() * h, 8 + r() * 46, 6 + r() * 30, r() * 3, 0, 7); x.fill() } })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const vert = new THREE.MeshStandardMaterial({ map: t, roughness: .8 }), uni = new THREE.MeshStandardMaterial({ color: '#3c4d38', roughness: .8 }), T = new THREE.CanvasTexture(toile(64, 64, (x, w, h) => { x.fillStyle = '#d9cda8'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { x.fillStyle = `rgba(90,70,40,${.20 + Math.random() * .3})`; x.fillRect(0, y, w, 1.4) } })); T.colorSpace = THREE.SRGBColorSpace
  const plat = haut => { const g = new THREE.Group(), q = new RoundedBoxGeometry(L + .010, .0026, H + .010, 3, .0012); g.add(new THREE.Mesh(q, uni), placer(new THREE.Mesh(new THREE.PlaneGeometry(L + .007, H + .007).rotateX(haut * -Math.PI / 2), vert), 0, haut * .0014, 0)); return g }
  const corps = new THREE.Group(); corps.add(plat(1).translateY(-.0040), placer(new THREE.Mesh(new RoundedBoxGeometry(L, .0074, H, 2, .0008), new THREE.MeshStandardMaterial({ map: T, roughness: 1 })), 0, .0006, 0)); const d = new THREE.CylinderGeometry(.0056, .0056, H + .010, 18, 1, false, Math.PI, Math.PI); d.rotateX(Math.PI / 2); d.scale(.8, 1, 1); corps.add(placer(new THREE.Mesh(d, uni), -L / 2 - .003, .0002, 0))
  return { corps, plat: plat(1) }
}

/**
 * Une poudre mal dissoute, au fond d'un verre : une croûte inégale, des grumeaux, et la trace laissée sur la paroi.
 * r : rayon du fond ; h : épaisseur de la croûte ; haut, rHaut : hauteur et rayon de la trace sur la paroi.
 */
export function poudreAuFond({ r = .036, h = .0042, haut = .016, rHaut = .0405, graine = 7, couleur = '#f4efe2' } = {}) {
  const g = new THREE.Group(), R = alea(graine), P = Array.from({ length: 26 }, () => { const a = R() * 6.28, d = Math.sqrt(R()) * r * .9; return [Math.cos(a) * d, Math.sin(a) * d, r * (.10 + R() * .22), .25 + R() * .75] })
  const ho = (x, z) => { const d = Math.hypot(x, z) / r; let y = .34 + .5 * d ** 5; for (const [a, b, l, k] of P) y += k * .62 * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (l * l)); return h * Math.min(1.5, y) + (R() - .5) * h * .13 }
  const A = 72, N = 26, pos = [0, ho(0, 0), 0], col = [1, 1, 1], ix = []
  for (let i = 1; i <= N; i++) for (let j = 0; j < A; j++) { const d = r * i / N, a = j / A * Math.PI * 2, x = Math.cos(a) * d, z = Math.sin(a) * d, y = ho(x, z), c = .74 + .26 * Math.min(1, y / h) + (R() - .5) * .07; pos.push(x, y, z); col.push(c, c * .985, c * .95) }
  const id = (i, j) => i ? 1 + (i - 1) * A + (j % A) : 0
  for (let j = 0; j < A; j++) { ix.push(0, id(1, j + 1), id(1, j)); for (let i = 1; i < N; i++) ix.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)) }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(ix); G.computeVertexNormals()
  const m = new THREE.MeshStandardMaterial({ color: couleur, roughness: 1, vertexColors: true, side: THREE.DoubleSide }); g.add(new THREE.Mesh(G, m))
  // Les grumeaux
  const gr = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: couleur, roughness: 1, flatShading: true }), 90), M = new THREE.Object3D()
  for (let i = 0; i < 90; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r * .95, x = Math.cos(a) * d, z = Math.sin(a) * d, t = .0004 + R() ** 3 * .0016; M.position.set(x, ho(x, z) + t * .4, z); M.rotation.set(R() * 6, R() * 6, R() * 6); M.scale.set(t, t * (.6 + R() * .5), t); M.updateMatrix(); gr.setMatrixAt(i, M.matrix) }
  g.add(gr)
  // La trace sur la paroi : un voile sec, plus dense en bas, avec des coulures
  const T = new THREE.CanvasTexture(toile(512, 96, (x, W, H) => {
    for (let i = 0; i < 2600; i++) { const Y = H * (1 - R() ** 2.1 * .96), q = .8 + R() * 2.4; x.fillStyle = `rgba(246,241,228,${.12 + R() * .5})`; x.beginPath(); x.arc(R() * W, Y, q, 0, 7); x.fill() }
    for (let i = 0; i < 16; i++) { const X = R() * W, b = H * (.05 + R() * .5), d = x.createLinearGradient(0, b, 0, H); d.addColorStop(0, 'rgba(246,241,228,0)'); d.addColorStop(1, 'rgba(246,241,228,.55)'); x.fillStyle = d; x.fillRect(X, b, 2 + R() * 9, H - b) }
  })); T.colorSpace = THREE.SRGBColorSpace; T.wrapS = THREE.RepeatWrapping
  const b = new THREE.Mesh(new THREE.CylinderGeometry(rHaut, r, haut, 48, 1, true), new THREE.MeshStandardMaterial({ map: T, transparent: true, depthWrite: false, roughness: 1, side: THREE.DoubleSide })); b.position.y = haut / 2; g.add(b)
  g.userData.sansCuisson = true; return g
}

/** Un éclat d'enduit : un morceau cassé, à facettes, face peinte au-dessus, et les miettes tombées autour. */
export function eclatPlatre({ l = .017, graine = 11 } = {}) {
  const g = new THREE.Group(), R = alea(graine), m = new THREE.MeshStandardMaterial({ color: '#e2dbc8', roughness: 1 })
  const caillou = (sx, sy, sz, n, fin) => {
    const P = Array.from({ length: n }, () => [new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), .62 + R() * .34]); P.push([new THREE.Vector3(.04, 1, .02).normalize(), .6], [new THREE.Vector3(0, -1, 0), .6])
    const G = new THREE.IcosahedronGeometry(1, fin), q = G.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).normalize(); let r = 1; for (const [k, h] of P) { const d = k.dot(v); if (d > .01) r = Math.min(r, h / d) } r *= 1 + .022 * Math.sin(v.x * 23 + v.z * 9) * Math.sin(v.y * 19 + v.x * 7) + .012 * Math.sin(v.z * 51 + v.y * 37); q.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz) }
    G.computeVertexNormals(); return new THREE.Mesh(G, m)
  }
  const o = caillou(l, l * .42, l * .72, 15, 9); o.position.y = l * .25; o.rotation.y = .5; g.add(o)
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, d = l * (.8 + R() * .75), t = l * (.03 + R() ** 2 * .11), c = caillou(t, t * .7, t * .9, 7, 1); c.position.set(Math.cos(a) * d, t * .4, Math.sin(a) * d); c.rotation.y = R() * 6; g.add(c) }
  return g
}
