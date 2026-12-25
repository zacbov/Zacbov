"""capture.py <q> <prefixe> <scenario…> : vraies images du jeu, graine et caméra fixes"""
import sys,time,json
from playwright.sync_api import sync_playwright
q,pre,*sc=sys.argv[1:]
S={
 'accueil':"",
 'marche':"H.commencer();H.finIntro();pas(3,{});",
 'bourg':"H.commencer();H.finIntro();T().x=-18;T().z=-186;T().cap=.8;pas(1.2,{KeyW:0});L.ordonnerDeplacement(M,8,-160);pas(1.3,{});",
 'herbe':"H.commencer();H.finIntro();L.semer(M,-120,-120,95,1);T().x=-108;T().z=-104;pas(3,{});",
 'rayon':"H.commencer();H.finIntro();T().x=-20;T().z=-190;L.semer(M,-20,-190,34,1);pas(1,{});H.V.souris.x=330;H.V.souris.y=430;pas(1.6,{Space:1});",
 'canons':"H.commencer();H.finIntro();const c=M.canons[1];T().x=c.x+52;T().z=c.z+40;L.semer(M,T().x,T().z,40,1);H.V.dist=135;pas(4.4,{});",
 'fumee':"H.commencer();H.finIntro();T().x=60;T().z=70;M.sang=160;M.serum=20;pas(1,{});H.V.souris.x=760;H.V.souris.y=250;H.pouvoir('fumee');H.pouvoir('spores');pas(1.6,{});",
 'fin':"H.commencer();H.finIntro();L.semer(M,-60,-120,170,1);M.t=402;M.livraisons=87;M.tues=412;M.batisDetruits=61;M.esquives=58;pas(2,{});M.couverture=.48;M.fini='mars';M.cause='La vallée entière respire l’herbe rouge.';pas(5,{});",
 'navire':"H.commencer();H.finIntro();T().x=175;T().z=-20;M.t=240;pas(.3,{});M.navire.z=-75;pas(2.2,{});",
 'mutation':"H.commencer();H.finIntro();M.mutationsDues=1;",
 'pays':"H.commencer();H.finIntro();H.monde.voirTout=true;T().x=60;T().z=10;L.semer(M,20,0,70,1);H.V.dist=250;pas(3,{});",
 'marais':"H.commencer();H.finIntro();T().x=120;T().z=-20;H.V.dist=170;pas(4,{});",
}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for s in sc:
        pg=b.new_page(viewport={'width':1280,'height':720}); L=[]
        pg.on('console',lambda m:L.append(m.type+' '+m.text[:700]) if m.type in('error','warning') else None); pg.on('pageerror',lambda e:L.append('EXC '+str(e)[:900]))
        t=time.time(); pg.goto(f'file:///home/claude/herbe/dist/herbe-rouge.html?test=1&dyn=0&graine=4242&q={q}')
        try: pg.wait_for_function("window.HERBE||!document.querySelector('#erreur').hidden",timeout=240000)
        except Exception as e: print('ATTENTE',e)
        er=pg.evaluate("document.querySelector('#erreur').textContent")
        if er: print(s,'ERREUR',er[:1500]); print('\n'.join(L[:6])); break
        c0=time.time()-t
        pg.evaluate("()=>{const H=window.HERBE,M=H.M,L=H.L,T=()=>M.tripode;const pas=(s,k)=>{Object.assign(H.touches,k);for(let i=0;i<s*30;i++)H.image(1/30,false);};"+S[s]+"for(let i=0;i<14;i++)H.image(1/30,i>11);window.INF=JSON.stringify([H.pipe.info,[...H.vus],H.pipe.w,H.pipe.h]);document.querySelector('#charge').hidden=true;}")
        t=time.time(); pg.evaluate("HERBE.image(1/60)"); 
        pg.wait_for_timeout(700)
        pg.evaluate("HERBE.image(1/60)"); pg.screenshot(path=f'captures/{pre}-{s}.png',timeout=120000)
        print(s,f'chargement {c0:.0f}s',pg.evaluate("INF")); print('\n'.join(dict.fromkeys(L[:8]))); pg.close()
