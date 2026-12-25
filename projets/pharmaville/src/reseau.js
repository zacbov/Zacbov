// RÉSEAU — 1 contre 1 par Firebase (projet pharmaville-84640). L'hôte applique les règles ; l'invité n'envoie que ses demandes.
// Mêmes champs qu'avant dans rooms/{id} (code, status, host, guest, state, intent, seq) : tes règles Firestore restent valables.
const RESEAU = (() => {
  const R = { role: null, salle: null }; let F = null, db = null, uid = null, stop = null, seq = 0, demande = 0, journal = [], vuDemande = 0, vuSeq = 0, parti = false;
  const CLE = { apiKey: "AIzaSyBttLHNpd8HTjo6HKOfwYod6Kjbph1xOMw", authDomain: "pharmaville-84640.firebaseapp.com", projectId: "pharmaville-84640",
    storageBucket: "pharmaville-84640.firebasestorage.app", messagingSenderId: "1069826523336", appId: "1:1069826523336:web:f685ea913ced655747a5fd" };
  const net = (v) => JSON.parse(JSON.stringify(v)); // Firestore refuse « undefined »
  async function ouvrir() {
    if (F) return;
    const B = "https://www.gstatic.com/firebasejs/12.16.0/firebase-";
    const [a, u, f] = await Promise.all([import(B + "app.js"), import(B + "auth.js"), import(B + "firestore.js")]).catch(() => { throw new Error("Connexion impossible. Vérifiez votre accès à internet."); });
    const app = a.initializeApp(CLE), auth = u.getAuth(app); uid = (await u.signInAnonymously(auth)).user.uid; db = f.getFirestore(app); F = f;
  }
  const salle = (id = R.salle) => F.doc(db, "rooms", id), salles = (...q) => F.getDocs(F.query(F.collection(db, "rooms"), ...q.map(([k, v]) => F.where(k, "==", v))));
  async function entrer(id) {
    await F.runTransaction(db, async (t) => { const d = await t.get(salle(id)); if (!d.exists() || d.data().status !== "waiting" || d.data().guest) throw new Error("Cette salle vient d'être prise."); t.update(salle(id), { guest: uid, status: "ready" }); });
    R.salle = id; R.role = "invite";
  }
  R.creer = async () => {
    await ouvrir(); const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", code = Array.from({ length: 6 }, () => A[(Math.random() * 32) | 0]).join(""), r = F.doc(F.collection(db, "rooms"));
    await F.setDoc(r, { code, status: "waiting", host: uid, guest: null, state: null, intent: null, seq: 0, createdAt: F.serverTimestamp() }); R.salle = r.id; R.role = "hote"; return code;
  };
  R.rejoindre = async (code) => { await ouvrir(); const s = await salles(["code", code.toUpperCase()], ["status", "waiting"]); if (s.empty) throw new Error("Aucune salle en attente avec ce code."); await entrer(s.docs[0].id); };
  R.rapide = async () => {
    await ouvrir(); const s = await salles(["status", "waiting"]);
    for (const d of s.docs) { const x = d.data(), age = x.createdAt && x.createdAt.toMillis ? Date.now() - x.createdAt.toMillis() : 0; if (x.host === uid || age > 9e5) continue; try { await entrer(d.id); return null; } catch (e) {} } // salles abandonnées depuis 15 min : ignorées
    return R.creer();
  };
  // h : { depart(), demande(action), etat(état, événements), ferme(raison) }
  R.ecouter = (h) => {
    seq = demande = vuDemande = vuSeq = 0; journal = []; parti = false;
    stop = F.onSnapshot(salle(), (s) => {
      if (!s.exists()) return R.quitter(true), h.ferme("L'adversaire a quitté la partie.");
      const d = s.data();
      if (!parti && d.status !== "waiting") { parti = true; h.depart(); }
      if (d.status === "left") return R.quitter(true), h.ferme("L'adversaire a quitté la partie.");
      if (R.role === "hote" && d.intent && d.intent.seq > vuDemande) { vuDemande = d.intent.seq; h.demande(d.intent.data); }
      if (R.role === "invite" && d.state && d.seq > vuSeq) {
        const J = d.state.journal || [], suite = J.filter((x) => x.s > vuSeq), complet = vuSeq && suite.length === d.seq - vuSeq; vuSeq = d.seq;
        h.etat(d.state.E, complet ? suite.flatMap((x) => x.ev) : null, d.state.ack || 0);
      }
    }, () => { R.quitter(true); h.ferme("Connexion perdue."); });
  };
  // l'hôte publie l'état et les 6 dernières séries d'événements : l'invité rattrape s'il en a manqué une
  R.publier = (E, ev) => { if (R.role !== "hote") return; seq++; journal = [...journal, { s: seq, ev }].slice(-6); return F.updateDoc(salle(), { state: net({ E, journal, ack: vuDemande }), seq, status: E.fini >= 0 ? "over" : "playing" }).catch(() => {}); };
  R.demander = (action) => { demande++; return F.updateDoc(salle(), { intent: { kind: action.k, data: net(action), seq: demande, by: uid } }); };
  R.quitter = async (muet) => { if (stop) stop(); stop = null; const r = R.salle && salle(), role = R.role; R.salle = R.role = null; if (r && !muet) try { role === "hote" ? await F.deleteDoc(r) : await F.updateDoc(r, { status: "left" }); } catch (e) {} };
  addEventListener("pagehide", () => { if (R.salle) R.quitter(); });
  return R;
})();
