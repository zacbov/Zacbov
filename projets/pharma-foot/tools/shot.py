#!/usr/bin/env python3
"""Captures automatiques : caméra et graine fixes, comparables d'une version à
l'autre. Sans cela, on déclare un rendu terminé sans l'avoir regardé."""

import json, sys, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("PF_SHOTS", "/tmp/claude-0/s/317946128452/scratchpad/shots")
os.makedirs(OUT, exist_ok=True)

W = int(os.environ.get("PF_W", 1000))
H = int(os.environ.get("PF_H", 562))
QUERY = os.environ.get("PF_QUERY", "autostart=1&stats=1&q=high")
WAITS = [float(x) for x in os.environ.get("PF_WAITS", "2,8,16").split(",")]
TAG = os.environ.get("PF_TAG", "v")

def main():
    logs, errors = [], []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=[
            "--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle",
            "--use-angle=swiftshader", "--disable-dev-shm-usage", "--hide-scrollbars",
            "--mute-audio"])
        pg = b.new_page(viewport={"width": W, "height": H})
        pg.on("console", lambda m: logs.append(m.type + ": " + m.text[:300]))
        pg.on("pageerror", lambda e: errors.append(str(e)[:400]))
        url = "file://" + os.path.join(ROOT, "public", "index.html") + "?" + QUERY
        pg.goto(url)
        pg.wait_for_timeout(1200)
        sim = float(os.environ.get("PF_SIM", 0))
        if sim:
            print(json.dumps(pg.evaluate("(s) => window.__PF.sim(s)", sim)))
        until = os.environ.get("PF_UNTIL")
        if until:
            print(json.dumps(pg.evaluate("(p) => window.__PF.simUntil(p, 400)", until)))
        shots = []
        prev = 0.0
        for i, w in enumerate(WAITS):
            pg.wait_for_timeout(int((w - prev) * 1000))
            prev = w
            path = os.path.join(OUT, "%s-%02d.png" % (TAG, i))
            pg.screenshot(path=path)
            shots.append(path)
        info = pg.evaluate("""() => {
            const P = window.__PF; if (!P) return {error:'pas de contexte'};
            const q = P.ctx.quality, r = P.rendering, m = P.match;
            return { tier:q.name, scale:q.scale, ms:+q.ms.toFixed(2), fps:+q.fps.toFixed(1),
                     calls:r.stats.calls, tris:r.stats.tris, post:r.post,
                     res:r.resolution, phase:m.phase, score:m.score,
                     players:m.players.length, frame:P.ctx.frame };
        }""")
        b.close()
    print(json.dumps(info, indent=1))
    if errors:
        print("\n--- ERREURS DE PAGE")
        for e in errors[:10]: print(" ", e)
    warn = [l for l in logs if l.startswith(("error", "warning"))]
    if warn:
        print("\n--- CONSOLE")
        for l in warn[:14]: print(" ", l)
    print("\ncaptures :", " ".join(shots))
    return 1 if errors else 0

sys.exit(main())
