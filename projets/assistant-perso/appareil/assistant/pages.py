# pages.py : mise en page des écrans. Chaque page reçoit c, le contexte :
#   c["d"] données, c["r"] réglages, c["jour"], c["mn"] (minutes depuis minuit),
#   c["bat"] (volts, %), c["ok"] horloge réglée
from . import donnees, ecran as e, heure

PANNEAU = 262            # largeur du bandeau noir de gauche
PIED = 446               # hauteur où commence le pied de page


def liste(c):
    """Pages disponibles : « Listes » n'apparaît que s'il y a quelque chose à y mettre."""
    p = [("AUJOURD'HUI", aujourdhui), ("SEMAINE", semaine)]
    if "todo" in c["d"] or "gm" in c["d"]:
        p.append(("LISTES", listes))
    p.append(("APPAREIL", appareil))
    return p


def dessiner(c, n):
    p = liste(c)
    n %= len(p)
    e.fb.fill(e.BLANC)
    p[n][1](c)
    _pied(c, [x[0] for x in p], n)


def _pied(c, noms, n):
    e.fb.fill_rect(0, PIED, e.W, 480 - PIED, e.BLANC)
    e.fb.fill_rect(0, PIED, e.W, 2, e.NOIR)
    x = 14
    for i, nom in enumerate(noms):
        l = e.largeur(nom, "mono")
        if i == n:
            e.fb.fill_rect(x - 8, PIED, l + 16, 480 - PIED, e.NOIR)
        e.texte(x, PIED + 8, nom, "mono", e.BLANC if i == n else e.NOIR)
        x += l + 24
    x = 786
    pct = c["bat"][1]
    if pct is not None:
        x = _pile(x, PIED + 11, pct) - 8
        s = "%d %%" % pct
        e.texte(x, PIED + 8, s, "mono", aligne="d")
        x -= e.largeur(s, "mono") + 18
    e.texte(x, PIED + 8, _maj(c), "mono", aligne="d")


def _maj(c):
    t = c["d"].get("t")
    if not t or not c["ok"]:
        return "PAS ENCORE À JOUR"
    t = heure.local(t)
    h = heure.hhmm(t % 86400 // 60)
    if t // 86400 != c["jour"]:
        _, m, j = heure.date(t // 86400)
        h = "%02d/%02d %s" % (j, m, h)
    return ("HORS LIGNE DEPUIS " if "Wi-Fi" in c["d"].get("err", {}) else "À JOUR À ") + h


def _pile(x, y, pct):
    e.fb.rect(x - 28, y, 25, 13, e.NOIR)
    e.fb.fill_rect(x - 3, y + 4, 3, 5, e.NOIR)
    e.fb.fill_rect(x - 26, y + 2, max(1, 21 * pct // 100), 9, e.NOIR)
    return x - 28


def _rubrique(x0, x1, y, titre, droite=""):
    e.texte(x0, y, titre, "mono")
    if droite:
        e.texte(x1, y, droite, "mono", aligne="d")
    e.fb.fill_rect(x0, y + 23, x1 - x0, 2, e.NOIR)
    return y + 32


# ---------------- Aujourd'hui ----------------
def aujourdhui(c):
    _bandeau(c)
    d, x0, x1 = c["d"], PANNEAU + 26, 782
    bas = [k for k in ("todo", "gm") if d.get(k)]
    fin = 286 if bas else PIED - 8
    y = _rubrique(x0, x1, 18, "AGENDA")
    ev = d.get("ev")
    if ev is None:
        e.texte(x0, y + 4, "Agenda à relier" if "Agenda" not in d.get("err", {}) else "Agenda indisponible", "titre")
        for i, s in enumerate(("Garde le 3e bouton appuyé pour ouvrir", "les réglages depuis ton téléphone.")):
            e.texte(x0, y + 50 + 28 * i, s, "ital")
    else:
        auj = [v for v in ev if v[0] == c["jour"] and (v[1] < 0 or v[2] > c["mn"] or v[1] >= c["mn"])]
        dem = [v for v in ev if v[0] == c["jour"] + 1]
        if not auj:
            e.texte(x0, y + 2, "Plus rien aujourd'hui", "ital")
            y += 38
        y = _evenements(auj, x0, x1, y, fin, c["mn"])
        if dem and y + 78 < fin:
            y = _rubrique(x0, x1, y + 10, "DEMAIN")
            _evenements(dem, x0, x1, y, fin, None)
    if bas:
        l = x1 - x0 if len(bas) == 1 else (x1 - x0 - 26) // 2
        for i, k in enumerate(bas):
            x = x0 + i * (l + 26)
            _colonne(c, k, x, x + l, 296, PIED - 6)


def _evenements(evs, x0, x1, y, fin, mn):
    for i, v in enumerate(evs):
        reste = len(evs) - i
        if y + 34 > fin or (reste > 1 and y + 68 > fin):
            e.texte(x0, y + 4, "+ %d autre%s" % (reste, "s" if reste > 1 else ""), "mono")
            return y + 30
        actif = mn is not None and 0 <= v[1] <= mn < v[2]
        coul = e.NOIR
        if actif:
            e.fb.fill_rect(x0 - 10, y - 1, x1 - x0 + 20, 33, e.NOIR)
            coul = e.BLANC
        h = "JOUR" if v[1] < 0 else heure.hhmm(v[1])
        e.texte(x0, y + 5, h, "mono", coul)
        x = x1
        s = "→ " + heure.hhmm(v[2]) if actif else v[4].split(",")[0]
        if s:
            s = e.couper(s, "mono", 130)
            e.texte(x1, y + 5, s, "mono", coul, aligne="d")
            x -= e.largeur(s, "mono") + 14
        e.texte(x0 + 62, y + 2, v[3], "corps", coul, maxi=x - x0 - 62)
        y += 34
    return y


def _echeance(jour, auj):
    n = jour - auj
    if n > 3000:
        return ""
    if n < 0:
        return "RETARD"
    if n < 2:
        return ("AUJ.", "DEMAIN")[n]
    _, m, j = heure.date(jour)
    return "%02d/%02d" % (j, m)


def _colonne(c, cle, x0, x1, y, fin):
    items = c["d"].get(cle) or []
    y = _rubrique(x0, x1, y, "À FAIRE" if cle == "todo" else "À FINIR VITE", str(len(items)))
    if not items:
        e.texte(x0, y, "Rien à signaler", "ital")
    for i, it in enumerate(items):
        if y + 28 > fin or (len(items) - i > 1 and y + 56 > fin):
            e.texte(x0, y + 4, "+ %d" % (len(items) - i), "mono")
            break
        if cle == "todo":
            s = _echeance(it[1], c["jour"])
            x = x1 - (e.largeur(s, "mono") + 10 if s else 0)
            if s:
                e.texte(x1, y + 4, s, "mono", aligne="d")
            e.fb.rect(x0, y + 7, 13, 13, e.NOIR)
            if it[0] == 0:                      # priorité haute : case pleine
                e.fb.fill_rect(x0 + 3, y + 10, 7, 7, e.NOIR)
            e.texte(x0 + 22, y, it[2], "corps", maxi=x - x0 - 22)
        else:
            nom, s = _peremption(it)
            e.texte(x1, y + 4, s, "mono", aligne="d")
            e.texte(x0, y, nom, "corps", maxi=x1 - x0 - e.largeur(s, "mono") - 10)
        y += 28


def _peremption(s):
    """« Lait périme dans 3 jours » -> (« Lait », « 3 J »)"""
    s = s.replace("’", "'")
    for mot, court in ((" périme aujourd'hui", "AUJ."), (" périme demain", "DEMAIN")):
        if s.endswith(mot):
            return s[:-len(mot)], court
    for mot, signe in ((" périme dans ", ""), (" périmé depuis ", "-")):
        i = s.find(mot)
        if i > 0:
            return s[:i], signe + s[i + len(mot):].split(" ")[0] + " J"
    return s, ""


def _bandeau(c):
    e.fb.fill_rect(0, 0, PANNEAU, PIED, e.NOIR)
    m, B = PANNEAU // 2, e.BLANC
    _, mois, j = heure.date(c["jour"])
    y = 18
    if not c["ok"]:
        e.texte(m, 60, "Bonjour", "titre", B, aligne="c")
        return
    if c["r"]["HORLOGE"]:
        e.texte(m, 14, heure.hhmm(c["mn"]), "grand", B, aligne="c")
        y = 70
    e.texte(m, y, heure.JOURS[heure.jds(c["jour"])], "ital", B, aligne="c")
    e.texte(m, y + 38, str(j), "geant", B, aligne="c")
    e.texte(m, y + 164, heure.MOIS[mois - 1], "titre", B, aligne="c")
    w = c["d"].get("meteo")
    jm = _meteo_du(c, c["jour"])
    if not w or not jm:
        e.texte(m, 320, "météo indisponible", "ital", B, aligne="c")
        return
    y = 280 if c["r"]["HORLOGE"] else 244
    ico, nom = donnees.temps(w["code"])
    e.texte(30, y, ico, "ico_g", B)
    e.texte(130, y + 18, "%d°" % w["temp"], "grand", B)
    y += 90
    e.texte(m, y, nom, "ital", B, aligne="c")
    e.texte(m, y + 38, "%d° / %d°" % (jm[2], jm[3]), "mono", B, aligne="c")
    if y + 84 < PIED:
        e.texte(m, y + 64, _pluie(w, jm, c["mn"]), "mono", B, aligne="c")


def _pluie(w, jm, mn):
    h = mn // 60
    for i in range(h, len(w["pluie"])):
        if w["pluie"][i] >= donnees.SEUIL_PLUIE:
            return "PLUIE PROBABLE" if i == h else "PLUIE VERS %d H" % i
    return "SOLEIL " + heure.hhmm(jm[5]) + "-" + heure.hhmm(jm[6])


def _meteo_du(c, jour):
    for j in (c["d"].get("meteo") or {}).get("jours", ()):
        if j[0] == jour:
            return j
    return None


# ---------------- Semaine ----------------
def semaine(c):
    ev = c["d"].get("ev") or []
    pas = PIED // 7
    for i in range(7):
        n, y = c["jour"] + i, i * pas
        if i == 0:
            e.fb.fill_rect(0, 0, PANNEAU, pas, e.NOIR)
        elif i:
            e.pointille(14 if i > 1 else PANNEAU, 786, y)
        B = e.BLANC if i == 0 else e.NOIR
        _, m, j = heure.date(n)
        e.texte(52, y + 11, str(j), "titre", B, aligne="d")
        e.texte(62, y + 8, heure.JOURS[heure.jds(n)][:3].upper(), "mono", B)
        e.texte(62, y + 31, heure.MOIS_C[m - 1], "mono", B)
        w = _meteo_du(c, n)
        if w:
            e.texte(114, y + 8, donnees.temps(w[1])[0], "ico_p", B)
            e.texte(172, y + 8, "%d°/%d°" % (w[2], w[3]), "mono", B)
            e.texte(172, y + 31, "%d %%" % w[4], "mono", B)
        jour = [v for v in ev if v[0] == n]
        x0 = PANNEAU + 26
        if not jour:
            e.texte(x0, y + 17, "—", "ital")
        col = 247 if len(jour) > 2 else 494      # 1 ou 2 colonnes selon le nombre
        for k, v in enumerate(jour[:4]):
            x, yy = x0 + (k // 2) * 252, y + 4 + (k % 2) * 28
            if k == 3 and len(jour) > 4:
                e.texte(x, yy + 4, "+ %d autres" % (len(jour) - 3), "mono")
                break
            e.texte(x, yy + 4, "JOUR" if v[1] < 0 else heure.hhmm(v[1]), "mono")
            e.texte(x + 56, yy, v[3], "corps", maxi=col - 60)


# ---------------- Listes ----------------
def listes(c):
    k = [x for x in ("todo", "gm") if x in c["d"]]
    l = 760 if len(k) == 1 else 366
    for i, cle in enumerate(k):
        x = 20 + i * 394
        e.texte(x, 12, "Tâches" if cle == "todo" else "Garde-manger", "titre")
        _colonne(c, cle, x, x + l, 60, PIED - 6)


# ---------------- Appareil ----------------
def appareil(c):
    from . import VERSION, reseau
    e.texte(20, 12, "Appareil", "titre")
    y = _rubrique(20, 386, 62, "ÉTAT")
    v, pct = c["bat"]
    lignes = [("Batterie", "%.2f V" % v if pct is not None else "non mesurée"),
              ("Mise à jour", "toutes les %d min" % c["r"]["REFRESH_MINUTES"]),
              ("Wi-Fi", c["r"]["WIFI_SSID"] or "non réglé"),
              ("Ville", c["r"]["WEATHER_CITY"]),
              ("Version", VERSION)]
    for a, b in lignes:
        e.texte(20, y, a, "corps")
        e.texte(386, y, b, "corps", aligne="d", maxi=230)
        y += 32
    y = _rubrique(20, 780, 276, "SOURCES")
    err = c["d"].get("err", {})
    if not err:
        e.texte(20, y, "Tout fonctionne.", "ital")
    for nom, s in list(err.items())[:4]:
        e.texte(20, y, nom + " : " + s, "corps", maxi=760)
        y += 29
    y = _rubrique(414, 780, 62, "BOUTONS")
    for a, b in (("1er", "page précédente"), ("2e", "page suivante"), ("3e", "actualiser maintenant"),
                 ("3e, long", "réglages au téléphone")):
        e.texte(414, y, a, "corps")
        e.texte(780, y, b, "corps", aligne="d")
        y += 32


# ---------------- Écrans particuliers ----------------
def message(titre, lignes):
    e.fb.fill(e.BLANC)
    e.fb.fill_rect(0, 0, 24, e.H, e.NOIR)
    e.texte(64, 120, titre, "titre")
    for i, l in enumerate(lignes):
        e.texte(64, 184 + 34 * i, l, "corps", maxi=710)


def _qr(x, y, texte, taille=7):
    from . import qr
    for j, l in enumerate(qr.matrice(texte)):
        for i, v in enumerate(l):
            if v:
                e.fb.fill_rect(x + i * taille, y + j * taille, taille, taille, e.NOIR)


def reglages(url, code, point_acces=None, raison=""):
    e.fb.fill(e.BLANC)
    e.fb.fill_rect(0, 0, e.W, 70, e.NOIR)
    e.texte(30, 14, "Réglages", "titre", e.BLANC)
    e.texte(770, 26, "CODE " + code, "mono", e.BLANC, aligne="d")
    if point_acces:
        nom, mdp = point_acces
        if raison:
            e.texte(30, 84, raison, "ital", maxi=740)
        for x, t, q in ((90, "1. Rejoins mon Wi-Fi", "WIFI:T:WPA;S:%s;P:%s;;" % (nom, mdp)),
                        (490, "2. Ouvre la page", url + "?c=" + code)):
            e.texte(x, 122, t, "corps")
            _qr(x, 160, q)
        e.texte(90, 376, nom + " / " + mdp, "mono")
        e.texte(490, 376, url, "mono")
    else:
        _qr(60, 110, url + "?c=" + code, 9)
        e.texte(370, 130, "Scanne avec ton téléphone", "titre", maxi=410)
        e.texte(370, 186, "Il doit être sur le même Wi-Fi.", "corps")
        e.texte(370, 236, "Ou tape cette adresse :", "corps")
        e.texte(370, 270, url, "mono")
    e.texte(30, 430, "Appui long sur le 3e bouton pour quitter (sinon, arrêt après 10 min).", "ital")
