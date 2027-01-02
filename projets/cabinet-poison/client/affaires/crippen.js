// AFFAIRE IV — Hawley Harvey Crippen, 39 Hilldrop Crescent, Londres, 1910.
//
// Attesté : le 19 janvier 1910, Crippen signe le registre des poisons de Lewis & Burrows pour de l'hyoscine, « pour des
// préparations homéopathiques ». Le 31, sa femme Cora, chanteuse sous le nom de Belle Elmore, reçoit des amis ; on ne la revoit
// plus. Le 2 février, deux lettres de démission signées Belle Elmore, d'une autre main que la sienne. Bijoux mis en gage ;
// une broche portée au bal du 20 février par la secrétaire, Ethel Le Neve. Le 8 juillet, l'inspecteur Dew : Crippen avoue avoir
// menti, puis disparaît. Le 13, on trouve des restes sous les briques de la cave, avec une veste de pyjama Jones Bros « Ltd » et des cheveux
// décolorés sur un bigoudi. Willcox y reconnaît l'hyoscine ; Pepper et Spilsbury, une cicatrice d'opération. Le 22,
// le capitaine Kendall télégraphie du Montrose. Arrestation le 31 juillet, verdict le 22 octobre en 27 minutes, pendaison le 23 novembre.
//
// Libertés du jeu : tout tient dans la maison et dans la journée du 22 juillet. En réalité les analyses de Willcox et de
// Spilsbury ont duré jusqu'en septembre, à l'hôpital St Mary, et aucun poste de TSF n'a été monté à Hilldrop Crescent.
// Le buvard est inventé (les lettres, elles, étaient bien d'une autre main). La liste des passagers est recomposée : seuls les Robinson
// sont réels. Le signal qui se perd est romancé d'après la portée réelle du poste (150 milles marins).
// L'essai coloré et les cristaux sont simplifiés ; on n'a pas repris les essais physiologiques de l'époque, menés sur la pupille.
// Les dépositions sont recomposées d'après ce que l'on sait du dossier : ce ne sont pas des transcriptions.
//
// Ce que le jeu NE tranche PAS : l'identité du corps. En 2007, une étude d'ADN l'a contestée, et cette étude est discutée à son tour.
//
/* RÉGLAGES DE L'AFFAIRE : voir girard.js */

export const crippen = {
  id: 'crippen',
  titre: 'La cave de Hilldrop Crescent',
  sous_titre: 'Affaire Hawley Harvey Crippen',
  date: 'Londres, 22 juillet 1910',
  duree: 45,
  salle: ['salon', 'chambre', 'cave', 'labo', 'poste'],

  ouverture: `Le docteur Crippen a disparu, et sa secrétaire avec lui.
Il y a neuf jours, on a soulevé les briques de sa cave. On ne sait pas encore qui y reposait.
On a installé dans la maison les hommes de laboratoire et un poste de télégraphie sans fil. Chaque heure compte.`,

  /* LE RÔLE : première page du dossier. qui et pourquoi se lisent à l'écran ; archiviste s'affiche sur le téléphone du second joueur. */
  role: { autorite: 'Metropolitan Police', fonction: 'Inspecteur à Scotland Yard',
    qui: 'Vous êtes inspecteur à Scotland Yard, dans l’équipe de M. Dew.',
    pourquoi: 'Un médecin a disparu, et l’on a trouvé un corps sous sa cave. Il faut dire qui, comment, et le rattraper.',
    archiviste: 'Vous tenez les dossiers de Scotland Yard.' },

  prologue: [
    { page: 'soiree', titre: 'Le dernier dîner', texte: '31 janvier 1910. Les Crippen reçoivent deux amis. Ils partent vers une heure et demie. Personne ne reverra Cora, chanteuse sous le nom de Belle Elmore.', duree: 10 },
    { page: 'guilde', titre: 'Deux lettres', texte: 'Le surlendemain, elle démissionne par écrit : elle part pour l’Amérique. Puis son mari annonce qu’elle y est morte.', duree: 9, solo: true },
    { page: 'gage', titre: 'Les bijoux', texte: 'En février, il met des bijoux en gage. Sa secrétaire, Mlle Le Neve, en porte un au bal.', duree: 8, solo: true },
    { page: 'dew', titre: 'La fuite', texte: 'L’inspecteur Dew l’interroge le 8 juillet. Il reconnaît avoir menti. Le lendemain, la maison est vide.', duree: 9, solo: true },
    { page: 'lieu', titre: 'Votre mission', texte: 'Trois questions : qui était dans la cave, de quoi est-elle morte, et où est passé le docteur ? Le poste de TSF attend au fond, derrière le laboratoire.', duree: 10 },
  ],

  pieces: [
    { id: 'cave', nom: 'Les briques de la cave', piece: 'cave', examen: 'cave', donne: ['pyjama'],
      amorce: 'Des briques reposées sans mortier, sous la poussière de charbon.' },
    { id: 'commode', nom: 'La commode de la chambre', piece: 'chambre', examen: 'commode', donne: ['pantalon', 'ecrin'],
      amorce: 'Le tiroir du bas a gardé les affaires des deux époux.' },
    { id: 'bureau', nom: 'Le sous-main du docteur', piece: 'salon', examen: 'buvard', donne: ['buvard'],
      amorce: 'Un buvard couvert de mots à l’envers.' },
    { id: 'microscope', nom: 'Le microscope du docteur Spilsbury', piece: 'labo', examen: 'cicatrice', donne: ['lame'],
      amorce: 'Trois lames de verre, et une querelle d’experts en vue.' },
    { id: 'extrait', nom: 'La table du docteur Willcox', piece: 'labo', examen: 'willcox', donne: ['cristaux'],
      amorce: 'Deux capsules de porcelaine, et quatre flacons dont un seul est le bon.' },
    { id: 'tsf', nom: 'Le poste de télégraphie sans fil', piece: 'poste', examen: 'tsf', donne: ['robinson'],
      amorce: 'Un grésillement dans les écouteurs. Quelqu’un appelle, de très loin.' },
  ],

  documents: [
    { id: 'd_registre', nom: 'Registre des poisons, Lewis & Burrows', donne: ['registre'], type: 'registre' },
    { id: 'd_guilde', nom: 'Lettres à la Music Hall Ladies’ Guild', donne: ['guilde'], type: 'guilde' },
    { id: 'd_gage', nom: 'Reconnaissances du mont-de-piété', donne: ['gage'], type: 'gage' },
    { id: 'd_jones', nom: 'Déclaration de la maison Jones Brothers', donne: ['jones'], type: 'jones' },
    { id: 'd_operation', nom: 'Dossier médical de Cora Crippen', donne: ['operation'], type: 'operation' },
    { id: 'd_dew', nom: 'Rapport de l’inspecteur Dew', donne: ['dew'], type: 'dew' },
    { id: 'd_montrose', nom: 'Notes du capitaine du Montrose', donne: ['montrose'], type: 'montrose' },
  ],

  constats: [
    { id: 'pyjama', titre: 'Une veste de pyjama sous les briques',
      texte: 'Un lambeau de flanelle rayée, avec son étiquette : « Shirtmakers, Jones Bros. (Holloway), Ltd ». Et un bigoudi, où tient une mèche décolorée, brune à la racine.',
      ou: 'Dans la cave à charbon, à l’est, des briques ont été reposées.' },
    { id: 'pantalon', titre: 'Un pantalon qui n’a plus de veste',
      texte: 'Dans la commode du docteur, un pantalon de pyjama à rayures. La veste manque. Le tissu est celui du lambeau.',
      ou: 'Fouillez la commode de la chambre.' },
    { id: 'ecrin', titre: 'Un écrin vide',
      texte: 'Les creux du velours gardent la forme d’une bague, de deux pendants et d’une broche en soleil. Il ne reste rien. Les robes et les fourrures, elles, sont encore dans l’armoire.',
      ou: 'Fouillez la commode de la chambre.' },
    { id: 'buvard', titre: 'Les adieux de Belle Elmore, sur le buvard du docteur',
      texte: 'Lu dans un miroir : « je dois partir pour l’Amérique… Belle Elmore ». C’est l’écriture serrée des ordonnances de Crippen, pas celle de sa femme.',
      ou: 'Sur le bureau du salon, le sous-main garde des mots à l’envers.' },
    { id: 'lame', titre: 'Une bande sans poil ni glande',
      texte: 'Au milieu du fragment, une bande lisse où la peau n’a ni poil ni glande, comme dans une cicatrice ancienne. Mais on voit quelques follicules tout au bord : la défense parlera d’un pli.',
      ou: 'Le microscope est dans le laboratoire, au sud du salon.' },
    { id: 'cristaux', titre: 'De l’hyoscine dans les restes',
      texte: 'L’extrait vire au violet : un poison de la famille de la belladone. Au microscope, le dépôt forme des billes et non des aiguilles : c’est l’hyoscine, et non l’atropine.',
      ou: 'Le docteur Willcox a laissé sa table prête, dans le laboratoire.' },
    { id: 'robinson', titre: 'Monsieur Robinson et son fils',
      texte: 'Le Montrose a confirmé, juste avant de sortir de portée : un homme sans moustache et un garçon qui n’en est pas un voyagent sous le nom de Robinson. Il touche le Canada dans neuf jours.',
      ou: 'Le poste de TSF est au fond, derrière le laboratoire.' },

    { id: 'registre', titre: 'Le docteur a signé pour de l’hyoscine',
      texte: 'Le 19 janvier 1910, douze jours avant le dîner. Cinq grains, une quantité si inhabituelle qu’il a fallu la commander. Motif écrit : « préparations homéopathiques ». Signé : H. H. Crippen.',
      ou: 'Aux archives : le registre du pharmacien.' },
    { id: 'guilde', titre: 'Deux lettres qui ne sont pas de sa main',
      texte: 'Datées du 2 février, signées Belle Elmore. Ses amies de la Guilde connaissent son écriture, et ne la reconnaissent pas.',
      ou: 'Aux archives : le courrier de la Guilde.' },
    { id: 'gage', titre: 'Les bijoux au mont-de-piété',
      texte: 'Bague et pendants engagés dans les premiers jours de février, pour 80 livres. D’autres pièces ensuite, pour 115. Et le 20 février, au bal, Mlle Le Neve porte la broche de Cora.',
      ou: 'Aux archives : les reconnaissances de gage.' },
    { id: 'jones', titre: 'Une étoffe qui date le crime',
      texte: 'La maison n’est « Limited » que depuis 1906. L’étoffe n’est arrivée qu’à la fin de 1908, et trois pyjamas ont été livrés à Hilldrop Crescent en janvier 1909. Les Crippen habitaient là depuis septembre 1905.',
      ou: 'Aux archives : la déclaration du marchand.' },
    { id: 'operation', titre: 'Cora avait été opérée',
      texte: 'Une opération au bas-ventre, il y a une quinzaine d’années, et une cicatrice que sa sœur a vue. Un expert de la défense, le docteur Turnbull, annonce déjà qu’il n’y verra qu’un pli de la peau.',
      ou: 'Aux archives : le dossier médical.' },
    { id: 'dew', titre: 'Il avoue avoir menti, puis il part',
      texte: 'Le 8 juillet, Crippen dit que sa femme n’est pas morte : elle l’a quitté, et il a eu honte. Le 9, il rase sa moustache et passe en Belgique avec Mlle Le Neve.',
      ou: 'Aux archives : le rapport de l’inspecteur.' },
    { id: 'montrose', titre: 'Un drôle de père et un drôle de fils',
      texte: 'Le capitaine Kendall décrit un passager à la moustache fraîchement rasée, et un fils au pantalon trop large, tenu par une épingle de sûreté. Ils se serrent la main plus que de raison.',
      ou: 'Aux archives : les notes du capitaine.' },
  ],

  deductions: [
    { id: 'date', titre: 'Le corps est arrivé après eux',
      exige: ['pyjama', 'pantalon', 'jones'],
      texte: 'La défense dira que ces restes étaient là avant les Crippen. Impossible : la veste vient d’un pyjama livré à cette adresse en janvier 1909, et son pantalon est dans la commode. On a creusé pendant qu’ils habitaient la maison.',
      indice: 'Une veste d’un côté, un pantalon de l’autre. Quand les a-t-on vendus ?' },

    { id: 'poison', titre: 'Le poison porte une signature',
      exige: ['cristaux', 'registre'],
      texte: 'L’hyoscine n’a rien à faire dans une cave. Douze jours avant la disparition, Crippen en a commandé et a signé de son nom. Aucun homéopathe n’en réclame autant.',
      indice: 'Le docteur Willcox donne un nom au poison. Cherchez qui l’a acheté.' },

    { id: 'voyage', titre: 'Elle n’est jamais partie',
      exige: ['buvard', 'ecrin', 'guilde', 'gage'],
      texte: 'Ses adieux ont séché sur le buvard de son mari. Ses bijoux sont chez le prêteur, ou au corsage de la secrétaire. On ne traverse pas l’océan en laissant derrière soi ses fourrures, et sans écrire soi-même qu’on s’en va.',
      indice: 'Il y a quatre choses à rassembler sur ce voyage : deux ici, deux aux archives.' },

    { id: 'identite', titre: 'Cora, probablement',
      exige: ['lame', 'operation'],
      texte: 'Une cicatrice là où Cora en portait une : cela désigne, cela ne nomme pas. Il n’y a ni visage ni mains à montrer, et un autre savant lira la même lame autrement. Écrivez « probable », et pas davantage.',
      indice: 'La lame montre une bande. Qui portait une cicatrice à cet endroit ?' },

    { id: 'fuite', titre: 'Les fugitifs sont à bord du Montrose',
      exige: ['robinson', 'dew', 'montrose'],
      texte: 'La moustache rasée le 9 juillet, le garçon au pantalon épinglé, le nom d’emprunt : ce sont eux. Un paquebot plus rapide, le Laurentic, quitte Liverpool demain. Dew peut arriver avant eux.',
      indice: 'Le poste vous a donné un nom, le capitaine un portrait, Dew une date.' },

    { id: 'dossier', titre: 'Un dossier solide, et un point qui ne l’est pas',
      exige: ['date', 'poison', 'voyage', 'identite', 'fuite'],
      apres: ['date', 'poison', 'voyage', 'identite', 'fuite'],
      estSynthese: true,
      texte: 'La date, le poison, les mensonges et la fuite mènent tous à Crippen. Reste l’identité du corps, qui tient à un fragment de peau. C’est là que la défense frappera, et peut-être un jour la science.',
      ordre: 'Établissez d’abord les cinq points, un par un ; le dossier vient après.',
      indice: 'Vos cinq déductions sont prêtes. Laquelle est la plus fragile ?' },
  ],

  pieges: [
    { exige: ['dew', 'cristaux'],
      texte: 'Il s’enfuit, et il y a du poison : on voudrait conclure. Mais fuir n’est pas empoisonner. Il faut encore montrer que ce poison-là est passé par ses mains.' },
    { exige: ['pyjama', 'operation'],
      texte: 'Un bigoudi et une cicatrice font penser à Cora. Mais le bigoudi ne dit rien de l’opération : c’est la peau qu’il faut interroger.' },
    { exige: ['ecrin', 'gage'],
      texte: 'Les bijoux sont bien partis. Un mari qui engage les bijoux de sa femme, c’est laid, ce n’est pas un crime. Il manque la preuve qu’elle n’est pas partie.' },
    { exige: ['registre', 'buvard'],
      texte: 'La même écriture sur le registre et sur le buvard : c’est vrai, et cela prouve seulement qu’il écrit. Séparez l’affaire du poison de celle des lettres.' },
    { exige: ['pyjama', 'jones'],
      texte: 'La veste a été vendue en 1909 : bien. Mais on en a vendu d’autres dans le quartier. Qu’est-ce qui rattache celle-ci à la maison ?' },
  ],

  requisitoire: [
    { id: 'q_date', question: 'La défense affirme que ces restes étaient là avant les Crippen. Que répondez-vous ?',
      refus: 'Relisez l’étiquette de la veste.',
      options: [
        { id: 'possible', texte: 'C’est possible : la maison est ancienne', refus: 'L’étiquette dit « Ltd », et l’étoffe n’existait pas avant la fin de 1908.' },
        { id: 'veste', texte: 'La veste a été livrée ici en 1909, et son pantalon est à l’étage', juste: true, exige: 'date',
          suite: 'L’avocat referme son dossier un peu trop vite.' },
        { id: 'briques', texte: 'Les briques étaient neuves', refus: 'Elles sont aussi vieilles que la maison : on les a soulevées, puis remises en place.' },
      ] },

    { id: 'q_poison', question: 'De quoi la victime est-elle morte, et d’où cela venait-il ?',
      refus: 'La table de Willcox et le registre se répondent.',
      options: [
        { id: 'arsenic', texte: 'D’arsenic, comme souvent', refus: 'L’arsenic ne fait pas virer la capsule au violet.' },
        { id: 'atropine', texte: 'De belladone, cueillie au jardin', refus: 'L’atropine de la belladone aurait donné des aiguilles, et non des billes.' },
        { id: 'hyoscine', texte: 'D’hyoscine, que Crippen a achetée et signée', juste: true, exige: 'poison',
          suite: 'Le pharmacien viendra déposer, son registre sous le bras.' },
      ] },

    { id: 'q_voyage', question: 'Cora Crippen est-elle partie pour l’Amérique ?',
      refus: 'Qui a écrit les lettres ? Où sont les bijoux ?',
      options: [
        { id: 'oui', texte: 'Oui, elle l’a écrit elle-même', refus: 'Les lettres ont séché sur le buvard de son mari, et de sa main à lui.' },
        { id: 'non', texte: 'Non : les lettres sont de lui, et tout ce qu’elle aimait est resté', juste: true, exige: 'voyage',
          suite: 'Les dames de la Guilde s’en doutaient depuis février.' },
        { id: 'chicago', texte: 'Oui, avec un amant, à Chicago', refus: 'C’est sa seconde version. Il n’a pas plus de preuve que pour la première.' },
      ] },

    { id: 'q_identite', question: 'Que peut-on écrire sur l’identité du corps ?',
      refus: 'Pesez ce que montre la lame, et ce qu’elle ne montre pas.',
      options: [
        { id: 'certaine', texte: 'C’est Cora Crippen, sans aucun doute', refus: 'Un seul fragment de peau, que deux savants lisent autrement. « Sans aucun doute » est de trop.' },
        { id: 'probable', texte: 'C’est probablement elle : la cicatrice concorde', juste: true, exige: 'identite',
          suite: 'Spilsbury trouve le mot un peu tiède. Vous le laissez.' },
        { id: 'inconnue', texte: 'On ne peut rien en dire', refus: 'Une bande sans poil ni glande, là où Cora avait été opérée : ce n’est pas rien.' },
      ] },

    { id: 'q_fuite', question: 'Où faut-il envoyer l’inspecteur Dew ?',
      refus: 'Le poste de TSF vous a donné un nom.',
      options: [
        { id: 'anvers', texte: 'À Anvers, où l’on a perdu leur trace', refus: 'Ils en sont partis le 20, sous un autre nom.' },
        { id: 'laurentic', texte: 'Sur le Laurentic, pour devancer le Montrose au Canada', juste: true, exige: 'fuite',
          suite: 'Dew prend le train de nuit pour Liverpool. Il voyagera, lui aussi, sous un faux nom.' },
        { id: 'attendre', texte: 'Nulle part : on les arrêtera à leur retour', refus: 'Ils n’ont aucune intention de revenir.' },
      ] },

    { id: 'q_signer', question: 'Quelle est la faiblesse de votre dossier ?',
      refus: 'Un bon dossier connaît son point faible avant la défense.',
      options: [
        { id: 'aucune', texte: 'Il n’en a pas', refus: 'Il en a une, et l’avocat de Crippen l’a déjà trouvée.' },
        { id: 'poison', texte: 'Le poison', refus: 'Il est identifié, et l’acheteur a signé.' },
        { id: 'corps', texte: 'L’identité du corps, qui tient à un fragment de peau', juste: true, exige: 'dossier',
          suite: 'Vous le soulignez dans la marge. On y reviendra dans un siècle.' },
      ] },
  ],

  /* LE VERDICT : posé une fois le réquisitoire signé ; sans bonne réponse, et sans effet sur la note (voir lafarge.js). */
  verdict: {
    question: 'Dernière question du juge : était-ce bien Cora Crippen, dans la cave ?',
    sous_titre: 'Ici, aucune réponse n’est fausse : la question est encore ouverte.',
    options: [
      { id: 'oui', texte: 'Oui, tout la désigne', court: 'Oui',
        suite: 'Vous dites oui : la cicatrice, les cheveux, le pyjama, et une femme que personne n’a revue. En 1910, le jury a pensé comme vous.' },
      { id: 'doute', texte: 'Sans doute, mais ce n’est pas prouvé', court: 'Pas prouvé',
        suite: 'Vous dites que ce n’est pas prouvé. Le juge fronce les sourcils. On n’avait alors rien de mieux qu’un microscope et deux avis contraires.' },
      { id: 'non', texte: 'Non, je crois à une autre victime', court: 'Une autre',
        suite: 'Vous dites non. La salle murmure. Il vous resterait alors à dire qui reposait là, et où Cora a passé le reste de sa vie : personne ne l’a jamais su.' },
    ],
  },

  epilogue: `Le 31 juillet 1910, Walter Dew monte à bord du Montrose, déguisé en pilote. « Bonjour, docteur Crippen. »
C'est la première fois que la télégraphie sans fil fait arrêter un criminel.
Le jury délibère vingt-sept minutes. Crippen est pendu le 23 novembre ; il aura protesté jusqu'au bout de son innocence.
Ethel Le Neve, jugée à part, est acquittée.
En 2007, des chercheurs américains comparent l'ADN d'une lame de Spilsbury à celui de parentes de Cora : il ne correspond pas,
et ce serait même celui d'un homme. D'autres contestent la généalogie et l'état de l'échantillon.
La justice britannique a refusé de rouvrir l'affaire en 2009. Si ce n'était pas Cora, on ne sait pas qui c'était.`,

  echec: `Votre dossier s'effondre à l'Old Bailey : la défense a trouvé le point faible avant vous, et tout le reste a suivi.
Dans la réalité, l'accusation a tenu cinq jours. C'est un marchand de pyjamas qui a emporté la décision.`,
}

export default crippen
