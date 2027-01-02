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
EVEIL_BOUTON_S = 20      # après un appui : temps d'attente d'un autre appui
RAPIDES_MAX = 8          # mises à jour rapides avant un nettoyage complet
FLUIDES_MAX = 10         # changements de page sans clignoter avant un clignotement
BATTERIE_VIDE_V = 3.35

# page, affichages rapides, dernière synchro, jour de la dernière recherche de version ; m et g : reprises après manque de mémoire
# c : pages déjà dessinées (bits), t : date de ces dessins, np : nombre de pages, pa et px : pages Affiche et Pixel,
# q : changements fluides, im : fichier de l'image à l'écran
etat = {"p": 0, "n": 0, "s": 0, "m": 0, "g": 0, "v": -1, "c": 0, "t": 0, "np": 0, "pa": -1, "px": -1, "q": 0, "im": None, "h": 0}
TOUR_PAUSE_S = 10       # durée de chaque écran pendant le tour
TOUR_PAGES = ("TRAFIC", "JOUR", "PHOTO")   # ordre du tour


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
    age = utc - etat["s"]
    if r["MODE"] == "veille":
        return not 0 <= age < 1800
    return not est_nuit(r, mn) and not 0 <= age < rythme_s(r) - 30


def rythme_s(r):
    return max(7200 if r["MODE"] == "eco" else 0, r["REFRESH_MINUTES"] * 60)


def sommeil_s(r, d, utc, local):
    """Secondes avant le prochain réveil utile."""
    jour, s = local // 86400, local % 86400
    mn = s // 60
    if r["MODE"] == "veille":
        t = (r["VEILLE_HEURE"] * 3600 - s) % 86400 + 5
        # l'horloge de la puce dérive en dormant : réveillée un peu trop tôt, elle ne recommence pas
        return t + 86400 if t < 1800 and 0 <= utc - etat["s"] < 1800 else t
    choix = [86400 - s + 5]                                   # minuit : la date change
    if est_nuit(r, mn):
        choix.append((r["NUIT_FIN"] * 3600 - s) % 86400 or 86400)
    else:
        if r["NUIT_DEBUT"] != r["NUIT_FIN"]:                  # début de nuit : l'affiche s'installe
            choix.append((r["NUIT_DEBUT"] * 3600 - s) % 86400 + 5)
        choix.append(max(5, etat["s"] + rythme_s(r) - utc))
        if r["TOUR"] and r["MODE"] == "normal":
            choix.append(max(5, etat["h"] + 3600 - utc))
        for v in (d.get("ev") or ()) if r["MODE"] == "normal" else ():                           # début ou fin d'un événement
            if v[0] == jour and v[1] >= 0:
                choix += [t * 60 - s + 3 for t in (v[1], v[2]) if t > mn]
        if r["HORLOGE"] and r["MODE"] == "normal":
            choix.append(60 - s % 60)
    return max(1, min(choix))


def contexte(r, d, bat):
    l = heure.local()
    return {"r": r, "d": d, "bat": bat, "jour": l // 86400, "mn": l % 86400 // 60, "ok": heure.valide(),
            "fige": r["MODE"] == "veille"}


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


def _fichier(n):
    return "page%d.bin" % n


def oublier_pages():
    """Les données ou l'heure ont changé : les pages déjà dessinées ne valent plus rien."""
    etat["c"], etat["t"] = 0, heure.utc()


def _dessiner(r, d, bat, n):
    from . import pages
    c = contexte(r, d, bat)
    l = [x[0] for x in pages.liste(c)]
    etat["np"] = len(l)
    etat["pa"] = l.index("AFFICHE") if "AFFICHE" in l else -1
    etat["px"] = l.index("PIXEL") if "PIXEL" in l else -1
    pages.dessiner(c, n)


def _garder(n):
    """Range la page dessinée : la revoir ne demandera ni dessin ni données."""
    with open(_fichier(n), "wb") as f:
        f.write(ecran.tampon)
    etat["c"] |= 1 << n


def _connue(n):
    if not etat["c"] >> n & 1 or (n == 0 and heure.utc() - etat["t"] > 600):   # l'accueil suit l'heure
        return False
    try:
        with open(_fichier(n), "rb") as f:
            return f.readinto(ecran.tampon) == len(ecran.tampon)
    except OSError:
        return False


def afficher(r, d, bat, mode, nuit=False):
    """mode : complet, rapide, partiel (horloge) ou page (changement de page)."""
    n, t0 = etat["p"], time.ticks_ms()
    if mode == "page":
        mode = "partiel" if r["FLUIDE"] and etat["q"] < FLUIDES_MAX and n != etat["pa"] else "rapide"
    elif mode == "rapide" and etat["n"] >= RAPIDES_MAX:
        mode = "complet"
    try:
        pret = not nuit and _connue(n)
        if not pret:
            gc.collect()
            d = d or charger_donnees()
            if nuit and "af" in d:
                from . import pages
                pages.affiche_seule(contexte(r, d, bat))
            else:
                _dessiner(r, d, bat, n)
            gc.collect()
        t1 = time.ticks_ms()
        fait = ecran.afficher(mode, etat["im"], pret)
    except MemoryError:
        ecran.fermer_polices()
        if not _repartir("m"):
            raise
        return
    t2 = time.ticks_ms()
    if not pret:
        _garder(n)
        if nuit:
            etat["c"] = 0
    etat["im"] = _fichier(n)
    etat["m"] = 0
    etat["q"] = etat["q"] + 1 if fait == "partiel" else 0
    etat["n"] = 0 if fait == "complet" else etat["n"] + (fait == "rapide")
    print("[ecran]", fait, "page", n, "| dessin", time.ticks_diff(t1, t0), "ms, écran", time.ticks_diff(t2, t1),
          "ms | mémoire libre", gc.mem_free())


def preparer(r, d, bat, pages):
    """Dessine d'avance des pages voisines, sans les montrer. True s'il y avait du travail."""
    for n in pages:
        n %= etat["np"] or 1
        if not etat["c"] >> n & 1:
            gc.collect()
            try:
                _dessiner(r, d, bat, n)
                ecran.fermer_polices()
                ecran._orienter()
                _garder(n)
            except (MemoryError, OSError):
                return False
            return True
    return False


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
    if gc.mem_free() < ecran.ABONDANCE:
        _oublier("pages", "pages_plus", "themes", "pixel", "bento_pages", "widgets")
    d, ok = donnees.synchroniser(r, forcer)
    jour = heure.local() // 86400
    if "Wi-Fi" not in d["err"] and (forcer or (r["MAJ_AUTO"] and etat["v"] != jour and not (bat[1] is not None and bat[1] < 20))):
        etat["v"] = jour
        nouvelle_version(r)
    reseau.eteindre()
    etat["s"] = heure.utc()
    oublier_pages()
    del donnees, reseau
    if gc.mem_free() < ecran.ABONDANCE:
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
    if not a_vide and gc.mem_free() < ecran.ABONDANCE:
        etat["g"] = 0
        _repartir("g")
        return
    etat["g"] = 0
    from . import serveur
    serveur.lancer(r, bat)
    machine.RTC().memory(b"")
    machine.reset()


def basculer_veille(r, d, bat):
    veille = r["MODE"] != "veille"
    reglages.enregistrer({"MODE": "veille" if veille else "normal"})
    oublier_pages()
    from . import page_reglages
    page_reglages.message("Mode veille" if veille else "Mode normal", (
        "Une seule mise à jour par jour, à %d h." % r["VEILLE_HEURE"], "Les boutons marchent toujours.",
        "KEY3 appuyé 2 secondes pour revenir.") if veille else ("Mises à jour toutes les %d minutes." % r["REFRESH_MINUTES"],))
    ecran.afficher("rapide")
    etat["im"] = None
    time.sleep(3)
    afficher(r, d, bat, "rapide")


def animer(r, d, bat):
    """La page Pixel s'anime quelques secondes ; un bouton l'interrompt."""
    from . import pixel
    pixel.preparer(contexte(r, d or charger_donnees(), bat))
    n = ecran.animer(pixel.dessiner, pixel.IMAGES, etat["im"], boutons.en_attente)
    etat["q"] += n
    if n:
        _garder(etat["p"])


def traiter(appui, r, d, bat):
    """Exécute l'action d'un bouton et retourne les données à jour."""
    b, long = appui
    print("[bouton] KEY%d" % (b + 1), "long" if long else "court")
    if b == carte.ACTION and long:
        ouvrir_reglages(r, bat)
    elif b == carte.PREC and long:
        basculer_veille(r, d, bat)
    elif b == carte.ACTION:
        d = mettre_a_jour(r, bat, True)
        afficher(r, d, bat, "complet")
    else:
        if not etat["np"]:
            d = d or charger_donnees()
            _dessiner(r, d, bat, etat["p"])
        etat["p"] = (etat["p"] + (1 if b == carte.SUIV else -1)) % etat["np"]
        afficher(r, d, bat, "page")
        if etat["p"] == etat["px"]:
            animer(r, d, bat)
    return d


def rester_eveille(duree_s, r, d, bat):
    t = time.ticks_ms()
    while time.ticks_diff(time.ticks_ms(), t) < duree_s * 1000:
        a = boutons.lire()
        if a:
            d = traiter(a, r, d, bat)
            t = time.ticks_ms()
            duree_s = EVEIL_BOUTON_S
        elif time.ticks_diff(time.ticks_ms(), t) > 700:       # temps mort : on prépare les autres pages
            d = d or charger_donnees()
            p = etat["p"]
            preparer(r, d, bat, [p + 1, p - 1] + list(range(p + 2, p + (etat["np"] or 1))))
        time.sleep_ms(20)
    return d


def tour(r, d, bat):
    """Montre quelques écrans puis revient à la page de départ ; un bouton l'interrompt."""
    from . import pages
    etat["h"] = heure.utc()
    depart = etat["p"]
    noms = [x[0] for x in pages.liste(contexte(r, d, bat))]
    for nom in r["TOUR_PAGES"].split(","):
        if nom not in noms:
            continue
        etat["p"] = noms.index(nom)
        afficher(r, d, bat, "rapide")
        t = time.ticks_ms()
        while time.ticks_diff(time.ticks_ms(), t) < max(5, min(60, r["TOUR_S"])) * 1000:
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
    d = None                                   # lues seulement si une page est à dessiner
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
        d = charger_donnees()
        l = heure.local()
        oublier_pages()
        from .pages import en_depart
        cafe = en_depart(r, l // 86400, l % 86400 // 60)
        if cafe:
            etat["p"] = 0                              # l'écran de départ remplace l'accueil
        if (cafe and heure.utc() - etat["s"] >= 290) or synchro_due(r, heure.utc(), l % 86400 // 60):
            d = mettre_a_jour(r, bat)
            afficher(r, d, bat, "rapide")
        else:
            nuit = r["AFFICHE_NUIT"] and r["MODE"] != "veille" and est_nuit(r, l % 86400 // 60)
            afficher(r, d, bat, "partiel" if r["HORLOGE"] and r["MODE"] == "normal" and not nuit else "complet" if nuit else "rapide", nuit)
        if not cafe and r["TOUR"] and r["MODE"] == "normal" and not est_nuit(r, l % 86400 // 60) and heure.utc() - etat["h"] >= 3600:
            d = tour(r, d, bat)
        if not r["HORLOGE"] or r["MODE"] != "normal":        # un appui au réveil sera immédiat
            for _ in range(2):
                preparer(r, d, bat, (etat["p"] + 1, etat["p"] - 1))
    d = d or charger_donnees()
    s = sommeil_s(r, d, heure.utc(), heure.local())
    if r["DEPART"] and r["MODE"] == "normal":          # réveil au début du créneau, puis toutes les 5 min
        from .pages import en_depart, minutes
        l = heure.local()
        if en_depart(r, l // 86400, l % 86400 // 60):
            s = min(s, 300)
        else:
            try:
                s = min(s, max(5, (minutes(r["DEPART_DEBUT"]) * 60 - l % 86400) % 86400))
            except ValueError:
                pass
    dormir(s)
