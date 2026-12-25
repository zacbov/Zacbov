from pw import *
from PIL import Image
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8106); p,b,g=ouvre('http://127.0.0.1:8106/essai.html?qualite=haute',800,450)
g.wait_for_function('window.PRET',timeout=240000)
R=[('seringueur',0,None),('seringueur',1,None),('seringueur',0,[-.75,.15,-.35]),('gelules',0,None),('gelules',1,None),('gelules',0,[-.8,.1,-.4]),('nebuliseur',0,None),('nebuliseur',1,None),('nebuliseur',0,[-.75,.15,-.35]),('pilon',0,None),('gelules',0,[.9,.1,-.2]),('seringueur',0,[.8,.1,-.2])]
c=Image.new('RGB',(2400,450*4))
for i,r in enumerate(R):
    g.evaluate('a=>arme(...a)',list(r)); g.screenshot(path=S+'z.png'); c.paste(Image.open(S+'z.png').convert('RGB'),(i%3*800,i//3*450))
c.resize((1500,1125)).save(S+'zw.jpg',quality=88); b.close(); p.stop()
