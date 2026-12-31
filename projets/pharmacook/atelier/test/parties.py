# Chaque niveau joué en entier dans le navigateur, avec rendu, jusqu'au bilan ; surveille erreurs et fuites
import asyncio
from playwright.async_api import async_playwright
from vue import ouvrir
async def main():
    async with async_playwright() as p:
        b,pg,err=await ouvrir(p,'file:///root/pc/dist/index.html?tout=1',480,270)
        await pg.wait_for_function("()=>typeof Carte!=='undefined'",timeout=60000)
        await pg.evaluate("()=>{window.requestAnimationFrame=()=>0;renvoyerDemos();for(let i=0;i<4;i++)ajouterStagiaire(false);aller('carte',0);}")
        for tour in range(1):
            for n in range(9,12):
                r=await pg.evaluate("""(n)=>{aller('intro',n);tEcran=1;commande('ok');let k=0;const vu={};while(Jeu.phase!=='bilan'&&k++<20000){tour(1/30);majPatients(1/30,horloge);if(k%240===0){majRendu(1/30,horloge);Hud.maj();rendu.render(scene,camera);}vu[Jeu.phase]=1;}
                  const e=Jeu.bilan.e;tEcran=3;tour(1/30);commande('ok');return {n,score:Jeu.score,etoiles:e,phases:Object.keys(vu).join('>'),apres:Jeu.phase,geo:rendu.info.memory.geometries,tex:rendu.info.memory.textures,objets:gObjets.children.length,gens:gGens.children.length,prog:rendu.info.programs.length,ms:0}}""",n)
                print(r)
        print('ERREURS',err[:6]); await b.close()
asyncio.run(main())
