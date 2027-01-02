// AFFAIRE III — Marie Lafarge, Le Glandier (Corrèze), 1840.
//
// Attesté : Marie Capelle épouse Charles Lafarge en août 1839 ; il se dit maître de forges prospère, il est ruiné.
// Elle demande de l'arsenic « pour les rats » en décembre puis en janvier. Un gâteau envoyé à Paris le rend malade ;
// rentré au Glandier, il meurt à la mi-janvier 1840. La pâte à rats ne contient que farine, eau et bicarbonate ;
// l'arsenic est dans le lait de poule et dans une boîte de malachite. Anna Brun a vu remuer une poudre blanche.
// Les experts ne trouvent rien dans le corps, puis Orfila en trouve une trace. Travaux forcés à perpétuité, le 19 septembre.
//
// Les trois achats et leurs quantités (31 g le 12 décembre et 4 g le 5 janvier chez Eyssartier à Uzerche, 64 g
// le 9 janvier chez Lafosse à Brive, par un commis) viennent du dossier. Orfila a bien écarté la terre du cercueil.
//
// Libertés du jeu : les pièces saisies sont encore au Glandier en septembre, et un appareil de Marsh y est monté ;
// en réalité les analyses se sont faites à Brive, puis à Tulle. Le second testament est retrouvé sous un buvard.
// Les dépositions et rapports sont recomposés d'après ce que l'on sait du dossier : ce ne sont pas des transcriptions.
//
// Ce que le jeu NE tranche PAS : la culpabilité. L'affaire se discute encore ; le réquisitoire demande au joueur
// ce que chaque pièce prouve, et ce qu'elle ne prouve pas.
//
/* RÉGLAGES DE L'AFFAIRE : voir girard.js */

export const lafarge = {
  id: 'lafarge',
  titre: 'La boîte de malachite',
  sous_titre: 'Affaire Marie Lafarge',
  date: 'Le Glandier, 15 septembre 1840',
  duree: 40,
  salle: ['chambre', 'salon', 'cuisine', 'labo'],

  ouverture: `Une ancienne chartreuse au fond de la Corrèze, pleine de rats. Charles Lafarge y est mort en janvier.
Sa veuve, vingt-quatre ans, est jugée à Tulle, et les chimistes se contredisent.
On a rouvert la maison pour vous. Le jury se prononce dans quatre jours.`,

  /* LE RÔLE : première page du dossier. qui et pourquoi se lisent à l'écran ; archiviste s'affiche sur le téléphone du second joueur. */
  role: { autorite: 'Cour d’assises de Tulle', fonction: 'Enquêteur de la cour',
    qui: 'Vous êtes l’enquêteur désigné par la cour d’assises de Tulle.',
    pourquoi: 'Une veuve de vingt-quatre ans est jugée pour avoir empoisonné son mari, et les chimistes se contredisent. On a rouvert la maison pour vous.',
    archiviste: 'Vous tenez les pièces du procès, au greffe de Tulle.' },

  prologue: [
    { page: 'notaire', titre: 'Un mariage arrangé', texte: 'Août 1839. Marie Capelle épouse un maître de forges que l’on dit riche. Il est criblé de dettes.', duree: 9 },
    { page: 'gateau', titre: 'Le gâteau', texte: 'Décembre. Charles est à Paris. Elle lui envoie son portrait et un gâteau. Il en mange, et tombe malade le jour même.', duree: 9, solo: true },
    { page: 'registre', titre: 'Pour les rats', texte: 'Trois fois, en décembre et en janvier, on est allé chercher de l’arsenic pour elle, à Uzerche puis à Brive. Près de cent grammes.', duree: 8, solo: true },
    { page: 'brun', titre: 'La poudre blanche', texte: 'Une amie de la famille a vu Marie remuer une poudre dans la boisson du malade.', duree: 8, solo: true },
    { page: 'experts', titre: 'La querelle', texte: 'Les uns ne trouvent pas d’arsenic dans le corps. M. Orfila, venu de Paris, en trouve. Tout le pays a son avis.', duree: 9, solo: true },
    { page: 'lieu', titre: 'Votre mission', texte: 'Refaites le chemin du poison : la cuisine, la chambre, la boîte, puis l’appareil de Marsh. Et ne faites dire à chaque preuve que ce qu’elle dit.', duree: 10 },
  ],

  pieces: [
    { id: 'pate', nom: 'L’assiette de mort-aux-rats', piece: 'cuisine', examen: 'pate', donne: ['pate'],
      amorce: 'Une pâte grise dans un coin, et des rats bien vivants.' },
    { id: 'chevet', nom: 'Le bol au chevet du malade', piece: 'chambre', examen: 'lait', donne: ['lait'],
      amorce: 'Un lait de poule que personne n’a fini.' },
    { id: 'boite', nom: 'La boîte de malachite', piece: 'salon', examen: 'malachite', donne: ['gomme'],
      amorce: 'Verte, veinée, grande comme la main. Elle ne la quittait pas.' },
    { id: 'ecritoire', nom: 'Le bureau de Charles Lafarge', piece: 'chambre', examen: 'testament', donne: ['testament'],
      amorce: 'Un sous-main de cuir qui ne pose pas bien à plat.' },
    { id: 'marsh', nom: 'L’appareil de Marsh', piece: 'labo', examen: 'marsh', donne: ['miroir'],
      amorce: 'Du zinc, de l’acide, une flamme : quatre ans d’âge, et la justice y est suspendue.' },
  ],

  documents: [
    { id: 'd_registre', nom: 'Livre du pharmacien d’Uzerche', donne: ['registre'], type: 'registre' },
    { id: 'd_brun', nom: 'Déposition d’Anna Brun', donne: ['brun'], type: 'brun' },
    { id: 'd_medecin', nom: 'Note du docteur Massénat', donne: ['medecin'], type: 'medecin' },
    { id: 'd_pontier', nom: 'Déclaration d’Emma Pontier', donne: ['pontier'], type: 'pontier' },
    { id: 'd_notaire', nom: 'Dossier du notaire', donne: ['notaire'], type: 'notaire' },
    { id: 'd_experts', nom: 'Rapport des chimistes de Tulle et de Limoges', donne: ['experts'], type: 'experts' },
    { id: 'd_orfila', nom: 'Conclusions de M. Orfila', donne: ['orfila'], type: 'orfila' },
  ],

  constats: [
    { id: 'pate', titre: 'Une pâte à rats sans poison',
      texte: 'Les rats n’y ont pas touché. Au vinaigre, elle mousse : c’est du bicarbonate. Sur la braise, elle sent le pain brûlé, jamais l’ail. Il n’y a pas d’arsenic là-dedans.',
      ou: 'Dans la cuisine, on a posé une assiette pour les rats.' },
    { id: 'lait', titre: 'Une poudre au fond du lait de poule',
      texte: 'Une poudre blanche, lourde, qui ne fond pas et retombe dès qu’on cesse de remuer. Le vinaigre ne la fait pas mousser : ce n’est ni la chaux du plafond, ni du sucre.',
      ou: 'Au chevet du lit, le bol n’a pas été vidé.' },
    { id: 'gomme', titre: 'Deux poudres dans la boîte de malachite',
      texte: 'De la gomme arabique, en éclats blonds. Et, mêlés à elle, des grains blancs et mats qui fument sur la braise avec une odeur d’ail.',
      ou: 'Sur le secrétaire du petit salon, il y a une boîte verte.' },
    { id: 'testament', titre: 'Un second testament, caché',
      texte: 'Charles lègue tout à sa mère, et l’écrit après le testament qui avantageait sa femme. Avec lui, des billets impayés, protestés l’un après l’autre.',
      ou: 'Le sous-main du bureau, dans la chambre, cache quelque chose.' },
    { id: 'miroir', titre: 'Quatre soucoupes à l’appareil de Marsh',
      texte: 'À blanc, rien : le zinc est pur. Avec le lait de poule, un miroir noir, épais. Avec l’extrait du corps, une ombre à peine visible. Avec la terre du cercueil, rien non plus : le cimetière n’y est pour rien. Le chlorure de soude dissout les taches : c’est bien de l’arsenic.',
      ou: 'Un appareil est monté dans l’ancienne salle des moines, au sud.' },

    { id: 'registre', titre: 'Trois achats d’arsenic, près de cent grammes',
      texte: '31 grammes le 12 décembre, 4 le 5 janvier chez le pharmacien d’Uzerche, 64 le 9 janvier chez celui de Brive. Toujours au nom de Mme Lafarge, « contre les rats ». Ce sont les gens de la maison qui sont allés le chercher.',
      ou: 'Aux archives : le livre du pharmacien.' },
    { id: 'brun', titre: 'Anna Brun a vu remuer une poudre',
      texte: 'Elle a vu Marie verser une poudre blanche dans le lait de poule, et l’entend répondre : « du sucre à la fleur d’oranger ». Des flocons flottaient.',
      ou: 'Aux archives : les dépositions.' },
    { id: 'medecin', titre: 'Le médecin a cru au plafond',
      texte: 'Le docteur Massénat goûte, sent une brûlure, et met les flocons blancs sur le compte de la chaux tombée du plafond. Il soigne un choléra.',
      ou: 'Aux archives : la note du médecin.' },
    { id: 'pontier', titre: 'La boîte remise par Emma Pontier',
      texte: 'Marie y prenait, disait-elle, de la gomme arabique. Sa cousine a gardé la boîte, puis l’a remise à la justice. Un médecin y a trouvé de l’arsenic.',
      ou: 'Aux archives : la déclaration de la cousine.' },
    { id: 'notaire', titre: 'Une dot, une ruine, un testament',
      texte: 'Quatre-vingt-dix mille francs de dot, des forges en faillite. Les époux s’étaient légué leurs biens l’un à l’autre ; Marie n’a rien su du changement avant la mort de Charles.',
      ou: 'Aux archives : le dossier du notaire.' },
    { id: 'experts', titre: 'Rien dans le corps, tout dans la boisson',
      texte: 'Les chimistes de Tulle et de Limoges ne trouvent pas d’arsenic dans le corps, deux fois. Dans le lait de poule, il y en a « de quoi empoisonner dix personnes ».',
      ou: 'Aux archives : le rapport des chimistes.' },
    { id: 'orfila', titre: 'Orfila trouve une trace',
      texte: 'Avec les mêmes restes, M. Orfila obtient une quantité infime d’arsenic. Il a vérifié ses réactifs et la terre du cimetière. Ses contradicteurs n’ont pas été entendus à temps.',
      ou: 'Aux archives : les conclusions venues de Paris.' },
  ],

  deductions: [
    { id: 'pretexte', titre: 'L’arsenic n’est pas allé aux rats',
      exige: ['pate', 'registre'],
      texte: 'Près de cent grammes achetés en quatre semaines pour faire de la mort-aux-rats, et la mort-aux-rats n’en contient pas un grain : rien que du bicarbonate. Même en admettant qu’on en ait gâché, qu’on en ait perdu, qu’on en ait semé ailleurs, le compte n’y est pas. L’arsenic est resté dans la maison.',
      indice: 'Pesez ce qu’on a acheté, et regardez ce qu’on a servi aux rats.' },

    { id: 'poudre', titre: 'Ni du sucre, ni de la chaux',
      exige: ['lait', 'brun', 'medecin'],
      texte: 'Le sucre fond, celle-ci ne fond pas. La chaux mousse au vinaigre, celle-ci ne mousse pas. Les deux explications données à Anna Brun et au médecin tombent ensemble.',
      indice: 'On a donné deux explications de cette poudre. Le bol les contredit toutes les deux.' },

    { id: 'boite', titre: 'La gomme cachait autre chose',
      exige: ['gomme', 'pontier'],
      texte: 'La gomme arabique est vraie, et c’est ce qui trompe : on voit un remède, on ne voit que lui. L’arsenic y est mêlé. Reste que la boîte a passé de main en main avant d’arriver au juge.',
      indice: 'Marie parlait de gomme arabique. Elle ne mentait qu’à moitié.' },

    { id: 'pesee', titre: 'La boisson accuse, le corps murmure',
      exige: ['miroir', 'experts', 'orfila'],
      texte: 'Votre appareil met tout le monde d’accord : beaucoup d’arsenic dans le bol, presque rien dans le corps. La terre du cercueil, elle, n’a rien donné : l’objection du cimetière tombe, et il reste une ombre que deux expertises sur trois n’avaient pas vue. On peut bâtir sur la boisson, pas sur le corps.',
      indice: 'Posez les quatre soucoupes à côté des deux rapports.' },

    { id: 'mobile', titre: 'Un héritage qui n’existait plus',
      exige: ['testament', 'notaire'],
      texte: 'Marie pouvait se croire héritière ; Charles avait déjà tout redonné à sa mère, sans le lui dire. Et il ne laissait que des dettes. L’intérêt est possible, il n’est pas éclatant.',
      indice: 'Qui croyait hériter, et de quoi ?' },

    { id: 'faisceau', titre: 'Un faisceau, pas un aveu',
      exige: ['pretexte', 'poudre', 'boite', 'pesee', 'mobile'],
      apres: ['pretexte', 'poudre', 'boite', 'pesee', 'mobile'],
      estSynthese: true,
      texte: 'L’arsenic détourné des rats, la poudre dans le bol, la boîte : tout converge vers une main. Mais personne ne l’a vue prendre le poison, d’autres sont allés le chercher, et le corps ne dit presque rien. C’est fort, et ce n’est pas une certitude.',
      ordre: 'Pesez d’abord les cinq points, un par un ; le faisceau vient après.',
      indice: 'Vos cinq déductions pointent dans le même sens. Demandez-vous avec quelle force.' },
  ],

  pieges: [
    { exige: ['registre', 'orfila'],
      texte: 'De l’arsenic acheté, de l’arsenic dans le corps : cela paraît clos. Mais une trace que deux rapports sur trois n’ont pas vue ne suffit pas, et l’achat ne dit pas qui a versé.' },
    { exige: ['gomme', 'lait'],
      texte: 'La même poudre ici et là, c’est tentant. Seulement, qui a tenu la boîte avant vous ? Il faut le témoin qui l’a remise.' },
    { exige: ['testament', 'registre'],
      texte: 'Vous supposez qu’elle a tué pour hériter. Elle ignorait ce testament-là, et vous n’avez pas regardé ce que valait l’héritage.' },
    { exige: ['pate', 'experts'],
      texte: 'Une pâte inoffensive et une boisson empoisonnée : il manque le lien. D’où venait l’arsenic, et qui devait le mettre dans la pâte ?' },
    { exige: ['medecin', 'orfila'],
      texte: 'Un médecin qui s’est trompé, un savant qui vient corriger : c’est l’histoire que Paris raconte. Elle ne dit pas ce qu’il y avait dans le bol.' },
  ],

  requisitoire: [
    { id: 'q_rats', question: 'Où est passé l’arsenic acheté pour les rats ?',
      refus: 'Reprenez l’assiette de la cuisine.',
      options: [
        { id: 'rats', texte: 'Dans la pâte, comme on l’a dit', refus: 'La pâte mousse au vinaigre et ne sent pas l’ail : c’est du bicarbonate.' },
        { id: 'detourne', texte: 'Il a été détourné : la pâte n’en contient pas', juste: true, exige: 'pretexte',
          suite: 'Le greffier joint l’assiette au livre du pharmacien.' },
        { id: 'jamais', texte: 'Nulle part : il n’a jamais été livré', refus: 'Deux pharmaciens ont inscrit trois livraisons sur leur livre.' },
      ] },

    { id: 'q_poudre', question: 'Qu’était la poudre blanche du lait de poule ?',
      refus: 'Le bol est encore là : interrogez-le.',
      options: [
        { id: 'sucre', texte: 'Du sucre à la fleur d’oranger', refus: 'Du sucre aurait fondu.' },
        { id: 'chaux', texte: 'De la chaux tombée du plafond', refus: 'La chaux mousse au vinaigre. Celle-ci n’a pas bougé.' },
        { id: 'arsenic', texte: 'De l’arsenic, ni sucre ni chaux', juste: true, exige: 'poudre',
          suite: 'Anna Brun est rappelée à la barre.' },
      ] },

    { id: 'q_corps', question: 'Que vaut l’arsenic trouvé dans le corps ?',
      refus: 'Comparez vos quatre soucoupes.',
      options: [
        { id: 'preuve', texte: 'C’est la preuve décisive, M. Orfila l’a dit', refus: 'Une trace infime, que deux analyses n’avaient pas vue. Un bon avocat la mettra en pièces.' },
        { id: 'faible', texte: 'Une trace discutée : c’est la boisson qui accuse', juste: true, exige: 'pesee',
          suite: 'Vous écrivez en marge : « ne pas faire reposer l’accusation sur le corps ».' },
        { id: 'nul', texte: 'Rien : l’appareil de Marsh ne vaut rien', refus: 'Votre essai à blanc est resté propre. L’appareil dit vrai ; c’est la quantité qui manque.' },
      ] },

    { id: 'q_mobile', question: 'Quel intérêt pouvait avoir Marie Lafarge ?',
      refus: 'Relisez les deux testaments.',
      options: [
        { id: 'fortune', texte: 'Une grande fortune', refus: 'Il n’y avait plus que des dettes.' },
        { id: 'croyance', texte: 'Un héritage auquel elle pouvait croire, et qui n’existait plus', juste: true, exige: 'mobile',
          suite: 'La défense obtient que les billets protestés soient lus à l’audience.' },
        { id: 'aucun', texte: 'Aucun : elle savait qu’elle n’aurait rien', refus: 'Rien ne montre qu’elle connaissait le second testament.' },
      ] },

    { id: 'q_signer', question: 'Que pouvez-vous signer honnêtement ?',
      refus: 'Un réquisitoire dit aussi ce qu’il ignore.',
      options: [
        { id: 'certitude', texte: 'La culpabilité est certaine', refus: 'Personne ne l’a vue prendre le poison, et d’autres mains l’ont porté.' },
        { id: 'faisceau', texte: 'Un faisceau grave contre elle, avec ses points faibles nommés', juste: true, exige: 'faisceau',
          suite: 'Vous signez, et vous gardez une copie.' },
        { id: 'innocence', texte: 'Son innocence est démontrée', refus: 'La boîte, le bol et la fausse pâte restent sans explication.' },
      ] },
  ],

  /* LE VERDICT : posé une fois le réquisitoire signé, il n'a pas de bonne réponse et ne compte pas dans la note.
     Chaque choix reçoit sa réplique, puis l'épilogue dit ce que le vrai jury a fait. */
  verdict: {
    question: 'Le jury vous demande votre sentiment. Que répondez-vous ?',
    sous_titre: 'Ici, aucune réponse n’est fausse : deux siècles de lecteurs se partagent encore entre les trois.',
    options: [
      { id: 'condamner', texte: 'Coupable : le faisceau suffit', court: 'Coupable',
        suite: 'Vous dites oui. L’arsenic détourné, la poudre dans le bol, la boîte : trois chemins pour une seule main. On a pendu sur moins que cela.' },
      { id: 'acquitter', texte: 'Non coupable : le doute est trop grand', court: 'Non coupable',
        suite: 'Vous dites non. Personne ne l’a vue prendre le poison, d’autres sont allés le chercher, la boîte a changé de mains, et le corps ne dit presque rien. Le doute lui revient.' },
      { id: 'abstenir', texte: 'Je ne me prononce pas : ce n’est pas mon office', court: 'Sans avis',
        suite: 'Vous rendez vos soucoupes et vos notes, et rien de plus. L’expert éclaire, il ne juge pas : c’est pour l’avoir oublié que ce procès restera discuté.' },
    ],
  },

  epilogue: `Le 19 septembre 1840, Marie Lafarge est condamnée aux travaux forcés à perpétuité.
Le chimiste Raspail, appelé par la défense pour répondre à Orfila, arrive à Tulle quelques heures après le verdict.
Louis-Philippe adoucit la peine en prison à vie. Malade, elle est graciée en 1852 et meurt la même année,
sans avoir cessé de se dire innocente. George Sand la défendait ; en 1978, on a soutenu que Charles était mort
de la fièvre typhoïde. On demandait encore la révision du procès en 2011.
Vous avez pesé les preuves une par une. Le jury, lui, n'a pas eu vos soucoupes.`,

  echec: `Votre dossier ne tient pas à l'audience : la défense en retire une pièce, et tout le reste s'écroule.
Dans la réalité, c'est la voix de M. Orfila qui a emporté le jury, bien plus que la boisson ou la boîte.`,
}

export default lafarge
