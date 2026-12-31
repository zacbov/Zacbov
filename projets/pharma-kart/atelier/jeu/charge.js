{ const T={bruit:0,ciel:1,pierre_c:1,pierre_n:0,taille_c:1,taille_n:0,platre_c:1,platre_n:0,beton_c:1,beton_n:0,toit_c:1,toit_n:0,ecorce_c:1,ecorce_n:0,bois_c:1,bois_n:0,planche_c:1,planche_n:0,dalle_c:1,dalle_n:0,gazon_c:1,gazon_n:0,gravier_c:1,gravier_n:0,marbre_c:1,atlas_c:1,atlas_e:1,amb_c:1,amb_p:0,amb_e:0,amb_n:0,veh_c:1,veh_p:0,veh_e:0,veh_n:0,sol_lum:0};
  let fait=0; const tot=Object.keys(T).length+3, pas=()=>{fait++;const e=document.getElementById("_pc");if(e)e.textContent=Math.round(100*fait/tot)+" %";};
  await Promise.all([...Object.entries(T).map(async([n,s])=>{NUIT.t[n]=await tex(n+".webp",!!s,!["atlas_c","atlas_e","sol_lum","amb_c","amb_p","amb_e","amb_n","veh_c","veh_p","veh_e","veh_n"].includes(n),/^(dalle|gazon|gravier|marbre|planche)/.test(n)?12:6);pas();}),lireBin("faculte.bin").then(b=>{NUIT.sec=b;pas();}),lireBin("objets.bin").then(b=>{NUIT.obj=b;pas();}),lireBin("vehicules.bin").then(b=>{NUIT.veh=b;pas();})]);
  // tableaux : pour les remplacer, déposer une image du même nom dans le dossier « tableaux » (cadrage automatique)
  const D=NUIT.sec.h.info.tableaux, c=document.createElement("canvas"); c.width=2048;c.height=2048; const x=c.getContext("2d"); x.fillStyle="#1a1510"; x.fillRect(0,0,2048,2048);
  await Promise.all(Object.entries(D).map(async([n,[X,Y,W,H]])=>{ try{ const im=(await _TL.loadAsync(res(n+".jpg"))).image, r=Math.max(W/im.width,H/im.height), w=W/r,h=H/r; x.drawImage(im,(im.width-w)/2,(im.height-h)/2,w,h,X,Y,W,H); }catch(e){ console.warn("tableau absent : "+n); } }));
  const tb=new THREE.CanvasTexture(c); tb.colorSpace=THREE.SRGBColorSpace; tb.anisotropy=8; NUIT.t.tableaux=tb;
  NUIT.t.ciel.generateMipmaps=true; NUIT.ok=true; NUIT.t.sol_lum.wrapS=NUIT.t.sol_lum.wrapT=THREE.ClampToEdgeWrapping;
}
// ---------------------------------------------------------------- repères de la faculté : pixels du plan 3D <-> unités du jeu
const FI=NUIT.sec.h.info, H1=FI.H1*K;
const pxDe=x=>x/K/FI.U+FI.OX, pyDe=z=>z/K/FI.U+FI.OZ, xDe=p=>(p-FI.OX)*FI.U*K, zDe=p=>(p-FI.OZ)*FI.U*K;
// ---------------------------------------------------------------- choix du circuit : adresse (?track=0, 1 ou 2), sinon dernier choix fait dans le menu
const _memo={lire(){ try{ const v=localStorage.getItem("pk_circuit"); if(v!==null) return v; }catch(e){} const m=/pk_circuit=(\d)/.exec(window.name||""); return m?m[1]:null; },
  ecrire(v){ try{ localStorage.setItem("pk_circuit",v); }catch(e){} window.name="pk_circuit="+v; }};
const TRACK_ID=Math.max(0,Math.min(FI.circuits.length-1,parseInt(_Q.get("track")??_memo.lire()??"0",10)||0)), CIRC=FI.circuits[TRACK_ID], LETTRE=CIRC.id;
// ---------------------------------------------------------------- nappes : un circuit est fait de morceaux de sol qui ne se superposent pas (une volée d'escalier, un étage…)
// NAP = nappe où l'on se trouve ; chaque nappe a son champ de distance aux murs et ses altitudes
let NAP=0; const NAPPES=CIRC.nappes.map(n=>({...n,c:new Uint8Array(NUIT.sec.b,NUIT.sec.o+n.p,n.w*n.h*2)}));
// à quelle distance (unités) se trouve le bord de piste le plus proche ; négatif = hors piste
function distBord(x,z){ const n=NAPPES[NAP],C=n.c,W=n.w,u=Math.min(W-1.01,Math.max(0,(pxDe(x)-n.o[0]-1)/2)),v=Math.min(n.h-1.01,Math.max(0,(pyDe(z)-n.o[1]-1)/2)),i=u|0,j=v|0,a=u-i,b=v-j,k=(j*W+i)*2,L=W*2; return ((C[k]*(1-a)+C[k+2]*a)*(1-b)+(C[k+L]*(1-a)+C[k+L+2]*a)*b)/40*K-1.5*K; }
const _g=[0,0]; function pente(x,z){ const e=.10*K, gx=distBord(x+e,z)-distBord(x-e,z), gz=distBord(x,z+e)-distBord(x,z-e), l=Math.hypot(gx,gz)||1; _g[0]=gx/l;_g[1]=gz/l; return _g; }
// altitude du sol dans la nappe courante ; plat=1 : altitude du plan horizontal le plus proche (pour le miroir du sol)
function solY(x,z,plat){ const n=NAPPES[NAP],p=pxDe(x),q=pyDe(z); for(const [x0,y0,x1,y1,h0,h1,axe] of n.H){ if(p<x0||p>x1||q<y0||q>y1) continue; const t=axe==="x"?(p-x0)/(x1-x0):(y1-q)/(y1-y0); return (plat?(t<.5?h0:h1):h0+(h1-h0)*t)*K; } return n.d*K; }
// carte du circuit entier (toutes nappes réunies) pour le dessin du sol : bord de piste et trace des roues
let CHG; { let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const n of NAPPES){x0=Math.min(x0,n.o[0]);y0=Math.min(y0,n.o[1]);x1=Math.max(x1,n.o[0]+n.w*2);y1=Math.max(y1,n.o[1]+n.h*2);} const w=(x1-x0)>>1,h=(y1-y0)>>1,C=new Uint8Array(w*h*2); for(let i=0;i<w*h;i++) C[i*2+1]=255;
  for(const n of NAPPES){ const a=(n.o[0]-x0)>>1,b=(n.o[1]-y0)>>1; for(let j=0;j<n.h;j++) for(let i=0;i<n.w;i++){ const s=(j*n.w+i)*2,d=((j+b)*w+i+a)*2; if(n.c[s]>C[d]) C[d]=n.c[s]; if(n.c[s+1]<C[d+1]) C[d+1]=n.c[s+1]; } }
  CHG=[x0,y0,w*2,h*2]; const t=new THREE.DataTexture(C,w,h,THREE.RGFormat,THREE.UnsignedByteType); t.minFilter=t.magFilter=THREE.LinearFilter; t.needsUpdate=true; NUIT.t.champ=t; }
// dehors = 1 (eau, brouillard d'eau), arcades = 0.35, intérieur = 0
function dehors(x,z,y=0){ const p=pxDe(x),q=pyDe(z); if(y>2*K) return p>4200&&q>905?1:0; if(p>=2566&&p<=2815&&q>944&&q<1484) return 0; return p<2580||(q<940&&p<3342)||(p>4213&&q>905)?1:p>4097&&q>905?.35:0; }
