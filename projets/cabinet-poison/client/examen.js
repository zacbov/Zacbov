// Examen rapproché d'un objet : une scène à part, dessinée par-dessus l'appartement.
// Sept gestes suffisent à tous les examens : tourner, tirer, frotter, toucher, remuer, observer, choisir.
// Chaque examen est une suite d'étapes ; la dernière franchie livre le constat.

import * as THREE from 'three'
import { mergeGeometries as fusionner } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toile, papier, ecrire } from './dessins.js'
import { planche, ecriture, etiquette, champ } from './planches.js'
import { page as pageGondolee, pageTenue, matierePapier, souffle } from './papier.js'
import { drape, lingePlie, matiereTissu } from './tissus.js'
import { ETAPES } from './bruitages.js'
import { bruiter } from './enregistrements.js'
import * as effets from './effets.js'
import { marmite as meubleMarmite, gomme, bigoudi, dessusTable, coffret, reliureLivret, poudreAuFond, eclatPlatre } from './accessoires.js'
import { creerGuide, GUIDE } from './guide.js'
import { creerFrottement } from './frottement.js'
import { sons, tonMorse } from './son.js'
import { scan } from './champignon.js'
import { redingote } from './redingote.js'
import { livre, bois, matiereLivres, matiereAcajou } from './livres.js'
import { etuve, lampe, microscope, balance, loupe, encrier, feuille, fauteuil, petri, flacon, portoirFlacons, laiton } from './mobilier.js'
import { coiffeuse as meubleCoiffeuse, cuisiniere as meubleCuisiniere } from './mobilier33.js'
import { boiteMalachite, bolLait, assiettePate, appareilMarsh, soucoupe, flacon40, coupelleBraises, chevet as meubleChevet } from './mobilier40.js'
import { commode as meubleCommode, posteTSF, rayures } from './mobilier10.js'
import { valise as meubleValise, bocalAutopsie, verreLampe, carteTrains, VILLES } from './mobilier55.js'
import { flamme, avancerFlammes } from './flammes.js'
import { recipient, tubeGelose, oublier, Grains, FOND, matiereVerre } from './verrerie.js'

const amorti = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
const mono2 = (g, px) => { g.font = `${px}px "Courier Prime", monospace` }
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
/* Les matières de 1933 : l'émail des cuisinières et la fonte noire des poêles, mates, sans veine ni tache. */
const _bruit = (n, c) => toile(n, n, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 3; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .13})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) } })
/** Un châle au crochet : des mailles, des rangs. */
const rayuresChale = () => toile(256, 256, (x, w, h) => { x.fillStyle = '#8f4a58'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 13) for (let X = 0; X < w; X += 13) { x.fillStyle = (y / 13 | 0) % 6 < 2 ? '#d9b8a8' : '#b06a74'; x.beginPath(); x.ellipse(X + ((y / 13) & 1 ? 6 : 0), y + 6, 5.4, 4.2, .4, 0, 7); x.fill() } })
let _fn, _em
const fonteNoire = () => _fn || (_fn = new THREE.MeshStandardMaterial({ map: texture(_bruit(128, '#2b2825')), roughness: .74, metalness: .32 }))
const emailCreme = () => _em || (_em = new THREE.MeshStandardMaterial({ map: texture(_bruit(128, '#d8cfbc')), roughness: .22, metalness: .05 }))
const tour = (pts, m, seg = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), m)
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }

const ALPHABET = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..' }
/* RÉGLAGE DU MORSE — seuil : durée (s) qui sépare un point d'un trait. 0,2 pour une main vive, 0,35 pour une main lente. */
export const MORSE = { seuil: .26 }

export function creerExamen(renderer, fab, ui, { basse = false } = {}) {
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(34, 1, .02, 12)
  const ray = new THREE.Raycaster(), p = new THREE.Vector2(), v = new THREE.Vector3()
  S.environment = fab.environnement(renderer, 'studio'); S.environmentIntensity = .85
  const cle = new THREE.DirectionalLight('#ffe8cc', 3.6); cle.position.set(-1.1, 1.7, 1.9)
  const contre = new THREE.DirectionalLight('#9ab4ff', .75); contre.position.set(1.5, .7, -1.3)
  S.add(cle, contre, C)
  const voile = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { a: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=(uv-.5)*30.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float a;varying vec2 v;void main(){float d=length(v);gl_FragColor=vec4(mix(vec3(.09,.07,.055),vec3(.006,.006,.01),smoothstep(0.,2.6,d)),a);}',
  }))
  voile.position.z = -3.6; voile.renderOrder = -5; C.add(voile)

  let prochain = null   // le prochain feuillet à toucher, pour les essais automatiques
  let attendu = null   // le prochain signe de morse, pour les essais automatiques
  const suivis = []   // liquides en mouvement de l'examen en cours
  let cas = null, t = 0, etape = 0, fini = null, tenu = false, course = 0, x0 = 0, y0 = 0
  /* RÉGLAGE : grossissement le plus fort à la molette, au pincement ou au stick (1 = pas de loupe, 3 = trois fois). */
  const ZOOM = 3
  const lp = { z: 1, x: 0, y: 0 }   // la loupe : grossissement, et coin haut gauche de la partie vue (part de l'image)
  const cadrer = (a = null) => {
    C.aspect = a || innerWidth / innerHeight; C.fov = C.aspect < 1 ? 52 : 34
    const H = innerHeight, W = a ? H * a : innerWidth, d = a ? [0, 0] : dec
    if (d[0] || d[1] || lp.z > 1.001) C.setViewOffset(W, H, d[0] + lp.x * W, d[1] + lp.y * H, W / lp.z, H / lp.z); else C.clearViewOffset(); C.updateProjectionMatrix()
  }
  /** Grossit de f autour du point (x, y) de l'écran (px), qui reste sous le doigt ; gx, gy : glissement de l'image (px). */
  const zoomer = (f, x = innerWidth / 2, y = innerHeight / 2, gx = 0, gy = 0) => {
    const n = Math.max(1, Math.min(ZOOM, lp.z * f)), u = x / innerWidth, w = y / innerHeight, borne = v => Math.max(0, Math.min(1 - 1 / n, v))
    lp.x = borne(lp.x + u / lp.z - u / n - gx / innerWidth / n); lp.y = borne(lp.y + w / lp.z - w / n - gy / innerHeight / n); lp.z = n; cadrer(C.userData.aspect || null); hesite = 0
  }
  const loupeBas = () => { lp.z = 1; lp.x = lp.y = 0 }
  /* Le guide : combien de temps la main hésite, et les gestes déjà rencontrés. */
  const guide = creerGuide(); C.add(guide.o); let hesite = 0, force = 0; const connus = new Set(), qg = new THREE.Vector3()
  const px = (o, l = null) => { o.updateWorldMatrix(true, false); l ? o.localToWorld(qg.copy(l)) : o.getWorldPosition(qg); qg.project(C); return [(qg.x + 1) / 2 * innerWidth, (1 - qg.y) / 2 * innerHeight] }
  /** Garde un point à l'écart des bords, des boutons du haut et de la consigne du bas. */
  const dedans = ([x, y]) => [Math.max(innerWidth * .07, Math.min(innerWidth * .93, x)), Math.max(innerHeight * .12, Math.min(innerHeight * .84, y))]
  const trajet = (c, dx, dy, dessus = false) => { const [x, y] = dedans(c), a = dessus ? [x, y] : dedans([x - dx / 2, y - dy / 2]), b = dedans([a[0] + dx, a[1] + dy]); return { pts: [dedans([b[0] - dx, b[1] - dy]), b] } }
  // Le point que la caméra regarde, retenu pour pouvoir tourner autour ; `dec` écarte l'image d'un panneau (px).
  const cible = new THREE.Vector3(), lookAt = C.lookAt.bind(C), dec = [0, 0]
  C.lookAt = (x, y, z) => { x.isVector3 ? cible.copy(x) : cible.set(x, y, z); lookAt(cible) }
  const viser = o => { ray.setFromCamera(p, C); return o && ray.intersectObject(o, true)[0] }
  const surPlan = (pl, out) => { ray.setFromCamera(p, C); return ray.ray.intersectPlane(pl, out) }

  /* ---------- gestes ---------- */

  /**
   * Tourner un objet à la main, avec élan ; `but` est l'angle x à atteindre (radians), dans un sens ou dans l'autre.
   * RÉGLAGES : mini = geste minimal avant que l'étape puisse être franchie (px) ; REPOS = pause, doigt levé, avant la suite (s).
   * debout : l'objet reste vertical et ne tourne que sur lui-même.
   * papier : une feuille, qui revient se présenter de face quand on la lâche ; signe : un seul sens compte (l'autre montre le dos).
   * L'objet reste libre après coup : on continue de le tourner pendant que la note s'affiche.
   */
  const REPOS = .7, PAUSE = 1.3   // PAUSE : le temps de voir ce qu'un tiroir ou une porte découvre (s)
  function tourner(g, { rx = .4, ry = -.4, but = null, marge = .45, mini = 90, signe = false, papier: page = false, debout = false, cote = null, fait: surCote = null, dit }) {
    let ax = rx, ay = ry, vx = 0, vy = 0, passe = false, parti = false, fait = 0, repos = 0, droit = !page && cote === null, ax0 = rx, ay0 = ry
    const ecart = () => Math.min(...(signe ? [1] : [1, -1]).map(q => Math.abs(Math.atan2(Math.sin(ax - q * but), Math.cos(ax - q * but)))))
    // `cote` : l'angle y à atteindre (retourner un objet pour lire son envers)
    const voir = () => { if (cote !== null) { if (!passe && fait >= 60 && Math.abs(Math.atan2(Math.sin(ay - cote), Math.cos(ay - cote))) < .55 && Math.cos(ax) > .5) { passe = true; surCote?.() } return } if (!passe && fait >= mini && (but === null || ecart() < marge)) { passe = true; dit?.() } }
    return {
      libre: true, survol: () => true, nom: 'tourner',
      guide() {
        if (passe) return null; const tour = a => Math.atan2(Math.sin(a), Math.cos(a)), c = px(g)
        if (cote !== null) return trajet(c, tour(cote - ay) / .009, 0)
        if (but !== null) { const d = (signe ? [1] : [1, -1]).map(q => tour(q * but - ax)).sort((a, b) => Math.abs(a) - Math.abs(b))[0]; if (Math.abs(d) > marge * .8) return trajet(c, 0, d / .009 + Math.sign(d) * 20) }
        return trajet(c, Math.max(130, mini * 1.25), 0)
      },
      glisser(dx, dy) { vy = dx * .009; vx = debout ? 0 : dy * .009; ax += vx; ay += vy; fait += Math.hypot(dx, dy); voir() },
      maj(dt) {
        if (!tenu) { ax += vx; ay += vy; const f = Math.exp(-4 * dt); vx *= f; vy *= f }
        // une feuille trouvée se remet d'elle-même face aux yeux, une fois lâchée ; on peut la reprendre aussitôt
        if (passe && page && !droit && !tenu) {
          vx = vy = 0; const X = but + Math.round((ax - but) / 6.2832) * 6.2832, Y = Math.round(ay / 6.2832) * 6.2832
          ax = amorti(ax, X, 5, dt); ay = amorti(ay, Y, 5, dt); droit = Math.abs(ax - X) + Math.abs(ay - Y) < .004
        }
        // retourné : il se redresse, pour qu'on lise l'envers
        if (passe && cote !== null && !droit && !tenu) { vx = vy = 0; const X = Math.round(ax / 6.2832) * 6.2832, Y = cote + Math.round((ay - cote) / 6.2832) * 6.2832; ax = amorti(ax, X, 5, dt); ay = amorti(ay, Y, 5, dt); droit = Math.abs(ax - X) + Math.abs(ay - Y) < .004 }
        g.rotation.set(ax, ay, 0); voir()
        if (page) {   // la feuille se courbe dans le sens du geste, puis se détend
          const b = (v, a) => Math.max(-2.6, Math.min(2.6, (v - a) / Math.max(dt, .008) * .55)), s = souffle.value; s.x = amorti(s.x, b(ay, ay0) + .35, 7, dt); s.y = amorti(s.y, b(ax, ax0), 7, dt); ax0 = ax; ay0 = ay
        }
        if (passe && !parti && !tenu && (repos += dt) > REPOS) { parti = true; suivant() }
      },
    }
  }

  /** Une fois l'examen fini, on tourne librement autour de l'objet : la note ne chasse plus ce qu'on regarde. */
  function orbite() {
    const d = C.position.clone().sub(cible), s = new THREE.Spherical().setFromVector3(d), p0 = s.phi
    return { libre: true, survol: () => true, maj() {}, glisser(dx, dy) {
      s.theta -= dx * .007; s.phi = Math.max(.12, Math.min(Math.max(1.62, p0), s.phi - dy * .007))
      C.position.setFromSpherical(s).add(cible); C.lookAt(cible)
    } }
  }

  /** Les outils que l'on tient : la pointe est à l'origine, le manche monte vers la main. */
  const OUTILS = {
    spatule() {
      const g = new THREE.Group(), acier = new THREE.MeshStandardMaterial({ color: '#c9ccc9', metalness: .85, roughness: .28 })
      g.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.011, .034, .0012), acier), 0, .017, 0), placer(new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0022, .07, 10), acier), 0, .068, 0), placer(new THREE.Mesh(new THREE.CylinderGeometry(.0052, .0042, .09, 14), new THREE.MeshStandardMaterial({ color: '#3a2418', roughness: .5 })), 0, .146, 0))
      const tas = g.userData.tas = new THREE.Mesh(new THREE.SphereGeometry(.0055, 14, 10), new THREE.MeshStandardMaterial({ color: '#f6f2e6', roughness: 1 })); tas.scale.set(.001, .001, .001); tas.position.set(0, .006, .001); g.add(tas)
      g.rotation.set(.62, .5, -.30, 'YXZ'); g.scale.setScalar(.82); return g
    },
    chiffon() {
      const q = new THREE.PlaneGeometry(.085, .075, 18, 16), P = q.attributes.position
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, .006 + .009 * Math.exp(-(x * x + y * y) / .0005) + .003 * Math.sin(x * 140 + y * 60) + .002 * Math.sin(y * 190)) }
      q.computeVertexNormals(); const g = new THREE.Group(), m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: '#cfc6b0', roughness: 1, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; g.add(m); return g
    },
  }

  /** Tirer une partie le long d'un axe : tiroir, porte d'étuve, couvercle. */
  /**
   * Tirer une partie : tiroir, porte, couvercle, manette.
   * Le geste suit le mouvement réel de la pièce à l'écran : on tire un tiroir vers soi,
   * on écarte une porte sur le côté, sans avoir à viser la pièce au pixel près.
   */
  function tirer(partie, { axe = 'z', de = 0, a = .3, dit, poignee = null }) {
    let k = 0, passe = false, prise = false, parti = false, repos = 0
    const met = v => { axe === 'rx' ? partie.rotation.x = v : axe === 'ry' ? partie.rotation.y = v : axe === 'rz' ? partie.rotation.z = v : partie.position[axe] = v }
    const pose = x => met(de + (a - de) * x)
    pose(0)

    // Direction du mouvement à l'écran, mesurée une fois sur la pièce elle-même.
    let ux = 0, uy = 1, lg = 120
    // (pour une porte : sur son bord libre, le plus loin de la charnière — le pivot, lui, ne bouge pas).
    const mesurer = () => {
      const bout = new THREE.Vector3()
      if (axe[0] === 'r') {
        partie.updateWorldMatrix(true, true); const inv = partie.matrixWorld.clone().invert(), b = new THREE.Box3()
        partie.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).applyMatrix4(inv)) } })
        const loin = c => Math.abs(b.max[c]) > Math.abs(b.min[c]) ? b.max[c] : b.min[c]; if (!b.isEmpty()) bout.set(axe === 'rx' ? 0 : loin('x'), axe === 'ry' ? 0 : loin('y'), axe === 'rz' ? 0 : loin('z'))
      }
      const q = new THREE.Vector3(), ecran = x => {
        pose(x); partie.updateWorldMatrix(true, true)
        partie.localToWorld(q.copy(bout)); q.project(C)
        return [q.x * innerWidth / 2, -q.y * innerHeight / 2]
      }
      const [x0, y0] = ecran(0), [x1, y1] = ecran(axe[0] === 'r' ? .5 : 1); pose(k)
      const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy)
      if (d > 6) { ux = dx / d; uy = dy / d; lg = Math.max(60, Math.min(300, innerHeight * .5, d)) }
    }
    mesurer()

    return {
      nom: 'tirer',
      guide() {
        if (passe) return null; partie.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(poignee || partie), c = b.isEmpty() ? partie.getWorldPosition(new THREE.Vector3()) : b.getCenter(new THREE.Vector3())
        if (!poignee && !b.isEmpty()) c.z = b.max.z   // la face tournée vers nous
        c.project(C); return trajet([(c.x + 1) / 2 * innerWidth, (1 - c.y) / 2 * innerHeight], ux * lg * (1.05 - k), uy * lg * (1.05 - k), true)
      },
      // On accepte la prise partout dans la vue : il n'y a qu'une chose à manœuvrer par étape.
      appui() { prise = true; if (viser(poignee || partie)) sons.prendre(); return true },
      lache() { prise = false },
      glisser(dx, dy) {
        if (!prise || passe) return
        k = Math.max(0, Math.min(1, k + (dx * ux + dy * uy) / lg))
        pose(k)
      },
      survol: () => !passe,
      maj(dt) {
        if (!prise && !passe && k > .55) { k = amorti(k, 1, 6, dt); pose(k) }   // au-delà de la moitié, la pièce finit seule
        if (!passe && k > .9) { passe = true; sons.bois(); dit?.() }
        // la pièce finit sa course, et l'on a le temps de regarder ce qu'elle découvre
        if (passe && k < 1) { k = Math.min(1, k + dt * .8); pose(k) }
        if (passe && !parti && !tenu && (repos += dt) > PAUSE) { parti = true; pose(1); suivant() }
      },
    }
  }

  /** Frotter une surface : le doigt enlève la poussière, la cendre ou la terre et découvre ce qui est dessous. */
  function frotter(maille, revele, { dit, seuil, outil = null } = {}) {
    const main = outil && OUTILS[outil](); if (main) { maille.getWorldPosition(main.position); S.add(main) }
    // On vise la surface elle-même : le point touché donne ses coordonnées de texture,
    // ce qui marche quelle que soit son orientation. Le calcul d'usure est dans frottement.js.
    const f = creerFrottement(seuil ? { seuil } : {}), G = f.G
    const c = toile(G, G, () => {}), ctx = c.getContext('2d'), img = ctx.createImageData(G, G)
    const tex = new THREE.CanvasTexture(c); tex.minFilter = tex.magFilter = THREE.LinearFilter
    maille.material.uniforms.usure.value = tex
    let passe = false
    const peindre = () => {
      for (let i = 0; i < G * G; i++) { const k = f.carte[i] * 255 | 0; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = k; img.data[i * 4 + 3] = 255 }
      ctx.putImageData(img, 0, 0); tex.needsUpdate = true
    }
    peindre(); let u0 = null
    return {
      nom: 'frotter',
      guide() {   // un va-et-vient sur toute la surface
        if (passe) return null; const { width: l, height: h } = maille.geometry.parameters, L = [], n = 7
        for (let i = 0; i < n; i++) { const y = .84 - .68 * i / (n - 1), e = maille.userData.rond ? Math.sqrt(1 - (y * 2 - 1) ** 2) * .82 : .74; for (const s of i & 1 ? [1, -1] : [-1, 1]) L.push(dedans(px(maille, new THREE.Vector3(s * e * l / 2, (y - .5) * h, 0)))) }
        return { pts: L }
      },
      appui: () => true,
      survol: () => !passe && !!viser(maille),
      maj(dt) {
        if (passe) return
        let u = null
        if (main) { // l'outil suit le doigt, posé sur la surface
          maille.updateWorldMatrix(true, false); const h = viser(maille), P = maille.getWorldPosition(new THREE.Vector3())
          const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1).applyQuaternion(maille.getWorldQuaternion(new THREE.Quaternion())), P), q = h ? h.point : surPlan(pl, new THREE.Vector3())
          if (q) { const r = maille.geometry.parameters.width / 2, r2 = maille.geometry.parameters.height / 2; q.sub(P); if (maille.userData.rond) q.clampLength(0, r * .93); else q.set(Math.max(-r, Math.min(r, q.x)), q.y, Math.max(-r2, Math.min(r2, q.z))); main.position.lerp(q.add(P), 1 - Math.exp(-22 * dt)) }
          main.userData.tas?.scale.setScalar(Math.max(.001, Math.min(1, f.part * 2.2)))
        }
        if (tenu) {
          const h = viser(maille)
          if (h && h.uv) u = [h.uv.x, h.uv.y]
          else {                                   // repli : on prolonge la surface par son plan
            maille.updateWorldMatrix(true, false)
            const n = new THREE.Vector3(0, 0, 1).applyQuaternion(maille.getWorldQuaternion(new THREE.Quaternion()))
            const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, maille.getWorldPosition(new THREE.Vector3()))
            const q = new THREE.Vector3()
            ray.setFromCamera(p, C)
            if (ray.ray.intersectPlane(pl, q)) {
              maille.worldToLocal(q)
              const a = q.x / maille.geometry.parameters.width + .5, b = q.y / maille.geometry.parameters.height + .5
              if (a > -.35 && a < 1.35 && b > -.35 && b < 1.35) u = [Math.max(0, Math.min(1, a)), Math.max(0, Math.min(1, b))]
            }
          }
        }
        // un geste vif saute plusieurs centimètres entre deux images : on frotte tout le chemin parcouru
        let bouge = false; if (u) { const d = u0 ? Math.hypot(u[0] - u0[0], u[1] - u0[1]) : 0, n = Math.max(1, Math.min(12, Math.ceil(d * G / 4))); for (let i = 1; i <= n && !f.fini; i++) bouge = f.toucher(u0 ? u0[0] + (u[0] - u0[0]) * i / n : u[0], u0 ? u0[1] + (u[1] - u0[1]) * i / n : u[1], dt) || bouge } u0 = u
        if (bouge) { peindre(); if (Math.random() < .25) sons.survol() }
        ui.jauge(f.part)
        if (f.fini) { passe = true; ui.jauge(0); if (main) S.remove(main)   // l'outil quitte la scène avec la main
          revele?.(); sons.declic(); dit?.(); suivant() }
      },
    }
  }

  /**
   * Toucher un endroit de l'objet. On vise large : la cible la plus proche du doigt l'emporte,
   * dans un rayon confortable, plutôt qu'un contact exact avec le maillage.
   */
  function toucher(cibles, { dit }) {
    const reste = new Set(cibles.map(c => c.o)), milieu = new Map(), q = new THREE.Vector3()
    /** Le milieu visible de la cible : l'origine d'un objet est souvent à son pied, ou sur sa charnière. */
    const centre = o => { let l = milieu.get(o); if (!l) { o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o); l = b.isEmpty() ? new THREE.Vector3() : o.worldToLocal(b.getCenter(new THREE.Vector3())); milieu.set(o, l) } o.updateWorldMatrix(true, false); return o.localToWorld(q.copy(l)).project(C) }
    /** Cible la plus proche du pointeur, en pixels. */
    const proche = () => {
      let m = null, d0 = Math.min(innerWidth, innerHeight) * .17
      for (const c of cibles) {
        if (!reste.has(c.o)) continue
        if (viser(c.o)) return c                       // contact franc : elle gagne tout de suite
        centre(c.o)
        const dx = (q.x + 1) / 2 * innerWidth - (p.x + 1) / 2 * innerWidth
        const dy = (1 - q.y) / 2 * innerHeight - (1 - p.y) / 2 * innerHeight
        const d = Math.hypot(dx, dy)
        if (q.z < 1 && d < d0) { d0 = d; m = c }
      }
      return m
    }
    return {
      nom: 'toucher', recherche: new Set(cibles.map(c => c.o)).size > 1, combien: () => reste.size,
      guide() { for (const c of cibles) if (reste.has(c.o)) { centre(c.o); return { touche: [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight] } } return null },
      survol: () => !!proche(),
      clic() {
        const c = proche(); if (!c) return
        reste.delete(c.o); c.fait?.(); sons.declic()
        if (c.stop || !reste.size) { dit?.(); suivant() }
      },
      maj() {},
    }
  }

  /**
   * Remettre des feuillets dans l'ordre : on touche le premier, puis le suivant… Le bon va prendre sa place, le mauvais tremble.
   * liste : les feuillets, dans le bon ordre ; place(i) : où se range le i-ième, [x, y, z, échelle].
   */
  function ranger(liste, place, { dit, faux }) {
    let i = 0, tremble = null, k = 0, repos = 0; const but = new Map()
    prochain = () => i < liste.length ? liste[i] : null
    const vise = () => liste.find((o, j) => j >= i && viser(o))
    return {
      survol: () => !!vise(),
      clic() { const o = vise(); if (!o) return; if (o !== liste[i]) { tremble = o; k = 1; sons.erreur(); return ui.dire(faux) } but.set(o, place(i)); i++; sons.prendre(); ui.jauge(i / liste.length); if (i === liste.length) { ui.jauge(0); dit?.() } },
      maj(dt) {
        for (const [o, [x, y, z, e = 1]] of but) { o.scale.setScalar(amorti(o.scale.x, e, 7, dt)); o.position.x = amorti(o.position.x, x, 7, dt); o.position.y = amorti(o.position.y, y, 7, dt); o.position.z = amorti(o.position.z, z, 7, dt); o.rotation.y = amorti(o.rotation.y, 0, 7, dt) }
        if (tremble) { k -= dt * 3; const x = tremble.userData.x0 ??= tremble.position.x; tremble.position.x = k > 0 ? x + Math.sin(k * 26) * .006 * k : x; if (k <= 0) tremble = null }
        if (i === liste.length && (repos += dt) > 1.6) { prochain = null; i++; suivant() }
      },
    }
  }
  /** Vue plongeante, un peu plus haute quand l'écran est en hauteur. */
  const haut2 = (y, x, z) => [x, y, z + y * .55, x, 0, z]

  /** Choisir parmi des planches dessinées. */
  /** pause : millisecondes laissées à ce que la bonne réponse déclenche (une mousse, un virage) avant l'étape suivante. */
  function choisir(options, bonne, { dit, faux, pause = 0 }) {
    let pris = false
    ui.choix(options, (id, el) => {
      if (pris) return
      if (id === bonne) { el.classList.add('bon'); sons.declic(); ui.choix([]); pris = true; dit?.(); const s0 = suite; pause ? setTimeout(() => { if (suite === s0) suivant() }, pause) : suivant() }
      else { el.classList.add('faux'); sons.erreur(); ui.dire(faux?.[id] || 'Ce n’est pas ce que vous avez sous les yeux.') }
    })
    return { maj() {} }
  }

  /**
   * Remuer un liquide : on tourne le doigt dans la cuve, le courant est réellement simulé et soulève le dépôt.
   * `course` : longueur de geste à parcourir (px) ; `grains` : débris entraînés par le courant.
   */
  function remuer(cuve, { course: but = 900, grains = null, dit }) {
    let k = 0, passe = false, elan = 0
    return {
      nom: 'remuer',
      guide() { if (passe) return null; const r = Math.min(innerWidth, innerHeight) * .15, [x, y] = dedans(cuve.isObject3D ? px(cuve) : [innerWidth / 2, innerHeight / 2]), L = [], n = Math.ceil(but / (r * 5.1) * 16); for (let i = 0; i <= n; i++) L.push([x + Math.cos(i * .3927) * r, y + Math.sin(i * .3927) * r * .62]); return { pts: L } },
      glisser(dx, dy) { const d = Math.hypot(dx, dy); k += d; elan = Math.min(26, elan + d * .12); cuve.reveiller(); if (!passe) ui.jauge(Math.min(1, k / but)) },
      maj(dt) {
        elan *= Math.exp(-1.1 * dt); cuve.f.agit = elan > .4 ? elan : 0; cuve.f.secousse = Math.min(.5, elan * .02)
        if (!passe && k > but) { passe = true; ui.jauge(0); dit?.(); const s0 = suite; setTimeout(() => { if (suite === s0) suivant() }, 1400) }
      },
      survol: () => true,
    }
  }

  /**
   * Transmettre un mot au manipulateur : appui bref = point, appui long = trait. On avance lettre par lettre ;
   * une erreur ne fait recommencer que la lettre en cours. RÉGLAGES : MORSE.seuil, durée (s) qui sépare le point du trait.
   */
  function transmettre(mot, { levier, etincelle, plaque, dit }) {
    let i = 0, rang = 0, t0 = 0, bas = false, pris = null, rates = 0, passe = false
    const code = () => ALPHABET[mot[i]], signes = s => [...s].map(c => c === '.' ? '•' : '—').join(' ')
    const dire = () => { ui.consigne(`Transmettez ${mot} — lettre ${i + 1} sur ${mot.length} : ${mot[i]}` + (rates ? `  ( ${signes(code())} )` : '')); plaque(mot[i], rang, i) }
    attendu = () => passe ? null : code()[rang]
    dire()
    return {
      survol: () => true,
      appui() { if (passe) return; bas = true; t0 = performance.now(); tonMorse(true) },
      lache() {
        if (!bas) return; bas = false; tonMorse(false); if (passe) return
        const s = (performance.now() - t0) / 1000 < MORSE.seuil ? '.' : '-'
        if (s !== code()[rang]) { rang = 0; rates++; sons.erreur(); ui.dire(s === '.' ? 'Trop court : un trait se tient. Reprenez la lettre.' : 'Trop long : un point est une simple frappe. Reprenez la lettre.'); return dire() }
        if (++rang >= code().length) { rang = 0; rates = 0; i++; sons.declic(); ui.jauge(i / mot.length) }
        if (i >= mot.length) { passe = true; attendu = null; ui.jauge(0); plaque('', 0, i); dit?.(); const s0 = suite; setTimeout(() => { if (suite === s0) suivant() }, 1700) } else dire()
      },
      maj() { levier.rotation.x += ((bas ? .055 : 0) - levier.rotation.x) * .5; etincelle.material.opacity = bas ? .65 + Math.random() * .35 : 0; etincelle.scale.set(1.2 + Math.random() * .5, .4 + Math.random() * .3, .5) },
    }
  }

  /** Portrait d'un objet, pour les boutons : dessiné une fois, à l'écart. */
  function vignette(o, l = 132, h = 160) {
    const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, l / h, .01, 5), b = new THREE.Box3().setFromObject(o), m = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length()
    s.environment = S.environment; s.environmentIntensity = .9; const d = new THREE.DirectionalLight('#fff0dc', 2.6); d.position.set(-1, 1.6, 1.6); s.add(d); const av = o.parent, vis = o.visible; o.visible = true; s.add(o)
    c.position.set(m.x, m.y + r * .35, m.z + r * 1.9); c.lookAt(m); const rt = new THREE.WebGLRenderTarget(l * 2, h * 2, { samples: 4, colorSpace: THREE.SRGBColorSpace }), px = new Uint8Array(l * h * 16), a = renderer.getClearAlpha(), k = renderer.getClearColor(new THREE.Color())
    const cibleAv = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false
    renderer.setClearColor('#d9cba6', 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, c); renderer.readRenderTargetPixels(rt, 0, 0, l * 2, h * 2, px); renderer.setRenderTarget(cibleAv); renderer.xr.enabled = xr; renderer.setClearColor(k, a); rt.dispose(); av ? av.add(o) : s.remove(o); o.visible = vis
    return toile(l * 2, h * 2, (g, w, H) => { const i = g.createImageData(w, H); for (let y = 0; y < H; y++) i.data.set(px.subarray((H - 1 - y) * w * 4, (H - y) * w * 4), y * w * 4); g.putImageData(i, 0, 0) })
  }

  /** Tourner librement l'objet montré, sans rien attendre. */
  function observerLibre(quel) {
    const q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
    return { glisser(dx, dy) { quel()?.quaternion.premultiply(q.setFromAxisAngle(Y, dx * .009)).premultiply(q.setFromAxisAngle(X, dy * .009)) }, maj() {}, survol: () => true }
  }

  /**
   * Observer plusieurs spécimens : on passe de l'un à l'autre, on les tourne en tous sens. Chacun livre deux signes,
   * l'un vu de côté (anneau et pied), l'autre par-dessous (les lames). L'étape est franchie quand tout a été vu.
   */
  function observer(liste, { dit }) {
    let i = 0, vx = 0, vy = 0, pose = 0, passe = false, dernier = -9e9; const cam = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0)
    const total = () => liste.reduce((n, s) => n + s.vu.size, 0), boutons = () => ui.choix(liste.map((s, k) => ({ id: k, nom: `${'I II III IV'.split(' ')[k]}${s.vu.size === 2 ? ' ✓' : ''}`, image: s.image })), k => { montrer(k); sons.declic() })
    const montrer = k => { i = k; pose = 0; vx = vy = 0; liste.forEach((s, j) => { s.o.visible = j === k }) }
    const noter = (quoi, texte) => { const s = liste[i]; if (s.vu.has(quoi)) return; s.vu.add(quoi); const s1 = suite, att = Math.max(0, dernier + 2800 - performance.now()); dernier = performance.now() + att; att ? setTimeout(() => { if (suite === s1) ui.dire(texte) }, att) : ui.dire(texte); ui.jauge(total() / (liste.length * 2)); boutons(); if (!passe && total() === liste.length * 2) { passe = true; const s0 = suite; setTimeout(() => { if (suite === s0) { ui.jauge(0); dit?.(); suivant() } }, 2800 + att) } }
    const roule = (a, b) => liste[i].o.quaternion.premultiply(q.setFromAxisAngle(Y, b)).premultiply(q.setFromAxisAngle(X, a))
    const regarder = () => {
      const s = liste[i], o = s.o; cam.copy(C.position).sub(o.getWorldPosition(v)).normalize().applyQuaternion(q.copy(o.quaternion).invert())
      if (cam.y < -.42 && s.tourne) noter('dessous', s.dessous); else if (Math.abs(cam.y) < .45 && (s.tourne || pose > 1)) noter('pied', s.pied)
    }
    montrer(0); boutons()
    return {
      nom: 'observer', guide: () => passe || liste[i].vu.size === 2 ? null : trajet(px(liste[i].o), 0, -170),
      // La rotation suit chaque mouvement du doigt, et l'on regarde aussitôt ce qu'elle découvre : un geste vif compte autant qu'un lent.
      glisser(dx, dy) { vy = dx * .009; vx = dy * .009; liste[i].tourne = true; const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 25)); for (let k = 0; k < n; k++) { roule(vx / n, vy / n); regarder() } },
      maj(dt) { if (!tenu) { roule(vx * dt * 60 * .5, vy * dt * 60 * .5); const f = Math.exp(-5 * dt); vx *= f; vy *= f } pose += Math.max(dt, .02); regarder() },
      survol: () => true,
    }
  }

  /**
   * Tenir une soucoupe dans la flamme : là où le gaz lèche la porcelaine, l'arsenic se dépose et la noircit.
   * force : noirceur du dépôt (0 = gaz pur, .05 = une trace, .5 = un miroir) ; duree : secondes d'exposition demandées.
   */
  function exposer(s, jet, { force = 0, duree = 2, dit }) {
    const base = s.position.clone(), but = new THREE.Vector3(), pl = new THREE.Plane(), n = new THREE.Vector3(), q = new THREE.Vector3(), l = new THREE.Vector3(); let k = 0, passe = false, parti = false, repos = 0, pris = false
    s.rotation.set(1.02, 0, 0)
    return {
      nom: 'exposer', guide: () => passe ? null : { pts: [px(s), (([x, y]) => [x, y + 2])(px(jet.isVector3 ? S : jet, jet.isVector3 ? jet : null))], tenir: duree },
      survol: () => true, appui() { pris = true; sons.prendre() },
      maj(dt) {
        if (pris && !passe) {
          C.getWorldDirection(n); pl.setFromNormalAndCoplanarPoint(n, jet)
          if (tenu && surPlan(pl, q)) { q.y += .012; const d = q.distanceTo(jet); but.copy(d < .08 ? jet : q); but.addScaledVector(n, .006); but.y += d < .08 ? .010 : 0; if (d < .08) but.x += (q.x - jet.x) * .45 } else but.copy(base)
        } else but.copy(base)
        s.position.lerp(but, 1 - Math.exp(-14 * dt))
        // le bout de la flamme, vu dans le repère de la soucoupe
        s.updateWorldMatrix(true, false); s.worldToLocal(l.copy(jet).setY(jet.y + .014)); const R0 = s.userData.R * .74, r = Math.hypot(l.x, l.z)
        if (!passe && tenu && pris && r < R0 && Math.abs(l.y) < .05) {
          k += dt; ui.jauge(Math.min(1, k / duree)); if (force) s.userData.peindre(l.x / R0 / 2 + .5 + (Math.random() - .5) * .10, .5 - l.z / R0 / 2 + (Math.random() - .5) * .10, Math.min(.9, force * dt * 9))
          if (k > duree) { passe = true; ui.jauge(0); sons.declic(); dit?.() }
        }
        if (passe && !parti && !tenu && (repos += dt) > 1.6) { parti = true; suivant() }
      },
    }
  }

  /** Une mousse qui monte : le vinaigre sur la craie ou la soude, l'acide sur le zinc. force : 0 = rien, 1 = vif. */
  const mousse = (parent, o) => effets.mousse(parent, suivis, o)

  /** Une fumée lente au-dessus d'une braise. */
  const fumee = (parent, x, y, z, o) => effets.fumee(parent, suivis, x, y, z, o)

  /** Une flamme de gaz, au bout d'un bec : pâle quand l'hydrogène est pur, livide et bleutée quand il porte de l'arsenic. */
  const flammeGaz = (parent, p) => effets.flammeGaz(parent, suivis, C, p)

  /* ---------- matière « poussière » : un plan dont une carte d'usure découvre le dessous ---------- */
  /** troue : la couche s'enlève vraiment et laisse voir l'objet placé derrière (une motte de terre aux bords irréguliers). */
  /** rond : un disque (le fond d'un verre) dont la couche s'efface et laisse voir ce qu'il y a dessous. */
  function voile2(dessous, dessus, l, h, troue = false, rond = false, epais = 0) {
    if (epais && rond) { const m = voile2(dessous, dessus, l, h, false, false, epais); m.material.defines = { ROND: 1 }; m.userData.rond = true; return m }
    if (epais) {   // epais : hauteur de la couche (m)
      const G = l / 90; return new THREE.Mesh(new THREE.PlaneGeometry(l, h, 90, Math.round(h / G)), new THREE.ShaderMaterial({ uniforms: { bas: { value: texture(dessous) }, haut: { value: texture(dessus) }, usure: { value: null }, E: { value: epais }, T: { value: new THREE.Vector2(l, h) } },
        vertexShader: `uniform sampler2D usure; uniform float E; uniform vec2 T; varying vec2 v; varying vec3 vP; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
          void main(){ v = uv; vec2 q = uv * T; float k = smoothstep(.15, .85, texture2D(usure, uv).r), b = n2(q * 28.) * .45 + n2(q * 75.) * .32 + n2(q * 190.) * .23; vec3 p = position; p.z += E * k * (.25 + 1.1 * b) ; vec4 m = modelViewMatrix * vec4(p, 1.); vP = m.xyz; gl_Position = projectionMatrix * m; }`,
        fragmentShader: `uniform sampler2D bas, haut, usure; varying vec2 v; varying vec3 vP; void main(){ float u = texture2D(usure, v).r, k = smoothstep(.25, .75, u); vec3 n = normalize(cross(dFdx(vP), dFdy(vP))); float l = .50 + .75 * max(dot(n, normalize(vec3(-.55, .62, .55))), 0.); vec3 c = mix(texture2D(bas, v).rgb, texture2D(haut, v).rgb * l, k);\n#ifdef ROND\n vec2 q = v - .5; float r = length(q) * 2., a = atan(q.y, q.x); if (r > .93 + .04 * sin(a * 5.) + .025 * sin(a * 13. + 1.)) discard; c *= 1. - .75 * smoothstep(.62, .95, r);\n#endif\n gl_FragColor = vec4(c, 1.);\n#include <colorspace_fragment>\n}` }))
    }
    if (rond) { const m = voile2(dessous, dessus, l, h, 'rond'); m.geometry.dispose(); m.geometry = new THREE.CircleGeometry(l / 2, 48); Object.assign(m.geometry.parameters, { width: l, height: h }); m.userData.rond = true; return m }
    // Double face : la couche se voit et se frotte même quand on a incliné l'objet vers soi.
    return new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: !!troue,
      uniforms: { bas: { value: texture(dessous) }, haut: { value: texture(dessus) }, usure: { value: null } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D bas,haut,usure;varying vec2 v;
        void main(){float u=texture2D(usure,v).r;float k=smoothstep(.25,.75,u);vec3 c=mix(texture2D(bas,v).rgb,texture2D(haut,v).rgb,k);
        ${troue === 'doux' ? 'vec2 b=min(v,1.-v);vec4 h=texture2D(haut,v);gl_FragColor=vec4(h.rgb,k*h.a*smoothstep(0.,.16,min(b.x,b.y)));' : troue === 'rond' ? 'gl_FragColor=vec4(texture2D(haut,v).rgb,k*(.72+.28*texture2D(haut,v).a));' : troue ? `vec2 q=v-.5;float t=atan(q.y,q.x),r=length(q)*2.;float b=.88+.06*sin(t*3.+1.)+.03*sin(t*7.)+.012*sin(t*17.+2.);k*=smoothstep(b,b-.05,r);c=texture2D(haut,v).rgb*(.55+.75*smoothstep(b,.1,r));gl_FragColor=vec4(c,k);` : 'gl_FragColor=vec4(c,1.);'}
        #include <colorspace_fragment>
        }`,
    }))
  }

  /** Un voile montré avant qu'on y touche : sa couche est encore entière. */
  const creerUsure = m => { const c = toile(2, 2, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2) }); m.material.uniforms.usure.value = new THREE.CanvasTexture(c) }

  /* ---------- les examens ---------- */
  const CAS = {
    // Le secrétaire : tirer le tiroir, soulever le double fond, feuilleter le cahier.
    tiroir() {
      const o = fab.objet('bureau', { graine: 7 }); o.scale.setScalar(1.15); o.position.y = -.75; S.add(o)
      C.position.set(0, .45, 1.5); C.lookAt(0, .05, 0)
      const parts = o.userData.parties, Z0 = parts.tiroir.position.z   // le tiroir fermé, sa façade au nu du bureau
      for (const x of [-.055, .055]) parts.tiroir.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.008, .010, .006, 20), laiton()), x, .004, .017, Math.PI / 2)); parts.tiroir.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.055, .004, .018], [-.052, -.006, .034], [-.030, -.020, .040], [.030, -.020, .040], [.052, -.006, .034], [.055, .004, .018]].map(q => new THREE.Vector3(...q))), 40, .0036, 10), laiton()))
      const cahier = pageTenue(ecriture('cahier', 0), .2, .27, { pli: 'deux' })
      cahier.rotation.x = -Math.PI / 2; cahier.position.set(0, -.030, -.20); cahier.visible = false; parts.tiroir.add(cahier)
      let page = 0
      return [
        { consigne: 'Tirez le tiroir du secrétaire.', geste: () => tirer(parts.tiroir, { axe: 'z', de: Z0, a: Z0 + .46, dit: () => ui.dire('Le tiroir sonne creux : il est moins profond dedans que dehors.') }) },
        { consigne: 'Le fond ne descend pas assez bas. Soulevez-le.', vue: [0, .74, 1.62, 0, .02, .68],
          geste: () => {
            const poignee = new THREE.Mesh(new THREE.PlaneGeometry(.34, .26), new THREE.MeshBasicMaterial({ visible: false }))
            poignee.rotation.x = -Math.PI / 2; poignee.position.set(0, .02, -.2); parts.tiroir.add(poignee)
            return tirer(parts.double_fond, { axe: 'rx', de: 0, a: -.62, poignee, dit: () => { cahier.visible = true; ui.dire('Un cahier d’écolier, glissé à plat sous le double fond.') } })
          } },
        { consigne: 'Feuilletez le cahier.', vue: [0, .62, 1.36, 0, .11, .80], geste: () => { parts.double_fond.rotation.x = 0; cahier.position.set(0, .11, -.10); cahier.rotation.x = -.95; return toucher([...Array(3)].map((_, i) => ({
          o: cahier, fait: () => { page++; cahier.material.map = texture(ecriture('cahier', page)); ui.dire(['Les premières lignes tremblent.', 'Au milieu, la main s’assure.', 'À la fin, la signature est nette : « Louis Delpierre ».'][Math.min(2, page - 1)]) }, stop: i === 2,
        })), { dit: () => {} }) } },
      ]
    },

    // La redingote : fouiller les poches.
    poches() {
      const g = new THREE.Group(); S.add(g); C.position.set(.05, .06, 1.32); C.lookAt(0, -.01, 0)
      const v0 = redingote(); v0.position.set(0, -.66, -.06); g.add(v0)
      const poche = (x, y, l, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, .14); g.add(m); return m }
      const p1 = poche(-.16, -.23, .17, .14), p2 = poche(.16, -.23, .17, .14), p3 = poche(-.13, .19, .14, .12)
      const agenda = pageTenue(ecriture('agenda', 0), .17, .23, { pli: 'aucun' })
      agenda.position.set(0, .02, .66); agenda.visible = false; g.add(agenda)
      return [
        { consigne: 'Fouillez les poches, l’une après l’autre.', geste: () => toucher([
          { o: p1, fait: () => ui.dire('Un mouchoir, et du sable fin.') },
          { o: p2, fait: () => ui.dire('Deux tickets de tramway, du 30 août.') },
          { o: p3, fait: () => { agenda.visible = true; ui.dire('Sous la pochette, la poche de poitrine : un agenda de maroquin.') } },
        ], { dit: () => {} }) },
        { consigne: 'Ouvrez l’agenda et tournez-le vers la lumière.', geste: () => tourner(agenda, { rx: .9, ry: 0, but: 0, marge: .3, papier: true, dit: () => ui.dire('Deux dates sont soulignées de sa main : « 13 nov. 1912 — bouillon », « 30 août 1918 — déjeuner, Mme D. »') }) },
      ]
    },

    // La marmite : la pencher vers la lumière, puis gratter le fond.
    marmite() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .12, 1.1); C.lookAt(0, -.02, 0)
      const o = meubleMarmite(); o.position.y = -.0895; g.add(o)
      const fond = voile2(
        toile(256, 256, (x, w, h) => { x.fillStyle = '#2a2420'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.strokeStyle = `rgba(${120 + Math.random() * 60 | 0},${70 + Math.random() * 40 | 0},40,.5)`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const a = Math.random() * 7, r = Math.random() * 100; x.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.lineTo(128 + Math.cos(a + .3) * (r + 18), 128 + Math.sin(a + .3) * (r + 18)); x.stroke() } }),
        toile(256, 256, (x, w, h) => { x.fillStyle = '#40352a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const X = Math.random() * w, Y = Math.random() * h, r = 2 + Math.random() * 13, d = x.createRadialGradient(X, Y, 0, X, Y, r), c = Math.random() < .5 ? '126,100,62' : '26,18,12'; d.addColorStop(0, `rgba(${c},${.10 + Math.random() * .22})`); d.addColorStop(1, `rgba(${c},0)`); x.fillStyle = d; x.fillRect(X - r, Y - r, r * 2, r * 2) } }),
        .33, .33, false, true, .007)
      fond.rotation.x = -Math.PI / 2; fond.position.y = -.079; fond.visible = false; g.add(fond)
      // L'eau de rinçage : une vraie cuve simulée, dont le dépôt se soulève quand on remue.
      const eau = recipient([[0, .02], [.03, .2], [.16, .288], [.3, .285]], { k: .95, ml: 17000, couleur: '#b89a5c', distance: .3, trouble: 1.4, depot: 3.5, couleurDepot: '#8a6438', paroi: false, ambiant: .75 })
      eau.position.y = -.22 + .14 * .95; g.add(eau)
      const cuve = eau.userData.cuve, fibres = new Grains(cuve, 60, { couleur: '#c08a50', r: .0062, chute: .014, geo: new THREE.CapsuleGeometry(.32, 2.4, 3, 6) })
      fibres.material.roughness = .9; fibres.semer(46, { d: .15, y: .02 })
      suivis.push(dt => { if (eau.visible) { cuve.tick(dt); fibres.tick(dt) } })
      return [
        { consigne: 'Il reste de l’eau de rinçage. Remuez-la, en tournant.', vue: [0, .92, .46, 0, -.02, .02], geste: () => remuer(cuve, { dit: () => ui.dire('Le fond se soulève : un trouble gras, et des fibres brunes que le rinçage n’a pas emportées.') }) },
        { consigne: 'L’eau est vidée. Grattez le fond à la spatule.', vue: [0, .82, .3, 0, -.08, .01], geste: () => { eau.visible = false; fond.visible = true; sons.prendre?.(); return frotter(fond, null, { outil: 'spatule', dit: () => ui.dire('Sous le gras, des fibres brunes, courtes et souples. Ce n’est pas du bœuf.') }) } },
      ]
    },

    // La bibliothèque : trouver le livre qui sert de loquet.
    porte_derobee() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .16, 1.16); C.lookAt(0, .01, 0)
      const w = .74, B = [bois(w, .026, .27, 0, -.173, 0, 'x'), bois(w, .03, .012, 0, -.175, .136, 'x', .3), bois(w, .46, .012, 0, .05, -.14, 'y', .2), bois(.026, .46, .27, -w / 2, .05, 0, 'y', .5), bois(.026, .46, .27, w / 2, .05, 0, 'y', .7)]
      for (const q of B) g.add(new THREE.Mesh(q, matiereAcajou()))
      // [dos dans l'atlas, épaisseur, hauteur] ; le Littré est rangé A–C, D–H, Q–Z, I–P : un tome n'est pas à sa place.
      const D = [[14, .040, .235], [28, .046, .250], [16, .056, .285], [17, .056, .285], [19, .056, .285], [18, .056, .285], [2, .048, .262], [5, .042, .272], [20, .040, .240], [0, .052, .255]], livres = []
      let x = -D.reduce((s2, d) => s2 + d[1] + .002, 0) / 2
      for (const [n, e, h] of D) { const l = new THREE.Mesh(livre(e, h, .19, n), matiereLivres()); l.position.set(x + e / 2, -.16, .085); l.userData.n = n; x += e + .002; g.add(l); livres.push(l) }
      const vrai = livres[4], mots = { 18: 'Le tome I à P sort sans peine. C’est son voisin qui n’est pas à sa place.', 2: 'Un traité de bactériologie, très lu. Un livre, un vrai.', 5: 'Un atlas des champignons, corné à la planche des amanites. Un vrai livre.', 0: 'Un traité de toxicologie. Un vrai livre, malheureusement.', 14: 'Un ouvrage sur les assurances sur la vie. Un vrai.' }
      return [
        { consigne: 'Un de ces livres ne sort pas comme les autres. Lisez les dos.', geste: () => toucher(livres.map(l => ({
          o: l, stop: l === vrai,
          fait: () => { if (l === vrai) { l.rotation.x = .42; l.position.z += .03; ui.dire('Q à Z, avant I à P : ce tome-là bascule sans sortir. C’est un loquet. La bibliothèque s’écarte du mur.') } else { l.position.z += .045; ui.dire(mots[l.userData.n] || 'Un livre, un vrai. Relié, poussiéreux, inutile.') } },
        })), { dit: () => {} }) },
      ]
    },

    // L'étuve : ouvrir, lire le thermomètre, sortir un tube et le mirer.
    etuve() {
      const o = etuve({ basse }); o.position.set(-.02, -.76, -.10); S.add(o); const P = o.userData.parties
      C.position.set(.02, .22, 1.30); C.lookAt(0, .02, -.02)
      for (const t of P.tubes) t.visible = false
      const sorti = P.tubes[2], mis = new THREE.Group(); S.add(mis); mis.visible = false; mis.position.set(0, .06, .40)
      return [
        { consigne: 'Ouvrez la porte de l’étuve.', geste: () => {
            const poignee = new THREE.Mesh(new THREE.PlaneGeometry(.55, .5), new THREE.MeshBasicMaterial({ visible: false }))
            poignee.position.set(.18, .18, .30); S.add(poignee)
            return tirer(P.porte, { axe: 'ry', de: 0, a: -1.75, poignee, dit: () => { for (const t of P.tubes) t.visible = true; ui.dire('Une chaleur douce, et une odeur de bouillon de viande. Six tubes sur leur portoir.') } })
          } },
        { consigne: 'Lisez le thermomètre.', vue: [.16, .36, .46, .16, .30, .08], geste: () => tourner(P.thermometre, { rx: 0, ry: 0, mini: 150, debout: true, dit: () => ui.dire('Trente-sept degrés et demi, tenus par une lampe réglée au plus bas. La température du corps humain.') }) },
        { consigne: 'Sortez un tube et mirez-le.', vue: [0, .14, 1.18, 0, .06, .40], geste: () => {
            sorti.visible = false; const t = tubeGelose({ basse }); t.scale.setScalar(2.4); t.position.y = -.18; mis.add(t); mis.visible = true
            return tourner(mis, { rx: 0, ry: 0, but: .9, marge: .3, mini: 140, dit: () => ui.dire('Sur la gélose inclinée, un trait laiteux, semé à l’anse de platine. Quelqu’un cultive ici.') })
          } },
      ]
    },

    /**
     * L'épreuve de laboratoire : trois cultures, le lactose au tournesol, puis le sérum de Widal.
     * Fidèle à ce qu'on savait faire en 1918 : le bacille d'Eberth ne fait pas virer le lactose,
     * et il s'agglutine en flocons au contact du sérum d'un typhique.
     * RÉGLAGES : VIRAGE secondes pour que le milieu tourne ; FLOCS nombre de flocons d'agglutination.
     */
    reactifs() {
      const VIRAGE = 1.5, FLOCS = 90
      const g = new THREE.Group(); S.add(g); const haut = C.aspect < 1; haut ? C.position.set(0, .50, .56) : C.position.set(0, .36, .40); C.lookAt(0, -.02, .01)
      const table = dessusTable(1.5, .9, { y: -0.034, ep: 0.02 }); g.add(table)

      // [identifiant, colonies, note sous le couvercle, lactose fermenté ?]
      const D = [
        { id: 'bouche', n: 24, t: 'Colonies jaunes et grasses, en traînées épaisses. Le semis est ancien.', vire: true, dit: 'Celle-ci a été semée d’un prélèvement de bouche : il s’y trouve de tout.' },
        { id: 'eau', n: 16, t: 'Colonies rondes, bien séparées, d’un blanc sale.', vire: true, dit: 'Celle-ci vient de l’eau de la ville. Un témoin, sans doute.' },
        { id: 'bouillon', n: 9, t: 'Colonies minuscules, transparentes, presque invisibles sur le milieu.', vire: false, dit: 'Celle-ci sort du bouillon de l’étuve. Les colonies s’y voient à peine.' },
      ]
      D.forEach((d, i) => {
        d.o = petri({ couleur: '#4c5684', colonies: d.n, graine: i + 3, teinte: i === 2 ? '#8d96bd' : '#d8cfae' })
        d.o.position.set((i - 1) * .105, -.030, i === 1 ? -.012 : .010); d.o.rotation.y = i * .9; g.add(d.o)
        d.couvercle = d.o.userData.parties.couvercle; d.gelose = d.o.userData.parties.gelose
        d.image = vignette(d.o)
      })
      // les quatre flacons, sur leur portoir
      const po = portoirFlacons(4); po.position.set(.02, -.034, -.14); g.add(po)
      const R = [
        { id: 'lactose', nom: 'Lactose et tournesol', sous: 'et tournesol', c: '#2f4a8a' },
        { id: 'widal', nom: 'Sérum de Widal', sous: 'de Widal', c: '#7a2c18' },
        { id: 'fuchsine', nom: 'Fuchsine phéniquée', sous: 'phéniquée', c: '#8a1c3a' },
        { id: 'alcool', nom: 'Alcool à 90°', sous: 'à 90°', c: '#4a4a3a' },
      ]
      R.forEach((r, i) => {
        r.o = flacon({ couleur: r.c, image: etiquette(r.nom.split(' ')[0], r.sous) })
        r.o.position.set(.02 - .078 + i * .052, -.024, -.14); r.o.rotation.y = i * .35; g.add(r.o)
        r.image = vignette(r.o, 108, 160)
      })

      // le virage du milieu : deux boîtes rougissent, la troisième ne bouge pas
      let vire = 0
      const tourner2 = dt => {
        if (vire <= 0 || vire >= 1) return
        vire = Math.min(1, vire + dt / VIRAGE)
        for (const d of D) if (d.vire) d.gelose.material.color.lerpColors(new THREE.Color('#4c5684'), new THREE.Color('#8e2f3a'), vire)
      }
      return [
        { consigne: 'Trois cultures sous verre. Soulevez les couvercles.', geste: () => toucher(D.map((d, i) => ({
          o: d.couvercle, stop: i === 2,
          fait: () => { // le couvercle se pose devant la boîte, sur la table
            d.o.updateWorldMatrix(true, false); d.couvercle.position.copy(d.o.worldToLocal(new THREE.Vector3((i - 1) * .112, -.033, .104))); ui.dire(`${d.t} ${d.dit}`) },
        })), { dit: () => {} }) },

        { consigne: 'Un seul de ces flacons dit si le germe fait tourner le lactose. Versez-le.', decale: true,
          geste: () => choisir(R.map(r => ({ id: r.id, nom: r.nom, image: r.image })), 'lactose', {
            faux: { widal: 'Le sérum vient après : il ne sert qu’à nommer le germe, pas à trier les cultures.', fuchsine: 'La fuchsine colore un frottis sous le microscope. Elle ne dira rien du sucre.', alcool: 'L’alcool tuerait tout. Il ne resterait rien à examiner.' },
            dit: () => { vire = .001; sons.prendre(); ui.dire('Le milieu tourne au rouge dans deux boîtes sur trois : ces germes-là fermentent le lactose. La troisième reste bleue.') },
          }) },

        { consigne: 'Une seule n’a pas tourné. Versez-y le sérum d’un typhique, et remuez.',
          // les trois boîtes restent à l'image : on compare toujours la bleue aux deux rouges
          vue: haut ? [0, .50, .56, 0, -.02, .01] : [.02, .27, .24, .02, -.03, .012],
          geste: () => {
            const d = D.find(x => !x.vire), n = 8, centres = []
            // le sérum : un film ambré sur la gélose
            const film = new THREE.Mesh(new THREE.CylinderGeometry(.0412, .0412, .0012, 44), new THREE.MeshPhysicalMaterial({ color: '#caa35a', transparent: true, opacity: .0, roughness: .05, depthWrite: false }))
            film.position.copy(d.o.position); film.position.y += .0082; film.renderOrder = 2; g.add(film)
            // les germes en suspension, d'abord dispersés, puis pris en flocons autour de quelques centres
            for (let i = 0; i < n; i++) { const a = i * 2.4, r = .008 + .026 * Math.sqrt((i + .5) / n); centres.push([Math.cos(a) * r, Math.sin(a) * r]) }
            const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#f6f0dc', roughness: .9 }), FLOCS), M = new THREE.Matrix4()
            im.position.copy(film.position); im.position.y += .0008; im.renderOrder = 3; g.add(im)
            const G = Array.from({ length: FLOCS }, (_, i) => { const a = Math.random() * 6.28, r = .038 * Math.sqrt(Math.random()), c = centres[i % n], b = Math.random() * 6.28, q = .0055 * Math.sqrt(Math.random()); return { x: Math.cos(a) * r, z: Math.sin(a) * r, X: c[0] + Math.cos(b) * q, Z: c[1] + Math.sin(b) * q, s: .7 + Math.random() * .7 } })
            let k = 0, vu = 0, tour = 0
            const agite = { f: {}, reveiller() {} }
            const r = remuer(agite, { course: 700, dit: () => ui.dire('Les germes se prennent en flocons blancs : le sérum du typhique les agglutine. C’est bien le bacille d’Eberth.') })
            return { ...r, glisser(dx, dy) { k = Math.min(1, k + Math.hypot(dx, dy) / 700); r.glisser(dx, dy) },
              maj(dt) {
                r.maj(dt); vu += (k - vu) * (1 - Math.exp(-3 * dt)); tour += (agite.f.agit || 0) * dt * .12
                film.material.opacity = Math.min(.42, vu * 2); d.o.userData.parties.colonies.scale.setScalar(Math.max(.001, 1 - vu * 1.6))
                const C1 = Math.cos(tour), S1 = Math.sin(tour)
                G.forEach((q, i) => { const e = vu * vu, x = q.x + (q.X - q.x) * e, z = q.z + (q.Z - q.z) * e, t = Math.min(1, vu * 4) * q.s * (.00045 + .0012 * e); M.makeScale(t, t * .7, t).setPosition(x * C1 - z * S1, 0, x * S1 + z * C1); im.setMatrixAt(i, M) })
                im.instanceMatrix.needsUpdate = true
              } }
          } },
      ].map(e => ({ ...e, geste: (f => () => { const c = f(); return { ...c, maj(dt) { tourner2(dt); c.maj?.(dt) } } })(e.geste) }))
    },

    champignons() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .05, .38); C.lookAt(0, 0, 0)
      const caler = (o, k) => { const p0 = new THREE.Group(), b = new THREE.Box3().setFromObject(o), m = b.getCenter(new THREE.Vector3()); o.position.sub(m); p0.add(o); p0.rotation.x = .22; g.add(p0); p0.userData.k = k; return p0 }
      const L = [
        { id: 'couche', o: caler(scan('couche', .085)), dessous: 'Lames d’un rose franc, qui brunissent en vieillissant. Aucune amanite n’a les lames roses.', pied: 'Un anneau mince, un pied court qui s’arrête net : ni bulbe, ni sac.', faux: 'Lames roses, pas de volve : c’est le champignon de couche, celui des marchés.' },
        { id: 'phalloide', o: caler(scan('phalloide', .125)), dessous: 'Lames blanches et serrées, libres, encore à demi cachées par le chapeau.', pied: 'Chapeau olivâtre, pied blanc, et à la base un sac déchiré : la volve.' },
        { id: 'rougissante', o: caler(scan('rougissante', .115)), dessous: 'Lames blanches, tachées de vineux là où on les a touchées.', pied: 'Un anneau strié, un bulbe rougeâtre. Mais pas de sac autour du pied.', faux: 'Lames blanches et anneau, oui, mais sans volve, et la chair rougit : une amanite rougissante. Mauvaise crue, on la mange bien cuite. Ce n’est pas elle qui tue.' },
        { id: 'mouches', o: caler(scan('mouches', .13)), dessous: 'Lames blanches et libres, sous un chapeau que la pluie a lavé de ses flocons.', pied: 'Un anneau tombant, et à la base un bourrelet en anneaux. Le chapeau, rouge orangé, ne trompe personne.' },
      ]
      for (const s2 of L) { s2.vu = new Set(); s2.image = vignette(s2.o) }
      return [
        { consigne: 'Quatre espèces mêlées dans le panier. Tournez chacune : le côté, puis le dessous.', geste: () => observer(L, { dit: () => ui.dire('Vous avez tout vu. Reste à trancher.') }) },
        { consigne: 'Deux de ces quatre mettent à table un poison. Une seule des deux tue. Désignez les deux.', geste: () => {
          const trouve = new Set(); ui.choix(L.map((s2, k) => ({ id: s2.id, nom: 'I II III IV'.split(' ')[k], image: s2.image })), (id, el) => {
            const s2 = L.find(x => x.id === id); L.forEach(x => { x.o.visible = x === s2 }); if (trouve.has(id)) return
            if (s2.faux) { el.classList.add('faux'); sons.erreur(); ui.dire(s2.faux); return }
            trouve.add(id); el.classList.add('bon'); sons.declic(); ui.dire(trouve.size === 1 ? 'Lames blanches et libres, anneau, volve : les trois signes de l’amanite. Et l’autre ?' : 'Les deux sont des amanites vénéneuses. Une seule, pourtant, tue sans prévenir.')
            if (trouve.size === 2) { const s0 = suite; setTimeout(() => { if (suite === s0) { ui.choix([]); suivant() } }, 1500) }
          })
          return observerLibre(() => L.find(x => x.o.visible)?.o)
        } },
        { consigne: 'La plus nombreuse a le chapeau olive. Nommez-la.', geste: () => { L.forEach(x => { x.o.visible = x.id === 'phalloide' }); return choisir([
          { id: 'vireuse', nom: 'Amanite vireuse', image: planche('vireuse') }, { id: 'rosee', nom: 'Rosé des prés', image: planche('rosee') },
          { id: 'phalloide', nom: 'Amanite phalloïde', image: planche('phalloide') }, { id: 'rougissante', nom: 'Amanite rougissante', image: planche('rougissante') },
        ], 'phalloide', { faux: { vireuse: 'La vireuse tue tout autant, mais elle est blanche de la tête au pied.', rosee: 'Le rosé des prés a les lames roses puis brunes, et pas de volve.', rougissante: 'La rougissante a le chapeau brun vineux, et pas de volve.' },
          dit: () => ui.dire('Amanite phalloïde. Une seule suffit pour un homme.') }) } },
      ]
    },


    /* ---- affaire II : Violette Nozière ---- */

    // Les deux verres : les incliner vers la lumière, puis racler le fond de l'un d'eux.
    verres() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .26, .74); C.lookAt(0, 0, 0)
      const nappe = new THREE.Mesh(pageGondolee(.9, .6, { pli: 'quatre', leve: .012, graine: 4 }), new THREE.MeshStandardMaterial({ map: texture(toile(256, 192, (x, w, h) => {
        x.fillStyle = '#8d8266'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(96,24,22,.62)'; x.lineWidth = 7
        for (let i = 0; i <= 256; i += 42) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke() }
      })), roughness: .4 }))
      nappe.rotation.x = -Math.PI / 2; nappe.position.y = -.028; g.add(nappe)
      // Un carré de drap noir, comme au laboratoire : sur la nappe claire, une poudre blanche ne se voyait pas.
      const drap = new THREE.Mesh(new THREE.BoxGeometry(.40, .003, .25), new THREE.MeshStandardMaterial({ color: '#15151a', roughness: 1 })); drap.position.set(0, .0025, .01); g.add(drap)
      const verres = []
      for (const x of [-.085, .085]) {
        const v = recipient('verre', { ml: 24, couleur: '#efe9d8', distance: .05, trouble: 5.5, depot: 60, couleurDepot: '#fffaf0', ambiant: .6, k: 1.5 })
        v.position.set(x, .0072, 0); v.add(poudreAuFond({ graine: x < 0 ? 7 : 31 })); g.add(v); verres.push(v); suivis.push(dt => { if (v.visible) v.userData.cuve.tick(dt) })
      }
      // Le même verre, vidé : il reste, collée au fond, la poudre qui n'a pas fondu.
      const vide = recipient('verre', { ml: 0, couleur: '#efe9d8', distance: .05, k: 1.5 }); vide.visible = false; vide.position.set(0, .0072, 0); g.add(vide)
      const dessous = toile(256, 256, (x, w, h) => {
        x.fillStyle = '#1d1f22'; x.fillRect(0, 0, w, h)
        for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(235,230,215,${.05 + Math.random() * .25})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, .6 + Math.random() * 1.8, 0, 7); x.fill() }
      }), poudre = toile(256, 256, (x, w, h) => {
        x.fillStyle = '#e9e3d1'; x.fillRect(0, 0, w, h)
        for (let i = 0; i < 1500; i++) { const k = 205 + Math.random() * 50 | 0; x.fillStyle = `rgba(${k},${k - 4},${k - 18},${.25 + Math.random() * .5})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 0, 7); x.fill() }
        for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(150,138,110,.22)'; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 3 + Math.random() * 9, 0, 7); x.fill() }
      })
      const fond = voile2(dessous, poudre, .070, .070, false, true, .0032)
      fond.rotation.x = -Math.PI / 2; fond.position.set(0, .0086, 0); fond.visible = false; g.add(fond)
      return [
        { consigne: 'Inclinez les verres vers la lumière.',
          geste: () => tourner(g, { rx: 0, ry: 0, but: .8, marge: .3, dit: () => ui.dire('Au fond de chacun, une poudre blanche mal dissoute. Un troisième verre, propre, est resté dans l’égouttoir de la cuisine.') }) },
        { consigne: 'Ce verre-ci est vidé, vu d’en haut. Raclez la poudre collée au fond avec la spatule.', vue: [0, .37, .115, 0, .03, .006],
          geste: () => {
            g.rotation.set(0, 0, 0); verres[0].visible = false; verres[1].position.set(.135, .0072, -.06); vide.visible = true; fond.visible = true
            return frotter(fond, null, { seuil: .5, outil: 'spatule', dit: () => ui.dire('Une poudre fine, amère, qui ne sent rien. Il y en a dans les deux verres, et pas dans le troisième.') })
          } },
      ]
    },

    // La cuisinière, la même que dans la cuisine : une manette n'est pas comme les autres ; et la boîte d'allumettes.
    robinet() {
      const g = new THREE.Group(); S.add(g); const o = meubleCuisiniere({}); o.position.set(0, -.93, .08); g.add(o); o.traverse(m => { if (m.isMesh && m.material.color?.getHexString() === 'cfcabb') { m.material = m.material.clone(); m.material.color.set('#a49e8e') } })   // sous la lampe d'examen, l'émail clair brûlait l'image
      C.position.set(-.05, .30, .74); C.lookAt(-.02, -.05, .02); cle.intensity = 1.35
      const m = o.userData.parties.manette
      // la boîte : un étui, et son tiroir plein
      const etui = new THREE.Group(), etq = new THREE.MeshStandardMaterial({ map: texture(toile(256, 160, (x, w, h) => { papier(x, w, h, '#b8702e'); x.strokeStyle = '#3a1a10'; x.lineWidth = 7; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#2a140c'; x.textAlign = 'center'; x.font = '34px "IM Fell English SC", serif'; x.fillText('Allumettes', w / 2, 78); x.font = '20px "Courier Prime", monospace'; x.fillText('RÉGIE FRANÇAISE', w / 2, 116) })), roughness: .9 }), brun = new THREE.MeshStandardMaterial({ color: '#6a3a1c', roughness: .95 })
      etui.add(new THREE.Mesh(new THREE.BoxGeometry(.062, .018, .040), [brun, brun, etq, brun, brun, brun]))
      const bac = new THREE.Group(), clair = new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: .95 }), rouge = new THREE.MeshStandardMaterial({ color: '#8a2418', roughness: .7 })
      for (const [w, h, d, x, y, z] of [[.060, .001, .037, 0, -.0065, 0], [.060, .012, .001, 0, 0, .018], [.060, .012, .001, 0, 0, -.018], [.001, .012, .037, .0295, 0, 0], [.001, .012, .037, -.0295, 0, 0]]) bac.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(x, y, z), clair))
      for (let k = 0; k < 24; k++) { const z = -.0155 + (k % 12) * .0028, y = -.004 + (k / 12 | 0) * .0032; bac.add(new THREE.Mesh(new THREE.BoxGeometry(.048, .0018, .0018).translate(-.002, y, z), clair), new THREE.Mesh(new THREE.SphereGeometry(.0017, 8, 6).translate(.023, y, z), rouge)) }
      bac.scale.set(.96, .94, .96); etui.add(bac); etui.position.set(0, -.066, .19); etui.rotation.y = -.25; g.add(etui)
      return [
        { consigne: 'Quatre robinets : trois sont fermés. Remettez le quatrième comme les autres.',
          geste: () => tirer(m, { axe: 'rz', de: Math.PI / 2, a: 0, dit: () => ui.dire('Celui-là était grand ouvert, et vous venez de le refermer. Le gaz coulait du robinet, pas d’une fuite.') }) },
        { consigne: 'Ouvrez la boîte d’allumettes.', vue: [0, .13, .50, 0, -.06, .18], geste: () => toucher([{ o: etui, stop: true, fait: () => { bac.position.x = .040; ui.dire('Pleine, et pas une seule frottée. Personne n’a cherché à allumer quoi que ce soit dans cette cuisine.') } }], { dit: () => {} }) },
      ]
    },

    // Le poêle : fouiller les cendres, dégager ce qui n'a pas brûlé.
    cendres() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .5, .52); C.lookAt(0, 0, 0)
      // le foyer ouvert du poêle : trois parois de fonte autour du lit de cendres
      const bac = new THREE.Mesh(new THREE.BoxGeometry(.34, .05, .26), fonteNoire()); bac.position.y = -.035; g.add(bac)
      for (const [w, h, d, x, y, z] of [[.02, .13, .26, -.17, .04, 0], [.02, .13, .26, .17, .04, 0], [.36, .13, .02, 0, .04, -.14]])
        g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fonteNoire()).translateX(x).translateY(y).translateZ(z))
      const lit = voile2(
        toile(256, 192, (x, w, h) => {
          papier(x, w, h, '#e4dcc4'); x.fillStyle = '#2a2018'
          x.font = '20px "IM Fell English", serif'; x.fillText('PHARMACIE DU PROGRÈS', 18, 40)
          x.font = '17px "Courier Prime", monospace'; x.fillText('…nal', 150, 120); x.fillText('Dr Déron', 24, 160)
        }),
        toile(256, 192, (x, w, h) => {
          x.fillStyle = '#1e1c1a'; x.fillRect(0, 0, w, h)
          for (let i = 0; i < 900; i++) { const k = 20 + Math.random() * 90 | 0; x.fillStyle = `rgba(${k},${k},${k},.5)`; x.fillRect(Math.random() * w, Math.random() * h, 3, 2) }
        }),
        .30, .24, false, false, .016)
      lit.rotation.x = -Math.PI / 2; lit.position.y = -.008; g.add(lit)
      return [
        { consigne: 'Écartez les cendres, doucement.', geste: () => frotter(lit, null, { seuil: .58, outil: 'spatule', dit: () => ui.dire('Sous la cendre, un papier à peine atteint : un en-tête de pharmacie, un nom de médecin, et la fin d’un mot, « …nal ».') }) },
      ]
    },

    /**
     * La coiffeuse : le seul meuble fermé à clé. La clé est sous le marbre ; dedans, les tubes vides
     * et la feuille d'ordonnance restée vierge — celle sur laquelle on s'est exercé.
     */
    coiffeuse() {
      const o = meubleCoiffeuse({}); o.position.set(0, -.72, -.06); S.add(o); const P = o.userData.parties
      C.position.set(.02, .40, 1.66); C.lookAt(0, .15, 0)   // assez loin pour voir la glace entière : c'est l'un des trois endroits à fouiller
      // la clé, plaquée sous le dessus de marbre
      const cle = new THREE.Group(); cle.position.set(-.29, 0, .212)
      cle.add(new THREE.Mesh(new THREE.CylinderGeometry(.0035, .0035, .042, 8), laiton()))
      cle.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.009, .0028, 6, 14), laiton()), 0, .026, 0, Math.PI / 2))
      cle.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.004, .010, .009), laiton()), 0, -.016, .006))
      cle.rotation.z = Math.PI; o.userData.parties.tiroir.parent.add(cle); cle.position.y = .702
      // le contenu du tiroir : quatre tubes et une feuille à en-tête
      const dedans = new THREE.Group(); P.tiroir.add(dedans); dedans.visible = false
      // la caisse du tiroir : un fond et trois côtés, pour que les choses reposent sur quelque chose
      for (const q of [bois(.66, .008, .30, 0, -.050, -.17, 'x'), bois(.010, .080, .30, -.325, -.014, -.17, 'z'), bois(.010, .080, .30, .325, -.014, -.17, 'z'), bois(.66, .080, .010, 0, -.014, -.315, 'x')]) P.tiroir.add(new THREE.Mesh(q, matiereAcajou()))
      const tubes = []
      for (let i = 0; i < 4; i++) {
        const t = new THREE.Group(), vide = i < 3
        t.add(tour([[0, 0], [.0105, 0], [.0115, .004], [.0115, .062], [.0125, .066], [.0125, .070], [0, .070]], matiereVerre(), 18))
        if (!vide) t.add(new THREE.Mesh(new THREE.CylinderGeometry(.0098, .0098, .028, 16), new THREE.MeshStandardMaterial({ color: '#f2efe4', roughness: .9 })).translateY(.016))
        const b = new THREE.Mesh(new THREE.CylinderGeometry(.0128, .0128, .012, 16), new THREE.MeshStandardMaterial({ color: '#8a2f22', roughness: .6 })); b.position.y = .070; t.add(b)
        const et = new THREE.Mesh(new THREE.CylinderGeometry(.0118, .0118, .030, 16, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ map: texture(etiquette('Soménal', vide ? 'vide' : 'entamé')), roughness: .9, side: THREE.DoubleSide }))
        et.position.y = .032; t.add(et)
        t.rotation.z = Math.PI / 2; t.position.set(-.18 + i * .115, -.034, -.15 - (i % 2) * .05); t.rotation.set(1.1, [.25, -.35, .15, -.2][i], Math.PI / 2, 'YZX')
        dedans.add(t); tubes.push(t)
      }
      const vierge = pageTenue(ecriture('entete', 0), .17, .23)
      vierge.rotation.x = -Math.PI / 2; vierge.position.set(.07, -.045, -.17); vierge.rotation.z = Math.PI / 2 + .1; dedans.add(vierge)
      return [
        { consigne: 'Le tiroir est fermé à clé. Cherchez la clé : on ne la porte pas sur soi chez soi.',
          geste: () => toucher([
            { o: P.glace, fait: () => ui.dire('Rien derrière la glace.') },
            { o: P.serrure, fait: () => ui.dire('Fermé. La serrure est neuve, et le bois n’est pas forcé.') },
            { o: cle, stop: true, fait: () => { cle.visible = false; ui.dire('Sous le marbre, plaquée contre le bois : une petite clé de meuble.') } },
          ], { dit: () => {} }) },
        { consigne: 'Ouvrez le tiroir.', vue: [0, .34, .92, 0, -.13, .24],
          geste: () => tirer(P.tiroir, { axe: 'z', de: .20, a: .46, dit: () => { dedans.visible = true; ui.dire('Quatre tubes de pharmacie, dont trois entièrement vides. Et dessous, une feuille.') } }) },
        { consigne: 'Lisez les étiquettes, puis prenez la feuille qui est dessous.', vue: [0, .30, .56, 0, -.16, .27],
          geste: () => toucher([
            ...tubes.map((t, i) => ({ o: t, fait: () => ui.dire(i < 3 ? 'Soménal. Vide, jusqu’au dernier grain.' : 'Soménal. Celui-ci est à peine entamé.') })),
            { o: vierge, stop: true, fait: () => {} },
          ], { dit: () => {} }) },
        { consigne: 'La feuille est dans votre main. Redressez-la face à vous.', vue: [0, .13, 1.02, 0, .10, .40],
          // La feuille quitte le tiroir et se présente devant le meuble, couchée : on la relève pour la lire.
          geste: () => { S.add(vierge); vierge.position.set(0, .10, .42); vierge.scale.setScalar(1.35)
            return tourner(vierge, { rx: -1.15, ry: .25, but: 0, marge: .32, papier: true, dit: () => ui.dire('Une feuille à en-tête du docteur Déron, vierge. Dans le papier, en creux, la même signature trois fois : on s’est exercé sur la feuille du dessus.') }) } },
      ]
    },

    /** Le buffet : ouvrir le livret, lire la colonne des retraits, puis regarder la poussière qu'il recouvrait. */
    livret() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .40, .50); C.lookAt(0, -.03, .01)
      const plateau = dessusTable(1.0, .5, { y: -0.044, ep: 0.024 }); g.add(plateau)
      const L = .17, H = .245, R = reliureLivret(L, H), liv = new THREE.Group(); liv.position.set(.02, -.038, .01); g.add(liv)
      const page = new THREE.Mesh(pageGondolee(L, H, { pli: 'aucun', leve: .0022 }), matierePapier(ecriture('livret', 0), { pli: 'aucun' })); page.rotation.x = -Math.PI / 2; page.position.y = .0045
      const dos = R.corps; liv.add(page, dos)
      // la couverture, articulée sur le bord gauche
      const couv = new THREE.Group(); couv.position.set(-L / 2 - .004, .0062, 0); liv.add(couv)
      const plat = R.plat; plat.position.x = L / 2 + .004; couv.add(plat)
      const titre = new THREE.Mesh(new THREE.PlaneGeometry(.12, .075), new THREE.MeshStandardMaterial({ map: texture(toile(480, 300, (x, w, h) => { papier(x, w, h, '#e2d6b4'); x.fillStyle = '#2a2018'; x.textAlign = 'center'; x.font = '44px "IM Fell English SC", serif'; x.fillText('Caisse d’Épargne', w / 2, 100); x.font = '30px "Courier Prime", monospace'; x.fillText('LIVRET', w / 2, 160); x.fillText('NOZIÈRE, Baptiste', w / 2, 225) })), roughness: 1 }))
      titre.rotation.x = -Math.PI / 2; titre.position.set(L / 2, .0021, -.045); couv.add(titre)
      // le bois sous le livret : gris de poussière, comme tout le reste du plateau
      const voile = voile2(toile(2, 2, () => {}), toile(640, 400, (x, w, h) => {
        x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(170,160,140,.50)'; x.fillRect(0, 0, w, h)
        for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(${195 + Math.random() * 45 | 0},${190 + Math.random() * 40 | 0},175,${Math.random() * .5})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.4, 1 + Math.random() * 1.6) }
      }), .56, .36, 'doux')
      voile.rotation.x = -Math.PI / 2; voile.position.set(.02, -.0432, .01); g.add(voile); creerUsure(voile)
      return [
        { consigne: 'Le livret du ménage est sorti du buffet. Ouvrez-le.',
          geste: () => tirer(couv, { axe: 'rz', de: 0, a: 3.0, dit: () => ui.dire('Caisse d’épargne de Paris, au nom de Baptiste Nozière.') }) },
        { consigne: 'Approchez-le de vos yeux et lisez la colonne des retraits.', vue: [0, .15, .68, 0, .12, .20],
          geste: () => { S.add(liv); couv.visible = false; liv.position.set(0, .13, .24)
            return tourner(liv, { rx: .35, ry: 0, but: Math.PI / 2 - .12, marge: .36, signe: true, papier: true, dit: () => ui.dire('Cinq retraits depuis mai, de plus en plus gros. Le dernier est du 21 août, et l’écriture n’est pas celle du père.') }) } },
        { consigne: 'Reposez-le à côté. À la place qu’il occupait, passez le chiffon.', vue: [.02, .42, .40, .02, -.04, .01],
          geste: () => { g.add(liv); couv.visible = true; couv.rotation.z = 0; liv.rotation.set(0, .25, 0); liv.position.set(-.33, -.038, .02)
            return frotter(voile, null, { seuil: .42, outil: 'chiffon', dit: () => ui.dire('La poussière était intacte sous le livret. S’il vivait là, le bois serait propre : on vient de le sortir du buffet.') }) } },
      ]
    },

    /* ---- affaire III : Marie Lafarge ---- */

    // L'assiette aux rats : regarder, verser le vinaigre, puis l'épreuve de la braise.
    pate() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .30, .42); C.lookAt(0, .01, 0); const V = [0, .27, .40, .02, .02, 0]
      g.add(dessusTable(.9, .6, { y: -0.0005, ep: 0.02 })); const a = assiettePate(); g.add(a)
      const ec = mousse(g, { y: .014, R: .046, h: .020, n: 300, r: .0026 }), br = coupelleBraises(); br.position.set(.17, 0, .03); br.visible = false; g.add(br); const fu = fumee(g, .17, .03, .03, { teinte: '#b9a68a', n: 9, h: .10 })
      const F = [['vinaigre', 'Vinaigre', 'fort', '#d8b070'], ['eau', 'Eau', 'claire', '#dfe8ea'], ['iode', 'Teinture', 'd’iode', '#6a3214'], ['alcool', 'Esprit', 'de vin', '#e6e2cc']].map(([id, t, s2, c]) => { const o = flacon40({ image: etiquette(t, s2), couleur: c }); o.visible = false; g.add(o); return { id, nom: `${t} ${s2}`, image: vignette(o, 108, 160), o } })
      const vin = F[0].o; vin.position.set(-.16, 0, -.05)
      return [
        { consigne: 'Tournez l’assiette. Les rats y ont-ils goûté ?', geste: () => tourner(a, { rx: 0, ry: 0, debout: true, mini: 260, dit: () => ui.dire('Pas une trace de dents, pas une crotte autour. Elle est là depuis janvier, et les rats passent à côté.') }) },
        { consigne: 'On soupçonne du bicarbonate. Quel flacon le ferait parler ?', decale: true, vue: V, geste: () => choisir(F, 'vinaigre', { pause: 3400,
          faux: { eau: 'L’eau le dissoudrait sans rien dire.', iode: 'L’iode bleuit la farine. Vous sauriez qu’il y a de la farine, rien de plus.', alcool: 'L’esprit de vin ne lui fait rien.' },
          dit: () => { vin.visible = true; ec.force = 1; sons.prendre(); ui.dire('La pâte mousse et siffle : c’est du bicarbonate de soude. L’arsenic, lui, ne mousse pas.') } }) },
        { consigne: 'L’arsenic jeté sur la braise sent l’ail. Portez-y un morceau de pâte.', vue: [.05, .27, .42, .06, .02, .01], geste: () => { br.visible = true; return toucher([{ o: br, stop: true, fait: () => { fu.force = 1; ui.dire('Une odeur de pain brûlé, et rien d’autre. Pas d’ail : il n’y a pas d’arsenic dans la mort-aux-rats.') } }], { dit: () => {} }) } },
      ]
    },

    // Le bol : remuer, laisser retomber et vider, puis écarter l'explication du plafond.
    lait() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .25, .17); C.lookAt(0, .03, 0); const t = meubleChevet({ L: .6, P: .46 }); t.position.y = -t.userData.dessus; g.add(t)
      const b = bolLait({ ml: 95, ambiant: .85 }); g.add(b); const cuve = b.userData.cuve, gr = new Grains(cuve, 90, { couleur: '#ffffff', r: .0017, chute: .030 }); gr.material.roughness = 1; gr.semer(80, { d: .036, y: .012 })
      // les flocons d'Anna Brun : ils nagent encore à la surface, et tournent avec le courant
      const fk = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#fffefa', roughness: 1 }), 34), FK = Array.from({ length: 34 }, (_, i) => ({ a: i * 2.4, d: .006 + .036 * Math.sqrt(i / 34), k: .0009 + (i * .618 % 1) * .0016 })), Mf = new THREE.Matrix4(); fk.renderOrder = 6; cuve.add(fk); let tf = 0
      suivis.push(dt => { tf += dt * Math.min(5, .05 + (cuve.f.agit || 0) * .25); FK.forEach((q, i) => { const a = q.a + tf * (1.5 - q.d * 18); Mf.makeScale(q.k, q.k * .35, q.k * .8).setPosition(Math.cos(a) * q.d, cuve.surfaceY + .0002, Math.sin(a) * q.d); fk.setMatrixAt(i, Mf) }); fk.instanceMatrix.needsUpdate = true })
      suivis.push(dt => { if (b.userData.lait.visible) { cuve.tick(dt); gr.tick(dt) } })
      // ce qui reste au fond, le bol vidé : un sable blanc et lourd
      const fond = new THREE.Group(); fond.visible = false; b.add(fond); { const q = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#fbfaf4', roughness: .95 }), 420), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(); for (let i = 0; i < 420; i++) { const a = i * 2.39996, d = .027 * Math.sqrt(i / 420) * (1 + .18 * Math.sin(a * 3)), k = .0006 + (i * .618 % 1) * .0010; M.compose(new THREE.Vector3(Math.cos(a) * d + .004, .0150 + d * d * 5.2 + (1 - d / .034) * .0022 * (i * .37 % 1), Math.sin(a) * d), Q.setFromEuler(E.set(i, i * 2, 0)), new THREE.Vector3(k, k * .8, k)); q.setMatrixAt(i, M) } fond.add(q) }
      const F = [['vinaigre', 'Vinaigre', 'fort', '#d8b070'], ['fleur', 'Fleur', 'd’oranger', '#e8e0c4'], ['eau', 'Eau', 'claire', '#dfe8ea'], ['alcool', 'Esprit', 'de vin', '#e6e2cc']].map(([id, n, s2, c]) => { const o = flacon40({ image: etiquette(n, s2), couleur: c }); o.visible = false; g.add(o); return { id, nom: `${n} ${s2}`, image: vignette(o, 108, 160), o } })
      F[0].o.position.set(-.15, 0, -.06)
      // un éclat de l'enduit du plafond, pour comparer
      const te = soucoupe({ R: .04 }); te.position.set(.13, 0, .02); te.visible = false; g.add(te); const ch = eclatPlatre(); ch.position.y = .0068; te.add(ch); const ec = mousse(te, { y: .008, R: .019, h: .016, n: 120, r: .0024 })
      return [
        { consigne: 'Remuez le lait de poule, en tournant.', geste: () => remuer(cuve, { course: 1100, dit: () => ui.dire('Des grains blancs se soulèvent et retombent aussitôt. Du sucre aurait fondu depuis longtemps.') }) },
        { consigne: 'Laissez reposer, puis videz doucement le bol.', vue: [0, .27, .23, 0, .03, 0], geste: () => { b.position.set(.02, .055, 0); return tirer(b, { axe: 'rz', de: 0, a: 1.0, dit: () => { b.userData.lait.visible = false; ui.dire('Le lait s’en va, la poudre reste : elle est lourde, et elle colle au fond.') } }) } },
        { consigne: 'Le médecin a parlé de la chaux du plafond. Quel flacon la reconnaîtrait ?', vue: [.03, .24, .21, .03, .02, 0], decale: true, geste: () => { b.rotation.z = 0; b.position.set(0, 0, 0); b.userData.lait.visible = false; fond.visible = te.visible = true; return choisir(F, 'vinaigre', { pause: 2600,
          faux: { fleur: 'La fleur d’oranger parfume. Elle ne distingue rien.', eau: 'Ni la chaux ni cette poudre ne s’y dissoudront vite. Vous n’apprendrez rien.', alcool: 'L’esprit de vin ne réagit ni avec l’une ni avec l’autre.' },
          dit: () => { F[0].o.visible = true; ec.force = 1; sons.prendre(); ui.dire('À droite, un éclat du plafond : il mousse. Dans le bol, la poudre ne bouge pas. Ce n’est pas de la chaux.') } }) } },
      ]
    },

    // La boîte : l'ouvrir, trier à la loupe ce qui n'est pas de la gomme, puis la braise.
    malachite() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .16, .30); C.lookAt(0, .02, 0); g.add(new THREE.Mesh(new THREE.BoxGeometry(.9, .01, .6).translate(0, -.0055, 0), new THREE.MeshStandardMaterial({ color: '#1f3a2c', roughness: .7 })))
      const b = boiteMalachite(); b.rotation.y = -.2; g.add(b); const y0 = b.userData.fond, alea = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(77)
      // la gomme : des larmes blondes, translucides
      b.add(gomme(150, y0))
      // l'autre poudre : cinq petits amas mats, qu'il faut repérer
      const T = [[-.028, .012], [.026, -.014], [.004, .017], [-.012, -.016], [.036, .010]].map(([x, z], k) => { const q = new THREE.Group(); q.position.set(x, y0 + .0135, z); const L = []; for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .0007 * Math.sqrt(i) * 1.5, o = new THREE.DodecahedronGeometry(.00075 + (i % 3) * .00022, 0); o.rotateX(i); o.rotateY(i + k); o.translate(Math.cos(a) * d, (i % 4) * .0005, Math.sin(a) * d); L.push(o) } q.add(new THREE.Mesh(fusionner(L), new THREE.MeshStandardMaterial({ color: '#f4f3ee', roughness: 1 }))); b.add(q); return q })
      // le papier où l'on met à part ce qu'on a trié, la braise
      const pa = new THREE.Mesh(pageGondolee(.075, .058, { pli: 'deux', leve: .0016 }), matierePapier(toile(64, 64, (x, w, h) => papier(x, w, h, '#d9cfb4')), { pli: 'deux' })); pa.rotation.set(-Math.PI / 2, 0, .2); pa.position.set(.115, .0006, .045); g.add(pa)
      const br = coupelleBraises(); br.position.set(-.135, 0, .035); br.visible = false; g.add(br); const fu = fumee(g, -.135, .03, .035, { n: 16, h: .15 }); let mis = 0
      return [
        { consigne: 'Ouvrez la boîte de malachite.', geste: () => tirer(b.userData.parties.couvercle, { axe: 'rx', de: 0, a: -1.95, dit: () => ui.dire('De la gomme arabique, en éclats blonds. C’est un remède pour la toux. Regardez mieux.') }) },
        { consigne: 'Tout n’est pas blond là-dedans. Mettez à part les cinq grumeaux blancs.', vue: [0, .125, .062, 0, .015, .002], geste: () => toucher(T.map(o => ({ o, fait: () => { pa.add(o); o.position.set((mis % 3 - 1) * .013, (mis / 3 | 0) * -.012 + .004, .001); mis++; ui.dire(['Un grain mat, crayeux. La gomme, elle, laisse passer la lumière.', 'Un autre. Plus lourd qu’il n’en a l’air.', 'Encore un, collé à une larme de gomme.', 'Mêlé au reste : on ne le voit que si on le cherche.', 'Cinq pincées blanches, sorties d’une boîte à remède.'][Math.min(4, mis - 1)]) } })), { dit: () => {} }) },
        { consigne: 'Jetez-en une pincée sur la braise.', vue: [-.02, .17, .32, -.03, .03, .01], geste: () => { br.visible = true; return toucher([{ o: br, stop: true, fait: () => { fu.force = 1; ui.dire('Une fumée blanche, épaisse, et une odeur d’ail qui prend à la gorge. C’est de l’arsenic.') } }], { dit: () => {} }) } },
      ]
    },

    // Le bureau de Charles : ce que cachait le sous-main.
    testament() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .46, .52); C.lookAt(0, .01, 0)
      g.add(dessusTable(1.4, .8, { y: -0.001, ep: 0.03 })); const en = encrier(); en.position.set(-.34, 0, -.12); g.add(en)
      const sm = new THREE.Group(); sm.position.set(0, .012, -.16); g.add(sm); { const cuir = new THREE.MeshStandardMaterial({ color: '#4a2016', roughness: .5 }), d = new THREE.Mesh(new THREE.BoxGeometry(.48, .009, .34), cuir); d.position.set(0, .004, .17); const bu = new THREE.Mesh(new THREE.PlaneGeometry(.42, .27), new THREE.MeshStandardMaterial({ map: texture(toile(512, 330, (x, w, h) => { papier(x, w, h, '#c9b8a4'); x.save(); x.scale(-1, 1); x.translate(-w, 0); x.fillStyle = 'rgba(58,42,28,.42)'; for (const [T, X, Y, r] of [['tout à ma mère', 60, 90, -.06], ['Ch. Lafarge', 230, 170, .08], ['je révoque', 90, 250, -.03], ['25 000 fr.', 300, 280, .05]]) { x.save(); x.translate(X, Y); x.rotate(r); x.font = '34px "Pinyon Script", cursive'; x.fillText(T, 0, 0); x.restore() } x.restore() })), roughness: 1 })); bu.rotation.x = -Math.PI / 2; bu.position.set(0, .0095, .17); sm.add(d, bu) }
      const te = pageTenue(ecriture('testament', 0), .18, .24, { pli: 'quatre' }); te.rotation.set(-Math.PI / 2, 0, .08); te.position.set(-.05, .0015, 0); g.add(te)
      const bi = [0, 1, 2].map(i => { const m = new THREE.Mesh(pageGondolee(.15, .20, { pli: i === 1 ? 'quatre' : 'lettre' }), matierePapier(ecriture('billet', i), { pli: i === 1 ? 'quatre' : 'lettre' })); m.rotation.set(-Math.PI / 2, 0, (i - 1) * .16 - .1); m.position.set(.09 + i * .006, .002 + i * .008, .01 + i * .006); g.add(m); return m })
      return [
        { consigne: 'Le buvard garde des mots à l’envers. Soulevez le sous-main.', geste: () => tirer(sm, { axe: 'rx', de: 0, a: -1.25, dit: () => ui.dire('Dessous : une feuille pliée, et une liasse de billets.') }) },
        { consigne: 'Prenez la feuille et lisez-la.', vue: [0, .17, .72, 0, .15, .16], geste: () => { S.add(te); te.position.set(0, .15, .20); te.scale.setScalar(1.25); return tourner(te, { rx: -1.15, ry: -.2, but: 0, marge: .32, papier: true, dit: () => ui.dire('Un testament de Charles : tout à sa mère. Il annule celui qu’il avait donné à sa femme, et il précise qu’il ne le dit à personne.') }) } },
        { consigne: 'Étalez les trois billets.', vue: [.02, .52, .40, .02, 0, .03], geste: () => { g.add(te); te.rotation.set(-Math.PI / 2, 0, 0); te.position.set(-.30, .002, .06); te.scale.setScalar(1); sm.rotation.x = 0; sm.position.z = -.42
          const ordre = [2, 1, 0]; return toucher(ordre.map((i, k) => ({ o: bi[i], fait: () => { bi[i].position.set(-.10 + i * .165, .002, .07); bi[i].rotation.z = 0; ui.dire(['Vingt-cinq mille francs. Protesté.', 'Douze mille. Protesté.', 'Cinq mille. Protesté aussi : le riche maître de forges ne payait plus rien.'][k]) } })), { dit: () => {} }) } },
      ]
    },

    /**
     * L'appareil de Marsh, monté comme en 1840 : zinc et acide font de l'hydrogène ; si l'échantillon porte de l'arsenic,
     * le gaz l'emporte et la flamme le dépose sur la porcelaine froide. On commence toujours à blanc.
     * RÉGLAGES : TENUE secondes d'exposition ; NOIR, OMBRE : noirceur laissée par la boisson et par le corps.
     */
    marsh() {
      const TENUE = 1.5, NOIR = 1.1, OMBRE = .062
      const g = new THREE.Group(); S.add(g); const haut = C.aspect < 1; haut ? C.position.set(.02, .24, .78) : C.position.set(.03, .22, .62); C.lookAt(.03, .125, 0); const V = haut ? [.05, .30, .66, .05, .19, 0] : [.06, .30, .52, .06, .195, 0]
      g.add(dessusTable(1.6, .8, { y: -0.001, ep: 0.03 })); const a = appareilMarsh({ basse }); g.add(a); const P = a.userData.parties, jet = a.userData.jet; P.liquide.visible = false
      const bu = mousse(a.userData.flacon, { y: .008, R: .034, h: .036, n: 110, r: .0013, fond: true }), fl = flammeGaz(g, jet)
      const mk = (t, s2, c) => flacon40({ image: etiquette(t, s2), couleur: c }), F = { acide: mk('Acide', 'sulfurique', '#d6dcd2'), lait: mk('Lait', 'de poule', '#e6d49c'), corps: mk('Extrait', 'du corps', '#9a7a4a'), terre: mk('Terre', 'du cercueil', '#6a5438'), blanc: mk('Rien', 'à blanc', '#eef2f0'), soude: mk('Chlorure', 'de soude', '#d2dcc4'), vinaigre: mk('Vinaigre', 'fort', '#d8b070'), eau: mk('Eau', 'claire', '#dfe8ea') }
      const X = { acide: -.17, lait: -.25, corps: -.33, terre: -.41 }; for (const [k, o] of Object.entries(F)) { o.visible = k in X; if (k in X) o.position.set(X[k], 0, -.03); g.add(o) }
      const im = Object.fromEntries(Object.entries(F).map(([k, o]) => [k, vignette(o, 108, 160)]))
      // Quatre soucoupes : à blanc, le lait de poule, l'extrait du corps, et la terre qui entourait le cercueil.
      const so = [0, 1, 2, 3].map(i => { const s = soucoupe({ R: .042 }); s.position.set(.215 + (i % 4) * .002, .001, .10); g.add(s); s.visible = i === 0; return s }), rang = i => { so[i].position.set(-.045 + i * .080, .030, .125); so[i].rotation.set(.75, 0, 0) }
      const montrer = i => { so.forEach((s, k) => { if (k < i) { s.visible = true; rang(k) } }); so[i].visible = true; so[i].position.set(.215, .095, .06) }
      let lave = 0; suivis.push(dt => { if (lave > 0 && lave < 1) { lave = Math.min(1, lave + dt * .55); so[1].userData.laver(lave); so[2].userData.laver(lave) } fl.k.value += ((fl.feu ? 1 : 0) - fl.k.value) * Math.min(1, dt * 4); fl.a.value += ((fl.arsenic || 0) - fl.a.value) * Math.min(1, dt * 3) })
      return [
        { consigne: 'Le zinc est au fond. Penchez l’acide sur l’entonnoir.', geste: () => { F.acide.position.set(-.150, .175, 0); return tirer(F.acide, { axe: 'rz', de: 0, a: -1.75, dit: () => { P.liquide.visible = true; bu.force = 1; ui.dire('Le zinc bouillonne : c’est de l’hydrogène. On attend qu’il ait chassé l’air avant d’allumer, sinon tout éclate.') } }) } },
        { consigne: 'La flamme est allumée. Par quoi commencez-vous ?', vue: V, decale: true, geste: () => { F.acide.rotation.z = 0; F.acide.position.set(X.acide, 0, -.03); fl.feu = true; return choisir([['lait', 'Le lait de poule'], ['corps', 'L’extrait du corps'], ['blanc', 'Rien : zinc et acide seuls']].map(([id, nom]) => ({ id, nom, image: im[id] })), 'blanc', {
          faux: { lait: 'Et si l’arsenic venait du zinc lui-même ? Il faut d’abord interroger l’appareil.', corps: 'C’est la question qui divise le procès. Raison de plus pour vérifier d’abord vos réactifs.' }, dit: () => ui.dire('À blanc, d’abord. Un zinc impur suffirait à faire condamner quelqu’un.') }) } },
        { consigne: 'Prenez la soucoupe et tenez-la dans la flamme.', vue: V, geste: () => { montrer(0); return exposer(so[0], jet, { force: 0, duree: TENUE, dit: () => ui.dire('La porcelaine reste blanche. Les réactifs sont purs : ce qui viendra maintenant viendra de l’échantillon.') }) } },
        { consigne: 'Le lait de poule est dans le flacon. Une soucoupe neuve, dans la flamme.', vue: V, geste: () => { montrer(1); fl.arsenic = 1; P.liquide.material.color.set('#e8d8a4'); return exposer(so[1], jet, { force: NOIR, duree: TENUE, dit: () => ui.dire('La flamme pâlit, et un miroir noir couvre la porcelaine en deux secondes. Il y en a énormément.') }) } },
        { consigne: 'L’extrait du corps, maintenant. Tenez bon.', vue: V, geste: () => { montrer(2); fl.arsenic = .12; P.liquide.material.color.set('#b09468'); return exposer(so[2], jet, { force: OMBRE, duree: TENUE * 1.7, dit: () => ui.dire('Presque rien. Une ombre brune, que deux experts sur trois ont pu ne pas voir.') }) } },
        { consigne: 'La défense dira que l’arsenic vient du cimetière. La terre du cercueil, dans la flamme.', vue: V, geste: () => { montrer(3); fl.arsenic = 0; P.liquide.material.color.set('#dfe6e2'); return exposer(so[3], jet, { force: 0, duree: TENUE, dit: () => ui.dire('Blanche, celle-là aussi. La terre qui entourait le cercueil ne porte rien : l’ombre du corps ne vient pas d’elle.') }) } },
        { consigne: 'L’antimoine tache aussi la porcelaine. Quel flacon le distingue de l’arsenic ?', vue: haut ? [.075, .40, .96, .075, .04, .10] : [.075, .32, .64, .075, .04, .09], decale: true, geste: () => { rang(2); rang(3); fl.feu = false; return choisir(['vinaigre', 'soude', 'eau'].map(id => ({ id, nom: { vinaigre: 'Vinaigre', soude: 'Chlorure de soude', eau: 'Eau claire' }[id], image: im[id] })), 'soude', { pause: 2400,
          faux: { vinaigre: 'Le vinaigre ne touche ni l’un ni l’autre.', eau: 'L’eau ne ferait que rincer.' }, dit: () => { lave = .001; ui.dire('Où tombe la goutte, la tache s’efface. L’antimoine serait resté : c’est de l’arsenic, beaucoup dans le bol, une ombre dans le corps.') } }) } },
      ]
    },

    /* ---- affaire IV : Hawley Harvey Crippen ---- */

    // La cave : soulever la brique descellée, écarter la terre, puis lire l'étiquette du lambeau. Les restes, eux, ne sont plus là.
    cave() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .82, .62); C.lookAt(0, 0, .02)
      const terre = toile(512, 384, (x, w, h) => { x.fillStyle = '#352619'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const k = Math.random(); x.fillStyle = k < .12 ? 'rgba(222,214,192,.5)' : `rgba(${24 + k * 66 | 0},${18 + k * 48 | 0},${12 + k * 32 | 0},.6)`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, .8 + Math.random() * 3, 0, 7); x.fill() } })
      const etoffe = toile(512, 384, (x, w, h) => { x.drawImage(terre, 0, 0); x.save(); x.beginPath(); for (let a = 0; a < 6.3; a += .16) { const r = 1 + .10 * Math.sin(a * 5) + .07 * Math.sin(a * 11 + 1); x.lineTo(w * .46 + Math.cos(a) * 172 * r, h * .5 + Math.sin(a) * 112 * r) } x.clip(); x.translate(w / 2, h / 2); x.rotate(.3); x.translate(-w, -h); rayures(x, w * 2, h * 2, 30); x.fillStyle = 'rgba(58,38,22,.42)'; x.fillRect(0, 0, w * 2, h * 2); x.restore() })
      const nu = new THREE.Mesh(new THREE.PlaneGeometry(.50, .34), new THREE.MeshStandardMaterial({ map: texture(terre), roughness: 1 })); nu.rotation.x = -Math.PI / 2; nu.position.y = -.052; g.add(nu)
      const lit = voile2(etoffe, terre, .50, .34, false, false, .014); lit.rotation.x = -Math.PI / 2; lit.position.y = -.050; lit.visible = false; g.add(lit); creerUsure(lit)
      // le pavement : des briques posées à plat, sans mortier ; trois d'entre elles couvrent la fouille
      const br = ['#7c4030', '#8a4a36', '#6d3a2c', '#84503c'].map(c => new THREE.MeshStandardMaterial({ map: texture(_bruit(128, c)), roughness: .95 })), l = .212, p2 = .102, mobiles = []
      for (let j = -4; j <= 4; j++) for (let i = -3; i <= 3; i++) { const x = i * (l + .006) + (j & 1 ? l / 2 : 0), z = j * (p2 + .006), b = new THREE.Mesh(new THREE.BoxGeometry(l, .058, p2), br[Math.abs(i * 3 + j * 5) % 4]); b.position.set(x, -.030 + ((i * 7 + j * 3) % 3) * .0015, z); b.rotation.y = ((i * 5 + j * 11) % 5) * .006; g.add(b); if (Math.abs(x) < .20 && Math.abs(z) < .13) mobiles.push(b) }
      const cle1 = mobiles.find(b => Math.abs(b.position.x) < .02 && Math.abs(b.position.z) < .02) || mobiles[0]; cle1.position.y += .009; cle1.rotation.z = .03
      // ce que la terre rend : un bigoudi et sa mèche, un lambeau d'étoffe
      const bg = bigoudi()
      bg.position.set(.13, -.030, .05); bg.rotation.y = .5; bg.scale.setScalar(1.25); bg.visible = false; g.add(bg)
      const dessin = (dos) => toile(560, 440, (x, w, h) => { x.save(); x.beginPath(); for (let a = 0; a < 6.3; a += .1) { const r = 1 + .06 * Math.sin(a * 5) + .05 * Math.sin(a * 9 + 1) + .03 * Math.sin(a * 23); x.lineTo(w / 2 + (dos ? -1 : 1) * Math.cos(a) * 246 * r, h / 2 + Math.sin(a) * 186 * r) } x.clip(); rayures(x, w, h, 38); for (let i = 0; i < 14; i++) { const X = Math.random() * w, Y = Math.random() * h, d = x.createRadialGradient(X, Y, 4, X, Y, 90); d.addColorStop(0, 'rgba(74,50,30,.34)'); d.addColorStop(1, 'rgba(74,50,30,0)'); x.fillStyle = d; x.fillRect(0, 0, w, h) }
        if (dos) { x.fillStyle = '#ece4cc'; x.fillRect(132, 138, 296, 128); x.strokeStyle = '#7a2a22'; x.lineWidth = 3; x.setLineDash([9, 6]); x.strokeRect(139, 145, 282, 114); x.setLineDash([]); x.fillStyle = '#7a2a22'; x.textAlign = 'center'; x.font = '21px "IM Fell English SC", serif'; x.fillText('Shirtmakers', w / 2, 172); x.font = '36px "IM Fell English SC", serif'; x.fillText('Jones Bros.', w / 2, 208); x.font = '24px "IM Fell English SC", serif'; x.fillText('(Holloway) Ltd', w / 2, 240) } x.restore() })
      const lamb = new THREE.Group(), mm = (dos) => { const q = new THREE.PlaneGeometry(.28, .22, 48, 38), P = q.attributes.position, e = dos ? -1 : 1; for (let i = 0; i < P.count; i++) { const x = P.getX(i) * e, y = P.getY(i); P.setZ(i, e * (.010 * Math.sin(x * 26 + y * 9) + .006 * Math.sin(y * 34 - x * 15 + 1) + .003 * Math.sin(x * 71 + y * 40) + 1.1 * y * y - .7 * x * x)) } q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: texture(dessin(dos)), transparent: true, alphaTest: .5, roughness: 1 })); m.rotation.y = dos ? Math.PI : 0; m.position.z = dos ? -.0006 : .0006; return m }; lamb.add(mm(false), mm(true)); lamb.visible = false; S.add(lamb)
      return [
        { consigne: 'Une brique bouge sous le pied. Soulevez-la.', geste: () => tirer(cle1, { axe: 'y', de: cle1.position.y, a: .16, dit: () => ui.dire('Pas de mortier. Dessous, la terre est meuble, mêlée de chaux.') }) },
        { consigne: 'Les briques voisines sont venues avec. Écartez la terre à la spatule.', vue: [0, .60, .40, 0, -.04, .01], geste: () => { mobiles.forEach((b, i) => { b.position.set(-.39 + (i % 2) * .02, .03 + (i % 4) * .060, -.20 + (i / 4 | 0) * .12); b.rotation.set(0, .1 * (i % 3) - .1, 0) }); nu.visible = false; lit.visible = true; return frotter(lit, null, { outil: 'spatule', seuil: .5, dit: () => { bg.visible = true; ui.dire('Une étoffe rayée, et tout près, un petit objet de corne.') } }) } },
        { consigne: 'Regardez le petit objet.', vue: [.09, .20, .22, .10, -.03, .03], geste: () => toucher([{ o: bg, stop: true, fait: () => ui.dire('Un bigoudi. La mèche est blonde, mais brune du côté de la racine : des cheveux décolorés.') }], { dit: () => {} }) },
        { consigne: 'Prenez le lambeau et retournez-le : cherchez l’envers.', vue: [0, .30, 1.02, 0, .22, .30], geste: () => { lamb.visible = true; lamb.position.set(0, .22, .34); return tourner(lamb, { rx: 0, ry: .25, cote: Math.PI, fait: () => ui.dire('L’étiquette est restée : « Shirtmakers, Jones Bros. (Holloway), Ltd ». Une veste de pyjama.') }) } },
      ]
    },

    // La commode : le tiroir du bas, le pantalon sans veste, l'écrin.
    commode() {
      const o = meubleCommode({}); o.position.set(0, -.42, -.10); S.add(o); const T = o.userData.parties.tiroir, y0 = o.userData.fond; C.position.set(.02, .50, 1.35); C.lookAt(0, -.10, .10)
      const tissu = (l, h) => texture(toile(512, 512 * h / l | 0, (x, w, H) => rayures(x, w, H, 40))), dedans = new THREE.Group(); T.add(dedans)
      const pli = lingePlie(.32, .22, 3, new THREE.MeshStandardMaterial({ map: tissu(.32, .22), roughness: 1 })); pli.position.set(-.22, y0, -.15); dedans.add(pli)
      // les affaires de Cora, à côté : un châle plié
      const ch = placer(lingePlie(.20, .24, 2, new THREE.MeshStandardMaterial({ map: texture(rayuresChale()), roughness: 1 }), .026), .06, y0 + .002, -.17); dedans.add(ch)
      // l'écrin : le velours garde les creux de ce qu'il portait
      const ec = new THREE.Group(), cuir = new THREE.MeshStandardMaterial({ color: '#3a1420', roughness: .45 }); ec.position.set(.30, y0, -.14); dedans.add(ec); ec.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.17, .032, .13), cuir), 0, .016, 0))
      const vel = placer(new THREE.Mesh(new THREE.PlaneGeometry(.158, .118), new THREE.MeshStandardMaterial({ map: texture(toile(512, 384, (x, w, h) => { x.fillStyle = '#5a2436'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '20,4,10' : '150,80,100'},.16)`; x.fillRect(Math.random() * w, Math.random() * h, 1.6, 3) }
        const creux = f => { x.save(); x.shadowColor = 'rgba(210,130,150,.55)'; x.shadowBlur = 5; x.shadowOffsetY = 4; x.fillStyle = '#260a14'; x.strokeStyle = '#260a14'; f(); x.restore() }
        creux(() => { x.beginPath(); for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, r = k % 2 ? 40 : 74; x.lineTo(190 + Math.cos(a) * r, 200 + Math.sin(a) * r) } x.fill() }); creux(() => { x.lineWidth = 11; x.beginPath(); x.arc(372, 122, 27, 0, 7); x.stroke() }); for (const X of [336, 410]) creux(() => { x.beginPath(); x.ellipse(X, 268, 15, 36, 0, 0, 7); x.fill() }) })), roughness: 1 })), 0, .0325, 0, -Math.PI / 2); ec.add(vel)
      const cv = new THREE.Group(); cv.position.set(0, .033, -.065); cv.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.17, .016, .13), cuir), 0, .009, .065), placer(new THREE.Mesh(new THREE.BoxGeometry(.156, .001, .118), new THREE.MeshStandardMaterial({ color: '#d8c6b4', roughness: .7 })), 0, .0005, .065)); cv.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .006, 14), laiton()), 0, .004, .132, Math.PI / 2)); ec.add(cv)
      // le pantalon déplié, tenu par la ceinture
      const pant = new THREE.Group(), mp = new THREE.Mesh(drape('pantalon'), new THREE.MeshStandardMaterial({ map: (t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.4, 2.2); return t })(tissu(.29, .46)), roughness: 1, side: THREE.DoubleSide })), co = new THREE.MeshStandardMaterial({ color: '#c9bfa6', roughness: 1 }); pant.add(mp, placer(new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .022, 48, 1, true).scale(1.24, 1, .36), Object.assign(co, { side: THREE.DoubleSide })), 0, .212, 0)); for (const s of [-1, 1]) pant.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0022, .0022, .11, 8), co), s * .012, .158, .040, 0, 0, s * .12)); pant.visible = false; S.add(pant)
      return [
        { consigne: 'Ouvrez le tiroir du bas.', geste: () => tirer(T, { axe: 'z', de: T.position.z, a: T.position.z + .34, dit: () => ui.dire('Un châle de femme, du linge d’homme, et un écrin de cuir.') }) },
        { consigne: 'Prenez le linge rayé.', vue: [.02, .44, .84, .02, -.27, .20], geste: () => toucher([{ o: pli, stop: true, fait: () => { pli.visible = false; pant.visible = true } }], { dit: () => {} }) },
        { consigne: 'Tournez-le vers la lumière.', vue: [0, .16, 1.32, 0, .14, .40], geste: () => { pant.position.set(0, .15, .44); return tourner(pant, { rx: -.9, ry: .5, but: 0, marge: .35, papier: true, dit: () => ui.dire('Un pantalon de pyjama, à rayures vertes. Rien d’autre du même tissu dans le tiroir : la veste manque.') }) } },
        { consigne: 'Ouvrez l’écrin.', vue: [.27, .14, .50, .29, -.27, .27], geste: () => { pant.visible = false; return tirer(cv, { axe: 'rx', de: 0, a: -1.9, dit: () => ui.dire('Vide. Le velours a gardé la forme d’une broche en soleil, d’une bague et de deux pendants.') }) } },
      ]
    },

    // Le buvard : dresser un miroir pour lire à l'endroit, puis reconnaître la main.
    buvard() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .50, .56); C.lookAt(0, .03, 0); g.add(dessusTable(1.5, .9, { y: -0.001, ep: 0.03 })); const en = encrier(); en.position.set(-.36, 0, -.10); g.add(en)
      const sm = placer(new THREE.Mesh(new THREE.BoxGeometry(.34, .008, .29), new THREE.MeshStandardMaterial({ color: '#2c3a2e', roughness: .6 })), 0, .004, .10), bu = placer(new THREE.Mesh(new THREE.PlaneGeometry(.30, .25), new THREE.MeshStandardMaterial({ map: texture(toile(600, 500, (x, w, h) => x.drawImage(ecriture('buvard', 0), 0, 0, w, h))), roughness: 1 })), 0, .0086, .10, -Math.PI / 2); g.add(sm, bu)
      // le miroir de toilette : couché sur le dos, puis dressé derrière le buvard. Son image est calculée à l'avance : elle s'éclaire quand il se dresse.
      const mi = new THREE.Group(); mi.position.set(0, .006, -.055); g.add(mi); const la = laiton(), gl = new THREE.MeshStandardMaterial({ map: texture(toile(600, 460, (x, w, h) => { const d = x.createLinearGradient(0, 0, w, h); d.addColorStop(0, '#8f9aa0'); d.addColorStop(1, '#5c666c'); x.fillStyle = d; x.fillRect(0, 0, w, h); x.save(); x.translate(w * .04, h * .02); x.drawImage(ecriture('reflet', 0), 0, 0, w * .92, h * .96); x.restore(); x.fillStyle = 'rgba(200,220,232,.12)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w * .32, 0); x.lineTo(0, h * .6); x.fill() })), roughness: .10, metalness: .1, color: '#20262a' })
      mi.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.33, .262, .008), matiereAcajou()), 0, .131, -.006), placer(new THREE.Mesh(new THREE.PlaneGeometry(.30, .232), gl), 0, .131, -.0012)); for (const y of [.012, .250]) mi.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.316, .008, .006), la), 0, y, 0)); for (const s of [-1, 1]) mi.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.008, .246, .006), la), s * .154, .131, 0))
      suivis.push(() => { const k = Math.max(0, Math.min(1, 1 + mi.rotation.x / 1.45)); gl.color.setRGB(.10 + k * .9, .11 + k * .89, .13 + k * .87) }); mi.rotation.x = -1.45
      return [
        { consigne: 'L’encre a séché à l’envers. Dressez le miroir derrière le buvard.', geste: () => tirer(mi, { axe: 'rx', de: -1.45, a: -.10, dit: () => ui.dire('« je dois partir pour l’Amérique… je vous prie d’accepter ma démission… Belle Elmore ». Les lettres de la Guilde ont été séchées ici.') }) },
        { consigne: 'Trois écritures ont été relevées dans la maison. Laquelle a laissé ces mots ?', vue: [0, .24, .56, 0, .12, 0], decale: true, geste: () => choisir([['cora', 'Cora Crippen'], ['crippen', 'Le docteur'], ['ethel', 'Mlle Le Neve']].map(([id, nom], i) => ({ id, nom, image: ecriture('main', i) })), 'crippen', { pause: 2600,
          faux: { cora: 'La main de Cora est ronde et penchée. Celle du buvard est serrée, presque droite.', ethel: 'Mlle Le Neve écrit une anglaise d’école, à pleins et déliés. Ce n’est pas cela.' }, dit: () => ui.dire('Les mêmes lettres serrées que sur ses ordonnances. Belle Elmore a démissionné de la main de son mari.') }) },
      ]
    },

    // Le microscope de Spilsbury : faire le point, comparer trois lames, puis dire ce que montre la troisième.
    cicatrice() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .30, .95); C.lookAt(.02, .13, 0); g.add(dessusTable(1.6, .8, { y: -0.001, ep: 0.03 })); const mic = microscope(); mic.position.set(-.21, 0, -.02); mic.rotation.y = .5; g.add(mic)
      // ce que voit l'œil : un grand disque, flou tant que l'on n'a pas fait le point (deux images fondues l'une dans l'autre)
      const flou = c => { const p2 = toile(18, 18, (x) => x.drawImage(c, 0, 0, 18, 18)); return toile(256, 256, x => { x.imageSmoothingEnabled = true; x.drawImage(p2, 0, 0, 256, 256) }) }, IM = ['saine', 'cicatrice', 'fragment'].map(t => { const c = champ(t); return { c, net: texture(c), flou: texture(flou(c)) } })
      const oeil = new THREE.Group(); oeil.position.set(.13, .165, .05); g.add(oeil); const dq = (m, z) => { const o = new THREE.Mesh(new THREE.CircleGeometry(.122, 64), new THREE.MeshBasicMaterial({ map: m, transparent: true, toneMapped: false })); o.position.z = z; oeil.add(o); return o }, dF = dq(IM[0].flou, 0), dN = dq(IM[0].net, .0008); dN.material.opacity = 0; oeil.add(new THREE.Mesh(new THREE.TorusGeometry(.124, .0052, 12, 72), laiton()))
      const vis = new THREE.Group(); vis.position.set(-.135, .10, .06); vis.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .016, 36), laiton()), 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 18; i++) vis.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.0024, .0024, .016), laiton()), Math.cos(i * .349) * .0246, Math.sin(i * .349) * .0246, 0)); vis.add(placer(new THREE.Mesh(new THREE.SphereGeometry(.0040, 10, 8), fonteNoire()), 0, .015, .009)); g.add(vis)
      suivis.push(() => { dN.material.opacity = Math.pow(Math.max(0, Math.min(1, vis.rotation.z / -2.4)), 2) })
      const NOMS = [['Peau', 'saine, témoin'], ['Cicatrice', 'connue, témoin'], ['Cave', 'fragment n° 1']], L = NOMS.map(([a, b], i) => { const q = new THREE.Group(); q.add(new THREE.Mesh(new THREE.BoxGeometry(.076, .0014, .026), new THREE.MeshPhysicalMaterial({ color: '#dfeae6', roughness: .05, transparent: true, opacity: .5 })), placer(new THREE.Mesh(new THREE.CircleGeometry(.0085, 24), new THREE.MeshStandardMaterial({ color: '#d28c96', roughness: .6 })), .012, .0011, 0, -Math.PI / 2), placer(new THREE.Mesh(new THREE.PlaneGeometry(.030, .022), new THREE.MeshStandardMaterial({ map: texture(etiquette(a, b)), roughness: 1 })), -.021, .0011, 0, -Math.PI / 2)); q.scale.setScalar(1.5); q.position.set(-.02 + i * .135, .003, .235); g.add(q); return q })
      const poser = i => { dF.material.map = IM[i].flou; dN.material.map = IM[i].net; L.forEach((l, k) => { l.position.y = k === i ? .018 : .003 }) }
      return [
        { consigne: 'Tout est trouble. Tournez la vis de mise au point.', geste: () => tirer(vis, { axe: 'rz', de: 0, a: -2.4, dit: () => ui.dire('De la peau saine, pour servir de témoin : des poils coupés en travers, et des grappes de glandes, partout.') }) },
        { consigne: 'Passez les trois lames sous l’objectif, en finissant par celle de la cave.', vue: [.05, .34, .82, .06, .12, .06], geste: () => { const vus = new Set(); return toucher([
          { o: L[0], fait: () => { poser(0); vus.add(0); ui.dire('Peau saine : des poils et des glandes, sans interruption.') } }, { o: L[1], fait: () => { poser(1); vus.add(1); ui.dire('Une cicatrice connue : des fibres serrées, toutes dans le même sens. Ni poils, ni glandes.') } },
          { o: L[2], stop: true, fait: () => { poser(2); ui.dire('Le fragment de la cave : une bande de fibres serrées au milieu, et de la peau ordinaire de chaque côté.') } } ], { dit: () => {} }) } },
        { consigne: 'La défense parle d’un simple pli de la peau. Que voyez-vous, vous ?', vue: [.13, .22, .74, .13, .15, .05], decale: true, geste: () => choisir([['pli', 'Un pli', IM[0].c], ['cicatrice', 'Une cicatrice', IM[1].c], ['rien', 'Rien de lisible', flou(IM[2].c)]].map(([id, nom, image]) => ({ id, nom, image })), 'cicatrice', { pause: 2600,
          faux: { pli: 'Une peau pliée garde ses poils et ses glandes. Au milieu de cette bande, il n’y en a pas un.', rien: 'La lame est nette, et la bande aussi. Regardez ce qui y manque.' }, dit: () => ui.dire('La bande ressemble à la cicatrice témoin. Mais des follicules la bordent de près : un autre savant pourra s’en servir.') }) },
      ]
    },

    // La table de Willcox : une réaction colorée dans la capsule, puis la forme des cristaux. (L'épreuve est simplifiée : ce n'est pas un mode opératoire.)
    /* RÉGLAGE : VIRAGE, secondes que met la capsule à prendre sa couleur. */
    willcox() {
      const VIRAGE = 1.8, g = new THREE.Group(); S.add(g); C.position.set(0, .34, .70); C.lookAt(0, .05, 0); g.add(dessusTable(1.6, .8, { y: -0.001, ep: 0.03 })); const V = [.03, .27, .42, .03, .04, 0]
      const fl = flacon40({ image: etiquette('Extrait', 'restes, 13 juil.'), couleur: '#8a6a3c' }); fl.position.set(-.21, 0, .02); g.add(fl)
      // deux capsules de porcelaine sur leur trépied : le témoin, vide de tout poison, et l'extrait
      const pc = new THREE.MeshStandardMaterial({ color: '#eeeae0', roughness: .16 }), CA = [-1, 1].map(s => { const q = new THREE.Group(); q.position.set(.03 + s * .075, 0, 0)
        q.add(tour([[0, .026], [.020, .027], [.040, .040], [.050, .058], [.0535, .0605], [.0515, .0615], [.047, .058], [.036, .0425], [.018, .0310], [0, .030]], pc, 48), placer(new THREE.Mesh(new THREE.TorusGeometry(.047, .0022, 10, 48), laiton()), 0, .050, 0, Math.PI / 2)); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5, t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(Math.cos(a) * .047, .050, Math.sin(a) * .047), new THREE.Vector3(Math.cos(a) * .060, .001, Math.sin(a) * .060)), 2, .0021, 8), laiton()); q.add(t) }
        const li = new THREE.Mesh(new THREE.CircleGeometry(.0385, 48), new THREE.MeshPhysicalMaterial({ color: '#d8c088', roughness: .05, clearcoat: 1, transparent: true, opacity: .90 })); li.rotation.x = -Math.PI / 2; li.position.y = .0462; q.add(li); q.userData.li = li
        q.add(placer(new THREE.Mesh(new THREE.PlaneGeometry(.058, .029), new THREE.MeshStandardMaterial({ map: texture(s < 0 ? etiquette('Témoin', 'eau pure') : etiquette('Cave', 'extrait')), roughness: 1 })), 0, .0012, .082, -Math.PI / 2)); g.add(q); return q })
      CA[0].userData.li.material.color.set('#e9e6d6')
      const po = portoirFlacons(4); po.position.set(.03, 0, -.16); g.add(po); const R = [['vitali', 'Réactif', 'des alcaloïdes', '#8a7430'], ['iode', 'Teinture', 'd’iode', '#6a3214'], ['tournesol', 'Tournesol', 'bleu', '#2f4a8a'], ['alcool', 'Alcool', 'pur', '#4a4a3a']].map(([id, t, s2, c], i) => { const o = flacon({ couleur: c, image: etiquette(t, s2) }); const im = vignette(o, 108, 160); o.position.set(-.078 + i * .052, .010, 0); po.add(o); return { id, nom: `${t} ${s2}`, image: im } })
      const c0 = new THREE.Color('#d8c088'), c1 = new THREE.Color('#5a1f86'); let vire = 0; suivis.push(dt => { if (vire > 0) { vire = Math.min(1, vire + dt / VIRAGE); CA[1].userData.li.material.color.lerpColors(c0, c1, vire * vire * (3 - 2 * vire)) } }); CA[1].userData.li.visible = false
      const CR = ['aiguilles', 'spheres'].map(t => champ(t)), oeil = new THREE.Group(); oeil.position.set(.03, .165, .10); oeil.visible = false; g.add(oeil); oeil.add(new THREE.Mesh(new THREE.CircleGeometry(.105, 64), new THREE.MeshBasicMaterial({ map: texture(CR[1]), toneMapped: false })), new THREE.Mesh(new THREE.TorusGeometry(.107, .005, 12, 72), laiton()))
      return [
        { consigne: 'Versez un peu d’extrait dans la capsule de droite.', geste: () => { fl.position.set(.022, .115, 0); return tirer(fl, { axe: 'rz', de: 0, a: -1.35, dit: () => { CA[1].userData.li.visible = true; ui.dire('Un sirop brun, sans odeur. La capsule de gauche ne contient que de l’eau : c’est le témoin.') } }) } },
        { consigne: 'On soupçonne un alcaloïde. Quel flacon le ferait parler ?', vue: V, decale: true, geste: () => { fl.rotation.z = 0; fl.position.set(-.21, 0, .02); return choisir(R, 'vitali', { pause: 3000,
          faux: { iode: 'L’iode bleuit l’amidon. Vous ne cherchez pas de la farine.', tournesol: 'Le tournesol dit si c’est acide. Il ne nomme aucun poison.', alcool: 'L’alcool dissout, il ne révèle rien.' }, dit: () => { vire = .001; sons.prendre(); ui.dire('La capsule vire au violet ; le témoin ne bouge pas. C’est la famille de la belladone, de la jusquiame et du datura.') } }) } },
        { consigne: 'Reste à dire lequel. Au microscope, l’atropine donne des aiguilles, l’hyoscine des billes. Que voyez-vous ?', vue: [.03, .22, .68, .03, .15, .05], decale: true, geste: () => { oeil.visible = true; return choisir([{ id: 'aiguilles', nom: 'Des aiguilles', image: CR[0] }, { id: 'billes', nom: 'Des billes', image: CR[1] }], 'billes', { pause: 2400, faux: { aiguilles: 'Regardez mieux : rien de pointu ici.' }, dit: () => ui.dire('Des billes brunes, et pas une aiguille : c’est de l’hyoscine. On en voit rarement hors d’un hôpital.') }) } },
      ]
    },

    // Le poste de TSF : écouter, reconnaître les fugitifs sur la liste, puis transmettre leur nom en morse.
    /* RÉGLAGE : MOT, le nom à transmettre (lettres seulement). Le seuil point/trait est dans MORSE, en tête du fichier. */
    tsf() {
      const MOT = 'ROBINSON'
      const g = new THREE.Group(); S.add(g); C.position.set(.02, .52, .98); C.lookAt(.02, .08, 0); g.add(dessusTable(1.7, .9, { y: -0.001, ep: 0.03 })); const o = posteTSF(); g.add(o); const P = o.userData.parties
      // la plaque de l'alphabet, dressée à gauche du manipulateur ; la lettre en cours y est marquée
      const cp = toile(1024, 640, () => {}), xp = cp.getContext('2d'), tp = texture(cp), pl = new THREE.Mesh(new THREE.PlaneGeometry(.36, .225), new THREE.MeshStandardMaterial({ map: tp, roughness: .8 })); pl.position.set(-.36, .112, .10); pl.rotation.set(-.22, .28, 0); g.add(pl)
      const plaque = (L = '', rang = 0) => { papier(xp, 1024, 640, '#e8ddbe'); xp.strokeStyle = '#2a2018'; xp.lineWidth = 5; xp.strokeRect(16, 16, 992, 608); xp.fillStyle = '#2a2018'; xp.textAlign = 'center'; xp.font = '44px "IM Fell English SC", serif'; xp.fillText('Alphabet du télégraphe', 512, 72); xp.textAlign = 'left'
        Object.entries(ALPHABET).forEach(([k, s], i) => { const x = 50 + Math.floor(i / 7) * 242, y = 142 + (i % 7) * 72; if (k === L) { xp.fillStyle = 'rgba(181,55,47,.20)'; xp.fillRect(x - 14, y - 46, 230, 62) } xp.fillStyle = k === L ? '#8a2b22' : '#2a2018'; xp.font = '46px "IM Fell English SC", serif'; xp.fillText(k, x, y); [...s].forEach((c, j) => { xp.globalAlpha = k === L && j < rang ? .3 : 1; const X = x + 60 + [...s].slice(0, j).reduce((a, q) => a + (q === '.' ? 24 : 42), 0); c === '.' ? (xp.beginPath(), xp.arc(X + 7, y - 15, 7.5, 0, 7), xp.fill()) : xp.fillRect(X, y - 21, 31, 12); xp.globalAlpha = 1 }) }); tp.needsUpdate = true }; plaque()
      const fiche = (nom, l) => toile(420, 560, (x, w, h) => { papier(x, w, h, '#e6dcc0'); x.fillStyle = '#2d2113'; x.font = '19px "Courier Prime", monospace'; x.fillText('S.S. MONTROSE', 28, 48); x.font = '34px "IM Fell English", serif'; ecrire(x, nom, 28, 104, w - 50, 38); x.font = '34px "Reenie Beanie", cursive'; x.fillStyle = '#27324a'; let y = 214; for (const t of l) y = ecrire(x, t, 28, y, w - 50, 35) + 12 })
      return [
        { consigne: 'Ça grésille dans les écouteurs. Prenez-les.', geste: () => toucher([{ o: P.ecouteurs, stop: true, fait: () => { [0, .12, .24, .5, .62, .86, 1.1, 1.22].forEach((t, i) => setTimeout(() => { tonMorse(true); setTimeout(() => tonMorse(false), i % 3 ? 60 : 170) }, t * 1000)); ui.dire('« Ici Montrose, 130 milles à l’ouest du cap Lizard… fortes raisons de croire que le meurtrier de Londres et sa complice… à bord… sous le nom de… » Le signal se perd.') } }], { dit: () => {} }) },
        { consigne: 'Le nom a été mangé par les parasites. D’après la liste, qui sont-ils ?', vue: [.02, .44, .92, .02, .08, 0], decale: true, geste: () => choisir([
          { id: 'carter', nom: 'M. et Mme Carter', image: fiche('M. et Mme Carter', ['Fermiers, Manitoba.', 'Elle est grande et rousse.', 'Lui porte la moustache.']) }, { id: 'robinson', nom: 'M. Robinson et son fils', image: fiche('M. J. Robinson et son fils', ['Négociant, Québec.', 'Lèvre rasée de frais.', 'Le fils, 16 ans, vêtements trop grands.']) }, { id: 'pike', nom: 'Révérend Pike', image: fiche('Révérend A. Pike', ['Voyage seul.', 'Barbe blanche.', 'Lit toute la journée.']) } ], 'robinson', { pause: 2200,
          faux: { carter: 'Crippen a rasé sa moustache, et sa compagne voyage en garçon : on ne cherche plus un mari et sa femme.', pike: 'Il voyage seul, et sa barbe a mis dix ans à pousser.' }, dit: () => ui.dire('Une lèvre fraîchement rasée, un garçon dans des habits trop grands. Demandez confirmation avant qu’il soit hors de portée.') }) },
        { consigne: 'Transmettez le nom.', vue: C.aspect < 1 ? [-.27, .40, .74, -.27, .05, .10] : [-.27, .33, .80, -.27, .055, .09], geste: () => transmettre(MOT, { levier: P.levier, etincelle: P.etincelle, plaque, dit: () => { [0, .14, .4].forEach((t, i) => setTimeout(() => { tonMorse(true); setTimeout(() => tonMorse(false), i === 1 ? 180 : 60) }, 500 + t * 1000)); ui.dire('Trois signes reviennent, à peine audibles : « R ». Reçu, confirmé. Puis plus rien : le Montrose est hors de portée.') } }) },
      ]
    },

    /* ---- affaire V : William Palmer ---- */

    // Les notes d'Elizabeth Mills : remettre cinq feuillets dans l'ordre, puis reconnaître la crise parmi trois planches.
    crise() {
      const g = new THREE.Group(); S.add(g); const haut = C.aspect < 1; haut ? C.position.set(0, 1.24, .32) : C.position.set(0, .80, .54); C.lookAt(0, 0, haut ? .13 : .03); g.add(dessusTable(1.6, haut ? 1.7 : 1.0, { y: -0.001, ep: 0.03 }))
      const N = [['Minuit moins dix.', 'M. Cook a sonné.', 'Il crie, assis :', '« Allez chercher', 'Palmer ! »'], ['J’ai traversé', 'la rue. Le docteur', 'est venu aussitôt,', 'tout habillé.'], ['Il lui a fait avaler', 'deux pilules.', 'À peine avalées,', 'M. Cook a crié', 'plus fort.'], ['Son corps s’est', 'tendu en arc, de la', 'tête aux talons.', 'Il parlait encore :', '« Retournez-moi. »'], ['On l’a retourné.', 'Il est mort sans', 'bruit. L’église', 'n’avait pas encore', 'sonné une heure.']]
      const F = N.map((l, i) => { const m = feuille(toile(420, 540, (x, w, h) => { papier(x, w, h, ['#e8dfc6', '#e2d8bc', '#eae2cc', '#ded3b6', '#e6dcc2'][i]); x.fillStyle = x.strokeStyle = '#1a2230'; x.lineWidth = 1.3; let px = 70; do x.font = `${--px}px "Reenie Beanie", cursive`; while (l.some(t => x.measureText(t).width > w - 52)); l.forEach((t, k) => { x.fillText(t, 28, 104 + k * 92); x.strokeText(t, 28, 104 + k * 92) }) }), .170, .219, { leve: .0032 }); g.add(m); return m })
      const depart = [3, 0, 4, 2, 1]; depart.forEach((i, k) => { F[i].position.set((k - 2) * .182, .002 + k * .006, .120 + (k % 2) * .012); F[i].rotation.y = (k - 2) * .035; if (haut) { F[i].scale.setScalar(1.28); F[i].position.set(k === 4 ? 0 : (k % 2 ? .114 : -.114), .002 + k * .006, -.12 + (k >> 1) * .275) } })   // au téléphone : deux colonnes, pour qu'on puisse lire
      const posture = k => toile(264, 320, (x, w, h) => {
        papier(x, w, h, '#e6dcc0'); x.strokeStyle = '#2d2113'; x.lineCap = x.lineJoin = 'round'; x.lineWidth = 3; x.beginPath(); x.moveTo(18, 208); x.lineTo(w - 18, 208); x.stroke(); const P = [[[62, 190], [120, 193], [170, 192], [230, 200]], [[66, 188], [118, 176], [168, 194], [226, 178]], [[62, 194], [112, 142], [168, 140], [228, 200]]][k]
        x.lineWidth = 23; x.strokeStyle = '#5a4632'; x.beginPath(); x.moveTo(...P[0]); x.bezierCurveTo(...P[1], ...P[2], ...P[3]); x.stroke(); x.fillStyle = '#5a4632'; x.beginPath(); x.ellipse(k === 2 ? 46 : 42, [184, 180, 190][k], 17, 15, 0, 0, 7); x.fill(); x.lineWidth = 9; x.beginPath(); if (k === 0) { x.moveTo(96, 190); x.quadraticCurveTo(110, 226, 140, 234) } else if (k === 1) { x.moveTo(96, 180); x.lineTo(112, 134); x.lineTo(136, 146); x.moveTo(176, 186); x.lineTo(196, 146); x.lineTo(216, 162) } else { x.moveTo(98, 164); x.lineTo(150, 170) } x.stroke()
        x.fillStyle = '#2d2113'; x.textAlign = 'center'; x.font = 'italic 21px "IM Fell English", serif'; [['corps relâché,', 'esprit éteint'], ['membres agités,', 'esprit absent'], ['corps en arc,', 'esprit clair']][k].forEach((t, i) => x.fillText(t, w / 2, 264 + i * 26)); x.font = '23px "IM Fell English SC", serif'; x.fillText(`Planche ${['I', 'II', 'III'][k]}`, w / 2, 46) })
      return [
        { consigne: 'Les feuillets sont mêlés. Touchez-les dans l’ordre de la nuit.', geste: () => ranger(F, i => haut ? [(i - 2) * .096, .004, -.35, .52] : [(i - 2) * .182, .004, -.145], { dit: () => ui.dire('Du premier cri à la fin : moins d’une heure.'), faux: 'Il s’est passé autre chose avant cela.' }) },
        { consigne: 'Trois planches de médecine. Laquelle montre ce qu’elle a vu ?', vue: haut ? [0, .96, .14, 0, 0, -.22] : haut2(.80, .02, -.13), decale: true, geste: () => choisir(['apoplexie', 'epilepsie', 'arc'].map((id, k) => ({ id, nom: ['Apoplexie', 'Épilepsie', 'Raideur tétanique'][k], image: posture(k) })), 'arc', { pause: 2600,
          faux: { apoplexie: 'C’est ce que dit le certificat. Mais il criait, il parlait, et son corps était tendu.', epilepsie: 'Un épileptique ne demande pas qu’on le retourne. Lui, si.' }, dit: () => ui.dire('Tendu en arc, l’esprit clair. Cela ressemble au tétanos ; reste à savoir combien de temps dure un tétanos.') }) },
      ]
    },

    // La valise : ouvrir, sortir ce qu'un parieur emporte, et trouver la poche vide du carnet.
    valise() {
      const o = meubleValise({}); o.position.set(0, -.10, 0); S.add(o); const f = o.userData.fond, K = o.userData.parties.couvercle; C.position.set(0, .52, .86); C.lookAt(0, .02, -.02)
      const po = (m, x, z, r = 0, y = 0) => { m.position.set(x, f + y, z); m.rotation.y = r; o.add(m); return m }, plat = (c, l, h) => { const q = new THREE.Group(), m = feuille(c, l, h); q.add(m); return q }
      const linge = new THREE.MeshStandardMaterial({ map: texture(toile(128, 128, (x, w, h) => { x.fillStyle = '#d9d2c0'; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 9) { x.fillStyle = 'rgba(90,100,130,.28)'; x.fillRect(i, 0, 2, h) } })), roughness: 1 }); linge.side = THREE.DoubleSide; po(lingePlie(.19, .26, 2, linge, .020), -.165, .01, .02); po(new THREE.Mesh(drape('linge_b', { sx: .62, sy: .9, sz: .74 }), matiereTissu('laine', '#3a3f4c')), -.150, .010, -.10, .047)
      const prog = po(plat(toile(300, 420, (x, w, h) => { papier(x, w, h, '#e6dab6'); x.fillStyle = '#2a1a10'; x.textAlign = 'center'; x.font = '34px "IM Fell English SC", serif'; x.fillText('Shrewsbury', w / 2, 66); x.font = 'italic 21px "IM Fell English", serif'; x.fillText('13 novembre 1855', w / 2, 98); x.font = '27px "IM Fell English", serif'; x.textAlign = 'left'; ['Polestar', 'The Chicken', 'Lord Alfred', 'Bilberry'].forEach((t, i) => x.fillText(t, 48, 166 + i * 50)); x.strokeStyle = '#8a2b22'; x.lineWidth = 5; x.beginPath(); x.ellipse(102, 158, 78, 28, -.05, 0, 7); x.stroke() }), .115, .16), .045, -.075, .12, .003)
      const cu = new THREE.MeshStandardMaterial({ color: '#6a4426', roughness: .6 }), bourse = po(tour([[0, 0], [.030, .001], [.036, .008], [.030, .016], [.012, .021], [.015, .027], [0, .024]], cu, 26), .20, -.10), cr = new THREE.Group(); cr.add(placer(new THREE.Mesh(new THREE.CylinderGeometry(.0032, .0032, .085, 10), laiton()), 0, .004, 0, 0, 0, Math.PI / 2), placer(new THREE.Mesh(new THREE.ConeGeometry(.0032, .010, 10), new THREE.MeshStandardMaterial({ color: '#2a2622' })), .0475, .004, 0, 0, 0, -Math.PI / 2)); po(cr, .19, -.03, .3)
      const bomb = new THREE.BoxGeometry(.105, .012, .15, 16, 1, 20), Q = bomb.attributes.position; for (let i = 0; i < Q.count; i++) if (Q.getY(i) > 0) Q.setY(i, .004 + .008 * Math.max(0, 1 - (Q.getX(i) / .05) ** 2) * Math.max(0, 1 - (Q.getZ(i) / .07) ** 2)); bomb.computeVertexNormals()
      const poche = new THREE.Group(); poche.add(new THREE.Mesh(bomb, cu), placer(new THREE.Mesh(new THREE.BoxGeometry(.092, .003, .004), new THREE.MeshStandardMaterial({ color: '#140b06' })), 0, .001, .0742), placer(new THREE.Mesh(new THREE.PlaneGeometry(.07, .03), new THREE.MeshStandardMaterial({ transparent: true, roughness: .6, map: texture(toile(280, 120, (x, w) => { x.fillStyle = '#d9b45a'; x.textAlign = 'center'; x.font = '50px "IM Fell English SC", serif'; x.fillText('Betting', w / 2, 52); x.fillText('Book', w / 2, 102) })) })), 0, .0126, -.01, -Math.PI / 2)); po(poche, .15, .085, -.1, .007)
      return [
        { consigne: 'Ouvrez la valise.', geste: () => tirer(K, { axe: 'rx', de: 0, a: -1.95, dit: () => ui.dire('Du linge, des papiers. On a déjà fouillé ici : rien n’est plié.') }) },
        { consigne: 'Sortez ce qui appartient au parieur.', vue: [.09, .62, .34, .09, -.08, .01], geste: () => { const leve = m => { m.position.y += .012 }; return toucher([
          { o: prog, fait: () => { leve(prog); ui.dire('Le programme de Shrewsbury. Polestar est entourée au crayon rouge.') } }, { o: cr, fait: () => { leve(cr); ui.dire('Le porte-mine d’un homme qui note ses paris debout.') } }, { o: bourse, fait: () => { leve(bourse); ui.dire('La bourse est vide. Il avait pourtant gagné une fortune huit jours plus tôt.') } } ], { dit: () => {} }) } },
        { consigne: 'Il reste un étui de cuir. Prenez-le et tournez-le.', vue: [0, .20, .66, 0, .16, .20], geste: () => { o.remove(poche); const t = new THREE.Group(); t.position.set(0, .16, .30); poche.position.set(0, 0, 0); poche.rotation.set(Math.PI / 2, 0, 0); t.add(poche); S.add(t); o.visible = false; return tourner(t, { rx: .5, ry: .7, mini: 150, dit: () => ui.dire('« Betting Book ». Le cuir a pris la forme du carnet, mais l’étui est vide. On l’a cherché partout : il n’a jamais reparu.') }) } },
      ]
    },

    // La carte : refaire le retour du lundi 19 novembre. (Horaires d'après la plaidoirie de la défense, arrondis.)
    trajet() {
      const L = .80, H = .5625, g = new THREE.Group(); S.add(g); C.position.set(0, .82, .52); C.lookAt(0, 0, .02); g.add(dessusTable(1.6, 1.0, { y: -0.001, ep: 0.03 })); const c = feuille(carteTrains(), L, H); c.position.y = .002; g.add(c)
      const pt = (x, y) => new THREE.Vector2((x - .5) * L, (y - .5) * H), V = VILLES, ROUTE = [[pt(...V.londres), pt(680 / 1024, 470 / 720), pt(560 / 1024, 350 / 720), pt(...V.stafford)], [pt(...V.stafford), pt(.325, .24), pt(.375, .235), pt(...V.rugeley)]]
      // un pion de laiton que l'on pousse le long de la voie, puis de la route
      const rail = new THREE.Group(), pion = new THREE.Group(), corps = new THREE.Group(); corps.add(tour([[0, 0], [.013, 0], [.0135, .004], [.007, .009], [.005, .022], [.008, .025], [0, .025]], laiton(), 26), placer(new THREE.Mesh(new THREE.SphereGeometry(.0085, 20, 14), laiton()), 0, .032, 0)); corps.scale.setScalar(1.25); pion.add(corps); rail.add(pion); g.add(rail); let R = ROUTE[0]
      const longe = i => { R = ROUTE[i]; const a = R[0], b = R.at(-1), d = b.clone().sub(a); rail.position.set(a.x, .003, a.y); rail.rotation.y = -Math.atan2(d.y, d.x); pion.position.x = 0; return d.length() }
      longe(0); suivis.push(() => { const a = R[0], u = R.at(-1).clone().sub(a).normalize(), n = new THREE.Vector2(-u.y, u.x), s = pion.position.x; let z = 0; for (let i = 1; i < R.length; i++) { const p0 = R[i - 1].clone().sub(a), p1 = R[i].clone().sub(a), s0 = p0.dot(u), s1 = p1.dot(u); if (s >= s0 - 1e-6 && s <= s1 + 1e-6) { z = p0.dot(n) + (p1.dot(n) - p0.dot(n)) * (s - s0) / (s1 - s0 || 1); break } } corps.position.z = z })
      const billet = (t, l) => toile(264, 320, (x, w, h) => { papier(x, w, h, '#e4d9b8'); x.strokeStyle = '#2d2113'; x.lineWidth = 2; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#2d2113'; x.textAlign = 'center'; x.font = '30px "IM Fell English SC", serif'; x.fillText(t, w / 2, 62); l.forEach((s, i) => { let px = 25; do x.font = `${--px}px "IM Fell English", serif`; while (x.measureText(s).width > w - 44); x.fillText(s, w / 2, 122 + i * 46) }) })
      const cadran = (hh, mm) => toile(264, 320, (x, w, h) => { papier(x, w, h, '#e4d9b8'); x.translate(w / 2, h / 2); x.strokeStyle = '#2d2113'; x.fillStyle = '#efe7d0'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 108, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#2d2113'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '25px "IM Fell English", serif'; 'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((r, i) => x.fillText(r, Math.sin(i * Math.PI / 6) * 84, -Math.cos(i * Math.PI / 6) * 84)); x.lineCap = 'round'; for (const [a, l, e] of [[(hh + mm / 60) * Math.PI / 6, 46, 9], [mm * Math.PI / 30, 72, 5]]) { x.lineWidth = e; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(a) * l, -Math.cos(a) * l); x.stroke() } })
      return [
        { consigne: 'Lundi, trois heures et quart, à Londres. Quel train Palmer peut-il prendre pour rentrer le soir même ?', decale: true, geste: () => choisir([['omnibus', 'L’omnibus', ['départ 2 h', 's’arrête partout,', 'et à Rugeley']], ['express', 'L’express', ['départ 5 h', 'Stafford 8 h 45', 'ne s’arrête pas', 'à Rugeley']], ['malle', 'La malle de nuit', ['départ 8 h 45', 'arrivée', 'au petit matin']]].map(([id, nom, l]) => ({ id, nom, image: billet(nom, l) })), 'express', {
          faux: { omnibus: 'Il est parti depuis plus d’une heure.', malle: 'On l’a vu à Rugeley dans la nuit de lundi : il n’a pas pu attendre celui-là.' }, dit: () => ui.dire('L’express de cinq heures. Mais il file sans s’arrêter à Rugeley.') }) },
        { consigne: 'Menez le pion de Londres à Stafford.', geste: () => tirer(pion, { axe: 'x', de: 0, a: longe(0), dit: () => ui.dire('Stafford, neuf heures moins le quart. Il faut encore trouver une voiture.') }) },
        { consigne: 'Il reste neuf milles de route. Menez-le à Rugeley.', vue: [-.08, .50, .16, -.09, 0, -.12], geste: () => tirer(pion, { axe: 'x', de: 0, a: longe(1), dit: () => ui.dire('Un quart d’heure pour atteler, une heure et quart au trot, de nuit.') }) },
        { consigne: 'Stafford à 8 h 45, un quart d’heure pour atteler, une heure et quart de route. À quelle heure arrive-t-il ?', decale: true, geste: () => choisir([['neuf', '9 heures', 9, 0], ['neufdemi', '9 h 30', 9, 30], ['dix', '10 h 15', 10, 15]].map(([id, nom, a, b]) => ({ id, nom, image: cadran(a, b) })), 'dix', { pause: 2400,
          faux: { neuf: 'À neuf heures, on attelle encore à Stafford.', neufdemi: 'Il est quelque part sur la route, dans le noir.' }, dit: () => ui.dire('Dix heures et quart, au plus tôt. Qui dit l’avoir vu à neuf heures se trompe, ou nous trompe.') }) },
      ]
    },

    // Le bureau de Palmer : trois polices, deux faire-part, et un coffret dont le chiffre est celui d'une mort bien payée.
    polices() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .74, .56); C.lookAt(0, 0, .02); g.add(dessusTable(1.7, 1.0, { y: -0.001, ep: 0.03 }), placer(new THREE.Mesh(new THREE.BoxGeometry(.78, .004, .46), new THREE.MeshStandardMaterial({ color: '#26352a', roughness: .8 })), 0, .001, .08))
      const D = [['Mme Ann Palmer', '13 000 livres', 'PAYÉE', '#2f5a3a'], ['M. Walter Palmer', '14 000 livres', 'REFUSÉE', '#8a2b22'], ['M. George Bate', '10 000 livres', 'ÉCARTÉE', '#8a2b22']]
      const F = D.map(([n, m, t, c], i) => { const f = feuille(toile(480, 640, (x, w, h) => { papier(x, w, h, '#e6dcc0'); x.strokeStyle = '#2d2113'; x.lineWidth = 3; x.strokeRect(18, 18, w - 36, h - 36); x.fillStyle = '#2d2113'; x.textAlign = 'center'; x.font = '34px "IM Fell English SC", serif'; x.fillText('Assurance sur la vie', w / 2, 86); x.font = 'italic 22px "IM Fell English", serif'; x.fillText('au profit de M. William Palmer', w / 2, 122); x.fillStyle = '#26303f'; x.strokeStyle = '#26303f'; x.lineWidth = 1.4; x.font = '70px "Reenie Beanie", cursive'; x.fillText(n, w / 2, 262); x.strokeText(n, w / 2, 262); x.font = '78px "Reenie Beanie", cursive'; x.fillText(m, w / 2, 352); x.strokeText(m, w / 2, 352); x.translate(w / 2, 500); x.rotate(-.1); x.strokeStyle = x.fillStyle = c; x.lineWidth = 5; x.strokeRect(-130, -38, 260, 70); x.font = '46px "IM Fell English SC", serif'; x.fillText(t, 0, 13) }), .195, .26, { pli: 'quatre' }); f.position.set((i - 1) * .02, .004 + i * .013, .09); f.rotation.y = (i - 1) * .12; g.add(f); return f })
      const deuil = [['Ann Palmer', '29 septembre 1854', 'dans sa 28e année'], ['Walter Palmer', '16 août 1855', 'dans sa 33e année']].map((l, i) => { const f = feuille(toile(360, 240, (x, w, h) => { papier(x, w, h, '#ece6d6'); x.strokeStyle = '#0e0c0b'; x.lineWidth = 24; x.strokeRect(12, 12, w - 24, h - 24); x.fillStyle = '#16120e'; x.textAlign = 'center'; x.font = '37px "IM Fell English SC", serif'; x.fillText(l[0], w / 2, 100); x.font = 'italic 25px "IM Fell English", serif'; x.fillText(l[1], w / 2, 146); if (!i) x.fillText(l[2], w / 2, 182) }), .15, .10, { pli: 'aucun', leve: .004 }); f.position.set(-.27 + i * .54, .026 + i * .001, .02); f.rotation.y = .2 - i * .4; f.visible = false; g.add(f); return f })
      // le coffret de fer, ses trois molettes, et ce qu'il garde
      const co = coffret(), cv = co.userData.parties.couvercle; co.position.set(0, .010, -.19); g.add(co)
      const mol = [0, 1].map(i => { const c = toile(400, 40, (x, w, h) => { x.fillStyle = '#c9a452'; x.fillRect(0, 0, w, h); x.fillStyle = '#1c130a'; x.font = '32px "IM Fell English", serif'; x.textAlign = 'center'; for (let k = 0; k < 10; k++) x.fillText(String(k), 20 + k * 40, 31) }), m = new THREE.Mesh(new THREE.CylinderGeometry(.021, .021, .018, 40, 1, true), new THREE.MeshStandardMaterial({ map: texture(c), roughness: .35, metalness: .4 })), q = new THREE.Group(); q.add(m, new THREE.Mesh(new THREE.CylinderGeometry(.020, .020, .018, 30), laiton())); q.position.set(-.024 + i * .048, .046, .094); co.add(q); q.rotation.y = -(7 + i) * .628 - .314; return q }); let ouvre = 0
      suivis.push(dt => { if (ouvre) mol.forEach((q, i) => { q.rotation.y += (-[1, 3][i] * .628 - .314 - q.rotation.y) * Math.min(1, dt * 3) }) })
      const pratt = feuille(toile(480, 340, (x, w, h) => { papier(x, w, h, '#e8e0c8'); x.fillStyle = '#26303f'; x.font = '37px "Reenie Beanie", cursive'; ['Monsieur Palmer,', 'Il faut payer sous huit jours.', 'Sinon, je porte ces billets à votre', 'mère, dont voici la signature.', '                                  Th. Pratt'].forEach((t, i) => x.fillText(t, 26, 66 + i * 58)) }), .25, .177); pratt.position.set(0, .030, -.012); pratt.scale.setScalar(.92); co.add(pratt)
      return [
        { consigne: 'Étalez les trois polices.', geste: () => toucher(F.map((f, i) => ({ o: f, stop: i === 0, fait: () => { f.position.set((i - 1) * .225, .022, .11); f.rotation.y = 0; ui.dire(['Ann, sa femme : treize mille livres. Payée.', 'Walter, son frère : quatorze mille. La compagnie a refusé.', 'George Bate, un voisin fermier : dix mille. Écartée.'][i]) } })).reverse(), { dit: () => { F.forEach((f, i) => { f.position.set((i - 1) * .225, .004, .11); f.rotation.y = 0 }) } }) },
        { consigne: 'Deux faire-part dépassent du sous-main. Prenez-les.', geste: () => { deuil.forEach(d => { d.visible = true }); return toucher(deuil.map((d, i) => ({ o: d, fait: () => { d.scale.setScalar(.76); d.position.set((i - 1) * .225, .022, -.008); d.rotation.y = 0; ui.dire(['Ann, le 29 septembre 1854. Une seule prime avait été versée.', 'Walter, le 16 août 1855. Trois mois avant Cook.'][i]) } })), { dit: () => {} }) } },
        { consigne: 'Le coffret s’ouvre sur un nombre de deux chiffres. Un joueur retient la seule police qu’on lui ait payée : combien de milliers ?', vue: haut2(.62, C.aspect < 1 ? -.01 : .06, -.04), decale: true, geste: () => choisir([['10', '10'], ['13', '13'], ['14', '14']].map(([id, nom]) => ({ id, nom, image: toile(264, 320, (x, w, h) => { papier(x, w, h, '#e6dcc0'); x.fillStyle = '#2d2113'; x.textAlign = 'center'; x.font = '140px "IM Fell English", serif'; x.fillText(nom, w / 2, 206) }) })), '13', { pause: 1700,
          faux: { 10: 'La police de Bate a été écartée. Elle n’a rien rapporté.', 14: 'La compagnie n’a pas payé pour Walter.' }, dit: () => { ouvre = 1; ui.dire('Treize. Le prix d’Ann.') } }) },
        { consigne: 'Soulevez le couvercle.', vue: [0, .60, .06, 0, .03, -.17], geste: () => tirer(cv, { axe: 'rx', de: 0, a: -1.8, dit: () => ui.dire('Une lettre de Pratt, le prêteur : payer sous huit jours, ou il montrera à la mère de Palmer les signatures qu’elle n’a jamais faites.') }) },
      ]
    },

    // Le bocal de l'autopsie : deux vessies, deux fentes, et trop peu de chose au fond.
    bocal() {
      const g = new THREE.Group(); S.add(g); const b = bocalAutopsie({}), P = b.userData.parties; b.position.y = -.10; g.add(b); C.position.set(0, .30, .56); C.lookAt(0, .02, 0)
      const coupe = k => toile(264, 320, (x, w, h) => { x.fillStyle = '#d9c09a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(110,60,40,.18)'; x.beginPath(); const X = Math.random() * w, Y = Math.random() * h; x.moveTo(X, Y); x.lineTo(X + (Math.random() - .5) * 90, Y + (Math.random() - .5) * 90); x.stroke() } x.fillStyle = '#1c0f0a'; x.beginPath()
        if (k === 0) { x.moveTo(44, 160); x.quadraticCurveTo(132, 143, 220, 160); x.quadraticCurveTo(132, 177, 44, 160) } else if (k === 1) for (let a = 0; a < 6.28; a += .22) { const r = 34 + 15 * Math.sin(a * 7) + 9 * Math.sin(a * 13); x.lineTo(132 + Math.cos(a) * r, 160 + Math.sin(a) * r) } else { for (let i = 0; i <= 14; i++) x.lineTo(56 + i * 11, 150 + 13 * Math.sin(i * 2.3) + i); for (let i = 14; i >= 0; i--) x.lineTo(56 + i * 11, 160 + 13 * Math.sin(i * 2.3 + .5) + i) } x.fill() })
      return [
        { consigne: 'Tournez le bocal, sans l’ouvrir.', geste: () => tourner(g, { rx: .18, ry: -.3, debout: true, mini: 170, dit: () => ui.dire('Deux vessies ficelées, un cachet entier. À première vue, personne n’y a touché.') }) },
        { consigne: 'Regardez mieux la vessie du dessus.', vue: [0, .52, .30, 0, .08, 0], geste: () => { g.rotation.set(0, 0, 0); return toucher([{ o: P.fentes[0], stop: true, fait: () => ui.dire('Une fente, longue comme un ongle. Le cachet tient toujours, mais il ne ferme plus rien.') }], { dit: () => {} }) } },
        { consigne: 'Ôtez la première vessie.', vue: [0, .46, .50, 0, .035, 0], geste: () => tirer(P.dessus, { axe: 'y', de: P.dessus.position.y, a: P.dessus.position.y + .13, dit: () => ui.dire('Celle de dessous est fendue, elle aussi.') }) },
        { consigne: 'Une déchirure, une souris, ou autre chose ? Comment est faite la fente ?', vue: [0, .42, .22, 0, .09, 0], decale: true, geste: () => { P.dessus.visible = false; return choisir([['souris', 'Une souris', 1], ['lame', 'Une lame', 0], ['usure', 'Une déchirure', 2]].map(([id, nom, k]) => ({ id, nom, image: coupe(k) })), 'lame', { pause: 2400,
          faux: { souris: 'Une souris laisse un trou rond et rongé.', usure: 'Une peau qui cède se déchire de travers. Ici, le bord est droit.' }, dit: () => ui.dire('Un bord net, droit, dans les deux peaux. Une lame, d’un seul coup.') }) } },
        { consigne: 'Ôtez la seconde, et regardez au fond.', vue: [0, .46, .40, 0, .02, 0], geste: () => tirer(P.dessous, { axe: 'y', de: P.dessous.position.y, a: P.dessous.position.y + .15, dit: () => { P.dessous.position.x = .12; ui.dire('Presque rien : un doigt de liquide trouble. Tout ce que l’estomac contenait s’est répandu ailleurs.') } }) },
      ]
    },

    // L'essai de Taylor : le cuivre se voile, puis on distingue l'arsenic de l'antimoine. (Épreuve simplifiée : ce n'est pas un mode opératoire.)
    /* RÉGLAGE : VOILE, secondes que met la lame à se couvrir. */
    cuivre() {
      const VOILE = 2.2, g = new THREE.Group(); S.add(g); C.position.set(0, .34, .74); C.lookAt(0, .12, 0); g.add(dessusTable(1.6, .8, { y: -0.001, ep: 0.03 }))
      const VX = [-.10, .10], v = VX.map((x, i) => { const o = verreLampe({ teinte: i ? '#b98f5c' : '#e8e2cc' }); o.position.x = x; g.add(o); const f = flamme({ h: .034, graine: i }); f.position.set(x, .062, 0); g.add(f); const e = placer(new THREE.Mesh(new THREE.PlaneGeometry(.070, .035), new THREE.MeshStandardMaterial({ map: texture(i ? etiquette('Extrait', 'du corps') : etiquette('Témoin', 'à blanc')), roughness: 1 })), x, .0012, .095, -Math.PI / 2); g.add(e); return o })
      const lame = () => { const q = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#c8764e', roughness: .26, metalness: .9 }); q.add(new THREE.Mesh(new THREE.BoxGeometry(.017, .062, .0012), m), placer(new THREE.Mesh(new THREE.CylinderGeometry(.0006, .0006, .10, 6), laiton()), 0, .080, 0)); q.userData.m = m; return q }, l = VX.map(x => { const q = lame(); q.position.set(x, .252, 0); g.add(q); return q })
      const bu = v.map((o, i) => mousse(g, { x: VX[i], y: .110, R: .030, h: .050, n: 60, r: .0013, fond: true })); bu.forEach(b => { b.force = .6 })
      let voileK = 0; const rose = new THREE.Color('#c8764e'), violet = new THREE.Color('#4a3c4e'); suivis.push(dt => { if (voileK > 0 && voileK < 1) { voileK = Math.min(1, voileK + dt / VOILE); l[1].userData.m.color.lerpColors(rose, violet, voileK); l[1].userData.m.metalness = .9 - voileK * .5; l[1].userData.m.roughness = .26 + voileK * .3 } })
      // le tube où l'on chauffe la lame
      const tb = new THREE.Group(), vt = tour([[0, -.075], [.006, -.073], [.0095, -.066], [.0095, .075], [.0112, .077], [.0105, .078], [.0085, .075], [.0085, -.065], [0, -.071]], matiereVerre(), 30); vt.renderOrder = 5; tb.add(vt); tb.visible = false; tb.position.set(.30, .166, 0); tb.rotation.z = -.9; g.add(tb)
      const tubeVu = k => toile(264, 320, (x, w, h) => { papier(x, w, h, '#2a2622'); x.strokeStyle = 'rgba(210,225,230,.8)'; x.lineWidth = 4; x.beginPath(); x.moveTo(100, 40); x.lineTo(100, 250); x.arc(132, 250, 32, Math.PI, 0, true); x.lineTo(164, 40); x.stroke(); x.fillStyle = '#4a3c4e'; x.fillRect(120, 214, 24, 54); if (k === 1) for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(250,250,245,${.4 + Math.random() * .6})`; const y = 110 + (Math.random() + Math.random() - 1) * 24; x.fillRect(103 + Math.random() * 56, y, 3, 3) } if (k === 2) { x.fillStyle = '#c8764e'; x.fillRect(120, 214, 24, 54) } })
      const V = [0, .36, .60, 0, .13, 0]
      return [
        { consigne: 'La lame de cuivre est propre. Plongez-la dans le témoin.', vue: V, geste: () => tirer(l[0], { axe: 'y', de: .252, a: .148, dit: () => ui.dire('Elle reste rose. L’acide et le cuivre sont purs.') }) },
        { consigne: 'L’autre lame, dans l’extrait du corps.', vue: V, geste: () => tirer(l[1], { axe: 'y', de: .252, a: .148, dit: () => { voileK = .001; ui.dire('En quelques instants, le cuivre se couvre d’un voile violacé.') } }) },
        { consigne: 'Tirez la lame de l’extrait, et comparez.', vue: V, geste: () => tirer(l[1], { axe: 'y', de: .148, a: .262, dit: () => { voileK = Math.max(voileK, .001); ui.dire('Un métal s’est déposé. L’arsenic et l’antimoine font tous deux cela.') } }) },
        { consigne: 'Arsenic ou antimoine ? Comment les séparer ?', vue: V, decale: true, geste: () => choisir([['laver', 'Rincer la lame', [0]], ['chauffer', 'La chauffer dans un tube', [1]], ['peser', 'La peser', [2]]].map(([id, nom], k) => ({ id, nom, image: toile(264, 320, (x, w, h) => { papier(x, w, h, '#e6dcc0'); x.strokeStyle = '#2d2113'; x.lineWidth = 6; x.lineJoin = x.lineCap = 'round'; x.beginPath(); if (k === 0) { x.moveTo(132, 80); x.bezierCurveTo(70, 170, 76, 236, 132, 238); x.bezierCurveTo(188, 236, 194, 170, 132, 80) } else if (k === 1) { x.moveTo(96, 60); x.lineTo(96, 180); x.arc(118, 180, 22, Math.PI, 0, true); x.lineTo(140, 60); x.moveTo(118, 226); x.bezierCurveTo(92, 262, 104, 284, 118, 284); x.bezierCurveTo(134, 284, 144, 262, 118, 226) } else { x.moveTo(60, 110); x.lineTo(204, 110); x.moveTo(132, 86); x.lineTo(132, 236); x.moveTo(88, 236); x.lineTo(176, 236); for (const X of [66, 198]) { x.moveTo(X, 112); x.lineTo(X - 28, 176); x.lineTo(X + 28, 176); x.lineTo(X, 112) } } x.stroke() }) })), 'chauffer', {
          faux: { laver: 'Le dépôt tient au métal : l’eau n’y fait rien.', peser: 'Un voile ne pèse presque rien, et son poids ne dit pas son nom.' }, dit: () => ui.dire('L’arsenic s’envole à la chaleur, et se redépose plus haut en cristaux blancs. L’antimoine, presque pas.') }) },
        { consigne: 'La lame est dans le tube. Amenez-le sur la flamme.', vue: [.10, .34, .56, .12, .12, 0], geste: () => { v[1].userData.parties.haut.forEach(m => { m.visible = false }); bu[1].force = 0; bu[1].couper(); l[0].visible = false; const m = l[1]; g.remove(m); m.children[1].visible = false; m.scale.setScalar(.72); m.position.set(0, -.042, 0); m.rotation.set(0, 0, 0); tb.add(m); tb.visible = true; return tirer(tb, { axe: 'x', de: .30, a: .16, dit: () => ui.dire('On chauffe. Le haut du tube reste clair.') }) } },
        { consigne: 'Deux tubes témoins sont au registre. Auquel ressemble le vôtre ?', vue: [.13, .30, .42, .15, .17, 0], decale: true, geste: () => choisir([['arsenic', 'Arsenic', 1], ['antimoine', 'Antimoine', 0]].map(([id, nom, k]) => ({ id, nom, image: tubeVu(k) })), 'antimoine', { pause: 2400,
          faux: { arsenic: 'L’arsenic laisserait un anneau de cristaux blancs. Le haut du tube est resté clair.' }, dit: () => ui.dire('Pas d’anneau blanc : c’est de l’antimoine, celui de l’émétique. Il fait vomir. Il n’explique pas le corps en arc.') }) },
      ]
    },

    // La malle : étaler les factures, comparer les trois signatures.
    liasse() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .7, .62); C.lookAt(0, 0, 0)
      const feuille = (t, i, l, h) => pageTenue(ecriture(t, i), l, h, { pli: t === 'cartes' ? 'aucun' : ['lettre', 'quatre', 'deux'][i], leve: t === 'cartes' ? .003 : .006 })
      const feuilles = ['Delpierre', 'Vernet', 'Girard'].map((nom, i) => {
        const m = feuille('facture', i, .21, .3)
        m.rotation.x = -Math.PI / 2; m.rotation.z = (i - 1) * .14; m.position.set((i - 1) * .015, i * .008, (i - 1) * .01); m.userData.nom = nom; g.add(m); return m
      })
      const cartes = feuille('cartes', 0, .17, .24); cartes.rotation.x = -Math.PI / 2; cartes.rotation.z = .3; cartes.position.set(.005, .018, -.02); cartes.visible = false; g.add(cartes)
      return [
        { consigne: 'Étalez les trois factures.', geste: () => toucher(feuilles.map((f, i) => ({
          o: f, stop: i === 2,
          fait: () => { f.position.x = (i - 1) * .23; f.rotation.z = 0; ui.dire(`Bon de commande au nom de ${f.userData.nom}.`) },
        })), { dit: () => ui.dire('Trois fournisseurs, trois noms. Une étuve, un microscope, de la gélose.') }) },
        { consigne: 'Il reste quelque chose dans le buvard.', vue: [0, .52, .42, 0, 0, -.02], geste: () => { cartes.visible = true; return toucher([{ o: cartes, stop: true, fait: () => ui.dire('Trois cartes de visite de médecins, imprimées à trois noms, toutes à son adresse. C’est lui qui examinait ses propres assurés.') }], { dit: () => {} }) } },
        { consigne: 'Approchez les signatures.', vue: [0, .42, .34, 0, 0, -.02], geste: () => tourner(g, { rx: 0, ry: 0, but: .75, marge: .4, signe: true, papier: true, dit: () => ui.dire('Le même jambage de la lettre G, la même façon de barrer le t. Six noms, une seule main.') }) },
      ]
    },
  }

  /* ---------- enchaînement des étapes ---------- */
  let suite = null, attente = 0, recul = 1, nomEx = '', fait = -1, dernier = 0
  /** Le bruit de l'étape, au premier mouvement de la main ; à chaque clic quand on pose ou qu'on touche. */
  const sonner = clic => { const n = performance.now(); if (!suite || !(clic ? n - dernier > 350 : fait !== etape)) return; fait = etape; dernier = n; const s = ETAPES[nomEx]?.[etape]; if (s) bruiter(s) }
  /* RÉGLAGE : de combien la caméra recule sur un écran en hauteur (téléphone), pour que tout reste dans l'image. */
  const PORTRAIT = { marsh: 1.7, coiffeuse: 1.75, valise: 1.35, trajet: 1.75, polices: 1.95, bocal: 1.2, cuivre: 1.35, cave: 1.35, commode: 1.45, buvard: 1.5, cicatrice: 1.35, willcox: 1.5, tsf: 1.75,  malachite: 1.85, testament: 1.9, lait: 1.45, pate: 1.6 }
  const reculer = () => { if (recul !== 1) { C.position.sub(cible).multiplyScalar(recul).add(cible); C.lookAt(cible) } }
  function suivant() {
    etape++; hesite = force = 0; loupeBas()
    if (etape >= suite.length) {   // la note attend que la main se lève, et l'objet reste manipulable
      ui.consigne(''); ui.choix([]); dec[0] = dec[1] = 0; cadrer(C.userData.aspect || null); if (!cas?.libre) cas = orbite(); attente = .9; return
    }
    const e = suite[etape]; ui.consigne(e.consigne); dec[0] = e.decale && innerWidth > innerHeight ? 97 + innerWidth * .05 : 0; dec[1] = 0; if (!C.userData.aspect) cadrer()
    if (e.vue) { C.position.set(e.vue[0], e.vue[1], e.vue[2]); C.lookAt(e.vue[3], e.vue[4], e.vue[5]); reculer() }
    cas = e.geste()
  }

  /** Fait avancer l'examen d'une image ; livre la note quand la main s'est levée. */
  const avancer = dt => {
    hesite = tenu ? 0 : hesite + dt; const G = attente || !cas?.guide || C.userData.muet ? null : cas.guide, seuil = cas?.recherche ? GUIDE.recherche : connus.has(cas?.nom) ? GUIDE.delai : GUIDE.premier
    force = amorti(force, G && hesite > seuil ? 1 : 0, tenu ? 20 : 4, dt); guide.montrer(force > .01 && G ? G() : null, force, dt)
    t += dt; avancerFlammes(performance.now() / 1000); cas?.maj?.(dt); for (const f of suivis) f(dt)
    if (attente > 0 && !tenu && (attente -= dt) <= 0) { attente = 0; fini?.() }
  }

  return {
    get actif() { return !!suite },
    /** Le voile est tout à fait tombé : inutile de redessiner l'appartement derrière l'objet. */
    get plein() { return !!suite && voile.material.uniforms.a.value >= 1 },
    ouvrir(nom, surFini) {
      this.fermer(); loupeBas(); dec[0] = dec[1] = 0; attente = 0; cadrer(); t = 0; etape = -1; fini = surFini
      voile.material.uniforms.a.value = 0; cle.intensity = 2.8
      nomEx = nom; fait = -1; recul = !C.userData.aspect && C.aspect < 1 && PORTRAIT[nom] || 1
      suite = CAS[nom] ? CAS[nom]() : [{ consigne: 'Rien à voir ici.', geste: () => ({ maj() {} }) }]
      reculer(); suivant()
    },
    /** Écarte l'image du panneau qui affiche la note : x vers la gauche, y vers le haut (px). */
    decaler(x, y) { dec[0] = x; dec[1] = y; if (!C.userData.aspect) cadrer() },
    /** Bâtit chaque examen une fois, derrière l'écran de chargement : textures et programmes sont prêts avant le premier clic. */
    async prechauffer(noms, pas) {
      for (const [i, n] of noms.entries()) {
        if (!CAS[n]) continue
        try {
          suite = CAS[n](); S.traverse(o => { if (o.material?.uniforms?.usure && !o.material.uniforms.usure.value) creerUsure(o) })
          const vus = []; S.traverse(o => { if (!o.visible) { vus.push(o); o.visible = true } }); await renderer.compileAsync?.(S, C)
          renderer.setViewport(0, 0, 32, 32); renderer.render(S, C); for (const o of vus) o.visible = false
        } catch (e) { console.warn('Préchauffage', n, e) }
        const v2 = renderer.getSize(new THREE.Vector2()); renderer.setViewport(0, 0, v2.x, v2.y); this.fermer(); await pas?.((i + 1) / noms.length)
      }
    },
    fermer() {
      if (!suite) return
      suite = null; cas = null; tenu = false; souffle.value.set(0, 0); attendu = null; prochain = null; tonMorse(false); suivis.length = 0; ui.consigne(''); ui.choix([]); ui.jauge(0)
      for (const o of [...S.children]) if (o !== C && o !== cle && o !== contre) {
        S.remove(o); oublier(o); o.traverse(m => { m.geometry?.dispose(); m.userData?.squelette?.dispose?.() })
      }
    },
    bas(e) { p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); tenu = true; x0 = e.clientX; y0 = e.clientY; course = 0; cas?.appui?.() },
    /** Un second doigt se pose : le geste en cours est lâché sans compter pour un appui. */
    annuler() { if (!tenu) return; tenu = false; cas?.lache?.() },
    zoomer, get loupe() { return lp.z },
    /** Le geste attendu, en pixels : { pts } ou { touche } (voir guide.js). Sert aussi aux essais automatiques. */
    get guide() { return cas?.guide?.() || null }, get geste() { return cas?.nom || null }, get reste() { return cas?.combien?.() ?? 0 },
    bouge(e) {
      p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
      if (!tenu) return
      const dx = e.clientX - x0, dy = e.clientY - y0; course += Math.abs(dx) + Math.abs(dy); x0 = e.clientX; y0 = e.clientY
      if (course > 60 && cas?.nom) connus.add(cas.nom)
      if (course > 14) sonner(false)
      cas?.glisser?.(dx, dy)
    },
    haut() { if (tenu && course < 16) { if (cas?.survol?.() && !cas.libre) sonner(true); cas?.clic?.() } tenu = false; cas?.lache?.() },
    survol: () => !!cas?.survol?.(),
    // Pour les essais automatiques : la scène de l'examen et sa caméra, afin de viser les objets à l'écran.
    get prochain() { return prochain?.() || null },
    get attendu() { return attendu?.() || null }, MORSE,
    get scene() { return S }, get camera() { return C }, get etape() { return etape }, get etapes() { return suite?.length ?? 0 },
    /** a : forme imposée (le panneau du casque) ; sans rien, celle de l'écran. */
    redimensionner(a = null) { C.userData.aspect = a; cadrer(a) },
    /** Rend la mémoire de la scène d'examen : on en crée une par scène de jeu. */
    detruire() { this.fermer(); S.environment?.dispose?.(); voile.material.dispose(); voile.geometry.dispose() },
    dessiner(dt) {
      if (!suite) return
      avancer(dt); if (!suite) return; voile.material.uniforms.a.value = Math.min(1, t * 3)
      const a = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(S, C); renderer.autoClear = a
    },
    /** Même chose, mais dans l'image déjà choisie par l'appelant : c'est ainsi que le casque pose l'examen sur un panneau. */
    dessinerVers(dt) {
      if (!suite) return
      avancer(dt); if (!suite) return
      const g = FOND.gele; voile.visible = false; FOND.gele = false; renderer.render(S, C); FOND.gele = g; voile.visible = true
    },
  }
}
