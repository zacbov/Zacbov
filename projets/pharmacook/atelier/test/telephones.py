import asyncio, base64, subprocess, json
from playwright.async_api import async_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-proxy-server','--disable-background-networking','--no-first-run']
OK=[];KO=[]
def verif(n,c,d=''): (OK if c else KO).append(n); print(('  ok  ' if c else ' ÉCHEC ')+n+(' : '+str(d) if d!='' else ''))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
        ctx=await b.new_context(viewport={'width':560,'height':315}); h=await ctx.new_page(); err=[]
        h.on('pageerror',lambda e:err.append('écran '+str(e)))
        U='http://localhost:8080/index.html?tout=1&relay=ws://localhost:8787'
        await h.goto(U,wait_until='commit'); await h.wait_for_function("()=>typeof Reseau!=='undefined'&&Reseau.ws&&Reseau.ws.readyState===1",timeout=60000)
        code=await h.evaluate('()=>SALON'); print('salon',code)
        # QR lu comme par un appareil photo
        png=await h.evaluate("()=>$('qr').toDataURL()"); open('build/qr.png','wb').write(base64.b64decode(png.split(',')[1]))
        lu=subprocess.run(['node','-e',"const{PNG}=require('pngjs'),j=require('jsqr'),q=PNG.sync.read(require('fs').readFileSync('build/qr.png'));const r=j(new Uint8ClampedArray(q.data),q.width,q.height);console.log(r?r.data:'illisible')"],capture_output=True,text=True).stdout.strip()
        verif('QR lisible',lu.startswith('http://localhost:8080/controller.html?room='+code),lu)
        async def tel(nom,dev):
            c=await b.new_context(**p.devices[dev]); t=await c.new_page(); t.on('pageerror',lambda e:err.append(nom+' '+str(e)))
            await t.goto(lu,wait_until='domcontentloaded'); await t.fill('#prenom',nom); return c,t
        c1,t1=await tel('Tice','iPhone 13'); c2,t2=await tel('Inès','Pixel 7')
        verif('code prérempli',await t1.input_value('#salon')==code); await t1.screenshot(path='shots/tel_connexion.png')
        # photo de profil
        import io; from PIL import Image, ImageDraw
        im=Image.new('RGB',(400,600),'#D99A6C'); d=ImageDraw.Draw(im); d.ellipse((110,200,160,260),fill='black'); d.ellipse((240,200,290,260),fill='black'); d.arc((120,300,280,420),0,180,fill='red',width=14); im.save('build/tete.jpg')
        await t1.set_input_files('#fichier','build/tete.jpg'); await t1.wait_for_timeout(500)
        await t1.click('#rejoindre'); await t2.click('#rejoindre'); 
        await h.wait_for_function("()=>[...Jeu.joueurs.values()].filter(j=>j.distant).length===2",timeout=20000)
        await t1.wait_for_selector('body.joue'); await t2.wait_for_selector('body.joue')
        verif('deux téléphones dans la partie',True, await h.evaluate("()=>[...Jeu.joueurs.values()].map(j=>j.nom+(j.demo?' (démo)':'')+' '+j.place+(j.photo?' photo':''))"))
        await t1.wait_for_timeout(1500); await t1.screenshot(path='shots/tel_lobby.png')
        # stick au doigt
        verif('manette couchée sur un téléphone tenu debout',await t1.evaluate("()=>tourne&&$('manette').getBoundingClientRect().height>innerWidth"))
        s=await t1.evaluate("()=>{const r=$('aire').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height*.5]}")
        x0=await h.evaluate("()=>{const j=[...Jeu.joueurs.values()].find(j=>j.nom==='Tice');return [j.x,j.z]}")
        await t1.evaluate("""([x,y])=>{const a=$('aire');a.setPointerCapture=()=>{};const e=(t,x,y)=>a.dispatchEvent(new PointerEvent(t,{pointerId:5,clientX:x,clientY:y,bubbles:true}));e('pointerdown',x,y);e('pointermove',x+60,y-10);/* vers le haut pour qui tient le téléphone couché */}""",s)
        await h.wait_for_timeout(1500)
        en=await h.evaluate("()=>{const j=[...Jeu.joueurs.values()].find(j=>j.nom==='Tice');return [j.ax,j.az,j.x,j.z]}"); verif('le stick déplace le personnage',en[1]<-.8 and abs(en[3]-x0[1])>.3,en)
        await t1.evaluate("()=>$('aire').dispatchEvent(new PointerEvent('pointerup',{pointerId:5,bubbles:true}))"); await h.wait_for_timeout(900)
        verif('stick relâché',await h.evaluate("()=>{const j=[...Jeu.joueurs.values()].find(j=>j.nom==='Tice');return j.ax===0&&j.az===0}"))
        # appuis très brefs : aucun ne doit se perdre
        await h.evaluate("()=>{const j=[...Jeu.joueurs.values()].find(j=>j.nom==='Tice');window.cA=0;const v=Reseau.entree;Reseau.entree=function(j,m){v.call(this,j,m);if(j.nom==='Tice')window.nA=m.na;}}")
        await t1.evaluate("()=>{for(let i=0;i<5;i++){const b=$('btA');b.setPointerCapture=()=>{};b.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,bubbles:true,cancelable:true}));b.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,bubbles:true}))}}"); await h.wait_for_timeout(1200)
        verif('cinq appuis brefs reçus',await h.evaluate('()=>window.nA')==5)
        await t2.evaluate("()=>document.querySelector('[data-e=vite]').click()"); await h.wait_for_timeout(900); verif('émote affichée',await h.evaluate("()=>[...Jeu.joueurs.values()].find(j=>j.nom==='Inès').emoteT>0"))
        # menus au téléphone
        await t1.click('#ok2'); await h.wait_for_function("()=>Jeu.phase==='carte'",timeout=15000); await t1.wait_for_selector('body[data-mode=menu]'); await t1.wait_for_timeout(700); await t1.screenshot(path='shots/tel_carte.png')
        verif('bouton Commencer → carte',True); await h.evaluate("()=>{Carte.etat.x=-8.6;Carte.etat.z=3.7}"); await h.wait_for_timeout(1500)
        await t2.click('#ok'); await h.wait_for_function("()=>Jeu.phase==='intro'",timeout=15000); await h.wait_for_timeout(1500); await t2.click('#ok'); await h.wait_for_function("()=>Jeu.phase==='jeu'",timeout=30000); verif('intro → décompte → jeu depuis les téléphones',True)
        # libellé contextuel
        await h.evaluate("()=>{const j=[...Jeu.joueurs.values()].find(j=>j.nom==='Tice');j.x=1.4;j.z=2.5;j.dirX=-1;j.dirZ=0}"); await t1.wait_for_function("()=>$('btA').lastElementChild.textContent.includes('camomille')",timeout=15000); verif('libellé du bouton A',True,await t1.inner_text('#btA'))
        await t1.evaluate("()=>{const b=$('btA');b.setPointerCapture=()=>{};b.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,bubbles:true,cancelable:true}));b.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,bubbles:true}))}")
        await t1.wait_for_function("()=>$('porte').textContent==='Camomille'",timeout=15000); verif('objet en main affiché',True); await t1.wait_for_timeout(500); await t1.screenshot(path='shots/tel_jeu.png')
        # coupure réseau puis retour
        await t1.evaluate("()=>{actif=false;ws.close()}"); await h.wait_for_function("()=>[...Jeu.joueurs.values()].find(j=>j.nom==='Tice').deconnecte",timeout=15000); verif('coupure détectée, personnage conservé',True)
        await t1.evaluate("()=>{actif=true;connecter()}"); await h.wait_for_function("()=>!([...Jeu.joueurs.values()].find(j=>j.nom==='Tice').deconnecte)",timeout=15000)
        verif('retour avec le même objet en main',await h.evaluate("()=>nomObjet([...Jeu.joueurs.values()].find(j=>j.nom==='Tice').objet)")=='Camomille')
        # l'écran est rechargé en pleine partie
        await h.reload(wait_until='commit'); await h.wait_for_function("()=>typeof Jeu!=='undefined'&&[...Jeu.joueurs.values()].filter(j=>j.distant).length===2",timeout=60000)
        verif('écran rechargé : même code, les téléphones reviennent seuls',await h.evaluate('()=>SALON')==code)
        # cinquième joueur
        ex=[]
        for i,n in enumerate(['Léo','Mia','Zed']): c,t=await tel(n,'Pixel 7'); await t.click('#rejoindre'); ex.append(t); await t.wait_for_timeout(1200)
        await ex[2].wait_for_function("()=>$('etat').textContent.includes('complète')",timeout=15000); verif('cinquième téléphone refusé avec une explication',True,await ex[2].inner_text('#etat'))
        c3,t3=await tel('Pay','Pixel 7'); await t3.set_viewport_size({'width':915,'height':412}); await t3.evaluate("()=>{prenom='Paula';document.body.classList.add('joue');document.body.dataset.mode='jeu';recevoir({t:'assigne',place:3,couleur:'#12A150'});recevoir({t:'mode',m:'jeu',info:'A prend et pose. B travaille, ou lance si vous tenez B.'});recevoir({t:'action',txt:'Prendre un flacon',b:'Laver',porte:''})}"); await t3.wait_for_timeout(600); await t3.screenshot(path='shots/tel_paysage.png')
        await h.wait_for_timeout(2500); await h.set_viewport_size({'width':1600,'height':900}); await h.wait_for_timeout(5000); await h.screenshot(path='shots/e_accueil4.png',timeout=60000)
        print('erreurs',err); print(len(OK),'réussis,',len(KO),'échecs',KO); await b.close()
asyncio.run(main())
