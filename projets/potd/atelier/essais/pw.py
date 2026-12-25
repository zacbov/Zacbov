import sys,time,asyncio,http.server,threading,functools
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serveur(d,port):
    h=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Q,directory=d)); threading.Thread(target=h.serve_forever,daemon=True).start(); return h
def ouvre(url,w=960,h=540,log=True):
    p=sync_playwright().start(); b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--mute-audio'])
    g=b.new_page(viewport={'width':w,'height':h}); 
    if log: g.on('console',lambda m: print('[c]',m.type,m.text[:1500]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'ReadPixels' not in m.text and 'useProgram' not in m.text and '404' not in m.text else None); g.on('pageerror',lambda e: print('[ERR]',str(e)[:1500]))
    g.goto(url); return p,b,g
