// VUE — le golfeur, les balles, le drapeau, les caméras. Lit l'état du jeu (G), ne décide de rien.
import { THREE, K, renderer, scene, NUIT, C_REFLET, uKarts, uTemps, uTrou, matUni, mailleDe, eclairerObjet, nuee, vue, cibles, installerSondes, choisirLieu, adapterQualite, etatQualite, mobile } from "./moteur.js";
import { COULEURS, PHYS, JEU, PARCOURS, NUM_PARCOURS } from "./reglages.js";
const NUIT_NOIRE=PARCOURS[NUM_PARCOURS].lettres==="F";
export const camera=new THREE.PerspectiveCamera(56,1,.12,1400);
const V=(x,y,z)=>new THREE.Vector3(x,y,z), lin=h=>{ const c=new THREE.Color(h); return [c.r,c.g,c.b]; }, am=(k,dt)=>1-Math.exp(-k*dt), tour=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ---- petits volumes colorés : couleur, rugosité, métal et lumière propre rangés dans les sommets (même matière que les objets du Kart)
function peint(g,c,{r=.6,m=0,e=0}={}){ const n=g.attributes.position.count,a=new Float32Array(n*4),b=new Float32Array(n*4),[x,y,z]=lin(c).map(Math.sqrt); for(let i=0;i<n;i++){ a.set([x,y,z,r],i*4); const q=Math.sqrt(e/34); b.set([x*q,y*q,z*q,m],i*4); } g.setAttribute("aT",new THREE.BufferAttribute(a,4)); g.setAttribute("aE",new THREE.BufferAttribute(b,4)); return g; }
const piece=(g,mat,p,x=0,y=0,z=0)=>{ const o=new THREE.Mesh(g,mat); o.position.set(x,y,z); o.layers.enable(C_REFLET); o.frustumCulled=false; p.add(o); return o; };
const entre=(a,b,r1,r2)=>{ const l=a.distanceTo(b), g=new THREE.CylinderGeometry(r2,r1,l,10,1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())); g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2); return g; };

// ---------------------------------------------------------------- le golfeur : blouse, casquette et gants à la couleur du joueur. La balle est à l'origine, on tape vers +z
function golfeur(c){ const g=new THREE.Group(), M=matUni(false), blanc="#ffffff", peau="#e0a67e", nuit="#2a2740", X=.60; g.scale.setScalar(K);
  const corps=new THREE.Group(); corps.position.set(X,0,0); g.add(corps); const haut=new THREE.Group(); corps.add(haut);
  for(const s of [-1,1]){ piece(peint(entre(V(-.02,.05,s*.15),V(.02,.52,s*.09),.055,.075),nuit),M,corps); piece(peint(new THREE.SphereGeometry(.085,14,10).scale(1.55,.62,1),c,{r:.4}),M,corps,-.05,.055,s*.16); }
  piece(peint(new THREE.CylinderGeometry(.155,.245,.62,20),blanc,{r:.75}),M,haut,0,.74,0); piece(peint(new THREE.SphereGeometry(.157,20,12),blanc,{r:.75}),M,haut,0,1.05,0);
  piece(peint(new THREE.TorusGeometry(.10,.028,8,20).rotateX(Math.PI/2),c),M,haut,-.01,1.18,0); piece(peint(new THREE.BoxGeometry(.012,.055,.17),c,{e:1.2}),M,haut,-.187,.92,0); piece(peint(new THREE.BoxGeometry(.012,.17,.055),c,{e:1.2}),M,haut,-.187,.92,0);
  const tete=new THREE.Group(); tete.position.set(-.04,1.36,0); haut.add(tete); piece(peint(new THREE.SphereGeometry(.185,24,18),peau,{r:.7}),M,tete); piece(peint(new THREE.SphereGeometry(.198,24,12,0,7,0,1.45),c,{r:.55}),M,tete,.005,.03,0); piece(peint(new THREE.CylinderGeometry(.13,.14,.018,20).scale(1.2,1,1),c,{r:.55}),M,tete,-.17,.055,0); for(const s of [-1,1]) piece(peint(new THREE.SphereGeometry(.024,10,8),"#1c1a2e",{r:.2}),M,tete,-.172,-.01,s*.062);
  // bras et club : tournent ensemble autour des épaules
  const pv=V(X-.13,1.04,0), bras=new THREE.Group(); bras.position.copy(pv); g.add(bras); const L=(x,y,z)=>V(x-pv.x,y-pv.y,z-pv.z), main=L(.27,.60,0);
  for(const s of [-1,1]) piece(peint(entre(L(X-.05,1.06,s*.165),main,.058,.040),blanc,{r:.75}),M,bras); piece(peint(new THREE.SphereGeometry(.062,14,10),c),M,bras,main.x,main.y,main.z);
  const pied=L(.045,.05,0), sup=main.clone().addScaledVector(main.clone().sub(pied).normalize(),.12); piece(peint(entre(pied,sup,.010,.014),"#c9d2dc",{r:.22,m:.9}),M,bras); piece(peint(entre(main,sup,.022,.022),"#1c1a2e"),M,bras);
  const tetes=[peint(new THREE.BoxGeometry(.13,.05,.045),"#d8dee6",{r:.2,m:.9}),peint(new THREE.BoxGeometry(.12,.085,.03).rotateX(-.5),"#d8dee6",{r:.2,m:.9}),peint(new THREE.SphereGeometry(.075,16,12).scale(1.1,.7,1),c,{r:.18})].map((q,i)=>piece(q,M,bras,pied.x-.01,pied.y+[.0,.02,.01][i],[-.03,-.03,-.075][i]));
  scene.add(g); mobile(g); return {g,M,haut,bras,tete,tetes}; }
const golfeurs=COULEURS.map(golfeur);

// ---------------------------------------------------------------- balles : un comprimé bicolore
const balles=COULEURS.map(c=>{ const M=matUni(false),g=new THREE.Group(),R=PHYS.rayon*K; piece(peint(new THREE.SphereGeometry(R,28,14,0,7,0,Math.PI/2),c,{r:.22,e:.5}),M,g); piece(peint(new THREE.SphereGeometry(R,28,14,0,7,Math.PI/2,Math.PI/2),"#fff8ea",{r:.22,e:.25}),M,g); piece(peint(new THREE.TorusGeometry(R,R*.05,6,30).rotateX(Math.PI/2),"#1c1a2e"),M,g); scene.add(g); mobile(g); return {g,M,q:new THREE.Quaternion(),p:V(0,0,0)}; });
// ---------------------------------------------------------------- drapeau : une croix de pharmacie lumineuse
const drapeau=new THREE.Group(), croix=new THREE.Group(), MD=matUni(false); { drapeau.scale.setScalar(K); piece(peint(new THREE.CylinderGeometry(.013,.013,1.75,8),"#fff4df",{r:.3,e:.5}),MD,drapeau,0,.80,0); croix.position.y=1.80; drapeau.add(croix); const v={e:9}; piece(peint(new THREE.BoxGeometry(.46,.15,.05),"#22d58a",v),MD,croix); piece(peint(new THREE.BoxGeometry(.15,.46,.05),"#22d58a",v),MD,croix); piece(peint(new THREE.BoxGeometry(.52,.20,.03),"#0b3527"),MD,croix); piece(peint(new THREE.BoxGeometry(.20,.52,.03),"#0b3527"),MD,croix); scene.add(drapeau); mobile(drapeau); }
// ---------------------------------------------------------------- obstacles du Kart : robot de nettoyage et chariot de soins
let obst=[]; function poserObstacles(T){ for(const o of obst) scene.remove(o.g); obst=T.obstacles.map(o=>{ const m=NUIT.obj.h.m.find(q=>q.nom===o.type), M=matUni(false), g=mobile(new THREE.Group()), q=mailleDe(NUIT.obj,m,M); q.layers.enable(C_REFLET); g.add(q); g.scale.setScalar(o.type==="chariot"?1.05:1); g.rotation.y=o.cap; scene.add(g); return {o,g,M}; }); }

// ---------------------------------------------------------------- portiques : le nom du jeu recouvre l'ancienne enseigne. [centre x,y,z, taille x,y,z] en mètres
const PORTIQUES={}, ENSEIGNES={'A': [33.314, 2.45, 3.367, 0.2, 0.54, 4.076], 'B': [78.545, -0.86, -15.5, 3.65, 0.52, 0.2], 'C': [50.901, 2.44, -2.392, 3.4, 0.52, 0.2], 'D': [-13.29, 2.44, -28.574, 0.2, 0.52, 3.9], 'E': [12.67, 2.44, -8.771, 3.2, 0.52, 0.2], 'F': [-66.45, -1.846, -20.201, 0.2, 0.52, 3.05]};
{ const c=document.createElement("canvas"); c.width=1024; c.height=150; const x=c.getContext("2d"), T=new THREE.CanvasTexture(c); T.colorSpace=THREE.SRGBColorSpace; T.anisotropy=8; const dessin=()=>{ x.fillStyle="#0c5a40"; x.fillRect(0,0,1024,150); x.textAlign="center"; x.textBaseline="middle"; x.fillStyle="#fff4df"; x.font="800 118px Fraunces,Georgia,serif"; x.fillText("Pharma-Golf",512,80); T.needsUpdate=true; }; dessin(); document.fonts.load("800 40px Fraunces").then(dessin,()=>{});
  for(const L of PARCOURS[NUM_PARCOURS].lettres){ const e=ENSEIGNES[L], long=Math.max(e[3],e[5])+.10, ep=Math.min(e[3],e[5])+.05, g=new THREE.Group(), m=new THREE.MeshBasicMaterial({map:T,color:new THREE.Color(.85,.85,.85)}), n=new THREE.MeshBasicMaterial({color:0x06241a}), o=new THREE.Mesh(new THREE.BoxGeometry(long*K,(e[4]+.08)*K,ep*K),[n,n,n,n,m,m]); o.layers.enable(C_REFLET); if(e[5]>e[3]) g.rotation.y=Math.PI/2; g.position.set(e[0]*K,e[1]*K,e[2]*K); g.add(o); scene.add(g); PORTIQUES[L]=g; } }
// ---------------------------------------------------------------- points lumineux : visée, traînée, étincelles
const nVise=nuee(60,true), nTrace=nuee(90,true), nEcl=nuee(260,true); const traces=[], eclats=[];
const poserNuee=(n,L)=>{ L=L.slice(-n.max); L.forEach((q,i)=>{ n.p.array.set([q[0]*K,q[1]*K,q[2]*K,q[3]*K],i*4); n.c.array.set([q[4],q[5],q[6],q[7]??1],i*4); }); n.g.instanceCount=L.length; n.p.needsUpdate=n.c.needsUpdate=true; };
export function gerbe(x,y,z,n,v,coul,vie=.8){ const [r,g,b]=lin(coul); for(let i=0;i<n&&eclats.length<260;i++){ const a=Math.random()*6.28,w=v*(.3+Math.random()*.7); eclats.push({x,y,z,vx:Math.sin(a)*w*.6,vy:w*(.6+Math.random()*.8),vz:Math.cos(a)*w*.6,l:vie*(.5+Math.random()*.7),m:vie,r:r*5,g:g*5,b:b*5}); } }
export function confettis(x,y,z,c){ gerbe(x,y+.1,z,50,3.2,c,1.5); gerbe(x,y+.1,z,30,2.6,"#fff1c9",1.4); gerbe(x,y+.1,z,30,3.6,"#22d58a",1.5); }

// ---------------------------------------------------------------- caméras
const cam={p:V(0,2,0),c:V(0,0,0),f:56,neuf:true}; export const couper=()=>{ cam.neuf=true; };
// recule depuis un point sans traverser les murs ; renvoie la place libre la plus lointaine
function reculer(T,b,x,z,a,d,m=.28){ const q={...b}; let l=0; for(let i=1;i<=16;i++){ const e=d*i/16; q.x=x-Math.sin(a)*e; q.z=z-Math.cos(a)*e; if(T.dist(q,q.x,q.z)<m) break; l=e; } return l; }
const solSous=(T,b,x,z)=>T.sol(T.N[b.nap],x,z);
let capVol=0;
function viserCamera(G,dt){ const T=G.T; let px,py,pz,cx,cy,cz,f=56,k=5; const t=uTemps.value;
  if(G.phase==="accueil"||G.phase==="intro"||G.phase==="fin"){ // survol du trou, de l'arrivée vers le départ
    const H=G.H, n=T.longueur(H.de,H.a), s=T.sens(H.de,H.a), u=G.phase==="intro"?Math.min(1,G.t/G.dureeIntro):(.5-.5*Math.cos(t*.09)), e=u*u*(3-2*u), j=n*(1-e), P=q=>{ q=Math.max(0,Math.min(n,q)); const i=Math.floor(q),r=q-i,a=T.pointDe(H.de+i*s),b=T.pointDe(H.de+(i+1)*s); return [a[0]+(b[0]-a[0])*r,a[2]+(b[2]-a[2])*r,a[1]+(b[1]-a[1])*r]; };
    const a=P(j-16), b=P(j+5); px=a[0];py=a[1]+1.15+.25*Math.sin(e*3);pz=a[2]; cx=b[0];cy=b[1]+.55;cz=b[2]; if(Math.hypot(cx-px,cz-pz)<.5){ const c=P(3); const q=P(0); const l=Math.hypot(c[0]-q[0],c[2]-q[2])||1; px=q[0]-(c[0]-q[0])/l*2; pz=q[2]-(c[2]-q[2])/l*2; } py=Math.max(py,cy-.2); f=60; k=3.2; }
  else { const J=G.J[G.qui>=0?G.qui:0], b=J&&J.b; if(!b) return;
    if(G.phase==="tour"&&G.voir){ const H=G.H,s=T.sens(H.de,H.a),q=T.pointDe(H.a-22*s),c=T.trou,l=Math.hypot(c.x-q[0],c.z-q[1])||1; px=c.x-(c.x-q[0])/l*3; pz=c.z-(c.z-q[1])/l*3; py=Math.max(c.y,q[2])+1.7; cx=c.x;cy=c.y+.3;cz=c.z; f=58;k=4; }
    else if(G.phase==="tour"){ const a=G.cap, d=Math.max(1.0,reculer(T,b,b.x,b.z,a,3.3)), dx=Math.sin(a),dz=Math.cos(a), h=1.42+(3.3-d)*.32; px=b.x-dx*d-dz*.10; pz=b.z-dz*d+dx*.10; py=Math.max(b.y+h,solSous(T,b,px,pz)+1.0); cx=b.x+dx*3.4;cz=b.z+dz*3.4;cy=b.y+.22; f=58; k=6; capVol=a; }
    else { const v=Math.hypot(b.vx,b.vz), q=Math.hypot(b.x-T.trou.x,b.z-T.trou.z), pres=q<3.2&&Math.abs(b.y-T.trou.y)<.6; if(v>.5) capVol+=tour(Math.atan2(b.vx,b.vz)-capVol)*am(pres?.4:1.5,dt); else if(pres) capVol+=dt*.12; const D=pres?2.1:3.0, d=Math.max(.9,reculer(T,b,b.x,b.z,capVol,D)); px=b.x-Math.sin(capVol)*d; pz=b.z-Math.cos(capVol)*d; py=Math.max(b.y+(pres?1.15:1.05)+(D-d)*.4,solSous(T,b,px,pz)<b.y+1.6?solSous(T,b,px,pz)+.7:-99); const m=pres?.45:0; cx=b.x+(T.trou.x-b.x)*m; cy=b.y+.15; cz=b.z+(T.trou.z-b.z)*m; f=pres?50:62; k=pres?3.5:7; } }
  if(cam.neuf||cam.p.distanceTo(V(px,py,pz))>14){ cam.p.set(px,py,pz); cam.c.set(cx,cy,cz); cam.neuf=false; } const u=am(k,dt); cam.p.lerp(V(px,py,pz),u); cam.c.lerp(V(cx,cy,cz),am(k*1.3,dt)); cam.f+=(f-cam.f)*am(4,dt);
  camera.position.copy(cam.p).multiplyScalar(K); camera.lookAt(cam.c.x*K,cam.c.y*K,cam.c.z*K); camera.fov=innerWidth>innerHeight?cam.f:Math.min(80,cam.f*1.3); }

// ---------------------------------------------------------------- préparation d'un trou
export function preparerTrou(G){ const T=G.T,H=G.H; choisirLieu(H.c); for(const L in PORTIQUES) PORTIQUES[L].visible=L===H.c; poserObstacles(T); uTrou.value.set(T.trou.x*K,(T.trou.y)*K,T.trou.z*K,JEU.rayonTrou*K); drapeau.position.set(T.trou.x*K,T.trou.y*K,T.trou.z*K); traces.length=0;
  const n=T.longueur(H.de,H.a),s=T.sens(H.de,H.a); installerSondes([.04,.35,.68,.96].map(u=>{ const p=T.pointDe(Math.round(H.de+n*u*s)); return [p[0]*K,(p[2]+1.1)*K,p[1]*K]; })); couper(); }

// ---------------------------------------------------------------- une image
let W=0,HH=0,angl=0; const noirs=()=>{ for(let i=0;i<8;i++){ uKarts.y.value[i]=-99; uKarts.c.value[i].set(0,0,0,0); uKarts.s.value[i].set(0,0,0,0); } }, ombre=(i,x,y,z,a,l,p,d,force=.25)=>{ uKarts.p.value[i].set(x*K,z*K,Math.sin(a),Math.cos(a)); uKarts.y.value[i]=y*K; uKarts.d.value[i].set(l*K,p*K,d); uKarts.s.value[i].set(0,0,force,0); };
export function dessiner(G,dt,now){ uTemps.value+=dt; const t=uTemps.value, T=G.T; noirs();
  // balles
  G.J.forEach((J,i)=>{ const B=balles[i], b=J.b, vu=!!(b&&J.dansTrou&&(J.coups||i===G.qui)&&(!b.trou||J.tombe<.5)&&!["accueil","fin"].includes(G.phase)); B.g.visible=vu; if(!vu) return; const R=PHYS.rayon; let y=b.y+R; if(b.trou){ J.tombe+=dt; y-=J.tombe*1.2; }
    const dx=b.x-B.p.x,dz=b.z-B.p.z,l=Math.hypot(dx,dz); if(l>1e-5&&l<1){ B.q.premultiply(new THREE.Quaternion().setFromAxisAngle(V(dz/l,0,-dx/l),l/R)).normalize(); } B.p.set(b.x,y,b.z); B.g.position.set(b.x*K,y*K,b.z*K); B.g.quaternion.copy(B.q); eclairerObjet(B.M.userData.U,b.x*K,y*K+.4,b.z*K); if(!b.trou) ombre(i+1,b.x,Math.max(b.y-.5,Math.min(b.y,T.sol(T.N[b.nap],b.x,b.z))),b.z,0,R*.35,R*.35,.16); });
  // au parking, la balle en jeu (ou le trou, quand on le regarde) éclaire le sol autour d'elle
  if(NUIT_NOIRE&&G.qui>=0&&G.J[G.qui].b){ const b=G.J[G.qui].b; if(G.voir) ombre(7,T.trou.x,T.trou.y,T.trou.z,0,.01,.01,.02,0); uKarts.c.value[G.voir?7:G.qui+1].set(.55,.60,.68,0); }
  // golfeur
  const moi=["tour","vol"].includes(G.phase)?G.qui:-1; golfeurs.forEach((g,i)=>{ const vu=i===moi&&!(G.phase==="tour"&&G.voir)&&!(G.phase==="vol"&&Math.hypot(cam.p.x-G.pose.x-Math.cos(G.pose.cap)*.6,cam.p.z-G.pose.z+Math.sin(G.pose.cap)*.6)<1.9); g.g.visible=vu; if(!vu) return; const p=G.pose; g.g.position.set(p.x*K,p.y*K,p.z*K); g.g.rotation.y=p.cap; let a=G.club.a; if(G.phase==="vol") a=Math.max(-95,-20-G.t*420); a=Math.max(-150,Math.min(195,a)); angl+=(a-angl)*am(26,dt); const r=angl*Math.PI/180; g.bras.rotation.x=r; g.haut.rotation.y=r*.22; g.tete.rotation.y=-r*.15+(G.phase==="vol"?-.9*Math.min(1,G.t*2):0); g.haut.position.y=Math.sin(t*2.2)*.006; g.tetes.forEach((o,k)=>o.visible=k===p.club); eclairerObjet(g.M.userData.U,p.x*K,p.y*K+3,p.z*K); const d=[Math.cos(p.cap)*.6,-Math.sin(p.cap)*.6]; ombre(0,p.x+d[0],p.y,p.z+d[1],p.cap,.13,.2,.75,.5); if(NUIT_NOIRE) uKarts.c.value[0].w=1.3; });
  for(let i=0;i<obst.length&&i<3;i++){ const o=obst[i],[x,z]=T.posObs(o.o,G.temps); o.g.position.set(x*K,o.o.y*K,z*K); if(o.o.type==="robot") o.g.rotation.y+=dt*2.4; eclairerObjet(o.M.userData.U,x*K,o.o.y*K+2,z*K); ombre(5+i,x,o.o.y,z,o.g.rotation.y,o.o.r*.7,o.o.r*.7,.6,.4); }
  // drapeau : se lève quand une balle approche
  const act=G.J[G.qui]&&G.J[G.qui].b, dT=act?Math.hypot(act.x-T.trou.x,act.z-T.trou.z):9, leve=(G.phase==="vol"&&dT<2)||(G.phase==="tour"&&dT<1.6)?1:0; drapeau.position.y+=((T.trou.y+leve*.9)*K-drapeau.position.y)*am(5,dt); croix.rotation.y=Math.atan2(cam.p.x-T.trou.x,cam.p.z-T.trou.z)+Math.sin(t*1.3)*.45; eclairerObjet(MD.userData.U,T.trou.x*K,(T.trou.y+1.2)*K,T.trou.z*K);
  // visée
  if(G.phase==="tour"&&!G.voir&&G.trace.length){ const c=lin(COULEURS[G.qui]); poserNuee(nVise,G.trace.map((q,i)=>{ const o=.5+.5*Math.sin(t*7-i*.75), f=1-.6*i/G.trace.length; return [q[0],q[1]+.05,q[2],.030+.012*o,(c[0]*3.4+.6)*f*(.55+o),(c[1]*3.4+.6)*f*(.55+o),(c[2]*3.4+.6)*f*(.55+o)]; })); } else nVise.g.instanceCount=0;
  if(G.phase==="vol"&&act&&!act.arret){ const L=traces[traces.length-1]; if(!L||Math.hypot(L.x-act.x,L.y-act.y,L.z-act.z)>.12) traces.push({x:act.x,y:act.y+PHYS.rayon,z:act.z,l:1}); } for(let i=traces.length-1;i>=0;i--){ traces[i].l-=dt*1.1; if(traces[i].l<=0) traces.splice(i,1); } { const c=lin(COULEURS[Math.max(0,G.qui)]); poserNuee(nTrace,traces.map(q=>[q.x,q.y,q.z,.03*q.l+.006,c[0]*2.6*q.l,c[1]*2.6*q.l,c[2]*2.6*q.l])); }
  for(let i=eclats.length-1;i>=0;i--){ const e=eclats[i]; e.l-=dt; if(e.l<=0){ eclats.splice(i,1); continue; } e.vy-=5.5*dt; e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt; } poserNuee(nEcl,eclats.map(e=>{ const k=Math.min(1,e.l/e.m*1.5); return [e.x,e.y,e.z,.018,e.r*k,e.g*k,e.b*k]; }));
  viserCamera(G,dt); if(innerWidth!==W||innerHeight!==HH){ W=innerWidth;HH=innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5)); renderer.setSize(W,HH,false); } const pr=renderer.getPixelRatio(); cibles(W*pr,HH*pr); renderer.info.reset();
  const s=act&&["tour","vol"].includes(G.phase)&&!G.voir?act.y-(act.sol?0:Math.max(0,act.y-T.sol(T.N[act.nap],act.x,act.z))):cam.c.y-(G.phase==="tour"?.3:.55); vue(camera,0,0,W,HH,0,s*K); adapterQualite(now); }
export const infos=()=>`${etatQualite()} · ${renderer.info.render.calls} appels · ${(renderer.info.render.triangles/1e3).toFixed(0)} k triangles`;
