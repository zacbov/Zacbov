/* CATACOMBES — interface DOM. */
const $=id=>document.getElementById(id), vu={};
function txt(id,v){ v=String(v); if(vu[id]!==v){ vu[id]=v; $(id).textContent=v; } }
import {emit} from '../engine/bus.js';
import {RNG,rf,pick,shuffle,clamp,roman,cap,MW,MAXDEPTH,strataOf,WEAPONS,RAR,rarRoll,SPELLS,PASS,POOL,rollRing,rollAmulet,decorate,rebuildLoadout,BOSS,STATUS,G,buildLevel,dropItem,computeFOV,solidAt,tileAt,addStatus,playerDmg,playerDef,hurtMob,offerBoon,ring,popNum,MH,STAIR} from './logic.js';
export function say(txt,kind,tone,col){
  G.log.unshift({txt,kind:kind||'amb',tone:tone||'',col});
  if(G.log.length>30) G.log.pop();
  drawLog();
}
export function drawLog(){
  const el=$('log');
  el.innerHTML=G.log.slice(0,4).map((l,i)=>{
    const style=l.col?' style="color:'+l.col+'"':'';
    return '<p class="L'+i+' '+l.kind+'"><span class="'+(l.tone?'n-'+l.tone:'')+'"'+style+'>'+l.txt+'</span></p>';
  }).join('');
}
export function showRoom(name){
  const el=$('roomname');
  el.textContent=name; el.style.opacity=1;
  clearTimeout(el._t); el._t=setTimeout(()=>el.style.opacity=0,2100);
}

/* ==========================================================================
   BANDEAU
   ========================================================================== */
export let hpGhost=1;
export function hud(){
  const P=G.p;
  txt('strata',G.st.name+' · '+roman(G.depth));
  txt('statline','ATQ '+Math.round(playerDmg())+' · DÉF '+Math.round(playerDef()));
  txt('goldline',G.gold+' or');
  txt('hptxt',Math.max(0,Math.round(P.hp))+'/'+Math.round(P.mhp));
  const r=clamp(P.hp/P.mhp,0,1);
  $('hpf').style.transform='scaleX('+r+')';
  hpGhost=Math.max(r,hpGhost-0.006);
  $('hpg').style.transform='scaleX('+hpGhost+')';
  $('tqf').style.transform='scaleX('+(P.torch/P.torchMax)+')';
  txt('rankl','rang '+P.level);
  $('xpf').style.transform='scaleX('+clamp(P.xp/P.next,0,1)+')';
  txt('xptxt',Math.round(P.xp)+'/'+P.next);
  const s=Math.floor(G.time);
  txt('clock',((s/60)|0)+':'+String(s%60).padStart(2,'0'));
  /* pastilles d'état */
  const pips=$('pips');
  let h='';
  for(const k in P.st){ const S=STATUS[k];
    h+='<span class="pip" style="color:'+S.col+';border-color:'+S.col+'55">'+S.n+' '+Math.ceil(P.st[k])+'</span>'; }
  if(P.torch<=0) h+='<span class="pip" style="color:#6a5f70;border-color:#6a5f7055">OBSCURITÉ</span>';
  if(pips._h!==h){ pips._h=h; pips.innerHTML=h; }
  /* capacités */
  for(let i=0;i<G.spells.length;i++){
    const el=$('ab'+i); if(!el) continue;
    const k=G.cool[i]/(SPELLS[G.spells[i]].cd*(G.p.base.cdr||1));
    el.querySelector('.cd').style.transform='scaleY('+clamp(k,0,1)+')';
    const ready=G.cool[i]<=0;
    if(ready && el._wasCd){ el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    el._wasCd=!ready;
    el.classList.toggle('rdy',ready);
  }
  /* bouton descendre */
  const onStair=tileAt(P.x,P.y)===STAIR;
  $('bDown').classList.toggle('hide',!onStair);
  const b=$('badge');
  txt('badge',G.bag.length);
}

/* ==========================================================================
   OBJETS — malédictions et bénédictions
   ========================================================================== */
export function blessTag(it){
  if(!it.known) return '<span class="tg n">NON IDENTIFIÉ</span>';
  if(it.bless>0) return '<span class="tg b">BÉNI</span>';
  if(it.bless<0) return '<span class="tg c">MAUDIT</span>';
  return '';
}
export function label(it){
  if(it.t==='potion') return G.known[it.k]?it.n:('potion '+G.pcol[it.k]);
  if(it.t==='scroll') return G.known[it.k]?it.n:('parchemin « '+G.sname[it.k]+' »');
  if(it.t==='gold') return it.n+' ('+it.amt+' or)';
  return it.n;
}
export function takeItem(it){
  if(it.t==='gold'){ emit('gold'); G.gold+=it.amt; say('+'+it.amt+' pièces.','mine','hi'); return true; }
  if(G.bag.length>=16){ if(!G._fullSaid){G._fullSaid=1;setTimeout(()=>G._fullSaid=0,3000);
    say('La besace déborde.','self','bad');} return false; }
  emit('pickup',it);
  G.bag.push(it); say('Ramassé : '+label(it)+'.','mine');
  return true;
}
export const SLOT={weapon:'weapon',armor:'armor',ring:'ring',amulet:'amulet'};
export function equip(it){
  const slot=SLOT[it.t]||'weapon';
  const old=G[slot];
  if(old&&old.bless<0&&old.known){ say('Impossible : '+old.n+' est maudit et colle à vous.','self','bad'); return false; }
  G[slot]=it;
  if(!it.known){
    it.known=true;
    if(it.bless<0){ say(it.n+' se referme sur vous. C\'est une malédiction.','self','bad');
      addStatus(G.p,'maudit',9999); G.flash=.4; }
    else if(it.bless>0) say(it.n+' vous accepte. Elle est bénie.','self','good');
  }
  if(old){ old.known=true; G.bag.push(old); }
  rebuildLoadout(); emit('equip',it);
  return true;
}
export function dropBag(i){
  const it=G.bag[i]; if(!it) return;
  G.bag.splice(i,1);
  const a=Math.atan2(G.p.fy,G.p.fx)+rf(-.7,.7);
  dropItem(it, G.p.x+Math.cos(a)*0.85, G.p.y+Math.sin(a)*0.85);
  G.items[G.items.length-1].cool=1.4;   // le temps de s'écarter
  say('Vous laissez '+label(it)+' au sol.','mine');
  renderInv();
}
export function unequip(slot){
  const it=G[slot]; if(!it) return;
  if(it.bless<0 && it.known){ say(it.n+' est maudit et ne se retire pas.','self','bad'); return; }
  if(slot==='weapon'&&!G.bag.length&&false) return;
  if(G.bag.length>=16){ say('Votre besace est pleine.','self','bad'); return; }
  G[slot]=null; it.known=true; emit('equip',it); G.bag.push(it);
  say('Vous retirez '+it.n+'.','mine');
  rebuildLoadout(); renderInv();
}
export function useItem(i){
  const it=G.bag[i]; if(!it) return;
  if(SLOT[it.t]){
    G.bag.splice(i,1);
    if(!equip(it)) G.bag.splice(i,0,it);
    else say('Vous portez '+it.n+'.','mine','good');
    renderInv(); return;
  }
  if(it.t==='torch'){ G.bag.splice(i,1); G.p.torch=Math.min(G.p.torchMax,G.p.torch+55);
    say('La flamme repart, haute et jaune.','self','good'); renderInv(); return; }
  if(it.t==='potion'){ G.bag.splice(i,1); G.known[it.k]=1; quaff(it); renderInv(); return; }
  if(it.t==='scroll'){ G.bag.splice(i,1); G.known[it.k]=1; readScroll(it); renderInv(); return; }
}
export function quaff(it){
  emit('drink');
  const P=G.p;
  switch(it.k){
    case 'heal': P.hp=Math.min(P.mhp,P.hp+45); say('Chaleur brutale. Les plaies se referment.','self','good'); break;
    case 'greater': P.hp=P.mhp; say('Tout votre corps se recompose.','self','good'); break;
    case 'might': addStatus(P,'force',20); break;
    case 'haste': addStatus(P,'hate',18); break;
    case 'vita': P.mhp+=12; P.hp+=12; say('Vous respirez plus large.','self','good'); break;
    case 'sight': addStatus(P,'vision',30); G.seen.fill(1); say('Le niveau s\'imprime derrière vos yeux.','self','good'); break;
    case 'venom': addStatus(P,'poison',14); say('Amer. Trop tard.','self','bad'); break;
    case 'blind': P.torch=Math.max(0,P.torch-45); say('Une fumée noire étouffe la flamme.','self','bad'); break;
    case 'cure': P.st={}; say('Votre sang redevient le vôtre.','self','good'); break;
  }
}
export function readScroll(it){
  emit('scroll',it.k);
  const P=G.p;
  switch(it.k){
    case 'ident': Object.keys(G.pcol).forEach(k=>G.known[k]=1); Object.keys(G.sname).forEach(k=>G.known[k]=1);
      if(G.weapon)G.weapon.known=true; if(G.armor)G.armor.known=true;
      G.bag.forEach(o=>o.known=true);
      say('Toutes les étiquettes deviennent lisibles.','self','good'); break;
    case 'uncurse': {
      let n=0;
      [G.weapon,G.armor,...G.bag].forEach(o=>{ if(o&&o.bless<0){o.bless=0;n++;} });
      delete P.st.maudit;
      say(n?'Les liens se rompent ('+n+' objets délivrés).':'Rien ne vous retenait.','self','good'); break; }
    case 'tele': {
      for(let t=0;t<600;t++){ const x=rf(1,MW-2), y=rf(1,MH-2);
        if(!solidAt(x,y)){ P.x=x; P.y=y; break; } }
      computeFOV(); say('Le sol se dérobe et vous êtes ailleurs.','self','good'); break; }
    case 'map': G.seen.fill(1); say('Les murs se dessinent d\'eux-mêmes.','self','good'); break;
    case 'fire': {
      ring(P.x,P.y,'#ffcf7a',5); let n=0;
      for(const m of G.mobs){ const d=Math.hypot(m.x-P.x,m.y-P.y);
        if(d<5){ hurtMob(m,60+G.depth*10); addStatus(m,'brulure',6); popNum(m.x,m.y,'FEU','#ffcf7a',1.1); n++; } }
      G.flash=1; G.shake=.8;
      say(n?'Tout s\'embrase — '+n+' pris dans la nappe.':'La flamme ne trouve personne.','self','hi'); break; }
    case 'terror': {
      let n=0; for(const m of G.mobs){ if(Math.hypot(m.x-P.x,m.y-P.y)<8){ m.fear=6; n++; } }
      say(n?'Un cri sans bouche. Ils refluent.':'Personne pour vous entendre.','self','good'); break; }
    case 'wrath': {
      let n=0;
      for(const m of G.mobs){ if(m.hp<m.mhp*0.5 && Math.hypot(m.x-P.x,m.y-P.y)<9){
        hurtMob(m,m.mhp*0.75); ring(m.x,m.y,'#bfe0ff',1.4); n++; } }
      G.flash=1; say(n?'La foudre choisit les blessés ('+n+').':'Aucun blessé à foudroyer.','self','hi'); break; }
  }
}

/* ---------- panneau besace ---------- */
export function openInv(){ if(!G||G.dead) return; G.paused=true;
  $('inv').classList.add('on'); renderInv(); }
export function tryBoon(){ if(G&&G.boonQ&&!G.paused&&!G.dead) offerBoon(); }
export function closeInv(){ if(!G) return; G.paused=false; 
  $('inv').classList.remove('on'); }
export function renderInv(){
  const L=$('invlist');
  let h='<div class="sub">Porté</div>';
  h+=slotRow(G.weapon,'weapon')+slotRow(G.armor,'armor')+slotRow(G.ring,'ring')+slotRow(G.amulet,'amulet');
  h+='<div class="sub" style="margin-top:10px">Besace ('+G.bag.length+'/16) · touchez un objet pour l\'utiliser</div>';
  if(!G.bag.length) h+='<div class="empty">Rien. Le sac est plat.</div>';
  G.bag.forEach((it,i)=>{
    const idd='ic'+i;
    const known=(it.t==='potion'||it.t==='scroll')?G.known[it.k]:true;
    let d = known&&it.e ? it.e : (it.desc||'');
    if(it.t==='potion'&&!known) d='effet inconnu — à vos risques';
    if(it.t==='scroll'&&!known) d='texte illisible — à vos risques';
    h+='<div class="it"><canvas class="hit" id="'+idd+'" width="52" height="52" onclick="useItem('+i+')"></canvas>'+
       '<div style="flex:1" onclick="useItem('+i+')"><div class="nm">'+rarName(it)+(SLOT[it.t]?blessTag(it):'')+'</div>'+
       '<div class="ds">'+d+grantLines(it)+'</div></div>'+
       '<div class="drop" onclick="dropBag('+i+')">Jeter</div></div>';
  });
  L.innerHTML=h;
  if(G.weapon) paintIcon('icW',G.weapon);
  if(G.armor) paintIcon('icA',G.armor);
  if(G.ring) paintIcon('icR',G.ring);
  if(G.amulet) paintIcon('icM',G.amulet);
  G.bag.forEach((it,i)=>paintIcon('ic'+i,it));
}
export const SLOTIC={weapon:'W',armor:'A',ring:'R',amulet:'M'};
export const SLOTLB={weapon:'arme',armor:'armure',ring:'anneau',amulet:'amulette'};
export function rarName(it){
  const r=it.rar;
  if(r===undefined) return it.n ? cap(label(it)) : label(it);
  return '<span style="color:'+RAR[r].c+'">'+cap(it.n)+'</span>'+
         '<span class="tg" style="color:'+RAR[r].c+';border-color:'+RAR[r].c+'66">'+RAR[r].n.toUpperCase()+'</span>';
}
export function grantLines(it){
  let h='';
  if(it.spells&&it.spells.length){
    h+='<br>'+it.spells.map(id=>'<span style="color:var(--amber)">'+SPELLS[id].ic+' '+SPELLS[id].n+'</span>').join(' · ');
  }
  if(it.pass&&it.pass.length){
    h+='<br>'+it.pass.map(id=>'<span style="color:#8fd4c0">'+PASS[id].ic+' '+PASS[id].n+'</span>').join(' · ');
  }
  return h;
}
export function slotRow(it,kind){
  if(!it) return '';
  const geo = kind==='weapon'
    ? 'portée '+it.rng.toFixed(2)+' · cadence '+it.cd.toFixed(2)+'s · '+(it.arc>1.5?'arc très large':it.arc>0.9?'arc large':'arc étroit')
    : kind==='armor'   ? 'défense '+it.def
    : kind==='ring'    ? 'vitalité +'+(it.hp||0)
    :                    'défense +'+(it.def||0);
  return '<div class="it"><canvas id="ic'+SLOTIC[kind]+'" width="52" height="52"></canvas><div style="flex:1">'+
    '<div class="nm">'+rarName(it)+blessTag(it)+'</div>'+
    '<div class="ds"><span style="color:#6a5f70">'+SLOTLB[kind]+'</span> — '+(it.desc||'')+
    '<br><span style="color:#8f8577">'+geo+'</span>'+grantLines(it)+'</div></div>'+
    (kind==='weapon'?'':'<div class="drop unequip" onclick="unequip(\''+kind+'\')">Retirer</div>')+
    '</div>';
}
export function paintIcon(id,it){ const c=$(id); if(c) emit('icon',c,it); }

/* ==========================================================================
   DESCENTE — la profondeur doit se voir
   ========================================================================== */
export function descend(){
  if(!G||G.dead||G.paused) return;
  if(tileAt(G.p.x,G.p.y)!==STAIR) return;
  const boss=G.mobs.find(m=>m.boss);
  if(boss){ say('Quelque chose barre le passage. Il faut l\'abattre.','self','bad'); return; }
  if(G.depth>=MAXDEPTH) return;
  offerPact();
}
/* On ne descend plus par habitude : on choisit comment on descend. */
export function offerPact(){
  G.paused=true;
  const nxt=G.depth+1;
  openModal(
    '<h3>L\'escalier</h3><div class="cs">niveau '+roman(nxt)+' — comment descendez-vous ?</div>'+
    '<div class="it" onclick="doDescend(0)">'+
      '<div style="width:26px;text-align:center;color:#8f8577;font-size:18px">↓</div>'+
      '<div><div class="nm">Descendre</div>'+
      '<div class="ds">Sans rien promettre à personne.</div></div></div>'+
    '<div class="it" onclick="doDescend(1)" style="border-color:rgba(163,61,44,.5)">'+
      '<div style="width:26px;text-align:center;color:#c8503a;font-size:18px">✝</div>'+
      '<div><div class="nm" style="color:#d8705a">Descendre en pacte</div>'+
      '<div class="ds">Tout ce qui vit en dessous sera plus rapide et plus hargneux.<br>'+
      'Une relique vous attendra en bas — au moins <span style="color:'+RAR[2].c+'">rare</span>.</div></div></div>'+
    '<div class="btn" style="margin-top:8px" onclick="cancelPact()">Rester encore un peu</div>'
  );
}
export function cancelPact(){ closeModal(); G.paused=false;  }
export function doDescend(pact){
  closeModal(); emit('descend');
  G.pact=!!pact;
  if(pact){ G.pacts=(G.pacts||0)+1; }
  G.depth++;
  G.paused=true;
  const st=strataOf(G.depth), fresh=(st!==G.st);
  const d=$('dive');
  const num=$('dnum'), nm=$('dname'), ln=$('dline');
  d.classList.add('on');
  d.style.transition='opacity .55s'; d.style.opacity=1;
  num.style.transition='none'; nm.style.transition='none'; ln.style.transition='none';
  num.style.opacity=0; nm.style.opacity=0; ln.style.width='0';
  setTimeout(()=>{
    buildLevel();
    num.textContent=roman(G.depth); nm.textContent=st.name;
    num.style.transition='opacity 1s'; nm.style.transition='opacity 1.1s .25s';
    ln.style.transition='width 1.2s .1s';
    num.style.opacity=1; nm.style.opacity=1; ln.style.width='150px';
    say('— '+st.name+' · NIVEAU '+roman(G.depth)+' —','self','hi');
    if(G.pact){
      say('Le pacte est scellé. Ils vous ont entendu venir.','amb','bad');
      for(const m of G.mobs){ m.spd*=1.22; m.dmg=Math.round(m.dmg*1.12); m.pact=1; }
      const r=Math.max(2,rarRoll(G.depth+4));
      const relic=RNG()<.5 ? decorate({t:'weapon',...pick(WEAPONS.filter(w=>Math.abs(w.d-G.depth)<=3)||WEAPONS),rar:r,bless:0,known:false})
                : (RNG()<.5 ? Object.assign(rollRing(G.depth+3),{rar:r}) : Object.assign(rollAmulet(G.depth+3),{rar:r}));
      if(relic.t==='ring') relic.pass=shuffle(POOL.ring.slice()).slice(0,r+1);
      if(relic.t==='amulet') relic.pass=shuffle(POOL.amulet.slice()).slice(0,r+1);
      relic.n=RAR[r].n==='légendaire'?relic.n:relic.n;
      dropItem(relic, G.p.x+rf(-1.2,1.2), G.p.y+rf(-1.2,1.2));
      G.items[G.items.length-1].relic=1;
      say('Quelque chose brille non loin. C\'était le prix.','amb','hi');
    }
    if(fresh) say(strataLine(st),'amb');
    if(BOSS[G.depth]) say(BOSS[G.depth].txt,'amb','bad');
  },600);
  setTimeout(()=>{
    num.style.transition='opacity .6s'; nm.style.transition='opacity .6s';
    num.style.opacity=0; nm.style.opacity=0;
    d.style.transition='opacity .8s'; d.style.opacity=0;
  },2500);
  setTimeout(()=>{
    d.classList.remove('on'); G.paused=false; 
  },3300);
}
export function strataLine(st){
  return {
   'LA CRYPTE':'La pierre est encore taillée. On voit où les hommes se sont arrêtés.',
   'L\'OSSUAIRE':'Le sol cesse d\'être du sol. Ce sont des os, jusqu\'en bas.',
   'LES FORGES NOIRES':'L\'air est chaud. Quelque chose, en dessous, travaille encore.',
   'LE SANCTUM':'Plus rien ne bouge. Tout attend.',
  }[st.name]||'';
}

/* ==========================================================================
   FIN DE PARTIE
   ========================================================================== */
export function die(cause){
  G.dead=true; saveTomb(cause); emit('die',cause);
  $('ocause').textContent='tué par '+cause+' — '+G.st.name+' · '+roman(G.depth);
  epitaph(); setTimeout(()=>$('over').classList.add('on'),1900);
}
export function win(){
  G.dead=true; G.won=true; saveTomb('la porte'); emit('win');
  $('omark').textContent='✧';
  $('otitle').textContent='La porte est rouverte';
  $('ocause').textContent='vous remontez, et personne ne vous croira';
  epitaph(); setTimeout(()=>$('over').classList.add('on'),1900);
}
/* ---------------- mémoire entre les parties ---------------- */
export const TOMBKEY='catacombes.tombes.v1';
export function loadTombs(){
  try{ return JSON.parse(localStorage.getItem(TOMBKEY)||'[]'); }catch(e){ return []; }
}
export function saveTomb(cause){
  try{
    const t=loadTombs();
    t.unshift({d:G.depth, lv:G.p.level, k:G.kills, c:cause, w:!!G.won,
      st:G.st?G.st.name:'', s:G.seedStr, x:Math.round(G.p.x), y:Math.round(G.p.y),
      tm:Math.floor(G.time), pa:G.pacts||0,
      wp:G.weapon?{n:G.weapon.n,r:G.weapon.rar,id:G.weapon.id,
        dmg:G.weapon.dmg,cd:G.weapon.cd,rng:G.weapon.rng,arc:G.weapon.arc,
        spells:G.weapon.spells,desc:G.weapon.desc,t:'weapon',bless:0}:null});
    localStorage.setItem(TOMBKEY, JSON.stringify(t.slice(0,10)));
  }catch(e){}
}
export function renderTombs(){
  const el=$('tomb'); if(!el) return;
  const t=loadTombs();
  if(!t.length){ el.innerHTML=''; return; }
  el.innerHTML='<div class="th">Ceux qui sont descendus avant</div>'+
    t.map(r=>'<div class="tr'+(r.w?' win':'')+'"><b>'+roman(r.d)+'</b>'+
      '<span>rang '+r.lv+' · '+r.k+' morts'+(r.pa?' · '+r.pa+' pacte'+(r.pa>1?'s':''):'')+'</span>'+
      '<i>'+(r.w?'ressorti':r.c)+'</i></div>').join('');
}
export function epitaph(){
  const s=Math.floor(G.time);
  $('oepi').innerHTML=
    'rang <b>'+G.p.level+'</b> · <b>'+G.kills+'</b> mises à mort<br>'+
    '<b>'+G.gold+'</b> pièces · <b>'+((s/60)|0)+' min '+(s%60)+' s</b><br>'+
    'arme : <b>'+(G.weapon?G.weapon.n:'aucune')+'</b>';
  $('oseed').textContent='graine : '+G.seedStr;
}

export function openModal(h){ $('mcard').innerHTML=h; $('modal').classList.add('on'); }
export function closeModal(){ $('modal').classList.remove('on'); }