// Règles de l'enquête (aucune dépendance à l'écran) : partagées par Holmes et Watson, testées dans tests/.
// À graine égale, les deux appareils fabriquent exactement la même affaire.

/* RÉGLAGES DE DIFFICULTÉ
   suspects : nombre de suspects (3 à 9 ; plus = déduction plus longue)
   ecarts   : nombre d'indices qui innocentent chaque faux suspect (1 = ils se ressemblent beaucoup, 3 = facile)
   essais   : accusations permises avant l'échec */
export const DIFFICULTES = {
  facile: { nom: 'Apprenti', suspects: 3, ecarts: 2, essais: 2, texte: '3 suspects très différents, 2 accusations' },
  normal: { nom: 'Limier', suspects: 4, ecarts: 1, essais: 2, texte: '4 suspects qui se ressemblent, 2 accusations' },
  difficile: { nom: 'Holmes', suspects: 6, ecarts: 1, essais: 1, texte: '6 suspects, une seule accusation' },
}

export const INDICES = [
  { id: 'indice_1_bureau', n: 1, lieu: 'Le bureau', trait: 'ecriture', titre: 'Le double fond' },
  { id: 'indice_2_bibliotheque', n: 2, lieu: 'La bibliothèque', trait: 'odeur', titre: 'La page arrachée' },
  { id: 'indice_3_cheminee', n: 3, lieu: 'La cheminée', trait: 'bouton', titre: 'Le bouton calciné' },
  { id: 'indice_4_fenetre', n: 4, lieu: 'La fenêtre', trait: 'semelle', titre: 'L’empreinte' },
]

/* TRAITS : preuve = ce que Holmes constate ; dossier = ce que Watson lit dans la fiche du suspect. */
export const TRAITS = {
  ecriture: { nom: 'Main', valeurs: {
    gaucher: { court: 'Gaucher', preuve: 'Les lettres penchent en arrière et l’encre a bavé sous la paume : une main gauche.', dossier: 'Signe et se sert de la main gauche.' },
    clerc: { court: 'Main de clerc', preuve: 'Pleins et déliés impeccables : une main formée à la copie d’actes.', dossier: 'A tenu les écritures d’une étude ; plume irréprochable.' },
    tremblee: { court: 'Main tremblante', preuve: 'Le trait tremble à chaque jambage : des nerfs malades, non la hâte.', dossier: 'Souffre d’un tremblement des mains.' },
    capitales: { court: 'Écrit en capitales', preuve: 'Tout est en capitales maladroites : l’auteur sait à peine écrire.', dossier: 'Presque illettré ; ne trace que des capitales.' },
  } },
  odeur: { nom: 'Trace', valeurs: {
    trichinopoly: { court: 'Cigare de Trichinopoly', preuve: 'Cendre sombre et feuilletée dans la pliure : un cigare de Trichinopoly.', dossier: 'Ne fume que des cigares de Trichinopoly.' },
    jasmin: { court: 'Jasmin blanc', preuve: 'Le papier garde un parfum de jasmin blanc.', dossier: 'Laisse dans son sillage un parfum de jasmin blanc.' },
    goudron: { court: 'Goudron de marine', preuve: 'Une tache poisseuse au bord : du goudron de calfatage.', dossier: 'Fréquente les docks ; ses doigts sont tachés de goudron.' },
    camphre: { court: 'Camphre', preuve: 'Une odeur vive de camphre monte de la page.', dossier: 'Se soigne la poitrine au camphre.' },
  } },
  bouton: { nom: 'Manteau', valeurs: {
    ancre: { court: 'Bouton à l’ancre', preuve: 'Sous la suie, une ancre : un caban de marine.', dossier: 'Porte un manteau à boutons frappés d’une ancre.' },
    cor: { court: 'Bouton au cor de chasse', preuve: 'Sous la suie, un cor de chasse : l’infanterie légère.', dossier: 'Porte un manteau à boutons frappés d’un cor de chasse.' },
    couronne: { court: 'Bouton à la couronne', preuve: 'Sous la suie, une couronne : une livrée de bonne maison.', dossier: 'Porte un manteau à boutons frappés d’une couronne.' },
    lys: { court: 'Bouton au lys', preuve: 'Sous la suie, une fleur de lys : un tailleur du continent.', dossier: 'Porte un manteau à boutons frappés d’un lys.' },
  } },
  semelle: { nom: 'Semelle', valeurs: {
    croix: { court: 'Talon à la croix', preuve: 'Une croix nette marque le talon.', dossier: 'Bottes ressemelées, une croix au talon.' },
    losanges: { court: 'Semelle à losanges', preuve: 'La semelle est quadrillée de losanges.', dossier: 'Bottes à semelle quadrillée de losanges.' },
    clous: { court: 'Semelle cloutée', preuve: 'Deux rangs de clous bordent la semelle.', dossier: 'Godillots à deux rangs de clous.' },
    fer: { court: 'Talon ferré', preuve: 'Un fer en demi-lune ceint le talon.', dossier: 'Bottes au talon ferré en demi-lune.' },
  } },
}

export const SUSPECTS = [
  { nom: 'Colonel Moran', role: 'Officier en retraite, grand chasseur', sexe: 'homme', apparence: { tenue: 'victorien', cheveux: '#4a4038' }, mobile: 'Le carnet révélait ses gains truqués au whist. Moran ne pouvait pas laisser Holmes le lire au club.' },
  { nom: 'Irene Adler', role: 'Cantatrice, vue à la gare de Charing Cross', sexe: 'femme', apparence: { tenue: 'noble', couleur: '#40243f', cheveux: '#2a1712' }, mobile: 'Une page du carnet la concernait. Elle a laissé, à sa place, un billet poli.' },
  { nom: 'Professeur Moriarty', role: 'Mathématicien respecté', sexe: 'homme', apparence: { tenue: 'victorien', casque: 'haut_de_forme', cheveux: '#8c8a86' }, mobile: 'Le carnet dessinait la toile de son organisation. Il est venu lui-même : c’est dire son inquiétude.' },
  { nom: 'Jabez Wilson', role: 'Prêteur sur gages de Coburg Square', sexe: 'homme', apparence: { tenue: 'civil', cheveux: '#a8431c', corpulence: 1.2 }, mobile: 'Il avait mis en gage un bijou volé et craignait que le carnet ne le dise.' },
  { nom: 'John Clay', role: 'Faussaire, petit-fils de duc', sexe: 'homme', apparence: { tenue: 'noble', cheveux: '#6b4a2a' }, mobile: 'Il préparait un nouveau tunnel ; le carnet en donnait l’adresse.' },
  { nom: 'Mary Sutherland', role: 'Dactylographe à Camberwell', sexe: 'femme', apparence: { tenue: 'victorien', cheveux: '#5a3a20' }, mobile: 'Elle voulait connaître le vrai nom de son fiancé disparu, que Holmes lui avait tu.' },
  { nom: 'Charles Milverton', role: 'Négociant en secrets', sexe: 'homme', apparence: { tenue: 'victorien', cheveux: '#3a3a3a', corpulence: 1.15 }, mobile: 'Un carnet de secrets, pour un maître chanteur, vaut mieux que de l’or.' },
  { nom: 'Jonathan Small', role: 'Ancien soldat, batelier de la Tamise', sexe: 'homme', apparence: { tenue: 'villageois', cheveux: '#5a544c' }, mobile: 'Il cherchait dans le carnet la trace du trésor d’Agra.' },
  { nom: 'Violet Hunter', role: 'Gouvernante sans place', sexe: 'femme', apparence: { tenue: 'villageois', cheveux: '#8a4a26' }, mobile: 'Son ancien maître la tenait ; il exigeait le carnet contre son silence.' },
]

export const CACHETTES = ['sous le fauteuil', 'au pied du globe', 'derrière l’horloge']

// Générateur déterministe (mulberry32)
export function hasard(graine) {
  let a = graine | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const melange = (liste, r) => {
  const l = [...liste]
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] }
  return l
}

export function creerAffaire(graine, difficulte = 'normal') {
  const d = DIFFICULTES[difficulte] ? difficulte : 'normal'
  const cfg = DIFFICULTES[d], r = hasard(graine), noms = INDICES.map(i => i.trait)
  const pool = melange(SUSPECTS, r).slice(0, cfg.suspects)
  const traits = {}
  for (const t of noms) { const v = Object.keys(TRAITS[t].valeurs); traits[t] = v[Math.floor(r() * v.length)] }
  const ordre = melange(noms, r)
  const suspects = pool.map((s, i) => {
    const mien = { ...traits }
    // Chaque faux suspect diffère du coupable sur `ecarts` indices ; on tourne pour que tous les indices servent.
    if (i > 0) for (let k = 0; k < cfg.ecarts; k++) {
      const t = ordre[(i - 1 + k) % noms.length], autres = Object.keys(TRAITS[t].valeurs).filter(v => v !== traits[t])
      mien[t] = autres[Math.floor(r() * autres.length)]
    }
    return { ...s, traits: mien }
  })
  const coupable = suspects[0].nom
  return {
    graine, difficulte: d, essais: cfg.essais, coupable, preuves: traits, suspects: melange(suspects, r),
    cachette: Math.floor(r() * CACHETTES.length), adresse: 10 + Math.floor(r() * 80), foyer: [r() * 1.2 - 0.6, r() * 0.7 - 0.35],
  }
}

/** Suspects encore possibles d'après les indices trouvés (numéros 1 à 4). */
export function compatibles(affaire, trouves) {
  const t = INDICES.filter(i => trouves.includes(i.n)).map(i => i.trait)
  return affaire.suspects.filter(s => t.every(x => s.traits[x] === affaire.preuves[x]))
}

export const preuve = (affaire, n) => { const t = INDICES[n - 1].trait; return TRAITS[t].valeurs[affaire.preuves[t]] }

/** Appréciation finale : secondes de jeu, fausses accusations, coups de pouce demandés. */
export function rang({ secondes, erreurs, aides }) {
  const points = Math.max(0, 100 - erreurs * 35 - aides * 8 - Math.max(0, Math.floor((secondes - 300) / 30)) * 2)
  return { points, titre: points >= 90 ? 'Digne de Baker Street' : points >= 65 ? 'Fin limier' : points >= 35 ? 'Inspecteur de Scotland Yard' : 'Passant bien intentionné' }
}
