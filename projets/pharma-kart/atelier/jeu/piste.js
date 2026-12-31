// ================= CIRCUITS DE LA FACULTÉ =================
// Trajectoires calculées dans les zones roulables du plan 3D ; murs, colonnes, cordons et altitudes sont lus dans les nappes.
const TRACKS=FI.circuits.map((c,i)=>({id:i,name:c.nom,desc:c.desc,color:c.color,ctrl:c.piste.filter((p,j)=>j%6===0)})), TRACK=TRACKS[TRACK_ID];
const COLORS=[0xff3b30,0x34c759,0x0a84ff,0xffd60a];
const ROAD_W=CIRC.larg*K;                              // demi-largeur typique du circuit au départ
const samplePts=[],sampleTan=[],sampleNap=[]; const LGP=(()=>{ let l=0; const P=CIRC.piste; for(let i=0;i<P.length;i++){ const a=P[i],b=P[(i+1)%P.length]; l+=Math.hypot(b[0]-a[0],b[1]-a[1]); } return l*K; })(), SAMPLES=Math.round(LGP/.7);
{ const P=CIRC.piste,n=P.length; for(let i=0;i<SAMPLES;i++){ const u=i/SAMPLES*n,j=u|0,f=u-j,a=P[j],b=P[(j+1)%n]; samplePts.push(new THREE.Vector3((a[0]+(b[0]-a[0])*f)*K,(a[2]+(b[2]-a[2])*f)*K,(a[1]+(b[1]-a[1])*f)*K)); sampleNap.push(f<.5?a[3]:b[3]); }
  for(let i=0;i<SAMPLES;i++){ const a=samplePts[(i-2+SAMPLES)%SAMPLES],b=samplePts[(i+2)%SAMPLES],t=new THREE.Vector3(b.x-a.x,0,b.z-a.z).normalize(); sampleTan.push(t); } }
function isGap(){ return false; } function onBridge(){ return false; }
const CELL=40, gridMap=new Map(); function key(cx,cz){return cx+"_"+cz;}
for(let i=0;i<SAMPLES;i++){ const p=samplePts[i],cx=Math.floor(p.x/CELL),cz=Math.floor(p.z/CELL); for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){ const k=key(cx+dx,cz+dz); if(!gridMap.has(k))gridMap.set(k,[]); gridMap.get(k).push(i); } }
const POIDS_Y=5;                                        // un écart d'altitude compte plus qu'un écart à plat : on ne confond pas deux étages
function trackInfo(x,z,y){
  const L=gridMap.get(key(Math.floor(x/CELL),Math.floor(z/CELL))); let best=0,bd=1e9; const voir=y===undefined?i=>{const p=samplePts[i],d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;best=i;}}:i=>{const p=samplePts[i],d=(p.x-x)**2+(p.z-z)**2+POIDS_Y*(p.y-y)**2;if(d<bd){bd=d;best=i;}};
  if(L) for(const i of L) voir(i); else for(let i=0;i<SAMPLES;i+=3) voir(i);
  const p=samplePts[best],t=sampleTan[best],nx=-t.z,nz=t.x; return {idx:best,t:best/SAMPLES,nap:sampleNap[best],lat:(x-p.x)*nx+(z-p.z)*nz,px:p.x,py:p.y,pz:p.z,tanx:t.x,tanz:t.z,nx,nz,isAlt:false,width:ROAD_W};
}
const idxPx=(x,y,h)=>trackInfo(xDe(x),zDe(y),h===undefined?undefined:h*K).idx;        // échantillon du circuit le plus proche d'un point du plan (h : altitude en mètres, utile dans les étages)
// pose un objet plat sur la piste, incliné comme elle
function poserSurPiste(o,i,h){ const a=samplePts[(i-3+SAMPLES)%SAMPLES],b=samplePts[(i+3)%SAMPLES],t=new THREE.Vector3().subVectors(b,a).normalize(),n=new THREE.Vector3(0,1,0).addScaledVector(t,-t.y).normalize(),c=new THREE.Vector3().crossVectors(t,n); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(c,t,n)); o.position.copy(samplePts[i]).addScaledVector(n,h); }
// vitesse possible à chaque endroit : les adversaires freinent avant les virages
const courbure=samplePts.map((_,i)=>{ const n=4,a=sampleTan[(i-n+SAMPLES)%SAMPLES],b=sampleTan[(i+n)%SAMPLES]; return Math.abs(Math.atan2(a.x*b.z-a.z*b.x,a.x*b.x+a.z*b.z))/(2*n*LGP/SAMPLES); });
const START_IDX=0, photoBoards=[];
function setBoardPhoto(slot,url){ const im=new Image(); im.onload=()=>photoBoards.filter(b=>b.slot===slot).forEach(b=>{b.img=im;drawBoard(b);}); im.src=url; }
const SLOGANS=["Demandez conseil à votre pilote","Ne pas dépasser la dose prescrite","Agit en 3 tours chrono","Sans ordonnance, sans pitié"];
