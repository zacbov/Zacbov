"""Parcours complet dans Chrome : commandes, partie jouée jusqu'à l'issue, pause, tactile, textures."""
import json,time
from playwright.sync_api import sync_playwright
A=dict(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
def ouvrir(b,url,**k):
    c=b.new_context(**k); pg=c.new_page(); pg.err=[]; pg.info=[]
    pg.on('console',lambda m:(pg.err if m.type=='error' else pg.info).append(m.text[:200])); pg.on('pageerror',lambda e:pg.err.append('EXC '+str(e)[:500])); pg.goto(url); pg.wait_for_function("window.HERBE",timeout=200000); return pg
F='file:///home/claude/herbe/dist/herbe-rouge.html'
with sync_playwright() as p:
    b=p.chromium.launch(**A)
    pg=ouvrir(b,F+'?test=1&dyn=0&graine=77&q=low',viewport={'width':1280,'height':720})
    print('sens', pg.evaluate("""()=>{const H=HERBE,T=H.M.tripode;H.commencer();H.finIntro();const o={};const cam=()=>[Math.sin(H.V.yaw),Math.cos(H.V.yaw)];
      for(const [k,n] of [['KeyW','avancer'],['KeyS','reculer'],['KeyD','droite'],['KeyA','gauche']]){const x=T.x,z=T.z,c=cam();for(const q in H.touches)H.touches[q]=0;for(let i=0;i<30;i++)H.image(1/30,false);const x1=T.x,z1=T.z;H.touches[k]=1;for(let i=0;i<90;i++)H.image(1/30,false);H.touches[k]=0;const dx=T.x-x1,dz=T.z-z1;o[n]=['loin caméra '+(-(dx*c[0]+dz*c[1])).toFixed(1),'droite écran '+(dx*c[1]-dz*c[0]).toFixed(1)];}return JSON.stringify(o)}"""))
    r=pg.evaluate("""()=>{const H=HERBE,M=H.M,L=H.L;let n=0,js=0,pire=0,cartes=0;while(!M.fini&&M.t<900){const T=M.tripode;
      if(H.choix){H.V.tMut=0;const c=H.cartes.find(x=>['vorace','filtre','carapace','nasse'].includes(x.id))||H.cartes[0];H.choisirMut(c.id);cartes++;}
      if(n%6===0){const o=M.obus.find(o=>L.dist(o.x,o.z,T.x,T.z)<o.rayon&&o.t>.25);
       if(o){const a=Math.atan2(T.x-o.x,T.z-o.z);L.ordonnerDeplacement(M,T.x+Math.sin(a)*20,T.z+Math.cos(a)*20);}
       else if(T.cargo>=L.soute(M)){const q=L.pointLivraison(M);L.ordonnerDeplacement(M,q.x,q.z);}
       else{let b=null,bd=1e18;for(const h of M.humains){if(h.mort||h.type!=='civil')continue;const d=(h.x-T.x)**2+(h.z-T.z)**2;if(d<bd){bd=d;b=h}}if(b)L.ordonnerDeplacement(M,b.x,b.z)}
       if(M.sang>70&&L.herbeEn(M,T.x,T.z)<.3)H.pouvoir('spores');if(M.serum>=9)H.pouvoir('machine');if(M.sang>120&&n%400===0)H.pouvoir('fumee');if(n%60===0){H.V.souris.x=300+Math.random()*700;H.V.souris.y=200+Math.random()*300;H.pouvoir('drone');if(M.sang>110)H.pouvoir('cuve');}
       H.touches.Space=T.chaleur<.6&&M.canons.some(c=>!c.detruit&&L.dist(c.x,c.z,T.x,T.z)<75)?1:0;const c=M.canons.find(c=>!c.detruit&&L.dist(c.x,c.z,T.x,T.z)<75);if(c){const v=H.camera.position.clone().set(c.x,H.sol(c.x,c.z),c.z).project(H.camera);H.V.souris.x=(v.x+1)*640;H.V.souris.y=(1-v.y)*360;}}
      const t=performance.now();H.image(1/30,false);const d=performance.now()-t;js+=d;pire=Math.max(pire,d);n++;}
      return JSON.stringify({issue:M.fini,duree:M.t|0,couv:+M.couverture.toFixed(2),livres:M.livraisons,cartes,machines:M.tripodes.length,cuves:M.cuves.length,esquives:M.esquives,touches:M.touches,js_moyen_ms:+(js/n).toFixed(2),pire_ms:+pire.toFixed(1),erreurs:[...H.vus]})}""")
    print('partie',r); pg.evaluate('HERBE.image(1/60,false)'); pg.wait_for_timeout(3200); pg.evaluate("HERBE.image(1/60)"); pg.screenshot(path='captures/t-fin.png'); print('écran de fin visible',pg.is_visible('#fin h2'),'| erreurs',pg.err[:4])
    pg.click('#b-rejouer'); pg.wait_for_timeout(1500); pg.wait_for_function("window.HERBE&&HERBE.V.mode==='intro'",timeout=90000); print('rejouer → intro directe'); pg.close()
    pg=ouvrir(b,'http://localhost:8123/herbe-rouge.html?test=1&dyn=0&graine=4242&q=low',viewport={'width':1280,'height':720}); print('http textures',[i for i in pg.info if 'textures' in i],'fichiers absents (404 attendus):',len(pg.err)); pg.close()
    for nom,v in [('portrait',(390,844)),('paysage',(844,390))]:
        pg=ouvrir(b,F+'?test=1&dyn=0&graine=4242&q=low',viewport={'width':v[0],'height':v[1]},has_touch=True,is_mobile=True,device_scale_factor=1)
        pg.evaluate("HERBE.image(1/30)"); pg.evaluate("document.querySelector('#charge').hidden=true"); pg.screenshot(path=f'captures/t-{nom}-accueil.png')
        print(nom,'tactile',pg.evaluate("document.body.className"), 'débord',pg.evaluate("document.documentElement.scrollWidth-innerWidth")); pg.tap('#b-commencer')
        pg.evaluate("()=>{const H=HERBE;H.finIntro();const T=H.M.tripode;T.x=-20;T.z=-180;for(let i=0;i<60;i++)H.image(1/30,i>57)}"); pg.wait_for_timeout(500); pg.screenshot(path=f'captures/t-{nom}.png'); print(' erreurs',pg.err[:3]); pg.close()
    pg=ouvrir(b,F+'?graine=4242&q=low&perf=1',viewport={'width':1280,'height':720}); pg.wait_for_timeout(1500); pg.click('#b-commencer'); pg.wait_for_timeout(2500); pg.keyboard.press('a'); pg.wait_for_timeout(1500); m=pg.evaluate("HERBE.V.mode"); pg.keyboard.press('p'); pg.wait_for_timeout(900); pg.screenshot(path='captures/t-pause.png'); print('boucle réelle',m,'pause',pg.is_visible('#pause h2')); pg.select_option('#r-q','medium'); pg.wait_for_timeout(6000); print('changement de qualité',pg.evaluate("HERBE.niveau"),pg.evaluate("[...HERBE.vus]"),pg.err[:3]); pg.close()
