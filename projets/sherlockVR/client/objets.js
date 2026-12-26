// Pièces à conviction, partagées par l'examen à l'écran et le Palais mental du casque.
import * as THREE from 'three'
import { hasard, INDICES } from './enquete.js'
import { toile, semelle, blason, papier } from './dessins.js'
export const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }

/** Tiroir à double fond : la platine de laiton est dessous. userData.platine (à viser), userData.trappe (à faire pivoter). */
export function tiroir(fab) {
  const b = fab.constructeur(7, .5), bo = fab.mat('bois', { couleur: '#5a3a22', planche: 9 }), so = fab.mat('bois_sombre', { axe: 'x', planche: 9 }), la = fab.mat('laiton', { rouille: 0 }), W = .46, D = .34, H = .1
  b.boite(bo, W, H + .02, .02, 0, 0, D / 2, { r: .006 }); b.tuyau(la, [[-.032, -.006, D / 2 + .02], [-.026, -.034, D / 2 + .026], [.026, -.034, D / 2 + .026], [.032, -.006, D / 2 + .02]], .0045, { coude: .012, seg: 7 })
  for (const s of [-1, 1]) { b.cyl(la, .009, .012, s * .032, -.006, D / 2 + .014, { vers: 'z+' }); b.boite(so, .012, H, D, s * (W / 2 - .02), 0, 0, { r: .003 }) }
  b.boite(so, W - .03, H, .012, 0, 0, -D / 2 + .01, { r: .003 }); b.boite(so, W - .05, .008, D - .02, 0, -.012, 0, { r: 0 })
  for (const [x, w] of [[-.17, .09], [.17, .09]]) b.boite(so, w, .008, D - .02, x, -H / 2 + .004, 0, { r: 0 })
  b.partie('trappe', [0, -H / 2 + .004, -D / 2 + .02], c => c.boite(bo, .25, .008, D - .05, 0, 0, (D - .05) / 2, { r: .002 }), 'x')
  const g = b.fin('tiroir'), trappe = g.userData.parties.trappe
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(.027, .029, .007, 32), new THREE.MeshStandardMaterial({ color: '#d9a94e', metalness: .9, roughness: .28, emissive: '#7a4a10', emissiveIntensity: .35 })); pl.position.set(0, -.007, (D - .05) * .6); trappe.add(pl)
  const vis = new THREE.Mesh(new THREE.BoxGeometry(.03, .003, .004), new THREE.MeshStandardMaterial({ color: '#2b1c08', roughness: .8 })); vis.position.y = -.004; vis.rotation.y = .5; pl.add(vis)
  const billet = new THREE.Mesh(new THREE.PlaneGeometry(.17, .12), new THREE.MeshStandardMaterial({ map: texture(toile(256, 180, (x, w, h) => { papier(x, w, h); x.strokeStyle = 'rgba(40,24,60,.8)'; x.lineWidth = 2; const r = hasard(5); for (let y = 34; y < 150; y += 22) { x.beginPath(); for (let q = 22; q < 230 - r() * 60; q += 5) x.lineTo(q, y + Math.sin(q * .9) * 4 * r()); x.stroke() } })), side: THREE.DoubleSide, roughness: 1 }))
  billet.position.set(0, -H / 2 + .028, 0); billet.rotation.x = Math.PI / 2; billet.visible = false; g.add(billet)
  Object.assign(g.userData, { platine: pl, trappe, billet }); return g
}
const DECHIRURE = [[0, -.13], [.014, -.1], [-.006, -.07], [.012, -.035], [-.01, 0], [.01, .03], [-.004, .065], [.013, .1], [0, .13]]
const pageCanvas = (graine, taches) => toile(512, 720, (g, w, h) => {
  const r = hasard(graine); papier(g, w, h, '#e4d4a8', r); g.fillStyle = 'rgba(38,24,16,.82)'
  for (let y = 80; y < h - 70; y += 26) { let x = 52; const fin = y % 130 < 26 ? w * .6 : w - 52; while (x < fin) { const l = 14 + r() * 46; g.fillRect(x, y, Math.min(l, fin - x), 5.5); x += l + 9 } }
  taches?.(g, w, h)
})
/** Livre ouvert dont la page de droite est arrachée, et son fragment. */
export function livreOuvert(fab) {
  const g = new THREE.Group(), cu = fab.mat('cuir', { couleur: '#5a2420' }), b = fab.constructeur(3, .4); b.boite(cu, .42, .018, .3, 0, -.012, 0, { r: .006 }); b.boite(cu, .03, .024, .3, 0, -.014, 0, { r: .008 }); g.add(b.fin('reliure'))
  const pli = (s, map, forme) => { const q = forme ? new THREE.ShapeGeometry(forme, 1) : new THREE.PlaneGeometry(.19, .26, 14, 1); if (forme) { const p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + .095) / .19, (p.getY(i) + .13) / .26) } else { const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = (p.getX(i) + .095) / .19, k = s > 0 ? x : 1 - x; p.setZ(i, .022 * Math.sin(Math.min(1, k * 1.15) * Math.PI) * .7 + .006) } q.computeVertexNormals() } const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map, roughness: .95, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.x = s * .1; g.add(m); return m }
  const t1 = texture(pageCanvas(11)), t2 = texture(pageCanvas(12, (x, w, h) => { x.save(); x.translate(w * .8, h * .5); x.rotate(-Math.PI / 2); x.fillStyle = '#7a1c1c'; x.font = 'italic 30px "Homemade Apple", cursive'; x.textAlign = 'center'; x.fillText('Rendez-vous comme convenu', 0, 0); x.restore() }))
  pli(-1, t1); const block = new THREE.Mesh(new THREE.PlaneGeometry(.19, .26), new THREE.MeshStandardMaterial({ map: texture(toile(64, 88, (x, w, h) => papier(x, w, h, '#b9a67a'))), roughness: 1 })); block.rotation.x = -Math.PI / 2; block.position.set(.1, 0, 0); g.add(block)
  const fg = new THREE.Shape(); fg.moveTo(-.095, -.13); DECHIRURE.forEach(p => fg.lineTo(...p)); fg.lineTo(-.095, .13)
  const fd = new THREE.Shape(); fd.moveTo(.095, .13); [...DECHIRURE].reverse().forEach(p => fd.lineTo(...p)); fd.lineTo(.095, -.13)
  const reste = pli(1, t2, fg); reste.position.y = .008; const fragment = pli(1, t2, fd); fragment.position.y = .009
  g.userData = { fragment, ancrage: fragment.position.clone() }; return g
}
/** Bouton de manteau, blason en relief. */
export function bouton(type, r = .1) {
  const dess = (fond, trait) => toile(512, 512, (g, w) => { g.fillStyle = fond; g.fillRect(0, 0, w, w); g.strokeStyle = trait; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 214, 0, 7); g.stroke(); blason(g, 256, 256, 178, type, trait) })
  const map = texture(toile(512, 512, (g, w) => { g.drawImage(dess('#8a6a34', '#e8c777'), 0, 0); const q = hasard(9); for (let i = 0; i < 26; i++) { const x = q() * w, y = q() * w, s = 14 + q() * 60, d = g.createRadialGradient(x, y, 0, x, y, s); d.addColorStop(0, 'rgba(14,9,6,.55)'); d.addColorStop(1, 'rgba(14,9,6,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w) } }))
  const face = new THREE.MeshStandardMaterial({ map, bumpMap: new THREE.CanvasTexture(dess('#222', '#fff')), bumpScale: 5, metalness: .75, roughness: .38 }), tranche = new THREE.MeshStandardMaterial({ color: '#7a5a28', metalness: .85, roughness: .45 })
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .94, r * .22, 56), [tranche, face, tranche]); m.rotation.x = Math.PI / 2; m.rotation.order = 'YXZ'; const g = new THREE.Group(); g.add(m); m.rotation.y = 0; face.map.center.set(.5, .5); face.map.rotation = face.bumpMap.rotation = 0; face.bumpMap.center.set(.5, .5); return g
}
/** Terre humide portant l'empreinte : la lampe rasante (uL) révèle le relief. */
export function boue(type, l = .5, h = .7, graine = 1) {
  const W = 512, H = 716, r = hasard(graine)
  const haut = toile(W, H, (g, w, hh) => {
    g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, w, hh)
    for (let i = 0; i < 1500; i++) { const v = r() < .5 ? 0 : 255, q = 2 + r() * 13; g.fillStyle = `rgba(${v},${v},${v},${.02 + r() * .06})`; g.beginPath(); g.ellipse(r() * w, r() * hh, q, q * (.4 + r() * .6), r() * 3, 0, 7); g.fill() }
    const s = toile(w, hh, x => { x.translate(w * .27, hh * .12); semelle(x, w * .46, hh * .76, type, { forme: 'rgba(20,20,20,.62)', motif: 'rgba(215,215,215,.75)' }) }); g.filter = 'blur(2.2px)'; g.drawImage(s, 0, 0); g.filter = 'none'
  })
  const t = new THREE.CanvasTexture(haut); t.anisotropy = 4
  return new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.ShaderMaterial({ transparent: true, uniforms: { m: { value: t }, uL: { value: new THREE.Vector3(.5, .5, .3) }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, f: { value: 1 }, amb: { value: .05 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D m;uniform vec3 uL;uniform vec2 px;uniform float f,amb;varying vec2 v;float H(vec2 p){return texture2D(m,p).r;}
      void main(){vec2 e=px*2.;vec3 n=normalize(vec3((H(v-vec2(e.x,0.))-H(v+vec2(e.x,0.)))*1.5,(H(v-vec2(0.,e.y))-H(v+vec2(0.,e.y)))*1.5,.5));
      vec3 d=vec3(uL.xy-v,uL.z);d.y*=1.4;float q=length(d);vec3 l=d/q;float k=max(dot(n,l),0.)/(1.+q*q*5.);vec3 c=mix(vec3(.13,.082,.045),vec3(.42,.29,.17),H(v));
      float s=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),18.)*.5/(1.+q*q*5.);vec3 o=c*(k*vec3(3.3,2.5,1.6)+amb)+vec3(1.,.8,.5)*s*.35;
      vec2 b=abs(v-.5)*2.;float a=1.-smoothstep(.72,1.,length(pow(b,vec2(2.6)))+(H(v*3.)-.5)*.5);gl_FragColor=vec4(pow(o,vec3(.4545)),a*f);}` }))
}
/** Botte à motif sous la semelle (casque). */
export function botteMarquee(fab, type, couleur) {
  const g = new THREE.Group(), o = fab.objet('botte', { couleur }); g.add(o); o.traverse(m => { if (m.isMesh) m.castShadow = true })
  const d = new THREE.Mesh(new THREE.PlaneGeometry(.12, .3), new THREE.MeshStandardMaterial({ map: texture(toile(256, 640, (x, w, h) => semelle(x, w, h, type, { forme: '#5a4a3a', motif: '#f0dcae' }))), transparent: true, roughness: .9 })); d.rotation.x = Math.PI / 2; d.rotation.z = Math.PI; d.position.set(0, -.002, .06); g.add(d); return g
}
export const idIndice = n => INDICES[n - 1].id
