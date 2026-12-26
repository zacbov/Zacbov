# principal.py : le cycle de vie de l'assistant.
#   réveil (minuterie ou bouton) -> données si nécessaire -> dessin -> sommeil profond
import gc
import json
import time
import machine
from . import batterie, boutons, carte, donnees, ecran, heure, pages, reglages, reseau

EVEIL_DEMARRAGE_S = 30   # après un RESET : temps laissé pour appuyer ou brancher le PC
EVEIL_BOUTON_S = 12      # après un appui : temps d'attente d'un autre appui
RAPIDES_MAX = 8          # après tant d'affichages rapides, un complet efface les traces
BATTERIE_VIDE_V = 3.35

etat = {"p": 0, "n": 0, "s": 0}     # page, affichages rapides, dernière synchro (gardés en sommeil)


def _lire_etat():
    try:
        etat.update(json.loads(machine.RTC().memory()))
        return True
    except (ValueError, TypeError):
        return False


def est_nuit(r, mn):
    a, b, h = r["NUIT_DEBUT"], r["NUIT_FIN"], mn // 60
    return a <= h < b if a <= b else h >= a or h < b


def synchro_due(r, utc, mn):
    return not est_nuit(r, mn) and not 0 <= utc - etat["s"] < r["REFRESH_MINUTES"] * 60 - 30


def sommeil_s(r, d, utc, local):
    """Secondes avant le prochain réveil utile."""
    jour, s = local // 86400, local % 86400
    mn = s // 60
    choix = [86400 - s + 5]                                   # minuit : la date change
    if est_nuit(r, mn):
        choix.append((r["NUIT_FIN"] * 3600 - s) % 86400 or 86400)
    else:
        choix.append(max(5, etat["s"] + r["REFRESH_MINUTES"] * 60 - utc))
        for v in d.get("ev") or ():                           # début ou fin d'un événement
            if v[0] == jour and v[1] >= 0:
                choix += [t * 60 - s + 3 for t in (v[1], v[2]) if t > mn]
        if r["HORLOGE"]:
            choix.append(60 - s % 60)
    return max(1, min(choix))


def contexte(r, d, bat):
    l = heure.local()
    return {"r": r, "d": d, "bat": bat, "jour": l // 86400, "mn": l % 86400 // 60, "ok": heure.valide()}


def afficher(r, d, bat, mode):
    c = contexte(r, d, bat)
    if mode == "rapide" and etat["n"] >= RAPIDES_MAX:
        mode = "complet"
    pages.dessiner(c, etat["p"])
    fait = ecran.afficher(mode, garder=r["HORLOGE"])
    etat["n"] = 0 if fait == "complet" else etat["n"] + (fait == "rapide")
    print("[ecran]", fait, "page", etat["p"])


def mettre_a_jour(r, bat):
    d, ok = donnees.synchroniser(r)
    reseau.eteindre()
    etat["s"] = heure.utc()
    gc.collect()
    return d


def ouvrir_reglages(r, bat):
    from . import serveur
    serveur.lancer(r, bat)
    etat["s"] = 0
    machine.RTC().memory(b"")
    machine.reset()


def traiter(appui, r, d, bat):
    """Exécute l'action d'un bouton et retourne les données à jour."""
    b, long = appui
    print("[bouton]", b + 1, "long" if long else "court")
    if b == carte.ACTION and long:
        ouvrir_reglages(r, bat)
    elif b == carte.ACTION:
        d = mettre_a_jour(r, bat)
        afficher(r, d, bat, "complet")
    else:
        n = len(pages.liste(contexte(r, d, bat)))
        etat["p"] = (etat["p"] + (1 if b == carte.SUIV else -1)) % n
        afficher(r, d, bat, "rapide")
    return d


def rester_eveille(duree_s, r, d, bat):
    t = time.ticks_ms()
    while time.ticks_diff(time.ticks_ms(), t) < duree_s * 1000:
        a = boutons.lire()
        if a:
            d = traiter(a, r, d, bat)
            t = time.ticks_ms()
            duree_s = EVEIL_BOUTON_S
        time.sleep_ms(30)
    return d


def dormir(secondes):
    machine.RTC().memory(json.dumps(etat).encode())
    boutons.armer_reveil()
    print("[sommeil]", secondes, "s")
    machine.deepsleep(int(secondes * 1000))


def demarrer():
    r = reglages.charger()
    ecran.retourner, ecran.inverser = r["RETOURNER"], r["INVERSER"]
    reveil = machine.reset_cause() == machine.DEEPSLEEP_RESET and _lire_etat()
    boutons.demarrer()
    appui = boutons.au_reveil() if reveil else None
    bat = batterie.lire()
    if bat[1] is not None and bat[0] < BATTERIE_VIDE_V:
        pages.message("Batterie vide", ("Branche le câble USB-C pour me recharger,", "puis appuie sur RESET."))
        ecran.afficher("complet")
        dormir(6 * 3600)
        return
    d = donnees.charger()
    if appui:
        d = traiter(appui, r, d, bat)
        d = rester_eveille(EVEIL_BOUTON_S, r, d, bat)
    elif not reveil:
        if boutons.enfonce(carte.ACTION) or not r["WIFI_SSID"]:
            ouvrir_reglages(r, bat)
            return
        d = mettre_a_jour(r, bat)
        if not d["t"] and "Wi-Fi" in d["err"]:      # jamais réussi à se connecter
            ouvrir_reglages(r, bat)
            return
        afficher(r, d, bat, "complet")
        print("[assistant] éveillé %d s : appuie sur un bouton, ou Ctrl-C pour le PC" % EVEIL_DEMARRAGE_S)
        d = rester_eveille(EVEIL_DEMARRAGE_S, r, d, bat)
    else:
        l = heure.local()
        if synchro_due(r, heure.utc(), l % 86400 // 60):
            d = mettre_a_jour(r, bat)
            afficher(r, d, bat, "rapide")
        else:
            afficher(r, d, bat, "partiel" if r["HORLOGE"] else "rapide")
    dormir(sommeil_s(r, d, heure.utc(), heure.local()))
