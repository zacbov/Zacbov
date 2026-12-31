# La carte : trois vues, puis un trajet au volant de la première à la deuxième île
import asyncio
from playwright.async_api import async_playwright
from vue import ouvrir
async def main():
    async with async_playwright() as p:
        b,pg,err=await ouvrir(p,'file:///root/pc/dist/index.html?tout=1')
        await pg.wait_for_function("()=>typeof Carte!=='undefined'",timeout=60000); await pg.evaluate("()=>{window.requestAnimationFrame=()=>0;ajouter('Clavier 1','Tice',null);Progres.d={officine:{e:3,s:640},comptoir:{e:2,s:410},serre:{e:1,s:210},tp:{e:2,s:500}};}")
        for nom,i,x in (('c1',2,None),('c2',7,None),('c3',5,15.5)):
            await pg.evaluate("([i,x])=>{aller('carte',i);if(x!==null){Carte.etat.x=x;Carte.etat.z=.6;}for(let k=0;k<90;k++)tour(1/30);dessiner(1/60);}",[i,x]); await pg.wait_for_timeout(1200); await pg.evaluate("()=>dessiner(1/60)"); await pg.wait_for_timeout(900); await pg.screenshot(path=f'shots/{nom}.png')
        r=await pg.evaluate("""()=>{aller('carte',0);const j=[...Jeu.joueurs.values()].find(j=>!j.bot),vus=[];window.lireEntrees=()=>{};lireEntrees=()=>{};let but=0,k=0;
          const pts=[];for(let i=0;i<12;i++)pts.push(i);let v=[[-8.6,3.7],[-5.2,-1.3],[-1.2,3.3],[2.6,-1.4],[6.2,4],[9.2,-.7],[12.2,.6],[18.8,.6],[21.4,3.6],[25,-1.2],[29.1,3.5],[33.2,-1.3],[37.2,3.6],[40,-1.1]];
          for(const q of v){let n=0;while(Math.hypot(Carte.etat.x-q[0],Carte.etat.z-q[1])>.5&&n++<900){const dx=q[0]-Carte.etat.x,dz=q[1]-Carte.etat.z,m=Math.hypot(dx,dz);j.ax=dx/m;j.az=dz/m;Carte.maj(1/60,k++/60);}if(n>=900)return 'bloqué vers '+q+' en '+Carte.etat.x.toFixed(1)+','+Carte.etat.z.toFixed(1);j.ax=j.az=0;for(let a=0;a<30;a++)Carte.maj(1/60,k++/60);if(Carte.etat.proche>=0)vus.push(Carte.etat.proche);}
          // on fonce dans l'eau entre les îles
          Carte.etat.x=12;Carte.etat.z=5;for(let a=0;a<200;a++){j.ax=1;j.az=0;Carte.maj(1/60,k++/60);}const mur=Carte.etat.x;return {vus,mur};}"""); print(r); print('ERREURS',err[:4]); await b.close()
asyncio.run(main())
