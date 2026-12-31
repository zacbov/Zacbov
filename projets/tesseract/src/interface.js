// INTERFACE — le DOM n'est touché que si le contenu change.
const ecrire = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
let _fin = 0, _etatHud = "";
const annonce = (t) => { ecrire("hMsg", t); _fin = performance.now() + 3000; };
function hud() {
  const A = ici(); if (!A) return;
  const l = loiApres(G.tic), v = G.vise >= 0 ? voisine(G.vise) : null;
  ecrire("hInfo", `Position ${G.salle.join("-")} · Sortie ${[N-1,N-1,N-1].join("-")} · Loi ${LOIS[l].nom} · Bottes ${G.bottes} · Air ${G.air} · Mutation dans ${REGLAGES.mutation - (G.tic % REGLAGES.mutation)}`);
  ecrire("hVise", G.vise < 0 ? "" : !v ? "Trappe condamnée" : G.porte === G.vise ? (G.ouv < 1 ? "La valve tourne…" : "E franchir · F lancer une botte") : "E : ouvrir la trappe");
  const k = [cle(G.salle), G.vise, G.porte, G.ouv >= 1, l, G.pas].join();
  if (k !== _etatHud) {
    _etatHud = k;
    tracer($("hA").getContext("2d"), A.g, 0, 0);
    const lu = v && G.porte === G.vise && G.ouv >= 1; $("hB").hidden = !lu; if (lu) tracer($("hB").getContext("2d"), A.anomalie === "miroir" ? [v.g[1], v.g[0], v.g[2]] : v.g, 0, 0); // glyphes visibles seulement trappe ouverte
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
  c.strokeStyle = "#ff4a3a"; c.lineWidth = 5; for (const i of p.fautes || []) c.strokeRect(294 + i * 64, y + 2, 56, 60);
  c.fillStyle = "#000b"; for (const i of p.f === 2 || p.f === 3 ? [0, 1] : [2]) for (const x of [40, 290]) c.fillRect(x + i * 64 + 2, y + 2, 60, 60);
  c.fillStyle = "#f0ead6"; c.font = "32px monospace"; c.fillText("→", 242, y + 42); if (mort) c.fillText("✕", 500, y + 42);
}
let lois = [];
try { lois = JSON.parse(localStorage.getItem("arete-lois")) || []; } catch (e) {}
// carte en perspective : blanc = vous, gris = visitée, rouge = cadavre vu, vert = sortie
function carte() {
  const c = $("cCarte").getContext("2d"); c.clearRect(0, 0, 560, 300);
  for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
    const s = salleEn([x,y,z], G.tic), vu = G.vues.has(s), moi = cle(G.salle) === [x,y,z].join(), but = x + y + z === 3 * (N - 1);
    c.fillStyle = moi ? "#fff" : but ? "#3fe08f" : vu ? (s.cadavre ? "#e0483a" : "#9aa0a8") : "#ffffff30";
    c.beginPath(); c.arc(280 + (x - z) * 200 / N, 250 + (x + z) * 40 / N - y * 190 / N, moi ? 9 : vu || but ? 7 : 3, 0, 6.3); c.fill();
  }
}
function carnet() {
  if (!$("carnet").hidden) { $("carnet").hidden = true; G.mode = "jeu"; capturer(); return; }
  if (G.mode !== "jeu") return;
  G.mode = "pause"; relacher(); $("carnet").hidden = false; if (document.exitPointerLock) document.exitPointerLock();
  const c = $("cJournal").getContext("2d"); c.clearRect(0, 0, 560, 384);
  carte(); $("cLois").textContent = lois.map((i) => LOIS[i].nom + " : " + TEXTES[i]).join("\n");
  G.journal.slice(-6).forEach((p, i) => passage(c, p, i * 64, p.mort));
}
try { $("cNotes").value = localStorage.getItem("arete-notes") || ""; } catch (e) {}
$("cNotes").addEventListener("input", () => { try { localStorage.setItem("arete-notes", $("cNotes").value); } catch (e) {} });
$("cFermer").addEventListener("click", carnet);
const CLE_F = "arete-fantome";
// OPTIONS du menu Pause, gardées d'une partie à l'autre. « lum » : luminosité de l'image (1 = normale)
const OPT = { volume: REGLAGES.volume, souris: REGLAGES.souris, lum: 1, champ: REGLAGES.champ, secousses: REGLAGES.secousses };
try { Object.assign(OPT, JSON.parse(localStorage.getItem("arete-options"))); } catch (e) {}
function regler() {
  for (const k in OPT) if (k !== "lum") REGLAGES[k] = OPT[k];
  SON.volume(); $("c").style.filter = `brightness(${OPT.lum})`;
  for (const i of document.querySelectorAll("#options input")) { i.value = OPT[i.dataset.r]; i.nextElementSibling.textContent = OPT[i.dataset.r]; }
}
for (const i of document.querySelectorAll("#options input")) i.addEventListener("input", () => { OPT[i.dataset.r] = +i.value; regler(); try { localStorage.setItem("arete-options", JSON.stringify(OPT)); } catch (e) {} });
regler();
$("bMenu").addEventListener("click", () => pause());
function ecran(titre, texte, bouton) {
  if (titre === "Fin") { titre = G.gagne ? "Sorti" : G.cause; texte = `${G.pas} salles franchies.`;
    if (!G.gagne) { const p = G.journal.at(-1); texte += ` ${p.f === 2 || p.f === 3 ? "Écoutille haut/bas : seul le 3e glyphe compte." : "Trappe murale : seuls les glyphes 1 et 2 comptent."} Loi ${LOIS[p.loi].nom} : ${TEXTES[p.loi]} En rouge, les glyphes fautifs.`; passage($("hMort").getContext("2d"), p, 0, true);
      if (!lois.includes(p.loi)) lois.push(p.loi); try { localStorage.setItem("arete-lois", JSON.stringify(lois)); } catch (e) {} }
  }
  if (G.mode === "fin") try { if (G.gagne) localStorage.removeItem(CLE_F); else localStorage.setItem(CLE_F, JSON.stringify({ graine: G.graine, actions: G.actions })); } catch (e) {}
  $("bNeuf").hidden = !(G.mode === "fin" && !G.gagne);
  $("hMort").hidden = !(G.mode === "fin" && !G.gagne);
  $("ecran").hidden = !titre; $("options").hidden = titre !== "Pause"; $("hud").hidden = G.mode === "titre" || titre === "Pause";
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
  else { FX.choc = 0; FX.fondu = 1; CAM.secousse = 0; ECLATS.n = 0; POUSS.n = 0; let F = null; try { F = JSON.parse(localStorage.getItem(CLE_F)); } catch (e) {}
    nouvellePartie(F ? F.graine : ((Math.random() * 1e9) | 0) + 1); CAM.cap = -1.57; CAM.tang = 0;
    if (F) { G.fantome = F; suivre(); if (G.echo) { const d = DIR[G.echo.f]; if (d[1]) CAM.tang = d[1] * 1.2; else CAM.cap = Math.atan2(-d[0], -d[2]); } } _etatHud = ""; }
  ecran(""); capturer();
}
$("eBouton").addEventListener("click", lancer);
$("bNeuf").addEventListener("click", () => { try { localStorage.removeItem(CLE_F); } catch (e) {} lancer(); });
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement) pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
addEventListener("keydown", (e) => {
  if (e.repeat || e.target.tagName === "TEXTAREA") return;
  if (e.code === "KeyE") agir();
  if (e.code === "KeyF") lancerBotte();
  if (e.code === "KeyR") attendre();
  if (e.code === "KeyC") carnet();
  if (e.code === "KeyI") $("perf").hidden = !$("perf").hidden;
  if (e.code === "KeyP" || e.code === "Escape") { if (G.mode === "jeu") pause(); else if (e.code === "KeyP" && G.mode === "pause" && $("carnet").hidden) lancer(); }
});
addEventListener("mousemove", (e) => { if (!document.pointerLockElement && e.buttons & 1 && G.mode === "jeu") { ENT.dx += e.movementX; ENT.dy += e.movementY; } });
