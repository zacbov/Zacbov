from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
p,b,g=ouvre('file://'+S+'pharma_of_the_dead.html?qualite=basse',1280,720)
g.wait_for_selector('#titre.vu',timeout=120000); g.click('[data-a=commencer]'); g.wait_for_timeout(1500); g.click('#planque [data-a=carnet]'); g.wait_for_timeout(1500); g.evaluate('document.querySelector("#carnet .feuille").scrollTop=9999'); g.wait_for_timeout(700); g.screenshot(path=S+'k_credits.png')
g.set_viewport_size({'width':700,'height':900}); g.wait_for_timeout(2500); g.click('#carnet [data-a=retourCarnet]'); g.wait_for_timeout(1500); g.screenshot(path=S+'k_700.png'); print(g.evaluate('[document.documentElement.scrollWidth,innerWidth]')); b.close(); p.stop()
from PIL import Image
c=Image.new('RGB',(1280+560,720)); c.paste(Image.open(S+'k_credits.png').convert('RGB'),(0,0)); c.paste(Image.open(S+'k_700.png').convert('RGB').resize((560,720)),(1280,0)); c.save(S+'pk.jpg',quality=88)
