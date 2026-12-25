// PARTIE — relie les règles, la mise en scène, l'IA et le réseau. Un seul état fait foi : P.E.
const P = { E: null, mode: null, niveau: "moyen", occupe: false, file: [], attend: 0, jeton: 0 };
const SAUV = "pharmaville.partie";
const monTour = () => P.E && P.E.fini < 0 && P.E.actif === V.moi;
const peutAgir = () => monTour() && !P.occupe && !P.attend;
function sauver() { if (P.mode !== "ia") return; try { P.E.fini >= 0 ? localStorage.removeItem(SAUV) : localStorage.setItem(SAUV, JSON.stringify({ E: P.E, n: P.niveau, h: V.heure, s: _noms.find((k) => SAISONS[k] === SAISON) })); } catch (e) {} }
const lireSauv = () => { try { const s = JSON.parse(localStorage.getItem(SAUV)); return s && s.E && s.E.j[0].ordre.every((id) => CARTES[id]) ? s : null; } catch (e) { return null; } };
function commencer(mode, E, o = {}) {
  P.jeton++; TACHES.clear(); Object.assign(P, { mode, E, occupe: false, file: [], attend: 0 }); V.moi = o.moi || 0; V.heure = o.heure ?? 0.02;
  // en ligne, la saison vient de l'identifiant de la salle : la même pour les deux joueurs
  if (RESEAU.salle) o.saison = _noms[[...RESEAU.salle].reduce((n, c) => n + c.charCodeAt(0), 0) % 4];
  if (o.saison) saison(o.saison); poserVille(E); UI.jeu(); CAM.glx = CAM.glz = 0; CAM.zoom = 1;
  cadrer(E.actif === V.moi ? "moi" : "lui", { vit: 1.6 }); UI.tout(); suite();
}
// applique une action (locale, IA ou demande de l'invité) puis la met en scène
async function executer(a) {
  const ev = JEU.appliquer(P.E, a); if (!ev.length) return false;
  if (P.mode === "hote") RESEAU.publier(P.E, ev);
  sauver(); await montrer(ev); return true;
}
async function montrer(ev) {
  const j = P.jeton; P.occupe = true; UI.tout(); UI.noter(ev);
  await jouerScene(ev); if (j !== P.jeton) return;
  P.occupe = false; P.E.j.forEach((p, i) => { if (V.argent[i] !== p.argent) { V.argent[i] = p.argent; UI.argent(i); } });
  UI.tout(); suite();
}
async function suite() {
  const j = P.jeton, E = P.E;
  if (P.file.length) { const x = P.file.shift(); return x(); }
  if (E.fini >= 0 || P.mode === "invite") return;
  if (REGLAGES.finAuto && E.achats && !(P.mode === "hote" && E.actif !== V.moi)) { P.occupe = true; await attendre(0.25); if (j !== P.jeton) return; P.occupe = false; return void executer({ k: "finir" }); }
  if (P.mode === "hote" && E.achats && REGLAGES.finAuto) return void executer({ k: "finir" });
  if (P.mode === "ia" && E.actif === 1) {
    P.occupe = true; await attendre(REGLAGES.reflexionIA); if (j !== P.jeton) return; P.occupe = false; executer(IA.choisir(E, P.niveau));
  }
}
function agir(a) {
  if (!peutAgir()) return SON.refus();
  const non = JEU.refus(P.E, a); if (non) { SON.refus(); return UI.avis(non); }
  if (P.mode === "invite") { P.attend = 1; UI.tout(); return RESEAU.demander(a).catch(() => { P.attend = 0; UI.avis("Demande non envoyée. Réessayez."); UI.tout(); }); }
  executer(a);
}
function enLigne() {
  RESEAU.ecouter({
    depart() { if (RESEAU.role === "hote") { commencer("hote", JEU.nouvelle()); RESEAU.publier(P.E, []); } else UI.attente("Adversaire trouvé. La ville se prépare…"); },
    demande(a) { // on ne fait confiance ni au tour ni à l'action : les règles décident
      const f = () => { if (P.E.actif === V.moi || JEU.refus(P.E, a)) { RESEAU.publier(P.E, []); return suite(); } executer(a); };
      P.occupe ? P.file.push(f) : f();
    },
    etat(E, ev) {
      const f = () => { P.attend = 0; if (P.mode !== "invite" || !P.E) return commencer("invite", E, { moi: 1 }); P.E = E; if (ev && ev.length) montrer(ev); else { if (!ev) poserVille(E); UI.tout(); if (E.fini >= 0) SCENE.fin({ j: E.fini }); suite(); } };
      P.occupe ? P.file.push(f) : f();
    },
    ferme(m) { if (P.E && P.E.fini >= 0) return; menu(); UI.avis(m, 5); },
  });
}
// ville de démonstration derrière le menu
function menu() {
  P.jeton++; TACHES.clear(); if (RESEAU.role) RESEAU.quitter(); Object.assign(P, { mode: null, occupe: false, file: [], attend: 0 }); V.moi = 0; V.heure = 0.36; VILLE.vider(); DES.forEach((D) => (D.o.visible = false)); PIECES.length = 0;
  const L = Object.keys(CARTES); let g = 5; const r = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (const c of [1, -1]) { for (let i = 0; i < 38; i++) VILLE.construire(c, i < 27 ? L[(i * 11) % 27] : L[(r() * 27) | 0], false); for (const m of MONUMENTS) VILLE.monument(c, m.id, false); }
  P.E = null; CAM.glx = CAM.glz = 0; CAM.zoom = 1; CAM.basBut = 0; cadrer("menu"); UI.menu();
}
