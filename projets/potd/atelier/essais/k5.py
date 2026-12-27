from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/v2/'
p,b,g=ouvre('file://'+S+'essai_final.html?qualite=basse#test',960,540); g.set_default_timeout(300000)
req=[]; g.on('request',lambda r: req.append(r.url[:80]) if not r.url.startswith(('data:','blob:','file:')) else None)
E=lambda c: g.evaluate(c); ou=lambda: E('[JEU.MODE,[...document.querySelectorAll(".ecran.vu")].map(e=>e.id).join(),!!document.pointerLockElement]')
g.wait_for_selector('#titre.vu'); g.wait_for_timeout(3000); g.click('#titre [data-a=visiter]'); g.wait_for_timeout(6000); print('visite',ou(),E('document.querySelector("#barreVisite").offsetHeight>0'))
E('()=>{ const X=JEU,J=X.J,P=X.PORTES.find(p=>p.cle&&p.nom[0].includes("Bureau")&&X._ATT.d[X.noeud(p.x+p.nx*1.1,p.z+p.nz*1.1,p.y,1)]<65535)||X.PORTES.find(p=>p.cle&&X._ATT.d[X.noeud(p.x+p.nx*1.1,p.z+p.nz*1.1,p.y,1)]<65535); window.PT=P; J.x=P.x+P.nx*1.1;J.z=P.z+P.nz*1.1;J.y=P.y;J.vx=J.vz=0;J.lacet=Math.atan2(P.nx,P.nz);J.tangage=-.05; }'); g.wait_for_timeout(2500)
print('invite',E('document.querySelector("#prompt").textContent'),'fermée',E('JEU.fermee(PT)')); g.keyboard.press('e'); g.wait_for_timeout(3000); print('après E fermée',E('JEU.fermee(PT)'))
g.keyboard.press('n'); g.wait_for_timeout(2500); print('note',ou()); g.click('#noteQuoi button:nth-child(2)'); g.keyboard.type('porte du mauvais cote n o v e'); g.screenshot(path='../at/k5_note.png' if False else S+'../at/k5_note.png',timeout=280000); g.keyboard.press('Enter'); g.wait_for_timeout(4000); print('après note',ou(),E('JEU.NOTES.length'),E('JEU.VOL.actif'),E('JEU.texteNotes()'))
g.keyboard.press('v'); g.wait_for_timeout(800); print('vol',E('JEU.VOL.actif')); g.keyboard.press('v'); g.keyboard.press('o'); g.wait_for_timeout(3000); print('ouvertes',E('JEU.PORTES.filter(p=>!p.absente&&p.modele&&!JEU.fermee(p)).length'))
E('document.exitPointerLock()'); g.wait_for_timeout(2500); 
if E('JEU.MODE')=='sortie': g.keyboard.press('Escape'); g.wait_for_timeout(1500)
print('pause',ou()); g.screenshot(path=S+'../at/k5_pause.png',timeout=280000); g.click('[data-a=copieNotes]'); g.wait_for_timeout(500); print(E('document.querySelector("[data-a=copieNotes]").textContent'))
g.click('#pause [data-a=etage][data-n="4"]'); g.wait_for_timeout(500); r=g.locator('#planPause').bounding_box(); g.mouse.click(r['x']+r['width']*.80,r['y']+r['height']*.62); g.wait_for_timeout(2500); print('téléporté',ou(),E('[JEU.pxDe(JEU.J.x),JEU.pyDe(JEU.J.z),JEU.J.y].map(Math.round)'))
E('document.exitPointerLock()'); g.wait_for_timeout(2500); print(ou()); g.click('#pzQuitter'); g.wait_for_timeout(2500); print('officine',ou(),E('document.querySelector("#plNotes").textContent')); g.reload(); g.wait_for_selector('#titre.vu'); print('gardées après rechargement',E('JEU.NOTES.length')); print('externes',req); b.close(); p.stop()
