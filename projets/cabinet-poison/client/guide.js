// Le guide : quand la main hésite, un point lumineux mime le geste attendu, à l'endroit où il faut le faire.
// Il vit dans la scène de l'examen (coordonnées d'écran) : il se voit donc aussi sur le panneau du casque.
import * as THREE from 'three'

/* RÉGLAGES DU GUIDE
   delai     : secondes d'hésitation avant qu'il se montre (3 vite, 7 normal, 999 jamais)
   premier   : le même délai, la toute première fois qu'on rencontre un geste
   recherche : pour les étapes où il faut trouver l'endroit soi-même (plus long : c'est le jeu)
   taille    : largeur du point, en part de la hauteur de l'image (0,03 à 0,07)
   vitesse   : allure du geste mimé (0,6 lent, 1, 1,6 vif) */
export const GUIDE = { delai: 7, premier: 3, recherche: 16, taille: .045, vitesse: 1 }

export function creerGuide() {
  const N = 22, P = new Float32Array(N * 3), D = new Float32Array(N * 3), g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 3))   // aD : taille, éclat, 0 disque → 1 anneau
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { H: { value: 800 } },
    vertexShader: 'attribute vec3 aD; uniform float H; varying vec3 v; void main(){ v = aD; gl_Position = vec4(position.xy, 0., 1.); gl_PointSize = aD.x * H; }',
    fragmentShader: 'varying vec3 v; void main(){ float r = length(gl_PointCoord - .5) * 2.; float d = smoothstep(1., .25, r), a = smoothstep(.70, .80, r) * smoothstep(1., .90, r); float k = mix(d, a, v.z) * v.y; if (k < .01) discard; gl_FragColor = vec4(1., .86, .55, k); }' })
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 60; o.visible = false; o.name = 'guide'
  o.onBeforeRender = r => { const c = r.getRenderTarget(); m.uniforms.H.value = c ? c.height : r.domElement.height }
  const ecran = ([x, y]) => [x / innerWidth * 2 - 1, 1 - y / innerHeight * 2]
  let t = 0
  return {
    o,
    /** geste : { pts: [[x, y]…] } un trajet, ou { touche: [x, y] } un endroit, en pixels ; force : 0 à 1. */
    montrer(geste, force, dt) {
      o.visible = !!geste && force > .01; if (!o.visible) { t = 0; return }
      t += dt * GUIDE.vitesse; const T = GUIDE.taille
      if (geste.touche) {
        const [x, y] = ecran(geste.touche), k = t / 1.3 % 1
        for (let i = 0; i < N; i++) { P.set([x, y, 0], i * 3); D.set(i === 0 ? [T * (1 + 2.6 * k), (1 - k) * force, 1] : i === 1 ? [T * .7 * (1 + .25 * Math.sin(k * 6.28)), .8 * force, 0] : [0, 0, 0], i * 3) }
      } else {
        const L = [0], pts = geste.pts; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
        const lg = L.at(-1) || 1, duree = Math.max(1, Math.min(4.2, lg / innerHeight * 2.6)), c = (t % (duree + .9)) - .35, en = s => { const q = Math.max(0, Math.min(1, s)) * lg; let i = 1; while (i < L.length - 1 && L[i] < q) i++; const k = (q - L[i - 1]) / (L[i] - L[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k] }
        const u = Math.max(0, Math.min(1, c / duree)), doux = pts.length > 3 ? u : u * u * (3 - 2 * u), fin = c > duree ? Math.max(0, 1 - (c - duree) / .5) : 1, naît = Math.min(1, (c + .35) / .25)
        for (let i = 0; i < N; i++) {
          if (i === N - 1) { const k = Math.max(0, Math.min(1, (c + .35) / .5)); P.set([...ecran(pts[0]), 0], i * 3); D.set([T * (2.4 - 1.4 * k), (c < .3 ? 1 : 0) * k * force, 1], i * 3); continue }   // le doigt se pose
          const s = doux - i * 26 / Math.max(260, lg) * .55; P.set([...ecran(en(s)), 0], i * 3); D.set([T * (i ? .62 * (1 - i / N) : 1), (s < 0 && i ? 0 : 1) * (i ? .42 * (1 - i / N) : .95) * fin * naît * force, 0], i * 3)
        }
      }
      g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = true
    },
  }
}
