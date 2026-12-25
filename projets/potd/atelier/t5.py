from pw import *
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8105); p,b,g=ouvre('http://127.0.0.1:8105/essai.html?qualite=moyenne',1100,330,False)
g.wait_for_function('window.PRET',timeout=240000)
R=[('attente',[0,.8,1.6,2.4,3]),('attaque',[0,.24,.42,.6,.85]),('attaque2',[0,.26,.44,.7,.9]),('mortDos',[.1,.3,.5,.74,1.0]),('mortVentre',[.12,.4,.62,.8,1.1]),('traine1',[0,.6,1.2,1.8,2.4]),('court',[0,.13,.26,.39,.52]),('blesse',[0,.22,.44,.66,.9])]
c=Image.new('RGB',(1100,330*len(R)))
g.evaluate('''()=>{ window.pl=(clip,t,ang)=>{ planche(clip,t,1,0,["blouseM","etudF","etudM","garde","blouseF"]); }; }''')
g.evaluate('''window.tourne=1''')
for i,(n,t) in enumerate(R):
    g.evaluate('([n,t])=>{ pl(n,t); }',[n,t]); g.screenshot(path=S+'z.png'); c.paste(Image.open(S+'z.png').convert('RGB'),(0,330*i))
c.save(S+'zb.jpg',quality=85); b.close(); p.stop()
