from pw import *
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8111); p,b,g=ouvre('http://127.0.0.1:8111/dev.html?qualite=moyenne#test',1280,720)
g.wait_for_function('window.PRET',timeout=240000); g.wait_for_timeout(1100)
g.evaluate('''()=>{ window.av=(n,dt=.033)=>{ let r; for(let i=0;i<n;i++) r=JEU.tick(dt); JEU.image(r[0],1,r[1]); return JEU.MODE; };
 window.va=(px,py,h,ax,ay)=>{ const J=JEU.J,q=JEU.noeud(JEU.xDe(px),JEU.zDe(py),h); J.x=JEU.RES.X[q];J.z=JEU.RES.Z[q];J.y=JEU.RES.Y[q]; J.lacet=Math.atan2(-(JEU.xDe(ax)-J.x),-(JEU.zDe(ay)-J.z)); J.tangage=-.05; J.tl=J.lacet;J.tt=J.tangage; JEU.S.qJ=-1; };
 window.vide=()=>{ for(const z of JEU.S.inf) z.act.retire(); JEU.S.inf.length=0; JEU.S.tDir=99; };
 window.met=(t,px,py,h,e)=>{ const q=JEU.noeud(JEU.xDe(px),JEU.zDe(py),h); return JEU.faire(t,q,e||"chasse"); }; }''')
I=[]
def snap(n): g.screenshot(path=S+f'u_{n}.png'); I.append(n)
g.evaluate('JEU.partir()'); av=lambda n,dt=.033: g.evaluate('([n,dt])=>av(n,dt)',[n,dt]); av(20)
# combat dans le hall
g.evaluate('()=>{ JEU.J.invul=1e9; vide(); va(3420,1576,0,3900,1576); const L=[met("blouse",3560,1570,0),met("etudiant",3600,1590,0),met("garde",3640,1560,0),met("coureur",3700,1585,0)]; L.forEach(z=>{z.alerte=30;}); JEU.S.tChamp=0; }')
av(34); snap('combat')
g.evaluate('()=>{ JEU.J.tangage=.0; JEU.clic(true,false); }'); av(1,.016); snap('tir'); g.evaluate('JEU.clic(false,false)')
g.evaluate('()=>{ for(const z of JEU.S.inf.slice(0,2)) z.encaisse(999,true,{x:.98,y:0,z:0}); }'); av(40); g.evaluate('JEU.J.tangage=-.35'); av(2); snap('morts')
# lieu rallumé
g.evaluate('()=>{ vide(); const i=JEU.S.inter.find(i=>i.lieu==="honneur"); const J=JEU.J; const q=JEU.noeud(i.x,i.z,i.y); J.x=i.x+(3700-3700)*.1; J.x=JEU.RES.X[q];J.z=JEU.RES.Z[q]; J.lacet=Math.atan2(-(i.levier.position.x-J.x),-(i.levier.position.z-J.z)); J.tangage=-.1; }'); av(8); print('cible',g.evaluate('JEU.cible&&JEU.cible.k')); snap('tableau')
g.evaluate('()=>{ JEU.interagir(JEU.S.inter.find(i=>i.lieu==="honneur")); JEU.S.tDir=99; }'); g.evaluate('va(3420,1576,0,3900,1576)'); av(90); g.evaluate('vide()'); g.wait_for_timeout(700); av(2); snap('allume')
g.evaluate('()=>{ vide(); const i=JEU.S.inter.find(i=>i.c==="theriaque"); va(3440,640,0,3440,690); }'); av(20); snap('composant')
g.evaluate('()=>{ vide(); const i=JEU.S.inter.find(i=>i.k==="sortie"); const J=JEU.J,p=i.s.p; const q=JEU.noeud(p.x+Math.sin(p.a)*2.2,p.z+Math.cos(p.a)*2.2,p.y); J.x=JEU.RES.X[q];J.y=JEU.RES.Y[q];J.z=JEU.RES.Z[q]; J.lacet=Math.atan2(-(p.x-J.x),-(p.z-J.z)); J.tangage=-.15; }'); av(20); snap('sortie')
g.evaluate('()=>{ vide(); const i=JEU.S.inter.filter(i=>i.k==="fouille").sort((a,b)=>Math.hypot(a.x-40,a.z-0)-Math.hypot(b.x-40,b.z-0))[0]; const J=JEU.J; const q=JEU.noeud(i.x,i.z,i.y); J.x=JEU.RES.X[q];J.y=JEU.RES.Y[q];J.z=JEU.RES.Z[q]; J.lacet=Math.atan2(-(i.x-J.x),-(i.z-J.z)); J.tangage=-.6; }'); av(20); snap('fouille')
g.evaluate('JEU.pause()'); snap('pause'); g.evaluate('JEU.ouvreCarnet("planque")'); snap('carnet')
g.evaluate('()=>{ JEU.MODE="sortie"; JEU.J.sac.push({nom:"Microscope en laiton",v:16},{nom:"Coton hydrophile",v:1},{nom:"Coton hydrophile",v:1}); JEU.J.comp.push("codex"); JEU.fin(true); }'); g.wait_for_timeout(1100); snap('fin')
c=Image.new('RGB',(1920,540*((len(I)+1)//2)))
for i,n in enumerate(I): c.paste(Image.open(S+f'u_{n}.png').convert('RGB').resize((960,540)),(i%2*960,i//2*540))
c.save(S+'pu.jpg',quality=88); b.close(); p.stop()
