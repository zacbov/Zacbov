// faux Firestore pour les tests : documents dans localStorage, partagés entre pages du même navigateur, 40 ms de délai
const K="fauxdb:",bc=new BroadcastChannel("faux"),L=new Set(),att=()=>new Promise(r=>setTimeout(r,40));
const verif=v=>{if(v===undefined)throw new Error("Unsupported field value: undefined");if(Array.isArray(v)){v.forEach(x=>{if(Array.isArray(x))throw new Error("Nested arrays are not supported");verif(x)});}else if(v&&typeof v==="object")Object.values(v).forEach(verif);};
const lit=id=>JSON.parse(localStorage.getItem(K+id)||"null"),ecrit=(id,v)=>{verif(v);v?localStorage.setItem(K+id,JSON.stringify(v)):localStorage.removeItem(K+id);bc.postMessage(id);L.forEach(f=>f(id));};
bc.onmessage=e=>L.forEach(f=>f(e.data));const S=(id)=>{const d=lit(id);return{id,exists:()=>!!d,data:()=>d}};
export const getFirestore=()=>1,serverTimestamp=()=>null,collection=()=>"rooms",doc=(a,b,id)=>({id:id||Math.random().toString(36).slice(2)}),where=(k,o,v)=>[k,v],query=(c,...w)=>w;
export const setDoc=async(r,v)=>{await att();ecrit(r.id,v)},updateDoc=async(r,v)=>{await att();const d=lit(r.id);if(!d)throw new Error("absent");ecrit(r.id,{...d,...v})},deleteDoc=async r=>{ecrit(r.id,null)};
export const getDocs=async w=>{await att();const D=Object.keys(localStorage).filter(k=>k.startsWith(K)).map(k=>S(k.slice(K.length))).filter(d=>w.every(([k,v])=>d.data()[k]===v));return{empty:!D.length,docs:D}};
export const runTransaction=async(db,f)=>{await att();return f({get:async r=>S(r.id),update:(r,v)=>ecrit(r.id,{...lit(r.id),...v})})};
export const onSnapshot=(r,f)=>{let t=0;const g=id=>{if(id===r.id){clearTimeout(t);t=setTimeout(()=>f(S(r.id)),30)}};L.add(g);setTimeout(()=>f(S(r.id)),10);return()=>L.delete(g)};
