
/* =====================================================================
   PARTIE : vagues à caractère, appel anticipé, visée, pouvoirs du boss, musique
   RÉGLAGES D'ÉQUILIBRAGE
   BAL (plus haut dans le fichier) : PV de tous les ennemis
   MONTEE : durcissement par vague (0.06 doux à 0.16 rude)
   PRIME  : âmes offertes par ennemi encore debout quand on appelle la vague suivante en avance
   BOSS_T : secondes entre deux pouvoirs du boss */
const MONTEE=.16,PRIME=.5,BOSS_T=8.5;
/* n : effectif ; pas : secondes entre deux ennemis (plus petit = plus dense) ; c : parts de chaque type, le reste en soldats */
const VAGUES={
avant:{nom:"L’avant-garde",n:70,pas:.2,c:{}},
course:{nom:"La course des flagellants",n:105,pas:.13,c:{coureur:.6}},
messe:{nom:"La procession",n:115,pas:.18,c:{pretre:.045,coureur:.1}},
anges:{nom:"Le vol des anges",n:92,pas:.24,c:{ange:.4}},
belier:{nom:"Les cuirassiers",n:104,pas:.21,c:{tank:.12}},
maree:{nom:"La marée humaine",n:270,pas:.085,c:{coureur:.12}},
croisade:{nom:"La grande croisade",n:230,pas:.13,c:{coureur:.18,ange:.09,tank:.05,pretre:.018}},
siege:{nom:"L’ultime assaut",n:265,pas:.12,c:{coureur:.16,ange:.12,tank:.07,pretre:.02}}};
function ordreVagues(n){const r=mulberry(n*17+3),s=(a,b)=>r()<.5?[a,b]:[b,a];return["avant","course",...s("messe","anges"),"belier","maree",...s("croisade","anges").map((v,i,l)=>v==="anges"&&l.includes("croisade")?"croisade":v),"siege","croisade"]}
const dernierType=()=>VAGUES[ordreVagues(st.n)[Math.min(8,Math.max(0,st.wave))]];
waveComp=function(w,rn){const V=VAGUES[ordreVagues(st.n)[Math.min(8,w-1)]],o=[];for(let i=0;i<V.n;i++){let r=rn(),t="soldat";for(const k in V.c){if(r<V.c[k]){t=k;break}r-=V.c[k]}o.push(t)}return o};
/* chemin restant, en pas : la visée « premier » suit la route et non la ligne droite */
function avance(e){const p=e.m.position,g=lvl.goal,d=Math.hypot(p.x-cx(g[0]),p.z-cz(g[1]))/CS;if(e.fly)return d;const i=Math.max(0,Math.min(GW-1,cellI(p.x))),j=Math.max(0,Math.min(GH-1,cellJ(p.z))),f=flow[i+j*GW];return(f<1e6?f:d)+(e.t?Math.hypot(p.x-e.t[0],p.z-e.t[1])/CS*.5:0)}
/* main de départ : jamais plus de trois mentors, et au moins trois démons d'attaque à portée de bourse */
const pick2=pickHand;pickHand=function(all,n,rn){const h=pick2(all,n,rn),libre=()=>all.filter(d=>d.n!==n&&!h.includes(d)).map(v=>[rn(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);let g=0;
while(h.filter(d=>d.arch==="support").length>3&&g++<9){const i=h.findIndex(d=>d.arch==="support"&&!COL[d.n]),r=libre().find(d=>d.arch!=="support"&&d.cost<=3);if(i<0||!r)break;h[i]=r}
while(h.filter(d=>"fire heavy stun chain".includes(d.arch)&&d.cost<=3).length<3&&g++<18){const i=h.findIndex(d=>!COL[d.n]&&(d.cost>=4||"vision charm".includes(d.arch))),r=libre().find(d=>"fire heavy stun chain".includes(d.arch)&&d.cost<=3);if(i<0||!r)break;h[i]=r}
return h.sort((a,b)=>a.cost-b.cost||a.n-b.n)};
const VISEES=["Premier","Solide","Proche"];
const spawn1=spawn;spawn=function(t){spawn1(t);const e=en[en.length-1],k=(1+MONTEE*Math.max(0,st.wave-1))/(e.boss?1:1+.06*Math.max(0,st.wave-4))*(e.boss?.62:1);e.hp*=k;e.max*=k;if(e.boss){st.boss=e;e.pouvoir=6;e.bouclier=0;if(e.bar){e.bar.bg.material.opacity=e.bar.fl.material.opacity=0}}};
/* appel anticipé : les survivants restent sur la route, la prime paie le risque */
let enchaine=false;
const peutAppeler=()=>st.spawning&&!st.left&&st.wave<8&&!st.over&&en.some(e=>!e.dead);
function appeler(){if(!peutAppeler())return false;const n=en.filter(e=>!e.dead).length,b=Math.round(8+n*PRIME);st.souls+=b;finVague();apresVague();label(new T.Vector3(cx(lvl.goal[0]),0,cz(lvl.goal[1])),"+"+b+" âmes",0xffd870);if(offerList)enchaine=true;else lancer();return true}
const lancer0=$("go").onclick;
function lancer(){if(st.over||offerList)return;if(st.spawning){appeler();return}st.pas=dernierType().pas;lancer0();if(st.wave>1&&st.wave<9)annonce(VAGUES[ordreVagues(st.n)[st.wave-1]].nom,"Vague "+st.wave);if(st.wave===9)annonce(dom.nom,dom.rang+" — "+dom.app)}
$("go").onclick=lancer;
function annonce(a,b){const n=$("bn");n.innerHTML='<div class="t1"></div><div class="t2"></div>';n.firstChild.textContent=a;n.lastChild.textContent=b;n.className="";void n.offsetWidth;n.className="show"}
const pick1=pickRelic;pickRelic=function(k){pick1(k);if(enchaine){enchaine=false;lancer()}};
/* pouvoirs du boss, un par élément, annoncés 1,2 s à l'avance */
const PB_BOSS={Feu:["Haleine de braise","réduit au silence les démons proches"],Eau:["Marée de vie","se soigne avec les siens"],Terre:["Peau de roche","encaisse tout pendant 4 s"],Air:["Bourrasque","file en avant et appelle des coureurs"]};
const hurt1=hurt;hurt=function(o,d,s){if(o.bouclier>0)d*=.25;hurt1(o,d,s);if(o.boss&&o.dead&&!o.fini){o.fini=1;ralenti=1.1;coup=1;shake=Math.max(shake,.8);fx(o.m.position,5,7,0xffd870);fx(o.m.position,0,5,EL[dom.el]);if(st.boss===o)st.boss=null;sfx("k5");sfx("wave")}};
let ralenti=0;
function bossStep(dt){const b=st.boss;if(!b||b.dead)return;if(b.bouclier>0)b.bouclier-=dt;const P=PB_BOSS[dom.el];if(b.charge>0){b.charge-=dt;if(b.charge<=0){const p=b.m.position,c=EL[dom.el];coup=.7;shake=Math.max(shake,.35);sfx("k5");
if(dom.el==="Feu"){fx(p,0,5,c);towers.forEach(t=>{if(t.p.distanceTo(p)<4.4){t.muet=3.2;fx(t.p,3,1.6,0x884444)}})}
else if(dom.el==="Eau"){fx(p,4,4.4,c);near(p,4).concat(en.includes(b)?[b]:[]).forEach(e=>{e.hp=Math.min(e.max,e.hp+e.max*(e===b?.035:.35));updBar(e)});sfx("heal")}
else if(dom.el==="Terre"){fx(p,1,4,c);b.bouclier=4}
else{fx(p,7,4.4,c);b.elan=1.3;for(let i=0;i<9;i++){spawn("coureur");const e=en[en.length-1];e.m.position.set(p.x+(Math.random()-.5),0,p.z+(Math.random()-.5))}}}return}
b.pouvoir-=dt;if(b.pouvoir<=0){b.pouvoir=BOSS_T;b.charge=1.2;fx(b.m.position,2,4.6,0xff4030);label(b.m.position,P[0],0xff7a5a);say(`${dom.nom} prépare ${P[0]} : ${P[1]}.`);sfx("horn")}}
const move2=move;move=function(e,dt){if(e.elan>0){e.elan-=dt;dt*=2.6}move2(e,dt)};
const fin0=finVague;finVague=function(){fin0();delete HTM.go;compteurs()};
const step1=step;step=function(dt){bossStep(dt);step1(dt)};
const arrive1=arrive;arrive=function(e){arrive1(e);if(e.boss)st.boss=null;$("vig").classList.remove("on");void $("vig").offsetWidth;$("vig").classList.add("on");$("h2").classList.remove("bat");void $("h2").offsetWidth;$("h2").classList.add("bat")};
/* un exemplaire de chaque matériau d'effet reste en vie : sinon Three efface puis recompile le shader, et l'image saute au premier impact */
const gardes=[];function garder(){if(gardes.length)return;const u=()=>({value:new T.Color(0)}),g=new T.PlaneGeometry(.001,.001);[sm(FX_FS,{uT:{value:1},uK:{value:0},uColor:u()}),sm(BOLT_FS,{uA:{value:0},uJ:{value:0},uTime:U.uTime,uColor:u()}),sm(DECAL_FS,{uK:{value:0},uF:{value:0}},null,false),sm(RNG_FS,{uTime:U.uTime,uColor:u()}),sm(PIL_FS,{uColor:u(),uTime:U.uTime,uAlpha:{value:0}}),new T.SpriteMaterial({map:gt,color:0,blending:T.AdditiveBlending,depthWrite:false})].forEach(m=>{const o=m.isSpriteMaterial?new T.Sprite(m):new T.Mesh(g,m);o.scale.setScalar(.001);o.position.y=-3;o.frustumCulled=false;scene.add(o);gardes.push(o)})}

/* ----- SON : bus maître, réverbération, musique qui suit le danger -----
   SONV : volumes (0 à 1) */
const SONV={general:.9,musique:.5};let bus=null,mus=null;
function sortie(c){if(!bus){bus=c.createGain();bus.gain.value=muted?0:SONV.general;const k=c.createDynamicsCompressor();k.threshold.value=-16;k.ratio.value=5;bus.connect(k);k.connect(c.destination);const n=c.sampleRate*2.4|0,b=c.createBuffer(2,n,c.sampleRate);for(let q=0;q<2;q++){const d=b.getChannelData(q);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.6)}const v=c.createConvolver(),g=c.createGain();v.buffer=b;g.gain.value=.34;bus.connect(v);v.connect(g);g.connect(k)}return bus}
const GAMME={Feu:[0,1,4,5,7,8,11],Eau:[0,2,3,5,7,9,10],Terre:[0,1,3,5,7,8,10],Air:[0,2,4,6,7,9,11]};
let mT=0,mP=0;
function musique(){const c=AC;if(!c||muted||!bus||document.hidden||paused&&!$("ov").hidden)return;if(mT<c.currentTime)mT=c.currentTime+.1;const danger=st.boss?1:st.spawning?Math.min(.8,.25+en.length/160):.08,pas=.19;
while(mT<c.currentTime+.5){const g=GAMME[dom.el],t=mT,s=mP%32,hz=m=>55*Math.pow(2,m/12),v=SONV.musique;const jeu=(f,d,ty,vol,cut)=>{const o=c.createOscillator(),a=c.createGain(),q=c.createBiquadFilter();o.type=ty;o.frequency.value=f;q.type="lowpass";q.frequency.value=cut;a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(vol*v,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(q);q.connect(a);a.connect(bus);o.start(t);o.stop(t+d+.02)};
const h=[0,0,5,4][(mP>>5)%4],deg=i=>g[((i%7)+7)%7]+12*Math.floor(i/7);
if(s%8===0)jeu(hz(deg(h)),1.5,"triangle",.17,420);
if(danger>.2&&(s%8===0||s%8===3||(danger>.6&&s%4===2))){const o=c.createOscillator(),a=c.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);a.gain.setValueAtTime(.24*v*(.4+danger),t);a.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(a);a.connect(bus);o.start(t);o.stop(t+.22)}
if(danger>.45&&s%2===0)jeu(hz(deg(h+[0,4,2,4,7,4,2,5][(s>>1)%8])+12),.17,"sawtooth",.035+.035*danger,900+danger*1300);
if((s*7+(mP>>5)*3)%11===0)jeu(hz(deg(h+[7,9,11,12][(mP>>2)%4])+24),1.7,"sine",.055,3000);
mP++;mT+=pas}}
setInterval(()=>{try{musique()}catch(e){}},180);
