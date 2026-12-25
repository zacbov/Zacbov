from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
p,b,g=ouvre('file://'+S+'pharma_of_the_dead.html?qualite=basse',1280,720)
req=[]; g.on('request',lambda r: req.append(r.url[:80]) if not r.url.startswith(('data:','blob:','file:')) else None)
def ec(): return g.evaluate('[[...document.querySelectorAll(".ecran.vu")].map(e=>e.id).join(),!!document.pointerLockElement,document.querySelector("#hud")?getComputedStyle(document.querySelector("#hud")).opacity:"",(document.querySelector("#temps,#chrono,#minuteur")||{}).textContent]')
def sh(n): g.screenshot(path=S+f'k_{n}.png'); print(n,ec())
g.wait_for_selector('#titre.vu',timeout=120000); g.wait_for_timeout(9000); sh('titre')
print(g.evaluate('document.documentElement.scrollWidth'));g.click('[data-a=commencer]'); g.wait_for_timeout(6000); sh('hub')
g.click('[data-a=carnet]:visible'); g.wait_for_timeout(3000); sh('carnet'); g.click('[data-a=retourCarnet]:visible'); g.wait_for_timeout(1000)
g.click('#planque [data-a=partir]'); g.wait_for_timeout(9000); sh('jeu')
g.keyboard.down('KeyW'); g.wait_for_timeout(5000); g.keyboard.up('KeyW'); g.mouse.move(700,360); g.wait_for_timeout(300); g.mouse.move(900,380,steps=6); g.wait_for_timeout(1500); g.mouse.down(); g.wait_for_timeout(700); g.mouse.up(); sh('marche')
g.keyboard.press('Tab'); g.wait_for_timeout(1500); sh('plan'); g.keyboard.press('Tab')
g.evaluate('document.exitPointerLock()'); g.wait_for_timeout(1500); sh('pause')
if g.locator('#pause.vu').count():
    g.click('#pause [data-a=reprendre]'); g.wait_for_timeout(2500); sh('reprise'); g.evaluate('document.exitPointerLock()'); g.wait_for_timeout(1500)
    if g.locator('#pause.vu').count()==0: g.keyboard.press('Escape'); g.wait_for_timeout(1500)
    print(ec()); g.click('#pause [data-a=abandonner]'); g.wait_for_timeout(9000); sh('fin'); g.click('#fin [data-a=suite]'); g.wait_for_timeout(3000); sh('retour')
print('externe',req); b.close(); p.stop()
