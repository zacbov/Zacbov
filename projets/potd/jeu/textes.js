// =====================================================================
//  TEXTES — lieux, composants, radio. Tout se modifie ici, sans toucher au reste.
// =====================================================================
// Pour chaque lieu : nom affiché, petite ligne au-dessus, texte du carnet. zones : parties du bâtiment que son tableau électrique rallume (ne pas renommer).
const LIEUX={
  cour:{zones:["cour"],nom:"Cour d’honneur",sur:"4, avenue de l’Observatoire",texte:"L’École supérieure de pharmacie quitte la rue de l’Arbalète et s’installe ici en 1882. Deux statues montent la garde : Vauquelin, qui découvrit le chrome, et Parmentier, pharmacien militaire et avocat de la pomme de terre. Sur la façade, 36 médaillons de savants."},
  arcades:{zones:["arcades"],nom:"Galerie des arcades",sur:"Le long de la cour",texte:"Le passage à l’abri de la pluie. En temps normal, 1 500 à 2 000 étudiants fréquentent la faculté chaque jour. Ce soir, ils sont toujours là."},
  honneur:{zones:["honneur"],nom:"Hall d’honneur",sur:"Entre la cour et le jardin",texte:"Il relie la cour d’honneur au jardin botanique. Aux murs, les peintures d’Albert Besnard ; le long des colonnes, des bustes d’apothicaires."},
  actes:{zones:["actes","escsud"],nom:"Salle des actes",sur:"Au bout du hall d’honneur",texte:"C’est ici que l’on prête serment et que l’on soutient sa thèse. La salle conserve 92 portraits d’apothicaires. Aucun n’a l’air surpris."},
  gromaire:{zones:["gromaire"],nom:"Espace Gromaire",sur:"Galerie Maurice-Marie Janot",texte:"Marcel Gromaire (1892-1971) a donné son nom à ce hall. Le Chimiste, La Zoologie médicale et Les Plantes médicinales occupent le mur sud ; L’Alchimiste et L’Apothicaire leur font face, au nord."},
  parmentier:{zones:["parmentier","couloirsrdc"],nom:"Salle Parmentier",sur:"Rez-de-chaussée, derrière le hall",texte:"Antoine-Augustin Parmentier (1737-1813), pharmacien aux armées, prisonnier en Prusse, y mange des pommes de terre et ne s’en remet pas. Il passera sa vie à convaincre la France d’en faire autant."},
  moissan:{zones:["moissan"],nom:"Amphithéâtre Moissan",sur:"Deux étages de gradins",texte:"Henri Moissan isole le fluor en 1886 ; la même année, il devient professeur de toxicologie à l’École de pharmacie. Prix Nobel de chimie en 1906."},
  guignard:{zones:["guignard","sud"],nom:"Amphithéâtre Guignard",sur:"Côté sud, face à la salle des thèses",texte:"Léon Guignard, botaniste, décrit en 1899 la double fécondation des plantes à fleurs, un an après le Russe Navachine et indépendamment de lui. Il a dirigé l’École de 1900 à 1910."},
  resto:{zones:["resto","restosud"],nom:"Restaurant universitaire",sur:"Le CROUS",texte:"Le seul endroit de la faculté où l’on fait la queue de son plein gré. Le service du soir a mal tourné."},
  etudiants:{zones:["etudiants","escnord"],nom:"Hall des étudiants",sur:"Côté nord",texte:"Quatre grandes peintures de Charles Dufresne, des tables de chêne, des statues en robe. Au fond, la porte de pierre mène à l’amphithéâtre Moissan."},
  galerie:{zones:["galerie","vauquelin"],nom:"Galerie nord",sur:"Le grand escalier Vauquelin",texte:"Un vitrail d’Émile Hirsch éclaire la galerie, un autre le grand escalier (« Corporation des apothicaires et droguistes », Paris, 1884). Sous la volée, la vieille cabine téléphonique n’a plus de tonalité."},
  phi:{zones:["phi"],nom:"Espace PHI",sur:"Aile d’Assas, rez-de-chaussée",texte:"Le long couloir de l’aile d’Assas part d’ici et ne finit jamais. Compte les portes : elles servent toutes."},
  terrasse:{zones:["terrasse"],nom:"Terrasse nord",sur:"Au-dessus du jardin",texte:"Un belvédère un étage au-dessus du jardin, entre le restaurant et le hall des étudiants. Le meilleur endroit pour voir arriver les ennuis."},
  jardin:{zones:["jardin"],nom:"Jardin botanique",sur:"3 436 m² sous la pluie",texte:"Environ 400 espèces, médicinales, tropicales ou franchement toxiques. Il descend du jardin des simples créé en 1628 rue de l’Arbalète. Ses serres ont été refaites en 2001-2002 à l’identique de celles des ateliers Eiffel."},
  ed:{zones:["ed","parking"],nom:"Salles d’ED",sur:"Deuxième sous-sol",texte:"Une plante par porte, de la salle A à la salle S : Digitale, Lotus, Narcisse, Pavot, Ricin… La moitié du tableau noir est toxique. L’autre moitié est au programme."},
  bussy:{zones:["bussy","galamphis"],nom:"Amphithéâtre Bussy",sur:"Sous la cour d’honneur",texte:"Antoine Bussy (1794-1882) publie en 1828 une façon nouvelle de préparer le magnésium. Il est aussi l’un des deux premiers à isoler le béryllium."},
  bourquelot:{zones:["bourquelot"],nom:"Amphithéâtre Bourquelot",sur:"Sous la cour d’honneur",texte:"Émile Bourquelot (1851-1921), pharmacien et professeur, a étudié les glucosides des plantes et appris à les débusquer avec des enzymes."},
  info:{zones:["info"],nom:"Labos bleu et vert",sur:"Salles informatiques et espace Courtois",texte:"Bernard Courtois découvre l’iode fin 1811, dans des cendres d’algues : une vapeur violette s’échappe de sa cuve. Ici, on découvre surtout que l’imprimante n’a plus d’encre."},
  labos18:{zones:["labos18"],nom:"TP 18 et 19",sur:"Premier sous-sol, face au jardin",texte:"Paillasses carrelées, hottes et rince-œil. La blouse est obligatoire. La fuite aussi."},
  assas:{zones:["assas"],nom:"TP 1, 2 et 3",sur:"Aile d’Assas, premier sous-sol",texte:"À côté, les salles Pelletier et Caventou : en 1820, les deux pharmaciens tirent la quinine de l’écorce de quinquina."},
  boudier:{zones:["boudier","couloirboudier"],nom:"Amphi Boudier",sur:"Premier sous-sol",texte:"Émile Boudier (1828-1920), pharmacien à Enghien, a quitté son officine pour les champignons. Ses planches, les Icones mycologicae, sont l’œuvre de sa vie."},
  acip:{zones:["acip"],nom:"TP 50 et 51 et salle Acip",sur:"Premier sous-sol, au milieu de tout",texte:"Le couloir voisin relie tous les amphis du sous-sol : tout le monde y passe, vivant ou non."},
  quinine:{zones:["quinine"],nom:"Salles Quinine et Aspirine",sur:"Premier sous-sol, côté restaurant",texte:"Deux écorces, deux médicaments : le quinquina a donné la quinine, le saule a mis sur la piste de l’aspirine."},
  bolet:{zones:["bolet","sudbas"],nom:"Salles Bolet et Cèpe",sur:"Au ras du jardin",texte:"Le coin de la mycologie. Chaque automne, les pharmaciens y trient les cueillettes des autres et sauvent quelques foies."},
  parasito:{zones:["parasito"],nom:"TP 30",sur:"Premier étage",texte:"Parasites, œufs et larves au microscope. Personne ici n’avait prévu un hôte aussi grand."},
  ctac:{zones:["ctac"],nom:"Couloir des services",sur:"Premier étage",texte:"Bureaux, scolarité, dossiers en trois exemplaires. Même en pleine épidémie, il manque un tampon."},
  cart:{zones:["cart"],nom:"Salle CAR-T",sur:"Deuxième étage",texte:"On prélève les lymphocytes T d’un patient, on leur apprend à reconnaître la tumeur, on les lui rend. L’Europe a autorisé les deux premiers traitements en 2018."},
  labos9:{zones:["labos9"],nom:"TP 9 et 10",sur:"Aile d’Assas, deuxième étage",texte:"Le bout du monde : personne n’y arrive à l’heure. Avantage : on entend venir de loin."},
  musee:{zones:["musee"],nom:"Musée François-Tillequin",sur:"Deuxième étage",texte:"Près de 25 000 échantillons de drogues végétales et animales. Au sens des pharmaciens, évidemment."},
  fialon:{zones:["fialon"],nom:"Galerie des pots",sur:"Salle Fialon, deuxième étage",texte:"Faïences de Nevers, de Rouen, de Delft ou de Savone, du XVIIe au XIXe siècle. Le pharmacien Charles Fialon est l’un des principaux donateurs."},
  labo36:{zones:["labo36","couloir3"],nom:"TP 36",sur:"Troisième étage",texte:"Un étage où l’on ne monte que si l’on y est obligé. Tu y es obligé."},
  labos13:{zones:["labos13"],nom:"TP 13 à 17",sur:"Aile d’Assas, quatrième étage",texte:"Cinq laboratoires d’affilée, tous communicants. Pratique pour un inventaire. Moins pour une poursuite."},
  tp42:{zones:["tp42"],nom:"TP 42",sur:"Quatrième étage",texte:"La circulation interlabo permet de tout traverser sans repasser par le couloir. Les infectés l’ont compris aussi."},
  biblio:{zones:["biblio"],nom:"Bibliothèque",sur:"Salle Dorveaux, quatrième étage",texte:"Paul Dorveaux dirige la bibliothèque de l’École de 1884 à 1922 et participe au lancement de la Société d’histoire de la pharmacie en 1913. Le silence est de rigueur : ils ont l’ouïe fine."},
  tp43:{zones:["tp43","sud2","combles","ailleurs"],nom:"TP 43",sur:"Cinquième étage, sous les toits",texte:"Le point le plus haut. Vue sur le jardin, sur la cour et sur tout ce qui a mal tourné."}
};
// Les cinq composants de l'antidote. px, py : position sur le plan 3D ; niv : étage (0 = 2e sous-sol, 1 = 1er sous-sol, 2 = rez-de-chaussée, 3 = 1er étage…)
const COMPOSANTS={
  quinquina:{nom:"Écorce de quinquina",lieu:"jardin",px:1500,py:1350,niv:1,texte:"En 1820, Pelletier et Caventou en tirent la quinine, contre le paludisme."},
  fluor:{nom:"Fluor de Moissan",lieu:"moissan",px:3275,py:1200,niv:2,texte:"Isolé en 1886 par Henri Moissan, qui enseignait à l’École de pharmacie. Prix Nobel de chimie en 1906."},
  theriaque:{nom:"Thériaque",lieu:"fialon",px:4120,py:1300,niv:4,texte:"Remède antique aux dizaines d’ingrédients, que les apothicaires préparaient en public. Rangée parmi les pots de faïence."},
  codex:{nom:"Codex",lieu:"biblio",px:4700,py:800,niv:6,texte:"Le recueil officiel des préparations. Le premier Codex français paraît en 1818."},
  souche:{nom:"Souche originelle",lieu:"cart",px:2700,py:1250,niv:4,texte:"L’échantillon du patient zéro, sorti de la salle CAR-T. Le Professeur ne s’en sépare jamais."}
};
// Messages reçus à la radio. qui : nom affiché. Pour coller au film, remplacer les noms et les phrases ici.
const RADIO_NOM="PC SÉCURITÉ";
const SCENARIO={
  accroche:"Huit niveaux. Une nuit de pluie. Cinq composants.",
  resume:"L’infection est partie du restaurant universitaire à l’heure du déjeuner. Le soir, sous l’orage, la faculté était perdue. Il reste un seul pharmacien valide : toi. Il faut être ressorti avant l’aube.",
  debut:["Ici le PC sécurité. Le courant est coupé partout et il pleut des cordes. Regarde ton plan, il est à jour.","Ferme les portes derrière toi. Un infecté cogne, mais il ne sait pas tourner une poignée. Si tu te fais oublier, il s’en va.","Rallume des lieux, fouille, puis rejoins une sortie et sonne la cloche. On viendra te chercher."],
  debutCourt:["Te revoilà dedans. Deux sorties sont dégagées, elles sont sur ton plan."],
  premierLieu:"Lumière. Bien joué. Attention, le bruit les attire toujours.",
  composant:"C’est un composant de l’antidote. Sors-le d’ici en un seul morceau, et toi avec.",
  boss:"Mouvement au deuxième étage. C’est lui. C’est le Professeur.",
  bossMort:"Le Professeur est à terre. Prends la souche.",
  noir:"Pas de lumière par ici. Touche T : ta torche. Elle t’éclaire, mais elle te montre aussi.",
  clefTrouvee:"Un passe ! Il n’ouvre qu’une serrure avant de casser. Choisis bien ta porte.",
  porte:"Ils cognent. Écarte-toi des vitres, ne fais pas de bruit, et ils se lasseront.",
  deuxMinutes:"Plus que deux minutes avant l’aube. Rejoins une sortie, maintenant.",
  aube:"Le jour se lève. Ils arrivent tous. SORS DE LÀ !",
  appel:"On arrive. Tiens la position, ne t’éloigne pas de la cloche.",
  finAppel:"Le fourgon est là. Monte !",
  final:"Cinq composants sur cinq. L’antidote est prêt. Demain matin, la faculté rouvrira ses portes."
};
// Ce que l'on trouve dans les trousses, les sacs et les caisses. v : valeur en ECTS, p : fréquence
const BUTIN=[
  {id:"coton",nom:"Coton hydrophile",v:1,p:14},{id:"gelules",nom:"Gélules vides",v:2,p:12},{id:"sirop",nom:"Sirop pour la toux",v:2,p:11},{id:"digitale",nom:"Feuilles de digitale",v:4,p:8},{id:"belladone",nom:"Teinture de belladone",v:4,p:8},{id:"morphine",nom:"Ampoules de morphine",v:6,p:6},{id:"annales",nom:"Annales corrigées",v:7,p:5},{id:"mortier",nom:"Mortier en bronze",v:9,p:4},{id:"pot",nom:"Pot de faïence ancien",v:12,p:3},{id:"microscope",nom:"Microscope en laiton",v:16,p:2},
  {id:"doliprane",nom:"Boîte de paracétamol",v:2,p:12},{id:"badge",nom:"Badge d’étudiant",v:1,p:9},{id:"cafe",nom:"Café soluble de TP",v:3,p:9},{id:"boite_petri",nom:"Boîte de Petri scellée",v:4,p:8},{id:"quinine",nom:"Sulfate de quinine",v:6,p:6},{id:"herbier",nom:"Planche d’herbier",v:8,p:5},{id:"balance",nom:"Trébuchet d’apothicaire",v:10,p:4},{id:"insuline",nom:"Stylos d’insuline",v:9,p:4},{id:"serment",nom:"Serment de Galien encadré",v:13,p:2},{id:"these",nom:"Thèse de 1887 reliée",v:15,p:2},{id:"vaccin",nom:"Caisse de vaccins au frais",v:18,p:1.5}];
// =====================================================================
//  CONTENANTS — tout ce qui se fouille. C'est ici que se règle la générosité du jeu.
//  duree : secondes à tenir E · vide : chances de ne rien trouver (0 à 1) · n : nombre de trouvailles
//  Les autres nombres sont des poids : plus un poids est grand, plus l'objet sort souvent.
//    mun munitions · pans pansement · ether · acetone (feu) · adre adrénaline · reveil (leurre) · plomb (tablier) · cle (passe) · butin · hache · arme
//  taille : largeur, profondeur, hauteur du meuble en mètres (ne pas modifier)
// =====================================================================
const CONTENANTS={
  trousse:{verbe:"Ouvrir la trousse",duree:1,vide:0,n:2,mun:32,pans:34,ether:6,adre:12,butin:16},
  sac:{verbe:"Fouiller le sac",duree:1,vide:0,n:2,mun:36,pans:8,ether:8,acetone:5,adre:5,reveil:9,cle:9,butin:26},
  caisse:{verbe:"Fouiller la caisse",duree:1.3,vide:0,n:3,mun:44,pans:7,ether:12,acetone:12,plomb:4,hache:3,butin:18},
  munitions:{verbe:"Ouvrir la boîte de munitions",duree:1.1,vide:0,n:2,mun:100},
  mallette:{verbe:"Ouvrir la mallette",duree:1.8,vide:0,n:4,mun:42,pans:10,adre:10,acetone:8,plomb:9,arme:12,butin:9},
  coffre:{verbe:"Forcer le coffre de sécurité",duree:3.4,vide:0,n:5,arme1:1,mun:50,plomb:14,adre:12,acetone:10,butin:14},
  armoire:{verbe:"Fouiller l’armoire",nom:"Armoire",duree:1.1,vide:.30,n:1.5,mun:24,pans:15,ether:9,acetone:6,adre:6,reveil:4,plomb:4,cle:5,hache:1.5,arme:.8,butin:27,taille:[1.0,.45,1.95]},
  casiers:{verbe:"Forcer un casier",nom:"Casiers",duree:1.4,vide:.28,n:1.5,mun:26,pans:7,adre:6,reveil:7,cle:8,arme:1,butin:36,taille:[1.2,.46,1.9]},
  frigo:{verbe:"Ouvrir le réfrigérateur",nom:"Réfrigérateur",duree:.8,vide:.35,n:1.4,mun:14,pans:12,adre:24,ether:8,butin:34,taille:[.7,.7,1.85]},
  vitrine:{verbe:"Forcer la vitrine",nom:"Vitrine",duree:1.7,vide:.30,n:1.3,mun:8,ether:5,arme:1.2,butin:72,taille:[1.4,.5,1.8]},
  bureau:{verbe:"Fouiller le bureau",nom:"Bureau",duree:.9,vide:.32,n:1.3,mun:22,pans:9,reveil:10,cle:16,arme:.7,butin:36,taille:[1.5,.75,.76]},
  chariot:{verbe:"Fouiller le chariot",nom:"Chariot",duree:.8,vide:.25,n:1.5,mun:22,pans:28,ether:10,acetone:8,adre:12,butin:16,taille:[.95,.55,.95]},
  cartons:{verbe:"Ouvrir les cartons",nom:"Cartons",duree:1,vide:.35,n:1.5,mun:36,pans:14,acetone:8,reveil:5,plomb:3,butin:26,taille:[.9,.7,.8]},
  etagere:{verbe:"Fouiller l’étagère",nom:"Étagère",duree:1.1,vide:.28,n:1.6,mun:32,pans:14,ether:9,acetone:10,plomb:5,hache:2,arme:.8,butin:22,taille:[1.2,.45,2.0]},
  palette:{verbe:"Fouiller la palette",nom:"Palette",duree:1.4,vide:.15,n:2,mun:46,acetone:12,plomb:6,hache:4,arme:2,butin:20,taille:[1.2,.85,.8]},
  paillasse:{verbe:"Fouiller la paillasse",nom:"Paillasse",duree:1.1,vide:.42,n:1.3,mun:20,pans:10,ether:20,acetone:18,butin:26,taille:[3.0,1.5,.9]},
  hotte:{verbe:"Fouiller sous la hotte",nom:"Hotte",duree:1,vide:.40,n:1.3,mun:14,ether:30,acetone:32,butin:20,taille:[1.5,.85,1.4]},
  distributeur:{verbe:"Forcer le distributeur",nom:"Distributeur",duree:2,vide:.10,n:2,adre:46,pans:4,butin:44,taille:[.95,.85,1.85]},
  poubelle:{verbe:"Fouiller la poubelle",nom:"Poubelle",duree:.6,vide:.62,n:1,mun:26,pans:9,reveil:6,cle:7,butin:44,taille:[.36,.36,.7]}
};
const AMELIORATIONS={
  sac:{nom:"Grande sacoche",texte:"6 places de plus dans le sac.",prix:25},
  blouse:{nom:"Blouse épaisse",texte:"Les coups font 25 % de dégâts en moins.",prix:35},
  semelles:{nom:"Semelles de crêpe",texte:"Tes pas s’entendent deux fois moins loin.",prix:20},
  souffle:{nom:"Pilule de caféine",texte:"Tu cours deux fois plus longtemps.",prix:30},
  mains:{nom:"Mains sûres",texte:"Recharger, soigner et ouvrir prend un tiers de temps en moins.",prix:45}
};
