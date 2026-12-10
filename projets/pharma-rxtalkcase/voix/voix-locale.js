/* Voix locales, gratuites et hors ligne (rien n'est envoyé à un service extérieur) :
   - VoixLocale : le patient parle avec Piper (modèles fr_FR mls, upmc, siwis, tom : 20 voix choisies selon le sexe et
     l'âge du patient), phrase par phrase ;
     expose position() et amp() pour caler les lèvres de l'avatar sur le son ;
   - DicteeLocale : l'étudiant dicte sa réponse, Whisper la transcrit dans le navigateur.
   Les modèles se placent dans voix/piper/ et voix/whisper-base/ (voir LISEZMOI_voix.txt). Sans eux, la page reprend la
   voix du navigateur et le bouton micro reste masqué. */
(function () {
  const B = new URL('./', document.currentScript.src).href;
  const existe = (u) => fetch(u, { method: 'HEAD', cache: 'no-store' }).then((r) => { const n = r.headers.get('Content-Length'); return r.ok && (n === null || +n > 1000); }).catch(() => false);   // pas d'en-tête de taille (serveur qui compresse) : présent

  /* Catalogue des voix (choix de Tice). loc = nom du locuteur dans le modèle (speaker_id_map), vide pour un modèle à une voix.
     age : jeune (< 30 ans), adulte (30–54), mature (55–69), agee (≥ 70). poids : priorité dans sa tranche. */
  const MLS = 'fr_FR-mls-medium', UPMC = 'fr_FR-upmc-medium', SIWIS = 'fr_FR-siwis-medium', TOM = 'fr_FR-tom-medium';
  const VOIX = [
    { cle: 'F-mls-12709', modele: MLS, loc: '12709', sexe: 'F', age: 'agee', poids: 3, nom: 'Femme âgée 1' },
    { cle: 'F-mls-8778', modele: MLS, loc: '8778', sexe: 'F', age: 'agee', poids: 3, nom: 'Femme âgée 2' },
    { cle: 'F-mls-12713', modele: MLS, loc: '12713', sexe: 'F', age: 'agee', poids: 3, nom: 'Femme âgée 3' },
    { cle: 'F-mls-9121', modele: MLS, loc: '9121', sexe: 'F', age: 'mature', poids: 3, nom: 'Femme mûre' },
    { cle: 'F-siwis', modele: SIWIS, loc: '', sexe: 'F', age: 'adulte', poids: 2, nom: 'Siwis' },
    { cle: 'F-upmc-jessica', modele: UPMC, loc: 'jessica', sexe: 'F', age: 'adulte', poids: 2, nom: 'Jessica' },
    { cle: 'F-mls-1474', modele: MLS, loc: '1474', sexe: 'F', age: 'adulte', poids: 1, nom: 'Femme 1474' },
    { cle: 'F-mls-4512', modele: MLS, loc: '4512', sexe: 'F', age: 'adulte', poids: 1, nom: 'Femme 4512' },
    { cle: 'F-mls-13634', modele: MLS, loc: '13634', sexe: 'F', age: 'adulte', poids: 1, nom: 'Femme 13634' },
    { cle: 'F-mls-6128', modele: MLS, loc: '6128', sexe: 'F', age: 'adulte', poids: 1, nom: 'Femme 6128' },
    { cle: 'F-mls-5232', modele: MLS, loc: '5232', sexe: 'F', age: 'adulte', poids: 1, nom: 'Femme 5232' },
    { cle: 'F-mls-12823', modele: MLS, loc: '12823', sexe: 'F', age: 'adulte', poids: 1, nom: 'Femme 12823' },
    { cle: 'F-mls-5612', modele: MLS, loc: '5612', sexe: 'F', age: 'jeune', poids: 2, nom: 'Jeune femme' },
    { cle: 'H-mls-7423', modele: MLS, loc: '7423', sexe: 'H', age: 'agee', poids: 3, nom: 'Homme âgé 1' },
    { cle: 'H-mls-9242', modele: MLS, loc: '9242', sexe: 'H', age: 'agee', poids: 2, nom: 'Homme âgé 2' },
    { cle: 'H-mls-10065', modele: MLS, loc: '10065', sexe: 'H', age: 'mature', poids: 3, nom: "Homme d'âge moyen" },
    { cle: 'H-tom', modele: TOM, loc: '', sexe: 'H', age: 'adulte', poids: 2, nom: 'Tom' },
    { cle: 'H-upmc-pierre', modele: UPMC, loc: 'pierre', sexe: 'H', age: 'adulte', poids: 2, nom: 'Pierre' },
    { cle: 'H-mls-1840', modele: MLS, loc: '1840', sexe: 'H', age: 'adulte', poids: 1, nom: 'Homme 1840' },
    { cle: 'H-mls-12501', modele: MLS, loc: '12501', sexe: 'H', age: 'jeune', poids: 2, nom: 'Jeune homme' },
  ];
  const VOISINES = { agee: ['agee', 'mature', 'adulte'], mature: ['mature', 'adulte', 'agee'], adulte: ['adulte', 'mature', 'jeune'], jeune: ['jeune', 'adulte'] };
  const tranche = (age, unite) => {
    if (age == null || isNaN(age)) return 'adulte';
    if (/mois|jour|sem/i.test(unite || '') || age < 15) return 'adulte';   // enfant : c'est le parent qui parle au comptoir
    return age < 30 ? 'jeune' : age < 55 ? 'adulte' : age < 70 ? 'mature' : 'agee';
  };
  const hache = (t) => { let h = 2166136261; for (const c of String(t)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  let presents = null, presentsSync = null;    // modèles réellement déployés dans voix/piper/
  async function verifierModeles() {
    if (!presents) presents = (async () => {
      const noms = [...new Set(VOIX.map((v) => v.modele))], ok = await Promise.all(noms.map((n) => existe(B + 'piper/' + n + '.onnx')));
      return (presentsSync = new Set(noms.filter((n, i) => ok[i])));
    })();
    return presents;
  }
  function choisirDans(P, sexe, age, unite, graine) {   // même cas -> même voix ; cas différents -> voix variées de la bonne tranche
    const s = /^f/i.test(sexe || '') ? 'F' : 'H';
    for (const t of VOISINES[tranche(+age, unite)]) {
      const L = VOIX.filter((v) => v.sexe === s && v.age === t && P.has(v.modele)); if (!L.length) continue;
      let k = hache(graine || '') % L.reduce((a, v) => a + v.poids, 0);
      for (const v of L) { if ((k -= v.poids) < 0) return v; }
    }
    return VOIX.find((v) => v.sexe === s && P.has(v.modele)) || null;   // jamais une voix de l'autre sexe : sans voix locale du bon sexe, voix du navigateur
  }

  /* ---------------- synthèse ---------------- */
  let w = null, actif = false, ctx = null, nId = 0, courante = null, forcee = null;
  /* état visible (bouton de voix de la page) : inactif | chargement | pret | erreur | bloque (son bloqué par le navigateur) */
  let etat = { phase: 'inactif', message: '' }, pause = 0;
  const changer = (phase, message = '') => { if (etat.phase === phase && etat.message === message) return; etat = { phase, message }; try { VoixLocale.onetat && VoixLocale.onetat(etat); } catch {} if (phase === 'erreur' || phase === 'bloque') console.warn('Voix locale (Piper) :', phase, message); else console.info('Voix locale (Piper) :', phase, message); };
  const audio = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx; };
  /* le navigateur ne laisse jouer le son qu'après un geste de l'utilisateur : le contexte audio est ouvert au premier clic ou à la première touche */
  const deverrouiller = () => { try { audio(); } catch {} if (ctx && ctx.state === 'running') { removeEventListener('pointerdown', deverrouiller, true); removeEventListener('keydown', deverrouiller, true); } };
  addEventListener('pointerdown', deverrouiller, true); addEventListener('keydown', deverrouiller, true);
  const attente = new Map(), prets = new Map(), locuteurs = {};
  function travailleur() {
    if (w) return w;
    w = new Worker(B + 'piper-worker.js', { type: 'module' });
    w.onmessage = ({ data: d }) => {
      if (attente.has(d.id)) { const a = attente.get(d.id); attente.delete(d.id); d.type === 'erreur' ? a.ko(new Error(d.message)) : a.ok(d); }
    };
    w.onerror = (e) => { changer('erreur', 'moteur : ' + (e.message || 'worker')); attente.forEach((a) => a.ko(new Error(e.message || 'worker'))); attente.clear(); w = null; prets.clear(); };
    return w;
  }
  const envoyer = (m) => new Promise((ok, ko) => { const id = ++nId; attente.set(id, { ok, ko }); travailleur().postMessage({ ...m, id }); });
  function demarrer(modele) {
    modele = modele || (courante && courante.modele) || UPMC;
    if (!prets.has(modele)) {
      if (etat.phase !== 'pret') changer('chargement', modele);
      const p = envoyer({ type: 'init', modele }).then((d) => { locuteurs[modele] = d.locuteurs || {}; changer('pret', modele); });
      p.catch((e) => { prets.delete(modele); changer('erreur', modele + ' : ' + (e && e.message || e)); }); prets.set(modele, p);
    }
    return prets.get(modele);
  }
  const chauds = new Set();
  function prechauffer(v) {                    // 1re synthèse d'un modèle plus lente (allocation, compilation) : faite d'avance, sans son
    const k = v.modele; if (chauds.has(k)) return; chauds.add(k);
    demarrer(k).then(() => synth('Bonjour.', v, 1)).catch(() => chauds.delete(k));
  }
  const synth = (texte, v, vitesse) => envoyer({ type: 'dire', texte, modele: v.modele, sid: v.loc ? (locuteurs[v.modele] || {})[v.loc] ?? 0 : 0, vitesse });
  /* Découpage en morceaux synthétisés l'un après l'autre. Piper (VITS) prononce mal un morceau très court ou coupé au milieu
     d'une phrase : « Bonjour, » seul sortait marmonné (voix mls surtout : 1,4 s de syllabes inventées pour un mot). On garde donc
     des morceaux d'au moins 40 caractères, coupés à une ponctuation ; la première phrase n'est coupée (à une virgule) que si elle est longue. */
  const phrases0 = (t) => (t.match(/[^.!?…;:]+[.!?…;:]*["»)]*\s*|[.!?…;:]+\s*/g) || [t]).reduce((a, p) => {   // regroupe les fragments trop courts
    if (a.length && (a[a.length - 1].trim().length < 40 || p.trim().length < 12)) a[a.length - 1] += p; else a.push(p); return a; }, []);
  const phrases = (t) => {
    const P = phrases0(t); if (!P.length || P[0].length <= 110) return P;
    const m = /^(.{40,90}?,\s+)(.{30,})$/s.exec(P[0]);
    return m ? [m[1], m[2], ...P.slice(1)] : P;
  };

  function enveloppe(pcm, sr) {               // volume par tranches de 20 ms, normalisé
    const n = Math.max(1, Math.round(sr / 50)), env = new Float32Array(Math.ceil(pcm.length / n)); let mx = 1e-4;
    for (let i = 0; i < env.length; i++) { let s = 0; const a = i * n, b = Math.min(pcm.length, a + n); for (let k = a; k < b; k++) s += pcm[k] * pcm[k]; env[i] = Math.sqrt(s / Math.max(1, b - a)); mx = Math.max(mx, env[i]); }
    for (let i = 0; i < env.length; i++) env[i] = Math.min(1, env[i] / (mx * 0.7));
    return env;
  }

  /* texte -> forme lisible par le phonémiseur (espeak) : unités, abréviations, symboles ; évite les syllabes inventées */
  const UNITES = [[/(\d)\s?mg\/kg\b/gi, '$1 milligrammes par kilo'], [/(\d)\s?g\/l\b/gi, '$1 grammes par litre'], [/(\d)\s?mmol\/l\b/gi, '$1 millimoles par litre'],
    [/(\d)\s?mmhg\b/gi, '$1 millimètres de mercure'], [/(\d)\s?µg\b/gi, '$1 microgrammes'], [/(\d)\s?mg\b/gi, '$1 milligrammes'], [/(\d)\s?ml\b/gi, '$1 millilitres'],
    [/(\d)\s?kg\b/gi, '$1 kilos'], [/(\d)\s?cm\b/gi, '$1 centimètres'], [/(\d)\s?mm\b/gi, '$1 millimètres'], [/(\d)\s?g\b/g, '$1 grammes'], [/(\d)\s?ui\b/gi, '$1 unités'],
    [/(\d)\s?°\s?c\b/gi, '$1 degrés'], [/(\d)\s?°/g, '$1 degrés'], [/(\d)\s?%/g, '$1 pour cent'], [/(\d)\s?h\s?(\d\d)\b/g, '$1 heures $2'], [/(\d)\s?h\b/g, '$1 heures'],
    [/\/\s?j(our)?\b/gi, ' par jour'], [/\/\s?sem(aine)?\b/gi, ' par semaine'], [/\bx\s?(\d)\b/gi, '$1 fois'], [/(\d)\s?x\b/gi, '$1 fois'], [/(\d)\s?(cp|cps)\b/gi, '$1 comprimés']];
  const ABREV = [[/\bDr\.?\s/g, 'docteur '], [/\bPr\.?\s/g, 'professeur '], [/\bMme\b/g, 'madame'], [/\bMlle\b/g, 'mademoiselle'], [/\bM\.\s/g, 'monsieur '], [/\betc\.?/gi, 'et cetera'],
    [/\bcf\.?/gi, 'voir'], [/\bvs\.?\b/gi, 'contre'], [/\bc-à-d\b|\bc\.-à-d\.?/gi, "c'est-à-dire"], [/\bRDV\b/g, 'rendez-vous'], [/\bOK\b/g, "d'accord"], [/\bAINS\b/g, 'anti-inflammatoires']];
  function pourLire(t) {
    let s = String(t || '').normalize('NFC').replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[«»“”"]/g, '').replace(/…/g, '.').replace(/[–—]/g, ', ');
    s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ').replace(/[*_#`~^|<>{}\[\]=+]/g, ' ').replace(/[()]/g, ', ');
    for (const [r, v] of UNITES) s = s.replace(r, v);
    for (const [r, v] of ABREV) s = s.replace(r, v);
    s = s.replace(/(\d)\s*-\s*(\d)/g, '$1 à $2').replace(/(\d)\s*\/\s*(\d)/g, '$1 sur $2').replace(/(\d) (\d{3})\b/g, '$1$2').replace(/&/g, ' et ').replace(/@/g, ' arobase ');
    s = s.replace(/\b([A-Z]{2,5})\b/g, (m) => (/^[AEIOUY]/.test(m) && m.length > 3 ? m.toLowerCase() : m.split('').join(' ')));   // sigles épelés (sauf ceux qui se lisent)
    return s.replace(/\s+([,.!?;:])/g, '$1').replace(/([,.;:])(?=[^\s\d])/g, '$1 ').replace(/,\s*,/g, ',').replace(/,\s*([.!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  }
  function parler(texte, o = {}) {
    audio();
    const v = (o.voix && VOIX.find((x) => x.cle === o.voix)) || forcee || (courante && (!o.sexe || /^f/i.test(o.sexe) === (courante.sexe === 'F')) ? courante : null)
      || (presentsSync && choisirDans(presentsSync, o.sexe || 'Homme', o.age, o.age_unite, o.graine));   // voix du bon sexe parmi les modèles présents
    if (!v) return null;
    const P = phrases(texte), total = texte.length || 1;
    const segs = []; let off = 0, arret = false, fin0 = 0;
    P.forEach((p) => { segs.push({ off, len: p.length, debut: null, duree: 0, env: null, src: null }); off += p.length; });
    const sons = P.map((p) => demarrer(v.modele).then(() => synth(pourLire(p) || p.trim(), v, o.vitesse || 1)));   // le worker les traite dans l'ordre
    const fin = (async () => {
      await sons[0];
      if (ctx.state !== 'running') {           // son bloqué (aucun clic sur la page depuis son ouverture) : on attend un peu le déverrouillage
        await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
        if (ctx.state !== 'running') { changer('bloque', 'cliquez dans la page pour autoriser le son'); throw new Error('son bloqué par le navigateur'); }
      }
      if (etat.phase === 'bloque' || etat.phase === 'erreur') changer('pret');
      let t = ctx.currentTime + 0.03;
      for (let i = 0; i < P.length; i++) {
        const d = await sons[i]; if (arret) return;
        const s = segs[i]; if (!d.pcm.length) continue;
        const buf = ctx.createBuffer(1, d.pcm.length, d.sr); buf.copyToChannel(d.pcm, 0);
        const src = ctx.createBufferSource(); src.buffer = buf; src.connect(ctx.destination);
        t = Math.max(t, ctx.currentTime + 0.02); src.start(t);
        Object.assign(s, { debut: t, duree: buf.duration, env: enveloppe(d.pcm, d.sr), src }); t += buf.duration; fin0 = t;
      }
      while (!arret && ctx.currentTime < fin0) await new Promise((r) => setTimeout(r, 50));
    })();
    const courant = () => { const now = ctx.currentTime; for (let i = segs.length - 1; i >= 0; i--) if (segs[i].debut != null && now >= segs[i].debut) return segs[i]; return null; };
    return {
      fin,
      demarre() { const now = ctx.currentTime; return segs.some((s) => s.debut != null && now >= s.debut); },
      position() { const s = courant(); if (!s) return 0; return Math.min(1, (s.off + s.len * Math.min(1, (ctx.currentTime - s.debut) / s.duree)) / total); },
      amp() { const s = courant(); if (!s || !s.env) return 0; const k = Math.floor((ctx.currentTime - s.debut) * 50); return k < s.env.length ? s.env[k] : 0; },
      stop() { arret = true; segs.forEach((s) => { try { s.src && s.src.stop(); } catch {} }); },
    };
  }

  const VoixLocale = {
    voix: VOIX,
    disponible: null,
    async verifier() { if (this.disponible === null) this.disponible = (await verifierModeles()).size > 0; return this.disponible; },
    modeles: () => verifierModeles(),
    /* Voix du patient pour un cas : sexe et âge de la fiche, tirage stable par identifiant du cas. */
    async pourCas(c) {
      const f = (c && c.fiche) || {}, P = await verifierModeles();
      courante = choisirDans(P, f.sexe, f.age, f.age_unite, c && c.id);
      if (actif && courante) prechauffer(courante);
      return courante;
    },
    courante: () => forcee || courante,
    forcer(cle) { forcee = (cle && VOIX.find((v) => v.cle === cle)) || null; try { cle ? localStorage.setItem('voixForcee', cle) : localStorage.removeItem('voixForcee'); } catch {} return forcee; },
    async activer(on = true) {
      actif = on && (await this.verifier());
      if (actif && !prets.size) {               // préchargement différé : la page et le classeur d'abord, la voix (~70 Mo, en cache ensuite) quand le navigateur est libre
        const go = () => demarrer().catch((e) => console.warn('Voix locale :', e));
        (window.requestIdleCallback || ((f) => setTimeout(f, 1))) (() => setTimeout(go, 3000), { timeout: 6000 });
      }
      return actif;
    },
    desactiver() { actif = false; },
    suspendre(ms) { pause = Date.now() + ms; changer('erreur', 'voix du navigateur pendant ' + Math.round(ms / 1000) + ' s après plusieurs échecs'); },
    etat: () => etat,
    onetat: null,
    active: () => actif && Date.now() > pause,
    parler,
    precharger: (m) => demarrer(m),
  };
  try { const k = localStorage.getItem('voixForcee'); if (k) forcee = VOIX.find((v) => v.cle === k) || null; } catch {}

  /* ---------------- dictée ---------------- */
  let ww = null, wpret = null, nT = 0; const wAtt = new Map();
  function wDemarrer(etat) {
    if (wpret) return wpret;
    wpret = new Promise((ok, ko) => {
      ww = new Worker(B + 'whisper-worker.js', { type: 'module' });
      ww.onmessage = ({ data: d }) => {
        if (d.type === 'etat') etat && etat(d.texte);
        else if (d.type === 'pret') ok();
        else if (d.type === 'erreur' && !wAtt.has(d.id)) ko(new Error(d.message));
        else if (wAtt.has(d.id)) { const a = wAtt.get(d.id); wAtt.delete(d.id); d.type === 'erreur' ? a.ko(new Error(d.message)) : a.ok(d); }
      };
      ww.onerror = (e) => ko(new Error(e.message || 'worker'));
      ww.postMessage({ type: 'init' });
    });
    wpret.catch(() => { wpret = null; });
    return wpret;
  }
  let rec = null, flux = null, morceaux = [];
  const DicteeLocale = {
    disponible: null,
    async verifier() { if (this.disponible === null) this.disponible = await existe(B + 'whisper-base/onnx/encoder_model_quantized.onnx'); return this.disponible; },
    precharger: (etat) => wDemarrer(etat),
    get enCours() { return !!rec; },
    async commencer() {
      flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
      morceaux = []; rec = new MediaRecorder(flux); rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data); rec.start();
    },
    async terminer(etat) {
      if (!rec) return '';
      const r = rec; rec = null;
      await new Promise((ok) => { r.onstop = ok; r.stop(); }); flux.getTracks().forEach((t) => t.stop());
      const blob = new Blob(morceaux, { type: r.mimeType });
      const ac = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });   // décodage + rééchantillonnage à 16 kHz
      const ab = await ac.decodeAudioData(await blob.arrayBuffer()); ac.close();
      const audio = ab.getChannelData(0).slice();
      await wDemarrer(etat); etat && etat('Transcription…');
      const d = await new Promise((ok, ko) => { const id = ++nT; wAtt.set(id, { ok, ko }); ww.postMessage({ type: 'texte', id, audio }, [audio.buffer]); });
      return d.texte;
    },
    annuler() { if (rec) { try { rec.stop(); } catch {} rec = null; } if (flux) flux.getTracks().forEach((t) => t.stop()); },
  };
  window.VoixLocale = VoixLocale; window.DicteeLocale = DicteeLocale;
})();
