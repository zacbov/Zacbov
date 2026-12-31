# Étape 4 : salle partagée, joueurs à distance, version téléphone. S'applique au jeu assemblé (remplacements vérifiés un par un)
import sys
f=sys.argv[1]; h=open(f,encoding='utf8').read(); D='/tmp/claude-0/s/754770548526/scratchpad/srcs/'; L=lambda n: open(D+n,encoding='utf8').read()
def rem(a,b,n=1):
    global h
    c=h.count(a); assert c==n,(c,a[:120]); h=h.replace(a,b)
def bloc(a,b,neuf):
    global h
    assert h.count(a)==1,(h.count(a),a); i=h.index(a); j=h.index(b,i+1); h=h[:i]+neuf+h[j:]
# --- page
rem('<meta name="viewport" content="width=device-width,initial-scale=1">','<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">')
i=h.index('</style>'); h=h[:i]+L('style.css')+h[i:]
rem('<div id="countdown"></div>',L('corps.html')+'<div id="countdown"></div>')
i=h.index('<button id="mgo"') if '<button id="mgo"' in h else h.index('id="mgo"'); j=h.index('</button>',i)+9
h=h[:j]+'\n    <form id="rejoindre"><label for="rcode">ou rejoindre la salle d’un ami</label><input id="rcode" maxlength="8" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button>Rejoindre</button></form>'+h[j:]
rem('(location.origin + "/controller.html")','new URL("controller.html",location.href.split(/[?#]/)[0]).href')
rem('let ROOM = params.get("room") || "";','let ROOM = params.get("room") || "";\n'+L('debut.js'))
# --- réglages du téléphone
rem('  // Images par seconde visées par la qualité automatique\n  imagesParSeconde: 60\n};','''  // Images par seconde visées par la qualité automatique
  imagesParSeconde: 60,
  // ---- version téléphone (choisie automatiquement, ou par l'adresse : ?mobile=1)
  mobile:{
    // Images réduites du dossier « leger » : true = conseillé (deux à quatre fois moins de mémoire), false = comme sur ordinateur
    texturesLegeres:true,
    // Images par seconde visées : l'image s'allège si le téléphone n'y arrive pas. 30 = image plus fine, 50 = conseillé, 60 = plus fluide
    imagesParSeconde:50,
    // Densité d'herbe. 0 = aucune, 0.4 = conseillé, 1 = comme sur ordinateur
    herbe:.4,
    // Projections d'eau. 0 = aucune, 0.4 = conseillé, 1 = comme sur ordinateur
    eau:.4,
    // Décor simplifié : true = conseillé (3 fois moins de détails à dessiner), false = décor complet
    decorSimplifie:true
  }
};
if(MOBILE){ REGLAGES.imagesParSeconde=REGLAGES.mobile.imagesParSeconde; REGLAGES.eau=REGLAGES.mobile.eau; REGLAGES.flouVitesse=0; }''')
rem('let niveau={basse:0,moyenne:2,haute:3}[REGLAGES.qualite]??3;','''// Téléphone : mêmes réglages, plus légers. ref:0 = sol sans miroir. def se rapporte à une image d'au plus 2 pixels par point
if(MOBILE) NIVEAUX.splice(0,5,
  {nom:"téléphone 1", def:.46, ref:0,   aa:0, halo:3},
  {nom:"téléphone 2", def:.58, ref:0,   aa:0, halo:3},
  {nom:"téléphone 3", def:.70, ref:0,   aa:2, halo:4},
  {nom:"téléphone 4", def:.80, ref:.25, aa:2, halo:4},
  {nom:"téléphone 5", def:1.0, ref:.33, aa:2, halo:4});
let niveau={basse:0,moyenne:2,haute:3}[REGLAGES.qualite]??(MOBILE?1:3);''')
rem('const res=n=>(window.__RES&&window.__RES[n])||(','const LEGER=new Set(MOBILE&&REGLAGES.mobile.texturesLegeres?["amb_c","amb_n","amb_p","atlas_c","atlas_e","ciel","sol_lum","veh_c","veh_e","veh_n","veh_p"].map(n=>n+".webp"):[]);      // images réduites, dossier « leger »\nconst res=n=>LEGER.has(n)&&window.__RES&&window.__RES["leger/"+n]?window.__RES["leger/"+n]:LEGER.has(n)&&!window.__RES?"leger/"+n:(window.__RES&&window.__RES[n])||(')
rem('t.anisotropy=an; return t;','t.anisotropy=MOBILE?Math.min(an,4):an; return t;')
rem('lireBin("faculte.bin")','lireBin(MOBILE&&REGLAGES.mobile.decorSimplifie&&(!window.__RES||window.__RES["faculte_mobile.bin"])?"faculte_mobile.bin":"faculte.bin")')
rem('c.width=2048;c.height=2048; const x=c.getContext("2d");','c.width=c.height=MOBILE?1024:2048; const x=c.getContext("2d"); x.scale(c.width/2048,c.width/2048);')
rem('g.instanceCount=n; let cx=0','g.instanceCount=MOBILE?Math.round(n*REGLAGES.mobile.herbe):n; let cx=0')
rem('new THREE.WebGLCubeRenderTarget(256,','new THREE.WebGLCubeRenderTarget(MOBILE?128:256,')
# --- image
rem('const PL=yPlan+.02, ok=cp.y>PL+.05;','const PL=yPlan+.02, ok=NIVEAUX[niveau].ref>0&&cp.y>PL+.05;')
bloc('function disposer(n){','function render(){','''// vues dessinées sur cet écran : l'invité ne voit que lui ; l'hôte ne dessine pas les joueurs qui ont leur propre écran
function vuesLocales(){ return INVITE?[MOI]:players.filter(p=>p.active&&!p.distant).map(p=>p.slot); }
let _dispo="";
function disposer(){ if(!MENU_DONE) return; const course=raceState!=="waiting", V=course?vuesLocales():[0,1,2,3].slice(0,WANTED_PLAYERS), k=course+V.join(); if(k===_dispo) return; _dispo=k; document.body.dataset.joueurs=Math.max(1,V.length); document.body.classList.toggle("course",course); for(let i=0;i<4;i++){ document.getElementById("cell"+i).style.display=V.includes(i)&&!(MOBILE&&!course)&&!(INVITE&&!course)?"block":"none"; if(course) hideJoin(i); } }
let _cw=0,_ch2=0;
''')
rem('const W=innerWidth,H=innerHeight; if(W!==_cw||H!==_ch2){_cw=W;_ch2=H;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));','const [W,H]=dims(); if(W!==_cw||H!==_ch2){_cw=W;_ch2=H;renderer.setPixelRatio(Math.min(devicePixelRatio||1,MOBILE?2:1.5));')
rem('const n=WANTED_PLAYERS,D=DISPO[n];','disposer(); const V=vuesLocales(),n=V.length,D=DISPO[n||1];')
rem('let p=players[i],cam=p.cam,flou=p._flou||0; if(i>=n){','let p=players[V[i]??0],cam=p.cam,flou=p._flou||0; if(i>=n){')
# --- objets et pouvoirs : c'est l'hôte qui décide
rem('  if(p.useItem){ p.useItem=false; useItem(p); }','  if(p.useItem&&!INVITE){ p.useItem=false; useItem(p); }')
rem('  for(const b of itemBoxes){\n    if(b.active&&(p.pos.x','  if(!INVITE) for(const b of itemBoxes){\n    if(b.active&&(p.pos.x')
rem('  for(const g of groundTraps){\n    if(g.owner','  if(!INVITE) for(const g of groundTraps){\n    if(g.owner')
rem('  for(const c of gasClouds){\n    if((p.pos.x','  if(!INVITE) for(const c of gasClouds){\n    if((p.pos.x')
rem('    for(const p of allKarts()){\n      if(!p.active||p.finished)continue;','    if(!INVITE) for(const p of allKarts()){\n      if(!p.active||p.finished)continue;')
rem('for(const p of allKarts()){if(!p.active||p.slot===pr.owner)continue;','if(!INVITE) for(const p of allKarts()){if(!p.active||p.slot===pr.owner)continue;')
rem('  if(dtp<-0.5 && nearStart){','  if(!INVITE && dtp<-0.5 && nearStart){')
rem('  p.lastT=t; p.prog=p.lap + t;','  p.lastT=t; p.prog=p.lap + t;')
# --- réseau, fiche, salle
bloc('// ================= RÉSEAU =================','// ================= AUDIO (klaxon)',L('vignettes.js')+L('manette.js')+L('reseau.js'))
rem('  if(!engines.length||!isHuman(p)) return;','  if(!engines.length||!isHuman(p)||p.distant) return;')
rem('// ================= MENU D\'ACCUEIL =================',L('fiche.js')+'\n// ================= MENU D\'ACCUEIL =================')
rem('return j;}catch(e){return null;}})()||(window.__RES?"1":"3"),10);','return j;}catch(e){return null;}})()||(window.__RES||MOBILE?"1":"3"),10);')
rem('''    // n'affiche que les QR des slots réellement utilisés
    for(let i=0;i<4;i++){
      const cell=document.getElementById("cell"+i);
      if(i>=WANTED_PLAYERS){ cell.style.visibility="hidden"; hideJoin(i); }
    }
    updateLobby();
  });
})();''','''    if(MOBILE){ players[0].local=true; ouvrirFiche(); }
    updateLobby();
  });
  document.getElementById("rejoindre").addEventListener("submit",e=>{ e.preventDefault(); const c=document.getElementById("rcode").value.trim().toUpperCase(); if(c) location.href=`${BASE}?join=${encodeURIComponent(c)}${RELAIS_PERSO}${params.get("mobile")?"&mobile="+params.get("mobile"):""}`; });
  if(!EN_LIGNE) document.getElementById("rejoindre").hidden=true;
})();
function choisirJoueurs(n){ WANTED_PLAYERS=n; document.querySelectorAll("#pcount .mbtn").forEach(b=>b.classList.toggle("sel",+b.dataset.n===n)); disposer(); }
function partirSansAttendre(){ if(raceState!=="waiting"||!readyCount()) return; WANTED_PLAYERS=readyCount(); maybeStart(); }''')
rem('  if(!MENU_DONE) return;                 // le menu doit d\'abord être validé','  if(!MENU_DONE||INVITE) return;         // le menu doit d\'abord être validé ; chez un invité, c\'est l\'hôte qui donne le départ')
rem('    players.forEach(p=>{if(p.active)applyVehicle(p);});\n    raceState="countdown";lobbyEl.style.display="none";initEngines();runCountdown();','    partir();')
bloc('function updateLobby(){','function runCountdown(){','''let _lob="";
function updateLobby(){
  if(INVITE) return; annoncer(); if(!MENU_DONE||raceState!=="waiting"){ lobbyEl.style.display="none"; _lob=""; return; }
  disposer(); if(MOBILE){ majFiche(); return; }
  const n=connectedCount(), r=readyCount(), N=WANTED_PLAYERS;
  const h=(n<N?`<div>${n} joueur${n>1?"s":""} connecté${n>1?"s":""} sur ${N}`:`<div>${r} prêt${r>1?"s":""} sur ${N}`)+`<small>${TRACK.name}. ${window.__DEMO?"Appuyez sur Entrée":n<N?"Scannez un QR code pour rejoindre":"Véhicule, nom et photo sur le téléphone, puis « Je suis prêt »"}</small></div>`
    +(EN_LIGNE?`<div class="inv">Un joueur ailleurs ? Salle <b>${ROOM||"…"}</b><br><button id="copier">Copier le lien d’invitation</button>${r&&(n<N||r<N)?'<button id="partir" class="sec">Partir sans attendre</button>':""}</div>`:"");
  lobbyEl.style.display="flex"; if(h===_lob) return; _lob=h; lobbyEl.innerHTML=h;      // récrit seulement si le texte change, sinon les boutons ne répondraient pas
  const c=document.getElementById("copier"), p=document.getElementById("partir"); if(c) c.onclick=()=>copierLien(c); if(p) p.onclick=partirSansAttendre;
}
''')
# --- classement, fin de course
bloc('function updatePositions(){','let victoryShown=false;','''function classement(){ return allKarts().filter(p=>p.active)
    .sort((x,y)=>(y.finished?1e12-y.finishTime:y.prog)-(x.finished?1e12-x.finishTime:x.prog)); }
function updatePositions(){
  const rank=classement(), total=rank.length;
  rank.forEach((p,r)=>{ if(isHuman(p))
    document.getElementById("pos"+p.slot).textContent=(r+1)+(r===0?"er":"e")+" / "+total; });
}
''')
rem('  const full=order.concat(rest);\n','''  const full=order.concat(rest);
  annoncer(); diffuser({t:"fin",o:full.map(p=>p.slot<4?p.slot:p.slot-96)}); afficherPodium(full);
}
function afficherPodium(full){
''')
rem('"</ol><button onclick=\\"location.reload()\\">Rejouer</button>";','"</ol>"+(INVITE?"<p style=\\"margin-top:14px;font:400 17px Georgia,serif\\">L’hôte peut relancer une course.</p>":"<button onclick=\\"location.reload()\\">Rejouer</button>");')
rem('  p.name=name||("J"+(slot+1));','  p.name=String(name||"").replace(/[<>&"]/g,"").slice(0,12)||("J"+(slot+1)); if(photo&&!/^data:image\\/(webp|jpeg|png);base64,[A-Za-z0-9+\\/=]+$/.test(photo)) photo=null;')
# --- boucle : la course continue même si l'onglet de l'hôte est caché (les joueurs à distance en dépendent)
rem('function loop(now){\n','function tic(now){\n')
rem('  npcs.forEach(n=>updateNPC(n,dt));\n  players.forEach(p=>updateKart(p,dt));\n  npcs.forEach(n=>updateKart(n,dt));\n  resolveCollisions();','''  ticTactile(dt);
  if(INVITE) ticInvite(dt);
  else {
    npcs.forEach(n=>updateNPC(n,dt));
    players.forEach(p=>updateKart(p,dt));
    npcs.forEach(n=>updateKart(n,dt));
    resolveCollisions(); envoyerEtat(dt);
  }''')
rem('players.forEach(p=>{ if(p.active) cameraJoueur(p,dt); });','players.forEach(p=>{ if(p.active&&(INVITE?p.slot===MOI:!p.distant)) cameraJoueur(p,dt); });')
rem('if(posTimer>0.25){updatePositions();checkRaceEnd();posTimer=0;}','if(posTimer>0.25){if(!INVITE){updatePositions();checkRaceEnd();annoncer();}posTimer=0;}')
rem('  render();\n  requestAnimationFrame(loop);\n}','''}
function loop(now){
  tic(now);
  render();
  requestAnimationFrame(loop);
}
if(!INVITE&&EN_LIGNE) try{ const w=new Worker(URL.createObjectURL(new Blob(["setInterval(()=>postMessage(0),25)"],{type:"text/javascript"}))); w.onmessage=()=>{ if(document.hidden&&raceState!=="waiting"&&players.some(p=>p.distant)) tic(performance.now()); }; }catch(e){}
construireFiche(); construireTactile(); disposer();
if(INVITE){ MENU_DONE=true; document.getElementById("menu").style.display="none"; ouvrirFiche(); }''')
# --- clavier
rem('  if(e.key==="Enter"&&MENU_DONE&&raceState==="waiting"){players[0].active=true;','  if(e.target.tagName==="INPUT") return; if(e.key==="Enter"&&INVITE&&raceState==="waiting"&&e.target.tagName!=="BUTTON"){ sePreparer(); return; }\n  if(e.key==="Enter"&&!INVITE&&!MOBILE&&MENU_DONE&&raceState==="waiting"){players[0].local=true;players[0].active=true;')
rem('addEventListener("keydown",e=>{ if(FLECHES[e.key]||e.key===" ") e.preventDefault();','addEventListener("keydown",e=>{ if(e.target.tagName==="INPUT") return; if(FLECHES[e.key]||e.key===" ") e.preventDefault();')
rem('if(e.key===" "){players[0].useItem=true;}','if(e.key===" "){players[MOI].useItem=true;}')
rem('setInterval(()=>{const p=players[0];','let _clav=false;\nsetInterval(()=>{const p=players[MOI];')
rem('''  if(keys["z"]||keys["s"]||keys["q"]||keys["d"]){p.active=true;hideJoin(0);''','''  const k=keys["z"]||keys["s"]||keys["q"]||keys["d"];
  if(k||_clav){ _clav=!!k; if(!INVITE&&k&&!p.local&&!p.lastPacket){ p.local=true; p.active=true; hideJoin(0); }      // touches relâchées : le véhicule lâche aussi le gaz et le volant''')
open(f,'w',encoding='utf8').write(h); print('étape 4 :',len(h))
