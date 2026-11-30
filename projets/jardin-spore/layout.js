// Plan du jardinet : huit carrés de culture alignés de part et d'autre d'une allée centrale qui mène au bosquet
// (à l'origine), bassin au fond. Chaque carré porte un thème ; les plantes y sont en deux rangs (hautes au fond,
// basses devant, vu depuis la caméra par défaut qui regarde vers -z). Partagé par garden.js et forest.js
// (la mousse, les petites plantes et les feuilles tombées évitent l'intérieur des carrés).
export const BED_W=12,BED_D=6;
export const BEDS=[
  {cx:-13,cz:-15,label:'Renonculacées',items:[['napel',2],['lycoctonum',2],['actee',1],['hydraste',1],['sanguinaire',2]],low:'lichen'},
  {cx:-13,cz:-6,label:'Composées',items:[['achillee',2],['bleuet',2],['coquelicot',2],['echinacee',2]],low:'tribule'},
  {cx:-13,cz:3,label:'Aromatiques',items:[['romarin',1],['marrube',2],['lavande',3],['thym',2]],low:'arabette'},
  {cx:-13,cz:12,label:'Bordure fleurie',items:[['digitale',2],['molene',1],['bourrache',2],['pelargonium',3]],low:'lycopode'},
  {cx:13,cz:-15,label:'Grandes simples',items:[['tournesol',1],['angelique',1],['fenouil',1],['rhubarbe',1],['chardon',2],['bleuet',1]],low:'paturin'},
  {cx:13,cz:-6,label:'Iris et bulbes',items:[['florence',2],['dalmatie',2],['aloes',2],['scille',2]],low:'mercuriale'},
  {cx:13,cz:3,label:'Prairie',items:[['viperine',2],['astragale',2],['crotalaire',2],['rhodiole',2]],low:'heliotrope'},
  {cx:13,cz:12,label:'Potager',items:[['piment',2],['hordeum',3],['achillee',1]],low:'pissenlit'},
];
for(const b of BEDS){b.w=BED_W;b.d=BED_D}
export const inBed=(x,z,pad=0)=>BEDS.some(b=>Math.abs(x-b.cx)<b.w/2+pad&&Math.abs(z-b.cz)<b.d/2+pad);

// Trajet de la souris : boucle fermée dans les allées (entre les carrés, voie extérieure, derrière le bassin, autour du bosquet).
export const ROUTE=[[0,13],[-4,8.2],[-11,7.6],[-21,7.4],[-21,-.9],[-21,-12],[-21,-21.5],[-11,-21.5],[0,-21],[11,-21.5],[21,-21.5],[21,-12],[21,-.9],[21,7.4],[11,7.6],[4,8.2],[4.5,3.5],[5,-.9],[-5,-.9],[-4.5,3.5]];
