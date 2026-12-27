/* Bus d'événements : la logique émet, le rendu, le son et l'interface écoutent. */
const L={};
let suivi=null;
export function on(k,f){ (L[k]=L[k]||[]).push(f); if(suivi) suivi.push([k,f]); }
/* note tout ce qui s'abonne pendant f, pour pouvoir le détacher (le rendu peut être reconstruit) */
export function noter(f){ const a=suivi=[]; try{ f(); }finally{ suivi=null; } return a; }
export function detacher(a){ for(const [k,f] of a){ const i=L[k].indexOf(f); if(i>=0) L[k].splice(i,1); } }
export function emit(k,...a){ const l=L[k]; if(l) for(const f of l){ try{ f(...a); }catch(e){ guardLog('évt '+k,e); } } }
const seen=new Set();
export function guardLog(tag,e){ if(seen.has(tag)) return; seen.add(tag); console.error('['+tag+']',e); (window.__errs=window.__errs||[]).push(tag+': '+(e&&e.stack||e)); }
export function guard(tag,f){ try{ return f(); }catch(e){ guardLog(tag,e); } }
