// Décor allégé pour téléphone : moins de triangles, même lumière cuite. Usage : node alleger.mjs entrée.bin sortie.bin [erreur en mètres]
import {MeshoptSimplifier as M} from 'meshoptimizer'; import fs from 'fs'; import zlib from 'zlib';
await M.ready; const [,,IN,OUT,ERR='0.012']=process.argv; let b=fs.readFileSync(IN); if(b[0]===0x1f) b=zlib.gunzipSync(b); b=Uint8Array.from(b).buffer;
const n0=new DataView(b).getUint32(0,true), h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n0))), O=4+n0;
const morceaux=[]; let pos=0; const ajoute=(T)=>{ const u=new Uint8Array(T.buffer,T.byteOffset,T.byteLength), o=pos; morceaux.push(u); pos+=u.length; const r=(4-pos%4)%4; if(r){morceaux.push(new Uint8Array(r));pos+=r;} return o; };
let av=0,ap=0,va=0,vp=0; const K={feuille:3,ecorce:2.2,metal:1.6,dore:1.4,terre:2};      // plus grand = plus simplifié
for(const m of h.m){ const A=(T,o,n)=>new T(b.slice(O+o,O+o+n*T.BYTES_PER_ELEMENT)), n=m.n;
  const P=A(Uint16Array,m.p,n*4), N=A(m.n16?Int16Array:Int8Array,m.nr,n*4), D={}; if(m.uv!==undefined) D.uv=[A(Uint16Array,m.uv,n*2),2]; for(const c of ['c','l','e']) if(m[c]!==undefined) D[c]=[A(Uint8Array,m[c],n*4),4];
  let I=Uint32Array.from(A(m.iw===16?Uint16Array:Uint32Array,m.i,m.t*3)); av+=m.t; va+=n;
  const f=new Float32Array(n*3), a=new Float32Array(n*6), q=m.n16?32767:127; for(let i=0;i<n;i++){ for(let k=0;k<3;k++){ f[i*3+k]=P[i*4+k]/65535*m.s; a[i*6+k]=N[i*4+k]/q; a[i*6+3+k]=D.l?D.l[0][i*4+k]/255:0; } }
  // triangles sans surface : inutiles
  let R=I; if(m.t>40) [R]=M.simplifyWithAttributes(I,f,3,a,6,[.02,.02,.02,.10,.10,.10],null,0,+ERR*(K[m.mat]||1),['ErrorAbsolute','Prune']);
  const re=new Int32Array(n).fill(-1); let c=0; const J=new Uint32Array(R.length); for(let i=0;i<R.length;i++){ const v=R[i]; if(re[v]<0) re[v]=c++; J[i]=re[v]; }
  const ga=(T,s)=>{ const U=new T.constructor(c*s); for(let v=0;v<n;v++) if(re[v]>=0) for(let k=0;k<s;k++) U[re[v]*s+k]=T[v*s+k]; return U; };
  m.n=c; m.t=R.length/3; m.p=ajoute(ga(P,4)); m.nr=ajoute(ga(N,4)); for(const k in D) m[k]=ajoute(ga(...D[k])); m.iw=c<65536?16:32; m.i=ajoute(m.iw===16?Uint16Array.from(J):J); ap+=m.t; vp+=c; }
h.m=h.m.filter(m=>m.t>0);
for(const k of ['herbe','amp']){ const o=h[k].o, d=new Uint8Array(b.slice(O+o,O+o+h[k].n*16)); h[k].o=ajoute(d); }
for(const c of h.info.circuits) for(const n of c.nappes) n.p=ajoute(new Uint8Array(b.slice(O+n.p,O+n.p+n.w*n.h*2)));
let t=new TextEncoder().encode(JSON.stringify(h)); const r=(4-(4+t.length)%4)%4; if(r){ const u=new Uint8Array(t.length+r).fill(32); u.set(t); t=u; } const e=new Uint8Array(4); new DataView(e.buffer).setUint32(0,t.length,true);
const z=zlib.gzipSync(Buffer.concat([e,t,...morceaux]),{level:9}); fs.writeFileSync(OUT,z); console.log(`triangles ${av} → ${ap} ; sommets ${va} → ${vp} ; ${(z.length/1e6).toFixed(2)} Mo`);
