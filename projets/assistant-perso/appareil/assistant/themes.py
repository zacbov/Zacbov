# themes.py : autres designs de la page d'accueil. Chaque fonction dessine tout l'écran.
#   mission : tableau de bord sombre, cartes et repère « maintenant »
#   suisse  : affiche typographique, date géante
#   bento   : cartes arrondies, jauge et graphique de pluie
import math
from . import ecran as e, heure
from .pages import _maj, _meteo_du, _peremption, _pile, temps
from .pages_plus import decouper

N, B = e.NOIR, e.BLANC


# ---------------- Outils de dessin ----------------
def rond(x, y, w, h, r, c, plein=True):
    """Rectangle aux coins arrondis."""
    f = e.fb
    if plein:
        f.fill_rect(x + r, y, w - 2 * r, h, c)
        f.fill_rect(x, y + r, w, h - 2 * r, c)
        for cx, cy in ((x + r, y + r), (x + w - r - 1, y + r), (x + r, y + h - r - 1), (x + w - r - 1, y + h - r - 1)):
            f.ellipse(cx, cy, r, r, c, True)


def cadre(x, y, w, h, r, c, fond, ep=2):
    rond(x, y, w, h, r, c)
    rond(x + ep, y + ep, w - 2 * ep, h - 2 * ep, max(0, r - ep), fond)


def hachures(x, y, w, h, c, pas=7):
    """Lignes diagonales, coupées aux bords du rectangle."""
    for k in range(pas, w + h, pas):
        x0, y0 = (x + k, y) if k < w else (x + w - 1, y + k - w + 1)
        x1, y1 = (x, y + k) if k < h else (x + k - h + 1, y + h - 1)
        e.fb.line(x0, y0, x1, y1, c)


def evenements(c, nb):
    """Les nb événements à montrer : [jour, début, fin, titre, lieu], état (passe, cours, futur)."""
    auj = [v for v in c["d"].get("ev") or [] if v[0] == c["jour"]]
    if c["fige"]:
        l = [(v, "futur") for v in auj]
    else:
        l = [(v, "cours" if v[1] < 0 or v[1] <= c["mn"] < v[2] else "passe" if v[2] <= c["mn"] else "futur") for v in auj]
    l += [(v, "futur") for v in c["d"].get("ev") or [] if v[0] > c["jour"]]
    vus = len([1 for v, s in l if s == "passe"])
    return l[max(0, vus - 1):][:nb]                 # un seul événement terminé, puis la suite


def _quand(v, c):
    if v[0] == c["jour"]:
        return "AUJ." if v[1] < 0 else heure.hhmm(v[1])
    return "DEMAIN" if v[0] == c["jour"] + 1 else heure.JOURS[heure.jds(v[0])][:3].upper()


def _points(c, x, y, coul):
    """Repère de page, aligné à droite."""
    n = 3 + sum(1 for k in ("pl", "af", "at") if k in c["d"]) + (1 if "gm" in c["d"] or "todo" in c["d"] else 0)
    for i in range(n):
        e.fb.ellipse(x - (n - 1 - i) * 13, y, 4, 4, coul, i == 0)


def _frigo(c):
    """(nombre, produit le plus pressé, délai) ou None."""
    g = c["d"].get("gm")
    if not g:
        return None
    nom, d = _peremption(g[0])
    return len(g), nom, d


# ---------------- Mission ----------------
def mission(c):
    f = e.fb
    f.fill(N)
    _, m, j = heure.date(c["jour"])
    w, jm = c["d"].get("meteo"), _meteo_du(c, c["jour"])
    if w and jm:
        ico, nom = temps(w["code"])
        e.texte(36, 28, ico, "ico_g", B)
        e.texte(134, 28, "%d°" % w["temp"], "s_grand", B)
        e.texte(136, 90, "%s, %d° à %d°" % (nom, jm[2], jm[3]), "s_corps", B, maxi=230)
    js = heure.JOURS[heure.jds(c["jour"])]
    e.texte(400, 26, js[0].upper() + js[1:], "s_titre", B)
    e.texte(400, 64, "%d %s" % (j, heure.MOIS[m - 1]), "s_titre", B)
    g = _frigo(c)
    if g:
        e.texte(400, 114, "Frigo : %s, %s" % (g[1], g[2].lower()), "s_corps", B, maxi=364)
    haut, bas, l, pas = 190, 396, 176, 182
    x0 = 36
    cartes = evenements(c, 4)
    repere = None
    for i in range(4):
        x = x0 + i * pas
        v, s = cartes[i] if i < len(cartes) else (None, "vide")
        plein = s == "cours"
        if plein:
            f.fill_rect(x, haut, l, bas - haut, B)
        else:
            f.rect(x, haut, l, bas - haut, B)
            f.rect(x + 1, haut + 1, l - 2, bas - haut - 2, B)
            if s == "vide":
                hachures(x + 4, haut + 4, l - 8, bas - haut - 8, B, 9)
        if not v:
            continue
        t, fond = (N, B) if plein else (B, N)
        if s == "futur":
            hachures(x + 4, haut + 76, l - 8, 44, B, 7)
        ls = decouper(v[3], "s_corps", l - 50)
        for k, q in enumerate(ls[:2]):
            if k == 1 and len(ls) > 2:
                q = e.couper(q + " " + ls[2], "s_corps", l - 50)
            e.texte(x + 14, haut + 14 + 22 * k, e.couper(q, "s_corps", l - 48), "s_corps", t)
        cx, cy = x + l - 22, haut + 25
        f.ellipse(cx, cy, 9, 9, t, s == "passe")
        if s == "cours":
            f.ellipse(cx, cy, 4, 4, t, True)
        f.fill_rect(x + 14, haut + 66, l - 28, 2, t)
        if plein and v[1] >= 0:
            part = (c["mn"] - v[1]) / max(1, v[2] - v[1])
            repere = x + int(l * part)
            for k in range(21):
                h = 30 if k / 21 <= part else 8
                f.fill_rect(x + 14 + 7 * k, haut + 116 - h, 5, h, t)
        q = _quand(v, c)
        e.texte(x + 12, bas - 78, q, "s_grand" if q[0] in "012" else "s_titre", t)
        e.texte(x + 14, bas - 28, "Terminé" if s == "passe" else "Journée entière" if v[1] < 0 else
                "Jusqu'à " + heure.hhmm(v[2]) if s == "cours" or not v[4] else v[4].split(",")[0], "s_corps", t, maxi=l - 24)
        k = "AUJOURD'HUI" if v[0] == c["jour"] else heure.JOURS[heure.jds(v[0])].upper()
        fin = e.texte(x, 404, k, "mono", B)
        f.fill_rect(fin + 8, 414, max(0, x + l - fin - 8), 1, B)
    if repere is None and not c["fige"]:                      # entre deux événements
        k = len([1 for v, s in cartes if s == "passe"])
        repere = x0 + k * pas - 3
    f.ellipse(42, 172, 5, 5, B, True)
    e.texte(56, 162, "AGENDA", "mono", B)
    if repere is not None:
        f.fill_rect(repere - 3, 158, 8, 270, N)
        f.fill_rect(repere - 1, 158, 3, 270, B)
        s = "MAINTENANT"
        if repere + 14 + e.largeur(s, "mono") < 780:
            f.fill_rect(repere + 8, 160, e.largeur(s, "mono") + 8, 24, N)
            e.texte(repere + 12, 162, s, "mono", B)
        else:
            e.texte(repere - 12, 162, s, "mono", B, aligne="d")
    f.fill_rect(36, 432, 722, 4, B)
    e.texte(36, 448, "%.1f° N  %.1f° E" % (c["r"]["WEATHER_LAT"], c["r"]["WEATHER_LON"]), "mono", B)
    p = c["bat"][1]
    e.texte(640, 448, _maj(c) + ("  %d %%" % p if p is not None else ""), "mono", B, aligne="d")
    _points(c, 752, 458, B)


# ---------------- Suisse ----------------
def suisse(c):
    f = e.fb
    f.fill(B)
    _, m, j = heure.date(c["jour"])
    js = heure.JOURS[heure.jds(c["jour"])]
    w, jm = c["d"].get("meteo"), _meteo_du(c, c["jour"])
    l = e.largeur(str(j), "h_geant")
    f.fill_rect(0, 0, 330, 480, N)
    e.texte(26, 18, js.upper(), "h_titre", B)
    e.texte(165 - l // 2, 92, str(j), "h_geant", B)
    e.texte(26, 366, heure.MOIS[m - 1].upper(), "h_titre", B)
    p = c["bat"][1]
    e.texte(26, 446, _maj(c) + ("  %d %%" % p if p is not None else ""), "mono", B)
    x, x1 = 356, 776
    if w and jm:
        ico, nom = temps(w["code"])
        e.texte(x - 6, 18, ico, "ico_p", N)
        e.texte(x + 52, 12, "%d°" % w["temp"], "h_titre", N)
        e.texte(x1, 18, nom, "s_corps", N, aligne="d")
        e.texte(x1, 42, "%d° / %d°   pluie %d %%" % (jm[2], jm[3], jm[4]), "s_corps", N, aligne="d")
    y = 80
    f.fill_rect(x, y, x1 - x, 8, N)
    y += 18
    evs = evenements(c, 5)
    g = _frigo(c)
    bas = 384 if g else 450
    if not evs:
        e.texte(x, y + 8, "Rien de prévu", "s_titre", N)
    for v, s in evs:
        if y + 60 > bas:
            break
        q = _quand(v, c)
        if s == "cours":
            f.fill_rect(x, y, x1 - x, 60, N)
        t = B if s == "cours" else N
        d = 10 if s == "cours" else 0
        e.texte(x + d, y + 6, q, "h_titre", t)
        e.texte(x + 130, y + 6, v[3], "s_corps", t, maxi=x1 - x - 140)
        info = "terminé" if s == "passe" else "journée entière" if v[1] < 0 else "jusqu'à " + heure.hhmm(v[2])
        e.texte(x + 130, y + 28, info + (", " + v[4].split(",")[0] if v[4] else ""), "ital", t, maxi=x1 - x - 140)
        if s == "passe":
            f.fill_rect(x + 130, y + 17, min(x1 - x - 140, e.largeur(v[3], "s_corps")), 2, N)
        f.fill_rect(x, y + 60, x1 - x, 1, N)
        y += 62
    if g:
        f.fill_rect(x, 398, x1 - x, 8, N)
        e.texte(x, 412, str(g[0]), "h_titre", N)
        e.texte(x + 50, 414, "à finir vite", "s_corps", N)
        e.texte(x + 50, 437, "%s, %s" % (g[1], g[2].lower()), "ital", N, maxi=260)
    _points(c, 768, 458, N)


# ---------------- Bento ----------------
def _arc(cx, cy, r, part, c):
    """Jauge ronde faite de 40 traits."""
    for k in range(40):
        a = k / 40 * 2 * math.pi
        s, co = math.sin(a), -math.cos(a)
        r0 = r - (14 if k / 40 < part else 5)
        for d in (-1, 0, 1):
            e.fb.line(int(cx + s * r0 + d * co), int(cy + co * r0 - d * s), int(cx + s * r + d * co), int(cy + co * r - d * s), c)


def bento(c):
    from . import widgets
    e.fb.fill(B)
    widgets.accueil(c)
