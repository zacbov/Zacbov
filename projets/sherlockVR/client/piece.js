// Le salon du 221B Baker Street, bâti avec la Fabrique. Unités : mètres. La pièce fait 6,4 × 6,4 m, le nord (−z) est face au joueur.
import * as THREE from 'three'
import FAB from './fabrique.js'
import { hasard } from './enquete.js'
import { toile } from './dessins.js'

/* RÉGLAGES DU RENDU
   exposition : luminosité générale (0,8 sombre à 1,6 claire)
   feu        : puissance de la lumière du foyer (0 à 30)
   lune       : lumière froide de la fenêtre (0 à 8)
   lampe      : lampes à pétrole et lustre (0 à 14)
   poussieres : particules en suspension (0 à 500) */
export const RENDU = { exposition: 1.12, feu: 13, lune: 3.2, lampe: 7, poussieres: 220 }
export const DEMI = 3.2, PLAFOND = 3.05

export function construirePiece(renderer, { qualite = 'haute', vr = false } = {}) {
  const scene = new THREE.Scene(), basse = qualite === 'basse'
  scene.background = new THREE.Color('#0b0d14')
  const fab = FAB.creer(THREE, basse ? { qualite: 'basse' } : {})
  scene.environment = fab.environnement(renderer, 'atelier'); scene.environmentIntensity = .5
  const colliders = [], reperes = {}, anims = [], r = hasard(221)
  const ajoute = o => (scene.add(o), o)
  const pose = (nom, opts, x, y, z, ry = 0, solide = true) => {
    const o = fab.objet(nom, opts); o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); o.updateMatrixWorld(true)
    o.traverse(m => { if (m.isMesh) { m.castShadow = !m.material.transparent; m.receiveShadow = true } })
    if (solide) for (const c of o.userData.colliders || []) { const b = new THREE.Box3(new THREE.Vector3(...c.min), new THREE.Vector3(...c.max)).applyMatrix4(o.matrixWorld); if (b.min.y < 1.2) colliders.push(b) }
    return o
  }
  const plan = (w, h, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.receiveShadow = true; scene.add(m); return m }
  const boite = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m }
  const M = (n, o) => fab.mat(n, { espace: 'monde', ...o }), L = DEMI * 2

  /* ---- murs, sol, plafond ---- */
  const papier = M('papier_peint', { couleur: '#5d2a2c', couleur2: '#8a5a36', etat: .5 }), bois = M('bois_sombre', { axe: 'y', planche: .22 }), boisH = M('bois_sombre', { axe: 'x', planche: 9 }), boisZ = M('bois_sombre', { axe: 'z', planche: 9 })
  plan(L, L, M('bois', { couleur: '#6b4326', axe: 'z', planche: .14, etat: .7 }), 0, 0, 0, -Math.PI / 2)
  plan(L, L, M('beton', { couleur: '#a9a08e', etat: .35 }), 0, PLAFOND, 0, Math.PI / 2)
  plan(L, PLAFOND, papier, 0, PLAFOND / 2, -DEMI); plan(L, PLAFOND, papier, 0, PLAFOND / 2, DEMI, 0, Math.PI); plan(L, PLAFOND, papier, -DEMI, PLAFOND / 2, 0, 0, Math.PI / 2)
  // Mur est percé pour la fenêtre (z de −1,05 à 0,35 ; y de 0,85 à 2,55)
  const F = { z: -.35, w: 1.3, y: .85, h: 1.7 }
  const est = (z0, z1, y0, y1) => plan(z1 - z0, y1 - y0, papier, DEMI, (y0 + y1) / 2, (z0 + z1) / 2, 0, -Math.PI / 2)
  est(-DEMI, F.z - F.w / 2, 0, PLAFOND); est(F.z + F.w / 2, DEMI, 0, PLAFOND); est(F.z - F.w / 2, F.z + F.w / 2, 0, F.y); est(F.z - F.w / 2, F.z + F.w / 2, F.y + F.h, PLAFOND)
  for (const s of [-1, 1]) {
    boite(L, .86, .035, bois, 0, .43, s * (DEMI - .018)); boite(L, .05, .07, boisH, 0, .885, s * (DEMI - .035)); boite(L, .13, .06, boisH, 0, .065, s * (DEMI - .03)); boite(L, .1, .09, boisH, 0, PLAFOND - .05, s * (DEMI - .045))
    if (s < 0) boite(.035, .86, L, bois, s * (DEMI - .018), .43, 0); else boite(.035, .82, L, bois, DEMI - .018, .41, 0)
    boite(.07, .05, L, boisZ, s * (DEMI - .035), s < 0 ? .885 : .835, 0); boite(.06, .13, L, boisZ, s * (DEMI - .03), .065, 0); boite(.09, .1, L, boisZ, s * (DEMI - .045), PLAFOND - .05, 0)
  }
  for (const x of [-1.6, 1.6]) boite(.17, .14, L, boisZ, x, PLAFOND - .07, 0)

  /* ---- dehors : Londres sous la pluie ---- */
  const rue = new THREE.CanvasTexture(toile(1024, 768, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#0d1526'); d.addColorStop(.55, '#31405a'); d.addColorStop(1, '#1a2130'); g.fillStyle = d; g.fillRect(0, 0, w, h)
    for (let c = 0; c < 3; c++) { g.fillStyle = ['#26334a', '#182235', '#0d1420'][c]; let x = -20; while (x < w) { const l = 60 + r() * 90, t = h * (.34 + c * .1) + r() * 60; g.fillRect(x, t, l, h); g.fillRect(x + l * .2, t - 34, 14, 40); g.fillRect(x + l * .6, t - 26, 14, 30); g.save(); g.fillStyle = 'rgba(255,190,96,.75)'; for (let i = 0; i < 5; i++) if (c && r() < .4) g.fillRect(x + 10 + r() * (l - 26), t + 24 + r() * 160, 9, 14); g.restore(); x += l + 4 } }
    const b = (x, y, q) => { const e = g.createRadialGradient(x, y, 0, x, y, q); e.addColorStop(0, 'rgba(255,214,140,1)'); e.addColorStop(.12, 'rgba(255,186,96,.65)'); e.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h) }
    b(300, 430, 210); b(760, 470, 150); g.fillStyle = '#0a0d13'; g.fillRect(296, 440, 9, 330); g.fillRect(757, 478, 6, 300)
  })); rue.colorSpace = THREE.SRGBColorSpace
  plan(5.2, 3.9, new THREE.MeshBasicMaterial({ map: rue, fog: false }), DEMI + 1.6, 1.7, F.z, 0, -Math.PI / 2)
  const eclair = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.9), new THREE.MeshBasicMaterial({ color: '#b9ccff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); eclair.position.set(DEMI + 1.58, 1.7, F.z); eclair.rotation.y = -Math.PI / 2; scene.add(eclair)
  const eau = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){float a=0.;for(int i=0;i<3;i++){float k=float(i);vec2 p=v*vec2(16.+k*9.,4.+k*2.);p.y+=t*(.35+k*.22)+h(vec2(floor(p.x),k))*9.;vec2 q=fract(p)-.5;float n=h(floor(p)+k);float d=length(q*vec2(1.5,.55)+vec2((n-.5)*.7,0.));a+=smoothstep(.16*n,.04*n,d)*.5+smoothstep(.05,0.,abs(q.x+(n-.5)*.7))*smoothstep(-.1,.5,q.y)*.16*n;}
      gl_FragColor=vec4(.72,.82,1.,a*.6);}` })
  plan(F.w, F.h, eau, DEMI + .03, F.y + F.h / 2, F.z, 0, -Math.PI / 2).receiveShadow = false
  anims.push(t => { eau.uniforms.t.value = t })
  reperes.fenetre = pose('fenetre', { largeur: F.w, hauteur: F.h, rideaux: true, couleur: '#4a1d22' }, DEMI, F.y, F.z, -Math.PI / 2, false)

  /* ---- mobilier ---- */
  reperes.biblio = pose('bibliotheque', { graine: 3, largeur: 1.5, hauteur: 2.35 }, -.62, 0, -DEMI + .22); pose('bibliotheque', { graine: 8, largeur: 1.5, hauteur: 2.35 }, .98, 0, -DEMI + .22)
  reperes.bureau = pose('bureau', { graine: 2 }, vr ? 1.7 : 1.35, 0, vr ? -2.1 : -1.62, vr ? 0 : -.16)
  reperes.cheminee = pose('cheminee', { matiere: 'marbre_noir', graine: 4 }, -DEMI, 0, -.2, Math.PI / 2)
  reperes.horloge = pose('horloge', { heure: 11.6 }, -2.55, 0, -2.75, Math.PI / 4)
  reperes.fauteuil = pose('fauteuil', { couleur: '#5a1f22', matiere: 'cuir' }, -1.72, 0, .98, -Math.PI * .78)
  pose('fauteuil', { couleur: '#2b3a2c', matiere: 'velours', graine: 5 }, -1.78, 0, -1.42, -Math.PI * .27)
  reperes.globe = pose('globe', {}, 2.55, 0, -2.55, .6)
  pose('tapis', { largeur: 2.7, longueur: 3.5, couleur: '#5a1a20', couleur2: '#b08a4a' }, -.1, .004, -.1, 0, false)
  { // Porte à panneaux, chambranle et bouton de laiton
    const b = fab.constructeur(9, .5), bo = fab.mat('bois_sombre', { axe: 'y', planche: 9 }), cl = fab.mat('bois', { couleur: '#4a2c18', axe: 'y', planche: 9 }), la = fab.mat('laiton')
    b.boite(cl, .92, 2.1, .045, 0, 1.05, .02, { r: .004 }); for (const [y, h] of [[.52, .62], [1.5, .92]]) for (const x of [-.21, .21]) { b.boite(bo, .32, h, .02, x, y, .046, { r: .012 }); b.boite(cl, .24, h - .1, .02, x, y, .058, { r: .014 }) }
    for (const s of [-1, 1]) b.boite(bo, .11, 2.2, .09, s * .515, 1.1, .03, { r: .012 }); b.boite(bo, 1.22, .14, .1, 0, 2.2, .035, { r: .012 }); b.boite(bo, 1.32, .04, .14, 0, 2.29, .05, { r: .01 }); b.sphere(la, .032, -.37, 1.02, .1, { seg: 16 }); b.cyl(la, .022, .05, -.37, 1.02, .065, { vers: 'z+' }); b.boite(la, .05, .16, .006, -.37, .99, .046, { r: .003 })
    const o = b.fin('porte'); o.position.set(-.9, 0, DEMI - .02); o.rotation.y = Math.PI; o.traverse(m => { m.receiveShadow = true }); scene.add(o)
  }
  const tb = pose('table_banquet', { longueur: 1.5 }, 2.35, 0, 1.95, Math.PI / 2), H = tb.userData.taille[1]
  pose('alambic', { feu: true }, 2.45, H, 1.6, -1.9, false); pose('microscope', {}, 2.2, H, 2.2, -1.2, false)
  for (let i = 0; i < 6; i++) pose('flacon', { graine: i, forme: ['flacon', 'fiole', 'erlenmeyer', 'eprouvette', 'ballon', 'becher'][i], couleur: ['#3d7a4a', '#8a3a2a', '#c9a12a', '#355c8a', '#6a3a7a', '#b8c4c8'][i] }, 2.6 - (i % 2) * .17, H, 1.95 + i * .1, i, false)
  pose('chaise', { graine: 2 }, 1.55, 0, 2.05, 1.2)
  const by = .765, B = reperes.bureau.position
  reperes.lampe = pose('lampe_petrole', { allumee: true }, B.x + .56, by, B.z - .16, 0, false); pose('livre', { pile: 4, graine: 6 }, B.x - .55, by, B.z - .12, .4, false); pose('loupe', {}, B.x + .2, by + .01, B.z + .14, .7, false); pose('pipe', {}, B.x - .2, by + .015, B.z + .02, 1.9, false)
  pose('chandelier', { branches: 3, allumee: true }, -DEMI + .24, 1.16, .32, 0, false); pose('crane', {}, -DEMI + .25, 1.16, -.72, 1.4, false); pose('bougie', {}, -DEMI + .24, 1.16, -.3, 0, false)
  pose('cadre', { contenu: 'portrait', graine: 3 }, -DEMI + .02, 2.02, -.2, Math.PI / 2, false); pose('cadre', { contenu: 'portrait', graine: 9, largeur: .5, hauteur: .65 }, 1.7, 1.75, DEMI - .02, Math.PI, false); pose('cadre', { contenu: 'miroir', largeur: .6, hauteur: .8 }, .9, 1.7, DEMI - .02, Math.PI, false)
  pose('lustre', { bougies: 6, rayon: .42, chute: .75 }, 0, PLAFOND, .25, 0, false)
  // Désordre du cambriolage
  ;[[-.95, -2.35], [-.3, -2.1], [.25, -2.5], [-.65, -1.75], [.5, -2.05]].forEach(([x, z], i) => { const l = pose('livre', { pile: 1 + i % 2, graine: 20 + i, couleur: '#5a2a22' }, x, .012, z, i * 1.3, false); if (i % 2) { l.rotation.z = .28; l.position.y = .03 } })
  for (let i = 0; i < 7; i++) pose('parchemin', { graine: i }, .4 + r() * 1.7, .012, -.9 + r() * 1.1, r() * 6, false)

  /* « V.R. » tiré au revolver dans le mur (Le Rituel des Musgrave) */
  const trous = new THREE.CanvasTexture(toile(512, 256, g => { for (const [x, y] of [[60, 40], [72, 75], [84, 110], [96, 145], [108, 180], [120, 145], [132, 110], [144, 75], [156, 40], [250, 40], [250, 75], [250, 110], [250, 145], [250, 180], [285, 38], [318, 50], [326, 80], [312, 106], [282, 114], [300, 140], [318, 162], [336, 184], [196, 184], [372, 184]]) { const a = x + r() * 6, b = y + r() * 6; g.fillStyle = 'rgba(214,196,160,.8)'; g.beginPath(); for (let k = 0; k < 9; k++) { const q = 9 + r() * 5; g.lineTo(a + Math.cos(k * .7) * q, b + Math.sin(k * .7) * q) } g.fill(); g.fillStyle = '#120b08'; g.beginPath(); g.arc(a, b, 5.4, 0, 7); g.fill() } })); trous.colorSpace = THREE.SRGBColorSpace
  plan(1.1, .55, new THREE.MeshStandardMaterial({ map: trous, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), 2.35, 1.95, -DEMI + .012)

  /* ---- lumières : nombre fixe, jamais modifié en jeu ---- */
  scene.add(new THREE.HemisphereLight('#a9a4b4', '#5a3a22', 1.15))
  const feu = new THREE.PointLight('#ff8a3c', RENDU.feu, 9, 1.7); feu.position.set(-2.45, .62, -.2); scene.add(feu)
  const lustre = new THREE.SpotLight('#ffd09a', RENDU.lampe * 7, 8, 1.42, .8, 1.5); lustre.position.set(0, 2.55, .25); lustre.target.position.set(0, 0, -.4); scene.add(lustre, lustre.target)
  const lampe = new THREE.PointLight('#ffbe72', RENDU.lampe * .55, 4.5, 1.8); lampe.position.set(B.x + .56, 1.12, B.z - .16); scene.add(lampe)
  const lune = new THREE.SpotLight('#8fb0ff', RENDU.lune * 14, 11, .5, .6, 1.2); lune.position.set(DEMI + 1.4, 3.1, F.z - .7); lune.target.position.set(.4, 0, .4); scene.add(lune, lune.target)
  if (!basse) { for (const [l, t] of [[lustre, 1024], [lune, 1024]]) { l.castShadow = true; l.shadow.mapSize.set(t, t); l.shadow.bias = -.0008; l.shadow.normalBias = .025; l.shadow.camera.near = .3 } if (!vr) { feu.castShadow = true; feu.shadow.mapSize.set(512, 512); feu.shadow.bias = -.004; feu.shadow.normalBias = .04; feu.shadow.camera.near = .35 } }

  /* ---- rayon de lune et poussières ---- */
  const N = basse ? 80 : RENDU.poussieres, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([(Math.random() - .5) * 5.6, Math.random() * 2.7, (Math.random() - .5) * 5.6], i * 3)
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const grain = new THREE.CanvasTexture(toile(32, 32, g => { const d = g.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32) }))
  const poussiere = ajoute(new THREE.Points(pg, new THREE.PointsMaterial({ map: grain, color: '#ffdca0', size: .014, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })))
  const rayon = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1.15, 3.6, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;varying vec3 n,w;void main(){v=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);w=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 v;varying vec3 n,w;void main(){float f=pow(abs(dot(normalize(n),normalize(w))),2.);gl_FragColor=vec4(.42,.55,.9,f*smoothstep(0.,.35,v.y)*smoothstep(1.,.75,v.y)*.05);}' }))
  rayon.position.set(1.75, 1.3, -.1); rayon.lookAt(DEMI + 1.4, 3.1, F.z - .7); rayon.rotateX(Math.PI / 2); scene.add(rayon)

  const orage = { t: 14, f: 0 }
  anims.push((t, dt) => {
    feu.intensity = RENDU.feu * (.82 + .13 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + .09 * Math.sin(t * 23)); feu.position.z = -.2 + Math.sin(t * 7) * .02
    lampe.intensity = RENDU.lampe * .55 * (.96 + .04 * Math.sin(t * 11))
    reperes.horloge.userData.parties.balancier.rotation.z = .12 * Math.sin(t * Math.PI)
    poussiere.rotation.y = t * .012; poussiere.position.y = Math.sin(t * .15) * .06
    orage.t -= dt; if (orage.t < 0) { orage.t = 22 + Math.random() * 25; orage.f = 1; orage.cb?.() }
    if (orage.f > 0) { orage.f = Math.max(0, orage.f - dt * 1.7); const k = orage.f * (.5 + .5 * Math.sin(orage.f * 40)); eclair.material.opacity = k * .6; lune.intensity = RENDU.lune * (14 + 90 * k) }
  })
  return { scene, fab, colliders, reperes, orage, pose, maj(t, dt) { fab.maj(t); for (const a of anims) a(t, dt) } }
}

/** Portraits des suspects, rendus une fois avec les personnages de la Fabrique (URL d'image par nom). */
export function portraits(renderer, fab, suspects, taille = 224) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#2c261d'); s.environment = fab.environnement(renderer, 'studio'); s.environmentIntensity = .16
  const l = new THREE.DirectionalLight('#fff0d8', 1.15); l.position.set(1.6, 2.2, 2.5); const l2 = new THREE.DirectionalLight('#a8b8ff', .7); l2.position.set(-2, 1.4, -1); s.add(l, l2)
  const cam = new THREE.PerspectiveCamera(20, 1, .1, 10), rt = new THREE.WebGLRenderTarget(taille, taille, { colorSpace: THREE.SRGBColorSpace, samples: 4 }), px = new Uint8Array(taille * taille * 4), out = {}
  const tm = renderer.toneMapping, xr = renderer.xr.enabled; renderer.toneMapping = THREE.NoToneMapping; renderer.xr.enabled = false
  suspects.forEach((p, i) => {
    const o = fab.objet(p.sexe, { graine: i + 3, ...p.apparence }); s.add(o); fab.animer(o, 'repos', i * 1.7); o.rotation.y = -.32 + (i % 3) * .3; o.updateMatrixWorld(true)
    const tete = o.userData.os.tete.getWorldPosition(new THREE.Vector3()); cam.position.set(0, tete.y + .06, 1.72); cam.lookAt(0, tete.y + .025, 0)
    renderer.setRenderTarget(rt); renderer.render(s, cam); renderer.readRenderTargetPixels(rt, 0, 0, taille, taille, px); renderer.setRenderTarget(null)
    out[p.nom] = toile(taille, taille, g => { const im = g.createImageData(taille, taille); for (let y = 0; y < taille; y++) im.data.set(px.subarray((taille - 1 - y) * taille * 4, (taille - y) * taille * 4), y * taille * 4); for (let k = 0; k < im.data.length; k += 4) { const lin = v => { v /= 255; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) }, q = (lin(im.data[k]) * .3 + lin(im.data[k + 1]) * .59 + lin(im.data[k + 2]) * .11); im.data[k] = Math.min(255, q * 1.07 + 14); im.data[k + 1] = q * .93 + 6; im.data[k + 2] = q * .74; im.data[k + 3] = 255 } g.putImageData(im, 0, 0) })
    s.remove(o); o.traverse(m => m.geometry?.dispose()); o.userData.squelette?.dispose()
  })
  rt.dispose(); renderer.toneMapping = tm; renderer.xr.enabled = xr
  return out
}
