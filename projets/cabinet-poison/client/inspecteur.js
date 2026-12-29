// L'inspecteur : l'appartement à l'écran (souris, doigt, clavier, manette). Seul, ou à deux avec l'archiviste.
import * as THREE from 'three'
import { AFFAIRES, affaireParId } from './affaires/index.js'
import { creerPartie, relever, conseil, rang, constat, DIFFICULTES } from './affaire.js'
import { sceneDe } from './scenes.js'
import { creerExamen } from './examen.js'
import { creerCarnet, inse } from './carnet.js'
import { creerImage, qualiteConseillee, QUALITES } from './image.js'
import { piece as pieceArchive } from './planches.js'
import { relier } from './reseau.js'
import { FOND } from './verrerie.js'
import { creerCasque } from './casque.js'
import { sons, ambiance, reveiller, basculerSon, estMuet } from './son.js'

/* RÉGLAGES DU JOUEUR
   yeux : hauteur du regard (m) ; marche : vitesse (m/s) ; regard : sensibilité (0,002 lent à 0,006 vif) */
const JOUEUR = { yeux: 1.64, marche: 1.8, regard: .0034, champ: 62, rayon: .24 }

const $ = id => document.getElementById(id), url = new URLSearchParams(location.search)
const lire = (k, d) => { try { return localStorage.getItem('poisons.' + k) ?? d } catch { return d } }
const ecrire = (k, v) => { try { localStorage.setItem('poisons.' + k, v) } catch { /* rien */ } }

// Une panne au chargement doit se voir ; une fois la partie lancée, on la signale sans tout masquer.
let lance = false
addEventListener('error', e => {
  if (lance) { dire('', 'Incident technique : ' + e.message, 7000); return }
  const f = $('fondu'); f.classList.remove('parti'); f.textContent = 'Le jeu a rencontré une erreur : ' + e.message
})

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.domElement.id = 'jeu'; document.body.prepend(renderer.domElement)
// Aucune ombre calculée en jeu : la lumière de l'appartement est cuite d'avance (voir lumiere.js).
renderer.shadowMap.enabled = false; renderer.xr.enabled = true
renderer.xr.setReferenceSpaceType('local-floor')
let qualite = url.get('q') || lire('qualite', ''); if (!QUALITES[qualite]) qualite = qualiteConseillee(renderer)
const surCasque = /OculusBrowser|Quest/i.test(navigator.userAgent)
const camera = new THREE.PerspectiveCamera(JOUEUR.champ, innerWidth / innerHeight, .04, 40); camera.rotation.order = 'YXZ'
const socle = new THREE.Group(); socle.add(camera)

/* ============ la scène de l'affaire ============
   Chaque affaire a sa pièce et sa lumière cuite : on ne garde que celle qu'on joue. */
let app = null, scene = null, fab = null, image = null, LIEUX = [], sceneEnCours = ''
const marque = new THREE.CanvasTexture((() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')
  g.strokeStyle = '#ffd98a'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.stroke()
  g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); return c
})())
async function chargerScene(id) {
  if (sceneEnCours === id) return
  const S = sceneDe(id)
  if (app) { socle.removeFromParent(); vider(scene); app = null }
  await S.matieres()
  app = S.construire(renderer, { qualite: surCasque ? 'basse' : qualite, vr: surCasque })
  sceneEnCours = id; scene = app.scene; fab = app.fab; scene.add(socle); casque.rattacher(scene)
  LIEUX = app.points
  for (const l of LIEUX) {
    l.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: marque, transparent: true, opacity: 0, depthTest: false, toneMapped: false }))
    l.s.position.copy(l.p); l.s.scale.setScalar(.1); scene.add(l.s)
  }
  if (image) image.changerScene(scene, S.rendu.exposition); else image = creerImage(renderer, scene, camera, qualite, S.rendu.exposition)
  examen?.detruire(); creerLesExamens()
  await app.eclairer()
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera).catch(() => {})
}
/** Rend la mémoire d'une scène qu'on quitte : géométries, textures et matières. */
function vider(s) {
  const vus = new Set()
  s.traverse(o => {
    o.geometry?.dispose?.()
    for (const m of [].concat(o.material || [])) {
      if (!m || vus.has(m)) continue
      vus.add(m)
      for (const k of Object.keys(m)) { const v = m[k]; if (v && v.isTexture) v.dispose() }
      m.dispose()
    }
  })
  s.clear(); s.environment?.dispose?.()
}

/* ============ état ============ */
let partie = null, mode = 'accueil', duo = false, liaison = null, carnet = null, debut = 0
let passage = 0, difficulte = lire('difficulte', 'normal'); if (!DIFFICULTES[difficulte]) difficulte = 'normal'

let stMin = 0
function dire(qui, texte, duree) {
  texte = inse(texte); const s = $('soustitre'); s.innerHTML = ''
  if (qui) { const b = document.createElement('b'); b.textContent = qui; s.append(b) }
  s.append(texte); s.classList.add('on')
  clearTimeout(stMin); stMin = setTimeout(() => s.classList.remove('on'), duree || 2800 + texte.length * 48)
  casque?.dire(qui ? `${qui} — ${texte}` : texte, duree || 2800 + texte.length * 48)
}

let examen = null
const creerLesExamens = () => examen = creerExamen(renderer, fab, {
  consigne: t => { $('consigne').textContent = inse(t); casque?.consigne(inse(t)) },
  dire: t => dire('', t, 5200),
  jauge: k => { casque?.jauge(k); $('jauge').style.opacity = k ? 1 : 0; $('jauge').firstElementChild.style.transform = `scaleX(${k})` },
  choix: (l, fn) => {
    const c = $('choix'); c.innerHTML = ''
    for (const o of l) {
      const b = document.createElement('button'), i = new Image()
      i.src = o.image.toDataURL(); i.alt = ''
      b.append(i, document.createTextNode(o.nom)); b.onclick = () => fn(o.id, b); c.append(b); o.bouton = b
    }
    casque?.choix(l)
  },
}, { basse: qualite === 'basse' })
const objetDe = id => partie?.affaire.pieces.find(x => x.id === id)
/* ============ le casque ============
   Le casque rejoue la même partie : il lui faut seulement de quoi lire l'état et agir dessus. */
const casque = creerCasque(renderer, null, socle, camera, {
  partie: () => partie, mode: () => mode, lieux: () => LIEUX, visible: l => visible(l), get examen() { return examen }, pieceArchive,
  solo: () => !duo,
  avancer: (dx, dz) => avancer(dx, dz),
  allerA(l) { const o = objetDe(l.id); if (!o) return; pos.copy(l.pied); agir(l) },
  fermerExamen: () => fermerExamen(),
  conseil: () => donnerConseil(),
  note(c) { sons.indice(); liaison?.envoyer({ type: 'constat', id: c.id }); pastilles(); casque.rafraichir() },
  deduit(d) { sons.indice(); liaison?.envoyer({ type: 'deduction', id: d.id }); pastilles() },
  repond(q, o, juste) { liaison?.envoyer({ type: 'reponse', q: q.id, o: o.id, juste }) },
  fin: g => terminer(g),
})
const visible = l => {
  if (!partie || partie.fini || !app) return false
  const o = objetDe(l.id); if (!o) return false
  // Une pastille ne se montre que si l'on est dans la même pièce qu'elle : sinon elle traverserait la cloison.
  if (app.pieceDe(pos.x, pos.z) !== o.piece) return false
  if (app.cachee?.(o, passage)) return false
  if (o.ouvre) return app.devantPassage ? app.devantPassage(pos, passage) : true
  return !(o.donne || []).every(c => partie.constats.includes(c))
}

/** Un conseil : il s'entend, et il allume la pastille du lieu qu'il nomme. C'est le seul moment où elle se voit. */
function donnerConseil() {
  const texte = conseil(partie), manque = partie.affaire.constats.find(x => !partie.constats.includes(x.id)); dire('Vous', texte, 8000)
  let o = manque && texte === manque.ou && partie.affaire.pieces.find(x => (x.donne || []).includes(manque.id))
  if (o?.piece === 'arriere' && passage < .9) o = partie.affaire.pieces.find(x => x.ouvre)
  const l = o && LIEUX.find(x => x.id === o.id)
  if (l) { souffle.l = l; souffle.fin = tJeu + 9 }
  return texte
}

/* ============ déroulé ============ */
async function commencer(id, d, enDuo) {
  const aff = affaireParId(id)
  if (sceneEnCours !== aff.id) { mode = 'chargement'; $('fondu').classList.remove('parti'); $('fondu').textContent = 'L’affaire s’ouvre…'; await chargerScene(aff.id); $('fondu').classList.add('parti') }
  partie = creerPartie(aff, d); duo = enDuo; passage = 0; debut = performance.now()
  app.ouvrirPassage(0)
  carnet = creerCarnet(partie, {
    dossiers: !enDuo,
    note: () => { sons.indice(); pastilles() },
    deduction: dep => { sons.indice(); liaison?.envoyer({ type: 'deduction', id: dep.id }); pastilles() },
    reponse: (q, o, juste) => { juste ? sons.declic() : sons.erreur(); liaison?.envoyer({ type: 'reponse', q: q.id, o: o.id, juste }) },
    fin: g => terminer(g),
    conseil: donnerConseil,
    fermer: () => { if (mode === 'carnet') mode = 'jeu' },
  })
  $('accueil').hidden = $('fin').hidden = $('lecture').hidden = true
  $('carnet').hidden = true; $('hud').hidden = false; examen.fermer(); $('examen').hidden = true
  mode = 'jeu'; pastilles()
  const dep = app.depart; pos.set(dep.x, 0, dep.z); lacet = dep.lacet; tangage = -.05; cible = null; glisse = null
  casque.neuf(); prologue()
}

let minuterie = 0
/** Le dossier, feuilleté page à page avant d'entrer : chacune moins de dix secondes, avec sa phrase. */
function prologue() {
  const pages = (partie.affaire.prologue || []).filter(p => !p.solo || !duo)
clearTimeout(minuterie)
  const f = $('lecture').firstElementChild, saut = () => { clearTimeout(minuterie); fin() }
  let i = 0
  const fin = () => { $('lecture').hidden = true; $('lecture').classList.remove('dossier'); mode = 'jeu'; casque.page(null)
    dire('', casque.actif ? 'Stick gauche : marcher. Stick droit : pivoter. Gâchette : examiner. A ou X : le carnet. B ou Y : reposer.' : partie.affaire.ouverture.split('\n')[0], 9000)
    setTimeout(() => { if (mode === 'jeu') dire(duo ? '' : 'Vous', duo ? 'Votre collègue tient les archives. Rien ne se prouve sans lui.' : 'Les dossiers de la préfecture sont dans votre carnet, onglet « Archives ».', 8000) }, 9500) }
  const montrer = () => {
    const p = pages[i]
    if (!p) return fin()
    if (casque.actif) casque.page({ titre: p.titre, texte: inse(p.texte), image: p.page === 'lieu' ? null : pieceArchive(p.page, partie.affaire.id), actions: [[i === pages.length - 1 ? 'Entrer' : 'Suivant', () => { clearTimeout(minuterie); i++; montrer() }], ['Passer', saut]] })
    f.innerHTML = ''
    const t = document.createElement('div'); t.className = 'avance'; for (let k = 0; k < pages.length; k++) { const e = document.createElement('i'); e.className = k <= i ? 'vu' : ''; t.append(e) }
    const h = document.createElement('h2'); h.textContent = p.titre
    const q = document.createElement('p'); q.textContent = inse(p.texte)
    const r = document.createElement('p'); r.className = 'rangee'
    const b = document.createElement('button'); b.className = 'btn'; b.textContent = i === pages.length - 1 ? 'Entrer' : 'Suivant'
    const s = document.createElement('button'); s.className = 'btn creux'; s.textContent = 'Passer'
    b.onclick = () => { clearTimeout(minuterie); i++; montrer() }; s.onclick = saut; r.append(b, s)
    if (p.page === 'lieu') f.append(t, h, q, r)
    else { const img = new Image(); img.src = pieceArchive(p.page, partie.affaire.id).toDataURL(); img.alt = ''; f.append(t, h, q, img, r) }
    sons.page(); b.focus()
    minuterie = setTimeout(() => { i++; montrer() }, Math.min(10, p.duree || 8) * 1000)
  }
  if (!pages.length) return fin()
  $('lecture').hidden = false; $('lecture').classList.add('dossier'); mode = 'lecture'; montrer()
}

function pastilles() {
  const n = partie ? partie.deductions.filter(d => !partie.affaire.deductions.find(x => x.id === d)?.estSynthese).length : 0
  const t = partie ? partie.affaire.deductions.filter(d => !d.estSynthese).length : 4
  $('pieces').innerHTML = ''
  for (let i = 0; i < t; i++) { const e = document.createElement('i'); e.textContent = ['i', 'ii', 'iii', 'iv', 'v'][i] || '•'; e.className = i < n ? 'vu' : ''; $('pieces').append(e) }
  $('compteur').textContent = partie ? `${partie.constats.length} constats` : ''
}

function trouver(ids) {
  for (const c of ids) {
    const neuf = relever(partie, c)
    if (!neuf) continue
    sons.indice(); liaison?.envoyer({ type: 'constat', id: c })
    montrerConstat(neuf)
  }
  pastilles()
}

function montrerConstat(c) {
  if (renderer.xr.isPresenting) { dire('', `${c.titre} — ${c.texte}`, 11000); fermerExamen(); casque.rafraichir(); return }
  const f = $('lecture').firstElementChild
  f.innerHTML = `<h2>${c.titre}</h2><p>${inse(c.texte)}</p><p><button class="btn">Noter au carnet</button></p>`
  $('lecture').hidden = false; mode = 'lecture'
  const b = f.querySelector('button'); b.focus()
  b.onclick = () => { $('lecture').hidden = true; fermerExamen(); sons.page() }
}

function agir(l) {
  const o = objetDe(l.id); if (!o || !visible(l)) return
  if (o.ouvre) {
    mode = 'examen'; $('examen').hidden = false; $('hud').hidden = true; sons.bois()
    examen.ouvrir(o.examen, () => { fermerExamen(); ouvrir = 1; dire('', 'Derrière la bibliothèque, une pièce sans fenêtre.', 6000) })
    return
  }
  mode = 'examen'; $('examen').hidden = false; $('hud').hidden = true; sons.bois()
  examen.ouvrir(o.examen, () => trouver(o.donne))
}
let ouvrir = 0
function fermerExamen() { examen.fermer(); $('examen').hidden = true; $('hud').hidden = false; mode = 'jeu' }
$('fermer').onclick = () => { fermerExamen(); sons.prendre() }

function terminer(gagne) {
  const t = Math.round((performance.now() - debut) / 1000), g = rang({ secondes: t, erreurs: partie.erreurs, aides: partie.aides })
  const f = $('fin').firstElementChild
  f.innerHTML = `<h2>${gagne ? 'Réquisitoire retenu' : 'Non-lieu'}</h2>`
    + `<p>${inse(gagne ? partie.affaire.epilogue : partie.affaire.echec).replace(/\n/g, '<br>')}</p>`
    + `<p class="rang">${gagne ? g.titre : 'Affaire classée'}<br>Durée : ${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}`
    + ` · Erreurs : ${partie.erreurs} · Conseils : ${partie.aides}${gagne ? `<br>Note : ${g.points} sur 100` : ''}</p>`
    + `<p class="rangee"><button class="btn" id="f-re">Rejouer</button><button class="btn creux" id="f-ac">Accueil</button></p>`
  gagne ? sons.victoire() : sons.erreur()
  liaison?.envoyer({ type: 'fin', gagne })
  $('fin').hidden = false; mode = 'fin'
  if (casque.actif) casque.page({ titre: gagne ? `Réquisitoire retenu — ${g.titre}` : 'Non-lieu', texte: inse(gagne ? partie.affaire.epilogue : partie.affaire.echec) + `\nDurée : ${Math.floor(t / 60)} min. Erreurs : ${partie.erreurs}. Conseils : ${partie.aides}.`, actions: [['Rejouer', () => commencer(partie.affaire.id, partie.difficulte, duo)]] })
  $('f-re').onclick = () => commencer(partie.affaire.id, partie.difficulte, duo)
  $('f-ac').onclick = () => location.reload()
}

/* ============ accueil ============ */
let i0 = 0
{
  const aff = $('affaires')
  for (const a of AFFAIRES) {
    const b = document.createElement('button'); b.className = 'affaire'
    b.innerHTML = `<b>${a.titre}</b><span>${a.date}</span><small>${a.sous_titre}</small>`
    b.onclick = () => { for (const x of aff.children) x.setAttribute('aria-pressed', x === b); choix = a.id; ecrire('affaire', a.id) }
    aff.append(b)
  }
  const prefere = url.get('a') || lire('affaire', '')
  i0 = Math.max(0, AFFAIRES.findIndex(a => a.id === prefere))
  aff.children[i0]?.setAttribute('aria-pressed', 'true')
  for (const [k, d] of Object.entries(DIFFICULTES)) {
    const b = document.createElement('button'); b.innerHTML = `<b>${d.nom}</b><span>${d.texte}</span>`
    b.setAttribute('aria-pressed', k === difficulte)
    b.onclick = () => { difficulte = k; ecrire('difficulte', k); for (const x of $('diff').children) x.setAttribute('aria-pressed', x === b) }
    $('diff').append(b)
  }
}
let choix = AFFAIRES[i0]?.id || AFFAIRES[0].id
const demarrer = () => { try { reveiller(); ambiance() } catch { /* son indisponible */ } commencer(choix, difficulte, false) }
$('seul').onclick = demarrer
$('duo').onclick = () => {
  const c = $('code').value.trim()
  if (!/^\d{4}$/.test(c)) { $('code').style.outline = '3px solid var(--sang)'; $('code').focus(); return }
  reveiller(); ambiance(); $('duo').textContent = 'Connexion…'; liaison?.fermer()
  liaison = relier('inspecteur', c, {
    surEtat: e => {
      if (e === 'lie') { $('duo').textContent = 'En attente de l’archiviste…'; if (mode !== 'accueil') dire('', 'Liaison rétablie.') }
      else if (e === 'perdu') { if (mode === 'accueil') $('duo').textContent = 'Relais injoignable, nouvel essai…'; else dire('', 'Liaison perdue, nouvel essai…') }
      else dire('', 'Un autre inspecteur a pris votre place dans cette salle.', 9000)
    },
    surEvenement,
  })
}
$('code').onkeydown = e => { if (e.key === 'Enter') $('duo').click() }

function surEvenement(m) {
  if (m.type === 'session_seed') {
    let p; try { p = JSON.parse(m.payload) } catch { return }
    if (!partie || !duo || partie.affaire.id !== p.affaire) commencer(p.affaire, p.difficulty, true)
  } else if (m.type === 'constat' && partie) {
    const c = relever(partie, m.id)
    if (c) { pastilles(); casque.rafraichir(); if (!m.rejoue) { sons.page(); dire('Archives', `${c.titre} — ${c.texte}`, 9000) } carnet?.ouvert && carnet.dessiner() }
  } else if (m.type === 'deduction' && partie && !partie.deductions.includes(m.id)) {
    partie.deductions.push(m.id); pastilles(); casque.rafraichir(); carnet?.ouvert && carnet.dessiner()
    if (!m.rejoue) dire('Archives', 'Votre collègue a écrit une déduction au carnet.', 6000)
  } else if (m.type === 'peer' && mode !== 'accueil') dire('', m.present ? 'L’archiviste est en ligne.' : 'L’archiviste s’est déconnecté.')
}

/* ============ entrer dans le casque ============ */
async function entrerCasque() {
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] })
    await renderer.xr.setSession(s)
    reveiller(); ambiance()
    socle.rotation.set(0, 0, 0); casque.entrer()
    FOND.gele = true   // pas de seconde photographie de la scène au milieu d'une image stéréo
    const attente = !partie && liaison
    if (attente) dire('', 'En attente de l’archiviste : c’est lui qui ouvre l’affaire, depuis son téléphone.', 60000)
    else if (!partie) commencer(choix, difficulte, false)
    else { casque.neuf(lacet); if (mode === 'lecture' && $('lecture').classList.contains('dossier')) prologue(); else { $('lecture').hidden = true; if (mode !== 'fin') { fermerExamen(); carnet.masquer() } } }
    s.addEventListener('end', () => { casque.sortir(); FOND.gele = false; if (mode === 'lecture' && !$('lecture').classList.contains('dossier')) mode = 'jeu'; socle.position.set(0, 0, 0); socle.rotation.set(0, 0, 0); examen.redimensionner(); camera.position.set(pos.x, JOUEUR.yeux, pos.z) })
  } catch (e) { dire('', 'Le casque n’a pas pu démarrer : ' + e.message, 7000) }
}
$('casque').onclick = $('b-vr').onclick = entrerCasque
navigator.xr?.isSessionSupported?.('immersive-vr').then(ok => { if (ok) $('casque').hidden = $('b-vr').hidden = false }).catch(() => {})

$('b-son').onclick = () => { $('b-son').style.opacity = basculerSon() ? .45 : 1 }
$('b-son').style.opacity = estMuet() ? .45 : 1
$('b-qual').onclick = () => {
  const l = Object.keys(QUALITES); qualite = l[(l.indexOf(qualite) + 1) % l.length]
  ecrire('qualite', qualite); image.regler(qualite); dire('', `Image : ${QUALITES[qualite].nom.toLowerCase()}`, 1500)
}
$('b-carnet').onclick = () => { if (mode === 'jeu') { mode = 'carnet'; sons.page(); carnet.montrer() } }

/* ============ déplacement et regard ============ */
const pos = new THREE.Vector3(-2.2, 0, 1.6), touches = new Set(), ray = new THREE.Raycaster(), souris = new THREE.Vector2(9, 9)
const sol = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3()
let lacet = -1.1, tangage = -.05, cible = null, glisse = null, tenu = false, course = 0, px = 0, py = 0
let sousMain = null, pas = 0, ptype = 'mouse'
const souffle = { l: null, fin: 0 }   // la pastille que le conseil fait briller, et jusqu'à quand
const libre = (x, z) => app && app.libre(x, z, passage > .5)
function avancer(dx, dz) {
  let b = false
  if (libre(pos.x + dx, pos.z)) { pos.x += dx; b = true }
  if (libre(pos.x, pos.z + dz)) { pos.z += dz; b = true }
  return b
}
const c = renderer.domElement
c.addEventListener('pointerdown', e => {
  try { c.setPointerCapture(e.pointerId) } catch { /* pointeur simulé */ } ptype = e.pointerType; px = e.clientX; py = e.clientY; course = 0; tenu = true
  if (mode === 'examen') examen.bas(e); else viserSouris(e)
})
c.addEventListener('pointermove', e => {
  ptype = e.pointerType
  if (mode === 'examen') return examen.bouge(e)
  viserSouris(e); if (!tenu || mode !== 'jeu') return
  const dx = e.clientX - px, dy = e.clientY - py; course += Math.abs(dx) + Math.abs(dy); px = e.clientX; py = e.clientY
  const k = JOUEUR.regard * (e.pointerType === 'touch' ? 1.5 : 1)
  lacet += dx * k; tangage = Math.max(-1.15, Math.min(1, tangage + dy * k)); if (course > 9) glisse = null
})
const relache = () => { if (!tenu) return; tenu = false; if (mode === 'examen') return examen.haut(); if (mode === 'jeu' && course < 9) cliquer() }
c.addEventListener('pointerup', relache)
c.addEventListener('pointercancel', () => { tenu = false; course = 99; examen?.haut() })
const viserSouris = e => {
  souris.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
  $('nom').style.transform = `translate(${Math.min(innerWidth - 240, e.clientX + 18)}px,${e.clientY - 14}px)`
}
function pointe() {
  let m = null, best = ptype === 'touch' ? .13 : .085
  ray.setFromCamera(souris, camera)
  for (const l of LIEUX) {
    if (!visible(l)) continue
    tmp.copy(l.p).sub(ray.ray.origin); const d = tmp.length()
    let a = tmp.normalize().angleTo(ray.ray.direction) - Math.min(.06, .05 / d)
    if (a < best) { best = a; m = l }
  }
  return m
}
function cliquer() {
  const l = pointe()
  if (l) {
    const v = tmp.copy(l.pied).sub(pos).setY(0).length()
    glisse = { l, de: pos.clone(), t: 0, d: Math.max(.35, v / 2.8), l0: lacet, t0: tangage }
    cible = null; sons.survol(); return
  }
  if (ray.ray.intersectPlane(sol, tmp) && libre(tmp.x, tmp.z)) cible = tmp.clone()
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return
  if (/^(Arrow|Space)/.test(e.code) && mode === 'jeu') e.preventDefault()
  touches.add(e.code)
  if (e.code === 'Tab' && partie && mode === 'jeu') { e.preventDefault(); $('b-carnet').click() }
  if (e.code === 'Escape') { if (mode === 'examen') $('fermer').click(); else if (mode === 'carnet') carnet.masquer() }
})
addEventListener('keyup', e => touches.delete(e.code)); addEventListener('blur', () => touches.clear())
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 76 : JOUEUR.champ
  camera.updateProjectionMatrix(); image?.taille(); examen?.redimensionner()
}); dispatchEvent(new Event('resize'))
const T = (...k) => k.some(x => touches.has(x)) ? 1 : 0
let padA = false, padY = false, manetteOk = true
/** La manette, quand on y a droit. Dans une page encadrée, l'API lève une erreur de sécurité :
    on la coupe alors pour de bon, au lieu de relancer l'erreur à chaque image. */
function manette() {
  if (!manetteOk) return null
  try { return [...(navigator.getGamepads?.() || [])].find(p => p?.connected && p.mapping === 'standard') || null }
  catch { manetteOk = false; return null }
}
function bouger(dt) {
  let ax = T('KeyD', 'ArrowRight') - T('KeyA', 'ArrowLeft'), az = T('KeyS', 'ArrowDown') - T('KeyW', 'ArrowUp')
  const g = manette()
  if (g) {
    const z = v => Math.abs(v) < .14 ? 0 : v
    ax += z(g.axes[0]); az += z(g.axes[1]); lacet -= z(g.axes[2]) * 2.2 * dt
    tangage = Math.max(-1.15, Math.min(1, tangage - z(g.axes[3]) * 1.6 * dt))
    const a = g.buttons[0].pressed, y = g.buttons[3].pressed
    if (a || Math.abs(g.axes[2]) > .14) { souris.set(0, 0); $('nom').style.transform = `translate(${innerWidth / 2 + 18}px,${innerHeight / 2}px)` }
    if (a && !padA) cliquer(); if (y && !padY) $('b-carnet').click(); padA = a; padY = y
  }
  if (ax || az) {
    cible = glisse = null
    const n = Math.max(1, Math.hypot(ax, az)), v = JOUEUR.marche * dt / n, s = Math.sin(lacet), k = Math.cos(lacet)
    if (avancer((ax * k + az * s) * v, (az * k - ax * s) * v)) pas += dt * 7.5
  } else if (cible) {
    const dx = cible.x - pos.x, dz = cible.z - pos.z, d = Math.hypot(dx, dz), v = Math.min(d, JOUEUR.marche * dt)
    const x0 = pos.x, z0 = pos.z
    if (d > .04) avancer(dx / d * v, dz / d * v)
    if (d < .06 || Math.hypot(pos.x - x0, pos.z - z0) < v * .15) cible = null; else pas += dt * 7.5
  }
  if (glisse) {
    glisse.t = Math.min(1, glisse.t + dt / glisse.d)
    const k = glisse.t * glisse.t * (3 - 2 * glisse.t), l = glisse.l
    pos.lerpVectors(glisse.de, l.pied, k)
    const dx = l.p.x - l.pied.x, dz = l.p.z - l.pied.z
    const lv = Math.atan2(-dx, -dz), tv = Math.atan2(l.p.y - JOUEUR.yeux, Math.hypot(dx, dz))
    let e = lv - glisse.l0; e = Math.atan2(Math.sin(e), Math.cos(e))
    lacet = glisse.l0 + e * k; tangage = glisse.t0 + (tv - glisse.t0) * k; pas += dt * 6
    if (glisse.t === 1) { const q = glisse.l; glisse = null; agir(q) }
  }
  camera.position.set(pos.x, JOUEUR.yeux + Math.sin(pas * 2) * .012, pos.z)
  camera.rotation.set(tangage, lacet, Math.cos(pas) * .002)
}

/* ============ boucle ============ */
let avant = performance.now(), t = 0, tJeu = 0, pret = false
renderer.setAnimationLoop(() => {
  if (!pret || !app || !examen) return
  const n = performance.now(), ms = n - avant, dt = Math.min(.05, ms / 1000); avant = n; t += dt; tJeu = t
  if (!examen.plein || renderer.xr.isPresenting) app.maj(t, dt)
  if (ouvrir && passage < 1) { passage = Math.min(1, passage + dt * .55); app.ouvrirPassage(passage) }
  if (mode === 'accueil') {
    const a = .6 + Math.sin(t * .06) * .3, v = app.accueil || [-2.6, 1.6, 1.2, 1.4, 1.3, -3.6, 1.1, -2.2]
    camera.position.set(v[0] + Math.sin(a) * v[3], v[1], v[2] + Math.cos(a) * v[4])
    camera.lookAt(v[5], v[6], v[7])
  } else if (mode === 'jeu' && !renderer.xr.isPresenting) bouger(dt)
  const xr = renderer.xr.isPresenting
  if (xr) { socle.position.set(pos.x, 0, pos.z); casque.maj(dt) }
  const h = xr ? (casque.mains.find(m => m.pointe)?.pointe || null) : mode === 'jeu' && !tenu ? pointe() : null
  if (h !== sousMain) {
    sousMain = h
    $('nom').textContent = h ? objetDe(h.id)?.nom || '' : ''
    $('nom').classList.toggle('on', !!h && ptype !== 'touch')
    if (h) sons.survol()
  }
  c.style.cursor = mode === 'examen' ? (examen.survol() ? 'pointer' : 'grab') : h ? 'pointer' : 'default'
  for (const l of LIEUX) {
    const d = l.p.distanceTo(xr ? tmp.setFromMatrixPosition(camera.matrixWorld) : camera.position)
    // Rien ne se signale tout seul : la pastille n'apparaît que sous le pointeur, ou si l'on a demandé un conseil.
    const montre = l === sousMain || (souffle.l === l && t < souffle.fin)
    const v = mode === 'jeu' && visible(l) && montre ? 1 : 0
    l.s.material.opacity += (v - l.s.material.opacity) * (1 - Math.exp(-9 * dt))
    l.s.scale.setScalar((l === sousMain ? .15 : .12 + Math.sin(t * 4 + l.p.x) * .015) * Math.max(.6, d * .42))
  }
  if (xr) { casque.dessinerExamen(dt); renderer.render(scene, camera) }
  else { if (examen.plein) { renderer.setRenderTarget(null); renderer.clear() } else image.dessiner(dt); examen.dessiner(dt); image.mesurer(ms, t) }
})

const init = () => {
  pret = true; avant = performance.now(); $('accueil').hidden = false
  requestAnimationFrame(() => requestAnimationFrame(() => { $('fondu').classList.add('parti'); lance = true }))
  if (url.get('code')) { $('code').value = url.get('code'); $('duo').click() }
  else if (url.get('direct') === '1') demarrer()
}
// Les écritures se dessinent au canevas : il leur faut les polices avant la première page.
const polices = Promise.all(['Homemade Apple', 'Pinyon Script', 'Reenie Beanie', 'IM Fell English', 'IM Fell English SC', 'Courier Prime'].map(f => document.fonts.load(`20px "${f}"`))).catch(() => {})
Promise.all([chargerScene(url.get('a') || AFFAIRES[0].id), polices]).then(init)

if (url.has('test')) window.__jeu = {
  THREE, cam: camera,
  // Contrôle de plan : les meubles se chevauchent-ils ?
  chevauchements() {
    const b = app.boites || []
    const out = []
    for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) {
      const A = b[i].b, B = b[j].b
      const dx = Math.min(A.max.x, B.max.x) - Math.max(A.min.x, B.min.x)
      const dz = Math.min(A.max.z, B.max.z) - Math.max(A.min.z, B.min.z)
      const dy = Math.min(A.max.y, B.max.y) - Math.max(A.min.y, B.min.y)
      if (dx > .02 && dz > .02 && dy > .02) out.push([b[i].nom, b[j].nom, +dx.toFixed(2), +dz.toFixed(2)])
    }
    return out
  },
  get partie() { return partie }, get mode() { return mode }, get LIEUX() { return LIEUX }, agir, get examen() { return examen }, get carnet() { return carnet },
  get passage() { return passage }, pieceArchive, get app() { return app }, renderer, camera, get scene() { return app.scene }, get image() { return image }, casque, socle, entrerCasque, chargerScene,
  vue(x, z, l, tg) { pos.set(x, 0, z); lacet = l; tangage = tg },
  forcer(ids) { trouver(ids) }, ouvrirCarnet() { $('b-carnet').click() }, fermerExamen,
}
