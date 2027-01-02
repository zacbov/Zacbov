// AFFAIRE V — William Palmer, Rugeley (Staffordshire), 1855.
//
// Attesté : le 13 novembre 1855, la jument Polestar fait gagner John Parsons Cook aux courses de Shrewsbury. Son ami, le docteur
// William Palmer, est ruiné. Cook vomit chaque fois que Palmer lui fait porter quelque chose ; Elizabeth Mills goûte au bouillon et tombe
// malade. Le lundi 19, Palmer encaisse à Londres les gains de Cook et paie ses propres dettes. Le mardi 20, il achète de la strychnine
// chez Hawkins, où sert Charles Roberts. Dans la nuit, pilules, convulsions, mort en moins d'une heure. Le carnet de paris a disparu.
// À l'autopsie, on bouscule celui qui opère, et le couvercle du bocal est retrouvé fendu deux fois. Taylor trouve de l'antimoine, et aucune strychnine.
// Procès à Londres en mai 1856, douze jours ; pendu à Stafford le 14 juin devant une trentaine de milliers de personnes.
//
// Le jeu suit la défense sur un point : Newton dit avoir vendu de la strychnine le lundi « vers neuf heures ». Palmer était encore à Londres
// à trois heures et quart, l'express ne s'arrête pas à Rugeley : il n'a guère pu rentrer avant dix heures passées. Newton n'en avait rien dit à l'enquête.
//
// Les horaires de la carte (express de cinq heures, Stafford à 8 h 45, voiture) sont reconstitués d'après cette plaidoirie : à prendre comme un ordre de grandeur.
//
// Libertés du jeu : l'auberge et le cabinet de Palmer, qui se faisaient face, sont ici mitoyens ; l'essai de Taylor s'y fait sur place, et il est simplifié.
// La valise, la carte et les cartons du bureau sont imaginés d'après les témoignages. Les dépositions sont recomposées : ce ne sont pas des transcriptions.
//
// Ce que le jeu NE tranche PAS : si l'on pouvait condamner sans avoir retrouvé le poison. On en discute encore.
//
/* RÉGLAGES DE L'AFFAIRE : voir girard.js */

export const palmer = {
  id: 'palmer',
  titre: 'Le poison introuvable',
  sous_titre: 'Affaire William Palmer',
  date: 'Rugeley, 14 décembre 1855',
  duree: 45,
  salle: ['salon', 'chambre', 'cabinet', 'labo'],

  ouverture: `Un parieur heureux est mort dans la chambre dix, en moins d'une heure, le corps raidi.
Son médecin et ami avait des dettes, et l'habitude d'enterrer les gens assurés.
Le professeur Taylor a cherché le poison. Il ne l'a pas trouvé. À vous de prouver qu'il y en a eu un.`,

  /* LE RÔLE : première page du dossier. qui et pourquoi se lisent à l'écran ; archiviste s'affiche sur le téléphone du second joueur. */
  role: { autorite: 'Le coroner de Rugeley', fonction: 'Enquêteur du coroner',
    qui: 'Vous enquêtez pour le coroner, à Rugeley.',
    pourquoi: 'Un jeune parieur est mort dans une chambre d’auberge, soigné par un ami couvert de dettes. Le jury vous attend ce soir, et personne n’a trouvé de poison.',
    archiviste: 'Vous tenez les dépositions et les rapports du coroner.' },

  prologue: [
    { page: 'courses', titre: 'Polestar', texte: '13 novembre 1855. La jument de John Parsons Cook gagne à Shrewsbury. Il a vingt-huit ans, et les poches pleines.', duree: 9 },
    { page: 'mills', titre: 'Un ami dévoué', texte: 'Cook tombe malade. Son ami, le docteur Palmer, lui fait porter du café, du bouillon, des pilules. Chaque fois, il va plus mal.', duree: 9, solo: true },
    { page: 'roberts', titre: 'Un achat', texte: 'Le mardi, Palmer entre chez le pharmacien. Dans la nuit, Cook meurt en se raidissant tout entier.', duree: 9, solo: true },
    { page: 'taylor', titre: 'Rien dans le bocal', texte: 'À Londres, le professeur Taylor cherche la strychnine. Il n’y en a pas trace.', duree: 8, solo: true },
    { page: 'lieu', titre: 'Votre mission', texte: 'Le jury se prononce ce soir. Montrez ce que le poison a fait, puisque personne ne peut montrer le poison. Et méfiez-vous des témoins trop commodes.', duree: 10 },
  ],

  pieces: [
    { id: 'chevet', nom: 'Les notes d’Elizabeth Mills', piece: 'chambre', examen: 'crise', donne: ['crise'],
      amorce: 'Cinq feuillets griffonnés par la femme de chambre, dans le désordre.' },
    { id: 'valise', nom: 'La valise de John Cook', piece: 'chambre', examen: 'valise', donne: ['carnet'],
      amorce: 'Un parieur ne se sépare jamais de son carnet.' },
    { id: 'carte', nom: 'La carte des chemins de fer', piece: 'salon', examen: 'trajet', donne: ['trajet'],
      amorce: 'Londres, Stafford, Rugeley : une soirée à refaire, montre en main.' },
    { id: 'bureau', nom: 'Le bureau du docteur Palmer', piece: 'cabinet', examen: 'polices', donne: ['polices'],
      amorce: 'Trois polices d’assurance, et une lettre qui menace.' },
    { id: 'bocal', nom: 'Le bocal de l’autopsie', piece: 'labo', examen: 'bocal', donne: ['bocal'],
      amorce: 'Fermé de deux vessies ficelées, et cacheté. En principe.' },
    { id: 'cuivre', nom: 'L’essai du professeur Taylor', piece: 'labo', examen: 'cuivre', donne: ['antimoine'],
      amorce: 'Deux verres qui bouillonnent, et deux lames de cuivre bien propres.' },
  ],

  documents: [
    { id: 'd_mills', nom: 'Déposition d’Elizabeth Mills', donne: ['mills'], type: 'mills' },
    { id: 'd_taylor', nom: 'Rapport du professeur Taylor', donne: ['taylor'], type: 'taylor' },
    { id: 'd_medecins', nom: 'Avis des chirurgiens de Londres', donne: ['tetanos'], type: 'medecins' },
    { id: 'd_autopsie', nom: 'Procès-verbal de l’autopsie', donne: ['autopsie'], type: 'autopsie' },
    { id: 'd_roberts', nom: 'Déposition de Charles Roberts', donne: ['roberts'], type: 'roberts' },
    { id: 'd_newton', nom: 'Déposition de Charles Newton', donne: ['newton'], type: 'newton' },
    { id: 'd_herring', nom: 'Comptes de M. Herring, à Londres', donne: ['gains'], type: 'herring' },
    { id: 'd_assurance', nom: 'Dossier de la compagnie d’assurances', donne: ['assurances'], type: 'assurance' },
  ],

  constats: [
    { id: 'crise', titre: 'Une crise de moins d’une heure',
      texte: 'Il sonne un peu avant minuit, la nuque raide. Le corps se tend en arc, sur la tête et les talons. L’esprit reste clair jusqu’au bout. Une heure plus tard, au plus, tout est fini.',
      ou: 'Dans la chambre dix, les notes de la femme de chambre sont au chevet du lit.' },
    { id: 'carnet', titre: 'Le carnet de paris a disparu',
      texte: 'La valise a gardé le programme des courses, un crayon de parieur et une bourse vide. La poche de cuir du carnet est là, déformée par son usage. Le carnet, non.',
      ou: 'Fouillez la valise, dans la chambre dix.' },
    { id: 'trajet', titre: 'Palmer n’a pu rentrer avant dix heures',
      texte: 'Le lundi, il est encore à Londres à trois heures et quart. L’omnibus qui dessert Rugeley est déjà parti ; l’express n’y passe pas. Par Stafford, puis en voiture, il arrive vers dix heures et quart du soir.',
      ou: 'Dans la salle de l’auberge, une carte est étalée sous la fenêtre.' },
    { id: 'polices', titre: 'Trois polices, deux enterrements',
      texte: 'Sa femme, assurée 13 000 livres : morte. Son frère, 14 000 : mort. Un voisin, 10 000 : la compagnie a refusé, et il se porte bien. Une lettre du prêteur Pratt menace de tout dire à sa mère.',
      ou: 'Le bureau de Palmer est à l’est de la salle.' },
    { id: 'bocal', titre: 'Un bocal fendu, et presque rien dedans',
      texte: 'Deux vessies ficelées couvrent le bocal ; toutes les deux sont fendues, d’une coupure nette, longue comme un ongle. L’estomac y est ouvert et vide : ce qu’il contenait est perdu.',
      ou: 'Le bocal est sur une table, dans l’office, au sud.' },
    { id: 'antimoine', titre: 'De l’antimoine, et pas d’arsenic',
      texte: 'Le cuivre plongé dans l’extrait se couvre d’un voile violacé ; le témoin reste rose. Chauffée dans un tube, la lame ne donne pas d’anneau blanc : ce n’est pas de l’arsenic, c’est de l’antimoine, qui fait vomir.',
      ou: 'Dans l’office, deux verres bouillonnent.' },

    { id: 'mills', titre: 'Elle a goûté le bouillon',
      texte: 'Elizabeth Mills avale deux cuillerées du bouillon envoyé par Palmer, et vomit tout l’après-midi. Cook, lui, va mieux un seul jour : le lundi, quand Palmer est à Londres.',
      ou: 'Aux archives : la femme de chambre de l’auberge.' },
    { id: 'taylor', titre: 'Taylor ne trouve pas de strychnine',
      texte: 'De l’antimoine dans tous les organes, en petite quantité, et pas de strychnine. Il précise : l’estomac lui est arrivé ouvert, vidé, dans le pire état pour chercher quoi que ce soit.',
      ou: 'Aux archives : le rapport venu de Londres.' },
    { id: 'tetanos', titre: 'Le tétanos tue en plusieurs jours',
      texte: 'Curling, Todd, Brodie : trois sommités, un seul avis. Le tétanos commence par la mâchoire, et prend de un à quatre jours. Aucun n’a vu de malade emporté en une heure.',
      ou: 'Aux archives : l’avis des chirurgiens.' },
    { id: 'autopsie', titre: 'Une bousculade, et dix livres au postillon',
      texte: 'Palmer assiste à l’autopsie ; on pousse celui qui opère, et le contenu se répand. Il éloigne le bocal vers la porte. Le surlendemain, il offre dix livres au postillon pour verser la voiture qui l’emporte.',
      ou: 'Aux archives : le procès-verbal de l’autopsie.' },
    { id: 'roberts', titre: 'Le mardi, un achat devant témoin',
      texte: 'Entre onze heures et midi, chez Hawkins, Palmer achète de la strychnine. Il fait sortir un client qui le connaît avant de se faire servir. Rien n’a été inscrit au livre.',
      ou: 'Aux archives : le commis du pharmacien.' },
    { id: 'newton', titre: 'Newton parle du lundi, vers neuf heures',
      texte: 'Newton, l’aide du docteur Salt, dit avoir donné de la strychnine à Palmer le lundi soir, vers neuf heures. Il n’en avait rien dit d’abord, et ne l’a raconté que très tard.',
      ou: 'Aux archives : la déposition de Newton.' },
    { id: 'gains', titre: 'Les gains de Cook ont payé Palmer',
      texte: 'Le lundi, à Londres, Palmer fait encaisser les paris de Cook. L’argent va droit chez Pratt, son propre prêteur. Cook n’en a rien su.',
      ou: 'Aux archives : les comptes de M. Herring.' },
    { id: 'assurances', titre: 'La compagnie ne paie plus',
      texte: 'Elle a versé 13 000 livres pour la femme. Pour le frère, elle refuse, et envoie deux enquêteurs. En novembre, il reste 9 livres sur le compte de Palmer.',
      ou: 'Aux archives : le dossier de la compagnie.' },
  ],

  deductions: [
    { id: 'malade', titre: 'On l’a rendu malade avant de le tuer',
      exige: ['antimoine', 'mills', 'taylor'],
      texte: 'L’antimoine fait vomir, et il y en a partout. Le bouillon qui rend malade la servante, le seul jour de répit quand Palmer est absent : une semaine de fausse maladie, pour qu’une mort paraisse naturelle.',
      indice: 'Cook a vomi toute une semaine. Qu’a-t-on trouvé qui fasse vomir, et qui d’autre en a souffert ?' },

    { id: 'foudre', titre: 'Un tétanos d’une heure n’existe pas',
      exige: ['crise', 'tetanos'],
      texte: 'La raideur est celle du tétanos, mais la maladie met des jours, et commence par la mâchoire. Une heure, l’esprit clair, le corps en arc : une seule chose fait cela, la strychnine. Le corps a parlé là où le bocal se tait.',
      indice: 'Comparez deux durées.' },

    { id: 'silence', titre: 'Le silence du bocal n’innocente personne',
      exige: ['bocal', 'autopsie'],
      texte: 'On n’a pas trouvé de poison dans un estomac vidé, dans un bocal fendu, après une bousculade. Ne pas trouver n’est pas prouver qu’il n’y avait rien. Et l’homme qui voulait faire verser la voiture avait sa raison.',
      indice: 'Avant de dire « il n’y a rien », demandez-vous ce qui est arrivé au bocal.' },

    { id: 'achat', titre: 'Deux achats, un seul qui tienne',
      exige: ['trajet', 'newton', 'roberts'],
      texte: 'À neuf heures, le lundi, Palmer roulait encore. L’heure de Newton est fausse, et son récit tardif : laissez-le de côté. L’achat du mardi, en plein jour, chez Hawkins, suffit. Un bon dossier se passe d’un témoin douteux.',
      indice: 'Deux hommes disent avoir vendu du poison. L’un des deux donne une heure impossible.' },

    { id: 'mobile', titre: 'Cook valait plus mort que vif',
      exige: ['carnet', 'polices', 'gains', 'assurances'],
      texte: 'Les assurances ne paient plus, le prêteur menace, il reste neuf livres. Les gains de Cook tombent à point. Mais Cook aurait fini par réclamer son dû, carnet en main : l’un et l’autre ont disparu la même nuit.',
      indice: 'Il y a quatre choses à réunir sur l’argent : deux ici, deux aux archives.' },

    { id: 'faisceau', titre: 'Prouver ce que personne n’a trouvé',
      exige: ['malade', 'foudre', 'silence', 'achat', 'mobile'],
      apres: ['malade', 'foudre', 'silence', 'achat', 'mobile'],
      estSynthese: true,
      texte: 'Un poison acheté le matin, ses effets la nuit, et le soin mis à détruire ce qui pouvait le montrer. On ne tient pas la strychnine : on tient sa place, vide, au milieu de tout le reste.',
      ordre: 'Établissez d’abord les cinq points, un par un ; le faisceau vient après.',
      indice: 'Vos cinq déductions entourent la même absence.' },
  ],

  pieges: [
    { exige: ['antimoine', 'crise'],
      texte: 'L’antimoine fait vomir pendant des jours ; il ne raidit personne en une heure. Il y a deux poisons dans cette histoire : ne les mélangez pas.' },
    { exige: ['newton', 'crise'],
      texte: 'De la strychnine le lundi soir, une mort dans la nuit du mardi : ce serait parfait. Trop, peut-être. Vérifiez d’abord où était Palmer à neuf heures.' },
    { exige: ['taylor', 'bocal'],
      texte: 'Rien trouvé, et un bocal en piteux état : vous approchez. Mais qui a mis ce bocal dans cet état ? Le procès-verbal le raconte.' },
    { exige: ['carnet', 'gains'],
      texte: 'Le carnet a disparu et l’argent aussi : c’est un vol. Pour que ce soit un mobile de meurtre, il faut savoir à quel point Palmer était acculé.' },
    { exige: ['trajet', 'roberts'],
      texte: 'Le trajet est celui du lundi, l’achat de Roberts est du mardi. Ils ne se contredisent pas : ils ne se parlent pas. Quel autre témoin parle du lundi ?' },
  ],

  requisitoire: [
    { id: 'q_malade', question: 'Pourquoi Cook a-t-il été malade toute la semaine ?',
      refus: 'Regardez la lame de cuivre.',
      options: [
        { id: 'courses', texte: 'Les excès des courses', refus: 'Elizabeth Mills n’était pas aux courses. Deux cuillerées de bouillon lui ont suffi.' },
        { id: 'antimoine', texte: 'On lui donnait de l’antimoine, pour préparer les esprits', juste: true, exige: 'malade',
          suite: 'Elizabeth Mills demande si elle aurait pu en mourir. Personne ne lui répond.' },
        { id: 'arsenic', texte: 'On lui donnait de l’arsenic', refus: 'L’arsenic aurait laissé un anneau blanc dans le tube.' },
      ] },

    { id: 'q_mort', question: 'De quoi Cook est-il mort ?',
      refus: 'Relisez les notes de la femme de chambre, une montre à la main.',
      options: [
        { id: 'tetanos', texte: 'D’un tétanos', refus: 'Le tétanos prend des jours. Cook est mort en moins d’une heure.' },
        { id: 'apoplexie', texte: 'D’une apoplexie, comme le dit le certificat', refus: 'Une apoplexie éteint l’esprit et relâche le corps. Ici, c’est l’inverse.' },
        { id: 'strychnine', texte: 'De la strychnine : ses effets la désignent', juste: true, exige: 'foudre',
          suite: 'Le docteur Bamford, quatre-vingts ans, retire son certificat.' },
      ] },

    { id: 'q_absence', question: 'Taylor n’a pas trouvé de strychnine. Qu’en concluez-vous ?',
      refus: 'Que valait ce qu’on lui a envoyé ?',
      options: [
        { id: 'innocent', texte: 'Qu’il n’y en a jamais eu', refus: 'On ne trouve rien dans un estomac vidé. Cela ne dit pas ce qu’il contenait.' },
        { id: 'incapable', texte: 'Que Taylor est un incapable', refus: 'Il a trouvé l’antimoine, partout. Il a cherché l’autre dans un bocal vide.' },
        { id: 'perdu', texte: 'Que la preuve a été perdue, et peut-être pas par hasard', juste: true, exige: 'silence',
          suite: 'Le postillon jure qu’il a refusé les dix livres.' },
      ] },

    { id: 'q_achat', question: 'Sur quel achat de poison bâtissez-vous le dossier ?',
      refus: 'Refaites le voyage du lundi.',
      options: [
        { id: 'lundi', texte: 'Celui du lundi soir, raconté par Newton', refus: 'À neuf heures, Palmer n’était pas rentré. La défense n’en fera qu’une bouchée.' },
        { id: 'mardi', texte: 'Celui du mardi, chez Hawkins, raconté par Roberts', juste: true, exige: 'achat',
          suite: 'Vous rayez Newton de la liste. Le procureur fait la grimace.' },
        { id: 'deux', texte: 'Les deux : c’est plus solide', refus: 'Un témoin qui se trompe d’heure affaiblit celui qui dit vrai.' },
      ] },

    { id: 'q_mobile', question: 'Que rapportait cette mort à Palmer ?',
      refus: 'Suivez l’argent de Cook.',
      options: [
        { id: 'assurance', texte: 'Une assurance sur la vie de Cook', refus: 'Celles du bureau concernent sa femme, son frère et un voisin. Pas Cook.' },
        { id: 'gains', texte: 'Les gains déjà dépensés, et le silence de celui qui les aurait réclamés', juste: true, exige: 'mobile',
          suite: 'M. Pratt, le prêteur, demande si l’on compte lui reprendre l’argent.' },
        { id: 'rien', texte: 'Rien : ils étaient amis', refus: 'Il restait neuf livres à l’un, et une fortune toute fraîche à l’autre.' },
      ] },

    { id: 'q_signer', question: 'Que pouvez-vous signer honnêtement ?',
      refus: 'Dites aussi ce qui manque.',
      options: [
        { id: 'trouve', texte: 'Le poison a été trouvé', refus: 'Non, et tout le royaume le sait.' },
        { id: 'faisceau', texte: 'Le poison manque ; ses effets, l’achat et le mobile sont là', juste: true, exige: 'faisceau',
          suite: 'Vous signez. Le coroner relit la première ligne deux fois.' },
        { id: 'rien', texte: 'Sans poison, il n’y a pas de crime', refus: 'Alors il suffirait de vider un bocal pour être innocent.' },
      ] },
  ],

  /* LE VERDICT : posé une fois le réquisitoire signé ; sans bonne réponse, et sans effet sur la note (voir lafarge.js). */
  verdict: {
    question: 'Un juré vous prend à part : peut-on pendre un homme sans avoir trouvé le poison ?',
    sous_titre: 'Ici, aucune réponse n’est fausse. On en discute encore.',
    options: [
      { id: 'oui', texte: 'Oui, quand tout le reste concorde', court: 'Oui',
        suite: 'Vous dites oui. Sinon, celui qui efface le mieux ses traces serait toujours le mieux défendu.' },
      { id: 'non', texte: 'Non, il manque la seule preuve qui compte', court: 'Non',
        suite: 'Vous dites non. Quinze médecins de la défense diront comme vous : si le poison avait été là, on aurait dû le trouver.' },
      { id: 'attendre', texte: 'Pas encore : qu’on recommence les analyses', court: 'Pas encore',
        suite: 'Vous demandez du temps. La chimie en avait besoin, en effet. Le juge, lui, avait une salle pleine et une date.' },
    ],
  },

  epilogue: `À la mi-décembre 1855, le jury du coroner accuse William Palmer d'avoir tué John Cook par le poison.
On craint qu'aucun jury du Staffordshire ne soit impartial : le Parlement vote une loi exprès pour le juger à Londres.
Le procès dure douze jours. Les plus grands médecins du pays s'y contredisent. Le jury met un peu plus d'une heure.
Palmer est pendu à Stafford le 14 juin 1856, devant une trentaine de milliers de personnes. Il n'a jamais avoué.
Il a seulement répété que Cook n'était pas mort de la strychnine, sans jamais dire de quoi.
Le poison n'a pas été retrouvé. Certains juristes pensent encore qu'il n'a pas eu un procès équitable.`,

  echec: `Votre dossier s'effondre : « Où est le poison ? » demande la défense, et vous n'avez rien à répondre.
Dans la réalité, l'accusation a gagné sans lui, en montrant tout ce qu'il y avait autour.`,
}

export default palmer
