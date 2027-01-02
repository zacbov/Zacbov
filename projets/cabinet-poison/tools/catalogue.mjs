// Tout ce qui se dit et s'entend dans le jeu, relevé dans les affaires et les examens eux-mêmes. Sert à l'outil d'enregistrement et à la construction.
import fs from 'node:fs'
import { TOUTES } from '../client/affaires/index.js'
import { QUOI, ETAPES } from '../client/bruitages.js'
import { cleDe } from '../client/cle.js'
/** Les pièces qu'un témoin peut lire à voix haute : qui parle, comment. Les tableaux et registres restent muets. */
export const TEMOINS = {
  girard: { pv: ['Mme Vasseur, concierge', 'Femme, 55 ans. Bavarde, sûre d’elle.'] }, noziere: { pv: ['Le docteur Déron', 'Homme, 50 ans. Sec, un peu vexé.'], rapport: ['Un sergent des pompiers', 'Homme, 40 ans. Rapport lu d’une traite.'] },
  lafarge: { brun: ['Anna Brun', 'Femme, 40 ans. Précise, accusatrice.'], medecin: ['Le docteur Massénat', 'Homme, 60 ans. Posé.'], pontier: ['Emma Pontier', 'Femme, 25 ans. Gênée, fidèle à Marie.'], orfila: ['M. Orfila', 'Homme, 53 ans. Autorité, léger accent espagnol.'] },
  crippen: { guilde: ['La trésorière de la Guilde', 'Femme, 45 ans. Inquiète.'], dew: ['L’inspecteur Dew', 'Homme, 47 ans. Calme, fatigué.'], montrose: ['Le capitaine Kendall', 'Homme, 36 ans. Amusé d’avoir deviné.'] },
  palmer: { mills: ['Elizabeth Mills', 'Femme, 22 ans. Simple, encore effrayée.'], taylor: ['Le professeur Taylor', 'Homme, 49 ans. Savant, contrarié.'], roberts: ['Charles Roberts', 'Homme, 20 ans. S’excuse beaucoup.'], newton: ['Charles Newton', 'Homme, 25 ans. Hésitant, fuyant.'], herring: ['George Herring', 'Homme, 35 ans. Commerçant, pressé.'] },
}
const lisible = t => t.replace(/\\'/g, '’').replace(/\s+/g, ' ').trim()
const chaines = s => [...s.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => lisible(m[1]))
/** Le contenu entre parenthèses ou accolades qui commence à i. */
function bloc(s, i) { const o = s[i], f = { '(': ')', '{': '}', '[': ']' }[o]; let n = 0, q = null; for (let k = i; k < s.length; k++) { const c = s[k]; if (q) { if (c === '\\') k++; else if (c === q) q = null } else if (c === "'" || c === '`') q = c; else if (c === o) n++; else if (c === f && !--n) return s.slice(i, k + 1) } return '' }
const examens = fs.readFileSync(new URL('../client/examen.js', import.meta.url), 'utf8'), planches = fs.readFileSync(new URL('../client/planches.js', import.meta.url), 'utf8')
/** Ce qu'on dit pendant un examen : les remarques (ui.dire) et les réponses aux mauvais choix (faux). */
function repliques(ex) {
  const i = examens.search(new RegExp('\\n    ' + ex + '\\(\\) \\{')); if (i < 0) return []
  const s = examens.slice(i, i + 10 + examens.slice(i + 10).search(/\n    \},?\n/)), L = []
  for (const m of s.matchAll(/ui\.dire\(|faux: (?=[{'])/g)) { const k = m.index + m[0].length; L.push(...(m[0][0] === 'u' ? chaines(bloc(s, k - 1)) : s[k] === '{' ? chaines(bloc(s, k)) : chaines(s.slice(k, s.indexOf("'", k + 1) + 400)).slice(0, 1))) }
  return [...new Set(L)].filter(t => / /.test(t) && t.length > 9)
}
/** Le texte d'une pièce, tel qu'il est dessiné. */
function texteDe(affaire, type) {
  const a = affaire === 'girard' ? planches.indexOf('function pieceNeuve') : planches.indexOf('function piece' + affaire[0].toUpperCase() + affaire.slice(1)), i = planches.indexOf(`type === '${type}'`, a), s = bloc(planches, planches.indexOf('{', i))
  const L = [...s.matchAll(/(entete\(|tete\(|tampon\(|para\(g, )?(?:g, w, )?'((?:[^'\\]|\\.)*)'/g)].filter(m => m[1] === 'para(g, ' || !m[1] && m[2].length > 44).map(m => lisible(m[2]))
  return L.filter(t => !/^(Témoin|Lu et persisté|Signé|Le brigadier|à Brive|Janvier 1840|En marge|Marconi|39 Hilldrop|Note du|Note :|Question du|Commissariat du|Doyen de la|Albion House|Rapport du chef|Anvers-Québec|Beaufort Build|Lecture faite|Appeler M|Une ombre|Joint au|Examen fait|Observation d)/.test(t)).join(' ').replace(/[«»]\s?/g, '').trim()
}
const secondes = t => Math.max(1, Math.round(t.split(/\s+/).length / 2.5))
/** Les numéros sont gardés dans enregistrements/numeros.json : corriger un texte ne décale jamais les fichiers déjà enregistrés. */
const REG = new URL('../enregistrements/numeros.json', import.meta.url)
export function voix() {
  const L = [], vus = new Set(), num = fs.existsSync(REG) ? JSON.parse(fs.readFileSync(REG)) : {}, avant = JSON.stringify(num)
  for (const a of TOUTES) {
    const mettre = (prio, partie, personnage, jeu, texte, cle = texte) => { const k = cleDe(cle); if (!texte || vus.has(k)) return; vus.add(k); num[k] ||= `${a.id}_${String(1 + Object.values(num).filter(f => f.startsWith(a.id + '_')).length).padStart(3, '0')}`; L.push({ fichier: num[k], affaire: a.id, titre: a.titre, sous: a.sous_titre, prio, partie, personnage, jeu, texte: texte.replace(/\s*\n\s*/g, ' '), cle: k, secondes: secondes(texte) }) }
    const N = ['Le narrateur', 'Voix grave, proche, sans emphase.'], V = ['L’enquêteur (vous)', 'À mi-voix, on réfléchit tout haut.']
    if (a.role) { mettre(1, 'Ouverture', ...N, `${a.role.qui} ${a.role.pourquoi}`) ; mettre(2, 'Ouverture', ...N, a.role.archiviste) }
    for (const p of a.prologue) mettre(1, 'Ouverture', ...N, p.texte); mettre(1, 'Ouverture', ...N, a.ouverture)
    for (const d of a.documents) { const t = TEMOINS[a.id]?.[d.type]; if (t) mettre(2, 'Archives : ' + d.nom, ...t, texteDe(a.id, d.type), `piece ${a.id} ${d.type}`) }
    for (const o of a.pieces) for (const t of repliques(o.examen)) mettre(3, 'Examen : ' + o.nom, ...V, t)
    for (const c of a.constats) if (a.pieces.some(o => o.donne?.includes(c.id))) mettre(3, 'Constat : ' + c.titre, ...V, c.texte)
    mettre(1, 'Fin', ...N, a.epilogue.replace(/LES FAITS\.\s*/, '').replace(/CE QUI EST INVENTÉ[\s\S]*?(?=N’identifiez|$)/, ''), a.epilogue); mettre(1, 'Fin', ...N, a.echec)
  }
  if (JSON.stringify(num) !== avant) fs.writeFileSync(REG, JSON.stringify(num, null, 1))
  return L
}
export const bruits = () => Object.entries(QUOI).flatMap(([famille, l]) => Object.entries(l).map(([nom, [quoi, duree, conseil]]) => ({ famille, nom, quoi, duree, conseil })))
export { ETAPES }
