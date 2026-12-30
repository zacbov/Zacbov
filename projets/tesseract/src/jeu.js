// JEU — logique seule. Faces : 0 +x, 1 -x, 2 haut, 3 bas, 4 +z, 5 -z. Glyphe : {n: 1 à 5 traits, e: 0 fermé, 1 brisé, 2 pointé}
let _gr = 1;
const alea = () => (_gr = (_gr * 16807) % 2147483647) / 2147483647;
const DIR = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
// DEMI : demi-largeur d'une pièce. 7.5 m = 5 trappes de 3 m ; garder cette valeur avec le découpage des murs
const DEMI = 7.5;
const N = REGLAGES.grille, SALLES = new Map(), cle = (p) => p.join(",");
// LOIS : modifier "interdit" change la règle ; a, b = glyphes comparés (salle quittée, salle visée)
const LOIS = [
  { nom: "Différentielle", teinte: 0x6fae8f, interdit: (a, b) => a.some((g, i) => Math.abs(g.n - b[i].n) > 1 || (g.e === 1 && b[i].e === 2)) },
  { nom: "Addition", teinte: 0xc8d4e0, interdit: (a, b) => b.reduce((s, g) => s + g.n, 0) % 2 === 1 },
  { nom: "Opposition", teinte: 0xd0453a, interdit: (a, b) => a.some((g, i) => g.n === b[i].n) },
  { nom: "Symétrie", teinte: 0xd9962f, interdit: (a, b) => a.some((g, i) => (g.e === 1) === (b[i].e === 1)) },
];
const loiApres = (t) => Math.floor(t / REGLAGES.mutation) % 4;
// trappes horizontales : glyphes X et Y ; écoutilles haut/bas : glyphe Z
function verdict(A, B, f, loi) {
  const k = f === 2 || f === 3 ? [2] : [0, 1], b = k.map((i) => B.g[i]);
  if (!LOIS[loi].interdit(k.map((i) => A.g[i]), b)) return null;
  const e = b.some((g) => g.e === 1) ? 1 : b.some((g) => g.e === 2) ? 2 : 0;
  const nom = e === 1 ? "Pics" : e === 2 ? ["Flammes", "Acide", "Lames"][(B.g[0].n + B.g[2].n) % 3] : "Gaz";
  return { e, nom };
}
const G = { mode: "titre", salle: [0,0,0], porte: -1, vise: -1, bottes: 0, pas: 0, tic: 0, gagne: false, cause: "", journal: [], solution: [],
  J: { x:0, z:0, px:0, pz:0, vx:0, vz:0 } };
const EVT = [], dire = (k) => EVT.push(k);
const ici = () => SALLES.get(cle(G.salle));
const voisine = (f) => SALLES.get(cle(G.salle.map((v, i) => v + DIR[f][i]))) || null;
// cherche un chemin sûr en tenant compte des mutations (parcours en largeur)
function resoudre() {
  const file = [{ p: [0,0,0], t: 0, chemin: [] }], vus = new Set(["0,0,0,0"]);
  for (let i = 0; i < file.length; i++) {
    const { p, t, chemin } = file[i];
    if (p.every((v) => v === N - 1)) return chemin;
    for (let f = 0; f < 6; f++) {
      const q = p.map((v, j) => v + DIR[f][j]), B = SALLES.get(cle(q));
      const u = (t + 1) % (4 * REGLAGES.mutation), k = cle(q) + "," + u;
      if (!B || vus.has(k) || verdict(SALLES.get(cle(p)), B, f, loiApres(t))) continue;
      vus.add(k); file.push({ p: q, t: u, chemin: [...chemin, f] });
    }
  }
  return null;
}
function nouvellePartie(graine = 1) {
  _gr = graine; EVT.length = 0;
  let chemin = null;
  while (!chemin) {                                   // on recommence tant que la sortie est inaccessible
    SALLES.clear();
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++)
      SALLES.set([x,y,z].join(","), { cadavre: alea() < REGLAGES.cadavres,
        g: [0,1,2].map(() => { const r = alea(); return { n: 1 + ((alea() * 5) | 0), e: r < 0.5 ? 0 : r < 0.8 ? 1 : 2 }; }) });
    chemin = resoudre();
  }
  const toutes = [...SALLES.values()];
  for (const s of toutes) {                           // indice : un passage qui a tué ce prisonnier
    const loi = (alea() * 4) | 0;
    for (let i = 0; i < 50 && s.cadavre && !s.indice; i++) { const B = toutes[(alea() * toutes.length) | 0]; if (verdict(s, B, 0, loi)) s.indice = { loi, a: s, b: B }; }
  }
  SALLES.get("0,0,0").cadavre = !!SALLES.get("0,0,0").indice;
  Object.assign(G, { mode: "jeu", salle: [0,0,0], porte: -1, vise: -1, bottes: REGLAGES.bottes, pas: 0, tic: 0, gagne: false, cause: "", journal: [], solution: chemin });
  Object.assign(G.J, { x:0, z:0, px:0, pz:0, vx:0, vz:0 });
}
function viser(cap, tang) {
  const o = [G.J.x, REGLAGES.yeux - DEMI, G.J.z], d = [-Math.sin(cap) * Math.cos(tang), Math.sin(tang), -Math.cos(cap) * Math.cos(tang)];
  let t = 1e9, a = 0;
  for (let i = 0; i < 3; i++) { if (!d[i]) continue; const u = (Math.sign(d[i]) * DEMI - o[i]) / d[i]; if (u < t) { t = u; a = i; } }
  G.vise = [0,1,2].every((i) => i === a || Math.abs(o[i] + d[i] * t) <= 1.5) ? a * 2 + (d[a] < 0 ? 1 : 0) : -1;
}
function avancerCube() { const l = loiApres(G.tic); G.tic++; if (loiApres(G.tic) !== l) dire("mutation"); }
function agir() {                                    // E : ouvrir, puis franchir
  const f = G.vise; if (G.mode !== "jeu" || f < 0) return;
  const B = voisine(f); if (!B) return dire("bloque");
  if (G.porte !== f) { G.porte = f; G.ouv = 0; return dire("porte"); }
  if (G.ouv < 1) return;
  const A = ici(), loi = loiApres(G.tic), v = verdict(A, B, f, loi);
  G.journal.push({ a: A, b: B, f, loi, mort: !!v }); 
  G.salle = G.salle.map((x, i) => x + DIR[f][i]); G.pas++; G.porte = -1;
  const J = G.J; J.x = J.px = -DIR[f][0] * 6; J.z = J.pz = -DIR[f][2] * 6; J.vx = J.vz = 0;
  if (v) { G.mode = "fin"; G.cause = v.nom; dire("mort"); }
  else if (G.salle.every((x) => x === N - 1)) { G.mode = "fin"; G.gagne = true; dire("sortie"); }
  else { dire("passe"); avancerCube(); }
}
// F : la botte ne déclenche que les pièges à pression (glyphe brisé) ; les autres attendent un poids humain
function lancerBotte() {
  if (G.mode !== "jeu" || G.porte < 0 || G.ouv < 1 || G.bottes <= 0) return;
  G.bottes--; const v = verdict(ici(), voisine(G.porte), G.porte, loiApres(G.tic)); dire(v && v.e === 1 ? "piege" : "calme");
}
function attendre() { if (G.mode !== "jeu") return; G.porte = -1; avancerCube(); dire("attente"); }  // R : évite tout blocage
function pas(dt, ex, ey, cap) {
  const J = G.J, s = Math.sin(cap), c = Math.cos(cap), V = REGLAGES.vitesse, k = 1 - Math.exp(-14 * dt);
  J.px = J.x; J.pz = J.z;
  if (G.porte >= 0) G.ouv = Math.min(1, G.ouv + dt / REGLAGES.ouverture);
  J.vx += ((-s * ey + c * ex) * V - J.vx) * k; J.vz += ((-c * ey - s * ex) * V - J.vz) * k;
  J.x = Math.max(-DEMI + 0.4, Math.min(DEMI - 0.4, J.x + J.vx * dt)); J.z = Math.max(-DEMI + 0.4, Math.min(DEMI - 0.4, J.z + J.vz * dt));
}
