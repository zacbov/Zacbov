// Lumière cuite, d'après la méthode de Pharma of the Dead : tout l'éclairage diffus de l'appartement
// (fenêtre, lampes, feu ET leurs rebonds de mur en mur) est calculé d'avance dans Blender Cycles.
//   · l'enveloppe (sols, murs, plafonds) lit une carte de lumière, un point tous les 13 mm ;
//   · les meubles portent la leur dans leurs sommets, redécoupés assez fin pour garder les ombres.
// En jeu il ne reste aucune lampe à calculer ni aucune ombre portée : c'est plus beau, et bien plus léger.
// Ce fichier sert deux fois : à l'export vers Blender (cuisson/exporter.js) et dans le jeu. Le découpage
// doit rester identique des deux côtés, sinon la lumière se poserait à côté des meubles.
//
//   npm run cuire   recalcule la lumière après tout changement de plan, de meuble ou de lampe.

import * as THREE from 'three'

/* RÉGLAGES DE LA LUMIÈRE CUITE (sans recuire)
   flamme   : vacillement des lampes et du feu (0 = fixe, 0,06 = vivant, 0,2 = tempête)
   foyer    : vacillement propre au feu, qui faiblit en s'éloignant de l'âtre (0 à 0,4)
   jour     : force de la lumière déjà cuite venant de la fenêtre (1 = telle que calculée)
   feux     : force des lampes et du feu (1 = telle que calculée)
   relief   : à quel point le grain des matières accroche la lumière (0 à 1)
   reflets  : force des reflets de la pièce sur les vernis, laitons et carreaux (0 à 1,5)
   eclats   : force du reflet direct des lampes (0 à 2) */
export const LUMIERE = { flamme: .05, foyer: .20, jour: 1, feux: 1, relief: .8, reflets: 1, eclats: 1 }

/* DÉCOUPAGE — à ne changer qu'en recuisant (npm run cuire)
   arete : plus grande arête d'un triangle de meuble (m)
   grain : points de lumière par mètre sur les murs et les sols
   carte : côté de la carte de lumière (pixels) */
export const DECOUPE = { arete: .09, grain: 74, carte: 1280, marge: 4 }
export const LMAX = 6   // lumière maximale représentable dans les données cuites

const fab = m => m.defines?.FAB_F
/** Verre, flamme, écran : ces matières ne reçoivent pas de lumière cuite et ne font pas d'ombre. */
const lumineux = m => m.isMeshBasicMaterial || m.isShaderMaterial || m.isMeshPhysicalMaterial || [10, 11, 13, 18].includes(fab(m))

/** Ce qu'il faut cuire, dans un ordre fixe. */
export function aCuire(scene) {
  const coque = [], objets = []
  const voir = o => {
    if (!o.visible || o.userData.sansCuisson) return
    if (o.isMesh && !o.isInstancedMesh && o.material && !lumineux(o.material)) (o.userData.cuire ? coque : objets).push(o)
    for (const e of o.children) voir(e)
  }
  scene.updateMatrixWorld(true); voir(scene)
  return { coque, objets }
}

/** Redécoupe un maillage : aucune arête ne dépasse `L` mètres. Deux triangles voisins coupent leur bord commun au même endroit. */
export function affiner(g, echelle, L) {
  if (g.userData.affine) return g
  const noms = Object.keys(g.attributes), S = {}, T = {}
  for (const n of noms) { const a = g.attributes[n]; T[n] = a.itemSize; S[n] = Array.from({ length: a.count * a.itemSize }, (_, i) => a.array[i]) }
  let I = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i)
  const P = S.position, seuil = L * L / (echelle * echelle)
  const long = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2
  for (let passe = 0; passe < 8; passe++) {
    const milieu = new Map(), J = []; let coupe = false
    const mi = (a, b) => {
      if (long(a, b) <= seuil * 1.0001) return -1
      const k = a < b ? a * 1e7 + b : b * 1e7 + a; let m = milieu.get(k)
      if (m === undefined) {
        m = P.length / 3; milieu.set(k, m); coupe = true
        for (const n of noms) { const t = T[n], s = S[n]; for (let c = 0; c < t; c++) s.push((s[a * t + c] + s[b * t + c]) / 2) }
        const N = S.normal; if (N) { const l = Math.hypot(N[m * 3], N[m * 3 + 1], N[m * 3 + 2]) || 1; N[m * 3] /= l; N[m * 3 + 1] /= l; N[m * 3 + 2] /= l }
      }
      return m
    }
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2], x = mi(a, b), y = mi(b, c), z = mi(c, a), n = (x >= 0) + (y >= 0) + (z >= 0)
      if (n === 0) J.push(a, b, c)
      else if (n === 3) J.push(a, x, z, x, b, y, z, y, c, x, y, z)
      else if (n === 1) x >= 0 ? J.push(a, x, c, x, b, c) : y >= 0 ? J.push(a, b, y, a, y, c) : J.push(a, b, z, z, b, c)
      else if (x < 0) J.push(z, y, c, a, b, y, a, y, z)
      else if (y < 0) J.push(a, x, z, x, b, c, x, c, z)
      else J.push(x, b, y, a, x, y, a, y, c)
    }
    I = J; if (!coupe) break
  }
  const r = new THREE.BufferGeometry()
  for (const n of noms) r.setAttribute(n, new THREE.BufferAttribute(new Float32Array(S[n]), T[n]))
  r.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(I), 1) : new THREE.BufferAttribute(new Uint16Array(I), 1))
  r.userData = { ...g.userData, affine: true }
  return r
}

/** Place chaque mur dans la carte de lumière : [x, y, largeur, hauteur] en pixels. */
export function ranger(coque) {
  const { grain, carte, marge } = DECOUPE
  const l = coque.map((o, i) => ({ i, w: Math.max(8, Math.ceil(o.geometry.parameters.width * grain)), h: Math.max(8, Math.ceil(o.geometry.parameters.height * grain)) }))
  l.sort((a, b) => b.h - a.h || b.w - a.w || a.i - b.i)
  const R = []; let x = marge, y = marge, rang = 0
  for (const q of l) {
    if (x + q.w + marge > carte) { x = marge; y += rang + marge * 2; rang = 0 }
    if (y + q.h + marge > carte) throw new Error('Carte de lumière trop petite : baissez DECOUPE.grain')
    R[q.i] = [x, y, q.w, q.h]; x += q.w + marge * 2; rang = Math.max(rang, q.h)
  }
  return R
}

/** Les grandes pièces de menuiserie se contentent d'un découpage plus large (m). */
const ARETES = { boiseries: .2, charpente: .30, lit_baldaquin: .16, fenetre: .17, armoire_bois: .14, etagere_bocaux: .12, tapis: .1, bibliotheque: .3 }
const racine = (o, scene) => { let r = o; while (r.parent && r.parent !== scene) r = r.parent; return r }

/** Prépare la scène : découpage des meubles et place des murs. Commun à l'export et au jeu. */
export function decouper(scene) {
  const { coque, objets } = aCuire(scene)
  for (const o of objets) { const g = affiner(o.geometry, o.matrixWorld.getMaxScaleOnAxis(), ARETES[racine(o, scene).name] || DECOUPE.arete); if (g !== o.geometry) { o.geometry.dispose(); o.geometry = g } }
  return { coque, objets, places: ranger(coque), sommets: objets.reduce((s, o) => s + o.geometry.attributes.position.count, 0) }
}

/* ============================================================ la matière cuite */
const commun = {
  uVac: { value: 0 }, uAtre: { value: new THREE.Vector4(0, -99, 0, 0) }, uForce: { value: new THREE.Vector4(1, 1, 1, 1) }, uEclat: { value: 1 },
}
const VS_D = `
#ifdef CUIT_CARTE
attribute vec2 uvL; varying vec2 vUL;
#else
attribute vec4 aL; varying vec4 vLu;
#endif
varying vec3 vWc;`
const VS_M = `
#ifdef CUIT_CARTE
vUL = uvL;
#else
vLu = vec4(aL.rgb * aL.rgb * ${LMAX.toFixed(1)}, aL.a);
#endif
vWc = (modelMatrix * vec4(position, 1.)).xyz;`
const FS_D = `
uniform float uVac, uEclat; uniform vec4 uAtre; uniform vec4 uForce; uniform vec3 uLp[2]; uniform vec3 uLc[2]; uniform vec3 uBa, uBb, uBc;
varying vec3 vWc;
#ifdef CUIT_CARTE
uniform sampler2D tL; varying vec2 vUL;
#else
varying vec4 vLu;
#endif
float lumC(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
// Le reflet part du bon endroit de la pièce : on prolonge le rayon jusqu'au mur qu'il rencontre.
vec3 boiteEnv(vec3 r){ vec3 a = (uBb - vWc) / r, b = (uBa - vWc) / r, m = max(a, b); float d = max(0., min(min(m.x, m.y), m.z)); return normalize(vWc + r * d - uBc); }`
const FS_L = `
{
  #ifdef CUIT_CARTE
    vec3 cuL = texture2D(tL, vec2(vUL.x, .5 + vUL.y * .5)).rgb; cuL = cuL * cuL * ${LMAX.toFixed(1)}; float cuF = texture2D(tL, vec2(vUL.x, vUL.y * .5)).r;
  #else
    vec3 cuL = max(vLu.rgb, 0.); float cuF = clamp(vLu.a, 0., 1.);
  #endif
  vec3 vAt = vWc - uAtre.xyz; cuL *= mix(uForce.x, uForce.y * (1. + uVac + uAtre.w * smoothstep(3.6, .3, length(vAt))), cuF);
  float cuY = lumC(cuL), sB = 0., sG = 0.; vec3 nG = nonPerturbedNormal;
  // Le grain de la matière : on compare ce que reçoit la surface lisse et la surface bosselée.
  for (int i = 0; i < 2; i++) {
    vec3 d = uLp[i] - vWc; float d2 = dot(d, d); vec3 l = normalize((viewMatrix * vec4(d, 0.)).xyz);
    float g = max(dot(nG, l), 0.), b = max(dot(normal, l), 0.), w = lumC(uLc[i]) / (d2 + .25); sB += w * b; sG += w * g;
    float vu = clamp(cuY / max(w * g * .32, .02), 0., 1.); vu *= vu;      // à l'ombre de cette lampe, pas d'éclat
    IncidentLight q; q.color = uLc[i] / (d2 + .25) * vu * uEclat; q.direction = l; q.visible = true;
    vec3 garde = reflectedLight.directDiffuse; RE_Direct(q, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); reflectedLight.directDiffuse = garde;
  }
  cuL *= mix(1., clamp((sB + cuY * .5 + .02) / (sG + cuY * .5 + .02), .45, 1.7), uForce.z);
  iblIrradiance = PI * cuL; irradiance = vec3(0.);
  radiance *= uForce.w * mix(.10, 1., clamp(cuY * 3.5, 0., 1.));
}`

/** Tire d'une matière existante sa version cuite. La matière d'origine reste intacte : les examens s'en servent aussi. */
function cuireMatiere(m, salle, carte) {
  const n = m.clone(), avant = m.onBeforeCompile, cle = m.customProgramCacheKey?.() || ''
  n.userData = { ...m.userData }; n.envMap = salle.env; n.envMapIntensity = 1; n.envMapRotation = new THREE.Euler()
  n.defines = { ...m.defines, ...(carte ? { CUIT_CARTE: 1 } : {}) }
  n.onBeforeCompile = (s, r) => {
    avant?.call(m, s, r)
    Object.assign(s.uniforms, commun, salle.u, carte ? { tL: { value: carte } } : {})
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VS_D).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VS_M)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FS_D)
      .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment
        .replace(/(reflectVec = inverseTransformDirection\( reflectVec, viewMatrix \);)/, '$1 reflectVec = boiteEnv(reflectVec);'))
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + FS_L)
      // L'occlusion propre à la Fabrique ferait double emploi avec la lumière cuite : on n'en garde que les creux fins.
      .replace('1. - fabOcc * .72', '1. - fabOcc * .28')
  }
  n.customProgramCacheKey = () => 'cuit|' + (carte ? 'c' : 's') + '|' + cle
  return n
}

const octets = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())

/**
 * Éclaire la scène avec la lumière cuite.
 * salles : [{ min, max, centre, lampes: [{ p, c }] }] — la dernière salle dont la boîte contient l'objet l'emporte.
 */
export async function eclairer(renderer, scene, { carte, sommets, salles, boites = null, finesse = 256, atre = null }) {
  const { coque, objets, places, sommets: n } = decouper(scene)
  const [img, brut] = await Promise.all([new THREE.TextureLoader().loadAsync(carte), octets(sommets)])
  if (brut.length !== n * 4) throw new Error(`lumière cuite périmée (${brut.length / 4} sommets cuits, ${n} dans la scène) : lancez « npm run cuire »`)
  img.generateMipmaps = false; img.minFilter = THREE.LinearFilter; img.flipY = true

  for (const s of salles) {
    s.env = null
    // le programme lit deux lampes par pièce : on complète par une lampe éteinte s'il en manque
    s.lampes = [...s.lampes, { p: s.centre, c: '#000', i: 0 }, { p: s.centre, c: '#000', i: 0 }].slice(0, 2)
    s.u = { uLp: { value: s.lampes.map(l => l.p) }, uLc: { value: s.lampes.map(l => new THREE.Color(l.c).multiplyScalar(l.i)) }, uBa: { value: s.min }, uBb: { value: s.max }, uBc: { value: s.centre } }
  }
  const boite = new THREE.Box3(), milieu = new THREE.Vector3(), cache = new Map(), cuites = []
  /** À quelle pièce appartient un objet : la boîte qui contient son centre, ou le découpage par défaut en deux. */
  const salleDe = o => {
    boite.setFromObject(o).getCenter(milieu)
    if (!boites) return milieu.x > .15 ? 1 : 0
    for (const b of boites) if (milieu.x >= b.min.x && milieu.x <= b.max.x && milieu.z >= b.min.z && milieu.z <= b.max.z) return b.salle
    return 0
  }
  const habiller = (o, c) => {
    const s = salleDe(o), k = o.material.uuid + s + (c ? 'c' : 's')
    if (!cache.has(k)) { const m = cuireMatiere(o.material, salles[s], c); m.userData.salle = s; cache.set(k, m); cuites.push(m) }
    o.material = cache.get(k); o.castShadow = o.receiveShadow = false
  }
  coque.forEach((o, i) => {
    const [x, y, w, h] = places[i], uv = o.geometry.attributes.uv, a = new Float32Array(uv.count * 2), C = DECOUPE.carte
    for (let j = 0; j < uv.count; j++) { a[j * 2] = (x + uv.getX(j) * w) / C; a[j * 2 + 1] = 1 - (y + (1 - uv.getY(j)) * h) / C }
    o.geometry.setAttribute('uvL', new THREE.BufferAttribute(a, 2)); habiller(o, img)
  })
  let p = 0
  for (const o of objets) {
    const c = o.geometry.attributes.position.count
    o.geometry.setAttribute('aL', new THREE.BufferAttribute(brut.subarray(p, p + c * 4), 4, true)); p += c * 4; habiller(o, null)
  }

  /* Sondes : on photographie chaque pièce, une fois sa lumière posée, pour que laitons, vernis et verres la reflètent. */
  const pm = new THREE.PMREMGenerator(renderer), reste = []
  scene.traverse(o => { if (o.isMesh && o.material?.isMeshStandardMaterial && !cuites.includes(o.material)) reste.push(o) })
  // Les flammes sont des sources, pas des surfaces : photographiées dans la sonde, leur halo revenait
  // se coller sur les murs en grand panneau clair, découpé par les bords de la boîte de reflets.
  const feuxVifs = []; scene.traverse(o => { if (o.name === 'flamme' || o.name === 'feu' || o.name === 'etincelles') feuxVifs.push(o) })
  const ton = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping
  for (let tour = 0; tour < 2; tour++) for (let i = 0; i < salles.length; i++) {
    const rt = new THREE.WebGLCubeRenderTarget(finesse, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(.05, 30, rt)
    cam.position.copy(salles[i].centre); scene.add(cam)
    for (const o of reste) o.visible = false; for (const o of feuxVifs) o.visible = false
    cam.update(renderer, scene)
    for (const o of reste) o.visible = true; for (const o of feuxVifs) o.visible = true
    scene.remove(cam)
    const e = pm.fromCubemap(rt.texture).texture; rt.dispose()
    for (const m of cuites) if (m.userData.salle === i) { m.envMap = e; if (!tour) m.needsUpdate = true }
    salles[i].env?.dispose?.(); salles[i].env = e
  }
  pm.dispose(); renderer.toneMapping = ton
  // Verres et étiquettes de la Fabrique : pas de lumière cuite, seulement les reflets de leur pièce.
  for (const o of reste) { const s = salleDe(o); o.material = o.material.clone === undefined ? o.material : refleter(o.material, salles[s].env) }

  return {
    sommets: n, murs: coque.length, meubles: objets.length, matieres: cuites.length, salles,
    /** La lumière cuite que reçoit un objet posé en p (moyenne des surfaces voisines tournées vers le haut). */
    clarte(p, r = .3) {
      const v = new THREE.Vector3(), n = new THREE.Vector3(), s = new THREE.Vector3(); let k = 0
      for (const o of objets) {
        const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, L = o.geometry.attributes.aL
        o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); v.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld)
        if (v.distanceTo(p) > o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() + r) continue
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const d = v.distanceTo(p); if (d > r) continue
          if (n.fromBufferAttribute(N, i).transformDirection(o.matrixWorld).y < .5) continue
          const w = 1 - d / r; s.x += L.getX(i) ** 2 * w; s.y += L.getY(i) ** 2 * w; s.z += L.getZ(i) ** 2 * w; k += w
        }
      }
      return k ? s.multiplyScalar(LMAX / k) : null
    },
    /** Fait vaciller les flammes ; k multiplie la force du feu et des lampes. */
    maj(t) {
      const v = Math.sin(t * 9.1) * .4 + Math.sin(t * 13.7 + 1) * .3 + Math.sin(t * 5.3 + 2) * .3
      commun.uVac.value = v * LUMIERE.flamme
      // Le feu danse : la source se déplace un peu et sa force saute, comme les flammes que l'on voit
      const w = Math.sin(t * 11.3) * Math.sin(t * 5.3) * .5 + Math.sin(t * 17.9 + 2) * .25 + Math.sin(t * 3.1 + Math.sin(t * 1.7) * 2) * .4
      if (atre) commun.uAtre.value.set(atre.x + .10 * Math.sin(t * 4.3), atre.y + .08 * Math.sin(t * 6.1), atre.z + .16 * Math.sin(t * 3.7 + 1), w * LUMIERE.foyer)
      commun.uForce.value.set(LUMIERE.jour, LUMIERE.feux, LUMIERE.relief, LUMIERE.reflets); commun.uEclat.value = LUMIERE.eclats
    },
  }
}
const reflets = new Map()
function refleter(m, env) {
  const k = m.uuid + env.uuid
  if (!reflets.has(k)) { const n = m.clone(); n.userData = { ...m.userData }; n.defines = { ...m.defines }; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; n.envMap = env; n.envMapIntensity = 1; reflets.set(k, n) }
  return reflets.get(k)
}
