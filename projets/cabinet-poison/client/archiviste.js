// L'archiviste : les dossiers de la préfecture, sur téléphone ou sur écran.
// Il voit ce que l'inspecteur ne verra jamais, et réciproquement : aucun des deux ne conclut seul.
import { AFFAIRES, affaireParId } from './affaires/index.js'
import { creerPartie, relever, conseil, constat, rang, DIFFICULTES } from './affaire.js'
import { creerCarnet, inse } from './carnet.js'
import { piece as pieceArchive } from './planches.js'
import { relier } from './reseau.js'
import { adresse, dessinerQR } from './qr.js'
import { parler, seTaire } from './enregistrements.js'
import { sons, reveiller, basculerSon, estMuet } from './son.js'

const $ = id => document.getElementById(id), url = new URLSearchParams(location.search)
addEventListener('error', e => {
  if (partie) { dire('Incident technique : ' + e.message); return }
  $('fondu').classList.remove('parti'); $('fondu').textContent = 'Erreur : ' + e.message
})

const code = /^\d{4}$/.test(url.get('code') || '') ? url.get('code') : String(1000 + Math.floor(Math.random() * 9000))
$('code-salle').textContent = code
dessinerQR($('qr-salle'), adresse('inspecteur.html', code))

let partie = null, carnet = null, choix = AFFAIRES[0].id, difficulte = 'normal', images = {}, ouvert = null, debut = 0
const dire = t => { $('soustitre').textContent = inse(t); $('soustitre').classList.add('on') }

const liaison = relier('archiviste', code, {
  surEtat: e => {
    const t = { lie: 'Relié. L’inspecteur peut rejoindre la salle.', perdu: 'Relais injoignable, nouvel essai…', remplace: 'Cette salle est ouverte sur un autre appareil.' }[e]
    $('liaison').textContent = t; if (partie && e !== 'lie') dire(t)
  },
  surEvenement: m => {
    if (m.type === 'peer') {
      $('qr-salle').hidden = !!m.present   // une fois reliés, le dessin ne sert plus
      $('liaison').textContent = m.present ? 'L’inspecteur est là. Choisissez l’affaire.' : 'Relié. En attente de l’inspecteur.'
      if (partie) dire(m.present ? 'L’inspecteur est en ligne.' : 'L’inspecteur s’est déconnecté.')
    } else if (m.type === 'session_seed') {
      let p; try { p = JSON.parse(m.payload) } catch { return }
      if (!partie || partie.affaire.id !== p.affaire) commencer(p)
    } else if (m.type === 'constat' && partie) {
      const c = relever(partie, m.id)
      if (c) { majRayon(); if (!m.rejoue) { sons.page(); dire(`Sur place : ${c.titre.toLowerCase()}.`) } carnet?.ouvert && carnet.dessiner() }
    } else if (m.type === 'deduction' && partie && !partie.deductions.includes(m.id)) {
      partie.deductions.push(m.id); carnet?.ouvert && carnet.dessiner()
      if (!m.rejoue) dire('Une déduction s’est inscrite au carnet.')
    } else if (m.type === 'fin' && partie) terminer(!!m.gagne, m.verdict)
  },
})

/* ---------- accueil ---------- */
for (const a of AFFAIRES) {
  const b = document.createElement('button'); b.className = 'affaire'; b.dataset.id = a.id
  b.innerHTML = `<b>${a.titre}</b><span>${a.date}</span><small>${a.sous_titre}</small>`
  b.onclick = () => { for (const x of $('affaires').children) x.setAttribute('aria-pressed', x === b); choix = a.id }
  $('affaires').append(b)
}
$('affaires').firstElementChild?.setAttribute('aria-pressed', 'true')
for (const [k, d] of Object.entries(DIFFICULTES)) {
  const b = document.createElement('button'); b.innerHTML = `<b>${d.nom}</b><span>${d.texte}</span>`
  b.onclick = () => {
    reveiller(); difficulte = k
    for (const x of $('diff').children) x.setAttribute('aria-pressed', x === b)
    liaison.envoyer({ type: 'start_game', affaire: choix, difficulty: k, nouvelle: true })
    $('liaison').textContent = 'Ouverture du dossier…'
  }
  $('diff').append(b)
}

/* ---------- la partie ---------- */
function commencer(p) {
  partie = creerPartie(affaireParId(p.affaire), p.difficulty); debut = performance.now()
  images = {}
  for (const d of partie.affaire.documents) images[d.id] = pieceArchive(d.type, partie.affaire.id).toDataURL()
  carnet = creerCarnet(partie, {
    deduction: dep => { sons.indice(); liaison.envoyer({ type: 'deduction', id: dep.id }) },
    reponse: (q, o, juste) => { juste ? sons.declic() : sons.erreur(); liaison.envoyer({ type: 'reponse', q: q.id, o: o.id, juste }) },
    fin: g => { liaison.envoyer({ type: 'fin', gagne: g }); terminer(g) },
    conseil: () => dire(conseil(partie)),
  })
  $('accueil').hidden = $('fin').hidden = true; $('hud').hidden = $('rayon').hidden = false
  majRayon(); dire('Ouvrez un dossier, lisez-le, puis notez-le au carnet.')
  // qui l'on est et pourquoi l'on est là, avant d'ouvrir le premier dossier
  const r = partie.affaire.role, f = $('role').firstElementChild
  if (r) { f.innerHTML = `<h2>Qui vous êtes</h2><img alt=""><p>${inse(r.archiviste)} ${inse(r.pourquoi)}</p><p>Votre collègue fouille les lieux. Il ne voit pas vos dossiers, et vous ne voyez pas ce qu’il trouve : racontez-vous tout.</p><p><button class="btn">Ouvrir les dossiers</button></p>`; f.querySelector('img').src = pieceArchive('ordre', partie.affaire.id).toDataURL(); f.querySelector('button').onclick = () => { $('role').hidden = true; seTaire(); sons.page() }; $('role').hidden = false; parler(r.archiviste) }
}

function majRayon() {
  const r = $('rayon'); r.innerHTML = ''
  for (const d of partie.affaire.documents) {
    const lu = (d.donne || []).every(c => partie.constats.includes(c))
    const a = document.createElement('article'); a.className = 'dossier' + (lu ? ' lu' : '')
    const i = new Image(); i.src = images[d.id]; i.alt = d.nom; i.loading = 'lazy'
    const b = document.createElement('b'); b.textContent = d.nom
    a.append(i, b); a.onclick = () => montrer(d); r.append(a)
  }
  const n = partie.constats.filter(c => partie.affaire.documents.some(d => d.donne.includes(c))).length
  $('compteur').textContent = `${n} / ${partie.affaire.documents.length} dossiers`
  $('pieces').innerHTML = ''
  const t = partie.affaire.deductions.filter(d => !d.estSynthese).length
  for (let i = 0; i < t; i++) {
    const e = document.createElement('i'); e.textContent = ['i', 'ii', 'iii', 'iv', 'v', 'vi'][i] || '•'
    e.className = i < partie.deductions.filter(x => !partie.affaire.deductions.find(y => y.id === x)?.estSynthese).length ? 'vu' : ''
    $('pieces').append(e)
  }
}

function montrer(d) {
  ouvert = d; sons.page(); parler(`piece ${partie.affaire.id} ${d.type}`)
  $('loupe').querySelector('img').src = images[d.id]
  const lu = (d.donne || []).every(c => partie.constats.includes(c))
  $('l-noter').textContent = lu ? 'Déjà noté' : 'Noter au carnet'; $('l-noter').disabled = lu
  $('loupe').hidden = false
}
$('l-fermer').onclick = () => { $('loupe').hidden = true; ouvert = null; seTaire() }
$('l-noter').onclick = () => {
  if (!ouvert) return
  for (const c of ouvert.donne) {
    const neuf = relever(partie, c)
    if (neuf) { liaison.envoyer({ type: 'constat', id: c }); dire(`Noté : ${neuf.titre}`) }
  }
  sons.indice(); $('loupe').hidden = true; ouvert = null; majRayon(); carnet?.ouvert && carnet.dessiner()
}
$('b-carnet').onclick = () => { if (partie) { sons.page(); carnet.montrer() } }
$('b-son').onclick = () => { $('b-son').style.opacity = basculerSon() ? .45 : 1 }
$('b-son').style.opacity = estMuet() ? .45 : 1
addEventListener('keydown', e => { if (e.code === 'Escape') { if (!$('loupe').hidden) $('l-fermer').click(); else if (carnet?.ouvert) carnet.masquer() } })

/** `verdict` : l'avis que l'inspecteur a donné au jury, quand l'affaire en demande un. */
function terminer(gagne, verdict = null) {
  if (!partie) return
  const t = Math.round((performance.now() - debut) / 1000), g = rang({ secondes: t, erreurs: partie.erreurs, aides: partie.aides })
  const v = verdict && partie.affaire.verdict?.options.find(o => o.id === verdict)
  const f = $('fin').firstElementChild
  f.innerHTML = `<h2>${gagne ? 'Réquisitoire retenu' : 'Non-lieu'}</h2>`
    + (v ? `<p class="rang">${inse(v.suite)}</p>` : '')
    + `<p>${inse(gagne ? partie.affaire.epilogue : partie.affaire.echec).replace(/\n/g, '<br>')}</p>`
    + `<p class="rang">${gagne ? g.titre : 'Affaire classée'} · ${Math.floor(t / 60)} min ${String(t % 60).padStart(2, '0')}</p>`
    + `<p><button class="btn" id="f-re">Nouvelle affaire</button></p>`
  gagne ? sons.victoire() : sons.erreur()
  carnet?.masquer(); $('loupe').hidden = $('role').hidden = true; $('rayon').hidden = true; $('fin').hidden = false
  $('f-re').onclick = () => { $('fin').hidden = true; $('accueil').hidden = false; $('hud').hidden = true; partie = null }
}

Promise.all(['Homemade Apple', 'Pinyon Script', 'Reenie Beanie', 'IM Fell English', 'IM Fell English SC', 'Courier Prime'].map(f => document.fonts.load(`20px "${f}"`))).catch(() => {}).then(() => { $('accueil').hidden = false; $('fondu').classList.add('parti') })
if (url.has('test')) window.__arch = { get partie() { return partie }, montrer, commencer, carnet: () => carnet, liaison }
