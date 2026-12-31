/* ------------------------------ Progression, gardée dans ce navigateur ------------------------------ */
const Progres = {
  d: (() => { try { return JSON.parse(localStorage.getItem('pc_progres')) || {}; } catch (e) { return {}; } })(),
  lire(id) { return this.d[id] || { e: 0, s: 0 }; },
  etoiles(i) { return this.lire(NIVEAUX[i].id).e; },
  ouvert(i) { return i === 0 || REGLAGES.toutDebloquer || params.get('tout') === '1' || this.etoiles(i - 1) > 0 || this.etoiles(i) > 0; },
  courant() { let k = 0; NIVEAUX.forEach((_, i) => { if (this.ouvert(i)) k = i; }); return params.get('tout') === '1' || REGLAGES.toutDebloquer ? 0 : k; },
  noter(N, b) {
    const r = this.lire(N.id); b.e = seuilsEtoiles(N, effectif()).filter(v => Jeu.score >= v).length; b.ancien = r.s; b.record = Jeu.score > r.s;
    this.d[N.id] = { e: Math.max(r.e, b.e), s: Math.max(r.s, Jeu.score) };
    try { localStorage.setItem('pc_progres', JSON.stringify(this.d)); } catch (e) { /* navigation privée : la progression dure le temps de la session */ }
  }
};
