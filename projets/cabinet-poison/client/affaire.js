// Moteur d'enquête écrite : aucune dépendance à l'écran, donc testable seul.
// Une affaire se joue en trois temps : relever des CONSTATS, en tirer des DÉDUCTIONS, puis signer un RÉQUISITOIRE.
// Rien n'est tiré au hasard : l'affaire est écrite, et la même partie se déroule à l'identique sur les deux appareils.

/* RÉGLAGES DE DIFFICULTÉ
   aide     : true = le carnet souligne les constats encore inutilisés, et le réquisitoire annonce les questions ouvertes
   essais   : nombre de réponses fausses tolérées dans le réquisitoire avant l'échec
   combines : nombre maximal de constats qu'on peut présenter d'un coup (3 = confortable, 0 = sans limite) */
export const DIFFICULTES = {
  facile: { nom: 'Stagiaire', aide: true, essais: 4, texte: 'Le carnet vous guide, quatre erreurs tolérées' },
  normal: { nom: 'Inspecteur', aide: false, essais: 2, texte: 'Carnet muet, deux erreurs tolérées' },
  difficile: { nom: 'Juge d’instruction', aide: false, essais: 0, texte: 'Carnet muet, aucune erreur permise' },
}

/** Vrai si les deux listes contiennent exactement les mêmes identifiants. */
const memeJeu = (a, b) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')

/**
 * Partie en cours sur une affaire donnée.
 * L'état tient dans trois ensembles : constats relevés, déductions établies, réponses signées.
 */
export function creerPartie(affaire, difficulte = 'normal') {
  const d = DIFFICULTES[difficulte] ? difficulte : 'normal'
  return {
    affaire, difficulte: d,
    constats: [],       // ids relevés sur la scène ou dans les archives
    deductions: [],     // ids de déductions établies
    reponses: {},       // id de question -> id d'option signée
    erreurs: 0,
    aides: 0,
    fini: false,
    gagne: false,
  }
}

export const constat = (a, id) => a.constats.find(c => c.id === id)
export const deduction = (a, id) => a.deductions.find(x => x.id === id)

/** Source d'un constat : un objet de la scène (« piece ») ou une pièce d'archive (« document »). */
export const sourceDe = (a, id) => {
  const c = constat(a, id)
  return c && (a.pieces.find(p => p.donne?.includes(id)) ? 'piece' : 'document')
}

/** Relève un constat. Renvoie le constat si c'est la première fois, sinon null. */
export function relever(p, id) {
  if (p.fini || !constat(p.affaire, id) || p.constats.includes(id)) return null
  p.constats.push(id)
  return constat(p.affaire, id)
}

/** Un élément présentable au carnet : un constat relevé, ou une déduction déjà écrite (pour la synthèse finale). */
export const tenu = (p, id) => p.constats.includes(id) || p.deductions.includes(id)

/** Un constat a fini de servir quand toutes les déductions qui s'appuient sur lui sont écrites. */
export const aServi = (p, id) => { const d = p.affaire.deductions.filter(x => x.exige.includes(id)); return d.length > 0 && d.every(x => p.deductions.includes(x.id)) }
/** Les constats qu'il reste à rapprocher : les autres quittent le carnet, la déduction les remplace. */
export const aRapprocher = p => p.constats.filter(id => !aServi(p, id))

/** Le dossier d'ouverture : d'abord qui l'on est et pourquoi l'on est là, puis les pages de l'affaire. */
export function dossierOuverture(a, seul = true) {
  const r = a.role, tete = r ? [{ page: 'ordre', titre: 'Qui vous êtes', texte: `${r.qui} ${r.pourquoi}`, duree: 14 }] : []
  return [...tete, ...(a.prologue || []).filter(p => !p.solo || seul)]
}

/** Déductions encore possibles compte tenu des constats relevés et des déductions déjà faites. */
export function ouvertes(p) {
  return p.affaire.deductions.filter(x =>
    !p.deductions.includes(x.id) &&
    x.exige.every(c => tenu(p, c)) &&
    (x.apres || []).every(y => p.deductions.includes(y)))
}

/**
 * Le joueur présente un groupe de constats au carnet.
 * Renvoie { etat, deduction? , texte } :
 *   'etablie'  la déduction est juste et s'inscrit au carnet
 *   'connue'   déjà établie
 *   'piege'    raisonnement séduisant mais faux : le texte explique pourquoi
 *   'manque'   le groupe fait partie d'une déduction, mais il y manque quelque chose
 *   'rien'     ces constats ne disent rien ensemble
 */
export function presenter(p, ids) {
  const l = [...new Set(ids)].filter(i => tenu(p, i))
  if (l.length < 2) return { etat: 'rien', texte: 'Un constat seul ne prouve rien. Rapprochez-en au moins deux.' }

  const faite = p.affaire.deductions.find(x => memeJeu(x.exige, l) && p.deductions.includes(x.id))
  if (faite) return { etat: 'connue', deduction: faite, texte: 'Vous l’avez déjà écrit.' }

  const juste = p.affaire.deductions.find(x => memeJeu(x.exige, l))
  if (juste) {
    const avant = (juste.apres || []).filter(y => !p.deductions.includes(y))
    if (avant.length) return { etat: 'manque', texte: juste.ordre || 'Il vous manque une étape avant celle-ci.' }
    p.deductions.push(juste.id)
    return { etat: 'etablie', deduction: juste, texte: juste.texte }
  }

  const piege = (p.affaire.pieges || []).find(x => memeJeu(x.exige, l))
  if (piege) { p.erreurs += 0; return { etat: 'piege', texte: piege.texte } }

  // Le groupe est-il un sous-ensemble d'une déduction atteignable ? On le dit sans donner la pièce manquante.
  const partiel = p.affaire.deductions.some(x => !p.deductions.includes(x.id) && l.every(c => x.exige.includes(c)))
  return { etat: partiel ? 'manque' : 'rien', texte: partiel
    ? 'Vous tenez un bout du fil. Il manque encore une pièce pour que cela tienne devant un juge.'
    : 'Ces constats ne se répondent pas. Cherchez ce qui les relierait.' }
}

/** Le réquisitoire ne s'ouvre que lorsque toutes les déductions exigées par les questions sont établies. */
export const requisitoireOuvert = p =>
  p.affaire.requisitoire.every(q => q.options.some(o => o.exige && p.deductions.includes(o.exige)))

/** Questions auxquelles il manque encore une réponse. */
export const restantes = p => p.affaire.requisitoire.filter(q => !p.reponses[q.id])

/**
 * Signe une réponse du réquisitoire.
 * Renvoie { juste, texte, fini, gagne }.
 */
export function repondre(p, question, option) {
  if (p.fini) return { juste: false, texte: 'L’affaire est close.', fini: true, gagne: p.gagne }
  const q = p.affaire.requisitoire.find(x => x.id === question)
  const o = q?.options.find(x => x.id === option)
  if (!q || !o || p.reponses[question]) return { juste: false, texte: '', fini: false, gagne: false }

  const juste = !!o.exige && p.deductions.includes(o.exige) && o.juste === true
  if (!juste) {
    p.erreurs++
    const max = DIFFICULTES[p.difficulte].essais
    if (p.erreurs > max) { p.fini = true; p.gagne = false; return { juste: false, texte: o.refus || q.refus || '', fini: true, gagne: false } }
    return { juste: false, texte: o.refus || q.refus || 'Le dossier ne porte pas cela.', fini: false, gagne: false }
  }
  p.reponses[question] = option
  if (!restantes(p).length) { p.fini = true; p.gagne = true }
  return { juste: true, texte: o.suite || '', fini: p.fini, gagne: p.gagne }
}

/** Un coup de pouce, facturé : nomme un endroit à fouiller ou un rapprochement à tenter. */
export function conseil(p) {
  p.aides++
  const manquants = p.affaire.constats.filter(c => !p.constats.includes(c.id))
  const prete = ouvertes(p)[0]
  if (prete && manquants.length < p.affaire.constats.length / 2) return prete.indice || 'Relisez vos constats : deux d’entre eux se répondent.'
  if (manquants.length) return manquants[0].ou || `Il reste à voir : ${manquants[0].titre}.`
  if (prete) return prete.indice || 'Deux de vos constats se répondent.'
  return 'Vous avez tout. Ouvrez le réquisitoire.'
}

/** Appréciation finale : minutes écoulées, erreurs, coups de pouce. */
export function rang({ secondes, erreurs, aides }) {
  const points = Math.max(0, 100 - erreurs * 20 - aides * 7 - Math.max(0, Math.floor((secondes - 1200) / 60)) * 3)
  return { points, titre: points >= 90 ? 'Magistrat instructeur' : points >= 65 ? 'Inspecteur principal' : points >= 35 ? 'Agent de la Sûreté' : 'Témoin de passage' }
}
