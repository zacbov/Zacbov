// Le carnet : la seule façon de raisonner. On y coche des constats, on les présente ensemble,
// et ce qui tient s'inscrit à droite. Les deux joueurs ont le même carnet ; leurs constats diffèrent.

import { relever, presenter, ouvertes, constat, sourceDe, aRapprocher, requisitoireOuvert, repondre, restantes, DIFFICULTES } from './affaire.js'

import { piece as pieceArchive } from './planches.js'

const $ = id => document.getElementById(id)
const inse = t => String(t).replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
const el = (balise, classe, texte) => { const e = document.createElement(balise); if (classe) e.className = classe; if (texte) e.textContent = inse(texte); return e }

/**
 * Monte le carnet dans la page.
 * `sur` reçoit les événements : deduction(d), reponse(q, o, juste), fin(gagne), conseil(), note(constat).
 * `sur.dossiers` : vrai en solo. L'enquêteur a alors les archives dans son carnet, faute de collègue pour les lire.
 */
export function creerCarnet(partie, sur = {}) {
  const choisis = new Set(), images = {}
  let dossier = null
  let onglet = 'constats'

  const racine = $('carnet'), page = racine.querySelector('.page')

  function dessiner() {
    page.innerHTML = ''; const encore = new Set(reste()); for (const id of [...choisis]) if (!encore.has(id) && !partie.deductions.includes(id)) choisis.delete(id)
    const tete = el('div', 'tete')
    tete.append(el('h2', null, partie.affaire.titre))
    const nav = el('div', 'onglets')
    for (const [k, n] of [['constats', 'Constats'], ...(sur.dossiers ? [['archives', 'Archives']] : []), ['deductions', 'Déductions'], ['requisitoire', 'Réquisitoire']]) {
      const b = el('button', 'onglet' + (onglet === k ? ' actif' : ''), n)
      if (k === 'requisitoire' && !requisitoireOuvert(partie)) b.classList.add('ferme')
      b.onclick = () => { onglet = k; dossier = null; dessiner() }
      nav.append(b)
    }
    tete.append(nav)
    const fermer = el('button', 'btn creux', 'Refermer'); fermer.onclick = () => masquer(); tete.append(fermer)
    page.append(tete)

    if (onglet === 'constats') dessinerConstats()
    else if (onglet === 'archives') dessinerArchives()
    else if (onglet === 'deductions') dessinerDeductions()
    else dessinerRequisitoire()
  }

  const reste = () => aRapprocher(partie)
  function dessinerConstats() {
    const aide = DIFFICULTES[partie.difficulte].aide
    const corps = el('div', 'colonnes')
    const gauche = el('div', 'colonne')
    gauche.append(el('h3', null, 'Ce que vous avez relevé'))
    if (!partie.constats.length) gauche.append(el('p', 'vide', 'Rien encore. Fouillez, et lisez les dossiers.'))

    const servis = new Set(partie.deductions.flatMap(id => partie.affaire.deductions.find(d => d.id === id)?.exige || []))
    // Un constat quitte la page dès que toutes ses déductions sont écrites ; il reste s'il doit encore servir ailleurs.
    if (partie.constats.length && !reste().length) gauche.append(el('p', 'vide', 'Tout ce que vous avez relevé a servi. Il reste vos déductions.'))
    for (const id of reste()) {
      const c = constat(partie.affaire, id)
      const f = el('article', 'constat' + (choisis.has(id) ? ' pris' : '') + (aide && !servis.has(id) ? ' neuf' : ''))
      f.append(el('b', null, c.titre), el('p', null, c.texte))
      f.append(el('span', 'ou', sourceDe(partie.affaire, id) === 'piece' ? 'sur place' : 'aux archives'))
      f.onclick = () => { choisis.has(id) ? choisis.delete(id) : choisis.add(id); dessiner() }
      gauche.append(f)
    }
    // Les déductions déjà écrites sont présentables à leur tour, pour la synthèse.
    for (const id of partie.deductions) {
      const d = partie.affaire.deductions.find(x => x.id === id)
      const f = el('article', 'constat etabli' + (choisis.has(id) ? ' pris' : ''))
      f.append(el('b', null, d.titre), el('span', 'ou', 'déduction'))
      f.onclick = () => { choisis.has(id) ? choisis.delete(id) : choisis.add(id); dessiner() }
      gauche.append(f)
    }

    const droite = el('div', 'colonne')
    droite.append(el('h3', null, 'Rapprocher'))
    droite.append(el('p', 'vide', choisis.size < 2
      ? 'Cochez deux constats ou plus, puis présentez-les. Un bon rapprochement s’inscrit au carnet ; un mauvais vous vaudra une leçon, sans pénalité.'
      : `${choisis.size} éléments retenus.`))
    const b = el('button', 'btn', 'Présenter au carnet'); b.disabled = choisis.size < 2
    b.onclick = () => {
      const r = presenter(partie, [...choisis])
      const m = el('div', 'verdict ' + r.etat)
      if (r.etat === 'etablie') { m.append(el('b', null, r.deduction.titre), el('p', null, r.texte)); choisis.clear(); sur.deduction?.(r.deduction) }
      else m.append(el('p', null, r.texte))
      dessiner(); page.querySelector('.colonne:last-child').append(m)
      if (r.etat === 'etablie' && requisitoireOuvert(partie)) {
        page.querySelector('.colonne:last-child').append(el('p', 'ouvert', 'Vous en savez assez pour rédiger le réquisitoire.'))
      }
    }
    droite.append(b)
    const c = el('button', 'btn creux', 'Un conseil'); c.onclick = () => sur.conseil?.(); droite.append(c)
    corps.append(gauche, droite); page.append(corps)
  }

  /** Les dossiers de la préfecture : on en ouvre un, on le lit, et l'on note ce qu'on y a trouvé. */
  function dessinerArchives() {
    const l = el('div', 'colonne large'), image = d => images[d.id] || (images[d.id] = pieceArchive(d.type, partie.affaire.id).toDataURL())
    const lu = d => (d.donne || []).every(c => partie.constats.includes(c))
    if (dossier) {
      const d = dossier, f = el('div', 'dossier-ouvert'), i = new Image(); i.src = image(d); i.alt = d.nom; f.append(i)
      const r = el('div', 'rangee'), n = el('button', 'btn', lu(d) ? 'Déjà noté' : 'Noter au carnet'), v = el('button', 'btn creux', 'Remettre au rayon')
      n.disabled = lu(d); n.onclick = () => { for (const c of d.donne) { const x = relever(partie, c); if (x) sur.note?.(x) } dossier = null; onglet = 'constats'; dessiner() }
      v.onclick = () => { dossier = null; dessiner() }; r.append(n, v)
      sur.lire?.(d); l.append(el('h3', null, d.nom), r, f); page.append(l); racine.scrollTop = page.scrollTop = 0; return
    }
    l.append(el('h3', null, 'Les dossiers de l’enquête'), ...(partie.affaire.role ? [el('p', 'rappel', `${partie.affaire.role.qui} ${partie.affaire.role.pourquoi}`)] : []), el('p', 'vide', 'Ouvrez un dossier, lisez-le, et notez ce qui servira.'))
    const g = el('div', 'rayonnage')
    for (const d of partie.affaire.documents) {
      const b = el('button', 'dos' + (lu(d) ? ' lu' : '')), i = new Image(); i.src = image(d); i.alt = ''; b.append(i, el('b', null, d.nom + (lu(d) ? ' · lu' : ''))); b.onclick = () => { dossier = d; dessiner() }; g.append(b)
    }
    l.append(g); page.append(l)
  }

  function dessinerDeductions() {
    const l = el('div', 'colonne large')
    l.append(el('h3', null, 'Ce qui tient debout'))
    if (!partie.deductions.length) l.append(el('p', 'vide', 'Le carnet est vierge. Rapprochez d’abord vos constats.'))
    for (const id of partie.deductions) {
      const d = partie.affaire.deductions.find(x => x.id === id)
      const f = el('article', 'ecrit' + (d.estSynthese ? ' synthese' : ''))
      f.append(el('b', null, d.titre), el('p', null, d.texte), el('p', 'appui', 'D’après : ' + d.exige.map(e => constat(partie.affaire, e)?.titre || partie.affaire.deductions.find(x => x.id === e)?.titre).join(' ; ') + '.'))
      l.append(f)
    }
    const reste = ouvertes(partie).length
    if (reste) l.append(el('p', 'vide', `Encore ${reste === 1 ? 'un rapprochement possible' : reste + ' rapprochements possibles'} avec ce que vous avez déjà.`))
    page.append(l)
  }

  function dessinerRequisitoire() {
    const l = el('div', 'colonne large')
    if (!requisitoireOuvert(partie)) {
      l.append(el('h3', null, 'Le juge ne vous recevra pas encore'))
      l.append(el('p', 'vide', 'Il manque au moins une déduction pour soutenir chaque point de l’accusation.'))
      page.append(l); return
    }
    l.append(el('h3', null, 'Réquisitoire'))
    const max = DIFFICULTES[partie.difficulte].essais
    l.append(el('p', 'vide', partie.fini ? '' : max - partie.erreurs > 0
      ? `Vous pouvez vous tromper encore ${max - partie.erreurs} fois.`
      : 'Une seule erreur et l’affaire est classée.'))
    for (const q of partie.affaire.requisitoire) {
      const f = el('article', 'question')
      f.append(el('b', null, q.question))
      const signee = partie.reponses[q.id]
      for (const o of q.options) {
        if (signee && signee !== o.id) continue
        const b = el('button', 'option' + (signee === o.id ? ' signee' : ''), o.texte)
        if (signee || partie.fini) b.disabled = true
        else b.onclick = () => {
          const r = repondre(partie, q.id, o.id)
          sur.reponse?.(q, o, r.juste)
          dessiner()
          const z = page.querySelector('.colonne')
          z.append(el('div', 'verdict ' + (r.juste ? 'etablie' : 'piege'), r.texte))
          if (r.fini) { masquer(); sur.fin?.(r.gagne) }
        }
        f.append(b)
      }
      l.append(f)
    }
    page.append(l)
  }

  const montrer = () => { racine.hidden = false; dessiner() }
  const masquer = () => { racine.hidden = true; sur.fermer?.() }
  return { montrer, masquer, dessiner, get ouvert() { return !racine.hidden }, choisis }
}

export { inse }
