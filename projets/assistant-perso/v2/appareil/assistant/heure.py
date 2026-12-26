# heure.py : dates et heures, avec passage été/hiver automatique (règle européenne).
# Un "instant" = secondes depuis le 1/1/2000 ; un "jour" = jours depuis le 1/1/2000.
import time

JOURS = ("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche")
MOIS = ("janvier", "février", "mars", "avril", "mai", "juin", "juillet",
        "août", "septembre", "octobre", "novembre", "décembre")
MOIS_C = ("JANV", "FÉVR", "MARS", "AVR", "MAI", "JUIN", "JUIL", "AOÛT", "SEPT", "OCT", "NOV", "DÉC")

# L'ESP32 compte depuis 2000, un PC depuis 1970
_BASE = 0 if time.gmtime(0)[0] == 2000 else 946684800
DECALAGE_HIVER = 1       # heures en plus de l'UTC en hiver (France = 1)


def jour(a, m, j):
    """Date -> numéro de jour."""
    if m <= 2:
        a -= 1
        m += 12
    return 365 * a + a // 4 - a // 100 + a // 400 + (153 * (m - 3) + 2) // 5 + j - 1 - 730425


def date(n):
    """Numéro de jour -> (année, mois, jour)."""
    z = n + 730425
    e = z // 146097
    d = z - e * 146097
    y = (d - d // 1460 + d // 36524 - d // 146096) // 365
    r = d - (365 * y + y // 4 - y // 100)
    p = (5 * r + 2) // 153
    m = p + 3 if p < 10 else p - 9
    return (y + e * 400 + (1 if m <= 2 else 0), m, r - (153 * p + 2) // 5 + 1)


def jds(n):
    """Jour de la semaine : 0 = lundi."""
    return (n + 5) % 7


def _dernier_dimanche(a, m):
    n = jour(a, m, 31)
    return n - (jds(n) + 1) % 7


def decalage(utc):
    """Secondes à ajouter à l'UTC à cet instant."""
    a = date(utc // 86400)[0]
    ete = _dernier_dimanche(a, 3) * 86400 + 3600 <= utc < _dernier_dimanche(a, 10) * 86400 + 3600
    return (DECALAGE_HIVER + (1 if ete else 0)) * 3600


def utc():
    return int(time.time()) - _BASE


def local(u=None):
    """Instant local (sert à l'affichage et aux comparaisons)."""
    if u is None:
        u = utc()
    return u + decalage(u)


def valide():
    return utc() > 24 * 365 * 86400      # horloge réglée au moins en 2024


def hhmm(minutes):
    return "%02d:%02d" % (minutes // 60, minutes % 60)


def lire_iso(s):
    """'2026-12-26T13:30:00.000Z', '20261226T133000Z', '20261226'... -> (jour, minute) local."""
    s = s.replace("-", "").replace(":", "")
    n = jour(int(s[0:4]), int(s[4:6]), int(s[6:8]))
    if len(s) < 13 or s[8] != "T":
        return n, 0
    mn = int(s[9:11]) * 60 + int(s[11:13])
    if s.endswith("Z"):
        t = local(n * 86400 + mn * 60)
        n, mn = t // 86400, t % 86400 // 60
    return n, mn


def synchroniser():
    try:
        import ntptime
    except ImportError:
        return False
    for hote in ("pool.ntp.org", "time.google.com"):
        try:
            ntptime.host = hote
            ntptime.settime()
            return True
        except Exception as e:
            print("[heure]", hote, e)
    return False
