# écrans : titre, officine, carnet, pause, plan, fin
import sys,time,json; sys.path.insert(0,'/tmp/claude-0/s/242061180331/scratchpad/at'); from pw import *
from PIL import Image
D='/tmp/claude-0/s/242061180331/scratchpad/v2/jeu'; port=int(sys.argv[1]); h=serveur(D,port); W,H=(int(v) for v in (sys.argv[2] if len(sys.argv)>2 else '1280x720').split('x'))
p,b,g=ouvre(f'http://127.0.0.1:{port}/dev.html?qualite=moyenne#test',W,H); g.wait_for_function('window.PRET===1',timeout=240000)
E={'titre':'()=>{const X=JEU; X.plan(+(window._pl||0)); X.tick(.01); for(let i=0;i<40;i++) X.tick(.05); X.EXPOSITION.v=0; for(let i=0;i<14;i++) X.image(0,1,false,.5);}',
 'officine':'()=>{const X=JEU; Object.assign(X.SAUVE,{ects:63,sorties:4,reussies:2,neutralises:38,comp:["fluor"],lieux:["cour","honneur","boudier","info"],armes:["seringueur","gelules"],amel:["sac"]}); X.ouvrePlanque(); X.plan(2); for(let i=0;i<40;i++) X.tick(.05); for(let i=0;i<14;i++) X.image(0,1,false,.5);}',
 'carnet':'()=>{ JEU.ouvreCarnet("planque"); }','jeu':'()=>{ const X=JEU; X.SAUVE.sorties=0; X.partir(); X.FONDU=1; for(let i=0;i<100;i++) X.tick(1/30); X.FONDU=1; X.EXPOSITION.v=0; for(let i=0;i<14;i++) X.image(0,1,true,.5);}',
 'plan':'()=>{ const X=JEU; X.S.reste=700; X.etagePlan=2; document.getElementById("planJeu").classList.add("vu"); X.dessinePlan(document.getElementById("planCv")); }','plan1':'()=>{ JEU.etagePlan=1; JEU.dessinePlan(document.getElementById("planCv")); }','pause':'()=>{ document.getElementById("planJeu").classList.remove("vu"); JEU.pause(); }',
 'fin':'()=>{ const X=JEU; X.MODE="sortie"; X.J.sac=[{nom:"Codex",v:4},{nom:"Pot de faïence ancien",v:12}]; X.S.lieux=["cour","boudier"]; X.S.ects=16; X.J.comp=["fluor"]; X.fin(true); }'}
I=[]
for k in (sys.argv[3].split(',') if len(sys.argv)>3 else E):
    g.evaluate(E[k]); g.wait_for_timeout(2300 if k=='fin' else 700); f=f'/tmp/claude-0/s/242061180331/scratchpad/at/ec_{k}.png'; g.screenshot(path=f,timeout=200000); I.append(Image.open(f)); print(k)
c=2; w=1000; hh=int(H*w/W); o=Image.new('RGB',(w*c,hh*((len(I)+1)//2))); [o.paste(im.resize((w,hh)),(w*(i%2),hh*(i//2))) for i,im in enumerate(I)]; o.save('/tmp/claude-0/s/242061180331/scratchpad/at/ecrans.png'); b.close(); p.stop()
