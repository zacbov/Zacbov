from pw import *
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8151); p,b,g=ouvre('http://127.0.0.1:8151/dev.html?qualite=haute#test',1280,720)
g.wait_for_function('window.PRET',timeout=240000); g.wait_for_timeout(1000)
g.evaluate('''()=>{ window.av=(n,dt=.033)=>{ let r; for(let i=0;i<n;i++) r=JEU.tick(dt); JEU.image(r[0],1,r[1]); return JEU.MODE; };
 window.va=(px,py,h,ax,ay,t)=>{ const J=JEU.J,q=JEU.noeud(JEU.xDe(px),JEU.zDe(py),h); J.x=JEU.RES.X[q];J.z=JEU.RES.Z[q];J.y=JEU.RES.Y[q]; J.lacet=Math.atan2(-(JEU.xDe(ax)-J.x),-(JEU.zDe(ay)-J.z)); J.tangage=t??-.05; J.tl=J.lacet;J.tt=J.tangage; JEU.S.qJ=-1; JEU.S.tChamp=0; };
 window.vide=()=>{ for(const z of JEU.S.inf) z.act.retire(); JEU.S.inf.length=0; };
 window.met=(t,px,py,h,e)=>JEU.faire(t,JEU.noeud(JEU.xDe(px),JEU.zDe(py),h),e||"chasse"); }''')
I=[]
def snap(n): g.screenshot(path=S+f'v_{n}.png'); I.append(n)
av=lambda n,dt=.033: g.evaluate('([n,dt])=>av(n,dt)',[n,dt])
# boss
g.evaluate('()=>{ Object.assign(JEU.SAUVE,{sorties:3,armes:["seringueur","gelules"],comp:["quinquina","fluor","theriaque","codex"],lieux:["cour"]}); JEU.partir(); }'); av(30)
print('boss', g.evaluate('JEU.S.boss?[JEU.S.boss.type,Math.round(JEU.pxDe(JEU.S.boss.x)),Math.round(JEU.pyDe(JEU.S.boss.z)),JEU.S.boss.pv,JEU.S.boss.ech]:null'), g.evaluate('JEU.S.inter.filter(i=>i.k==="composant").map(i=>i.c+":"+i.actif)'))
g.evaluate('()=>{ vide(); JEU.J.invul=1e9; va(3500,1576,0,3900,1576); JEU.S.boss=met("prof",3590,1570,0); met("etudiant",3680,1600,0); JEU.S.boss.alerte=9; }'); av(14); snap('boss')
# tuer le boss
g.evaluate('()=>{ JEU.S.boss.encaisse(1e5,true,{x:0,y:0,z:-1}); }'); av(50); snap('bossmort')
# dernier composant puis sortie
i=g.evaluate('''()=>{ vide(); const S=JEU.S, i=S.inter.find(i=>i.k==="composant"&&i.actif); JEU.interagir(i); av(10); return [i.c,JEU.J.comp.slice()]; }'''); print('comp',i)
r=g.evaluate('''()=>{ const S=JEU.S,s=S.inter.find(i=>i.k==="sortie"&&i.actif), q=JEU.noeud(s.x,s.z,s.y); JEU.J.x=JEU.RES.X[q];JEU.J.z=JEU.RES.Z[q];JEU.J.y=JEU.RES.Y[q]; JEU.J.lacet=Math.atan2(-(s.x-JEU.J.x),-(s.z-JEU.J.z))+Math.PI; JEU.interagir(s); return s.s?s.s.nom:0; }'''); av(150); snap('appel')
n=0
while g.evaluate('JEU.MODE')=='sortie' and n<60: av(30); g.evaluate('()=>{JEU.J.vie=100}'); n+=1
print(r,'fin apres',n,'s',g.evaluate('[JEU.MODE,JEU.SAUVE.fini,JEU.SAUVE.comp.length]')); av(120); g.wait_for_timeout(1500); snap('final')
# aube
g.evaluate('()=>{ JEU.partir(); }'); av(30); g.evaluate('()=>{ JEU.S.reste=2; JEU.J.invul=1e9; va(4470,1500,0,4200,1500); }'); av(140); print('aube',g.evaluate('[JEU.S.fureur,JEU.S.inf.length,JEU.MODE,document.querySelector("#temps").textContent]')); av(200); snap('aube')
g.keyboard.press('Tab'); av(3); g.wait_for_timeout(400); snap('plan'); g.keyboard.press('Tab')
g.evaluate('()=>{ JEU.ouvreCarnet("titre"); }'); g.wait_for_timeout(1200); snap('carnet')
c=Image.new('RGB',(1920,540*((len(I)+1)//2)))
for i,n in enumerate(I): c.paste(Image.open(S+f'v_{n}.png').convert('RGB').resize((960,540)),(i%2*960,i//2*540))
c.save(S+'pv.jpg',quality=88); b.close(); p.stop()
