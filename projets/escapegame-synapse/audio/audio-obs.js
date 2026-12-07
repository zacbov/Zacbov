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
    etape4: "Transmission générale. L'unité {equipe} a déclenché l'extraction par voie métabolique.",
    dix_minutes: "Alerte générale. Il ne reste plus que dix minutes à l'unité {equipe}.",
    victoire: "Transmission générale. L'unité {equipe} a sauvé le Commandant Declèves. Les autres unités, il est encore temps.",
    defaite: "Transmission générale. Nous avons perdu le contact avec l'unité {equipe}.",
  },
  accueil: [{ voix: 'accueil-salle.mp3', texte: 'Équipage, identifiez-vous : donnez-moi le nom de votre unité.' }],   // mode salles, console libre
  lancement: [{ voix: 'lancement-compte-a-rebours.mp3', texte: 'Initialisation du compte à rebours… Soixante minutes… Bonne chance, équipage.' }],
  niveauIndice: 1,   // l'indice enregistré remplace ce niveau de l'échelle d'indices du worker (1, 2 ou 3)
  indices: {
    1: [{ vfx: 'indice1-vfx.mp3' }, { voix: 'indice1.mp3', texte: "Alerte de trajectoire, équipage. Vos calculs de propulsion semblent imprécis. Rappel des paramètres fondamentaux de pharmacocinétique : plus une molécule est éliminée rapidement, plus sa constante d'élimination k e est élevée, et plus sa demi-vie T un demi est courte. Calculez d'abord le rapport entre la clairance et le volume de distribution pour chaque propulseur, puis classez-les du plus petit temps au plus grand. Le temps presse." }],
    2: [{ vfx: 'indice2-vfx.mp3' }, { voix: 'indice2.mp3', texte: "Attention, les drones P-gp repoussent toujours notre coque. N'essayez pas de forcer le passage avec un substrat classique. Pour franchir la barrière hémato-encéphalique, vous devez neutraliser la pompe d'efflux elle-même à l'aide d'un inhibiteur spécifique. Balayez la paroi endothéliale avec votre scanner à rayons gamma pour révéler les fréquences cachées." }],
    3: [{ vfx: 'indice3-vfx.mp3' }, { voix: 'indice3.mp3', texte: "Instabilité neuronale détectée. Équipage, vérifiez vos unités de mesure pour le réacteur au Lithium-Sept. La clairance rénale est exprimée par heure, mais la dose d'entretien requise doit couvrir un cycle complet de vingt-quatre heures. Multipliez le débit horaire par vingt-quatre avant d'appliquer le facteur de conversion en milligrammes." }],
    4: [{ vfx: 'indice4-vfx.mp3' }, { voix: 'indice4.mp3', texte: "Commencez par ce que vous savez déjà : la toxine porte un nom, et ce mot composé occupe la plus longue case de la première ligne." }],
  },
  victoire: [{ vfx: 'fin-victoire-vfx.mp3' }, { voix: 'fin-victoire.mp3', texte: "Phase Un et Phase Deux synchronisées. Extraction par voie métabolique réussie. Le nano submersible Synapse-Un a quitté l'organisme du Commandant Declèves. Ses constantes neuronales sont revenues à la normale et la stase cryogénique est levée. Félicitations, équipage de l'unité onze-quarante-quatre, vous avez sauvé le Commandant et la station Observatoire-Quatre. Fin de transmission." }],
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

  const SALLE = Number(new URLSearchParams(location.search).get('salle')) || 0;
  window.AudioOBS = { agc, jouer: viaOBS, arreter, amplitude: ampli, intro: () => viaOBS(CFG.intro), lancement: () => viaOBS(CFG.lancement),
    introSalle: () => viaOBS(CFG.intro.filter((x) => x.voix !== 'demarrer.mp3')), accueil: () => viaOBS(CFG.accueil || []),
    debloquer: async () => { try { await contexte().resume(); } catch {} } };

  /* indices enregistrés : à la place du texte du worker */
  OBS.configurer({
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