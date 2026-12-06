/* Explorateur d'équipements : appareils achetés, leurs parties (repères numérotés) et leur utilisation.
   p : position du repère dans le repère du modèle (m, y vers le haut) ; rotY : rotation pour présenter la face avant. */
export const APPAREILS = [
  {
    id: 'micropipette', nom: 'Micropipette à volume variable', fichier: 'eq_micropipette.glb', rotY: 0, dist: 0.42, cible: [0, 0.13, 0],
    resume: 'Prélève et distribue des petits volumes de liquide (quelques microlitres à 1 mL) avec un embout jetable. Le volume se règle à la molette ; le piston a deux crans.',
    tp: 'Réactifs et échantillons en petits volumes, dilutions, dosages.',
    parties: [
      { nom: 'Bouton-poussoir (piston)', p: [0, 0.239, 0.003], role: 'Se presse avec le pouce. 1er cran : volume réglé (aspiration et distribution). 2e cran : purge, chasse la dernière goutte.' },
      { nom: 'Crochet d\'appui', p: [0, 0.205, 0.02], role: 'Repose sur l\'index : la main tient la pipette sans serrer le corps, ce qui évite de la réchauffer.' },
      { nom: 'Affichage du volume', p: [0, 0.16, 0.022], role: 'Indique le volume réglé (en µL). On le règle en tournant le bouton-poussoir, sans dépasser la gamme de la pipette.' },
      { nom: 'Corps (poignée)', p: [0, 0.11, 0.024], role: 'Contient le piston et son ressort ; le joint d\'étanchéité garantit la justesse du volume.' },
      { nom: 'Cône porte-embout', p: [0, 0.06, 0.006], role: 'Reçoit l\'embout jetable, enfoncé par une légère pression pour qu\'il soit étanche.' },
      { nom: 'Embout jetable', p: [0, 0.02, 0.006], role: 'Seule partie en contact avec le liquide. Un embout neuf pour chaque liquide ; on l\'éjecte sans le toucher.' },
    ],
    anim: 'micropipette', etapes: ['Régler le volume (100 µL)', 'Appuyer jusqu\'au 1er cran, hors du liquide', 'Plonger l\'embout de quelques millimètres', 'Relâcher lentement : le liquide monte', 'Distribuer : 1er cran, puis 2e cran pour purger', 'Éjecter l\'embout dans la poubelle'],
  },
  {
    id: 'pied', nom: 'Pied à coulisse numérique', fichier: 'eq_pied_coulisse.glb', rotY: 0, dist: 0.36, cible: [-0.03, 0.01, 0.01], vueHaut: true,
    resume: 'Mesure des longueurs, diamètres extérieurs et intérieurs et des profondeurs au centième de millimètre. Ici : diamètre d\'un comprimé rond, mesuré sur sa plus grande largeur.',
    tp: 'Contrôle des comprimés en cours de fabrication : diamètre (et épaisseur), comparés aux valeurs fixées pour le lot.',
    parties: [
      { nom: 'Bec fixe', p: [-0.116, 0.008, 0.03], role: 'Appui de référence : la pièce est plaquée contre lui.' },
      { nom: 'Bec mobile (coulisseau)', p: [-0.103, 0.008, 0.03], role: 'Avance avec le coulisseau jusqu\'au contact de la pièce, sans forcer.' },
      { nom: 'Becs d\'intérieur', p: [-0.11, 0.008, -0.034], role: 'Mesurent un diamètre intérieur (alésage, col d\'un flacon).' },
      { nom: 'Écran numérique', p: [-0.074, 0.016, -0.01], role: 'Affiche la mesure en mm (ou pouce). Remise à zéro becs fermés avant de mesurer.' },
      { nom: 'Molette de déplacement', p: [-0.039, 0.008, 0.002], role: 'Fait avancer le coulisseau finement avec le pouce.' },
      { nom: 'Règle graduée', p: [0.05, 0.005, -0.01], role: 'Porte l\'échelle de lecture ; le capteur du coulisseau y lit la position.' },
      { nom: 'Jauge de profondeur', p: [0.116, 0.004, -0.0], role: 'Tige qui sort au bout de la règle pour mesurer une profondeur.' },
    ],
    anim: 'pied', etapes: ['Becs fermés : remise à zéro', 'Ouvrir le coulisseau', 'Placer le comprimé à plat entre les becs, tranche contre le bec fixe', 'Refermer jusqu\'au contact des deux bords, sans serrer', 'Lire le diamètre à l\'écran (10,00 mm)'],
  },
  {
    id: 'passeur', nom: 'Titrateur automatique à passeur d\'échantillons', fichier: 'eq_passeur.glb', rotY: 0, dist: 1.25, cible: [0, 0.3, 0],
    resume: 'Le passeur présente les béchers un à un sous la tête de titrage : électrode, tube de burette et agitateur plongent, le titrant est ajouté jusqu\'au point d\'équivalence détecté par l\'électrode.',
    tp: 'Dosages acido-basiques en série (TP 3 en manuel), contrôle de matières premières.',
    parties: [
      { nom: 'Tour', p: [-0.32, 0.45, 0.04], role: 'Porte la tête de titrage et la fait monter ou descendre dans le bécher.' },
      { nom: 'Tête de titrage', p: [-0.16, 0.37, 0.03], role: 'Réunit l\'électrode (pH ou rédox), le tube de la burette (arrivée du titrant) et l\'agitateur à hélice.' },
      { nom: 'Position de mesure', p: [-0.16, 0.24, 0.03], role: 'Le bécher placé ici est titré ; les autres attendent leur tour.' },
      { nom: 'Plateau tournant', p: [0.2, 0.225, 0.18], role: 'Porte les béchers (positions numérotées) et tourne d\'une position après chaque échantillon.' },
      { nom: 'Socle (moteur)', p: [0.1, 0.08, 0.2], role: 'Contient le moteur du plateau et la commande du passeur, relié au titrateur.' },
    ],
    anim: 'passeur', etapes: ['Béchers posés sur le plateau', 'Le plateau amène l\'échantillon suivant', 'La tête descend, agitation', 'Ajout du titrant jusqu\'au virage (équivalence)', 'Rinçage de l\'électrode, échantillon suivant'],
  },
  {
    id: 'rotavap', nom: 'Évaporateur rotatif', proc: 'rotavap', fichier: null, rotY: -Math.PI / 2, dist: 1.6, cible: [0, 0.34, 0],
    resume: 'Élimine un solvant sous pression réduite : le ballon tourne dans un bain chauffé, le solvant s\'évapore à basse température, se condense dans le réfrigérant et coule dans le ballon récepteur.',
    tp: 'Concentration d\'un extrait, récupération d\'un solvant, séchage d\'un produit de synthèse.',
    parties: [
      { nom: 'Bain chauffant', p: [0.14, 0.27, -0.21], role: 'Eau (ou huile) chauffée : apporte la chaleur d\'évaporation au ballon.' },
      { nom: 'Ballon d\'évaporation', p: [0.03, 0.33, -0.13], role: 'Contient la solution ; sa rotation étale un film mince de liquide qui s\'évapore vite et évite les à-coups d\'ébullition.' },
      { nom: 'Moteur de rotation', p: [-0.08, 0.44, 0.02], role: 'Fait tourner le ballon (tours/min réglables) ; le passage de vapeur traverse son axe.' },
      { nom: 'Réfrigérant', p: [-0.12, 0.62, 0.2], role: 'Serpentin parcouru par l\'eau froide : la vapeur s\'y condense.' },
      { nom: 'Ballon récepteur', p: [-0.07, 0.3, 0.2], role: 'Recueille le solvant condensé.' },
      { nom: 'Commandes', p: [0.205, 0.085, -0.15], role: 'Réglage de la température du bain et de la vitesse de rotation.' },
    ],
    anim: 'rotavap', etapes: ['Ballon fixé, plongé dans le bain', 'Mise en rotation', 'Vide : le solvant bout à basse température', 'Condensation dans le réfrigérant', 'Le solvant coule dans le ballon récepteur'],
  },
  {
    id: 'uv', nom: 'Spectrophotomètre UV-visible', fichier: 'eq_uv.glb', rotY: -Math.PI / 2, dist: 0.95, cible: [0, 0.1, 0],
    resume: 'Mesure l\'absorbance d\'une solution à chaque longueur d\'onde : la lumière traverse la cuve, le détecteur mesure ce qui ressort. Loi de Beer-Lambert : A = ε·l·c.',
    tp: 'Dosage d\'un principe actif par étalonnage, contrôle d\'identité par le spectre.',
    parties: [
      { nom: 'Porte-cuve', p: [0.0, 0.07, 0.0], role: 'Reçoit la cuve (trajet optique 1 cm), faces transparentes dans l\'axe du faisceau.' },
      { nom: 'Bloc source', p: [0.05, 0.2, 0.17], role: 'Lampes (deutérium pour l\'UV, tungstène pour le visible) qui émettent le faisceau.' },
      { nom: 'Bloc détecteur', p: [0.05, 0.2, -0.17], role: 'Disperse la lumière transmise et la mesure à chaque longueur d\'onde (barrette de diodes).' },
      { nom: 'Face avant', p: [0.27, 0.08, 0.17], role: 'Voyant et identification de l\'appareil ; il est piloté par l\'ordinateur.' },
    ],
    anim: 'uv', etapes: ['Blanc : cuve de solvant seul', 'Cuve de l\'échantillon dans le porte-cuve', 'Le faisceau traverse la cuve', 'Le détecteur mesure la lumière transmise', 'Spectre : absorbance selon la longueur d\'onde'],
  },
  {
    id: 'spectro', nom: 'Spectromètre à compartiment d\'échantillon', fichier: 'eq_spectro.glb', rotY: -Math.PI / 2, dist: 1.25, cible: [0, 0.3, 0],
    resume: 'Appareil d\'analyse : l\'échantillon est amené dans le compartiment de mesure, traversé par le faisceau, et le signal est traité par l\'ordinateur.',
    tp: 'Présentation des parties ; manipulation non prévue en TP.',
    parties: [
      { nom: 'Compartiment de mesure', p: [0.08, 0.45, 0.0], role: 'Zone où l\'échantillon croise le faisceau ; on le referme pendant la mesure (lumière parasite).' },
      { nom: 'Capot', p: [0.0, 0.53, 0.05], role: 'Ferme le compartiment et protège l\'optique.' },
      { nom: 'Tubulures', p: [0.2, 0.2, -0.03], role: 'Amènent l\'échantillon ou les fluides vers le compartiment.' },
      { nom: 'Ventilation', p: [-0.2, 0.26, 0.29], role: 'Évacue la chaleur de l\'électronique et des sources ; ne pas obstruer.' },
    ],
    anim: 'spectro', etapes: ['Échantillon amené dans le compartiment', 'Compartiment fermé', 'Le faisceau traverse l\'échantillon', 'Signal traité et affiché'],
  },
];
