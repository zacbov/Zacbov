/* Mode Live (facultatif) : l'étudiant parle au patient avec le micro, le patient répond avec la voix de l'API Gemini Live.
   Le worker (route /live) garde la clé, choisit le modèle (cascade du plus fiable au plus léger) et relaie les messages.
   Micro : PCM 16 bits 16 kHz, envoyé par paquets de 100 ms. Réponse : PCM 16 bits 24 kHz, jouée à la suite.
   Par défaut, le micro se coupe pendant que le patient parle (sans casque, le patient s'entendrait lui-même).
   Avec un casque (LIVE.casque = true), l'étudiant peut couper la parole au patient.
   La conversation (transcriptions) est ajoutée à l'historique de la page : le débriefing fonctionne comme en mode écrit. */
(function () {
  const L = window.LIVE = { actif: false, casque: false, session: null };
  const VOIX = { Homme: 'Charon', Femme: 'Kore', HommeJeune: 'Puck', FemmeAgee: 'Aoede' };
  const b64 = (buf) => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const texte = (d) => (typeof d === 'string' ? d : new TextDecoder().decode(d));   // le relais transmet les trames de Google telles quelles (souvent binaires)
  const sansBalises = (t) => String(t || '').replace(/\s*\[(?:DOC|EMO|ZONE|DECOUVRE):[^\]]*\]/g, '').replace(/\s*\[[A-Z]{2,9}:?[^\]]*$/, '');   // y compris une balise encore incomplète en fin de flux
  const deb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const CAPTEUR = `class C extends AudioWorkletProcessor { constructor(){ super(); this.b = new Int16Array(1600); this.n = 0; }
    process(i){ const x = i[0] && i[0][0]; if (!x) return true; for (let k = 0; k < x.length; k++) { const v = Math.max(-1, Math.min(1, x[k])); this.b[this.n++] = v < 0 ? v * 0x8000 : v * 0x7fff;
      if (this.n === this.b.length) { this.port.postMessage(this.b.buffer.slice(0)); this.n = 0; } } return true; } } registerProcessor('capteur', C);`;

  function voixPour(cas) {
    const f = (cas && cas.fiche) || {}, age = +f.age || 0, femme = /^f/i.test(f.sexe || '') || (!f.sexe && window.A && A.femme);
    return femme ? (age >= 65 ? VOIX.FemmeAgee : VOIX.Femme) : (age && age < 30 ? VOIX.HommeJeune : VOIX.Homme);
  }

  class Lecteur {                                   // audio du patient, joué morceau par morceau ; enveloppe pour les lèvres de l'avatar
    constructor() { this.ctx = L.contexte(24000); this.gain = this.ctx.createGain(); this.gain.connect(this.ctx.destination); this.t = 0; this.srcs = []; this.env = []; this.t0 = null; this.txt = ''; this.h = null; }
    jouer(pcm) {
      const c = this.ctx; if (c.state === 'suspended') c.resume(); this.volume(!(window.A && A.muted));
      const i16 = new Int16Array(pcm), f = new Float32Array(i16.length); for (let k = 0; k < i16.length; k++) f[k] = i16[k] / 32768;
      const buf = c.createBuffer(1, f.length, 24000); buf.copyToChannel(f, 0);
      const s = c.createBufferSource(); s.buffer = buf; s.connect(this.gain);
      const debut = Math.max(c.currentTime + 0.05, this.t); s.start(debut); this.t = debut + buf.duration; this.srcs.push(s);
      s.onended = () => { this.srcs = this.srcs.filter((x) => x !== s); if (!this.srcs.length) this.finTour(); };
      if (this.t0 === null) this.t0 = debut;
      for (let k = 0; k < f.length; k += 480) { let e = 0; const n = Math.min(480, f.length - k); for (let j = 0; j < n; j++) e += f[k + j] * f[k + j]; this.env.push({ t: debut + k / 24000, a: Math.min(1, Math.sqrt(e / n) * 4) }); }
      if (!this.h) this.ouvrirTour();
    }
    ouvrirTour() {                                  // poignée lue par l'avatar (API.flux)
      let fini; const fin = new Promise((r) => (fini = r)), self = this;
      this.h = { fin, _fini: fini,
        stop() { self.couper(); }, demarre() { return self.t0 !== null && self.ctx.currentTime >= self.t0; },
        amp() { const now = self.ctx.currentTime, E = self.env; let lo = 0, hi = E.length - 1; if (hi < 0 || now < E[0].t) return 0; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (E[m].t <= now) lo = m; else hi = m - 1; } return now - E[lo].t < 0.05 ? E[lo].a : 0; },
        position() { const n = (self.txt || 'a').length; return self.t0 === null ? 0 : Math.min(1, Math.max(0, (self.ctx.currentTime - self.t0) * 13 / n)); },
        texte() { return self.txt; } };
      if (window.A && A.flux) A.flux(this.h);
    }
    parle() { if (this.ctx.state !== 'running') return false;   /* contexte bloqué par le navigateur : ne jamais couper le micro pour un son qui ne joue pas */
      return this.srcs.length > 0 || this.ctx.currentTime < this.t + 0.7; }   /* micro coupé jusqu'à 0,7 s après la fin du son : sans casque, le patient s'entendait et se répétait */
    finTour() { if (this.h) { const h = this.h; this.h = null; h._fini(); } this.env = []; this.t0 = null; this.txt = ''; }
    couper() { for (const s of this.srcs) try { s.stop(); } catch (e) {} this.srcs = []; this.t = 0; this.finTour(); }
    volume(on) { this.gain.gain.value = on ? 1 : 0; }
    fermer() { this.couper(); try { this.gain.disconnect(); } catch (e) {} }   /* contexte partagé, gardé ouvert pour le cas suivant */
  }

  class Session {
    constructor(o) { this.o = o; this.ws = null; this.lect = null; this.micro = null; this.eleve = ''; this.patient = ''; this.bulleE = null; this.bulleP = null; this.ferme = false; this.essai = 0; this.modele = ''; }
    async ouvrir() {
      const o = this.o; this.lect = this.lect || new Lecteur(); this.lect.volume(!(window.A && A.muted));
      if (!this.micro) await this.ouvrirMicro();
      return this.ouvrirRelais();   // routeur IA (o.relais) ou route /live du worker des cas : même tuyau, la page envoie le setup
    }
    /* Relais externe transparent (routeur IA, /proxy/gemini-live?secret=…) : la page reçoit du worker des cas les messages « setup »
       de la cascade et les essaie elle-même, un par un, jusqu'au premier setupComplete. */
    async ouvrirRelais() {
      const o = this.o, h = o.hist();
      if (!this.setups) {
        const r = await fetch(o.worker, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Secret': o.secret },
          body: JSON.stringify({ mode: 'live_setup', cas: { enonce: o.cas.enonce, docs: o.docs, fiche: o.cas.fiche || null }, profil: o.profil, pop: o.pop, sexe: (o.cas.fiche && o.cas.fiche.sexe) || '', voix: voixPour(o.cas), hist: h }) });
        const j = await r.json().catch(() => ({})); if (!r.ok || !j.setups) throw new Error(j.error || 'configuration Live refusée (' + r.status + ')');
        this.setups = j.setups;
      } else if (h.length > 2) {                    // reconnexion : on redemande les setups pour y mettre la conversation déjà tenue
        try { const r = await fetch(o.worker, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Secret': o.secret }, body: JSON.stringify({ mode: 'live_setup', cas: { enonce: o.cas.enonce, docs: o.docs, fiche: o.cas.fiche || null }, profil: o.profil, pop: o.pop, sexe: (o.cas.fiche && o.cas.fiche.sexe) || '', voix: voixPour(o.cas), hist: h }) }); const j = await r.json(); if (j.setups) this.setups = j.setups; } catch (e) {}
      }
      const essais = this._essais || [], t0 = Date.now();
      const base = (o.relais || o.worker.replace(/\/+$/, '') + '/live').replace(/^http/, 'ws'), mdp = o.relais ? o.motDePasse : o.secret;
      const url = base + (base.includes('?') ? '&' : '?') + 'secret=' + encodeURIComponent(mdp || '');
      essais.push('relais : ' + base.replace(/^wss?:\/\//, '').split('/')[0]);
      for (const { modele, forme, complet, setup } of this.setups) {
        if (this.ferme) return;
        const nom = modele + ' (' + (forme || (complet ? 'complet' : 'simple')) + ')';
        const res = await new Promise((ok) => {
          let ouvert = false; const ws = new WebSocket(url); ws.binaryType = 'arraybuffer';
          const tm = setTimeout(() => { try { ws.close(); } catch (e) {} ok({ err: 'pas de réponse en 8 s' }); }, 8000);
          ws.onopen = () => { ouvert = true; ws.send(JSON.stringify({ setup })); };
          ws.onmessage = (e) => { clearTimeout(tm); const t = texte(e.data); ws.onclose = null; if (/"setupComplete"/.test(t)) ok({ ws }); else { try { ws.close(); } catch (er) {} ok({ err: 'réponse inattendue : ' + t.slice(0, 120) }); } };
          ws.onclose = (e) => { clearTimeout(tm); ok({ err: ouvert ? 'fermé ' + (e.reason || e.code) : 'connexion refusée (mot de passe ?)', refus: !ouvert }); };
        });
        if (res.ws) {
          essais.push(nom + ' : ok en ' + (Date.now() - t0) + ' ms'); const ws = this.ws = res.ws;
          ws.onmessage = (e) => this.recu(texte(e.data));
          ws.onclose = () => { if (this.ws !== ws || this.ferme) return; this.ws = null; o.etat('Liaison Live coupée, reconnexion…'); if (++this.essai <= 3) setTimeout(() => !this.ferme && this.ouvrir().catch((err) => o.erreur(err.message)), 800); else o.erreur('Liaison Live perdue. Repassez en mode écrit ou relancez le patient.'); };
          this.recu(JSON.stringify({ relais: { modele, essais } })); return;
        }
        essais.push(nom + ' : ' + res.err);
        if (res.refus) { if (o.relais && o.refus) o.refus(); break; }   // relais injoignable ou mot de passe refusé : inutile d'essayer les autres modèles
      }
      if (o.secours && !this._secours) {           // relais de secours (routeur IA, avec son mot de passe) si le worker des cas n'a rien donné
        this._secours = true; this._essais = essais; o.relais = o.secours.relais; o.motDePasse = o.secours.motDePasse(); if (o.motDePasse) return this.ouvrirRelais();
      }
      this.recu(JSON.stringify({ erreur: 'Aucun modèle Live disponible', essais }));
    }
    async ouvrirMicro() {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const ctx = L.contexte(16000), url = URL.createObjectURL(new Blob([CAPTEUR], { type: 'text/javascript' }));
      if (!L._capteur) { L._capteur = ctx.audioWorklet.addModule(url); } await L._capteur; URL.revokeObjectURL(url);
      const src = ctx.createMediaStreamSource(flux), node = new AudioWorkletNode(ctx, 'capteur'), muet = ctx.createGain(); muet.gain.value = 0;
      src.connect(node); node.connect(muet); muet.connect(ctx.destination);   /* relié à la sortie (son coupé) : sinon certains navigateurs ne font pas tourner le capteur */
      let nEnv = 0, nRecu = 0, crete = 0, tLog = performance.now();
      node.port.onmessage = (e) => { nRecu++; const v = new Int16Array(e.data); for (let k = 0; k < v.length; k += 8) crete = Math.max(crete, Math.abs(v[k]));
        if (performance.now() - tLog > 5000) { console.info(`Live : micro ${nRecu} paquets lus, ${nEnv} envoyés, crête ${(crete / 327.68).toFixed(0)} %, son ${ctx.state}, lecture ${this.lect.ctx.state}${this.lect.parle() ? ' (patient parle)' : ''}`); nRecu = 0; nEnv = 0; crete = 0; tLog = performance.now(); }
        if (this.ws && this.ws.readyState === 1 && this.pret && !this.muet && (L.casque || !this.lect.parle())) { nEnv++; this.ws.send(JSON.stringify({ realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: b64(e.data) } } }));   /* forme actuelle de l'API (mediaChunks est déclaré obsolète par Google) */ } };
      this.micro = { flux, ctx, node, src, muet };
    }
    recu(d) {
      let m; try { m = JSON.parse(d); } catch (e) { return; }
      const o = this.o;
      if (m.erreur) { console.warn('Live :', m.erreur, m.essais || ''); return o.erreur(m.erreur + (m.essais ? ' (' + m.essais.join(' ; ') + ')' : '')); }
      if (m.relais) { this.modele = m.relais.modele; this.pret = true; this.essai = 0; console.info('Live :', m.relais.essais.join(' ; ')); o.etat('Live : ' + this.modele, m.relais.essais.join(' ; '));
        if (!this.demarre) { this.demarre = true; this.texte(o.ouverture, false); } return; }
      if (m.fin) { console.info('Live : session fermée par Google', m.fin); return; }
      if (m.goAway) { o.etat('Live : changement de session…'); return; }   // la page rouvrira quand la liaison se fermera
      if (m.toolCall) return this.outils(m.toolCall.functionCalls || []);
      const sc = m.serverContent; if (!sc) return;
      if (sc.interrupted) { this.lect.couper(); this.clore(true); }
      if (sc.inputTranscription && sc.inputTranscription.text) { this.eleve += sc.inputTranscription.text; this.bulleE = this.bulleE || o.bulle('m eleve'); this.bulleE.textContent = this.eleve.trim(); }
      if (sc.outputTranscription && sc.outputTranscription.text) { this.patient += sc.outputTranscription.text; this.lect.txt = sansBalises(this.patient); this.bulleP = this.bulleP || o.bulle('m patient'); this.bulleP.textContent = sansBalises(this.patient).trim(); this.bulleP.scrollIntoView({ block: 'end' }); }
      for (const p of (sc.modelTurn && sc.modelTurn.parts) || []) if (p.inlineData && /audio/.test(p.inlineData.mimeType || 'audio')) this.lect.jouer(deb64(p.inlineData.data));
      if (sc.turnComplete) this.clore(false);
    }
    clore(coupe) {                                  // fin d'un tour : la réplique de l'étudiant puis celle du patient entrent dans l'historique
      for (const m of this.patient.matchAll(/\[(DOC|EMO|ZONE):([^\]]*)\]/g)) {   // balises dites malgré la consigne : appliquées puis retirées
        const v = m[2].trim(); if (m[1] === 'DOC') this.o.outil('tendre_document', { nom: v }); else if (m[1] === 'EMO') this.o.outil('exprimer_emotion', { etat: v.toLowerCase() });
        else { const [partie, cote] = v.toLowerCase().split('-'); this.o.outil('montrer_zone', { partie, cote }); } }
      const e = this.eleve.trim(), p = sansBalises(this.patient).trim(); this.eleve = ''; this.patient = ''; this.bulleE = null; this.bulleP = null;
      if (e) this.o.dit('user', e); if (p && (e || p !== this._dernier)) { this._dernier = p; this.o.dit('assistant', p + (coupe ? ' …' : '')); }   /* réplique répétée à l'identique sans que l'étudiant ait parlé : écho, pas gardée */
    }
    outils(appels) {
      const rep = [];
      for (const c of appels) { try { this.o.outil(c.name, c.args || {}); } catch (e) { console.warn(e); } rep.push({ id: c.id, name: c.name, response: { ok: true } }); }
      if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify({ toolResponse: { functionResponses: rep } }));
    }
    texte(t, eleve = true) {                        // texte tapé, geste du pharmacien, indice : envoyé comme un tour complet
      if (!t || !this.ws || this.ws.readyState !== 1) return false;
      if (eleve) { this.clore(false); }
      this.ws.send(JSON.stringify({ clientContent: { turns: [{ role: 'user', parts: [{ text: t }] }], turnComplete: true } })); return true;
    }
    fermer() { this.ferme = true; try { this.ws && this.ws.close(1000); } catch (e) {} this.ws = null; this.clore(false); if (this.lect) this.lect.fermer(); if (this.micro) { this.micro.flux.getTracks().forEach((t) => t.stop()); try { const m = this.micro; m.node.port.onmessage = null; m.src.disconnect(); m.node.disconnect(); m.muet.disconnect(); } catch (e) {}   /* sinon l'ancien capteur continue de tourner (journaux en double) */ } this.micro = null; }
  }

  L.demarrer = async (o) => { L.arreter(); const s = L.session = new Session(o); try { await s.ouvrir(); } catch (e) { L.session = null; s.fermer(); throw e; } return s; };
  L.arreter = () => { if (L.session) { L.session.fermer(); L.session = null; } };
  L.envoyer = (t, eleve = true) => !!(L.session && L.session.texte(t, eleve));
  L.muet = (on) => { if (L.session) L.session.muet = on; };
  L.volume = (on) => { if (L.session && L.session.lect) L.session.lect.volume(on); };
  /* Contextes audio partagés, créés ou relancés pendant un clic (bouton Live, Patient suivant) : un contexte créé hors clic reste
     « suspended » dans Chrome et Safari → le micro ne produit rien et le son du patient ne joue pas (sans erreur dans la console). */
  L._ctx = {};
  L.contexte = (sr) => { let c = L._ctx[sr]; if (!c || c.state === 'closed') c = L._ctx[sr] = new AudioContext({ sampleRate: sr }); if (c.state !== 'running') c.resume().catch(() => {}); return c; };
  L.preparer = () => { try { L.contexte(16000); L.contexte(24000); } catch (e) {} };
  document.addEventListener('pointerdown', () => { for (const c of Object.values(L._ctx)) if (c.state === 'suspended') c.resume().catch(() => {}); }, true);
  document.addEventListener('keydown', () => { for (const c of Object.values(L._ctx)) if (c.state === 'suspended') c.resume().catch(() => {}); }, true);
  L.disponible = () => !!(window.AudioWorkletNode && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.WebSocket);
})();
