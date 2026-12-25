from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8110); p,b,g=ouvre('http://127.0.0.1:8110/dev.html?qualite=moyenne#test',1280,720)
g.wait_for_function('window.PRET',timeout=240000)
g.wait_for_timeout(1200)
def av(n,dt=.033): return g.evaluate('([n,dt])=>{ let r; for(let i=0;i<n;i++) r=JEU.tick(dt); JEU.image(r[0],1,r[1]); return JEU.MODE; }',[n,dt])
for i in range(5):
    g.evaluate('i=>JEU.plan(i)',i); av(1); av(60); g.screenshot(path=S+f't{i}.png')
g.evaluate('JEU.SAUVE.ects=60'); g.click('[data-a=commencer]'); av(3); g.screenshot(path=S+'t5.png')
g.evaluate('JEU.partir()'); av(40); g.screenshot(path=S+'t6.png'); print(g.evaluate('({n:JEU.S.inf.length,i:JEU.S.inter.map(i=>i.k+":"+(i.lieu||i.type||i.c||"")),x:JEU.pxDe(JEU.J.x),z:JEU.pyDe(JEU.J.z),mode:JEU.MODE,s:JEU.S.sorties.map(s=>s.nom)})'))
b.close(); p.stop()
