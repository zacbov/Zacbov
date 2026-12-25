from pw import *
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8133); p,b,g=ouvre('http://127.0.0.1:8133/dev.html?qualite=basse#test',480,300)
g.wait_for_function('window.PRET',timeout=240000); g.wait_for_timeout(1000)
g.evaluate('''()=>{ JEU.partir(); JEU.S.aFaire.length=0; for(const z of JEU.S.inf) z.act.retire(); JEU.S.inf.length=0; JEU.S.tDir=1e9; document.getElementById("hud").style.display="none"; for(const k of Object.keys(JEU.uLieu.value)) JEU.uLieu.value[k]=1;
 window.vi=k=>{ const i=JEU.S.inter[k]; if(!i) return null; const o=i.b||i.m||i.ob||i.s.m, a=o.rotation.y, c=JEU.camera; c.rotation.order="YXZ"; c.position.set(o.position.x+Math.sin(a+.35)*2.2,i.y+1.6,o.position.z+Math.cos(a+.35)*2.2); c.rotation.set(-.12-(i.k==="fouille"?.35:0),a+.35,0); c.fov=62; c.updateMatrixWorld(); JEU.image(i.y,1,false); return i.k+" "+(i.lieu||i.type||i.c||i.s.nom)+" "+Math.round(JEU.pxDe(i.x))+","+Math.round(JEU.pyDe(i.z)); }; }''')
c=Image.new('RGB',(480*6,300*7)); k=0
from PIL import ImageDraw
d=ImageDraw.Draw(c)
for i in range(42):
    r=g.evaluate('k=>vi(k)',i); 
    if not r: break
    g.screenshot(path=S+'z.png'); c.paste(Image.open(S+'z.png').convert('RGB'),(i%6*480,i//6*300)); d.text((i%6*480+6,i//6*300+4),r,fill='red')
c.resize((1920,1400)).save(S+'pp.jpg',quality=88); b.close(); p.stop()
