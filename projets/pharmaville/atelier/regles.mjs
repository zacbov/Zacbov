// node regles.mjs — joue des milliers de parties IA contre IA et contrôle les règles
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const D = path.dirname(fileURLToPath(import.meta.url)) + "/../src/", lire = (f) => fs.readFileSync(D + f, "utf8");
const { JEU, IA, CARTES, MONUMENTS, REGLAGES } = new Function("location", lire("reglages.js") + lire("cartes.js") + lire("jeu.js") + ";return{JEU,IA,CARTES,MONUMENTS,REGLAGES}")({ search: "" });
let g = 7; JEU.alea = () => (g = (g * 16807) % 2147483647) / 2147483647;
const ok = (c, m) => { if (!c) { console.error("ÉCHEC", m); process.exitCode = 1; } };
for (const [a, b] of [["moyen", "moyen"], ["difficile", "facile"], ["difficile", "moyen"], ["moyen", "facile"]]) {
  let v = [0, 0], T = [], B = 0, bloque = 0;
  for (let i = 0; i < 1500; i++) {
    const E = JEU.nouvelle(); E.actif = i & 1; let n = 0;
    while (E.fini < 0 && n++ < 4000) {
      const s0 = E.j[0].argent + E.j[1].argent, act = IA.choisir(E, E.actif ? b : a), ev = JEU.appliquer(E, act);
      ok(ev.length, "action refusée " + act.k);
      const d = ev.reduce((s, e) => s + (e.k === "gain" ? e.m : e.k === "achat" || e.k === "monument" ? -e.m : 0), 0);
      ok(E.j[0].argent + E.j[1].argent === s0 + d, "l'argent n'est pas conservé");
      ok(E.j.every((p) => p.argent >= 0 && Object.values(p.cartes).reduce((x, y) => x + y) === p.ordre.length), "caisse ou cartes");
      ok(E.boutique.length === 9 && new Set(E.boutique).size === 9 && E.boutique.every((id) => E.stock[id] >= 0), "boutique");
    }
    if (E.fini < 0) bloque++; else v[E.fini]++;
    T.push(E.tour); B = Math.max(B, ...E.j.map((p) => p.ordre.length));
  }
  T.sort((x, y) => x - y); console.log(a, "contre", b, "victoires", v, "| tours médian", T[750], "max", T[1499], "| bâtiments max", B, "| bloquées", bloque);
}
