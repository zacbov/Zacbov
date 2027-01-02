# Le jeu dans un cadre isolé qui refuse la manette et la capture de souris, comme la page intégrée
import http.server,threading
from playwright.sync_api import sync_playwright
class S(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a): super().__init__(*a,directory='/home/pilote')
    def log_message(s,*a): pass
    def end_headers(s): s.send_header('Access-Control-Allow-Origin','*'); super().end_headers()
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8124),S).serve_forever,daemon=True).start()
open('/home/pilote/cadre.html','w').write('<body style="margin:0"><iframe id="f" sandbox="allow-scripts" allow="gamepad \'none\'" style="border:0;width:640px;height:360px" src="jeu/index.html"></iframe>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':640,'height':360}); E=[]; g.on('console',lambda m:E.append(m.text[:300]) if m.type=='error' and 'TUNNEL' not in m.text else None); g.on('pageerror',lambda e:E.append('PAGE '+str(e)[:300]))
    g.goto('http://127.0.0.1:8124/cadre.html'); g.wait_for_timeout(1500); f=g.frames[1]; f.wait_for_function('window.__pret',timeout=170000)
    f.click('button.go'); g.wait_for_timeout(6000); q="()=>{const V=window.__V;return [V.jeu.J.pos.x,V.jeu.J.pos.z,V.jeu.J.cap,V.jeu.J.mun,V.entrees.libre,V.entrees.verrou,V.entrees.sansManette]}"
    print(f.evaluate(q)); g.keyboard.down('KeyW'); g.mouse.move(320,180); g.mouse.move(380,180,steps=5); g.mouse.down(); g.wait_for_timeout(3500); g.mouse.up(); print(f.evaluate(q)); g.mouse.move(630,180); g.wait_for_timeout(1500); print(f.evaluate(q)); print('erreurs',E); b.close()
