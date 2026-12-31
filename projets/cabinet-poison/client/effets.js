// Fumées, effervescences et flammes de gaz des examens. Tout est calculé par la carte graphique : aucun fichier, presque aucun coût.
import * as THREE from 'three'

/* RÉGLAGES DES EFFETS
   fumee    : épaisseur des fumées (0,5 légère ; 1 ; 1,6 dense)
   volute   : combien elles s'enroulent (0 droites ; 1 ; 2 tourmentées)
   bulles   : vivacité des effervescences (0,5 molle ; 1 ; 2 furieuse)
   eclabous : gouttelettes au-dessus de la mousse (0 aucune ; 1) */
export const EFFETS = { fumee: 1, volute: 1, bulles: 1, eclabous: 1 }

const BRUIT = `
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ return n2(p) * .52 + n2(p * 2.1 + 7.) * .27 + n2(p * 4.3 + 3.) * .14 + n2(p * 8.7) * .07; }`
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
/** n carrés tournés vers l'œil, chacun avec sa graine (4 nombres entre 0 et 1). */
function essaim(n, uniforms, vertexShader, fragmentShader, plus = {}) {
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv)
  const s = new Float32Array(n * 4); let k = 7; for (let i = 0; i < s.length; i++) { k = (k * 16807) % 2147483647; s[i] = k / 2147483647 } for (let i = 0; i < n; i++) s[i * 4] = (i + .5) / n
  g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms, vertexShader, fragmentShader, ...plus })); o.frustumCulled = false; return o
}

/** Une fumée qui monte, s'enroule, s'effiloche et se dissout. force : 0 éteinte, 1 pleine ; elle met un instant à venir et à mourir. */
export function fumee(parent, suivis, x, y, z, { n = 14, h = .16, teinte = '#e8e8ea' } = {}) {
  const u = { t: { value: 0 }, f: { value: 0 }, h: { value: h * 1.5 }, c: { value: new THREE.Color(teinte) }, v: { value: EFFETS.volute } }, e = { force: 0 }
  const o = essaim(n * 3, u, `uniform float t, h, v; attribute vec4 aS; varying vec2 vU; varying float vA, vG;
    void main(){ float a = fract(aS.x + t * (.20 + .07 * aS.y)), m = floor(aS.x + t * (.20 + .07 * aS.y)), g = fract(aS.z + m * .377); vA = a; vG = g * 19. + aS.w * 7.;
      // la colonne reste serrée près de la source, puis ondule tout entière : c'est ce qui fait la volute
      float y = pow(a, .82) * h, w = a * a * v; vec3 p = vec3(sin(y / h * 7. - t * 1.7) * .16 + sin(y / h * 13. - t * 2.6 + 1.) * .05, 0., cos(y / h * 6. - t * 1.4) * .12) * h * w + vec3(g - .5, 0., fract(g * 7.) - .5) * h * (.05 + .22 * a);
      p.y = y; vec4 c = modelViewMatrix * vec4(p, 1.); float r = h * (.050 + .34 * a), an = vG + (g - .5) * a * 3., s = sin(an), k = cos(an); vU = uv - .5; c.xy += mat2(k, s, -s, k) * position.xy * r; c.y += position.y * r * (.4 + 1.5 * exp(-a * 9.)); gl_Position = projectionMatrix * c; }`,
  `uniform float t, f; uniform vec3 c; varying vec2 vU; varying float vA, vG;` + BRUIT + `
    void main(){ float d = length(vU) * 2.; if (d > 1.) discard; vec2 p = vU * 2.6 + vG; float a = fb(p + vec2(0., -t * .22)), b = fb(p + vec2(.13, .20 - t * .22));
      float trou = mix(.16, .52, vA), k = smoothstep(trou, trou + .34, a * (1.25 - .55 * d)) * smoothstep(1., .35, d); k *= smoothstep(0., .07, vA) * pow(1. - vA, 1.25) * f * (.20 + .12 * smoothstep(0., .3, vA));
      gl_FragColor = vec4(c * (.62 + .62 * clamp(.5 + (a - b) * 3.2, 0., 1.)), clamp(k, 0., .8));` + FIN + '}')
  o.position.set(x, y, z); o.renderOrder = 7; o.name = 'fumee'; parent.add(o)
  suivis.push(dt => { u.t.value += dt; u.f.value += (e.force * EFFETS.fumee - u.f.value) * (1 - Math.exp(-2.2 * dt)); o.visible = u.f.value > .004 }); return e
}

/**
 * Une effervescence : des bulles naissent, grossissent, se serrent en mousse et crèvent ; d'autres montent du fond ; de fines gouttes sautent au-dessus.
 * y : la surface ; R : rayon ; h : hauteur de mousse (ou de la colonne, si `fond`) ; fond : les bulles viennent d'en bas et traversent le liquide.
 */
export function mousse(parent, suivis, { x = 0, y = 0, z = 0, R = .03, h = .012, n = 70, r = .0016, couleur = '#fbf8ee', fond = false } = {}) {
  const u = { t: { value: 0 }, f: { value: 0 }, R: { value: R }, h: { value: h }, r: { value: r }, m: { value: fond ? 1 : 0 }, g: { value: EFFETS.eclabous }, c: { value: new THREE.Color(couleur) } }, e = { force: 0 }
  const o = essaim(Math.round(n * 2.4), u, `uniform float t, f, R, h, r, m, g; attribute vec4 aS; varying vec2 vU; varying float vK, vP, vO;
    float ha(float a){ return fract(sin(a * 127.1) * 43758.5453); }
    void main(){ float genre = aS.y, v = mix(.35, 1.1, aS.z), c = aS.w * 9. + t * v, a = fract(c), id = floor(c) + aS.x * 91.7, an = ha(id) * 6.2832, d = sqrt(ha(id + 3.1)) * (R - r * 1.6), ta = r * mix(.55, 1.9, pow(ha(id + 7.7), 3.)); vec3 p = vec3(cos(an) * d, 0., sin(an) * d); vK = 0.; vP = 0.; vO = 1.;
      if (genre > .93) {          // une gouttelette, lancée par une bulle qui crève
        float s = a * .42; p.y = (.25 + .35 * ha(id + 1.)) * s - 2.6 * s * s; p.y = max(p.y, 0.) + (m > .5 ? h : h * f * .6); p.xz *= 1. + a * .5; ta = r * .34; vK = 1.; vO = g * step(a, .32) * (1. - a * 2.4);
      } else if (m > .5 && genre < .74) {   // elle monte : elle accélère, grossit et zigzague
        float k = pow(a, 1.35); p.x = p.x * .55 + sin(a * 21. + id) * r * 1.3; p.z = p.z * .55 + cos(a * 17. + id) * r * 1.3; p.y = k * h; ta *= .45 + .75 * a; vO = smoothstep(0., .06, a) * smoothstep(1., .97, a);
      } else {                     // elle tient dans la mousse : un dôme, plusieurs couches, puis elle éclate
        float co = 1. - pow(d / R, 2.); p.y = (m > .5 ? h : h * f * co * pow(ha(id + 5.), .8)); ta *= smoothstep(0., .30, a) * (.75 + .5 * a); vP = smoothstep(.93, 1., a); ta *= 1. + .55 * vP; vO = 1. - vP;
      }
      vO *= step(ha(aS.x * 311.), .15 + f); vec4 q = modelViewMatrix * vec4(p, 1.); vU = position.xy * 2.; q.xy += position.xy * 2. * ta * (f > .01 ? 1. : 0.); q.z += ta; gl_Position = projectionMatrix * q; }`,
  `uniform vec3 c; varying vec2 vU; varying float vK, vP, vO;
    void main(){ float d = dot(vU, vU); if (d > 1. || vO < .01) discard; float z = sqrt(1. - d); vec3 n = vec3(vU, z);
      if (vK > .5) { gl_FragColor = vec4(c, .75 * vO * smoothstep(1., .3, d)); }
      else { float bord = pow(1. - z, 1.7), ec = pow(max(dot(n, normalize(vec3(-.45, .62, .64))), 0.), 46.), e2 = pow(max(dot(n, normalize(vec3(.5, -.55, .55))), 0.), 14.) * .35;   // un film : le bord accroche, l'éclat de la fenêtre et son rebond
        vec3 film = mix(c, c * (.82 + .18 * cos(vec3(0., 2.1, 4.2) + z * 9.)), .35); vec3 k = film * (.42 + .75 * bord + .25 * max(n.y, 0.)) + ec * 1.5 + e2 * c; gl_FragColor = vec4(k, clamp(.16 + .85 * bord + ec + e2, 0., 1.) * vO); }` + FIN + '}')
  o.position.set(x, y, z); o.renderOrder = 6; o.name = 'mousse'; parent.add(o)
  suivis.push(dt => { u.f.value += (e.force - u.f.value) * (1 - Math.exp(-3 * dt)); u.t.value += dt * EFFETS.bulles * (.6 + .6 * Math.min(1.5, u.f.value)); o.visible = u.f.value > .01 }); e.couper = () => { e.force = u.f.value = 0; o.visible = false }; return e
}

/** Une flamme de gaz au bout d'un bec : un cône vif, une gaine qui danse. a : 0 = hydrogène pur, dorée ; 1 = chargée d'arsenic, livide. k : force. */
export function flammeGaz(parent, suivis, C, p) {
  const u = { t: { value: 0 }, k: { value: 0 }, a: { value: 0 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(.062, .092).translate(0, .034, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'varying vec2 v;void main(){v=vec2(position.x/.013,position.y/.058);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,k,a;varying vec2 v;` + BRUIT + `
      void main(){ vec2 q = v; float y = clamp(q.y, 0., 1.), vie = n2(vec2(t * 5., 1.)) - .5; q.x += ((n2(vec2(q.y * 3.2 - t * 6.5, 4.)) - .5) * .75 + (n2(vec2(q.y * 8. - t * 13., 9.)) - .5) * .30) * y * y; float ht = .94 + .16 * vie, Y = q.y / ht;
        float w = .60 * pow(clamp(Y * 3.2, 0., 1.), .55) * pow(clamp(1. - Y, 0., 1.), .72), d = abs(q.x) / max(w, .001), dans = step(0., Y) * step(Y, 1.);
        float gaine = smoothstep(1., .30, d) * dans, bord = smoothstep(.55, .93, d) * smoothstep(1.04, .90, d) * dans, W = .30 * pow(clamp(Y * 5., 0., 1.), .5) * clamp(1. - Y / .40, 0., 1.), co = smoothstep(1., .55, abs(q.x) / max(W, .001)) * step(0., Y) * step(Y, .40);
        vec3 h = mix(vec3(1., .58, .22), vec3(.42, .60, 1.), a), n = mix(vec3(1., .86, .58), vec3(.84, .91, 1.), a); vec3 L = h * gaine * (.55 + .35 * y) + h * bord * .55 + n * co * 1.35 + vec3(.10, .22, 1.) * gaine * smoothstep(.16, 0., Y) * .8;
        L += h * .17 * exp(-dot(vec2(q.x * .55, q.y - .42), vec2(q.x * .55, q.y - .42)) * 5.); L *= smoothstep(-.20, .05, v.y) * smoothstep(1.36, 1.1, v.y) * smoothstep(2.35, 1.7, abs(v.x)); L *= k * (.94 + .16 * vie); if (max(L.r, L.b) < .004) discard; gl_FragColor = vec4(L, 1.);` + FIN + '}' }))
  m.position.copy(p); m.renderOrder = 9; parent.add(m); suivis.push(dt => { u.t.value += dt; m.visible = u.k.value > .01; m.rotation.y = Math.atan2(C.position.x - p.x, C.position.z - p.z) }); return u
}
