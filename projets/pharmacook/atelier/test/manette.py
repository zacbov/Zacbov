# La manette dans tous les formats, sans relais : page couchée, page debout (rotation verrouillée), dans les deux sens
import asyncio, math
from playwright.async_api import async_playwright
F=[('13_debout',390,664),('13_couche',750,342),('pix_debout',412,839),('pix_couche',863,360),('se_debout',320,568),('se_couche',568,280)]
PREP="""(mode)=>{prenom='Tice';recevoir({t:'assigne',place:2,couleur:'#F0442E'});recevoir({t:'mode',m:mode,ok:mode==='lobby'?'Commencer':mode==='menu'?'Ouvrir':'Continuer',info:'A prend et pose. B travaille. Objet en main : tenez B pour viser, lâchez pour lancer.'});recevoir({t:'action',txt:'Prendre beurre de cacao',b:'Lancer',porte:'Marron d’Inde broyée'});}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-background-networking','--no-first-run'])
        for nom,l,h in F:
            c=await b.new_context(viewport={'width':l,'height':h},device_scale_factor=1.5,has_touch=True,is_mobile=True); t=await c.new_page(); err=[]; t.on('pageerror',lambda e:err.append(str(e)))
            await t.goto('file:///root/pc/dist/controller.html?room=ABCD'); await t.wait_for_timeout(300)
            if nom in('13_debout','13_couche'): await t.screenshot(path=f'shots/m_{nom}_fiche.png')
            for mode in ('jeu','lobby','menu','pause'):
                await t.evaluate(PREP,mode); await t.wait_for_timeout(500 if mode=='jeu' else 80); await t.screenshot(path=f'shots/m_{nom}_{mode}.png')
                # rien ne dépasse, rien ne se chevauche
                r=await t.evaluate("""()=>{const v=e=>{const s=getComputedStyle(e);return s.display!=='none'&&e.offsetParent!==null};const L=['btA','btB','btE','ok','ok2','emotes','porte','btPause','btTourner','rejouer','quitter'].map($).filter(v).map(e=>[e.id,e.getBoundingClientRect()]);const out=L.filter(([i,r])=>r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>innerHeight+1).map(x=>x[0]);const ov=[];const rond=i=>/^bt[ABE]$/.test(i);for(let a=0;a<L.length;a++)for(let b=a+1;b<L.length;b++){const p=L[a][1],q=L[b][1];if(rond(L[a][0])&&rond(L[b][0])){const d=Math.hypot(p.x+p.width/2-q.x-q.width/2,p.y+p.height/2-q.y-q.height/2);if(d<(p.width+q.width)/2-1)ov.push(L[a][0]+'/'+L[b][0]);}else if(p.left<q.right-1&&q.left<p.right-1&&p.top<q.bottom-1&&q.top<p.bottom-1)ov.push(L[a][0]+'/'+L[b][0]);}return {out,ov,info:$('info').scrollHeight>$('info').clientHeight+2};}""")
                if r['out'] or r['ov'] or r['info']: print('  ',nom,mode,r)
            await t.evaluate(PREP,'jeu')
            # le stick, dans le repère de la personne qui tient le téléphone couché
            async def stick(gx,gy): return await t.evaluate("""([gx,gy])=>{const a=$('aire');a.setPointerCapture=()=>{};const r=a.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;const v=!tourne?[gx,gy]:inverse?[gy,-gx]:[-gy,gx];const e=(t,x,y)=>a.dispatchEvent(new PointerEvent(t,{pointerId:3,clientX:x,clientY:y,bubbles:true}));e('pointerdown',cx,cy);e('pointermove',cx+v[0]*50,cy+v[1]*50);const o=[E.x,E.z];const s=$('socle').getBoundingClientRect();const c=[s.x+s.width/2-cx,s.y+s.height/2-cy];e('pointerup',cx,cy);return [o,c]}""",[gx,gy])
            ok=True
            for sens in range(2):
                for gx,gy in ((1,0),(0,1),(-1,0),(0,-1)):
                    o,ec=await stick(gx,gy); ok&=abs(o[0]-gx*.806)<.03 and abs(o[1]-gy*.806)<.03 and math.hypot(*ec)<2
                if not await t.evaluate('()=>tourne'): break
                await t.click('#btTourner'); await t.wait_for_timeout(100)
                if nom=='13_debout' and sens==0: await t.screenshot(path='shots/m_inverse.png')
            print('ok ' if ok and not err else 'ÉCHEC',nom,'tournée' if await t.evaluate('()=>tourne') else 'directe',err); await c.close()
        await b.close()
asyncio.run(main())
