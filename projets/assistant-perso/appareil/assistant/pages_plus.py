# pages_plus.py : pages « Plante », « Affiche » et « Ateliers ».
from . import ecran as e, heure

LIGNE = 27               # hauteur d'une ligne de texte


def decouper(s, nom, l):
    """Coupe un texte en lignes de l pixels ; un paragraphe vide devient une ligne vide."""
    out, esp = [], e.largeur(" ", nom)
    for par in s.split("\n"):
        ligne, x = "", 0
        for mot in par.split(" "):
            w = e.largeur(mot, nom)
            if ligne and x + esp + w > l:
                out.append(ligne)
                ligne, x = mot, w
            else:
                ligne, x = (ligne + " " + mot, x + esp + w) if ligne else (mot, w)
        out.append(ligne)
    while out and not out[-1]:
        out.pop()
    return out


def _colonnes(lignes, x, y, l, h, nb, pas=LIGNE):
    """Écrit les lignes dans nb colonnes et retourne celles qui ne tiennent pas."""
    for c in range(nb):
        yy = y
        while lignes and yy + pas <= y + h:
            t = lignes.pop(0)
            if t:
                e.texte(x + c * (l + 30), yy, t, "corps")
            yy += pas if t else pas // 2
        while lignes and not lignes[0]:
            lignes.pop(0)
    return lignes


L1, L2 = 494, 372        # largeurs de texte : première page, puis deux colonnes


def _place(p):
    """Hauteur du titre et lignes de la première page."""
    acc = decouper(p["h"], "titre", L1)[:3]
    return acc, 24 + 40 * len(acc) + 16


def a_une_suite(p):
    acc, y = _place(p)
    return len(decouper(p["a"], "corps", L1)) * LIGNE > 446 - y


def plante(c):
    p = c["d"]["pl"]
    B, m = e.BLANC, 131
    e.fb.fill_rect(0, 0, 262, 446, e.NOIR)
    e.texte(m, 22, "PLANTE DU JOUR", "mono", B, aligne="c")
    y = 74
    for l in decouper(p["n"], "titre", 226)[:4]:
        e.texte(m, y, l, "titre", B, aligne="c")
        y += 40
    y += 6
    for l in decouper(p["l"], "ital", 230)[:2]:
        e.texte(m, y, l, "ital", B, aligne="c")
        y += 30
    e.fb.fill_rect(m - 20, y + 14, 40, 3, B)
    bas = decouper(p["f"] + "\n" + p["p"], "corps", 230)[:4]
    y = 340 - LIGNE * len(bas)
    for l in bas:
        e.texte(m, y, l, "corps", B, aligne="c")
        y += LIGNE
    tox = decouper(p["x"].upper(), "mono", 206)[:3]
    y = 428 - 20 * len(tox)
    danger = p.get("d")
    e.fb.fill_rect(16, y - 10, 230, 20 * len(tox) + 18, B) if danger else e.fb.rect(16, y - 10, 230, 20 * len(tox) + 18, B)
    for l in tox:
        e.texte(m, y - 2, l, "mono", e.NOIR if danger else B, aligne="c")
        y += 20
    acc, y = _place(p)
    for i, l in enumerate(acc):
        e.texte(288, 20 + 40 * i, l, "titre")
    e.fb.fill_rect(288, y - 8, 40, 3, e.NOIR)
    _colonnes(decouper(p["a"], "corps", L1), 288, y + 4, L1, 440 - y, 1)


def suite(c):
    """La fin de l'histoire, sur deux colonnes."""
    p = c["d"]["pl"]
    acc, y = _place(p)
    h = 0
    ls = decouper(p["a"], "corps", L1)
    while ls and h + LIGNE <= 440 - y:      # rejoue la première page pour savoir où reprendre
        t = ls.pop(0)
        h += LIGNE if t else LIGNE // 2
    paras, cours = [], []
    for t in ls + [""]:
        if t:
            cours.append(t)
        elif cours:
            paras.append(" ".join(cours))
            cours = []
    e.texte(20, 14, p["n"], "titre", maxi=560)
    e.texte(780, 26, "SUITE", "mono", aligne="d")
    e.fb.fill_rect(20, 60, 760, 2, e.NOIR)
    lignes = decouper("\n\n".join(paras), "corps", L2)
    pas = 25 if len(lignes) < 28 else 23                # histoires très longues : lignes resserrées
    n = max(6, min(372 // pas, (len(lignes) + 1) // 2 + 1))     # colonnes équilibrées
    _colonnes(lignes, 14, 68, L2, n * pas, 2, pas)


def affiche(c):
    """Image prête à l'emploi, plein écran."""
    with open("planche.bin", "rb") as f:
        f.readinto(e.tampon)


def ateliers(c):
    ds = c["d"]["at"]["d"][:2]
    l = 366
    for i, d in enumerate(ds):
        x = 20 + i * 394
        e.texte(x, 14, d["nom"], "titre", maxi=l)
        ex = d["ex"]
        rate = [v for v in ex if v[1] == "non"]
        etat = d["err"] if "err" in d else "RAS" if ex and not rate else "%d ÉCHEC%s" % (len(rate), "S" if len(rate) > 1 else "") if ex else "AUCUNE ACTIVITÉ"
        w = e.largeur(etat, "mono")
        e.fb.fill_rect(x, 64, l, 34, e.NOIR)
        e.texte(x + 12, 71, etat, "mono", e.BLANC)
        if ex:
            e.texte(x + l - 12, 71, "VU " + _quand(ex[0], c["jour"]), "mono", e.BLANC, aligne="d")
        y = 112
        for t, r, j, m in ex[:5]:
            e.texte(x, y + 4, {"ok": "OK", "non": "KO", "?": "…"}.get(r, "-"), "mono")
            q = _quand((0, 0, j, m), c["jour"])
            e.texte(x + l, y + 4, q, "mono", aligne="d")
            e.texte(x + 30, y, t, "corps", maxi=l - 44 - e.largeur(q, "mono"))
            y += 32
        if "total" in d and d["total"]:
            f, t = d["fait"], d["total"]
            e.texte(x, 292, str(f), "grand")
            e.texte(x + e.largeur(str(f), "grand") + 12, 316, "/ %d storyboards" % t, "ital")
            e.texte(x + l, 322, "%d %%" % (100 * f // t), "mono", aligne="d")
            e.fb.rect(x, 356, l, 22, e.NOIR)
            e.fb.fill_rect(x + 3, 359, (l - 6) * min(f, t) // t, 16, e.NOIR)
            e.texte(x, 392, "Terminé" if f >= t else "Encore %d plantes à raconter" % (t - f), "corps")


def _quand(v, jour):
    n = jour - v[2]
    if n <= 0:
        return heure.hhmm(v[3])
    if n == 1:
        return "HIER"
    _, m, j = heure.date(v[2])
    return "%02d/%02d" % (j, m)


def _paragraphe(t, x, y, largeur, style, n):
    """Écrit t sur n lignes au plus ; retourne le y suivant."""
    ligne = ""
    for m in t.split():
        essai = ligne + " " + m if ligne else m
        if ligne and e.largeur(essai, style) > largeur and n > 1:
            e.texte(x, y, ligne, style, maxi=largeur)
            ligne, y, n = m, y + 32, n - 1
        else:
            ligne = essai
    e.texte(x, y, ligne, style, maxi=largeur)
    return y + 32


def trafic(c):
    e.texte(20, 12, "Vers le travail", "titre")
    e.texte(780, 28, "info de " + c["d"].get("tr_t", "?"), "mono", aligne="d")
    y = 70
    for nom, trajet, ok, msg in c["d"]["tr"][:3]:
        e.fb.fill_rect(20, y, 760, 2, e.NOIR)
        e.texte(20, y + 10, nom, "titre")
        e.texte(150, y + 14, trajet, "corps")
        e.texte(780, y + 16, "NORMAL" if ok else "PERTURBÉ", "mono", aligne="d")
        if not ok:
            _paragraphe(msg, 150, y + 48, 630, "corps", 2)
        y += 122


def citation(c):
    q = c["d"]["ci"]
    y = _paragraphe(q["t"], 60, 110, 680, "titre", 6)
    e.texte(740, y + 24, q["a"], "ital", aligne="d")


def photo(c):
    with open("photo.bin", "rb") as f:
        f.readinto(e.tampon)
    if c["r"]["PHOTO_MODE"] != "carre":
        return
    # carré central de la photo (480 px) déplacé à droite : 100 octets par ligne
    t = e.tampon
    for r in range(480):
        a = r * 100
        t[a + 40:a + 100] = bytes(t[a + 20:a + 80])
    e.fb.fill_rect(0, 0, 320, 480, e.BLANC)
    choix = c["r"]["PHOTO_PANNEAU"]
    if choix == "citation" and c["d"].get("ci"):
        q = c["d"]["ci"]
        y = _paragraphe(q["t"], 20, 40, 280, "corps", 10)
        e.texte(20, y + 16, q["a"], "ital", maxi=280)
    else:
        _, m, j = heure.date(c["jour"])
        e.texte(160, 40, heure.JOURS[heure.jds(c["jour"])], "ital", aligne="c")
        e.texte(160, 90, "%d %s" % (j, heure.MOIS_C[m - 1]), "titre", aligne="c")
        w = c["d"].get("meteo")
        if choix == "meteo" and w:
            e.texte(160, 200, "%d°" % w["temp"], "s_geant", aligne="c")
        else:
            e.texte(160, 200, heure.hhmm(c["mn"]), "s_geant", aligne="c")
