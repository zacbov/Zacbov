// Plan du jardinet : huit carrés de culture alignés de part et d'autre d'une allée centrale qui mène au bosquet
// (à l'origine), bassin au fond. Chaque carré porte un thème ; les plantes y sont en deux rangs (hautes au fond,
// basses devant, vu depuis la caméra par défaut qui regarde vers -z). Partagé par garden.js et forest.js
// (la mousse, les petites plantes et les feuilles tombées évitent l'intérieur des carrés).
export const BED_W=12,BED_D=6;
export const BEDS=[
  {cx:-13,cz:-15,label:'Toxiques · cardio & neuro',items:[['napel',2],['lycoctonum',2],['digitale',3],['belladone',1]]},
  {cx:-13,cz:-6,label:'Astéracées & aromatiques',items:[['tournesol',1],['achillee',2],['viperine',2],['bleuet',2],['pissenlit',1]]},
  {cx:-13,cz:3,label:'Aromatiques & condimentaires',items:[['romarin',1],['lavande',3],['thym',2],['bourrache',2]]},
  {cx:-13,cz:12,label:'Renoncules & clématites',items:[['actee',1],['coquelicot',2],['hydraste',2],['sanguinaire',2]]},
  {cx:13,cz:-15,label:'Aromatiques · hautes',items:[['angelique',1],['fenouil',1],['echinacee',2],['molene',1],['pelargonium',2]]},
  {cx:13,cz:-6,label:'Bulbes & vivaces',items:[['florence',2],['dalmatie',2],['aloes',2],['scille',2]]},
  {cx:13,cz:3,label:'Fabacées & émollients',items:[['mimosa',1],['astragale',3],['crotalaire',3]]},
  {cx:13,cz:12,label:'Graminées',items:[['hordeum',4],['paturin',4]]},
  {cx:-14.5,cz:21,label:'Calmantes & digestives',items:[['valeriane',1],['sauge',2],['menthe',2],['camomille',3]]},
  {cx:14.5,cz:21,label:'Cicatrisantes & dépuratives',items:[['ortie',1],['consoude',1],['millepertuis',2],['souci',2],['plantain',3]]},
  {cx:0,cz:21,w:14,label:'Champignons',items:[['amanita',1],['coprinus',1],['morchella',1],['inocybe',1],['ganoderma',1],['lycoperdon',1]]},
  // >>> carrés de Plantes.json (généré par scripts/build_plantes_json.py)
  {cx:-21.75,cz:30,label:"Menthes & ombellifères",items:[['grande_berce',1],['liveche_officinale',1],['carvi',1],['persil_tubereux',1],['ajowan',1],['menthe_buddleia',1],['menthe_marocaine',1],['menthe_chinoise',1],['menthe_glaciale',1],['menthe_citron',1],['menthe_des_champs',1]]},
  {cx:-7.25,cz:30,label:"Lamiacées aromatiques (1/2)",items:[['gattilier',1],['agripaume_orientale',1],['epiaire_des_marais',1],['melisse_officinale',1],['origan_commun',1],['basilic_commun',1],['epiaire_laineuse_de',1],['origan_dictame_de',1]]},
  {cx:7.25,cz:30,label:"Lamiacées aromatiques (2/2)",items:[['verveine_citronnee',1],['shiso',1],['lepechinie_a_fleurs',1],['sauge_caradonna',1],['lavande_aspic',1],['hysope_officinale',1],['calament_nepeta',1]]},
  {cx:21.75,cz:30,label:"Thyms & couvre-sol",items:[['raisin_d_ours',1],['camarine_noire',1],['airelle_rouge',1],['fuchsia_rampant',1],['romarin_rampant',1],['lysimachia_nummulaire',1],['thym_chevelu',1],['thym_a_linalol',1],['thym_luisant',1],['thym_herisse',1],['thym_a_thymol',1],['thym_des_balkans',1],['thym_serpolet',1],['menthe_de_corse',1]]},
  {cx:-21.75,cz:39,label:"Aulx & bulbes",items:[['eremure',1],['poireau_des_vignes',1],['tubereuse',1],['ail_des_vignes',1],['ail_rocambole',1],['ciboule_de_chine',1],['ciboulette',1],['dame_d_onze',1],['safran_cultive',1]]},
  {cx:-7.25,cz:39,label:"Astéracées & armoises",items:[['tanaisie_commune',1],['menthe_coq',1],['estragon_francais',1],['centauree_scabieuse',1],['petasite_officinal',1],['armoise_du_valais',1],['chrysantheme_a_grandes',1],['davana',1],['centauree_blanchatre',1],['pyrethre_de_dalmatie',1],['helichryse_italienne',1]]},
  {cx:7.25,cz:39,label:"Arbustes & baies (1/2)",items:[['rouiou',1],['baie_de_saule',1],['figuier_commun',1],['lentisque',1],['lyciet_de_barbarie',1],['edgeworthia_chrysantha',1],['cognassier_du_japon',1],['symphorine_a_grappes',1],['hydrangea_du_japon',1],['amandier_nain',1],['the_du_labrador',1],['caprier_commun',1]]},
  {cx:21.75,cz:39,label:"Arbustes & baies (2/2)",items:[['morelle_de_faya',1],['plaqueminier_kaki',1],['tasmannia_aromatique',1],['lyciet_de_chine',1],['jasmin_d_hiver',1],['pivoine_en_arbre',1],['rosier_de_damas',1],['dichroa_febrifuge',1],['ephedra_vert',1],['danae_a_feuilles',1],['sarcococca_a_feuilles',1]]},
  {cx:-21.75,cz:48,label:"Toxiques majeures (1/2)",items:[['ferule_commune',1],['lys_de_malabar',1],['anis_etoile_de',1],['veratre_noir',1],['aconit_de_carmichael',1],['pommier_d_amour',1],['actee_rouge',1],['podophylle_americain',1]]},
  {cx:-7.25,cz:48,label:"Toxiques majeures (2/2)",items:[['rhododendron_du_pont',1],['houx_commun',1],['corroyere_du_japon',1],['pieris_du_japon',1],['cigue_aquatique',1],['actee_a_gros',1],['andromede_a_feuilles',1]]},
  {cx:7.25,cz:48,label:"Vivaces diverses (1/3)",items:[['vigne_cultivee',1],['gingembre_de_l',1],['baptisie_australis',1],['grande_oseille',1],['buglosse_officinale',1],['persicaire_odorante',1],['erable_a_sucre',1],['souchet_comestible',1],['tolmie_de_menzies',1],['cochleaire_officinale',1]]},
  {cx:21.75,cz:48,label:"Vivaces diverses (2/3)",items:[['passiflore_bleue',1],['euphorbe_des_garrigues',1],['digitale_a_grandes',1],['coquelourde_des_jardins',1],['dicliptera_suberecta',1],['hetre_commun',1],['savonnier',1],['euphorbe_polychrome',1],['potentille_a_feuilles',1]]},
  {cx:-50.75,cz:30,label:"Vivaces diverses (3/3)",items:[['igname_de_chine',1],['arum_en_corne',1],['lobelie_siphilitique',1],['gingembre_du_japon',1],['cameline_cultivee',1],['camphrier',1],['cerinthe_majeur',1],['flouve_odorante',1],['buglosse_d_alkanet',1]]},
  {cx:-36.25,cz:30,label:"Apiacées (1/2)",items:[['berce_du_caucase',1],['grande_cigue',1],['panais',1],['ammi_eleve',1],['carotte_sauvage',1],['petite_cigue',1],['panicaut_maritime',1],['coriandre',1]]},
  {cx:36.25,cz:30,label:"Apiacées (2/2)",items:[['angelique_des_bois',1],['nanthe_safranee',1],['cerfeuil_sauvage',1],['celeri',1],['persil',1],['centella_asiatique',1],['anis_vert',1]]},
  {cx:50.75,cz:30,label:"Asparagacées",items:[['agave_d_amerique',1],['asperge',1],['yucca_a_filaments',1],['sceau_de_salomon',1],['sceau_de_salomon_2',1],['jacinthe_des_bois',1],['jacinthe_d_orient',1],['muguet',1],['muscari_d_armenie',1]]},
  {cx:-50.75,cz:39,label:"Astéracées (1/2)",items:[['artichaut',1],['armoise_annuelle',1],['grande_bardane',1],['eupatoire_chanvrine',1],['vergerette_du_canada',1],['absinthe',1],['ambroisie_a_feuilles',1],['grindelia',1],['marguerite_commune',1],['arnica_des_montagnes',1],['camomille_romaine',1],['antennaire_dioique',1],['paquerette_vivace',1]]},
  {cx:-36.25,cz:39,label:"Astéracées (2/2)",items:[['aunee',1],['helenie_d_automne',1],['armoise_commune',1],['dahlia',1],['salsifis_cultive',1],['chicoree_sauvage',1],['cosmos_sulfureux',1],['grande_camomille',1],['anthemis_des_teinturiers',1],['senecon_commun',1],['piloselle',1],['tussilage',1]]},
  {cx:36.25,cz:39,label:"Poacées",items:[['mais',1],['seigle',1],['canne_a_sucre',1],['citronnelle_de_madagascar',1],['larmes_de_job',1],['sorgho',1],['ble_tendre',1],['dactyle_agglomere',1],['chiendent_commun',1],['orge_commune',1],['brome_sterile',1],['ray_grass_anglais',1]]},
  {cx:50.75,cz:39,label:"Lamiacées",items:[['agripaume',1],['monarde_ecarlate',1],['sauge_sclaree',1],['orthosiphon',1],['menthe_verte',1],['coleus_de_forskal',1],['lamier_blanc',1],['scutellaire_de_baikal',1],['lierre_terrestre',1],['bugle_rampante',1]]},
  {cx:-50.75,cz:48,label:"Amaryllidacées",items:[['oignon',1],['ail_cultive',1],['lycoris_rouge',1],['ail_des_ours',1],['narcisse_des_poetes',1],['perce_neige',1]]},
  {cx:-36.25,cz:48,label:"Bulbes",items:[['veratre_blanc',1],['laiche_a_epis',1],['lys',1],['tulipe',1],['parisette',1],['dent_de_chien',1],['colchique',1]]},
  {cx:36.25,cz:48,label:"Solanacées",items:[['tabac',1],['tomate',1],['stramoine',1],['pomme_de_terre',1],['jusquiame_noire',1],['coqueret_alkekenge',1],['morelle_noire',1],['mandragore',1]]},
  {cx:50.75,cz:48,label:"Fabacées",items:[['reglisse',1],['melilot_officinal',1],['lupin',1],['soja',1],['luzerne',1],['arachide',1],['trefle_des_pres',1]]},
  {cx:-21.75,cz:57,label:"Renonculacées",items:[['pied_d_alouette_2',1],['ancolie_commune',1],['bouton_d_or',1],['hellebore_fetide',1],['hellebore',1],['populage_des_marais',1],['pied_d_alouette',1],['adonis_printanier',1],['hellebore_noir',1],['anemone_des_bois',1],['pulsatille',1],['hepatique_a_trois',1]]},
  {cx:-7.25,cz:57,label:"Aracées",items:[['alocasia',1],['dieffenbachia',1],['colocasia',1],['spatiphyllum',1],['caladium',1],['arum_d_italie',1],['arum_tachete',1]]},
  {cx:7.25,cz:57,label:"Brassicacées",items:[['pastel_des_teinturiers',1],['raifort',1],['moutarde_noire',1],['radis_noir',1],['monnaie_du_pape',1],['moutarde_blanche',1],['herbe_aux_chantres',1],['roquette_vivace',1],['giroflee_des_murailles',1],['capselle_bourse_a',1],['arabette_de_thalius',1]]},
  {cx:21.75,cz:57,label:"Plantaginacées",items:[['digitale_laineuse',1],['digitale_jaune',1],['linaire_commune',1],['veronique',1],['plantain_des_sables',1],['bacopa',1],['gratiole_officinale',1],['plantain_majeur',1]]},
  {cx:-21.75,cz:66,label:"Vivaces à fleurs en coupe (1/4)",items:[['chanvre',1],['cardere_sauvage',1],['onagre_bisannuelle',1],['gaude',1],['lin_cultive',1],['mauve_sylvestre',1],['saponaire',1],['parietaire',1],['pavot_de_californie',1],['alchemille_commune',1],['cyclamen_pourpre',1],['peyotl',1]]},
  {cx:-7.25,cz:66,label:"Vivaces à fleurs en coupe (2/4)",items:[['raisin_d_amerique',1],['guimauve_officinale',1],['lysimaque_commune',1],['andrographis',1],['pivoine_officinale',1],['aigremoine_eupatoire',1],['compagnon_blanc',1],['ginseng',1],['mimule_tachete',1],['pensee_sauvage',1],['primevere_officinale',1],['asaret_d_europe',1]]},
  {cx:7.25,cz:66,label:"Vivaces à fleurs en coupe (3/4)",items:[['palmier_de_floride',1],['reine_des_pres',1],['scrofulaire_noueuse',1],['nielle_des_bles',1],['coloquinte',1],['grande_chelidoine',1],['harmel',1],['chenopode_bon_henri',1],['acore_gramine',1],['fraisier_des_bois',1],['cyclamen_de_naples',1],['selagine',1]]},
  {cx:21.75,cz:66,label:"Vivaces à fleurs en coupe (4/4)",items:[['harpagophytum',1],['salicaire',1],['pavot_somnifere',1],['fraxinelle',1],['solanacees_parasympatholytiques',1],['illet_des_fleuristes',1],['centranthe_rouge',1],['geranium_herbe_a',1],['primevere_obconique',1],['fraisier_des_indes',1],['violette_odorante',1]]},
  {cx:-21.75,cz:75,label:"Vivaces à cloches",items:[['pachypodium',1],['gentiane_jaune',1],['viperine_de_russie',1],['pervenche_de_madagascar',1],['petite_centauree',1],['petite_pervenche',1]]},
  {cx:-7.25,cz:75,label:"Vivaces à panicules",items:[['renouee_du_japon',1],['rhubarbe_de_chine',1],['rhubarbe',1],['sarrasin',1],['oseille_commune',1]]},
  {cx:7.25,cz:75,label:"Fougères & prêles",items:[['osmonde_royale',1],['fougere_aigle',1],['fougere_femelle',1],['polystic_a_soies',1],['scolopendre',1],['capillaire_de_montpellier',1],['fougere_du_chene',1]]},
  {cx:21.75,cz:75,label:"Mousses, lichens & algues",items:[['laitue_de_mer',1],['polytric_commun',1],['hepatique_des_fontaines',1],['cladonie_poudriere',1],['sphaigne_des_marais',1]]},
  {cx:-50.75,cz:57,label:"Vivaces diverses",items:[['cardamome',1],['cardamome_noire',1],['gingembre',1],['garance_des_teinturiers',1],['euphorbe_epurge',1],['curcuma',1],['euphorbe_des_bois',1],['caille_lait_jaune',1],['gaillet_croisette',1],['asperule_odorante',1],['euphorbe_petit_cypres',1],['euphorbe_reveil_matin',1]]},
  {cx:-36.25,cz:57,label:"Rosacées",items:[['cotoneaster_de_franchet',1],['aubepine',1],['laurier_cerise',1],['buisson_ardent',1],['prunellier',1],['eglantier',1],['ronce',1],['framboisier',1],['cotoneaster_horizontal',1]]},
  {cx:36.25,cz:57,label:"Adoxacées",items:[['sureau_noir',1],['sureau_rouge',1],['viorne_obier',1],['viorne_tin',1],['sureau_noir_aurea',1],['sureau_yeble',1]]},
  {cx:50.75,cz:57,label:"Fabacées",items:[['baguenaudier',1],['genet_d_espagne',1],['amicie',1],['genet_a_balais',1],['rooibos',1],['ajonc_d_europe',1],['coronille_de_valence',1],['sene',1],['genet_des_teinturiers',1]]},
  {cx:-50.75,cz:66,label:"Éricacées",items:[['rhododendron_ferrugineux',1],['callune',1],['bruyere_cendree',1],['canneberge',1],['myrtille',1],['gaultherie_couchee',1]]},
  {cx:-36.25,cz:66,label:"Arbustes à grandes fleurs",items:[['theier',1],['citronnier_epineux',1],['grande_pervenche',1],['santoline_petit_cypres',1],['heliantheme',1]]},
  {cx:36.25,cz:66,label:"Arbustes à baies (1/3)",items:[['eleutherocoque',1],['cornouiller_sanguin',1],['corroyere_a_feuilles',1],['kava',1],['mahonia_faux_houx',1],['bois_joli',1],['millepertuis_androseme',1],['ephedra_a_chatons',1]]},
  {cx:50.75,cz:66,label:"Arbustes à baies (2/3)",items:[['bourdaine',1],['aucuba_du_japon',1],['coca',1],['helwingie_du_japon',1],['chevrefeuille_des_haies',1],['daphne_laureole',1],['fragon',1],['gui',1]]},
  {cx:-50.75,cz:75,label:"Arbustes à baies (3/3)",items:[['troene_commun',1],['epine_vinette',1],['genevrier_sabine',1],['jaborandi',1],['cassis',1],['ashwagandha',1],['ipeca',1]]},
  {cx:-36.25,cz:75,label:"Arbustes à ombelles",items:[['fusain_d_europe',1],['laurier_rose',1],['luculia',1],['geranium_rosat',1],['rue_fetide',1]]},
  {cx:36.25,cz:75,label:"Arbustes divers",items:[['hamamelis_de_virginie',1],['lilas_commun',1],['verveine_citronnelle',1],['croton',1],['lomatia_tinctoria',1],['cotonnier_herbace',1],['sarriette_des_montagnes',1],['germandree_petit_chene',1]]},
  {cx:50.75,cz:75,label:"Lianes (1/4)",items:[['ayahuasca',1],['jasmin_officinal',1],['pothos',1],['abrus',1],['passiflore',1],['sumac_veneneux',1],['bryone_dioique',1],['douce_amere',1],['concombre_d_ane',1]]},
  {cx:-21.75,cz:84,label:"Lianes (2/4)",items:[['clematite_des_haies',1],['chevrefeuille_du_japon',1],['pois_mascate',1],['vigne_vierge_a',1],['poivre_noir',1],['tylophora',1],['tamier_commun',1],['capucine',1],['aristoloche_clematite',1]]},
  {cx:-7.25,cz:84,label:"Lianes (3/4)",items:[['lierre_grimpant',1],['chevrefeuille_des_bois',1],['feve_de_calabar',1],['vigne_vierge_de',1],['salsepareille',1],['griffe_du_chat',1],['guarana',1],['philodendron',1],['chondrodendron',1]]},
  {cx:7.25,cz:84,label:"Lianes (4/4)",items:[['houblon',1],['monstera',1],['glycine_de_chine',1],['vigne_vierge_du',1],['curare',1],['bignone_a_vrilles',1],['glycine_tubereuse',1],['citrouille',1],['liseron_des_champs',1]]},
  {cx:21.75,cz:84,label:"Arbres feuillus (1/5)",items:[['erable_sycomore',1],['kratom',1],['sophora_du_japon',1],['eucalyptus',1],['erable_champetre',1],['cacaoyer',1],['pourghere',1]]},
  {cx:-21.75,cz:93,label:"Arbres feuillus (2/5)",items:[['charme_commun',1],['yohimbe',1],['tilleul_a_grandes',1],['magnolia_officinal',1],['moringa',1],['cytise_faux_ebenier',1],['buis_commun',1]]},
  {cx:-7.25,cz:93,label:"Arbres feuillus (3/5)",items:[['chataignier',1],['ginkgo',1],['parasol_chinois',1],['platane_commun',1],['arbre_a_the',1],['khat',1],['brugmansia',1]]},
  {cx:7.25,cz:93,label:"Arbres feuillus (4/5)",items:[['chene_pedoncule',1],['baumier_du_perou',1],['tilleul_a_petites',1],['peuplier_noir',1],['bigaradier',1],['poivrier_du_sichuan',1]]},
  {cx:21.75,cz:93,label:"Arbres feuillus (5/5)",items:[['quinquina_officinal',1],['robinier_faux_acacia',1],['frene_eleve',1],['camptotheca',1],['oranger_doux',1],['ricin',1]]},
  {cx:-21.75,cz:102,label:"Arbres à fruits (1/4)",items:[['marronnier_d_inde',1],['laurier_sauce',1],['prunier_d_afrique',1],['muscadier',1],['pin_sylvestre',1],['noni',1],['arbousier',1],['rauwolfia',1]]},
  {cx:-7.25,cz:102,label:"Arbres à fruits (2/4)",items:[['margousier',1],['cannelier_du_japon',1],['noix_vomique',1],['giroflier',1],['if_commun',1],['pommier_commun',1],['encens',1],['iboga',1]]},
  {cx:7.25,cz:102,label:"Arbres à fruits (3/4)",items:[['bouleau_verruqueux',1],['murier_noir',1],['cola',1],['noyer_commun',1],['thuya_du_canada',1],['jujubier',1],['cafe_arabica',1],['laurier_jaune',1]]},
  {cx:21.75,cz:102,label:"Arbres à fruits (4/4)",items:[['garcinia',1],['sorbier_des_oiseleurs',1],['mate',1],['bancoulier',1],['olivier',1],['laurier_du_portugal',1],['myrrhe',1]]},
  // <<<
];
for(const b of BEDS){b.w=b.w||BED_W;b.d=BED_D}
// Zones hors carrés (placées à la main dans garden.js) ; `at` = centre pour la caméra du menu.
export const EXTRAS=[
  {label:'Arbres & arbustes',items:['kalmia','noisetier','manioc','gelsemium','piment'],at:[-4,-28]},
  {label:'Fougères & cryptogames',items:['fougere','lycopode','lichen'],at:[0,-22.5]},
  {label:'Plantes de bordure',items:['tribule','arabette','mercuriale','heliotrope'],at:[0,0]},
  {label:'Zone humide (bassin)',items:['roseau','prele','nenuphar','massette','saule'],at:[0,-14]},
  {label:'Autres',items:['rhubarbe','chardon','schisandra','vanille'],at:[2,-10.5]},
];
export const inBed=(x,z,pad=0)=>BEDS.some(b=>Math.abs(x-b.cx)<b.w/2+pad&&Math.abs(z-b.cz)<b.d/2+pad);

// Trajet de la souris : boucle fermée dans les allées (entre les carrés, voie extérieure, derrière le bassin, autour du bosquet).
export const ROUTE=[[0,13],[-4,8.2],[-11,7.6],[-21,7.4],[-21,-.9],[-21,-12],[-21,-21.5],[-11,-21.5],[0,-21],[11,-21.5],[21,-21.5],[21,-12],[21,-.9],[21,7.4],[11,7.6],[4,8.2],[4.5,3.5],[5,-.9],[-5,-.9],[-4.5,3.5]];

// Étendue du sol : englobe tous les carrés avec une marge, et au moins le carré de 70 m d'origine (utilisée par forest.js et la vue d'ensemble).
export const GROUND=(()=>{let x0=-35,x1=35,z0=-35,z1=35;for(const b of BEDS){x0=Math.min(x0,b.cx-b.w/2-8);x1=Math.max(x1,b.cx+b.w/2+8);z1=Math.max(z1,b.cz+b.d/2+8)}return{x0,x1,z0,z1,w:x1-x0,d:z1-z0,cx:(x0+x1)/2,cz:(z0+z1)/2}})();
