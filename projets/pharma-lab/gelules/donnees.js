/* TP 4 — gélules au gélulier manuel : formules, règles et sources.
   Méthode vérifiée : Formulaire national (spironolactone), monographie ANSM (amoxicilline, préparation par arasage),
   Ph. Eur. 2.9.5 (uniformité de masse), modes d'emploi de géluliers manuels (Torpac ProFill, Feton, LFA PharmaCap),
   fiche technique AQPrMa 06 (lycée St-Paul IV) et cours de préparations (Paris-Saclay). */

/* volume d'une gélule vide (mL) selon la taille */
export const TAILLES = { '00': 0.95, '0': 0.68, '1': 0.50, '2': 0.37, '3': 0.30, '4': 0.21, '5': 0.13 };

export const REGLES = {
  tolCalcul: 0.005,   // ± 0,5 % sur les calculs
  tolPesee: 0.02,     // ± 2 % sur la pesée du principe actif
  tolVolume: 0.03,    // ± 3 % sur le volume lu à l'éprouvette
};

/* produits rangés sur la paillasse ; `bons` de chaque formule = ceux à prélever */
export const PRODUITS = {
  spiro: { nom: 'Spironolactone', sous: 'Ph. Eur. · poudre', couleur: '#efe2a8', bord: '#2f6f5e' },
  lactose: { nom: 'Lactose monohydraté', sous: 'Ph. Eur. · diluant', couleur: '#ffffff', bord: '#2f6f5e' },
  amox: { nom: 'Amoxicilline trihydratée', sous: 'MPUP · poudre', couleur: '#f6f1e4', bord: '#9c3d2e' },
  amoxNa: { nom: 'Amoxicilline sodique', sous: 'poudre pour injection', couleur: '#f6f1e4', bord: '#9c3d2e' },
  amidon: { nom: 'Amidon de maïs', sous: 'Ph. Eur. · diluant', couleur: '#fbf8ef', bord: '#2f6f5e' },
  talc: { nom: 'Talc', sous: 'Ph. Eur. · lubrifiant', couleur: '#f2f2f2', bord: '#2f6f5e' },
  canreno: { nom: 'Canrénoate de potassium', sous: 'poudre', couleur: '#f3ecd0', bord: '#2f6f5e' },
};

export const EPI = [
  { id: 'blouse', txt: 'Blouse fermée', toujours: true },
  { id: 'charlotte', txt: 'Charlotte (cheveux couverts)', toujours: true },
  { id: 'gants', txt: 'Gants', toujours: true },
  { id: 'masque', txt: 'Masque', toujours: true },
  { id: 'plan', txt: 'Plan de travail et gélulier nettoyés, désinfectés et secs', toujours: true },
  { id: 'ffp2', txt: 'Masque FFP2 et pesée sous hotte (poudre sensibilisante)', amox: true },
  { id: 'bijoux', txt: 'Garder montre et bagues (rien ne touche la poudre)', faux: 'Les bijoux sont retirés avant toute préparation (hygiène, BPP).' },
  { id: 'sansgants', txt: 'Travailler sans gants pour mieux sentir la poudre', faux: 'Les gants protègent l\'opérateur de la poudre et la préparation des contaminations.' },
];

export const FORMULES = [
  {
    id: 'spiro5', nom: 'Gélules de spironolactone à 5 mg', court: 'Spironolactone 5 mg · 30 gélules',
    pa: 'spiro', exc: 'lactose', bons: ['spiro', 'lactose'], dose: 5, sel: 1, n: 30, taille: '4', rhoPA: 0.35, rhoExc: 0.60,
    tamis: true, cap: '#2f6fb8', corps: '#ffffff', couleurPA: '#efe2a8',
    ordo: { patient: 'Inès Durand, 4 ans, 16 kg', prescripteur: 'Dr Marc Fabre, cardiopédiatre', texte: 'Spironolactone 5 mg, gélules. Une gélule matin et soir pendant 15 jours. Quantité : 30 gélules.' },
    formule: 'Spironolactone 5 mg · lactose monohydraté qsp 1 gélule n° 4 (Formulaire national 2021).',
    conservation: 'À l\'abri de la lumière', dlu: 180, dluTxt: '6 mois (Formulaire national)', een: 'Lactose',
    source: { titre: 'Formulaire national 2021 — Gélules de spironolactone 0,5 à 25 mg', url: 'https://ansm.sante.fr/uploads/2021/03/25/gelules-de-spironolactone-0-5-a-25-mg.pdf' },
  },
  {
    id: 'spiro2', nom: 'Gélules de spironolactone à 2 mg', court: 'Spironolactone 2 mg · 60 gélules',
    pa: 'spiro', exc: 'lactose', bons: ['spiro', 'lactose'], dose: 2, sel: 1, n: 60, taille: '4', rhoPA: 0.35, rhoExc: 0.60,
    tamis: true, cap: '#3c9a5f', corps: '#ffffff', couleurPA: '#efe2a8',
    ordo: { patient: 'Léo Martin, 9 mois, 8 kg', prescripteur: 'Dr Anne Leroy, pédiatre', texte: 'Spironolactone 2 mg, gélules. Une gélule matin et soir pendant 30 jours. Quantité : 60 gélules.' },
    formule: 'Spironolactone 2 mg · lactose monohydraté qsp 1 gélule n° 4 (Formulaire national 2021).',
    conservation: 'À l\'abri de la lumière', dlu: 180, dluTxt: '6 mois (Formulaire national)', een: 'Lactose',
    source: { titre: 'Formulaire national 2021 — Gélules de spironolactone 0,5 à 25 mg', url: 'https://ansm.sante.fr/uploads/2021/03/25/gelules-de-spironolactone-0-5-a-25-mg.pdf' },
  },
  {
    id: 'spiro10', nom: 'Gélules de spironolactone à 10 mg', court: 'Spironolactone 10 mg · 60 gélules',
    pa: 'spiro', exc: 'lactose', bons: ['spiro', 'lactose'], dose: 10, sel: 1, n: 60, taille: '4', rhoPA: 0.35, rhoExc: 0.60,
    tamis: true, cap: '#8a4fb0', corps: '#ffffff', couleurPA: '#efe2a8',
    ordo: { patient: 'Sarah Kader, 12 ans, 38 kg', prescripteur: 'Dr Marc Fabre, cardiopédiatre', texte: 'Spironolactone 10 mg, gélules. Une gélule matin et soir pendant 30 jours. Quantité : 60 gélules.' },
    formule: 'Spironolactone 10 mg · lactose monohydraté qsp 1 gélule n° 4 (Formulaire national 2021).',
    conservation: 'À l\'abri de la lumière', dlu: 180, dluTxt: '6 mois (Formulaire national)', een: 'Lactose',
    source: { titre: 'Formulaire national 2021 — Gélules de spironolactone 0,5 à 25 mg', url: 'https://ansm.sante.fr/uploads/2021/03/25/gelules-de-spironolactone-0-5-a-25-mg.pdf' },
  },
  {
    id: 'amox125', nom: 'Gélules d\'amoxicilline à 125 mg', court: 'Amoxicilline 125 mg · 21 gélules',
    pa: 'amox', exc: null, bons: ['amox'], dose: 125, sel: 1.14776, n: 21, taille: '4', rhoPA: 0.683, rhoExc: null,
    tamis: false, cap: '#b8323a', corps: '#f2d34b', couleurPA: '#f6f1e4', sensibilisant: true,
    ordo: { patient: 'Tom Bernard, 3 ans, 14 kg', prescripteur: 'Dr Paul Simon, médecin généraliste', texte: 'Amoxicilline 125 mg, gélules (ouvrir et mélanger à une compote). Une gélule trois fois par jour pendant 7 jours. Quantité : 21 gélules.' },
    formule: 'Amoxicilline trihydratée 143,47 mg (= 125 mg d\'amoxicilline), sans excipient, gélule n° 4 (monographie ANSM, rupture d\'approvisionnement).',
    conservation: 'Entre 15 et 25 °C', dlu: 30, dluTxt: '1 mois (durée de base des BPP)', een: null,
    source: { titre: 'ANSM 2023 — Préparation magistrale de gélules d\'amoxicilline (MPUP)', url: 'https://ansm.sante.fr/uploads/2023/12/26/20231226-amoxicilline-trihydratee-monographie.pdf' },
  },
];

export const MENTIONS = [
  { id: 'patient', txt: 'Nom du patient', toujours: true },
  { id: 'prescripteur', txt: 'Nom du prescripteur', toujours: true },
  { id: 'ordonnancier', txt: 'Numéro d\'enregistrement à l\'ordonnancier', toujours: true },
  { id: 'pharmacie', txt: 'Nom et adresse de la pharmacie', toujours: true },
  { id: 'composition', txt: 'Composition qualitative et quantitative (par gélule)', toujours: true },
  { id: 'nombre', txt: 'Nombre de gélules', toujours: true },
  { id: 'voie', txt: 'Voie orale', toujours: true },
  { id: 'posologie', txt: 'Posologie et mode d\'emploi', toujours: true },
  { id: 'date_prep', txt: 'Date de préparation', toujours: true },
  { id: 'dlu', txt: 'Date limite d\'utilisation', toujours: true },
  { id: 'conservation', txt: 'Conditions de conservation', toujours: true },
  { id: 'een', txt: 'Excipient à effet notoire' },
  { id: 'agiter', txt: '« Agiter avant emploi »' },
  { id: 'ne_pas_avaler', txt: '« Ne pas avaler »' },
];

export const SOURCES = [
  '<a href="https://ansm.sante.fr/uploads/2021/03/25/gelules-de-spironolactone-0-5-a-25-mg.pdf">Formulaire national 2021 — gélules de spironolactone</a> : lactose qsp gélule n° 4, tamis 125, à l\'abri de la lumière, 6 mois.',
  '<a href="https://ansm.sante.fr/uploads/2023/12/26/20231226-amoxicilline-trihydratee-monographie.pdf">ANSM 2023 — gélules d\'amoxicilline</a> : pesée sous hotte, trituration en poudre fine, remplissage par arasage, uniformité de masse.',
  '<a href="https://www.torpac.com/Reference/Profill%203006/ProFill%203006%20-%20French.pdf">Torpac ProFill — mode d\'emploi (FR)</a> : levier à came, corps à ras de la plaque, raclette, tasseur, rejoindre et verrouiller.',
  '<a href="https://www.feton.com/gelulier-compact-60-gelules">Feton — gélulier compact</a> : verrouiller les corps, retirer la plaque des têtes, remplir, tasser, pré-fermer puis fermer.',
  '<a href="https://portail.stpaul4.ac-reunion.fr/wordpress/process/files/2020/07/AQPrMa-06-Gelulier.pdf">Lycée St-Paul IV — fiche AQPrMa 06 « gélulier »</a> : poudre étalée à la carte, tapoter, répéter, remettre les têtes, essuyer.',
  '<a href="https://www.saskoer.ca/pharmacy-non-sterile-compounding-in-canada/?p=85">Saskatchewan OER — dilution géométrique</a> : le principe actif est mélangé à un volume égal de diluant, puis on double à chaque fois.',
  '<a href="https://ecampus.paris-saclay.fr/pluginfile.php/4509805/mod_resource/content/1/DEUST%201%20Pr%C3%A9parations.pdf">Paris-Saclay — DEUST préparations</a> : méthode de l\'éprouvette, contrôles (20 gélules, 10 % / 7,5 %), étiquetage.',
  'Pharmacopée européenne 2.9.5 : gélules de moins de 300 mg → écart toléré 10 % ; 300 mg et plus → 7,5 % ; au plus 2 unités sur 20 hors de l\'écart, aucune au-delà du double.',
];
