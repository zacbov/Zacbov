// AFFAIRE II — Violette Nozière, Paris, août 1933.
//
// Les faits matériels sont établis et ne sont pas contestés : dans la nuit du 21 au 23 août 1933,
// Violette Nozière, 18 ans, fait boire à ses parents un somnifère, le Soménal, dissous dans un verre,
// en leur disant qu'il s'agit d'un remède prescrit par leur médecin. Son père, Baptiste, meurt ;
// sa mère, Germaine, survit. Elle ouvre ensuite le gaz pour faire croire à un accident.
// Une première tentative avait eu lieu en mars 1933.
//
// Ce que le jeu NE tranche PAS : au procès, Violette a accusé son père d'inceste. La justice ne l'a
// jamais établi. Condamnée à mort en 1934, graciée, libérée en 1945, elle a été réhabilitée par la
// cour d'appel de Rouen en 1963 — décision exceptionnelle, encore discutée. Le réquisitoire du jeu
// porte donc sur les faits matériels seuls, et l'épilogue rend la suite au joueur.
//
/* RÉGLAGES DE L'AFFAIRE : voir girard.js */

export const noziere = {
  id: 'noziere',
  titre: 'Le verre d’eau du soir',
  sous_titre: 'Affaire Violette Nozière',
  date: 'Paris, 23 août 1933',
  duree: 35,
  salle: ['cuisine', 'sejour', 'chambre', 'fille'],

  ouverture: `Deux étages de la rue de Madagascar sentent encore le gaz. Baptiste Nozière est mort cette nuit,
sa femme Germaine respire à peine. Leur fille a prévenu les voisins, puis a disparu.
On parle d'un accident. Le commissaire veut savoir avant les journaux.`,

  /* LE RÔLE : première page du dossier. qui et pourquoi se lisent à l'écran ; archiviste s'affiche sur le téléphone du second joueur. */
  role: { autorite: 'Police judiciaire', fonction: 'Inspecteur à la Police judiciaire',
    qui: 'Vous êtes inspecteur à la Police judiciaire.',
    pourquoi: 'Un homme est mort, sa femme respire à peine, et tout le quartier parle du gaz. Le commissaire vous envoie sur place avant les journaux.',
    archiviste: 'Vous tenez les archives du quai des Orfèvres.' },

  prologue: [
    { page: 'releve', titre: 'Le gaz', texte: 'Un logement sent le gaz à deux heures du matin. Le père est mort, la mère respire à peine.', duree: 8 },
    { page: 'rapport', titre: 'Déjà en mars', texte: 'Cinq mois plus tôt, les mêmes parents dormaient pendant qu’un rideau brûlait dans le couloir.', duree: 8, solo: true },
    { page: 'ordonnance', titre: 'Le remède', texte: 'Une ordonnance au nom d’un médecin prescrit un somnifère pour les deux parents à la fois.', duree: 8, solo: true },
    { page: 'pv', titre: 'Le médecin', texte: 'Le docteur Déron n’a rien prescrit de tel, et ne signe pas ainsi.', duree: 7, solo: true },
    { page: 'registre', titre: 'Les achats', texte: 'Trois officines du quartier ont vendu le même produit en quatre jours, à la même personne.', duree: 7, solo: true },
    { page: 'notice', titre: 'La dose', texte: 'Un demi-tube endort. Au-delà de deux, le sommeil ne se distingue plus du coma.', duree: 7, solo: true },
    { page: 'lieu', titre: 'Votre mission', texte: 'La fille a prévenu les voisins, puis a disparu. On parle d’un accident : dites ce qui s’est passé dans ce logement, et pourquoi le gaz n’y est pour rien.', duree: 9 },
  ],

  pieces: [
    { id: 'verres', nom: 'Les deux verres sur la table', piece: 'sejour', examen: 'verres', donne: ['depot'],
      amorce: 'Deux verres, et un fond blanc au cul de chacun.' },
    { id: 'cuisiniere', nom: 'La cuisinière à gaz', piece: 'cuisine', examen: 'robinet', donne: ['gaz'],
      amorce: 'Un robinet ouvert, et une allumette intacte dans la boîte.' },
    { id: 'coiffeuse', nom: 'La coiffeuse de la jeune fille', piece: 'fille', examen: 'coiffeuse', donne: ['tubes'],
      amorce: 'Le seul meuble fermé à clé du logement.' },
    { id: 'poele', nom: 'Le poêle de la chambre', piece: 'chambre', examen: 'cendres', donne: ['brule'],
      amorce: 'On a brûlé du papier, au mois d’août.' },
    { id: 'buffet', nom: 'Le buffet de la salle à manger', piece: 'sejour', examen: 'livret', donne: ['livret'],
      amorce: 'Le livret de caisse d’épargne du ménage est dessus, pas dedans.' },
  ],

  documents: [
    { id: 'd_ordonnance', nom: 'Ordonnance saisie chez le pharmacien', donne: ['ordonnance'], type: 'ordonnance' },
    { id: 'd_deron', nom: 'Déposition du docteur Déron', donne: ['deron'], type: 'pv' },
    { id: 'd_registre', nom: 'Registre des toxiques — trois officines', donne: ['registre'], type: 'registre' },
    { id: 'd_notice', nom: 'Notice du Soménal', donne: ['notice'], type: 'notice' },
    { id: 'd_compteur', nom: 'Relevé du compteur à gaz', donne: ['compteur'], type: 'releve' },
    { id: 'd_mars', nom: 'Rapport des pompiers — mars 1933', donne: ['mars'], type: 'rapport' },
  ],

  constats: [
    { id: 'depot', titre: 'Un dépôt blanc au fond des deux verres',
      texte: 'Une poudre blanche, mal dissoute, au fond des deux verres. Un troisième verre, propre, est resté dans l’égouttoir.',
      ou: 'La table de la salle à manger n’a pas été desservie.' },
    { id: 'gaz', titre: 'Le gaz ouvert, mais aucune flamme tentée',
      texte: 'Le robinet de la cuisinière est grand ouvert. Aucune allumette n’a été frottée, et la boîte est pleine.',
      ou: 'Allez voir la cuisinière.' },
    { id: 'tubes', titre: 'Trois tubes vides dans la coiffeuse',
      texte: 'Trois tubes de verre étiquetés « Soménal », vides, et un quatrième entamé. Sous eux, une feuille d’ordonnance vierge.',
      ou: 'La coiffeuse de la jeune fille est fermée à clé.' },
    { id: 'brule', titre: 'Du papier brûlé en plein mois d’août',
      texte: 'Dans le poêle éteint, des cendres de papier encore reconnaissables : un en-tête imprimé, et la moitié d’un mot, « …nal ».',
      ou: 'Le poêle de la chambre n’a pas servi à se chauffer.' },
    { id: 'livret', titre: 'Le livret de caisse d’épargne, à découvert',
      texte: 'Sorti du buffet, posé dessus. Les derniers retraits sont récents, rapprochés, et ne sont pas de la main du père.',
      ou: 'Le buffet de la salle à manger.' },

    { id: 'ordonnance', titre: 'Une ordonnance au nom du docteur Déron',
      texte: 'Trois tubes de Soménal, prescrits « pour les deux parents », signée Déron. L’encre et la main ne sont pas celles de l’en-tête.',
      ou: 'Aux archives : les pièces saisies chez le pharmacien.' },
    { id: 'deron', titre: 'Le docteur Déron n’a rien prescrit',
      texte: '« Je n’ai jamais vu ces gens pour cela. Je ne prescris pas de Soménal à deux personnes sur la même ordonnance. Cette signature n’est pas la mienne. »',
      ou: 'Aux archives : la déposition du médecin.' },
    { id: 'registre', titre: 'Trois officines, trois achats',
      texte: 'Le même nom se présente dans trois pharmacies différentes du quartier, en quatre jours : trois tubes en tout. Et une vente isolée, en mars.',
      ou: 'Aux archives : les registres des toxiques.' },
    { id: 'notice', titre: 'La notice du Soménal',
      texte: 'Somnifère. Un demi-tube endort. Au-delà de deux tubes pour une personne, le sommeil ne se distingue plus du coma. L’odeur est nulle, le goût amer se masque dans une boisson sucrée.',
      ou: 'Aux archives : le formulaire pharmaceutique.' },
    { id: 'compteur', titre: 'Le relevé du compteur à gaz',
      texte: 'La quantité passée au compteur ne suffisait pas à asphyxier deux personnes dans ce logement. Le gaz a coulé moins d’une heure.',
      ou: 'Aux archives : le relevé demandé à la compagnie.' },
    { id: 'mars', titre: 'Un début d’incendie, en mars',
      texte: 'Mars 1933, même logement : les deux parents trouvés endormis, un début de feu, conclusion « intoxication par la fumée ». La fille, elle, était éveillée et a donné l’alerte.',
      ou: 'Aux archives : les rapports de mars.' },
  ],

  deductions: [
    { id: 'pas_accident', titre: 'Le gaz a été ouvert après coup',
      exige: ['gaz', 'compteur'],
      texte: 'Le robinet est ouvert, mais il n’a coulé qu’une heure et personne n’a cherché à allumer. Ce gaz n’a tué personne : il a été ouvert pour qu’on croie à un accident, après que les verres eurent agi.',
      indice: 'Comparez ce que vous avez vu de la cuisinière à ce que dit la compagnie du gaz.' },

    { id: 'faux_remede', titre: 'Le remède n’en était pas un',
      exige: ['ordonnance', 'deron', 'tubes'],
      texte: 'L’ordonnance porte le nom d’un médecin qui n’a rien prescrit et ne signe pas ainsi, et les tubes vides sont dans la chambre de la fille, avec le papier à en-tête qui a servi à l’imiter.',
      indice: 'Qui a écrit l’ordonnance, et où ont fini les tubes ?' },

    { id: 'dose', titre: 'La dose était mortelle, et calculée',
      exige: ['depot', 'notice', 'registre'],
      texte: 'Trois tubes achetés dans trois officines en quatre jours, versés dans deux verres : plusieurs fois la dose qui endort. La poudre est amère, et c’est pourquoi on la noie dans un verre sucré.',
      indice: 'Comptez ce qui a été acheté, et lisez ce que la notice appelle une dose.' },

    { id: 'repetition', titre: 'Ce n’était pas la première fois',
      exige: ['mars', 'brule', 'livret'],
      texte: 'En mars déjà, les deux parents dormaient pendant qu’un feu prenait, et elle seule était éveillée. Les retraits du livret sont réguliers depuis, et ce qui a brûlé dans le poêle en août portait un en-tête.',
      indice: 'Un accident est un accident. Deux, dans le même logement, forment une habitude.' },

    { id: 'mise_en_scene', titre: 'Une mise en scène, et non un malheur',
      exige: ['pas_accident', 'faux_remede', 'dose', 'repetition'],
      apres: ['pas_accident', 'faux_remede', 'dose', 'repetition'],
      estSynthese: true,
      texte: 'Une fausse ordonnance, une dose achetée en trois fois, deux verres servis, puis un robinet ouvert sur une pièce où personne n’a craqué d’allumette. Chaque pièce a été disposée pour qu’on lise un accident.',
      ordre: 'Établissez d’abord les quatre points ; la synthèse vient après.',
      indice: 'Vos quatre déductions racontent une seule soirée.' },
  ],

  pieges: [
    { exige: ['gaz', 'depot'],
      texte: 'Un robinet ouvert et des verres sales font un fait divers, pas une preuve. Dites d’abord ce qu’il y avait dans les verres, et pourquoi le gaz n’a tué personne.' },
    { exige: ['tubes', 'livret'],
      texte: 'Des tubes dans une chambre et de l’argent retiré : vous tenez une jeune fille qui dépense et qui dort mal. Il y a loin de là à un empoisonnement.' },
    { exige: ['ordonnance', 'registre'],
      texte: 'Une ordonnance et des achats : vous montrez qu’on s’est procuré le produit, pas qu’on l’a versé, ni combien.' },
    { exige: ['mars', 'gaz'],
      texte: 'Deux accidents ne prouvent rien tant que le premier reste un accident. Montrez ce qui, en août, ne peut pas en être un.' },
  ],

  requisitoire: [
    { id: 'q_mort', question: 'De quoi Baptiste Nozière est-il mort ?',
      refus: 'Le médecin légiste vous contredira.',
      options: [
        { id: 'gaz', texte: 'Asphyxié par le gaz', refus: 'Le compteur dit que le gaz a coulé moins d’une heure : beaucoup trop peu.' },
        { id: 'somenal', texte: 'D’une dose massive de Soménal bue dans un verre', juste: true, exige: 'dose',
          suite: 'Les deux verres partent au laboratoire de toxicologie.' },
        { id: 'coeur', texte: 'D’une défaillance du cœur', refus: 'Alors sa femme ne serait pas dans le même état que lui.' },
      ] },

    { id: 'q_gaz', question: 'Que vient faire le gaz dans cette affaire ?',
      refus: 'Reprenez le relevé.',
      options: [
        { id: 'fuite', texte: 'Une fuite, et tout le reste est une coïncidence', refus: 'Une fuite ne s’ouvre pas en grand au robinet.' },
        { id: 'decor', texte: 'Il a été ouvert ensuite, pour faire croire à un accident', juste: true, exige: 'pas_accident',
          suite: 'Le juge fait relever les empreintes sur le robinet.' },
        { id: 'suicide', texte: 'Les parents ont voulu mourir ensemble', refus: 'On ne se suicide pas au gaz sans fermer les fenêtres, et personne n’a écrit une ligne.' },
      ] },

    { id: 'q_remede', question: 'Qu’ont cru boire les parents ?',
      refus: 'Il faut expliquer pourquoi ils ont bu sans méfiance.',
      options: [
        { id: 'remede', texte: 'Un remède prescrit par leur médecin', juste: true, exige: 'faux_remede',
          suite: 'On saisit le papier à en-tête et les tubes vides.' },
        { id: 'alcool', texte: 'Un alcool fort', refus: 'Le dépôt est une poudre, et il y en a dans les deux verres.' },
        { id: 'rien', texte: 'De l’eau : on les a forcés', refus: 'Rien n’indique une lutte, et ils ont bu chacun leur verre.' },
      ] },

    { id: 'q_premiere', question: 'Est-ce la première fois ?',
      refus: 'Le dossier de mars est au greffe.',
      options: [
        { id: 'oui', texte: 'Oui, un geste de désespoir isolé', refus: 'En mars, les mêmes personnes ont déjà dormi pendant qu’un feu prenait.' },
        { id: 'non', texte: 'Non : mars 1933 était un premier essai', juste: true, exige: 'repetition',
          suite: 'Le juge joint les deux dossiers.' },
        { id: 'ignore', texte: 'On ne peut pas le savoir', refus: 'Si, en comparant les deux rapports. C’est votre métier.' },
      ] },
  ],

  epilogue: `Violette Nozière est arrêtée quelques jours plus tard. Elle reconnaît avoir donné le somnifère.
Au procès, en octobre 1934, elle accuse son père de l'avoir violée pendant des années, et dit avoir voulu s'en délivrer.
La justice n'a jamais établi ces faits, ni prouvé qu'ils étaient faux. Elle est condamnée à mort ; la peine est commuée,
puis réduite, et elle sort de prison en 1945. En 1963, la cour d'appel de Rouen la réhabilite — une décision
presque sans exemple, qui se discute encore.
Vous avez prouvé ce qui s'est passé cette nuit-là. Pourquoi, le dossier ne le dit pas.`,

  echec: `Le gaz l'emporte : la mort de Baptiste Nozière est classée comme un accident domestique.
Dans la réalité, c'est l'obstination du commissaire Guillaume et le relevé du compteur qui ont empêché ce classement.`,
}

export default noziere
