// Appels aux modèles, tous via le Worker « Routeur IA » (aucune clé de fournisseur ici).
import { MOTEURS, REGLAGES } from './reglages.mjs';

export class PlusDeMoteur extends Error {}
const BASE = (process.env.WORKER_URL || '').replace(/\/+$/, '');
const SECRET = process.env.APP_SECRET || '';
const horsService = new Set();          // « route » ou « route::modèle » écartés pour ce passage
let catalogue = null;

const entetes = () => ({ 'Content-Type': 'application/json', 'X-App-Secret': SECRET });
const SUITE = 'CONTINUE exactement après le dernier caractère de ta réponse précédente, sans rien répéter et sans introduction.';

export function recoller(a, b) {
  for (let n = Math.min(300, a.length, b.length); n >= 12; n--) if (a.endsWith(b.slice(0, n))) return a + b.slice(n);
  return a + b;
}
async function chargerCatalogue() {
  if (catalogue) return catalogue;
  try {
    const r = await fetch(BASE + '/models', { headers: entetes(), signal: AbortSignal.timeout(30000) });
    if (r.status === 401) throw new PlusDeMoteur('APP_SECRET refusé par le Worker');
    catalogue = r.ok ? (await r.json()).providers || {} : {};
  } catch (e) { if (e instanceof PlusDeMoteur) throw e; catalogue = {}; }
  return catalogue;
}
async function modelesDe(m) {
  if (m.modeles) return m.modeles;
  const cat = await chargerCatalogue();
  if (m.gemini) {
    const v = (x) => parseFloat((x.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
    const l = (cat.gemini || []).filter((x) => /flash|hydrogen|helium/i.test(x) && !/lite/i.test(x)).sort((a, b) => v(b) - v(a));
    return l.length ? l.slice(0, 4) : ['gemini-3.8-flash', 'gemini-3.6-flash'];
  }
  const l = cat[m.route] || cat[m.route.replace(/-code$/, '')];
  return l && l.length ? l.slice(0, 3) : ['auto'];
}
async function appel(m, modele, messages) {
  let corps;
  if (m.gemini) {
    corps = {
      __model: modele,
      systemInstruction: { parts: [{ text: messages[0].content }] },
      contents: messages.slice(1).map((x) => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })),
      generationConfig: { temperature: 0.3, maxOutputTokens: 32768 },
    };
  } else corps = { model: modele, messages, temperature: 0.3, ...(m.maxTokens ? { max_tokens: m.maxTokens } : {}) };
  const r = await fetch(`${BASE}/proxy/${m.route}`, { method: 'POST', headers: entetes(), body: JSON.stringify(corps), signal: AbortSignal.timeout(240000) });
  const t = await r.text();
  if (!r.ok) { const e = new Error(`HTTP ${r.status} ${t.slice(0, 200)}`); e.status = r.status; throw e; }
  const d = JSON.parse(t);
  if (m.gemini) {
    const c = d.candidates?.[0];
    return { texte: (c?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join(''), coupe: c?.finishReason === 'MAX_TOKENS' };
  }
  const c = d.choices?.[0];
  return { texte: c?.message?.content || '', coupe: c?.finish_reason === 'length' };
}

/* construire(contexteMax) → { systeme, demande } ; valider(texte) lève une erreur si la réponse est inutilisable. */
export async function demander(construire, valider) {
  const raisons = []; let invalide = false;
  for (const m of MOTEURS) {
    if (horsService.has(m.route)) continue;
    for (const modele of await modelesDe(m)) {
      const cle = m.route + '::' + modele;
      if (horsService.has(cle) || horsService.has(m.route)) continue;
      const { systeme, demande } = construire(m.contexte);
      const messages = [{ role: 'system', content: systeme }, { role: 'user', content: demande }];
      try {
        let { texte, coupe } = await appel(m, modele, messages);
        for (let k = 0; coupe && texte && k < REGLAGES.suites; k++) {
          const s = await appel(m, modele, [...messages, { role: 'assistant', content: texte }, { role: 'user', content: SUITE }]);
          if (!s.texte) break;
          texte = recoller(texte, s.texte); coupe = s.coupe;
        }
        invalide = true;
        if (!texte.trim()) throw new Error('réponse vide');
        if (coupe) throw new Error('réponse toujours coupée');
        const valeur = valider(texte);
        console.log(`  ✔ ${cle}`);
        return { valeur, moteur: cle };
      } catch (e) {
        raisons.push(`${cle} : ${e.message.slice(0, 120)}`);
        console.log(`  ✘ ${cle} : ${e.message.slice(0, 200)}`);
        if ([401, 402, 403].includes(e.status)) horsService.add(m.route);      // clé ou crédit : tout le fournisseur
        else if (e.status) horsService.add(cle);                               // quota, modèle retiré, panne
      }
    }
  }
  const err = new PlusDeMoteur(raisons.slice(-4).join(' | ') || 'tous les moteurs sont écartés pour ce passage');
  err.invalide = invalide;
  throw err;
}
