// node atelier/robot.mjs — un joueur automatique joue tous les trous : vérifie qu'ils sont faisables et aide à fixer les pars
import fs from "fs"; import zlib from "zlib"; import {fileURLToPath} from "url"; import path from "path";
globalThis.location={search:""}; const D=path.join(path.dirname(fileURLToPath(import.meta.url)),"../page/");
const {PARCOURS,CLUBS,PHYS,JEU}=await import(D+"js/reglages.js"), {creerTerrain}=await import(D+"js/physique.js");
const lire=n=>{ let u=fs.readFileSync(D+"nuit/"+n+".bin"); if(u[0]===0x1f&&u[1]===0x8b) u=zlib.gunzipSync(u); const b=u.buffer.slice(u.byteOffset,u.byteOffset+u.length), n0=new DataView(b).getUint32(0,true); return {b,h:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n0))),o:4+n0}; };
let s=7; const al=()=>(s=s*16807%2147483647)/2147483647;
for(const p of PARCOURS){ const sec=lire(p.decor); console.log("\n"+p.nom); for(const t of p.trous){ const T=creerTerrain(sec,t.c,PHYS,JEU); T.poserTrou(t.a); for(const o of t.obstacles||[]) T.poserObstacle(...o);
  const res=[]; for(const bruit of [0,.6,1]){ // 0 = parfait, 1 = débutant (se trompe de cap et de force)
    const L=[]; for(let e=0;e<(bruit?8:1);e++){ let b=T.balle(t.de), c=0, tr=""; while(!b.trou&&c<14){ let m=null; const base=T.viser(b,t.de,t.a);
      for(let i=0;i<(bruit?45:110);i++){ const club=CLUBS[i%3], cap=base+(i<9?0:(al()-.5)*(i%2?.5:1.6)), f=i<9?.15+.1*i:al(), q=T.simuler(b,cap,club,f,0,0,{dt:1/60}), r=q.trou?-1:T.reste(q,t.de,t.a); if(!m||r<m.r) m={r,cap,club,f}; if(r<0) break; }
      const F=Math.max(0,Math.min(1,m.f*(1+(al()-.5)*.5*bruit))), avant=T.reste(b,t.de,t.a); b=T.simuler(b,m.cap+(al()-.5)*.16*bruit,m.club,F,(al()-.5)*16*bruit,al()*9,{max:30}); c++; if(!bruit) tr+=` ${m.club.nom[0]}${F.toFixed(2)}→${b.trou?"trou":T.reste(b,t.de,t.a).toFixed(1)}`; if(T.dist(b,b.x,b.z)<-.05) tr+=" DEHORS"; }
      L.push(c); if(!bruit) res.push(tr); } res.push((L.reduce((a,b)=>a+b)/L.length).toFixed(1)); }
  console.log(`  ${t.nom.padEnd(28)} ${(T.longueur(t.de,t.a)*T.pasP).toFixed(0).padStart(3)} m  par ${t.par}  parfait ${res[1]}  moyen ${res[2]}  débutant ${res[3]} |${res[0]}`); } }
