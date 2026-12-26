// Examen rapproché d'une pièce à conviction, à la souris ou au doigt : une scène à part, dessinée par-dessus le salon.
import * as THREE from 'three'
import { tiroir, livreOuvert, bouton, boue, texture } from './objets.js'
import { toile, semelle } from './dessins.js'
import { hasard, TRAITS } from './enquete.js'
import { sons } from './son.js'
const amorti = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))

export function creerExamen(renderer, fab, ui) {
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(34, 1, .05, 10), ray = new THREE.Raycaster(), p = new THREE.Vector2(), v = new THREE.Vector3()
  S.environment = fab.environnement(renderer, 'studio'); S.environmentIntensity = .55
  const cle = new THREE.DirectionalLight('#ffdcae', 2.6); cle.position.set(-1, 1.6, 1.8); const contre = new THREE.DirectionalLight('#86a4ff', .8); contre.position.set(1.4, .6, -1.2); const face = new THREE.PointLight('#ffe8cc', .9, 4, 1.2); C.add(face); S.add(cle, contre)
  const voile = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=(uv-.5)*30.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 v;void main(){float d=length(v);gl_FragColor=vec4(mix(vec3(.10,.065,.045),vec3(.008,.006,.01),smoothstep(0.,2.6,d)),a*mix(.86,.97,smoothstep(.4,2.6,d)));}' })); voile.position.z = -3.5; voile.renderOrder = -5; C.add(voile); S.add(C)
  let cas = null, t = 0
  const cadrer = () => { C.aspect = innerWidth / innerHeight; C.fov = C.aspect < 1 ? 54 : 34; C.updateProjectionMatrix() }
  const viser = o => { ray.setFromCamera(p, C); return ray.intersectObject(o, true)[0] }
  const surPlan = (pl, out) => { ray.setFromCamera(p, C); return ray.ray.intersectPlane(pl, out) }
  /** Rotation à la main avec élan. */
  const main = (g, rx, ry) => { let ax = rx, ay = ry, vx = 0, vy = 0; return { tourner(dx, dy) { vy = dx * .0085; vx = dy * .0085; ax += vx; ay += vy }, maj(dt, tenu) { if (!tenu) { ax += vx; ay += vy; const f = Math.exp(-4 * dt); vx *= f; vy *= f } ax = Math.max(-2.4, Math.min(2.4, ax)); g.rotation.set(ax, ay, 0) }, vers(x, y, k, dt) { ax = amorti(ax, x, k, dt); ay = amorti(ay, y, k, dt); vx = vy = 0; g.rotation.set(ax, ay, 0) } } }

  const CAS = {
    1(fini) {
      const g = tiroir(fab), h = main(g, .55, -.5); S.add(g); C.position.set(0, 0, 1.15); C.lookAt(0, 0, 0); let ouvert = 0, dit = false; const surPlatine = () => { const o = viser(g)?.object; return !!o && (o === g.userData.platine || o.parent === g.userData.platine) }
      ui.consigne('Faites glisser pour retourner le tiroir : le bois sonne creux. Puis pressez ce qui n’a rien à faire là.')
      return { tourner: h.tourner, clic() { if (!ouvert && surPlatine()) { ouvert = .001; sons.declic(); setTimeout(sons.bois, 120); g.userData.billet.visible = true } },
        survol: () => !ouvert && surPlatine(),
        maj(dt, tenu) { if (!ouvert) return h.maj(dt, tenu); ouvert = Math.min(1, ouvert + dt * .8); h.vers(-1.35, 0, 4, dt); const e = 1 - (1 - ouvert) ** 3; g.userData.trappe.rotation.x = e * 1.9; g.userData.platine.material.emissiveIntensity = .35 * (1 - e); if (ouvert > .55) { const b = g.userData.billet; b.position.y = amorti(b.position.y, -.2, 5, dt) } if (ouvert === 1 && !dit) { dit = true; fini() } } }
    },
    2(fini) {
      const g = livreOuvert(fab), f = g.userData.fragment, but = g.userData.ancrage, pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.05), q = new THREE.Vector3(); S.add(g); C.position.set(0, .82, .5); C.lookAt(0, 0, .03)
      f.position.set(C.aspect < 1 ? .1 : .33, .05, C.aspect < 1 ? .25 : .12); f.rotation.z = .9; let pris = false, pose = 0, dit = false
      ui.consigne('Replacez le fragment : la déchirure doit épouser l’autre.')
      return { appui() { pris = !pose && !!viser(f); if (pris) sons.prendre(); return pris }, survol: () => !pose && !!viser(f), lache() { pris = false },
        maj(dt) { if (pris && surPlan(pl, q)) { f.position.x = amorti(f.position.x, q.x - .05, 18, dt); f.position.z = amorti(f.position.z, q.z, 18, dt) } const d = Math.hypot(f.position.x - but.x, f.position.z - but.z); if (!pose) f.rotation.z = amorti(f.rotation.z, Math.min(1, Math.max(0, d - .02) * 4) * .9, 8, dt); if (!pose && d < .035) { pose = .001; pris = false; sons.page() } if (pose) { pose = Math.min(1, pose + dt * 1.3); f.position.lerp(but, 1 - Math.exp(-9 * dt)); f.rotation.z = amorti(f.rotation.z, 0, 9, dt); if (pose === 1 && !dit) { dit = true; fini() } } } }
    },
    3(fini, a) {
      const geo = new THREE.PlaneGeometry(1.7, 1.15, 84, 56); geo.rotateX(-Math.PI / 2); const P = geo.attributes.position, r = hasard(a.graine + 3), bosse = (x, z) => { const e = 1 - Math.min(1, Math.hypot(x / .85, z / .57) ** 3); return e * (.05 + .022 * Math.sin(x * 9 + 1) * Math.cos(z * 11) + .012 * Math.sin(x * 23) * Math.sin(z * 27)) }
      for (let i = 0; i < P.count; i++) P.setY(i, bosse(P.getX(i), P.getZ(i)) + r() * .004); geo.computeVertexNormals()
      const cendre = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texture(toile(1024, 700, (g, w, h) => { g.fillStyle = '#4a4542'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const k = r() < .5 ? 20 : 150, x = r() * w, y = r() * h, q = 20 + r() * 80, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(${k},${k},${k},.16)`); d.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2) } for (let i = 0; i < 34000; i++) { const k = 24 + r() * 160 | 0; g.fillStyle = `rgba(${k},${k * .96 | 0},${k * .92 | 0},.26)`; g.fillRect(r() * w, r() * h, 1 + r() * 2.2, 1 + r() * 1.6) } })), roughness: 1 })); S.add(cendre)
      const br = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.009, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 46), o = new THREE.Object3D(), co = new THREE.Color(); for (let i = 0; i < 46; i++) { const x = (r() - .5) * 1.4, z = (r() - .5) * .85; o.position.set(x, bosse(x, z) + .004, z); o.scale.setScalar(.4 + r() * 1.3); o.rotation.set(r() * 6, r() * 6, 0); o.updateMatrix(); br.setMatrixAt(i, o.matrix); br.setColorAt(i, co.setHSL(.015 + r() * .03, .9, .06 + r() * r() * .3)) } S.add(br)
      const lueur = new THREE.PointLight('#ff6a20', 0, .9, 1.6); S.add(lueur); C.position.set(0, 1.15, .95); C.lookAt(0, -.02, .02); cle.intensity = .9
      const but = new THREE.Vector3(a.foyer[0] * .95, 0, a.foyer[1] * .95), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.04), q = new THREE.Vector3(9, 0, 9), bt = bouton(a.preuves.bouton, .085); bt.visible = false; S.add(bt); let tic = 0, tenue = 0, sorti = 0, dit = false
      ui.consigne('Fouillez en gardant le doigt appuyé. Plus la cendre rougeoie et crépite, plus vous brûlez : insistez au point le plus vif.')
      return { appui: () => true, maj(dt, tenu) {
        if (sorti) { sorti = Math.min(1, sorti + dt * .75); const e = 1 - (1 - sorti) ** 3; bt.position.lerpVectors(but, v.set(0, .62, .5), e); bt.lookAt(C.position); bt.rotateZ((1 - e) * 7); bt.scale.setScalar(.5 + e * .75); lueur.intensity *= Math.exp(-3 * dt); cle.intensity = amorti(cle.intensity, 2.6, 3, dt); if (sorti === 1 && !dit) { dit = true; fini() } return }
        const ici = surPlan(pl, q), d = ici ? Math.hypot(q.x - but.x, q.z - but.z) : 9, k = Math.max(0, 1 - d / .55); lueur.position.set(q.x, .12, q.z); lueur.intensity = amorti(lueur.intensity, tenu ? .15 + k * k * 3.2 : .06, 10, dt); ui.chaleur(tenu ? k : 0)
        if (!tenu || !ici) { tenue = 0; return }
        let bouge = false; for (let i = 0; i < P.count; i++) { const dx = P.getX(i) - q.x, dz = P.getZ(i) - q.z, m = dx * dx + dz * dz; if (m < .012) { const y = P.getY(i), n = Math.max(.002, y - dt * .16 * (1 - m / .012)); if (n !== y) { P.setY(i, n); bouge = true } } } if (bouge) { P.needsUpdate = true; geo.computeVertexNormals() }
        tic -= dt; if (tic < 0) { tic = .55 - k * .47; sons.chaud(k) } tenue = d < .085 ? tenue + dt : 0; if (tenue > .55) { sorti = .001; bt.visible = true; sons.prendre(); ui.chaleur(0) } } }
    },
    4(fini, a) {
      const g = boue(a.preuves.semelle, .62, .87, a.graine); S.add(g); C.position.set(0, C.aspect < 1 ? -.17 : 0, C.aspect < 1 ? 1.5 : 1.6); C.lookAt(0, C.position.y, 0); const pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), q = new THREE.Vector3(.5, .6, 0), u = g.material.uniforms; let ok = 0
      ui.consigne('Promenez la lampe : une lumière rasante creuse les ombres. Puis choisissez la semelle qui correspond.')
      ui.choix(Object.keys(TRAITS.semelle.valeurs).map(x => ({ id: x, nom: TRAITS.semelle.valeurs[x].court, image: toile(120, 180, (c, w, h) => semelle(c, w, h, x, { forme: '#3a2c20', motif: '#e8d5a4' })) })), (x, el) => { if (ok) return; if (x === a.preuves.semelle) { ok = 1; sons.declic(); el.classList.add('bon'); setTimeout(fini, 650) } else { el.classList.add('faux'); sons.erreur(); ui.erreurExamen?.() } })
      return { appui: () => true, maj(dt) { if (surPlan(pl, q)) { u.uL.value.x = amorti(u.uL.value.x, q.x / .62 + .5, 12, dt); u.uL.value.y = amorti(u.uL.value.y, q.y / .87 + .5, 12, dt) } u.uL.value.z = amorti(u.uL.value.z, ok ? .55 : .17, 4, dt); u.amb.value = amorti(u.amb.value, ok ? .5 : .05, 3, dt) } }
    },
  }
  let tenu = false, x0 = 0, y0 = 0, course = 0, trouve = false
  const pointeur = e => p.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
  return {
    get actif() { return !!cas },
    ouvrir(n, affaire, surTrouve) { this.fermer(); cadrer(); trouve = false; cle.intensity = 2.6; voile.material.uniforms.a.value = 0; t = 0; cas = CAS[n](() => { trouve = true; surTrouve(n) }, affaire); if (location.search.includes('test')) window.__cas = { S, C, cas, affaire } },
    fermer() { if (!cas) return; cas = null; tenu = false; ui.consigne(''); ui.choix([]); ui.chaleur(0); for (const o of [...S.children]) if (o !== C && o !== cle && o !== contre) { S.remove(o); o.traverse(m => { m.geometry?.dispose(); if (m.isLight) m.dispose?.() }) } },
    bas(e) { pointeur(e); tenu = true; x0 = e.clientX; y0 = e.clientY; course = 0; cas?.appui?.() },
    bouge(e) { pointeur(e); if (tenu) { const dx = e.clientX - x0, dy = e.clientY - y0; course += Math.abs(dx) + Math.abs(dy); cas?.tourner?.(dx, dy); x0 = e.clientX; y0 = e.clientY } },
    haut() { if (tenu && course < 9) cas?.clic?.(); tenu = false; cas?.lache?.() },
    survol: () => !!cas?.survol?.(),
    redimensionner: cadrer,
    dessiner(dt) { if (!cas) return; t += dt; voile.material.uniforms.a.value = Math.min(1, t * 3); cas.maj?.(dt, tenu); const a = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(S, C); renderer.autoClear = a },
    get trouve() { return trouve },
  }
}
