// CARTES — a : résultats qui activent · i : revenu · c : prix. Valeurs identiques à l'ancienne version.
const CARTES = {
  pharmacie_base: { nom: "Pharmacie", a: [1, 2], i: 1, c: 0, col: "vert", depart: true },
  labo_base: { nom: "Laboratoire", a: [3], i: 1, c: 0, col: "bleu", depart: true },
  hopital: { nom: "Hôpital Cochin", a: [9, 10], i: 3, c: 6, col: "bleu" },
  clinique: { nom: "Clinique privée", a: [5], i: 2, c: 4, col: "bleu" },
  boironelle: { nom: "Buvon", a: [1], i: 1, c: 2, col: "bleu" },
  biogaranne: { nom: "GrandBio", a: [4], i: 2, c: 5, col: "bleu" },
  fabrication: { nom: "Dolpharm", a: [4], i: 3, c: 3, col: "vert" },
  recherche: { nom: "Sanophi", a: [2], i: 5, c: 6, col: "vert" },
  biotech: { nom: "Bo2pharm", a: [11, 12], i: 8, c: 12, col: "vert" },
  startup: { nom: "Startup Biotech", a: [8], i: 4, c: 7, col: "vert" },
  labo_innov: { nom: "Labo d'innovation", a: [5], i: 3, c: 5, col: "vert" },
  centre_essais: { nom: "Centre d'essais cliniques", a: [7], i: 4, c: 6, col: "vert" },
  pharma_vdg: { nom: "Pharmacie du Val-de-Grâce", a: [3], i: 2, c: 4, col: "vert" },
  usine_gerbet: { nom: "Usine Gerbet", a: [9], i: 5, c: 8, col: "vert" },
  grossiste: { nom: "Tidis", a: [7], i: 2, c: 4, col: "rouge" },
  ceropharm: { nom: "Ceropharm", a: [9], i: 3, c: 6, col: "rouge" },
  distributeur: { nom: "Distributeur Allance", a: [5], i: 2, c: 5, col: "rouge" },
  courtier: { nom: "Courtier en médicaments", a: [8], i: 3, c: 5, col: "rouge" },
  centrale: { nom: "Centrale d'achat", a: [4], i: 2, c: 5, col: "rouge" },
  cardinalsante: { nom: "Cordinal Santé", a: [10], i: 3, c: 6, col: "rouge" },
  rachat: { nom: "Rachat d'entreprise", a: [8], i: 5, c: 8, col: "violet" },
  fusion: { nom: "Fusion-acquisition", a: [10], i: 6, c: 10, col: "violet" },
  opa: { nom: "OPA hostile", a: [7], i: 4, c: 7, col: "violet" },
  lobbying: { nom: "Lobbying pharmaceutique", a: [9], i: 5, c: 9, col: "violet" },
  brevet_vol: { nom: "Vol de brevet", a: [6], i: 4, c: 6, col: "violet" },
  espionnage: { nom: "Espionnage industriel", a: [11], i: 7, c: 11, col: "violet" },
  mylanotek: { nom: "Mylène Pharma", a: [12], i: 6, c: 11, col: "violet" },
};
const COULEURS = {
  bleu: { hex: 0x3f82f0, titre: "Pour tous", quand: "à chaque lancer, même celui de l'adversaire" },
  vert: { hex: 0x1fb573, titre: "À votre tour", quand: "à votre tour seulement" },
  rouge: { hex: 0xe5492f, titre: "Prélèvement", quand: "au tour de l'adversaire, pris dans sa caisse" },
  violet: { hex: 0x9350d8, titre: "Offensive", quand: "à votre tour, pris à l'adversaire. Un seul exemplaire" },
};
const MONUMENTS = [
  { id: "gare", nom: "Gare de tri", c: 8, effet: "Vous lancez deux dés." },
  { id: "cc", nom: "Centre commercial", c: 18, effet: "Vos cartes vertes et rouges rapportent 1 € de plus." },
  { id: "parc", nom: "Parc Bien-Être", c: 30, effet: "Un double aux deux dés vous fait rejouer." },
  { id: "radio", nom: "Tour de pharmacovigilance", c: 44, effet: "Vous pouvez relancer les dés une fois par tour." },
];
const POOL = { bleu: [], vert: [], rouge: [], violet: [] };
for (const id in CARTES) if (!CARTES[id].depart) POOL[CARTES[id].col].push(id);
const RAYONS = [["bleu", 2], ["vert", 3], ["rouge", 2], ["violet", 2]]; // cartes de chaque couleur en boutique
// FILIÈRES — chaque bâtiment « source » possédé ajoute 1 € aux cartes « cibles », jusqu'à 3 €
const FILIERES = [
  { nom: "Laboratoires", sources: ["labo_base", "boironelle", "biogaranne"], cibles: ["recherche", "labo_innov"] },
  { nom: "Soins", sources: ["hopital", "clinique"], cibles: ["usine_gerbet", "fabrication"] },
  { nom: "Production", sources: ["biotech", "startup", "centre_essais", "pharma_vdg"], cibles: POOL.rouge },
  { nom: "Distribution", sources: POOL.rouge, cibles: POOL.violet },
];
