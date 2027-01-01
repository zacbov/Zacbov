# Scénario : python3 essai.py params "nom|js" ... ; chaque étape exécute le js puis photographie si nom ne commence pas par _
import sys,time,os
from playwright.sync_api import sync_playwright
W,H=int(os.environ.get('W',1280)),int(os.environ.get('H',720)); tact=os.environ.get('TACT')=='1'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_context(viewport={'width':W,'height':H},has_touch=tact,is_mobile=tact).new_page(); t=time.time()
    g.on('console',lambda m:print('  ',m.type,m.text[:900]) if m.type in('error','log') else None); g.on('pageerror',lambda e:print('  ERREUR',str(e)[:600]))
    g.goto('file:///home/pilote/jeu/index.html?photo=1&'+sys.argv[1]); g.wait_for_function('window.__pret',timeout=170000); print('pret',round(time.time()-t,1))
    for a in sys.argv[2:]:
        n,js=a.split('|',1); t=time.time(); r=g.evaluate('()=>{const V=window.__V,{jeu,jo,cam}=V;const sim=(s,f=30)=>{for(let i=0;i<s*f;i++)V.avancer(1/f)};'+js+'}'); print(n,r,round(time.time()-t,1),'s')
        if not n.startswith('_'): g.evaluate('()=>window.__V.photo()'); g.screenshot(path='/home/pilote/'+n+'.png',timeout=120000)
    b.close()
