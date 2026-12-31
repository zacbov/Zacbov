import {on,emit,guard} from './engine/bus.js';
import {INPUT,initInput,pollPad} from './engine/input.js';
import * as THREE from 'three';
import {Q,SET,saveSet,Governor,ORDER,MODE} from './engine/config.js';
import * as L from './game/logic.js';
import * as UI from './game/ui.js';
import {View} from './render/view.js';
import {Son,banc} from './audio/audio.js';
import './fabrique.js';
const $=id=>document.getElementById(id); let G=null, view, son, titre=true, pret=false, last=0, acc=0; const DT=1/60;
/* les panneaux sont du HTML avec onclick : ces fonctions doivent être globales */
Object.assign(window,{takeBoon:L.takeBoon,useItem:UI.useItem,dropBag:UI.dropBag,unequip:UI.unequip,closeInv:UI.closeInv,doDescend:UI.doDescend,cancelPact:UI.cancelPact,closeModal:()=>{ UI.closeModal(); if(pause){ pause=false; L.G.paused=false; } }});
let pause=false; const actif=()=>pret&&!titre&&L.G&&!L.G.dead&&!L.G.paused;
function reglages(){ if(!titre){ if(!actif()&&!pause) return; L.G.paused=true; pause=true; } const s=(l,v)=>'<option value="'+v+'"'+(SET.q===v?' selected':'')+'>'+l+'</option>';
  UI.openModal('<h3>'+(titre?'Réglages':'Pause')+'</h3><div class="cs">'+(titre?'enregistrés sur cet appareil':'le temps est suspendu')+'</div><label class="rg">Qualité<select id="sq">'+s('Automatique','auto')+s('Basse','low')+s('Moyenne','medium')+s('Haute','high')+s('Ultra','ultra')+'</select></label>'+[['vol','Volume'],['mus','Musique'],['shake','Secousses']].map(([k,n])=>'<label class="rg">'+n+'<input type="range" min="0" max="1" step=".05" data-k="'+k+'" value="'+SET[k]+'"></label>').join('')+'<label class="rg">Chiffres de dégâts<input type="checkbox" id="sn"'+(SET.num?' checked':'')+'></label>'+'<div class="cs" id="mrendu">'+(palier?'Rendu '+(palier===2?'simplifié':'allégé')+' : votre carte a refusé le rendu complet.':'')+'</div>'+(titre?'':'<div class="btn" id="babandon">Abandonner la partie</div>')+'<div class="close" onclick="closeModal()">'+(titre?'Fermer':'Reprendre')+'</div>');
  $('sq').onchange=e=>{ SET.q=e.target.value; saveSet(); if(palier){ ecrire({p:0}); $('mrendu').textContent='Le rendu complet sera retenté au prochain lancement.'; if(MODE.simple) return; } const t=SET.q==='auto'?view.tier:SET.q; if(t!==view.tier) view.setTier(t); }; document.querySelectorAll('[data-k]').forEach(e=>e.oninput=()=>{ SET[e.dataset.k]=+e.value; saveSet(); son.volume(); }); $('sn').onchange=e=>{ SET.num=e.target.checked; saveSet(); }; const b=$('babandon'); if(b) b.onclick=()=>{ pause=false; UI.closeModal(); L.G.paused=false; UI.die('l\'abandon'); }; }
function aide(){ UI.openModal('<h3>Comment jouer</h3><div class="cs">temps réel, mort définitive</div><p>Déplacez-vous au pouce, au clavier (ZQSD ou flèches) ou à la manette. Votre arme frappe <b>d\'elle-même</b> ce qui entre dans son arc, devant vous.</p><p>Un <b>cercle rouge</b> au sol annonce chaque coup et se remplit jusqu\'à l\'impact. Sortez-en, ou <b>esquivez</b> au travers : vous êtes intouchable pendant la roulade.</p><p>L\'arme décide de vos sorts : un par palier de rareté. Un faisceau de lumière signale le butin, à sa couleur.</p><p>La torche s\'épuise. Le brasier bleu du sanctuaire la ravive, soigne, et rien ne peut y entrer.</p><p>Au clavier : <b>1 à 5</b> pour les sorts, <b>Espace</b> pour esquiver, <b>I</b> pour la besace, <b>E</b> pour descendre.</p><div class="close" onclick="closeModal()">Fermer</div>'); }
function commencer(){ guard('démarrage du son',()=>son.demarrer()); L.newGame($('seedin').value.trim()); titre=false; $('title').classList.add('off'); $('over').classList.remove('on'); $('hud').classList.remove('off'); UI.hud(); document.activeElement&&document.activeElement.blur(); last=performance.now(); acc=0; }
let lg=0; function journal(dt){ const g=L.G; if(g.log[0]!==lg){ lg=g.log[0]; journal.t=0; $('log').classList.remove('vieux'); } journal.t=(journal.t||0)+dt; if(journal.t>6) $('log').classList.add('vieux'); }
let bossM=null; on('boss',m=>{ bossM=m; $('bossn').textContent=m.n; $('boss').classList.add('on'); }); on('death',m=>{ if(m===bossM) setTimeout(()=>$('boss').classList.remove('on'),900); }); on('level',()=>{ bossM=null; $('boss').classList.remove('on'); });
function haut(dt){ const N=L.G.nuee, act=!bossM&&N&&N.etat!=='calme'; if(act!==haut.n){ haut.n=act; if(!bossM) $('boss').classList.toggle('on',!!act); } if(act){ const r=N.etat==='annonce'?N.total:N.reste+N.vifs; const tn=N.T.n+' · '+r; if(haut.t!==tn){ haut.t=tn; $('bossn').textContent=tn; } $('bosf').style.transform='scaleX('+r/N.total+')'; }
  if(bossM) $('bosf').style.transform='scaleX('+Math.max(0,bossM.hp/bossM.mhp)+')'; const k=Math.max(0,(L.G.p.rollCd||0)/L.ROLL_CD); if(haut.k!==k){ haut.k=k; const e=$('roll'); e.querySelector('.cd').style.transform='scaleY('+k+')'; e.classList.toggle('rdy',k<=0); } }
let gov,fps=0; const pf=Q.has('perf');
function image(ts){ requestAnimationFrame(image); if(!pret) return; const brut=Math.min(1,(ts-last)/1000||0), dt=Math.min(.05,brut); last=ts; const g=L.G; guard('manette',pollPad);
  let ralenti=1; if(g.hstop>0){ g.hstop-=dt; ralenti=.06; } else if(actif()){ acc+=dt; let n=0; while(acc>=DT&&n++<4){ guard('règles',()=>L.step(DT)); acc-=DT; if(g.hstop>0||g.paused) break; } if(n>=4) acc=0; journal(dt); haut(dt); }
  const v=(g.paused&&!titre&&!$('dive').classList.contains('on'))?0:dt*ralenti; guard('image',()=>view.image(titre||!g.paused?v:0,titre)); guard('son',()=>son.maj(dt,view,actif())); gov.tick(brut);
  if(pf){ fps+=(1/Math.max(.001,brut)-fps)*.1; const i=view.r.info.render; $('perf').textContent=fps.toFixed(0)+' i/s · '+gov.avg.toFixed(1)+' ms · '+view.tier+' ×'+gov.s.toFixed(1)+'\n'+i.calls+' appels · '+(i.triangles/1000|0)+' k tri · '+view.act.size+' corps'; } }
/* ------------------------------------------------------------ lancement par paliers
   Une carte graphique peut refuser un programme, ou décrocher, sans rien expliquer. On essaie donc le
   rendu prévu, puis la qualité basse, puis un mode simplifié. Le palier qui marche est retenu. */
const PALIERS=['normal','basse','simple'], CLE='catacombes.rendu.v2', BUILD='31/12';
const lire=()=>{ try{ const v=localStorage.getItem(CLE); if(v) return JSON.parse(v); }catch(e){} try{ const m=/cata2:(\{.*\})/.exec(window.name||''); if(m) return JSON.parse(m[1]); }catch(e){} return {}; };
const ecrire=o=>{ const t=JSON.stringify(o); try{ localStorage.setItem(CLE,t); }catch(e){} try{ window.name='cata2:'+t; }catch(e){} };
let palier=0, fab=null, bloque=false; const essais=[];
function carte(){ try{ const g=view&&view.r.getContext()||document.createElement('canvas').getContext('webgl2'); if(!g) return 'WebGL 2 indisponible'; const x=g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)||'inconnue'; }catch(e){ return 'inconnue'; } }
let nomCarte='';
const diagnostic=()=>['Catacombes 3D, version du '+BUILD,'Carte : '+nomCarte,'Mode : '+(view?PALIERS[palier]+' / '+view.tier:'aucun'),'Écran : '+innerWidth+'×'+innerHeight+' ×'+(devicePixelRatio||1),'Navigateur : '+navigator.userAgent,...essais].join('\n');
function echec(t){ const f=$('fatal'); f.style.display='block'; f.textContent=''; const titreE=document.createElement('div'), bs=document.createElement('div'), rap=document.createElement('div'); titreE.textContent=t; titreE.style.cssText='font-size:15px;margin-bottom:10px'; rap.textContent=diagnostic(); f.append(titreE,bs,rap); const b=(n,h)=>{ const e=document.createElement('button'); e.textContent=n; e.style.cssText='font:inherit;padding:10px 16px;margin:0 10px 8px 0;cursor:pointer'; e.onclick=()=>h(e); bs.appendChild(e); };
  b('Copier ce rapport',e=>{ const s=getSelection(),r=document.createRange(); r.selectNodeContents(rap); s.removeAllRanges(); s.addRange(r); let ok=false; try{ ok=document.execCommand('copy'); }catch(_){} e.textContent=ok?'Copié':'Sélectionné : copiez-le'; }); b('Réessayer en mode simplifié',()=>{ ecrire({p:2}); location.reload(); }); }
const pause1=(ms=0)=>new Promise(r=>setTimeout(r,ms));
function toile(){ const a=$('cv'), n=a.cloneNode(false); a.replaceWith(n); return n; }
/* construit le rendu et dessine une image de chaque matériau ; renvoie la raison de l'échec, ou '' */
async function monter(p){ MODE.simple=p===2; let v=null; try{
    v=new View(toile(),$('ov'),fab||(fab=window.FAB.creer(THREE,{qualite:'basse',atlas:512})),p===1?'low':null); view=v; nomCarte=carte();
    let t0=performance.now(); for(const k of v.charger()){ if(performance.now()-t0>28){ $('lbar').style.transform='scaleX('+k*.9+')'; await pause1(); t0=performance.now(); } }
    v.resize(); return ''; }catch(e){ if(v) v.detruire(); view=null; return /creating WebGL/i.test(e&&e.message)?'BLOQUE':'erreur : '+(e&&e.message||e); } }
function surveiller(v){ v.cv.addEventListener('webglcontextlost',()=>{ if(view===v&&pret) reconstruire('contexte graphique perdu en jeu'); }); }
async function essayer(prepare){ for(;palier<PALIERS.length;palier++){ ecrire({p:palier,essai:(lire().essai|0)+1}); let r=await monter(palier);
    /* après un décrochage, le navigateur interdit un moment tout nouveau contexte : on patiente, ce n'est pas un refus du palier */
    for(let k=0;r==='BLOQUE'&&k<4&&document.createElement('canvas').getContext('webgl2')===null&&essais.length;k++){ $('ltxt').textContent='Le navigateur bloque la carte graphique, on patiente…'; await pause1(3000); r=await monter(palier); }
    if(r==='BLOQUE'){ essais.push('Palier '+PALIERS[palier]+' : le navigateur refuse d\'ouvrir WebGL'); ecrire({p:palier}); bloque=essais.length>1; return false; }
    if(!r){ try{ prepare(); await pause1(); r=view.enPanne(); }catch(e){ r='erreur : '+(e&&e.message||e); } }
    if(!r){ await pause1(60); r=view.enPanne(); }
    if(!r){ essais.push('Palier '+PALIERS[palier]+' : accepté'); ecrire({p:palier}); surveiller(view); return true; }
    essais.push('Palier '+PALIERS[palier]+' : '+r); console.warn('[rendu] palier '+PALIERS[palier]+' abandonné — '+r); if(view){ view.detruire(); view=null; } $('ltxt').textContent='Votre carte graphique refuse ce rendu, on simplifie…'; await pause1(1200); ecrire({p:Math.min(2,palier+1)}); }
  palier=2; ecrire({p:2}); return false; }
/* une image de chaque matériau : aucune compilation ne doit survenir en pleine partie */
function precompiler(titre){ const g=L.G, garde=g.mobs; g.mobs=[]; ['spec','rat'].forEach(k=>L.spawnMob(L.BEAST.find(b=>b.k===k),g.p.x+1,g.p.y)); const vis=g.vis.slice(); g.vis.fill(1);
  view.image(.016,titre); view.eclair(g.p.x,1,g.p.y,'#fff',1,2,.1); emit('ring',g.p.x,g.p.y,'#fff',1); emit('swing',g.weapon); view.image(.016,titre); g.mobs=garde; g.vis.set(vis); for(const l of view.fx.lames) l.me.visible=false; }
/* la carte a décroché en pleine partie : on suspend, on remonte un rendu plus léger, on reprend */
let enCours=false;
async function reconstruire(pourquoi){ if(enCours) return; enCours=true; pret=false; essais.push('En jeu, palier '+PALIERS[palier]+' : '+pourquoi); $('load').classList.remove('off'); $('ltxt').textContent='La carte graphique a décroché, on relance…'; const v=view; view=null; v.detruire(); palier=Math.min(2,palier+1); await pause1(800);
  const ok=await essayer(()=>{ view.niveau(); precompiler(titre); view.niveau(); if(titre) titreScene(); view.image(.016,titre); }); enCours=false; if(!ok){ echec('Votre carte graphique refuse tous les modes de rendu.'); return; } $('load').classList.add('off'); pret=true; last=performance.now(); if(!titre&&actif()) reglages(); }
async function lancer(){ if(pf) $('perf').style.display='block'; son=new Son();
  const m=lire(); palier=Q.has('secours')?2:Math.min(2,(m.p|0)+(m.essai>1?1:0)); if(m.essai>1){ ecrire({p:palier}); } if(m.essai) essais.push('Lancement précédent interrompu au palier '+PALIERS[m.p|0]);
  gov=new Governor(s=>view&&view.resize(s),()=>{ const i=ORDER.indexOf(view.tier); if(i>0&&SET.q==='auto') view.setTier(ORDER[i-1]); });
  const ok=await essayer(()=>{ $('ltxt').textContent='On allume les torches…'; L.newGame('chapelle'); L.G.log.length=0; UI.drawLog(); titreScene(); precompiler(true); emit('level'); titreScene(); view.image(.016,true); });
  if(!ok){ nomCarte=nomCarte||carte(); $('ltxt').textContent='Impossible d\'afficher le jeu.'; echec(/indisponible/.test(nomCarte)?'Ce navigateur ne propose pas WebGL 2.':bloque?'Le navigateur a coupé l\'accès à la carte graphique. Rechargez la page (F5) : le jeu repartira dans un rendu plus léger.':'Votre carte graphique refuse tous les modes de rendu.'); return; }
  $('lbar').style.transform='scaleX(1)'; pret=true; last=performance.now(); requestAnimationFrame(image); setTimeout(()=>$('load').classList.add('off'),120);
  UI.renderTombs(); initInput({active:actif,cast:L.castSpell,dodge:L.dodge,bag:()=>{ if($('inv').classList.contains('on')) UI.closeInv(); else if(actif()) UI.openInv(); },down:UI.descend,menu:()=>{ if($('inv').classList.contains('on')) UI.closeInv(); else if(pause) window.closeModal(); else if(actif()) reglages(); },onStair:()=>L.tileAt(L.G.p.x,L.G.p.y)===L.STAIR});
  $('bStart').onclick=commencer; $('bRe').onclick=()=>{ $('otitle').textContent='Vous êtes mort'; $('seedin').value=''; commencer(); }; $('bHelp').onclick=aide; $('bSet').onclick=reglages; $('bMenu').onclick=reglages; $('bInv').onclick=()=>actif()&&UI.openInv(); $('bDown').onclick=()=>UI.descend(); $('roll').addEventListener('pointerdown',e=>{ e.preventDefault(); L.dodge(); });
  addEventListener('resize',()=>view&&view.resize()); document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(actif()) reglages(); son.c&&son.c.suspend(); } else son.c&&son.c.resume(); });
  window.__jeu={L,UI,get view(){ return view; },gov,INPUT,banc,commencer,son,diagnostic,essais,get palier(){ return PALIERS[palier]; }}; window.__pret=true; }
/* plan d'ouverture : dégagé de 6 cases vers la caméra, un mur et ses torches derrière */
function titreScene(){ const g=L.G; let best=[-1]; for(const l of view.level.lamps){ if(l.i<4.5) continue; for(let a=0;a<24;a++){ const an=a/24*6.283,dx=Math.sin(an),dz=Math.cos(an),x=l.x+dx*1.9,y=l.z+dz*1.9; let s=0; for(let k=0;k<13;k++) for(const e of [-.9,0,.9]) if(!L.solidAt(x+dx*k*.5-dz*e,y+dz*k*.5+dx*e)) s++; else s-=3; for(const e of [-3,-1.5,1.5,3]) if(L.solidAt(x-dx*2.6-dz*e,y-dz*2.6+dx*e)) s+=2; s+=view.level.lamps.filter(q=>Math.hypot(q.x-x+dx*2,q.z-y+dz*2)<4).length*1.2; if(L.solidAt(x,y)) s=-99; if(s>best[0]) best=[s,x,y,dx,dz]; } } const [,X,Y,DX,DZ]=best; g.p.x=X; g.p.y=Y; g.p.fx=DX; g.p.fy=DZ; view.h1.x=null; view.h1.ry=Math.atan2(DX,DZ); g.vis.fill(1); g.seen.fill(1); g.mobs=[]; }
lancer().catch(e=>{ const f=$('fatal'); f.style.display='block'; f.textContent='Démarrage impossible : '+(e&&e.stack||e); console.error(e); });
