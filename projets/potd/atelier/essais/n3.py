from pw import *
import sys,json
S='/tmp/claude-0/s/242061180331/scratchpad/'; port=int(sys.argv[1]); serveur(S+'v2/jeu',port); p,b,g=ouvre(f'http://127.0.0.1:{port}/dev.html?qualite=basse#test',1280,720)
g.set_default_timeout(300000); g.wait_for_function('window.PRET',timeout=300000); J=lambda c: g.evaluate(c)
J('JEU.SAUVE.ects=200'); J('JEU.ouvrePlanque()'); g.wait_for_timeout(1500); g.screenshot(path='n3_p.png',timeout=280000)
J('()=>{ JEU.partirVisite(); for(let i=0;i<4;i++) JEU.tick(.05); }'); g.wait_for_timeout(2500); J('document.exitPointerLock()'); g.wait_for_timeout(1500)
print(J('[JEU.MODE,!!document.pointerLockElement]'))
if J('JEU.MODE')!='pause': J('JEU.pause()')
r=g.locator('#planPause').bounding_box(); g.mouse.click(r['x']+r['width']*.80,r['y']+r['height']*.62); g.wait_for_timeout(1500); print(J('[JEU.MODE,JEU.pxDe(JEU.J.x),JEU.pyDe(JEU.J.z)]'))
print(J('()=>{ const X=JEU; X.toutesPortes(); for(let i=0;i<30;i++) X.tick(.05); X.basculeVol(); const y=X.J.y; X.K.Space=true; for(let i=0;i<20;i++) X.tick(.05); X.K.Space=false; const y2=X.J.y; X.basculeVol(); for(let i=0;i<40;i++) X.tick(.05); return [X.MODE,y,y2,X.J.y]; }'))
b.close(); p.stop()
