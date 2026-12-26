// Holmes : le même salon à l'écran (souris, doigt, clavier, manette) et dans le casque (WebXR). Seul, ou à deux avec Watson.
import * as THREE from 'three'
import { creerAffaire, compatibles, preuve, rang, DIFFICULTES, INDICES, TRAITS, CACHETTES } from './enquete.js'
import { construirePiece, portraits, RENDU, DEMI } from './piece.js'
import { creerExamen } from './examen.js'
import { creerImage, qualiteConseillee, QUALITES } from './image.js'
import { creerPalais } from './casque.js'
import { boue } from './objets.js'
import { relier } from './reseau.js'
import { sons, ambiance, reveiller, basculerSon, estMuet } from './son.js'

/* RÉGLAGES DU JOUEUR
   yeux : hauteur du regard (m) ; marche : vitesse (m/s) ; regard : sensibilité (0,002 lent à 0,006 vif) ; champ : angle de vue */
const JOUEUR = { yeux: 1.62, marche: 1.75, regard: .0034, champ: 62, rayon: .24 }
const $ = id => document.getElementById(id), url = new URLSearchParams(location.search)
const lire = (k, d) => { try { return localStorage.getItem('sherlock.' + k) ?? d } catch { return d } }, ecrire = (k, v) => { try { localStorage.setItem('sherlock.' + k, v) } catch { /* rien */ } }

addEventListener('error', e => { const f = $('fondu'); f.classList.remove('parti'); f.textContent = 'Le jeu a rencontré une erreur : ' + e.message })
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.domElement.id = 'jeu'; document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor')
let qualite = url.get('q') || lire('qualite', ''); if (!QUALITES[qualite]) qualite = qualiteConseillee(renderer)
const casqueSeul = /OculusBrowser|Quest/i.test(navigator.userAgent)
const piece = construirePiece(renderer, { qualite: casqueSeul ? 'basse' : qualite, vr: casqueSeul }), { scene, fab, reperes, colliders } = piece
const camera = new THREE.PerspectiveCamera(JOUEUR.champ, innerWidth / innerHeight, .05, 30); camera.rotation.order = 'YXZ'; const socle = new THREE.Group(); socle.add(camera); scene.add(socle)
const image = creerImage(renderer, scene, camera, qualite, RENDU.exposition)

/* ============ état ============ */
let affaire = null, mode = 'accueil', duo = false, liaison = null, trouves = [], page = 0, erreurs = 0, aides = 0, essais = 0, debut = 0, fini = false, tetes = {}, rayes = new Set(), fuis = new Set(), difficulte = lire('difficulte', 'normal'); if (!DIFFICULTES[difficulte]) difficulte = 'normal'
const etat = { get affaire() { return affaire }, get trouves() { return trouves }, get duo() { return duo }, get fini() { return fini }, get tetes() { return tetes }, get essais() { return essais }, finA: 0 }
let stMin = 0
const inse = t => t.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
function dire(qui, texte, duree) { texte = inse(texte); const s = $('soustitre'); s.innerHTML = ''; if (qui) { const b = document.createElement('b'); b.textContent = qui; s.append(b) } s.append(texte); s.classList.add('on'); clearTimeout(stMin); stMin = setTimeout(() => s.classList.remove('on'), duree || 2600 + texte.length * 52); palais.dire(texte) }

const examen = creerExamen(renderer, fab, {
  consigne: t => { $('consigne').textContent = inse(t) },
  chaleur: k => { $('chaleur').style.opacity = k ? 1 : 0; $('chaleur').firstElementChild.style.transform = `scaleX(${k})` },
  choix: (l, fn) => { const c = $('choix'); c.innerHTML = ''; for (const o of l) { const b = document.createElement('button'), i = new Image(); i.src = o.image.toDataURL(); i.alt = ''; b.append(i, o.nom); b.onclick = () => fn(o.id, b); c.append(b) } },
})
const palais = creerPalais({ renderer, scene, socle, camera, fab, etat, trouver: n => trouver(n, true), accuser: n => accuser(n), dire: (q, t) => dire(q, t), rejouer: () => $('f-re')?.click() })

/* ============ points d'intérêt ============ */
const V = (x, y, z) => new THREE.Vector3(x, y, z), B = reperes.bureau.position
const CACHES = [V(-1.42, .1, .72), V(2.36, .1, -2.16), V(-2.1, .1, -2.42)]
const lieux = [
  { n: 1, nom: 'Le tiroir forcé du bureau', p: V(B.x, .72, B.z + .42), pied: V(B.x - .05, 0, B.z + 1.05) },
  { n: 2, nom: 'Un livre mutilé', p: V(-.62, 1.12, -2.72), pied: V(-.6, 0, -1.75) },
  { n: 2, page: 1, nom: 'Un fragment de page', p: CACHES[0], pied: V(-.9, 0, .1) },
  { n: 3, nom: 'Les cendres tièdes', p: V(-2.72, .26, -.2), pied: V(-1.72, 0, -.2) },
  { n: 4, nom: 'Une trace sous la fenêtre', p: V(2.62, .06, -.35), pied: V(1.85, 0, -.3) },
  { conseil: 1, nom: 'Le docteur Watson', p: V(.12, 1.35, 2.38), pied: V(.12, 0, 1.1) },
]
const marque = new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#ffdf9a'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.stroke(); g.fillStyle = '#ffdf9a'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); return c })())
for (const l of lieux) { l.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: marque, transparent: true, opacity: 0, depthTest: false, toneMapped: false })); l.s.position.copy(l.p); if (l.conseil) l.s.position.y = 1.98; l.s.scale.setScalar(.1); scene.add(l.s) }
const livre = piece.pose('grimoire', { ouvert: true, couleur: '#5a2420' }, -.62, .98, -2.74, 0, false); livre.rotation.x = .3
const feuille = piece.pose('parchemin', { graine: 40 }, 0, .03, 0, .7, false)
let trace = null
const watson = fab.objet('detective', { graine: 12, couleur: '#4a3a2a', cheveux: '#5a3c22' }); watson.position.set(.12, 0, 2.4); watson.rotation.y = Math.PI; watson.traverse(m => { m.castShadow = true }); scene.add(watson)
const visible = l => !fini && (l.conseil ? !duo : l.page ? !page : !trouves.includes(l.n))

/* ============ déroulé ============ */
function commencer(graine, d, enDuo) {
  affaire = creerAffaire(graine, d); duo = enDuo; trouves = []; page = 0; erreurs = aides = 0; essais = affaire.essais; fini = false; rayes = new Set(); fuis = new Set(); debut = performance.now()
  tetes = portraits(renderer, fab, affaire.suspects); image.taille()
  lieux[2].p.copy(CACHES[affaire.cachette]); lieux[2].s.position.copy(lieux[2].p).setY(.22); lieux[2].pied.copy([V(-.75, 0, .1), V(1.75, 0, -1.2), V(-1.25, 0, -1.9)][affaire.cachette]); feuille.position.set(lieux[2].p.x, .02, lieux[2].p.z); feuille.visible = true; watson.visible = !duo
  if (trace) { scene.remove(trace); trace.geometry.dispose(); trace.material.dispose() } trace = boue(affaire.preuves.semelle, .36, .5, affaire.graine); trace.rotation.set(-Math.PI / 2, 0, 1.1); trace.position.set(2.62, .014, -.35); trace.material.uniforms.uL.value.set(1.4, .9, .5); trace.material.uniforms.amb.value = .12; scene.add(trace)
  palais.preparer(); $('accueil').hidden = $('fin').hidden = $('preuve').hidden = $('carnet').hidden = true; examen.fermer(); $('examen').hidden = true; $('hud').hidden = false; mode = 'jeu'; pastilles()
  pos.set(.1, 0, 1.75); lacet = 0; tangage = -.06; cible = null; glisse = null
  dire(duo ? 'Holmes' : 'Watson', duo ? 'Watson a les dossiers des suspects ; moi, la scène du crime. Parlons-nous.' : 'La fenêtre a cédé, Holmes. Je n’ai touché à rien. Les dossiers des suspects sont dans votre carnet.', 7000)
}
function pastilles() { [...$('pieces').children].forEach((e, i) => e.classList.toggle('vu', trouves.includes(i + 1))) }
function trouver(n, casque) {
  if (trouves.includes(n) || fini) return
  trouves.push(n); pastilles(); sons.indice()
  const i = INDICES[n - 1], p = preuve(affaire, n)
  liaison?.envoyer({ type: 'clue_revealed_vr', clueId: i.id, isRedHerring: false, payload: 'Demande-lui ce qu’il a constaté.' })
  if (trouves.length === 4) liaison?.envoyer({ type: 'all_clues_ready' })
  if (casque) { dire('Holmes', p.preuve, 9000); if (trouves.length === 4) palais.accusation() } else setTimeout(() => montrerPreuve(n), n === 3 ? 700 : 350)
  palais.actualiser()
}
const LETTRE = a => `Je tiens le carnet. Venez au ${a.adresse}, comme convenu, et brûlez ce billet.`
function montrerPreuve(n) {
  const i = INDICES[n - 1], p = preuve(affaire, n), f = $('preuve').firstElementChild
  f.innerHTML = `<h2>${i.titre}</h2>${n === 1 ? `<p class="lettre ${affaire.preuves.ecriture}">${LETTRE(affaire)}</p>` : ''}${n === 2 ? '<p>Dans la marge, à l’encre rouge : « Rendez-vous comme convenu. » Le coupable a manipulé cette page.</p>' : ''}<p class="deduit">${p.preuve}</p><p><button class="btn">Noter dans le carnet</button></p>`
  $('preuve').hidden = false; mode = 'preuve'; const b = f.querySelector('button'); b.focus()
  b.onclick = () => {
    $('preuve').hidden = true; fermerExamen(); sons.page(); const r = compatibles(affaire, trouves).length
    if (trouves.length === 4) dire('Holmes', duo ? 'J’ai les quatre faits. Watson, lequel de vos suspects les réunit tous ?' : 'Quatre faits, un seul nom. Ouvrons le carnet.')
    else if (!duo) dire('Watson', r === 1 ? 'Voilà qui ne laisse guère de doute… mais vérifions le reste.' : `Cela laisse ${r} suspects sur ${affaire.suspects.length}, si je compte bien.`)
  }
}
const MOTS = { 1: 'Le tiroir du bureau a été refermé de travers. À votre place, je regarderais dessous.', 3: 'On a voulu brûler quelque chose. Les cendres, au bord du foyer, ont été remuées.', 4: 'La pluie est entrée par la fenêtre. Approchez une lampe du sol.' }
function conseil() { const r = [1, 2, 3, 4].filter(n => !trouves.includes(n)); if (!r.length) return dire('Watson', 'Vous avez tout vu. Il ne reste qu’à comparer les dossiers et à accuser.'); aides++; const n = r[0]; dire('Watson', n === 2 ? (page ? 'Vous avez le fragment : il doit venir du livre abîmé, sur le lutrin de la bibliothèque.' : `Un livre est déchiré. La page a peut-être glissé ${CACHETTES[affaire.cachette]}.`) : MOTS[n]) }
function agir(l) {
  if (!visible(l)) return
  if (l.conseil) return conseil()
  if (l.page) { page = 1; feuille.visible = false; sons.page(); dire('Holmes', 'Un fragment de page, déchiré à la hâte. Reste à trouver le livre.'); return }
  if (l.n === 2 && !page) return dire('Holmes', 'Une page a été arrachée. Le morceau n’a pas dû aller loin.')
  mode = 'examen'; $('examen').hidden = false; $('hud').hidden = true; sons.bois(); examen.ouvrir(l.n, affaire, trouver)
}
function fermerExamen() { examen.fermer(); $('examen').hidden = true; $('hud').hidden = false; mode = 'jeu' }
$('fermer').onclick = () => { if (!examen.trouve) { fermerExamen(); sons.prendre() } }

/* ============ carnet et accusation ============ */
function ouvrirCarnet() {
  if (mode !== 'jeu') return
  mode = 'carnet'; sons.page(); $('carnet').hidden = false
  $('constats').innerHTML = INDICES.map(i => { const v = trouves.includes(i.n); return `<div class="${v ? 'vu' : ''}"><b>${i.lieu}</b>${v ? preuve(affaire, i.n).court : 'Rien encore'}</div>` }).join('')
  const s = $('suspects'); s.innerHTML = ''
  for (const p of affaire.suspects) {
    const d = document.createElement('article'); d.className = 'fiche' + (rayes.has(p.nom) || fuis.has(p.nom) ? ' raye' : '')
    d.innerHTML = `<img alt="" src="${tetes[p.nom].toDataURL()}"><div><h3>${p.nom}</h3><small>${p.role}</small></div>` + (duo ? '<ul><li>Dossier entre les mains de Watson.</li></ul>' : `<ul>${INDICES.map(i => `<li>${TRAITS[i.trait].valeurs[p.traits[i.trait]].dossier}</li>`).join('')}</ul>`)
    const r = document.createElement('div'); r.className = 'rangee'
    if (fuis.has(p.nom)) r.innerHTML = '<span class="fui">Innocenté</span>'
    else { const a = document.createElement('button'), b = document.createElement('button'); a.className = 'btn creux'; a.textContent = rayes.has(p.nom) ? 'Rétablir' : 'Écarter'; a.onclick = () => { rayes.has(p.nom) ? rayes.delete(p.nom) : rayes.add(p.nom); d.classList.toggle('raye', rayes.has(p.nom)); a.textContent = rayes.has(p.nom) ? 'Rétablir' : 'Écarter'; sons.survol() }
      b.className = 'btn'; b.textContent = 'Accuser'; let sur = 0; b.onclick = () => { if (!sur) { sur = 1; b.textContent = trouves.length < 4 ? `Sûr ? ${4 - trouves.length} indice${trouves.length < 3 ? 's' : ''} manque${trouves.length < 3 ? 'nt' : ''}` : 'Confirmer l’accusation'; setTimeout(() => { sur = 0; b.textContent = 'Accuser' }, 4000); return } $('carnet').hidden = true; mode = 'jeu'; accuser(p.nom) }; r.append(a, b) }
    d.append(r); s.append(d)
  }
  $('c-fermer').focus()
}
$('b-carnet').onclick = ouvrirCarnet; $('c-fermer').onclick = () => { $('carnet').hidden = true; mode = 'jeu' }
function accuser(nom) {
  if (fini || fuis.has(nom)) return null
  const juste = nom === affaire.coupable; essais--
  if (!juste) erreurs++
  if (!juste && essais > 0) { fuis.add(nom); sons.erreur(); dire('Watson', `${nom} a un alibi solide, Holmes. Lestrade ne nous accordera qu’une accusation de plus.`, 7000); liaison?.envoyer({ type: 'accusation_result', payload: JSON.stringify({ accused: nom, isCorrect: false, encore: essais }) }); return false }
  fini = true; etat.finA = performance.now(); juste ? sons.victoire() : sons.erreur()
  liaison?.envoyer({ type: 'accusation_result', payload: JSON.stringify({ accused: nom, culprit: affaire.coupable, isCorrect: juste }) })
  const c = affaire.suspects.find(s => s.nom === affaire.coupable), t = Math.round((performance.now() - debut) / 1000), g = rang({ secondes: t, erreurs, aides }), f = $('fin').firstElementChild
  f.innerHTML = `<img alt="" src="${tetes[c.nom].toDataURL()}"><h2>${juste ? 'Affaire résolue' : 'Le coupable s’est enfui'}</h2><p>${juste ? `${c.nom} pâlit, puis sourit. « Bien joué, monsieur Holmes. »` : `Vous avez accusé ${nom}. Pendant ce temps, ${c.nom} quittait Londres avec le carnet.`}</p><p>${c.mobile}</p><p class="rang">${juste ? g.titre : 'Affaire classée sans suite'}<br>Temps : ${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')} · Fausses accusations : ${erreurs} · Aides de Watson : ${aides}${juste ? `<br>Note : ${g.points} sur 100` : ''}</p><p class="rangee"><button class="btn" id="f-re">Nouvelle affaire</button><button class="btn creux" id="f-ac" style="color:#2a1c12;background:none">Accueil</button></p>`
  $('f-re').onclick = () => { if (duo) { liaison.envoyer({ type: 'start_game', difficulty: affaire.difficulte, nouvelle: true }); return } commencer(Math.random() * 1e6 | 0, affaire.difficulte, false) }; $('f-ac').onclick = () => location.reload()
  setTimeout(() => { if (!renderer.xr.isPresenting) { $('fin').hidden = false; mode = 'fin' } }, 900)
  if (renderer.xr.isPresenting) { mode = 'fin'; $('fin').hidden = false; dire('', juste ? `Affaire résolue : ${c.nom}. ${c.mobile}` : `Ce n’était pas ${nom}, mais ${c.nom}. ${c.mobile}`, 60000); setTimeout(() => { if (fini && renderer.xr.isPresenting) palais.dire('Pressez la gâchette pour une nouvelle affaire.') }, 9000) }
  return juste
}

/* ============ accueil ============ */
for (const [k, d] of Object.entries(DIFFICULTES)) { const b = document.createElement('button'); b.innerHTML = `<b>${d.nom}</b><span>${d.texte}</span>`; b.setAttribute('aria-pressed', k === difficulte); b.onclick = () => { difficulte = k; ecrire('difficulte', k); for (const x of $('diff').children) x.setAttribute('aria-pressed', x === b) }; $('diff').append(b) }
const graineUrl = url.get('graine')
const demarrer = () => { reveiller(); ambiance(); commencer(graineUrl !== null ? +graineUrl : Math.random() * 1e6 | 0, difficulte, false) }
$('solo').onclick = demarrer
$('duo').onclick = () => {
  const c = $('code').value.trim(); if (!/^\d{4}$/.test(c)) { $('code').style.outline = '3px solid var(--sang)'; $('code').focus(); return }
  reveiller(); ambiance(); $('duo').textContent = 'Connexion…'; liaison?.fermer()
  liaison = relier('vr', c, { surEtat: e => { if (e === 'lie') { $('duo').textContent = 'En attente de Watson…'; if (mode !== 'accueil') dire('', 'Liaison rétablie.') } else if (e === 'perdu') { if (mode === 'accueil') $('duo').textContent = 'Relais injoignable, nouvel essai…'; else dire('', 'Liaison perdue avec Watson, nouvel essai…') } else dire('', 'Un autre Holmes a pris votre place dans cette salle.', 9000) }, surEvenement })
}
$('code').onkeydown = e => { if (e.key === 'Enter') $('duo').click() }
function surEvenement(m) {
  if (m.type === 'session_seed') { let p; try { p = JSON.parse(m.payload) } catch { return } if (!affaire || affaire.graine !== p.seed || !duo) commencer(p.seed, p.difficulty, true) }
  else if (m.rejoue && m.de === 'vr') { const i = INDICES.find(x => x.id === m.clueId); if (m.type === 'clue_revealed_vr' && i && !trouves.includes(i.n)) { trouves.push(i.n); if (i.n === 2) { page = 1; feuille.visible = false } pastilles(); palais.actualiser(); if (trouves.length === 4) palais.accusation() } }
  else if (m.type === 'clue_observed_ar' || m.type === 'clue_detail_ar') dire('Watson', String(m.payload || '').slice(0, 300))
  else if (m.type === 'peer' && mode !== 'accueil') dire('', m.present ? 'Watson est en ligne.' : 'Watson s’est déconnecté.')
}
$('b-son').onclick = () => { $('b-son').style.opacity = basculerSon() ? .45 : 1 }; $('b-son').style.opacity = estMuet() ? .45 : 1
$('b-qual').onclick = () => { const l = Object.keys(QUALITES); qualite = l[(l.indexOf(qualite) + 1) % l.length]; ecrire('qualite', qualite); image.regler(qualite); dire('', `Image : ${QUALITES[qualite].nom.toLowerCase()}`, 1500) }

/* ============ casque ============ */
async function entrerVR() {
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] })
    s.addEventListener('end', () => { palais.sortir(); for (const l of lieux) l.s.visible = true; image.taille(); if (fini) { mode = 'fin'; $('fin').hidden = false } })
    socle.position.set(0, 0, .55); socle.rotation.set(0, 0, 0); await renderer.xr.setSession(s); reveiller(); ambiance(); for (const l of lieux) l.s.visible = false; watson.position.set(1.6, 0, 1.6); palais.entrer(); if (trouves.length === 4 && !fini) palais.accusation()
  } catch (e) { dire('', 'Le casque n’a pas pu démarrer : ' + e.message, 6000) }
}
navigator.xr?.isSessionSupported?.('immersive-vr').then(ok => { if (ok) { $('solo-vr').hidden = $('b-vr').hidden = false } }).catch(() => {})
$('solo-vr').onclick = () => { demarrer(); entrerVR() }; $('b-vr').onclick = entrerVR

/* ============ déplacement et regard ============ */
const pos = V(.1, 0, 1.75), touches = new Set(), ray = new THREE.Raycaster(), souris = new THREE.Vector2(9, 9), sol = new THREE.Plane(V(0, 1, 0), 0), tmp = V(0, 0, 0)
let lacet = 0, tangage = -.06, tx = 0, ty = 0, cible = null, glisse = null, tenu = false, course = 0, px = 0, py = 0, sousMain = null, pas = 0, ptype = 'mouse'
const libre = (x, z) => { const r = JOUEUR.rayon; if (Math.abs(x) > DEMI - .3 || Math.abs(z) > DEMI - .3) return false; if (!duo && Math.hypot(x - .12, z - 2.4) < .5) return false; for (const b of colliders) if (x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r) return false; return true }
function avancer(dx, dz) { let b = false; if (libre(pos.x + dx, pos.z)) { pos.x += dx; b = true } if (libre(pos.x, pos.z + dz)) { pos.z += dz; b = true } return b }
const c = renderer.domElement
c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); ptype = e.pointerType; px = e.clientX; py = e.clientY; course = 0; tenu = true; if (mode === 'examen') examen.bas(e); else viserSouris(e) })
c.addEventListener('pointermove', e => {
  ptype = e.pointerType; if (mode === 'examen') return examen.bouge(e)
  viserSouris(e); if (!tenu || mode !== 'jeu') return
  const dx = e.clientX - px, dy = e.clientY - py; course += Math.abs(dx) + Math.abs(dy); px = e.clientX; py = e.clientY; const k = JOUEUR.regard * (e.pointerType === 'touch' ? 1.5 : 1); tx = dx * k; ty = dy * k; lacet += tx; tangage = Math.max(-1.15, Math.min(1, tangage + ty)); if (course > 9) glisse = null
})
const relache = () => { if (!tenu) return; tenu = false; if (mode === 'examen') return examen.haut(); if (mode === 'jeu' && course < 9) cliquer() }
c.addEventListener('pointerup', relache); c.addEventListener('pointercancel', () => { tenu = false; course = 99; examen.haut() })
const viserSouris = e => { souris.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); $('nom').style.transform = `translate(${Math.min(innerWidth - 230, e.clientX + 18)}px,${e.clientY - 14}px)` }
/** Point d'intérêt sous le pointeur : distance angulaire, tolérante au doigt. */
function pointe() { let m = null, best = ptype === 'touch' ? .13 : .085; ray.setFromCamera(souris, camera); for (const l of lieux) { if (!visible(l)) continue; tmp.copy(l.p).sub(ray.ray.origin); const d = tmp.length(); let a = tmp.normalize().angleTo(ray.ray.direction); if (l.conseil) { tmp.copy(l.s.position).sub(ray.ray.origin).normalize(); a = Math.min(a, tmp.angleTo(ray.ray.direction)); a *= .5 } a -= Math.min(.06, .05 / d); if (a < best) { best = a; m = l } } return m }
function cliquer() {
  const l = pointe(); if (l) { const v = tmp.copy(l.pied).sub(pos).setY(0).length(); glisse = { l, de: pos.clone(), t: 0, d: Math.max(.35, v / 2.6), l0: lacet, t0: tangage }; cible = null; sons.survol(); return }
  if (ray.ray.intersectPlane(sol, tmp) && Math.abs(tmp.x) < DEMI && Math.abs(tmp.z) < DEMI) cible = tmp.clone()
}
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (/^(Arrow|Space)/.test(e.code) && mode === 'jeu') e.preventDefault(); touches.add(e.code); if (e.code === 'Tab' && affaire && (mode === 'jeu' || mode === 'carnet')) { if (mode === 'jeu') { e.preventDefault(); ouvrirCarnet() } } if (e.code === 'Escape') { if (mode === 'examen') $('fermer').click(); else if (mode === 'carnet') $('c-fermer').click() } })
addEventListener('keyup', e => touches.delete(e.code)); addEventListener('blur', () => touches.clear())
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 76 : JOUEUR.champ; camera.updateProjectionMatrix(); image.taille(); examen.redimensionner() }); dispatchEvent(new Event('resize'))
const T = (...k) => k.some(x => touches.has(x)) ? 1 : 0; let padA = false, padY = false
function bouger(dt) {
  let ax = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'), az = T('KeyS', 'ArrowDown') - T('KeyW', 'ArrowUp')
  const g = [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.mapping === 'standard')
  if (g) { const z = v => Math.abs(v) < .14 ? 0 : v; ax += z(g.axes[0]); az += z(g.axes[1]); lacet -= z(g.axes[2]) * 2.2 * dt; tangage = Math.max(-1.15, Math.min(1, tangage - z(g.axes[3]) * 1.6 * dt)); const a = g.buttons[0].pressed, y = g.buttons[3].pressed; if (a || Math.abs(g.axes[2]) > .14) { souris.set(0, 0); $('nom').style.transform = `translate(${innerWidth / 2 + 18}px,${innerHeight / 2}px)` } if (a && !padA) cliquer(); if (y && !padY) ouvrirCarnet(); padA = a; padY = y }
  if (ax || az) { cible = glisse = null; const n = Math.max(1, Math.hypot(ax, az)), v = JOUEUR.marche * dt / n, s = Math.sin(lacet), k = Math.cos(lacet); if (avancer((ax * k + az * s) * v, (az * k - ax * s) * v)) pas += dt * 7.5 }
  else if (cible) { const dx = cible.x - pos.x, dz = cible.z - pos.z, d = Math.hypot(dx, dz), v = Math.min(d, JOUEUR.marche * dt); const x0 = pos.x, z0 = pos.z; if (d > .04) avancer(dx / d * v, dz / d * v); if (d < .06 || Math.hypot(pos.x - x0, pos.z - z0) < v * .15) cible = null; else pas += dt * 7.5 }
  if (glisse) {
    glisse.t = Math.min(1, glisse.t + dt / glisse.d); const k = glisse.t * glisse.t * (3 - 2 * glisse.t), l = glisse.l, h = l.conseil ? 1.6 : l.p.y; pos.lerpVectors(glisse.de, l.pied, k); const dx = l.p.x - l.pied.x, dz = l.p.z - l.pied.z, lv = Math.atan2(-dx, -dz), tv = Math.atan2(h - JOUEUR.yeux, Math.hypot(dx, dz)); let e = lv - glisse.l0; e = Math.atan2(Math.sin(e), Math.cos(e)); lacet = glisse.l0 + e * k; tangage = glisse.t0 + (tv - glisse.t0) * k; pas += dt * 6; if (glisse.t === 1) { const q = glisse.l; glisse = null; agir(q) }
  }
  socle.position.set(0, 0, 0); camera.position.set(pos.x, JOUEUR.yeux + Math.sin(pas * 2) * .012, pos.z); camera.rotation.set(tangage, lacet, Math.cos(pas) * .0022)
}

/* ============ boucle ============ */
piece.orage.cb = () => { if (mode !== 'accueil') setTimeout(sons.tonnerre, 900) }
let avant = performance.now(), t = 0
renderer.setAnimationLoop(() => {
  const n = performance.now(), ms = n - avant, dt = Math.min(.05, ms / 1000); avant = n; t += dt
  piece.maj(t, dt); if (watson.visible) fab.animer(watson, 'repos', t)
  if (renderer.xr.isPresenting) { palais.maj(t, dt); renderer.render(scene, camera); return }
  if (mode === 'accueil') { const a = .55 + Math.sin(t * .07) * .32; camera.position.set(Math.sin(a) * 1.5 + .5, 1.55, Math.cos(a) * 2.1); camera.lookAt(-.9 - Math.sin(t * .07) * .3, 1.15, -1.6) } else if (mode === 'jeu') bouger(dt)
  const h = mode === 'jeu' && !tenu ? pointe() : null; if (h !== sousMain) { sousMain = h; $('nom').textContent = h?.nom || ''; $('nom').classList.toggle('on', !!h && ptype !== 'touch'); if (h) sons.survol() } c.style.cursor = mode === 'examen' ? (examen.survol() ? 'pointer' : 'grab') : h ? 'pointer' : 'default'
  for (const l of lieux) { const d = l.p.distanceTo(camera.position), v = mode === 'jeu' && visible(l) ? (l === sousMain ? 1 : Math.max(0, Math.min(.75, 1.15 - d * .22))) * (l.page ? .55 : 1) : 0; l.s.material.opacity += (v - l.s.material.opacity) * (1 - Math.exp(-8 * dt)); l.s.scale.setScalar((l === sousMain ? .15 : .1 + Math.sin(t * 3 + l.p.x) * .008) * Math.max(.6, d * .42)) }
  image.dessiner(dt); examen.dessiner(dt); image.mesurer(ms, t)
})
document.fonts?.ready.then(() => 0)
const init = () => { $('accueil').hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => $('fondu').classList.add('parti'))); if (url.get('code')) { $('code').value = url.get('code'); $('duo').click() } else if (url.get('direct') === '1') demarrer() }
renderer.compileAsync ? renderer.compileAsync(scene, camera).then(init, init) : init()
if (url.has('test')) window.__jeu = { get affaire() { return affaire }, get mode() { return mode }, get trouves() { return trouves }, set trouves(v) { trouves = v; pastilles() }, lieux, agir, examen, pos, vue(x, z, l, tg) { pos.set(x, 0, z); lacet = l; tangage = tg }, ouvrirCarnet, accuser, trouver, image, piece, renderer, palais, entrerVR, camera, scene, set page(v) { page = v }, fermerExamen }
