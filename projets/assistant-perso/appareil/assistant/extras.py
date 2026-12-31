# extras.py : plante du jour, affiche du jour et ateliers GitHub.
import json
import os
from . import heure, reseau

PLANCHE = "planche.bin"
RYTHME_ATELIERS_S = 3 * 3600     # les ateliers sont relus toutes les 3 h au plus


def plante(r, jour):
    """Une fiche par jour, lue seule au milieu du fichier (enregistrements de taille fixe)."""
    base = r["SITE"] + "contenu/plantes.bin"
    f = reseau.ouvrir(base, (0, 31))
    try:
        nb, taille = [int(x) for x in f.tout().split()]
    finally:
        f.fermer()
    i = 32 + jour % nb * taille
    f = reseau.ouvrir(base, (i, i + taille - 1))
    try:
        p = json.loads(f.tout())
    finally:
        f.fermer()
    p["jour"] = jour
    from . import pages_plus
    p["s"] = pages_plus.a_une_suite(p)      # calculé une fois : c'est long
    return p


def affiche(r, jour):
    base = r["SITE"] + "contenu/planches/"
    noms = reseau.lire_json(base + "index.json")
    n = noms[jour % len(noms)]
    if reseau.telecharger(base + n + ".bin", "planche.tmp")[0] != 48000:
        raise ValueError("affiche incomplète")
    try:
        os.remove(PLANCHE)
    except OSError:
        pass
    os.rename("planche.tmp", PLANCHE)
    return {"jour": jour, "nom": n}


def _valeurs(f, cles, nb):
    """Cherche « cles » dans l'ordre, nb fois de suite, dans un JSON trop gros pour la mémoire."""
    out, un, buf = [], [], b""
    while len(out) < nb:
        k = cles[len(un)]
        i = buf.find(k)
        j = buf.find(b",", i + len(k)) if i >= 0 else -1
        if j >= 0 and buf[i + len(k):i + len(k) + 1] == b'"':
            j = i + len(k) + 1
            while True:                       # fin de la chaîne, en sautant les \\" internes
                j = buf.find(b'"', j)
                if j < 0 or buf[j - 1:j] != b"\\":
                    break
                j += 1
            j = j + 1 if j >= 0 else -1
        if j >= 0:
            un.append(json.loads(buf[i + len(k):j]))
            buf = buf[j:]
            if len(un) == len(cles):
                out.append(un)
                un = []
            continue
        d = f._bloc()
        if not d:
            break
        buf = (buf if i >= 0 else buf[-40:]) + d
    return out


def _executions(depot):
    f = reseau.ouvrir("https://api.github.com/repos/" + depot + "/actions/runs?per_page=5&exclude_pull_requests=true")
    try:
        l = _valeurs(f, (b'"display_title":', b'"status":', b'"conclusion":', b'"created_at":'), 5)
    finally:
        f.fermer()
    out = []
    for titre, statut, fin, quand in l:
        j, m = heure.lire_iso(quand)
        out.append([titre[:60], "ok" if fin == "success" else "?" if fin is None else "non" if fin in
                    ("failure", "timed_out", "startup_failure") else "-", j, m])
    return out


def ateliers(r):
    out = {"t": heure.utc(), "dep": r["ATELIERS"], "d": []}
    for depot in r["ATELIERS"].split(","):
        depot = depot.strip().split("github.com/")[-1].strip("/")
        if depot.endswith(".git"):
            depot = depot[:-4]
        if "/" not in depot:
            depot = "zacbov/" + depot
        if depot.endswith("/") or len(out["d"]) == 4:
            continue
        d = {"nom": depot.split("/")[1], "ex": []}
        try:
            d["ex"] = _executions(depot)
            if d["nom"] == "Anecdotes":          # avancement des storyboards : tout début du fichier
                f = reseau.ouvrir("https://raw.githubusercontent.com/" + depot + "/main/progress.json", (0, 159))
                try:
                    v = _entiers(f, (b'"total":', b'"fait":'))
                finally:
                    f.fermer()
                if v:
                    d["total"], d["fait"] = v
        except Exception as ex:
            d["err"] = "Introuvable ou privé" if "404" in str(ex) else str(ex)[:40]
        out["d"].append(d)
    return out


def _entiers(f, cles):
    b, out = f.tout(), []
    for k in cles:
        i = b.find(k)
        if i < 0:
            return None
        out.append(int(b[i + len(k):].split(b",")[0].strip(b" }\n")))
    return out


def citation(r, jour):
    l = reseau.lire_json(r["SITE"] + "contenu/citations.json")
    q = l[jour % len(l)]
    return {"jour": jour, "t": q[0], "a": q[1]}


def photo(r, jour):
    if reseau.telecharger(r["SITE"] + "contenu/photo.bin", "photo.tmp")[0] != 48000:
        raise ValueError("photo incomplète")
    try:
        os.remove("photo.bin")
    except OSError:
        pass
    os.rename("photo.tmp", "photo.bin")
    return {"jour": jour}
