"""plants.json (dépôt Anecdotes) -> contenu/plantes.bin : une fiche = un bloc de taille fixe.
   python faire_plantes.py [plants.json]   (sans rien : lu sur GitHub)"""
import json, os, random, re, sys
SORTIE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "contenu", "plantes.bin")
MOTS = {"neutre": "Neutre", "medicinal": "Médicinale", "comestible": "Comestible", "toxique": "Toxique", "mortel": "Mortelle"}
def propre(s): return re.sub(r"[ \t]+", " ", re.sub(r"<[^>]+>", "", s)).replace("\u00a0", " ").replace(" \n", "\n").strip()
def danger(t):
    t = t.lower()
    return t == "mortel" or (("toxique" in t or "caustique" in t or "cancérogène" in t or "irritant" in t) and not re.match("(généralement )?non toxique", t))
if len(sys.argv) > 1: ps = json.load(open(sys.argv[1], encoding="utf-8"))
else:
    from faire_planches import PLANTES, lire
    ps = json.loads(lire(PLANTES))
f = [dict(n=propre(p["name"]), l=propre(p["latin"]), f=propre(p["family"]), p=propre(p["periode"]), h=propre(p["hook"]), a=propre(p["anecdote_3_axes"]),
          x=MOTS.get(p["tox"], propre(p["tox"])), **({"d": 1} if danger(p["tox"]) else {})) for p in ps]
random.Random(2026).shuffle(f)              # ordre mélangé, mais toujours le même
b = [json.dumps(x, ensure_ascii=False, separators=(",", ":")).encode() for x in f]
t = max(map(len, b)) + 1
with open(SORTIE, "wb") as s:
    s.write(("%d %d" % (len(b), t)).encode().ljust(31) + b"\n")
    for x in b: s.write(x.ljust(t - 1) + b"\n")
print(len(b), "plantes,", t, "octets par fiche,", os.path.getsize(SORTIE) // 1024, "Ko")
