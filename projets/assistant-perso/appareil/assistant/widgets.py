# Widgets de la page d'accueil Bento. w(c, x, y, l, h) dessine une carte dans le rectangle donné.
from . import ecran as e, heure
from .themes import rond, cadre, evenements, _quand, _frigo, _arc, N, B
from .pages import _meteo_du, _echeance, temps
from .pages_plus import _paragraphe


def date(c, x, y, l, h):
    _, m, j = heure.date(c["jour"])
    js = heure.JOURS[heure.jds(c["jour"])]
    rond(x, y, l, h, 22, N)
    e.texte(x + 18, y + 10, js[0].upper() + js[1:], "s_titre", B)
    e.texte(x + l - 18, y + h - 28, heure.MOIS_C[m - 1], "mono", B, aligne="d")
    e.texte(x + 18, y + (64 if h > 150 else 48), str(j), "s_geant" if h > 150 else "s_grand", B)


def _carte(x, y, l, h, titre):
    cadre(x, y, l, h, 22, N, B)
    e.texte(x + 18, y + 12, titre, "mono", N)


def meteo(c, x, y, l, h):
    w, jm = c["d"].get("meteo"), _meteo_du(c, c["jour"])
    if w and jm and h > 150 and l > 230:
        cadre(x, y, l, h, 22, N, B)
        ico, nom = temps(w["code"])
        e.texte(x + 12, y + 12, ico, "ico_g", N)
        e.texte(x + 108, y + 20, "%d°" % w["temp"], "s_grand", N)
        e.texte(x + 20, y + 104, nom, "s_titre", N, maxi=l - 36)
        e.texte(x + 20, y + 150, "%d° / %d°" % (jm[2], jm[3]), "s_corps", N)
        return
    _carte(x, y, l, h, "Météo")
    if w and jm:
        e.texte(x + 18, y + 32, "%d°" % w["temp"], "s_grand", N)
        e.texte(x + l - 18, y + 14, "%d° / %d°" % (jm[2], jm[3]), "mono", N, aligne="d")
        e.texte(x + 18, y + h - 26, temps(w["code"])[1], "s_corps", N, maxi=l - 36)


def soleil(c, x, y, l, h):
    jm = _meteo_du(c, c["jour"])
    if jm and h > 150 and l > 230:
        cadre(x, y, l, h, 22, N, B)
        part = 1 if c["fige"] else min(1, max(0, (c["mn"] - jm[5]) / max(1, jm[6] - jm[5])))
        _arc(x + 68, y + 94, 54, part, N)
        e.texte(x + 68, y + 83, "%d %%" % int(part * 100), "s_corps", N, aligne="c")
        for k, (t, v) in enumerate((("Lever", jm[5]), ("Coucher", jm[6]))):
            e.texte(x + 140, y + 30 + 74 * k, t, "s_corps", N)
            e.texte(x + 140, y + 54 + 74 * k, heure.hhmm(v), "s_corps", N)
        return
    _carte(x, y, l, h, "Soleil")
    if jm:
        e.texte(x + 18, y + 40, "Lever " + heure.hhmm(jm[5]), "s_titre", N)
        e.texte(x + 18, y + h - 34, "Coucher " + heure.hhmm(jm[6]), "s_corps", N)


def pluie(c, x, y, l, h):
    w = c["d"].get("meteo")
    _carte(x, y, l, h, "Pluie, 24 h")
    if w:
        pas = (l - 36) // 24
        for i, p in enumerate(w["pluie"][:24]):
            k = 2 + (h - 48) * p // 100
            e.fb.fill_rect(x + 18 + i * pas, y + h - 14 - k, pas - 3, k, N)


def frigo(c, x, y, l, h):
    g = _frigo(c)
    _carte(x, y, l, h, "Garde-manger")
    if g:
        e.texte(x + 18, y + 30, "%d à finir" % g[0], "s_titre", N)
        e.texte(x + 18, y + h - 30, g[2] + "  " + g[1], "s_corps", N, maxi=l - 36)


def taches(c, x, y, l, h):
    t = c["d"].get("todo") or []
    _carte(x, y, l, h, "À faire : %d" % len(t))
    for i, it in enumerate(t[:(h - 40) // 30]):
        s = _echeance(it[1], c["jour"])
        e.texte(x + l - 18, y + 37 + 30 * i, s, "mono", N, aligne="d")
        e.texte(x + 18, y + 34 + 30 * i, it[2], "s_corps", N, maxi=l - 46 - e.largeur(s, "mono"))


def trafic(c, x, y, l, h):
    _carte(x, y, l, h, "Trafic à " + c["d"].get("tr_t", "?"))
    for i, (nom, _, ok, msg) in enumerate((c["d"].get("tr") or [])[:3]):
        pas = 56 if h > 200 else 22
        yy = y + 34 + pas * i
        e.texte(x + 18, yy, "%s : %s" % (nom, "OK" if ok else "PERTURBÉ"), "s_corps", N, maxi=l - 36)
        if not ok and pas > 30:
            e.texte(x + 18, yy + 24, msg, "s_corps", N, maxi=l - 36)


def citation(c, x, y, l, h):
    q = c["d"].get("ci")
    cadre(x, y, l, h, 22, N, B)
    if q:
        _paragraphe(q["t"], x + 16, y + 14, l - 32, "corps", max(1, (h - 46) // 32))
        e.texte(x + l - 16, y + h - 26, q["a"], "mono", N, aligne="d", maxi=l - 32)


def agenda(c, x, y, l, h):
    cadre(x, y, l, h, 22, N, B)
    yy = y + 14
    evs = [v for v in evenements(c, 6) if v[1] != "passe"][:5]
    if not evs:
        e.texte(x + 22, y + 26, "Rien de prévu", "s_titre", N)
    for v, s in evs:
        if yy + 38 > y + h - 4:
            break
        t = N
        if s == "cours":
            rond(x + 10, yy, l - 20, 38, 14, N)
            t = B
        e.texte(x + 24, yy + 9, _quand(v, c), "s_corps", t)
        e.texte(x + 118, yy + 9, v[3], "s_corps", t, maxi=l - 218)
        if v[1] >= 0:
            e.texte(x + l - 24, yy + 9, heure.hhmm(v[2] if v[0] == c["jour"] else v[1]), "mono", t, aligne="d")
        yy += 40


def vide(c, x, y, l, h):
    cadre(x, y, l, h, 22, N, B)


# rectangles des cases 1 à 6 (x, y, largeur, hauteur)
CASES = ((14, 14, 236, 190), (260, 14, 262, 190), (532, 14, 254, 190),
         (14, 214, 508, 222), (532, 214, 254, 106), (532, 330, 254, 106))


def piece(c, x, y, l, h):
    from . import capteur
    m = capteur.lire()
    _carte(x, y, l, h, "Pièce")
    if m:
        e.texte(x + 18, y + 32, "%.1f°" % m[0], "s_grand", N)
        e.texte(x + 18, y + h - 28, "Humidité %d %%" % m[1], "s_corps", N)
    else:
        e.texte(x + 18, y + 40, "Capteur absent", "s_corps", N)


def depart(c):
    """Écran du café : trafic, météo, citation."""
    e.fb.fill(B)
    trafic(c, 14, 14, 508, 270)
    meteo(c, 532, 14, 254, 270)
    citation(c, 14, 294, 772, 142)


def accueil(c):
    g = c["r"]["GRILLE"]
    if g == "4":
        cases = ((1, (14, 14, 381, 190)), (2, (405, 14, 381, 190)), (4, (14, 214, 508, 222)), (5, (532, 214, 254, 222)))
    else:
        cases = [(i + 1, z) for i, z in enumerate(CASES)]
        if g == "7":
            cases = [(n, (14 + k * 195, 14, 187, 190)) for k, n in enumerate((1, 2, 3, 7))] + cases[3:]
    for n, z in cases:
        globals()[c["r"]["CASE%d" % n]](c, *z)
