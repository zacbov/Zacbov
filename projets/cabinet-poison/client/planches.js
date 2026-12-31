// Tout ce qui s'écrit ou se dessine à la main : planches de sciences, écritures, pièces d'archives.
// Tout est tracé au canevas, sauf les quatre planches de champignons : trois d'Anna Maria Hussey
// (Illustrations of British Mycology, 1847, domaine public) et une aquarelle calculée d'après un scan (voir SOURCES.md).

import { toile, papier, ecrire, vieillir } from './dessins.js'
import { affaireParId } from './affaires/index.js'
import plPhalloide from './matieres/pl_phalloide.webp'
import plMouches from './matieres/pl_mouches.webp'
import plRougissante from './matieres/pl_rougissante.webp'
import plCouche from './matieres/pl_champignon.webp'

const PEINTES = {
  phalloide: { src: plPhalloide, titre: 'Amanite phalloïde', latin: 'Amanita phalloides', no: 'Pl. III — mortelle' },
  mouches: { src: plMouches, titre: 'Amanite tue-mouches', latin: 'Agaricus muscarius', no: 'Pl. I — vénéneuse' },
  rougissante: { src: plRougissante, titre: 'Amanite rougissante', latin: 'Agaricus rubescens', no: 'Pl. XXIII — toxique crue' },
  couche: { src: plCouche, titre: 'Champignon de couche', latin: 'Agaricus campestris', no: 'Pl. XC — comestible' },
}
/** À attendre avant de dessiner : les planches peintes sont décodées. */
export const planchesPretes = Promise.all(Object.values(PEINTES).map(async p => { p.i = new Image(); p.i.src = p.src; await p.i.decode().catch(() => {}) }))

const SEPIA = '#2d2113', ENCRE = '#27324a', ROUGE = '#8a2b22'

/* RÉGLAGES DES PLANCHES : largeur et hauteur en pixels des images dessinées. */
export const TAILLE = { planche: [420, 560], page: [560, 760], ecriture: [420, 560] }

const serif = (g, px, style = '') => { g.font = `${style} ${px}px "IM Fell English", Georgia, serif` }
const mono = (g, px) => { g.font = `${px}px "Courier Prime", monospace` }
const main = (g, px, f = 'Homemade Apple') => { g.font = `${px}px "${f}", cursive` }

/* ---------- planches de sciences ---------- */

const legende = (g, w, h, titre, latin, lignes) => {
  g.fillStyle = SEPIA; serif(g, 30); g.textAlign = 'center'; g.fillText(titre, w / 2, h * .9)
  serif(g, 19, 'italic'); g.fillText(latin, w / 2, h * .935)
  mono(g, 13); g.textAlign = 'left'; let y = 28
  for (const l of lignes) { g.fillText(l, 18, y); y += 18 }
  g.textAlign = 'left'
}

/** Planches dessinées à la demande, par nom. */
export function planche(nom) {
  const [W, H] = TAILLE.planche
  return toile(W, H, (g, w, h) => {
    papier(g, w, h, '#efe4c6')
    g.strokeStyle = 'rgba(45,33,19,.5)'; g.lineWidth = 1.5; g.strokeRect(9, 9, w - 18, h - 18)
    if (PEINTES[nom]) {
      const p = PEINTES[nom], l = w - 26, H2 = h * .80, k = Math.max(l / p.i.width, H2 / p.i.height); g.save(); g.beginPath(); g.rect(13, 13, l, H2); g.clip(); g.globalCompositeOperation = 'multiply'
      g.drawImage(p.i, 13 + (l - p.i.width * k) / 2, 13 + (H2 - p.i.height * k) / 2, p.i.width * k, p.i.height * k); g.restore(); legende(g, w, h, p.titre, p.latin, [p.no])
    } else if (nom === 'eberth') {
      g.fillStyle = '#1a2018'; g.fillRect(14, 14, w - 28, h * .66)
      g.strokeStyle = '#cfe0c0'; g.lineWidth = 2.4; g.lineCap = 'round'
      const r = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7)
      for (let i = 0; i < 90; i++) {
        const x = 30 + r() * (w - 60), y = 30 + r() * (h * .6), a = r() * 6.3, l = 9 + r() * 12
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke()
        for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x - Math.cos(a) * 2, y - Math.sin(a) * 2); g.lineTo(x - Math.cos(a) * 9 + (r() - .5) * 9, y - Math.sin(a) * 9 + (r() - .5) * 9); g.lineWidth = .8; g.stroke(); g.lineWidth = 2.4 }
      }
      legende(g, w, h, 'Bacille d’Eberth', 'Bacillus typhosus', ['Grossissement 1000 ×'])
      g.fillStyle = SEPIA; mono(g, 14); g.textAlign = 'center'
      g.fillText('bâtonnets mobiles, à cils péritriches', w / 2, h * .76); g.textAlign = 'left'
    }
  })
}

/**
 * Un champ de microscope (affaire Crippen). type : 'saine' (peau, poils et glandes), 'cicatrice' (rien de tout cela),
 * 'fragment' (le lambeau de la cave : une bande lisse, et des follicules au bord), 'aiguilles', 'spheres' (cristaux).
 * cadre : vrai pour une planche murale (fond de papier), faux pour l'oculaire (fond noir).
 */
export function champ(type, cadre = false, N = 512) {
  return toile(N, N, (g, w) => {
    const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(type.length * 97 + 13), c = w / 2, r0 = w * .46
    if (cadre) papier(g, w, w, '#e9dfc4'); else { g.fillStyle = '#080706'; g.fillRect(0, 0, w, w) }
    g.save(); g.beginPath(); g.arc(c, c, r0, 0, 7); g.clip(); const cr = type === 'aiguilles' || type === 'spheres'
    const d = g.createRadialGradient(c, c, 10, c, c, r0); d.addColorStop(0, cr ? '#f3e7c2' : '#f2d6cf'); d.addColorStop(1, cr ? '#cbb684' : '#d29f9e'); g.fillStyle = d; g.fillRect(0, 0, w, w)
    if (type === 'aiguilles') for (let k = 0; k < 16; k++) { const x = R() * w, y = R() * w, n = 7 + R() * 9; for (let i = 0; i < n; i++) { const a = R() * 6.3, l = 26 + R() * 64; g.strokeStyle = `rgba(${96 + R() * 40 | 0},${54 + R() * 30 | 0},22,${.55 + R() * .4})`; g.lineWidth = 1 + R() * 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() } }
    else if (type === 'spheres') for (let k = 0; k < 74; k++) { const x = R() * w, y = R() * w, r = 5 + R() * R() * 24, q = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); q.addColorStop(0, '#d9a45a'); q.addColorStop(.6, '#8a4a1c'); q.addColorStop(1, '#4a2410'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
    else {
      // la bande de cicatrice : au centre du champ pour le fragment, partout pour la cicatrice de référence
      const dans = (x, y) => type === 'saine' ? 0 : type === 'cicatrice' ? 1 : Math.abs(x - c - 26 * Math.sin(y * .012)) < 84 ? 1 : 0
      for (let i = 0; i < 1500; i++) { const x = R() * w, y = R() * w, s = dans(x, y), a = s ? Math.PI / 2 + (R() - .5) * .25 : R() * 6.3, l = s ? 34 + R() * 46 : 8 + R() * 16; g.strokeStyle = s ? `rgba(${206 + R() * 30 | 0},${128 + R() * 40 | 0},${136 + R() * 30 | 0},.34)` : `rgba(${170 + R() * 40 | 0},${84 + R() * 40 | 0},${104 + R() * 30 | 0},.36)`; g.lineWidth = s ? 2.4 : 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() }
      for (let i = 0; i < 520; i++) { const x = R() * w, y = R() * w; if (dans(x, y) && R() < .72) continue; g.fillStyle = 'rgba(74,34,84,.62)'; g.beginPath(); g.ellipse(x, y, 2.4, 1.5, R() * 3, 0, 7); g.fill() }
      // les follicules (un anneau sombre, le poil au milieu) et les glandes (des grappes pâles)
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = 40 + i * 86 + R() * 26, y = 44 + j * 86 + R() * 26; if (dans(x, y) || dans(x - 26, y) || dans(x + 26, y)) continue
        if ((i + j) % 3) { g.fillStyle = 'rgba(120,56,84,.75)'; g.beginPath(); g.ellipse(x, y, 17, 14, .3, 0, 7); g.fill(); g.fillStyle = '#e8c4b4'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#4a2a14'; g.beginPath(); g.arc(x, y, 4.6, 0, 7); g.fill() }
        else for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(250,232,222,.9)'; g.strokeStyle = 'rgba(130,70,96,.7)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x + Math.cos(k * .9) * 11 * (k ? 1 : 0), y + Math.sin(k * .9) * 11 * (k ? 1 : 0), 6.4, 0, 7); g.fill(); g.stroke() } }
    }
    const v = g.createRadialGradient(c, c, r0 * .7, c, c, r0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, cadre ? 'rgba(60,34,20,.25)' : 'rgba(0,0,0,.62)'); g.fillStyle = v; g.fillRect(0, 0, w, w); g.restore()
    if (cadre) { g.strokeStyle = SEPIA; g.lineWidth = 2; g.beginPath(); g.arc(c, c, r0, 0, 7); g.stroke() }
  })
}

/* ---------- écritures manuscrites ---------- */

/** Une signature tracée : la même main, plus ou moins assurée. */
/** Un nom signé, lettre à lettre. k : assurance de la main (0 tremblante, 1 sûre) ; le paraphe trahit toujours la même. */
function signature(g, x, y, k, echelle = 1, nom = 'Louis Delpierre') {
  const t = (1 - k), r = () => Math.random() - .5
  g.save(); g.translate(x, y); g.scale(echelle, echelle); g.fillStyle = g.strokeStyle = ENCRE; g.font = '27px "Homemade Apple", cursive'
  let u = 0
  for (const c of nom) {
    g.save(); g.translate(u, r() * t * 9); g.rotate(r() * t * .3 - .03 * k); const e = 1 + r() * t * .3; g.scale(e, e); g.globalAlpha = .82 + .18 * k; g.fillText(c, 0, 0); g.restore()
    u += g.measureText(c).width * (1 + r() * t * .18) + t * 1.6
  }
  // le paraphe : une boucle sous le nom, hésitante puis lancée d'un trait
  g.lineWidth = 1.5 + k * .7; g.lineCap = 'round'; const p = (a, b) => [a + r() * t * 12, b + r() * t * 8]
  g.beginPath(); g.moveTo(...p(u * .98, 2)); g.bezierCurveTo(...p(u * 1.08, 20), ...p(u * .5, 12), ...p(u * .12, 17)); g.bezierCurveTo(...p(-u * .04, 20), ...p(u * .05, 27), ...p(u * .62, 17)); g.stroke()
  g.restore()
}

/** Pages manuscrites : cahier de signatures, agenda, facture. */
export function ecriture(type, i = 0) {
  const [W, H] = TAILLE.ecriture
  return toile(W, H, (g, w, h) => {
    papier(g, w, h, type === 'cahier' ? '#e8e4d0' : '#e6dcc0')
    if (type === 'cahier') {
      g.strokeStyle = 'rgba(70,90,120,.3)'; g.lineWidth = 1
      for (let y = 60; y < h - 20; y += 52) { g.beginPath(); g.moveTo(26, y); g.lineTo(w - 26, y); g.stroke() }
      g.strokeStyle = 'rgba(160,60,60,.3)'; g.beginPath(); g.moveTo(58, 10); g.lineTo(58, h - 10); g.stroke()
      const assurance = [.1, .45, .9][Math.min(2, i)]
      for (let k = 0; k < 9; k++) signature(g, 72, 54 + k * 52, Math.min(1, assurance + k * .03), 1)
      g.fillStyle = SEPIA; mono(g, 13); g.fillText(['premières pages', 'milieu du cahier', 'dernières pages'][Math.min(2, i)], 26, h - 16)
    } else if (type === 'agenda') {
      g.fillStyle = SEPIA; serif(g, 26); g.fillText('MÉMENTO DE POCHE', 32, 54)
      g.strokeStyle = 'rgba(45,33,19,.35)'; g.beginPath(); g.moveTo(28, 68); g.lineTo(w - 28, 68); g.stroke()
      const lignes = [['4 mars 1912', 'P. signe.'], ['13 nov. 1912', 'bouillon.'], ['4 juin 1918', 'Mme D. signe.'], ['30 août 1918', 'déjeuner, Mme D.']]
      let y = 118
      for (const [d, t] of lignes) {
        main(g, 22); g.fillStyle = ENCRE; g.fillText(d, 36, y)
        main(g, 20); g.fillText(t, 206, y, w - 206 - 26)
        if (d.startsWith('13 nov') || d.startsWith('30 août')) { g.strokeStyle = ROUGE; g.lineWidth = 2; g.beginPath(); g.moveTo(32, y + 8); g.lineTo(w - 44, y + 8); g.stroke() }
        y += 74
      }
      mono(g, 13); g.fillStyle = SEPIA; g.fillText('les deux dates soulignées sont de sa main', 36, h - 28)
    } else if (type === 'cartes') {
      // Les cartes de visite de médecins, prises dans le buvard de la malle : trois noms, une seule main.
      papier(g, w, h, '#d8cdb4'); g.fillStyle = SEPIA; mono(g, 13); g.fillText('glissées dans le buvard', 26, h - 18)
      const C = [['Dr A. VERNET', 'Médecin des Compagnies', '14, rue de Châteaudun'], ['Dr L. DELPIERRE', 'Expert près les Assurances', '14, rue de Châteaudun'], ['Dr P. MARCHAND', 'Visites médicales', '14, rue de Châteaudun']]
      for (let i = 0; i < 3; i++) {
        const x = 34 + (i % 2) * 24, y = 54 + i * 150, W2 = w - 92, H2 = 124
        g.save(); g.translate(x + W2 / 2, y + H2 / 2); g.rotate((i - 1) * .035); g.translate(-W2 / 2, -H2 / 2)
        g.fillStyle = '#efe8d6'; g.fillRect(0, 0, W2, H2); g.strokeStyle = 'rgba(45,33,19,.45)'; g.lineWidth = 1.2; g.strokeRect(0, 0, W2, H2); g.strokeRect(6, 6, W2 - 12, H2 - 12)
        g.fillStyle = SEPIA; g.textAlign = 'center'; serif(g, 25); g.fillText(C[i][0], W2 / 2, 48); mono(g, 13); g.fillText(C[i][1], W2 / 2, 72); g.fillText(C[i][2], W2 / 2, 96); g.textAlign = 'left'
        g.strokeStyle = ROUGE; g.lineWidth = 1.6; g.beginPath(); g.moveTo(W2 - 86, 108); g.bezierCurveTo(W2 - 60, 92, W2 - 40, 118, W2 - 18, 100); g.stroke()   // le même paraphe sur les trois
        g.restore()
      }
    } else if (type === 'main') {
      // Trois écritures à comparer : 0 Cora, 1 le docteur, 2 la secrétaire. Chacune a sa police, donc sa main.
      papier(g, w, h, ['#eadfcb', '#e4dcc4', '#e6e0d2'][i]); const T = [['Ma chère Louise,', 'La robe est prête,', 'viens dimanche,', 'je chanterai !', 'Belle Elmore'], ['Rx — Mme Harris', 'une pastille le soir,', 'ne pas dépasser.', 'Revenir vendredi.', 'H. H. Crippen'], ['Monsieur,', 'le docteur vous', 'recevra mardi', 'à trois heures.', 'E. Le Neve']][i], P = ['Homemade Apple', 'Reenie Beanie', 'Pinyon Script'][i], px = [31, 48, 45][i]
      g.fillStyle = ENCRE; main(g, px, P); T.forEach((t, k) => { g.save(); g.translate(k === 4 ? 150 : 40, 120 + k * 84); g.rotate(-.02); g.fillText(t, 0, 0, w - (k === 4 ? 170 : 70)); g.restore() })
    } else if (type === 'buvard' || type === 'reflet') {
      // Le buvard du docteur : l'encre des lettres de février, à l'envers. « reflet » : la même chose, lue dans un miroir.
      papier(g, w, h, '#d9b9ae'); g.save(); if (type === 'buvard') { g.translate(w, 0); g.scale(-1, 1) }
      const L = [['je dois partir pour l’Amérique', 26, 150, -.03], ['aujourd’hui même', 150, 236, .02], ['je vous prie d’accepter', 44, 322, -.02], ['ma démission', 200, 392, .03], ['Belle Elmore', 130, 496, -.05]]
      for (const [t, x, y, r] of L) { g.save(); g.translate(x, y); g.rotate(r); main(g, t === 'Belle Elmore' ? 60 : 44, 'Reenie Beanie'); g.fillStyle = type === 'reflet' ? 'rgba(30,38,64,.88)' : 'rgba(38,46,74,.62)'; g.fillText(t, 0, 0, w - x - 14); g.restore() }
      // les taches et les bouts de lignes que l'on n'a pas su lire
      const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11); g.strokeStyle = 'rgba(38,46,74,.22)'; g.lineWidth = 2; for (let k = 0; k < 26; k++) { const x = R() * w, y = 40 + R() * (h - 70); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 12, y - 12, x + 20, y + 10, x + 30 + R() * 22, y - 3); g.stroke() } for (let k = 0; k < 7; k++) { g.fillStyle = 'rgba(38,46,74,.30)'; g.beginPath(); g.arc(R() * w, R() * h, 3 + R() * 8, 0, 7); g.fill() }
      g.restore()
    } else if (type === 'partition') {
      papier(g, w, h, '#e9e0c6'); g.fillStyle = SEPIA; g.textAlign = 'center'; serif(g, 30); g.fillText('Le Dernier Rideau', w / 2, 56); serif(g, 17, 'italic'); g.fillText('romance chantée par Miss Belle Elmore', w / 2, 82); g.textAlign = 'left'; g.strokeStyle = 'rgba(45,33,19,.6)'; g.lineWidth = 1
      const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(5); for (let k = 0; k < 6; k++) { const y = 118 + k * 70; for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(28, y + j * 8); g.lineTo(w - 28, y + j * 8); g.stroke() } for (let n = 0; n < 13; n++) { const x = 60 + n * 25, v = y + 32 - Math.floor(R() * 8) * 4; g.beginPath(); g.ellipse(x, v, 5, 3.7, -.3, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 4.6, v); g.lineTo(x + 4.6, v - 25); g.stroke() } }
    } else if (type === 'notes') {
      // Les feuillets d'Elizabeth Mills, femme de chambre au Talbot Arms (décor)
      papier(g, w, h, ['#e8dfc6', '#e2d8bc', '#eae2cc', '#ded3b6'][i % 4]); g.fillStyle = ENCRE; main(g, 40, 'Reenie Beanie'); ['Chambre dix.', 'M. Cook a sonné.', 'Le docteur Palmer', 'est venu aussitôt.', 'Je n’ai pas dormi.', 'E. Mills'].forEach((t, k) => g.fillText(t, 40 + (k === 5 ? 160 : 0), 96 + k * 76, w - 70))
    } else if (type === 'police') {
      papier(g, w, h, '#e6dcc0'); g.strokeStyle = SEPIA; g.lineWidth = 3; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = SEPIA; g.textAlign = 'center'; serif(g, 30); g.fillText('Prince of Wales', w / 2, 80); serif(g, 19, 'italic'); g.fillText('compagnie d’assurances sur la vie', w / 2, 108); g.textAlign = 'left'; main(g, 38, 'Reenie Beanie'); g.fillStyle = ENCRE; [['Mme Ann Palmer', 'treize mille livres'], ['M. Walter Palmer', 'quatorze mille livres']][i % 2].forEach((t, k) => g.fillText(t, 44, 200 + k * 64, w - 80)); g.beginPath(); g.fillStyle = ROUGE; g.arc(w - 90, h - 90, 34, 0, 7); g.fill()
    } else if (type === 'testament') {
      // Le second testament de Charles Lafarge, celui que sa femme n'a pas connu.
      papier(g, w, h, '#ddd0ae'); const E = { police: (gg, px) => main(gg, px, 'Pinyon Script'), px: 27, inter: 1.12, couleur: '#3a2a1c', apres: 10 }
      let y = para(g, 'Le Glandier, décembre 1839', 150, 66, w - 180, { ...E, px: 23 }); y = para(g, 'Ceci est mon testament.', 36, y + 16, w - 72, { ...E, px: 34 })
      y = para(g, 'Je révoque celui que j’ai fait en faveur de ma femme.', 36, y, w - 72, E); y = para(g, 'Je donne et lègue à ma mère tout ce que je posséderai au jour de ma mort, la maison, les forges et ce qu’elles doivent.', 36, y, w - 72, E)
      y = para(g, 'Je ne le dis à personne.', 36, y, w - 72, E); main(g, 40, 'Pinyon Script'); g.fillStyle = '#3a2a1c'; g.fillText('Ch. Lafarge', 180, Math.min(h - 60, y + 46))
    } else if (type === 'billet') {
      papier(g, w, h, ['#e4d8b8', '#dccfac', '#e0d2b4'][i % 3]); const [somme, nom] = [['5 000 fr.', 'Banque de Brive'], ['12 000 fr.', 'M. Roque, négociant'], ['25 000 fr.', 'Comptoir de Limoges']][i % 3]
      g.strokeStyle = 'rgba(45,33,19,.6)'; g.lineWidth = 3; g.strokeRect(18, 18, w - 36, h - 36); g.fillStyle = SEPIA; serif(g, 44); g.fillText('Billet à ordre', 44, 92); serif(g, 40); g.fillText(somme, 44, 160)
      para(g, `Au 31 décembre, je paierai à ${nom} la somme ci-dessus, valeur reçue.`, 44, 214, w - 88, { police: (gg, px) => main(gg, px, 'Pinyon Script'), px: 31, inter: 1.15, couleur: '#3a2a1c' }); main(g, 40, 'Pinyon Script'); g.fillStyle = '#3a2a1c'; g.fillText('Ch. Lafarge', 170, 440)
      g.save(); g.translate(w / 2, 505); g.rotate(-.1); g.strokeStyle = g.fillStyle = ROUGE; g.globalAlpha = .75; g.lineWidth = 4; g.strokeRect(-120, -30, 240, 54); serif(g, 38); g.textAlign = 'center'; g.fillText('PROTESTÉ', 0, 10); g.restore()
    } else if (type === 'entete') {
      // La feuille à en-tête, restée vierge : c'est le modèle sur lequel on s'est exercé.
      papier(g, w, h, '#eae2c8')
      g.fillStyle = SEPIA; serif(g, 30); g.fillText('Docteur H. DÉRON', 40, 74)
      mono(g, 15); g.fillText('Ancien interne des hôpitaux de Paris', 40, 104); g.fillText('Hôpital Bichat — consultations le mardi', 40, 128)
      g.strokeStyle = 'rgba(45,33,19,.4)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(36, 146); g.lineTo(w - 36, 146); g.stroke()
      // en creux, la signature essayée trois fois sur la feuille du dessus : un trait d'ombre, un trait de lumière
      for (const [x, y, a] of [[70, 230, -.05], [150, 300, .03], [96, 372, -.02]]) { g.save(); g.translate(x, y); g.rotate(a); main(g, 46, 'Reenie Beanie'); g.fillStyle = 'rgba(255,252,238,.85)'; g.fillText('Dr H. Déron', 1.6, 1.8); g.fillStyle = 'rgba(70,56,34,.34)'; g.fillText('Dr H. Déron', 0, 0); g.restore() }
      mono(g, 14); g.fillStyle = 'rgba(45,33,19,.5)'; g.fillText('Paris, le', 40, h - 180)
      g.strokeStyle = 'rgba(45,33,19,.18)'; for (let y = h - 150; y < h - 40; y += 34) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y); g.stroke() }
    } else if (type === 'livret') {
      // Le livret de caisse d'épargne : les retraits de l'été, d'une autre main que celle du père.
      papier(g, w, h, '#dcd2b4')
      g.fillStyle = SEPIA; serif(g, 25); g.textAlign = 'center'; g.fillText('CAISSE D’ÉPARGNE DE PARIS', w / 2, 56); mono(g, 13); g.fillText('Livret nominatif — NOZIÈRE, Baptiste', w / 2, 80); g.textAlign = 'left'
      g.strokeStyle = 'rgba(45,33,19,.4)'; g.beginPath(); g.moveTo(34, 96); g.lineTo(w - 34, 96); g.stroke()
      let y = 132; mono(g, 14); g.fillText('DATE', 40, y); g.fillText('OPÉRATION', 150, y); g.textAlign = 'right'; g.fillText('SOLDE', w - 40, y); g.textAlign = 'left'; y += 12
      g.beginPath(); g.moveTo(34, y); g.lineTo(w - 34, y); g.stroke(); y += 34
      const L2 = [['3 avril', 'versement', '+ 400', '6 200'], ['2 mai', 'retrait', '− 500', '5 700'], ['6 juin', 'retrait', '− 800', '4 900'], ['11 juillet', 'retrait', '− 1 200', '3 700'], ['4 août', 'retrait', '− 1 500', '2 200'], ['21 août', 'retrait', '− 2 000', '200']]
      for (const [d, op, m, so] of L2) {
        main(g, 22, 'Reenie Beanie'); g.fillStyle = ENCRE; g.fillText(d, 40, y); g.fillText(op, 150, y)
        g.fillStyle = m.startsWith('−') ? ROUGE : ENCRE; g.textAlign = 'right'; g.fillText(m, w - 150, y); g.fillStyle = ENCRE; g.fillText(so, w - 40, y); g.textAlign = 'left'; y += 46
      }
      para(g, 'Les cinq retraits ne sont pas de la main du titulaire.', 40, y + 10, w - 80, { px: 14, couleur: ROUGE })
    } else {
      const noms = ['Louis Delpierre', 'A. Vernet', 'Henri Girard']
      const fournisseurs = ['Maison Poulenc frères — appareils', 'Établissements Verdier — optique', 'Droguerie Centrale — milieux de culture']
      const articles = [['Étuve à régulateur', '1', '240 fr.'], ['Microscope à 3 objectifs', '1', '410 fr.'], ['Gélose, bouillon de viande', '12', '36 fr.']]
      g.fillStyle = SEPIA; serif(g, 22); g.fillText(fournisseurs[i], 30, 54)
      mono(g, 14); g.fillText('Paris, 1918', 30, 80)
      g.strokeStyle = 'rgba(45,33,19,.4)'; g.strokeRect(30, 100, w - 60, 120)
      mono(g, 15); g.fillText('Désignation', 42, 126); g.fillText('Qté', w - 190, 126); g.fillText('Prix', w - 110, 126)
      g.beginPath(); g.moveTo(30, 140); g.lineTo(w - 30, 140); g.stroke()
      g.fillText(articles[i][0], 42, 170); g.fillText(articles[i][1], w - 190, 170); g.fillText(articles[i][2], w - 110, 170)
      mono(g, 14); g.fillText('Livré à :', 30, 268)
      main(g, 26); g.fillStyle = ENCRE; g.fillText(noms[i], 120, 270)
      mono(g, 14); g.fillStyle = SEPIA; g.fillText('Bon pour accord', 30, 356)
      signature(g, 60, 424, .95, 1.15, noms[i])
    }
  })
}

/* ---------- étiquettes de flacons ---------- */
/** Une étiquette de pharmacie : titre, sous-titre, filet. 256 x 128, pour s'enrouler sur un flacon. */
export function etiquette(titre, sous = '', couleur = SEPIA) {
  return toile(256, 128, (g, w, h) => {
    papier(g, w, h, '#e7dcc0')
    g.strokeStyle = 'rgba(45,33,19,.55)'; g.lineWidth = 3; g.strokeRect(9, 9, w - 18, h - 18)
    g.fillStyle = couleur; g.textAlign = 'center'
    let px = 31; do serif(g, --px); while (g.measureText(titre).width > w - 40 && px > 12)
    g.fillText(titre, w / 2, sous ? 62 : 74)
    if (sous) { mono(g, 14); g.fillText(sous, w / 2, 92) }
    g.textAlign = 'left'
  })
}

/* ---------- pièces d'archives ---------- */

const entete = (g, w, titre, sous) => {
  let px = 29; g.fillStyle = SEPIA; do serif(g, --px); while (g.measureText(titre).width > w - 80 && px > 14); g.fillText(titre, 40, 62)   // le titre se resserre plutôt que de sortir de la page
  mono(g, 13); g.fillText(sous, 40, 86)
  g.strokeStyle = 'rgba(45,33,19,.45)'; g.lineWidth = 1.4
  g.beginPath(); g.moveTo(36, 100); g.lineTo(w - 36, 100); g.stroke()
}
/** Un paragraphe : rend la hauteur où écrire le suivant. Rien n'est placé à la main, donc rien ne se chevauche. */
const para = (g, texte, x, y, l, { px = 16, inter = 1.55, apres = 12, couleur = SEPIA, police = mono } = {}) => { police(g, px); g.fillStyle = couleur; return ecrire(g, texte, x, y, l, px * inter) + apres }
const tampon = (g, x, y, texte, couleur = ROUGE) => {
  g.save(); g.translate(x, y); g.rotate(-.18); g.globalAlpha = .62
  g.strokeStyle = g.fillStyle = couleur; g.lineWidth = 3; g.strokeRect(-92, -24, 184, 48)
  serif(g, 22); g.textAlign = 'center'; g.fillText(texte, 0, 8); g.textAlign = 'left'; g.restore()
}

/* ---------- les pièces de l'affaire Nozière (1933) ---------- */
/** Les dossiers de la seconde affaire : même main, même encre, mais une autre époque et un autre crime. */
function pieceNoziere(type, g, w, h, X, L, plume) {
  if (type === 'ordonnance') {
    g.fillStyle = SEPIA; serif(g, 26); g.fillText('Docteur H. DÉRON', X, 62)
    let y = para(g, 'Hôpital Bichat — consultations', X, 86, L, { px: 14, apres: 26 })
    const o = { px: 26, inter: 1.3, police: plume, couleur: ENCRE, apres: 14 }
    y = para(g, 'Paris, le 18 août 1933', X + 190, y, L - 190, o)
    y = para(g, 'Soménal, trois tubes. À prendre le soir, pour les deux parents, contre les suites de la maladie héréditaire.', X, y + 10, L, o)
    y = para(g, 'Ne pas interrompre le traitement.', X, y, L, o)
    para(g, 'Dr H. Déron', X + 250, y + 24, L - 250, { ...o, px: 34 })
    para(g, 'Pièce saisie chez le pharmacien, rue de Reuilly. L’en-tête est imprimé ; le texte et la signature sont d’une autre encre et d’une autre main.', X, h - 96, L, { px: 15, couleur: ROUGE })
    tampon(g, w - 160, 150, 'SAISI')
  } else if (type === 'pv') {
    entete(g, w, 'PROCÈS-VERBAL D’AUDITION', 'Commissariat du XIIe arrondissement — 23 août 1933')
    let y = para(g, 'Témoin : docteur H. DÉRON, médecin des hôpitaux.', X, 138, L, { px: 15, apres: 20 })
    const o = { px: 25, inter: 1.3, police: plume, couleur: ENCRE, apres: 14 }
    y = para(g, '« Je n’ai jamais prescrit cela. On ne met pas deux malades sur une seule ordonnance, et je ne signe pas ainsi. »', X, y, L, o)
    y = para(g, '« J’ai vu la jeune fille pour elle-même, au mois de mars. Les parents, jamais pour ce motif. »', X, y, L, o)
    y = para(g, '« Je leur avais fait dire de venir me voir. Le père est venu. C’était le 21 au matin. »', X, y, L, o)
    para(g, 'Lu et persisté. Signé : H. Déron. Le brigadier.', X, y + 14, L, { px: 14 })
  } else if (type === 'registre') {
    entete(g, w, 'REGISTRE DES SUBSTANCES VÉNÉNEUSES', 'Relevé de trois officines du XIIe — août 1933')
    let y = 142
    for (const [of_, date, qte, nom] of [
      ['Pharmacie du Progrès, rue de Reuilly', '18 août 1933', '1 tube', 'Mlle Nozière'],
      ['Pharmacie Lemaire, avenue Daumesnil', '20 août 1933', '1 tube', 'Mlle Nozière'],
      ['Pharmacie centrale, rue de Charenton', '21 août 1933', '1 tube', 'Mlle Nozière'],
      ['Pharmacie du Progrès, rue de Reuilly', '22 mars 1933', '1 tube', 'Mlle Nozière'],
    ]) {
      g.fillStyle = SEPIA; serif(g, 21); g.fillText(of_, X, y); g.fillStyle = ROUGE; g.textAlign = 'right'; mono(g, 17); g.fillText(qte, w - X, y); g.textAlign = 'left'
      y = para(g, `${date} — Soménal (diéthyl-malonyl-urée) — porteur : ${nom}, sur ordonnance du Dr Déron`, X, y + 26, L, { px: 14, apres: 14 })
      g.strokeStyle = 'rgba(45,33,19,.22)'; g.beginPath(); g.moveTo(X, y - 6); g.lineTo(w - X, y - 6); g.stroke()
    }
    para(g, 'Quatre tubes en tout, dont trois en quatre jours, dans trois officines différentes. Aucune ne pouvait savoir pour les autres.', X, y + 16, L, { couleur: ROUGE })
  } else if (type === 'notice') {
    entete(g, w, 'FORMULAIRE PHARMACEUTIQUE', 'Notice du Soménal — hypnotique')
    let y = para(g, 'Poudre blanche cristalline, sans odeur, de saveur amère. Se dissout mal à froid : elle laisse un dépôt au fond du verre.', X, 146, L)
    y = para(g, 'Dose usuelle : un demi-tube le soir. Le sommeil vient en une heure.', X, y, L)
    y = para(g, 'Au-delà de deux tubes pour une même personne, le sommeil devient coma : la respiration se ralentit, puis s’arrête.', X, y, L, { couleur: ROUGE })
    y = para(g, 'L’amertume se masque dans une boisson sucrée ; elle reste perceptible dans l’eau claire.', X, y, L)
    para(g, 'Conservation : officines seulement, inscription obligatoire au registre des substances vénéneuses.', X, y + 8, L, { px: 14 })
  } else if (type === 'releve') {
    entete(g, w, 'COMPAGNIE DU GAZ DE PARIS', 'Relevé du compteur — 9, rue de Madagascar, 6e étage')
    let y = 148
    for (const [t, v] of [['Index relevé le 1er août', '412 m³'], ['Index relevé le 23 août, 2 h 10', '417 m³'], ['Consommation du mois, cuisine comprise', '5 m³'], ['Écoulement attribuable au robinet ouvert', '0,4 m³ environ']]) {
      g.fillStyle = SEPIA; mono(g, 17); g.fillText(t, X, y); g.textAlign = 'right'; g.fillStyle = v.startsWith('0,4') ? ROUGE : SEPIA; g.fillText(v, w - X, y); g.textAlign = 'left'; y += 34
    }
    y += 16
    y = para(g, 'Pour asphyxier deux personnes dans deux pièces de ce volume, il faut compter plusieurs mètres cubes et plusieurs heures.', X, y, L)
    y = para(g, 'Le robinet n’a donc pas coulé plus d’une heure, et la quantité passée ne pouvait tuer personne.', X, y, L, { couleur: ROUGE })
    para(g, 'Relevé contradictoire fait en présence du brigadier Mayeul, locataire du même palier.', X, y + 8, L, { px: 14 })
    tampon(g, w - 150, h - 90, 'CONTRÔLÉ')
  } else if (type === 'rapport') {
    entete(g, w, 'RAPPORT DES SAPEURS-POMPIERS', 'Intervention du 23 mars 1933, même logement')
    let y = 146
    y = para(g, 'Appel à 2 h 15. Feu éteint à l’arrivée : le rideau du couloir avait brûlé sur toute sa hauteur.', X, y, L)
    y = para(g, 'Les deux époux Nozière trouvés endormis, impossibles à réveiller. Transportés à Saint-Antoine, revenus à eux dans la journée.', X, y, L)
    y = para(g, 'La fille, seule éveillée, avait donné l’alerte chez les voisins.', X, y, L)
    y = para(g, 'Conclusion portée au registre : intoxication par la fumée.', X, y + 6, L, { apres: 20 })
    para(g, 'Observation du service : un rideau qui brûle sur place fait peu de fumée, et personne n’a signalé de suie dans les pièces.', X, y, L, { couleur: ROUGE })
  }
}

/* ---------- les pièces de l'affaire Lafarge (1840) ---------- */
/** Avant la machine à écrire : tout est imprimé au plomb ou écrit à la plume. */
function pieceLafarge(type, g, w, h, X, L) {
  const plomb = (gg, px) => serif(gg, px), plume = (gg, px) => main(gg, px, 'Pinyon Script'), cursive = (gg, px) => main(gg, px, 'Reenie Beanie')
  const T = { police: plomb, px: 20, inter: 1.32, apres: 14 }, E = { police: cursive, px: 27, inter: 1.22, couleur: ENCRE, apres: 14 }, R = { ...T, couleur: ROUGE }
  const tete = (titre, sous) => { let px = 32; g.fillStyle = SEPIA; g.textAlign = 'center'; do serif(g, --px); while (g.measureText(titre).width > w - 80 && px > 14); g.fillText(titre, w / 2, 62); serif(g, 18, 'italic'); g.fillText(sous, w / 2, 90); g.textAlign = 'left'
    g.strokeStyle = 'rgba(45,33,19,.5)'; g.lineWidth = 1.4; for (const y of [102, 106]) { g.beginPath(); g.moveTo(w / 2 - 90, y); g.lineTo(w / 2 + 90, y); g.stroke() } }
  if (type === 'registre') {
    tete('Livre des substances vénéneuses', 'Pharmacie Eyssartier, à Uzerche'); let y = 156
    for (const [d, q, qui] of [['12 décembre 1839', '31 grammes', 'Arsenic blanc, à Mme Lafarge, au Glandier. Contre les rats qui infestent la maison. Remis au porteur de sa lettre.'], ['5 janvier 1840', '4 grammes', 'Arsenic blanc, à la même, sur une seconde lettre. Toujours contre les rats. Remis à un homme de la maison.']]) {
      serif(g, 25); g.fillStyle = SEPIA; g.fillText(d, X, y); g.textAlign = 'right'; g.fillStyle = ROUGE; g.fillText(q, w - X, y); g.textAlign = 'left'
      y = para(g, qui, X, y + 34, L, E); g.strokeStyle = 'rgba(45,33,19,.3)'; g.beginPath(); g.moveTo(X, y - 8); g.lineTo(w - X, y - 8); g.stroke(); y += 34 }
    y = para(g, 'Pièce jointe par le juge : une troisième fourniture, de 64 grammes, chez le pharmacien Lafosse à Brive, le 9 janvier, obtenue par un commis de la maison.', X, y + 6, L, T)
    para(g, 'Mention du juge : les trois fois, d’autres mains que les siennes ont porté le paquet jusqu’au Glandier. Pesé ensemble, cela fait près de cent grammes, et la pâte posée pour les rats n’en contenait pas un grain.', X, y + 6, L, R)
  } else if (type === 'brun') {
    tete('Déposition de Mlle Anna Brun', 'Reçue par le juge de paix, janvier 1840'); let y = 152
    y = para(g, '« J’étais dans la chambre. Mme Lafarge a pris une poudre blanche et l’a remuée du doigt dans le lait de poule. »', X, y, L, E)
    y = para(g, '« Je lui ai demandé ce que c’était. Elle m’a répondu : du sucre à la fleur d’oranger. »', X, y, L, E)
    y = para(g, '« Il restait des flocons blancs qui nageaient dessus. J’ai mis le bol de côté. »', X, y, L, E)
    y = para(g, '« Un autre jour, c’était dans la soupe. M. Lafarge a été plus mal après. »', X, y, L, E)
    para(g, 'Lecture faite, a signé avec nous.', X, y + 8, L, T)
  } else if (type === 'medecin') {
    g.fillStyle = SEPIA; serif(g, 27); g.fillText('Le docteur Massénat', X, 64); let y = para(g, 'à Brive', X, 92, L, { ...T, apres: 22 })
    y = para(g, 'Janvier 1840', X + 260, y, L - 260, E)
    y = para(g, 'Appelé au Glandier auprès de M. Lafarge : vomissements, crampes, grande soif. Je crois à un choléra. J’ordonne du lait de poule pour le soutenir.', X, y, L, E)
    y = para(g, 'On me montre des flocons blancs dans le bol. J’y goûte : une brûlure sur la langue. Sans doute un peu de chaux tombée du plafond.', X, y, L, E)
    y = para(g, 'Je n’ai pas insisté.', X, y, L, E)
    para(g, 'Note du parquet : un second médecin, appelé la veille de la mort, a parlé de poison dès son arrivée. Il était trop tard.', X, y + 20, L, R)
  } else if (type === 'pontier') {
    tete('Déclaration de Mlle Emma Pontier', 'Cousine du défunt'); let y = 152
    y = para(g, '« Marie portait toujours une petite boîte de malachite. Elle y prenait de la gomme arabique, pour sa toux, et elle en donnait à Charles. »', X, y, L, E)
    y = para(g, '« Quand on a parlé de poison, j’ai eu peur pour elle, et j’ai gardé la boîte. Puis je l’ai remise. »', X, y, L, E)
    y = para(g, 'Examen fait par le docteur Lespinasse : la boîte contient de l’arsenic, mêlé à la gomme.', X, y + 8, L, R)
    para(g, 'Observation de la défense : entre la mort et la remise, nul ne peut dire qui l’a ouverte.', X, y, L, T)
  } else if (type === 'notaire') {
    tete('Dossier Lafarge — Capelle', 'Contrat, testaments, créances'); let y = 154
    y = para(g, 'Mariage du mois d’août 1839. Dot de la future : 90 000 francs. Le futur déclare des forges prospères.', X, y, L, T)
    y = para(g, 'Vérification : les forges du Glandier sont en faillite, et les emprunts dépassent la dot.', X, y, L, R)
    y = para(g, 'Décembre 1839. Mme Lafarge teste en faveur de son mari ; elle reçoit de lui un testament en retour.', X, y, L, T)
    y = para(g, 'Janvier 1840, après le décès. Mme Lafarge présente ce testament à l’étude. Il est sans valeur : M. Lafarge en avait fait un autre, depuis, sans l’en avertir.', X, y, L, T)
    y = para(g, 'Elle a paru l’apprendre de ma bouche.', X, y, L, E); tampon(g, w - 160, h - 80, 'POUR COPIE')
  } else if (type === 'experts') {
    tete('Rapport des chimistes', 'Tulle et Limoges, septembre 1840'); let y = 154
    y = para(g, 'Sur les organes conservés, par l’appareil de Marsh : aucune tache.', X, y, L, T)
    y = para(g, 'Sur le corps exhumé, même méthode : aucune tache.', X, y, L, T)
    y = para(g, 'Nous concluons, pour le corps, qu’il n’y a pas d’arsenic.', X, y, L, { ...R, px: 23 })
    y = para(g, 'Sur les aliments saisis : l’eau sucrée, la soupe et le lait de poule en contiennent. Le lait de poule, à lui seul, en a de quoi empoisonner dix personnes.', X, y + 10, L, { ...R, px: 23 })
    y = para(g, 'La pâte trouvée dans la maison est faite de farine, d’eau et de soude.', X, y + 10, L, T)
    para(g, 'Suivent les signatures.', X, y + 14, L, E)
  } else if (type === 'orfila') {
    tete('Conclusions de M. Orfila', 'Doyen de la Faculté de médecine de Paris — 14 septembre 1840'); let y = 154
    y = para(g, 'I. Il existe de l’arsenic dans le corps du sieur Lafarge.', X, y, L, T); y = para(g, 'II. Cet arsenic ne provient ni de nos réactifs, ni de la terre qui entourait le cercueil.', X, y, L, T)
    y = para(g, 'III. La quantité recueillie est très faible.', X, y, L, R); y = para(g, 'IV. Les essais ont été faits portes closes, sur le même appareil que mes confrères.', X, y, L, T)
    y = para(g, 'En marge, de la main de l’avocat :', X, y + 16, L, { ...T, apres: 8 })
    para(g, 'Une ombre sur une soucoupe ! Appeler M. Raspail de Paris, au plus vite. Arrivera-t-il avant le jury ?', X, y, L, E)
  } else if (type === 'gateau') {
    tete('Messageries — Uzerche à Paris', 'Feuille de route, décembre 1839'); let y = 156
    y = para(g, 'Une caisse à l’adresse de M. Lafarge, hôtel de l’Univers, rue Sainte-Anne. Contenu déclaré : un portrait, une lettre, des gâteaux.', X, y, L, T)
    y = para(g, 'Quatre jours de diligence.', X, y, L, T); y = para(g, 'Le garçon de l’hôtel :', X, y + 10, L, { ...T, apres: 6 })
    y = para(g, '« Monsieur en a mangé un morceau le soir. Il a été malade toute la nuit et a jeté le reste. »', X, y, L, E)
    para(g, 'Il n’en a rien été conservé. On ne saura jamais ce qu’il contenait.', X, y + 14, L, R)
  }
}

/* ---------- les pièces de l'affaire Crippen (1910) ---------- */
/** Londres sous Édouard VII : en-têtes imprimés, machine à écrire, plume pressée. Les textes sont donnés en français. */
function pieceCrippen(type, g, w, h, X, L) {
  const T = { px: 16, inter: 1.5, apres: 14 }, E = { police: (gg, px) => main(gg, px, 'Reenie Beanie'), px: 28, inter: 1.2, couleur: ENCRE, apres: 14 }, D = { ...E, police: (gg, px) => main(gg, px, 'Homemade Apple'), px: 20, inter: 1.7 }, R = { ...T, couleur: ROUGE }
  if (type === 'registre') {
    entete(g, w, 'LEWIS & BURROWS, PHARMACIENS', 'New Oxford Street — registre des poisons, janvier 1910'); let y = 146
    for (const [t, v] of [['Date', '19 janvier 1910'], ['Substance', 'Bromhydrate d’hyoscine'], ['Quantité', 'Cinq grains'], ['Usage déclaré', 'Préparations homéopathiques'], ['Adresse', 'Albion House, New Oxford Street']]) { mono(g, 15); g.fillStyle = SEPIA; g.fillText(t, X, y); main(g, 29, 'Reenie Beanie'); g.fillStyle = ENCRE; g.fillText(v, X + 158, y + 3, L - 158); g.strokeStyle = 'rgba(45,33,19,.25)'; g.beginPath(); g.moveTo(X, y + 14); g.lineTo(w - X, y + 14); g.stroke(); y += 50 }
    mono(g, 15); g.fillStyle = SEPIA; g.fillText('Signature de l’acheteur', X, y + 6); main(g, 46, 'Reenie Beanie'); g.fillStyle = ENCRE; g.fillText('H. H. Crippen', X + 230, y + 34); y += 92
    y = para(g, 'Note du préparateur : nous n’en avions pas autant en magasin. Il a fallu la commander en gros, et le docteur est revenu la chercher deux jours plus tard.', X, y, L, T)
    para(g, 'Aucun autre médecin de notre clientèle n’en a jamais demandé une telle quantité.', X, y, L, R)
  } else if (type === 'guilde') {
    entete(g, w, 'MUSIC HALL LADIES’ GUILD', 'Albion House — courrier reçu le 3 février 1910'); let y = para(g, '39 Hilldrop Crescent, 2 février', X + 170, 146, L - 170, E)
    y = para(g, 'Chères amies,', X, y, L, E); y = para(g, 'Une maladie dans ma famille m’appelle en Amérique, et je dois partir aujourd’hui même. Je vous prie d’accepter ma démission de trésorière.', X, y, L, E); y = para(g, 'Belle Elmore', X + 260, y + 4, L - 260, { ...E, px: 38 })
    y = para(g, 'En marge, par la secrétaire de la Guilde :', X, y + 10, L, { ...T, apres: 8 }); y = para(g, 'Ce n’est pas l’écriture de Belle. Et elle n’aurait jamais oublié de nous dire au revoir.', X, y, L, D)
    para(g, 'Joint au dossier : le 24 mars, un télégramme du docteur annonce qu’elle est morte la veille, en Californie.', X, y + 8, L, R)
  } else if (type === 'gage') {
    entete(g, w, 'PRÊTEUR SUR GAGES', 'Oxford Street — reconnaissances au nom de Crippen, février 1910'); let y = 150
    for (const [d, q, t] of [['Premiers jours de février', '80 livres', 'Une bague de diamants et des pendants d’oreilles.'], ['La semaine suivante', '115 livres', 'Plusieurs bagues, une broche.']]) { serif(g, 25); g.fillStyle = SEPIA; g.fillText(d, X, y); g.textAlign = 'right'; g.fillStyle = ROUGE; g.fillText(q, w - X, y); g.textAlign = 'left'; y = para(g, t, X, y + 32, L, T); g.strokeStyle = 'rgba(45,33,19,.25)'; g.beginPath(); g.moveTo(X, y); g.lineTo(w - X, y); g.stroke(); y += 40 }
    y = para(g, 'Déposés par le mari, en personne. Aucun n’a été retiré.', X, y, L, T); y = para(g, 'Déclaration de deux dames de la Guilde :', X, y + 12, L, { ...T, apres: 8 })
    para(g, 'Au bal du 20 février, le docteur est venu avec sa dactylographe, Mlle Le Neve. Elle portait la broche de Belle, celle en soleil. Nous l’avons toutes reconnue.', X, y, L, D)
  } else if (type === 'jones') {
    entete(g, w, 'JONES BROTHERS (HOLLOWAY) LTD', 'Rayon de la chemiserie — déclaration de l’acheteur, M. Chilvers'); let y = 150
    y = para(g, 'L’étiquette que l’on me montre porte le mot « Ltd ». Notre maison n’est une société à responsabilité limitée que depuis 1906.', X, y, L, T); y = para(g, 'L’étoffe est une flanelle rayée. Nous n’en avons pas reçu avant la fin de 1908.', X, y, L, R)
    y = para(g, 'Livre des ventes : janvier 1909, trois pyjamas de cette étoffe, livrés au 39 Hilldrop Crescent.', X, y, L, R)
    g.save(); const y1 = y + 10; g.beginPath(); g.rect(X, y1, 210, 130); g.clip(); g.translate(X, y1); for (let x = 0; x < 230; x += 34) { g.fillStyle = '#d9d3c0'; g.fillRect(x, 0, 34, 130); g.fillStyle = '#5d7a63'; g.fillRect(x, 0, 11, 130); g.fillStyle = '#8a4a3c'; g.fillRect(x + 21, 0, 2, 130) } g.restore(); para(g, 'Échantillon de l’étoffe, joint à la présente.', X + 230, y1 + 24, L - 230, T)
    para(g, 'Bail de la maison : M. et Mme Crippen y sont entrés le 21 septembre 1905.', X, y1 + 172, L, T); tampon(g, w - 150, h - 74, 'VÉRIFIÉ')
  } else if (type === 'operation') {
    entete(g, w, 'DOSSIER MÉDICAL — MME CRIPPEN', 'Réuni par Scotland Yard, juillet 1910'); let y = 148
    y = para(g, 'Opérée au bas-ventre vers sa vingtième année, en Amérique.', X, y, L, T); y = para(g, 'Sa sœur a vu la cicatrice, longue comme un doigt, au milieu du ventre.', X, y, L, T)
    y = para(g, 'Le docteur Pepper et le docteur Spilsbury croient la reconnaître sur un fragment de peau trouvé dans la cave.', X, y, L, R); y = para(g, 'Lettre du docteur Turnbull, consulté par la défense :', X, y + 14, L, { ...T, apres: 8 })
    y = para(g, 'J’ai vu des follicules sur cette lame. Une cicatrice n’en a pas. Pour moi, ce n’est qu’une peau repliée, et je le dirai à la barre.', X, y, L, E)
    para(g, 'Note du dossier : dans une cicatrice, ni poils, ni glandes. Sur ses bords, la peau reste ordinaire.', X, y + 10, L, T)
  } else if (type === 'dew') {
    entete(g, w, 'NEW SCOTLAND YARD', 'Rapport du chef inspecteur Walter Dew — juillet 1910'); let y = 148
    for (const [t, r] of [['8 juillet. Interrogé M. Crippen à son bureau, puis chez lui. Il reconnaît avoir menti : sa femme n’est pas morte, elle l’a quitté. Il en avait honte. Visité la maison : rien.'], ['9 juillet. Crippen se fait raser la moustache, envoie acheter des vêtements de garçon, et disparaît avec Mlle Le Neve.', 1], ['11 juillet. Bureau vide, maison vide. Lancé le signalement.'], ['13 juillet. Troisième jour de fouille. Dans la cave, une brique a cédé sous le tisonnier. Trouvé dessous ce que l’on sait.'], ['16 juillet. Mandat d’arrêt contre les deux.'], ['20 juillet. Trace perdue à Anvers.', 1]]) y = para(g, t, X, y, L, r ? R : T)
    tampon(g, w - 150, h - 70, 'URGENT')
  } else if (type === 'montrose') {
    entete(g, w, 'S.S. MONTROSE — CANADIAN PACIFIC', 'Anvers-Québec. Notes du capitaine Kendall, 20-22 juillet 1910'); let y = 146
    y = para(g, 'Deux passagers m’intriguent, un père et son fils.', X, y, L, E); y = para(g, 'Le père a la lèvre plus pâle que le reste du visage : il portait la moustache il y a peu.', X, y, L, E)
    y = para(g, 'Le fils a seize ans, dit-on. Son pantalon est bien trop large, fendu derrière et tenu par une épingle de sûreté. Il mange comme une demoiselle.', X, y, L, E); y = para(g, 'Je les ai vus se serrer la main derrière un canot. On ne serre pas ainsi la main de son père.', X, y, L, E)
    para(g, 'Marconi : le poste porte à 150 milles. Passé ce soir, plus personne ne nous entendra jusqu’au Canada.', X, y + 12, L, R)
  } else if (type === 'soiree') {
    entete(g, w, 'DÉPOSITION DE M. PAUL MARTINETTI', 'Artiste de music-hall, ami du ménage'); let y = 150
    y = para(g, 'Nous avons dîné chez les Crippen le 31 janvier, ma femme et moi. On a joué aux cartes. Belle était gaie.', X, y, L, D); y = para(g, 'Nous sommes partis vers une heure et demie. Elle nous a dit au revoir du haut des marches : « Ne prenez pas froid ! »', X, y, L, D)
    y = para(g, 'Je ne l’ai plus revue.', X, y, L, D); para(g, 'Personne d’autre non plus.', X, y + 16, L, R)
  }
}

/* ---------- les pièces de l'affaire Palmer (1855) ---------- */
/** L'Angleterre de Victoria : tout est imprimé au plomb ou écrit à la plume. Les textes sont donnés en français. */
function piecePalmer(type, g, w, h, X, L) {
  const plomb = (gg, px) => serif(gg, px), T = { police: plomb, px: 20, inter: 1.32, apres: 14 }, E = { police: (gg, px) => main(gg, px, 'Reenie Beanie'), px: 28, inter: 1.2, couleur: ENCRE, apres: 14 }, R = { ...T, couleur: ROUGE }
  const tete = (titre, sous) => { let px = 33; g.fillStyle = SEPIA; g.textAlign = 'center'; do serif(g, --px); while (g.measureText(titre).width > w - 80 && px > 14); g.fillText(titre, w / 2, 62); let q = 19; do serif(g, --q, 'italic'); while (g.measureText(sous).width > w - 70 && q > 12); g.fillText(sous, w / 2, 90); g.textAlign = 'left'; g.strokeStyle = 'rgba(45,33,19,.5)'; g.lineWidth = 1.4; for (const y of [102, 106]) { g.beginPath(); g.moveTo(w / 2 - 90, y); g.lineTo(w / 2 + 90, y); g.stroke() } }
  let y = 152
  if (type === 'mills') {
    tete('Déposition d’Elizabeth Mills', 'Femme de chambre au Talbot Arms, à Rugeley')
    y = para(g, 'Samedi et dimanche, M. Cook a rendu tout ce que le docteur Palmer lui a fait porter : le café, puis le bouillon.', X, y, L, E); y = para(g, 'Dimanche, j’ai goûté au bouillon. Deux cuillerées. J’ai été malade tout l’après-midi, et j’ai dû me coucher.', X, y, L, E)
    y = para(g, 'Lundi, le docteur était à Londres. M. Cook s’est levé, il a mangé, il a reçu ses jockeys.', X, y, L, E); y = para(g, 'Lundi soir, le docteur est revenu. Dans la nuit, M. Cook s’est remis à crier.', X, y, L, E); para(g, 'Personne d’autre n’a été malade à l’auberge.', X, y + 6, L, R)
  } else if (type === 'taylor') {
    tete('Rapport du professeur Taylor', 'Guy’s Hospital, Londres — décembre 1855')
    y = para(g, 'Nous avons cherché les poisons minéraux et végétaux dans les organes de M. Cook.', X, y, L, T); y = para(g, 'De l’antimoine : dans le foie, la rate, les reins et le sang. En petite quantité, mais partout. Il a été pris peu de temps avant la mort.', X, y, L, R); y = para(g, 'De la strychnine : aucune trace.', X, y, L, { ...R, px: 25 })
    y = para(g, 'Je dois ajouter ceci. L’estomac nous est parvenu fendu d’un bout à l’autre, et vide. On ne pouvait imaginer pire état pour une telle recherche.', X, y, L, T); para(g, 'La strychnine passe vite dans le sang. Celle qui a tué n’est plus là pour le dire.', X, y, L, E)
  } else if (type === 'medecins') {
    tete('Avis des chirurgiens de Londres', 'Sur la question : est-ce un tétanos ?')
    for (const [n, t] of [['M. Curling', 'La maladie commence par la mâchoire et la nuque. Elle tue en un à quatre jours, parfois davantage.'], ['Le docteur Todd', 'Trois ou quatre jours dans les cas les plus vifs. Près de trois semaines dans les autres.'], ['Sir Benjamin Brodie', 'Je n’ai jamais vu les signes d’un tétanos naître et finir en si peu de temps.']]) { serif(g, 25); g.fillStyle = SEPIA; g.fillText(n, X, y); y = para(g, t, X, y + 34, L, E) + 12 }
    y = para(g, 'Tous trois : l’esprit reste clair dans le tétanos ; il s’éteint dans l’apoplexie.', X, y, L, T); para(g, 'Tous trois : aucune maladie connue d’eux ne raidit un homme en quelques minutes pour le tuer dans l’heure.', X, y, L, R)
  } else if (type === 'autopsie') {
    tete('Procès-verbal de l’autopsie', 'Talbot Arms, 26 novembre 1855')
    y = para(g, 'Présents : le docteur Harland ; M. Devonshire, qui opère ; M. Newton, qui l’aide ; le docteur Palmer, venu en voisin.', X, y, L, T); y = para(g, 'Au moment de lever l’estomac, M. Palmer pousse M. Newton contre M. Devonshire. Une partie du contenu se répand.', X, y, L, R)
    y = para(g, 'Le bocal, fermé de deux vessies et cacheté, quitte la table. On le retrouve près de la porte, aux côtés de M. Palmer. «\u00a0Je pensais qu’il serait plus commode là.\u00a0»', X, y, L, T); y = para(g, 'Ajout du 28 novembre, par le postillon Myatt :', X, y + 6, L, { ...T, apres: 6 })
    para(g, 'Le docteur m’a offert dix livres si je versais la voiture et cassais les bocaux. J’ai dit non.', X, y, L, E)
  } else if (type === 'roberts') {
    tete('Déposition de Charles Roberts', 'Commis de M. Hawkins, pharmacien à Rugeley')
    y = para(g, 'Mardi 20 novembre, entre onze heures et midi, le docteur Palmer est entré. Il ne s’était pas fourni chez nous depuis deux ans.', X, y, L, E); y = para(g, 'Pendant que je le servais, M. Newton est entré. Le docteur l’a pris par le bras et l’a emmené dans la rue. Puis il est revenu, et il est resté devant la porte, le dos tourné, tout le temps que j’ai pesé.', X, y, L, E)
    y = para(g, 'Il a emporté de la strychnine, et deux autres flacons.', X, y, L, E); para(g, 'Note : rien n’a été porté au livre. Le commis s’en excuse. La vente lui a été payée comptant.', X, y + 6, L, R)
  } else if (type === 'newton') {
    tete('Déposition de Charles Newton', 'Aide du docteur Salt, chirurgien à Rugeley')
    y = para(g, 'Le lundi 19, au soir, le docteur Palmer est venu à la maison. J’étais seul. Il m’a demandé un peu de strychnine, et je la lui ai donnée.', X, y, L, E); y = para(g, 'Il était vers neuf heures. Il n’est pas resté deux minutes.', X, y, L, { ...E, px: 33 }); y = para(g, 'Je n’ai rien inscrit, et je n’en ai parlé à personne.', X, y, L, E)
    y = para(g, 'Question du coroner : pourquoi ne pas l’avoir dit à la première audience ?', X, y + 8, L, T); para(g, 'Je craignais qu’on me fasse des reproches.', X, y, L, E)
  } else if (type === 'herring') {
    tete('Comptes de M. George Herring', 'Beaufort Buildings, Londres — lundi 19 novembre 1855')
    y = para(g, 'Reçu la visite de M. Palmer, au nom de M. Cook, malade. Il me charge d’encaisser ses paris de Shrewsbury chez Tattersall.', X, y, L, E); for (const [a, b] of [['Encaissé pour M. Cook', '900 livres'], ['Remis à M. Pratt, prêteur', '450 livres']]) { serif(g, 23); g.fillStyle = SEPIA; g.fillText(a, X, y); g.textAlign = 'right'; g.fillStyle = ROUGE; g.fillText(b, w - X, y); g.textAlign = 'left'; g.strokeStyle = 'rgba(45,33,19,.25)'; g.beginPath(); g.moveTo(X, y + 12); g.lineTo(w - X, y + 12); g.stroke(); y += 44 }
    y = para(g, 'M. Pratt est le créancier de M. Palmer, et non celui de M. Cook.', X, y + 8, L, R); para(g, 'Quitté M. Palmer après trois heures, à Londres.', X, y, L, E)
  } else if (type === 'assurance') {
    tete('Compagnie Prince of Wales', 'Dossier Palmer — confidentiel')
    for (const [n, m, t] of [['Mme Ann Palmer', '13 000 livres', 'Morte le 29 septembre 1854, à vingt-sept ans. Une seule prime versée. Payé.'], ['M. Walter Palmer', '14 000 livres', 'Mort le 16 août 1855. Refusé : deux de nos inspecteurs sont sur place.']]) { serif(g, 25); g.fillStyle = SEPIA; g.fillText(n, X, y); g.textAlign = 'right'; g.fillStyle = ROUGE; g.fillText(m, w - X, y); g.textAlign = 'left'; y = para(g, t, X, y + 34, L, E) + 14 }
    y = para(g, 'Une troisième proposition, sur la vie d’un fermier, M. Bate, a été écartée.', X, y, L, T); y = para(g, 'La banque nous informe : au 3 novembre, neuf livres au compte de M. Palmer.', X, y, L, R); para(g, 'Ses billets portent la signature de sa mère. Elle dit n’en avoir signé aucun.', X, y, L, T); tampon(g, w - 160, h - 74, 'À SUIVRE')
  } else if (type === 'courses') {
    tete('Courses de Shrewsbury', 'Mardi 13 novembre 1855 — Handicap'); y = 170; for (const [n, p, r] of [['Polestar', 'à M. J. P. Cook', '1re'], ['The Chicken', 'à M. W. Palmer', 'battu']]) { serif(g, 36); g.fillStyle = r === '1re' ? ROUGE : SEPIA; g.fillText(n, X, y); g.textAlign = 'right'; g.fillText(r, w - X, y); g.textAlign = 'left'; y = para(g, p, X, y + 32, L, { ...T, apres: 36 }) }
    y = para(g, 'Polestar ! Je n’ai pas pu parler pendant trois minutes. Dîner ce soir au Raven, c’est moi qui régale. J. P. C.', X, y + 10, L, { ...E, px: 34 }); para(g, 'Trouvé dans les papiers de M. Cook, mort huit jours plus tard.', X, y + 24, L, R)
  }
}

/** L'ordre de mission : qui l'on est, où l'on va, pour quelle affaire. */
function ordre(g, w, h, a) {
  const r = a.role, plomb = (gg, px) => serif(gg, px); g.strokeStyle = SEPIA; g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52); g.lineWidth = 1; g.strokeRect(34, 34, w - 68, h - 68)
  const milieu = (t, y, px, st) => { do serif(g, px--, st); while (g.measureText(t).width > w - 110 && px > 12); g.fillText(t, w / 2, y) }
  g.fillStyle = SEPIA; g.textAlign = 'center'; milieu(r.autorite, 96, 38); milieu('Ordre de mission', 134, 25, 'italic'); g.beginPath(); g.moveTo(w / 2 - 80, 152); g.lineTo(w / 2 + 80, 152); g.stroke(); g.textAlign = 'left'
  let y = 206; for (const [t, v] of [['Nommé', r.fonction], ['Affaire', a.sous_titre.replace(/^Affaire /, '')], ['Lieu et date', a.date]]) { g.fillStyle = SEPIA; serif(g, 19, 'italic'); g.fillText(t, 62, y); g.fillStyle = ENCRE; let px = 40; do main(g, --px, 'Reenie Beanie'); while (g.measureText(v).width > w - 130 && px > 18); g.fillText(v, 62, y + 38); g.strokeStyle = 'rgba(45,33,19,.3)'; g.beginPath(); g.moveTo(62, y + 48); g.lineTo(w - 62, y + 48); g.stroke(); y += 88 }
  serif(g, 19, 'italic'); g.fillStyle = SEPIA; g.fillText('Objet', 62, y); para(g, r.pourquoi, 62, y + 36, w - 124, { police: (gg, px) => main(gg, px, 'Reenie Beanie'), px: 28, inter: 1.16, couleur: ENCRE }); tampon(g, w - 170, h - 84, 'URGENT')
}

/** Une pièce d'archive, par type. `affaire` choisit le jeu de dossiers quand deux affaires partagent un type. */
export function piece(type, affaire = 'girard') { return vieillir(pieceNeuve(type, affaire), [...type + affaire].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7)) }
function pieceNeuve(type, affaire) {
  const [W, H] = TAILLE.page
  return toile(W, H, (g, w, h) => {
    papier(g, w, h, '#e9ddbc')
    mono(g, 14); g.fillStyle = SEPIA
    const X = 42, L = w - 84, plume = (gg, px) => main(gg, px, 'Reenie Beanie')
    if (type === 'ordre') return ordre(g, w, h, affaireParId(affaire))
    if (affaire === 'palmer') return piecePalmer(type, g, w, h, X, L)
    if (affaire === 'crippen') return pieceCrippen(type, g, w, h, X, L)
    if (affaire === 'lafarge') return pieceLafarge(type, g, w, h, X, L)
    if (affaire === 'noziere') return pieceNoziere(type, g, w, h, X, L, plume)
    if (type === 'police') {
      entete(g, w, 'L’ABEILLE — POLICES SUR LA VIE', 'Extrait du registre, exercices 1912 à 1918')
      let y = 146
      for (const [no, nom, quand, somme, etat] of [
        ['N° 41 207', 'PERNOTTE, Louis', 'souscrite le 4 mars 1912', '300 000 fr.', 'décès le 1er déc. 1912 — payée'],
        ['N° 58 914', 'DELMAS, Mme', 'souscrite le 4 juin 1918', '200 000 fr.', 'en cours'],
      ]) {
        g.fillStyle = SEPIA; serif(g, 25); g.fillText(nom, X, y); g.fillStyle = ROUGE; g.textAlign = 'right'; g.fillText(somme, w - X, y); g.textAlign = 'left'
        y = para(g, `${no}, ${quand}`, X, y + 28, L, { px: 15, apres: 0 }); y = para(g, etat, X, y, L, { px: 15, apres: 4 })
        g.strokeStyle = 'rgba(45,33,19,.25)'; g.beginPath(); g.moveTo(X, y); g.lineTo(w - X, y); g.stroke(); y += 42
      }
      y = para(g, 'Bénéficiaire désigné aux deux polices : M. Louis DELPIERRE, 14 rue de Châteaudun, Paris IXe.', X, y + 4, L)
      para(g, 'L’assuré n’a dans les deux cas aucun lien de famille avec le bénéficiaire.', X, y, L)
      tampon(g, w - 150, h - 90, 'VÉRIFIÉ')
    } else if (type === 'fiche') {
      entete(g, w, 'PRÉFECTURE DE POLICE — ÉTAT CIVIL', 'Recherche sur personne désignée')
      g.fillStyle = SEPIA; serif(g, 31); g.fillText('DELPIERRE, Louis', X, 152); let y = 194
      for (const [t, r] of [
        ['Domicile déclaré : 14 rue de Châteaudun, Paris IXe.'], ['Même adresse que M. Henri GIRARD, voyageur de commerce.', 1],
        ['Acte de naissance : non retrouvé.'], ['Registre matricule militaire : néant.'], ['Patente, employeur, bail : néant.'],
        ['Première mention connue : 3 mars 1912.'], ['C’est la veille de la souscription de la police n° 41 207.', 1],
      ]) y = para(g, t, X, y, L, { couleur: r ? ROUGE : SEPIA, apres: r ? 14 : 5 })
      tampon(g, w / 2, h - 110, 'INTROUVABLE')
    } else if (type === 'rapport') {
      entete(g, w, 'CERTIFICAT DE DÉCÈS ET RAPPORT', 'Mairie du IXe arrondissement — décembre 1912')
      g.fillStyle = SEPIA; serif(g, 25); g.fillText('PERNOTTE, Louis, 44 ans', X, 146); let y = 184
      y = para(g, 'Entrée en maladie : 20 novembre 1912.', X, y, L, { apres: 3 }); y = para(g, 'Décès : 1er décembre 1912, onze jours plus tard.', X, y, L, { apres: 3 }); y = para(g, 'Cause déclarée : fièvre typhoïde, forme foudroyante.', X, y, L, { apres: 20 })
      y = para(g, 'Observations du médecin traitant :', X, y, L, { apres: 8 })
      y = para(g, 'Aucun autre cas dans l’immeuble ni dans la rue. L’eau de la ville a été analysée le 22 : elle est saine. Je ne m’explique pas cette fièvre isolée.', X, y, L, { px: 24, inter: 1.3, police: plume, couleur: ENCRE, apres: 20 })
      para(g, 'Note du service : la fièvre typhoïde se prend dans l’eau ou les aliments souillés. Un cas unique, sans foyer autour, n’a pas d’explication naturelle simple.', X, y, L, { couleur: ROUGE })
    } else if (type === 'traite') {
      entete(g, w, 'TRAITÉ DE BACTÉRIOLOGIE', 'Chapitre XII — Le bacille d’Eberth')
      const p = planche('eberth'), l = 200, H2 = l * p.height / p.width; g.drawImage(p, w - X - l, 122, l, H2); const c = L - l - 22
      let y = para(g, 'Le bacille d’Eberth, agent de la fièvre typhoïde, se cultive sur gélose inclinée ou en bouillon de viande.', X, 146, c)
      y = para(g, 'Sa température favorable est celle du corps humain, 37 degrés, tenue constante par une étuve.', X, y, c)
      y = Math.max(y + 6, 122 + H2 + 34)
      y = para(g, 'Entre l’ingestion et les premiers signes, il s’écoule sept à quatorze jours.', X, y, L)
      para(g, 'Hors du laboratoire, la contamination suppose une eau ou un aliment souillés, et frappe alors plusieurs personnes à la fois.', X, y, L, { couleur: ROUGE })
    } else if (type === 'planche') {
      entete(g, w, 'ATLAS DES CHAMPIGNONS VÉNÉNEUX', 'Planche III et notice')
      const p = planche('phalloide'), l = 226, H2 = l * p.height / p.width, c = L - l - 20; g.drawImage(p, X, 120, l, H2)
      let y = para(g, 'AMANITE PHALLOÏDE. Lames blanches et libres, anneau sur le pied, volve en forme de sac à la base.', X + l + 20, 146, c, { px: 15 })
      y = para(g, 'Se confond avec le champignon de couche, dont les lames sont roses et le pied sans volve.', X + l + 20, y, c, { px: 15 })
      y = Math.max(y + 6, 120 + H2 + 36)
      y = para(g, 'Les premiers signes n’apparaissent qu’après dix à douze heures, quand le repas est digéré et oublié.', X, y, L, { couleur: ROUGE })
      para(g, 'Un seul chapeau suffit à tuer un homme adulte. La cuisson ne détruit pas le poison.', X, y, L)
    } else if (type === 'pv') {
      entete(g, w, 'PROCÈS-VERBAL D’AUDITION', 'Commissariat du quartier Saint-Georges — 1er sept. 1918')
      let y = para(g, 'Témoin : Mme VASSEUR, concierge, 14 rue de Châteaudun.', X, 138, L, { px: 15, apres: 20 }); const o = { px: 25, inter: 1.3, police: plume, couleur: ENCRE, apres: 14 }
      y = para(g, '« Le 30, vers onze heures, M. Girard est monté chez Mme Delmas avec une marmite enveloppée d’un linge. Il est redescendu sans. »', X, y, L, o)
      y = para(g, '« Il m’a dit que la dame était souffrante et qu’il lui portait du bouillon. »', X, y, L, o)
      y = para(g, '« En 1912, c’était pareil avec M. Pernotte. Il montait le bouillon tous les jours, le pauvre monsieur en est mort quand même. »', X, y, L, o)
      para(g, 'Lu et persisté. Signé : M. Vasseur. Le brigadier.', X, y + 14, L, { px: 14 })
    } else if (type === 'lettre') {
      g.fillStyle = SEPIA; serif(g, 24); g.fillText('Docteur P. RAYMOND', X, 64); let y = para(g, '9, rue Saint-Lazare, Paris', X, 88, L, { px: 14, apres: 24 }); const o = { px: 27, inter: 1.3, police: plume, couleur: ENCRE, apres: 16 }
      y = para(g, 'Paris, le 1er septembre 1918', X + 150, y, L - 150, o); y = para(g, 'Monsieur le Commissaire,', X, y + 6, L, o)
      y = para(g, 'Ma patiente, Mme Delmas, est tombée gravement malade dans la nuit du 30 août. On me parle d’une fièvre. Je n’en crois rien.', X, y, L, o)
      y = para(g, 'Elle avait déjeuné d’un plat apporté par un ami, M. Henri Girard. Elle vivra. Un autre de ses amis, en 1912, n’a pas eu cette chance.', X, y, L, o); para(g, 'Dr Raymond', X + 280, y + 16, L - 280, { ...o, px: 34 })
    } else if (type === 'signalement') {
      entete(g, w, 'SÛRETÉ — FEUILLE DE RENSEIGNEMENTS', '2 septembre 1918'); g.fillStyle = SEPIA; serif(g, 32); g.fillText('GIRARD, Henri', X, 154)
      // une silhouette, faute de photographie au dossier
      const x = w - X - 150; g.fillStyle = '#c9b88f'; g.fillRect(x, 124, 150, 190); g.strokeStyle = 'rgba(45,33,19,.5)'; g.strokeRect(x, 124, 150, 190); g.save(); g.beginPath(); g.rect(x, 124, 150, 190); g.clip(); g.fillStyle = '#3a2e20'; g.beginPath(); g.ellipse(x + 75, 208, 30, 38, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 75, 178, 46, 8, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 75, 172, 31, 26, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(x + 75, 322, 66, 78, 0, 0, 7); g.fill(); g.restore(); mono(g, 12); g.fillStyle = SEPIA; g.fillText('sans photographie', x + 12, 332)
      let y = 194; for (const t of ['Ancien séminariste.', 'Se dit voyageur de commerce, parfois courtier en assurances.']) y = para(g, t, X, y, L - 172)
      y = Math.max(y, 364); y = para(g, 'Fréquente les bibliothèques médicales. Achète sous plusieurs noms du matériel de laboratoire.', X, y, L); y = para(g, 'Lié aux deux personnes tombées malades : L. Pernotte en 1912, Mme Delmas cette semaine.', X, y, L, { couleur: ROUGE }); para(g, 'Demeure 14 rue de Châteaudun. Attendu chez lui dans deux heures.', X, y, L)
    }
  })
}

export default { planche, ecriture, piece, etiquette, TAILLE }
