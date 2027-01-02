// L'inspecteur : l'appartement à l'écran (souris, doigt, clavier, manette). Seul, ou à deux avec l'archiviste.
import * as THREE from 'three'
import { AFFAIRES, affaireParId } from './affaires/index.js'
import { creerPartie, relever, conseil, rang, constat, dossierOuverture, DIFFICULTES } from './affaire.js'
import { sceneDe } from './scenes.js'
import { creerExamen } from './examen.js'
import { creerCarnet, inse } from './carnet.js'
import { creerImage, qualiteConseillee, QUALITES } from './image.js'
import { piece as pieceArchive } from './planches.js'
import { relier } from './reseau.js'
import { adresse, dessinerQR } from './qr.js'
import { FOND } from './verrerie.js'
import { creerCasque } from './casque.js'
import { sons, ambiance, reveiller, basculerSon, estMuet, reglerFeu, reglerHorloge } from './son.js'
import { parler, seTaire, quelquunParle, installer, bruiter, NIVEAUX } from './enregistrements.js'
import { lancerMusique, basculerMusique, baisserMusique, musiqueCoupee, etatMusique, MUSIQUE } from './musique.js'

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
  const f = $('fondu'); f.className = ''; f.textContent = 'Le jeu a rencontré une erreur : ' + e.message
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

// Les écritures se dessinent au canevas : il leur faut les polices avant la première page.
const polices = Promise.all(['Homemade Apple', 'Pinyon Script', 'Reenie Beanie', 'IM Fell English', 'IM Fell English SC', 'Courier Prime'].map(f => document.fonts.load(`20px "${f}"`))).catch(() => {})

/* ============ la scène de l'affaire ============
   Chaque affaire a sa pièce et sa lumière cuite : on ne garde que celle qu'on joue. */
let app = null, scene = null, fab = null, image = null, LIEUX = [], sceneEnCours = ''
const marque = new THREE.CanvasTexture((() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')
  g.strokeStyle = '#ffd98a'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.stroke()
  g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); return c
})())
/* RÉGLAGE : CHAUFFE — true prépare tout avant d'entrer (examens, images, reflets) : chargement plus long, jeu fluide. */
const CHAUFFE = url.get('chauffe') !== '0'
let chargement = false, file = Promise.resolve()
/** Laisse l'écran se redessiner entre deux gros travaux, pour que la barre avance (même dans un onglet caché). */
const souffler = () => new Promise(r => { const k = setTimeout(r, 80); requestAnimationFrame(() => { clearTimeout(k); setTimeout(r) }) })
const PHRASES = [[0, 'On monte l’escalier…'], [.22, 'On ouvre l’appartement…'], [.45, 'On allume les lampes…'], [.62, 'On fait le tour des pièces…'], [.76, 'On prépare les pièces à conviction…'], [.99, 'Entrez.']]
/** La barre du grand écran de chargement. */
const progres = k => { const f = $('fondu'); f.querySelector('.barre i')?.style.setProperty('transform', `scaleX(${k})`); const s = f.querySelector('.charge span'); if (s) s.textContent = PHRASES.filter(p => k >= p[0]).at(-1)[1]; return souffler() }
/** Les chargements passent l'un après l'autre : deux décors ne se bâtissent jamais en même temps. */
const chargerScene = (id, pas = () => {}) => file = file.catch(() => {}).then(async () => {
  if (sceneEnCours === id) return
  chargement = true; try { await batir(id, pas) } catch (e) { sceneEnCours = ''; throw e } finally { chargement = false }
})
/** À l'accueil, le décor choisi vient derrière le titre. */
async function decor(id) {
  if (partie) return
  if (sceneEnCours === id && !chargement) { document.body.classList.remove('decor-change'); $('barre-decor').classList.remove('on'); return }
  document.body.classList.add('decor-change'); $('barre-decor').classList.add('on')
  const b = $('barre-decor').firstElementChild; b.style.transform = 'scaleX(0)'; await new Promise(r => setTimeout(r, 460))
  if (choix === id) await chargerScene(id, k => { b.style.transform = `scaleX(${k})`; return souffler() })
  if (choix === id && !chargement) { document.body.classList.remove('decor-change'); $('barre-decor').classList.remove('on') }
}
async function batir(id, pas) {
  const S = sceneDe(id); await pas(.02)
  if (app) { socle.removeFromParent(); vider(scene); app = null }
  await S.matieres(); await polices; await pas(.22)
  app = S.construire(renderer, { qualite: surCasque ? 'basse' : qualite, vr: surCasque })
  sceneEnCours = id; scene = app.scene; fab = app.fab; scene.add(socle); casque.rattacher(scene)
  LIEUX = app.points; await pas(.45)
  for (const l of LIEUX) {
    l.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: marque, transparent: true, opacity: 0, depthTest: false, toneMapped: false }))
    l.s.position.copy(l.p); l.s.scale.setScalar(.1); l.s.visible = false; scene.add(l.s)
  }
  if (image) image.changerScene(scene, S.rendu.exposition); else image = creerImage(renderer, scene, camera, qualite, S.rendu.exposition)
  examen?.detruire(); creerLesExamens()
  await app.eclairer(); await pas(.62)
  if (renderer.compileAsync) await renderer.compileAsync(scene, camera).catch(() => {})
  if (!CHAUFFE) return
  // Un tour de chaque pièce, derrière l'écran de chargement : les images et les programmes montent dans la carte graphique maintenant.
  const D = app.depart, vues = [[D.x, D.z], ...LIEUX.map(l => [l.pied.x, l.pied.z])]; app.ouvrirPassage(1)
  for (const [i, [x, z]] of vues.entries()) {
    for (const a of [0, 2.1, 4.2]) { camera.position.set(x, JOUEUR.yeux, z); camera.rotation.set(-.15, a, 0); camera.updateMatrixWorld(true); app.maj(0, .016); image.dessiner(.016) }
    await pas(.62 + .14 * (i + 1) / vues.length)
  }
  app.ouvrirPassage(0)
  await examen.prechauffer(affaireParId(id).pieces.map(o => o.examen), k => pas(.76 + .23 * k))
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
  parler(texte)
  if (qui) { const b = document.createElement('b'); b.textContent = qui; s.append(b) }
  s.append(texte); s.classList.add('on')
  clearTimeout(stMin); stMin = setTimeout(() => s.classList.remove('on'), duree || 2800 + texte.length * 48)
  casque?.dire(qui ? `${qui} — ${texte}` : texte, duree || 2800 + texte.length * 48)
}

let examen = null
const creerLesExamens = () => examen = creerExamen(renderer, fab, {
  consigne: t => { $('consigne').textContent = inse(t); hauteurConsigne(); casque?.consigne(inse(t)) },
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
  lire: d => parler(`piece ${partie.affaire.id} ${d.type}`),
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
let ouverture = ''
async function commencer(id, d, enDuo) {
  const aff = affaireParId(id)
  if (ouverture === aff.id) return   // déjà en train de s'ouvrir
  ouverture = aff.id; choix = aff.id; $('qr').hidden = true
  try {
    if (sceneEnCours !== aff.id || chargement) { mode = 'chargement'; $('fondu').classList.remove('parti'); progres(0); await chargerScene(aff.id, progres); $('fondu').classList.add('parti') }
  } finally { ouverture = '' }
  document.body.classList.remove('decor-change')
  partie = creerPartie(aff, d); duo = enDuo; passage = 0; debut = performance.now(); verdictDonne = null
  app.ouvrirPassage(0)
  carnet = creerCarnet(partie, {
    dossiers: !enDuo,
    lire: d => parler(`piece ${partie.affaire.id} ${d.type}`),
    note: () => { sons.indice(); pastilles() },
    deduction: dep => { sons.indice(); liaison?.envoyer({ type: 'deduction', id: dep.id }); pastilles() },
    reponse: (q, o, juste) => { juste ? sons.declic() : sons.erreur(); liaison?.envoyer({ type: 'reponse', q: q.id, o: o.id, juste }) },
    fin: g => terminer(g),
    conseil: donnerConseil,
    fermer: () => { seTaire(); if (mode === 'carnet') mode = 'jeu' },
  })
  $('accueil').hidden = $('fin').hidden = $('lecture').hidden = true
  $('carnet').hidden = true; $('hud').hidden = false; examen.fermer(); $('examen').hidden = true
  mode = 'jeu'; pastilles()
  const dep = app.depart; pos.set(dep.x, 0, dep.z); lacet = dep.lacet; tangage = -.05; cible = null; glisse = null
  installer(aff.id); casque.neuf(); prologue()
}

let minuterie = 0
/** Le dossier, feuilleté page à page avant d'entrer : chacune moins de dix secondes, avec sa phrase. */
function prologue() {
  const pages = dossierOuverture(partie.affaire, !duo)
clearTimeout(minuterie)
  const f = $('lecture').firstElementChild, saut = () => { clearTimeout(minuterie); fin() }
  let i = 0
  const fin = () => { $('lecture').hidden = true; $('lecture').classList.remove('dossier'); mode = 'jeu'; casque.page(null); seTaire(); parler(partie.affaire.ouverture)
    dire('', casque.actif ? 'Stick gauche : marcher. Stick droit : pivoter. Gâchette : examiner. A ou X : le carnet. B ou Y : reposer.' : partie.affaire.ouverture.split('\n')[0], 9000)
    setTimeout(() => { if (mode === 'jeu') dire(duo ? '' : 'Vous', duo ? 'Votre collègue tient les archives. Rien ne se prouve sans lui.' : 'Les dossiers de l’enquête sont dans votre carnet, onglet « Archives ».', 8000) }, 9500) }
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
    const suite = i, tourner = () => { if (i === suite && mode === 'lecture') { i++; montrer() } }
    // une page dite à voix haute attend la fin de la phrase ; sinon elle tourne d'elle-même
    if (!parler(p.texte, () => { minuterie = setTimeout(tourner, 900) })) { seTaire(); minuterie = setTimeout(tourner, Math.min(14, p.duree || 8) * 1000) }
  }
  if (!pages.length) return fin()
  $('lecture').hidden = false; $('lecture').classList.remove('cote'); $('lecture').classList.add('dossier'); mode = 'lecture'; montrer()
}

function pastilles() {
  const n = partie ? partie.deductions.filter(d => !partie.affaire.deductions.find(x => x.id === d)?.estSynthese).length : 0
  const t = partie ? partie.affaire.deductions.filter(d => !d.estSynthese).length : 4
  $('pieces').innerHTML = ''
  for (let i = 0; i < t; i++) { const e = document.createElement('i'); e.textContent = ['i', 'ii', 'iii', 'iv', 'v', 'vi'][i] || '•'; e.className = i < n ? 'vu' : ''; $('pieces').append(e) }
  $('compteur').textContent = partie ? `${partie.constats.length} constats` : ''
}

function trouver(ids) {
  const neufs = ids.map(c => relever(partie, c)).filter(Boolean)
  for (const c of neufs) liaison?.envoyer({ type: 'constat', id: c.id })
  if (neufs.length) { sons.indice(); montrerConstat(neufs) }
  pastilles()
}

/** Un examen peut livrer plusieurs constats : une seule note les porte tous. */
function montrerConstat(l) {
  revue = true
  if (renderer.xr.isPresenting) { dire('', l.map(c => `${c.titre} — ${c.texte}`).join(' '), 11000); casque.consigne('Noté au carnet. Tournez-le encore, ou reposez-le.'); casque.rafraichir(); return }
  if (l.length === 1) parler(l[0].texte)
  const f = $('lecture').firstElementChild
  f.innerHTML = l.map(c => `<h2>${inse(c.titre)}</h2><p>${inse(c.texte)}</p>`).join('') + `<p><button class="btn">Noter au carnet</button></p>`
  // La note se pose à côté de l'objet, qui reste en main : on lit, on tourne, on compare, puis on note.
  $('lecture').classList.add('cote'); $('lecture').classList.toggle('deux', l.length > 1); $('lecture').hidden = false; mode = 'lecture'; document.body.classList.add('revue')
  $('consigne').textContent = 'Vous l’avez encore en main : tournez-le à loisir.'; placerRevue()
  const b = f.querySelector('button'); b.focus({ preventScroll: true })
  b.onclick = () => { fermerExamen(); sons.page() }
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
let ouvrir = 0, revue = false   // revue : la note est affichée et l'objet encore manipulable
/** Décale l'objet pour qu'il ne passe pas sous la note. */
function placerRevue() {
  if (!revue || renderer.xr.isPresenting) return
  const r = $('lecture').firstElementChild.getBoundingClientRect(); innerWidth > innerHeight ? examen.decaler((innerWidth - r.left) / 2, 0) : examen.decaler(0, (innerHeight - r.top) / 2)
}
const enMain = () => mode === 'examen' || revue && mode === 'lecture'
function fermerExamen() {
  if (revue) { revue = false; $('lecture').hidden = true; $('lecture').classList.remove('cote', 'deux'); document.body.classList.remove('revue') }
  examen.fermer(); $('examen').hidden = true; $('hud').hidden = false; mode = 'jeu' }
$('fermer').onclick = () => { fermerExamen(); sons.prendre() }

/**
 * Le verdict : posé entre le réquisitoire et l'épilogue, quand l'affaire en prévoit un.
 * Aucune réponse n'est fausse et rien n'est compté : c'est un avis, pas une épreuve.
 */
let verdictDonne = null
function demanderVerdict(v) {
  const f = $('fin').firstElementChild
  f.innerHTML = `<h2>${inse(v.question)}</h2>` + (v.sous_titre ? `<p>${inse(v.sous_titre)}</p>` : '')
  const r = document.createElement('p'); r.className = 'rangee'
  for (const o of v.options) {
    const b = document.createElement('button'); b.className = 'btn creux'; b.textContent = inse(o.texte)
    b.onclick = () => { verdictDonne = o; sons.page(); terminer(true) }
    r.append(b)
  }
  f.append(r)
  $('fin').hidden = false; mode = 'fin'
  // Au casque, les boutons sont étroits : ils portent le mot, et la page porte les trois phrases en entier.
  if (casque.actif) casque.page({ titre: inse(v.question), texte: [v.sous_titre, ...v.options.map(o => `• ${o.texte}`)].filter(Boolean).map(inse).join('\n'),
    actions: v.options.map(o => [inse(o.court || o.texte), () => { verdictDonne = o; terminer(true) }]) })
  r.firstElementChild.focus({ preventScroll: true })
}

function terminer(gagne) {
  const v = partie.affaire.verdict
  if (gagne && v && !verdictDonne) return demanderVerdict(v)
  const t = Math.round((performance.now() - debut) / 1000), g = rang({ secondes: t, erreurs: partie.erreurs, aides: partie.aides })
  const f = $('fin').firstElementChild
  f.innerHTML = `<h2>${gagne ? 'Réquisitoire retenu' : 'Non-lieu'}</h2>`
    + (verdictDonne ? `<p class="rang">${inse(verdictDonne.suite)}</p>` : '')
    + `<p>${inse(gagne ? partie.affaire.epilogue : partie.affaire.echec).replace(/\n/g, '<br>')}</p>`
    + `<p class="rang">${gagne ? g.titre : 'Affaire classée'}<br>Durée : ${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}`
    + ` · Erreurs : ${partie.erreurs} · Conseils : ${partie.aides}${gagne ? `<br>Note : ${g.points} sur 100` : ''}</p>`
    + `<p class="rangee"><button class="btn" id="f-re">Rejouer</button><button class="btn creux" id="f-ac">Accueil</button></p>`
  gagne ? sons.victoire() : sons.erreur(); parler(gagne ? partie.affaire.epilogue : partie.affaire.echec)
  liaison?.envoyer({ type: 'fin', gagne, verdict: verdictDonne?.id })
  $('fin').hidden = false; mode = 'fin'
  if (casque.actif) casque.page({ titre: gagne ? `Réquisitoire retenu — ${g.titre}` : 'Non-lieu', texte: (verdictDonne ? inse(verdictDonne.suite) + '\n\n' : '') + inse(gagne ? partie.affaire.epilogue : partie.affaire.echec) + `\nDurée : ${Math.floor(t / 60)} min. Erreurs : ${partie.erreurs}. Conseils : ${partie.aides}.`, actions: [['Rejouer', () => commencer(partie.affaire.id, partie.difficulte, duo)]] })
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
    b.onclick = () => { for (const x of aff.children) x.setAttribute('aria-pressed', x === b); choix = a.id; ecrire('affaire', a.id); decor(a.id).catch(() => {}) }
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
/** Tout ce qui s'entend part au premier geste du joueur : horloge, feu, et la musique. */
const sonner = () => { try { reveiller(); ambiance({ violon: false }); lancerMusique() } catch { /* son indisponible */ } }
addEventListener('pointerdown', sonner, { once: true }); addEventListener('keydown', sonner, { once: true })
const demarrer = () => { sonner(); commencer(choix, difficulte, false) }
$('seul').onclick = demarrer
$('duo').onclick = () => {
  const c = $('code').value.trim()
  if (!/^\d{4}$/.test(c)) { $('code').style.outline = '3px solid var(--sang)'; $('code').focus(); return }
  sonner(); $('duo').textContent = 'Connexion…'; liaison?.fermer()
  liaison = relier('inspecteur', c, {
    surEtat: e => {
      $('qr').querySelector('.etat').textContent = e === 'lie' ? 'Salle prête. En attente du téléphone…' : e === 'perdu' ? 'Relais injoignable, nouvel essai…' : 'Cette salle est ouverte ailleurs.'
      if (e === 'lie') { $('duo').textContent = 'En attente de l’archiviste…'; if (mode !== 'accueil') dire('', 'Liaison rétablie.') }
      else if (e === 'perdu') { if (mode === 'accueil') $('duo').textContent = 'Relais injoignable, nouvel essai…'; else dire('', 'Liaison perdue, nouvel essai…') }
      else dire('', 'Un autre inspecteur a pris votre place dans cette salle.', 9000)
    },
    surEvenement,
  })
}
/** L'inspecteur ouvre lui-même la salle : un code au hasard, et le QR code qui amène l'archiviste dedans. */
$('b-qr').onclick = () => {
  if (!/^\d{4}$/.test($('code').value.trim())) $('code').value = 1000 + Math.floor(Math.random() * 9000)
  dessinerQR($('qr').querySelector('.dessin'), adresse('archives.html', $('code').value.trim())); $('qr').hidden = false; $('duo').click()
}
$('qr').querySelector('button').onclick = () => { $('qr').hidden = true }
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
  } else if (m.type === 'peer' && mode === 'accueil') {
    $('qr').querySelector('.etat').textContent = m.present ? 'L’archiviste est là. Il choisit l’affaire et la difficulté.' : 'Salle prête. En attente du téléphone…'
  } else if (m.type === 'peer') dire('', m.present ? 'L’archiviste est en ligne.' : 'L’archiviste s’est déconnecté.')
}

/* ============ entrer dans le casque ============ */
async function entrerCasque() {
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] })
    await renderer.xr.setSession(s)
    sonner()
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

/** Le bouton Son fait le tour : tout, sans la musique, muet. */
const etatSon = () => estMuet() ? 2 : musiqueCoupee() ? 1 : 0
const montrerSon = () => { const e = etatSon(); $('b-son').style.opacity = [1, .75, .45][e]; $('b-son').title = ['Son et musique', 'Bruitages seuls', 'Muet'][e] }
$('b-son').onclick = () => {
  const e = (etatSon() + 1) % 3
  if ((e === 2) !== estMuet()) basculerSon()
  basculerMusique(e === 0); if (e === 0) lancerMusique()
  montrerSon(); dire('', $('b-son').title, 1500)
}
montrerSon()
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
/* Deux doigts : on pince pour grossir l'objet examiné, on glisse pour le recadrer. À la souris : la molette. */
const doigts = new Map(); let pince = null
const ecart = () => { const [a, b] = [...doigts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 } }
const lever = e => { doigts.delete(e.pointerId); if (!doigts.size) pince = null }
c.addEventListener('wheel', e => { if (!enMain()) return; e.preventDefault(); examen.zoomer(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), e.clientX, e.clientY) }, { passive: false })
c.addEventListener('pointerdown', e => {
  doigts.set(e.pointerId, [e.clientX, e.clientY])
  if (doigts.size > 1) { if (enMain()) { examen.annuler(); pince = ecart(); tenu = false } return }
  try { c.setPointerCapture(e.pointerId) } catch { /* pointeur simulé */ } ptype = e.pointerType; px = e.clientX; py = e.clientY; course = 0; tenu = true
  if (enMain()) examen.bas(e); else viserSouris(e)
})
c.addEventListener('pointermove', e => {
  ptype = e.pointerType; if (doigts.has(e.pointerId)) doigts.set(e.pointerId, [e.clientX, e.clientY])
  if (pince) { if (doigts.size > 1 && enMain()) { const n = ecart(); examen.zoomer(n.d / Math.max(20, pince.d), n.x, n.y, n.x - pince.x, n.y - pince.y); pince = n } return }
  if (enMain()) return examen.bouge(e)
  viserSouris(e); if (!tenu || mode !== 'jeu') return
  const dx = e.clientX - px, dy = e.clientY - py; course += Math.abs(dx) + Math.abs(dy); px = e.clientX; py = e.clientY
  const k = JOUEUR.regard * (e.pointerType === 'touch' ? 1.5 : 1)
  lacet += dx * k; tangage = Math.max(-1.15, Math.min(1, tangage + dy * k)); if (course > 9) glisse = null
})
const relache = () => { if (!tenu) return; tenu = false; if (enMain()) return examen.haut(); if (mode === 'jeu' && course < 9) cliquer() }
c.addEventListener('pointerup', e => { lever(e); relache() })
c.addEventListener('pointercancel', e => { lever(e); tenu = false; course = 99; examen?.haut() })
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
  if (e.code === 'Escape') { if (!$('qr').hidden) $('qr').hidden = true; else if (revue) $('lecture').querySelector('.btn').click(); else if (mode === 'examen') $('fermer').click(); else if (mode === 'carnet') carnet.masquer() }
})
addEventListener('keyup', e => touches.delete(e.code)); addEventListener('blur', () => touches.clear())
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 76 : JOUEUR.champ
  camera.updateProjectionMatrix(); image?.taille(); examen?.redimensionner(); placerRevue()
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
/**
 * Hors de la marche (examen, carnet, dossiers, accueil), la manette tient un pointeur : stick gauche pour le déplacer,
 * A pour appuyer ou tenir, stick droit pour faire tourner l'objet ou défiler la page, gâchettes pour grossir, B pour reposer.
 */
const main = { x: 0, y: 0, vu: 0, tient: null, a: false, b: false, l: [0, 0] }
const curseur = document.createElement('div'); curseur.id = 'curseur'; curseur.hidden = true; document.body.append(curseur)
function pointeurManette(dt) {
  const g = manette(); if (!g) return; const z = v => Math.abs(v) < .16 ? 0 : v * Math.abs(v), K = innerHeight * 1.15 * dt
  const dx = z(g.axes[0]) * K, dy = z(g.axes[1]) * K, rx = z(g.axes[2]) * K, ry = z(g.axes[3]) * K, a = g.buttons[0].pressed, b = g.buttons[1].pressed, zo = (g.buttons[7]?.value || 0) - (g.buttons[6]?.value || 0)
  if (!main.vu) { main.x = innerWidth / 2; main.y = innerHeight / 2 }
  if (dx || dy || rx || ry || a || b || zo) main.vu = performance.now()
  main.x = Math.max(4, Math.min(innerWidth - 4, main.x + dx)); main.y = Math.max(4, Math.min(innerHeight - 4, main.y + dy))
  const ev = (o, type, x = main.x, y = main.y) => o?.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true, pointerId: 77, pointerType: 'mouse', buttons: type === 'pointerup' ? 0 : 1 }))
  const sous = () => document.elementFromPoint(main.x, main.y)
  if (a && !main.a) { main.tient = sous(); ev(main.tient, 'pointerdown'); main.l = [main.x, main.y] }
  // stick droit : un glissé entier, comme si l'on tenait l'objet
  if (!a && (rx || ry)) { if (enMain()) { if (!main.r) { main.r = [main.x, main.y]; ev(c, 'pointerdown') } main.r[0] += rx; main.r[1] += ry; ev(c, 'pointermove', main.r[0], main.r[1]) } else { let o = sous(); while (o && !(o.scrollHeight > o.clientHeight + 4 && getComputedStyle(o).overflowY !== 'visible')) o = o.parentElement; o?.scrollBy(0, ry) } }
  else if (main.r) { ev(c, 'pointerup', main.r[0], main.r[1]); main.r = null }
  else if (dx || dy) ev(main.tient || sous(), 'pointermove')
  if (!a && main.a) { const o = sous(); ev(main.tient, 'pointerup'); if (o && o !== c && o === main.tient) { o.focus?.(); (o.closest('button,a,label,[role=button]') || o).click?.() } main.tient = null }
  if (b && !main.b) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }))
  if (zo && enMain()) examen.zoomer(Math.exp(zo * dt * 1.6), main.x, main.y)
  main.a = a; main.b = b; padA = a; padY = g.buttons[3].pressed
  curseur.hidden = !main.vu || performance.now() - main.vu > 6000; curseur.classList.toggle('tient', a); curseur.style.transform = `translate(${main.x}px,${main.y}px)`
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

/** Le sous-titre se pose au-dessus de la consigne, quelle que soit sa hauteur (voir --hc dans style.css). */
function hauteurConsigne() { requestAnimationFrame(() => document.documentElement.style.setProperty('--hc', ($('consigne').offsetHeight || 0) + 'px')) }
addEventListener('resize', hauteurConsigne)

/* ============ boucle ============ */
let avant = performance.now(), t = 0, tJeu = 0, pret = false, oreille = 0, foulee = 0
renderer.setAnimationLoop(() => {
  if (!pret || chargement || !app || !examen) return
  const n = performance.now(), ms = n - avant, dt = Math.min(.05, ms / 1000); avant = n; t += dt; tJeu = t
  baisserMusique(mode === 'examen' || mode === 'carnet' || mode === 'lecture' || quelquunParle())
  // le feu ne s'entend que près de l'âtre ; un pas tous les trois quarts de mètre
  if ((oreille -= dt) < 0) { oreille = .3; const f = app.flammes?.find(x => x.id === 'foyer'); reglerFeu(f && partie ? 1 / (1 + ((f.p.x - pos.x) ** 2 + (f.p.z - pos.z) ** 2) * .3) : 0)
    // le tic-tac : tout contre l'horloge, dans sa pièce, et seulement quand on se promène
    const h = app.reperes?.horloge?.position, ici = h && partie && mode === 'jeu' && app.pieceDe(pos.x, pos.z) === app.pieceDe(h.x, h.z); reglerHorloge(ici ? Math.hypot(h.x - pos.x, h.z - pos.z) : Infinity) }
  if (Math.floor(pas / Math.PI) !== foulee) { foulee = Math.floor(pas / Math.PI); bruiter(['cuisine', 'labo', 'cave'].includes(app.pieceDe(pos.x, pos.z)) ? 'pas_carrelage' : 'pas_bois', NIVEAUX.pas) }
  if (!examen.plein || renderer.xr.isPresenting) app.maj(t, dt)
  if (ouvrir && passage < 1) { passage = Math.min(1, passage + dt * .55); app.ouvrirPassage(passage) }
  if (mode === 'accueil') {
    const a = .6 + Math.sin(t * .06) * .3, v = app.accueil || [-2.6, 1.6, 1.2, 1.4, 1.3, -3.6, 1.1, -2.2]
    camera.position.set(v[0] + Math.sin(a) * v[3], v[1], v[2] + Math.cos(a) * v[4])
    camera.lookAt(v[5], v[6], v[7])
  } else if (mode === 'jeu' && !renderer.xr.isPresenting) bouger(dt)
  const xr = renderer.xr.isPresenting
  if (!xr) { if (mode !== 'jeu') pointeurManette(dt); else if (!curseur.hidden) { curseur.hidden = true; main.tient = main.r = null; main.a = true } }
  if (xr) { socle.position.set(pos.x, 0, pos.z); casque.maj(dt) }
  const h = xr ? (casque.mains.find(m => m.pointe)?.pointe || null) : mode === 'jeu' && !tenu ? pointe() : null
  if (h !== sousMain) {
    sousMain = h
    $('nom').textContent = h ? objetDe(h.id)?.nom || '' : ''
    $('nom').classList.toggle('on', !!h && ptype !== 'touch')
    if (h) sons.survol()
  }
  c.style.cursor = enMain() ? (examen.survol() ? 'pointer' : 'grab') : h ? 'pointer' : 'default'
  for (const l of LIEUX) {
    const d = l.p.distanceTo(xr ? tmp.setFromMatrixPosition(camera.matrixWorld) : camera.position)
    // Rien ne se signale tout seul : la pastille n'apparaît que sous le pointeur, ou si l'on a demandé un conseil.
    const montre = l === sousMain || (souffle.l === l && t < souffle.fin)
    const v = mode === 'jeu' && visible(l) && montre ? 1 : 0
    l.s.material.opacity += (v - l.s.material.opacity) * (1 - Math.exp(-9 * dt)); l.s.visible = l.s.material.opacity > .02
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
chargerScene(choix, progres).then(() => progres(1)).then(init)

if (url.has('test')) window.__jeu = {
  THREE, cam: camera, musique: etatMusique, MUSIQUE,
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
  // Contrôle de circulation : depuis le point de départ, à pied, peut-on rejoindre chaque pièce et chaque objet ?
  circulation(ouvert = true) {
    const pas = .05, cle = (i, j) => i + ',' + j, d = app.depart, vus = new Set(), l = (i, j) => app.libre(d.x + i * pas, d.z + j * pas, ouvert)
    const file = l(0, 0) ? [[0, 0]] : []; if (file.length) vus.add('0,0')
    while (file.length) { const [i, j] = file.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = cle(i + a, j + b); if (!vus.has(k) && l(i + a, j + b)) { vus.add(k); file.push([i + a, j + b]) } } }
    const inaccessibles = LIEUX.filter(q => ![0, 1, -1, 2, -2].some(a => [0, 1, -1, 2, -2].some(b => vus.has(cle(Math.round((q.pied.x - d.x) / pas) + a, Math.round((q.pied.z - d.z) / pas) + b))))).map(q => q.id)
    const m2 = {}; for (const k of vus) { const [i, j] = k.split(',').map(Number), n = app.pieceDe(d.x + i * pas, d.z + j * pas); m2[n] = +((m2[n] || 0) + pas * pas).toFixed(3) }
    return { depart: l(0, 0), inaccessibles, 'm² où marcher': m2 }
  },
  // Un meuble dépasse-t-il d'un mur ?
  debords() {
    const P = Object.values(app.PLAN).filter(p => p?.x0 !== undefined)
    return (app.boites || []).filter(({ b }) => !P.some(p => b.min.x > p.x0 - .04 && b.max.x < p.x1 + .04 && b.min.z > p.z0 - .04 && b.max.z < p.z1 + .04)).map(({ nom, b }) => [nom, ...[b.min.x, b.max.x, b.min.z, b.max.z].map(v => +v.toFixed(2))])
  },
  get partie() { return partie }, get mode() { return mode }, get revue() { return revue }, get chargement() { return chargement }, get sceneEnCours() { return sceneEnCours }, get LIEUX() { return LIEUX }, agir, get examen() { return examen }, get carnet() { return carnet },
  get passage() { return passage }, pieceArchive, get app() { return app }, renderer, camera, get scene() { return app.scene }, get image() { return image }, casque, socle, entrerCasque, chargerScene,
  vue(x, z, l, tg) { pos.set(x, 0, z); lacet = l; tangage = tg },
  forcer(ids) { trouver(ids) }, ouvrirCarnet() { $('b-carnet').click() }, fermerExamen,
}
