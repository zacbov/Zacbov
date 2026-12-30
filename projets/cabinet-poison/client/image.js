// Chaîne d'image (écran seulement ; le casque dessine directement) et tenue automatique de la fluidité.
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'

/* RÉGLAGES DE L'IMAGE — halo : 0 à 1 ; vignette : 0 à 0,6 ; grain : 0 à 0,06 */
export const IMAGE = { halo: .32, vignette: .38, grain: .03 }
/* QUALITÉS — ratio : finesse maximale de l'image ; ao : ombres de contact (coûteux) */
export const QUALITES = { basse: { nom: 'Légère', ratio: 1.25, chaine: false, ao: false }, moyenne: { nom: 'Équilibrée', ratio: 1.5, chaine: true, ao: false }, haute: { nom: 'Belle', ratio: 2, chaine: true, ao: true } }

export function qualiteConseillee(renderer) {
  if (matchMedia('(pointer: coarse)').matches) return 'basse'
  const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), n = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '').toLowerCase()
  if (/swiftshader|llvmpipe|software|mali|adreno|powervr/.test(n)) return 'basse'
  return n.includes('intel') && !n.includes('arc') ? 'moyenne' : 'haute'
}
const FINITION = {
  uniforms: { tDiffuse: { value: null }, expo: { value: 1 }, t: { value: 0 }, vig: { value: IMAGE.vignette }, gr: { value: IMAGE.grain }, asp: { value: 1 } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float expo,t,vig,gr,asp;varying vec2 v;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 c=v-.5;vec3 a=vec3(texture2D(tDiffuse,v+c*.0016).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-c*.0016).b)*expo;
    a=aces(a*.82);a=mix(a*12.92,1.055*pow(a,vec3(.41667))-.055,step(.0031308,a));float l=dot(a,vec3(.21,.72,.07));
    a+=vec3(-.012,.004,.026)*(1.-l)*(1.-l);a+=vec3(.022,.010,-.016)*smoothstep(.45,1.,l);a=mix(vec3(l),a,1.06);
    a*=mix(1.,smoothstep(1.02,.28,length(c*vec2(asp,1.))),vig);a+=(h(v*vec2(1913.,1077.)+fract(t)*61.)-.5)*gr*(1.-.6*l);gl_FragColor=vec4(a,1.);}`,
}
export function creerImage(renderer, scene, camera, qualite, exposition) {
  let sc = scene
  let q = QUALITES[qualite], cp = null, fin = null, echelle = 1, somme = 0, n = 0, attente = 5, baisse = -99, plancher = 0
  const fige = new URLSearchParams(location.search).get('dyn') === '0'
  const taille = () => { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.ratio) * echelle); renderer.setSize(innerWidth, innerHeight); if (cp) { cp.setPixelRatio(renderer.getPixelRatio()); cp.setSize(innerWidth, innerHeight); fin.uniforms.asp.value = innerWidth / innerHeight } }
  const monter = () => {
    cp?.dispose(); cp = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposition * (q.chaine ? 1 : .78)
    if (q.chaine) try {
      cp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 })); cp.addPass(new RenderPass(sc, camera))
      if (q.ao) { const g = new GTAOPass(sc, camera, innerWidth, innerHeight); g.updateGtaoMaterial({ radius: .28, distanceExponent: 1.6, thickness: 1, scale: 1.1 }); g.blendIntensity = .85; cp.addPass(g)
        g.normalMaterial.side = THREE.DoubleSide   // un rideau ou une feuille vus de dos comptent aussi : sinon l'ombre de ce qui est derrière les traverse
        // Pastilles, flammes et halos ne sont pas des objets : sans cette ligne, l'ombre de contact dessine leur carré.
        const cacher = g._overrideVisibility.bind(g); g._overrideVisibility = () => { cacher(); g.scene.traverse(o => { if (o.visible && (o.isSprite || o.isMesh && o.material?.blending === THREE.AdditiveBlending)) { o.visible = false; g._visibilityCache.push(o) } }) } }
      cp.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), IMAGE.halo, .6, .95)); fin = new ShaderPass(FINITION); fin.uniforms.expo.value = exposition; cp.addPass(fin)
    } catch (e) { console.warn('Chaîne d’image indisponible, rendu direct', e); cp = null }
    taille()
  }
  monter()
  return {
    taille,
    /** On change de scène sans refaire la chaîne : seules les passes qui la tiennent sont remontées. */
    changerScene(s, expo) { sc = s; if (expo) exposition = expo; monter() },
    get etat() { return `${q.nom} ×${echelle.toFixed(1)}` },
    regler(nom) { q = QUALITES[nom]; echelle = 1; monter() },
    dessiner(dt) { if (cp && !renderer.xr.isPresenting) { fin.uniforms.t.value += dt; cp.render(dt) } else renderer.render(sc, camera) },
    /** Baisse la finesse si l'image traîne, la remonte prudemment (l'attente double à chaque baisse). */
    mesurer(ms, s) {
      if (fige || document.hidden || ms > 400 || s < 4 || renderer.xr.isPresenting) return
      somme += ms; if (++n < 45) return
      const m = somme / n; somme = n = 0
      if (m > 21.5) { if (echelle > .6) { echelle = Math.max(.6, echelle - (m > 30 ? .2 : .1)); baisse = s; attente = Math.min(60, attente * 2); taille() } else if (m > 26 && ++plancher > 1 && q.chaine) { plancher = 0; q = q.ao ? QUALITES.moyenne : QUALITES.basse; echelle = 1; monter() } } else if (m < 17.4 && echelle < 1 && s - baisse > attente) { echelle = Math.min(1, echelle + .1); baisse = s; taille() }
    },
  }
}
