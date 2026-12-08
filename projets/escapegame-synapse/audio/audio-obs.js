/* audio-obs.js : répliques enregistrées d'OBS (mp3) jouées par la console, avec les lèvres de Cynthia calées sur le son.
   - Intro à l'ouverture de la page, puis demande du nom d'équipe ; « Démarrer » lance la fin du compte à rebours.
   - Indices enregistrés : joués à la place du texte du worker quand OBS donne le 1er indice des étapes 1, 2 et 3.
   - Fins : victoire (extraction réussie) et défaite (chrono à 00:00) ; le débriefing d'OBS suit.
   Mode 4 salles (?salle=N) : pas d'intro à l'ouverture ; elle se joue quand une NOUVELLE équipe donne son nom
   (sans la phrase « Démarrer »), puis le compte à rebours. Une équipe qui revient dans une autre salle n'a pas l'intro.
   Pour changer un texte ou un fichier, modifier AUDIO ci-dessous. Un fichier absent : la réplique est dite par la voix Piper.
   Les textes servent aux sous-titres et au mouvement des lèvres (garder le texte réellement prononcé). */
window.AUDIO_OBS = {
  dossier: 'audio/',
  levres: 1.5,   // ouverture de la bouche de Cynthia sur la voix (1 = normal, plus = bouche plus ouverte)
  intro: [
    { voix: 'intro1-alerte.mp3', texte: 'Alerte critique. Niveau de confinement maximal activé sur la station orbitale Observatoire-Quatre.' },
    { voix: 'intro2-bienvenue.mp3', texte: "Bienvenue à bord du nano submersible Synapse-Un, équipage de l'unité onze-quarante-quatre." },
    { voix: 'intro3-miniaturises.mp3', texte: "Vous venez d'être miniaturisés et injectés avec succès dans la circulation sanguine du Commandant Xavier Declèves." },
    { voix: 'intro4-commandant.mp3', texte: 'Statut vital du Commandant : critique. Il y a douze minutes, une cyber-attaque neuronale a libéré une toxine extraterrestre inconnue dans l\'atmosphère du laboratoire : le Xéno-Opioïde. Le Commandant est actuellement maintenu en stase cryogénique d\'urgence, mais ses défenses cérébrales cèdent.' },
    { voix: 'intro5-mission.mp3', texte: "Votre mission est vitale. Vous disposez de très exactement soixante minutes avant l'arrêt définitif du caisson de stase." },
    { voix: 'intro6-sauver.mp3', texte: 'Pour sauver le Commandant, vous devez :' },
    { voix: 'intro7-objectifs.mp3', texte: "Premièrement : stabiliser votre trajectoire dans le plasma sanguin. Deuxièmement : pirater le bouclier énergétique de la Barrière Hémato-Encéphalique et neutraliser ses drones d'efflux P-gp. Troisièmement : recalibrer le réacteur neuronal au Lithium-Sept afin de synthétiser et d'administrer l'antidote quantique, avant de déclencher votre extraction par voie métabolique." },
    { voix: 'intro8-protocoles.mp3', texte: 'Attention : les protocoles de sécurité du Commandant sont cryptés selon les lois de la pharmacocinétique et de la toxicologie. Fouillez le module, analysez les données biologiques et coopérez. Je reste connectée à vos fréquences pour vous assister en cas de blocage.' },
    { voix: 'demarrer.mp3', texte: "Équipage, inscrivez le nom de votre unité dans la console, puis appuyez sur « Démarrer » pour lancer le compte à rebours." },
  ],
  /* mode 4 salles : transmissions générales dites par OBS (voix Piper, car le nom de l'équipe change à chaque partie).
     {equipe} est remplacé par le nom de l'équipe. annonceVfx : petit signal joué avant (facultatif, à enregistrer). */
  annonceVfx: 'annonce-vfx.mp3',
  annonces: {
    depart: "Transmission générale. L'unité {equipe} vient d'être injectée dans l'organisme du Commandant.",
    etape1: "Transmission générale. L'unité {equipe} a stabilisé sa trajectoire dans le flux sanguin.",
    etape2: "Transmission générale. L'unité {equipe} vient de franchir la barrière hémato-encéphalique.",
    etape3: "Transmission générale. L'unité {equipe} a stabilisé le réacteur au Lithium-Sept.",
    etape4: "Transmission générale. L'unité {equipe} a reconstitué et transmis le message final.",
    dix_minutes: "Alerte générale. Il ne reste plus que dix minutes à l'unité {equipe}.",
    victoire: "Transmission générale. L'unité {equipe} a sauvé le Commandant Declèves. Les autres unités, il est encore temps.",
    defaite: "Transmission générale. Nous avons perdu le contact avec l'unité {equipe}.",
  },
  /* les 6 équipes (noms fixes) : boutons d'accueil, et nom dit en mp3 dans les transmissions générales */
  equipes: [
    { nom: 'Les Mutants Anonymes', voix: 'equipe-mutants-anonymes.mp3' },
    { nom: 'La Dernière Manip', voix: 'equipe-derniere-manip.mp3' },
    { nom: 'Les Survivants du Labo', voix: 'equipe-survivants-du-labo.mp3' },
    { nom: 'Manip ou Crève', voix: 'equipe-manip-ou-creve.mp3' },
    { nom: 'Les Gants Percés', voix: 'equipe-gants-perces.mp3' },
    { nom: "Les Pipettes de l'Extrême", voix: 'equipe-pipettes-extreme.mp3' },
  ],
  /* transmissions générales enregistrées en 3 morceaux : [début, nom de l'équipe, fin]. Les blancs au début et à la fin
     de chaque fichier sont coupés et les morceaux s'enchaînent sans trou (annoncesBlanc ms entre deux morceaux).
     Un morceau absent : toute la phrase est dite par la voix Piper. */
  annoncesBlanc: 60,
  annoncesMp3: {
    depart: ['annonce-debut.mp3', '{equipe}', 'annonce-fin-depart.mp3'],
    etape1: ['annonce-debut.mp3', '{equipe}', 'annonce-fin-etape1.mp3'],
    etape2: ['annonce-debut.mp3', '{equipe}', 'annonce-fin-etape2.mp3'],
    etape3: ['annonce-debut.mp3', '{equipe}', 'annonce-fin-etape3.mp3'],
    etape4: ['annonce-debut.mp3', '{equipe}', 'annonce-fin-etape4.mp3'],
    victoire: ['annonce-debut.mp3', '{equipe}', 'annonce-fin-victoire.mp3'],
    dix_minutes: ['annonce-debut-dix-minutes.mp3', '{equipe}'],
    defaite: ['annonce-debut-defaite.mp3', '{equipe}'],
  },
  accueil: [{ voix: 'accueil-salle.mp3', texte: 'Équipage, identifiez-vous : donnez-moi le nom de votre unité.' }],   // mode salles, console libre
  lancement: [{ voix: 'lancement-compte-a-rebours.mp3', texte: 'Initialisation du compte à rebours… Soixante minutes… Bonne chance, équipage.' }],
  /* répliques d'humour quand l'équipe bloque : jouées juste avant la réponse d'OBS (fichier mp3, sinon voix Piper).
     etape : 0 = toutes les salles, sinon l'énigme visée. quand : 'faux' (mauvaise réponse), 'bloque' (silence ou indice
     demandé), 'repete' (la même mauvaise réponse revient), 'urgence' (moins de 10 min). code : mauvaise réponse précise.
     Au plus une réplique toutes les 2 min 30 par équipe, jamais deux fois la même pour une équipe. */
  blaguesEcart: 150,
  blagues: [
    { voix: 'blague01.mp3', etape: 1, quand: 'faux', code: '7249', texte: "Vous classez les tubes du plus grand au plus petit ? Bravo. Le Commandant Declèves va dériver en orbite encore un moment, pendant que vous révisez l'ordre croissant." },
    { voix: 'blague02.mp3', etape: 1, quand: 'bloque', texte: "Diviser la clairance par le volume de distribution, c'est censé être un échauffement de paillasse. Même la poubelle de la salle a déjà compris l'ordre des chiffres." },
    { voix: 'blague03.mp3', etape: 2, quand: 'bloque', texte: "Vous cherchez la carte moléculaire dans des endroits où même un transporteur d'efflux n'irait pas fouiller." },
    { voix: 'blague04.mp3', etape: 3, quand: 'faux', texte: "Vous êtes censés être experts pour franchir les barrières les plus sélectives du cerveau, et vous bloquez devant un code à trois chiffres ?" },
    { voix: 'blague05.mp3', etape: 3, quand: 'bloque', texte: "Multiplier par vingt-quatre heures, ça ne veut pas dire passer vingt-quatre heures sur le calcul !" },
    { voix: 'blague06.mp3', etape: 3, quand: 'bloque', texte: "On dirait un déficit ionique sévère en neurones actifs dans la salle. Il faudrait peut-être augmenter la dose de concentration." },
    { voix: 'blague07.mp3', etape: 0, quand: 'repete', texte: "Attention, je détecte tous les biomarqueurs d'une rechute dans la même fausse piste qu'il y a dix minutes." },
    { voix: 'blague08.mp3', etape: 0, quand: 'faux', texte: "Vous manipulez les objets avec beaucoup d'assurance, mais pour l'instant, votre stratégie a exactement la même efficacité qu'un placebo." },
    { voix: 'blague09.mp3', etape: 0, quand: 'bloque', texte: "On parle d'optimisation thérapeutique à l'U M R onze-quarante-quatre, mais niveau optimisation du temps de réflexion, il va falloir revoir la posologie." },
    { voix: 'blague10.mp3', etape: 0, quand: 'bloque', texte: "Alerte rouge : on assiste à une chute brutale du débit d'idées dans la salle. Quelqu'un a un thrombolytique pour déboucher la réflexion ?" },
    { voix: 'blague11.mp3', etape: 0, quand: 'bloque', texte: "Ne vous agrégez pas tous comme des plaquettes devant la même boîte : vous êtes en train de provoquer un caillot dans l'avancée du jeu !" },
    { voix: 'blague12.mp3', etape: 0, quand: 'bloque', texte: "Je vous rassure, il n'y a pas besoin de rédiger un dossier A N R de quarante pages pour comprendre l'énigme." },
    { voix: 'blague13.mp3', etape: 0, quand: 'bloque', texte: "Ne cherchez pas une figure supplémentaire ou un contrôle négatif dans la pièce : il n'y a pas de reviewer à convaincre sur cette énigme." },
    { voix: 'blague14.mp3', etape: 0, quand: 'urgence', texte: "Il reste moins de temps que pour faire passer un protocole en comité d'éthique : dépêchez-vous de trouver la solution !" },
  ],
  niveauIndice: 1,   // l'indice enregistré remplace ce niveau de l'échelle d'indices du worker (1, 2 ou 3)
  indices: {
    1: [{ vfx: 'indice1-vfx.mp3' }, { voix: 'indice1-v2.mp3', texte: "Alerte de trajectoire, équipage. Vos calculs de propulsion semblent imprécis. Pour chaque propulseur, divisez la clairance par le volume de distribution : vous obtenez sa constante d'élimination, k e. Classez ensuite les tubes du plus petit k e au plus grand, et relevez les chiffres cachés dans cet ordre. Le temps presse." }],
    2: [{ vfx: 'indice2-vfx.mp3' }, { voix: 'indice2-v2.mp3', texte: "Attention, les drones P-gp repoussent toujours notre coque. N'essayez pas de forcer le passage avec un substrat classique : pour franchir la barrière hémato-encéphalique, il faut neutraliser la pompe d'efflux elle-même, avec un inhibiteur. Retrouvez les quatre fiches moléculaires cachées dans la pièce, et examinez bien celle de la molécule validée." }],
    3: [{ vfx: 'indice3-vfx.mp3' }, { voix: 'indice3-v2.mp3', texte: "Instabilité neuronale détectée. Équipage, tout est sur votre fiche : la concentration cible, la clairance et la durée du traitement. Multipliez la concentration cible par la clairance, puis par vingt-quatre heures pour couvrir un cycle complet." }],
    4: [{ vfx: 'indice4-vfx.mp3' }, { voix: 'indice4.mp3', texte: "Commencez par ce que vous savez déjà : la toxine porte un nom, et ce mot composé occupe la plus longue case de la première ligne." }],
  },
  victoire: [{ vfx: 'fin-victoire-vfx.mp3' }, { voix: 'fin-victoire-v2.mp3', texte: "Message final reçu. Le Xéno-Opioïde est éliminé, le cerveau du Commandant est sauvé. Le nano submersible Synapse-Un a quitté l'organisme du Commandant Declèves. Ses constantes neuronales sont revenues à la normale et la stase cryogénique est levée. Félicitations, équipage de l'unité onze-quarante-quatre, vous avez sauvé le Commandant et la station Observatoire-Quatre. Fin de transmission." }],
  defaite: [{ vfx: 'fin-defaite-vfx.mp3' }, { voix: 'fin-defaite.mp3', texte: 'Temps écoulé. Fin du cycle de stase cryogénique. La barrière hémato-encéphalique a cédé face au Xéno-Opioïde et le nano submersible est piégé dans le système nerveux central. Échec du protocole de sauvetage. Réinitialisation du système de simulation dans trois… deux… un…' }],
};

(() => {
  const CFG = window.AUDIO_OBS, $ = (id) => document.getElementById(id);
  let ctx = null, amp = 0, seq = 0, enCours = null;
  const contexte = () => ctx || (ctx = new (window.AudioContext || window.webkitAudioContext)());
  const existe = {};
  const verifier = (f) => existe[f] ?? (existe[f] = fetch(CFG.dossier + f, { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok).catch(() => false));

  /* gain automatique des lèvres : l'enveloppe brute d'une voix enregistrée est faible (≈ 0,05) et varie d'un fichier à
     l'autre ; on la ramène à 0–1 par rapport au pic récent, pour que la bouche s'ouvre franchement sur chaque syllabe */
  function agc(h, gain = CFG.levres || 1.5) {
    let pic = 0.02, lisse = 0;
    const brut = h.amp.bind(h);
    h.amp = () => { const a = brut(); pic = Math.max(pic * 0.997, a, 0.02); const x = Math.min(1, Math.max(0, (a / pic - 0.12) / 0.88) * gain); lisse += (x - lisse) * (x > lisse ? 0.6 : 0.35); return lisse; };
    return h;
  }
  /* un fichier joué dans la page, avec son enveloppe (amplitude) pour les lèvres et le halo */
  function lecteur(f) {
    const el = new Audio(CFG.dossier + f); el.preload = 'auto';
    let an = null, buf = null;
    try { const c = contexte(), s = c.createMediaElementSource(el); an = c.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(an.fftSize); s.connect(an); an.connect(c.destination); } catch {}
    const h = {
      fin: new Promise((ok, ko) => { el.onended = ok; el.onerror = () => ko(new Error('Audio introuvable : ' + f)); el.play().catch(ko); }),
      stop() { el.pause(); el.onended && el.onended(); },
      demarre: () => !el.paused && el.currentTime > 0.02,
      position: () => (el.duration ? Math.min(1, el.currentTime / el.duration) : 0),
      amp() { if (!an) return el.paused ? 0 : 0.5; an.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / buf.length); },
    };
    return agc(h);
  }
  /* réplique : Cynthia parle (lèvres sur le son) ; sans avatar, le son seul */
  async function replique(it, id) {
    if (id !== seq) return;
    if (it.texte && $('soustitre')) $('soustitre').textContent = it.texte;
    if (it.vfx) { if (!(await verifier(it.vfx))) return; const h = lecteur(it.vfx); enCours = h; await h.fin.catch(() => {}); return; }
    const A = window.Cynthia;
    if (!(await verifier(it.voix))) { if (id === seq) await (A ? A.say(it.texte) : Promise.resolve()); return; }   // fichier absent : voix Piper
    if (A) {
      const piper = A.voixExterne; let h = null;
      A.voixExterne = { active: () => true, parler: () => (h = enCours = lecteur(it.voix)) };
      try { await A.say(it.texte); } finally { A.voixExterne = piper; }
    } else { const h = lecteur(it.voix); enCours = h; await h.fin.catch(() => {}); }
  }
  function jouer(liste) {
    const id = ++seq;
    for (const it of liste) { const f = it.voix || it.vfx; if (f) verifier(f).then((ok) => ok && fetch(CFG.dossier + f).catch(() => {})); }   // préchargement : pas de blanc entre deux fichiers
    const p = (async () => { for (const it of liste) { if (id !== seq) break; await replique(it, id); if (id === seq) await new Promise((r) => setTimeout(r, it.vfx ? 150 : 450)); } })();
    return { p, stop: arreter };
  }
  function arreter() { seq++; if (enCours) enCours.stop(); enCours = null; if (window.Cynthia) window.Cynthia.stop(); }
  const ampli = () => (enCours && enCours.demarre() ? enCours.amp() : 0);
  /* passe par OBS : pendant le son, OBS « parle » (pas de relance, le débriefing attend, parler à OBS coupe le son) */
  const viaOBS = (liste) => { OBS.arreterParole(); const j = jouer(liste); return OBS.externe(j.p, arreter, ampli); };

  /* transmission générale en morceaux (début + nom + fin) : décodés, blancs coupés, enchaînés à l'échantillon près */
  const tampons = {};
  const tampon = (f) => tampons[f] || (tampons[f] = fetch(CFG.dossier + f).then((r) => { if (!r.ok) throw new Error('absent'); return r.arrayBuffer(); })
    .then((b) => contexte().decodeAudioData(b)).then(rogner).catch((e) => { console.warn('Annonce : morceau indisponible', f, e && e.message); delete tampons[f]; return null; }));
  function rogner(buf) {   // coupe les blancs de début et de fin (seuil -46 dB), en gardant 25 ms de marge
    const d = buf.getChannelData(0), seuil = 0.005, marge = Math.floor(buf.sampleRate * 0.025);
    let i = 0, j = d.length - 1; while (i < j && Math.abs(d[i]) < seuil) i++; while (j > i && Math.abs(d[j]) < seuil) j--;
    i = Math.max(0, i - marge); j = Math.min(d.length - 1, j + marge);
    const out = contexte().createBuffer(buf.numberOfChannels, Math.max(1, j - i + 1), buf.sampleRate);
    for (let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).subarray(i, j + 1), c);
    return out;
  }
  const cleNom = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const equipeFixe = (nom) => (CFG.equipes || []).find((q) => cleNom(q.nom) === cleNom(nom));
  function suite(buffers) {   // lecteur compatible avec lecteur() (lèvres, halo) pour une suite de tampons
    const c = contexte(), an = c.createAnalyser(); an.fftSize = 1024; an.connect(c.destination);
    const buf = new Float32Array(an.fftSize), blanc = (CFG.annoncesBlanc ?? 60) / 1000, t0 = c.currentTime + 0.05;
    let t = t0; const S = buffers.map((b) => { const s = c.createBufferSource(); s.buffer = b; s.connect(an); s.start(t); t += b.duration + blanc; return s; });
    const total = t - blanc - t0; let fini;
    const h = {
      fin: new Promise((ok) => { fini = ok; S[S.length - 1].onended = () => ok(); }),
      stop() { for (const s of S) { try { s.stop(); } catch {} } fini(); },
      demarre: () => c.currentTime >= t0,
      position: () => Math.min(1, Math.max(0, (c.currentTime - t0) / total)),
      amp() { an.getFloatTimeDomainData(buf); let x = 0; for (let i = 0; i < buf.length; i++) x += buf[i] * buf[i]; return Math.sqrt(x / buf.length); },
    };
    return agc(h);
  }
  /* renvoie { fin } quand l'annonce part, null si un morceau manque (l'appelant fait dire la phrase par Piper) */
  async function annonce(type, equipe, texte) {
    const plan = (CFG.annoncesMp3 || {})[type], q = equipeFixe(equipe);
    if (!plan || !q) return null;
    const B = await Promise.all(plan.map((f) => tampon(f === '{equipe}' ? q.voix : f)));
    if (B.some((b) => !b)) return null;
    const id = ++seq;
    const p = (async () => {
      if (CFG.annonceVfx && (await verifier(CFG.annonceVfx)) && id === seq) { const h = lecteur(CFG.annonceVfx); enCours = h; await h.fin.catch(() => {}); await new Promise((r) => setTimeout(r, 150)); }
      if (id !== seq) return;
      if (texte && $('soustitre')) $('soustitre').textContent = texte;
      const A = window.Cynthia;
      if (A) { const piper = A.voixExterne; A.voixExterne = { active: () => true, parler: () => (enCours = suite(B)) }; try { await A.say(texte || '…'); } finally { A.voixExterne = piper; } }
      else { const h = enCours = suite(B); await h.fin; }
    })();
    OBS.arreterParole(); return { fin: OBS.externe(p, arreter, ampli) };   // objet (pas une promesse) : l'appelant sait que c'est parti
  }
  for (const q of CFG.equipes || []) setTimeout(() => tampon(q.voix), 3000);   // préchargement
  for (const f of new Set(Object.values(CFG.annoncesMp3 || {}).flat().filter((f) => f !== '{equipe}'))) setTimeout(() => tampon(f), 3000);

  const SALLE = Number(new URLSearchParams(location.search).get('salle')) || 0;
  window.AudioOBS = { agc, jouer: viaOBS, arreter, amplitude: ampli, intro: () => viaOBS(CFG.intro), lancement: () => viaOBS(CFG.lancement),
    introSalle: () => viaOBS(CFG.intro.filter((x) => x.voix !== 'demarrer.mp3')), accueil: () => viaOBS(CFG.accueil || []),
    debloquer: async () => { try { await contexte().resume(); } catch {} }, annonce, equipeFixe, equipes: () => (CFG.equipes || []).map((q) => q.nom),
    fichiers: () => { const L = [], f = (x) => x && (x.voix || x.vfx) && L.push(...[x.vfx, x.voix].filter(Boolean));
      for (const k of ['intro', 'accueil', 'lancement', 'victoire', 'defaite', 'blagues']) (CFG[k] || []).forEach(f);
      Object.values(CFG.indices || {}).forEach((l) => l.forEach(f)); (CFG.equipes || []).forEach(f);
      if (CFG.annonceVfx) L.push(CFG.annonceVfx); Object.values(CFG.annoncesMp3 || {}).flat().forEach((x) => x !== '{equipe}' && L.push(x));
      return [...new Set(L)].filter((x) => SALLE ? x !== 'demarrer.mp3' : true); } };

  /* indices enregistrés : à la place du texte du worker */
  function choisirBlague(evts, etat) {
    const L = CFG.blagues || []; if (!L.length || evts.some((x) => ['code_valide', 'extraction', 'mission_accomplie'].includes(x.type)) || etat.resultat) return null;
    const perso = OBS.perso, dites = perso.blagues || (perso.blagues = []), maintenant = Date.now();
    const faux = evts.find((x) => x.type === 'faux'), etape = OBS.etat.salle || etat.etape;
    if (faux) { perso.fauxPrecedents = (perso.fauxPrecedents || []).concat(faux.valeur).slice(-6); }
    if (maintenant - (perso.blagueT || 0) < (CFG.blaguesEcart || 150) * 1000) { OBS.sauver(); return null; }
    const repete = faux && (perso.fauxPrecedents || []).slice(0, -1).includes(faux.valeur);
    const spontane = evts.some((x) => x.type === 'indice' && x.spontane), indice = evts.find((x) => x.type === 'indice' && !x.spontane);
    const presse = etat.temps_restant !== null && etat.temps_restant < 600;
    let quand = repete ? ['repete', 'faux'] : faux ? ['faux'] : spontane || (indice && indice.niveau >= 2) || evts.some((x) => x.type === 'presque') ? ['bloque'] : null;
    if (!quand) { OBS.sauver(); return null; }
    if (!repete && !spontane && Math.random() < 0.4) { OBS.sauver(); return null; }   // pas à chaque fois
    if (presse) quand = ['urgence', ...quand];
    const libres = L.filter((b) => !dites.includes(b.voix) && (!b.etape || b.etape === etape));
    const precis = faux && libres.find((b) => b.code && b.code === faux.valeur && b.etape === etape);
    const b = precis || quand.map((q) => libres.filter((x) => x.quand === q && !x.code).sort((a, c) => (c.etape > 0) - (a.etape > 0))[0]).find(Boolean);
    if (!b) { OBS.sauver(); return null; }
    dites.push(b.voix); perso.blagueT = maintenant; OBS.sauver();
    return { jouer: () => jouer([b]).p, stop: arreter, amp: ampli };
  }
  OBS.configurer({
    avantParole: choisirBlague,
    parlerSpecial: (evts) => {
      const e = evts.find((x) => x.type === 'indice' && x.niveau === CFG.niveauIndice && CFG.indices[x.etape]);
      if (!e) return null;
      const liste = CFG.indices[e.etape], j = { texte: liste.filter((x) => x.texte).map((x) => x.texte).join(' ') };
      return { texte: j.texte, jouer: () => jouer(liste).p, stop: arreter, amp: ampli };
    },
  });
  addEventListener('obs-evenement', (ev) => {
    const t = ev.detail.type;
    if (t === 'victoire') viaOBS(CFG.victoire); else if (t === 'temps_ecoule') viaOBS(CFG.defaite);
  });
  if (!SALLE) {
    addEventListener('obs-demarre', () => { viaOBS(CFG.lancement); });
    addEventListener('obs-raz', () => { viaOBS(CFG.intro); });
  }

  /* intro à l'ouverture : attend Cynthia (ou son absence), puis joue si le navigateur l'autorise ; sinon un clic sur l'écran */
  async function ouverture() {
    const t0 = Date.now(); while (!window.Cynthia && !document.body.classList.contains('sans3d') && Date.now() - t0 < 30000) await new Promise((r) => setTimeout(r, 250));
    if (OBS.etat.en_cours || OBS.etat.resultat) return;   // partie déjà lancée (page rechargée) : pas d'intro
    const c = contexte(); try { await c.resume(); } catch {}
    const go = () => { $('liaison') && $('liaison').remove(); c.resume().catch(() => {}); viaOBS(SALLE ? CFG.accueil || [] : CFG.intro); };
    if (c.state === 'running') return SALLE ? undefined : go();   // mode salles : rien à dire tant que personne n'est là
    const d = document.createElement('div'); d.id = 'liaison'; d.innerHTML = '<div><div class="surtitre">Protocole SYNAPSE-2144</div><b>Établir la liaison avec I.A. OBS</b><small>Toucher l\'écran</small></div>';
    d.onclick = go; document.body.appendChild(d);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ouverture); else ouverture();
})();
