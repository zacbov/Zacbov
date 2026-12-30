// La musique de fond : « Shadows In Amber » (hazygroove), fournie par Tice. Un seul lecteur, lu au fil de l'eau : elle ne pèse pas en mémoire.
// Elle passe par la même table de mixage que les bruitages : le bouton Son les règle ensemble.
import piste from './audio/shadows-in-amber.mp3'
import { brancher } from './son.js'

/* RÉGLAGES DE LA MUSIQUE
   volume  : force en jeu (0 = muet ; 0,15 discret ; 0,3 présent ; au-delà elle couvre les bruitages)
   examen  : part gardée quand on tient un objet ou qu'on lit (1 = inchangée, 0,5 = moitié)
   montee  : secondes pour changer de niveau en douceur
   silence : secondes de repos entre deux passages du morceau */
export const MUSIQUE = { volume: .22, examen: .6, montee: 1.6, silence: 9 }

let lecteur = null, prise = null, coupee = false, creux = false, attente = 0
try { coupee = localStorage.getItem('poisons.musique') === '0' } catch { /* stockage indisponible */ }
export const musiqueCoupee = () => coupee
const doser = () => prise?.regler(coupee ? 0 : MUSIQUE.volume * (creux ? MUSIQUE.examen : 1), MUSIQUE.montee)
const jouer = () => { if (!document.hidden && !coupee) lecteur?.play().catch(() => {}) }

/** À appeler sur un geste du joueur : les navigateurs refusent tout son avant le premier clic. */
export function lancerMusique() {
  if (!lecteur) {
    lecteur = new Audio(URL.createObjectURL(new Blob([piste], { type: 'audio/mpeg' }))); lecteur.preload = 'auto'
    prise = brancher(lecteur)
    if (!prise) { lecteur = null; return }
    lecteur.addEventListener('ended', () => { clearTimeout(attente); attente = setTimeout(() => { lecteur.currentTime = 0; jouer() }, MUSIQUE.silence * 1000) })
    document.addEventListener('visibilitychange', () => document.hidden ? lecteur.pause() : lecteur.ended || jouer())
  }
  doser(); jouer()
}
/** Coupe ou remet la musique seule. Rend vrai si elle joue. */
export function basculerMusique(oui) { coupee = !oui; try { localStorage.setItem('poisons.musique', oui ? '1' : '0') } catch { /* rien */ } doser(); oui ? jouer() : setTimeout(() => coupee && lecteur?.pause(), MUSIQUE.montee * 1000); return oui }
/** Elle s'efface un peu quand on examine un objet ou qu'on lit. */
export function baisserMusique(oui) { if (creux !== oui) { creux = oui; doser() } }
export const etatMusique = () => ({ prete: !!lecteur, joue: !!lecteur && !lecteur.paused, t: lecteur?.currentTime || 0, duree: lecteur?.duration || 0, coupee })
