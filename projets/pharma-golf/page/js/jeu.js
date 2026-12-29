// JEU — salle, tours, scores. Le calcul de la balle est dans physique.js, l'image dans vue.js.
import { RELAIS, ABSENCE, JEU, CLUBS, PHYS, PARCOURS, NUM_PARCOURS, COULEURS } from "./reglages.js";
import { creerTerrain } from "./physique.js";
import { SON } from "./son.js";
import { NUIT } from "./moteur.js";
import * as VUE from "./vue.js";
const $=i=>document.getElementById(i), P=PARCOURS[NUM_PARCOURS], N=P.trous.length, Q=new URLSearchParams(location.search), txt=(e,t)=>{ if(typeof e==="string") e=$(e); if(e.textContent!==t) e.textContent=t; };
const TERRAINS={}; const terrain=l=>TERRAINS[l]||(TERRAINS[l]=creerTerrain(NUIT.sec,l,PHYS,JEU));
const G={phase:"accueil",t:0,temps:0,trou:0,H:null,T:null,qui:-1,cap:0,capV:0,capD:0,choix:0,rep:-1,trace:[],voir:false,club:{a:0,f:0,o:0},pose:{x:0,y:0,z:0,cap:0,club:0},dureeIntro:7,J:[0,1,2,3].map(i=>({i,present:false,la:false,parti:0,nom:"",scores:[],coups:0,b:null,dansTrou:false,fini:false,clavier:false,tombe:0}))};
const joueurs=()=>G.J.filter(j=>j.present), nom=j=>j.nom||"Joueur "+(j.i+1), total=j=>j.scores.reduce((a,b)=>a+(b||0),0), parFait=()=>P.trous.slice(0,G.trou+(["bilan","fin"].includes(G.phase)?1:0)).reduce((a,t)=>a+t.par,0);
const ecart=(s,p)=>s-p>0?"+"+(s-p):s===p?"par":String(s-p);

// ---------------------------------------------------------------- mise en place d'un trou
function charger(n){ G.trou=n; G.H=P.trous[n]; G.T=terrain(G.H.c); G.T.obstacles.length=0; for(const o of G.H.obstacles||[]) G.T.poserObstacle(...o); G.T.poserTrou(G.H.a); VUE.preparerTrou(G); for(const j of G.J){ j.dansTrou=false; j.fini=false; j.coups=0; j.b=null; } dessinerPlan(true); }
function phase(p){ G.phase=p; G.t=0; G.voir=false; interfacer(); }
function entrer(j){ j.dansTrou=true; j.fini=false; j.coups=0; j.tombe=0; j.b=G.T.balle(G.H.de); }
function lancer(){ if(G.phase!=="accueil"||!joueurs().length) return; for(const j of G.J) j.scores=[]; introduire(0); }
function introduire(n){ if(n!==G.trou||G.phase!=="accueil") charger(n); VUE.couper(); for(const j of joueurs()) entrer(j); phase("intro"); }
// à qui le tour : d'abord ceux qui n'ont pas encore tapé (meilleur au trou précédent), puis la balle la plus loin du trou
function suivant(){ const L=joueurs().filter(j=>j.dansTrou&&!j.fini); if(!L.length){ bilan(); return; }
  let A=L.filter(j=>j.la||j.clavier); if(!A.length){ const v=L.filter(j=>performance.now()-j.parti<ABSENCE*1000); if(v.length){ G.qui=-1; phase("attente"); return; } for(const j of L) clore(j,G.H.par+JEU.coupsEnPlus); bilan(); return; }
  const neufs=A.filter(j=>!j.coups); let j; if(neufs.length) j=neufs.sort((a,b)=>(a.scores[G.trou-1]??9)-(b.scores[G.trou-1]??9)||a.i-b.i)[0]; else j=A.map(j=>[G.T.reste(j.b,G.H.de,G.H.a),j]).sort((a,b)=>b[0]-a[0])[0][1];
  G.qui=j.i; G.cap=G.T.viser(j.b,G.H.de,G.H.a); G.capV=G.capD=0; j.reste=G.T.reste(j.b,G.H.de,G.H.a); conseillerClub(j); G.club={a:0,f:0,o:0}; jauge(0); phase("tour"); poser(); preparer(true); SON.tour(); if(joueurs().length>1||j.coups===0) dire(nom(j),j.coups?`${Math.max(1,Math.round(j.reste))} m du trou`:"à toi de jouer",j.i,1500); }
function conseillerClub(j){ const d=j.reste, g=G.T.pente(j.b), p=G.T.pointDe(0)&&G.T.trou.y-j.b.y; G.choix=p>1?2:d>16||(p<-6)?2:0; }
const poser=()=>{ const b=G.J[G.qui].b; G.pose={x:b.x,y:b.y,z:b.z,cap:G.cap,club:G.choix}; };
// aide à la visée et repère de force, recalculés quand la direction ou le club change
let _pr=0,_sale=false; function preparer(vite){ _sale=true; if(vite) _pr=0; }
function calculerAide(){ if(!_sale||performance.now()<_pr) return; _sale=false; _pr=performance.now()+140; const b=G.J[G.qui].b, c=CLUBS[G.choix], L={longue:8,courte:4,aucune:.9}[JEU.aide]||4; G.rep=G.T.repere(b,G.cap,c,G.temps); const tr=[]; let l=0,x=b.x,z=b.z,d=.35; G.T.simuler(b,G.cap,c,Math.max(.12,G.rep),0,G.temps,{max:5,trace:q=>{ l+=Math.hypot(q.x-x,q.z-z); x=q.x;z=q.z; if(l>d){ d+=.22; tr.push([q.x,q.y,q.z]); } return l>L||tr.length>44; }}); G.trace=tr; annoncer(); interfacer(); }

// ---------------------------------------------------------------- frapper, puis suivre la balle
function tirer(i,force,torsion){ if(G.phase!=="tour"||i!==G.qui) return; const j=G.J[i]; force=Math.max(0,Math.min(1,+force||0)); torsion=Math.max(-35,Math.min(35,+torsion||0)); j.avant={...j.b}; G.T.frapper(j.b,G.cap,CLUBS[G.choix],force,torsion); j.coups++; jauge(force); poser(); SON.frappe(G.choix,force); VUE.gerbe(j.avant.x,j.avant.y+.03,j.avant.z,Math.round(4+force*12),1+force*1.5,COULEURS[i],.5); G.trace=[]; phase("vol"); acc=0; G.pause=0; }
let acc=0; const dt0=1/240;
function voler(dt){ const j=G.J[G.qui], b=j.b; if(!b.arret){ acc=Math.min(.1,acc+dt); while(acc>=dt0&&!b.arret){ G.T.pas(b,dt0,G.temps,evenement); G.temps+=dt0; acc-=dt0; } if(G.T.dist(b,b.x,b.z)<-.3||!(b.y>-60)){ Object.assign(b,j.avant,{arret:true}); dire("Hors jeu","la balle revient à sa place",j.i,1600); } if(b.arret) arrivee(j); return; }
  G.temps+=dt; G.pause+=dt; if(G.pause>(j.fini?2.6:.9)) suivant(); }
function evenement(k,v){ const j=G.J[G.qui], b=j.b; if(k==="mur"){ SON.mur(v); if(v>1.2){ VUE.gerbe(b.x,b.y+.06,b.z,Math.min(12,3+v*2|0),.8+v*.25,"#ffd9a0",.35); tel(j.i,{t:"fx",k:"mur"}); } } else if(k==="obstacle"){ SON.obstacle(); VUE.gerbe(b.x,b.y+.1,b.z,14,1.8,"#ffc93c",.5); dire("Boing !","",j.i,700); } else if(k==="sol") SON.sol(v); else if(k==="matelas") SON.matelas(); else if(k==="trou"){ SON.trou(); VUE.confettis(G.T.trou.x,G.T.trou.y,G.T.trou.z,COULEURS[j.i]); tel(j.i,{t:"fx",k:"trou"}); } }
const RESULTATS={"-4":"Miracle","-3":"Albatros","-2":"Eagle","-1":"Birdie","0":"Par","1":"Bogey","2":"Double bogey"};
function arrivee(j){ G.pause=0; const p=G.H.par; if(j.b.trou){ const e=j.coups-p, un=j.coups===1; clore(j,j.coups); dire(un?"Dose unique !":RESULTATS[e]||`${e} au-dessus`,un?"trou en un":`${j.coups} coup${j.coups>1?"s":""} pour un par ${p}`,j.i,2500); if(e<=0) SON.bravo(e<0?1.4:.8); }
  else if(j.coups>=p+JEU.coupsEnPlus){ clore(j,j.coups+1); dire("On passe","nombre de coups atteint",j.i,2300); SON.rate(); } else { const d=Math.hypot(j.b.x-G.T.trou.x,j.b.z-G.T.trou.z); if(d<.8&&Math.abs(j.b.y-G.T.trou.y)<.5) dire("Tout près !","",j.i,900); } annoncer(); interfacer(); }
function clore(j,s){ j.fini=true; j.scores[G.trou]=s; }
function bilan(){ G.qui=-1; for(const j of joueurs()) if(j.scores[G.trou]===undefined) j.scores[G.trou]=j.dansTrou?G.H.par+JEU.coupsEnPlus:G.H.par; if(G.trou>=N-1){ phase("fin"); SON.bravo(2); } else phase("bilan"); }
function suite(){ if(G.phase==="intro") suivant(); else if(G.phase==="bilan") introduire(G.trou+1); else if(G.phase==="fin"){ for(const j of G.J) if(!j.la&&!j.clavier) j.present=false; charger(0); phase("accueil"); } }

// ---------------------------------------------------------------- réseau
let ws=null, S=null, vie=0, essais=0; const clef="pg_salle"; try{ S=JSON.parse(sessionStorage.getItem(clef)); }catch(e){}
const tel=(i,o)=>{ if(ws&&ws.readyState===1) ws.send(JSON.stringify({a:i,...o})); }, etatR=t=>txt("reseau",t);
async function ouvrir(){ if(!S) try{ const r=await fetch(RELAIS+"/nouvelle"); if(!r.ok) throw 0; S=await r.json(); if(!S.salle) throw 0; try{ sessionStorage.setItem(clef,JSON.stringify(S)); }catch(e){} }catch(e){ S=null; etatR("Relais injoignable. Entrée : jouer au clavier."); setTimeout(ouvrir,4000); return; }
  afficherSalle(); clearInterval(vie); const w=ws=new WebSocket(`${RELAIS.replace(/^http/,"ws")}/ws/${S.salle}?role=ecran&cle=${S.cle}`);
  w.onopen=()=>{ essais=0; etatR(""); vie=setInterval(()=>w.readyState===1&&w.send("ping"),20000); }; w.onmessage=e=>{ if(w===ws&&e.data!=="pong") recevoir(JSON.parse(e.data)); };
  w.onclose=e=>{ if(w!==ws) return; if(e.code===4001){ etatR("Cette salle est ouverte dans un autre onglet."); return; } etatR("Connexion au relais perdue, nouvel essai…"); setTimeout(ouvrir,Math.min(5000,500*++essais)); }; }
function recevoir(d){ if(d.t==="refus"){ S=null; try{ sessionStorage.removeItem(clef); }catch(e){} return; }                 // salle oubliée par le relais : on en ouvre une autre
  if(d.t==="salle"){ for(const j of G.J) if(!j.clavier){ const la=d.places.includes(j.i); if(j.la&&!la) partir(j); } _etat={}; for(const i of d.places) tel(i,{t:"qui"}); return; }
  const j=G.J[d.de]; if(!j) return;
  if(d.t==="arrive"){ if(j.clavier){ j.clavier=false; } if(d.nouveau&&j.present&&!["accueil"].includes(G.phase)&&!j.la){ j.nom=""; } _etat[j.i]=""; return; }
  if(d.t==="parti"){ partir(j); return; }
  if(d.t==="nom"){ const neuf=!j.present; j.present=j.la=true; j.nom=String(d.n||"").replace(/[<>&"]/g,"").trim().slice(0,10); _etat[j.i]=""; if(neuf&&!["accueil","fin"].includes(G.phase)){ for(let k=0;k<G.trou;k++) j.scores[k]??=P.trous[k].par; if(G.phase==="intro") entrer(j); }  interfacer(); if(G.phase==="attente") suivant(); return; }
  if(!j.present) return; const moi=G.phase==="tour"&&d.de===G.qui;
  if(d.t==="go") lancer(); else if(d.t==="suite"){ if(G.t>1) suite(); }
  else if(!moi) return; else if(d.t==="v") G.capD=Math.sign(+d.d||0); else if(d.t==="club") choisirClub(d.c|0); else if(d.t==="cam"){ G.voir=!!d.v; } else if(d.t==="k"){ G.club={a:+d.a||0,f:+d.f||0,o:d.o?1:0}; } else if(d.t==="essai"){ jauge(d.p); SON.elan(+d.p||0); } else if(d.t==="tir") tirer(d.de,d.p,d.f); }
function partir(j){ j.la=false; j.parti=performance.now(); if(G.phase==="accueil"){ j.present=false; } interfacer(); }
const choisirClub=c=>{ G.choix=Math.max(0,Math.min(CLUBS.length-1,c)); G.pose.club=G.choix; preparer(true); };
// ce que chaque téléphone doit savoir, envoyé seulement quand cela change
let _etat={}; function annoncer(){ const L=joueurs(), c=[...L].sort((a,b)=>total(a)-total(b)), rang=j=>c.findIndex(q=>total(q)===total(j))+1; for(const j of L){ if(!j.la||j.clavier) continue; const o={t:"etat",n:L.length,trou:G.trou+1,nom:G.H.nom,par:G.H.par,coups:j.coups,total:`${total(j)} coups`}; let p=G.phase;
    if(p==="accueil") p="salon"; else if(p==="tour"){ if(j.i===G.qui) Object.assign(o,{club:G.choix,rep:+G.rep.toFixed(3),reste:Math.max(1,Math.round(j.reste||0))}); else { p="attente"; o.qui=nom(G.J[G.qui]); o.quoi=j.fini?"Dans le trou !":j.dansTrou?"Attends ton tour":"Tu joues au prochain trou"; } } else if(p==="vol"){ if(j.i!==G.qui){ p="attente"; o.quoi="La balle roule"; } } else if(p==="attente") o.quoi="On attend un joueur"; else if(p==="bilan"){ const s=j.scores[G.trou],e=s-G.H.par; o.quoi=RESULTATS[e]||`${s} coups`; } else if(p==="fin") o.quoi=rang(j)===1?"Victoire !":rang(j)+"e place";
    o.phase=p; const s=JSON.stringify(o); if(_etat[j.i]!==s){ _etat[j.i]=s; tel(j.i,o); } } }

// ---------------------------------------------------------------- affichage
const pt=i=>`<i class="pt" style="--j:${COULEURS[i]}"></i>`, propre=s=>s.replace(/[<>&"]/g,"");
function afficherSalle(){ const u=new URL("manette.html",location.href.split(/[?#]/)[0]); u.searchParams.set("s",S.salle); if(Q.get("relais")) u.searchParams.set("relais",RELAIS); const q=qrcode(0,"M"); q.addData(u.href); q.make(); $("qr").src=q.createDataURL(8,16); txt("code",S.salle); window.LIEN=u.href; }
$("parcours").innerHTML=PARCOURS.map((p,i)=>{ const u=new URLSearchParams(location.search); u.set("parcours",i); return `<a href="?${u}" style="--p:${p.couleur}" class="${i===NUM_PARCOURS?"sel":""}"><span class="s">${p.nom}</span><small>${p.detail}</small></a>`; }).join("");
function interfacer(){ const A=G.phase==="accueil", L=joueurs(); $("salon").hidden=!A; $("hud").hidden=A; $("carte").hidden=!["bilan","fin"].includes(G.phase);
  if(A){ $("joueurs").innerHTML=G.J.map(j=>j.present?`<div class="pl">${pt(j.i)}<b>${propre(nom(j))}</b><span>${j.clavier?"clavier":"prêt"}</span></div>`:`<div class="pl vide">${pt(j.i)}<span style="margin:0">place libre</span></div>`).join(""); $("go").disabled=!L.length; annoncer(); return; }
  txt($("trou").children[0],G.H.nom); txt($("trou").children[1],`Trou ${G.trou+1} sur ${N} · par ${G.H.par}`); $("trou").hidden=G.phase==="intro";
  $("table").innerHTML=L.map(j=>`<div style="--j:${COULEURS[j.i]}" class="${j.i===G.qui&&["tour","vol"].includes(G.phase)?"joue":""} ${j.la||j.clavier?"":"off"}">${pt(j.i)}<b>${propre(nom(j))}</b><span>${j.fini?"✓ "+j.scores[G.trou]:j.coups||"–"}${G.trou?` · ${total(j)-(j.fini?0:0)}`:""}</span></div>`).join("");
  const T=G.phase==="tour"||G.phase==="vol"; $("tour").hidden=!T; $("plan").hidden=!T; if(T){ const j=G.J[G.qui], e=$("tour"); e.style.setProperty("--j",COULEURS[j.i]); txt(e.children[0],nom(j)); txt("tclub",CLUBS[G.choix].nom+" · coup "+(j.coups+(G.phase==="tour"?1:0))); txt("treste",G.phase==="tour"?`${Math.max(1,Math.round(j.reste))} m`:""); const b=$("gauge").lastElementChild; b.style.left=(G.rep*100).toFixed(1)+"%"; b.hidden=!(G.rep>=0); txt("taide",G.phase!=="tour"?"":j.clavier?"← → viser · 1 2 3 club · Espace : tenir, lâcher":"Le trait noir indique la force pour atteindre le trou."); }
  $("intro").hidden=G.phase!=="intro"; if(G.phase==="intro"){ const e=$("intro").children; txt(e[0],`Trou ${G.trou+1}`); txt(e[1],G.H.nom); txt(e[2],`Par ${G.H.par} · ${Math.round(G.T.longueur(G.H.de,G.H.a)*G.T.pasP)} mètres`); }
  if(G.phase==="attente") dire("On attend…","un joueur s’est déconnecté",-1,ABSENCE*1000);
  if(!$("carte").hidden) carte(); annoncer(); }
function carte(){ const F=G.phase==="fin", L=joueurs().sort((a,b)=>total(a)-total(b)); const best=L.filter(j=>total(j)===total(L[0])); txt($("carte").querySelector("h2"),F?(L.length>1?(best.length>1?"Égalité : "+best.map(nom).join(" et "):`${nom(L[0])} gagne la partie`):"Parcours terminé"):G.H.nom);
  $("ctab").innerHTML=`<table><tr><th>Joueur</th>${P.trous.map((t,i)=>`<th>${i+1}</th>`).join("")}<th>Total</th></tr><tr><td>Par</td>${P.trous.map(t=>`<td>${t.par}</td>`).join("")}<td>${P.trous.reduce((a,t)=>a+t.par,0)}</td></tr>${L.map(j=>`<tr><td>${pt(j.i)}<b>${propre(nom(j))}</b></td>${P.trous.map((t,i)=>{ const s=j.scores[i]; return `<td class="${s===undefined?"":s<t.par?"sous":s>t.par?"sur":""}">${s??""}</td>`; }).join("")}<td>${total(j)}</td></tr>`).join("")}</table>`;
  $("cbas").innerHTML=F?`<button data-k="r">Rejouer</button>${PARCOURS.map((p,i)=>i===NUM_PARCOURS?"":`<button class="b2" data-k="${i}">${p.nom}</button>`).join("")}`:`<button data-k="s">Trou suivant</button>`; }
$("cbas").addEventListener("click",e=>{ const k=e.target.dataset.k; if(k===undefined) return; if(k==="r"||k==="s") suite(); else { const u=new URLSearchParams(location.search); u.set("parcours",k); location.search=u; } });
let _d=0; function dire(a,b,i,ms){ const e=$("dit"); e.style.setProperty("--j",i>=0?COULEURS[i]:"var(--papier)"); txt(e.children[0],a); txt(e.children[1],b); e.classList.add("on"); clearTimeout(_d); _d=setTimeout(()=>e.classList.remove("on"),ms); }
const jauge=f=>{ $("gauge").firstElementChild.style.transform=`scaleX(${Math.max(0,Math.min(1,+f||0))})`; };
// petit plan du trou, vu de dessus
let fond=null,vuePlan=null; function dessinerPlan(neuf){ const c=$("plan"),x=c.getContext("2d"),T=G.T,H=G.H; if(neuf){ const n=T.longueur(H.de,H.a),s=T.sens(H.de,H.a),L=[]; for(let i=0;i<=n;i+=3) L.push(T.pointDe(H.de+i*s)); const ro=Math.atan2(T.trou.x-L[0][0],T.trou.z-L[0][1])+Math.PI, co=Math.cos(ro), si=Math.sin(ro), R=p=>[-(p[0]*co-p[1]*si)*-1,p[0]*si+p[1]*co]; let a=1e9,b=1e9,e=-1e9,f=-1e9; for(const w of L){ const p=R(w); a=Math.min(a,p[0]);e=Math.max(e,p[0]);b=Math.min(b,p[1]);f=Math.max(f,p[1]); } const k=Math.min(26,280/Math.max(e-a,f-b,1)); vuePlan=w=>{ const p=R(w); return [180+(p[0]-(a+e)/2)*k,180+(p[1]-(b+f)/2)*k]; }; fond=document.createElement("canvas"); fond.width=fond.height=360; const y=fond.getContext("2d"); y.lineCap=y.lineJoin="round"; for(const [w,q] of [[Math.max(26,3.4*k),"rgba(255,244,223,.92)"],[4,"rgba(28,26,46,.25)"]]){ y.lineWidth=w; y.strokeStyle=q; y.beginPath(); L.forEach((p,i)=>y[i?"lineTo":"moveTo"](...vuePlan(p))); y.stroke(); } }
  x.clearRect(0,0,360,360); x.drawImage(fond,0,0); const [tx,ty]=vuePlan([T.trou.x,T.trou.z]); x.fillStyle="#0f9d6b"; x.fillRect(tx-13,ty-4.5,26,9); x.fillRect(tx-4.5,ty-13,9,26); for(const o of T.obstacles){ const p=vuePlan(T.posObs(o,G.temps)); x.fillStyle="#1c1a2e"; x.fillRect(p[0]-5,p[1]-5,10,10); }
  for(const j of G.J){ if(!j.b||!j.dansTrou||j.b.trou||(!j.coups&&j.i!==G.qui)) continue; const p=vuePlan([j.b.x,j.b.z]); if(j.i===G.qui&&G.phase==="tour"){ x.strokeStyle="#1c1a2e"; x.lineWidth=4; x.beginPath(); x.moveTo(...p); { const q=vuePlan([j.b.x+Math.sin(G.cap),j.b.z+Math.cos(G.cap)]), l=Math.hypot(q[0]-p[0],q[1]-p[1])||1; x.lineTo(p[0]+(q[0]-p[0])/l*34,p[1]+(q[1]-p[1])/l*34); } x.stroke(); } x.fillStyle=COULEURS[j.i]; x.strokeStyle="#1c1a2e"; x.lineWidth=3; x.beginPath(); x.arc(p[0],p[1],j.i===G.qui?10:7,0,7); x.fill(); x.stroke(); } }

// ---------------------------------------------------------------- clavier : jouer ou essayer sans téléphone
let charge=-1; addEventListener("keydown",e=>{ if(e.target.tagName==="INPUT") return; SON.demarre(); const j=G.J[G.qui], moi=G.phase==="tour"&&j&&j.clavier;
  if(e.key==="i"||e.key==="I"){ $("perf").hidden=!$("perf").hidden; return; } if(e.key==="Enter"&&!e.repeat&&e.target.tagName!=="BUTTON"&&e.target.tagName!=="A"){ if(G.phase==="accueil"){ if(!G.J.some(q=>q.clavier)){ const l=G.J.find(q=>!q.present); if(l){ l.present=l.clavier=true; l.nom="Clavier"; interfacer(); return; } } lancer(); } else suite(); return; }
  if(!moi) return; if(e.key==="ArrowLeft") G.capD=-1; else if(e.key==="ArrowRight") G.capD=1; else if("123".includes(e.key)&&e.key) choisirClub(+e.key-1); else if(e.key==="v") G.voir=true; else if(e.key===" "&&charge<0){ e.preventDefault(); charge=0; } });
addEventListener("keyup",e=>{ if(e.key==="ArrowLeft"||e.key==="ArrowRight") G.capD=0; if(e.key==="v") G.voir=false; if(e.key===" "&&charge>=0){ const u=charge%2, f=u<1?u:2-u; charge=-1; const j=G.J[G.qui]; if(G.phase==="tour"&&j.clavier) tirer(G.qui,f,0); } });
$("go").onclick=()=>{ SON.demarre(); lancer(); }; addEventListener("pointerdown",()=>SON.demarre()); $("son").onclick=()=>SON.demarre();

// ---------------------------------------------------------------- boucle
let der=performance.now(), im=0, tp=0, limite=0;
function avancer(dt){ G.t+=dt; if(G.phase==="vol") voler(dt); else G.temps+=dt;
  if(G.phase==="tour"){ const j=G.J[G.qui]; const v=G.capD?Math.min(1.5,Math.abs(G.capV)+dt*1.6+.06):0; G.capV=v; if(G.capD){ G.cap-=G.capD*(.10+v*.62)*dt*1.4; G.pose.cap=G.cap; preparer(); } calculerAide(); if(charge>=0){ charge+=dt/1.1; const u=charge%2,f=u<1?u:2-u; jauge(f); G.club={a:f*120,f:0,o:1}; } if(!(j.la||j.clavier)&&performance.now()-j.parti>ABSENCE*1000) suivant(); if(JEU.tempsParCoup&&G.t>JEU.tempsParCoup) tirer(G.qui,G.rep*.8,0); }
  else if(G.phase==="intro"&&G.t>G.dureeIntro+.4) suivant(); else if(G.phase==="attente"&&(G.t>1&&(joueurs().some(j=>j.la&&j.dansTrou&&!j.fini)||G.t>ABSENCE))) suivant(); }
function boucle(now){ requestAnimationFrame(boucle); const dt=Math.min(.1,(now-der)/1000); der=now; if(dt<=0) return; avancer(dt); if((im++&3)===0&&["tour","vol"].includes(G.phase)) dessinerPlan(); VUE.dessiner(G,dt,now);
  if(now-tp>500){ if(!$("perf").hidden) txt("perf",Math.round(im*1000/(now-tp))+" images/s · "+VUE.infos()); $("son").hidden=SON.ouvert()||G.phase==="accueil"; im=0; tp=now; } }
charger(Math.min(N-1,Math.max(0,(parseInt(Q.get("trou"))||1)-1))); interfacer(); ouvrir();
if(location.hash==="#test") window.GOLF={G,VUE,avancer,tirer,lancer,suite,suivant,introduire,charger,phase,entrer,interfacer,terrain,recevoir,preparer};
VUE.dessiner(G,.016,performance.now()); $("charge").remove(); if(location.hash!=="#test"||Q.get("vit")) requestAnimationFrame(boucle);
