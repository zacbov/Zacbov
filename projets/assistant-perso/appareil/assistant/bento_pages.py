# Écrans secondaires au style Bento (cartes arrondies). La barre d'onglets reste celle de pages.py.
from . import ecran as e, heure
from .themes import rond, cadre, N, B
from .pages import _meteo_du, _peremption, _echeance, temps
from .pages_plus import decouper, _paragraphe, _quand, _place


def _titre(t, x=14, l=772):
    rond(x, 10, l, 58, 18, N)
    e.texte(x + 20, 22, t, "s_titre", B, maxi=l - 40)


def semaine(c):
    for i in range(8):
        x, y = 14 + i % 4 * 195, 10 + i // 4 * 218
        if i == 7:
            rond(x, y, 187, 208, 18, N)
            e.texte(x + 16, y + 80, "Semaine", "s_titre", B)
            return
        jour = c["jour"] + i
        cadre(x, y, 187, 208, 18, N, B)
        _, m, j = heure.date(jour)
        e.texte(x + 14, y + 10, "%s %d" % (heure.JOURS[heure.jds(jour)][:3], j), "s_titre", N)
        w = _meteo_du(c, jour)
        if w:
            e.texte(x + 14, y + 46, "%d° / %d°  %s" % (w[2], w[3], temps(w[1])[1]), "mono", N, maxi=160)
        evs = [v for v in c["d"].get("ev") or [] if v[0] == jour]
        for k, v in enumerate(evs[:4]):
            yy = y + 74 + 31 * k
            h = "" if v[1] < 0 else heure.hhmm(v[1]) + " "
            e.texte(x + 14, yy, h + v[3], "s_corps", N, maxi=162)
        if len(evs) > 4:
            e.texte(x + 170, y + 188, "+%d" % (len(evs) - 4), "mono", N, aligne="d")


def listes(c):
    cles = [k for k in ("todo", "gm") if k in c["d"]]
    l = 772 if len(cles) == 1 else 381
    for i, k in enumerate(cles):
        x = 14 + i * 391
        _titre("À faire" if k == "todo" else "À finir vite", x, l)
        cadre(x, 76, l, 362, 18, N, B)
        items = c["d"][k]
        for n, it in enumerate(items[:10]):
            nom, s = (it[2], _echeance(it[1], c["jour"])) if k == "todo" else _peremption(it)
            y = 88 + 33 * n
            e.texte(x + l - 16, y + 3, s, "mono", N, aligne="d")
            e.texte(x + 16, y, nom, "corps", N, maxi=l - 44 - e.largeur(s, "mono"))
        if len(items) > 10:
            e.texte(x + 16, 416, "+ %d" % (len(items) - 10), "mono", N)


def trafic(c):
    _titre("Vers le travail")
    for i, (nom, trajet, ok, msg) in enumerate(c["d"]["tr"][:3]):
        y = 76 + 122 * i
        cadre(14, y, 772, 114, 18, N, B)
        rond(24, y + 10, 140, 94, 14, N)
        e.texte(94, y + 40, nom, "s_titre", B, aligne="c")
        e.texte(180, y + 12, trajet.replace("→", ">"), "corps", N)
        e.texte(768, y + 16, "NORMAL" if ok else "PERTURBÉ", "mono", N, aligne="d")
        if not ok:
            _paragraphe(msg, 180, y + 46, 588, "corps", 2)


def citation(c):
    q = c["d"]["ci"]
    cadre(14, 10, 772, 340, 24, N, B)
    _paragraphe(q["t"], 56, 60, 688, "titre", 7)
    rond(14, 360, 772, 76, 22, N)
    e.texte(764, 384, q["a"], "s_titre", B, aligne="d", maxi=730)


def _histoire(c, page):
    p = c["d"]["pl"]
    accroche = _place(p)[0]
    lignes = decouper(p["a"], "corps", 440)
    if page:
        _titre(p["n"] + " (suite)")
        cadre(14, 76, 772, 362, 18, N, B)
        # reprend après les 9 lignes de la première page et redécoupe à la largeur d'une colonne
        reste = "".join(t + " " if t else "\n\n" for t in lignes[9:]).strip()
        lignes = decouper(reste, "corps", 350)
        for k, t in enumerate(lignes[:24]):
            e.texte(30 + 392 * (k // 12), 88 + 28 * (k % 12), t, "corps", N, maxi=356)
        return
    rond(14, 10, 250, 428, 22, N)
    y = 30
    for t in decouper(p["n"], "s_titre", 220)[:3]:
        e.texte(30, y, t, "s_titre", B)
        y += 40
    e.texte(30, y + 4, p["l"], "ital", B, maxi=220)
    for k, t in enumerate(decouper(p["x"], "corps", 220)[:4]):
        e.texte(30, 300 + 28 * k, t, "corps", B)
    cadre(272, 10, 514, 428, 22, N, B)
    y = 26
    for t in decouper(" ".join(accroche), "s_titre", 474)[:3]:
        e.texte(292, y, t, "s_titre", N, maxi=474)
        y += 38
    for k, t in enumerate(lignes[:9]):
        e.texte(292, y + 10 + 28 * k, t, "corps", N, maxi=474)


def plante(c):
    _histoire(c, 0)


def suite(c):
    _histoire(c, 1)


def ateliers(c):
    ds = c["d"]["at"]["d"][:4]
    haut = 428 if len(ds) < 3 else 210
    for i, d in enumerate(ds):
        x, y = 14 + i % 2 * 391, 10 + i // 2 * 218
        cadre(x, y, 381, haut, 18, N, B)
        rond(x + 8, y + 8, 365, 46, 12, N)
        ex = d["ex"]
        ko = len([v for v in ex if v[1] == "non"])
        etat = "ERREUR" if "err" in d else "%d KO" % ko if ko else "OK" if ex else "VIDE"
        e.texte(x + 360, y + 22, etat, "mono", B, aligne="d")
        e.texte(x + 20, y + 14, d["nom"], "s_titre", B, maxi=270)
        if "err" in d:
            e.texte(x + 16, y + 68, d["err"], "s_corps", N, maxi=350)
        for k, v in enumerate(ex[:5 if haut > 300 else 4]):
            yy = y + 64 + 34 * k
            q = _quand((0, 0, v[2], v[3]), c["jour"])
            e.texte(x + 16, yy + 3, "KO" if v[1] == "non" else "OK" if v[1] == "ok" else "…", "mono", N)
            e.texte(x + 366, yy + 3, q, "mono", N, aligne="d")
            e.texte(x + 48, yy, v[0], "s_corps", N, maxi=300 - e.largeur(q, "mono"))
        if "total" in d and haut > 300:
            e.texte(x + 16, y + 380, "%d / %d storyboards" % (d["fait"], d["total"]), "s_corps", N, maxi=350)


def appareil(c):
    from . import VERSION
    _titre("Appareil")
    v, pct = c["bat"]
    r = c["r"]
    cartes = (("Batterie", "%.2f V" % v if pct is not None else "non mesurée"), ("Mode", r["MODE"]),
              ("Wi-Fi", r["WIFI_SSID"] or "non réglé"), ("Version", VERSION))
    for i, (a, b) in enumerate(cartes):
        x, y = 14 + i % 2 * 391, 76 + i // 2 * 98
        cadre(x, y, 381, 90, 18, N, B)
        e.texte(x + 18, y + 12, a, "mono", N)
        e.texte(x + 18, y + 40, b, "s_titre", N, maxi=345)
    cadre(14, 272, 772, 166, 18, N, B)
    err = list(c["d"].get("err", {}).items())[:3]
    e.texte(34, 284, "KEY1 : actualiser · KEY1 long : réglages", "s_corps", N)
    for i, (a, b) in enumerate(err or [("Sources", "tout fonctionne")]):
        e.texte(34, 322 + 34 * i, a + " : " + b, "corps", N, maxi=730)


PAGES = {"SEMAINE": semaine, "LISTES": listes, "FRIGO": listes, "TRAFIC": trafic, "CITATION": citation,
         "PLANTE": plante, "+": suite, "ATELIERS": ateliers, "ÉTAT": appareil}
