from pw import *
from PIL import Image,ImageDraw
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8132); p,b,g=ouvre('http://127.0.0.1:8132/dev.html?qualite=basse#test',480,300)
g.wait_for_function('window.PRET',timeout=240000); g.wait_for_timeout(1000)
g.evaluate('''()=>{ JEU.partir(); JEU.S.aFaire.length=0; for(const z of JEU.S.inf) z.act.retire(); JEU.S.inf.length=0; JEU.S.tDir=1e9; document.getElementById("hud").style.display="none"; for(const k of Object.keys(JEU.uLieu.value)) JEU.uLieu.value[k]=1;
 window.vp=(px,py,h)=>{ const p=JEU.murPlat(px,py,h,.02); if(!p) return null; const c=JEU.camera; c.rotation.order="YXZ"; c.position.set(p.x+Math.sin(p.a)*3,p.y+1.55,p.z+Math.cos(p.a)*3); c.rotation.set(0,p.a,0); c.fov=60; c.updateMatrixWorld(); JEU.uTorche&&0; JEU.image(p.y,1,false); return [Math.round(JEU.pxDe(p.x)),Math.round(JEU.pyDe(p.z)),Math.round(p.a*57.3)]; }; }''')
C=[('biblio',[(4277,878,15.25),(4100,890,15.25),(4140,890,15.25),(4020,890,15.25),(4240,880,15.25),(4015,850,15.25),(4205,775,15.25)]),('terrasse',[(3205,740,0),(3205,800,0),(3330,700,0),(3330,640,0)]),('jardin',[(2545,1800,-3.3),(2545,1700,-3.3),(2545,1900,-3.3),(2545,1250,-3.3)]),('galerie',[(3700,880,0),(3620,880,0),(3840,880,0),(4000,880,0),(3960,820,0),(4060,880,0)]),('cour',[(4225,1440,0),(4225,1700,0),(4225,1230,0),(4240,915,0),(4400,915,0)]),('arcades',[(4110,1262,0),(4110,1100,0)]),('honneur',[(3560,1660,0),(3420,1650,0)]),('escalier',[(4180,772,0)]),('etudiants',[(3515,640,0)]),('resto',[(2575,1290,0),(2575,1100,0)])]
L=[(n,q) for n,l in C for q in l]; c=Image.new('RGB',(480*6,300*((len(L)+5)//6))); d=ImageDraw.Draw(c)
for i,(n,q) in enumerate(L):
    r=g.evaluate('a=>vp(...a)',list(q)); g.screenshot(path=S+'z.png'); c.paste(Image.open(S+'z.png').convert('RGB'),(i%6*480,i//6*300)); d.text((i%6*480+6,i//6*300+4),f'{n} {q} -> {r}',fill='red')
c.resize((1920,200*((len(L)+5)//6))).save(S+'pp.jpg',quality=88); b.close(); p.stop()
