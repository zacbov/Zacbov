# serveur.py : page de réglages, ouverte par un appui long sur le 3e bouton.
# Fonctionne sur le Wi-Fi de la maison, ou crée son propre Wi-Fi si la connexion échoue.
import json
import os
import socket
import time
from . import boutons, carte, ecran, pages, reglages, reseau

DUREE_S = 600            # arrêt après 10 minutes sans activité
NOM_AP = "Assistant-eink"
ESSAIS_MAX = 10          # codes faux avant fermeture


def _chiffres(n):
    return "".join(chr(48 + b % 10) for b in os.urandom(n))


def _point_acces(mdp):
    import network
    w = network.WLAN(network.AP_IF)
    w.active(True)
    try:
        w.config(ssid=NOM_AP, key=mdp, security=3)
    except (ValueError, TypeError):
        w.config(essid=NOM_AP, password=mdp, authmode=3)
    return w.ifconfig()[0]


def nom_sur(nom):
    """Refuse tout chemin qui sortirait du dossier de l'appareil."""
    ok = nom and len(nom) < 60 and ".." not in nom and nom[0] != "/" and nom[-1] != "/"
    return ok and all(c.isalpha() or c.isdigit() or c in "._-/" for c in nom)


def _repondre(f, code, corps, genre="application/json"):
    if not isinstance(corps, (bytes, bytearray)):
        corps = json.dumps(corps).encode()
    reseau.ecrire(f, ("HTTP/1.0 %d X\r\nContent-Type: %s; charset=utf-8\r\nContent-Length: %d\r\n"
                      "Cache-Control: no-store\r\nConnection: close\r\n\r\n" % (code, genre, len(corps))).encode())
    reseau.ecrire(f, corps)


def _lire_corps(f, n, vers):
    while n > 0:
        d = f.read(min(n, 1024))
        if not d:
            raise OSError("envoi interrompu")
        vers(d)
        n -= len(d)


class Serveur:
    def __init__(self, code, bat=(0, None)):
        self.code, self.bat = code, bat
        self.faux, self.fini = 0, False

    def traiter(self, f):
        l = f.readline().decode().split(" ")
        if len(l) < 2:
            return
        methode, cible = l[0], l[1]
        n = 0
        while True:
            h = f.readline()
            if not h or h == b"\r\n":
                break
            if h.lower().startswith(b"content-length:"):
                n = int(h.split(b":")[1])
        chemin, _, q = cible.partition("?")
        p = {}
        for x in q.split("&"):
            k, _, v = x.partition("=")
            p[k] = v.replace("%2F", "/")
        if methode == "GET" and chemin == "/":
            with open("assistant/web/reglages.html", "rb") as h:
                _repondre(f, 200, h.read(), "text/html")
            return
        if not chemin.startswith("/api/"):
            _repondre(f, 404, {"erreur": "inconnu"})
            return
        if p.get("c") != self.code:
            self.faux += 1
            self.fini = self.faux >= ESSAIS_MAX
            _repondre(f, 403, {"erreur": "Code incorrect : regarde l'écran."})
            return
        if chemin == "/api/etat":
            from . import VERSION, donnees
            _repondre(f, 200, {"reglages": reglages.publics(), "boutons": boutons.compteur,
                               "batterie": self.bat, "erreurs": donnees.charger().get("err", {}),
                               "version": VERSION})
        elif methode != "POST":
            _repondre(f, 405, {"erreur": "méthode"})
        elif chemin == "/api/reglages":
            if n > 8000:
                raise ValueError("trop long")
            b = bytearray()
            _lire_corps(f, n, b.extend)
            reglages.enregistrer(json.loads(bytes(b)))
            _repondre(f, 200, {"ok": True})
        elif chemin == "/api/fichier":
            nom = p.get("nom", "")
            if not nom_sur(nom) or n <= 0:
                _repondre(f, 400, {"erreur": "nom de fichier refusé"})
                return
            _dossiers(nom)
            with open("envoi.tmp", "wb") as h:
                _lire_corps(f, n, h.write)
            try:
                os.remove(nom)
            except OSError:
                pass
            os.rename("envoi.tmp", nom)
            _repondre(f, 200, {"ok": True, "octets": n})
        elif chemin == "/api/fin":
            _repondre(f, 200, {"ok": True})
            self.fini = True
        else:
            _repondre(f, 404, {"erreur": "inconnu"})


def _dossiers(nom):
    d = ""
    for x in nom.split("/")[:-1]:
        d = d + "/" + x if d else x
        try:
            os.mkdir(d)
        except OSError:
            pass


def lancer(r, bat):
    """Affiche le QR code et sert la page jusqu'à « Terminer », un appui long ou 10 min."""
    code = _chiffres(6)
    raison = reseau.wifi(r["WIFI_SSID"], r["WIFI_PASSWORD"])
    ap = None
    if raison:
        mdp = _chiffres(8)
        ip = _point_acces(mdp)
        ap = (NOM_AP, mdp)
    else:
        ip = reseau.adresse_ip()
    s = socket.socket()
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(("0.0.0.0", 80))
    s.listen(3)
    s.settimeout(0.3)
    url = "http://" + ip + "/"
    print("[reglages]", url, "code", code)
    pages.reglages(url, code, ap, raison or "")
    ecran.afficher("rapide")
    while boutons.lire():                       # oublie les appuis faits pendant l'affichage
        pass
    srv = Serveur(code, bat)
    t = time.ticks_ms()
    while not srv.fini and time.ticks_diff(time.ticks_ms(), t) < DUREE_S * 1000:
        a = boutons.lire()
        if a and a == (carte.ACTION, True):
            break
        try:
            c, _ = s.accept()
        except OSError:                         # personne pour l'instant
            continue
        t = time.ticks_ms()
        try:
            c.settimeout(8)
            srv.traiter(reseau.flux_de(c))
        except Exception as x:
            print("[reglages]", repr(x))
        c.close()
    s.close()
