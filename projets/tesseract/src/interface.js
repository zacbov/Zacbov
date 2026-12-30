// INTERFACE — le DOM n'est touché que si le contenu change.
const ecrire = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
let _fin = 0, _etatHud = "";
const annonce = (t) => { ecrire("hMsg", t); _fin = performance.now() + 3000; };
function hud() {
  const A = ici(); if (!A) return;
  const l = loiApres(G.tic), v = G.vise >= 0 ? voisine(G.vise) : null;
  ecrire("hInfo", `Position ${G.salle.join("-")} · Sortie ${[N-1,N-1,N-1].join("-")} · Bottes ${G.bottes} · Mutation dans ${REGLAGES.mutation - (G.tic % REGLAGES.mutation)}`);
  ecrire("hVise", G.vise < 0 ? "" : !v ? "Trappe condamnée" : G.porte === G.vise ? (G.ouv < 1 ? "La valve tourne…" : "E franchir · F lancer une botte") : "E : ouvrir la trappe");
  const k = [cle(G.salle), G.vise, G.porte, G.ouv >= 1, l, G.pas].join();
  if (k !== _etatHud) {
    _etatHud = k;
    tracer($("hA").getContext("2d"), A.g, 0, 0);
    const lu = v && G.porte === G.vise && G.ouv >= 1; $("hB").hidden = !lu; if (lu) tracer($("hB").getContext("2d"), v.g, 0, 0); // glyphes visibles seulement trappe ouverte
    $("hIndice").hidden = !A.indice;
    if (A.indice) passage($("hIndice").getContext("2d"), A.indice, 0, true);
  }
  if (performance.now() > _fin) ecrire("hMsg", "");
}
// une ligne : pastille de la loi, salle quittée, salle visée, croix si mortel
function passage(c, p, y, mort) {
  c.clearRect(0, y, 560, 64);
  c.fillStyle = "#" + LOIS[p.loi].teinte.toString(16).padStart(6, "0"); c.fillRect(4, y + 20, 24, 24);
  c.save(); c.translate(40, y); c.scale(0.5, 0.5); tracer(c, p.a.g, 0, 0, true); c.translate(500, 0); tracer(c, p.b.g, 0, 0, true); c.restore();
  c.fillStyle = "#f0ead6"; c.font = "32px monospace"; c.fillText("→", 242, y + 42); if (mort) c.fillText("✕", 500, y + 42);
}
function carnet() {
  if (!$("carnet").hidden) { $("carnet").hidden = true; G.mode = "jeu"; capturer(); return; }
  if (G.mode !== "jeu") return;
  G.mode = "pause"; relacher(); $("carnet").hidden = false; if (document.exitPointerLock) document.exitPointerLock();
  const c = $("cJournal").getContext("2d"); c.clearRect(0, 0, 560, 384);
  G.journal.slice(-6).forEach((p, i) => passage(c, p, i * 64, p.mort));
}
try { $("cNotes").value = localStorage.getItem("arete-notes") || ""; } catch (e) {}
$("cNotes").addEventListener("input", () => { try { localStorage.setItem("arete-notes", $("cNotes").value); } catch (e) {} });
$("cFermer").addEventListener("click", carnet);
function ecran(titre, texte, bouton) {
  if (titre === "Fin") { titre = G.gagne ? "Sorti" : G.cause; texte = `${G.pas} salles franchies.` + (G.gagne ? "" : ` Loi en cours : ${LOIS[G.journal.at(-1).loi].nom}.`); }
  $("ecran").hidden = !titre; $("hud").hidden = G.mode === "titre";
  if (titre) { ecrire("eTitre", titre); ecrire("eTexte", texte); ecrire("eBouton", bouton); }
}
function pause() {
  if (G.mode !== "jeu") return;
  G.mode = "pause"; relacher(); SON.pause(true);
  if (document.exitPointerLock) document.exitPointerLock();
  ecran("Pause", "", "Reprendre");
}
function lancer() {
  SON.demarre(); SON.pause(false);
  if (G.mode === "pause") G.mode = "jeu";
  else { nouvellePartie(((Math.random() * 1e9) | 0) + 1); CAM.cap = -1.57; CAM.tang = 0; _etatHud = ""; }
  ecran(""); capturer();
}
$("eBouton").addEventListener("click", lancer);
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement) pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
addEventListener("keydown", (e) => {
  if (e.repeat || e.target.tagName === "TEXTAREA") return;
  if (e.code === "KeyE") agir();
  if (e.code === "KeyF") lancerBotte();
  if (e.code === "KeyR") attendre();
  if (e.code === "KeyC") carnet();
  if (e.code === "KeyI") $("perf").hidden = !$("perf").hidden;
  if (e.code === "KeyP") pause();
});
addEventListener("mousemove", (e) => { if (!document.pointerLockElement && e.buttons & 1 && G.mode === "jeu") { ENT.dx += e.movementX; ENT.dy += e.movementY; } });
