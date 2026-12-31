# python3 essai.py : erreurs, requêtes réseau et règles de base, sans écran
import os,sys
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); err=[]; ext=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page()
    g.on('pageerror',lambda e:err.append(str(e))); g.on('console',lambda m:err.append(m.text) if m.type=='error' else None); g.on('request',lambda r:ext.append(r.url) if r.url.startswith('http') else None)
    g.goto('file://'+D+'/jeu.html#test'); g.wait_for_function('window.JEU',timeout=20000)
    r=g.evaluate('''()=>{const {G,nouvellePartie,agir,pas}=JEU; let n=0; for(let s=1;s<=20;s++){nouvellePartie(s); for(const f of G.solution){G.vise=f;agir();G.ouv=1;agir();for(let i=0;i<240;i++)pas(1/60,0,0,0);} n+=G.gagne?1:0;} return n}'''); b.close()
ok=not err and not ext and r==20; print(r,err[:4],ext[:3],'TOUT EST BON' if ok else 'ÉCHEC'); sys.exit(not ok)
