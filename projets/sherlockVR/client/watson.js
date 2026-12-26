// Watson : dossiers des suspects et quatre zones à observer, en réalité augmentée ou simplement à l'écran.
import * as THREE from 'three'
import FAB from './fabrique.js'
import { creerAffaire, DIFFICULTES, INDICES, TRAITS, CACHETTES } from './enquete.js'
import { portraits } from './piece.js'
import { tiroir, boue } from './objets.js'
import { relier } from './reseau.js'
import { sons, reveiller, basculerSon, estMuet } from './son.js'
const $ = id => document.getElementById(id), url = new URLSearchParams(location.search)
addEventListener('error', e => { $('fondu').classList.remove('parti'); $('fondu').textContent = 'Erreur : ' + e.message })

/* ZONES : nom affiché ; vise = consigne en réalité augmentée ; vu = ce que Watson transmet à Holmes ; echelle = taille en RA (1 = réelle) */
const ZONES = [
  { nom: 'Le bureau', vise: 'une table', echelle: 1, vu: () => 'Le tiroir du bureau est moins profond dedans que dehors. Retournez-le, Holmes.' },
  { nom: 'La bibliothèque', vise: 'une étagère ou une table', echelle: 1, vu: a => `Il manque un livre, et une page a volé ${CACHETTES[a.cachette]}.` },
  { nom: 'La cheminée', vise: 'le sol', echelle: .5, vu: a => `Les cendres sont tièdes, surtout ${a.foyer[0] < 0 ? 'à gauche' : 'à droite'} du foyer.` },
  { nom: 'La fenêtre', vise: 'le sol', echelle: 1, vu: () => 'De la boue fraîche. Éclairez-la de côté pour y lire une semelle.' },
]
const code = /^\d{4}$/.test(url.get('code') || '') ? url.get('code') : String(1000 + Math.floor(Math.random() * 9000)); $('code-salle').textContent = code
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); renderer.domElement.id = 'jeu'; document.body.prepend(renderer.domElement); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.xr.enabled = true
const scene = new THREE.Scene(), fab = FAB.creer(THREE, { qualite: 'basse' }), camera = new THREE.PerspectiveCamera(42, 1, .02, 20); scene.environment = fab.environnement(renderer, 'atelier'); scene.environmentIntensity = .7
const cle = new THREE.DirectionalLight('#ffe0b4', 2.4); cle.position.set(1.4, 2.4, 1.6); const bleu = new THREE.DirectionalLight('#8aa8ff', 1); bleu.position.set(-2, 1, -1.5); scene.add(cle, bleu)
let affaire = null, objets = [], zone = 0, vues = new Set(), trouves = new Set(), rayes = new Set(), fini = false, ra = false, places = [], angle = .5, haut = .5, tetes = {}, difficulte = null
const dire = t => { $('soustitre').textContent = t; $('soustitre').classList.add('on') }

const liaison = relier('ar', code, {
  surEtat: e => { const t = { lie: 'Relié. Holmes peut rejoindre la salle.', perdu: 'Relais injoignable, nouvel essai…', remplace: 'Cette salle est ouverte sur un autre téléphone.' }[e]; $('liaison').textContent = t; if (affaire && e !== 'lie') dire(t) },
  surEvenement: m => {
    if (m.type === 'peer') { $('liaison').textContent = m.present ? 'Holmes est là. Choisissez la difficulté.' : 'Relié. En attente de Holmes.'; if (affaire) dire(m.present ? 'Holmes est en ligne.' : 'Holmes s’est déconnecté.') }
    if (m.type === 'session_seed') { let p; try { p = JSON.parse(m.payload) } catch { return } if (difficulte && (!affaire || affaire.graine !== p.seed)) commencer(p) }
    if (m.type === 'clue_revealed_vr') { const i = INDICES.find(x => x.id === m.clueId); if (i) { trouves.add(i.n); pastilles(); if (!m.rejoue) { sons.indice(); dire(`Holmes a percé un indice : ${i.lieu.toLowerCase()}. Demandez-lui ce qu’il a constaté, puis relisez vos dossiers.`) } } }
    if (m.type === 'all_clues_ready' && !m.rejoue) dire('Les quatre indices sont réunis. Un seul dossier les rassemble tous : lequel ?')
    if (m.type === 'accusation_result') { let r; try { r = JSON.parse(m.payload) } catch { return } if (r.encore) { sons.erreur(); rayes.add(r.accused); return dire(`${r.accused} est innocent. Il reste une accusation : relisez les dossiers avec Holmes.`) } terminer(r) }
  },
})
for (const [k, d] of Object.entries(DIFFICULTES)) { const b = document.createElement('button'); b.innerHTML = `<b>${d.nom}</b><span>${d.texte}</span>`; b.onclick = () => { reveiller(); difficulte = k; liaison.envoyer({ type: 'start_game', difficulty: k, nouvelle: true }); for (const x of $('diff').children) x.setAttribute('aria-pressed', x === b); $('liaison').textContent = 'Ouverture du dossier…' }; $('diff').append(b) }

function construire() {
  for (const o of objets) { scene.remove(o); o.traverse(m => m.geometry?.dispose()) }
  const pose = (g, n, o, x, y, z, ry = 0, rz = 0) => { const q = fab.objet(n, o); q.position.set(x, y, z); q.rotation.set(0, ry, rz); g.add(q); return q }
  const z1 = new THREE.Group(), t = tiroir(fab); t.position.y = .062; z1.add(t)
  const z2 = new THREE.Group(); { const b = fab.constructeur(4, .5); b.boite(fab.mat('bois_sombre', { axe: 'x', planche: 9 }), .7, .024, .26, 0, .012, 0, { r: .005 }); z2.add(b.fin('planche')); pose(z2, 'livre', { pile: 5, graine: 3 }, -.2, .024, 0, .2); pose(z2, 'livre', { pile: 2, graine: 8 }, .2, .024, .01, -.3); pose(z2, 'bougie', {}, .31, .024, -.05); pose(z2, 'parchemin', { graine: 2 }, .02, .026, .02, .5) }
  const z3 = new THREE.Group(); pose(z3, 'cheminee', { allumee: false, matiere: 'marbre_noir' }, 0, 0, -.2); const f = fab.effet('fumee', { rayon: .1, hauteur: .7, nombre: 14, opacite: .28 }); f.position.set(0, .15, .05); z3.add(f)
  const z4 = new THREE.Group(), e = boue('illisible', .36, .5, affaire.graine + 1); e.rotation.x = -Math.PI / 2; e.position.y = .004; e.material.uniforms.uL.value.set(.5, .5, 1.6); e.material.uniforms.amb.value = .2; z4.add(e)
  objets = [z1, z2, z3, z4]; objets.forEach((o, i) => { o.visible = false; o.scale.setScalar(ZONES[i].echelle); scene.add(o) })
}
function commencer(p) {
  affaire = creerAffaire(p.seed, p.difficulty); vues.clear(); trouves.clear(); rayes.clear(); fini = false; zone = 0; places = []; construire(); tetes = portraits(renderer, fab, affaire.suspects, 208)
  $('accueil').hidden = $('fin').hidden = true; $('hud').hidden = false; pastilles(); montrer(0); dire('Touchez l’objet pour l’examiner. Les dossiers des suspects ne sont que chez vous.'); if (!ra) dossiers()
}
function pastilles() { [...$('pieces').children].forEach((e, i) => e.classList.toggle('vu', trouves.has(i + 1))); $('zones').innerHTML = ''; ZONES.forEach((z, i) => { const b = document.createElement('button'); b.textContent = ['i', 'ii', 'iii', 'iv'][i]; b.setAttribute('aria-label', z.nom); b.setAttribute('aria-current', i === zone); if (vues.has(i)) b.className = 'vu'; b.onclick = () => montrer(i); $('zones').append(b) }) }
function montrer(i) { zone = i; if (!ra) { objets.forEach((o, k) => { o.visible = k === i; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1) }); const b = new THREE.Box3().setFromObject(objets[i]), c = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()).length(); vueC.copy(c); vueR = t * (camera.aspect < 1 ? 2.15 : 1.35); angle = .5; haut = i === 3 ? 1.1 : .42 } else if (!places[i]) dire(`${ZONES[i].nom} : visez ${ZONES[i].vise}, puis touchez pour l’installer.`); pastilles() }
const vueC = new THREE.Vector3(); let vueR = 1
function observer() { if (!affaire || fini) return; const t = ZONES[zone].vu(affaire); sons.page(); if (!vues.has(zone)) { vues.add(zone); liaison.envoyer({ type: 'clue_observed_ar', clueId: INDICES[zone].id, payload: t }) } dire(`${t} (transmis à Holmes)`); pastilles() }
function dossiers() {
  if (!affaire) return
  sons.page(); $('carnet').hidden = false; $('rappel').textContent = 'Un seul de ces suspects correspond aux quatre constats de Holmes. Écartez les autres.'
  const s = $('suspects'); s.innerHTML = ''
  for (const p of affaire.suspects) { const d = document.createElement('article'); d.className = 'fiche' + (rayes.has(p.nom) ? ' raye' : ''); d.innerHTML = `<img alt="" src="${tetes[p.nom].toDataURL()}"><div><h3>${p.nom}</h3><small>${p.role}</small></div><ul>${INDICES.map(i => `<li>${TRAITS[i.trait].valeurs[p.traits[i.trait]].dossier}</li>`).join('')}</ul>`; const b = document.createElement('button'); b.className = 'btn creux'; b.textContent = rayes.has(p.nom) ? 'Rétablir' : 'Écarter'; b.onclick = () => { rayes.has(p.nom) ? rayes.delete(p.nom) : rayes.add(p.nom); d.classList.toggle('raye', rayes.has(p.nom)); b.textContent = rayes.has(p.nom) ? 'Rétablir' : 'Écarter' }; const r = document.createElement('div'); r.className = 'rangee'; r.append(b); d.append(r); s.append(d) }
}
function terminer(r) { fini = true; const c = affaire?.suspects.find(s => s.nom === r.culprit); if (!c) return; r.isCorrect ? sons.victoire() : sons.erreur(); const f = $('fin').firstElementChild; f.innerHTML = `<img alt="" src="${tetes[c.nom].toDataURL()}"><h2>${r.isCorrect ? 'Affaire résolue' : 'Le coupable s’est enfui'}</h2><p>${r.isCorrect ? `Holmes a confondu ${c.nom}, grâce à vos dossiers.` : `Holmes a accusé ${r.accused}. C’était ${c.nom}.`}</p><p>${c.mobile}</p><p><button class="btn">Nouvelle affaire</button></p>`; f.querySelector('button').onclick = () => liaison.envoyer({ type: 'start_game', difficulty: affaire.difficulte, nouvelle: true }); $('carnet').hidden = true; $('fin').hidden = false }
$('b-dossiers').onclick = dossiers; $('c-fermer').onclick = () => { $('carnet').hidden = true }; $('b-son').onclick = () => { $('b-son').style.opacity = basculerSon() ? .45 : 1 }; $('b-son').style.opacity = estMuet() ? .45 : 1

/* à l'écran : tourner autour de l'objet, toucher pour examiner */
let tenu = false, x0 = 0, y0 = 0, course = 0; const c = renderer.domElement
c.onpointerdown = e => { c.setPointerCapture(e.pointerId); tenu = true; course = 0; x0 = e.clientX; y0 = e.clientY }; c.onpointermove = e => { if (!tenu) return; const dx = e.clientX - x0, dy = e.clientY - y0; course += Math.abs(dx) + Math.abs(dy); angle -= dx * .008; haut = Math.max(.05, Math.min(1.45, haut + dy * .006)); x0 = e.clientX; y0 = e.clientY }; c.onpointerup = () => { tenu = false; if (course < 9 && !ra) observer() }; c.onpointercancel = () => { tenu = false }

/* réalité augmentée : viser une surface, toucher pour poser, toucher encore pour examiner */
const reticule = new THREE.Mesh(new THREE.RingGeometry(.07, .085, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d8a84e' })); reticule.matrixAutoUpdate = false; reticule.visible = false; scene.add(reticule)
let source = null
const main = renderer.xr.getController(0); scene.add(main)
main.addEventListener('select', () => {
  if (!ra || !affaire || !$('carnet').hidden) return
  if (!places[zone]) { if (!reticule.visible) return; const o = objets[zone]; o.scale.setScalar(ZONES[zone].echelle); o.position.setFromMatrixPosition(reticule.matrix); camera.getWorldPosition(vueC); o.rotation.y = Math.atan2(vueC.x - o.position.x, vueC.z - o.position.z); o.visible = true; places[zone] = true; sons.bois(); return dire('Touchez encore pour examiner.') }
  observer(); const n = ZONES.findIndex((_, i) => !vues.has(i)); if (n >= 0) { zone = n; pastilles(); $('soustitre').textContent += ` Ensuite, ${ZONES[n].nom.toLowerCase()} : visez ${ZONES[n].vise}.` }
})
// Un toucher sur un bouton ne doit pas poser d'objet derrière lui.
for (const s of ['outils', 'zones', 'carnet', 'fin']) $(s).addEventListener('beforexrselect', e => e.preventDefault())
$('b-ar').onclick = async () => {
  if (ra) return renderer.xr.getSession()?.end()
  try {
    const s = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'local-floor'], domOverlay: { root: document.body } })
    renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(s); ra = true; document.body.classList.add('ar'); places = []; objets.forEach(o => { o.visible = false }); $('carnet').hidden = true; $('b-ar').textContent = 'Quitter la RA'; montrer(zone)
    source = await s.requestHitTestSource({ space: await s.requestReferenceSpace('viewer') })
    s.addEventListener('end', () => { ra = false; source = null; reticule.visible = false; document.body.classList.remove('ar'); $('b-ar').textContent = 'Dans ma pièce'; taille(); montrer(zone) })
  } catch (e) { dire('La réalité augmentée n’a pas démarré : ' + e.message) }
}
navigator.xr?.isSessionSupported?.('immersive-ar').then(ok => { $('b-ar').hidden = !ok }).catch(() => {})
const taille = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (affaire && !ra) montrer(zone) }
addEventListener('resize', taille); taille()
renderer.setAnimationLoop((n, frame) => {
  fab.maj(n / 1000)
  if (frame && ra) { const h = source && !places[zone] ? frame.getHitTestResults(source)[0] : null, p = h?.getPose(renderer.xr.getReferenceSpace()); reticule.visible = !!p; if (p) reticule.matrix.fromArray(p.transform.matrix) }
  else { if (!tenu) angle += .0016; camera.position.set(vueC.x + Math.sin(angle) * Math.cos(haut) * vueR, vueC.y + Math.sin(haut) * vueR, vueC.z + Math.cos(angle) * Math.cos(haut) * vueR); camera.lookAt(vueC) }
  renderer.render(scene, camera)
})
$('accueil').hidden = false; $('fondu').classList.add('parti')
if (url.has('test')) window.__watson = { get affaire() { return affaire }, observer, dossiers, montrer, get ra() { return ra } }
