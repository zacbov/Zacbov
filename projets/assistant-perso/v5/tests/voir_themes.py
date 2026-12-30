"""Aperçus des designs et de l'animation."""
import sys, os, time, datetime as dt
I = os.path.dirname(os.path.abspath(__file__)); os.chdir(I + "/../appareil"); sys.path[:0] = [I + "/faux", "."]; os.environ["TZ"] = "UTC"; time.tzset()
import gc; gc.mem_free = lambda: 0
T = dt.datetime(2026, 12, 29, 9, 50, tzinfo=dt.timezone.utc).timestamp(); time.time = lambda: T
from assistant import ecran, heure, pages, reglages, themes, pixel
from PIL import Image
J = heure.local() // 86400; A = I + "/../apercus/"
r = dict(reglages.DEFAUTS)
d = {"t": heure.utc() - 300, "err": {}, "pl": {"s": True}, "af": {}, "at": {}, "gm": ["Yaourts nature périme demain", "Lait périme dans 3 jours", "Saumon fumé périme dans 4 jours"],
 "ev": [[J, 510, 570, "Courrier et mails", ""], [J, 600, 720, "TP Chimie analytique", "Labo 33"], [J, 870, 930, "Réunion de labo", "Salle Houël"], [J, 1110, 1170, "Course à pied", "Luxembourg"], [J + 1, 600, 630, "Vaccin Shiva", "Clinique"]],
 "meteo": {"temp": 5, "code": 2, "jours": [[J, 2, 1, 8, 60, 524, 1021]], "pluie": [0, 0, 0, 5, 10, 10, 20, 30, 25, 10, 5, 0, 0, 10, 20, 45, 60, 75, 80, 65, 40, 20, 10, 5]}}
def photo(n): Image.frombytes("1", (800, 480), bytes(ecran.tampon)).save(A + n + ".png")
def c(mode="normal", theme="editorial", **k):
    q = dict(d, **k); r2 = dict(r, THEME=theme, MODE=mode); l = heure.local(); return {"r": r2, "d": q, "bat": (3.9, 68), "jour": l // 86400, "mn": l % 86400 // 60, "ok": True, "fige": mode == "veille"}
if __name__ == "__main__":
    for i, t in enumerate(("editorial", "mission", "suisse", "bento")): pages.dessiner(c(theme=t), 0); photo("design-%d-%s" % (i + 1, t))
    fr = []
    for nuit, tps in ((1, 0), (0, 71), (1, 61)):
        T = dt.datetime(2026, 12, 29, 20 if nuit else 12, 0, tzinfo=dt.timezone.utc).timestamp(); pixel.preparer(c(meteo=dict(d["meteo"], code=tps)))
        for i in range(pixel.IMAGES): pixel.dessiner(i); fr.append(Image.frombytes("1", (800, 480), bytes(ecran.tampon)).convert("L").resize((800, 480)))
    fr[0].save(A + "animation-chat.gif", save_all=True, append_images=fr[1:], duration=450, loop=0)
    fr[2].save(A + "pixel.png"); fr[26].save(A + "pixel-jour.png")
