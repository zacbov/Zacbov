// INTERFACE — plaques, piste des dés, boutique, menus. Le DOM n'est réécrit que lorsque l'état change.
const UI = {}, ic = (n) => `<svg><use href="#i-${n}"/></svg>`, hex = (n) => "#" + n.toString(16).padStart(6, "0"), VAR = { bleu: "--bleu", vert: "--vert", rouge: "--rouge", violet: "--violet" };
const nums = (a) => (a.length > 1 ? `${a[0]}–${a[a.length - 1]}` : a[0]), ou = (a) => a.join(" ou "), PCT = (x) => `${Math.round(x * 100)} %`;
let ongl = "cartes", ouvert = false, choisie = null, neuves = new Set(), _fg = 0;
const nomDe = (j) => (P.mode === "ia" ? (j ? `IA ${{ facile: "facile", moyen: "moyenne", difficile: "difficile" }[P.niveau]}` : "Vous") : j === V.moi ? "Vous" : "Adversaire");
function effet(id, p) {
  const c = CARTES[id], m = p ? JEU.revenu(id, p) : c.i, q = ou(c.a);
  return { bleu: `Un ${q} sort, chez vous ou en face : la banque vous verse ${m} €.`, vert: `Vous faites ${q} : la banque vous verse ${m} €.`, rouge: `L'adversaire fait ${q} : vous lui prenez ${m} €.`, violet: `Vous faites ${q} : vous prenez ${m} € à l'adversaire. Un seul exemplaire.` }[c.col];
}
// ── plaques
function plaque(j) {
  const p = P.E.j[j], el = $("pl" + (j === V.moi ? 0 : 1)), n = JEU.nbDes(p);
  el.className = "plaque" + (j === V.moi ? "" : " droite") + (P.E.actif === j && P.E.fini < 0 ? " actif" : "");
  el.innerHTML = `<div class="l1"><div class="ava">${ic(j === V.moi ? "moi" : P.mode === "ia" ? "robot" : "humain")}</div><div class="nom"><b>${nomDe(j)}</b><small>${p.ordre.length} bât. · ${n} dé${n > 1 ? "s" : ""}</small></div><div class="eur" id="e${j}">${V.argent[j]} €</div></div>
    <div class="mons">${MONUMENTS.map((m) => { const f = p.monuments.includes(m.id), ok = !f && j === V.moi && peutAgir() && !JEU.refus(P.E, { k: "monument", id: m.id }); return `<button class="mon${f ? " fait" : ok ? " possible" : ""}" style="--k:${hex(MCOL[m.id])}" data-m="${m.id}" title="${m.nom} : ${m.effet}" aria-label="${m.nom}, ${f ? "construit" : m.c + " €"}">${ic(m.id)}${f ? "" : m.c}</button>`; }).join("")}</div>`;
}
UI.bourse = (j) => { const e = $("e" + j); if (!e) return [innerWidth / 2, 0]; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
UI.argent = (j, monte) => { const e = $("e" + j); if (!e) return; e.textContent = V.argent[j] + " €"; if (monte !== undefined) { e.classList.remove("monte", "baisse"); void e.offsetWidth; e.classList.add(monte ? "monte" : "baisse"); } };
UI.secoue = (j) => { const e = $("pl" + (j === V.moi ? 0 : 1)); e.classList.remove("secoue"); void e.offsetWidth; e.classList.add("secoue"); };
UI.active = () => {};
// ── piste : ce que rapporte chaque résultat (en haut vos cartes, en bas celles d'en face)
let _lit = 0;
function piste() {
  const n = JEU.nbDes(P.E.j[V.moi]); let h = "";
  for (let v = 1; v <= 12; v++) {
    const pts = (j) => Object.keys(P.E.j[j].cartes).filter((id) => CARTES[id].a.includes(v)).map((id) => `<i style="--k:var(${VAR[CARTES[id].col]})">${P.E.j[j].cartes[id] > 1 ? P.E.j[j].cartes[id] : ""}</i>`).join("");
    h += `<div class="case${(n === 1 && v > 6) || (n === 2 && v === 1) ? " loin" : ""}${v === _lit ? " lit" : ""}" data-v="${v}"><b>${v}</b><div class="pts">${pts(V.moi)}</div><div class="pts">${pts(1 - V.moi)}</div></div>`;
  }
  $("piste").innerHTML = h;
}
UI.piste = (v) => { _lit = v; document.querySelectorAll(".case").forEach((c) => c.classList.toggle("lit", +c.dataset.v === v)); };
UI.resultat = (e) => { const t = $("total"); if (!e) return t.classList.remove("vu"); t.innerHTML = e.total + (e.d2 ? `<small>${e.d1} + ${e.d2}${e.d1 === e.d2 ? ", double" : ""}</small>` : ""); t.classList.add("vu"); UI.piste(e.total); };
// ── boutique
function carteHTML(id) {
  const c = CARTES[id], moi = P.E.j[V.moi], non = !peutAgir() || JEU.refus(P.E, { k: "carte", id }), f = JEU.filiere(id, moi.cartes).bonus;
  return `<button class="carte ${c.col}${non ? " non" : ""}${choisie === id ? " sel" : ""}${neuves.has(id) ? " neuve" : ""}${f ? " lien" : ""}" style="--k:var(${VAR[c.col]})" data-c="${id}"><span class="im"><img src="${VIGNETTES[id]}" alt="" draggable="false"></span><span class="num">${nums(c.a)}</span><span class="stk">×${P.E.stock[id]}</span><span class="nom" lang="fr">${c.nom}</span><span class="pied"><span>+${JEU.revenu(id, moi)} €</span><span class="prix">${c.c} €</span></span></button>`;
}
function etal() {
  if (!ouvert) return; const moi = P.E.j[V.moi], nb = MONUMENTS.filter((m) => !moi.monuments.includes(m.id) && moi.argent >= m.c).length;
  $("onglets").innerHTML = `<button role="tab" data-o="cartes" class="${ongl === "cartes" ? "sel" : ""}">Bâtiments</button><button role="tab" data-o="mons" class="${ongl === "mons" ? "sel" : ""}">Monuments<em>${moi.monuments.length}/4${nb ? ` · ${nb} possible${nb > 1 ? "s" : ""}` : ""}</em></button>`;
  const y = $("cartes").scrollTop;
  $("cartes").innerHTML = ongl === "cartes"
    ? ["bleu", "vert", "rouge", "violet"].map((col) => { const L = P.E.boutique.filter((id) => CARTES[id].col === col); return `<div class="rayon" style="--n:${L.length}">${L.map(carteHTML).join("")}</div>`; }).join("")
    : MONUMENTS.map((m) => { const f = moi.monuments.includes(m.id), non = f ? 0 : !peutAgir() || JEU.refus(P.E, { k: "monument", id: m.id }); return `<button class="carte mon${f ? " fait" : non ? " non" : ""}" style="--k:${hex(MCOL[m.id])}" data-m="${m.id}"><span class="im"><img src="${VIGNETTES[m.id]}" alt="" draggable="false"></span><span class="nom">${m.nom}</span><span class="eff">${m.effet}</span><span class="pied"><span></span><span class="prix">${f ? "Construit" : m.c + " €"}</span></span></button>`; }).join("");
  $("cartes").scrollTop = y; neuves.clear();
}
const hautBas = () => (portrait() ? innerHeight * 0.5 : 300 * Math.min(1, innerHeight / 620)); // hauteur cachée par la boutique
function ouvrir(v) { if (v !== ouvert) SON.carte(); ouvert = v; $("bas").classList.toggle("ouvert", v); if (!v) fiche(null); etal(); setTimeout(() => (CAM.basBut = v ? hautBas() : 0), 60); }
UI.rayon = (e) => { neuves.add(e.neuf); if (choisie === e.ancien) fiche(null); etal(); if (e.ancien) UI.avis(`${CARTES[e.neuf].nom} remplace ${CARTES[e.ancien].nom} en boutique.`); };
// ── fiche d'une carte : au survol (souris) ou au toucher (avec boutons)
function fiche(id, el, fixe) {
  const F = $("fiche"); choisie = id && fixe ? id : null; if (!id) { F.hidden = true; document.querySelectorAll(".carte.sel").forEach((c) => c.classList.remove("sel")); return; }
  const E = P.E, moi = E.j[V.moi], M = MONUMENTS.find((m) => m.id === id), c = CARTES[id], non = M ? JEU.refus(E, { k: "monument", id }) : JEU.refus(E, { k: "carte", id });
  F.style.setProperty("--k", M ? hex(MCOL[id]) : `var(${VAR[c.col]})`); F.classList.toggle("fixe", !!fixe);
  if (M) F.innerHTML = `<h3>${M.nom}</h3><p>${M.effet}</p>`;
  else {
    const f = JEU.filiere(id, moi.cartes), S = FILIERES.find((x) => x.sources.includes(id)), Cb = FILIERES.find((x) => x.cibles.includes(id)), n = JEU.nbDes(moi), n2 = JEU.nbDes(E.j[1 - V.moi]);
    F.innerHTML = `<div class="cl">${COULEURS[c.col].titre}</div><h3>${c.nom}</h3><p>${effet(id, moi)}</p><p class="m">Chance ${c.col === "rouge" ? `à son lancer : ${PCT(JEU.chance(id, n2))}` : `à votre lancer : ${PCT(JEU.chance(id, n))}`}${c.col === "bleu" ? `, au sien : ${PCT(JEU.chance(id, n2))}` : ""}${moi.cartes[id] ? `<br>Vous en avez ${moi.cartes[id]}` : ""}</p>${f.bonus ? `<p class="m">Filière ${f.nom} : +${f.bonus} € compris</p>` : Cb ? `<p class="m">Rapporte plus avec la filière ${Cb.nom}</p>` : ""}${S ? `<p class="m">Renforce : ${S.cibles.slice(0, 3).map((x) => CARTES[x].nom).join(", ")}${S.cibles.length > 3 ? "…" : ""}</p>` : ""}`;
  }
  const w = peutAgir() ? non : monTour() ? "Un instant…" : "Ce n'est pas votre tour";
  if (fixe) F.innerHTML += `<div class="act"><button data-f="x">Fermer</button>${!M && E.boutique.includes(id) && REGLAGES.remplacementsParTour ? `<button data-f="r" ${!peutAgir() || JEU.refus(E, { k: "remplacer", id }) ? "disabled" : ""}>Remplacer</button>` : ""}<button class="ok" data-f="ok" ${w ? "disabled" : ""}>${w || `Acheter ${M ? M.c : c.c} €`}</button></div>`;
  else if (w) F.innerHTML += `<p class="m"><b>${w}</b></p>`; else if (!M) F.innerHTML += `<p class="m"><b>Clic : acheter</b>${REGLAGES.remplacementsParTour ? "<br>Clic droit : remplacer la carte" : ""}</p>`;
  F.hidden = false; const r = el.getBoundingClientRect(), h = F.offsetHeight; F.style.left = borne(r.left + r.width / 2 - 146, 10, innerWidth - 302) + "px"; F.style.top = (r.top > h + 20 ? r.top - h - 16 : r.bottom + 12) + "px"; F.style.bottom = "auto";
  if (fixe) { document.querySelectorAll(".carte").forEach((q) => q.classList.toggle("sel", q.dataset.c === id)); F.onclick = (e) => { const b = e.target.closest("[data-f]"); if (!b || b.disabled) return; SON.clic(); const q = id, k = b.dataset.f; fiche(null); if (k === "ok") agir({ k: M ? "monument" : "carte", id: q }); if (k === "r") agir({ k: "remplacer", id: q }); }; }
}
// ── bouton principal
function boutons() {
  const b = $("bAct"), E = P.E, moi = monTour(), ok = peutAgir(); b.className = ""; b.disabled = !ok;
  const q = $("qui"); q.className = moi ? "moi" : ""; q.textContent = E.fini >= 0 ? "Partie terminée" : moi ? "À vous de jouer" : P.mode === "ia" ? "Tour de l'IA" : "Tour de l'adversaire";
  if (E.fini >= 0) b.innerHTML = "Partie terminée";
  else if (!moi) b.innerHTML = P.mode === "ia" ? "L'IA réfléchit" : "L'adversaire joue";
  else if (ok && (!E.des || (E.relance && !E.achats && ouvert === false))) { b.className = "lancer"; const n = JEU.nbDes(E.j[V.moi]); b.innerHTML = ic("des") + (E.des ? "Relancer" : `Lancer ${n > 1 ? "les dés" : "le dé"}`); b.dataset.a = "lancer"; }
  else if (!ok) b.innerHTML = "Un instant";
  else { b.className = "finir"; b.innerHTML = E.achats ? "Finir le tour" : "Passer sans acheter"; b.dataset.a = "finir"; }
  $("bShop").innerHTML = ic(E.relance && ok ? "des" : "boutique") + `<span>${E.relance && ok ? "Relancer" : ouvert ? "Fermer" : "Boutique"}</span>`; $("bShop").dataset.r = E.relance && ok ? 1 : "";
  const n = E.boutique.some((id) => ok && !JEU.refus(E, { k: "carte", id })) || MONUMENTS.some((m) => ok && !JEU.refus(E, { k: "monument", id: m.id })); $("bShop").classList.toggle("neuf", !ouvert && n);
}
UI.tout = () => {
  if (!P.E || !P.mode) return; plaque(V.moi); plaque(1 - V.moi); piste(); fiche(null);
  const veut = peutAgir() && !!P.E.des && !P.E.achats; if (veut && !ouvert) { const moi = P.E.j[V.moi]; if (MONUMENTS.some((m) => !moi.monuments.includes(m.id) && moi.argent >= m.c) && P.E.boutique.every((id) => CARTES[id].c > moi.argent)) ongl = "mons"; else ongl = "cartes"; ouvrir(true); }
  else if (ouvert && !veut) ouvrir(false); else etal();
  boutons();
};
// ── textes qui flottent dans la ville
const FLOTS = [];
UI.flotte = (txt, x, y, z, cl, dur = 1.3) => { const el = document.createElement("div"); el.className = "flotte " + cl; el.textContent = txt; $("flottants").append(el); FLOTS.push({ el, x, y, z, t: 0, dur, cl }); return el; };
UI.etiquette = (nom, c, q) => { UI.flotte(nom, q.x, q.h + 0.45, q.z, "nom", 2).style.setProperty("--k", hex(c)); };
UI.maj = (dt) => { for (let i = FLOTS.length - 1; i >= 0; i--) { const f = FLOTS[i]; f.t += (dt * PREF.vitesse) / f.dur; if (f.t >= 1) { f.el.remove(); FLOTS.splice(i, 1); continue; } const [x, y] = projeter(f.x, f.y + f.t * (f.cl === "nom" ? 0.15 : 0.9), f.z), s = f.t < 0.15 ? lerp(0.3, 1.18, f.t / 0.15) : f.t < 0.25 ? lerp(1.18, 1, (f.t - 0.15) / 0.1) : 1; f.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%) scale(${s})`; f.el.style.opacity = f.t > 0.75 ? (1 - f.t) * 4 : 1; } };
let _tg = 0, _ta = 0;
UI.grand = (a, b, j) => { $("grand").innerHTML = `<b>${a}</b><span>${j === undefined ? b : `${nomDe(j)} : ${b.toLowerCase()[0] === "v" ? b : b}`}</span>`; $("grand").classList.add("vu"); clearTimeout(_tg); _tg = setTimeout(() => $("grand").classList.remove("vu"), 2600 / PREF.vitesse); };
UI.avis = (m, s = 2.6) => { $("avis").textContent = m; $("avis").classList.add("vu"); clearTimeout(_ta); _ta = setTimeout(() => $("avis").classList.remove("vu"), s * 1000); };
UI.tour = (e) => { if (e.double) UI.grand("Double !", e.j === V.moi ? "Parc Bien-Être : vous rejouez." : "Parc Bien-Être : l'adversaire rejoue."); };
UI.noter = (ev) => {
  const o = $("journal").lastElementChild, li = (t, c = "") => { const l = document.createElement("li"); l.className = c; l.textContent = t; o.append(l); }, w = (j) => (j === V.moi ? "Vous" : nomDe(j)), N = (id) => CARTES[id].nom;
  for (const e of ev) { if (e.k === "des") li(`${w(e.j)} · ${e.total}${e.rejoue ? " (relance)" : ""}`, "t"); if (e.k === "gain") li(`${N(e.id)}${e.n > 1 ? " ×" + e.n : ""} : +${e.m} € pour ${w(e.j).toLowerCase()}`); if (e.k === "vol") li(`${N(e.id)} : ${w(e.vers).toLowerCase()} ${e.vers === V.moi ? "prenez" : "prend"} ${e.m} €`); if (e.k === "achat") li(`Achat : ${N(e.id)}, ${e.m} €`); if (e.k === "monument") li(`Monument : ${MONUMENTS.find((m) => m.id === e.id).nom}`); }
  while (o.children.length > 160) o.firstChild.remove(); o.scrollTop = 1e6;
};
// ── fenêtres
function fenetre(html, ferme = true) { const f = $("fenetre"); f.hidden = false; f.innerHTML = `<div class="boite" role="dialog" aria-modal="true">${ferme ? `<button class="x" aria-label="Fermer">${ic("x")}</button>` : ""}${html}</div>`; if (ferme) f.querySelector(".x").onclick = fermer; return f; }
const fermer = () => { $("fenetre").hidden = true; $("fenetre").innerHTML = ""; };
const regle = (k, i, t, x) => `<div class="regle" style="--k:${k}"><i>${ic(i)}</i><div><b>${t}</b><br>${x}</div></div>`;
function regles() {
  fenetre(`<h2>Comment jouer</h2><p>Construisez les quatre monuments avant votre adversaire.</p>
    ${regle("var(--encre)", "des", "Lancez", "Le résultat active les bâtiments qui portent ce numéro.")}
    ${regle("var(--or)", "piece", "Achetez", "Un bâtiment ou un monument par tour. Le stock est commun aux deux joueurs.")}
    <h3>Les quatre couleurs</h3>${Object.keys(COULEURS).map((c) => regle(`var(${VAR[c]})`, { bleu: "labo_base", vert: "pharmacie_base", rouge: "grossiste", violet: "fusion" }[c], COULEURS[c].titre, `Rapporte ${COULEURS[c].quand}.`)).join("")}
    <h3>Les filières</h3><div class="fili">${FILIERES.map((f) => `<div><b>${f.nom}</b> : chaque ${f.sources.map((x) => CARTES[x].nom).join(", ")} ajoute 1 € (3 € au plus) à ${f.cibles.map((x) => CARTES[x].nom).join(", ")}.</div>`).join("")}</div>`);
}
function reglages() {
  const f = fenetre(`<h2>Réglages</h2><label>Musique<input type="range" min="0" max="1" step="0.05" value="${PREF.musique}" data-p="musique"></label><label>Bruitages<input type="range" min="0" max="1" step="0.05" value="${PREF.effets}" data-p="effets"></label><label>Mouvements de caméra<input type="range" min="0" max="1" step="0.25" value="${PREF.secousses}" data-p="secousses"></label>
    <h3>Vitesse</h3><div class="choix">${[[1, "Normale"], [1.6, "Rapide"], [2.6, "Très rapide"]].map(([v, t]) => `<button data-v="${v}" class="${PREF.vitesse === v ? "sel" : ""}">${t}</button>`).join("")}</div>
    <h3>Saison</h3><div class="choix">${_noms.map((k) => `<button data-s="${k}" class="${SAISONS[k] === SAISON ? "sel" : ""}">${SAISONS[k].nom}</button>`).join("")}</div>
    <h3>Image</h3><div class="choix">${[["auto", "Auto"], ["basse", "Basse"], ["moyenne", "Moyenne"], ["haute", "Haute"]].map(([v, t]) => `<button data-q="${v}" class="${REGLAGES.qualite === v ? "sel" : ""}">${t}</button>`).join("")}</div>
    <div class="ligne"><button class="second" data-a="regles">Règles</button>${P.mode ? `<button class="second" data-a="menu">${P.mode === "ia" ? "Menu principal" : "Quitter la partie"}</button>` : ""}</div>`);
  f.oninput = (e) => { const p = e.target.dataset.p; if (p) { PREF[p] = +e.target.value; garderPref(); SON.volumes(); } };
  f.onchange = (e) => { if (e.target.dataset.p === "effets") SON.piece(2); };
  f.firstChild.onclick = (e) => { const b = e.target.closest("button"); if (!b || b.className === "x") return; const d = b.dataset; SON.clic(); if (d.v) { PREF.vitesse = +d.v; garderPref(); vit(); } if (d.s) saison(d.s); if (d.q) { REGLAGES.qualite = d.q; if (d.q !== "auto") niveau = { basse: 0, moyenne: 1, haute: 2 }[d.q]; } if (d.a === "regles") return regles(); if (d.a === "menu") { fermer(); return menu(); } reglages(); };
}
const vit = () => ($("oVit").textContent = "×" + ({ 1: "1", 1.6: "2", 2.6: "3" }[PREF.vitesse] || PREF.vitesse));
function salon() {
  const f = fenetre(`<h2>1 contre 1 en ligne</h2><button class="gros" data-n="rapide">${ic("eclair")}Partie rapide</button><button class="gros c" data-n="creer">${ic("lien")}Créer une salle</button><h3>Rejoindre avec un code</h3><input class="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code de la salle"><button class="gros b" data-n="rejoindre">Rejoindre</button>`);
  const go = async (n) => { const code = f.querySelector(".code").value.trim(); if (n === "rejoindre" && code.length !== 6) return UI.avis("Le code compte 6 caractères."); UI.attente("Connexion…"); try { const c = await RESEAU[n](code); if ($("fenetre").hidden) return RESEAU.quitter(); c ? UI.attente(n === "rapide" ? "Personne n'attend pour l'instant. Votre salle est ouverte." : "Donnez ce code à votre adversaire.", c) : UI.attente("Adversaire trouvé. La ville se prépare…"); enLigne(); } catch (e) { salon(); UI.avis(/permission/i.test(e.message) ? "Accès refusé par Firebase. Vérifiez les règles Firestore." : /configuration|operation-not-allowed/i.test(e.message) ? "La connexion anonyme n'est pas activée dans Firebase." : e.message || "Erreur réseau", 5); } };
  f.firstChild.onclick = (e) => { const b = e.target.closest("[data-n]"); if (b) { SON.clic(); go(b.dataset.n); } }; f.querySelector(".code").onkeydown = (e) => { if (e.key === "Enter") go("rejoindre"); };
}
UI.attente = (t, code) => { const f = fenetre(`<h2>1 contre 1 en ligne</h2><p>${t}</p>${code ? `<div class="codeg">${code}</div>` : ""}<div class="ligne">${code && navigator.clipboard ? `<button class="second" data-a="cop">Copier le code</button>` : ""}<button class="second" data-a="ann">Annuler</button></div>`, false); f.firstChild.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) return; SON.clic(); if (b.dataset.a === "cop") navigator.clipboard.writeText(code).then(() => (b.textContent = "Copié"), () => {}); else { fermer(); RESEAU.quitter(); } }; };
// ── fin de partie
UI.fin = (g) => {
  UI.resultat(null);
  UI.grand(g === V.moi ? "Victoire" : "Défaite", g === V.moi ? "Les quatre monuments dominent la ville." : `${nomDe(g)} a terminé ses quatre monuments.`); const j = P.jeton;
  setTimeout(() => {
    if (j !== P.jeton) return; const A = P.E.j[V.moi], B = P.E.j[1 - V.moi], top = (p) => { const k = Object.keys(p.rapport).sort((a, b) => p.rapport[b] - p.rapport[a])[0]; return k ? `${CARTES[k].nom}<br>${p.rapport[k]} €` : "aucun"; };
    const L = [["Monuments", (p) => p.monuments.length], ["Bâtiments", (p) => p.ordre.length], ["Argent gagné", (p) => p.gagne + " €"], ["Dont pris à l'autre", (p) => p.vole + " €"]];
    const f = fenetre(`<h2>${g === V.moi ? "Victoire" : "Défaite"} en ${P.E.tour} tours</h2><div class="score"><b></b><small>${nomDe(V.moi)}</small><small>${nomDe(1 - V.moi)}</small>${L.map(([t, x]) => `<b>${t}</b><span>${x(A)}</span><span>${x(B)}</span>`).join("")}<b>Meilleur bâtiment</b><small>${top(A)}</small><small>${top(B)}</small></div><h3>Argent en caisse, tour par tour</h3><canvas class="courbe"></canvas><div class="ligne">${P.mode === "ia" ? `<button class="gros" data-a="re" style="flex:1;justify-content:center">Rejouer</button>` : ""}<button class="gros c" data-a="menu" style="flex:1;justify-content:center">Menu</button></div>`, false);
    f.firstChild.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) return; SON.clic(); fermer(); b.dataset.a === "re" ? commencer("ia", JEU.nouvelle(), { saison: "hasard" }) : menu(); };
    const c = f.querySelector("canvas"), k = devicePixelRatio || 1, W = c.clientWidth, H = 170, x = c.getContext("2d"), n = Math.max(2, A.courbe.length, B.courbe.length), mx = Math.max(10, ...A.courbe, ...B.courbe), X = (i) => 34 + (i / (n - 1)) * (W - 118), Y = (v) => H - 22 - (v / mx) * (H - 36); c.width = W * k; c.height = H * k; x.scale(k, k); x.font = "600 12px Plex, monospace"; x.lineJoin = "round";
    x.fillStyle = "#15302a"; x.strokeStyle = "#15302a26"; for (const v of [0, Math.round(mx / 2), mx]) { x.beginPath(); x.moveTo(34, Y(v)); x.lineTo(W - 84, Y(v)); x.stroke(); x.textAlign = "right"; x.fillText(v, 28, Y(v) + 4); } x.textAlign = "left"; x.fillText("tour 1", 34, H - 5); x.textAlign = "right"; x.fillText("tour " + P.E.tour, W - 84, H - 5);
    let y1 = Y(A.courbe.at(-1)), y2 = Y(B.courbe.at(-1)); if (Math.abs(y1 - y2) < 15) { const m = (y1 + y2) / 2, s = y1 < y2 ? -1 : 1; y1 = m + s * 8; y2 = m - s * 8; }
    [[B, "#b4573a", y2], [A, "#0c7a4a", y1]].forEach(([p, col, y], i) => { x.strokeStyle = x.fillStyle = col; x.lineWidth = 2.5; x.beginPath(); p.courbe.forEach((v, t) => (t ? x.lineTo(X(t), Y(v)) : x.moveTo(X(t), Y(v)))); x.stroke(); x.textAlign = "left"; x.fillText(i ? "Vous" : P.mode === "ia" ? "IA" : "Adversaire", W - 80, borne(y + 4, 12, H - 22)); });
  }, 4200 / PREF.vitesse);
};
// ── écrans
UI.jeu = () => { fermer(); $("journal").lastElementChild.innerHTML = ""; ouvert = false; $("bas").classList.remove("ouvert"); CAM.basBut = 0; _lit = 0; $("total").classList.remove("vu"); document.body.classList.remove("enmenu"); $("menu").hidden = true; for (const k of ["haut", "bas", "outils"]) $(k).hidden = false; };
UI.menu = () => {
  for (const k of ["haut", "bas", "outils", "journal"]) $(k).hidden = true; fermer(); fiche(null); $("grand").classList.remove("vu"); document.body.classList.add("enmenu"); FLOTS.forEach((f) => f.el.remove()); FLOTS.length = 0;
  const s = lireSauv(), m = $("menu"); m.hidden = false;
  m.innerHTML = `<h1>Pharma<br><span>Ville</span></h1><p class="sous">Lancez les dés, bâtissez votre quartier, dressez quatre monuments avant l'autre.</p>${s ? `<button class="gros" data-a="reprendre">${ic("jouer")}Reprendre, tour ${s.E.tour}</button>` : ""}<button class="gros${s ? " c" : ""}" data-a="ia">${ic(s ? "robot" : "jouer")}${s ? "Nouvelle partie" : "Jouer contre l'IA"}</button><div class="choix" role="radiogroup" aria-label="Niveau de l'IA">${["facile", "moyen", "difficile"].map((n) => `<button role="radio" aria-checked="${P.niveau === n}" data-n="${n}" class="${P.niveau === n ? "sel" : ""}">${n[0].toUpperCase() + n.slice(1)}</button>`).join("")}</div><button class="gros b" data-a="ligne">${ic("globe")}1 contre 1 en ligne</button><div class="ligne"><button class="second" data-a="regles">${ic("livre")}Règles</button><button class="second" data-a="reglages">${ic("reglages")}Réglages</button></div>`;
  m.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; SON.demarre(); SON.clic(); const d = b.dataset; if (d.n) { P.niveau = d.n; return UI.menu(); } if (d.a === "ia") commencer("ia", JEU.nouvelle(), { saison: REGLAGES.saison }); if (d.a === "reprendre") { P.niveau = s.n; commencer("ia", s.E, { heure: s.h, saison: s.s }); } if (d.a === "ligne") salon(); if (d.a === "regles") regles(); if (d.a === "reglages") reglages(); };
};
// ── branchements
$("bAct").onclick = () => { SON.demarre(); if ($("bAct").disabled) return; SON.clic(); agir({ k: $("bAct").dataset.a }); };
$("bShop").onclick = () => { SON.clic(); if ($("bShop").dataset.r) return agir({ k: "lancer" }); ouvrir(!ouvert); boutons(); };
$("onglets").onclick = (e) => { const b = e.target.closest("[data-o]"); if (b) { SON.clic(); ongl = b.dataset.o; fiche(null); etal(); } };
const survol = matchMedia("(hover: hover)").matches;
$("cartes").onclick = $("haut").onclick = (e) => { const b = e.target.closest("[data-c],[data-m]"); if (!b) return; const id = b.dataset.c || b.dataset.m, M = !!b.dataset.m; if (survol && peutAgir() && !JEU.refus(P.E, { k: M ? "monument" : "carte", id })) { fiche(null); return agir({ k: M ? "monument" : "carte", id }); } SON.clic(); fiche(choisie === id ? null : id, b, true); };
$("cartes").oncontextmenu = (e) => { const b = e.target.closest("[data-c]"); if (!b) return; e.preventDefault(); if (survol && REGLAGES.remplacementsParTour) agir({ k: "remplacer", id: b.dataset.c }); };
if (survol) for (const z of ["cartes", "haut"]) { $(z).onmouseover = (e) => { const b = e.target.closest("[data-c],[data-m]"); if (b && !choisie && b !== _fg) { _fg = b; SON.survol(); fiche(b.dataset.c || b.dataset.m, b); } }; $(z).onmouseleave = () => { _fg = 0; if (!choisie) fiche(null); }; }
$("c").addEventListener("pointerdown", () => { if (choisie) fiche(null); });
$("piste").onclick = (e) => { const c = e.target.closest(".case"); if (!c || !P.E) return; const v = +c.dataset.v, L = (j) => Object.keys(P.E.j[j].cartes).filter((id) => CARTES[id].a.includes(v)).map((id) => { const n = P.E.j[j].cartes[id]; return `${CARTES[id].nom}${n > 1 ? " ×" + n : ""} (${JEU.revenu(id, P.E.j[j]) * n} €)`; }).join(", ") || "rien"; UI.avis(`Sur ${v}. Vous : ${L(V.moi)}. En face : ${L(1 - V.moi)}.`, 5); };
$("oReg").onclick = () => { SON.clic(); reglages(); }; $("oJou").onclick = () => { SON.clic(); $("journal").hidden = !$("journal").hidden; $("journal").lastElementChild.scrollTop = 1e6; }; $("journal").querySelector(".x").onclick = () => ($("journal").hidden = true);
$("oVit").onclick = () => { SON.clic(); PREF.vitesse = { 1: 1.6, 1.6: 2.6, 2.6: 1 }[PREF.vitesse] || 1; garderPref(); vit(); }; vit();
addEventListener("keydown", (e) => { if (e.target.tagName === "INPUT") return; if (e.code === "KeyI") $("perf").hidden = !$("perf").hidden; if (e.code === "Escape") { if (!$("fenetre").hidden && $("fenetre").querySelector(".x")) fermer(); else if (P.mode) reglages(); } if (e.code === "Space" && P.mode && $("fenetre").hidden) { e.preventDefault(); if (!e.repeat && document.activeElement !== $("bAct")) $("bAct").click(); } });
addEventListener("resize", () => { if (!P.mode) return cadrer("menu"); cadrer(P.E.actif === V.moi ? "moi" : "lui"); CAM.basBut = ouvert ? hautBas() : 0; });
document.addEventListener("visibilitychange", () => SON.pause(document.hidden));
$("c").addEventListener("webglcontextlost", (e) => { e.preventDefault(); fenetre(`<h2>Affichage interrompu</h2><p>Rechargez la page. Votre partie contre l'IA est gardée.</p>`); });
