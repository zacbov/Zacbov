# Captures : python3 scenes.py nom:niveau:joueurs:secondes[:js] ...
import asyncio, sys
from playwright.async_api import async_playwright
from vue import ouvrir
PREP="""([n,j,s,js])=>{ window.requestAnimationFrame=()=>0; renvoyerDemos();
 for(let i=0;i<j;i++) ajouterStagiaire(false);
 aller('intro',n); aller('decompte'); aller('jeu'); $('grand').className='';
 for(let i=0;i<s*60;i++){ Tableau.t-=0; majStagiaires(1/60); avancer(1/60); Jeu.temps-=1/60; if(i%4==0){majPatients(4/60,i/60);} }
 if(js) eval(js);
 for(let i=0;i<14;i++) majRendu(1/60,s+i/60); horloge=s; Hud.affiche=Jeu.score; Cam.zoom=1; dessiner(1/60);
 return {score:Jeu.score,info:rendu.info.render.calls,tri:rendu.info.render.triangles}; }"""
async def main():
    async with async_playwright() as p:
        for a in sys.argv[1:]:
            q=a.split(':',4); nom,n,j,s=q[0],int(q[1]),int(q[2]),float(q[3]); js=q[4] if len(q)>4 else ''
            b,pg,err=await ouvrir(p,'file:///root/pc/dist/index.html?tout=1')
            await pg.wait_for_function("()=>typeof Carte!=='undefined' && document.fonts.status==='loaded'",timeout=60000)
            print(nom, await pg.evaluate(PREP,[n,j,s,js])); await pg.wait_for_timeout(900); await pg.evaluate('()=>dessiner(1/60)'); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'shots/{nom}.png'); print('\n'.join(err[:6])); await b.close()
asyncio.run(main())
