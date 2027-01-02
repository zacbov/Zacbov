/* ==================== MIXAGE DES SONS : changez une valeur, enregistrez, rechargez la page ====================
   Vos fichiers du dossier sons/ sont ramenés au même niveau au chargement ; c'est ici que se règle l'équilibre.
   volume : 1 = normal, 0.5 = deux fois plus faible, 0 = muet, 2 = plus fort
   proche : en mètres, distance jusqu'à laquelle le son garde presque toute sa force
   portee : en mètres, au-delà on ne l'entend plus.  0 = son sans distance */
window.MIXAGE = {
  general: {
    egaliser: true,     // true = ramène tous vos fichiers au même niveau. false = les joue tels quels
    distance: 1.8,      // baisse du son avec la distance. 1 = douce, 1.8 = nette, 2.5 = très forte
    murs: 0.4,          // volume restant derrière un mur. 1 = les murs n'arrêtent rien, 0.15 = presque tout
    foule: 2,           // quand tout tire en même temps, efface les sons lointains. 0 = jamais, 4 = beaucoup
    etouffer: 34,       // perte des aigus avec la distance. 15 = très étouffé, 80 = presque pas
    stereo: 0.85,       // écart gauche-droite. 0 = aucun, 1 = total
    vitesse: 340,       // vitesse du son en m/s : le tir lointain arrive en retard. 100000 = sans retard
    arme: 0.8           // volume de votre propre arme
  },
  sons: {
    // Tirs : proche = distance jusqu'à laquelle le son reste à plein volume, portee = distance où il disparaît
    tir_garand:             { volume: 1, proche: 8, portee: 70 },
    tir_kar:                { volume: 1, proche: 8, portee: 70 },
    tir_thompson:           { volume: 1, proche: 8, portee: 70 },
    tir_mp40:               { volume: 1, proche: 8, portee: 70 },
    tir_carabine:           { volume: 1, proche: 8, portee: 70 },
    tir_stg44:              { volume: 1, proche: 8, portee: 70 },
    tir_bar:                { volume: 1, proche: 8, portee: 70 },
    tir_mg42:               { volume: 1, proche: 8, portee: 70 },
    tir_springfield:        { volume: 1, proche: 8, portee: 70 },
    tir_colt:               { volume: 1, proche: 8, portee: 70 },
    tir_luger:              { volume: 1, proche: 8, portee: 70 },
    tir_loin_fusil:         { volume: 1, proche: 13, portee: 130 },
    tir_loin_rafale:        { volume: 1, proche: 13, portee: 130 },
    // Manipulation
    arme_verrou:            { volume: 1, proche: 3, portee: 18 },
    arme_culasse:           { volume: 1, proche: 3, portee: 18 },
    arme_chargeur:          { volume: 1, proche: 3, portee: 18 },
    arme_clic_vide:         { volume: 1, proche: 3, portee: 10 },
    arme_garand_ping:       { volume: 1, proche: 4, portee: 25 },
    arme_changer:           { volume: 1, proche: 3, portee: 10 },
    arme_mg42_pose:         { volume: 1, proche: 3, portee: 18 },
    coup_de_crosse:         { volume: 1, proche: 3, portee: 10 },
    // Grenades
    grenade_goupille:       { volume: 1, proche: 3, portee: 12 },
    grenade_lancer:         { volume: 1, proche: 3, portee: 12 },
    grenade_rebond:         { volume: 1, proche: 3, portee: 22 },
    grenade_explosion:      { volume: 1, proche: 12, portee: 180 },
    explosion_lointaine:    { volume: 1 },
    // Balles
    balle_siffle:           { volume: 1, proche: 5, portee: 20 },
    impact_pierre:          { volume: 1, proche: 3, portee: 28 },
    impact_bois:            { volume: 1, proche: 3, portee: 28 },
    impact_terre:           { volume: 1, proche: 3, portee: 28 },
    impact_metal:           { volume: 1, proche: 3, portee: 28 },
    // Pas
    pas_pierre:             { volume: 1, proche: 3, portee: 20 },
    pas_terre:              { volume: 1, proche: 3, portee: 20 },
    pas_bois:               { volume: 1, proche: 3, portee: 20 },
    // Joueur (sans distance, sauf coup_recu entendu aussi sur les autres)
    coup_recu:              { volume: 1, proche: 4, portee: 30 },
    coup_porte:             { volume: 1 },
    coup_mortel:            { volume: 1 },
    respiration_tension:    { volume: 1 },
    // Ambiances : portee = distance à laquelle on commence à entendre la source
    ambiance_campagne:      { volume: 1 },
    ambiance_feu:           { volume: 1, portee: 26 },
    ambiance_riviere:       { volume: 1, portee: 18 },
    musique_menu:           { volume: 1 },
    ambiance_pluie:         { volume: 1 },
    // Soins et terrain
    bandage:                { volume: 1, proche: 3, portee: 14 },
    arme_mg42_canon:        { volume: 1, proche: 3, portee: 18 },
    souffle_retenu:         { volume: 1 },
    fumigene:               { volume: 1, proche: 5, portee: 45 },
    obus_siffle:            { volume: 1, proche: 12, portee: 100 },
    mur_ecroule:            { volume: 1, proche: 8, portee: 90 },
    orage_tonnerre:         { volume: 1 },
    // Annonces
    point_pris:             { volume: 1 },
    point_perdu:            { volume: 1 },
    victoire:               { volume: 1 },
    defaite:                { volume: 1 },
    // Voix
    voix_us_contact:        { volume: 1, proche: 5, portee: 32 },
    voix_us_recharge:       { volume: 1, proche: 5, portee: 32 },
    voix_us_grenade:        { volume: 1, proche: 5, portee: 32 },
    voix_us_touche:         { volume: 1, proche: 5, portee: 32 },
    voix_us_mort:           { volume: 1, proche: 5, portee: 32 },
    voix_us_infirmier:      { volume: 1, proche: 5, portee: 32 },
    voix_de_infirmier:      { volume: 1, proche: 5, portee: 32 },
    voix_de_contact:        { volume: 1, proche: 5, portee: 32 },
    voix_de_recharge:       { volume: 1, proche: 5, portee: 32 },
    voix_de_grenade:        { volume: 1, proche: 5, portee: 32 },
    voix_de_touche:         { volume: 1, proche: 5, portee: 32 },
    voix_de_mort:           { volume: 1, proche: 5, portee: 32 }
  }
};
