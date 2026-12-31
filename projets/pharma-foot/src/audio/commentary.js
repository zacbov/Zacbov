/* Commentateur. Il écoute le bus d'événements, choisit une phrase, l'affiche en
   sous-titre et la fait dire par la voix française du système quand il y en a
   une (API Web Speech, rien à télécharger). Les pseudos des joueurs sont dits
   tels quels ; l'IA est désignée par son numéro.

   Réglage dans le salon : Voix, Texte seul ou Aucun. */

import { KITS } from '../game/config.js';

const TEAM = { BLEUS: 'les Bleus', ROUGES: 'les Rouges', VERTS: 'les Verts', ORANGE: 'les Orange', BLANCS: 'les Blancs', NOIRS: 'les Noirs', JAUNES: 'les Jaunes', VIOLETS: 'les Violets', CIEL: 'les Ciel', GRENAT: 'les Grenat' };

/* {n} joueur · {o} autre joueur · {t} équipe · {s} score. Ajouter une ligne suffit
   à ajouter une variante. */
const LINES = {
  kickoff: ['C’est parti !', 'Coup d’envoi, bon match à tous !', 'Le ballon roule !'],
  goal: ['Buuuut ! {n} ! {s} !', 'Et c’est au fond ! But de {n} !', 'Quel but de {n} ! {s} !', 'Oh la frappe de {n} ! C’est but !'],
  own: ['Aïe, contre son camp… {s}.', 'Terrible ! {n} marque dans son propre but.'],
  catch: ['Le gardien capte.', 'C’est dans les gants.', 'Bien lu par le gardien.'],
  parry: ['Quelle parade !', 'Repoussé par le gardien !', 'Oh l’arrêt devant {n} !'],
  smother: ['Le gardien sort bien dans les pieds !', 'Il lui prend le ballon !'],
  miss: ['Oh, c’est à côté !', 'Pas loin, {n} !', 'Ça passe tout près !'],
  post: ['Le poteau !', 'Sur le montant ! Incroyable !'],
  tackle: ['Tacle parfait de {n} !', '{n} récupère proprement !', 'Quel retour de {n} !'],
  steal: ['{n} chipe le ballon !', 'Bien joué {n} !', 'Interception de {n} !'],
  // {g} : nom du geste
  skill: ['{g} de {n} !', 'Oh, {n} ! Quel geste !', '{n} efface son vis-à-vis !', 'Il l’a laissé sur place !'],
  foul: ['Faute de {n}.', 'L’arbitre siffle, coup franc.', 'Trop en retard, {n}.'],
  penalty: ['Penalty ! Pour {t} !', 'L’arbitre désigne le point de penalty !'],
  volley: ['De volée !', 'Il la reprend sans contrôle !'],
  header: ['De la tête !'],
  shot: ['Il tente sa chance !', '{n} frappe !', 'La frappe de {n} !'],
  pass: ['{n}…', 'Pour {n}.', 'Vers {n}.', '{n}, bien servi.'],
  half: ['C’est la mi-temps, {s}.'],
  replay: ['On revoit l’action.', 'Regardez bien…'],
  last: ['Plus que trente secondes !'],
  end: ['C’est terminé ! {s} !']
};
/* Importance : une phrase plus importante coupe la précédente. */
const PRIO = { goal: 9, own: 9, end: 9, penalty: 8, post: 7, parry: 6, half: 8, smother: 5, miss: 5, foul: 5, volley: 5, header: 5, tackle: 4, skill: 4, kickoff: 6, last: 6, catch: 3, steal: 3, shot: 3, replay: 2, pass: 1 };

export function createCommentary(ctx, audio, showCaption) {
  const synth = typeof window !== 'undefined' && window.speechSynthesis;
  let voice = null, busy = 0, prio = 0, quiet = 0;
  const lastPick = {};
  const pickVoice = () => {
    if (!synth) return;
    const fr = synth.getVoices().filter((v) => /^fr/i.test(v.lang));
    voice = fr.find((v) => /natural|premium|enhanced/i.test(v.name)) || fr.find((v) => /fr[-_]FR/i.test(v.lang)) || fr[0] || null;
  };
  if (synth) { pickVoice(); synth.addEventListener && synth.addEventListener('voiceschanged', pickVoice); }

  const C = { log: [], enabled: false, get voice() { return voice; }, get match() { return C._m && C._m(); } };
  C.bind = (fn) => { C._m = fn; };
  const kit = () => KITS[ctx.settings.kit] || KITS[0];
  const team = (t) => TEAM[t ? kit().nb : kit().na] || 'l’équipe';
  const name = (p) => {
    if (!p) return 'le tireur';
    if (p.isGK) return 'le gardien';
    return p.isHuman ? p.name.charAt(0).toUpperCase() + p.name.slice(1).toLowerCase() : 'le numéro ' + p.num;
  };
  const score = () => { const m = C.match; return m ? m.score[0] + ' à ' + m.score[1] : ''; };

  C.say = (key, v = {}) => {
    const mode = ctx.userSettings.voice;
    if (mode === 'off' || !C.enabled) return;
    const p = PRIO[key];
    if (busy > 0 && p <= prio) return;
    if (quiet > 0 && p < 5) return;
    const L = LINES[key];
    let i = (Math.random() * L.length) | 0;
    if (L.length > 1 && i === lastPick[key]) i = (i + 1) % L.length;
    lastPick[key] = i;
    let txt = L[i].replace('{n}', name(v.n)).replace('{o}', name(v.o)).replace('{t}', team(v.t)).replace('{s}', score()).replace('{g}', v.g || '');
    txt = txt.replace(/\bde le /g, 'du ').replace(/\bde les /g, 'des ').replace(/([.!?…] )(\S)/g, (a, b, c) => b + c.toUpperCase());
    txt = txt.charAt(0).toUpperCase() + txt.slice(1);
    prio = p; busy = 0.6 + txt.length * 0.062; quiet = busy + (p < 3 ? 3.5 : 1.2);
    C.log.push(key); if (C.log.length > 200) C.log.shift();
    showCaption(txt, busy + 0.5, p >= 8);
    if (mode !== 'text' && voice && synth) {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      u.voice = voice; u.lang = voice.lang; u.volume = Math.min(1, ctx.userSettings.volume);
      u.rate = p >= 8 ? 1.08 : 1.2; u.pitch = key === 'goal' ? 1.35 : p >= 6 ? 1.15 : 1;
      u.onend = u.onerror = () => { busy = Math.min(busy, 0.15); audio.duck(1); };
      audio.duck(0.55);
      synth.speak(u);
    }
  };
  C.stop = () => { if (synth) synth.cancel(); busy = 0; audio.duck(1); };
  let warned = false;
  C.update = (dt) => {
    busy = Math.max(0, busy - dt); quiet = Math.max(0, quiet - dt);
    if (busy <= 0) prio = 0;
    const m = C.match;
    if (!m || m.phase !== 'PLAY') return;
    const lastHalf = !m.settings.halves || m.half === 2;
    if (lastHalf && m.clock < 30 && m.clock > 28) { if (!warned) { warned = true; C.say('last'); } } else if (m.clock > 31) warned = false;
  };

  const on = (t, f) => ctx.bus.on(t, f);
  on('kickoff', (e) => e.first && C.say('kickoff'));
  on('goal', (e) => C.say(e.own ? 'own' : 'goal', { n: e.scorer }));
  on('gk:save', (e) => { const m = C.match; C.say(e.kind, { n: m && m.ball.shooter }); });
  on('miss', (e) => C.say(e.post ? 'post' : 'miss', { n: e.player }));
  on('tackle:hit', (e) => C.say('tackle', { n: e.tackler }));
  on('steal', (e) => C.say('steal', { n: e.player }));
  on('skill:beat', (e) => C.say('skill', { n: e.player, g: e.name.charAt(0) + e.name.slice(1).toLowerCase() }));
  on('foul', (e) => C.say(e.penalty ? 'penalty' : 'foul', { n: e.fouler, t: e.victim.team }));
  on('ball:kick', (e) => { if (e.kind === 'volley' || e.kind === 'header') C.say(e.kind, { n: e.player }); else if (e.kind === 'shot' && e.aimed) C.say('shot', { n: e.player }); });
  on('ball:control', (e) => { if (e.pass && !e.player.isGK) C.say('pass', { n: e.player }); });
  on('replay:start', () => C.say('replay'));
  on('phase', (e) => { if (e.to === 'HALFTIME') C.say('half'); if (e.to === 'END') C.say('end'); });
  return C;
}
