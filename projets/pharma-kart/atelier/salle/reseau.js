// ================= RÉSEAU =================
// Une salle = un écran hôte (il calcule la course) + jusqu'à 4 places. Une place est tenue par :
//   une manette        : téléphone seul, le joueur regarde l'écran de l'hôte ;
//   un joueur à distance : son propre ordinateur ou téléphone affiche SA vue (game.html?join=SALLE).
const RESEAU={
  // Images de la course envoyées par seconde aux joueurs à distance. 12 = connexion faible, 20 = conseillé, 30 = très fluide mais plus de données
  envois:20,
  // Retard volontaire (secondes) sur les AUTRES véhicules chez l'invité, pour les voir glisser sans à-coups. 0.08 = fibre, 0.11 = conseillé, 0.20 = 4G instable
  retard:.11,
  // Rattrapage de la position calculée chez l'invité vers celle de l'hôte, à chaque envoi. 0.1 = doux, 0.2 = conseillé, 0.5 = brusque
  rattrapage:.2,
  // Au-delà de cet écart (mètres du jeu), l'invité est replacé d'un coup
  saut:9,
  // Temps laissé (secondes) à un joueur déconnecté pour revenir avant de quitter la course
  absence:12
};
const BASE=location.href.split(/[?#]/)[0], RELAIS_PERSO=params.get("worker")?"&worker="+encodeURIComponent(WORKER):"";
const lienJeu=()=>`${BASE}?join=${ROOM}&track=${TRACK_ID}${RELAIS_PERSO}`;                                       // invité à distance
const lienManette=i=>`${CTRL_URL}?room=${ROOM}&slot=${i}&track=${TRACK_ID}${params.get("worker")?"&ws="+encodeURIComponent(WS_BASE)+RELAIS_PERSO:""}`;
let ws, _wsOuvert=false;
const ouvert=()=>ws&&ws.readyState===1;
function send(slot,obj){ if(slot>=4||INVITE)return; if(ouvert()&&!players[slot].local) ws.send(JSON.stringify({to:slot,...obj})); }
function diffuser(obj){ if(!INVITE&&ouvert()) ws.send(JSON.stringify(obj)); }                                    // à tous les téléphones et invités
function buzz(slot,kind){ if(slot>=4)return; if(slot===MOI&&MOBILE) vibrer(kind); if(!INVITE) send(slot,{t:"buzz",k:kind}); }

async function ensureRoom(){
  if(!ROOM){ try{const r=await fetch(WORKER+"/new");const j=await r.json();ROOM=j.room;}
  catch{ROOM="LOCAL"+Math.floor(Math.random()*999);} }
  try{ sessionStorage.setItem("pk_salle",ROOM); }catch(e){}
  return ROOM;
}
async function connect(){
  const nom=document.getElementById("room");
  if(window.__DEMO){ ROOM="DÉMO"; nom.textContent="démonstration"; drawJoins(); return; }   // version de démonstration : pas de relais
  if(INVITE){ connecterInvite(); return; }
  await ensureRoom(); nom.textContent=ROOM; drawJoins();
  ws=new WebSocket(`${WS_BASE}/ws/${ROOM}?role=screen`);
  ws.onopen=()=>{ _wsOuvert=true; nom.textContent=ROOM; _cfg=""; annoncer(); };
  ws.onmessage=(e)=>{
    const d=JSON.parse(e.data), p=players[d.slot]; if(!p) return;
    if(p.local){ if(d.t!=="in"||performance.now()-(p._dit||0)>1500){ p._dit=performance.now(); ws.send(JSON.stringify({to:d.slot,t:"pris"})); } return; }   // place déjà tenue par ce clavier ou ce téléphone
    if(d.t==="leave"){ if(raceState==="waiting"){ p.active=false;p.ready=false;p.distant=false;showJoin(d.slot);updateLobby(); } else { p.absent=worldTime; p.gas=p.brake=p.steer=0; } return; }
    if(!p.active){ p.active=true; hideJoin(d.slot); if(raceState==="waiting"&&d.slot>=WANTED_PLAYERS) choisirJoueurs(d.slot+1); updateLobby(); } p.absent=0;
    if(d.t==="join"){ _cfg=""; annoncer(); }
    else if(d.t==="in"){ p.lastPacket=performance.now(); p.steer=Math.max(-1,Math.min(1,+d.s||0));p.gas=d.g?1:0;p.brake=d.b?1:0; if(d.q!==undefined) p._q=d.q; if(d.u) p.useItem=true; }
    else if(d.t==="vue"){ p.distant=!!d.v; _cfg=""; annoncer(); players.forEach(k=>{ if(k.photo) send(d.slot,{t:"ph",s:k.slot,p:k.photo}); }); }
    else if(d.t==="id"){ setIdentity(d.slot,d.name,d.photo); if(p.photo&&players.some(k=>k.distant)) diffuser({t:"ph",s:d.slot,p:p.photo}); updateLobby(); }
    else if(d.t==="veh"){ if(raceState==="waiting"){ p.vehicle=Math.max(0,Math.min(5,d.v|0)); applyVehicle(p); updateLobby(); } }
    else if(d.t==="ready"){ p.ready=!!d.v;updateLobby(); }
    else if(d.t==="horn"){ playHorn(); if(players.some(k=>k.distant)) diffuser({t:"klaxon",s:d.slot}); }
  };
  ws.onclose=()=>{ if(!_wsOuvert) nom.textContent=ROOM+" (relais injoignable)"; setTimeout(connect,1500); };
}
// ---- côté hôte : ce que les autres écrans doivent savoir
let _cfg="";
function annoncer(){ if(INVITE||!ouvert()) return; const c=JSON.stringify({t:"cfg",track:TRACK_ID,laps:TOTAL_LAPS,etat:MENU_DONE?raceState:"menu",n:WANTED_PLAYERS,pris:players.map(p=>!!p.local),j:players.map(p=>p.active?{n:p.name,v:p.vehicle,r:p.ready?1:0,d:p.distant||p.local?1:0}:0)}); if(c!==_cfg){ _cfg=c; ws.send(c); } }
const _a=(x,n)=>{ const k=10**n; return Math.round(x*k)/k; }, _tour=a=>Math.atan2(Math.sin(a),Math.cos(a));
let _envoi=0,_ido=0;
function envoyerEtat(dt){ if(raceState==="waiting"||!ouvert()) return; for(const p of players) if(p.active&&p.absent&&worldTime-p.absent>RESEAU.absence){ p.active=false; p.absent=0; }
  _envoi+=dt; if(_envoi<1/RESEAU.envois) return; _envoi=Math.min(_envoi-1/RESEAU.envois,.05); const V=players.filter(p=>p.active&&p.distant&&!p.absent); if(!V.length) return;
  const T=performance.now(), L=(l,f)=>l.map(o=>[o.id??(o.id=++_ido),..._o(o),...(f?f(o):[])]), _o=o=>[_a(o.mesh.position.x,1),_a(o.mesh.position.y,1),_a(o.mesh.position.z,1)];
  const c={t:"st",w:_a(worldTime,3),s:raceState[0],k:allKarts().map(k=>k.active?[_a(k.pos.x,2),_a(k.pos.y,2),_a(k.worldY||0,2),_a(_tour(k.heading),3),_a(k.vel,1),_a(k.steer||0,2),(k.brake?1:0)|(k.boost>0?2:0)|(k.shield>0?4:0)|(k.spinTime>0?8:0)|(k.airborne?16:0)|(k.finished?32:0),_a(k.mesh.rotation.x,2),_a(k.prog,3)]:0),
    b:itemBoxes.map(b=>b.active?1:0).join(""),g:L(groundTraps),n:L(gasClouds),m:L(projectiles,o=>[_a(Math.atan2(o.dirx,o.dirz),2)])};
  const R=classement(); for(const p of V) ws.send(JSON.stringify({to:p.slot,...c,moi:[p._q??-1,p.lastPacket?Math.round(T-p.lastPacket):0,_a(Math.max(0,p.spinTime),2),_a(Math.max(0,p.boost),2),_a(Math.max(0,p.slowTime),2),_a(Math.max(0,p.shield),1),p.item||0,p.lap,R.indexOf(p)+1,R.length,_a(p.vy||0,1)]})); }

// ---- côté invité : la place dans la salle d'un autre
const Inv={S:[],dec:null,q:0,tq:[],H:[],env:0,recu:0,cfg:null,refus:0,obj:0};
function connecterInvite(){
  let veut=-1; try{ veut=parseInt(sessionStorage.getItem("pk_place_"+ROOM)??params.get("slot")??"1",10); }catch(e){ veut=1; } if(Inv.essai!==undefined) veut=Inv.essai; const w=ws=new WebSocket(`${WS_BASE}/ws/${ROOM}?role=phone&slot=${veut}&cle=${clePerso()}`);
  document.getElementById("room").textContent=ROOM;
  ws.onmessage=e=>{ if(w!==ws) return; const d=JSON.parse(e.data);
    if(d.t==="slot"){ if(d.slot===0&&veut!==0&&(Inv.essai??veut)<3){ Inv.essai=(Inv.essai??veut)+1; changerPlace(); return; }      // la place 1 est souvent tenue par le clavier de l'hôte : on ne la prend qu'en dernier
      MOI=d.slot; Inv.pris=false; Inv.q=0; Inv.tq=[]; Inv.H=[]; ws.send('{"t":"vue","v":1}'); seDecrire(); majFiche(); }
    else if(d.t==="full"){ Inv.pleine=true; majFiche(); }
    else if(d.t==="pris"){ if(!Inv.pris){ Inv.pris=true; placeSuivante(); } }
    else if(d.t==="cfg") recevoirCfg(d);
    else if(d.t==="ph"){ if(players[d.s]) setIdentity(d.s,players[d.s].name,d.p); }
    else if(d.t==="cd"){ if(raceState==="waiting"){ partir(); } }
    else if(d.t==="st") recevoirEtat(d);
    else if(d.t==="buzz"){ if(d.k==="damage"||d.k==="hit"||d.k==="fire"||d.k==="shield"||d.k==="drop") vibrer(d.k); if(d.k==="damage"||d.k==="hit") players[MOI].shake=1.2; }
    else if(d.t==="klaxon") playHorn();
    else if(d.t==="fin"){ raceState="done"; if(!victoryShown){ victoryShown=true; afficherPodium(d.o.map(s=>s<4?players[s]:npcs[s-4]).filter(Boolean)); } } };
  ws.onclose=()=>{ if(w!==ws) return; Inv.coupe=true; majFiche(); if(!Inv.pleine) setTimeout(connecterInvite,1200); };
  ws.onopen=()=>{ Inv.coupe=false; try{ clearTimeout(Inv.tm); }catch(e){} Inv.tm=setTimeout(()=>{ if(!Inv.cfg){ Inv.vide=true; majFiche(); } },4000); };
}
function placeSuivante(){ const l=[1,2,3,0].filter(i=>!(Inv.cfg&&Inv.cfg.pris[i])&&i!==MOI&&!(Inv.cfg&&Inv.cfg.j[i])); if(!l.length||++Inv.refus>6){ Inv.pleine=true; majFiche(); ws.close(); return; } Inv.essai=l[0]; changerPlace(); }
function changerPlace(){ const w=ws; ws=null; try{ w.close(); }catch(e){} setTimeout(connecterInvite,250); }      // nouvelle connexion sans attendre la fin de l'ancienne
function seDecrire(){ if(!ouvert()) return; const p=players[MOI]; ws.send(JSON.stringify({t:"id",name:Moi.nom,photo:Moi.photo})); ws.send(JSON.stringify({t:"veh",v:Moi.veh})); ws.send(JSON.stringify({t:"ready",v:!!Moi.pret})); setIdentity(MOI,Moi.nom,Moi.photo); if(p.vehicle!==Moi.veh){ p.vehicle=Moi.veh; applyVehicle(p); } }
function recevoirCfg(d){ Inv.cfg=d; Inv.vide=false; if(d.track!==TRACK_ID){ const u=new URL(location.href); u.searchParams.set("track",d.track); u.searchParams.set("join",ROOM); location.replace(u); return; }
  try{ sessionStorage.setItem("pk_place_"+ROOM,MOI); }catch(e){}
  if(d.pris[MOI]&&!Inv.pris){ Inv.pris=true; placeSuivante(); return; }
  if((d.etat==="waiting"||d.etat==="menu")&&raceState!=="waiting") remettreInvite();
  if(d.laps!==TOTAL_LAPS){ TOTAL_LAPS=d.laps; document.getElementById("lap"+MOI).textContent="Tour 1/"+TOTAL_LAPS; }
  if(!d.pris[MOI]&&(!d.j[MOI]||!d.j[MOI].d)&&performance.now()-(Inv.dit||0)>800){ Inv.dit=performance.now(); ws.send('{"t":"vue","v":1}'); seDecrire(); }      // l'hôte vient de recharger sa page : je me présente de nouveau
  d.j.forEach((j,i)=>{ const p=players[i]; if(i===MOI){ p.active=true; return; } p.active=!!j; if(!j) return; if(j.n!==p.name) setIdentity(i,j.n,null); if(j.v!==p.vehicle){ p.vehicle=j.v; applyVehicle(p); } });
  majFiche(); }
function remettreInvite(){ raceState="waiting"; victoryShown=false; Moi.pret=false; document.getElementById("victory").style.display="none"; Inv.S=[]; Inv.H=[]; Inv.dec=null; players.forEach(p=>{ p.finished=false; p._fin=0; p._ch=undefined; p._cd=undefined; p._cy=undefined; p._pk=null; p.item=null; updateItemHUD(p); }); npcs.forEach(p=>p.finished=false); document.getElementById("lap"+MOI).textContent="Tour 1/"+TOTAL_LAPS; for(const l of [groundTraps,gasClouds,projectiles]){ l.forEach(o=>scene.remove(o.mesh)); l.length=0; } disposer(); ouvrirFiche(); }
function partir(){ raceState="countdown"; lobbyEl.style.display="none"; document.getElementById("fiche").hidden=true; players.forEach(p=>{ if(p.active&&!INVITE) applyVehicle(p); }); initEngines(); runCountdown(); if(!INVITE){ annoncer(); diffuser({t:"cd"}); } }
const _ETAT={c:"countdown",r:"racing",d:"done"};
function recevoirEtat(d){ const T=performance.now()/1000, o=T-d.w; Inv.recu=T; Inv.dec=Inv.dec===null||Math.abs(o-Inv.dec)>1?o:Inv.dec+(o-Inv.dec)*(o<Inv.dec?.5:.04); const premier=!Inv.S.length; Inv.S.push(d); while(Inv.S.length>40) Inv.S.shift();
  const e=_ETAT[d.s]; if(raceState==="waiting"){ raceState=e; document.getElementById("fiche").hidden=true; initEngines(); } else if(e==="racing"&&raceState==="countdown"&&d.moi[0]>=0&&cdEl.textContent==="") raceState="racing";
  itemBoxes.forEach((b,i)=>{ const a=d.b[i]==="1"; if(a===b.active) return; b.active=a; b.respawn=a?0:99; for(const x of [b.mesh,b.cross,b.cross2]) x.visible=a; if(b.halo) b.halo.visible=a; });
  suivreObjets(groundTraps,d.g,"glue"); suivreObjets(gasClouds,d.n,"gas"); suivreObjets(projectiles,d.m,"missile");
  // mon véhicule : je le conduis tout de suite chez moi, puis je me recale doucement sur le calcul de l'hôte
  const p=players[MOI], [q,age,spin,boost,lent,boucl,objet,tour,rang,tot,vy]=d.moi, k=d.k[MOI];
  if((p.item||0)!==(objet||0)&&!(Inv.obj>T)){ p.item=objet||null; updateItemHUD(p); if(p.item) vibrer("pickup"); }
  if(p.lap!==tour||premier){ p.lap=tour; document.getElementById("lap"+MOI).textContent="Tour "+tour+"/"+TOTAL_LAPS; } document.getElementById("pos"+MOI).textContent=rang+(rang===1?"er":"e")+" / "+tot;
  if(!k) return; const fin=!!(k[6]&32); if(fin&&!p.finished){ p.finished=true; } if(fin) return;
  const tq=Inv.tq.find(x=>x[0]===q), h=tq&&passe_(tq[1]+age/1000); 
  if(!h){ if(premier||q<0) replacer(p,k,vy,spin,boost,lent,boucl); return; }
  const ex=k[0]-h.x, ez=k[1]-h.z, eh=_tour(k[3]-h.h), ev=k[4]-h.v, dist=Math.hypot(ex,ez); Inv.ecart=dist; if(dist>RESEAU.saut||Math.abs(k[2]-h.y)>5){ replacer(p,k,vy,spin,boost,lent,boucl); return; }
  const r=dist<.04?0:RESEAU.rattrapage; const dec=(f,v)=>{ p[f]=(p[f]||0)+v; for(const x of Inv.H) x[f]=(x[f]||0)+v; };
  p.pos.x+=ex*r; p.pos.y+=ez*r; p.heading+=eh*r*1.2; p.vel+=ev*r*1.2; for(const x of Inv.H){ x.x+=ex*r; x.z+=ez*r; x.h+=eh*r*1.2; x.v+=ev*r*1.2; }
  for(const [f,v] of [["spinTime",spin],["boost",boost],["slowTime",lent],["shield",boucl]]){ const e=v-Math.max(0,h[f]||0); if(Math.abs(e)>.22){ const av=p[f]||0; dec(f,e); if(f==="boost"&&av<=0&&p.boost>0) flashBoost(MOI); if(f==="spinTime"&&av<=0) p.shake=1.4; } } }
function replacer(p,k,vy,spin,boost,lent,boucl){ p.pos.set(k[0],k[1]); p.worldY=k[2]; p.heading=k[3]; p.vel=k[4]; p.airborne=!!(k[6]&16); p.vy=vy; p._gy=p._okx=undefined; p._vg=0; p.spinTime=spin; p.boost=boost; p.slowTime=lent; p.shield=boucl; p._ch=p.heading; Inv.H=[]; }
function passe_(t){ const H=Inv.H; if(!H.length||t<H[0].t) return null; let i=H.length-1; while(i>0&&H[i-1].t>=t) i--; const b=H[i],a=H[Math.max(0,i-1)]; if(a===b||t>=b.t) return b; const u=(t-a.t)/(b.t-a.t), r={}; for(const f in b) r[f]=f==="h"?a.h+_tour(b.h-a.h)*u:(a[f]||0)+((b[f]||0)-(a[f]||0))*u; return r; }
function suivreObjets(L,A,type){ const vus=new Set(A.map(a=>a[0])); for(let i=L.length-1;i>=0;i--) if(!vus.has(L[i].id)){ scene.remove(L[i].mesh); L.splice(i,1); }
  for(const [id,x,y,z,h=0] of A){ let o=L.find(o=>o.id===id); if(!o){ const D={glue:-4,gas:-5,missile:3}[type], H={glue:.7,gas:1.6,missile:1}[type]; useItem({slot:98,item:type,heading:h,worldY:y-H,pos:{x:x-Math.sin(h)*D,y:z-Math.cos(h)*D},boost:0}); o=L[L.length-1]; o.id=id; o.life=type==="missile"?3:o.life; }
    if(type==="missile"){ o.x+=(x-o.x)*.3; o.z+=(z-o.z)*.3; o.mesh.position.y=y; } } }
function interpoler(k,a,b,u,dt){ const m=(i)=>a[i]+(b[i]-a[i])*u, x=m(0), z=m(1); k.pos.set(x,z); k.worldY=m(2); k.heading=a[3]+_tour(b[3]-a[3])*u; k.vel=m(4); k.steer=m(5); const f=b[6]; k.brake=f&1; k.boost=f&2?.5:0; k.shield=f&4?1:0; k.airborne=!!(f&16); k.finished=!!(f&32); k.prog=m(8); k.nap=NAP=trackInfo(x,z,k.worldY).nap; k.lastT=((k.prog%1)+1)%1;
  k.mesh.position.set(x,k.worldY,z); if(f&8){ k.spinTime=1; k.mesh.rotation.y+=12*dt; } else { k.spinTime=0; k.mesh.rotation.y=k.heading+Math.PI; const r=-k.steer*.18*Math.min(1,Math.abs(k.vel)/15); k._roll=(k._roll||0)+(r-(k._roll||0))*Math.min(1,dt*8); k.mesh.rotation.z=k._roll; k.mesh.rotation.x=m(7); }
  const c=k.mesh.userData.chassis; if(c&&c.userData.wheels){ for(const w of c.userData.wheels) w.rotation.x+=k.vel*dt/.47; for(const w of c.userData.frontWheels) w.rotation.y+=(-k.steer*.62-w.rotation.y)*Math.min(1,dt*10); }
  if(f&2) spawnParticle(x-Math.sin(k.heading)*1.8,k.worldY+.6,z-Math.cos(k.heading)*1.8,Math.random()<.5?0x66ddff:0xffffff,4,.45); }
function ticInvite(dt){ const T=performance.now()/1000, p=players[MOI]; if(raceState==="waiting") return; const S=Inv.S; if(Inv.dec!==null){ const c=T-Inv.dec, e=c-worldTime; worldTime+=Math.abs(e)>1?e:e*Math.min(1,dt*4); }
  const moi=!p.finished&&raceState!=="done"; if(S.length){ const t=T-Inv.dec-RESEAU.retard; let i=S.length-1; while(i>0&&S[i-1].w>t) i--; const b=S[i], a=S[Math.max(0,i-1)], u=a===b?1:Math.max(0,Math.min(1.15,(t-a.w)/(b.w-a.w))); allKarts().forEach((k,j)=>{ const B=b.k[j]; if(k===p&&moi) return; k.active=!!B||k.isNPC; if(B) interpoler(k,a.k[j]||B,B,u,dt); }); }
  if(moi&&S.length&&T-Inv.recu<1.5){ updateKart(p,dt); Inv.H.push({t:T,x:p.pos.x,z:p.pos.y,y:p.worldY,h:p.heading,v:p.vel,spinTime:p.spinTime,boost:p.boost,slowTime:p.slowTime,shield:p.shield}); while(Inv.H.length&&Inv.H[0].t<T-2.5) Inv.H.shift(); }
  // commandes : 30 fois par seconde, et tout de suite quand une pédale change
  const s=_a(p.steer||0,3), g=p.gas?1:0, f=p.brake?1:0, u=p.useItem&&p.item; if(ouvert()&&(T-Inv.env>1/30||g!==Inv.g||f!==Inv.f||u)){ Inv.env=T; Inv.g=g; Inv.f=f; const o={t:"in",q:++Inv.q,s,g,b:f}; if(u){ o.u=1; p.item=null; updateItemHUD(p); Inv.obj=T+.5; } ws.send(JSON.stringify(o)); Inv.tq.push([Inv.q,T]); if(Inv.tq.length>90) Inv.tq.shift(); } p.useItem=false;
  const al=document.getElementById("alerte"); al.hidden=!(S.length&&T-Inv.recu>1.5&&!victoryShown); }

function drawJoins(){
  for(let i=0;i<4;i++){
    const el=document.getElementById("join"+i);
    if(window.__DEMO){ el.innerHTML=i?"":`<div class="code">JOUEUR 1</div><div><b class="tch">Entrée</b> prendre le départ</div><div><b class="tch">Z Q S D</b> ou <b class="tch">flèches</b> conduire</div><div><b class="tch">Espace</b> utiliser l’objet</div>`; continue; }
    const url=lienManette(i);
    el.innerHTML=`<div class="code">JOUEUR ${i+1}</div><img id="qr${i}" alt="QR code du joueur ${i+1}"><div style="font-size:13px">à scanner avec le téléphone${i?"":"<br>ou <b class='tch'>Entrée</b> pour jouer au clavier"}</div>`;
    try{const qr=qrcode(0,"M");qr.addData(url);qr.make();
      document.getElementById("qr"+i).src=qr.createDataURL(4,8);}catch(err){console.error(err);}
  }
}
function hideJoin(i){document.getElementById("join"+i).style.display="none";}
function showJoin(i){document.getElementById("join"+i).style.display="flex";}
async function copierLien(b){ const l=lienJeu(); try{ if(MOBILE&&navigator.share){ await navigator.share({title:"Pharma-Kart",text:"Rejoins ma course, salle "+ROOM,url:l}); return; } }catch(e){ if(e.name==="AbortError") return; } let ok=true; try{ await navigator.clipboard.writeText(l); }catch(e){ const t=document.createElement("textarea"); t.value=l; document.body.appendChild(t); t.select(); ok=document.execCommand("copy"); t.remove(); } const n=b.textContent; b.textContent=ok?"Lien copié":l; setTimeout(()=>b.textContent=n,2200); }
connect();

