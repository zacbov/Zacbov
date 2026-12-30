# principal.py : le cycle de vie de l'assistant.
#   réveil (minuterie ou bouton) -> données si nécessaire -> dessin -> sommeil profond
import gc
import json
import sys
import time
import machine
from . import ecran              # en premier : il réserve 48 Ko d'un seul tenant
from . import batterie, boutons, carte, heure, reglages

EVEIL_DEMARRAGE_S = 30   # après un RESET : temps laissé pour appuyer ou brancher le PC
EVEIL_BOUTON_S = 12      # après un appui : temps d'attente d'un autre appui
RAPIDES_MAX = 8          # après tant d'affichages rapides, un complet efface les traces
BATTERIE_VIDE_V = 3.35

# page, affichages rapides, dernière synchro, jour de la dernière recherche de version ; m et g : reprises après manque de mémoire
etat = {"p": 0, "n": 0, "s": 0, "m": 0, "g": 0, "v": -1, "h": 0}
TOUR_PAUSE_S = 10       # durée de chaque écran pendant le tour
TOUR_PAGES = ("TRAFIC", "JOUR", "CITATION", "PHOTO")   # ordre du tour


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
        if r["NUIT_DEBUT"] != r["NUIT_FIN"]:                  # début de nuit : l'affiche s'installe
            choix.append((r["NUIT_DEBUT"] * 3600 - s) % 86400 + 5)
        choix.append(max(5, etat["s"] + r["REFRESH_MINUTES"] * 60 - utc))
        if r["TOUR"]:
            choix.append(max(5, etat["h"] + 3600 - utc))
        for v in d.get("ev") or ():                           # début ou fin d'un événement
            if v[0] == jour and v[1] >= 0:
                choix += [t * 60 - s + 3 for t in (v[1], v[2]) if t > mn]
        if r["HORLOGE"]:
            choix.append(60 - s % 60)
    return max(1, min(choix))


def contexte(r, d, bat):
    l = heure.local()
    return {"r": r, "d": d, "bat": bat, "jour": l // 86400, "mn": l % 86400 // 60, "ok": heure.valide()}


def _repartir(cle):
    """Mémoire trop remplie : court sommeil pour repartir à vide, puis reprise de l'action « cle »."""
    if etat.get(cle):                 # déjà essayé : on laisse l'erreur remonter
        etat[cle] = 0
        return False
    etat[cle] = 1
    machine.RTC().memory(json.dumps(etat).encode())
    boutons.attendre_relachement()
    print("[memoire] redémarrage pour", cle)
    machine.deepsleep(100)
    return True


def afficher(r, d, bat, mode, nuit=False):
    from . import pages
    if mode == "rapide" and etat["n"] >= RAPIDES_MAX:
        mode = "complet"
    try:
        gc.collect()
        c = contexte(r, d, bat)
        if nuit and "af" in d:
            pages.affiche_seule(c)
        else:
            pages.dessiner(c, etat["p"])
        gc.collect()
        fait = ecran.afficher(mode, garder=r["HORLOGE"])
    except MemoryError:
        ecran.fermer_polices()
        if not _repartir("m"):
            raise
        return
    etat["m"] = 0
    etat["n"] = 0 if fait == "complet" else etat["n"] + (fait == "rapide")
    print("[ecran]", fait, "page", etat["p"], "| mémoire libre", gc.mem_free())


def _oublier(*noms):
    """Décharge des modules devenus inutiles pour libérer leur mémoire."""
    import assistant
    for n in noms:
        if hasattr(assistant, n):
            try:
                exec("del m." + n, {"m": assistant})
            except Exception:
                continue
        sys.modules.pop("assistant." + n, None)
    gc.collect()


def mettre_a_jour(r, bat, forcer=False):
    from . import donnees, reseau
    _oublier("pages", "pages_plus")
    d, ok = donnees.synchroniser(r, forcer)
    jour = heure.local() // 86400
    if "Wi-Fi" not in d["err"] and (forcer or (r["MAJ_AUTO"] and etat["v"] != jour and not (bat[1] is not None and bat[1] < 20))):
        etat["v"] = jour
        nouvelle_version(r)
    reseau.eteindre()
    etat["s"] = heure.utc()
    del donnees, reseau
    _oublier("donnees", "extras", "maj", "ics", "reseau")
    return d


def nouvelle_version(r):
    from . import maj
    gc.collect()
    try:
        if maj.verifier(r):
            machine.reset()              # main.py est l'installateur : il fait le reste
    except Exception as e:
        print("[maj]", repr(e))


def charger_donnees():
    try:
        with open("donnees.json") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {"t": 0, "err": {}}


def ouvrir_reglages(r, bat, a_vide=False):
    """a_vide : la mémoire est fraîche. Sinon on redort un instant pour la vider."""
    if not a_vide:
        etat["g"] = 0
        _repartir("g")
        return
    etat["g"] = 0
    from . import serveur
    serveur.lancer(r, bat)
    machine.RTC().memory(b"")
    machine.reset()


def traiter(appui, r, d, bat):
    """Exécute l'action d'un bouton et retourne les données à jour."""
    b, long = appui
    print("[bouton]", b + 1, "long" if long else "court")
    if b == carte.ACTION and long:
        ouvrir_reglages(r, bat)
    elif b == carte.ACTION:
        d = mettre_a_jour(r, bat, True)
        afficher(r, d, bat, "complet")
    else:
        from . import pages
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


def tour(r, d, bat):
    """Montre quelques écrans puis revient à la page de départ ; un bouton l'interrompt."""
    from . import pages
    etat["h"] = heure.utc()
    depart = etat["p"]
    noms = [x[0] for x in pages.liste(contexte(r, d, bat))]
    for nom in TOUR_PAGES:
        if nom not in noms:
            continue
        etat["p"] = noms.index(nom)
        afficher(r, d, bat, "rapide")
        t = time.ticks_ms()
        while time.ticks_diff(time.ticks_ms(), t) < TOUR_PAUSE_S * 1000:
            a = boutons.lire()
            if a:
                d = traiter(a, r, d, bat)
                return rester_eveille(EVEIL_BOUTON_S, r, d, bat)
            time.sleep_ms(30)
    etat["p"] = depart
    afficher(r, d, bat, "complet")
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
    appui = boutons.au_reveil() if reveil and not (etat.get("m") or etat.get("g")) else None
    bat = batterie.lire()
    if bat[1] is not None and bat[0] < BATTERIE_VIDE_V:
        from . import page_reglages
        page_reglages.message("Batterie vide", ("Branche le câble USB-C pour me recharger,", "puis appuie sur RESET."))
        ecran.afficher("complet")
        dormir(6 * 3600)
        return
    if reveil and etat.get("g"):
        ouvrir_reglages(r, bat, True)
        return
    d = charger_donnees()
    if appui:
        d = traiter(appui, r, d, bat)
        d = rester_eveille(EVEIL_BOUTON_S, r, d, bat)
    elif not reveil:
        if boutons.enfonce(carte.ACTION) or not r["WIFI_SSID"]:
            ouvrir_reglages(r, bat, True)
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
            nuit = r["AFFICHE_NUIT"] and est_nuit(r, l % 86400 // 60)
            afficher(r, d, bat, "partiel" if r["HORLOGE"] and not nuit else "complet" if nuit else "rapide", nuit)
        if r["TOUR"] and not est_nuit(r, l % 86400 // 60) and heure.utc() - etat["h"] >= 3600:
            d = tour(r, d, bat)
    dormir(sommeil_s(r, d, heure.utc(), heure.local()))
