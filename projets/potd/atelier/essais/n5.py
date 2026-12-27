from pw import *
import sys,json
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'; port=int(sys.argv[1]); V=json.loads(sys.argv[2]); serveur(S+'v2/jeu',port); p,b,g=ouvre(f'http://127.0.0.1:{port}/dev.html?qualite=basse#test',800,450)
g.set_default_timeout(280000); g.wait_for_function('window.PRET',timeout=280000); g.evaluate('()=>{ JEU.partirVisite(); JEU.toutesPortes(); document.querySelector("#hud").style.display="none";  }')
I=[]
for i,(x,y,h,l,t) in enumerate(V):
    r=g.evaluate('([x,y,h,l,t])=>{ const X=JEU,J=X.J; J.x=X.xDe(x);J.z=X.zDe(y);J.y=h;J.lacet=l;J.tangage=t;J.vx=J.vz=0;J.auSol=true;X.FONDU=1; for(let k=0;k<12;k++) X.tick(.05); const p=X.pieceDe(J.x,J.z,J.y); for(let k=0;k<6;k++) X.image(J.y,1,false,.5); return [p&&p.n,X.lieuEn(J.x,J.z,J.y),Math.round(X.pxDe(J.x)),Math.round(X.pyDe(J.z)),+J.y.toFixed(2),X.renderer.info.render.calls]; }',[x,y,h,l,t]); print(i,r); g.screenshot(path=f'n5_{i}.png',timeout=280000); I.append(Image.open(f'n5_{i}.png').resize((660,371)))
n=len(I); o=Image.new('RGB',(1980,371*((n+2)//3))); [o.paste(q,(660*(k%3),371*(k//3))) for k,q in enumerate(I)]; o.save('n5.png'); b.close(); p.stop()
