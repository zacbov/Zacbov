// Tout ce qui s'écrit ou se dessine à la main : planches de sciences, écritures, pièces d'archives.
// Tout est tracé au canevas, sauf les quatre planches de champignons : trois d'Anna Maria Hussey
// (Illustrations of British Mycology, 1847, domaine public) et une aquarelle calculée d'après un scan (voir SOURCES.md).

import { toile, papier, ecrire } from './dessins.js'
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
        main(g, 22); g.fillText(t, 232, y)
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
    } else if (type === 'entete') {
      // La feuille à en-tête, restée vierge : c'est le modèle sur lequel on s'est exercé.
      papier(g, w, h, '#eae2c8')
      g.fillStyle = SEPIA; serif(g, 30); g.fillText('Docteur H. DÉRON', 40, 74)
      mono(g, 15); g.fillText('Ancien interne des hôpitaux de Paris', 40, 104); g.fillText('Hôpital Bichat — consultations le mardi', 40, 128)
      g.strokeStyle = 'rgba(45,33,19,.4)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(36, 146); g.lineTo(w - 36, 146); g.stroke()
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
      para(g, 'Les six derniers retraits ne sont pas de la main du titulaire.', 40, y + 10, w - 80, { px: 14, couleur: ROUGE })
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

/** Une pièce d'archive, par type. `affaire` choisit le jeu de dossiers quand deux affaires partagent un type. */
export function piece(type, affaire = 'girard') {
  const [W, H] = TAILLE.page
  return toile(W, H, (g, w, h) => {
    papier(g, w, h, '#e9ddbc')
    mono(g, 14); g.fillStyle = SEPIA
    const X = 42, L = w - 84, plume = (gg, px) => main(gg, px, 'Reenie Beanie')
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
