/* ---------- données : atomes empaquetés en binaire (16 octets par atome) ---------- */
const RAY={C:1.7,N:1.55,O:1.5,S:1.8,P:1.8,F:1.47,CL:1.75,BR:1.85,NA:1.3,K:1.6,MG:1.2,CA:1.4,ZN:1.2,RB:1.7,I:1.98};
function deballer(P){
  const s=atob(P.b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  const d=new DataView(u.buffer);const nr=d.getUint16(0,true),na=d.getUint32(2,true);let o=6;
  const R=new Array(nr);
  for(let i=0;i<nr;i++){const l=u[o+3];let n='';for(let j=0;j<l;j++)n+=String.fromCharCode(u[o+4+j]);R[i]=[P.ch[u[o]],d.getInt16(o+1,true),n];o+=4+l}
  const A=new Array(na);
  for(let i=0;i<na;i++){const r=R[d.getUint16(o,true)];
    A[i]={c:r[0],n:r[1],r:r[2],a:P.noms[u[o+2]],e:P.els[u[o+3]],
      p:[d.getInt16(o+4,true)/100,d.getInt16(o+6,true)/100,d.getInt16(o+8,true)/100],
      q:[d.getInt16(o+10,true)/100,d.getInt16(o+12,true)/100,d.getInt16(o+14,true)/100]};o+=16}
  return A}
const AT=deballer(DON.prot),LIG={};for(const k in DON.ligs)LIG[k]=deballer(DON.ligs[k]);
const PERL=(DON.fond||[]).map((l)=>({m:l[0],c:l[1],p:[l[2]/10,l[3]/10,l[4]/10],k:l[5]}));
const parRes=(L)=>{const m=new Map();for(const a of L)m.set(a.c+a.n,(m.get(a.c+a.n)||[]).concat(a));return m};
const ATOME=(c,n,a)=>AT.find((x)=>x.c===c&&x.n===n&&x.a===a);
const CENTRE=(L)=>{const v=V(0,0,0);for(const a of L)v.add(V(...a.p));return v.divideScalar(L.length||1)};
const COUL=(e,b,v=1)=>e==='O'?C.oxy:e==='N'?C.azo:e==='S'?C.soufre:e==='CL'?C.chlore:b.map((x)=>x*v);
const DIST=(cle,ch,n,la)=>{const h=DON.hb.find((x)=>x[0]===cle&&x[3]===ch&&x[4]===n&&(!la||x[7]===la));return h?fr(h[6]):'?'};
