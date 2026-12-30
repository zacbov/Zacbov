"""Transforme les planches de pharma-annecdote en images 800x480 noir et blanc pour l'écran.
   Le plus simple : double-clic sur CONVERTIR-AFFICHES.bat, il lit les images directement sur ton GitHub.
   python faire_planches.py                               (idem : télécharge depuis GitHub)
   python faire_planches.py <dossier images> <plants.json> (images déjà sur le PC)
   Chaque sous-dossier d'images (une plante) devient une planche : jusqu'à 3 panneaux côte à côte."""
import json, os, re, sys, tempfile, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
Image.MAX_IMAGE_PIXELS = None
ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(ICI, "..", "contenu", "planches")
LORA, LORAI = ICI + "/Lora-Variable.ttf", ICI + "/Lora-Italic-Variable.ttf"
MONO = ICI + "/JetBrainsMono-Bold.ttf"
CADRE = (.2925, .1940, .6935, .9500)     # zone illustrée de tes affiches (gauche, haut, droite, bas)
NOMS = {"monnaie": "Monnaie-du-pape", "quinine": "Quinquina", "peyotl": "Peyotl", "lys": "Iris de Florence", "genet": "Genêt"}

FORCE = {"lys": ("Iris florentina", "Du blason de Florence à la poudre de racine"),
         "quinine": ("Cinchona officinalis", "L'écorce qui a fait reculer les fièvres")}   # le dossier « lys » contient l'iris

DEPOT, DOSSIER = "zacbov/Zacbov", "projets/pharma-annecdote/images/"       # où sont tes images
PLANTES = "https://raw.githubusercontent.com/zacbov/Anecdotes/main/plants.json"
EXT = (".jpg", ".png", ".webp", ".jpeg")

def lire(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "assistant-eink"}), timeout=120).read()

def depuis_github():
    """Copie les images du dépôt dans un dossier temporaire. Retourne (dossier, plants.json)."""
    d = tempfile.mkdtemp(prefix="planches-")
    arbre = json.loads(lire("https://api.github.com/repos/%s/git/trees/HEAD?recursive=1" % DEPOT))["tree"]
    fs = [f["path"] for f in arbre if f["path"].startswith(DOSSIER) and f["path"].lower().endswith(EXT) and f["path"][len(DOSSIER):].count("/") == 1]
    for i, f in enumerate(fs):
        print("\rTéléchargement %d / %d" % (i + 1, len(fs)), end="", flush=True)
        v = os.path.join(d, *f[len(DOSSIER):].split("/")); os.makedirs(os.path.dirname(v), exist_ok=True)
        open(v, "wb").write(lire("https://raw.githubusercontent.com/%s/HEAD/%s" % (DEPOT, urllib.parse.quote(f))))
    print(); p = os.path.join(d, "plants.json"); open(p, "wb").write(lire(PLANTES))
    return d, p

def atkinson(g):
    a = np.pad(g.astype(float), ((0, 2), (1, 2))); h, w = g.shape
    for y in range(h):
        for x in range(1, w + 1):
            v = 255. if a[y, x] >= 128 else 0.; e = (a[y, x] - v) / 8; a[y, x] = v
            for dy, dx in ((0, 1), (0, 2), (1, -1), (1, 0), (1, 1), (2, 0)): a[y + dy, x + dx] += e
    return a[:h, 1:w + 1] >= 128

def panneau(f, w, h):
    im = Image.open(f).convert("RGB"); W, H = im.size
    im = im.crop([int(v * d) for v, d in zip(CADRE, (W, H, W, H))])
    # Bichromie : on projette sur l'axe de couleur principal au lieu de la simple luminosité
    p = im.resize((100, 260)); a = np.asarray(p, float).reshape(-1, 3); m = a.mean(0)
    axe = np.linalg.eigh(np.cov((a - m).T))[1][:, -1]; lum = np.array([.3, .59, .11])
    if axe @ lum < 0: axe = -axe
    im = ImageOps.fit(im, (w * 2, h * 2), Image.LANCZOS)
    v = (np.asarray(im, float) - m) @ axe; lo, hi = np.percentile(v, (3, 97)); v = np.clip((v - lo) / (hi - lo), 0, 1)
    milieu = ((v > .3) & (v < .7)).mean()
    g = Image.fromarray((v * 255).astype("uint8")).resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2, 130, 0))
    g = np.asarray(g)
    print("  %-22s tons moyens %.0f %% -> %s" % (os.path.basename(f), milieu * 100, "trame" if milieu > .17 else "net"))
    return atkinson(g) if milieu > .17 else g >= 128

def police(f, t, g=None):
    p = ImageFont.truetype(f, t)
    if g: p.set_variation_by_axes([g])
    return p

def lignes(d, s, p, l):
    out = [""]
    for m in s.split():
        if d.textlength((out[-1] + " " + m).strip(), p) <= l: out[-1] = (out[-1] + " " + m).strip()
        else: out.append(m)
    return out

def planche(fs, nom, latin, accroche, texte=""):
    n, pw = len(fs), 179
    im = Image.new("1", (800, 480), 0); d = ImageDraw.Draw(im); d.fontmode = "1"
    x0 = 800 - n * pw - (n - 1) * 8
    for i, f in enumerate(fs):
        im.paste(Image.fromarray(panneau(f, pw, 480)), (x0 + i * (pw + 8), 0))
        if i: d.rectangle((x0 + i * (pw + 8) - 8, 0, x0 + i * (pw + 8) - 1, 479), fill=1)
    l = x0 - 44; y = 26
    t = 40
    while max(d.textlength(m, police(LORA, t, 600)) for m in re.split(r"[ ]", nom)) > l: t -= 1
    p = police(LORA, t, 600)
    for s in lignes(d, nom, p, l): d.text((22, y), s, 1, p); y += int(t * 1.15)
    y += 8; p = police(LORAI, 20, 500)
    for s in lignes(d, latin, p, l): d.text((22, y), s, 1, p); y += 25
    p = police(LORA, 21, 500); ls = lignes(d, accroche, p, l)
    if n < 3:                      # de la place : on raconte le début de l'histoire
        bas, y = 454 - 27 * len(ls) - 40, y + 26; corps = lignes(d, texte, p, l)
        while corps and (y + 27 * len(corps) > bas or corps[-1][-1:] not in ".!?"): corps.pop()
        for s in corps: d.text((22, y), s, 1, p); y += 27
    y = 454 - 27 * len(ls)
    d.rectangle((22, y - 16, 62, y - 13), fill=1)
    for s in ls: d.text((22, y), s, 1, p); y += 27
    d.rectangle((x0 - 8, 0, x0 - 1, 479), fill=1)
    return im

if __name__ == "__main__":
    src, pj = sys.argv[1:3] if len(sys.argv) > 2 else depuis_github()
    plantes = {p["slug"]: p for p in json.load(open(pj, encoding="utf-8"))}
    os.makedirs(SORTIE, exist_ok=True); index = []
    for slug in sorted(os.listdir(src)):
        fs = []
        for f in sorted(os.listdir(os.path.join(src, slug)) if os.path.isdir(os.path.join(src, slug)) else []):
            f = os.path.join(src, slug, f)
            if os.path.isfile(f) and f.lower().endswith(EXT):
                try: t = Image.open(f).size
                except Exception: print("ILLISIBLE :", f); continue
                if .69 < t[0] / t[1] < .72: fs.append(f)          # format affiche seulement
        if not fs: continue
        print(slug); p = plantes.get(slug, {})
        la, ac = FORCE.get(slug, (p.get("latin", ""), p.get("hook", "")))
        im = planche(fs[:3], NOMS.get(slug) or p.get("name") or slug.capitalize(), la, ac, p.get("anecdote_3_axes", "").split("\n")[0])
        open(os.path.join(SORTIE, slug + ".bin"), "wb").write(im.tobytes()); index.append(slug)
        os.makedirs(os.path.join(ICI, "..", "apercus"), exist_ok=True); im.save(os.path.join(ICI, "..", "apercus", "planche-" + slug + ".png"))
    json.dump(index, open(os.path.join(SORTIE, "index.json"), "w")); print(len(index), "planches prêtes dans contenu/planches, aperçus dans apercus/")
