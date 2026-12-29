# serveur.py : page de réglages, ouverte par un appui long sur KEY1.
# Fonctionne sur le Wi-Fi de la maison, ou crée son propre Wi-Fi si la connexion échoue.
import gc
import json
import os
import socket
import time
from . import boutons, carte, ecran, page_reglages, reglages, reseau

DUREE_S = 600            # arrêt après 10 minutes sans activité
NOM_AP = "Assistant-eink"
ESSAIS_MAX = 10          # codes faux avant fermeture
ATTENTE_S = 3            # les navigateurs ouvrent parfois une connexion sans rien demander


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


def _page(f, nom):
    """Envoie la page par petits morceaux : elle ne tiendrait pas toujours en mémoire."""
    reseau.ecrire(f, ("HTTP/1.0 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: %d\r\n"
                      "Cache-Control: no-store\r\nConnection: close\r\n\r\n" % os.stat(nom)[6]).encode())
    b = bytearray(512)
    v = memoryview(b)
    with open(nom, "rb") as h:
        while True:
            n = h.readinto(b)
            if not n:
                return
            reseau.ecrire(f, v[:n])


def _erreurs():
    try:
        with open("donnees.json") as f:
            return json.load(f).get("err", {})
    except (OSError, ValueError):
        return {}


def _telephone():
    """Clé gardée par le téléphone après un premier code correct : il n'aura plus à le retaper."""
    if len(reglages.valeurs["TEL"]) != 24:
        reglages.enregistrer({"TEL": "".join("%02x" % b for b in os.urandom(12))})
    return reglages.valeurs["TEL"]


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
        if not cible.startswith("/api/etat"):
            print("[reglages]", methode, cible.split("?")[0])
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
            _page(f, "assistant/web/reglages.html")
            return
        if not chemin.startswith("/api/"):
            _repondre(f, 404, {"erreur": "inconnu"})
            return
        if p.get("c") not in (self.code, reglages.valeurs["TEL"] or self.code):
            self.faux += 1
            self.fini = self.faux >= ESSAIS_MAX
            _repondre(f, 403, {"erreur": "Code incorrect : regarde l'écran."})
            return
        if chemin == "/api/etat":
            from . import VERSION
            _repondre(f, 200, {"reglages": reglages.publics(), "boutons": boutons.compteur,
                               "batterie": self.bat, "erreurs": _erreurs(),
                               "version": VERSION, "tel": _telephone()})
        elif methode != "POST":
            _repondre(f, 405, {"erreur": "méthode"})
        elif chemin == "/api/reglages":
            if n > 8000:
                raise ValueError("trop long")
            b = bytearray()
            _lire_corps(f, n, b.extend)
            j = json.loads(bytes(b))
            j.pop("TEL", None)
            reglages.enregistrer(j)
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


def _ecouter():
    s = socket.socket()
    s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    s.bind(("0.0.0.0", 80))
    s.listen(4)
    s.settimeout(0.3)
    return s


def _ouvrir_reseau(r, perso):
    """Box de la maison, ou point d'accès créé par la carte. Retourne (ip, point_acces, raison)."""
    raison = "Mon propre Wi-Fi, sans passer par la box" if perso else reseau.wifi(r["WIFI_SSID"], r["WIFI_PASSWORD"])
    if raison:
        reseau.eteindre()
        mdp = _chiffres(8)
        return _point_acces(mdp), (NOM_AP, mdp), raison
    reseau.toujours_joignable()
    return reseau.adresse_ip(), None, ""


def lancer(r, bat):
    """Affiche le QR code et sert la page jusqu'à « Enregistrer », KEY1 long ou 10 min."""
    code, perso, srv = _chiffres(6), False, None
    while True:
        ip, ap, raison = _ouvrir_reseau(r, perso)
        url = "http://" + ip + "/"
        s = _ecouter()
        gc.collect()
        page_reglages.dessiner(url, code, ap, raison, r["WIFI_SSID"])
        ecran.afficher("rapide")
        gc.collect()
        print("[reglages]", url, "code", code, "| mémoire libre", gc.mem_free())
        while boutons.lire():                   # oublie les appuis faits pendant l'affichage
            pass
        srv = Serveur(code, bat)
        boutons.sans_long = ()                  # ici, KEY2 long a un rôle
        suite = _servir(s, srv)
        s.close()
        if suite != "perso" or perso:
            return
        perso = True


def _servir(s, srv):
    t = time.ticks_ms()
    while not srv.fini and time.ticks_diff(time.ticks_ms(), t) < DUREE_S * 1000:
        a = boutons.lire()
        if a == (carte.ACTION, True):
            return "fin"
        if a == (carte.SUIV, True):
            return "perso"
        try:
            c, qui = s.accept()
        except OSError:                         # personne pour l'instant
            continue
        t = time.ticks_ms()
        try:
            c.settimeout(ATTENTE_S)
            srv.traiter(reseau.flux_de(c))
        except Exception as x:
            print("[reglages] erreur", qui[0], repr(x))
        c.close()
        gc.collect()
    return "fin"
