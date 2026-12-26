/* Le casting : chaque entrée du bestiaire reçoit un corps, une démarche, un caractère. */
import * as THREE from 'three';
import {fondre,rig} from './bake.js';
let fab; export function initModels(f){ fab=f; }
const sph=(r,a=12,b=8)=>new THREE.SphereGeometry(r,a,b), cyl=(a,b,h,s=8)=>new THREE.CylinderGeometry(a,b,h,s), cone=(r,h,s=8)=>new THREE.ConeGeometry(r,h,s), box=(x,y,z)=>new THREE.BoxGeometry(x,y,z), tor=(r,t,a=16,arc=6.2832)=>new THREE.TorusGeometry(r,t,6,a,arc), ico=(r,d=1)=>new THREE.IcosahedronGeometry(r,d);
const lum=(c,i)=>fab.mat('lueur',{couleur:c,intensite:i,scintille:0});
function yeux(p,c,i=3,r=.013){ const h=p.userData.os.tete, k=p.userData.perso.f?.95:1; for(const s of [1,-1]){ const g=new THREE.Mesh(sph(r,6,4),lum(c,i)); g.position.set(s*.033*k,.1*k,.092*k); h.add(g); } return p; }
const O=(n,o)=>fab.objet(n,o), E=(p,o,b)=>(fab.equiper(p,o,b),p);
const teinte=(h,t)=>{ const c=new THREE.Color(h); return a=>[a[0]*(1-t)+c.r*t,a[1]*(1-t)+c.g*t,a[2]*(1-t)+c.b*t]; };
function lance(){ const b=fab.constructeur(3,.6); b.cyl(fab.mat('bois_sombre',{axe:'z'}),.016,1.9,0,0,.35,{vers:'z+'}); b.loft(fab.mat('acier_poli'),[{y:0,rx:.02,rz:.008,n:1},{y:.07,rx:.045,rz:.01,n:1},{y:.32,rx:.002,rz:.002,n:1}],0,0,1.3,{seg:8,vers:'z+'}); const g=b.fin('lance'); g.userData.fab='epee'; return g; }
function faux(){ const b=fab.constructeur(5,.7); b.cyl(fab.mat('bois_sombre',{axe:'z'}),.017,1.6,0,0,.3,{vers:'z+'}); b.prisme(fab.mat('acier'),[[1.06,-.02],[1.12,.03],[1.1,.3],[.98,.55],[.8,.72],[.94,.5],[1.02,.28],[1.02,.02]],.012,0,0,0,{plan:'zy'}); const g=b.fin('faux'); g.userData.fab='epee'; return g; }
export const ARMES={dague:()=>O('dague',{graine:2}),epee:()=>O('epee',{graine:2}),espadon:()=>{const g=O('epee',{graine:7});g.scale.set(1.5,1.3,1.42);return g;},rapiere:()=>{const g=O('epee',{graine:4,etat:.1});g.scale.set(.8,.5,1.12);return g;},lance,faux,hache:()=>O('hache',{graine:3}),masse:()=>O('masse',{graine:3}),fleau:()=>{const g=O('masse',{graine:9});g.scale.setScalar(1.18);return g;}};

/* ---- créatures sans squelette humain ---- */
function chien(c,os,braise){ const cr=c, P=[]; const a=(o,g,p,x)=>P.push({o,g,p,c:cr,ro:.7,...x});
  a('corps',sph(.17,12,8),[0,.52,.16],{s:[.8,.95,1.25]}); a('corps',sph(.14,12,8),[0,.5,-.18],{s:[.78,.85,1.3]});
  for(let i=0;i<5;i++) a('corps',tor(.145-.01*i,.014,12,4.4),[0,.52,.24-.1*i],{r:[0,0,.92+Math.PI/2+1.3],c:os,ro:.55});
  for(let i=0;i<7;i++) a('corps',cone(.022,.09,5),[0,.69-.006*i*i*.4,.3-.1*i],{r:[-.5,0,0],c:os});
  a('tete',sph(.105,10,8),[0,.68,.42],{s:[.85,.85,1.1]}); a('tete',box(.09,.07,.2),[0,.66,.57],{c:os}); a('machoire',box(.075,.03,.18),[0,.6,.55],{c:os});
  for(let i=0;i<4;i++) for(const s of [1,-1]) a('tete',cone(.01,.04,4),[s*.036,.615,.5+.04*i],{r:[Math.PI,0,0],c:'#e8dcc0'});
  for(const s of [1,-1]){ a('tete',cone(.03,.12,5),[s*.06,.79,.37],{r:[-.3,0,-s*.25]}); a('tete',sph(.017,6,4),[s*.05,.705,.5],{c:braise,em:5}); }
  a('queue',cone(.035,.42,6),[0,.56,-.52],{r:[-1.9,0,0]});
  for(const [n,x,z] of [['ag',.09,.26],['ad',-.09,.26],['rg',.09,-.27],['rd',-.09,-.27]]){ a(n,cyl(.05,.032,.27,7),[x,.39,z]); a(n+'2',cyl(.028,.02,.26,6),[x,.14,z+(n[0]==='r'?-.02:0)],{c:os}); a(n+'2',box(.055,.035,.09),[x,.018,z+.02],{c:cr}); }
  if(braise==='#ff5a1e') for(let i=0;i<6;i++) a('corps',ico(.03,0),[(i%2?.09:-.09),.58,.2-.09*i],{c:'#ff5a1e',em:4});
  return rig([['corps',null,0,.5,0],['tete','corps',0,.64,.34],['machoire','tete',0,.63,.46],['queue','corps',0,.56,-.36],...[['ag',.09,.26],['ad',-.09,.26],['rg',.09,-.27],['rd',-.09,-.27]].flatMap(([n,x,z])=>[[n,'corps',x,.5,z],[n+'2',n,x,.27,z]])],P); }
function vase(){ const P=[{o:'c',g:sph(.42,20,14),p:[0,.3,0],s:[1,.78,1],c:'#4f9a57',ro:.08}]; for(let i=0;i<9;i++){ const a=i*2.4,r=.12+.02*i; P.push({o:'c',g:sph(.03+.012*(i%3),8,6),p:[Math.cos(a)*r,.26+.05*(i%4),Math.sin(a)*r],c:'#c9f59a',em:1.3}); }
  for(let i=0;i<8;i++){ const a=i*.785; P.push({o:'b',g:sph(.13,10,6),p:[Math.cos(a)*.38,.05,Math.sin(a)*.38],s:[1,.45,1],c:'#3f7d47',ro:.1}); }
  P.push({o:'c',g:O('crane').children[0]?ico(.001):ico(.001),c:'#fff'}); for(const s of [1,-1]) P.push({o:'c',g:sph(.05,8,6),p:[s*.12,.42,.33],c:'#eaffc0',em:3}); return rig([['b',null,0,0,0],['c','b',0,.1,0]],P); }
function spore(){ const P=[{o:'c',g:cyl(.11,.17,.42,10),p:[0,.24,0],c:'#b9ae8c'},{o:'t',g:new THREE.SphereGeometry(.34,18,8,0,6.2832,0,1.7),p:[0,.42,0],s:[1,.72,1],c:'#7d8f35',ro:.5},{o:'t',g:cyl(.31,.12,.08,16),p:[0,.4,0],c:'#e6d8a4',ro:.8}];
  for(let i=0;i<14;i++){ const a=i*2.4,e=.25+.09*i; const R=.335; P.push({o:'t',g:sph(.035+.012*(i%3),7,5),p:[Math.cos(a)*R*Math.sin(e),.42+R*.72*Math.cos(e),Math.sin(a)*R*Math.sin(e)],c:'#d9ff8a',em:1.6}); }
  for(let i=0;i<6;i++){ const a=i*1.047; P.push({o:i%2?'p1':'p2',g:cyl(.03,.05,.2,6),p:[Math.cos(a)*.16,.08,Math.sin(a)*.16],r:[Math.sin(a)*.6,0,-Math.cos(a)*.6],c:'#8c8262'}); } for(const s of [1,-1]) P.push({o:'c',g:sph(.024,6,4),p:[s*.055,.31,.12],c:'#ffd27a',em:4});
  return rig([['c',null,0,0,0],['t','c',0,.38,0],['p1','c',0,.1,0],['p2','c',0,.1,0]],P); }
function sangsue(){ const P=[]; for(let i=0;i<6;i++) P.push({o:'s'+i,g:sph(.15-.014*Math.abs(i-1.5),12,8),p:[0,.13,.3-.15*i],s:[1,.85,1.1],c:i%2?'#8d4f74':'#a9668c',ro:.12});
  P.push({o:'s0',g:tor(.08,.026,14),p:[0,.16,.44],c:'#5a1530',ro:.2}); for(let i=0;i<8;i++){ const a=i*.785; P.push({o:'s0',g:cone(.012,.05,4),p:[Math.cos(a)*.065,.16+Math.sin(a)*.065,.46],r:[1.57,0,0],c:'#f0e6c8'}); }
  for(let i=0;i<12;i++) P.push({o:'s'+(1+i%4),g:cyl(.035,.035,.01,10),p:[Math.sin(i*2.1)*.1,.24-.02*(i%3),.2-.05*i],r:[.5*Math.sin(i),0,.6*Math.cos(i*1.7)],c:'#e8b23a',me:1,ro:.25});
  return rig([['s0',null,0,.13,.3],['s1','s0',0,.13,.15],['s2','s1',0,.13,0],['s3','s2',0,.13,-.15],['s4','s3',0,.13,-.3],['s5','s4',0,.13,-.45]],P); }
export function ver(tete){ const P=[]; if(tete){ P.push({o:'c',g:sph(.62,22,14),p:[0,.6,0],s:[1,.95,1.15],c:'#7da84c',ro:.25},{o:'c',g:tor(.4,.11,20),p:[0,.62,.6],c:'#7a2436',ro:.2},{o:'c',g:sph(.38,14,8),p:[0,.62,.57],s:[1,1,.5],c:'#1c040a',ro:.3});
    for(let k=0;k<3;k++)for(let i=0;i<14;i++){ const a=i*.4488+k*.2,R=.37-.1*k; P.push({o:'c',g:cone(.035,.2-.03*k,5),p:[Math.cos(a)*R,.62+Math.sin(a)*R,.76-.03*k],r:[1.3,0,0],c:'#f1e7c6',ro:.4}); }
    for(let i=0;i<7;i++) P.push({o:'c',g:cone(.07,.42,6),p:[(i-3)*.17,1.14-.05*Math.abs(i-3),-.05],r:[-.5,0,-(i-3)*.22],c:'#d9a441',me:.9,ro:.3}); for(let i=0;i<6;i++){ const s=i%2?1:-1; P.push({o:'c',g:sph(.05,8,6),p:[s*(.34+.05*(i>>1)),.86-.12*(i>>1),.4-.1*(i>>1)],c:'#ffd76a',em:5}); } }
  else { P.push({o:'c',g:sph(.55,20,12),p:[0,.5,0],s:[1,.92,.92],c:'#6f9a44',ro:.28},{o:'c',g:tor(.5,.07,20),p:[0,.5,0],c:'#48652c',ro:.35}); for(let i=0;i<5;i++) P.push({o:'c',g:cone(.05,.24,5),p:[(i-2)*.2,.98-.08*Math.abs(i-2),0],r:[-.4,0,-(i-2)*.35],c:'#d6caa0'}); }
  return rig([['c',null,0,.5,0]],P); }

/* k : { b: bâtisseur, h: échelle, a: {repos, bouge}, v: vitesse d'animation, f: type, ... } */
const mort=o=>({nature:'mort_vivant',...o});
export const CAST={
 rat:   {b:()=>fondre(O('rat',{taille_m:.42,couleur:'#5d5146'})),h:1.25,f:'rat'},
 bat:   {b:()=>fondre(O('chauve_souris',{})),h:1.2,f:'bat',fly:1.05},
 gob:   {b:()=>{const p=O('homme',{tenue:'villageois',casque:false,stature:1.4,corpulence:1.12,coiffure:'chauve',couleur:'#3c2c1c',couleur2:'#241e16',graine:8}); yeux(p,'#ffd24a',4); for(const s of [1,-1]){const o=new THREE.Mesh(cone(.024,.13,6),fab.mat('peau',{couleur:'#4f8f39'}));o.position.set(s*.115,.10,-.03);o.rotation.set(-.5,0,-s*1.25);p.userData.os.tete.add(o);} E(p,O('dague',{etat:.9}),'main_d'); return fondre(p,(c,f,q)=>f==='organique'&&q.mode!=='cheveux'?[.085,.30,.04]:c);},h:1,a:['repos','marche'],v:1.6,stoop:.35,os:{tete:1.4,main_g:1.3,main_d:1.3}},
 spore: {b:spore,h:1.25,f:'spore'},
 skel:  {b:()=>E(yeux(O('squelette',{graine:3}),'#7fd4ff',5,.02),O('epee',{etat:.9}),'main_d'),h:1,a:['garde','marche'],v:1.15},
 archer:{b:()=>E(yeux(O('squelette',{graine:5,casque:'heaume'}),'#ffb04a',5,.02),O('arc',{}),'main_g'),h:.98,a:['repos','marche'],v:1.1,wind:'arc'},
 ghoul: {b:()=>yeux(O('mort_vivant',{graine:4,couleur:'#4a4436',couleur2:'#2d2a24'}),'#c9ff6a',5),h:1,a:['errance','errance'],v:2.4,stoop:.3},
 cult:  {b:()=>E(yeux(O('moine',{couleur:'#6d1f1a',graine:6}),'#ff6a2a',6),O('grimoire',{ouvert:true}),'main_g'),h:1,a:['repos','marche'],v:1.1,cast:1},
 slime: {b:vase,h:1,f:'vase'},
 warg:  {b:()=>chien('#6b5a44','#d8ccaa','#ffb03a'),h:1.12,f:'chien'},
 hound: {b:()=>chien('#3a1512','#7a2a1c','#ff5a1e'),h:1.25,f:'chien'},
 spec:  {b:()=>O('moine',{couleur:'#9fd4e0',graine:9}),h:1.02,a:['repos','errance'],v:.6,ghost:'#5fc8e8',fly:.12},
 wraith:{b:()=>O('dame',{couleur:'#a98ad8',graine:9,nature:'mort_vivant'}),h:1.12,a:['repos','errance'],v:.8,ghost:'#9a5cff',fly:.18},
 leech: {b:sangsue,h:1.2,f:'ver'},
 statue:{b:()=>fondre(E(E(O('chevalier',{graine:2}),O('epee',{}),'main_d'),O('bouclier',{}),'avant_bras_g'),()=>[.17,.175,.2]),h:1.22,a:['garde','garde'],v:0,stone:1},
 howler:{b:()=>yeux(O('femme',{tenue:'noble',nature:'mort_vivant',couleur:'#7a3a52',cheveux:'#c9c2b4',graine:5}),'#ff9ad0',6),h:1.03,a:['errance','marche'],v:1.2,scream:1},
 bearer:{b:()=>{const p=O('soldat',{tenue:'chevalier',casque:'plat',graine:4,couleur:'#33404d'}); const s=O('bouclier',{couleur:'#5c6a78',couleur2:'#c9a45a'}); s.scale.set(1.45,1.7,1.4); E(p,s,'avant_bras_g'); E(p,O('masse',{}),'main_d'); return p;},h:1.12,a:['garde','marche'],v:1,haut:'garde'},
 necro: {b:()=>E(yeux(O('moine',{couleur:'#2c1a40',graine:3,nature:'mort_vivant'}),'#c07aff',7),O('baton_mage',{couleur:'#a050ff'}),'main_d'),h:1.08,a:['repos','marche'],v:.9,cast:1},
 ogre:  {b:()=>{const p=O('homme',mort({tenue:'villageois',casque:false,stature:2.35,corpulence:1.3,coiffure:'chauve',couleur:'#5a3a22',graine:5})); yeux(p,'#ffcf4a',4); const m=O('masse',{etat:.9}); m.scale.setScalar(1.35); E(p,m,'main_d'); for(const s of [1,-1]){const t=new THREE.Mesh(cone(.014,.07,5),fab.mat('os'));t.position.set(s*.028,.055,.095);p.userData.os.tete.add(t);} return p;},h:1,a:['repos','marche'],v:.85,big:1,stoop:.22,os:{tete:.86,bras_g:1.22,bras_d:1.22,poitrine:1.12}},
 forge: {b:()=>{const p=O('homme',mort({tenue:'villageois',casque:false,stature:1.95,corpulence:1.25,couleur:'#2a1c18',couleur2:'#1c1614',graine:6})); yeux(p,'#ff7a1a',8,.017); E(p,O('masse',{}),'main_d'); for(let i=0;i<7;i++){const t=new THREE.Mesh(ico(.028,0),lum('#ff5a14',5));t.position.set(Math.sin(i*2.1)*.13,.03+.05*(i%4),.12*(i%2?1:-1));p.userData.os.poitrine.add(t);} return p;},h:1,a:['repos','marche'],v:1,ember:1},
 bomber:{b:()=>{const p=O('mort_vivant',{graine:7,couleur:'#3a2018',couleur2:'#2a1812'}); yeux(p,'#ff9a2a',8,.017); const t=O('tonneau',{}); t.scale.setScalar(.48); t.position.set(0,-.15,-.24); p.userData.os.poitrine.add(t); const l=new THREE.Mesh(sph(.07,8,6),lum('#ff7a1a',7)); l.position.set(0,.02,.13); p.userData.os.poitrine.add(l); return p;},h:1,a:['errance','course'],v:1,ember:1},
 knight:{b:()=>E(E(yeux(O('chevalier',{graine:9,couleur:'#1d2233',etat:.8}),'#7a9aff',8,.016),O('epee',{etat:.7}),'main_d'),O('bouclier',{couleur:'#1a2030',couleur2:'#7a1f1f',etat:.8}),'avant_bras_g'),h:1.16,a:['garde','marche'],v:1,haut:'garde'},
 jailer:{b:()=>{const p=O('homme',mort({tenue:'chevalier',stature:2.5,corpulence:1.28,casque:'heaume',couleur:'#2c2a22',etat:.95,graine:11})); yeux(p,'#ff9a2a',9,.018); const m=O('masse',{}); m.scale.setScalar(1.7); E(p,m,'main_d'); for(let i=0;i<4;i++){const c=O('cle',{matiere:'or'}); c.scale.setScalar(2.1); c.position.set(-.18+.05*i,-.05,.16); c.rotation.set(1.4,0,.2*i); p.userData.os.bassin.add(c);} return p;},h:1,a:['repos','marche'],v:.9,big:1},
 arch:  {b:()=>{const p=O('moine',{stature:2.45,couleur:'#4a2a4a',nature:'mort_vivant',graine:12}); const g=O('grimoire',{ouvert:true,couleur:'#5a1838'}); g.scale.setScalar(1.7); E(p,g,'main_g'); E(p,O('baton_mage',{couleur:'#ff6ab8'}),'main_d'); const b=new THREE.Mesh(tor(.1,.02,16),fab.mat('lin')); b.rotation.x=1.57; b.position.set(0,.1,0); p.userData.os.tete.add(b); return p;},h:1,a:['repos','marche'],v:.7,cast:1,big:1},
 worm:  {b:()=>ver(true),h:1,f:'worm',big:1},
 ossu:  {b:()=>{const p=O('squelette',{stature:3.1,graine:13,couleur:'#d8c08a'}); yeux(p,'#ffb52a',11,.022); const t=p.userData.os.tete; const c=new THREE.Mesh(tor(.1,.014,20),fab.mat('or')); c.rotation.x=1.57; c.position.set(0,.17,0); t.add(c); for(let i=0;i<9;i++){const a=i*.698; const s=new THREE.Mesh(cone(.016,.13,4),fab.mat('or')); s.position.set(Math.cos(a)*.1,.23,Math.sin(a)*.1); t.add(s);} for(let i=0;i<7;i++){const s=new THREE.Mesh(cone(.03,.34,5),fab.mat('os')); s.position.set((i-3)*.07,.14,-.13); s.rotation.set(-.7,0,-(i-3)*.3); p.userData.os.poitrine.add(s);} const w=O('epee',{}); w.scale.set(1.8,1.6,1.5); E(p,w,'main_d'); return p;},h:1,a:['garde','marche'],v:.75,big:1},
 champignon:{b:()=>rig([['c',null,0,0,0]],[{o:'c',g:cyl(.04,.06,.3,7),p:[0,.14,0],c:'#c4bb98'},{o:'c',g:new THREE.SphereGeometry(.17,12,6,0,6.2832,0,1.6),p:[0,.27,0],s:[1,.75,1],c:'#6f7f2c',ro:.45},{o:'c',g:sph(.03,6,4),p:[.07,.38,.05],c:'#dcff8a',em:2.2},{o:'c',g:sph(.024,6,4),p:[-.08,.36,.04],c:'#dcff8a',em:2.2},{o:'c',g:sph(.02,6,4),p:[.01,.4,-.06],c:'#dcff8a',em:2.2}])},
 craneBas:{b:()=>rig([['c',null,0,0,0]],crane(0,0,0,1,0,0))},
 osEpars:{b:()=>ossements(1)}, osEpars2:{b:()=>ossements(5)}, osEpars3:{b:()=>ossements(9)},
 statueFixe:{b:()=>figer(E(E(O('chevalier',{graine:2}),O('epee',{}),'main_d'),O('bouclier',{}),'avant_bras_g'),'garde',()=>[.2,.2,.22])},
 osFixe:{b:()=>figer(O('squelette',{graine:8,etat:.8}),'gisant',null,true)},
 hero:  {b:()=>{const p=O('chevalier',{graine:1,couleur:'#1f4664',etat:.3}); const o=p.userData.os; const t=O('torche',{murale:false}); E(p,t,'main_g'); const pl=new THREE.Mesh(cone(.045,.24,7),fab.mat('velours',{couleur:'#a02018'})); pl.position.set(0,.27,-.06); pl.rotation.x=-.7; o.tete.add(pl); return p;},h:1.02,a:['repos','course'],v:1},
};
/* ossements légers : ~150 triangles par crâne au lieu de 736 */
const OSC=['#d9ceb0','#c4b48f','#b09c74','#e2d9c0'];
function crane(x,y,z,s,ry,k){ const c=OSC[k%4],q=new THREE.Matrix4().makeRotationY(ry),P=(a,b,d)=>{ const v=new THREE.Vector3(a*s,b*s,d*s).applyMatrix4(q); return [x+v.x,y+v.y,z+v.z]; }; const r=[0,ry,0];
  return [{o:'c',g:sph(.075,9,7),p:P(0,.105,-.012),r,s:[s*.92,s,s*1.12],c},{o:'c',g:box(.085,.06,.05),p:P(0,.055,.045),r,s,c},{o:'c',g:box(.07,.028,.05),p:P(0,.016,.04),r,s,c:OSC[(k+2)%4]},...[1,-1].map(e=>({o:'c',g:sph(.021,6,5),p:P(e*.029,.092,.062),r,s,c:'#0c0806',ro:1})),{o:'c',g:cone(.011,.026,4),p:P(0,.062,.07),r,s,c:'#0c0806'}]; }
function ossements(g){ let n=g*7919; const a=()=>{ n=(n*16807)%2147483647; return n/2147483647; }, P=[]; for(let i=0;i<13;i++){ const an=a()*6.28,r=.40*Math.sqrt(a()),h=.02+.10*(1-r/.42)*a(),l=.16+.16*a(),x=Math.cos(an)*r,z=Math.sin(an)*r,ry=a()*6.28,rz=1.57+(a()-.5)*.5,c=OSC[(a()*4)|0]; P.push({o:'c',g:cyl(.011,.011,l,5),p:[x,h,z],r:[0,ry,rz],c}); const dx=Math.cos(ry)*l*.5,dz=-Math.sin(ry)*l*.5; for(const e of [1,-1]) P.push({o:'c',g:ico(.021,0),p:[x+dx*e,h,z+dz*e],c}); }
  for(let i=0;i<5;i++){ const an=a()*6.28,r=.34*a(); P.push({o:'c',g:tor(.075,.008,8,3.6),p:[Math.cos(an)*r,.02,Math.sin(an)*r],r:[a()*.6,a()*6,0],c:OSC[(a()*4)|0]}); } for(let i=0;i<3;i++){ const an=a()*6.28,r=.24*a(); P.push(...crane(Math.cos(an)*r,.03+.06*a(),Math.sin(an)*r,1.05,a()*6.28,(a()*4)|0)); } return rig([['c',null,0,0,0]],P); }
/* fige une pose dans la géométrie : statues et gisants deviennent du décor */
function figer(p,pose,tint,debout){ fab.animer(p,pose,0); if(debout){ const r=p.userData.os.racine; r.rotation.set(0,0,0); r.position.set(0,0,0); } p.updateMatrixWorld(true); const g=new THREE.Group(), iv=new THREE.Matrix4().copy(p.matrixWorld).invert(), v=new THREE.Vector3();
  p.traverse(o=>{ if(!o.isMesh||!o.material.userData.fabFamille) return; const n=o.geometry.clone(); if(o.isSkinnedMesh){ const P=n.attributes.position; for(let i=0;i<P.count;i++){ o.getVertexPosition(i,v); P.setXYZ(i,v.x,v.y,v.z); } n.deleteAttribute('skinIndex'); n.deleteAttribute('skinWeight'); const A=n.attributes.aFab; n.computeVertexNormals(); }
    const m=new THREE.Mesh(n,o.material); m.applyMatrix4(iv.clone().multiply(o.matrixWorld)); g.add(m); }); return fondre(g,tint); }
const cache={};
export function modele(k){ if(cache[k]) return cache[k]; const C=CAST[k]||CAST.gob; let r=C.b(); if(r.isObject3D) r=fondre(r); r.def=C; if(r.geometry.boundingBox) r.haut=r.geometry.boundingBox.max.y; return cache[k]=r; }
export function ver2(){ return cache.ver2||(cache.ver2=ver(false)); }
/* accessoires fondus, par nom */
export function accessoire(n,o,tint){ const k='§'+n+JSON.stringify(o||{})+(tint?'t':''); return cache[k]||(cache[k]=fondre(O(n,o),tint)); }
export function arme(id){ return cache['@'+id]||(cache['@'+id]=fondre((()=>{const g=(ARMES[id]||ARMES.epee)(),w=new THREE.Group(); w.add(g); return w;})())); }
export function bijou(t){ return cache['j'+t]||(cache['j'+t]=t==='ring'?rig([['c',null,0,0,0]],[{o:'c',g:tor(.13,.028,24),p:[0,.2,0],c:'#e8c05a',me:1,ro:.2},{o:'c',g:ico(.05,0),p:[0,.36,0],c:'#ff5a5a',em:2,ro:.1}]):rig([['c',null,0,0,0]],[{o:'c',g:tor(.17,.012,24),p:[0,.32,0],c:'#d8dce8',me:1,ro:.25},{o:'c',g:ico(.075,0),p:[0,.1,0],c:'#5ad0ff',em:2,ro:.1}])); }
