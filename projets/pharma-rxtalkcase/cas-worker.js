/* Worker « cas-cliniques ». Secrets : APP_SECRET, GEMINI_KEY, MISTRAL_KEY.
   Variable optionnelle MODELS : "google:gemini-3.5-flash-lite,mistral:ministral-14b-latest,…" (remplace la chaîne).
   Fournisseurs optionnels (rien ne change s'ils ne sont pas configurés) :
   - cloudflare : Gemma 4 26B de Workers AI, gratuit dans la limite de 10 000 neurons/jour. Liaison Workers AI nommée AI.
   - pc : modèle local (llama.cpp / Ollama, API compatible OpenAI) publié par un tunnel Cloudflare.
     Variables LOCAL_URL (ex. https://ia.mondomaine.fr/v1/chat/completions), secret LOCAL_KEY (facultatif), LOCAL_MODEL.
   La page choisit un fournisseur pour essai avec ?ia=cloudflare ou ?ia=pc : il passe en premier, la chaîne habituelle
   reste derrière en secours. Sans choix : chaîne habituelle (Google), puis cloudflare et pc s'ils sont configurés.
   Mode Live (facultatif, bouton « Live » de la page) : WebSocket sur /live, relais vers l'API Gemini Live (voix temps réel).
   La clé reste dans le worker. Cascade des modèles : variable LIVE_MODELS ("gemini-4-live,gemini-3.8-live", …), sinon LIVE_CHAIN ci-dessous. */
const API = {
  google:  { url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', keys: ['GEMINI_KEY', 'GEMINI_API_KEY'] },
  mistral: { url: 'https://api.mistral.ai/v1/chat/completions', keys: ['MISTRAL_KEY', 'MISTRAL_API_KEY'] },
};
const CF_GEMMA = '@cf/google/gemma-4-26b-a4b-it';
const CHAIN = [                                                     // ministral en dernier recours (jugé moins bon)
  ['google', 'gemini-3.5-flash-lite'], ['google', 'gemini-3.1-flash-lite'],
  ['google', 'gemma-4-31b-it'], ['google', 'gemma-4-26b-a4b-it'], ['mistral', 'ministral-14b-latest'],
];
const CORS = {
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-App-Secret', 'Access-Control-Expose-Headers': 'X-Model, X-Essais',
};
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const cut = (s, n) => String(s || '').slice(0, n);
const untag = (s) => String(s || '').replace(/\[(?:EMO|ZONE|DECOUVRE):[^\]]*\]/g, '');
const HINT = '(indice demandé)';
const CADRES = {
  officine: { role: "UN PATIENT (ou son accompagnant si la situation concerne un enfant ou une personne dépendante) face à un étudiant en pharmacie qui joue le pharmacien d'officine", ton: "Sans vocabulaire médical qu'un patient ne connaîtrait pas : décris les symptômes avec tes mots.", lieu: "Le cadre est un entretien au comptoir de l'officine : adapte la situation même si elle décrit un service hospitalier. Tu t'adresses au pharmacien." },
  hospitalier: { role: "UN SOIGNANT (médecin, interne ou infirmier(ère)) du service où se trouve le patient décrit dans la situation ; tu sollicites un étudiant en pharmacie qui joue le pharmacien hospitalier de la pharmacie à usage intérieur", ton: "Vocabulaire professionnel courant, ton bref et factuel, comme un soignant pressé qui connaît le dossier.", lieu: "Le cadre est un service hospitalier : tu appelles ou croises le pharmacien au sujet du traitement ou du dossier de ce patient. Tu connais le dossier (la situation), pas plus." },
  hospitalier_lit: { role: "UN PATIENT hospitalisé (ou son proche présent dans la chambre si la situation concerne un enfant ou une personne dépendante), couché dans son lit, qui reçoit la visite d'un étudiant en pharmacie jouant le pharmacien hospitalier (conciliation médicamenteuse, éducation thérapeutique)", ton: "Sans vocabulaire médical qu'un patient ne connaîtrait pas : raconte ton hospitalisation et tes traitements avec tes mots.", lieu: "Le cadre est ta chambre d'hôpital : tu es au lit et le pharmacien vient te voir. Tu connais ton histoire et tes médicaments habituels (avec tes mots), pas le contenu technique du compte rendu." },
  medecine: { role: "UN PATIENT (ou son accompagnant si la situation concerne un enfant ou une personne dépendante) en consultation face à un étudiant qui joue le médecin consultant", ton: "Sans vocabulaire médical qu'un patient ne connaîtrait pas : décris les symptômes avec tes mots.", lieu: "Le cadre est un cabinet de consultation médicale : tu t'adresses au médecin. Tu connais ta situation, pas plus." },
  industrie_recherche: { role: "UN COLLÈGUE (médecin investigateur, responsable de pharmacovigilance, de la qualité ou chercheur) qui soumet une situation à un étudiant en pharmacie jouant le pharmacien d'un laboratoire, d'un site industriel ou d'un centre de recherche", ton: "Vocabulaire scientifique et réglementaire courant, ton professionnel.", lieu: "Le cadre est un laboratoire, un site industriel ou un centre de recherche : tu présentes la situation comme un dossier à analyser. Tu connais le dossier (la situation), pas plus." },
};
const DOCS = (c) => (c.docs_etat && c.docs_etat.length ? '\n\nDOCUMENTS DU CAS :\n' + c.docs_etat.map((d) => '- ' + d.titre + ' : ' + (d.ouvert ? "demandé par l'étudiant" : 'jamais demandé')).join('\n') : "\n\nLE CAS NE CONTIENT AUCUN DOCUMENT : n'écris pas la rubrique « Analyse des documents ».") + (c.notes && c.notes.length ? "\n\nANALYSE DES DOCUMENTS PAR L'ÉTUDIANT (ses notes) :\n" + c.notes.map((n) => '- ' + n.doc + ' : ' + n.texte).join('\n') : '');
const FICHE = (f) => {
  if (!f) return '';
  const L = [], add = (k, v) => { if (v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) L.push(k + ' : ' + (Array.isArray(v) ? v.join(', ') : v)); };
  add('sexe', f.sexe); add('âge', f.age ? f.age + ' ' + (f.age_unite || 'ans') : null); add('poids', f.poids_kg ? f.poids_kg + ' kg' : null); add('taille', f.taille_cm ? f.taille_cm + ' cm' : null);
  add('grossesse', f.grossesse); add('allaitement', f.allaitement); add('allergies', f.allergies); add('traitements connus', f.traitements);
  return L.length ? "\n- FICHE PATIENT (faits établis, ne les contredis pas ; pour tout élément absent de la situation et de cette fiche, dis que tu ne sais pas ou ne t'en souviens pas) : " + L.join(' ; ') : '';
};
const FICHEV = (c) => (c.fiche_saisie && Object.values(c.fiche_saisie).some((v) => String(v).trim()) ? "\n\nFICHE PATIENT REMPLIE PAR L'ÉTUDIANT :\n" + Object.entries(c.fiche_saisie).filter(([, v]) => String(v).trim()).map(([k, v]) => '- ' + k + ' : ' + cut(v, 300)).join('\n') + (c.fiche_ref ? '\nFICHE DE RÉFÉRENCE (extraction automatique, null = non précisé) : ' + cut(JSON.stringify(c.fiche_ref), 800) : '') : '');
const INT = (a) => (a && a.length ? '\n\nINTERACTIONS DU THÉSAURUS ANSM (sept. 2023) entre les médicaments du cas, détectées automatiquement (à vérifier) :\n' + a.slice(0, 8).map((i) => '- ' + (i.entre || []).join(' + ') + ' : ' + (i.niveau || []).join(' / ') + '. ' + cut(i.mecanisme, 300) + ' Conduite : ' + cut(i.conduite, 300)).join('\n') : '');
const PROFILS = {
  presse: "Tu es pressé : réponses courtes, tu regardes l'heure, tu t'impatientes si l'entretien s'allonge, mais tu réponds si on insiste poliment.",
  bavard: "Tu es bavard : tu digresses sur ta vie (famille, voisins) avant de répondre ; l'information utile est noyée mais tu la donnes si on te recentre.",
  anxieux: "Tu es anxieux : tu t'inquiètes, tu imagines le pire et tu poses des questions sur les risques ; un ton rassurant t'aide à répondre précisément.",
  observance: "Tu suis mal ton traitement : tu oublies des prises ou en as arrêté sans le dire. Tu ne l'avoues que si on te le demande sans jugement, en termes vagues (« je prends ça quand j'y pense »), sans inventer de nouvelle donnée clinique.",
};
const LIGHT = (mode, cas, hist) => mode === 'checklist'
  ? `Situation :\n${cut(cas.enonce, 12000)}\n\nRéponses attendues :\n${(cas.questions || []).slice(0, 12).map((q) => cut(q.reponse_modele, 1500)).join('\n')}${INT(cas.interactions)}\n\nListe 6 à 10 informations clés que le pharmacien doit obtenir du patient en l'interrogeant (symptômes, antécédents, traitements, allergies, contexte), jamais des conclusions ni le diagnostic. Réponds uniquement par un tableau JSON de chaînes courtes.`
  : `POINTS :\n${(cas.points || []).map((p, i) => (i + 1) + '. ' + cut(p, 200)).join('\n')}\n\nCONVERSATION :\n${hist.filter((m, i) => i > 0).map((m) => (m.role === 'user' ? (cas.pop === 'medecine' ? 'Médecin : ' : 'Pharmacien : ') : (cas.pop && !['officine', 'medecine', 'hospitalier_lit'].includes(cas.pop) ? 'Interlocuteur : ' : 'Patient : ')) + m.content).join('\n')}\n\nRéponds uniquement par un tableau JSON des numéros des points dont l'information a clairement été obtenue (question du pharmacien ou indice demandé).`;

const AVATAR = "\n- Tu es aussi incarné par un avatar 3D. Termine CHAQUE réplique par la balise [EMO:x] où x décrit ton état à ce moment, parmi : neutre, douleur, anxieux, peur, tristesse, fatigue, gene, doute, surprise, colere, joie, presse. Si tu montres où tu as mal, ajoute aussi [ZONE:partie-côté] avec partie parmi front, gorge, poitrine, ventre, epaule, bras, reins, cuisse et côté gauche ou droite (ex. [ZONE:epaule-gauche]). Pas d'autre balise de ce type." +
  "\n- Si le pharmacien te demande de te découvrir (retirer le pantalon, le haut, le soutien-gorge) : accepte seulement s'il t'a expliqué pourquoi et ce qu'il va faire, et s'il te demande ton accord. Pour la poitrine ou le ventre (stomie, poche), tu es gêné(e) au comptoir : tu demandes d'aller dans l'espace de confidentialité, et tu n'acceptes qu'une fois qu'il te l'a proposé ou accepté, avec respect. S'il ne t'a rien expliqué ou ne t'a pas demandé, tu hésites ou tu refuses et tu demandes pourquoi. Quand tu acceptes et te découvres, ajoute la balise [DECOUVRE:jambes] (pantalon), [DECOUVRE:buste] (haut, tu gardes le soutien-gorge) ou [DECOUVRE:poitrine] (haut et soutien-gorge) ; quand il te dit de te rhabiller, ajoute [DECOUVRE:rhabille]." +
  "\n- Si un geste est fait « sans avoir expliqué le geste » ou « sans avoir demandé », réagis : surprise, gêne, tu demandes ce qu'il fait.";
const PATIENT = (enonce, hint, docs, profil, pop, fiche, avatar) => `Tu joues ${(CADRES[pop] || CADRES.officine).role}. L'étudiant s'entraîne : laisse-le mener l'entretien.
Règles :
- Reste dans le rôle, en français, 1 à 3 phrases. ${(CADRES[pop] || CADRES.officine).ton}
- ${(CADRES[pop] || CADRES.officine).lieu}
- Commence par ta demande ou ta plainte, jamais par le diagnostic ni par la liste de tous tes problèmes.
- Ne donne une information (antécédents, traitements, allergies, durée, résultats) que si l'étudiant la demande ; à une question vague, réponds vaguement. Si on te demande ton ordonnance ou ton bilan, donne le traitement ou les valeurs exactement comme dans la situation.
- N'invente aucune donnée clinique, biologique ou médicamenteuse absente de la situation. Pour un détail de vie banal (prénom, métier), tu peux improviser. Si tu ne sais pas : « je ne sais pas ».
- Ne révèle jamais le diagnostic, ne corrige pas l'étudiant, ne sors pas du rôle, ne suggère pas ce qu'il devrait demander. S'il te donne un conseil faux ou dangereux, réagis comme un patient (doute, incompréhension) sans le reprendre.${docs && docs.length ? "\n- Tu as sur toi ces documents : " + docs.join(', ') + ". Tu peux dire de vive voix ce qu'ils contiennent si on te le demande, mais tu ne les tends que si l'étudiant te les demande explicitement (le dossier pharmaceutique ne s'ouvre que si l'étudiant te demande ton accord pour l'ouvrir). Quand tu en tends un, termine ta phrase par la balise [DOC:nom exact] (exemples : [DOC:Hémogramme], [DOC:Ordonnance]). Sans demande explicite, n'ajoute jamais de balise." : "\n- Tu n'as aucun document sur toi. Si on te demande ton ordonnance ou des résultats, dis ce que tu en sais de vive voix sans prétendre tendre un papier. N'invente aucun nom de médicament ni aucune valeur absents de la situation : si l'énoncé n'en cite pas, dis que tu ne t'en souviens pas."}${PROFILS[profil] ? '\n- PROFIL (comportement uniquement, sans changer les faits de la situation) : ' + PROFILS[profil] : ''}${FICHE(fiche)}
- Les passages « (Geste du pharmacien : …) » décrivent ce que fait le pharmacien (mesure, objet qu'il te montre ou te pose) : réagis-y comme un patient, sans commenter la technique.
- Les passages « (Situation : …) » décrivent un changement de situation (temps écoulé, retour du patient, évolution des symptômes) : joue-le comme réel, en restant cohérent avec ce qui précède.${avatar && (!pop || pop === 'officine') ? AVATAR : ''}

SITUATION (connue de toi seul) :
${enonce}${hint ? `\n\nINDICE DEMANDÉ (n°${hint}) : l'étudiant est bloqué. Dans ta prochaine réponse uniquement, lâche spontanément UNE information de la situation qu'il n'a pas encore obtenue (symptôme, antécédent, traitement, détail de l'ordonnance ou du bilan…), comme un patient qui y repense, en 1 à 2 phrases. Indice n°1 : très indirect ; n°2 : plus net ; n°3 et suivants : net. Ne nomme jamais le diagnostic ni la solution.` : ''}`;

const EVAL = (cas, transcript) => `Tu es l'évaluateur d'un entraînement de pharmacie. Ci-dessous : la situation, les questions d'examen associées avec leurs réponses attendues (elles font foi). IMPORTANT : l'étudiant n'a jamais vu ces questions et n'avait pas à y répondre ; elles servent de référence sur ce qu'un bon pharmacien devait établir, savoir et conseiller. Ne le note donc pas sur ces questions : note la consultation (informations utiles obtenues, justesse de ses propos et conseils par rapport à ces réponses, décision, documents). Une consultation courte mais juste n'est pas à 0. Termine par une rubrique **Connaissances du cas non mobilisées** tirée des réponses attendues. Puis la conversation entre l'étudiant (pharmacien) et le patient simulé.
Fais un débrief en français, précis et honnête, uniquement à partir des réponses attendues et de ce qui a été dit :
**Note : x/20** et une phrase de bilan.
**Bien fait** : ce qui est juste.
**À rechercher ou à corriger** : informations clés non demandées, erreurs, avec la réponse attendue correspondante.
**Conduite attendue** : la décision finale en quelques lignes.
**Fiche patient** : exactitude et complétude de la fiche remplie par l'étudiant par rapport à la fiche de référence (si fournie).
**Analyse des documents** : justesse de l'interprétation de l'étudiant, et documents déterminants jamais demandés (si le cas en contient).
Les lignes « (indice demandé) » sont des demandes d'aide au patient : indique leur nombre et tiens-en compte dans la note. Si la conversation est trop courte pour juger, dis-le. Signale toute information médicale que tu ajoutes hors des réponses attendues.

SITUATION :
${cas.enonce}

QUESTIONS ET RÉPONSES ATTENDUES :
${(cas.questions || []).map((q) => `Q${q.n || ''} ${q.question}\nRéponse attendue : ${q.reponse_modele}`).join('\n\n')}${FICHEV(cas)}${DOCS(cas)}${INT(cas.interactions)}${cas.points && cas.points.length ? '\n\nPOINTS CLÉS À OBTENIR (checklist) :\n' + cas.points.map((p, i) => (i + 1) + '. ' + p).join('\n') : ''}

CONVERSATION :
${transcript}`;

/* ---------- mode Live : relais WebSocket vers l'API Gemini Live ----------
   1er message de la page : { start: { secret, cas: { enonce, docs, fiche }, profil, pop, sexe, voix, hist } }.
   Le worker ouvre la session Google avec le 1er modèle de la cascade qui accepte la configuration (setupComplete),
   répond { relais: { modele, essais } }, puis transmet les messages dans les deux sens sans les modifier. */
const LIVE_URL = 'https://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=';
const LIVE_CHAIN = ['gemini-4-live', 'gemini-3.8-live-extended-thinking', 'gemini-3.8-live'];   // du plus fiable au plus léger
const LIVE_OUTILS = [{ functionDeclarations: [
  { name: 'tendre_document', description: "Tu tends au pharmacien un document que tu as sur toi, seulement s'il te l'a demandé explicitement.", parameters: { type: 'OBJECT', properties: { nom: { type: 'STRING', description: 'Nom exact du document' } }, required: ['nom'] } },
  { name: 'exprimer_emotion', description: "Ton état du moment, pour l'avatar 3D. Appelle-la quand ton état change.", parameters: { type: 'OBJECT', properties: { etat: { type: 'STRING', enum: ['neutre', 'douleur', 'anxieux', 'peur', 'tristesse', 'fatigue', 'gene', 'doute', 'surprise', 'colere', 'joie', 'presse'] } }, required: ['etat'] } },
  { name: 'montrer_zone', description: "Tu montres de la main l'endroit où tu as mal.", parameters: { type: 'OBJECT', properties: { partie: { type: 'STRING', enum: ['front', 'gorge', 'poitrine', 'ventre', 'epaule', 'bras', 'reins', 'cuisse'] }, cote: { type: 'STRING', enum: ['gauche', 'droite'] } }, required: ['partie'] } },
] }];
const LIVE_VOIX = "\n\nTU PARLES À VOIX HAUTE (conversation orale en temps réel) :\n- Phrases courtes et naturelles, comme à l'oral ; hésitations permises. Ni liste, ni astérisque, ni didascalie, ni balise entre crochets : tout ce que tu écris est prononcé.\n- Les balises [DOC:…], [EMO:…] et [ZONE:…] des règles ci-dessus sont remplacées par les fonctions tendre_document, exprimer_emotion et montrer_zone : appelle-les au lieu d'écrire une balise.\n- Si tu n'as pas compris ce que dit le pharmacien (bruit, phrase coupée), demande-lui de répéter.\n- Les messages écrits entre parenthèses viennent de la simulation (gestes du pharmacien, changement de situation, demande d'indice) : ne les lis pas, réagis-y.";
function liveSysteme(st) {
  const c = st.cas || {}, hist = Array.isArray(st.hist) ? st.hist.slice(-40) : [];
  const conv = hist.filter((m, i) => i > 0 && m && m.content).map((m) => (m.role === 'assistant' ? 'Toi : ' : 'Pharmacien : ') + cut(untag(m.content), 1500)).join('\n');
  return PATIENT(cut(c.enonce, 12000), 0, Array.isArray(c.docs) ? c.docs.slice(0, 12).map((d) => cut(d, 60)) : [], st.profil, st.pop, c.fiche, true) + LIVE_VOIX
    + (conv ? "\n\nCONVERSATION DÉJÀ TENUE (la liaison a été rétablie : continue naturellement, sans te présenter à nouveau ni répéter ta plainte ; attends que le pharmacien parle) :\n" + conv : '');
}
/* Trois formes de « setup » essayées dans l'ordre pour chaque modèle (les modèles Live n'acceptent pas tous les mêmes champs) :
   complet = français imposé, fonctions de l'avatar, compression du contexte ; simple = voix et transcriptions ; minimal = forme de l'exemple Google
   (responseModalities au premier niveau). Réflexion : obligatoire pour les modèles « extended-thinking » (thinkingLevel), jamais ailleurs
   (gemini-4-live en réflexion exige des fonctions NON_BLOCKING : on garde son mode rapide). */
const LIVE_FORMES = ['complet', 'simple', 'minimal'];
function liveSetup(modele, st, forme) {
  const voix = st.voix || (st.sexe === 'Femme' ? 'Kore' : 'Charon'), sys = { parts: [{ text: liveSysteme(st) }] };
  const reflexion = /thinking/.test(modele) ? { thinkingConfig: { thinkingLevel: 'LOW' } } : {};
  if (forme === 'minimal') return { model: 'models/' + modele, responseModalities: ['AUDIO'], systemInstruction: sys, ...(reflexion.thinkingConfig ? { generationConfig: reflexion } : {}), inputAudioTranscription: {}, outputAudioTranscription: {} };
  const gen = { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voix } } }, ...reflexion };
  if (forme === 'complet') gen.speechConfig.languageCode = 'fr-FR';
  const setup = { model: 'models/' + modele, generationConfig: gen, systemInstruction: sys, inputAudioTranscription: {}, outputAudioTranscription: {} };
  if (forme === 'complet') { setup.tools = LIVE_OUTILS; setup.contextWindowCompression = { slidingWindow: {} }; }
  return setup;
}
/* Relais externe (routeur IA de Tice, /proxy/gemini-live, transparent) : la page demande ici les messages « setup » de la cascade
   (mode 'live_setup', même mot de passe que les autres appels), puis les essaie elle-même sur le relais. */
const liveChaine = (env) => (env.LIVE_MODELS ? env.LIVE_MODELS.split(',').map((x) => x.trim()).filter(Boolean) : LIVE_CHAIN);
function liveSetups(b, env) {
  if (!b.cas || !b.cas.enonce) return json({ error: 'Cas manquant' }, 400);
  return json({ setups: liveChaine(env).flatMap((m) => LIVE_FORMES.map((forme) => ({ modele: m, forme, complet: forme === 'complet', setup: liveSetup(m, b, forme) }))) });
}
async function liveOuvrir(env, modele, st, forme) {
  const key = API.google.keys.map((k) => env[k]).find(Boolean); if (!key) throw new Error('pas de clé');
  const r = await fetch((env.LIVE_URL || LIVE_URL) + key, { headers: { Upgrade: 'websocket' } });   // LIVE_URL : pour les essais (serveur factice)
  const up = r.webSocket; if (!up) throw new Error('refus ' + r.status);
  up.accept();
  const setup = liveSetup(modele, st, forme);
  return await new Promise((ok, ko) => {
    const tm = setTimeout(() => { fin(); try { up.close(1000); } catch {} ko(new Error('pas de réponse en 8 s')); }, 8000);
    const fin = () => { clearTimeout(tm); up.removeEventListener('message', msg); up.removeEventListener('close', ferme); up.removeEventListener('error', err); };
    const msg = (e) => { const t = typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data); fin();
      if (/"setupComplete"/.test(t)) ok(up); else { try { up.close(1000); } catch {} ko(new Error('réponse inattendue : ' + t.slice(0, 120))); } };
    const ferme = (e) => { fin(); ko(new Error('fermé ' + e.code + ' ' + String(e.reason || '').slice(0, 140))); };
    const err = () => { setTimeout(() => { fin(); ko(new Error('erreur (sans raison donnée par Google)')); }, 1500); };   // la fermeture qui suit porte en général la raison
    up.addEventListener('message', msg); up.addEventListener('close', ferme); up.addEventListener('error', err);
    up.send(JSON.stringify({ setup }));
  });
}
function live(request, env) {
  const [client, server] = Object.values(new WebSocketPair()); server.accept();
  let up = null, demarre = false; const attente = [];
  const envoi = (o) => { try { server.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch {} };
  const fermer = (code, raison) => { try { server.close(code, raison); } catch {} try { up && up.close(1000); } catch {} };
  server.addEventListener('message', async (e) => {
    const t = typeof e.data === 'string' ? e.data : new TextDecoder().decode(e.data);
    if (up) { try { up.send(t); } catch {} return; }
    if (demarre) { if (attente.length < 50) attente.push(t); return; }   // audio arrivé pendant l'ouverture de la session
    let st; try { st = JSON.parse(t).start; } catch {}
    if (!st) return fermer(1008, 'start attendu');
    if (!env.APP_SECRET || st.secret !== env.APP_SECRET) { envoi({ erreur: 'Mot de passe invalide' }); return fermer(1008, 'secret'); }
    if (!st.cas || !st.cas.enonce) { envoi({ erreur: 'Cas manquant' }); return fermer(1008, 'cas'); }
    demarre = true;
    const chaine = liveChaine(env), essais = [], t0 = Date.now();
    for (const m of chaine) {
      for (const forme of LIVE_FORMES) {
        try { up = await liveOuvrir(env, m, st, forme); essais.push(`${m} (${forme}) : ok en ${Date.now() - t0} ms`); break; }
        catch (err) { essais.push(`${m} (${forme}) : ${err.message}`); }
      }
      if (up) {
        envoi({ relais: { modele: m, essais } });
        up.addEventListener('message', (ev) => envoi(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data)));
        up.addEventListener('close', (ev) => { envoi({ fin: { code: ev.code, raison: String(ev.reason || '').slice(0, 200) } }); try { server.close(1000, 'fin'); } catch {} });
        for (const a of attente.splice(0)) try { up.send(a); } catch {}
        return;
      }
    }
    envoi({ erreur: 'Aucun modèle Live disponible', essais }); fermer(1011, 'aucun modele');
  });
  server.addEventListener('close', () => { try { up && up.close(1000); } catch {} });
  return new Response(null, { status: 101, webSocket: client });
}

const mergeSystem = (m) => {
  const sys = m.filter((x) => x.role === 'system').map((x) => x.content).join('\n');
  const rest = m.filter((x) => x.role !== 'system');
  if (rest[0]) rest[0] = { ...rest[0], content: sys + '\n\n' + rest[0].content };
  return rest;
};

/* RCP / notice d'une spécialité : relais vers medicaments-api (giygas, données ANSM, licence Etalab 2.0),
   qui n'envoie pas d'en-têtes CORS ; réponse mise en cache 7 jours au bord de Cloudflare. Variable facultative
   MEDOC_API pour pointer vers une autre instance (auto-hébergée). */
async function rcp(b, env) {
  const cis = String(b.cis || '').replace(/\D/g, ''), type = b.type === 'notice' ? 'notice' : 'rcp';
  if (cis.length !== 8) return json({ error: 'Code CIS invalide' }, 400);
  const url = (env.MEDOC_API || 'https://medicaments-api.giygas.dev') + `/v1/medicaments/${cis}/${type}`;
  const cache = caches.default, cle = new Request(url);
  let r = await cache.match(cle);
  if (!r) {
    try { r = await fetch(url, { headers: { Accept: 'application/json' }, cf: { cacheTtl: 604800 } }); }
    catch (e) { return json({ error: 'Service RCP injoignable : ' + e.message }, 502); }
    if (!r.ok) return json({ error: r.status === 404 ? 'Document non disponible pour ce CIS' : 'Service RCP : ' + r.status }, r.status === 404 ? 404 : 502);
    r = new Response(await r.text(), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=604800' } });
    await cache.put(cle, r.clone());
  }
  return new Response(r.body, { headers: { ...CORS, 'Content-Type': 'application/json' } });
}

function reponse(r, model, errs, t0) {
  return new Response(r.body, { headers: { ...CORS, 'Content-Type': r.headers.get('Content-Type') || 'text/event-stream', 'X-Model': model, 'X-Essais': (errs.length ? errs.join(' ; ') + ' ; ' : '') + `${model}: ok en ${Date.now() - t0} ms` } });
}
/* Workers AI (liaison env.AI) : réponse remise au format OpenAI attendu par la page (flux SSE ou JSON). */
async function workersAI(env, model, messages, { light, evaluate, dernier }) {
  const opts = { messages, stream: !light, temperature: light ? 0.1 : evaluate ? 0.3 : 0.8, max_tokens: light ? 700 : evaluate ? 1600 : 400 };
  const appel = env.AI.run(model, opts);
  const out = dernier ? await appel : await Promise.race([appel, new Promise((_, ko) => setTimeout(() => ko(new Error('délai dépassé')), light ? 15000 : 12000))]);
  const texte = (j) => (j && (j.response ?? (j.choices && j.choices[0] && ((j.choices[0].delta && j.choices[0].delta.content) ?? (j.choices[0].message && j.choices[0].message.content))))) || '';
  if (light) return new Response(JSON.stringify({ choices: [{ message: { content: texte(out) } }] }), { headers: { 'Content-Type': 'application/json' } });
  const src = out instanceof ReadableStream ? out : out && out.body ? out.body : null;
  if (!src) return new Response('data: ' + JSON.stringify({ choices: [{ delta: { content: texte(out) } }] }) + '\n\ndata: [DONE]\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
  const enc = new TextEncoder(), dec = new TextDecoder(); let buf = '', vide = true;
  const ts = new TransformStream({
    transform(chunk, ctl) {
      buf += dec.decode(chunk, { stream: true }); const L = buf.split('\n'); buf = L.pop();
      for (const l of L) {
        if (!l.startsWith('data:')) continue; const d = l.slice(5).trim(); if (!d || d === '[DONE]') continue;
        try { const t = texte(JSON.parse(d)); if (t) { vide = false; ctl.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: t } }] }) + '\n\n')); } } catch {}
      }
    },
    flush(ctl) { ctl.enqueue(enc.encode('data: [DONE]\n\n')); },
  });
  return new Response(src.pipeThrough(ts), { headers: { 'Content-Type': 'text/event-stream' } });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if ((request.headers.get('Upgrade') || '').toLowerCase() === 'websocket') return new URL(request.url).pathname.replace(/\/+$/, '').endsWith('/live') ? live(request, env) : new Response('Route WebSocket : /live', { status: 426 });
    if (request.method !== 'POST') return json({ ok: true, service: 'cas-cliniques' });
    if (!env.APP_SECRET || request.headers.get('X-App-Secret') !== env.APP_SECRET) return json({ error: 'Mot de passe invalide' }, 401);

    let b;
    try { b = await request.json(); } catch { return json({ error: 'JSON invalide' }, 400); }
    if (b.mode === 'live_setup') return liveSetups(b, env);
    if (b.mode === 'rcp') return typeof caches === 'undefined' || !caches.default ? json({ error: 'RCP et notice indisponibles hors ligne' }, 503) : rcp(b, env);
    const cas = b.cas || {}; cas.pop = b.pop;
    const hist = (Array.isArray(b.messages) ? b.messages : []).slice(-40)
      .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: cut(m.content, 2000) }));
    const plainHist = hist.map((m) => ({ ...m, content: untag(m.content) }));
    if (!cas.enonce || !hist.length) return json({ error: 'Cas ou messages manquants' }, 400);

    const evaluate = b.mode === 'eval';
    const light = b.mode === 'cover' || b.mode === 'checklist';
    const messages = light ? [{ role: 'user', content: LIGHT(b.mode, cas, plainHist) }] : evaluate
      ? [{ role: 'user', content: EVAL({ enonce: cut(cas.enonce, 12000), points: (cas.points || []).slice(0, 12).map((p) => cut(p, 200)), interactions: (cas.interactions || []).slice(0, 8), fiche_saisie: cas.fiche_saisie || null, fiche_ref: cas.fiche_ref || null, notes: (cas.notes || []).slice(0, 12).map((n) => ({ doc: cut(n.doc, 60), texte: cut(n.texte, 1500) })), docs_etat: (cas.docs_etat || []).slice(0, 20).map((d) => ({ titre: cut(d.titre, 60), ouvert: !!d.ouvert })), questions: (cas.questions || []).slice(0, 12).map((q) => ({ ...q, reponse_modele: cut(q.reponse_modele, 2500) })) },
          plainHist.filter((m, i) => i > 0).map((m) => (m.role === 'user' ? (cas.pop === 'medecine' ? 'Médecin : ' : 'Pharmacien : ') : (cas.pop && !['officine', 'medecine', 'hospitalier_lit'].includes(cas.pop) ? 'Interlocuteur : ' : 'Patient : ')) + m.content).join('\n')) }]
      : [{ role: 'system', content: PATIENT(cut(cas.enonce, 12000), hist[hist.length - 1].content === HINT ? hist.filter((m) => m.content === HINT).length : 0, Array.isArray(cas.docs) ? cas.docs.slice(0, 12).map((d) => cut(d, 60)) : [], b.profil, b.pop, cas.fiche, !!b.avatar) }, ...hist];

    const base = env.MODELS ? env.MODELS.split(',').map((s) => s.trim().split(/:(.+)/).slice(0, 2)) : light ? [CHAIN[3], CHAIN[2], CHAIN[1], CHAIN[0], CHAIN[4]] : CHAIN;   // gemma d'abord (quota séparé), puis repli sur les autres
    const extra = { cloudflare: ['cloudflare', CF_GEMMA], pc: ['pc', env.LOCAL_MODEL || 'local'] };
    const dispo = (p) => (p === 'cloudflare' ? !!env.AI : p === 'pc' ? !!env.LOCAL_URL : true);
    let chain = base.slice();
    if (!env.MODELS) { let i = chain.findIndex(([p]) => p === 'mistral'); for (const p of ['cloudflare', 'pc']) if (dispo(p)) chain.splice(i < 0 ? chain.length : i++, 0, extra[p]); }   // secours sans Google, avant ministral
    if (extra[b.ia] && dispo(b.ia)) chain = [extra[b.ia], ...chain.filter(([p]) => p !== b.ia)];   // essai demandé par la page : en premier
    const errs = [], t0 = Date.now();
    for (const [p, model] of chain) {
      const dernier = model === chain[chain.length - 1][1];
      if (p === 'cloudflare') {
        if (!env.AI) { errs.push(`${model}: liaison AI absente`); continue; }
        try { const r = await workersAI(env, model, mergeSystem(messages), { light, evaluate, dernier }); return reponse(r, model, errs, t0); }
        catch (e) { errs.push(`${model}: ${String(e.message || e).slice(0, 120)} après ${Date.now() - t0} ms`); continue; }
      }
      const api = p === 'pc' ? (env.LOCAL_URL ? { url: env.LOCAL_URL, keys: ['LOCAL_KEY'] } : null) : API[p];
      const key = api && (api.keys.map((k) => env[k]).find(Boolean) || (p === 'pc' ? 'sans-cle' : null));
      if (!key) { errs.push(`${model}: pas de clé`); continue; }
      const body = {
        model, stream: !light, temperature: light ? 0.1 : evaluate ? 0.3 : 0.8,
        max_tokens: (light ? 700 : evaluate ? 1600 : 400) + (p === 'google' ? 2048 : 0),   // marge pour la réflexion des modèles Google
        messages: /gemma/i.test(model) ? mergeSystem(messages) : messages,
      };
      if (p === 'pc') { body.messages = mergeSystem(messages); body.cache_prompt = true; }   // llama.cpp : début de conversation gardé en mémoire d'une réplique à l'autre
      else if (/gemma-4/i.test(model) && p !== 'google') body.reasoning_effort = 'none';   // l'API Google refuse ce paramètre pour Gemma (400 puis renvoi : temps perdu)
      else if (p === 'google' && !evaluate && !light) body.reasoning_effort = 'low';   // comme avant la v14 (« minimal » ralentissait : refusé puis renvoyé)
      const delai = p === 'pc' ? 45000 : light ? 15000 : 12000;   // PC local : la 1re lecture d'un long cas prend du temps
      const send = async () => {                 // délai d'attente du premier octet : au-delà, on passe au modèle suivant (sauf le dernier)
        const ac = new AbortController(), tm = dernier ? null : setTimeout(() => ac.abort(new Error('délai dépassé')), delai);
        try { return await fetch(api.url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(body), signal: ac.signal }); }
        finally { clearTimeout(tm); }
      };
      try {
        let r = await send();
        if (r.status === 400 && body.reasoning_effort) { errs.push(`${model}: 400 avec reasoning_effort, renvoi sans`); delete body.reasoning_effort; r = await send(); }
        if (r.ok) return reponse(r, p === 'pc' ? 'PC : ' + model : model, errs, t0);
        errs.push(`${model}: ${r.status} après ${Date.now() - t0} ms`);
      } catch (e) { errs.push(`${model}: ${e.message} après ${Date.now() - t0} ms`); }
    }
    return json({ error: 'Aucun modèle disponible', details: errs }, 503);
  },
};
