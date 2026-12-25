#!/usr/bin/env python3
"""Mesure du temps par image, effet par effet. Les valeurs absolues dépendent
de la machine ; ce qui compte est le coût RELATIF de chaque passe."""
import json, os, statistics, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CASES = [
    ("tout (high)",        "q=high"),
    ("sans occlusion",     "q=high&ao=0"),
    ("sans bloom",         "q=high&bloom=0"),
    ("sans ombres",        "q=high&shadows=0"),
    ("sans public",        "q=high&crowd=0"),
    ("sans chaîne HDR",    "q=high&post=0"),
    ("tout (medium)",      "q=medium"),
    ("tout (low)",         "q=low"),
]
W, H = int(os.environ.get("PF_W", 900)), int(os.environ.get("PF_H", 506))

def bench(pg, query):
    pg.goto("file://" + os.path.join(ROOT, "public", "index.html") + "?autostart=1&dynres=0&" + query)
    pg.wait_for_timeout(1500)
    pg.evaluate("() => window.__PF.sim(30)")
    pg.wait_for_timeout(5000)
    return pg.evaluate("""() => {
        const P = window.__PF, a = [...P.ctx.perf].filter(v => v > 0.5 && v < 5000).sort((x,y)=>x-y);
        return { med: a.length ? +a[a.length>>1].toFixed(1) : null, n: a.length,
                 calls: P.rendering.stats.calls, res: P.rendering.resolution, tier: P.ctx.quality.name };
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=[
        "--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle",
        "--use-angle=swiftshader", "--disable-dev-shm-usage", "--mute-audio"])
    pg = b.new_page(viewport={"width": W, "height": H})
    base = None
    print("%-22s %9s %8s %9s  %s" % ("cas", "ms/image", "appels", "écart", "résolution"))
    for name, q in CASES:
        r = bench(pg, q)
        if base is None and name.startswith("tout (high)"): base = r["med"]
        delta = "" if (base is None or r["med"] is None or name == "tout (high)") else \
                ("%+.0f %%" % ((r["med"] - base) / base * 100))
        print("%-22s %9s %8d %9s  %dx%d" % (name, r["med"], r["calls"], delta, r["res"][0], r["res"][1]))
    b.close()
