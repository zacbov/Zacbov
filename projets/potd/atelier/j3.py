from pw import *
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8131); p,b,g=ouvre('http://127.0.0.1:8131/dev.html?qualite=haute#test',1280,720)
g.wait_for_function('window.PRET',timeout=240000); g.wait_for_timeout(1100)
g.evaluate('''()=>{ window.av=(n,dt=.033)=>{ let r; for(let i=0;i<n;i++) r=JEU.tick(dt); JEU.image(r[0],1,r[1]); return JEU.MODE; };
 window.va=(px,py,h,ax,ay,t)=>{ const J=JEU.J,q=JEU.noeud(JEU.xDe(px),JEU.zDe(py),h); J.x=JEU.RES.X[q];J.z=JEU.RES.Z[q];J.y=JEU.RES.Y[q]; J.lacet=Math.atan2(-(JEU.xDe(ax)-J.x),-(JEU.zDe(ay)-J.z)); J.tangage=t??-.05; J.tl=J.lacet;J.tt=J.tangage; JEU.S.qJ=-1; JEU.S.tChamp=0; };
 window.face=i=>{ const J=JEU.J,p=i.b?i.b.position:i.m?i.m.position:i, a=i.b?i.b.rotation.y:i.m?i.m.rotation.y:0; const q=JEU.noeud(p.x+Math.sin(a)*1.5,p.z+Math.cos(a)*1.5,i.y); J.x=JEU.RES.X[q];J.y=JEU.RES.Y[q];J.z=JEU.RES.Z[q]; J.lacet=Math.atan2(-(p.x-J.x),-(p.z-J.z)); J.tangage=Math.atan2(i.y+i.h-J.y-1.66,1.5); J.tl=J.lacet;J.tt=J.tangage; };
 window.vide=()=>{ for(const z of JEU.S.inf) z.act.retire(); JEU.S.inf.length=0; JEU.S.tDir=99; };
 window.met=(t,px,py,h,e)=>JEU.faire(t,JEU.noeud(JEU.xDe(px),JEU.zDe(py),h),e||"chasse"); }''')
I=[]
def snap(n): g.screenshot(path=S+f'u_{n}.png'); I.append(n)
av=lambda n,dt=.033: g.evaluate('([n,dt])=>av(n,dt)',[n,dt])
g.evaluate('()=>{ JEU.SAUVE.armes=["seringueur","gelules","nebuliseur"]; JEU.partir(); JEU.S.aFaire.length=0; JEU.J.invul=1e9; vide(); }')
g.evaluate('()=>{ va(4150,1650,0,4150,1200); met("etudiant",4150,1615,0).alerte=9; met("blouse",4128,1590,0); met("garde",4170,1560,0); }'); av(38); snap('attaque')
g.evaluate('()=>{ for(const z of JEU.S.inf) z.encaisse(9999,true,{x:0,y:0,z:-1}); }'); av(45); g.evaluate('()=>{JEU.J.tangage=-.5;}'); av(3); snap('sol')
g.evaluate('()=>{ vide(); JEU.changer("gelules"); va(4320,800,15.25,4700,745); const a=met("blouse",4480,760,15.25),b=met("coureur",4560,745,15.25); }'); av(18); g.evaluate('JEU.clic(true,false)'); av(1,.02); snap('pompe'); g.evaluate('JEU.clic(false,false)')
g.evaluate('()=>{ vide(); JEU.changer("nebuliseur"); va(2200,1720,-3.3,2480,1560,.05); met("jardinier",2330,1650,-3.3); met("etudiant",2380,1680,-3.3); }'); av(22); g.evaluate('JEU.clic(true,false)'); av(6,.03); snap('jardin'); g.evaluate('JEU.clic(false,false)')
for l in ['honneur','biblio','cour','gromaire','resto','terrasse','jardin','galerie']:
    g.evaluate('l=>{ vide(); face(JEU.S.inter.find(i=>i.lieu===l)); }',l); av(6); snap('t_'+l)
g.evaluate('()=>{ vide(); va(4612,880,15.6,4612,1300,-.1); }'); av(8); print(g.evaluate('JEU.cible&&JEU.cible.k')); snap('fenetre')
g.evaluate('()=>{ JEU.interagir(JEU.cible); }'); av(48); snap('cable'); av(70); print(g.evaluate('[JEU.J.y,JEU.J.vie,JEU.LIEU_DE(JEU.J.x,JEU.J.z,JEU.J.y)]'))
g.evaluate('()=>{ vide(); va(4612,1310,0,4612,900,.35); }'); av(5); snap('bas')
c=Image.new('RGB',(1920,540*((len(I)+1)//2)))
for i,n in enumerate(I): c.paste(Image.open(S+f'u_{n}.png').convert('RGB').resize((960,540)),(i%2*960,i//2*540))
c.save(S+'pu.jpg',quality=86); b.close(); p.stop()
