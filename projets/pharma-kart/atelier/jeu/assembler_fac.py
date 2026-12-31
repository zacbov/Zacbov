# Assemble le prototype « Faculté » à partir du jeu témoin (remplacements vérifiés un par un)
import sys,re
src,out=sys.argv[1:3]; h=open(src,encoding='utf8').read(); L=lambda f: open(f,encoding='utf8').read()
def rem(a,b,n=1):
    global h
    c=h.count(a); assert c==n,(c,a[:100]); h=h.replace(a,b)
def bloc(a,b,neuf):
    global h
    assert h.count(a)==1,(h.count(a),a[:80]); i=h.index(a); j=h.index(b,i+1); h=h[:i]+neuf+h[j:]
bloc('// =====================================================================\n//  RENDU « NUIT APRÈS LA PLUIE »','// ================= SOL LOINTAIN',L('fac1.js')+'\n')
bloc('// ================= SOL LOINTAIN','// ================= CHECKPOINTS (anti-triche)',L('piste.js')+L('lieux.js')+L('drawboard.js')+'\n')
rem('  const inBranchZone=(t>SHORT_A-0.02 && t<SHORT_B+0.02);\n  checkpoints.push({idx,x:p.x,z:p.z,r2:inBranchZone?6400:900}); // 80 m vs 30 m','  checkpoints.push({idx,x:p.x,z:p.z});')
rem('if(cp && (p.pos.x-cp.x)**2+(p.pos.y-cp.z)**2 < (cp.r2||900)){','if(cp && (ti.idx-cp.idx+SAMPLES)%SAMPLES<Math.min(110,SAMPLES/NUM_CP)){   // passage constaté le long du tracé : fonctionne aussi dans les étages')
bloc('const BOOST_T=[','BOOST_T.filter(t=>',"const BOOST_T=OBJETS.boost.map(p=>idxPx(...p)/SAMPLES+1e-6);        // plaques de boost : voir « objets placés sur chaque circuit »\n")
rem('new THREE.PlaneGeometry(ROAD_W*1.4,7)','new THREE.PlaneGeometry(6.4,5.2)'); rem('pad.position.set(p.x,(p.y||0)+0.05,p.z);scene.add(pad);','poserSurPiste(pad,i,.05);scene.add(pad); DECOR0.push([pad,p.x,p.z,p.y+1]);'); rem('boostPads.push({x:p.x,z:p.z,r:6});','boostPads.push({x:p.x,z:p.z,y:p.y,r:3.2});')
rem('const boostPads=[]; // {x,z,dirx,dirz}','const boostPads=[], DECOR0=[]; // {x,z,dirx,dirz}')
bloc('// MARQUAGES AU SOL','// Cases bonus\n','')
bloc('const ITEM_T=[','ITEM_T.filter(t=>',"const ITEM_T=OBJETS.cases.map(p=>idxPx(...p)/SAMPLES+1e-6);\n")
rem('if((p.pos.x-bp.x)**2+(p.pos.y-bp.z)**2 < bp.r*bp.r){','if((p.pos.x-bp.x)**2+(p.pos.y-bp.z)**2 < bp.r*bp.r && Math.abs((p.worldY||0)-bp.y)<1.6){')
rem('for(const lane of [-3.5,3.5]){','for(const lane of [-2.3,2.3]){'); rem('new THREE.BoxGeometry(2.2,2.2,2.2)','new THREE.BoxGeometry(1.7,1.7,1.7)'); rem('box.position.set(p.x+nx*lane,(p.y||0)+1.6,p.z+nz*lane)','box.position.set(p.x+nx*lane,(p.y||0)+1.35,p.z+nz*lane)')
rem('const cross=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.3,0.3),','const cross=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.26,0.26),')
bloc('// ================= DÉCOR PHARMA','// ================= VÉHICULES =================',L('fac2.js')+L('updobs.js')+L('boites.js')+L('vehic.js')+'\n')
rem('scene.scene','',0)
bloc('// =====================================================================\n//  RENDU NUIT — éclats','// ================= OBJETS / POUVOIRS',L('fac3.js')+'\n')
# anciennes silhouettes : remplacées par les modèles de l'atelier
bloc('// Construit le châssis selon le type de véhicule (silhouettes distinctes)\n// ---- Helpers','function buildChassis(','')
bloc('function _chassisOrigine(type,accent){','function makeKart(color){','')
# grille de départ : quatre de front dans le hall d'honneur
rem('  const lat=(i%2?-1:1)*4.5;const back=-(4+Math.floor(i/2)*7); // grille 2 par rangée, karts 0..3','  const lat=(i-1.5)*GRILLE;const back=-3.2; // première rangée : les joueurs, quatre de front')
rem('  const lat=(gi%2?-1:1)*4.5;const back=-(4+Math.floor(gi/2)*7); // rangées 2-3, derrière les humains','  const lat=(i-1.5)*GRILLE;const back=-8.6; // deuxième rangée : les adversaires')
rem('const snx=-st.z,snz=st.x,startAng=Math.atan2(st.x,st.z);','const snx=-st.z,snz=st.x,startAng=Math.atan2(st.x,st.z), GRILLE=Math.min(3.5,(2*ROAD_W-3.2)/3);')
rem('vel:0,heading:startAng,pos:new THREE.Vector2(x,z),','vel:0,heading:startAng,pos:new THREE.Vector2(x,z),worldY:sp.y+.02,'); rem('vel:0, heading:startAng, worldY:0,','vel:0, heading:startAng, worldY:sp.y+.02,'); rem('trackInfo(x,z,0).t','trackInfo(x,z,sp.y).t',2)
rem('if(b.active&&(p.pos.x-b.x)**2+(p.pos.y-b.z)**2<4){','if(b.active&&(p.pos.x-b.x)**2+(p.pos.y-b.z)**2<4&&Math.abs((p.worldY||0)+1.35-(b.baseY??b.mesh.position.y))<2.4){'); rem('if((p.pos.x-c.x)**2+(p.pos.y-c.z)**2<16){ slowDown(p); }','if((p.pos.x-c.x)**2+(p.pos.y-c.z)**2<16&&Math.abs((p.worldY||0)+1.6-c.mesh.position.y)<3){ slowDown(p); }')
rem('ready:false,name:"",vehicle:i===0?0:2,','ready:false,name:"",vehicle:[0,2,1,3][i],'); rem('const NPC_VEH=[0,1,2,0];','const NPC_VEH=[5,1,3,2];          // 0 ambulance, 1 scooter, 2 chariot, 3 camion, 4 fauteuil, 5 civière')
rem('  p.maxv=v.maxv;p.acc=v.acc;p.turnRate=v.turn;','  p.maxv=v.maxv*VIT;p.acc=v.acc;p.turnRate=v.turn*1.12;'); rem('  k.maxv=v.maxv*0.97*skill; k.acc=v.acc*0.95*skill; k.turnRate=v.turn;','  k.maxv=v.maxv*0.97*skill*VIT; k.acc=v.acc*0.95*skill; k.turnRate=v.turn*1.12;')
rem('const VEHICLES=[','const VIT=.84*REGLAGES.vitesse;      // couloirs plus étroits que l\'ancien circuit : vitesses un peu réduites\nconst VEHICLES=[')
# conduite
bloc('function updateNPC(n,dt){','function targetAhead(n){',L('npc.js'))
bloc('  // COLLISION MUR : glissement doux','  // plaques de boost',L('phys.js')+'\n')
bloc('  // hauteur : suit la piste (lissée)','  // mesh + caméra',L('saut.js')+'\n')
rem('const targetPitch = p.airborne ? Math.max(-0.35,Math.min(0.35,-(p.vy||0)*0.035)) : 0;','const targetPitch = p.airborne ? Math.max(-0.30,Math.min(0.30,-(p.vy||0)*0.030)) : -Math.atan((p._vg||0)/Math.max(7,Math.abs(p.vel)))*Math.sign(p.vel||1);')
rem('(targetPitch-(p._pitch||0))*Math.min(1,dt*6)','(targetPitch-(p._pitch||0))*Math.min(1,dt*(p.airborne?3:12))')
rem('  const nearStart=((p.pos.x-spp.x)**2+(p.pos.y-spp.z)**2) < 2500; // 50m de la ligne','  const nearStart=((p.pos.x-spp.x)**2+(p.pos.y-spp.z)**2) < 1600; // près de la ligne')
rem('const s=samplePts[p.aiIdx||START_IDX]||samplePts[START_IDX];','const s=samplePts[ti.idx||START_IDX]||samplePts[START_IDX]; p._gy=undefined; p.worldY=s.y; p.airborne=false;')
rem('nx=dx/dist,nz=dz/dist,push=(min-dist)/2;','nx=dx/dist,nz=dz/dist,push=(min-dist)/2; if(Math.abs((A.worldY||0)-(B.worldY||0))>2) continue;') if h.count('nx=dx/dist,nz=dz/dist,push=(min-dist)/2;')==1 else None
rem('dist=Math.hypot(dx,dz),min=3.2;','dist=Math.hypot(dx,dz),min=2.9;')
rem('vmax=maxv*1.7; p.boost-=dt;','vmax=maxv*1.42; p.boost-=dt;'); rem('if(p.boost<0.6){ p.boost=1.5;','if(p.boost<0.5){ p.boost=1.0;')
# un véhicule pris dans une gélule y restait tant qu'elle existait : la gélule s'use au premier choc, et on est protégé un instant après un tête-à-queue
rem('function spinOut(p){ if(p.shield>0)return; p.spinTime=1.1;','function spinOut(p){ if(p.shield>0||worldTime<(p._immun||0))return; p._immun=worldTime+2.8; p.spinTime=1.1;')
rem('if((p.pos.x-g.x)**2+(p.pos.y-g.z)**2<3){ spinOut(p); }','if((p.pos.x-g.x)**2+(p.pos.y-g.z)**2<3&&Math.abs((p.worldY||0)+.7-g.mesh.position.y)<2){ spinOut(p); g.life=0; }')
rem('if(p.spinTime<=0){ p.spinTime=0.7; p.vel*=0.5; buzz(p.slot,"hit"); }','if(p.spinTime<=0&&worldTime>(p._immun||0)){ p._immun=worldTime+2.2; p.spinTime=0.7; p.vel*=0.5; buzz(p.slot,"hit"); }')
# les véhicules arrivés se garent au lieu de boucher la ligne
rem('  if(!p.active||p.finished)return;\n  const canDrive=raceState==="racing";','  if(!p.active)return; if(p.finished){ garer(p,dt); return; }\n  const canDrive=raceState==="racing";')
rem('p.finished=true; p.finishTime=performance.now(); p.vel=0;','p.finished=true; p.finishTime=performance.now(); p._vf=p.vel;')
rem('  const K=allKarts().filter(k=>k.active);\n  for(let a=0;','  const K=allKarts().filter(k=>k.active&&!k.finished);\n  for(let a=0;')
# missiles arrêtés par les murs
rem('if((p.pos.x-pr.x)**2+(p.pos.y-pr.z)**2<9){spinOut(p);hit=true;break;}','if((p.pos.x-pr.x)**2+(p.pos.y-pr.z)**2<9&&Math.abs((p.worldY||0)+1-pr.mesh.position.y)<2.6){spinOut(p);hit=true;break;}')
rem('    if(hit||pr.life<=0){scene.remove(pr.mesh);','    NAP=trackInfo(pr.x,pr.z,pr.mesh.position.y-1).nap; if(!hit&&distBord(pr.x,pr.z)<.1){ hit=true; for(let q=0;q<10;q++) spawnParticle(pr.x,pr.mesh.position.y,pr.z,0xffb04a,7,.4); }\n    { const y=solY(pr.x,pr.z)+1-pr.mesh.position.y; pr.mesh.position.y+=y>0?y*Math.min(1,dt*14):Math.max(y,-24*dt); }\n    if(hit||pr.life<=0){scene.remove(pr.mesh);')
rem('const dirx=Math.sin(p.heading),dirz=Math.cos(p.heading);\n  if(it==="boost")','const dirx=Math.sin(p.heading),dirz=Math.cos(p.heading);\n  if(it==="boost")')
# plaques et cases : dessinées seulement si leur zone est visible
rem('installerSondes(); _attente.remove();','''for(const [o,x,z,y] of DECOR0) DECOR.push({o,z:ZN.indexOf(zoneDe(x,z,y))});
installerSondes(); _attente.remove();''')
# menu : circuits et nombre de tours
rem('const pts=tk.ctrl;','const pts=tk.ctrl.map(p=>[p[0]*.92+p[1]*.34,p[1]*.50-p[2]*1.25]);      // vue en perspective : les étages se voient')
rem('const pad=30;','const pad=12;')
rem('''    <div class="mstep">
      <div class="mlabel">2 · Circuit</div>
      <div class="mrow trk" id="tsel"></div>
    </div>''','''    <div class="mstep">
      <div class="mlabel">2 · Circuit</div>
      <div class="mrow trk" id="tsel"></div>
    </div>
    <div class="mstep">
      <div class="mlabel">3 · Nombre de tours</div>
      <div class="mrow" id="tcount"></div>
    </div>''')
rem('const TOTAL_LAPS=3;','let TOTAL_LAPS=REGLAGES.tours; { const t=parseInt(_Q.get("tours"),10); if(t>=1&&t<=20) TOTAL_LAPS=t; }')
rem('''        const u=new URL(location.href);
        u.searchParams.set("track",id);
        u.searchParams.set("players",WANTED_PLAYERS);
        location.href=u.toString();''','''        card.querySelector(".tdesc").textContent="Les portes s’ouvrent…"; _memo.ecrire(id); try{sessionStorage.setItem("pk_joueurs",WANTED_PLAYERS);}catch(e){}
        const u=new URL(location.href); if(u.searchParams.has("track")){ u.searchParams.set("track",id); location.href=u.toString(); } else location.reload();''')
rem('get("players")||(window.__RES?"1":"3")','get("players")||(()=>{try{const j=sessionStorage.getItem("pk_joueurs");sessionStorage.removeItem("pk_joueurs");return j;}catch(e){return null;}})()||(window.__RES?"1":"3")')
rem('  body[data-joueurs="1"] #lobby','''  /* le mini-plan ne cache plus la vitesse, le tour ni le rang quand on joue à plusieurs */
  body[data-joueurs="2"] #cell0 .spd{right:194px;} body[data-joueurs="2"] #cell1 .lap{right:194px;}
  body[data-joueurs="3"] #cell0 .spd,body[data-joueurs="4"] #cell0 .spd,body[data-joueurs="3"] #cell2 .lap,body[data-joueurs="4"] #cell2 .lap{right:112px;} body[data-joueurs="3"] #cell1 .pos,body[data-joueurs="4"] #cell1 .pos,body[data-joueurs="3"] #cell3 .idbox,body[data-joueurs="4"] #cell3 .idbox{left:112px;}
  body[data-joueurs="1"] #lobby''')
rem('  .mstep{margin:18px 0;}','''  #menu{overflow:auto;} #menu .mbox{margin:auto;}
  .mstep{margin:18px 0;}
  @media(max-height:820px){ .mbox{padding:18px 34px;} .mbox h1{font-size:34px;margin-bottom:0;} .mstep{margin:12px 0;} .mbtn{height:44px;} .trk .tcard{padding:9px;} }
  #tsel .tcard{width:204px;text-align:center;} #tsel .tname{font-size:15px;line-height:1.2;min-height:40px;display:flex;align-items:center;justify-content:center;} #tsel .tdesc{min-height:30px;}
  @media(max-height:640px){ .mbox{padding:10px 30px;} .mbox h1{font-size:26px;} .mstep{margin:7px 0;} .mlabel{margin-bottom:5px;} .mbtn{height:38px;font-size:18px;} .trk .tcard{padding:7px;} .trk .tdesc{display:none;} .trk canvas{height:52px;margin-top:2px;} .trk .tname{min-height:32px;font-size:14px;} }''')
rem('  // nombre de joueurs (repris de l\'URL si présent)','''  // nombre de tours
  { const T=document.getElementById("tcount"), maj=()=>{ [...T.children].forEach(b=>b.classList.toggle("sel",+b.dataset.n===TOTAL_LAPS)); for(let i=0;i<4;i++) document.getElementById("lap"+i).textContent="Tour 1/"+TOTAL_LAPS; };
    REGLAGES.toursProposes.forEach(n=>{ const b=document.createElement("button"); b.className="mbtn"; b.dataset.n=n; b.textContent=n; b.addEventListener("click",()=>{TOTAL_LAPS=n;maj();}); T.appendChild(b); }); maj(); }
  // nombre de joueurs (repris de l'URL si présent)''')
rem('  body:not([data-joueurs]) #hud','  body:not([data-joueurs]) #hud')
rem('<title>','<title>',h.count('<title>'))
open(out,'w',encoding='utf8').write(h); print('assemblé',len(h))
