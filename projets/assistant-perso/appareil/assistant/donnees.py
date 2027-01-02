# donnees.py : va chercher météo, agenda, tâches et garde-manger.
# Chaque source est indépendante : si l'une échoue, ses dernières valeurs connues restent affichées.
import gc
import json
from . import heure, reseau

CACHE = "donnees.json"
JOURS = 7                # jours d'agenda et de météo gardés


def charger():
    try:
        with open(CACHE) as f:
            return json.load(f)
    except (OSError, ValueError):
        return {"t": 0, "err": {}}


def meteo(r):
    d = reseau.lire_json(
        "https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s&timezone=auto&forecast_days=%d"
        "&current=temperature_2m,weather_code"
        "&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,sunrise,sunset"
        "&hourly=precipitation_probability" % (r["WEATHER_LAT"], r["WEATHER_LON"], JOURS))
    q = d["daily"]
    jours = []
    for i in range(len(q["time"])):
        jours.append([heure.lire_iso(q["time"][i])[0], q["weather_code"][i] or 0,
                      _arrondi(q["temperature_2m_min"][i]), _arrondi(q["temperature_2m_max"][i]),
                      q["precipitation_probability_max"][i] or 0,
                      heure.lire_iso(q["sunrise"][i])[1], heure.lire_iso(q["sunset"][i])[1]])
    return {"temp": _arrondi(d["current"]["temperature_2m"]), "code": d["current"]["weather_code"] or 0,
            "jours": jours, "pluie": [p or 0 for p in d["hourly"]["precipitation_probability"][:24]]}


def _arrondi(v):
    return int(v + (0.5 if v >= 0 else -0.5)) if v is not None else 0


def _cerveau(r, action):
    """Rend un par un les objets de la liste renvoyée, sans charger toute la réponse."""
    f = reseau.ouvrir(r["CERVEAU_URL"] + "?action=" + action + "&token=" + reseau.url_enc(r["CERVEAU_JETON"]))
    try:
        prof, chaine, echap, vus = 0, False, False, 0
        obj, tete = None, bytearray()
        while True:
            bloc = f._bloc()
            if not bloc:
                break
            for c in bloc:
                if obj is not None:
                    obj.append(c)
                elif len(tete) < 300:
                    tete.append(c)
                if chaine:
                    if echap:
                        echap = False
                    elif c == 92:            # \\
                        echap = True
                    elif c == 34:            # "
                        chaine = False
                elif c == 34:
                    chaine = True
                elif c == 123:               # {
                    prof += 1
                    if prof == 2:
                        obj = bytearray(b"{")
                elif c == 125:               # }
                    prof -= 1
                    if prof == 1 and obj is not None:
                        vus += 1
                        yield json.loads(bytes(obj))
                        obj = None
        if not vus and b'"ok":true' not in bytes(tete).replace(b" ", b""):
            try:
                m = json.loads(bytes(tete)).get("error")
            except (ValueError, AttributeError):
                m = None
            raise ValueError(m or "réponse inattendue du Cerveau (adresse ou accès du script)")
    finally:
        f.fermer()


def agenda(r, premier):
    if not r["CERVEAU_URL"]:
        from . import ics
        try:
            f = reseau.ouvrir(r["GCAL_ICS_URL"])
        except OSError as e:
            if "404" in str(e):
                raise ValueError("lien iCal refusé : il faut l'adresse SECRÈTE de Google Agenda")
            raise
        try:
            l = f.ligne()
            if l is None or not l.startswith(b"BEGIN:VCALENDAR"):
                raise ValueError("ce lien n'est pas un agenda iCal")
            return ics.lire(f.ligne, premier, JOURS)
        finally:
            f.fermer()
    out = []
    for e in _cerveau(r, "cal_list&days=%d" % JOURS):
        j1, m1 = heure.lire_iso(e["start"])
        j2, m2 = heure.lire_iso(e["end"])
        fin = j2 * 1440 + m2
        for j in range(max(j1, premier), min(j2, premier + JOURS - 1) + 1):
            if j > j1 and fin <= j * 1440:
                break
            tout = e.get("allDay") or (j > j1 and fin >= (j + 1) * 1440)
            out.append([j, -1 if tout else (m1 if j == j1 else 0), min(1440, fin - j * 1440),
                        (e.get("title") or "(sans titre)")[:80], (e.get("location") or "")[:60]])
    out.sort()
    return out


def _jour_echeance(v):
    """Accepte 2026-12-31, 31/12/2026 ou une date ISO ; None sinon."""
    v = str(v or "").strip()
    try:
        if len(v) >= 10 and v[2] == "/" and v[5] == "/":
            return heure.jour(int(v[6:10]), int(v[3:5]), int(v[0:2]))
        return heure.lire_iso(v)[0] if len(v) >= 10 else None
    except ValueError:
        return None


def taches(r):
    out = []
    for t in _cerveau(r, "todo_list"):
        if t.get("Statut") != "Fait" and t.get("Tâche"):
            e = _jour_echeance(t.get("Échéance"))
            p = {"Haute": 0, "Basse": 2}.get(t.get("Priorité"), 1)
            out.append([p, 99999 if e is None else e, str(t["Tâche"])[:80]])
    out.sort()
    return out[:20]


def garde_manger(r):
    d = reseau.lire_json(r["GARDE_MANGER_URL"] + "?periode=semaine")
    return [str(x)[:80] for x in d["items"]][:20]


def synchroniser(r, forcer=False):
    """Met tout à jour. Retourne (données, succès)."""
    d = charger()
    err = reseau.wifi(r["WIFI_SSID"], r["WIFI_PASSWORD"])
    if err:
        d["err"] = {"Wi-Fi": err}
        _garder(d)
        return d, False
    if forcer:
        d.pop("at", None)
    a_l_heure = heure.synchroniser() or heure.valide()
    if not a_l_heure:
        d["err"] = {"Heure": "serveur de temps injoignable"}
        _garder(d)
        return d, False
    premier = heure.local() // 86400
    erreurs = {}
    sources = [("Météo", "meteo", lambda: meteo(r))]
    if r["CERVEAU_URL"] or r["GCAL_ICS_URL"]:
        sources.append(("Agenda", "ev", lambda: agenda(r, premier)))
    else:
        d.pop("ev", None)
    if r["CERVEAU_URL"]:
        sources.append(("Tâches", "todo", lambda: taches(r)))
    else:
        d.pop("todo", None)
    if r["GARDE_MANGER_URL"]:
        sources.append(("Garde-manger", "gm", lambda: garde_manger(r)))
    else:
        d.pop("gm", None)
    if r["TRAFIC_URL"]:
        sources.append(("Trafic", "tr", lambda: reseau.lire_json(r["TRAFIC_URL"])["l"]))
    else:
        d.pop("tr", None)
    for nom, cle, f in sources:
        _essayer(d, erreurs, nom, cle, f)
    if "tr" in d and "Trafic" not in erreurs:
        d["tr_t"] = heure.hhmm(heure.local() % 86400 // 60)
    from . import extras
    for cle, nom, f in (("pl", "Plante", lambda: extras.plante(r, premier)), ("af", "Affiche", lambda: extras.affiche(r, premier))):
        if not r["PLANTES"]:
            d.pop(cle, None)
        elif d.get(cle, {}).get("jour") != premier or (forcer and cle == "af"):   # une fois par jour, ou avec KEY1
            _essayer(d, erreurs, nom, cle, f)
    # citation et photo : une fois par jour (la photo aussi sur appui KEY1) ; facultatives, sans erreur affichée
    for cle, f in (("ci", extras.citation), ("ph", extras.photo)):
        if cle == "ph" and r["PHOTO_SOURCE"] == "tel":     # photo envoyée par le téléphone
            d["ph"] = {"jour": premier}
            continue
        if d.get(cle, {}).get("jour") != premier or (forcer and cle == "ph"):
            _essayer(d, {}, cle, cle, lambda: f(r, premier))
    if not r["ATELIERS"]:
        d.pop("at", None)
    elif d.get("at", {}).get("dep") != r["ATELIERS"] or not 0 <= heure.utc() - d.get("at", {}).get("t", 0) < extras.RYTHME_ATELIERS_S:
        _essayer(d, erreurs, "Ateliers", "at", lambda: extras.ateliers(r))
    d["err"] = erreurs
    if not all(n in erreurs for n, _, _ in sources):
        d["t"] = heure.utc()
    _garder(d)
    return d, not erreurs


def _essayer(d, erreurs, nom, cle, f):
    gc.collect()
    try:
        d[cle] = f()
    except Exception as e:
        erreurs[nom] = (str(e) or type(e).__name__)[:90]
        print("[donnees]", nom, repr(e))


def _garder(d):
    with open(CACHE, "w") as f:
        json.dump(d, f)
