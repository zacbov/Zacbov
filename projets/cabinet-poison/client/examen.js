// Examen rapproché d'un objet : une scène à part, dessinée par-dessus l'appartement.
// Sept gestes suffisent à tous les examens : tourner, tirer, frotter, toucher, remuer, observer, choisir.
// Chaque examen est une suite d'étapes ; la dernière franchie livre le constat.

import * as THREE from 'three'
import { toile, papier, ecrire } from './dessins.js'
import { planche, ecriture, etiquette } from './planches.js'
import { creerFrottement } from './frottement.js'
import { sons } from './son.js'
import { scan } from './champignon.js'
import { redingote } from './redingote.js'
import { livre, bois, matiereLivres, matiereAcajou } from './livres.js'
import { etuve, lampe, microscope, balance, loupe, encrier, feuille, fauteuil, petri, flacon, portoirFlacons, laiton } from './mobilier.js'
import { coiffeuse as meubleCoiffeuse } from './mobilier33.js'
import { recipient, tubeGelose, oublier, Grains, FOND, matiereVerre } from './verrerie.js'

const amorti = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
const mono2 = (g, px) => { g.font = `${px}px "Courier Prime", monospace` }
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
/* Les matières de 1933 : l'émail des cuisinières et la fonte noire des poêles, mates, sans veine ni tache. */
const _bruit = (n, c) => toile(n, n, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < w * h / 3; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .13})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2) } })
let _fn, _em
const fonteNoire = () => _fn || (_fn = new THREE.MeshStandardMaterial({ map: texture(_bruit(128, '#2b2825')), roughness: .74, metalness: .32 }))
const emailCreme = () => _em || (_em = new THREE.MeshStandardMaterial({ map: texture(_bruit(128, '#d8cfbc')), roughness: .22, metalness: .05 }))
const tour = (pts, m, seg = 24) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), m)
const placer = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }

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

  const suivis = []   // liquides en mouvement de l'examen en cours
  let cas = null, t = 0, etape = 0, fini = null, tenu = false, course = 0, x0 = 0, y0 = 0
  const cadrer = (a = null) => { C.aspect = a || innerWidth / innerHeight; C.fov = C.aspect < 1 ? 52 : 34; C.updateProjectionMatrix() }
  const viser = o => { ray.setFromCamera(p, C); return o && ray.intersectObject(o, true)[0] }
  const surPlan = (pl, out) => { ray.setFromCamera(p, C); return ray.ray.intersectPlane(pl, out) }

  /* ---------- gestes ---------- */

  /** Tourner un objet à la main, avec élan ; `but` est l'angle x à atteindre (radians) pour franchir l'étape. */
  function tourner(g, { rx = .4, ry = -.4, but = null, marge = .45, dit }) {
    let ax = rx, ay = ry, vx = 0, vy = 0, passe = false
    return {
      glisser(dx, dy) { vy = dx * .009; vx = dy * .009; ax += vx; ay += vy },
      maj(dt) {
        if (!tenu) { ax += vx; ay += vy; const f = Math.exp(-4 * dt); vx *= f; vy *= f }
        ax = Math.max(-3.1, Math.min(3.1, ax)); g.rotation.set(ax, ay, 0)
        // Tourner dans un sens ou dans l'autre montre la même chose : on accepte les deux.
        if (but !== null && !passe && Math.abs(Math.abs(ax) - Math.abs(but)) < marge) { passe = true; dit?.(); suivant() }
      },
    }
  }

  /** Tirer une partie le long d'un axe : tiroir, porte d'étuve, couvercle. */
  /**
   * Tirer une partie : tiroir, porte, couvercle, manette.
   * Le geste suit le mouvement réel de la pièce à l'écran : on tire un tiroir vers soi,
   * on écarte une porte sur le côté, sans avoir à viser la pièce au pixel près.
   */
  function tirer(partie, { axe = 'z', de = 0, a = .3, dit, poignee = null }) {
    let k = 0, passe = false, prise = false
    const met = v => { axe === 'rx' ? partie.rotation.x = v : axe === 'ry' ? partie.rotation.y = v : partie.position[axe] = v }
    const pose = x => met(de + (a - de) * x)
    pose(0)

    // Direction du mouvement à l'écran, mesurée une fois sur la pièce elle-même.
    let ux = 0, uy = 1, lg = 120
    const mesurer = () => {
      const q = new THREE.Vector3(), ecran = x => {
        pose(x); partie.updateWorldMatrix(true, true)
        partie.getWorldPosition(q); q.project(C)
        return [q.x * innerWidth / 2, -q.y * innerHeight / 2]
      }
      const [x0, y0] = ecran(0), [x1, y1] = ecran(1); pose(k)
      const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy)
      if (d > 6) { ux = dx / d; uy = dy / d; lg = Math.max(60, Math.min(420, d)) }
    }
    mesurer()

    return {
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
        if (!passe && k > .9) { passe = true; pose(1); sons.bois(); dit?.(); suivant() }
      },
    }
  }

  /** Frotter une surface : le doigt enlève la poussière, la cendre ou la terre et découvre ce qui est dessous. */
  function frotter(maille, revele, { dit, seuil } = {}) {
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
    peindre()
    return {
      appui: () => true,
      survol: () => !passe && !!viser(maille),
      maj(dt) {
        if (passe) return
        let u = null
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
        if (u && f.toucher(u[0], u[1], dt)) { peindre(); if (Math.random() < .25) sons.survol() }
        ui.jauge(f.part)
        if (f.fini) { passe = true; ui.jauge(0); revele?.(); sons.declic(); dit?.(); suivant() }
      },
    }
  }

  /**
   * Toucher un endroit de l'objet. On vise large : la cible la plus proche du doigt l'emporte,
   * dans un rayon confortable, plutôt qu'un contact exact avec le maillage.
   */
  function toucher(cibles, { dit }) {
    const reste = new Set(cibles.map(c => c.o))
    const q = new THREE.Vector3()
    /** Cible la plus proche du pointeur, en pixels. */
    const proche = () => {
      let m = null, d0 = Math.min(innerWidth, innerHeight) * .17
      for (const c of cibles) {
        if (!reste.has(c.o)) continue
        if (viser(c.o)) return c                       // contact franc : elle gagne tout de suite
        c.o.getWorldPosition(q); q.project(C)
        const dx = (q.x + 1) / 2 * innerWidth - (p.x + 1) / 2 * innerWidth
        const dy = (1 - q.y) / 2 * innerHeight - (1 - p.y) / 2 * innerHeight
        const d = Math.hypot(dx, dy)
        if (q.z < 1 && d < d0) { d0 = d; m = c }
      }
      return m
    }
    return {
      survol: () => !!proche(),
      clic() {
        const c = proche(); if (!c) return
        reste.delete(c.o); c.fait?.(); sons.declic()
        if (c.stop || !reste.size) { dit?.(); suivant() }
      },
      maj() {},
    }
  }

  /** Choisir parmi des planches dessinées. */
  function choisir(options, bonne, { dit, faux }) {
    ui.choix(options, (id, el) => {
      if (id === bonne) { el.classList.add('bon'); sons.declic(); ui.choix([]); dit?.(); suivant() }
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
      glisser(dx, dy) { const d = Math.hypot(dx, dy); k += d; elan = Math.min(26, elan + d * .12); cuve.reveiller(); ui.jauge(Math.min(1, k / but)) },
      maj(dt) {
        elan *= Math.exp(-1.1 * dt); cuve.f.agit = elan > .4 ? elan : 0; cuve.f.secousse = Math.min(.5, elan * .02)
        if (!passe && k > but) { passe = true; ui.jauge(0); dit?.(); const s0 = suite; setTimeout(() => { if (suite === s0) suivant() }, 1400) }
      },
      survol: () => true,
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
      // La rotation suit chaque mouvement du doigt, et l'on regarde aussitôt ce qu'elle découvre : un geste vif compte autant qu'un lent.
      glisser(dx, dy) { vy = dx * .009; vx = dy * .009; liste[i].tourne = true; const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 25)); for (let k = 0; k < n; k++) { roule(vx / n, vy / n); regarder() } },
      maj(dt) { if (!tenu) { roule(vx * dt * 60 * .5, vy * dt * 60 * .5); const f = Math.exp(-5 * dt); vx *= f; vy *= f } pose += Math.max(dt, .02); regarder() },
      survol: () => true,
    }
  }

  /* ---------- matière « poussière » : un plan dont une carte d'usure découvre le dessous ---------- */
  /** troue : la couche s'enlève vraiment et laisse voir l'objet placé derrière (une motte de terre aux bords irréguliers). */
  function voile2(dessous, dessus, l, h, troue = false) {
    // Double face : la couche se voit et se frotte même quand on a incliné l'objet vers soi.
    return new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: troue,
      uniforms: { bas: { value: texture(dessous) }, haut: { value: texture(dessus) }, usure: { value: null } },
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D bas,haut,usure;varying vec2 v;
        void main(){float u=texture2D(usure,v).r;float k=smoothstep(.25,.75,u);vec3 c=mix(texture2D(bas,v).rgb,texture2D(haut,v).rgb,k);
        ${troue ? `vec2 q=v-.5;float t=atan(q.y,q.x),r=length(q)*2.;float b=.88+.06*sin(t*3.+1.)+.03*sin(t*7.)+.012*sin(t*17.+2.);k*=smoothstep(b,b-.05,r);c=texture2D(haut,v).rgb*(.55+.75*smoothstep(b,.1,r));gl_FragColor=vec4(c,k);` : 'gl_FragColor=vec4(c,1.);'}
        #include <colorspace_fragment>
        }`,
    }))
  }

  /* ---------- les examens ---------- */
  const CAS = {
    // Le secrétaire : tirer le tiroir, soulever le double fond, feuilleter le cahier.
    tiroir() {
      const o = fab.objet('bureau', { graine: 7 }); o.scale.setScalar(1.15); o.position.y = -.75; S.add(o)
      C.position.set(0, .45, 1.5); C.lookAt(0, .05, 0)
      const parts = o.userData.parties
      const cahier = new THREE.Mesh(new THREE.PlaneGeometry(.2, .27), new THREE.MeshStandardMaterial({ map: texture(ecriture('cahier', 0)), roughness: 1, side: THREE.DoubleSide }))
      cahier.rotation.x = -Math.PI / 2; cahier.position.set(0, .02, .08); cahier.visible = false; parts.tiroir.add(cahier)
      let page = 0
      return [
        { consigne: 'Tirez le tiroir du secrétaire.', geste: () => tirer(parts.tiroir, { axe: 'z', de: 0, a: .34, dit: () => ui.dire('Le tiroir sonne creux : il est moins profond dedans que dehors.') }) },
        { consigne: 'Le fond ne descend pas assez bas. Soulevez-le.', vue: [0, .62, 1.05, 0, -.02, .42],
          geste: () => {
            const poignee = new THREE.Mesh(new THREE.PlaneGeometry(.34, .26), new THREE.MeshBasicMaterial({ visible: false }))
            poignee.rotation.x = -Math.PI / 2; poignee.position.set(0, .06, .1); parts.tiroir.add(poignee)
            return tirer(parts.double_fond, { axe: 'rx', de: 0, a: -.62, poignee, dit: () => { cahier.visible = true; ui.dire('Un cahier d’écolier, glissé à plat sous le double fond.') } })
          } },
        { consigne: 'Feuilletez le cahier.', vue: [0, .46, .86, 0, -.03, .44], geste: () => toucher([...Array(3)].map((_, i) => ({
          o: cahier, fait: () => { page++; cahier.material.map = texture(ecriture('cahier', page)); ui.dire(['Les premières lignes tremblent.', 'Au milieu, la main s’assure.', 'À la fin, la signature est nette : « Louis Delpierre ».'][Math.min(2, page - 1)]) }, stop: i === 2,
        })), { dit: () => {} }) },
      ]
    },

    // La redingote : fouiller les poches.
    poches() {
      const g = new THREE.Group(); S.add(g); C.position.set(.05, .06, 1.32); C.lookAt(0, -.01, 0)
      const v0 = redingote(); v0.position.set(0, -.66, -.06); g.add(v0)
      const poche = (x, y, l, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, .14); g.add(m); return m }
      const p1 = poche(-.16, -.23, .17, .14), p2 = poche(.16, -.23, .17, .14), p3 = poche(-.13, .19, .14, .12)
      const agenda = new THREE.Mesh(new THREE.PlaneGeometry(.17, .23), new THREE.MeshStandardMaterial({ map: texture(ecriture('agenda', 0)), roughness: 1, side: THREE.DoubleSide }))
      agenda.position.set(0, 0, .5); agenda.visible = false; g.add(agenda)
      return [
        { consigne: 'Fouillez les poches, l’une après l’autre.', geste: () => toucher([
          { o: p1, fait: () => ui.dire('Un mouchoir, et du sable fin.') },
          { o: p2, fait: () => ui.dire('Deux tickets de tramway, du 30 août.') },
          { o: p3, fait: () => { agenda.visible = true; ui.dire('Sous la pochette, la poche de poitrine : un agenda de maroquin.') } },
        ], { dit: () => {} }) },
        { consigne: 'Ouvrez l’agenda et tournez-le vers la lumière.', geste: () => tourner(agenda, { rx: .9, ry: 0, but: 0, marge: .3, dit: () => ui.dire('Deux dates sont soulignées de sa main : « 13 nov. 1912 — bouillon », « 30 août 1918 — déjeuner, Mme D. »') }) },
      ]
    },

    // La marmite : la pencher vers la lumière, puis gratter le fond.
    marmite() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .12, 1.1); C.lookAt(0, -.02, 0)
      const o = fab.objet('chaudron', { feu: false, etat: .18 }); o.scale.setScalar(.95); o.position.y = -.22; g.add(o)
      o.traverse(m => { if (m.isMesh && m.material.defines?.FAB_F === 6) m.visible = false })   // le faux bouillon de la Fabrique
      const fond = voile2(
        toile(256, 256, (x, w, h) => { x.fillStyle = '#2a2420'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.strokeStyle = `rgba(${120 + Math.random() * 60 | 0},${70 + Math.random() * 40 | 0},40,.5)`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const a = Math.random() * 7, r = Math.random() * 100; x.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.lineTo(128 + Math.cos(a + .3) * (r + 18), 128 + Math.sin(a + .3) * (r + 18)); x.stroke() } }),
        toile(256, 256, (x, w, h) => { x.fillStyle = '#3a332c'; x.fillRect(0, 0, w, h); const d = x.createRadialGradient(128, 128, 10, 128, 128, 120); d.addColorStop(0, 'rgba(150,130,90,.5)'); d.addColorStop(1, 'rgba(90,76,50,.1)'); x.fillStyle = d; x.fillRect(0, 0, w, h) }),
        .34, .34)
      fond.rotation.x = -Math.PI / 2; fond.position.y = -.075; fond.visible = false; g.add(fond)
      // L'eau de rinçage : une vraie cuve simulée, dont le dépôt se soulève quand on remue.
      const eau = recipient([[0, .02], [.03, .2], [.16, .288], [.3, .285]], { k: .95, ml: 17000, couleur: '#b89a5c', distance: .3, trouble: 1.4, depot: 3.5, couleurDepot: '#8a6438', paroi: false, ambiant: .75 })
      eau.position.y = -.22 + .14 * .95; g.add(eau)
      const cuve = eau.userData.cuve, fibres = new Grains(cuve, 60, { couleur: '#c08a50', r: .0062, chute: .014, geo: new THREE.CapsuleGeometry(.32, 2.4, 3, 6) })
      fibres.material.roughness = .9; fibres.semer(46, { d: .15, y: .02 })
      suivis.push(dt => { if (eau.visible) { cuve.tick(dt); fibres.tick(dt) } })
      return [
        { consigne: 'Il reste de l’eau de rinçage. Remuez-la, en tournant.', vue: [0, .92, .46, 0, -.02, .02], geste: () => remuer(cuve, { dit: () => ui.dire('Le fond se soulève : un trouble gras, et des fibres brunes que le rinçage n’a pas emportées.') }) },
        { consigne: 'L’eau est vidée. Grattez le fond du doigt.', vue: [0, .82, .3, 0, -.08, .01], geste: () => { eau.visible = false; fond.visible = true; sons.prendre?.(); return frotter(fond, null, { dit: () => ui.dire('Sous le gras, des fibres brunes, courtes et souples. Ce n’est pas du bœuf.') }) } },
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
      const sorti = P.tubes[2], mis = new THREE.Group(); S.add(mis); mis.visible = false; mis.position.set(0, -.04, .50)
      return [
        { consigne: 'Ouvrez la porte de l’étuve.', geste: () => {
            const poignee = new THREE.Mesh(new THREE.PlaneGeometry(.55, .5), new THREE.MeshBasicMaterial({ visible: false }))
            poignee.position.set(.18, .18, .30); S.add(poignee)
            return tirer(P.porte, { axe: 'ry', de: 0, a: 1.35, poignee, dit: () => { for (const t of P.tubes) t.visible = true; ui.dire('Une chaleur douce, et une odeur de bouillon de viande. Six tubes sur leur portoir.') } })
          } },
        { consigne: 'Lisez le thermomètre.', vue: [.16, .36, .46, .16, .30, .08], geste: () => tourner(P.thermometre, { rx: 0, ry: 0, but: 0, marge: 9, dit: () => ui.dire('Trente-sept degrés et demi, tenus par une lampe réglée au plus bas. La température du corps humain.') }) },
        { consigne: 'Sortez un tube et mirez-le.', vue: [0, .22, .62, 0, .02, .1], geste: () => {
            sorti.visible = false; const t = tubeGelose({ basse }); t.scale.setScalar(2.4); t.position.y = -.18; mis.add(t); mis.visible = true
            return tourner(mis, { rx: .5, ry: 0, but: -.9, marge: .4, dit: () => ui.dire('Sur la gélose inclinée, un trait laiteux, semé à l’anse de platine. Quelqu’un cultive ici.') })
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
      const g = new THREE.Group(); S.add(g); C.aspect < 1 ? C.position.set(0, .44, .50) : C.position.set(0, .30, .40); C.lookAt(0, -.02, 0)
      const table = new THREE.Mesh(bois(1.5, .02, .9, 0, -.044, 0, 'x'), matiereAcajou()); g.add(table)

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

        { consigne: 'Un seul de ces flacons dit si le germe fait tourner le lactose. Versez-le.',
          geste: () => choisir(R.map(r => ({ id: r.id, nom: r.nom, image: r.image })), 'lactose', {
            faux: { widal: 'Le sérum vient après : il ne sert qu’à nommer le germe, pas à trier les cultures.', fuchsine: 'La fuchsine colore un frottis sous le microscope. Elle ne dira rien du sucre.', alcool: 'L’alcool tuerait tout. Il ne resterait rien à examiner.' },
            dit: () => { vire = .001; sons.prendre(); ui.dire('Le milieu tourne au rouge dans deux boîtes sur trois : ces germes-là fermentent le lactose. La troisième reste bleue.') },
          }) },

        { consigne: 'Une seule n’a pas tourné. Versez-y le sérum d’un typhique, et remuez.',
          vue: [.105, .125, .135, .105, -.03, .004],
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
      const nappe = new THREE.Mesh(new THREE.PlaneGeometry(.9, .6), new THREE.MeshStandardMaterial({ map: texture(toile(256, 192, (x, w, h) => {
        x.fillStyle = '#d9d2bb'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,40,36,.5)'; x.lineWidth = 7
        for (let i = 0; i <= 256; i += 42) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.moveTo(0, i); x.lineTo(w, i); x.stroke() }
      })), roughness: .4 }))
      nappe.rotation.x = -Math.PI / 2; nappe.position.y = -.001; g.add(nappe)
      const verres = []
      for (const x of [-.085, .085]) {
        const v = recipient('verre', { ml: 24, couleur: '#efe9d8', distance: .05, trouble: 5.5, depot: 170, couleurDepot: '#fffaf0', ambiant: .6, k: 1.5 })
        v.position.set(x, .002, 0); g.add(v); verres.push(v); suivis.push(dt => { if (v.visible) v.userData.cuve.tick(dt) })
      }
      // le fond du verre, une fois celui-ci vidé : un disque de poudre à racler
      const fond = voile2(
        toile(128, 128, (x, w, h) => { x.fillStyle = '#efeadc'; x.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(255,255,255,${.35 + Math.random() * .5})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 0, 7); x.fill() } }),
        toile(128, 128, (x, w, h) => { x.fillStyle = '#b9b2a0'; x.fillRect(0, 0, w, h) }),
        .085, .085)
      fond.rotation.x = -Math.PI / 2; fond.position.set(0, .004, 0); fond.visible = false; g.add(fond)
      return [
        { consigne: 'Inclinez les verres vers la lumière.',
          geste: () => tourner(g, { rx: 0, ry: 0, but: .8, marge: .3, dit: () => ui.dire('Au fond de chacun, une poudre blanche mal dissoute. Un troisième verre, propre, est resté dans l’égouttoir de la cuisine.') }) },
        { consigne: 'Videz-en un, et raclez le fond du bout du doigt.', vue: [0, .14, .20, 0, 0, 0],
          geste: () => {
            g.rotation.set(0, 0, 0); for (const v of verres) v.visible = false; nappe.visible = false; fond.visible = true
            return frotter(fond, null, { seuil: .5, dit: () => ui.dire('Une poudre fine, amère, qui ne sent rien. Il y en a dans les deux verres, et pas dans le troisième.') })
          } },
      ]
    },

    // La cuisinière : le robinet, et la boîte d'allumettes.
    robinet() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .14, .78); C.lookAt(0, 0, 0)
      const la = fab.mat('laiton', { rouille: .3 })
      // le corps est en tôle émaillée crème, le dessus en fonte noire : une cuisinière à gaz des années trente
      const corps = new THREE.Mesh(new THREE.BoxGeometry(.52, .24, .3), emailCreme()); corps.position.y = -.15; g.add(corps)
      const dessus = new THREE.Mesh(new THREE.BoxGeometry(.54, .022, .32), fonteNoire()); dessus.position.y = -.022; g.add(dessus)
      for (const x of [-.14, .14]) { // les deux brûleurs
        const c = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .014, 20), fonteNoire()); c.position.set(x, -.004, -.04); g.add(c)
        const t = new THREE.Mesh(new THREE.TorusGeometry(.028, .006, 6, 18), fonteNoire()); t.rotation.x = Math.PI / 2; t.position.set(x, .006, -.04); g.add(t)
      }
      const b = fab.constructeur(4, .5)
      b.cyl(la, .013, .14, -.1, .02, .04, { vers: 'y+' }); b.cyl(la, .013, .14, .1, .02, .04, { vers: 'y+' })
      g.add(b.fin('robinets'))
      const manette = new THREE.Mesh(new THREE.BoxGeometry(.075, .012, .016), fab.mat('laiton'))
      manette.position.set(-.1, .09, .04); g.add(manette)
      const boite = new THREE.Mesh(new THREE.BoxGeometry(.055, .018, .035), new THREE.MeshStandardMaterial({ map: texture(toile(128, 64, (x, w, h) => { papier(x, w, h, '#c08a4a'); x.fillStyle = '#3a2a18'; mono2(x, 11); x.fillText('ALLUMETTES', 10, 38) })), roughness: .9 }))
      boite.position.set(.17, -.005, .12); g.add(boite)
      return [
        { consigne: 'Regardez la manette du robinet : fermée ou ouverte ?', geste: () => tirer(manette, { axe: 'ry', de: 0, a: -1.4, poignee: (() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.2, .16), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(-.1, .07, .1); g.add(m); return m })(), dit: () => ui.dire('Elle était déjà grande ouverte : vous venez seulement de la refermer. Le gaz coulait depuis le robinet, pas d’une fuite.') }) },
        { consigne: 'Ouvrez la boîte d’allumettes.', geste: () => toucher([{ o: boite, stop: true, fait: () => ui.dire('Pleine, et pas une seule frottée. Personne n’a cherché à allumer quoi que ce soit dans cette cuisine.') }], { dit: () => {} }) },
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
        .27, .2)
      lit.rotation.x = -Math.PI / 2; lit.position.y = -.008; g.add(lit)
      return [
        { consigne: 'Écartez les cendres, doucement.', geste: () => frotter(lit, null, { seuil: .58, dit: () => ui.dire('Sous la cendre, un papier à peine atteint : un en-tête de pharmacie, un nom de médecin, et la fin d’un mot, « …nal ».') }) },
      ]
    },

    /**
     * La coiffeuse : le seul meuble fermé à clé. La clé est sous le marbre ; dedans, les tubes vides
     * et la feuille d'ordonnance restée vierge — celle sur laquelle on s'est exercé.
     */
    coiffeuse() {
      const o = meubleCoiffeuse({}); o.position.set(0, -.72, -.06); S.add(o); const P = o.userData.parties
      C.position.set(.02, .26, 1.08); C.lookAt(0, .02, 0)
      // la clé, plaquée sous le dessus de marbre
      const cle = new THREE.Group(); cle.position.set(-.21, -.034, .10)
      cle.add(new THREE.Mesh(new THREE.CylinderGeometry(.0035, .0035, .042, 8), laiton()))
      cle.add(placer(new THREE.Mesh(new THREE.TorusGeometry(.009, .0028, 6, 14), laiton()), 0, .026, 0, Math.PI / 2))
      cle.add(placer(new THREE.Mesh(new THREE.BoxGeometry(.004, .010, .009), laiton()), 0, -.016, .006))
      cle.rotation.z = Math.PI; o.userData.parties.tiroir.parent.add(cle); cle.position.y = .742
      // le contenu du tiroir : quatre tubes et une feuille à en-tête
      const dedans = new THREE.Group(); P.tiroir.add(dedans); dedans.visible = false
      const tubes = []
      for (let i = 0; i < 4; i++) {
        const t = new THREE.Group(), vide = i < 3
        t.add(tour([[0, 0], [.0105, 0], [.0115, .004], [.0115, .062], [.0125, .066], [.0125, .070], [0, .070]], matiereVerre(), 18))
        if (!vide) t.add(new THREE.Mesh(new THREE.CylinderGeometry(.0098, .0098, .028, 16), new THREE.MeshStandardMaterial({ color: '#f2efe4', roughness: .9 })).translateY(.016))
        const b = new THREE.Mesh(new THREE.CylinderGeometry(.0128, .0128, .012, 16), new THREE.MeshStandardMaterial({ color: '#8a2f22', roughness: .6 })); b.position.y = .070; t.add(b)
        const et = new THREE.Mesh(new THREE.CylinderGeometry(.0118, .0118, .030, 16, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ map: texture(etiquette('Soménal', vide ? 'vide' : 'entamé')), roughness: .9, side: THREE.DoubleSide }))
        et.position.y = .032; t.add(et)
        t.rotation.z = Math.PI / 2; t.position.set(-.21 + i * .105, .012, .035 + (i % 2) * .02); t.rotation.y = i * .7
        dedans.add(t); tubes.push(t)
      }
      const vierge = new THREE.Mesh(new THREE.PlaneGeometry(.17, .23), new THREE.MeshStandardMaterial({ map: texture(ecriture('entete', 0)), roughness: 1, side: THREE.DoubleSide }))
      vierge.rotation.x = -Math.PI / 2; vierge.position.set(.06, .004, -.03); dedans.add(vierge)
      return [
        { consigne: 'Le tiroir est fermé à clé. Cherchez la clé : on ne la porte pas sur soi chez soi.',
          geste: () => toucher([
            { o: P.glace, fait: () => ui.dire('Rien derrière la glace.') },
            { o: P.serrure, fait: () => ui.dire('Fermé. La serrure est neuve, et le bois n’est pas forcé.') },
            { o: cle, stop: true, fait: () => { cle.visible = false; ui.dire('Sous le marbre, plaquée contre le bois : une petite clé de meuble.') } },
          ], { dit: () => {} }) },
        { consigne: 'Ouvrez le tiroir.', vue: [0, .14, .72, 0, -.08, .02],
          geste: () => tirer(P.tiroir, { axe: 'z', de: .20, a: .46, dit: () => { dedans.visible = true; ui.dire('Quatre tubes de pharmacie, dont trois entièrement vides. Et dessous, une feuille.') } }) },
        { consigne: 'Sortez la feuille et tournez-la vers la lumière.', vue: [0, .28, .34, 0, .02, 0],
          // La feuille quitte le tiroir et se présente à plat : on la fait pivoter dans un sens ou dans l'autre.
          geste: () => { S.add(vierge); vierge.rotation.set(0, 0, 0); vierge.position.set(0, .02, 0); vierge.scale.set(1.3, 1.3, 1.3)
            return tourner(vierge, { rx: 0, ry: 0, but: .9, marge: .4, dit: () => ui.dire('Une feuille à en-tête du docteur Déron, vierge. Il en manque deux au carnet, et celle-ci n’a jamais servi : on s’est exercé sur les autres.') }) } },
      ]
    },

    /** Le buffet : le livret de caisse d'épargne, sorti et laissé dessus, et la colonne des retraits. */
    livret() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .34, .62); C.lookAt(0, -.02, 0)
      const plateau = new THREE.Mesh(bois(1.0, .024, .5, 0, -.056, 0, 'x'), matiereAcajou()); g.add(plateau)
      const liv = new THREE.Mesh(new THREE.PlaneGeometry(.17, .245), new THREE.MeshStandardMaterial({ map: texture(ecriture('livret', 0)), roughness: 1, side: THREE.DoubleSide }))
      liv.rotation.x = -Math.PI / 2; liv.position.set(-.02, -.042, .01); g.add(liv)
      const couv = new THREE.Mesh(new THREE.BoxGeometry(.18, .006, .255), new THREE.MeshStandardMaterial({ color: '#4a5a46', roughness: .85 }))
      couv.position.set(-.02, -.046, .01); g.add(couv)
      // la poussière du plateau : le livret y a laissé son rectangle propre, ailleurs
      const voile = voile2(
        toile(256, 128, (x, w, h) => { x.fillStyle = '#5a4532'; x.fillRect(0, 0, w, h) }),
        toile(256, 128, (x, w, h) => { x.fillStyle = '#6a5440'; x.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(200,195,180,${Math.random() * .35})`; x.fillRect(Math.random() * w, Math.random() * h, 3, 2) } }),
        .34, .18)
      voile.rotation.x = -Math.PI / 2; voile.position.set(.26, -.042, -.02); g.add(voile)
      return [
        { consigne: 'Le livret du ménage est sorti du buffet. Ouvrez-le.',
          geste: () => tourner(g, { rx: 0, ry: 0, but: .55, marge: .3, dit: () => ui.dire('Caisse d’épargne de Paris, au nom de Baptiste Nozière. Six retraits depuis le printemps, de plus en plus gros.') }) },
        { consigne: 'La dernière ligne est d’hier. Passez le doigt sur le plateau, à côté.',
          vue: [.2, .3, .5, .18, -.04, 0],
          geste: () => { g.rotation.set(0, 0, 0); return frotter(voile, null, { seuil: .45, dit: () => ui.dire('Le plateau est poussiéreux partout, sauf un rectangle net : le livret dormait dans le buffet, et quelqu’un l’en a sorti cette nuit.') }) } },
      ]
    },

    // La malle : étaler les factures, comparer les trois signatures.
    liasse() {
      const g = new THREE.Group(); S.add(g); C.position.set(0, .7, .62); C.lookAt(0, 0, 0)
      const feuille = (t, i, l, h) => new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: texture(ecriture(t, i)), roughness: 1, side: THREE.DoubleSide }))
      const feuilles = ['Delpierre', 'Vernet', 'Girard'].map((nom, i) => {
        const m = feuille('facture', i, .21, .3)
        m.rotation.x = -Math.PI / 2; m.rotation.z = (i - 1) * .14; m.position.set((i - 1) * .015, i * .002, (i - 1) * .01); m.userData.nom = nom; g.add(m); return m
      })
      const cartes = feuille('cartes', 0, .17, .24); cartes.rotation.x = -Math.PI / 2; cartes.rotation.z = .3; cartes.position.set(.005, .007, -.02); cartes.visible = false; g.add(cartes)
      return [
        { consigne: 'Étalez les trois factures.', geste: () => toucher(feuilles.map((f, i) => ({
          o: f, stop: i === 2,
          fait: () => { f.position.x = (i - 1) * .23; f.rotation.z = 0; ui.dire(`Bon de commande au nom de ${f.userData.nom}.`) },
        })), { dit: () => ui.dire('Trois fournisseurs, trois noms. Une étuve, un microscope, de la gélose.') }) },
        { consigne: 'Il reste quelque chose dans le buvard.', vue: [0, .52, .42, 0, 0, -.02], geste: () => { cartes.visible = true; return toucher([{ o: cartes, stop: true, fait: () => ui.dire('Trois cartes de visite de médecins, imprimées à trois noms, toutes à son adresse. C’est lui qui examinait ses propres assurés.') }], { dit: () => {} }) } },
        { consigne: 'Approchez les signatures.', vue: [0, .42, .34, 0, 0, -.02], geste: () => tourner(g, { rx: 0, ry: 0, but: 0, marge: 9, dit: () => ui.dire('Le même jambage de la lettre G, la même façon de barrer le t. Six noms, une seule main.') }) },
      ]
    },
  }

  /* ---------- enchaînement des étapes ---------- */
  let suite = null
  function suivant() {
    etape++
    if (etape >= suite.length) { ui.consigne(''); ui.choix([]); fini?.(); return }
    const e = suite[etape]; ui.consigne(e.consigne)
    if (e.vue) { C.position.set(e.vue[0], e.vue[1], e.vue[2]); C.lookAt(e.vue[3], e.vue[4], e.vue[5]) }
    cas = e.geste()
  }

  return {
    get actif() { return !!suite },
    /** Le voile est tout à fait tombé : inutile de redessiner l'appartement derrière l'objet. */
    get plein() { return !!suite && voile.material.uniforms.a.value >= 1 },
    ouvrir(nom, surFini) {
      this.fermer(); cadrer(); t = 0; etape = -1; fini = surFini
      voile.material.uniforms.a.value = 0; cle.intensity = 2.8
      suite = CAS[nom] ? CAS[nom]() : [{ consigne: 'Rien à voir ici.', geste: () => ({ maj() {} }) }]
      suivant()
    },
    fermer() {
      if (!suite) return
      suite = null; cas = null; tenu = false; suivis.length = 0; ui.consigne(''); ui.choix([]); ui.jauge(0)
      for (const o of [...S.children]) if (o !== C && o !== cle && o !== contre) {
        S.remove(o); oublier(o); o.traverse(m => { m.geometry?.dispose(); m.userData?.squelette?.dispose?.() })
      }
    },
    bas(e) { p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); tenu = true; x0 = e.clientX; y0 = e.clientY; course = 0; cas?.appui?.() },
    bouge(e) {
      p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
      if (!tenu) return
      const dx = e.clientX - x0, dy = e.clientY - y0; course += Math.abs(dx) + Math.abs(dy); x0 = e.clientX; y0 = e.clientY
      cas?.glisser?.(dx, dy)
    },
    haut() { if (tenu && course < 16) cas?.clic?.(); tenu = false; cas?.lache?.() },
    survol: () => !!cas?.survol?.(),
    // Pour les essais automatiques : la scène de l'examen et sa caméra, afin de viser les objets à l'écran.
    get scene() { return S }, get camera() { return C }, get etape() { return etape },
    redimensionner: cadrer,
    /** Rend la mémoire de la scène d'examen : on en crée une par scène de jeu. */
    detruire() { this.fermer(); S.environment?.dispose?.(); voile.material.dispose(); voile.geometry.dispose() },
    dessiner(dt) {
      if (!suite) return
      t += dt; voile.material.uniforms.a.value = Math.min(1, t * 3); cas?.maj?.(dt); for (const f of suivis) f(dt)
      const a = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(S, C); renderer.autoClear = a
    },
    /** Même chose, mais dans l'image déjà choisie par l'appelant : c'est ainsi que le casque pose l'examen sur un panneau. */
    dessinerVers(dt) {
      if (!suite) return
      t += dt; cas?.maj?.(dt); for (const f of suivis) f(dt)
      const g = FOND.gele; voile.visible = false; FOND.gele = false; renderer.render(S, C); FOND.gele = g; voile.visible = true
    },
  }
}
