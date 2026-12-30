// Relier deux appareils sans rien taper : un QR code qui ouvre l'autre page, le code de salle déjà rempli.
import qrcode from 'qrcode-generator'
import { RELAIS } from './reseau.js'

/* RÉGLAGES DU QR CODE
   correction : 'L' (dessin léger) à 'H' (lisible même abîmé) ; marge : cases blanches autour (4 = la norme) */
const QR = { correction: 'M', marge: 4 }

/** L'adresse à ouvrir sur l'autre appareil. Fichier local ou « localhost » : un téléphone n'y a pas accès, on donne donc celle du Worker. */
export function adresse(page, code) {
  const ici = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname)
  const u = new URL(page, ici ? location.href : RELAIS.replace(/^ws/, 'http') + '/'); u.search = ''; u.hash = ''
  u.searchParams.set('code', code)
  const r = new URLSearchParams(location.search).get('relais'); if (r) u.searchParams.set('relais', r)
  return u.href
}

/** Dessine le QR code dans `el` (en SVG, net à toute taille). */
export function dessinerQR(el, texte) {
  const q = qrcode(0, QR.correction); q.addData(texte); q.make()
  const n = q.getModuleCount(), m = QR.marge; let d = ''
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`
  el.innerHTML = `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="QR code vers l’autre joueur"><path fill="#f4ead0" d="M0 0h${n + 2 * m}v${n + 2 * m}H0z"/><path fill="#1a100a" d="${d}"/></svg>`
  el.dataset.adresse = texte
}
