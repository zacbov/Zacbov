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
const TEXTES = ["Écart de traits supérieur à 1, ou glyphe brisé vers pointé.", "Somme des traits visés impaire.", "Même nombre de traits sur un même axe.", "Brisé et fermé doivent s'inverser sur chaque axe."];
const FAUX = [(a, b) => Math.abs(a.n - b.n) > 1 || (a.e === 1 && b.e === 2), null, (a, b) => a.n === b.n, (a, b) => (a.e === 1) === (b.e === 1)];
function verdict(A, B, f, loi) {
  const k = f === 2 || f === 3 ? [2] : [0, 1];
  const fautes = loi === 1 ? (k.reduce((s, i) => s + B.g[i].n, 0) % 2 ? k : []) : k.filter((i) => FAUX[loi](A.g[i], B.g[i]));
  if (!fautes.length) return null;
  const e = k.some((i) => B.g[i].e === 1) ? 1 : k.some((i) => B.g[i].e === 2) ? 2 : 0;
  return { e, fautes, nom: e === 1 ? "Pics" : e === 2 ? ["Flammes", "Acide", "Lames"][(B.g[0].n + B.g[2].n) % 3] : "Gaz" };
}
// SALLES QUI GLISSENT : à chaque mutation, une des 4 rangées parallèles (G.rails) avance d'une case
function decaler(p, m, sens) {
  const [a, u, v] = G.rails[m % 4], [b, c] = [0,1,2].filter((i) => i !== a), q = [...p];
  if (q[b] === u && q[c] === v) q[a] = (q[a] + sens + N) % N;
  return q;
}
const rang = (t) => Math.floor(t / REGLAGES.mutation);
function salleEn(p, t) { let q = p; for (let m = rang(t) % (4 * N); m > 0; m--) q = decaler(q, m, -1); return SALLES.get(cle(q)); }
const G = { mode: "titre", salle: [0,0,0], porte: -1, vise: -1, bottes: 0, pas: 0, tic: 0, gagne: false, cause: "", journal: [], solution: [], graine: 1, actions: [], fantome: null, echo: null, trace: -1, corpsIci: false, rails: [], vues: new Set(), air: 0, grimpe: 0, monte: -1, piege: null,
  J: { x:0, z:0, px:0, pz:0, vx:0, vz:0 } };
const EVT = [], dire = (k) => EVT.push(k);
const ici = () => salleEn(G.salle, G.tic);
const dedans = (q) => q.every((v) => v >= 0 && v < N);
const voisine = (f) => { const q = G.salle.map((v, i) => v + DIR[f][i]); return dedans(q) ? salleEn(q, G.tic) : null; };
// cherche un chemin sûr en tenant compte des mutations (parcours en largeur)
function resoudre() {
  const file = [{ p: [0,0,0], t: 0, chemin: [] }], vus = new Set(["0,0,0,0"]);
  for (let i = 0; i < file.length; i++) {
    const { p, t, chemin } = file[i];
    for (let f = 0; f < 6; f++) {
      let q = p.map((v, j) => v + DIR[f][j]);
      if (!dedans(q) || verdict(salleEn(p, t), salleEn(q, t), f, loiApres(t))) continue;
      if (q.every((v) => v === N - 1)) return [...chemin, f];   // on gagne en franchissant, avant tout glissement
      if (rang(t + 1) !== rang(t)) q = decaler(q, rang(t + 1), 1);
      const u = (t + 1) % (4 * N * REGLAGES.mutation), k = cle(q) + "," + u;
      if (!vus.has(k)) { vus.add(k); file.push({ p: q, t: u, chemin: [...chemin, f] }); }
    }
  }
  return null;
}
function nouvellePartie(graine = 1) {
  _gr = graine; EVT.length = 0; Object.assign(G, { graine, actions: [], fantome: null, echo: null, trace: -1, corpsIci: false });
  let chemin = null;
  const axe = (alea() * 3) | 0, pris = new Set();
  while (pris.size < 4) pris.add(((alea() * N) | 0) + "," + ((alea() * N) | 0));
  G.rails = [...pris].map((k) => [axe, ...k.split(",").map(Number)]);
  while (!chemin) {                                   // on recommence tant que la sortie est inaccessible
    SALLES.clear();
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++)
      SALLES.set([x,y,z].join(","), { cadavre: alea() < REGLAGES.cadavres,
        g: [0,1,2].map(() => { const r = alea(); return { n: 1 + ((alea() * 5) | 0), e: r < 0.5 ? 0 : r < 0.8 ? 1 : 2 }; }) });
    chemin = resoudre();
  }
  const toutes = [...SALLES.values()];
  toutes.forEach((s, i) => { s.teinte = (alea() * 5) | 0;
    s.anomalie = i && alea() < REGLAGES.anomalies ? ["apesanteur", "inversee", "lourde", "miroir"][(alea() * 4) | 0] : ""; });
  for (const s of toutes) {                           // indice : un passage qui a tué ce prisonnier
    const loi = (alea() * 4) | 0;
    for (let i = 0; i < 50 && s.cadavre && !s.indice; i++) { const B = toutes[(alea() * toutes.length) | 0]; if (verdict(s, B, 0, loi)) s.indice = { loi, a: s, b: B }; }
  }
  const d = SALLES.get("0,0,0"), ex = toutes.find((B) => verdict(d, B, 0, 0));   // la 1re salle enseigne la loi de départ
  if (ex) { d.cadavre = true; d.indice = { loi: 0, a: d, b: ex, fautes: verdict(d, ex, 0, 0).fautes }; }
  Object.assign(G, { mode: "jeu", salle: [0,0,0], porte: -1, vise: -1, bottes: REGLAGES.bottes, pas: 0, tic: 0, gagne: false, cause: "", journal: [], solution: chemin, vues: new Set([d]), air: REGLAGES.attentes, grimpe: 0, monte: -1, piege: null });
  Object.assign(G.J, { x:0, z:0, px:0, pz:0, vx:0, vz:0 });
}
function viser(cap, tang) {
  const o = [G.J.x, REGLAGES.yeux - DEMI, G.J.z], d = [-Math.sin(cap) * Math.cos(tang), Math.sin(tang), -Math.cos(cap) * Math.cos(tang)];
  let t = 1e9, a = 0;
  for (let i = 0; i < 3; i++) { if (!d[i]) continue; const u = (Math.sign(d[i]) * DEMI - o[i]) / d[i]; if (u < t) { t = u; a = i; } }
  G.vise = [0,1,2].every((i) => i === a || Math.abs(o[i] + d[i] * t) <= 1.5) ? a * 2 + (d[a] < 0 ? 1 : 0) : -1;
}
function avancerCube() { const m = rang(G.tic); G.tic++; if (rang(G.tic) !== m) { G.porte = -1; G.salle = decaler(G.salle, rang(G.tic), 1); dire("mutation"); } }
function agir() {                                    // E : ouvrir, puis franchir
  const f = G.vise; if (G.mode !== "jeu" || f < 0 || G.grimpe || G.piege) return;
  const B = voisine(f); if (!B) return dire("bloque");
  if (G.porte !== f) { G.porte = f; G.ouv = 0; G.echo = null; return dire("porte"); }
  if (G.ouv < 1) return;
  G.monte = f; G.grimpe = 0.001; dire("grimpe");
}
// FANTÔME : rejoue la partie précédente tant que vous suivez le même chemin (-1 = il a attendu)
function suivre() {
  const F = G.fantome, n = G.actions.length; G.echo = null; G.trace = -1;
  if (!F || n >= F.actions.length || G.actions.some((a, i) => a !== F.actions[i])) return;
  const a = F.actions[n]; if (a < 0) return dire("echoAttente");
  G.echo = { f: a, t: 0 }; if (n === F.actions.length - 1) G.trace = a;
}
function franchir() {
  const f = G.monte, B = voisine(f), A = ici(), loi = loiApres(G.tic), v = verdict(A, B, f, loi);
  G.grimpe = 0; G.corpsIci = G.trace === f; G.actions.push(f); G.echo = null; G.trace = -1; G.journal.push({ a: A, b: B, f, loi, mort: !!v, fautes: v ? v.fautes : [] });
  G.salle = G.salle.map((x, i) => x + DIR[f][i]); G.pas++; G.porte = -1; G.vues.add(B);
  const J = G.J; J.x = J.px = -DIR[f][0] * 6; J.z = J.pz = -DIR[f][2] * 6; J.vx = J.vz = 0;
  if (v) { G.piege = { nom: v.nom, t: 0 }; G.cause = v.nom; dire("mort"); }
  else if (G.salle.every((x) => x === N - 1)) { G.mode = "fin"; G.gagne = true; dire("sortie"); }
  else { dire("passe"); avancerCube(); suivre(); }
}
// F : la botte ne déclenche que les pièges à pression (glyphe brisé) ; les autres attendent un poids humain
function lancerBotte() {
  if (G.mode !== "jeu" || G.porte < 0 || G.ouv < 1 || G.grimpe || G.bottes <= 0) return;
  G.bottes--; const v = verdict(ici(), voisine(G.porte), G.porte, loiApres(G.tic)); dire(v && v.e === 1 ? "piege" : "calme");
}
function attendre() { if (G.mode !== "jeu" || G.grimpe || G.piege) return; if (G.air <= 0) return dire("vide"); G.air--; G.porte = -1; dire("attente"); G.actions.push(-1); avancerCube(); suivre(); }
function pas(dt, ex, ey, cap) {
  if (G.echo) G.echo.t += dt;
  if (G.piege) { const gaz = G.piege.nom === "Gaz"; if ((G.piege.t += dt) > (gaz ? REGLAGES.gazDuree : 2.8)) G.mode = "fin"; if (!gaz) return; }   // le gaz ne fige pas : on ne sait pas encore
  if (G.grimpe) { if ((G.grimpe += dt / REGLAGES.montee) >= 1) franchir(); return; }
  const an = ici().anomalie;                          // effets des salles étranges sur la marche
  if (an === "miroir") ex = -ex; if (an === "lourde") { ex *= 0.5; ey *= 0.5; } if (an === "apesanteur") { ex *= 0.7; ey *= 0.7; }
  const J = G.J, s = Math.sin(cap), c = Math.cos(cap), V = REGLAGES.vitesse, k = 1 - Math.exp(-14 * dt);
  J.px = J.x; J.pz = J.z;
  if (G.porte >= 0) G.ouv = Math.min(1, G.ouv + dt / REGLAGES.ouverture);
  J.vx += ((-s * ey + c * ex) * V - J.vx) * k; J.vz += ((-c * ey - s * ex) * V - J.vz) * k;
  J.x = Math.max(-DEMI + 0.4, Math.min(DEMI - 0.4, J.x + J.vx * dt)); J.z = Math.max(-DEMI + 0.4, Math.min(DEMI - 0.4, J.z + J.vz * dt));
}
