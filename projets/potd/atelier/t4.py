from pw import *
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8104); p,b,g=ouvre('http://127.0.0.1:8104/essai.html?qualite=haute',1200,480)
g.wait_for_function('window.PRET',timeout=240000); CL=g.evaluate('CL'); print(CL)
g.evaluate('planche("attente",.5,1,0)'); g.screenshot(path=S+'z1.png'); g.evaluate('planche("marche1",.5,.16,1)'); g.screenshot(path=S+'z2.png')
g.evaluate('planche("attaque",.42,.16,1,["blouseF","garde"])'); g.screenshot(path=S+'z3.png')
c=Image.new('RGB',(1200,480*3)); [c.paste(Image.open(S+f'z{i+1}.png').convert('RGB'),(0,480*i)) for i in range(3)]; c.save(S+'za.jpg',quality=88)
b.close(); p.stop()
