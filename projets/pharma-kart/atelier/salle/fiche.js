// ================= MA FICHE : nom, photo, véhicule (jeu mobile et joueurs à distance) =================
const Moi={nom:"",photo:null,veh:0,auto:false,dir:"incliner",pret:false};
try{ Object.assign(Moi,JSON.parse(localStorage.getItem("pk_moi")||"{}")); Moi.pret=false; }catch(e){} if(!(Moi.veh>=0&&Moi.veh<6)) Moi.veh=0;
function garderMoi(){ try{ localStorage.setItem("pk_moi",JSON.stringify({nom:Moi.nom,photo:Moi.photo,veh:Moi.veh,auto:Moi.auto,dir:Moi.dir})); localStorage.setItem("pk_sens",Volant.sens); }catch(e){} }
const _$=id=>document.getElementById(id);
function ouvrirFiche(){ _$("fiche").hidden=false; majFiche(); }
function construireFiche(){ const F=_$("fiche"); if(!F) return;
  _$("fveh").innerHTML=VEH_NOMS.map((n,i)=>`<button type="button" class="fv" data-v="${i}"><img src="${VIGNETTES[i]}" alt=""><span>${n}</span></button>`).join("");
  _$("fveh").addEventListener("click",e=>{ const b=e.target.closest(".fv"); if(!b) return; Moi.veh=+b.dataset.v; garderMoi(); if(INVITE) seDecrire(); else { players[0].vehicle=Moi.veh; applyVehicle(players[0]); annoncer(); } majFiche(); });
  _$("fnom").value=Moi.nom; _$("fnom").addEventListener("input",e=>{ Moi.nom=e.target.value.trim().slice(0,12); }); _$("fnom").addEventListener("change",()=>{ garderMoi(); decrire(); });
  _$("fphoto").addEventListener("click",()=>_$("fcam").click()); _$("fcam").addEventListener("change",e=>{ const f=e.target.files[0]; if(f) photoCarree(f,u=>{ Moi.photo=u; garderMoi(); decrire(); majFiche(); }); });
  for(const [id,f] of [["fauto",()=>Moi.auto=!Moi.auto],["fdir",()=>Moi.dir=Moi.dir==="incliner"?"fleches":"incliner"],["fsens",()=>{ const l=Object.keys(VOLANT.angles); Volant.sens=l[(l.indexOf(Volant.sens)+1)%l.length]; }]]) _$(id).addEventListener("click",()=>{ f(); garderMoi(); majFiche(); });
  _$("finvite").addEventListener("click",e=>copierLien(e.currentTarget)); _$("fpartir").addEventListener("click",partirSansAttendre); _$("fpret").addEventListener("click",sePreparer); majFiche(); }
function decrire(){ if(INVITE) seDecrire(); else { setIdentity(0,Moi.nom,Moi.photo); annoncer(); } }
let _perm=null; try{ window.claude&&claude.use&&claude.use("permissions").then(p=>_perm=p).catch(()=>{}); }catch(e){}      // page claude.ai seulement : le capteur y demande un accord
async function sePreparer(){ Moi.pret=!Moi.pret; ensureAudio(); if(MOBILE&&Moi.pret&&_perm&&Moi.dir==="incliner") try{ await _perm.request(["motion"]); }catch(e){} if(MOBILE&&Moi.pret){ pleinEcran(); const C=Moi.dir==="incliner"?await ouvrirCapteurs(()=>QUART):true; if(!C){ Moi.dir="fleches"; Moi.sansCapteur=true; } }
  if(INVITE){ seDecrire(); if(ouvert()) ws.send(JSON.stringify({t:"ready",v:Moi.pret})); } else { const p=players[0]; p.local=true; p.active=true; p.ready=Moi.pret; p.vehicle=Moi.veh; applyVehicle(p); setIdentity(0,Moi.nom,Moi.photo); hideJoin(0); updateLobby(); } majFiche(); }
function photoCarree(f,suite){ const im=new Image(); im.onload=()=>{ const c=document.createElement("canvas"); c.width=c.height=128; const s=Math.min(im.width,im.height); c.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,128,128); let u=c.toDataURL("image/webp",.6); if(!u.startsWith("data:image/webp")) u=c.toDataURL("image/jpeg",.6); URL.revokeObjectURL(im.src); suite(u); }; im.src=URL.createObjectURL(f); }
function majFiche(){ const F=_$("fiche"); if(!F) return; const T=(id,t)=>{ const e=_$(id); if(e.textContent!==t) e.textContent=t; }, c=INVITE?Inv.cfg:null;
  F.querySelectorAll(".fv").forEach(b=>b.classList.toggle("sel",+b.dataset.v===Moi.veh)); const P=_$("fphoto"); P.style.backgroundImage=Moi.photo?`url(${Moi.photo})`:""; T("fphoto",Moi.photo?"":"Photo");
  T("fauto","Gaz : "+(Moi.auto?"automatique":"au pouce")); T("fdir","Direction : "+(Moi.dir==="incliner"?"incliner":"flèches")); T("fsens","Sensibilité : "+Volant.sens); _$("fsens").hidden=Moi.dir!=="incliner";
  T("fpret",Moi.pret?"Prêt, en attente":"Je suis prêt"); _$("fpret").classList.toggle("on",Moi.pret);
  const J=INVITE?(c?c.j.map((j,i)=>j&&(i===MOI?{n:Moi.nom,r:Moi.pret}:{n:j.n,r:j.r})):[]):players.map(p=>p.active&&{n:p.name,r:p.ready}); const n=INVITE?(c?c.n:0):WANTED_PLAYERS;
  T("fsalle",EN_LIGNE?"Salle "+ROOM:"Démonstration"); const L=J.map((j,i)=>j?`${j.n||"J"+(i+1)}${j.r?" ✓":" …"}`:null).filter(Boolean).join("   ");
  let e=""; if(INVITE){ e=Inv.pleine?"La salle est complète.":Inv.coupe?"Connexion au relais perdue, nouvel essai…":!c?(Inv.vide?"Personne n’héberge cette salle pour l’instant. Vérifie le code, ou demande à l’hôte de laisser son écran ouvert.":"Connexion à la salle…"):c.etat==="menu"?"L’hôte choisit le circuit…":L; if(MOBILE&&Moi.sansCapteur) e+="   Inclinaison indisponible : flèches."; }
  else e=(n>1?`${L||"Personne"}   (${J.filter(Boolean).length} sur ${n})`:TRACK.name)+(Moi.sansCapteur?"   Inclinaison indisponible : flèches.":""); T("fetat",e);
  _$("finvite").hidden=INVITE||!EN_LIGNE; _$("fpartir").hidden=INVITE||!(Moi.pret&&n>1&&(connectedCount()<n||readyCount()<n)); }
// ---- commandes posées sur l'image
const Tact={g:0,f:0};
function construireTactile(){ if(!MOBILE) return; tenir(_$("tgaz"),v=>Tact.g=v); tenir(_$("tfrein"),v=>Tact.f=v); tenir(_$("tg"),v=>Volant.fl=v?-1:_$("td").classList.contains("on")?1:0); tenir(_$("td"),v=>Volant.fl=v?1:_$("tg").classList.contains("on")?-1:0);
  _$("tobjet").addEventListener("pointerdown",e=>{ e.preventDefault(); players[MOI].useItem=true; }); _$("tklaxon").addEventListener("pointerdown",e=>{ e.preventDefault(); if(INVITE&&ouvert()) ws.send('{"t":"horn"}'); else { playHorn(); diffuser({t:"klaxon",s:0}); } });
  _$("tcentre").addEventListener("pointerdown",e=>{ e.preventDefault(); recentrerVolant(); vibrer("pickup"); }); Volant.flip=s=>tourner(s); for(const t of ["gesturestart","dblclick"]) document.addEventListener(t,e=>e.preventDefault(),{passive:false}); document.addEventListener("touchmove",e=>{ if(raceState!=="waiting") e.preventDefault(); },{passive:false}); }
let _tv="";
function ticTactile(dt){ if(!MOBILE) return; const p=players[MOI], fl=Moi.dir==="fleches"||!Volant.capteur, on=raceState==="countdown"||(raceState==="racing"&&!p.finished), k=[on,fl,Moi.auto,p.item].join(); if(k!==_tv){ _tv=k; _$("tactile").hidden=!on; _$("tactile").classList.toggle("fleches",fl); _$("tactile").classList.toggle("auto",Moi.auto); _$("tobjet").classList.toggle("has",!!p.item); _$("tobjet").textContent=p.item?ITEM_EMOJI[p.item]:"objet"; }
  if(!on||(!INVITE&&!p.local)) return; p.steer=lireVolant(dt,fl); p.brake=Tact.f; p.gas=Moi.auto?(Tact.f?0:1):Tact.g; _$("tjauge").style.transform=`translateX(${(p.steer*50).toFixed(1)}%)`; }
