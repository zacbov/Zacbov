// Quel bruit pour quel geste. ETAPES : un nom par étape de chaque examen ; il part au premier mouvement de la main.
// QUOI : la description, pour qui enregistre (voir enregistrements/). Un nom sans fichier reste silencieux.
export const ETAPES = {
  tiroir: ['tiroir_ouvre', 'planche_souleve', 'page_tourne'], poches: ['tissu_fouille', 'cuir_ouvre'], marmite: ['eau_remue', 'racle_metal'], porte_derobee: ['livre_tire'], etuve: ['porte_metal', 'verre_touche', 'verre_touche'],
  reactifs: ['verre_couvercle', 'goutte_verse', 'goutte_verse'], champignons: ['champignon', 'papier_pose', 'papier_pose'], liasse: ['papier_etale', 'papier_pose', 'papier_pose'],
  verres: ['verre_touche', 'racle_verre'], robinet: ['robinet_gaz', 'allumettes'], cendres: ['cendres'], coiffeuse: ['fouille_meuble', 'tiroir_ouvre', 'tubes_carton', 'papier_prend'], livret: ['cuir_ouvre', 'papier_prend', 'chiffon'],
  pate: ['assiette_tourne', 'goutte_verse', 'braise_gresille'], lait: ['cuillere_bol', 'verse_liquide', 'goutte_verse'], malachite: ['couvercle_pierre', 'grains', 'braise_gresille'], testament: ['cuir_ouvre', 'papier_prend', 'papier_etale'],
  marsh: ['verse_liquide', 'verre_touche', 'flamme_gaz', 'flamme_gaz', 'flamme_gaz', 'flamme_gaz', 'goutte_verse'], cave: ['brique_souleve', 'terre_gratte', 'terre_gratte', 'tissu_souleve'],
  commode: ['tiroir_ouvre', 'tissu_souleve', 'tissu_souleve', 'ecrin'], buvard: ['miroir_dresse', 'papier_pose'], cicatrice: ['vis_microscope', 'lame_verre', 'papier_pose'], willcox: ['verse_liquide', 'goutte_verse', 'papier_pose'], tsf: ['ecouteurs', 'papier_pose', ''],
  crise: ['papier_pose', 'papier_pose'], valise: ['valise_ouvre', 'fouille_valise', 'cuir_ouvre'], trajet: ['papier_pose', 'train', 'cheval', 'montre'], polices: ['papier_etale', 'papier_prend', 'molettes', 'coffret_fer'],
  bocal: ['bocal_tourne', 'bocal_tourne', 'vessie', 'papier_pose', 'vessie'], cuivre: ['bulles_verre', 'bulles_verre', 'bulles_verre', 'papier_pose', 'flamme_gaz', 'papier_pose'],
}
// nom : [ce qu'on doit entendre, durée en secondes, conseil d'enregistrement]
export const QUOI = {
  Ambiances: {
    ambiance_girard: ['Appartement parisien, 1918 : rue lointaine, pas de cheval, une charrette, voix étouffées', 60, 'boucle ; aucun moteur moderne, pas de pluie'], ambiance_noziere: ['Immeuble ouvrier la nuit, 1933 : silence habité, tuyau qui claque, une porte dans l’escalier', 60, 'boucle ; pas de pluie'],
    ambiance_lafarge: ['Vieille maison de campagne, 1840 : vent sous les portes, poutres, grattement de rats au loin', 60, 'boucle'], ambiance_crippen: ['Maison de Londres, 1910 : rue calme, un tramway, un piano deux maisons plus loin', 60, 'boucle'], ambiance_palmer: ['Auberge anglaise, 1855 : salle vide, chope posée au loin, chevaux dans la cour', 60, 'boucle'],
  },
  'Sons continus (nouveaux)': {
    feu_cheminee: ['Un feu de bois dans une cheminée : craquements espacés, souffle léger', 30, 'boucle ; éviter le souffle continu, qui ressemble à de la pluie ; s’entend près de l’âtre (Girard, Lafarge, Palmer)'],
    horloge: ['Le tic-tac d’une horloge comtoise, un battement par seconde', 10, 'boucle ; exactement dix battements ; s’entend seulement à côté de l’horloge (Girard, Lafarge, Palmer)'],
  },
  'Le jeu en général': {
    survol: ['Tic discret : on vise un objet', .1, 'très court, très doux'], prendre: ['On prend ou on repose un petit objet', .4, 'bois sur bois'], bois: ['On se penche sur un meuble : bois qui travaille', .6, ''], page: ['Une page de carnet qu’on tourne', .6, 'faire 3 versions : page_1, page_2, page_3'],
    declic: ['Déclic net : réponse juste, loquet', .3, ''], indice: ['Un constat est noté : plume sur le papier, puis une petite cloche', 1.5, ''], erreur: ['Mauvaise réponse : note grave, étouffée', 1, 'pas agressif'], victoire: ['Dossier accepté : coup de tampon, puis accord clair', 3, ''],
    pas_bois: ['Un pas sur du parquet', .4, 'faire 4 versions : pas_bois_1 à pas_bois_4'], pas_carrelage: ['Un pas sur du carrelage ou de la pierre', .4, 'faire 4 versions'],
  },
  'Papier et cuir': {
    page_tourne: ['Feuilleter un cahier d’écolier', 1, ''], papier_pose: ['Une feuille qu’on pose sur du bois', .5, ''], papier_prend: ['Une feuille qu’on prend et qui plie', .7, ''], papier_etale: ['Une feuille qu’on fait glisser sur une table', .8, ''], cuir_ouvre: ['Couverture de cuir ou étui qu’on ouvre', .8, ''], livre_tire: ['Un vieux livre qu’on tire d’une étagère serrée', .8, ''], miroir_dresse: ['Un petit miroir de bois qu’on dresse', .7, ''],
  },
  'Tissu et rangement': {
    tissu_fouille: ['Une main dans la poche d’un manteau de drap', 1, ''], tissu_souleve: ['Une étoffe qu’on soulève et qui retombe', .9, ''], chiffon: ['Un chiffon sec sur du bois poussiéreux', 1.2, ''], fouille_meuble: ['On passe la main sous un marbre, derrière une glace', 1, ''], fouille_valise: ['On remue du linge et de petits objets dans une valise', 1.2, ''],
    tiroir_ouvre: ['Tiroir de bois un peu dur', 1.2, ''], planche_souleve: ['Un double fond qu’on soulève', .9, ''], valise_ouvre: ['Deux fermoirs, puis le couvercle d’une valise de cuir', 1.6, ''], ecrin: ['Un écrin à bijoux qui s’ouvre', .5, ''], couvercle_pierre: ['Une petite boîte de pierre à charnière', .8, ''], coffret_fer: ['Un coffret de fer lourd qui s’ouvre', 1.4, ''], molettes: ['Des molettes de laiton qui tournent, puis un clic', 1, ''], tubes_carton: ['Des petits tubes de carton qui roulent', .8, ''],
  },
  'Verre, liquides et feu': {
    verre_touche: ['Un verre fin qu’on déplace', .5, ''], verre_couvercle: ['Un couvercle de verre qu’on soulève', .5, ''], lame_verre: ['Une lame de microscope qu’on glisse', .5, ''], vis_microscope: ['Une vis de laiton bien huilée', 1, ''], assiette_tourne: ['Une assiette qu’on tourne sur le bois', .9, ''], cuillere_bol: ['Une cuillère dans un bol de porcelaine', 1.5, ''], bocal_tourne: ['Un gros bocal de verre qu’on tourne', .9, ''], vessie: ['Une peau sèche et ficelée qu’on décolle', 1, 'baudruche ou papier calque mouillé'],
    eau_remue: ['De l’eau remuée dans une marmite de fonte', 1.8, ''], verse_liquide: ['Un liquide versé doucement', 1.6, ''], goutte_verse: ['Trois gouttes dans un verre', 1.2, ''], bulles_verre: ['Un liquide qui bouillonne doucement dans un verre', 2, ''], racle_metal: ['Une spatule au fond d’une marmite', 1.2, ''], racle_verre: ['Une spatule au fond d’un verre', 1, ''], grains: ['Des grains de gomme qu’on trie', 1, 'gros sel sur une pierre'],
    flamme_gaz: ['Une petite flamme de gaz qui souffle', 2.5, ''], allumettes: ['Une boîte d’allumettes qu’on ouvre', .7, ''], braise_gresille: ['Une poudre jetée sur la braise : grésillement', 1.4, ''], cendres: ['Des cendres qu’on écarte au tisonnier', 1.2, ''],
  },
  'Matières et machines': {
    porte_metal: ['Une petite porte de tôle, avec loquet', 1, ''], robinet_gaz: ['Un robinet de cuisinière à gaz qu’on tourne', .8, ''], champignon: ['Un champignon frais qu’on tourne dans la main', .6, ''], brique_souleve: ['Une brique descellée qu’on soulève', 1.3, ''], terre_gratte: ['Une truelle dans la terre meuble', 1.4, ''], ecouteurs: ['Des écouteurs de TSF qu’on prend, puis un souffle radio', 1.6, ''],
    train: ['Un train à vapeur qui prend de la vitesse', 4, 'on glisse le pion de Londres à Stafford'], cheval: ['Une voiture à cheval au trot, sur route', 4, 'de Stafford à Rugeley'], montre: ['Une montre à gousset qu’on ouvre', 1, ''],
  },
}
