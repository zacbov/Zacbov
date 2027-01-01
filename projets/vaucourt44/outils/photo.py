# Captures à caméra fixe, Chrome avec bac à sable. python3 photo.py sortie=params ...   (W,H par variables)
import sys,time,os
from playwright.sync_api import sync_playwright
W,H=int(os.environ.get('W',1280)),int(os.environ.get('H',720))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files'])
    for a in sys.argv[1:]:
        o,q=a.split('=',1); g=b.new_page(viewport={'width':W,'height':H}); t=time.time()
        g.on('console',lambda m:print('  ',m.type,m.text[:1500])); g.on('pageerror',lambda e:print('  ERREUR',str(e)[:600]))
        g.goto('file:///home/pilote/jeu/index.html?photo=1&'+q); 
        try: g.wait_for_function('window.__pret',timeout=170000)
        except Exception as e: print('délai dépassé')
        g.wait_for_timeout(300); g.screenshot(path='/home/pilote/'+o+'.png',timeout=120000); print(o,round(time.time()-t,1),'s'); g.close()
    b.close()
