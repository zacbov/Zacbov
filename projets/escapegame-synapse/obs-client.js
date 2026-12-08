/* obs-client.js : relie la page de l'hologramme au worker « obs-synapse ».
   À charger APRÈS voix/voix-locale.js (Piper + Whisper de l'outil patient). Sans eux, repli sur la voix du navigateur.

   Utilisation minimale :
     OBS.configurer({ url: 'https://obs-synapse.<compte>.workers.dev/', secret: '…',
                      onTexte: (t) => …,          // texte d'OBS au fil de l'arrivée (sous-titres)
                      onEvenement: (e) => …,      // code_valide, indice, extraction, victoire, temps_ecoule, presque, trop_tot
                      onChrono: (sec) => …,       // chaque seconde
                      onParle: (oui) => … });     // OBS commence / finit de parler
     OBS.demarrer('Lysosome');                   // lance le chrono de 60 min (après l'intro)
     OBS.envoyer('On pense que le code est 4279'); // ou OBS.micro.basculer() pour parler
     Dans la boucle de rendu de l'hologramme : const a = OBS.amplitude(); // 0 à 1, pour la mâchoire / l'éclat
     OBS.parole() : { texte, position (0 à 1), amplitude } pendant qu'OBS parle, sinon null (utilisé par obs-visage.js
     pour former les lèvres syllabe par syllabe, comme l'avatar patient).

   L'état de la partie est gardé dans le navigateur : recharger la page ne fait pas perdre la partie.
   OBS.reinitialiser() remet tout à zéro pour l'équipe suivante.

   MODE 4 SALLES : OBS.configurer({ salle: 2, … }) — une console par salle, une room par équipe gardée par le worker.
     const r = await OBS.entrer('Lysosome')            // { inconnue } si le nom n'existe pas encore, sinon { nouvelle, equipe }
     await OBS.entrer('Lysosome', { creer: true })     // crée la room (nouvelle équipe)
     OBS.demarrer()   lance le chrono de l'équipe (un seul chrono pour les 4 salles, tenu par le worker)
     OBS.arrivee({ premiere })   OBS accueille l'équipe dans la salle      OBS.sortir()   l'équipe quitte la salle
     OBS.equipes()   liste des rooms. Évènements en plus : salle_finie (code de la salle trouvé, l'équipe doit changer de salle).
     OBS.regie({ consigne } | { indice: true })   OBS transmet un message de la régie à sa façon, ou donne l'indice suivant. */
(() => {
  const CLE = 'obs-partie';
  const C = {
    url: '', secret: '', voix: 'F-siwis', vitesse: 1,
    dureeMinutes: 60,
    relanceMinutes: 6,        // silence de l'équipe avant qu'OBS propose d'elle-même un indice (0 = jamais)
    debriefAuto: true,        // OBS fait le débriefing à la victoire et à la fin du temps…
    debriefApresSecondes: 6,  // …ce délai après la fin de l'audio de fin (victoire ou défaite) joué par la page
    parler: null, arreter: null,   // facultatif : (texte) => Promise, () => void — confie la parole à un avatar 3D
    parlerSpecial: null,           // facultatif : (evenements, texteDuWorker) => null | { texte, jouer: () => Promise, stop, amp } — ex. indice enregistré en mp3
    salle: null,                   // mode 4 salles : numéro de la salle de cette console (1 à 4)
    onNomDicte: null,              // mode salles : (texte) => … quand l'équipe dit son nom au micro avant d'être identifiée
    avantMessage: null,            // facultatif : async (texte) => … avant d'envoyer un message (ex. changer d'équipe si elle se nomme)
    avantParole: null,             // facultatif : (evenements, etat) => Promise | null, joué avant la réponse d'OBS (ex. réplique d'humour)
    onTexte() {}, onEvenement() {}, onChrono() {}, onParle() {}, onErreur(e) { console.warn('OBS :', e); },
  };
  const neuf = () => ({ debut: null, fin: null, decalage: 0, conclu: false, messages: [], etat: { etape: C.salle || 1, valides: [], indices: { 1: 0, 2: 0, 3: 0, 4: 0 }, equipe: '', resultat: '' } });
  let P = neuf();
  const cle = () => (C.salle ? CLE + '-salle' + C.salle : CLE);
  const charger = () => { P = neuf(); try { const s = JSON.parse(localStorage.getItem(cle()) || 'null'); if (s && s.etat) P = s; } catch {} };
  charger();
  const sauver = () => { try { localStorage.setItem(cle(), JSON.stringify(P)); } catch {} };
  /* mode salles, plusieurs équipes dans la même salle : chaque équipe garde sa conversation sur cette console */
  const cleMemo = () => cle() + '-equipes';
  const memo = { lire() { try { return JSON.parse(localStorage.getItem(cleMemo()) || '{}'); } catch { return {}; } },
    garder() { const e = P.etat.equipe; if (!C.salle || !e) return; const M = memo.lire(); M[e.toLowerCase()] = { messages: P.messages.slice(-30), conclu: P.conclu, perso: P.perso || {}, t: Date.now() };
      for (const k of Object.keys(M)) if (Date.now() - M[k].t > 4 * 3600e3) delete M[k]; try { localStorage.setItem(cleMemo(), JSON.stringify(M)); } catch {} },
    reprendre(nom) { return memo.lire()[String(nom || '').toLowerCase()] || null; } };

  let occupe = false, parleur = null, ttsAmp = 0, dernierEchange = Date.now(), tick = null;
  let enCours = null;   // phrase en train d'être dite : { texte, position() } pour caler les lèvres (comme le patient)
  const silence = async () => { while (occupe || parleur) await new Promise((r) => setTimeout(r, 200)); };   // attend qu'OBS ait fini de parler

  const restant = () => {
    if (!P.debut) return C.dureeMinutes * 60;
    const fin = P.fin || Date.now() + (P.decalage || 0);
    return Math.max(0, Math.round(C.dureeMinutes * 60 - (fin - P.debut) / 1000));
  };

  /* ---------- Voix ---------- */
  function dire(texte) {
    texte = texte.trim(); if (!texte) return Promise.resolve();
    C.onParle(true);
    const fini = () => { parleur = null; enCours = null; ttsAmp = 0; C.onParle(false); dernierEchange = Date.now(); };
    if (C.parler) {                        // un avatar 3D parle à la place d'OBS (ex. Cynthia avec avatar.js : voix, lèvres et gestes)
      let iv = setInterval(() => { ttsAmp = 0.3 + Math.random() * 0.5; }, 90);
      parleur = { stop: () => { try { C.arreter && C.arreter(); } catch {} } };
      return Promise.resolve(C.parler(texte)).catch((e) => C.onErreur(e)).finally(() => { clearInterval(iv); fini(); });
    }
    const V = window.VoixLocale;
    if (V && V.active && V.active()) {
      const h = V.parler(texte, { voix: C.voix, sexe: 'F', vitesse: C.vitesse }); parleur = h;
      enCours = { texte, position: () => (h.position ? h.position() : 0) };
      return h.fin.then(fini, (e) => { C.onErreur(e); fini(); });
    }
    if (!('speechSynthesis' in window)) { fini(); return Promise.resolve(); }
    return new Promise((ok) => {           // repli : voix du navigateur, bouche animée au hasard pendant la parole
      const u = new SpeechSynthesisUtterance(texte); u.lang = 'fr-FR'; u.rate = C.vitesse;
      const v = speechSynthesis.getVoices().find((x) => /^fr/i.test(x.lang) && /female|femme|julie|amelie|audrey|denise/i.test(x.name)) || speechSynthesis.getVoices().find((x) => /^fr/i.test(x.lang));
      if (v) u.voice = v;
      let iv = setInterval(() => { ttsAmp = 0.25 + Math.random() * 0.6; }, 90);
      let car = 0, t0 = 0, cps = 14 * C.vitesse;                 // position estimée, recalée sur chaque mot annoncé par le navigateur
      u.onstart = () => { t0 = performance.now(); };
      u.onboundary = (e) => { const dt = (performance.now() - t0) / 1000; if (dt > 0.3 && e.charIndex > 0) cps = Math.max(5, Math.min(40, e.charIndex / dt)); car = e.charIndex; };
      enCours = { texte, position: () => (t0 ? Math.min(1, Math.max(car, (performance.now() - t0) / 1000 * cps) / texte.length) : 0) };
      u.onend = u.onerror = () => { clearInterval(iv); fini(); ok(); };
      parleur = { stop: () => speechSynthesis.cancel() }; speechSynthesis.speak(u);
    });
  }
  const amplitude = () => (parleur && parleur.amp ? Math.min(1, parleur.amp() * 1.4) : parleur ? ttsAmp : 0);
  const parole = () => (enCours && parleur ? { texte: enCours.texte, position: enCours.position(), amplitude: amplitude() } : null);

  /* ---------- Échange avec le worker ---------- */
  async function appel(mode, texte, opts) {
    if (!C.url || !C.secret) throw new Error('OBS.configurer({ url, secret }) manquant');
    const messages = P.messages.slice(-30);
    const etat = { ...P.etat, temps_restant: restant() };
    const extra = C.salle ? { salle: C.salle, equipe: P.etat.equipe, premiere: !!(opts && opts.premiere), consigne: (opts && opts.consigne) || '', indice: !!(opts && opts.indice) } : {};
    const r = await fetch(C.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Secret': C.secret }, body: JSON.stringify({ mode, messages: mode === 'arrivee' ? [] : messages, etat, ...extra }) });
    let obs = null; try { obs = JSON.parse(decodeURIComponent(r.headers.get('X-Obs') || '')); } catch {}
    if (!r.ok) { let m = 'Erreur ' + r.status; try { const j = await r.json(); m = j.error + (j.details ? ' (' + j.details.join(', ') + ')' : ''); obs = obs || j.obs; } catch {} if (obs) appliquer(obs); throw new Error(m); }
    if (obs) appliquer(obs);
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', out = '';
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true }); const L = buf.split('\n'); buf = L.pop();
      for (const l of L) {
        if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (d === '[DONE]') continue;
        try { const t = JSON.parse(d).choices[0].delta.content; if (t) { out += t; C.onTexte(out); } } catch {}
      }
    }
    return out.trim();
  }

  let derniersEvts = [];
  let apresParole = [];   // mode salles : ce qui se passe quand OBS a fini d'annoncer (changer de salle, victoire)
  function appliquer(obs) {
    if (obs.etat) {
      const t = P.etat.equipe; P.etat = { ...P.etat, ...obs.etat, equipe: obs.etat.equipe || t };
      if (C.salle) { if (obs.etat.debut && !P.debut) P.debut = obs.etat.debut; P.etat.etape = C.salle; }
      for (const k of ['temps_restant', 'debut', 'fin']) delete P.etat[k];
    }
    sauver();
    const victoire = C.salle && P.etat.resultat === 'victoire';
    for (const e of obs.evenements || []) {
      derniersEvts.push(e); C.onEvenement(e);
      const toutes = [1, 2, 3, 4].every((n) => P.etat.valides.includes(n));
      if (e.type === 'extraction' && !C.salle && toutes) apresParole.push(() => terminer('victoire'));   // une seule salle : les 4 étapes, sans attendre
      else if ((e.type === 'code_valide' || e.type === 'extraction') && victoire) apresParole.push(() => terminer('victoire'));
      else if ((e.type === 'code_valide' || e.type === 'extraction') && C.salle && !victoire) {
        apresParole.push(() => C.onEvenement({ type: 'salle_finie', salle: C.salle, valides: P.etat.valides.slice() }));
      }
    }
  }

  async function echanger(mode, texte, opts) {
    if (occupe) return '';
    if (C.salle && !P.etat.equipe) return '';      // mode salles : personne d'identifié devant la console
    occupe = true; dernierEchange = Date.now();
    if (parleur) { parleur.stop(); parleur = null; }
    if (texte) { P.messages.push({ role: 'user', content: texte }); sauver(); }
    try {
      derniersEvts = []; apresParole = [];
      let out = await appel(mode, texte, opts);
      const sp = C.parlerSpecial && mode !== 'debrief' ? C.parlerSpecial(derniersEvts, out) : null;   // réplique enregistrée à la place du texte du worker
      if (sp) { out = sp.texte; C.onTexte(out); }
      if (out && mode !== 'debrief') { P.messages.push({ role: 'assistant', content: out }); sauver(); }
      occupe = false;
      const avant = C.avantParole && mode !== 'debrief' ? C.avantParole(derniersEvts, { ...P.etat, temps_restant: restant() }) : null;   // ex. réplique d'humour
      if (avant) await externe(avant.jouer(), avant.stop, avant.amp);
      if (sp) await externe(sp.jouer(), sp.stop, sp.amp); else await dire(out);
      const suite = apresParole; apresParole = []; for (const f of suite) f();
      return out;
    } catch (e) {
      if (texte && mode === 'chat') { P.messages.pop(); sauver(); }
      C.onErreur(e); occupe = false;
      await dire("Interférences sur la liaison. Répétez, équipage.");
      return '';
    } finally { occupe = false; }
  }

  /* Son joué par la page (intro, indice ou fin enregistrés) : OBS est « en train de parler » pendant ce temps
     (pas de relance, le débriefing attend la fin, parler à OBS coupe le son). */
  function externe(promesse, stop, amp) {
    if (parleur) parleur.stop();
    C.onParle(true); const p = { stop: () => { try { stop && stop(); } catch {} }, amp: amp || (() => 0.5) }; parleur = p;
    return Promise.resolve(promesse).catch((e) => C.onErreur(e)).finally(() => { if (parleur === p) { parleur = null; C.onParle(false); } dernierEchange = Date.now(); });
  }

  /* ---------- Chrono, relance, fins ---------- */
  function boucle() {
    clearInterval(tick);
    tick = setInterval(() => {
      const s = restant(); C.onChrono(s);
      if (!P.debut || P.fin) return;
      if (s <= 0) { terminer('defaite'); return; }
      const silence = (Date.now() - dernierEchange) / 60000;
      if (C.relanceMinutes > 0 && silence >= C.relanceMinutes && !occupe && !parleur && P.etat.indices[P.etat.etape] < 3 && !(C.salle && P.etat.valides.includes(C.salle))) {
        dernierEchange = Date.now(); echanger('relance');
      }
    }, 1000);
  }
  async function terminer(resultat) {
    if (C.salle ? P.conclu : P.fin) return;
    if (C.salle) {
      P.conclu = true; resultat = P.etat.resultat || resultat;
      if (!P.fin) P.fin = Date.now() + (P.decalage || 0);
      serveur('terminer', { resultat }).catch((e) => C.onErreur(e));
    } else P.fin = Date.now();
    P.etat.resultat = resultat; sauver();
    C.onEvenement({ type: resultat === 'victoire' ? 'victoire' : 'temps_ecoule', temps_restant: restant() });
    if (C.debriefAuto) { await new Promise((r) => setTimeout(r, 500)); await silence(); await new Promise((r) => setTimeout(r, C.debriefApresSecondes * 1000)); await OBS.debrief(); }
  }

  /* ---------- Micro (Whisper local) : appuyer pour parler ---------- */
  const micro = {
    async disponible() { return !!(window.DicteeLocale && (await window.DicteeLocale.verifier())); },
    get enCours() { return !!(window.DicteeLocale && window.DicteeLocale.enCours); },
    async commencer() { if (parleur) { parleur.stop(); parleur = null; } await window.DicteeLocale.commencer(); },
    async terminer() {
      const t = (await window.DicteeLocale.terminer()).trim();
      if (t && C.salle && !P.etat.equipe) { if (C.onNomDicte) await C.onNomDicte(t); return t; }
      if (t && C.avantMessage) await C.avantMessage(t);
      if (t) await echanger('chat', t); return t;
    },
    async basculer() { return this.enCours ? this.terminer() : this.commencer(); },
  };

  /* ---------- Mode 4 salles : rooms des équipes tenues par le worker ---------- */
  async function serveur(action, args) {
    if (!C.url || !C.secret) throw new Error('OBS.configurer({ url, secret }) manquant');
    const r = await fetch(C.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Secret': C.secret }, body: JSON.stringify({ action, salle: C.salle, equipe: P.etat.equipe, ...args }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.erreur) throw new Error(j.error || j.erreur || 'Erreur ' + r.status);
    return j;
  }
  function prendre(R) {   // l'état de la room devient celui de la console
    const q = R.equipe; if (!q) return;
    if (R.duree) C.dureeMinutes = R.duree / 60;
    P.decalage = R.serveur - Date.now(); P.debut = q.debut; P.fin = q.fin;
    P.etat = { ...P.etat, etape: C.salle, valides: q.valides, indices: q.indices, equipe: q.nom, resultat: q.resultat };
    sauver(); C.onChrono(restant());
  }

  const OBS = {
    configurer(o) {
      const avant = C.salle; Object.assign(C, o || {}); C.salle = Number(C.salle) || null;
      if (C.salle !== avant) { clearInterval(tick); charger(); }
      if (window.VoixLocale) window.VoixLocale.activer(true); if (P.debut && !P.fin) boucle(); return OBS;
    },
    demarrer(equipe) {
      if (C.salle) return serveur('demarrer').then((R) => { prendre(R); dernierEchange = Date.now(); boucle(); });
      if (!P.debut) { P.debut = Date.now(); P.etat.equipe = String(equipe || '').slice(0, 40); sauver(); } dernierEchange = Date.now(); boucle();
    },
    async entrer(nom, o = {}) {
      nom = String(nom || '').trim().slice(0, 40); if (!nom) return { inconnue: true };
      const R = await serveur('entrer', { equipe: nom, creer: !!o.creer });
      if (R.inconnue) return R;
      const meme = P.etat.equipe && R.equipe && P.etat.equipe.toLowerCase() === R.equipe.nom.toLowerCase();
      if (parleur) parleur.stop(); clearInterval(tick);
      if (!meme) memo.garder();
      const m = meme ? { messages: P.messages, conclu: P.conclu, perso: P.perso } : memo.reprendre(R.equipe.nom) || {};
      P = neuf(); P.messages = m.messages || []; P.conclu = !!m.conclu; P.perso = m.perso || {}; prendre(R);
      dernierEchange = Date.now(); if (P.debut && !P.fin) boucle();
      return R;
    },
    arrivee: (o) => echanger('arrivee', '', o),
    regie: (o) => echanger('regie', '', o),          // mode salles : { consigne: '…' } ou { indice: true } venus de la régie
    async sortir(o = {}) {   // o.garder : l'équipe reste dans la salle (on laisse juste la console à une autre équipe)
      const e = P.etat.equipe; if (parleur) { parleur.stop(); parleur = null; } clearInterval(tick);
      memo.garder();
      if (e && !o.garder) serveur('sortir', { equipe: e }).catch((x) => C.onErreur(x));
      P = neuf(); sauver(); C.onChrono(restant());
    },
    equipes: () => serveur('equipes').then((R) => R.equipes),
    serveur,
    envoyer: async (texte) => { texte = String(texte || '').trim(); if (texte && C.avantMessage) await C.avantMessage(texte); return echanger('chat', texte); },
    get perso() { return P.perso || (P.perso = {}); },   // petites données propres à l'équipe (ex. répliques d'humour déjà dites)
    sauver,
    debrief: async () => { await silence(); const out = await echanger('debrief'); C.onEvenement({ type: 'debrief_fini' }); return out; },
    dire, externe, amplitude, parole, micro,
    arreterParole() { if (parleur) { parleur.stop(); parleur = null; C.onParle(false); } },
    terminer,
    reinitialiser() { if (parleur) parleur.stop(); clearInterval(tick); P = neuf(); sauver(); C.onChrono(restant()); },
    get etat() { return { ...P.etat, salle: C.salle, temps_restant: restant(), en_cours: !!P.debut && !P.fin, conclu: !!P.conclu }; },
    get messages() { return P.messages.slice(); },
    get occupe() { return occupe; },
    get parle() { return !!parleur; },
  };
  window.OBS = OBS;
})();
