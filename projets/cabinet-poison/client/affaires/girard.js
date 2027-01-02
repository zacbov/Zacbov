// AFFAIRE I — Henri Girard, Paris, août 1918.
//
// Inspiré de faits réels : Girard assurait la vie de ses relations, puis les empoisonnait. L'épilogue sépare
// ce qui est établi de ce qui est inventé pour le jeu. Sources dans SOURCES.md.
//
/* RÉGLAGES DE L'AFFAIRE
   duree   : durée visée d'une partie, en minutes (sert à noter le joueur)
   salle   : pièces du décor, dans l'ordre où le joueur les découvre */

export const girard = {
  id: 'girard',
  titre: 'Le bouillon de onze heures',
  sous_titre: 'Affaire Henri Girard',
  date: 'Paris, 2 septembre 1918',
  duree: 35,
  salle: ['salon', 'arriere'],

  ouverture: `Mme Delmas a survécu. Son médecin, qui ne croit pas à cette fièvre, a prévenu la Sûreté.
Vous avez deux heures dans l'appartement d'Henri Girard, voyageur de commerce, avant qu'il ne rentre.
Aux archives, votre collègue a sorti tout ce que la préfecture garde sur lui.`,

  /* ---------- LE PROLOGUE : une page, une phrase ----------
     page : une pièce dessinée (planches.js) ; solo : page qui appartient aux archives, montrée seulement en solo
     duree : secondes avant de passer à la suivante (10 au plus) */
  /* LE RÔLE : première page du dossier. qui et pourquoi se lisent à l'écran ; archiviste s'affiche sur le téléphone du second joueur. */
  role: { autorite: 'Préfecture de police', fonction: 'Inspecteur de la Sûreté',
    qui: 'Vous êtes inspecteur à la Sûreté de Paris.',
    pourquoi: 'Un médecin soupçonne que sa patiente a été empoisonnée à table. On vous confie l’affaire, et deux heures chez l’homme qui l’a invitée.',
    archiviste: 'Vous tenez les archives de la préfecture.' },

  prologue: [
    { page: 'lettre', titre: 'Une plainte', texte: 'Un médecin refuse de croire à la fièvre de sa patiente. Elle avait déjeuné du plat d’un ami.', duree: 8 },
    { page: 'signalement', titre: 'L’ami', texte: 'Henri Girard, voyageur de commerce, se passionne pour la chimie et les microbes.', duree: 8 },
    { page: 'rapport', titre: 'Un précédent', texte: 'En 1912, un autre de ses amis est mort en onze jours, d’une typhoïde que personne d’autre n’a eue.', duree: 8, solo: true },
    { page: 'police', titre: 'L’argent', texte: 'Les deux malades étaient assurés sur la vie, au profit du même inconnu.', duree: 8, solo: true },
    { page: 'fiche', titre: 'L’inconnu', texte: 'Ce Louis Delpierre, la préfecture le cherche. Elle ne trouve presque rien.', duree: 7, solo: true },
    { page: 'pv', titre: 'Un témoin', texte: 'La concierge a vu Girard monter une marmite, deux fois, à six ans d’écart.', duree: 7, solo: true },
    { page: 'traite', titre: 'Les microbes', texte: 'Un livre de médecine explique d’où vient la typhoïde, comment on l’élève, et comment on la reconnaît.', duree: 7, solo: true },
    { page: 'planche', titre: 'Les champignons', texte: 'Un autre décrit un champignon qui ne se déclare que bien après le repas.', duree: 7, solo: true },
    { page: 'lieu', titre: 'Votre mission', texte: 'Vous avez deux heures, chez lui. Trouvez à qui profitent ces morts, ce qui les a causées, et quelle main servait.', duree: 9 },
  ],

  /* ---------- CE QUE LE JOUEUR PEUT CONSTATER ---------- */
  constats: [
    { id: 'signatures', titre: 'Un cahier d’écolier plein de signatures',
      texte: 'Trente fois le même nom, « Louis Delpierre », tracé de plus en plus assuré. Les premières lignes tremblent, les dernières non.',
      ou: 'Le secrétaire du salon n’est pas rangé comme le reste. Ouvrez-le.' },
    { id: 'etuve', titre: 'Une étuve réglée à 37 °C',
      texte: 'Une caisse doublée de feutre, une lampe à pétrole dessous, un thermomètre calé à 37,5. Dedans, six tubes de gélose inclinée, striés d’un trait laiteux.',
      ou: 'La bibliothèque de l’arrière-pièce ne tient pas au mur. Il y a quelque chose derrière.' },
    { id: 'panier', titre: 'Un panier de champignons mêlés',
      texte: 'Quatre espèces, deux bonnes et deux mauvaises. La plus nombreuse a le chapeau olive, les lames blanches, un anneau sur le pied et, à la base, une poche en forme de sac.',
      ou: 'Regardez sous la table de l’arrière-pièce.' },
    { id: 'bol', titre: 'Un bol et une marmite rincés à l’eau claire',
      texte: 'Tout est propre, trop propre pour cette cuisine. Au fond de la marmite, un cerne gras et quelques fibres brunes qui ne sont pas du bœuf.',
      ou: 'La cuisine : on y a lavé la vaisselle d’un seul repas.' },
    { id: 'agenda', titre: 'L’agenda de poche de Girard',
      texte: '« 4 mars 1912 — P. signe. » « 13 nov. 1912 — bouillon. » « 30 août 1918 — déjeuner, Mme D. » Les dates utiles sont là, écrites de sa main.',
      ou: 'Sa redingote est au portemanteau du salon. Fouillez les poches.' },
    { id: 'cultures', titre: 'Trois cultures, et de quoi les reconnaître',
      texte: 'Trois boîtes de Petri sur la table : une culture de bouche, une d’eau de ville, et une venue du bouillon de l’étuve. Au tournesol, les deux premières font virer le lactose au rouge ; la troisième reste bleue. Le sérum d’un typhique l’agglutine en flocons.',
      ou: 'Sur la table de l’arrière-pièce : trois boîtes rondes et un portoir de flacons.' },

    { id: 'factures', titre: 'Des factures de matériel à trois noms différents',
      texte: 'Une étuve, un microscope, de la gélose, achetés chez trois fournisseurs sous les noms de Delpierre, Vernet et Girard. Dans le buvard, trois cartes de visite de médecins à ces mêmes noms, toutes à son adresse : c’est lui qui examinait ses propres assurés.',
      ou: 'Une malle est poussée sous le lit.' },

    { id: 'polices', titre: 'Deux polices d’assurance',
      texte: 'Louis Pernotte, assuré 300 000 francs en mars 1912, mort en décembre 1912. Mme Delmas, assurée 200 000 francs en juin 1918.',
      ou: 'Aux archives : le dossier des compagnies d’assurance.' },
    { id: 'pretenom', titre: 'La fiche du bénéficiaire',
      texte: 'Louis Delpierre, bénéficiaire des deux polices, est domicilié à l’adresse de Girard. Aucun employeur, aucun registre militaire, aucune trace avant mars 1912.',
      ou: 'Aux archives : demandez la fiche d’état civil du bénéficiaire.' },
    { id: 'rapport', titre: 'Le rapport médical de 1912',
      texte: 'Louis Pernotte, typhoïde foudroyante, mort en onze jours. En note : aucun autre cas dans l’immeuble ni dans la rue, et l’eau de la ville était saine ce mois-là.',
      ou: 'Aux archives : le dossier de décès de Louis Pernotte.' },
    { id: 'traite', titre: 'Un traité de bactériologie',
      texte: 'Le bacille d’Eberth, qui donne la typhoïde, se cultive sur gélose à 37 °C. Il faut sept à quatorze jours entre la contamination et la fièvre.',
      ou: 'Aux archives : la bibliothèque médicale, rayon des maladies infectieuses.' },
    { id: 'planche', titre: 'Une planche de mycologie',
      texte: 'L’amanite phalloïde : lamelles blanches, anneau, volve en sac au pied. Les premiers signes ne viennent qu’après dix à douze heures, quand le repas est oublié.',
      ou: 'Aux archives : l’atlas des champignons vénéneux.' },
    { id: 'concierge', titre: 'La déposition de la concierge',
      texte: 'Mme Vasseur : « Le 30, M. Girard est monté chez Mme Delmas avec une marmite enveloppée d’un linge. Il est reparti sans. En 1912, il montait déjà le bouillon de M. Pernotte. »',
      ou: 'Aux archives : les procès-verbaux d’audition du quartier.' },
  ],

  /* ---------- LA SCÈNE : ce que l'enquêteur manipule ----------
     examen : le petit jeu de manipulation (voir examen.js)
     piece  : salon ou arrière-pièce ; ouvre : porte ouverte par un constat déjà relevé */
  pieces: [
    { id: 'secretaire', nom: 'Le secrétaire', piece: 'salon', examen: 'tiroir', donne: ['signatures'],
      amorce: 'Un abattant refermé de travers, et la clé encore dans la serrure.' },
    { id: 'redingote', nom: 'La redingote au portemanteau', piece: 'salon', examen: 'poches', donne: ['agenda'],
      amorce: 'Il est parti sans son pardessus d’été.' },
    { id: 'cuisine', nom: 'La marmite et le bol', piece: 'salon', examen: 'marmite', donne: ['bol'],
      amorce: 'La vaisselle d’un seul repas, lavée avec soin.' },
    { id: 'bibliotheque', nom: 'La bibliothèque qui ne tient pas au mur', piece: 'salon', examen: 'porte_derobee', donne: [],
      ouvre: 'arriere', amorce: 'Le tapis est usé en demi-cercle devant elle.' },
    { id: 'etuve_obj', nom: 'L’étuve', piece: 'arriere', examen: 'etuve', donne: ['etuve'],
      amorce: 'Une caisse tiède, dans une pièce sans feu.' },
    { id: 'panier_obj', nom: 'Le panier sous la table', piece: 'arriere', examen: 'champignons', donne: ['panier'],
      amorce: 'Une belle cueillette, cachée comme une honte.' },
    { id: 'petri_obj', nom: 'Les boîtes de Petri', piece: 'arriere', examen: 'reactifs', donne: ['cultures'],
      amorce: 'Trois disques de verre, et des flacons rangés comme chez un pharmacien.' },
    { id: 'malle', nom: 'La malle sous le lit', piece: 'arriere', examen: 'liasse', donne: ['factures'],
      amorce: 'Elle est lourde, et ce n’est pas du linge.' },
  ],

  /* ---------- LES ARCHIVES : ce que le second joueur tient ---------- */
  documents: [
    { id: 'd_polices', nom: 'Dossier des compagnies d’assurance', donne: ['polices'], type: 'police' },
    { id: 'd_etatcivil', nom: 'Fiche d’état civil — L. Delpierre', donne: ['pretenom'], type: 'fiche' },
    { id: 'd_deces', nom: 'Dossier de décès — L. Pernotte, 1912', donne: ['rapport'], type: 'rapport' },
    { id: 'd_bacterio', nom: 'Traité de bactériologie', donne: ['traite'], type: 'traite' },
    { id: 'd_myco', nom: 'Atlas des champignons vénéneux', donne: ['planche'], type: 'planche' },
    { id: 'd_audition', nom: 'Procès-verbaux d’audition du quartier', donne: ['concierge'], type: 'pv' },
  ],

  /* ---------- CE QUE LE JOUEUR DOIT ÉTABLIR ---------- */
  deductions: [
    { id: 'prete_nom', titre: 'Le bénéficiaire n’existe pas',
      exige: ['signatures', 'polices', 'pretenom'],
      texte: 'Louis Delpierre n’a ni passé, ni travail, ni autre adresse que celle de Girard, et Girard s’est exercé trente fois à signer son nom. Le bénéficiaire des deux polices, c’est Girard lui-même.',
      indice: 'Un nom qui revient sur une police et sur un cahier d’écolier mérite qu’on les rapproche.' },

    { id: 'typhoide_cultivee', titre: 'La fièvre de Pernotte a été cultivée',
      exige: ['etuve', 'traite', 'rapport'],
      texte: 'Une typhoïde sans épidémie autour d’elle, et dans l’arrière-pièce une étuve tenue à la température exacte où se cultive le bacille d’Eberth. Pernotte n’a pas pris cette fièvre dans la rue : on la lui a donnée.',
      indice: 'Une maladie qui ne frappe qu’une seule personne dans tout un immeuble n’est pas venue de l’eau.' },

    { id: 'phalloide', titre: 'Le plat du 30 août était empoisonné',
      exige: ['panier', 'planche', 'bol'],
      texte: 'Les champignons du panier portent l’anneau et la volve en sac de l’amanite phalloïde. Les fibres brunes au fond de la marmite viennent de là. Le poison met dix heures à se déclarer : voilà pourquoi Mme Delmas a quitté la table en se portant bien.',
      indice: 'Comparez ce qu’il y a dans le panier avec ce que la planche décrit, puis demandez-vous où ces champignons sont passés.' },

    { id: 'germe_nomme', titre: 'Le germe de l’étuve porte un nom',
      exige: ['cultures', 'traite'],
      texte: 'Le traité donne les deux signes : le bacille d’Eberth ne fait pas tourner le lactose, et le sérum d’un malade l’agglutine. La culture tirée du bouillon fait exactement cela. Ce n’est pas un germe quelconque : c’est celui de la fièvre typhoïde.',
      indice: 'Le traité de bactériologie dit comment reconnaître le bacille. Les flacons de la table permettent de faire l’épreuve.' },

    { id: 'main', titre: 'La main qui portait les plats',
      exige: ['agenda', 'concierge', 'factures'],
      texte: 'Girard a noté lui-même les deux repas dans son agenda, la concierge l’a vu monter la marmite les deux fois, et le matériel a été acheté sous trois noms dont deux sont faux. Ce n’est ni un hasard ni une manie de collectionneur.',
      indice: 'Trois pièces disent la même chose : où il était, ce qu’il portait, ce qu’il avait acheté avant.' },

    { id: 'methode', titre: 'La méthode, et non deux accidents',
      exige: ['prete_nom', 'typhoide_cultivee', 'germe_nomme', 'phalloide', 'main'],
      apres: ['prete_nom', 'typhoide_cultivee', 'germe_nomme', 'phalloide', 'main'],
      estSynthese: true,
      texte: 'Assurer la vie d’une relation au profit d’un homme qui n’existe pas, cultiver soi-même le poison, puis lui porter le plat : la même méthode en 1912 et en 1918. Seul le germe change, et la survie de Mme Delmas distingue les deux.',
      ordre: 'Établissez d’abord les cinq points séparément ; la synthèse vient après.',
      indice: 'Vos quatre déductions se présentent ensemble, comme un seul raisonnement.' },
  ],

  /* ---------- RAISONNEMENTS SÉDUISANTS ET FAUX ---------- */
  pieges: [
    { exige: ['panier', 'polices'],
      texte: 'Posséder des champignons et une police d’assurance n’est pas un crime : la moitié de Paris ramasse des champignons. Il faut montrer que ceux-ci sont mortels, et qu’ils sont passés dans un plat.' },
    { exige: ['etuve', 'panier'],
      texte: 'Deux poisons sous le même toit ne disent ni qui les a employés, ni contre qui. Un pharmacien aurait les deux chez lui.' },
    { exige: ['polices', 'concierge'],
      texte: 'Porter un bouillon à une malade est ce que fait un ami. Tant que vous ne savez pas ce qu’il y avait dedans, cette visite le sert plutôt qu’elle ne l’accuse.' },
    { exige: ['signatures', 'factures'],
      texte: 'Il écrit trois noms de sa main, soit. Montrez d’abord que l’un de ces noms encaisse l’argent, sinon ce ne sont que des fournisseurs mal tenus.' },
    { exige: ['cultures', 'concierge'],
      texte: 'Savoir qu’il élève un germe et savoir qu’il montait des marmites ne fait pas encore une mort : il reste à montrer que ce germe est celui qui a tué, et qu’il a eu sept à quatorze jours pour agir.' },

    { exige: ['rapport', 'polices'],
      texte: 'Un assuré qui meurt enrichit son bénéficiaire, et cela arrive tous les jours sans crime. Ce qu’il faut expliquer, c’est d’où venait la fièvre.' },
  ],

  /* ---------- LE RÉQUISITOIRE ---------- */
  requisitoire: [
    { id: 'q_argent', question: 'Au profit de qui les deux polices ont-elles été souscrites ?',
      refus: 'Le juge vous renverra au dossier : qui touche l’argent ?',
      options: [
        { id: 'veuve', texte: 'La veuve Pernotte, héritière naturelle', refus: 'Les polices ne la nomment pas. Relisez-les.' },
        { id: 'delpierre', texte: 'Louis Delpierre, nommé sur les deux polices', refus: 'C’est ce qui est écrit, et c’est précisément ce qu’il fallait percer : Delpierre n’existe pas.' },
        { id: 'girard', texte: 'Henri Girard, sous le nom de Louis Delpierre', juste: true, exige: 'prete_nom',
          suite: 'Le juge fait verser au dossier le cahier de signatures.' },
      ] },

    { id: 'q_pernotte', question: 'De quoi Louis Pernotte est-il mort en décembre 1912 ?',
      refus: 'Le dossier ne porte pas cela.',
      options: [
        { id: 'eau', texte: 'D’une typhoïde prise dans l’eau de la ville', refus: 'L’eau était saine ce mois-là, et personne d’autre n’est tombé malade.' },
        { id: 'champ', texte: 'D’un empoisonnement aux champignons', refus: 'Les champignons tuent le foie en deux jours, pas en onze, et le rapport décrit une fièvre.' },
        { id: 'culture', texte: 'D’une typhoïde qu’on lui a inoculée', juste: true, exige: 'typhoide_cultivee',
          suite: 'On fait saisir l’étuve et les six tubes.' },
      ] },

    { id: 'q_germe', question: 'Qu’est-ce qui prouve que le germe de l’étuve était celui de la typhoïde ?',
      refus: 'Une étuve tiède ne nomme pas ce qu’elle contient.',
      options: [
        { id: 'temperature', texte: 'Elle était réglée à 37 degrés', refus: 'C’est la température de bien des germes, et de bien des couveuses.' },
        { id: 'epreuve', texte: 'La culture ne fait pas tourner le lactose et s’agglutine au sérum d’un typhique', juste: true, exige: 'germe_nomme',
          suite: 'Les trois boîtes sont scellées et portées au laboratoire municipal.' },
        { id: 'livre', texte: 'Il possédait un traité de bactériologie', refus: 'Les médecins aussi, et les étudiants. Posséder un livre n’est pas un crime.' },
      ] },

    { id: 'q_monin', question: 'Qu’y avait-il dans le plat porté à Mme Delmas le 30 août ?',
      refus: 'Le juge attend un poison, et la raison du retard.',
      options: [
        { id: 'rien', texte: 'Rien : elle a eu une indigestion', refus: 'Son médecin a vu autre chose, et c’est lui qui vous a fait venir.' },
        { id: 'arsenic', texte: 'De l’arsenic', refus: 'L’arsenic agit en une heure ou deux. Elle a quitté la table en se portant bien.' },
        { id: 'amanite', texte: 'De l’amanite phalloïde, qui ne se déclare qu’après dix heures', juste: true, exige: 'phalloide',
          suite: 'Le panier part au laboratoire municipal.' },
      ] },

    { id: 'q_main', question: 'Qu’est-ce qui place Girard devant les deux malades ?',
      refus: 'Il faut une pièce, pas une impression.',
      options: [
        { id: 'voisinage', texte: 'Il habitait le quartier', refus: 'Cela vaut pour huit cents personnes.' },
        { id: 'temoin', texte: 'Son agenda, la concierge et les achats faits sous de faux noms', juste: true, exige: 'main',
          suite: 'Mme Vasseur est convoquée pour confrontation.' },
        { id: 'aveu', texte: 'Il a avoué devant vous', refus: 'Il n’est pas encore rentré, et un aveu arraché ne tiendrait pas.' },
      ] },
  ],

  /* ---------- CE QUI S'EST VRAIMENT PASSÉ ---------- */
  epilogue: `Henri Girard est arrêté. La perquisition met au jour l'étuve, les cultures et les ouvrages de mycologie.
LES FAITS. Louis Pernotte, assuré par Girard, meurt le 1er décembre 1912 d'une typhoïde. Un M. Delmas, malade après des dîners chez Girard, en réchappe, comme MM. Godel et Duroux. La veuve Monin, elle, meurt dans la nuit du 30 avril 1918 après un quinquina ; une autopsie conclura à un empoisonnement par champignon.
Ce sont les compagnies d'assurances qui portent plainte. Girard et sa compagne Jeanne Drouhin sont arrêtés en août 1918. Il meurt en prison avant son procès : de maladie selon les uns, d'une culture de germes avalée exprès selon les autres.
CE QUI EST INVENTÉ. Louis Delpierre, la concierge, le docteur Raymond, les montants, et Mme Delmas, qui prête au jeu une victime encore en vie.
Champignons scannés par cesar.lomas, luke_gibbs et james___uk (CC-BY 4.0) et Vincent Lagardère (CC-BY-NC 4.0). Planches d'Anna Maria Hussey, 1847. N'identifiez jamais un champignon à manger d'après un jeu : montrez-le à un pharmacien.`,

  echec: `Faute de dossier, le juge prononce un non-lieu. Girard quitte Paris sous un autre nom.
Dans la réalité, il a fallu qu'une victime survive et qu'un médecin refuse une explication commode pour que la série s'arrête.`,
}

export default girard
