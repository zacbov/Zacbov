from pw import *
from PIL import Image
import sys
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8101); p,b,g=ouvre('http://127.0.0.1:8101/essai.html?qualite=haute',960,540)
g.wait_for_function('window.PRET',timeout=240000)
V=[('jardin',2200,1700,-3.3,2500,1560,-1),('cour',4700,1576,0,4200,1576,2),('terr',3150,770,0,3345,770,0),('etud',3440,960,0,3440,600,0),('gal',3600,850,0,4094,850,0),('arc',4150,2100,0,4150,1000,0),('esc',4144,830,0,4144,640,2),('grom',3250,1640,0,2700,1500,0),('bussy',4775,1100,-3.3,4760,1420,0),('hall',3600,1576,0,3640,1430,1)]
c=Image.new('RGB',(1920,540*len(V)))
for i,(n,*a) in enumerate(V):
  for k,(lum,to) in enumerate(((1,0),(.16,1))):
    g.evaluate('a=>vueA(...a)',a+[lum,to]); g.screenshot(path=S+'z.png'); c.paste(Image.open(S+'z.png').convert('RGB'),(k*960,i*540))
c.resize((1200,int(540*len(V)*1200/1920))).save(S+'pl2.jpg',quality=88); b.close(); p.stop()
