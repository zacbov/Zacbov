#!/usr/bin/env python3
"""Captures de contrôle : planche de gestes, photo sur le joueur, trois angles
du ralenti, phase de jeu. Une fausse manette remplace le relais.
   python3 tools/look.py portrait.jpg dossier_de_sortie"""
import base64, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTO, OUT = sys.argv[1], sys.argv[2]
URL = "file://" + os.path.join(ROOT, "public", "index.html")
os.makedirs(OUT, exist_ok=True)
photo = "data:image/jpeg;base64," + base64.b64encode(open(PHOTO, "rb").read()).decode()
STUB = """class F{constructor(){window.__ws=this;setTimeout(()=>this.onopen&&this.onopen({}),50)}send(){}close(){}};
window.WebSocket=F;window.__m=d=>window.__ws.onmessage({data:JSON.stringify({t:'from',id:'t1',d})});"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"])
    def page(q):
        g = b.new_page(viewport={"width": 1000, "height": 562}); g.add_init_script(STUB)
        g.on("pageerror", lambda e: print("ERREUR", str(e)[:300]))
        g.on("console", lambda m: print("console", m.text[:300]) if m.type == "error" and "ERR_" not in m.text else None)
        g.goto(URL + "?dynres=0&q=high&" + q, wait_until="commit"); g.wait_for_timeout(4000); return g
    shot = lambda g, n: g.screenshot(path=os.path.join(OUT, n + ".png"))
    g = page("showcase=1")
    for n, acts in enumerate([[1, 2, 3, 4, 5, 6, 7, 8, 9, 18], [10, 11, 12, 13, 14, 15, 16, 17, 12, 7]]):
        g.evaluate("""(A)=>{const D=[0,.46,.34,.52,.5,.26,.42,.78,.95,.8,.5,.45,1.05,.5,1.9,1.6,1.8,2.4,.3];let i=0;
          for(const p of window.__PF.match.players){if(p.isGK)continue;p.act=A[i];p.actT=D[A[i]]*.38;p.face=.6;p.pos.x=-8.2+i*1.85;p.pos.z=i%2?2.2:-1;i++}window.__PF.match.ball.p.z=9}""", acts)
        g.wait_for_timeout(2500); shot(g, "gestes%d" % n)
    g.close()
    g = page("")
    g.evaluate("window.__m({t:'join',name:'TICE',num:10})"); g.evaluate("u=>window.__m({t:'photo',d:u})", photo)
    g.wait_for_timeout(600); shot(g, "salon")
    g.evaluate("window.__m({t:'start'})"); g.wait_for_timeout(2500); g.evaluate("window.__PF.sim(5)"); g.wait_for_timeout(1800); shot(g, "jeu")
    # but forcé par le joueur humain, pour voir les trois angles
    print(g.evaluate("""()=>{const P=window.__PF,m=P.match,h=m.players.find(p=>p.isHuman),b=m.ball;
      for(let k=0;k<40&&m.phase!=='REPLAY';k++){ if(m.phase!=='PLAY'){P.sim(.5);continue}
        h.pos.x=20;h.pos.z=-6;h.stun=0;h.kickCd=0;h.face=Math.atan2(16,9);b.owner=h;b.lock=0;h.input.mx=.87;h.input.my=.49;h.input.shoot=0;
        for(const q of m.players)if(q.team&&q.isGK)q.beaten=true;P.sim(.25);h.input.shoot=1;P.sim(.55);h.input.shoot=0;P.sim(1.3)}
      return [m.phase,m.score]}"""))
    for n in range(3):
        g.evaluate("(n)=>{const P=window.__PF,m=P.match;while(m.phase==='REPLAY'&&m.rec.pass<n)P.sim(1/60);P.sim(n==0?1.6:n==1?1.5:1.5)}", n)
        g.wait_for_timeout(700); shot(g, "ralenti%d" % n)
    g.evaluate("()=>{const h=window.__PF.match.players.find(p=>p.isHuman);window.__PF.ctx.params.showcase=true;window.__PF.match.phase='LOBBY';setInterval(()=>{h.pos.x=0;h.pos.z=7;h.vel.x=h.vel.z=0;h.face=.25;h.act=0;const b=window.__PF.match.ball;b.owner=null;b.p.x=1.5;b.p.y=2;b.p.z=14},1)}")
    g.wait_for_timeout(2500); shot(g, "photo")
    print("phrases:", g.evaluate("window.__PF.commentary.log.join(' ')"), "| voix:", g.evaluate("String(window.__PF.commentary.voice)"))
    b.close()
