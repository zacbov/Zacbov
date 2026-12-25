# j7.py port 'js préparation' 'json [[px,py,niv,cap,tang,opt]]' : vues en jeu avec affichage
import sys,time,json; sys.path.insert(0,'/tmp/claude-0/s/242061180331/scratchpad/at'); from pw import *
from PIL import Image
D='/tmp/claude-0/s/242061180331/scratchpad/v2/jeu'; port=int(sys.argv[1]); h=serveur(D,port)
p,b,g=ouvre(f'http://127.0.0.1:{port}/dev.html?qualite=moyenne#test',1280,720)
g.wait_for_function('window.PRET===1',timeout=240000)
print(g.evaluate(sys.argv[2]))
V=json.loads(sys.argv[3]); I=[]
for i,v in enumerate(V):
    r=g.evaluate('''(v)=>{ const X=JEU,J=X.J,o=v[5]||{}; X.FONDU=1; if(o.js) (0,eval)(o.js)(X); if(v[0]!==null){ const y=X.altDe(v[2]); const s=X.sol(X.xDe(v[0]),X.zDe(v[1]),y+.6); J.x=X.xDe(v[0]);J.z=X.zDe(v[1]);J.y=s.k>=0?s.h:y; J.lacet=v[3]; J.tangage=v[4]||0; J.tl=J.tt=undefined; J.vx=J.vz=0; X.S.qJ=-9; } J.torche=!!o.torche; J.invul=99; for(let k=0;k<(o.n||12);k++) X.tick(1/30); X.FONDU=1; X.EXPOSITION.v=0; for(let k=0;k<14;k++) X.image(0,1,true,.5); return [X.pieceDe(J.x,J.z,J.y)?.n,X.renderer.info.render.calls,(X.renderer.info.render.triangles/1e6).toFixed(2)]; }''',v); g.wait_for_timeout(350); print(v[:4],r)
    f=f'/tmp/claude-0/s/242061180331/scratchpad/at/jj{i}.png'; g.screenshot(path=f,timeout=200000); I.append(Image.open(f))
n=len(I); c=2 if n<=4 else 3; w,hh=(1000,562) if c==2 else (680,382); o=Image.new('RGB',(w*c,hh*((n+c-1)//c))); [o.paste(im.resize((w,hh)),(w*(i%c),hh*(i//c))) for i,im in enumerate(I)]; o.save('/tmp/claude-0/s/242061180331/scratchpad/at/pj.png')
b.close(); p.stop()
