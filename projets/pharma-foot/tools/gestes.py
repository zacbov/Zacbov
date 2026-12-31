#!/usr/bin/env python3
"""Planche des gestes techniques : huit instants de chaque geste, vraiment simulés.
   python3 tools/gestes.py planche.png 19,20,21,22,23,24,25"""
import os, sys, tempfile
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
out=sys.argv[1]; ids=[int(x) for x in sys.argv[2].split(',')]; ang=float(sys.argv[3]) if len(sys.argv)>3 else 0.9
D={19:.52,20:.44,21:.56,22:.52,23:.62,24:.56,25:.84}
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"])
    g=b.new_page(viewport={"width":300,"height":340}); g.on("pageerror",lambda e:print("ERREUR",str(e)[:600]))
    g.goto("file://"+os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),"public","index.html")+"?dynres=0&q=high&shot=1",wait_until="commit"); g.wait_for_timeout(3500)
    g.keyboard.press("k"); g.evaluate("()=>{const P=window.__PF;P.startMatch();P.simUntil('PLAY',20);P.hud.el.hud.style.display='none';P.hud.el.banner.style.display='none';P.hud.el.cap.style.display='none'}")
    rows=[]
    for id in ids:
        g.evaluate("""([id,ang])=>{const P=window.__PF,m=P.match,h=m.players.find(p=>p.isHuman);window.__h=h;m.phase='PLAY';m.clock=200;P.pause(true);
          for(const o of m.players)if(o!==h){o.pos.x=-34;o.pos.z=20;o.stun=99}
          h.pos.x=-8;h.pos.z=6;h.stun=0;h.skill=0;h.act=0;h.skCd=0;h.kickCd=0;h.stam=1;h.face=Math.PI/2;h.vel.x=7;h.vel.z=0;m.ball.owner=h;m.ball.lock=0;m.ball.p.x=-7;m.ball.p.z=6;
          h.input.mx=1;h.input.my=0;P.sim(.5);
          P.camera.update=()=>{const c=P.camera.cam,a=ang;c.position.set(h.pos.x+Math.cos(a)*6.2,2.3,h.pos.z+Math.sin(a)*6.2);c.lookAt(h.pos.x+.3,1.15,h.pos.z);c.fov=34;c.updateProjectionMatrix()};
          P.skill(h,id,-1);if(id==21)h.input.mx=-1}""",[id,ang])
        fr=[];N=8
        for k in range(N):
            g.evaluate("([d])=>{window.__PF.sim(d)}",[D[id]/(N-1.5)]); g.wait_for_timeout(1300)
            f=os.path.join(tempfile.gettempdir(),"pf_geste.png"); g.screenshot(path=f); fr.append(Image.open(f).convert("RGB"))
        W=Image.new("RGB",(300*N,340)); [W.paste(x,(300*i,0)) for i,x in enumerate(fr)]; ImageDraw.Draw(W).text((8,8),str(id),fill="red"); rows.append(W)
    H=Image.new("RGB",(2400,340*len(rows))); [H.paste(r,(0,340*i)) for i,r in enumerate(rows)]; H.resize((1680,238*len(rows))).save(out); b.close()
