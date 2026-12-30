"""Fabrique les polices bitmap (.pf) et les icônes météo. À relancer seulement pour changer de police.
   python faire_polices.py   (demande Pillow, plus Lora et JetBrains Mono, licence OFL)"""
import math, os, struct
from PIL import Image, ImageDraw, ImageFont
ICI = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.join(ICI, "..", "appareil", "assistant", "polices")
LORA, LORAI = ICI + "/Lora-Variable.ttf", ICI + "/Lora-Italic-Variable.ttf"
SANS, HAUT = ICI + "/InstrumentSans-Bold.ttf", ICI + "/BigShoulders-Bold.ttf"
FR = "".join(map(chr, range(32, 127))) + "àâäçéèêëîïôöùûüœÀÂÇÉÈÊËÎÔÙÛŒ°·–—…→«»•"
MONO, MONOB = ICI + "/JetBrainsMono-Regular.ttf", ICI + "/JetBrainsMono-Bold.ttf"
LATIN = "".join(map(chr, list(range(32, 127)) + list(range(0xA1, 0x100)))) + "ŒœŸ–—…€•→←↑↓"

def ecrire(nom, h, glyphes):
    tab, data = b"", b""
    for cp, im, av in glyphes:
        w = im.width if im else 0
        assert w < 256 and av < 256, nom
        tab += struct.pack("<HBBI", cp, w, av, len(data))
        if im:
            im = im.point(lambda v: 255 if v >= 118 else 0).convert("1")
            data += im.tobytes()
    open(os.path.join(DEST, nom + ".pf"), "wb").write(struct.pack("<3sBH", b"PF1", h, len(glyphes)) + tab + data)
    print(nom, h, len(glyphes), len(tab) + len(data))

def police(nom, ttf, taille, car, graisse=None, inter=0, espace=0):
    """inter : pixels ajoutés entre les lettres ; espace : pixels ajoutés aux espaces"""
    f = ImageFont.truetype(ttf, taille)
    if graisse: f.set_variation_by_axes([graisse])
    boites = [f.getbbox(c) for c in car if c != " "]
    haut, bas = min(b[1] for b in boites), max(b[3] for b in boites)
    h, out = bas - haut, []
    manque = f.getmask("\uffff").getbbox(), bytes(f.getmask("\uffff"))
    for c in sorted(set(car)):
        m = f.getmask(c)
        if c != " " and (m.getbbox(), bytes(m)) == manque: continue
        av, b = round(f.getlength(c)) + inter + (espace if c == " " else 0), f.getbbox(c)
        g = max(0, -b[0]); w = max(av, b[2]) + g
        if c == " ": out.append((32, None, av)); continue
        im = Image.new("L", (w, h)); ImageDraw.Draw(im).text((g, -haut), c, font=f, fill=255)
        out.append((ord(c), im, av))
    ecrire(nom, h, out)

def icone(k, n):
    """Icônes dessinées à la main : s=soleil l=éclaircies n=nuage p=pluie g=neige o=orage b=brouillard"""
    S = 4; N = n * S; im = Image.new("L", (N, N)); d = ImageDraw.Draw(im); e = max(2, n // 22) * S
    def soleil(cx, cy, r):
        for a in range(0, 360, 45):
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
            d.line((cx + c * r * 1.4, cy + s * r * 1.4, cx + c * r * 1.95, cy + s * r * 1.95), fill=255, width=e)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
        d.ellipse((cx - r + e, cy - r + e, cx + r - e, cy + r - e), fill=0)
    def nuage(x, y, w):
        forme = [(.02, .42, .44, .84), (.2, .06, .7, .56), (.5, .26, .98, .84)]
        for m, v in ((0, 255), (e, 0)):
            for a, b, c, f in forme: d.ellipse((x + a*w + m, y + b*w + m, x + c*w - m, y + f*w - m), fill=v)
            d.rectangle((x + .23*w, y + .4*w + m, x + .74*w, y + .84*w - m), fill=v)
    if k == "s": soleil(N/2, N/2, N*.22)
    if k == "l": soleil(N*.66, N*.32, N*.155); nuage(N*.04, N*.26, N*.76)
    if k == "n": nuage(N*.06, N*.1, N*.88)
    if k in "pgo": nuage(N*.12, -N*.02, N*.76)
    if k == "p":
        for i in range(3):
            x = N*(.34 + i*.18); d.line((x, N*.7, x - N*.08, N*.92), fill=255, width=e)
    if k == "g":
        for i, y in enumerate((.76, .88, .76)):
            x = N*(.3 + i*.2); r = N*.045; d.ellipse((x-r, N*y-r, x+r, N*y+r), fill=255)
    if k == "o": d.polygon([(N*.52, N*.64), (N*.36, N*.84), (N*.48, N*.84), (N*.42, N*1), (N*.62, N*.77), (N*.5, N*.77)], fill=255)
    if k == "b":
        nuage(N*.14, -N*.04, N*.72)
        for i in (0, 1): d.line((N*(.12 + .1*i), N*(.74 + .14*i), N*(.78 + .1*i), N*(.74 + .14*i)), fill=255, width=e)
    return im.resize((n, n), Image.LANCZOS)

police("geant", LORA, 150, "0123456789", 600)
police("grand", LORA, 58, "0123456789:°-– ", 600)
police("titre", LORA, 30, LATIN, 600)
police("ital", LORAI, 24, LATIN, 500)
police("corps", LORA, 21, LATIN, 500)
police("mono", MONOB, 15, LATIN)
police("s_grand", SANS, 50, "0123456789:°-–% hj")
police("s_geant", SANS, 132, "0123456789")
police("s_titre", SANS, 34, FR, espace=2)
police("s_corps", SANS, 18, FR, inter=1, espace=2)
police("h_geant", HAUT, 300, "0123456789")
police("h_titre", HAUT, 46, FR)
for nom, n in (("ico_g", 84), ("ico_p", 46)):
    ecrire(nom, n, [(ord(k), icone(k, n), n) for k in "slnpgob"])
