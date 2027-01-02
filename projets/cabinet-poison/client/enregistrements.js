// Les vrais enregistrements : voix et bruitages déposés dans enregistrements/. Tant qu'un fichier manque, le jeu s'en passe (son calculé, ou silence).
// La liste « virtuel:sons » est écrite par tools/build.mjs d'après les fichiers présents.
import { VOIX, BRUITS } from 'virtuel:sons'
import { cleDe } from './cle.js'

/* RÉGLAGES : force des voix, des bruitages et des ambiances (0 à 1) */
export const NIVEAUX = { voix: 1, bruitages: .7, ambiance: .3, pas: .35 }

let muet = false, voix = null, fond = null; const actifs = new Set()
const jouer = (url, volume, boucle = false) => { if (muet && !boucle) return null; const a = new Audio(url); a.volume = volume; a.loop = boucle; actifs.add(a); a.addEventListener('ended', () => actifs.delete(a)); a.play().catch(() => actifs.delete(a)); return a }
export function taire(oui) { muet = oui; if (oui) { seTaire(); for (const a of actifs) if (a !== fond) { a.pause(); actifs.delete(a) } fond?.pause() } else fond?.play().catch(() => {}) }

/** Joue un bruitage enregistré ; faux s'il n'existe pas (l'appelant garde alors son bruit calculé). */
export function bruiter(nom, volume = NIVEAUX.bruitages) { const u = BRUITS[nom]; if (!u) return false; jouer(Array.isArray(u) ? u[Math.random() * u.length | 0] : u, volume); return true }
/** L'adresse d'un enregistrement, ou null s'il n'a pas été déposé. */
export const enregistre = nom => [BRUITS[nom]].flat()[0] || null
/** L'ambiance du lieu, en boucle : ambiance_girard, ambiance_palmer… */
export function installer(affaire) { fond?.pause(); actifs.delete(fond); fond = null; const u = BRUITS['ambiance_' + affaire]; if (u) { fond = jouer([u].flat()[0], NIVEAUX.ambiance, true); if (muet) fond.pause() } }

/** Dit un texte, s'il a été enregistré. fin : appelée quand la voix se tait. Rend vrai si une voix parle. */
export function parler(texte, fin) {
  const u = VOIX[cleDe(texte)]; if (!u) return false
  seTaire(); voix = jouer(u, NIVEAUX.voix); if (!voix) return false
  const v = voix; v.addEventListener('ended', () => { if (voix === v) voix = null; fin?.() }); return true
}
export function seTaire() { if (voix) { voix.pause(); actifs.delete(voix); voix = null } }
export const quelquunParle = () => !!voix
