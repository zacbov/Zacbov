from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/v2/'; O='/tmp/claude-0/s/242061180331/scratchpad/at/'
p,b,g=ouvre('file://'+S+'essai_final.html?qualite=basse#test',960,540)
g.set_default_timeout(240000)
req=[]; g.on('request',lambda r: req.append(r.url[:80]) if not r.url.startswith(('data:','blob:','file:')) else None)
def sh(n): g.screenshot(path=O+f'k4_{n}.png',timeout=200000); print(n,g.evaluate('[[...document.querySelectorAll(".ecran.vu")].map(e=>e.id).join(),!!document.pointerLockElement,document.querySelector("#temps").textContent,document.querySelector("#lieu").textContent,document.querySelector("#lieuEtat").textContent]'))
t=time.time(); g.wait_for_selector('#titre.vu',timeout=120000); print('titre après',round(time.time()-t,1),'s'); g.wait_for_timeout(5000); sh('titre')
g.click('[data-a=commencer]'); g.wait_for_timeout(5000); sh('hub'); g.click('#planque [data-a=partir]'); g.wait_for_timeout(7000); sh('jeu')
R=g.evaluate('''()=>{ const X=JEU,J=X.J; for(const z of X.S.inf) z.act.retire(); X.S.inf.length=0; X.S.tDir=1e9; for(const p of X.PORTES) if(p.ouvrable) p.but=p.ang=0; const P=X.PORTES.filter(p=>p.ouvrable&&p.niv===1&&p.nom.includes("Salle Quinine")&&p.g===1)[0]; const s=P.nom[1]==="Salle Quinine"?1:-1; window.PT=P; window.SE=s; J.x=P.x+P.nx*1.1*s; J.z=P.z+P.nz*1.1*s; J.y=P.y; J.vx=J.vz=0; J.lacet=Math.atan2(P.nx*s,P.nz*s); J.tangage=-.05; return [P.i,P.nom,X.fermee(P)]; }'''); print(R)
g.wait_for_timeout(1500); print('invite :',g.evaluate('document.querySelector("#prompt").textContent')); sh('porte1')
g.keyboard.press('e'); g.wait_for_timeout(2500); print('après E, fermée ?',g.evaluate('JEU.fermee(PT)')); sh('porte2')
cote='(()=>{const J=JEU.J;return +(((J.x-PT.x)*PT.nx+(J.z-PT.z)*PT.nz)*SE).toFixed(2)})()'; print('côté',g.evaluate(cote)); g.keyboard.down('KeyW')
for i in range(40):
    g.wait_for_timeout(500)
    if g.evaluate(cote)<-1.2: break
g.keyboard.up('KeyW'); print('après marche',g.evaluate(cote)); g.evaluate('JEU.J.lacet+=Math.PI'); g.wait_for_timeout(1500); g.keyboard.press('e'); g.wait_for_timeout(2500); print('refermée ?',g.evaluate('JEU.fermee(PT)')); g.wait_for_timeout(9000); sh('abri'); print('abri',g.evaluate('[JEU.ABRI.ferme,JEU.ABRI.L.length]'))
g.keyboard.press('Tab'); g.wait_for_timeout(1500); sh('plan'); g.keyboard.press('Tab')
g.evaluate('document.exitPointerLock()'); g.wait_for_timeout(1500)
if g.locator('#pause.vu').count()==0: g.keyboard.press('Escape'); g.wait_for_timeout(1500)
sh('pause'); g.click('#pause [data-a=abandonner]'); g.wait_for_timeout(6000); sh('fin'); g.click('#fin [data-a=suite]'); g.wait_for_timeout(2500); sh('retour')
print('requêtes externes',req); b.close(); p.stop()
