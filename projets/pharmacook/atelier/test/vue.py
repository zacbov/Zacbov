import asyncio, sys, json
from playwright.async_api import async_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-background-networking','--no-first-run']
async def ouvrir(p, url, l=1600, h=900):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    pg=await b.new_page(viewport={'width':l,'height':h}); err=[]
    pg.on('console', lambda m: (err.append(m.type+': '+m.text) if m.type in('error','warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None)); pg.on('pageerror', lambda e: err.append('ERREUR '+str(e)+' '+(e.stack or '')[:600]))
    await pg.goto(url, wait_until='commit'); return b,pg,err
async def main():
    async with async_playwright() as p:
        b,pg,err=await ouvrir(p,'file:///root/pc/dist/index.html?tout=1')
        await pg.wait_for_timeout(4000); await pg.screenshot(path='shots/accueil.png')
        print('\n'.join(err[:12])); await b.close()
if __name__=='__main__': asyncio.run(main())
