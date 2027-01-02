// Son synthétisé. Feu et horloge en continu, bruitages. Un vrai enregistrement, s'il existe, remplace le son de même nom (voir enregistrements.js).
import { bruiter, taire, enregistre } from './enregistrements.js'
/* RÉGLAGES (0 = muet ; conseillé entre 0,05 et 0,5)
   horloge : le tic-tac, entendu tout près de l'horloge seulement ; feu : le feu, devant l'âtre */
export const VOLUMES = { general: .8, feu: .16, horloge: .12, violon: .07, bruitages: .5 }
/* PORTÉE DU TIC-TAC, en mètres : au-delà, silence complet (1 = il faut s'approcher ; 3 = presque toute la pièce) */
export const PORTEE_HORLOGE = 2.2
let c = null, bus = null, reverb = null, muet = false, parti = false
try { muet = localStorage.getItem('sherlock.muet') === '1' } catch { /* stockage indisponible */ }
taire(muet)
export const estMuet = () => muet
export function basculerSon() { muet = !muet; taire(muet); try { localStorage.setItem('sherlock.muet', muet ? '1' : '0') } catch { /* rien */ } if (bus) bus.gain.setTargetAtTime(muet ? 0 : VOLUMES.general, c.currentTime, .05); return muet }
export function reveiller() {
  try {
    if (!c) {
      c = new (window.AudioContext || window.webkitAudioContext)(); bus = c.createGain(); bus.gain.value = muet ? 0 : VOLUMES.general
      const comp = c.createDynamicsCompressor(); bus.connect(comp); comp.connect(c.destination)
      const n = c.sampleRate * 1.8 | 0, ir = c.createBuffer(2, n, c.sampleRate)
      for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) }
      reverb = c.createConvolver(); reverb.buffer = ir; const g = c.createGain(); g.gain.value = .3; reverb.connect(g); g.connect(bus)
    }
    if (c.state === 'suspended') c.resume()
  } catch { c = null }
  return c
}
/** Branche un lecteur (la musique) sur la table de mixage. Rend de quoi régler son niveau en douceur. */
export function brancher(lecteur) {
  if (!reveiller()) return null
  const s = c.createMediaElementSource(lecteur), g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(bus)
  return { regler: (v, secondes) => g.gain.setTargetAtTime(v, c.currentTime, secondes / 3) }
}
let _m = null
/** La note du poste de TSF : elle dure tant que le manipulateur est baissé. */
export function tonMorse(oui) {
  if (!c) return
  if (!_m) { const o = c.createOscillator(), f = c.createBiquadFilter(); _m = c.createGain(); o.type = 'square'; o.frequency.value = 620; f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 3; _m.gain.value = 0; o.connect(f).connect(_m); _m.connect(bus); o.start() }
  _m.gain.setTargetAtTime(oui ? .22 * VOLUMES.bruitages : 0, c.currentTime, .004)
}
function bruit(duree, f) { const b = c.createBuffer(1, c.sampleRate * duree | 0, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / c.sampleRate, i); return b }
function boucle(tampon, type, freq, vol, prise) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = tampon; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = vol; prise?.(g); s.connect(f).connect(g).connect(bus); s.start(); return g }
/** violon : les phrases synthétisées ; à couper quand une vraie musique joue. */
export function ambiance({ violon: avecViolon = true } = {}) {
  if (parti || !reveiller()) return
  parti = true
  // Le feu : des craquements seulement. Son souffle continu passait pour de la pluie. Il se tait loin d'un âtre (reglerFeu).
  let k = 0
  feu = enBoucle('feu_cheminee') || boucle(bruit(6, () => { if (Math.random() < .00016) k = 1; k *= .9965; return (Math.random() * 2 - 1) * (.006 + k * .994) }), 'lowpass', 2400, 0)
  // L'horloge : muette tant qu'on n'est pas à côté (reglerHorloge).
  horloge = enBoucle('horloge') || boucle(bruit(2, t => { const u = t % 1; return u < .012 ? (Math.random() * 2 - 1) * (1 - u / .012) * (t < 1 ? 1 : .7) : 0 }), 'bandpass', 2100, 0)
  if (avecViolon) setTimeout(violon, 4000)
}
let feu = null, horloge = null
/** Un vrai enregistrement qui tourne en boucle, s'il a été déposé (feu_cheminee, horloge). Rend son réglage de force. */
function enBoucle(nom) {
  const url = enregistre(nom); if (!url) return null
  const a = new Audio(url), g = c.createGain(); a.loop = true; g.gain.value = 0; c.createMediaElementSource(a).connect(g).connect(bus); a.play().catch(() => {}); g.enregistre = true
  document.addEventListener('visibilitychange', () => document.hidden ? a.pause() : a.play().catch(() => {})); return g
}
// Un enregistrement est déjà à plein volume ; le son calculé, filtré, a besoin d'être poussé.
/** k : de 0 (pas de feu, ou trop loin) à 1 (devant l'âtre). */
export const reglerFeu = k => feu?.gain.setTargetAtTime(VOLUMES.feu * k * (feu.enregistre ? 2.5 : 1), c.currentTime, .5)
/** d : distance à l'horloge, en mètres (Infinity s'il n'y en a pas) ; k : 1 quand on marche, moins quand on lit ou qu'on examine. */
export const reglerHorloge = (d, k = 1) => { const p = Math.max(0, 1 - d / PORTEE_HORLOGE); horloge?.gain.setTargetAtTime(VOLUMES.horloge * p * p * k * (horloge.enregistre ? 2 : 1), c.currentTime, .35) }
export function note(freq, duree, type = 'sine', retard = 0, vol = .25, glisse = 1) {
  if (!c) return
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + retard
  o.type = type; o.frequency.setValueAtTime(freq, t); if (glisse !== 1) o.frequency.exponentialRampToValueAtTime(freq * glisse, t + duree)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * VOLUMES.bruitages, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + duree)
  o.connect(g); g.connect(bus); g.connect(reverb); o.start(t); o.stop(t + duree + .05)
}
export function souffle(duree, freq, vol = .3, q = 1) { if (!c) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = bruit(duree, t => (Math.random() * 2 - 1) * Math.pow(1 - t / duree, 2)); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol * VOLUMES.bruitages; s.connect(f).connect(g).connect(bus); s.start() }
const PHRASES = [[[69, 2], [72, 1], [71, 1], [69, 3]], [[64, 1.5], [69, 1.5], [68, 1], [64, 3]], [[76, 2], [74, 1], [72, 1], [71, 1], [69, 3]], [[65, 2], [64, 1], [62, 1], [64, 4]]]
let ph = 0
function violon() {
  if (!muet && !document.hidden && c) {
    let t = c.currentTime + .1
    for (const [m, d] of PHRASES[ph++ % PHRASES.length]) {
      const o = c.createOscillator(), v = c.createOscillator(), vg = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), L = d * .8, hz = 440 * Math.pow(2, (m - 69) / 12)
      o.type = 'sawtooth'; o.frequency.value = hz; v.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(hz * .007, t + L * .5); v.connect(vg).connect(o.frequency)
      f.type = 'lowpass'; f.frequency.value = 1500; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(VOLUMES.violon, t + L * .35); g.gain.linearRampToValueAtTime(0, t + L * 1.08)
      o.connect(f).connect(g); g.connect(bus); g.connect(reverb); o.start(t); v.start(t); o.stop(t + L * 1.1); v.stop(t + L * 1.1); t += L
    }
  }
  setTimeout(violon, 15000 + Math.random() * 9000)
}
export const sons = {
  survol: () => note(1250, .05, 'sine', 0, .06), prendre: () => { souffle(.12, 900, .5); note(220, .1, 'triangle', 0, .15) },
  bois: () => { souffle(.35, 260, .8, 2); note(95, .2, 'triangle', 0, .3) }, page: () => { souffle(.28, 3200, .45, .8); setTimeout(() => souffle(.2, 2600, .3), 130) },
  declic: () => { souffle(.04, 3000, .6, 3); note(1800, .05, 'square', .02, .08) }, chaud: k => note(180 + k * 620, .07, 'triangle', 0, .08 + k * .2),
  indice: () => [[587, 0], [740, .12], [880, .24], [1175, .4]].forEach(([f, r]) => note(f, .9, 'triangle', r, .2)),
  erreur: () => { note(196, .5, 'sawtooth', 0, .12, .7); note(147, .7, 'sawtooth', .12, .12, .7) },
  victoire: () => [[440, 0], [554, .16], [659, .32], [880, .5], [1109, .7]].forEach(([f, r]) => note(f, 1.4, 'triangle', r, .22)),
  tonnerre: () => { souffle(2.2, 90, 1.6, .6) },
}
// Un fichier déposé dans enregistrements/bruitages prend la place du son calculé qui porte le même nom.
for (const [nom, calcule] of Object.entries(sons)) sons[nom] = (...a) => bruiter(nom) || calcule(...a)
