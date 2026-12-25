// JEU — toutes les règles. Ni THREE, ni DOM, ni son : testable sans écran, et identique chez l'hôte en ligne.
// appliquer(etat, action) modifie l'état et renvoie la liste des événements que la vue mettra en scène.
const JEU = (() => {
  const J = { alea: Math.random };
  const de = () => 1 + Math.floor(J.alea() * 6);
  const melange = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(J.alea() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  J.nouvelle = () => {
    const boutique = RAYONS.flatMap(([col, n]) => melange(POOL[col]).slice(0, n)), stock = {};
    boutique.forEach((id) => (stock[id] = REGLAGES.stockCarte));
    const joueur = () => ({
      argent: REGLAGES.argentDepart, cartes: { pharmacie_base: 1, labo_base: 1 }, ordre: ["pharmacie_base", "labo_base"],
      monuments: [], gagne: 0, vole: 0, rapport: {}, courbe: [REGLAGES.argentDepart],
    });
    return { j: [joueur(), joueur()], actif: 0, tour: 1, boutique, stock, des: null, relance: false, achats: 0, remplaces: 0, fini: -1 };
  };
  J.nbDes = (p) => (p.monuments.includes("gare") ? 2 : 1);
  // bonus de filière d'une carte pour un joueur
  J.filiere = (id, cartes) => {
    const f = FILIERES.find((x) => x.cibles.includes(id));
    if (!f) return { bonus: 0, nom: null };
    const n = f.sources.reduce((s, b) => s + (cartes[b] || 0), 0);
    return { bonus: Math.min(n, 3), nom: f.nom };
  };
  J.revenu = (id, p) => {
    const c = CARTES[id], cc = p.monuments.includes("cc") && (c.col === "vert" || c.col === "rouge") ? 1 : 0;
    return c.i + cc + J.filiere(id, p.cartes).bonus;
  };
  J.chance = (id, n) => {
    let s = 0;
    for (const v of CARTES[id].a) s += n === 1 ? (v <= 6 ? 1 / 6 : 0) : v >= 2 ? (6 - Math.abs(7 - v)) / 36 : 0;
    return s;
  };
  // revenu moyen d'un joueur sur un tour complet (son lancer, puis celui de l'adversaire)
  J.esperance = (E, i, p = E.j[i]) => {
    const moi = J.nbDes(p), lui = J.nbDes(E.j[1 - i]), caisse = Math.max(6, E.j[1 - i].argent);
    let s = 0;
    for (const id in p.cartes) {
      const col = CARTES[id].col, r = J.revenu(id, p) * p.cartes[id], pris = Math.min(r, caisse);
      s += col === "bleu" ? r * (J.chance(id, moi) + J.chance(id, lui)) : col === "vert" ? r * J.chance(id, moi)
        : col === "rouge" ? pris * J.chance(id, lui) : pris * J.chance(id, moi);
    }
    return s;
  };
  const crediter = (p, id, m, vol) => { p.argent += m; p.gagne += m; if (vol) p.vole += m; p.rapport[id] = (p.rapport[id] || 0) + m; };
  // ordre imposé : rouge (vols), puis bleu et vert (banque), puis violet
  function resoudre(E, total, ev) {
    const k = E.actif, P = E.j;
    const actives = Object.keys(CARTES).filter((id) => CARTES[id].a.includes(total));
    for (const id of actives) if (CARTES[id].col === "rouge") {
      const o = 1 - k, n = P[o].cartes[id] || 0, m = Math.min(J.revenu(id, P[o]) * n, P[k].argent);
      if (m > 0) { P[k].argent -= m; crediter(P[o], id, m, true); ev.push({ k: "vol", id, de: k, vers: o, m }); }
    }
    for (const id of actives) {
      const col = CARTES[id].col;
      if (col !== "bleu" && col !== "vert") continue;
      for (const i of col === "bleu" ? [k, 1 - k] : [k]) {
        const n = P[i].cartes[id] || 0;
        if (!n) continue;
        const m = J.revenu(id, P[i]) * n;
        crediter(P[i], id, m); ev.push({ k: "gain", id, j: i, m, n });
      }
    }
    for (const id of actives) if (CARTES[id].col === "violet") {
      const n = P[k].cartes[id] || 0, o = 1 - k, m = Math.min(J.revenu(id, P[k]) * n, P[o].argent);
      if (m > 0) { P[o].argent -= m; crediter(P[k], id, m, true); ev.push({ k: "vol", id, de: o, vers: k, m }); }
    }
  }
  function remplacer(E, id, ev) {
    const i = E.boutique.indexOf(id), choix = POOL[CARTES[id].col].filter((x) => !E.boutique.includes(x));
    if (!choix.length) { ev.push({ k: "epuise", id }); return; } // toutes les autres sont déjà en rayon
    const neuf = melange(choix)[0];
    delete E.stock[id];
    E.boutique[i] = neuf; E.stock[neuf] = REGLAGES.stockCarte;
    ev.push({ k: "rayon", ancien: id, neuf });
  }
  // raison pour laquelle l'action est refusée, ou null
  J.refus = (E, a) => {
    const p = E.j[E.actif];
    if (E.fini >= 0) return "La partie est finie";
    if (a.k === "lancer") return E.des && !E.relance ? "Dés déjà lancés" : null;
    if (!E.des) return "Lancez d'abord les dés";
    if (a.k === "finir") return null;
    if (a.k === "remplacer") {
      if (!E.boutique.includes(a.id)) return "Carte absente de la boutique";
      return E.remplaces >= REGLAGES.remplacementsParTour ? "Déjà remplacé ce tour" : null;
    }
    if (E.achats >= 1) return "Un seul achat par tour";
    if (a.k === "carte") {
      if (!E.boutique.includes(a.id) || !(E.stock[a.id] > 0)) return "Stock épuisé";
      if (CARTES[a.id].col === "violet" && p.cartes[a.id]) return "Déjà possédée, exemplaire unique";
      return p.argent < CARTES[a.id].c ? `Il manque ${CARTES[a.id].c - p.argent} €` : null;
    }
    if (a.k === "monument") {
      const m = MONUMENTS.find((x) => x.id === a.id);
      if (!m) return "Monument inconnu";
      if (p.monuments.includes(a.id)) return "Déjà construit";
      return p.argent < m.c ? `Il manque ${m.c - p.argent} €` : null;
    }
    return "Action inconnue";
  };
  J.appliquer = (E, a) => {
    if (J.refus(E, a)) return [];
    const ev = [], k = E.actif, p = E.j[k];
    if (a.k === "lancer") {
      const n = J.nbDes(p), rejoue = !!E.des, d1 = de(), d2 = n === 2 ? de() : 0;
      E.des = { d1, d2, total: d1 + d2 };
      E.relance = !rejoue && p.monuments.includes("radio");
      ev.push({ k: "des", j: k, d1, d2, total: d1 + d2, rejoue });
      resoudre(E, d1 + d2, ev);
      if (E.relance) ev.push({ k: "relance", j: k });
    } else if (a.k === "carte") {
      p.argent -= CARTES[a.id].c; p.cartes[a.id] = (p.cartes[a.id] || 0) + 1; p.ordre.push(a.id);
      E.achats++; E.relance = false; E.stock[a.id]--;
      ev.push({ k: "achat", j: k, id: a.id, m: CARTES[a.id].c });
      if (E.stock[a.id] <= 0) remplacer(E, a.id, ev);
    } else if (a.k === "monument") {
      const m = MONUMENTS.find((x) => x.id === a.id);
      p.argent -= m.c; p.monuments.push(a.id); E.achats++; E.relance = false;
      ev.push({ k: "monument", j: k, id: a.id, m: m.c });
      if (p.monuments.length === MONUMENTS.length) { E.fini = k; E.j.forEach((q) => q.courbe.push(q.argent)); ev.push({ k: "fin", j: k }); }
    } else if (a.k === "remplacer") {
      E.remplaces++; remplacer(E, a.id, ev);
    } else if (a.k === "finir") {
      const double = E.des.d2 && E.des.d1 === E.des.d2 && p.monuments.includes("parc");
      E.j.forEach((q) => q.courbe.push(q.argent));
      if (!double) E.actif = 1 - k;
      Object.assign(E, { des: null, relance: false, achats: 0, remplaces: 0 }); E.tour++;
      ev.push({ k: "tour", j: E.actif, double: !!double });
    }
    return ev;
  };
  return J;
})();

// IA — facile et moyen comptent comme dans l'ancienne version : espérance de gain rapportée au prix, filières, monuments.
// Le niveau difficile raisonne sur la partie entière : une carte n'est achetée que si elle est remboursée avant la fin.
const IA = {
  expert(E, p) {
    const i = E.actif, base = JEU.esperance(E, i), aFaire = MONUMENTS.filter((m) => !p.monuments.includes(m.id));
    const m = aFaire.find((x) => p.argent >= x.c);
    const cout = aFaire.reduce((s, x) => s + x.c, 0), horizon = Math.max(0, (cout - p.argent) / Math.max(base, 0.6));
    let mieux = null, note = 0;
    for (const id of E.boutique) {
      if (JEU.refus(E, { k: "carte", id })) continue;
      const q = { ...p, cartes: { ...p.cartes, [id]: (p.cartes[id] || 0) + 1 } };
      // on compte la partie avec deux dés dès que la Gare est à portée
      const deux = p.monuments.includes("gare") ? 1 : 0.35, av = (x) => JEU.esperance(E, i, x) * deux
        + (deux < 1 ? JEU.esperance(E, i, { ...x, monuments: ["gare"] }) * (1 - deux) : 0);
      const gain = (av(q) - av(p)) * horizon * 0.62 - CARTES[id].c;
      if (gain > note) { note = gain; mieux = { k: "carte", id }; }
    }
    if (m && (aFaire.length === 1 || !mieux || note < m.c * (m.id === "gare" ? 0.5 : 0.8))) return { k: "monument", id: m.id };
    return mieux || { k: "finir" };
  },
  // niveau : "facile", "moyen", "difficile". Renvoie l'action suivante de l'IA, ou null si ce n'est pas à elle.
  choisir(E, niveau) {
    const p = E.j[E.actif], dur = niveau === "difficile", mou = niveau === "facile";
    if (!E.des) return { k: "lancer" };
    if (E.relance && !mou) {
      const servi = Object.keys(p.cartes).some((id) => CARTES[id].a.includes(E.des.total) && CARTES[id].col !== "rouge");
      if (!servi || (dur && E.des.total <= 4)) return { k: "lancer" };
    }
    if (E.achats) return { k: "finir" };
    if (dur) return IA.expert(E, p);
    let mieux = null, note = -Infinity;
    const reste = MONUMENTS.length - p.monuments.length, n = JEU.nbDes(p);
    for (const m of MONUMENTS) {
      if (JEU.refus(E, { k: "monument", id: m.id })) continue;
      let s = 60 + (5 - reste) * 15 + (mou ? -50 : dur ? 55 : 0);
      if (m.id === "gare") s += 45;
      if (reste === 1) s += 400;
      if (s > note) { note = s; mieux = { k: "monument", id: m.id }; }
    }
    for (const id of E.boutique) {
      if (JEU.refus(E, { k: "carte", id })) continue;
      const c = CARTES[id];
      let s = ((JEU.chance(id, n) * JEU.revenu(id, p) * (c.col === "bleu" ? 2 : 1)) / c.c) * 100;
      if (!mou) s += FILIERES.filter((f) => f.sources.includes(id)).length * (dur ? 14 : 7);
      if (dur) s += c.col === "violet" ? 10 : c.col === "rouge" ? 6 : 0;
      if (mou) s *= 0.55;
      if (s > note) { note = s; mieux = { k: "carte", id }; }
    }
    return !mieux || JEU.alea() < (mou ? 0.38 : dur ? 0.02 : 0.1) ? { k: "finir" } : mieux;
  },
};
