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
