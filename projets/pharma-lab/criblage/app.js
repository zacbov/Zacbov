/* Cellule robotisée de criblage (parcours industrie et recherche).
   Modèle et mouvements : enregistrement de la cellule « Cell assays » d'OpenRSI (di-omics/autonomous-lab-instruments, licence MIT),
   converti en GLB par outils/dio_vers_glb.mjs. Le déroulé (73 s) compresse les attentes réelles (incubations d'une heure, nuit…).
   Cinq cellules (?cellule=cell|small|paint|seq|flow). Mode démonstration : le déroulé joue d'un bout à l'autre, la caméra suit la plaque de poste en poste.
   Mode questions : pause à la fin de chaque étape, une question sur l'appareil ou le geste ; score final. */
import { THREE, charger, creerRendu, carrelage } from '../chimio/scene3d.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

const POSTES = {
  stx220: { court: 'LiCONiC', nom: 'Incubateur automatique', modele: 'LiCONiC STX220', role: "Garde les microplaques à 37 °C, 5 % CO₂ et en atmosphère humide, rangées sur un carrousel. Une porte automatique s'ouvre et une navette sort la plaque demandée pour le bras robotisé." },
  el406: { court: 'EL406', nom: 'Laveur-distributeur', modele: 'BioTek EL406', role: "Distribue le même volume dans chaque puits (cellules, milieu, réactifs) et lave les plaques en aspirant les puits par une rampe d'aiguilles." },
  star: { court: 'STAR', nom: 'Robot pipeteur', modele: 'Hamilton Microlab STAR', role: "Huit canaux de pipetage indépendants, à cônes jetables. Prépare les dilutions en série et transfère les solutions d'une plaque à l'autre sur son plateau (deck)." },
  hotel: { court: 'Hôtel', nom: 'Hôtel noir', modele: 'stockage à l\'abri de la lumière', role: 'Range les plaques pendant les incubations de détection : les réactifs fluorescents craignent la lumière (photoblanchiment).' },
  pherastar: { court: 'PHERAstar', nom: 'Lecteur de microplaques', modele: 'BMG PHERAstar FSX', role: 'Lecteur multimode. Ici en HTRF : fluorescence en temps résolu, lue à 620 et 665 nm ; le rapport 665/620 corrige les variations de volume et de milieu.' },
  lcms: { court: 'LC-MS', nom: 'Chromatographie liquide – spectrométrie de masse', modele: 'LC-MS triple quadripôle', role: 'Sépare puis identifie et dose le peptide resté intact dans le plasma à chaque temps de prélèvement : on en tire sa demi-vie.' },
  cytation10: { court: 'Cytation', nom: 'Lecteur-imageur cellulaire', modele: 'Agilent BioTek Cytation C10', role: "Microscope automatique et lecteur de plaques : photographie chaque puits en plusieurs couleurs." },
  imagexpress: { court: 'ImageXpress', nom: "Système d'imagerie à haut contenu", modele: 'Molecular Devices ImageXpress Confocal', role: "Microscope confocal automatisé : des milliers d'images nettes par plaque, analysées par logiciel cellule par cellule." },
  aviti: { court: 'AVITI', nom: 'Séquenceur', modele: 'Element Biosciences AVITI', role: "Séquenceur de paillasse : lit des centaines de millions de fragments d'ADN en parallèle." },
  nextseq: { court: 'NextSeq', nom: 'Séquenceur', modele: 'Illumina NextSeq 2000', role: "Séquençage par synthèse : à chaque cycle, une base fluorescente est ajoutée puis photographiée sur la cellule de flux." },
  vspin: { court: 'VSpin', nom: 'Centrifugeuse de microplaques', modele: 'Agilent VSpin', role: "Centrifuge les plaques que le bras y dépose : culots de cellules, bulles éliminées." },
  sh800: { court: 'SH800', nom: 'Trieur de cellules', modele: 'Sony SH800S', role: "Cytomètre trieur sur puce : dévie les gouttelettes qui contiennent les cellules voulues." },
  cytoflex: { court: 'CytoFLEX', nom: 'Cytomètre en flux', modele: 'Beckman Coulter CytoFLEX', role: "Fait défiler les cellules une à une devant des lasers et mesure taille, granulosité et fluorescences." },
  bras: { court: 'PF400', nom: 'Bras robotisé sur rail', modele: 'Brooks PreciseFlex 400', role: "Saisit les microplaques par les côtés avec sa pince et les porte d'un appareil à l'autre en glissant le long du rail." },
};
const Q = (q, bon, f1, e1, f2, e2) => ({ q, o: [[bon, 1], [f1, 0, e1], [f2, 0, e2]] });
/* les cinq cellules de l'enregistrement OpenRSI ; étapes en français (temps repris du .json), une question par étape */
const CELLULES = {
  cell: { court: 'Test cellulaire', titre: 'Cellule robotisée de criblage', sous: "Industrie et recherche — suivre une microplaque 384 puits d'un appareil à l'autre : test cellulaire IP-One d'un peptide, puis stabilité plasmatique",
    intro: "Une microplaque de 384 puits va passer d'un appareil à l'autre, portée par un bras robotisé sur rail : ensemencement, incubation, dilutions et ajouts au robot pipeteur, lecture HTRF, puis stabilité du peptide en LC-MS.",
    fin: "La plaque a traversé six appareils sans qu'une main ne la touche : c'est le principe d'une cellule de criblage à haut débit. Les incubations réelles durent des heures ; elles sont ici compressées.",
    etapes: [
  { nom: 'Ensemencer les cellules', poste: 'el406', txt: "Le laveur-distributeur dépose la même suspension de cellules dans les 384 puits de la plaque de test.",
    q: "Pourquoi confier l'ensemencement à un distributeur automatique ?", o: [["Pour avoir le même nombre de cellules dans chaque puits : le signal en dépend", 1], ["Pour stériliser les puits pendant la distribution", 0, "Le distributeur ne stérilise rien : on travaille avec du matériel stérile, sous flux pour les cultures."], ["Parce que les cellules ne supportent pas la micropipette", 0, "Une pipette manuelle convient ; c'est la répétabilité sur 384 puits qui compte."]] },
  { nom: 'Incuber', poste: 'stx220', txt: "Le bras porte la plaque à l'incubateur : les cellules adhèrent et se remettent de la manipulation.",
    q: "Dans quelles conditions l'incubateur garde-t-il des cellules humaines ?", o: [["37 °C, 5 % de CO₂, atmosphère humide", 1], ["4 °C, à l'abri de l'air", 0, "4 °C, c'est le réfrigérateur : les cellules ne s'y divisent pas."], ["25 °C, air ambiant", 0, "Sans CO₂, le milieu tamponné au bicarbonate s'alcalinise."]] },
  { nom: 'Dilution en série', poste: 'star', txt: "Le robot pipeteur prépare une gamme de concentrations du peptide (11 points), de puits en puits.",
    q: "À quoi sert la gamme de dilutions ?", o: [["À tracer une courbe dose-réponse et en tirer la CE50 (ou la CI50)", 1], ["À diluer le peptide pour qu'il ne soit pas toxique", 0, "On cherche justement à couvrir toutes les concentrations, des inefficaces aux maximales."], ["À compter les cellules de chaque puits", 0, "Le comptage n'a rien à voir : la gamme porte sur le peptide."]] },
  { nom: 'Ajouter les peptides', poste: 'star', txt: "Chaque concentration est transférée de la plaque de dilution vers la plaque de cellules.",
    q: "Pourquoi changer de cônes d'une concentration à l'autre ?", o: [["Pour éviter de reporter du peptide d'un puits à l'autre (contamination croisée)", 1], ["Parce qu'un cône ne peut aspirer qu'une fois", 0, "Un cône peut aspirer plusieurs fois ; le problème est ce qui reste dessus."], ["Pour gagner du temps", 0, "Changer de cône prend au contraire du temps."]] },
  { nom: 'Incuber 1 h', poste: 'stx220', txt: "La plaque retourne à l'incubateur : le peptide agit sur son récepteur pendant une heure (accélérée dans le déroulé).",
    q: "Pourquoi l'incubation se fait-elle de nouveau dans l'incubateur ?", o: [["Pour que la réponse cellulaire se produise à 37 °C, dans des conditions physiologiques", 1], ["Pour faire sécher les puits", 0, "Une plaque sèche ne vaudrait plus rien : l'incubateur est humidifié."], ["Pour éliminer le peptide", 0, "Le peptide reste dans le puits ; c'est le temps de contact qui compte."]] },
  { nom: 'Ajouter la détection', poste: 'star', txt: "Le robot ajoute les réactifs HTRF IP-One : un anticorps anti-IP1 marqué et de l'IP1 marquée, qui entrent en compétition avec l'IP1 des cellules.",
    q: "L'IP1 mesurée par le test IP-One témoigne de l'activation…", o: [["d'un récepteur couplé à une protéine Gq (voie de la phospholipase C, IP3 → IP1)", 1], ["d'un canal sodique", 0, "Un canal ionique ne produit pas d'inositol phosphates."], ["de la synthèse d'ADN", 0, "L'IP1 est un second messager, pas un marqueur de prolifération."]] },
  { nom: "Attendre à l'obscurité", poste: 'hotel', txt: "La plaque patiente dans l'hôtel noir pendant que les réactifs de détection s'équilibrent.",
    q: "Pourquoi attendre à l'obscurité ?", o: [["Les fluorophores se dégradent à la lumière (photoblanchiment) et le signal baisserait", 1], ["Pour que les cellules dorment", 0, "Les cellules n'ont pas de rythme jour-nuit utile ici ; ce sont les réactifs qu'on protège."], ["Pour refroidir la plaque", 0, "L'hôtel ne refroidit pas ; il cache de la lumière."]] },
  { nom: 'Lire la plaque', poste: 'pherastar', txt: "Le lecteur excite chaque puits et lit la fluorescence à 620 et 665 nm. Dans ce test par compétition, plus la cellule produit d'IP1, plus le rapport 665/620 baisse.",
    q: "Un agoniste puissant du récepteur donne, en IP-One, un rapport 665/620…", o: [["plus faible : l'IP1 des cellules déplace l'IP1 marquée de l'anticorps", 1], ["plus élevé", 0, "C'est un test par compétition : le signal varie en sens inverse de l'IP1 produite."], ["inchangé", 0, "S'il est inchangé, le peptide n'a pas activé le récepteur."]] },
  { nom: 'Stabilité plasmatique', poste: 'lcms', txt: "Une autre plaque (peptide dans du plasma, plusieurs temps d'incubation) part en LC-MS pour doser le peptide resté intact.",
    q: "Que tire-t-on de cet essai ?", o: [["La demi-vie du peptide dans le plasma (sa résistance aux peptidases)", 1], ["Sa liaison aux protéines plasmatiques", 0, "La liaison se mesure autrement (dialyse à l'équilibre, ultrafiltration)."], ["Son efficacité sur le récepteur", 0, "L'efficacité vient du test cellulaire ; ici on mesure sa dégradation."]] },
] },
  small: { court: 'Petites molécules', titre: 'Criblage de petites molécules', sous: "Recherche — chimiothèque testée sur des cellules : marqueur d'autophagie (vieillissement cellulaire) lu par imagerie automatique",
    intro: "Des cellules reçoivent une gamme de concentrations de chaque molécule d'une chimiothèque ; on marque l'autophagie (le recyclage de leurs propres constituants, qui décline avec l'âge) et on photographie chaque puits.",
    fin: "Chaque puits a donné des images : un logiciel compte les cellules et les points d'autophagie, puis classe les molécules qui la relancent. Les images remplacent ici une simple valeur de fluorescence : c'est le criblage « à haut contenu ».",
    etapes: [
      { nom: 'Ensemencer les cellules', poste: 'el406', txt: "Le laveur-distributeur dépose la même suspension de cellules dans tous les puits.", ...Q("Pourquoi le même nombre de cellules dans chaque puits ?", "Pour que les différences mesurées viennent des molécules, pas du nombre de cellules", "Pour économiser le milieu de culture", "L'économie de milieu n'est pas le but : c'est la comparabilité des puits.", "Parce que le robot ne sait pas faire autrement", "Un distributeur peut varier les volumes ; on choisit l'uniformité.") },
      { nom: 'Incuber', poste: 'stx220', txt: "Les cellules adhèrent au fond des puits dans l'incubateur automatique.", ...Q("Pourquoi laisser les cellules adhérer avant de les traiter ?", "Une cellule adhérente et étalée est en bon état et se photographie bien", "Pour qu'elles meurent avant le traitement", "On veut au contraire des cellules vivantes et en bon état.", "Pour stériliser la plaque", "L'incubateur ne stérilise pas.") },
      { nom: 'Dilution en série', poste: 'star', txt: "Le robot pipeteur prépare une gamme de concentrations de chaque molécule de la chimiothèque.", ...Q("Pourquoi tester plusieurs concentrations dès le criblage ?", "Pour voir un effet dose-dépendant et écarter les faux positifs", "Pour gagner du temps", "Une seule concentration serait plus rapide ; la gamme apporte de l'information.", "Pour que toutes les molécules soient toxiques", "On cherche l'effet, pas la toxicité.") },
      { nom: 'Ajouter les molécules', poste: 'star', txt: "Chaque concentration passe de la plaque de dilution à la plaque de cellules.", ...Q("Que contiennent les puits témoins de la plaque ?", "Le solvant seul (témoin négatif) et un activateur connu de l'autophagie (témoin positif)", "Rien du tout", "Un puits vide ne dit rien sur l'état normal des cellules.", "Uniquement des molécules déjà commercialisées", "Les témoins servent à encadrer le signal, pas à comparer des médicaments.") },
      { nom: 'Incuber', poste: 'stx220', txt: "Retour à l'incubateur : les molécules agissent (plusieurs heures en réalité).", ...Q("Pourquoi une incubation de plusieurs heures ?", "L'autophagie se met en place progressivement après le traitement", "Pour évaporer le solvant", "L'incubateur est humide : on évite justement l'évaporation.", "Pour refroidir les cellules", "On reste à 37 °C.") },
      { nom: "Marquer l'autophagie", poste: 'el406', txt: "Le distributeur ajoute un marqueur fluorescent des autophagosomes et un colorant des noyaux, puis lave.", ...Q("À quoi sert le colorant des noyaux ?", "À compter les cellules et à rapporter le signal d'autophagie à chacune", "À tuer les cellules", "Il marque l'ADN sans servir à tuer.", "À colorer le milieu de culture", "Il entre dans le noyau, pas dans le milieu.") },
      { nom: 'Imager chaque puits', poste: 'cytation10', txt: "Le bras porte la plaque aux imageurs (Cytation, ImageXpress) : plusieurs champs par puits, plusieurs couleurs.", ...Q("Qu'apporte l'image par rapport à un lecteur de fluorescence ?", "On mesure cellule par cellule (nombre de points, forme), pas une moyenne du puits", "Rien, c'est juste plus joli", "L'image donne des mesures par cellule qu'un lecteur ne voit pas.", "On n'a plus besoin de témoins", "Les témoins restent indispensables.") },
    ] },
  paint: { court: 'Cell Painting', titre: 'Cell Painting', sous: "Recherche en oncologie — perturber des cellules cancéreuses et photographier leur « empreinte » morphologique en six colorants",
    intro: "Une bibliothèque de perturbations (molécules, ARN interférents…) est déposée sur des cellules cancéreuses, puis six colorants révèlent noyau, ADN, réticulum, actine, Golgi, membrane et mitochondries. L'image de chaque cellule devient une empreinte.",
    fin: "Des milliers de mesures par cellule (formes, textures, intensités) forment un profil : deux perturbations au profil voisin agissent probablement de la même façon. C'est ainsi qu'on devine le mécanisme d'une molécule inconnue.",
    etapes: [
      { nom: 'Perturber les cellules', poste: 'star', txt: "Le robot pipeteur transfère la bibliothèque de perturbations sur la plaque de cellules.", ...Q("Qu'est-ce qu'une « perturbation » ici ?", "Tout ce qui modifie la cellule : une molécule, un ARN interférent, un gène inactivé", "Une contamination de la plaque", "Une contamination est un accident, pas une condition testée.", "Un choc de température", "Toutes les cellules restent à 37 °C.") },
      { nom: 'Incuber', poste: 'stx220', txt: "La plaque incube (un à deux jours en réalité) pour que la perturbation change la cellule.", ...Q("Pourquoi attendre si longtemps ?", "Les changements de forme et d'organites demandent du temps", "Pour que les cellules se multiplient sans limite", "La durée est choisie pour l'effet, pas pour la prolifération.", "Pour sécher les puits", "Une plaque sèche serait perdue.") },
      { nom: 'Fixer et colorer', poste: 'star', txt: "Fixation (paraformaldéhyde), perméabilisation, puis six colorants qui marquent huit compartiments.", ...Q("Pourquoi fixer les cellules avant la plupart des colorants ?", "Pour figer leur état et laisser entrer les colorants à travers la membrane perméabilisée", "Pour les garder vivantes plus longtemps", "Une cellule fixée est morte : son état est figé.", "Pour augmenter la fluorescence du milieu", "La fixation agit sur les cellules.") },
      { nom: 'Laver', poste: 'star', txt: "Le robot rince les puits pour enlever les colorants non fixés.", ...Q("Pourquoi laver ?", "Le colorant libre ferait un fond fluorescent qui masque les cellules", "Pour décoller les cellules", "On veut au contraire qu'elles restent collées.", "Pour nourrir les cellules", "Elles sont fixées : on ne les nourrit plus.") },
      { nom: 'Images confocales', poste: 'imagexpress', txt: "L'ImageXpress confocal photographie chaque puits dans cinq canaux.", ...Q("Pourquoi un microscope confocal ?", "Il élimine la lumière hors du plan : images nettes des organites", "Il colore les cellules", "Il ne fait que les observer.", "Il compte les puits", "Il image les cellules.") },
    ] },
  seq: { court: 'Séquençage', titre: 'Cellule de séquençage', sous: "Recherche — préparer des banques d'ADN, les contrôler, les regrouper et les séquencer (génome, méthylation, ARN, chromatine)",
    intro: "Des échantillons d'ADN ou d'ARN sont transformés en banques (fragments munis d'adaptateurs et d'un code-barres), dosées, regroupées puis séquencées sur deux séquenceurs.",
    fin: "Les lectures sont triées par code-barres puis alignées : génome entier, méthylation, expression des gènes (ARN-seq) ou ouverture de la chromatine (ATAC-seq), selon la banque préparée.",
    etapes: [
      { nom: 'Préparer les banques', poste: 'star', txt: "Le robot fragmente l'ADN, ajoute les adaptateurs et un code-barres (index) par échantillon.", ...Q("À quoi sert le code-barres de chaque échantillon ?", "À séquencer plusieurs échantillons ensemble puis à retrouver leurs lectures", "À protéger l'ADN de la lumière", "L'index est une courte séquence d'ADN, pas une protection.", "À colorer l'ADN", "Ce n'est pas un colorant.") },
      { nom: 'Contrôler (doser)', poste: 'pherastar', txt: "Le lecteur dose chaque banque par fluorescence (colorant de l'ADN double brin).", ...Q("Pourquoi doser chaque banque ?", "Pour les mélanger en quantités égales et obtenir autant de lectures par échantillon", "Pour vérifier la couleur de l'ADN", "On mesure une quantité.", "Ce n'est pas utile", "Sans dosage, certains échantillons auraient trop peu de lectures.") },
      { nom: 'Regrouper', poste: 'star', txt: "Les banques sont mélangées en proportions égales et chargées dans la cartouche.", ...Q("Pourquoi peut-on mélanger les banques ?", "Grâce aux codes-barres, chaque lecture garde son échantillon d'origine", "Parce que tous les échantillons sont identiques", "Ils sont différents ; les index permettent de les séparer ensuite.", "On ne peut pas", "C'est la pratique courante (multiplexage).") },
      { nom: 'Séquencer', poste: 'nextseq', txt: "Les deux séquenceurs (NextSeq 2000, AVITI) lisent des centaines de millions de fragments.", ...Q("Comment lit-on la séquence sur ces appareils ?", "Base par base : à chaque cycle, un nucléotide fluorescent est ajouté et photographié", "En pesant l'ADN", "La masse ne donne pas l'ordre des bases.", "Par électrophorèse sur gel", "Le gel trie par taille, il ne donne pas la séquence à ce débit.") },
    ] },
  flow: { court: 'Cytométrie', titre: 'Cellule de cytométrie en flux', sous: "Recherche — différenciation dirigée de cellules souches : marquer, analyser et trier les cellules obtenues",
    intro: "Des cellules souches ont été poussées à se différencier. On marque leurs protéines de surface avec des anticorps fluorescents, on mesure chaque cellule et on trie celles qui ont pris le bon chemin.",
    fin: "Le cytomètre a mesuré chaque cellule ; le trieur a isolé la population qui porte les bons marqueurs. On sait quelle proportion des cellules s'est différenciée et on garde les bonnes pour la suite.",
    etapes: [
      { nom: 'Marquer (anticorps)', poste: 'star', txt: "Le robot ajoute des anticorps couplés à des fluorochromes, chacun dirigé contre un marqueur de surface.", ...Q("Pourquoi plusieurs fluorochromes de couleurs différentes ?", "Pour mesurer plusieurs marqueurs à la fois sur la même cellule", "Pour faire joli", "Chaque couleur correspond à un marqueur.", "Pour tuer les cellules non voulues", "Les anticorps marquent, ils ne tuent pas.") },
      { nom: 'Centrifuger', poste: 'vspin', txt: "La centrifugeuse fait tomber les cellules au fond des puits (culot).", ...Q("Pourquoi centrifuger ?", "Pour garder les cellules au fond pendant qu'on retire le liquide et l'anticorps libre", "Pour casser les cellules", "La vitesse est douce : les cellules restent intactes.", "Pour chauffer la plaque", "Elle ne sert pas à chauffer.") },
      { nom: 'Laver', poste: 'star', txt: "Le robot remplace le surnageant par du tampon propre.", ...Q("Que se passerait-il sans lavage ?", "L'anticorps libre augmenterait le bruit de fond fluorescent", "Rien", "Le fond fluorescent gênerait la mesure.", "Les cellules se diviseraient", "Le lavage ne change pas la division.") },
      { nom: 'Analyser et trier', poste: 'cytoflex', txt: "Le CytoFLEX mesure chaque cellule ; le SH800 trie celles qui portent la bonne combinaison de marqueurs.", ...Q("Qu'est-ce que trier, en cytométrie ?", "Séparer physiquement les cellules selon leur fluorescence, une à une", "Ranger les tubes par ordre", "Le tri porte sur les cellules.", "Compter les cellules sans les toucher", "Compter, c'est l'analyse ; trier, c'est les séparer.") },
    ] },
};
const ID = new URLSearchParams(location.search).get('cellule'), CEL = CELLULES[ID] || CELLULES.cell, SHOW = CELLULES[ID] ? ID : 'cell', ETAPES = CEL.etapes;

document.title = CEL.titre; $('header h1').textContent = CEL.titre; $('header .marque p').textContent = CEL.sous; $('#titre').textContent = `Une plaque, ${ETAPES.length} étapes`;
$('#cellules').innerHTML = Object.entries(CELLULES).map(([k, c]) => `<a href="?cellule=${k}"${k === SHOW ? ' class="actif" aria-current="page"' : ''}>${c.court}</a>`).join('');
let R, v, D = null, G = null, mix = null, act = null, duree = 1, t = 0, lecture = false, vitesse = 1, mode = 'demo', etapeCour = -1, score = { bon: 0, n: 0 }, attente = null, suivi = true;
const pins = [];

async function demarrer() {
  R = creerRendu($('#scene')); v = R.vue({ fond: 0xdfe4e0, fov: 34, orbite: true }); R.activer(v);
  const S = v.scene; S.add(new THREE.HemisphereLight(0xfffbf2, 0x6d6a62, 0.95));
  const k = new THREE.DirectionalLight(0xfff4e2, 1.7); k.position.set(-2, 5, 4); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); Object.assign(k.shadow.camera, { left: -4, right: 4, top: 3, bottom: -2, near: 0.5, far: 14 }); k.shadow.bias = -0.0005; S.add(k);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: (() => { const x = carrelage('#cfd3cc', '#c7cbc3', '#b0b5ab', 8); x.repeat.set(14, 8); return x; })(), roughness: 0.85 })); sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0, -0.5); sol.receiveShadow = true; S.add(sol);
  const [g, d] = await Promise.all([charger(`criblage/cellule_${SHOW}.glb`), fetch(new URL(`../modeles/criblage/cellule_${SHOW}.json`, import.meta.url)).then((r) => r.json())]);
  D = d; G = g.scene; G.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); S.add(G);
  mix = new THREE.AnimationMixer(G); act = mix.clipAction(g.animations[0]); act.play(); act.paused = true; duree = g.animations[0].duration;
  D.etapes.forEach((e, i) => { if (ETAPES[i]) Object.assign(ETAPES[i], { t0: e.t0, t1: e.t1 }); });
  /* pastilles : un repère par appareil, plus le bras sur son chariot */
  let chariot = null; G.traverse((o) => { if (!chariot && /^carriage_/.test(o.name)) chariot = o; });
  Object.entries(D.postes).filter(([id]) => POSTES[id]).forEach(([id, p]) => pins.push({ id, pos: () => V3(p.p[0], p.top[1] + 0.08, p.p[2]) }));
  if (chariot) pins.push({ id: 'bras', pos: () => chariot.getWorldPosition(V3(0, 0, 0)).add(V3(0, 1.05, 0)) });
  pins.forEach((q, i) => { const b = document.createElement('button'); b.className = 'pin'; b.innerHTML = `${i + 1}<span class="nm">${POSTES[q.id].nom}</span>`; b.title = POSTES[q.id].modele; b.onclick = () => fichePoste(q.id, true); $('#pins').appendChild(b); q.el = b; });
  v.tick = (dt) => { if (lecture && attente == null) { t = Math.min(duree, t + dt * vitesse); if (t >= duree) { lecture = false; fin(); } } poser(t); placer(); };
  $('#chargement').hidden = true; ensemble(0.01); dessinerEtapes(); accueil();
  window.__cb = { THREE, G, mix, v, get t() { return t; }, aller, ETAPES };
}
function poser(x) { mix.setTime(x); const i = ETAPES.findIndex((e) => x >= e.t0 && x < e.t1); if (i !== etapeCour) changerEtape(i, x); $('#horloge').textContent = horloge(x); if (!$('#frise').matches(':active')) $('#frise').value = Math.round((x / duree) * 1000); }
const horloge = (x) => { const s = Math.floor(x); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} / ${String(Math.floor(duree / 60)).padStart(2, '0')}:${String(Math.floor(duree % 60)).padStart(2, '0')}`; };
function placer() {
  const r = $('#scene').getBoundingClientRect(), cam = v.camera;
  for (const q of pins) { const s = q.pos().project(cam), vis = s.z < 1 && Math.abs(s.x) < 1.02 && Math.abs(s.y) < 1.02; q.el.style.display = vis ? '' : 'none'; q.el.style.left = ((s.x + 1) / 2) * r.width + 'px'; q.el.style.top = ((1 - s.y) / 2) * r.height + 'px'; }
}
/* ---------- caméra ---------- */
const vers = (p, c, d = 1.2) => { const cam = v.camera, o = v.controls, p0 = cam.position.clone(), c0 = o.target.clone(); return R.tween(d, (e) => { cam.position.lerpVectors(p0, p, e); o.target.lerpVectors(c0, c, e); }); };
function ensemble(d = 1.2) { const a = v.camera.aspect || 1.2, k = Math.max(1, 1.25 / a); return vers(V3(0.2, 2.2 + 1.6 * k, -1.4 + 4.6 * k), V3(0, 0.95, -1.5), d); }
function cadrerPoste(id, d = 1.3) {
  if (id === 'bras') return ensemble(d); const p = D.postes[id]; if (!p) return; const c = V3(p.p[0], (p.p[1] + p.top[1]) / 2 + 0.05, p.p[2] + 0.1), k = Math.max(1.5, p.w * 1.7 + p.h * 0.9);   // assez large pour voir le bras qui apporte ou reprend la plaque
  const f = V3(...(p.f || [0, 0, 1])).setY(0).normalize(), cote = V3(f.z, 0, -f.x);   /* face de l'appareil : les postes des murs latéraux regardent vers le centre */
  return vers(c.clone().addScaledVector(f, 1.35 * k).addScaledVector(cote, 0.25 * k).add(V3(0, 0.45 * k, 0)), c, d);
}
/* ---------- étapes ---------- */
function dessinerEtapes() {
  $('#etapes').innerHTML = ETAPES.map((e, i) => `<li data-i="${i}">${e.nom}<small>${POSTES[e.poste].court}</small></li>`).join('');
  $$('#etapes li').forEach((li) => (li.onclick = () => aller(+li.dataset.i)));
}
function changerEtape(i, x) {
  const avant = etapeCour; etapeCour = i; $$('#etapes li').forEach((li, k) => { li.classList.toggle('courant', k === i); li.classList.toggle('fait', k < i || (i < 0 && x >= duree)); });
  if (i < 0) return; const e = ETAPES[i];
  $('#titre').textContent = `${i + 1}. ${e.nom}`; $('#poste').hidden = false; $('#poste').textContent = POSTES[e.poste].modele; $('#poste').style.background = '#2f5f9e';
  $('#texte').innerHTML = `<p>${e.txt}</p><div class="fiche-poste"><b>${POSTES[e.poste].nom}</b> — ${POSTES[e.poste].role}</div>`;
  $('#legende').hidden = false; $('#legende').textContent = `${i + 1}. ${e.nom} — ${POSTES[e.poste].modele}`;
  pins.forEach((q) => q.el.classList.toggle('actif', q.id === e.poste));
  if (suivi && lecture) cadrerPoste(e.poste);
}
function aller(i) { attente = null; t = ETAPES[i].t0 + 0.01; etapeCour = -2; poser(t); cadrerPoste(ETAPES[i].poste); }
/* ---------- questions ---------- */
function question(i) {
  const e = ETAPES[i]; if (e.repondu) return Promise.resolve(); attente = i; lecture = true;
  const box = document.createElement('div'); box.className = 'q-cb'; box.innerHTML = `<p>${e.q}</p><div class="boutons-app"></div>`; $('#texte').appendChild(box);
  const zone = box.querySelector('.boutons-app'); let essais = 0;
  return new Promise((ok) => { e.o.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).forEach(([, [txt, bon, pq]]) => { const b = document.createElement('button'); b.className = 'second'; b.textContent = txt; zone.appendChild(b);
    b.onclick = () => { essais++; if (bon) { [...zone.children].forEach((x) => (x.disabled = true)); b.className = 'bon'; score.n++; if (essais === 1) score.bon++; e.repondu = true; $('#score').textContent = `${score.bon} / ${score.n}`;
        box.insertAdjacentHTML('beforeend', `<p class="exp">✓ ${essais === 1 ? 'Exact.' : 'Oui, finalement.'} ${POSTES[e.poste].nom} : étape suivante.</p>`); setTimeout(() => { attente = null; ok(); }, 1400); }
      else { b.className = 'faux'; b.disabled = true; box.querySelector('.exp-ko')?.remove(); box.insertAdjacentHTML('beforeend', `<p class="exp exp-ko" style="border-color:#b03a2e;background:#fbe9e4">✗ ${pq}</p>`); } }; }); });
}
let surveille = false;
async function boucleQuiz() {   // en mode questions : à la fin de chaque étape, pause et question
  if (surveille) return; surveille = true;
  while (mode === 'quiz') { await R.attendre(0.1); if (!lecture || attente != null) continue; const i = ETAPES.findIndex((e, k) => k === etapeCour && t >= e.t1 - 0.12 && !e.repondu); if (i >= 0) { t = ETAPES[i].t1 - 0.06; poser(t); await question(i); t = ETAPES[i].t1 + 0.01; } }
  surveille = false;
}
function fin() {
  $('#jouer').textContent = '↺ Revoir'; $('#legende').hidden = true; ensemble();
  $('#titre').textContent = 'Fin du déroulé'; $('#poste').hidden = true;
  $('#texte').innerHTML = `<p>${CEL.fin}</p>`
    + (mode === 'quiz' ? `<p class="fiche-poste"><b>Score : ${score.bon} / ${ETAPES.length}</b> bonnes réponses du premier coup.</p>` : '') + credit();
}
const credit = () => `<p class="credit">Cellule, appareils et mouvements enregistrés : OpenRSI, di-omics/autonomous-lab-instruments (licence MIT), simulation sans matériel réel. Conversion en GLB et textes : Laboratoire virtuel.</p>`;
function accueil() {
  $('#texte').innerHTML = `<p>${CEL.intro}</p>
    <p><b>Démonstration</b> : le déroulé joue en entier, la caméra suit la plaque. <b>Avec questions</b> : une pause et une question à la fin de chaque étape.</p><p class="petit">Les pastilles numérotées nomment les appareils ; cliquez-en une pour sa fiche. Cliquez une étape pour y aller.</p>` + credit();
}
function fichePoste(id, cadrer) { const p = POSTES[id]; pins.forEach((q) => q.el.classList.toggle('actif', q.id === id)); if (!lecture) { $('#titre').textContent = p.nom; $('#poste').hidden = false; $('#poste').textContent = p.modele; $('#texte').innerHTML = `<div class="fiche-poste">${p.role}</div>`; } if (cadrer) { suivi = false; cadrerPoste(id); } }

/* ---------- commandes ---------- */
$('#jouer').onclick = () => {
  if (t >= duree) { t = 0; ETAPES.forEach((e) => (e.repondu = false)); score = { bon: 0, n: 0 }; $('#score').textContent = ''; etapeCour = -2; }
  lecture = !lecture; suivi = true; $('#jouer').textContent = lecture ? '⏸ Pause' : '▶ Reprendre'; if (lecture) { const e = ETAPES[Math.max(0, etapeCour)]; cadrerPoste(e.poste); if (mode === 'quiz') boucleQuiz(); }
};
$('#vitesse').onclick = () => { vitesse = vitesse === 1 ? 2 : vitesse === 2 ? 0.5 : 1; $('#vitesse').textContent = `Vitesse ×${String(vitesse).replace('.', ',')}`; };
$('#ensemble').onclick = () => { suivi = false; ensemble(); };
$('#frise').oninput = () => { attente = null; t = ($('#frise').value / 1000) * duree; };
$$('input[name=mode]').forEach((r) => (r.onchange = () => { mode = r.value; $('#score').textContent = mode === 'quiz' ? `${score.bon} / ${score.n}` : ''; if (mode === 'quiz' && lecture) boucleQuiz(); }));
demarrer().catch((e) => { console.error(e); $('#charge').textContent = 'Modèle 3D introuvable : vérifiez que le dossier labo/modeles/criblage/ a bien été déposé.'; });
