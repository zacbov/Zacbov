# pixel.py : une petite scène en pixel art qui s'anime. Un chat monte la garde devant la fenêtre.
# Le ciel suit l'heure (jour ou nuit) et la météo (pluie, neige, nuages).
from . import ecran as e, heure

IMAGES = 24              # images de l'animation (2 par seconde environ) ; plus = plus long
P = 5                    # taille d'un « pixel » à l'écran : la scène fait 160 x 96

# Le chat, assis face à toi : # = noir, o = blanc
CHAT = ("..#.........#..",
        ".###.......###.",
        ".#o##.....##o#.",
        ".#############.",
        "###############",
        "###ooo###ooo###",
        "###o#o###o#o###",
        "###ooo###ooo###",
        "#######o#######",
        ".#o#o#ooo#o#o#.",
        "..###########..",
        "...#########...",
        "..###########..",
        ".#############.",
        ".####ooooo####.",
        "####ooooooo####",
        "####ooooooo####",
        "####ooooooo####",
        "#####ooooo#####",
        "####o##o##o####",
        ".##oo##o##oo##.")
YEUX_FERMES = ("###############", "###ooo###ooo###", "###############")
OREILLE = ("..#............", ".###.......##..", ".#o##.....####.")       # une oreille qui frémit
# La queue : quatre positions, à partir du bas droit du chat
QUEUE = (((0, 0), (1, 0), (2, 0), (3, -1), (4, -2), (4, -3), (4, -4), (3, -5)),
         ((0, 0), (1, 0), (2, 0), (3, 0), (4, -1), (5, -2), (5, -3), (5, -4)),
         ((0, 0), (1, 0), (2, 0), (3, 0), (4, 0), (5, -1), (6, -2), (7, -2)),
         ((0, 0), (1, 0), (2, 0), (3, 0), (4, 0), (5, 0), (6, 0), (7, -1)))
RYTHME = (0, 0, 1, 2, 3, 3, 2, 1)
IMMEUBLES = ((14, 14, 22), (28, 11, 30), (39, 16, 18), (55, 9, 35), (64, 15, 25), (79, 12, 32), (91, 17, 20), (108, 10, 28),
             (118, 14, 23), (132, 14, 31))
s = {"nuit": True, "t": "s"}


def preparer(c):
    from .pages import _meteo_du, temps
    j, w = _meteo_du(c, c["jour"]), c["d"].get("meteo")
    s["nuit"] = not j or not j[5] <= c["mn"] < j[6]
    s["t"] = temps(w["code"])[0] if w else "s"


def _b(x, y, w, h, c):
    e.fb.fill_rect(x * P, y * P, w * P, h * P, c)


def _sprite(lignes, x, y, c, signe="#"):
    """Chaque caractère vaut 2 x 2 pixels. signe=None : toute la silhouette."""
    for j, l in enumerate(lignes):
        i = 0
        while i < len(l):
            if l[i] == signe or (signe is None and l[i] != "."):
                k = i
                while k < len(l) and (l[k] == signe or (signe is None and l[k] != ".")):
                    k += 1
                _b(x + 2 * i, y + 2 * j, 2 * (k - i), 2, c)
                i = k
            i += 1


def _disque(cx, cy, r, c):
    for y in range(-r, r + 1):
        w = 0
        while (w + 1) * (w + 1) + y * y <= r * r + 1:
            w += 1
        _b(cx - w, cy + y, 2 * w + 1, 1, c)


def _nuage(x, y, c):
    for dx, dy, w in ((6, 0, 6), (4, 1, 10), (3, 2, 16), (1, 3, 22), (0, 4, 24), (1, 5, 22)):
        _b(x + dx, y + dy, w, 1, c)


def dessiner(i):
    """Image numéro i de l'animation."""
    nuit, t = s["nuit"], s["t"]
    ciel, trait = (e.NOIR, e.BLANC) if nuit else (e.BLANC, e.NOIR)
    e.fb.fill(e.BLANC)
    _b(10, 6, 140, 68, e.NOIR)                 # cadre de la fenêtre
    _b(12, 8, 136, 64, ciel)
    if nuit:                                   # étoiles, dont certaines clignotent
        for k in range(26):
            x, y = 14 + k * 37 % 130, 10 + k * 23 % 34
            if (k + i) % 7:
                _b(x, y, 1, 1, trait)
    if t in "sl":                              # lune en croissant, ou soleil et ses rayons
        _disque(116, 22, 8, trait)
        if nuit:
            _disque(120, 20, 7, ciel)
        else:
            _disque(116, 22, 6, ciel)
            for dx, dy in ((0, -12), (0, 12), (-12, 0), (12, 0), (-9, -9), (9, 9), (-9, 9), (9, -9)):
                _b(116 + dx, 22 + dy, 1 + (i % 2), 1 + (i % 2), trait)
    if t != "s":
        for x, y in ((22, 14), (70, 20), (112, 12)):
            _nuage(12 + (x - 12 + i) % 114, y, trait)
    if nuit and t == "s" and 8 <= i < 13:      # étoile filante
        k = i - 8
        for q in range(4):
            _b(40 + 8 * k - 2 * q, 12 + 3 * k - q, 2, 1, trait)
    if t in "pgo":
        for k in range(34):
            x = 13 + k * 29 % 132
            y = 10 + (k * 17 + i * (7 if t != "g" else 3)) % 58
            if t == "g":
                _b(x + (i + k) % 2, y, 1, 1, trait)
            else:
                _b(x, y, 1, 3, trait)
    for k, (x, w, h) in enumerate(IMMEUBLES):  # la ville : murs pleins, fenêtres éclairées
        h = h // 2
        _b(x, 72 - h, min(w, 148 - x), h, e.NOIR if not nuit else e.BLANC)
        _b(x + 1, 73 - h, min(w, 148 - x) - 2, h - 1, e.NOIR)
        for yy in range(75 - h, 70, 4):
            for xx in range(x + 2, min(x + w, 148) - 2, 4):
                if (xx * 7 + yy * 5 + k) % 3 == 0 and (xx * yy + i // 6) % 11:
                    _b(xx, yy, 2, 2, e.BLANC)
    if t == "o" and i % 9 == 4:
        for q, (x, y) in enumerate(((60, 18), (57, 24), (61, 24), (56, 32))):
            _b(x, y, 3, 7, trait)
    _b(78, 8, 3, 64, e.NOIR)                   # montant, puis rebord de la fenêtre
    if nuit:
        _b(79, 8, 1, 64, e.BLANC)
    _b(4, 74, 152, 3, e.NOIR)
    _b(6, 78, 148, 1, e.NOIR)
    x, y = 28, 32                              # le chat, cerclé de blanc pour se détacher
    corps = list(CHAT)
    if i % 8 in (5, 6):
        corps[:3] = OREILLE
    if i % 12 == 9:
        corps[5:8] = YEUX_FERMES
    queue = QUEUE[RYTHME[i % 8]]
    for dx, dy in queue:
        _b(x + 27 + 2 * dx, y + 37 + 2 * dy, 5, 5, e.BLANC)
    for dx, dy in ((-1, 0), (1, 0), (0, -1)):
        _sprite(corps, x + dx, y + dy, e.BLANC, None)
    for dx, dy in queue:
        _b(x + 28 + 2 * dx, y + 38 + 2 * dy, 3, 3, e.NOIR)
    _sprite(corps, x, y, e.NOIR)
    _sprite(corps, x, y, e.BLANC, "o")
    _b(100, 66, 9, 8, e.BLANC)                 # une plante en pot
    _b(101, 67, 7, 7, e.NOIR)
    for q, (dx, h) in enumerate(((0, 9), (3, 13), (6, 8))):
        b = (i // 3 + q) % 2
        _b(101 + dx - 1, 66 - h, 4, h, e.BLANC)
        _b(102 + dx, 67 - h, 1, h, e.NOIR)
        _b(101 + dx + b, 66 - h, 3, 2, e.NOIR)
        _b(100 + dx + b, 69 - h, 2, 2, e.NOIR)
    e.texte(50, 412, "Le chat veille.", "titre")
    e.texte(750, 422, heure.hhmm(heure.local() % 86400 // 60), "mono", aligne="d")
