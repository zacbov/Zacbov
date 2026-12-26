# maj.py : mises à jour sans câble. Compare la version publiée sur SITE à celle de la carte.
import json
import os
from . import VERSION, reseau

CHEMIN = "installation/"


def _nombres(v):
    return [int(x) for x in v.split(".")]


def verifier(r, forcer=False):
    """Télécharge la nouvelle version si elle existe. True : main.py est prêt, il faut redémarrer.
    forcer : accepte aussi une version plus ancienne (dépannage)."""
    base = r["SITE"] + CHEMIN
    v = reseau.lire_json(base + "version.json")
    a, b = _nombres(v["version"]), _nombres(VERSION)
    if a == b or (a < b and not forcer):
        return False
    s = os.statvfs("/")
    if s[0] * s[3] < v["taille"] * 2:
        print("[maj] pas assez de place")
        return False
    print("[maj]", VERSION, "->", v["version"])
    if reseau.telecharger(base + "main.py", "envoi.tmp") != (v["taille"], v["crc"]):
        os.remove("envoi.tmp")
        raise ValueError("mise à jour incomplète, nouvel essai plus tard")
    try:
        os.remove("main.py")
    except OSError:
        pass
    os.rename("envoi.tmp", "main.py")
    return True


def secours():
    """Appelé après un plantage : une version corrigée est peut-être déjà publiée."""
    from . import reglages
    r = reglages.charger()
    if r["MAJ_AUTO"] and reseau.wifi(r["WIFI_SSID"], r["WIFI_PASSWORD"]) is None and verifier(r, True):
        import machine
        machine.reset()
