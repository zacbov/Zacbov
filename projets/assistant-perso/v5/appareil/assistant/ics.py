# ics.py : lit un agenda iCal ligne par ligne (peu de mémoire), avec les événements récurrents.
# Les heures sans « Z » sont considérées comme locales.
from . import heure

_J = {"MO": 0, "TU": 1, "WE": 2, "TH": 3, "FR": 4, "SA": 5, "SU": 6}


def _regle(txt):
    r = {}
    for p in txt.split(";"):
        k, _, v = p.partition("=")
        r[k] = v
    r["INTERVAL"] = max(1, int(r.get("INTERVAL", "1")))
    r["COUNT"] = int(r.get("COUNT", "0"))
    return r


def _byday(r):
    out = []
    for x in r.get("BYDAY", "").split(","):
        if x[-2:] in _J:
            out.append((int(x[:-2]) if x[:-2] else 0, _J[x[-2:]]))
    return out


def _jours_du_mois(a, m):
    return (heure.jour(a + m // 12, m % 12 + 1, 1)) - heure.jour(a, m, 1)


def _candidats_mois(a, m, r, j0):
    """Jours du mois retenus par une règle mensuelle ou annuelle."""
    prem, nb = heure.jour(a, m, 1), _jours_du_mois(a, m)
    bd = _byday(r)
    out = []
    if r.get("BYMONTHDAY"):
        for x in r["BYMONTHDAY"].split(","):
            x = int(x)
            x = x if x > 0 else nb + 1 + x
            if 1 <= x <= nb:
                out.append(prem + x - 1)
        if bd:
            out = [n for n in out if any(heure.jds(n) == j for _, j in bd)]
    elif bd:
        for k, j in bd:
            tous = [n for n in range(prem, prem + nb) if heure.jds(n) == j]
            if k == 0:
                out += tous
            elif abs(k) <= len(tous):
                out.append(tous[k - 1 if k > 0 else k])
        pos = r.get("BYSETPOS")
        if pos:
            out = sorted(set(out))
            pos = int(pos.split(",")[0])
            out = [out[pos - 1 if pos > 0 else pos]] if abs(pos) <= len(out) else []
    elif j0 <= nb:
        out.append(prem + j0 - 1)
    return sorted(set(out))


def tombe(debut, r, n):
    """L'événement commencé au jour « debut » avec la règle r a-t-il lieu le jour n ?"""
    if n < debut:
        return False
    if r.get("UNTIL") and n > heure.lire_iso(r["UNTIL"])[0]:
        return False
    if n == debut:
        return True
    f, k, nb = r.get("FREQ"), r["INTERVAL"], r["COUNT"]
    if f == "DAILY":
        d = n - debut
        bd = _byday(r)
        if d % k or (bd and not any(heure.jds(n) == j for _, j in bd)):
            return False
        return not nb or d // k < nb
    if f == "WEEKLY":
        js = sorted(set(j for _, j in _byday(r))) or [heure.jds(debut)]
        l0, l = debut - heure.jds(debut), n - heure.jds(n)
        s = (l - l0) // 7
        if s % k or heure.jds(n) not in js:
            return False
        if nb:
            rang = s // k * len(js) + js.index(heure.jds(n)) - len([j for j in js if j < heure.jds(debut)])
            return rang < nb
        return True
    if f in ("MONTHLY", "YEARLY"):
        a0, m0, j0 = heure.date(debut)
        a, m, _ = heure.date(n)
        if f == "MONTHLY":
            pas = [(a - a0) * 12 + m - m0]
            ok = pas[0] % k == 0
            suivant = lambda i: ((a0 * 12 + m0 - 1 + i) // 12, (a0 * 12 + m0 - 1 + i) % 12 + 1)
        else:
            mois = int(r.get("BYMONTH", str(m0)).split(",")[0])
            pas = [a - a0]
            ok = pas[0] % k == 0 and m == mois
            suivant = lambda i: (a0 + i, mois)
        if not ok or n not in _candidats_mois(a, m, r, j0):
            return False
        if nb:
            vus = 0
            for i in range(0, pas[0] + 1, k):
                aa, mm = suivant(i)
                vus += len([x for x in _candidats_mois(aa, mm, r, j0) if debut <= x < n])
            return vus < nb
        return True
    return False


def _texte(v):
    return v.replace("\\n", " ").replace("\\N", " ").replace("\\,", ",").replace("\\;", ";").replace("\\\\", "\\")


def _duree(v):
    """'PT1H30M' ou 'P2D' -> minutes."""
    n, tot = "", 0
    for c in v:
        if "0" <= c <= "9":
            n += c
        elif n:
            tot += int(n) * {"W": 10080, "D": 1440, "H": 60, "M": 1}.get(c, 0)
            n = ""
    return tot


def lire(ligne, premier, nb_jours):
    """ligne() donne la ligne suivante (bytes) ou None. Retourne [jour, début, fin, titre, lieu]
    pour chaque jour affiché ; début = -1 pour une journée entière."""
    out, deplaces = [], set()
    ev, prof = None, 0
    suite = ligne()
    while suite is not None:
        l = suite
        suite = ligne()
        while suite is not None and suite[:1] in (b" ", b"\t"):   # ligne coupée en deux
            if len(l) < 600:
                l += suite[1:]
            suite = ligne()
        if l == b"BEGIN:VEVENT":
            ev, prof = {"EX": []}, 0
        elif ev is None:
            continue
        elif l == b"END:VEVENT":
            try:
                _ajouter(ev, premier, nb_jours, out, deplaces)
            except (ValueError, KeyError, IndexError) as e:
                print("[ics] événement ignoré :", e)
            ev = None
        elif l.startswith(b"BEGIN:"):
            prof += 1                    # rappels (VALARM) : ignorés
        elif l.startswith(b"END:"):
            prof -= 1
        elif prof == 0:
            i = l.find(b":")
            nom = l[:i].split(b";")[0]
            if nom in (b"DTSTART", b"DTEND", b"DURATION", b"RRULE", b"SUMMARY", b"LOCATION", b"UID",
                       b"RECURRENCE-ID", b"STATUS"):
                try:
                    ev[nom.decode()] = l[i + 1:].decode()
                except UnicodeError:
                    pass
            elif nom == b"EXDATE":
                ev["EX"] += l[i + 1:].decode().split(",")
    vus = [e[:5] for e in out if (e[5], e[6]) not in deplaces or e[7]]
    vus.sort()
    return vus


def _ajouter(ev, premier, nb_jours, out, deplaces):
    uid = ev.get("UID", "")
    rid = ev.get("RECURRENCE-ID")
    if rid:
        n = heure.lire_iso(rid)[0]
        if premier - 31 <= n < premier + nb_jours:
            deplaces.add((uid, n))
    if ev.get("STATUS") == "CANCELLED":
        return
    s = ev["DTSTART"]
    d, mn = heure.lire_iso(s)
    entier = "T" not in s
    if "DTEND" in ev:
        d2, m2 = heure.lire_iso(ev["DTEND"])
        duree = (d2 - d) * 1440 + m2 - mn
    else:
        duree = _duree(ev.get("DURATION", "P1D" if entier else ""))
    duree = max(0, duree)
    etale = max(0, (mn + duree - 1) // 1440) if duree else 0     # jours supplémentaires couverts
    if d >= premier + nb_jours or ("RRULE" not in ev and d + etale < premier):
        return
    regle = _regle(ev["RRULE"]) if "RRULE" in ev else None
    exclus = set(heure.lire_iso(x)[0] for x in ev["EX"]) if regle else ()
    titre = _texte(ev.get("SUMMARY", "")) or "(sans titre)"
    lieu = _texte(ev.get("LOCATION", ""))
    for n in range(premier - min(etale, 31), premier + nb_jours):
        if n in exclus or not (tombe(d, regle, n) if regle else n == d):
            continue
        for k in range(etale + 1):
            j = n + k
            if premier <= j < premier + nb_jours:
                deb = -1 if entier or (0 < k < etale) else (mn if k == 0 else 0)
                fin = 1440 if k < etale else (mn + duree) - etale * 1440
                out.append([j, deb, fin, titre[:80], lieu[:60], uid, n, bool(rid)])
