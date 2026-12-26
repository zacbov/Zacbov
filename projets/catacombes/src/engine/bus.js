/* Bus d'événements : la logique émet, le rendu, le son et l'interface écoutent. */
const L={};
export function on(k,f){ (L[k]=L[k]||[]).push(f); }
export function emit(k,...a){ const l=L[k]; if(l) for(const f of l){ try{ f(...a); }catch(e){ guardLog('évt '+k,e); } } }
const seen=new Set();
export function guardLog(tag,e){ if(seen.has(tag)) return; seen.add(tag); console.error('['+tag+']',e); (window.__errs=window.__errs||[]).push(tag+': '+(e&&e.stack||e)); }
export function guard(tag,f){ try{ return f(); }catch(e){ guardLog(tag,e); } }
