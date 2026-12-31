/* CATACOMBES — règles du jeu. Aucun appel au rendu : tout passe par le bus. */
import {emit} from '../engine/bus.js';
import {INPUT} from '../engine/input.js';
import {say,showRoom,hud,label,takeItem,equip,descend,die,win,loadTombs,openModal,closeModal} from './ui.js';
export let RNG=mulberry32(1);
export function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);
  t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const rnd=n=>Math.floor(RNG()*n);
export const rr=(a,b)=>a+Math.floor(RNG()*(b-a+1));
export const rf=(a,b)=>a+RNG()*(b-a);
export const pick=a=>a[rnd(a.length)];
export function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function hashSeed(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const roman=n=>['','I','II','III','IV','V','VI','VII','VIII','IX','X'][n]||''+n;
export const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

/* ---------------- CARTE ---------------- */
export const MW=52, MH=52;
export const WALL=0, FLOOR=1, RUBBLE=2, WATER=3, SPORE=4, BONES=5, ALTAR=6, STAIR=7, SHELF=8, BRAZIER=9, PILIER=10, TOMBE=11;
export const SOLID={0:1, 8:1, 10:1, 11:1};                    // bloque le déplacement
export const OPAQUE={0:1, 8:1};                   // bloque la vue
export const MAXDEPTH=10;

/* ---------------- STRATES : la couleur dit la profondeur ---------------- */
export const STRATA=[
 {from:1,to:3, name:'LA CRYPTE',        wall:'#4a4060', top:'#6a5a86', floor:'#241f2c', slab:'#393241',
  warm:'#ffbe6e', cold:'#3d3a72', mem:'#2a3352', amb:0.16, fog:'#0a0812'},
 {from:4,to:6, name:'L\'OSSUAIRE',      wall:'#5c5b48', top:'#7d7a5e', floor:'#2a2a24', slab:'#3c3b32',
  warm:'#ffd08a', cold:'#2f4a55', mem:'#2b4750', amb:0.13, fog:'#080d0f'},
 {from:7,to:9, name:'LES FORGES NOIRES',wall:'#5e3a38', top:'#84504a', floor:'#272426', slab:'#3b3436',
  warm:'#ff8f4a', cold:'#2c3b55', mem:'#2e3a4e', amb:0.15, fog:'#0a0810'},
 {from:10,to:10,name:'LE SANCTUM',      wall:'#544527', top:'#786237', floor:'#251e11', slab:'#3a3118',
  warm:'#ffe08a', cold:'#4a3a6e', mem:'#3d3450', amb:0.13, fog:'#0a0704'},
];
export const strataOf=d=>STRATA.find(s=>d>=s.from&&d<=s.to)||STRATA[0];

/* ==========================================================================
   ARMES — chacune définit une GÉOMÉTRIE d'attaque, pas un simple bonus.
   rng = portée (cases) · arc = demi-angle (rad) · cd = récupération (s)
   ========================================================================== */
export const WEAPONS=[
 {id:'dague', n:'dague de fossoyeur', dmg:7,  rng:0.95, arc:0.75, cd:0.26, kb:0.6, d:1,
  crit:.28, back:3.0, desc:'Rapide et courte. Triple les dégâts par-derrière.'},
 {id:'epee',  n:'épée courte',        dmg:13, rng:1.25, arc:1.05, cd:0.44, kb:1.5, d:1,
  riposte:0.35, desc:'Équilibrée. Riposte automatique quand on vous touche de près.'},
 {id:'lance', n:'lance de garde',     dmg:16, rng:2.30, arc:0.34, cd:0.58, kb:2.0, d:2,
  pierce:true, desc:'Frappe loin et traverse tous les corps alignés. Étroite.'},
 {id:'hache', n:'hache de bourreau',  dmg:19, rng:1.45, arc:1.75, cd:0.66, kb:2.2, d:3,
  desc:'Un arc très large : fauche tout ce qui vous entoure de face.'},
 {id:'masse', n:'masse d\'armes',     dmg:17, rng:1.20, arc:0.95, cd:0.62, kb:5.0, d:3,
  stun:0.85, desc:'Repousse violemment et étourdit. Sert à créer de l\'espace.'},
 {id:'fleau', n:'fléau d\'ossuaire',  dmg:31, rng:1.55, arc:1.45, cd:0.82, kb:3.0, d:5,
  wild:.16, desc:'Dévastateur, mais vous vous blessez une fois sur six.'},
 {id:'faux',  n:'faux du moissonneur',dmg:22, rng:1.70, arc:2.40, cd:0.70, kb:1.6, d:6,
  leech:.20, desc:'Presque un tour complet. Vous rend un cinquième des dégâts.'},
 {id:'espadon',n:'espadon du Gardien',dmg:40, rng:1.95, arc:1.30, cd:0.88, kb:3.4, d:8,
  desc:'Lourd, lent, définitif.'},
 {id:'rapiere',n:'rapière d\'argent', dmg:15, rng:1.60, arc:0.50, cd:0.30, kb:0.8, d:7,
  crit:.34, desc:'Piqûres en rafale. Terrible sur ce qui n\'est pas mort deux fois.'},
];
export const ARMORS=[
 {id:'haillon',n:'haillons cuirassés', def:2,  d:1, desc:'À peine mieux que rien.'},
 {id:'cuir',   n:'cuir bouilli',       def:5,  d:1, spd:0.1, desc:'Léger, un peu de vitesse.'},
 {id:'mailles',n:'cotte de mailles',   def:9,  d:3, spd:-0.15, desc:'Solide, mais elle pèse.'},
 {id:'ecailles',n:'écailles d\'ossuaire',def:13,d:5, spd:-0.2, thorns:5, desc:'Rend 5 dégâts à qui vous touche.'},
 {id:'harnois',n:'harnois de fer noir',def:18, d:7, spd:-0.35, desc:'Une forteresse ambulante.'},
 {id:'benies', n:'plates bénies',      def:15, d:8, regen:0.8, desc:'Referme lentement les plaies.'},
];


/* ==========================================================================
   RARETÉ — elle ne donne pas des chiffres, elle donne des VERBES.
   L'arme accorde 1 sort actif par palier (commun 1 … légendaire 5).
   Armure, anneau et amulette accordent le même nombre de passifs.
   ========================================================================== */
export const RAR=[
 {n:'commun',      c:'#8d8798', m:1.00},
 {n:'peu commun',  c:'#5e9a86', m:1.14},
 {n:'rare',        c:'#5a86c4', m:1.30},
 {n:'épique',      c:'#9a6ec4', m:1.52},
 {n:'légendaire',  c:'#e0a44c', m:1.80},
];
export function rarRoll(d){
  const b=d*1.7, r=RNG()*100;
  if(r<1.2+b*0.45) return 4;
  if(r<6+b*0.9)    return 3;
  if(r<19+b)       return 2;
  if(r<46+b)       return 1;
  return 0;
}

/* ---------------- ÉTATS TEMPORAIRES DU JOUEUR ---------------- */
export function addBuff(k,v,t,n){
  const e=G.p.bf.find(b=>b.k===k);
  if(e){ e.v=Math.max(e.v,v); e.t=Math.max(e.t,t); e.n=n||e.n; }
  else G.p.bf.push({k,v,t,n:n||k});
}
export function bf(k,dflt){ const e=G.p.bf.find(b=>b.k===k); return e?e.v:(dflt===undefined?0:dflt); }
export function stepBuffs(dt){
  for(let i=G.p.bf.length-1;i>=0;i--){
    const b=G.p.bf[i]; b.t-=dt;
    if(b.t<=0){ if(b.k==='shield') say('Votre égide se brise.','self'); G.p.bf.splice(i,1); }
  }
}

/* ---------------- ZONES PERSISTANTES ---------------- */
export function addZone(x,y,r,dur,dps,c,st){ G.zones.push({x,y,r,dur,max:dur,dps,c,st,tick:0}); }
export function stepZones(dt){
  for(let i=G.zones.length-1;i>=0;i--){
    const z=G.zones[i]; z.dur-=dt; z.tick-=dt;
    if(RNG()<dt*22){ const a=RNG()*6.28, rr2=Math.sqrt(RNG())*z.r;
      G.parts.push({x:z.x+Math.cos(a)*rr2,y:z.y+Math.sin(a)*rr2,vx:rf(-.3,.3),vy:rf(-1.4,-.4),
        life:.6,max:.6,c:z.c,s:.10}); }
    if(z.tick<=0){
      z.tick=0.45;
      for(const m of G.mobs){
        if(Math.hypot(m.x-z.x,m.y-z.y)>z.r+m.r) continue;
        const d=Math.round(z.dps*0.45);
        hurtMob(m,d); popNum(m.x,m.y,d,z.c,.85);
        if(z.st) addStatus(m,z.st,2.2);
      }
    }
    if(z.dur<=0) G.zones.splice(i,1);
  }
}

/* ---------------- PROJECTILE DU JOUEUR ---------------- */
export function pShot(a,speed,dmg,c,opt){
  opt=opt||{};
  G.shots.push({own:'p', x:G.p.x+Math.cos(a)*.5, y:G.p.y+Math.sin(a)*.5,
    vx:Math.cos(a)*speed, vy:Math.sin(a)*speed, dmg, c,
    life:opt.life||1.5, pierce:!!opt.pierce, r:opt.r||0.22, sh:opt.sh||'blade',
    st:opt.st, kb:opt.kb||1.2, hit:new Set()});
}

/* ---------------- PRIMITIVES DE SORT ---------------- */
export function sNova(r,mul,c,kb,st,stunT){
  const P=G.p; let n=0;
  ring(P.x,P.y,c,r);
  for(const m of G.mobs){
    const d=Math.hypot(m.x-P.x,m.y-P.y);
    if(d>r+m.r) continue; n++;
    const dmg=Math.round(playerDmg()*mul);
    hurtMob(m,dmg); popNum(m.x,m.y,dmg,c,1.05);
    const a=Math.atan2(m.y-P.y,m.x-P.x);
    m.kbx+=Math.cos(a)*kb; m.kby+=Math.sin(a)*kb;
    if(st) addStatus(m,st,3.2);
    if(stunT) addStatus(m,'etourdi',stunT);
    blood(m.x,m.y,m.c,7,a);
  }
  for(let k=0;k<26;k++){ const a=k/26*6.28;
    G.parts.push({x:P.x+Math.cos(a)*r*.55,y:P.y+Math.sin(a)*r*.55,
      vx:Math.cos(a)*r*2.1,vy:Math.sin(a)*r*2.1,life:.34,max:.34,c,s:.10}); }
  G.shake=Math.max(G.shake,.28+r*.07);
  return n;
}
export function sCone(r,half,mul,c,kb,stunT){
  const P=G.p, fa=Math.atan2(P.fy,P.fx); let n=0;
  for(const m of G.mobs){
    const d=Math.hypot(m.x-P.x,m.y-P.y);
    if(d>r+m.r) continue;
    let da=Math.atan2(m.y-P.y,m.x-P.x)-fa;
    while(da>Math.PI)da-=6.2832; while(da<-Math.PI)da+=6.2832;
    if(Math.abs(da)>half) continue; n++;
    const dmg=Math.round(playerDmg()*mul);
    hurtMob(m,dmg); popNum(m.x,m.y,dmg,c,1.1);
    m.kbx+=Math.cos(fa)*kb; m.kby+=Math.sin(fa)*kb;
    if(stunT) addStatus(m,'etourdi',stunT);
    blood(m.x,m.y,m.c,8,fa);
  }
  for(let k=0;k<20;k++){ const a=fa+rf(-half,half), s=rf(2,6);
    G.parts.push({x:P.x,y:P.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.32,max:.32,c,s:.11}); }
  G.shake=Math.max(G.shake,.3);
  return n;
}
export function sDash(dist,mul,c,pierce){
  const P=G.p;
  P.dashT=0.20; P._dashHit=new Set(); P._dashMul=mul; P._dashPierce=pierce;
  const a=Math.atan2(P.fy,P.fx);
  P.dvx=Math.cos(a)*dist/0.20; P.dvy=Math.sin(a)*dist/0.20;
  P.invT=Math.max(P.invT,0.26);
  for(let k=0;k<14;k++) G.parts.push({x:P.x,y:P.y,vx:-Math.cos(a)*rf(1,4)+rf(-1,1),
    vy:-Math.sin(a)*rf(1,4)+rf(-1,1),life:.35,max:.35,c,s:.09});
}
export function sBlink(dist,c){
  const P=G.p, a=Math.atan2(P.fy,P.fx);
  let bx=P.x, by=P.y;
  for(let s=0.25;s<=dist;s+=0.25){
    const nx=P.x+Math.cos(a)*s, ny=P.y+Math.sin(a)*s;
    if(solidAt(nx,ny)) break;
    bx=nx; by=ny;
  }
  for(let k=0;k<18;k++) G.parts.push({x:P.x+rf(-.3,.3),y:P.y+rf(-.3,.3),
    vx:rf(-2,2),vy:rf(-2,2),life:.4,max:.4,c,s:.09});
  P.x=bx; P.y=by; P.invT=Math.max(P.invT,0.3);
  for(let k=0;k<18;k++) G.parts.push({x:bx+rf(-.3,.3),y:by+rf(-.3,.3),
    vx:rf(-2,2),vy:rf(-2,2),life:.4,max:.4,c,s:.09});
  computeFOV();
}
/* frappe une cible choisie : la plus faible (exécution) ou la plus proche */
export function sStrike(range,mul,c,mode,stunT){
  const P=G.p; let best=null, bv=1e9;
  for(const m of G.mobs){
    const d=Math.hypot(m.x-P.x,m.y-P.y);
    if(d>range) continue;
    const v = mode==='weak' ? m.hp : d;
    if(v<bv){ bv=v; best=m; }
  }
  if(!best){ return 0; }
  const a=Math.atan2(best.y-P.y,best.x-P.x);
  const tx=best.x-Math.cos(a)*0.7, ty=best.y-Math.sin(a)*0.7;
  if(!solidAt(tx,ty)){ P.x=tx; P.y=ty; P.fx=Math.cos(a); P.fy=Math.sin(a); computeFOV(); }
  const dmg=Math.round(playerDmg()*mul);
  hurtMob(best,dmg); popNum(best.x,best.y,dmg,c,1.5);
  if(stunT) addStatus(best,'etourdi',stunT);
  blood(best.x,best.y,best.c,20,a);
  ring(best.x,best.y,c,1.5);
  G.shake=Math.max(G.shake,.7); G.flash=Math.max(G.flash,.45);
  hitstop(0.055);
  return 1;
}

/* ==========================================================================
   LES 25 SORTS — cinq familles d'armes, cinq paliers de rareté
   ========================================================================== */
export const SPELLS={
 /* --- LAME : épée, espadon --- */
 elan:      {n:'Élan',        ic:'»', cd:3.6,  d:'Bond en avant qui traverse et entaille.',
   f:()=>{ sDash(4.4,0.8,'#cfe0f0'); say('Élan.','mine'); }},
 danse:     {n:'Danse',       ic:'✳', cd:7.0,  d:'Volte complète : fauche tout ce qui vous entoure.',
   f:()=>{ G.p.swirlT=.35; const n=sNova(2.2,1.3,'#e8dcc0',4.2,null,.35);
           say(n?'Danse des lames — '+n+' touchés.':'La lame ne trouve rien.','mine'); }},
 vent:      {n:'Vent',        ic:'≫', cd:6.0,  d:'Trois croissants tranchants qui traversent les corps.',
   f:()=>{ const a=Math.atan2(G.p.fy,G.p.fx);
           for(let i=-1;i<=1;i++) pShot(a+i*0.17,15,Math.round(playerDmg()*0.95),'#cfe0f0',{pierce:true,life:1.1});
           say('Le vent tranchant part.','mine'); }},
 riposte:   {n:'Riposte',     ic:'⊞', cd:15,   d:'Six secondes : dégâts +60 % et riposte systématique.',
   f:()=>{ addBuff('dmg',1.6,6,'Riposte'); addBuff('rip',1,6,'Riposte');
           say('Vous vous mettez en garde haute.','self','hi'); }},
 execution: {n:'Exécution',   ic:'✝', cd:17,   d:'Vous fondez sur le plus mal en point et le fendez en deux.',
   f:()=>{ const n=sStrike(7,4.2,'#ffe08a','weak',0);
           say(n?'Exécution.':'Personne à portée.','mine','hi'); }},

 /* --- LÉGÈRE : dague, rapière --- */
 ombre:     {n:'Ombre',       ic:'◊', cd:5.0,  d:'Pas de côté instantané, invisible une seconde et demie.',
   f:()=>{ sBlink(5,'#9d7fc4'); addBuff('invis',1,1.5,'Ombre');
           say('Vous vous effacez.','mine'); }},
 lames:     {n:'Lames',       ic:'∴', cd:4.6,  d:'Éventail de trois lames de jet.',
   f:()=>{ const a=Math.atan2(G.p.fy,G.p.fx);
           for(let i=-1;i<=1;i++) pShot(a+i*0.28,17,Math.round(playerDmg()*0.62),'#d8cba8',{life:1.0});
           say('Lames volantes.','mine'); }},
 venin:     {n:'Venin',       ic:'❋', cd:11,   d:'Nappe toxique de cinq secondes.',
   f:()=>{ addZone(G.p.x,G.p.y,2.5,5,playerDmg()*0.55,'#8fbc5a','poison');
           say('Une brume verte se répand.','mine'); }},
 celerite:  {n:'Célérité',    ic:'⇉', cd:14,   d:'Cinq secondes : vitesse +55 %, frappes bien plus rapides.',
   f:()=>{ addBuff('spd',1.55,5,'Célérité'); addBuff('hastecd',0.55,5,'Célérité');
           say('Tout ralentit autour de vous.','self','hi'); }},
 fatale:    {n:'Fatale',      ic:'✖', cd:15,   d:'Cinq fois les dégâts sur la cible la plus faible.',
   f:()=>{ const n=sStrike(6,5.2,'#d8cba8','weak',0);
           say(n?'Coup fatal.':'Aucune gorge à portée.','mine','hi'); }},

 /* --- HACHE : hache, faux --- */
 tourbillon:{n:'Tourbillon',  ic:'✺', cd:6.0,  d:'Rotation large et lourde.',
   f:()=>{ G.p.swirlT=.4; const n=sNova(2.6,1.55,'#e8c46a',5.0,null,.4);
           say(n?'Tourbillon — '+n+' fauchés.':'Tourbillon dans le vide.','mine'); }},
 jet:       {n:'Jet',         ic:'⊙', cd:5.0,  d:'Hache lancée qui transperce la file.',
   f:()=>{ const a=Math.atan2(G.p.fy,G.p.fx);
           pShot(a,13,Math.round(playerDmg()*1.25),'#c9a06a',{pierce:true,life:1.4,sh:'axe',r:.3});
           say('La hache siffle.','mine'); }},
 fracas:    {n:'Fracas',      ic:'⊗', cd:11,   d:'Choc au sol : repousse et étourdit tout autour.',
   f:()=>{ const n=sNova(3.1,0.95,'#e8a44c',7.0,null,1.25); G.shake=1;
           say(n?'Le sol se fend — '+n+' à terre.':'Le sol se fend.','mine','hi'); }},
 rage:      {n:'Rage',        ic:'⌁', cd:16,   d:'Six secondes : dégâts +70 %, un tiers rendu en vie.',
   f:()=>{ addBuff('dmg',1.7,6,'Rage'); addBuff('leech',0.33,6,'Rage');
           say('Le sang vous monte aux yeux.','self','hi'); }},
 decoll:    {n:'Décollation', ic:'⌇', cd:14,   d:'Arc dévastateur devant vous.',
   f:()=>{ const n=sCone(3.0,1.15,3.0,'#e8c46a',5.5,.8); G.flash=.6;
           say(n?'Décollation — '+n+' fendus.':'Décollation dans le vide.','mine','hi'); }},

 /* --- MASSE : masse, fléau --- */
 onde:      {n:'Onde',        ic:'◎', cd:5.2,  d:'Souffle circulaire qui projette au loin.',
   f:()=>{ const n=sNova(3.2,0.85,'#cfe0f0',9.0,null,.3);
           say(n?'Onde de choc — '+n+' projetés.':'Onde de choc.','mine'); }},
 stase:     {n:'Stase',       ic:'⊘', cd:12,   d:'Fige tout ce qui vous entoure pendant deux secondes.',
   f:()=>{ let n=0; ring(G.p.x,G.p.y,'#7fb8c4',3.6);
           for(const m of G.mobs){ if(Math.hypot(m.x-G.p.x,m.y-G.p.y)>3.6) continue;
             addStatus(m,'etourdi',2.0); n++; }
           say(n?'Stase — '+n+' figés.':'Rien à figer.','mine','hi'); }},
 seisme:    {n:'Séisme',      ic:'≋', cd:12,   d:'Le sol tremble quatre secondes durant.',
   f:()=>{ addZone(G.p.x,G.p.y,3.0,4,playerDmg()*0.8,'#c9a06a'); G.shake=1;
           say('La galerie gronde.','mine'); }},
 egide:     {n:'Égide',       ic:'⌂', cd:18,   d:'Absorbe les prochains dégâts pendant huit secondes.',
   f:()=>{ const s=Math.round(45+G.p.level*7); addBuff('shield',s,8,'Égide');
           say('Une égide de lumière vous couvre ('+s+').','self','good'); }},
 jugement:  {n:'Jugement',    ic:'⇓', cd:15,   d:'Un unique coup écrasant qui assomme.',
   f:()=>{ const n=sStrike(6,4.0,'#ffe08a','near',1.6); G.flash=.7;
           say(n?'Jugement.':'Personne à juger.','mine','hi'); }},

 /* --- LANCE --- */
 charge:    {n:'Charge',      ic:'➤', cd:5.0,  d:'Course longue qui embroche tout sur son passage.',
   f:()=>{ sDash(6.2,1.05,'#cfe0f0',true); say('Charge.','mine'); }},
 salve:     {n:'Salve',       ic:'—', cd:4.2,  d:'Trait perforant à très longue portée.',
   f:()=>{ const a=Math.atan2(G.p.fy,G.p.fx);
           pShot(a,20,Math.round(playerDmg()*1.15),'#d8cba8',{pierce:true,life:1.8,sh:'spear'});
           say('Salve.','mine'); }},
 repousser: {n:'Repousser',   ic:'⋙', cd:8.0,  d:'Balayage frontal qui dégage l\'espace.',
   f:()=>{ const n=sCone(2.8,1.4,0.6,'#cfe0f0',8.0,.5);
           say(n?'Vous dégagez le passage.':'Rien à repousser.','mine'); }},
 garde:     {n:'Garde',       ic:'▣', cd:14,   d:'Cinq secondes : 60 % des dégâts en moins.',
   f:()=>{ addBuff('dr',0.6,5,'Garde'); say('Vous plantez les talons.','self','hi'); }},
 empalement:{n:'Empalement',  ic:'⇥', cd:14,   d:'Une ligne de mort sur cinq cases.',
   f:()=>{ const a=Math.atan2(G.p.fy,G.p.fx); let n=0;
           for(const m of G.mobs){
             const dx=m.x-G.p.x, dy=m.y-G.p.y, d=Math.hypot(dx,dy);
             if(d>5.2) continue;
             let da=Math.atan2(dy,dx)-a; while(da>Math.PI)da-=6.2832; while(da<-Math.PI)da+=6.2832;
             if(Math.abs(da)>0.34) continue; n++;
             const dmg=Math.round(playerDmg()*3.0);
             hurtMob(m,dmg); popNum(m.x,m.y,dmg,'#e8dcc0',1.3); blood(m.x,m.y,m.c,14,a);
           }
           for(let k=0;k<24;k++) G.parts.push({x:G.p.x+Math.cos(a)*k*.22,y:G.p.y+Math.sin(a)*k*.22,
             vx:rf(-1,1),vy:rf(-1,1),life:.3,max:.3,c:'#e8dcc0',s:.09});
           G.shake=Math.max(G.shake,.6);
           say(n?'Empalement — '+n+' embrochés.':'Empalement dans le vide.','mine','hi'); }},
};
/* famille d'arme → ordre d'acquisition des sorts */
export const FAM={
 lame:   ['elan','danse','vent','riposte','execution'],
 legere: ['ombre','lames','venin','celerite','fatale'],
 hache:  ['tourbillon','jet','fracas','rage','decoll'],
 masse:  ['onde','stase','seisme','egide','jugement'],
 lance:  ['charge','salve','repousser','garde','empalement'],
};
export const WFAM={dague:'legere',rapiere:'legere',epee:'lame',espadon:'lame',
  hache:'hache',faux:'hache',masse:'masse',fleau:'masse',lance:'lance'};
export const FAMNAME={lame:'lame',legere:'lame légère',hache:'hache',masse:'masse',lance:'hast'};

/* ==========================================================================
   PASSIFS — armure, anneau, amulette. Ils se déclenchent seuls.
   kind : tick (récurrent) · onhit · onhurt · onkill · stat
   ========================================================================== */
export const PASS={
 /* armure */
 regen:   {n:'Cicatrisation', ic:'✚', k:'tick', cd:4.0, d:'Referme 4 PV toutes les 4 s.',
   f:()=>{ healP(4+G.p.level*0.5); }},
 epines:  {n:'Épines',        ic:'✱', k:'onhurt', d:'Rend 12 dégâts à qui vous touche.',
   f:(m)=>{ if(m) { hurtMob(m,12); popNum(m.x,m.y,12,'#8fd4c0',.8); } }},
 roc:     {n:'Roc',           ic:'▤', k:'stat', d:'Défense augmentée de 6.',
   s:{def:6}},
 givre:   {n:'Voile de givre',ic:'❄', k:'tick', cd:11, d:'Une égide de 30 revient toutes les 11 s.',
   f:()=>{ if(bf('shield')<10) addBuff('shield',30,11,'Givre'); }},
 braise:  {n:'Braise',        ic:'♨', k:'tick', cd:2.2, d:'Brûle ce qui s\'approche trop près.',
   f:()=>{ for(const m of G.mobs){ if(Math.hypot(m.x-G.p.x,m.y-G.p.y)>2.0+m.r) continue;
           const d=Math.round(6+G.p.level); hurtMob(m,d); addStatus(m,'brulure',2);
           popNum(m.x,m.y,d,'#e07a3a',.75); } }},
 /* anneau */
 soif:    {n:'Soif',          ic:'◆', k:'onhit', d:'Vous rend 15 % des dégâts infligés.',
   f:(m,d)=>{ healVol(d*0.15); }},
 echo:    {n:'Écho',          ic:'⁘', k:'onhit', d:'Une frappe sur cinq frappe deux fois.',
   f:(m,d)=>{ if(RNG()<0.20){ hurtMob(m,d); popNum(m.x,m.y,d,'#9d7fc4',.9); } }},
 foudre:  {n:'Arc statique',  ic:'⚡', k:'tick', cd:3.2, d:'Foudroie un ennemi visible.',
   f:()=>{ let best=null,bd=7;
     for(const m of G.mobs){ const d=Math.hypot(m.x-G.p.x,m.y-G.p.y);
       if(d<bd&&G.vis[(m.y|0)*MW+(m.x|0)]){bd=d;best=m;} }
     if(best){ const d=Math.round(14+G.p.level*2);
       hurtMob(best,d); popNum(best.x,best.y,d,'#bff0ff',.95);
       for(let k=0;k<8;k++){ const t=k/8;
         G.parts.push({x:G.p.x+(best.x-G.p.x)*t,y:G.p.y+(best.y-G.p.y)*t,
           vx:rf(-1,1),vy:rf(-1,1),life:.18,max:.18,c:'#bff0ff',s:.08}); } } }},
 fureur:  {n:'Fureur',        ic:'⇶', k:'stat', d:'Frappes 18 % plus rapides.',
   s:{haste:0.82}},
 orbe:    {n:'Orbe',          ic:'●', k:'orbit', d:'Un éclat tourne autour de vous et blesse.',
   },
 /* amulette */
 souffle: {n:'Second souffle',ic:'☘', k:'tick', cd:18, d:'Sous 30 % de vie, restaure 35 PV.',
   f:()=>{ if(G.p.hp<G.p.mhp*0.3){ healP(35); say('Un second souffle vous relève.','self','good'); }
           else return false; }},
 sang:    {n:'Sang chaud',    ic:'♥', k:'stat', d:'Plus vous êtes blessé, plus vous frappez fort.',
   dyn:true},
 moisson: {n:'Moisson',       ic:'⌾', k:'onkill', d:'Chaque mort vous rend 6 PV.',
   f:()=>{ healVol(6); }},
 lumiere: {n:'Suif lent',     ic:'☼', k:'stat', d:'La torche brûle deux fois moins vite.',
   s:{torch:0.5}},
 vengeance:{n:'Vengeance',    ic:'✷', k:'onhurt', d:'Un souffle vous dégage quand on vous frappe.',
   f:()=>{ if(RNG()<0.35) sNova(2.4,0.5,'#e0a44c',6.0,null,.3); }},
 celerP:  {n:'Pied leste',    ic:'⇢', k:'stat', d:'Déplacement plus rapide.',
   s:{spd:0.55}},
};
export const POOL={
 armor:  ['regen','epines','roc','givre','braise','celerP'],
 ring:   ['soif','echo','foudre','fureur','orbe','celerP'],
 amulet: ['souffle','sang','moisson','lumiere','vengeance','regen'],
};

/* ---------------- fabrication des équipements ---------------- */
export const RINGN=['anneau de fer','anneau d\'os','anneau de jais','anneau serpentin','anneau du Gardien'];
export const AMULN=['amulette de suif','médaillon d\'ossement','talisman de jais','pendentif d\'ambre','sceau du Sanctum'];

export function rollRing(d){
  const r=rarRoll(d);
  return {t:'ring', id:'anneau', n:RINGN[r], rar:r, d:Math.max(1,d),
    hp:Math.round(6+r*7), bless:blessRoll(d), known:false,
    pass:shuffle(POOL.ring.slice()).slice(0,r+1)};
}
export function rollAmulet(d){
  const r=rarRoll(d);
  return {t:'amulet', id:'amulette', n:AMULN[r], rar:r, d:Math.max(1,d),
    def:Math.round(1+r*2), bless:blessRoll(d), known:false,
    pass:shuffle(POOL.amulet.slice()).slice(0,r+1)};
}
export function decorate(it){
  /* applique la rareté : chiffres montés, verbes accordés */
  const r=it.rar||0, m=RAR[r].m;
  if(it.t==='weapon'){
    it.dmg=Math.round(it.dmg*m);
    it.spells=FAM[WFAM[it.id]||'lame'].slice(0,r+1);
  }
  if(it.t==='armor'){
    it.def=Math.round(it.def*m);
    it.pass=shuffle(POOL.armor.slice()).slice(0,r+1);
  }
  return it;
}

/* ---------------- recalcul de la panoplie ---------------- */
export function rebuildLoadout(){
  const w=G.weapon;
  G.spells=(w&&w.spells)?w.spells.slice():[];
  G.cool=G.spells.map(()=>0);
  G.pass=[];
  for(const it of [G.armor,G.ring,G.amulet]){
    if(!it||!it.pass) continue;
    for(const id of it.pass){
      if(it.bless<0 && RNG()<0.5) continue;          // un objet maudit ne tient pas ses promesses
      if(G.pass.some(q=>q.id===id)) continue;        // pas de doublon entre emplacements
      G.pass.push({id, t:(PASS[id].cd||0)*RNG()});
    }
  }
  const rh=ringHP(), prev=G.p._rhp||0;
  if(rh!==prev){ G.p.mhp+=rh-prev; G.p.hp=Math.min(G.p.mhp,G.p.hp+Math.max(0,rh-prev)); G.p._rhp=rh; }
  G.orbit = G.pass.some(p=>p.id==='orbe');
  buildSpellBar();
  refreshPassStrip();
}
export function passStat(k){
  let v=0;
  for(const p of G.pass){ const P=PASS[p.id]; if(P.s&&P.s[k]!==undefined) v+= (k==='haste'||k==='torch')?0:P.s[k]; }
  return v;
}
export function passMul(k,base){
  let v=base;
  for(const p of G.pass){ const P=PASS[p.id]; if(P.s&&P.s[k]!==undefined) v*=P.s[k]; }
  return v;
}
export function hasPass(id){ return G.pass.some(p=>p.id===id); }

/* La galerie se repeuple : rien ne reste vide longtemps.
   Les nouveaux arrivent toujours hors du champ de vision. */
export function stepPressure(dt){
  G.presT=(G.presT||0)-dt;
  if(G.presT>0) return;
  G.presT=rf(7,12);
  const cap=44+G.depth*6;
  if(G.mobs.length>=cap) return;
  const d=G.depth;
  const pool=BEAST.filter(b=>b.d<=d+1&&b.d>=d-4);
  if(!pool.length||!G.rooms.length) return;
  for(let att=0;att<26;att++){
    const R=pick(G.rooms);
    const x=R.x+rnd(R.w)+.5, y=R.y+rnd(R.h)+.5;
    if(SOLID[G.map[(y|0)*MW+(x|0)]]) continue;
    if(G.vis[(y|0)*MW+(x|0)]) continue;                 // jamais sous les yeux du joueur
    if(inSanct(x,y)) continue;                          // ni dans le sanctuaire
    if(Math.hypot(x-G.p.x,y-G.p.y)<11) continue;
    const proto=pick(pool);
    const n=(proto.beh==='swarm')?rr(3,4):rr(1,2);
    for(let k=0;k<n;k++){
      const ox=x+rf(-1.2,1.2), oy=y+rf(-1.2,1.2);
      if(SOLID[G.map[(oy|0)*MW+(ox|0)]]) continue;
      spawnMob(proto,ox,oy);
    }
    return;
  }
}
/* ==========================================================================
   LES NUÉES — une foule s'annonce, déferle par plusieurs entrées, puis se brise.
   La « vermine » est une version fragile du bestiaire : c'est le nombre qui tue.
   ========================================================================== */
export const FOULE={max:120};                       // plafond de créatures vives, baissé sur les petites cartes
export const NUEES=[
 {n:'La marée de rats',        a:1,b:5,  q:{rat:1}},
 {n:'Le vol de chauves-souris',a:1,b:7,  q:{bat:1}},
 {n:'La horde gobeline',       a:1,b:6,  q:{gob:.7,rat:.3}},
 {n:'Les morts se lèvent',     a:2,b:10, q:{skel:.75,ghoul:.17,archer:.08}},
 {n:'La procession',           a:3,b:9,  q:{ghoul:.5,skel:.38,cult:.12}},
 {n:'La curée',                a:4,b:10, q:{warg:.45,rat:.55}},
 {n:'La levée des damnés',     a:7,b:10, q:{skel:.45,hound:.3,forge:.15,bomber:.1}},
 {n:'La nuit affamée',         a:7,b:10, q:{bat:.5,spec:.35,wraith:.15}},
 {n:'La garde déchue',         a:8,b:10, q:{skel:.5,gob:.3,bearer:.08,knight:.12}},
];
/* carte des distances jusqu'au joueur : la foule contourne les murs au lieu de s'y coller */
export function majFlux(){
  const s=(G.p.y|0)*MW+(G.p.x|0); if(G.flux&&G._fs===s) return; G._fs=s;
  const F=G.flux||(G.flux=new Int16Array(MW*MH)), q=G._fq||(G._fq=new Int32Array(MW*MH)); F.fill(-1); F[s]=0; q[0]=s; let a=0,b=1; const dedans=inSanct(G.p.x,G.p.y);
  while(a<b){ const c=q[a++], x=c%MW, y=(c/MW)|0;
    for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+i,Y=y+j,n=Y*MW+X; if(X<1||Y<1||X>=MW-1||Y>=MH-1||F[n]>=0||SOLID[G.map[n]]) continue; if(!dedans&&inSanct(X+.5,Y+.5)) continue; F[n]=F[c]+1; q[b++]=n; } }
}
function voieLibre(m){ const P=G.p,dx=P.x-m.x,dy=P.y-m.y,d=Math.hypot(dx,dy),n=Math.ceil(d*2.5),ox=-dy/(d||1)*m.r*.8,oy=dx/(d||1)*m.r*.8;
  for(let i=1;i<n;i++){ const x=m.x+dx*i/n,y=m.y+dy*i/n; if(solidAt(x+ox,y+oy)||solidAt(x-ox,y-oy)) return false; } return true; }
/* direction de marche : tout droit si la voie est libre, sinon en suivant la carte des distances */
function cap2(m,ux,uy,dist,dt){
  m.vt=(m.vt||0)-dt; if(m.vt<=0){ m.vt=.2+RNG()*.15; m.vl=dist<1.6||voieLibre(m); }
  if(m.vl||!G.flux){ if(!m.vm||dist<1.1) return [ux,uy];
    /* chacun vise sa place dans le cercle : la file s'ouvre en éventail et se referme derrière le joueur */
    if(m.pl===undefined) m.pl=RNG()*6.2832; const r=Math.min(2.6,dist*.62), X=G.p.x+Math.cos(m.pl)*r-m.x, Y=G.p.y+Math.sin(m.pl)*r-m.y, l=Math.hypot(X,Y); if(l<.3||dist<1.7) return [ux,uy]; return [X/l,Y/l]; }
  const x=m.x|0,y=m.y|0,F=G.flux,f=F[y*MW+x]; if(f<0) return [ux,uy]; let b=f,bx=0,by=0;
  for(let j=-1;j<2;j++) for(let i=-1;i<2;i++){ if(!i&&!j) continue; const v=F[(y+j)*MW+x+i]; if(v<0) continue; if(i&&j&&(F[y*MW+x+i]<0||F[(y+j)*MW+x]<0)) continue; if(v<b){ b=v; bx=i; by=j; } }
  if(!bx&&!by) return [ux,uy]; const de=m.vm?((m.ph%1)-.5)*.5:0, X=x+bx+.5+(by?de:0)-m.x,Y=y+by+.5+(bx?de:0)-m.y,l=Math.hypot(X,Y)||1; return [X/l,Y/l];
}
const proto=k=>BEAST.find(b=>b.k===k);
function tirage(q){ let r=RNG(); for(const k in q){ r-=q[k]; if(r<=0) return proto(k); } return proto(Object.keys(q)[0]); }
export function stepNuee(dt){
  const N=G.nuee; if(!N||G.dead) return;
  if(N.etat==='calme'){
    if(G.inS||G.mobs.some(m=>m.boss&&m.aggroed)) return;
    N.t-=dt; if(N.t>0) return;
    const T=pick(NUEES.filter(n=>G.depth>=n.a&&G.depth<=n.b&&n!==N.T)), portes=[]; majFlux();
    for(let i=0;i<500&&portes.length<(G.depth<4?2:3);i++){ const x=rr(2,MW-3),y=rr(2,MH-3),c=y*MW+x,f=G.flux[c]; if(f<7||f>(i<200?14:26)||G.vis[c]||inSanct(x+.5,y+.5)) continue; if(i<300&&portes.some(p=>Math.hypot(p.x-x,p.y-y)<8)) continue; portes.push({x:x+.5,y:y+.5}); }
    if(!portes.length){ N.t=3; return; }
    Object.assign(N,{etat:'annonce',t:2.6,T,portes,reste:Math.round(Math.min(26+G.depth*9,FOULE.max*.85)),vifs:0}); N.total=N.reste; N.num++;
    showRoom(T.n); say(T.n+' approche. Trouvez un passage étroit.','self','bad'); G.shake=Math.max(G.shake,.5); emit('nuee',N); return; }
  if(N.etat==='annonce'){ N.t-=dt; if(N.t<=0){ N.etat='vague'; N.t=0; } return; }
  /* déferlement : deux corps à la fois, par toutes les entrées */
  let eveil=0; for(const m of G.mobs) if(m.aggroed) eveil++;      // les dormeurs ne prennent la place de personne
  N.t-=dt; if(N.reste>0&&N.t<=0&&eveil<FOULE.max){ N.t=.08; for(let k=0;k<2&&N.reste>0;k++){ const p=pick(N.portes); N.reste--; const c=((p.y|0)*MW)+(p.x|0); let o=p; if(G.vis[c]){ const l=N.portes.filter(z=>!G.vis[(z.y|0)*MW+(z.x|0)]); if(l.length) o=pick(l); }
      const m=spawnMob(tirage(N.T.q),o.x+rf(-.3,.3),o.y+rf(-.3,.3),false,true); m.aggroed=true; m.state='chase'; m.nuee=N.num; } }
  let v=0; for(const m of G.mobs) if(m.nuee===N.num&&m.hp>0) v++; N.vifs=v;
  if(N.reste<=0&&v<=N.total*.08){ N.etat='calme'; N.t=Math.max(12,24-G.depth*1.2)+rf(0,6);
    for(const m of G.mobs) if(m.nuee===N.num) m.nuee=0;
    G.p.torch=Math.min(G.p.torchMax,G.p.torch+12); say(N.T.n+' est brisée.','self','good'); showRoom('Nuée brisée');
    dropItem(rollItem(G.depth+1),G.p.x+rf(-.9,.9),G.p.y+rf(-.9,.9)); for(const e of G.items) if(solidAt(e.x,e.y)) unstick(e); }
}

export function stepPassives(dt){
  for(const p of G.pass){
    const P=PASS[p.id];
    if(P.k!=='tick') continue;
    p.t-=dt;
    if(p.t<=0){ const r=P.f(); p.t=(r===false)?1.0:P.cd; }
  }
  if(G.orbit){
    G.orbT=(G.orbT||0)+dt*2.6;
    const ox=G.p.x+Math.cos(G.orbT)*1.5, oy=G.p.y+Math.sin(G.orbT)*1.5;
    G.orbP={x:ox,y:oy};
    for(const m of G.mobs){
      if(Math.hypot(m.x-ox,m.y-oy)>0.5+m.r) continue;
      if(m._orbCd>0) continue;
      m._orbCd=0.6;
      const d=Math.round(9+G.p.level*1.4);
      hurtMob(m,d); popNum(m.x,m.y,d,'#9d7fc4',.85);
    }
  }
  for(const m of G.mobs) if(m._orbCd>0) m._orbCd-=dt;
}
export function passHook(kind,a,b){
  for(const p of G.pass){ const P=PASS[p.id]; if(P.k===kind && P.f) P.f(a,b); }
}
/* soins volés à l'ennemi : une réserve qui se remplit avec le temps, sinon plus la foule est dense, plus on est immortel */
export function healVol(n){ const P=G.p,max=P.mhp*.05, v=Math.min(n,G.vol===undefined?max:G.vol); G.vol=(G.vol===undefined?max:G.vol)-v; if(v>0) healP(v); }
export function healP(n){
  const P=G.p; if(P.hp>=P.mhp) return;
  P.hp=Math.min(P.mhp,P.hp+n);
  if(n>=1) popNum(P.x,P.y,'+'+Math.round(n),'#8fd4c0',.85);
}

/* ---------------- lancement d'un sort ---------------- */
export function castSpell(i){
  if(!G||G.dead||G.paused) return;
  const id=G.spells[i]; if(!id) return;
  if(G.cool[i]>0) return;
  const S=SPELLS[id];
  G.cool[i]=S.cd*(G.p.base.cdr||1); emit('cast',id);
  S.f();
}

/* ---------------- barre de sorts ---------------- */
/* arc autour du bouton d'esquive, sous le pouce droit */
export const ABPOS=[[104,22],[92,96],[22,108],[172,64],[92,172]];
export function buildSpellBar(){
  const hud=document.getElementById('hud');
  [...hud.querySelectorAll('.ab:not(#roll)')].forEach(e=>e.remove());
  G.spells.forEach((id,i)=>{
    const S=SPELLS[id];
    const el=document.createElement('div');
    el.className='ab rdy'; el.id='ab'+i;
    el.style.right='calc(var(--sr) + '+ABPOS[i][0]+'px)'; el.style.bottom='calc(var(--sb) + '+ABPOS[i][1]+'px)';
    const rc=RAR[(G.weapon&&G.weapon.rar)||0].c;
    el.style.setProperty('--rc',rc);
    el.innerHTML='<div class="ic">'+S.ic+'</div><div class="lb">'+S.n+'</div><kbd>'+(i+1)+'</kbd>'+
                 '<div class="cd" style="transform:scaleY(0)"></div>';
    el.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();castSpell(i);});
    hud.appendChild(el);
  });
}
export function refreshPassStrip(){
  const el=document.getElementById('pstrip');
  if(!el) return;
  el.innerHTML=G.pass.map(p=>'<i title="'+PASS[p.id].n+'">'+PASS[p.id].ic+'</i>').join('');
}

/* ==========================================================================
   BESTIAIRE — 20 espèces, chacune avec un COMPORTEMENT distinct.
   beh : chase · swarm · charge · ranged · caster · summon · split · thief
         turret · bomber · phase · pack
   ========================================================================== */
export const BEAST=[
 {k:'rat',    n:'rat de crypte',      c:'#8a7f6d', hp:14, dmg:5,  spd:3.4, r:0.30, xp:3,  d:1, beh:'swarm',  wind:.28, rng:0.7, aggro:7},
 {k:'bat',    n:'chauve-souris',      c:'#9a7db0', hp:11, dmg:5,  spd:4.6, r:0.28, xp:4,  d:1, beh:'erratic',wind:.22, rng:0.7, aggro:8},
 {k:'gob',    n:'gobelin',            c:'#6f9a5c', hp:26, dmg:8,  spd:2.9, r:0.33, xp:8,  d:1, beh:'chase',  wind:.36, rng:0.9, aggro:8},
 {k:'spore',  n:'rampant à spores',   c:'#8fae52', hp:20, dmg:0,  spd:1.5, r:0.34, xp:9,  d:2, beh:'bomber', wind:.5,  rng:1.0, aggro:6, burst:'poison', bdmg:14, brad:2.4},
 {k:'skel',   n:'squelette',          c:'#cfc6ae', hp:38, dmg:10, spd:2.5, r:0.33, xp:12, d:2, beh:'chase',  wind:.45, rng:1.0, aggro:9},
 {k:'archer', n:'archer d\'ossuaire', c:'#b9b089', hp:26, dmg:11, spd:2.2, r:0.32, xp:16, d:3, beh:'ranged', wind:.65, rng:7.5, aggro:9, keep:4.5, shot:'arrow'},
 {k:'ghoul',  n:'goule',              c:'#7f9b6a', hp:46, dmg:12, spd:3.1, r:0.34, xp:18, d:3, beh:'chase',  wind:.4,  rng:1.0, aggro:9, applies:'poison'},
 {k:'cult',   n:'cultiste',           c:'#b05a4a', hp:34, dmg:15, spd:2.4, r:0.32, xp:20, d:3, beh:'caster', wind:.8,  rng:6.5, aggro:10, keep:3.6, shot:'bolt'},
 {k:'slime',  n:'vase acide',         c:'#7aa87c', hp:40, dmg:11, spd:1.7, r:0.36, xp:14, d:4, beh:'split',  wind:.5,  rng:0.9, aggro:6, applies:'acide'},
 {k:'warg',   n:'chien d\'os',        c:'#c9a06a', hp:38, dmg:16, spd:3.2, r:0.34, xp:22, d:4, beh:'charge', wind:.35, rng:0.9, aggro:11, dash:9.5},
 {k:'spec',   n:'spectre',            c:'#7fb8c4', hp:34, dmg:17, spd:2.3, r:0.32, xp:26, d:4, beh:'phase',  wind:.55, rng:1.0, aggro:10},
 {k:'leech',  n:'sangsue d\'or',      c:'#c48fb0', hp:24, dmg:6,  spd:3.9, r:0.29, xp:15, d:5, beh:'thief',  wind:.3,  rng:0.8, aggro:9},
 {k:'statue', n:'garde de pierre',    c:'#7b7f8c', hp:120,dmg:34, spd:0,   r:0.40, xp:35, d:5, beh:'turret', wind:.9,  rng:1.7, aggro:2.4},
 {k:'howler', n:'hurleur',            c:'#c4809a', hp:30, dmg:6,  spd:2.4, r:0.34, xp:20, d:3, beh:'howl',   wind:.5,  rng:1.0, aggro:12},
 {k:'bearer', n:'porteur de pavois',  c:'#8a9aa8', hp:70, dmg:14, spd:1.9, r:0.42, xp:34, d:4, beh:'chase',  wind:.6,  rng:1.2, aggro:9, shield:1},
 {k:'necro',  n:'nécromancien',       c:'#8f6fb0', hp:52, dmg:9,  spd:2.0, r:0.33, xp:44, d:6, beh:'summon', wind:1.1, rng:8.0, aggro:11, keep:5.5},
 {k:'ogre',   n:'ogre du puits',      c:'#a8763f', hp:110,dmg:30, spd:2.2, r:0.44, xp:48, d:6, beh:'chase',  wind:.75, rng:1.4, aggro:9, kb:3.5},
 {k:'forge',  n:'forgeron damné',     c:'#c06a3a', hp:88, dmg:24, spd:2.4, r:0.38, xp:52, d:7, beh:'chase',  wind:.55, rng:1.2, aggro:9, applies:'brulure'},
 {k:'wraith', n:'ombre affamée',      c:'#9d7fc4', hp:80, dmg:26, spd:2.7, r:0.35, xp:60, d:7, beh:'phase',  wind:.5,  rng:1.1, aggro:11, drain:true},
 {k:'bomber', n:'porteur de braise',  c:'#d0703a', hp:44, dmg:0,  spd:3.6, r:0.33, xp:38, d:7, beh:'bomber', wind:.6,  rng:1.2, aggro:10, burst:'feu', bdmg:40, brad:2.8},
 {k:'hound',  n:'limier des forges',  c:'#a8524a', hp:62, dmg:22, spd:4.0, r:0.33, xp:50, d:8, beh:'pack',   wind:.3,  rng:0.9, aggro:12},
 {k:'knight', n:'chevalier déchu',    c:'#8d93a8', hp:170,dmg:32, spd:2.3, r:0.40, xp:90, d:8, beh:'chase',  wind:.65, rng:1.4, aggro:10, guard:.55},
];
export const BOSS={
 3: {k:'jailer',n:'LE GEÔLIER',            c:'#d08a3a', hp:420, dmg:30, spd:2.4, r:0.60, xp:200, beh:'chase', wind:.7, rng:1.9, aggro:20, kb:4,
     txt:'Il traîne encore ses clefs. Aucune ne servira.'},
 6: {k:'arch',  n:'L\'ARCHIVISTE AVEUGLE', c:'#8f5f86', hp:640, dmg:26, spd:2.2, r:0.58, xp:420, beh:'caster',wind:.75,rng:9, aggro:24, keep:5, shot:'bolt', summons:true,
     txt:'Il lit vos os du bout des doigts.'},
 9: {k:'worm',  n:'LE ROI VER',            c:'#8fbc5a', hp:980, dmg:38, spd:3.0, r:0.70, xp:700, beh:'charge',wind:.5, rng:1.9, aggro:26, dash:12,
     txt:'La galerie entière est son corps.'},
 10:{k:'ossu',  n:'OSSUAIRE',              c:'#e0a44c', hp:1500,dmg:44, spd:2.6, r:0.80, xp:2000,beh:'boss10',wind:.6, rng:2.1, aggro:30, summons:true, final:true,
     txt:'Celui qui a scellé la porte se souvient de vous.'},
};

/* ---------------- ÉTATS ---------------- */
export const STATUS={
 poison:  {n:'POISON',   col:'#8fbc5a', dps:3.2,  desc:'perd de la vie lentement'},
 acide:   {n:'ACIDE',    col:'#7aa87c', dps:2.0,  def:-6, desc:'ronge l\'armure'},
 brulure: {n:'BRÛLURE',  col:'#e07a3a', dps:7.0,  desc:'brûle vite et fort'},
 saignee: {n:'SAIGNÉE',  col:'#c8503a', dps:5.0,  desc:'saigne à chaque pas'},
 etourdi: {n:'ÉTOURDI',  col:'#d0c060', freeze:1, desc:'immobilisé'},
 lent:    {n:'ALOURDI',  col:'#7b8fa8', spd:-1.6, desc:'déplacement réduit'},
 hate:    {n:'HÂTE',     col:'#8fd4c0', spd:2.0,  desc:'déplacement accéléré'},
 force:   {n:'FUREUR',   col:'#e0a44c', dmul:1.5, desc:'dégâts augmentés'},
 garde:   {n:'GARDE',    col:'#9fb4c4', dr:0.6,   desc:'dégâts subis réduits'},
 maudit:  {n:'MAUDIT',   col:'#a05a8f', def:-8,   desc:'protection amoindrie'},
 vision:  {n:'CLAIRVOYANCE',col:'#bfe0ff', desc:'la pierre ne cache plus rien'},
};

/* ---------------- CONSOMMABLES ---------------- */
export const PCOL=['écarlate','trouble','iridescente','vert-de-gris','fumeuse','laiteuse','ambrée','noire','pourpre'];
export const SNAME=['SETH ARANH','VUL MOR DEK','THIRAX','OB OB OB','ZENNU KHAR','LIMBUS ATRA','KA-RIN-KA'];
export const POTIONS=[
 {k:'heal',   n:'potion de soin',          e:'restaure 45 points de vie'},
 {k:'greater',n:'philtre de résurgence',   e:'restaure toute la vie'},
 {k:'might',  n:'potion de vigueur',       e:'fureur pendant 20 s'},
 {k:'haste',  n:'potion de hâte',          e:'déplacement accéléré 18 s'},
 {k:'vita',   n:'élixir de vitalité',      e:'+12 points de vie maximum'},
 {k:'sight',  n:'potion de clairvoyance',  e:'révèle tout le niveau'},
 {k:'venom',  n:'fiole de venin',          e:'vous empoisonne'},
 {k:'blind',  n:'potion trouble',          e:'étouffe la torche'},
 {k:'cure',   n:'antidote d\'apothicaire', e:'dissipe tous les états'},
];
export const SCROLLS=[
 {k:'ident',  n:'parchemin de révélation',  e:'identifie tout ce que vous portez'},
 {k:'uncurse',n:'parchemin de délivrance',  e:'brise les malédictions portées'},
 {k:'tele',   n:'parchemin de translation', e:'vous déplace au hasard'},
 {k:'map',    n:'parchemin de cartographie',e:'dessine le niveau'},
 {k:'fire',   n:'parchemin de flamme',      e:'embrase tout autour de vous'},
 {k:'terror', n:'parchemin d\'effroi',      e:'fait fuir ce qui vous entoure'},
 {k:'wrath',  n:'parchemin de courroux',    e:'foudroie les blessés'},
];

/* ---------------- GRAMMAIRE DU DONJON ----------------
   Chaque salle reçoit un rôle qui dicte son sol, ses habitants,
   son butin et sa phrase d'ambiance. */
export const ROOMS={
 commune:  {name:'',                   w:26, fill:null},
 sanctuaire:{minD:1, name:'Sanctuaire',        w:11, fill:null, sanct:true, always:true,
   line:'Le brasier bleu n\'a jamais cessé de brûler. Ici, rien n\'entre.'},
 ossuaire: {minD:1, name:'Ossuaire',           w:9,  fill:BONES, mobs:['skel','archer'], nmob:[3,5], loot:1,
   line:'Des os empilés jusqu\'au plafond. Certains bougent encore.'},
 citerne:  {minD:1, name:'Citerne noyée',      w:8,  fill:WATER, mobs:['bat','slime'], nmob:[3,4], loot:1,
   line:'L\'eau vous monte aux genoux. Quelque chose y glisse.'},
 biblio:   {minD:3, name:'Bibliothèque murée', w:7,  fill:null, shelf:true, mobs:['cult','necro'], nmob:[1,3], scroll:2,
   line:'Les reliures ont fondu. Les mots, non.'},
 autel:    {minD:2, name:'Autel de sang',      w:6,  fill:null, altar:true, mobs:['cult'], nmob:[1,2],
   line:'La rigole sous l\'autel n\'a jamais séché.'},
 champi:   {minD:2, name:'Champignonnière',    w:7,  fill:SPORE, mobs:['spore','slime'], nmob:[3,5], loot:1,
   line:'Les spores flottent comme de la neige tiède.'},
 geole:    {minD:3, name:'Geôle',              w:7,  fill:RUBBLE, mobs:['ghoul','wraith'], nmob:[2,3], corpse:true, loot:2,
   line:'Les portes ont été verrouillées de l\'intérieur.'},
 forge:    {minD:6, name:'Forge éteinte',      w:6,  fill:null, brazier:true, mobs:['forge','statue'], nmob:[2,3], weapon:true,
   line:'Les enclumes sont tièdes. Personne n\'a soufflé le feu.'},
 nid:      {minD:1, name:'Nid',                w:7,  fill:RUBBLE, mobs:['rat','warg','hound'], nmob:[5,8], loot:1,
   line:'Le sol est jonché de restes mâchés.'},
 tresor:   {minD:4, name:'Réserve scellée',    w:4,  fill:null, mobs:['statue'], nmob:[2,2], loot:3, gold:true,
   line:'Quelqu\'un a mis beaucoup de soin à cacher ceci.'},
 chapelle: {minD:4, name:'Chapelle basse',     w:5,  fill:null, brazier:true, mobs:['spec','wraith'], nmob:[2,3], loot:1,
   line:'On priait ici. On a arrêté.'},
};
/* Inscriptions au sol — l'ancrage narratif */
export const INSCRIPT=[
 'ILS ONT MURÉ LA PORTE DE L\'INTÉRIEUR',
 'NE COMPTE PAS LES MARCHES',
 'LA LUMIÈRE ATTIRE CE QUI NE VOIT PAS',
 'SEPT SONT DESCENDUS · SEPT SONT RESTÉS',
 'IL DORT SOUS LA DIXIÈME',
 'CE QUI SAIGNE PEUT MOURIR',
 'JE NE ME SOUVIENS PLUS DU CIEL',
 'ON NE REMONTE PAS AVEC SON OR',
 'PRIEZ EN SILENCE · IL ENTEND',
 'MON FRÈRE EST DANS LE MUR',
];
export const EPITAPH=[
 {n:'Aldric le Bref',  t:'« Je croyais qu\'il n\'y en avait que trois. »'},
 {n:'Sœur Vantiane',   t:'« La torche s\'est éteinte au sixième. »'},
 {n:'Ostyn du Fossé',  t:'« Ne prends pas la couronne. »'},
 {n:'le porteur d\'eau',t:'« Elle m\'a appelé par mon nom. »'},
 {n:'Rhun Trois-Doigts',t:'« J\'ai laissé la lance derrière moi. Bêtise. »'},
 {n:'un homme sans nom',t:'« ——— » (le reste est illisible)'},
];

/* ==========================================================================
   ÉTAT
   ========================================================================== */
export let G=null;
export const DT=1/60;

export function newGame(seedStr){
  const seed=seedStr?hashSeed(seedStr):(Math.random()*4294967295)>>>0;
  RNG=mulberry32(seed);
  const pc=shuffle(PCOL.slice()), sn=shuffle(SNAME.slice());
  G={
    seed, seedStr:seedStr||('#'+seed.toString(36).toUpperCase()),
    depth:1, time:0, gold:0, kills:0, dead:false, won:false, paused:false,
    p:{x:0,y:0, vx:0,vy:0, fx:1,fy:0, hp:85,mhp:85, base:{atk:0,def:3,spd:4.6},
       atkT:0, hurtT:0, dashT:0, invT:0, lastHit:99, torch:100, torchMax:100,
       st:{}, bf:[], level:1, xp:0, next:26},
    weapon:null, armor:null, ring:null, amulet:null, bag:[],
    spells:[], cool:[], pass:[], zones:[], orbit:false, orbT:0, orbP:null,
    known:{}, pcol:{}, sname:{},
    map:null, seen:null, vis:null, tint:null, rooms:[],
    mobs:[], items:[], shots:[], parts:[], marks:[], lights:[],
    log:[], shake:0, flash:0, hurtFlash:0,
    stair:{x:0,y:0}, st:strataOf(1),
  };
  POTIONS.forEach((p,i)=>G.pcol[p.k]=pc[i%pc.length]);
  SCROLLS.forEach((s,i)=>G.sname[s.k]=sn[i%sn.length]);
  equip(decorate({t:'weapon',...WEAPONS[1], rar:0, bless:0, known:true}));
  equip(decorate({t:'armor',...ARMORS[0], rar:0, bless:0, known:true}));
  G.bag.push(mkPotion('heal')); G.known.heal=1;
  G.bag.push(mkPotion('heal'));
  buildLevel();
  say('Vous descendez dans la première crypte.','amb','hi');
  say('La torche tient. Elle ne tiendra pas toujours.','amb');
}
export const mkPotion=k=>({t:'potion',...POTIONS.find(p=>p.k===k)});
export const mkScroll=k=>({t:'scroll',...SCROLLS.find(s=>s.k===k)});

/* ==========================================================================
   GÉNÉRATION — BSP puis attribution de RÔLES aux salles
   ========================================================================== */
export function buildLevel(){
  const d=G.depth; G.st=strataOf(d);
  const m=new Uint8Array(MW*MH);
  const leaves=[];
  (function split(n,dep){
    const min=8;
    if(dep>4||(n.w<min*2&&n.h<min*2)){leaves.push(n);return;}
    const horiz=n.w<n.h?true:(n.h<n.w?false:RNG()<.5);
    if(horiz){ if(n.h<min*2){leaves.push(n);return;} const c=rr(min,n.h-min);
      split({x:n.x,y:n.y,w:n.w,h:c},dep+1); split({x:n.x,y:n.y+c,w:n.w,h:n.h-c},dep+1); }
    else{ if(n.w<min*2){leaves.push(n);return;} const c=rr(min,n.w-min);
      split({x:n.x,y:n.y,w:c,h:n.h},dep+1); split({x:n.x+c,y:n.y,w:n.w-c,h:n.h},dep+1); }
  })({x:2,y:2,w:MW-4,h:MH-4},0);

  const rooms=[];
  for(const L of leaves){
    const w=rr(5,Math.max(5,L.w-2)), h=rr(5,Math.max(5,L.h-2));
    const x=L.x+rr(1,Math.max(1,L.w-w-1)), y=L.y+rr(1,Math.max(1,L.h-h-1));
    const R={x,y,w,h,cx:x+(w>>1),cy:y+(h>>1),role:'commune'};
    rooms.push(R);
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++) m[j*MW+i]=FLOOR;
  }
  for(let i=1;i<rooms.length;i++){
    const a=rooms[i-1], b=rooms[i];
    if(RNG()<.5){ hall(m,a.cx,b.cx,a.cy,1); hall(m,a.cy,b.cy,b.cx,0); }
    else       { hall(m,a.cy,b.cy,a.cx,0); hall(m,a.cx,b.cx,b.cy,1); }
  }
  for(let k=0;k<3&&rooms.length>3;k++){
    const a=pick(rooms), b=pick(rooms);
    hall(m,a.cx,b.cx,a.cy,1); hall(m,a.cy,b.cy,b.cx,0);
  }

  G.map=m; G.seen=new Uint8Array(MW*MH); G.vis=new Uint8Array(MW*MH);
  G.tint=new Uint8Array(MW*MH);
  G.mobs=[]; G.items=[]; G.shots=[]; G.parts=[]; G.marks=[]; G.lights=[]; G.rooms=rooms;

  /* --- entrée et escalier aux deux extrémités --- */
  const start=rooms[0], last=rooms[rooms.length-1];
  G.p.x=start.cx+.5; G.p.y=start.cy+.5;
  G.stair={x:last.cx,y:last.cy}; m[last.cy*MW+last.cx]=STAIR;
  G.lights.push({x:last.cx+.5,y:last.cy+.5,r:6.5,i:.75,fire:1,stair:1});

  /* --- attribution des rôles --- */
  const bag=[];
  for(const k in ROOMS){ if(k==='commune') continue;
    const R=ROOMS[k]; if((R.minD||1)>d) continue;
    for(let i=0;i<Math.max(1,Math.round(R.w/3));i++) bag.push(k); }
  shuffle(bag);
  const nThemed=clamp(2+Math.floor(d/2.5),2,Math.max(2,rooms.length-2));
  const idx=shuffle(rooms.map((_,i)=>i).filter(i=>i!==0&&i!==rooms.length-1)).slice(0,nThemed);
  const used={};
  /* un sanctuaire par niveau, garanti, jamais collé au départ */
  {
    const cand=rooms.map((_,i)=>i).filter(i=>i!==0&&i!==rooms.length-1&&!idx.includes(i));
    const si = cand.length ? pick(cand) : (idx.length?idx.pop():1);
    rooms[si].role='sanctuaire'; used.sanctuaire=1;
  }
  for(const i of idx){
    let role=bag.pop()||'nid'; let guard=0;
    while(used[role]&&guard++<8) role=bag.pop()||'nid';
    used[role]=1; rooms[i].role=role;
  }
  if(BOSS[d]) last.role='gardien';

  for(const R of rooms) dressRoom(R,m,d);
  /* piliers et tombeaux : du relief, et surtout un abri contre les tirs */
  for(const R of rooms){ if(R.w<7||R.h<7||R.role==='biblio') continue;
    const put=(x,y,t)=>{ if(m[y*MW+x]===WALL||m[y*MW+x]===STAIR||m[y*MW+x]===BRAZIER||m[y*MW+x]===ALTAR) return;
      if(Math.hypot(x-R.cx,y-R.cy)<1.6||Math.hypot(x+.5-G.p.x,y+.5-G.p.y)<1.5) return; if(R===last&&Math.hypot(x-last.cx,y-last.cy)<2.5) return;
      if(G.items.some(o=>(o.x|0)===x&&(o.y|0)===y)||G.mobs.some(o=>Math.hypot(o.x-x-.5,o.y-y-.5)<1)) return; m[y*MW+x]=t; };
    if(R.role!=='sanctuaire'&&R.role!=='commune'||RNG()<.8){ const a=2,b=R.w-3,c=R.h-3; for(const [x,y] of [[a,a],[b,a],[a,c],[b,c]]) put(R.x+x,R.y+y,PILIER);
      if(R.w>=11){ const x=R.x+(R.w>>1); put(x,R.y+a,PILIER); put(x,R.y+c,PILIER); } if(R.h>=11){ const y=R.y+(R.h>>1); put(R.x+a,y,PILIER); put(R.x+b,y,PILIER); } }
    if(R.role!=='sanctuaire'&&R!==rooms[0]) for(let k=rr(0,2);k>0;k--) put(R.x+rr(3,R.w-4),R.y+rr(3,R.h-4),TOMBE); }
  /* --- la trace de la partie précédente --- */
  placeGhostCorpse(m,d,rooms);
  ensureReachable(m,start,last);

  /* --- décor de fond --- */
  for(const R of rooms){ if(R.role!=='commune') continue;
    if(RNG()<.4) for(let k=rr(1,5);k>0;k--){
      const x=R.x+rnd(R.w), y=R.y+rnd(R.h);
      if(m[y*MW+x]===FLOOR) m[y*MW+x]=RUBBLE; }
    if(RNG()<.10){ const x=R.x+rnd(R.w),y=R.y+rnd(R.h);
      if(m[y*MW+x]===FLOOR){ m[y*MW+x]=BRAZIER; G.lights.push({x:x+.5,y:y+.5,r:5.5,i:.9,fire:1}); } }
  }
  /* --- occlusion et normales : la carte est FIGÉE à partir d'ici --------
     Cuite une seule fois, pour tout le niveau. Les bibliothèques occultent,
     les murs percés par ensureReachable sont pris en compte. Le coût par
     image ne monte pas : il descend, puisque la passe temps réel disparaît. */

  /* --- errants --- */
  const pool=BEAST.filter(b=>b.d<=d+1&&b.d>=d-4);
  const wander=rr(16,22)+Math.floor(d*3.2);
  for(let i=0;i<wander;i++){
    const R=rooms[rr(1,rooms.length-1)];
    const x=R.x+rnd(R.w)+.5, y=R.y+rnd(R.h)+.5;
    if(SOLID[m[(y|0)*MW+(x|0)]]) continue;
    if(Math.hypot(x-G.p.x,y-G.p.y)<8) continue;
    const proto=pick(pool.length?pool:BEAST.slice(0,3));
    const packN = (proto.beh==='swarm'||proto.beh==='pack') ? rr(3,5) : (RNG()<.45?rr(2,3):1);
    for(let k=0;k<packN;k++){
      const ox=x+rf(-1.4,1.4), oy=y+rf(-1.4,1.4);
      if(SOLID[m[(oy|0)*MW+(ox|0)]]||inSanct(ox,oy)) continue;
      spawnMob(proto,ox,oy);
    }
  }
  /* --- meutes endormies : une salle sur deux est déjà pleine --- */
  const fretin=pool.filter(b=>['swarm','chase','erratic','pack'].includes(b.beh)&&b.hp<70&&!b.shield);
  for(const R of rooms){ if(R===rooms[0]||R.role==='sanctuaire'||RNG()>.6||!fretin.length) continue; const p0=pick(fretin), n=Math.round((rr(5,8)+d*.6)*Math.min(1,FOULE.max/100));
    const cx=R.x+rf(1,R.w-1), cy=R.y+rf(1,R.h-1); for(let k=0;k<n;k++){ const x=cx+rf(-2,2), y=cy+rf(-2,2); if(SOLID[m[(y|0)*MW+(x|0)]]||inSanct(x,y)||Math.hypot(x-G.p.x,y-G.p.y)<8) continue; spawnMob(p0,x,y,false,true); } }
  G.nuee={etat:'calme',t:d===1?14:8,num:0,T:null,vifs:0,reste:0,total:0}; G.flux=null; G._fs=-1;
  /* --- butin errant --- */
  for(let i=0;i<rr(3,5)+Math.floor(d/3);i++){
    const R=pick(rooms); const x=R.x+rnd(R.w)+.5, y=R.y+rnd(R.h)+.5;
    if(SOLID[m[(y|0)*MW+(x|0)]]) continue;
    dropItem(rollItem(d),x,y);
  }
  /* --- inscriptions --- */
  for(let i=0;i<rr(2,3);i++){
    const R=pick(rooms); const x=R.x+rnd(R.w), y=R.y+rnd(R.h);
    if(m[y*MW+x]!==FLOOR) continue;
    G.marks.push({x:x+.5,y:y+.5,txt:pick(INSCRIPT),shown:false});
  }
  /* --- gardien --- */
  if(BOSS[d]){
    const B=BOSS[d];
    spawnMob(B,last.cx+.5,last.cy-2.2,true);
  }
  /* rien ne reste encastré dans un pilier ou un mur percé */
  for(const e of G.items) if(solidAt(e.x,e.y)) unstick(e);
  for(const e of G.mobs) if(solidAt(e.x,e.y)) unstick(e);
  computeFOV();
  emit('level');
}

/* garantit que l'escalier reste atteignable après l'ameublement des salles */
export function ensureReachable(m,start,last){
  const reach=()=>{
    const seen=new Uint8Array(MW*MH);
    const q=[start.cy*MW+start.cx]; seen[q[0]]=1;
    while(q.length){ const c=q.pop(), x=c%MW, y=(c/MW)|0;
      for(let k=0;k<4;k++){
        const nx=x+(k===0?1:k===1?-1:0), ny=y+(k===2?1:k===3?-1:0);
        if(nx<1||ny<1||nx>=MW-1||ny>=MH-1) continue;
        const id=ny*MW+nx; if(seen[id]||SOLID[m[id]]) continue;
        seen[id]=1; q.push(id); } }
    return seen[last.cy*MW+last.cx]===1;
  };
  if(reach()) return;
  for(let i=0;i<m.length;i++) if(m[i]===SHELF||m[i]===TOMBE||m[i]===PILIER) m[i]=FLOOR;   // les rayonnages sont les premiers coupables
  if(reach()) return;
  hall(m,start.cx,last.cx,start.cy,1); hall(m,start.cy,last.cy,last.cx,0);
}
export function hall(m,a,b,fix,horiz){
  const s=Math.min(a,b), e=Math.max(a,b);
  for(let i=s;i<=e;i++){
    const x=horiz?i:fix, y=horiz?fix:i;
    if(x>1&&y>1&&x<MW-2&&y<MH-2&&m[y*MW+x]===WALL) m[y*MW+x]=FLOOR;
  }
}

/* --- meuble une salle selon son rôle --- */
export function dressRoom(R,m,d){
  const T=ROOMS[R.role]; if(!T) return;
  const cells=[];
  for(let j=R.y;j<R.y+R.h;j++)for(let i=R.x;i<R.x+R.w;i++)
    if(m[j*MW+i]===FLOOR) cells.push([i,j]);
  if(!cells.length) return;

  if(T.fill!=null){
    for(const [i,j] of cells){
      const edge=(i===R.x||j===R.y||i===R.x+R.w-1||j===R.y+R.h-1);
      if(RNG()< (edge?.45:.72)) m[j*MW+i]=T.fill;
    }
  }
  if(T.shelf){ for(const [i,j] of cells){
    if((i-R.x)%3===1 && j>R.y && j<R.y+R.h-1 && RNG()<.7) m[j*MW+i]=SHELF; } }
  if(T.sanct){
    G.sanct={x:R.x-0.4,y:R.y-0.4,w:R.w+0.8,h:R.h+0.8,cx:R.cx+.5,cy:R.cy+.5};
    m[R.cy*MW+R.cx]=BRAZIER;
    G.lights.push({x:R.cx+.5,y:R.cy+.5,r:8.5,i:1.0,col:'#7fb8c4',sanct:1});
    for(const [i,j] of cells) if(m[j*MW+i]===FLOOR && RNG()<.10) m[j*MW+i]=RUBBLE;
    dropItem(RNG()<.5?mkPotion('heal'):{t:'torch',n:'torche de suif',e:'ravive la flamme'},R.cx+.9,R.cy+.3);
  }
  if(T.altar){ m[R.cy*MW+R.cx]=ALTAR; G.lights.push({x:R.cx+.5,y:R.cy+.5,r:4.5,i:.7,col:'#c8503a'}); }
  if(T.brazier){ for(let k=0;k<2;k++){ const [i,j]=pick(cells);
    if(m[j*MW+i]===FLOOR){ m[j*MW+i]=BRAZIER; G.lights.push({x:i+.5,y:j+.5,r:6,i:1,fire:1}); } } }

  if(T.mobs){
    const n=rr(T.nmob[0],T.nmob[1]);
    for(let k=0;k<n;k++){
      const [i,j]=pick(cells);
      if(SOLID[m[j*MW+i]]) continue;
      const ok=T.mobs.map(k2=>BEAST.find(b=>b.k===k2)).filter(b=>b&&b.d<=G.depth+1);
      const fb=BEAST.filter(b=>b.d<=G.depth+1&&b.d>=G.depth-3);
      const proto=ok.length?pick(ok):(fb.length?pick(fb):BEAST[0]);
      spawnMob(proto,i+.5,j+.5);
    }
  }
  const put=(it)=>{ const [i,j]=pick(cells); if(!SOLID[m[j*MW+i]]) dropItem(it,i+.5,j+.5); };
  for(let k=0;k<(T.loot||0);k++) put(rollItem(d+1));
  for(let k=0;k<(T.scroll||0);k++) put({...mkScroll(pick(SCROLLS).k)});
  if(T.weapon) put(rollWeapon(d+2));
  if(T.gold) put({t:'gold',n:'coffre éventré',amt:rr(60,140)+d*22});
  if(T.corpse){
    const [i,j]=pick(cells); const e=pick(EPITAPH);
    G.marks.push({x:i+.5,y:j+.5,txt:e.t,name:e.n,corpse:true,shown:false});
    dropItem(rollItem(d+2),i+.5,j+.5);
    dropItem(RNG()<.5?rollWeapon(d+1):rollArmor(d+1),i+.9,j+.4);
  }
  if(T.line) R.line=T.line;
  R.label=T.name;
}

/* Le cadavre de votre partie précédente vous attend à l'étage où vous êtes tombé,
   avec l'arme que vous teniez. Une run n'efface plus la précédente. */
export function placeGhostCorpse(m,d,rooms){
  let t=null;
  try{ t=loadTombs()[0]; }catch(e){ return; }
  if(!t||t.w||t.d!==d||G._ghostDone) return;
  let x=t.x, y=t.y;
  if(x<1||y<1||x>=MW-1||y>=MH-1||SOLID[m[y*MW+x]]){
    const R=pick(rooms.slice(1)); x=R.cx; y=R.cy;
    if(SOLID[m[y*MW+x]]) return;
  }
  G._ghostDone=1;
  G.marks.push({x:x+.5,y:y+.5,ghost:true,corpse:true,shown:false,
    name:'Vous, la fois d\'avant',
    txt:'rang '+t.lv+' · '+t.k+' mises à mort · '+(t.c||'tombé ici')});
  G.lights.push({x:x+.5,y:y+.5,r:4.2,i:.55,col:'#9d7fc4'});
  if(t.wp){
    const w={...t.wp, known:true, rar:t.wp.r||0, bless:0};
    if(!w.spells) w.spells=(FAM[WFAM[w.id]||'lame']||FAM.lame).slice(0,(w.rar||0)+1);
    dropItem(w, x+.5, y+.5);
    G.items[G.items.length-1].relic=1;
  }
  dropItem({t:'gold',n:'votre bourse',amt:60+d*25}, x+.9, y+.4);
}

/* ---------------- butin ---------------- */
export function blessRoll(d){
  const r=RNG();
  if(r<.14) return -1;                    // maudit
  if(r<.14+.10+d*.004) return 1;          // béni
  return 0;
}
export function rollWeapon(d){
  const c=WEAPONS.filter(w=>w.d<=d+1&&w.d>=d-4);
  return decorate({t:'weapon',...pick(c.length?c:WEAPONS.slice(0,3)),rar:rarRoll(d),bless:blessRoll(d),known:false});
}
export function rollArmor(d){
  const c=ARMORS.filter(w=>w.d<=d+1&&w.d>=d-4);
  return decorate({t:'armor',...pick(c.length?c:ARMORS.slice(0,2)),rar:rarRoll(d),bless:blessRoll(d),known:false});
}
export function rollItem(d){
  const r=RNG();
  if(r<.28){ const w=[POTIONS[0],POTIONS[0],POTIONS[0],POTIONS[1],POTIONS[2],POTIONS[3],
    POTIONS[4],POTIONS[5],POTIONS[6],POTIONS[7],POTIONS[8]]; return {t:'potion',...pick(w)}; }
  if(r<.48) return {t:'scroll',...pick(SCROLLS)};
  if(r<.58) return {t:'torch',n:'torche de suif',e:'ravive la flamme'};
  if(r<.70) return rollWeapon(d);
  if(r<.82) return rollArmor(d);
  if(r<.89) return rollRing(d);
  if(r<.95) return rollAmulet(d);
  return {t:'gold',n:'bourse',amt:rr(14,38)+d*7};
}
export function dropItem(it,x,y){ G.items.push({...it,x,y,bob:RNG()*6}); }

/* ---------------- créatures ---------------- */
export function spawnMob(proto,x,y,boss,vm){
  const d=G.depth, tier=proto.d||1;
  const k=boss?1.45:(1.1+Math.max(0,d-tier)*0.26);
  const m={...proto, x, y, vx:0, vy:0, boss:!!boss,
    hp:Math.round(proto.hp*k), mhp:Math.round(proto.hp*k),
    dmg:Math.round(proto.dmg*(boss?1.3:(1.3+Math.max(0,d-tier)*0.20))),
    state:'idle', t:0, wt:0, cd:0, aggroed:false, ph:RNG()*7, flash:0,
    st:{}, kbx:0, kby:0, fear:0, hitset:null, gen:0};
  if(vm){ m.vm=1; m.hp=m.mhp=Math.max(4,Math.round(m.hp*.42)); m.dmg=Math.max(4,Math.round(m.dmg*.85)); m.r*=.86; m.xp=Math.max(.3,Math.round(m.xp*.1*10)/10); m.spd*=rf(.92,1.16); }
  G.mobs.push(m); return m;
}

/* ==========================================================================
   CHAMP DE VISION
   ========================================================================== */
export function computeFOV(){
  const R=Math.max(2.2, lightRadius());
  G.vis.fill(0);
  const px=G.p.x, py=G.p.y, cx0=px|0, cy0=py|0;
  G.vis[cy0*MW+cx0]=1; G.seen[cy0*MW+cx0]=1;
  const N=200;
  for(let a=0;a<N;a++){
    const ang=a/N*6.2832, dx=Math.cos(ang)*0.42, dy=Math.sin(ang)*0.42;
    let x=px, y=py;
    for(let i=0;i<R*2.4;i++){
      x+=dx; y+=dy;
      const ix=x|0, iy=y|0;
      if(ix<0||iy<0||ix>=MW||iy>=MH) break;
      G.vis[iy*MW+ix]=1; G.seen[iy*MW+ix]=1;
      if(OPAQUE[G.map[iy*MW+ix]]) break;
    }
  }
  // sources fixes : on voit ce qu'elles éclairent si on les voit
  for(const L of G.lights){
    if(!G.vis[(L.y|0)*MW+(L.x|0)]) continue;
    for(let a=0;a<60;a++){
      const ang=a/60*6.2832, dx=Math.cos(ang)*.5, dy=Math.sin(ang)*.5;
      let x=L.x,y=L.y;
      for(let i=0;i<L.r*2;i++){ x+=dx;y+=dy; const ix=x|0,iy=y|0;
        if(ix<0||iy<0||ix>=MW||iy>=MH)break;
        G.vis[iy*MW+ix]=1; G.seen[iy*MW+ix]=1;
        if(OPAQUE[G.map[iy*MW+ix]])break; }
    }
  }
  if(G.p.st.vision) G.seen.fill(1);
}
export function lightRadius(){
  const t=G.p.torch/G.p.torchMax;
  return 2.3 + t*5.6 + (G.p.base.light||0);
}

/* ==========================================================================
   COLLISION
   ========================================================================== */
export const solidAt=(x,y)=>{
  const ix=x|0, iy=y|0;
  if(ix<0||iy<0||ix>=MW||iy>=MH) return true;
  return !!SOLID[G.map[iy*MW+ix]];
};
export function inSanct(x,y){
  const S=G.sanct; if(!S) return false;
  return x>=S.x&&x<=S.x+S.w&&y>=S.y&&y<=S.y+S.h;
}
export function moveEnt(e,dx,dy,r,ghost){
  if(e!==G.p && G.sanct && inSanct(e.x+dx,e.y+dy) && !inSanct(e.x,e.y)) return false;
  if(ghost){
    e.x=clamp(e.x+dx,1,MW-2); e.y=clamp(e.y+dy,1,MH-2); return;
  }
  /* on ne teste que le bord AVANT : un corps déjà encastré peut toujours ressortir */
  if(dx){
    const s=Math.sign(dx), nx=e.x+dx, lead=nx+s*r;
    if(!solidAt(lead,e.y)&&!solidAt(lead,e.y-r*.72)&&!solidAt(lead,e.y+r*.72)) e.x=nx;
  }
  if(dy){
    const s=Math.sign(dy), ny=e.y+dy, lead=ny+s*r;
    if(!solidAt(e.x,lead)&&!solidAt(e.x-r*.72,lead)&&!solidAt(e.x+r*.72,lead)) e.y=ny;
  }
  e.x=clamp(e.x,1,MW-2); e.y=clamp(e.y,1,MH-2);
  /* filet de sécurité : jamais encastré dans un bloc */
  if(solidAt(e.x,e.y)) unstick(e);
}
export function unstick(e){
  let best=null,bd=1e9;
  const cx0=e.x|0, cy0=e.y|0;
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    const x=cx0+i+.5, y=cy0+j+.5;
    if(solidAt(x,y)) continue;
    const d=(x-e.x)*(x-e.x)+(y-e.y)*(y-e.y);
    if(d<bd){bd=d;best=[x,y];}
  }
  if(best){ e.x=best[0]; e.y=best[1]; }
}
export const tileAt=(x,y)=>G.map[(y|0)*MW+(x|0)];

/* ==========================================================================
   ÉTATS (statuts)
   ========================================================================== */
export function addStatus(ent,key,dur){
  const cur=ent.st[key]||0;
  ent.st[key]=Math.max(cur,dur);
  if(ent===G.p && !cur) say(STATUS[key].n.toLowerCase()+' — '+STATUS[key].desc,'self','bad');
}
export function tickStatus(ent,dt){
  for(const k in ent.st){
    ent.st[k]-=dt;
    if(ent.st[k]<=0){ delete ent.st[k]; continue; }
    const S=STATUS[k];
    if(S.dps){
      if(ent===G.p) hurtPlayer(S.dps*dt, k, true);
      else hurtMob(ent, S.dps*dt, true);
    }
  }
}
export function statSum(ent,field){
  let v=0; for(const k in ent.st){ const S=STATUS[k]; if(S[field]) v+=S[field]; } return v;
}
export const frozen=ent=>!!ent.st.etourdi;
/* Suspend le temps un instant : c'est ce qui donne du poids à un coup. */
export function hitstop(t){ G.hstop=Math.max(G.hstop||0,t); }

/* ==========================================================================
   STATISTIQUES DÉRIVÉES
   ========================================================================== */
export function bmul(it){ return it.bless>0?1.25:it.bless<0?0.6:1; }
export function ringHP(){ return G.ring?Math.round(G.ring.hp*bmul(G.ring)):0; }
export function playerDmg(){
  const w=G.weapon;
  let d=(w?w.dmg*bmul(w):5) + G.p.level*1.6;
  d*= (G.p.st.force?STATUS.force.dmul:1);
  d*= bf('dmg',1); d*= (G.p.base.atkMul||1);
  if(hasPass('sang')) d*= 1 + (1-G.p.hp/G.p.mhp)*0.55;
  return d;
}
export function playerDef(){
  let d=G.p.base.def + (G.armor?G.armor.def*bmul(G.armor):0) + G.p.level*0.7;
  d+=statSum(G.p,'def'); d+=passStat('def');
  if(G.amulet) d+=G.amulet.def*bmul(G.amulet);
  return Math.max(0,d);
}
export function playerSpd(){
  let s=G.p.base.spd + (G.armor&&G.armor.spd?G.armor.spd*(G.armor.bless<0?2:1):0);
  s+=statSum(G.p,'spd'); s+=passStat('spd'); s*=bf('spd',1);
  if(tileAt(G.p.x,G.p.y)===WATER) s*=0.62;
  return Math.max(1.2,s);
}
export function attackCd(){ const w=G.weapon;
  return (w?w.cd:.5)*(w&&w.bless<0?1.35:1)*passMul('haste',1)*bf('hastecd',1)*(G.p.base.haste||1); }

/* ==========================================================================
   BOUCLE
   ========================================================================== */
export function step(dt){
  const P=G.p;
  G.time+=dt;
  tickStatus(P,dt);

  /* --- torche --- */
  P.torch=Math.max(0,P.torch - dt*(0.62 + G.depth*0.035)*passMul('torch',1)*(G.p.base.torch||1));
  if(P.torch<=0 && !P._dark){ P._dark=true; say('La torche meurt. Il ne reste que deux pas de clarté.','self','bad'); }
  if(P.torch>0) P._dark=false;

  /* --- entrée --- */
  let mx=INPUT.mx, my=INPUT.my;
  const mag=Math.hypot(mx,my);
  if(mag>1){ mx/=mag; my/=mag; }
  P.lastHit+=dt; P.atkT-=dt; P.hurtT-=dt; P.invT-=dt;
  for(let i=0;i<G.cool.length;i++) G.cool[i]=Math.max(0,G.cool[i]-dt);
  stepBuffs(dt); stepPassives(dt); stepZones(dt); stepPressure(dt);
  if(G.vol!==undefined) G.vol=Math.min(P.mhp*.05,G.vol+P.mhp*.018*dt);
  if(G.p.base.regen) healP(G.p.base.regen*dt);
  /* --- le sanctuaire : on y souffle --- */
  const wasIn=G.inS;
  G.inS=inSanct(G.p.x,G.p.y);
  if(G.inS){
    healP(3.2*dt);
    G.p.torch=Math.min(G.p.torchMax,G.p.torch+9*dt);
    if(!wasIn){ say('Le brasier bleu vous réchauffe. Rien ne peut entrer ici.','self','good');
      G.flash=Math.max(G.flash,.18); }
  } else if(wasIn){
    say('Vous quittez le sanctuaire.','amb');
  }

  P.rollCd=Math.max(0,(P.rollCd||0)-dt);
  if(P.dashT>0){
    P.dashT-=dt;
    moveEnt(P,P.dvx*dt,P.dvy*dt,0.32,false);
    if(!P._roll) dashDamage(dt);
    if(P.dashT<=0) P._roll=false;
  } else if(!frozen(P)){
    const s=playerSpd();
    if(mag>0.12){ P.fx=mx; P.fy=my; }
    moveEnt(P,mx*s*dt,my*s*dt,0.32,false);
  }

  /* --- régénération hors combat --- */
  if(P.lastHit>5 && P.hp<P.mhp) P.hp=Math.min(P.mhp,P.hp+dt*2.2*(G.armor&&G.armor.regen?1+G.armor.regen:1));

  /* --- sol actif --- */
  const t=tileAt(P.x,P.y);
  if(t===SPORE && RNG()<dt*0.9) addStatus(P,'poison',4);
  if(t===STAIR){ if(!G._onStair){ G._onStair=true; } } else G._onStair=false;

  /* --- attaque automatique --- */
  if(P.atkT<=0) autoAttack();

  /* --- objets au sol --- */
  for(let i=G.items.length-1;i>=0;i--){
    const it=G.items[i];
    if(it.cool>0){ it.cool-=dt; continue; }
    if(Math.hypot(it.x-P.x,it.y-P.y)<0.62 && takeItem(it)) G.items.splice(i,1);
  }
  /* --- inscriptions --- */
  for(const mk of G.marks){
    if(mk.shown) continue;
    if(Math.hypot(mk.x-P.x,mk.y-P.y)<1.5){
      mk.shown=true;
      if(mk.corpse) say('Corps de '+mk.name+'. '+mk.txt,'amb','hi');
      else say('Gravé dans la dalle : « '+mk.txt+' »','amb');
    }
  }
  /* --- salle courante --- */
  const R=roomAt(P.x,P.y);
  if(R!==G._room){ G._room=R;
    if(R&&R.label){ showRoom(R.label); if(R.line&&!R._said){R._said=1; say(R.line,'amb');} } }

  /* --- entités --- */
  majFlux(); stepNuee(dt); voisinage();
  for(const m of G.mobs) stepMob(m,dt);
  G.mobs=G.mobs.filter(m=>{ if(m.hp>0) return true; if(!m._d){m._d=1;onDeath(m);} return false; });
  stepShots(dt);
  stepParts(dt);

  computeFOV();

  G.shake=Math.max(0,G.shake-dt*4.5);
  G.flash=Math.max(0,G.flash-dt*6);
  G.hurtFlash=Math.max(0,G.hurtFlash-dt*2.2);
  if(P.hp<=0&&!G.dead) die(P.killer||'les ténèbres');
  hud();
}
export function roomAt(x,y){
  for(const R of G.rooms) if(x>=R.x&&y>=R.y&&x<R.x+R.w&&y<R.y+R.h) return R;
  return null;
}

/* ==========================================================================
   ATTAQUE DU JOUEUR — la GÉOMÉTRIE vient de l'arme
   ========================================================================== */
export function autoAttack(){
  const P=G.p, w=G.weapon; if(!w||frozen(P)) return;
  let best=null,bd=1e9;
  for(const m of G.mobs){
    const dx=m.x-P.x, dy=m.y-P.y, d=Math.hypot(dx,dy);
    if(d>w.rng+m.r) continue;
    const ang=Math.abs(angDiff(Math.atan2(dy,dx),Math.atan2(P.fy,P.fx)));
    if(ang>w.arc) continue;
    if(d<bd){bd=d;best=m;}
  }
  if(!best) return;
  swing();
}
export function angDiff(a,b){ let d=a-b; while(d>Math.PI)d-=6.2832; while(d<-Math.PI)d+=6.2832; return d; }

export function swing(){
  const P=G.p, w=G.weapon;
  P.atkT=attackCd();
  P.swingT=0.16; P.swingDir=Math.atan2(P.fy,P.fx); emit('swing',w);
  const list=[];
  for(const m of G.mobs){
    const dx=m.x-P.x, dy=m.y-P.y, d=Math.hypot(dx,dy);
    if(d>w.rng+m.r) continue;
    if(Math.abs(angDiff(Math.atan2(dy,dx),P.swingDir))>w.arc) continue;
    m._d2=d; list.push(m);
  }
  list.sort((a,b)=>a._d2-b._d2); if(!w.pierce&&w.arc<0.8) list.length=Math.min(list.length,3);
  if(!list.length) return;
  for(const m of list) hitMob(m,w);
  if(w.wild && RNG()<w.wild){
    hurtPlayer(playerDmg()*0.3,'votre propre fléau');
    say('Le fléau vous revient dessus.','self','bad');
  }
}
export function hitMob(m,w){
  const P=G.p;
  let dmg=playerDmg();
  let crit=false;
  const fromBehind = w.back && (m.fx!==undefined) &&
    (angDiff(Math.atan2(P.y-m.y,P.x-m.x), Math.atan2(m.fy||0,m.fx||1))|0, backAngle(m,P));
  if(w.back && backAngle(m,P)) { dmg*=w.back; crit=true; }
  else if(w.crit && RNG()<w.crit){ dmg*=2.1; crit=true; }
  if(m.guard && facingPlayer(m)) dmg*=(1-m.guard);
  dmg=Math.round(dmg);
  hurtMob(m,dmg,false,P.x,P.y);
  popNum(m.x,m.y,dmg,crit?'#ffe08a':'#f0f0f0',crit?1.35:1);
  emit('hit',m,dmg,crit);
  if(crit){ G.shake=Math.max(G.shake,m.vm?.12:.28); if(!m.vm) hitstop(0.035); }
  /* recul */
  const a=Math.atan2(m.y-P.y,m.x-P.x);
  m.kbx+=Math.cos(a)*(w.kb||1); m.kby+=Math.sin(a)*(w.kb||1);
  if(w.stun) addStatus(m,'etourdi',w.stun);
  if(w.leech) healVol(dmg*w.leech);
  if(bf('leech')) healVol(dmg*bf('leech'));
  passHook('onhit',m,dmg);
  blood(m.x,m.y,m.c,crit?14:7,a);
}
export function backAngle(m,P){
  if(m.fx===undefined) return false;
  const a=Math.atan2(P.y-m.y,P.x-m.x);
  return Math.abs(angDiff(a,Math.atan2(m.fy,m.fx)))>2.0;
}
export function facingPlayer(m){
  if(m.fx===undefined) return false;
  return Math.abs(angDiff(Math.atan2(G.p.y-m.y,G.p.x-m.x),Math.atan2(m.fy,m.fx)))<1.1;
}
export function hurtMob(m,dmg,silent,fx,fy){
  /* Le pavois arrête tout ce qui arrive de face. Il faut le contourner. */
  if(m.shield && fx!==undefined && m.hp>0){
    const fa=Math.atan2(m.fy||0,m.fx||1);
    let da=Math.atan2(fy-m.y,fx-m.x)-fa;
    while(da>Math.PI)da-=6.2832; while(da<-Math.PI)da+=6.2832;
    if(Math.abs(da)<1.05){
      popNum(m.x,m.y,'BLOQUÉ','#b8c4d0',.8); emit('block',m);
      m.aggroed=true; m.state='chase';
      for(let k=0;k<7;k++){ const a2=fa+rf(-.55,.55);
        G.parts.push({x:m.x+Math.cos(fa)*.42,y:m.y+Math.sin(fa)*.42,
          vx:Math.cos(a2)*3.2,vy:Math.sin(a2)*3.2,life:.25,max:.25,c:'#b8c4d0',s:.08}); }
      return;
    }
  }
  m.hp-=dmg;
  if(!silent){ m.flash=0.14; m.aggroed=true; if(m.fear<=0&&m.beh!=='turret') m.state='chase'; }
  if(m.hp<=0&&!m._d) { m.hp=0; }
}

/* ==========================================================================
   DÉGÂTS AU JOUEUR
   ========================================================================== */
export function hurtPlayer(raw,src,silent,vm){
  const P=G.p;
  if(P.invT>0&&!silent) return;
  let dmg=raw;
  if(!silent) dmg=Math.max(1, raw*(1 - playerDef()/(playerDef()+58)));
  const dr=statSum(P,'dr'); if(dr) dmg*=(1-dr);
  if(bf('dr')) dmg*=(1-bf('dr'));
  const sh=G.p.bf.find(b=>b.k==='shield');
  if(sh){ const a=Math.min(sh.v,dmg); sh.v-=a; dmg-=a;
    if(!silent) popNum(P.x,P.y,Math.round(a),'#bff0ff',.8);
    if(sh.v<=0) G.p.bf.splice(G.p.bf.indexOf(sh),1);
    if(dmg<=0.5||sh.v>0){ if(!silent) P.lastHit=0; return; } }
  P.hp-=dmg; P.killer=src; P.lastHit=0;
  if(!silent) P.invT=Math.max(P.invT,vm?0.17:0.32);   // brèves i-frames : sans elles une meute fond sur vous
  if(!silent){
    G.shake=Math.max(G.shake,Math.min(.9,dmg/28)); emit('hurt',dmg);
    G.hurtFlash=Math.min(1,G.hurtFlash+dmg/45);
    popNum(P.x,P.y,Math.round(dmg),'#e05a3a',1);
    say(cap(src)+' vous inflige '+Math.round(dmg)+'.','self','bad');
    blood(P.x,P.y,'#a33d2c',6,RNG()*6.28);
    /* riposte */
    const w=G.weapon;
    if(w&&w.riposte&&RNG()<w.riposte){
      for(const m of G.mobs) if(Math.hypot(m.x-P.x,m.y-P.y)<w.rng+m.r+.2){ hitMob(m,w); break; }
    }
    passHook('onhurt',G.mobs.find(m=>Math.hypot(m.x-P.x,m.y-P.y)<1.5));
    if(w&&w.riposte===undefined&&bf('rip')){
      for(const m of G.mobs) if(Math.hypot(m.x-P.x,m.y-P.y)<(w?w.rng:1.2)+m.r+.2){ hitMob(m,w); break; }
    }
    if(G.armor&&G.armor.thorns){
      for(const m of G.mobs) if(Math.hypot(m.x-P.x,m.y-P.y)<1.3){ hurtMob(m,G.armor.thorns); break; }
    }
  }
}

/* ==========================================================================
   IA — un comportement par famille
   ========================================================================== */
export function stepMob(m,dt){
  const P=G.p;
  m.t+=dt; m.flash=Math.max(0,m.flash-dt*5);
  tickStatus(m,dt);
  if(m.fear>0) m.fear-=dt;
  const dx=P.x-m.x, dy=P.y-m.y, dist=Math.hypot(dx,dy)||.001;
  const ux=dx/dist, uy=dy/dist;
  const canSee=G.vis[(m.y|0)*MW+(m.x|0)]===1;

  /* recul physique */
  if(Math.abs(m.kbx)+Math.abs(m.kby)>0.01){
    moveEnt(m,m.kbx*dt*7,m.kby*dt*7,m.r,m.beh==='phase');
    m.kbx*=0.82; m.kby*=0.82;
  }
  if(!m.aggroed){
    if(canSee && dist<m.aggro){ m.aggroed=true; m.state='chase';
        for(const o of G.mobs) if(o.vm&&!o.aggroed&&Math.abs(o.x-m.x)<5&&Math.abs(o.y-m.y)<5){ o.aggroed=true; o.state='chase'; }
        if(m.boss) emit('boss',m); if(m.boss){ say(m.n+' vous a vu.','self','hi'); G.shake=.6; } }
    else { if(m.beh!=='turret'&&RNG()<dt*.6){ m.wx=rf(-1,1); m.wy=rf(-1,1); }
      if(m.wx!==undefined&&!frozen(m)) moveEnt(m,m.wx*m.spd*.28*dt,m.wy*m.spd*.28*dt,m.r,m.beh==='phase');
      return; }
  }
  if(frozen(m)) return;
  m.fx=ux; m.fy=uy;

  if(m.fear>0){ moveEnt(m,-ux*m.spd*1.25*dt,-uy*m.spd*1.25*dt,m.r,m.beh==='phase'); return; }
  m.cd-=dt;

  const sep=separation(m), [gx,gy]=m.beh==='phase'?[ux,uy]:cap2(m,ux,uy,dist,dt), colle=dist<m.r+.55;   // colle : au contact, il ne pousse plus
  if(!m.vl&&m.beh!=='phase'){ m.fx=gx; m.fy=gy; }
  const adv=(sx,sy,mul)=>{
    const ghost=(m.beh==='phase');
    let vx=sx*(mul||1)*m.spd+sep.x, vy=sy*(mul||1)*m.spd+sep.y;
    const before=m.x+','+m.y;
    moveEnt(m,vx*dt,vy*dt,m.r,ghost);
    if(!ghost && before===m.x+','+m.y){          // coincé : glisse
      moveEnt(m,vy*dt*0.9,-vx*dt*0.9,m.r,false);
    }
  };

  switch(m.beh){
    case 'howl': {
      /* Il ne se bat pas : il crie. Chaque cri réveille tout ce qui traîne. */
      m.hcd=(m.hcd||0)-dt;
      const dP=Math.hypot(G.p.x-m.x,G.p.y-m.y);
      if(dP<m.aggro && m.hcd<=0){
        m.hcd=7.5; emit('howl',m);
        ring(m.x,m.y,'#c4809a',3.2);
        G.shake=Math.max(G.shake,.3);
        let woke=0;
        for(const o of G.mobs){
          if(o===m||o.boss) continue;
          if(Math.hypot(o.x-m.x,o.y-m.y)>18) continue;
          o.alert=1; o.tx=G.p.x; o.ty=G.p.y; woke++;
        }
        say('Un hurlement déchire la galerie'+(woke?' — '+woke+' réponses.':'.'),'amb','bad');
      }
      /* il garde ses distances */
      const a=Math.atan2(G.p.y-m.y,G.p.x-m.x);
      const want=(dP<5)?-1:(dP>9?1:0);
      if(want) moveEnt(m,Math.cos(a)*m.spd*want*dt,Math.sin(a)*m.spd*want*dt,m.r,false);
      break;
    }
    case 'ranged': case 'caster': {
      const keep=m.keep||4;
      if(dist>m.rng||!m.vl) adv(gx,gy);
      else if(dist<keep*0.7) adv(-ux,-uy,0.8);
      else adv(-uy*0.5,ux*0.5,0.6);
      if(m.cd<=0 && dist<m.rng && lineClear(m.x,m.y,P.x,P.y)){
        m.state='wind'; m.wt=m.wind; m.cd=m.wind+ (m.beh==='caster'?2.0:1.35); }
      break; }
    case 'summon': {
      if(dist<5) adv(-ux,-uy,0.9); else if(dist>9||!m.vl) adv(gx,gy,0.7);
      if(m.cd<=0){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+5.5; }
      break; }
    case 'turret': {
      if(dist<m.rng+0.6 && m.cd<=0){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+1.6; }
      break; }
    case 'charge': {
      if(m.dashT>0){ m.dashT-=dt; adv(m.ddx,m.ddy,3.1);
        if(dist<m.r+0.7){ mobStrike(m); m.dashT=0; } break; }
      if(dist>(m.vm?1.4:3) && dist<(m.dash||9)*(m.vm?.45:1) && m.vl && m.cd<=0 && jeton(m)){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+2.6; }
      else adv(colle?0:gx,colle?0:gy);
      break; }
    case 'bomber': {
      if(dist<m.rng && m.cd<=0){ m.state='wind'; m.wt=m.wind; m.cd=99; }
      else adv(gx,gy,1.05);
      break; }
    case 'thief': {
      if(m.stolen){ const ex=m.x-P.x, ey=m.y-P.y, L=Math.hypot(ex,ey)||1;
        adv(ex/L,ey/L,1.3); if(L>18) m.hp=0; break; }
      if(dist<m.rng+m.r && m.cd<=0){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+1; }
      else adv(gx,gy,1.1);
      break; }
    case 'erratic': {
      const w=Math.sin(m.t*5+m.ph)*0.9;
      adv(gx*(colle?0:.8)-gy*w, gy*(colle?0:.8)+gx*w, 1);
      if(dist<m.rng+m.r && m.cd<=0 && jeton(m)){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+.7; }
      break; }
    case 'swarm': case 'pack': {
      adv(colle?0:gx,colle?0:gy, m.beh==='pack'?1.15:1);
      if(dist<m.rng+m.r && m.cd<=0 && jeton(m)){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+.85; }
      break; }
    case 'boss10': {
      if(dist>2.6) adv(gx,gy,1);
      if(m.cd<=0){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+ (RNG()<.4?2.2:3.4); m.variant=RNG()<.45?'summon':'slam'; }
      break; }
    default: {
      adv(colle?0:gx,colle?0:gy);
      if(dist<m.rng+m.r && m.cd<=0 && jeton(m)){ m.state='wind'; m.wt=m.wind; m.cd=m.wind+1.05; }
    }
  }

  /* résolution de l'armement (télégraphie -> impact) */
  if(m.state==='wind'){
    m.wt-=dt;
    if(m.wt<=0){
      m.state='chase';
      switch(m.beh){
        case 'ranged': shoot(m,'arrow'); break;
        case 'caster': shoot(m,'bolt'); break;
        case 'summon': summonAround(m,rr(2,3)); break;
        case 'charge': { m.ddx=ux; m.ddy=uy; m.dashT=0.55; break; }
        case 'bomber': burst(m); break;
        case 'thief':  stealFrom(m); break;
        case 'boss10': if(m.variant==='summon') summonAround(m,3); else { mobStrike(m,2.4); shockwave(m); } break;
        default: mobStrike(m);
      }
      if(m.summons && m.beh==='caster' && RNG()<.35) summonAround(m,2);
    }
  }
}
/* la vermine frappe par rotation : tout le monde attend son tour, sinon le sol n'est plus qu'un cercle rouge */
let armes=0;
function jeton(m){ if(!m.vm) return true; if(armes>=5+(G.depth>>1)) return false; armes++; return true; }
/* voisins rangés par case : 120 corps ne se comparent plus tous entre eux */
const casier=new Map();
function voisinage(){ casier.clear(); armes=0; for(const m of G.mobs){ if(m.vm&&m.state==='wind') armes++; const k=(m.y|0)*MW+(m.x|0), l=casier.get(k); if(l) l.push(m); else casier.set(k,[m]); } }
export function separation(m){
  let sx=0,sy=0; const X=m.x|0,Y=m.y|0;
  for(let j=-1;j<2;j++) for(let i=-1;i<2;i++){ const l=casier.get((Y+j)*MW+X+i); if(l) for(const o of l){ if(o===m||o.hp<=0) continue;
    const dx=m.x-o.x, dy=m.y-o.y, d2=dx*dx+dy*dy;
    const rr2=(m.r+o.r)*(m.r+o.r)*1.6;
    if(d2<rr2 && d2>0.0001){ const d=Math.sqrt(d2); sx+=dx/d*(1-d/Math.sqrt(rr2))*2.8; sy+=dy/d*(1-d/Math.sqrt(rr2))*2.8; } } }
  return {x:sx,y:sy};
}
export function lineClear(x0,y0,x1,y1){
  const d=Math.hypot(x1-x0,y1-y0), n=Math.ceil(d*3);
  for(let i=1;i<n;i++){ const t=i/n;
    if(OPAQUE[tileAt(x0+(x1-x0)*t, y0+(y1-y0)*t)]) return false; }
  return true;
}
export function mobStrike(m,mul){
  emit('strike',m);
  const d=Math.hypot(G.p.x-m.x,G.p.y-m.y);
  if(d>m.rng+m.r+0.45) { if(!m.vm) say(m.n+' frappe dans le vide.','mine'); return; }
  hurtPlayer(m.dmg*(mul||1), m.n, false, m.vm);
  if(m.applies) addStatus(G.p,m.applies,6);
  if(m.drain){ G.p.torch=Math.max(0,G.p.torch-9); }
  if(m.kb){ const a=Math.atan2(G.p.y-m.y,G.p.x-m.x);
    moveEnt(G.p,Math.cos(a)*m.kb*.18,Math.sin(a)*m.kb*.18,0.32,false); }
}
export function shockwave(m){
  emit('slam',m);
  G.shake=1; ring(m.x,m.y,'#e0a44c',3.2);
  for(let i=0;i<26;i++) G.parts.push({x:m.x,y:m.y,vx:Math.cos(i/26*6.28)*4,vy:Math.sin(i/26*6.28)*4,
    life:.6,max:.6,c:'#e0a44c',s:.16});
}
export function summonAround(m,n){
  emit('summon',m);
  const pool=BEAST.filter(b=>b.d<=Math.max(2,G.depth-1));
  for(let i=0;i<n;i++){
    const a=RNG()*6.28, R=1.4+RNG();
    const x=m.x+Math.cos(a)*R, y=m.y+Math.sin(a)*R;
    if(solidAt(x,y)||inSanct(x,y)) continue;
    const s=spawnMob(pick(pool.length?pool:[BEAST[0]]),x,y);
    s.aggroed=true; s.gen=(m.gen||0)+1;
    ring(x,y,'#8f6fb0',1.2);
  }
  say(cap(m.n)+' appelle les os du sol.','self','bad');
}
export function stealFrom(m){
  if(G.gold>0){ const a=Math.min(G.gold,rr(20,60)); G.gold-=a; m.stolen=a;
    say(m.n+' vous arrache '+a+' pièces et détale.','self','bad'); }
  else { mobStrike(m); }
}
export function burst(m){
  emit('burst',m);
  const kind=m.burst||'feu';
  ring(m.x,m.y,kind==='feu'?'#e07a3a':'#8fbc5a',m.brad);
  const d=Math.hypot(G.p.x-m.x,G.p.y-m.y);
  if(d<m.brad){
    if(kind==='feu'){ hurtPlayer(m.bdmg*(1-d/m.brad),m.n); addStatus(G.p,'brulure',5); }
    else { hurtPlayer(m.bdmg*0.4,m.n); addStatus(G.p,'poison',9); }
  }
  for(const o of G.mobs){ if(o===m) continue;
    const dd=Math.hypot(o.x-m.x,o.y-m.y);
    if(dd<m.brad) hurtMob(o,m.bdmg*0.5*(1-dd/m.brad)); }
  for(let i=0;i<34;i++){ const a=RNG()*6.28,s=rf(1,5);
    G.parts.push({x:m.x,y:m.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.7,max:.7,
      c:kind==='feu'?pick(['#e07a3a','#ffcf7a','#a33d2c']):'#8fbc5a',s:.14}); }
  G.shake=Math.max(G.shake,.7);
  m.hp=0;
}
export function shoot(m,kind){
  emit('shoot',m,kind);
  const a=Math.atan2(G.p.y-m.y,G.p.x-m.x);
  G.shots.push({x:m.x,y:m.y,vx:Math.cos(a)*(kind==='arrow'?13:9),vy:Math.sin(a)*(kind==='arrow'?13:9),
    kind, dmg:m.dmg, src:m.n, life:2.2, c:kind==='arrow'?'#d8cba8':'#e07a3a'});
}
export function stepShots(dt){
  for(let i=G.shots.length-1;i>=0;i--){
    const s=G.shots[i]; s.life-=dt;
    s.x+=s.vx*dt; s.y+=s.vy*dt;
    if(s.life<=0||solidAt(s.x,s.y)){ G.shots.splice(i,1); continue; }
    if(s.own==='p'){
      for(const m of G.mobs){
        if(s.hit.has(m)) continue;
        if(Math.hypot(m.x-s.x,m.y-s.y)>s.r+m.r) continue;
        s.hit.add(m);
        hurtMob(m,s.dmg,false,s.x-s.vx*0.1,s.y-s.vy*0.1); popNum(m.x,m.y,s.dmg,s.c,1);
        const a=Math.atan2(s.vy,s.vx);
        m.kbx+=Math.cos(a)*s.kb; m.kby+=Math.sin(a)*s.kb;
        if(s.st) addStatus(m,s.st,3);
        blood(m.x,m.y,m.c,7,a);
        passHook('onhit',m,s.dmg);
        if(!s.pierce){ G.shots.splice(i,1); break; }
      }
      continue;
    }
    if(Math.hypot(s.x-G.p.x,s.y-G.p.y)<0.45){
      hurtPlayer(s.dmg,s.src);
      if(s.kind==='bolt') addStatus(G.p,'brulure',4);
      G.shots.splice(i,1);
    }
  }
}

/* ==========================================================================
   MORT / PROGRESSION
   ========================================================================== */
export function onDeath(m){
  emit('death',m);
  G.kills++;
  passHook('onkill',m);
  if(G.p.base.harvest) healVol(G.p.base.harvest);
  blood(m.x,m.y,m.c,m.vm?10:22,RNG()*6.28);
  if(m.stolen) G.gold+=m.stolen;
  if(m.beh==='split' && (m.gen||0)<2 && m.mhp>10){
    for(let i=0;i<2;i++){
      const c=spawnMob(BEAST.find(b=>b.k==='slime'), m.x+rf(-.6,.6), m.y+rf(-.6,.6));
      c.hp=c.mhp=Math.round(m.mhp*0.45); c.r=m.r*0.72; c.dmg=Math.round(m.dmg*0.7);
      c.gen=(m.gen||0)+1; c.aggroed=true;
    }
    say('La vase se scinde.','self','bad');
  }
  gainXP(m.xp);
  if(!m.vm) say(cap(m.n)+' s\'effondre.','mine','good',m.c);
  if(m.boss){
    say('— '+m.n+' EST TOMBÉ —','self','hi');
    G.flash=1; G.shake=1;
    if(m.final){ win(); return; }
    for(let i=0;i<3;i++) dropItem(rollItem(G.depth+3),m.x+rf(-1,1),m.y+rf(-1,1));
    dropItem({t:'gold',n:'butin du gardien',amt:rr(120,260)},m.x,m.y);
  } else if(RNG()<(m.vm?.012:.24)) dropItem(rollItem(G.depth),m.x,m.y);
}
export function gainXP(n){
  const P=G.p; P.xp+=n;
  while(P.xp>=P.next){
    emit('levelup');
    P.xp-=P.next; P.level++; P.next=Math.round(P.next*1.5)+10;
    P.mhp+=12; P.hp=Math.min(P.mhp,P.hp+P.mhp*.35);
    say('Rang '+P.level+'. Vous vous relevez, plus dur.','self','hi');
    G.flash=.6; G.shake=Math.max(G.shake,.35);
    ring(P.x,P.y,'#ffe08a',2.4);
    for(let k=0;k<34;k++){ const a=RNG()*6.28, sp=rf(1,5);
      G.parts.push({x:P.x,y:P.y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,
        life:.8,max:.8,c:pick(['#ffe08a','#e0a44c','#fff6e0']),s:.11}); }
    G.boonQ=(G.boonQ||0)+1;
  }
  if(G.boonQ&&!G.paused) offerBoon();
}

/* ---------------- LES FAVEURS ---------------- */
export const BOONS=[
 {n:'Chair endurcie', d:'+22 PV maximum',                f:()=>{G.p.mhp+=22; G.p.hp+=22;}},
 {n:'Bras sûr',       d:'+18 % de dégâts, définitif',    f:()=>{G.p.base.atkMul=(G.p.base.atkMul||1)*1.18;}},
 {n:'Cuir de sépulture',d:'+5 de défense',               f:()=>{G.p.base.def+=5;}},
 {n:'Œil nocturne',   d:'la torche éclaire plus loin',   f:()=>{G.p.base.light=(G.p.base.light||0)+1.1;}},
 {n:'Pas de loup',    d:'+0,5 de vitesse',               f:()=>{G.p.base.spd+=0.5;}},
 {n:'Sang lent',      d:'régénère 2 PV par seconde palier', f:()=>{G.p.base.regen=(G.p.base.regen||0)+0.9;}},
 {n:'Main leste',     d:'frappes 12 % plus rapides',     f:()=>{G.p.base.haste=(G.p.base.haste||1)*0.88;}},
 {n:'Souffle court',  d:'tous les sorts récupèrent 15 % plus vite', f:()=>{G.p.base.cdr=(G.p.base.cdr||1)*0.85;}},
 {n:'Suif épais',     d:'la torche brûle 30 % moins vite', f:()=>{G.p.base.torch=(G.p.base.torch||1)*0.70;}},
 {n:'Charognard',     d:'chaque mise à mort rend 5 PV',  f:()=>{G.p.base.harvest=(G.p.base.harvest||0)+5;}},
];
export function offerBoon(){
  if(!G.boonQ) return;
  G.paused=true;
  const c=shuffle(BOONS.slice()).slice(0,3);
  G._boons=c;
  const html='<h3>Une faveur</h3><div class="cs">rang '+G.p.level+' — choisissez</div>'+
    c.map((b,i)=>'<div class="it" onclick="takeBoon('+i+')">'+
      '<div style="width:26px;text-align:center;color:var(--amber);font-size:18px">✦</div>'+
      '<div><div class="nm">'+b.n+'</div><div class="ds">'+b.d+'</div></div></div>').join('');
  openModal(html);
}
export function takeBoon(i){
  const b=G._boons[i]; if(!b) return;
  b.f();
  say('Faveur : '+b.n+'.','self','hi');
  G.boonQ--; closeModal(); G.paused=false;
  rebuildLoadout();
  if(G.boonQ>0) setTimeout(offerBoon,220);
}

export function dashDamage(dt){
  const P=G.p;
  for(const m of G.mobs){
    if(P._dashHit&&P._dashHit.has(m)) continue;
    if(P._dashPierce===false&&P._dashHit&&P._dashHit.size) continue;
    if(Math.hypot(m.x-P.x,m.y-P.y)<0.75+m.r){
      P._dashHit&&P._dashHit.add(m);
      const dmg=Math.round(playerDmg()*(G.p._dashMul||0.7));
      hurtMob(m,dmg); popNum(m.x,m.y,dmg,'#cfe0f0',1);
      const a=Math.atan2(m.y-P.y,m.x-P.x); m.kbx+=Math.cos(a)*3; m.kby+=Math.sin(a)*3;
    }
  }
}

/* ==========================================================================
   PARTICULES / EFFETS
   ========================================================================== */
export function blood(x,y,c,n,a){
  emit('blood',x,y,c,n,a);
  for(let i=0;i<n;i++){ const ang=a+rf(-1,1), s=rf(1.5,5.5);
    G.parts.push({x,y,vx:Math.cos(ang)*s,vy:Math.sin(ang)*s,life:.5,max:.5,c,s:.11,g:1}); }
}
export function ring(x,y,c,r){ emit('ring',x,y,c,r); G.parts.push({ring:1,x,y,c,r,life:.4,max:.4}); }
export function popNum(x,y,v,c,sc){ G.parts.push({num:1,x,y,v,c,sc:sc||1,life:.8,max:.8}); }
export function stepParts(dt){
  for(let i=G.parts.length-1;i>=0;i--){
    const p=G.parts[i]; p.life-=dt;
    if(p.life<=0){ G.parts.splice(i,1); continue; }
    if(p.ring||p.num) continue;
    p.x+=p.vx*dt; p.y+=p.vy*dt; p.vx*=0.90; p.vy*=0.90;
  }
}

/* ESQUIVE — toujours disponible, quelle que soit l'arme. C'est la réponse
   du joueur aux cercles rouges : sans elle, la télégraphie ne sert à rien. */
export const ROLL_CD=1.05;
export function dodge(){
  const P=G&&G.p; if(!P||G.dead||G.paused||P.rollCd>0||P.dashT>0||frozen(P)) return;
  let x=INPUT.mx,y=INPUT.my; const n=Math.hypot(x,y);
  if(n>.12){x/=n;y/=n;} else {const k=Math.hypot(P.fx,P.fy)||1;x=P.fx/k;y=P.fy/k;}
  P.rollCd=ROLL_CD; P._roll=true; P.dashT=0.24; P.invT=Math.max(P.invT,0.32);
  P.dvx=x*12.5; P.dvy=y*12.5; P.fx=x; P.fy=y; emit('dodge');
}
