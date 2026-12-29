# reseau.py : Wi-Fi et petit client HTTP(S), qui suit les redirections de Google.
import json
import socket
import time

DELAI_S = 20             # attente maximale d'une réponse


def wifi(ssid, mdp, delai_s=20):
    """Connecte le Wi-Fi. Retourne None si tout va bien, sinon l'explication."""
    import network
    if not ssid:
        return "Wi-Fi non réglé"
    try:
        network.hostname("assistant")         # page aussi joignable par http://assistant.local
    except Exception:
        pass
    w = network.WLAN(network.STA_IF)
    w.active(True)
    if w.isconnected():
        return None
    try:
        w.connect(ssid, mdp)
    except OSError as e:
        return "Wi-Fi : " + str(e)
    t = time.ticks_ms()
    while not w.isconnected():
        if time.ticks_diff(time.ticks_ms(), t) > delai_s * 1000:
            s = w.status()
            w.disconnect()
            if s == getattr(network, "STAT_WRONG_PASSWORD", -1):
                return "mot de passe Wi-Fi refusé"
            if s == getattr(network, "STAT_NO_AP_FOUND", -1):
                return "Wi-Fi « " + ssid + " » introuvable (2,4 GHz requis)"
            return "Wi-Fi sans réponse"
        time.sleep_ms(200)
    return None


def adresse_ip():
    import network
    w = network.WLAN(network.STA_IF)
    return w.ifconfig()[0] if w.isconnected() else None


def toujours_joignable():
    """Coupe l'économie d'énergie du Wi-Fi : sinon la page répond mal, ou pas du tout."""
    import network
    try:
        network.WLAN(network.STA_IF).config(pm=network.WLAN.PM_NONE)
    except (ValueError, AttributeError, OSError):
        pass


def eteindre():
    import network
    try:
        network.WLAN(network.STA_IF).active(False)
    except Exception:
        pass


def flux_de(s):
    return s.makefile("rwb", 0) if hasattr(s, "makefile") else s


def ecrire(f, m):
    m = memoryview(m)
    while len(m):
        n = f.write(m)
        if not n:
            raise OSError("connexion coupée")
        m = m[n:]


def _connecter(https, hote, port):
    a = socket.getaddrinfo(hote, port, 0, socket.SOCK_STREAM)[0]
    s = socket.socket(a[0], a[1], a[2])
    try:
        s.settimeout(DELAI_S)
        s.connect(a[-1])
        if https:
            import ssl
            if hasattr(ssl, "SSLContext"):
                c = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
                c.verify_mode = ssl.CERT_NONE     # chiffré, mais certificat non vérifié
                s = c.wrap_socket(s, server_hostname=hote)
            else:
                s = ssl.wrap_socket(s, server_hostname=hote)
    except Exception:
        s.close()
        raise
    return s


class Reponse:
    def __init__(self, s, f):
        self.s, self.f = s, f
        self.code = int(f.readline().split(None, 2)[1])
        self.morceaux, self.reste, self.lieu = False, -1, None
        while True:
            l = f.readline()
            if not l or l == b"\r\n":
                break
            k, _, v = l.decode().partition(":")
            k, v = k.lower(), v.strip()
            if k == "location":
                self.lieu = v
            elif k == "content-length":
                self.reste = int(v)
            elif k == "transfer-encoding" and "chunked" in v.lower():
                self.morceaux = True
        if self.morceaux:
            self.reste = 0
        self.buf = b""

    def _bloc(self):
        if self.morceaux and self.reste == 0:
            l = self.f.readline().strip() or self.f.readline().strip()
            self.reste = int(l.split(b";")[0], 16) if l else 0
            if self.reste == 0:
                self.morceaux = False
                return b""
        if self.reste == 0:
            return b""
        d = self.f.read(1024 if self.reste < 0 else min(1024, self.reste)) or b""
        if self.reste > 0:
            if not d:
                raise OSError("réponse incomplète")
            self.reste -= len(d)
        return d

    def ligne(self):
        """Une ligne sans fin de ligne ; None à la fin."""
        while True:
            i = self.buf.find(b"\n")
            if i >= 0:
                l, self.buf = self.buf[:i], self.buf[i + 1:]
                return l.rstrip(b"\r")
            d = self._bloc()
            if not d:
                l, self.buf = self.buf, b""
                return l or None
            self.buf += d

    def tout(self, maxi=300000):
        out = bytearray()
        while True:
            d = self._bloc()
            if not d:
                return bytes(out)
            out.extend(d)
            if len(out) > maxi:
                raise ValueError("réponse trop grosse")

    def fermer(self):
        try:
            self.s.close()
        except Exception:
            pass


def ouvrir(url, plage=None):
    """plage=(début, fin) : ne demande que ces octets du fichier."""
    for _ in range(5):
        proto, _, reste = url.partition("://")
        hote, _, chemin = reste.partition("/")
        nom, _, port = hote.partition(":")
        https = proto == "https"
        s = _connecter(https, nom, int(port) if port else (443 if https else 80))
        try:
            f = flux_de(s)
            ecrire(f, ("GET /" + chemin + " HTTP/1.0\r\nHost: " + hote +
                       ("\r\nRange: bytes=%d-%d" % plage if plage else "") + "\r\nUser-Agent: assistant-eink\r\nConnection: close\r\n\r\n").encode())
            r = Reponse(s, f)
        except Exception:
            s.close()
            raise
        if r.code in (301, 302, 303, 307, 308) and r.lieu:
            r.fermer()
            url = r.lieu if "://" in r.lieu else proto + "://" + hote + r.lieu
            continue
        if r.code != (206 if plage else 200):
            r.fermer()
            raise OSError("réponse HTTP %d" % r.code)
        return r
    raise OSError("trop de redirections")


def lire_json(url):
    r = ouvrir(url)
    try:
        t = r.tout()
    finally:
        r.fermer()
    if t[:1] not in b"{[":
        raise ValueError("ce n'est pas du JSON (le script est-il accessible à « Tout le monde » ?)")
    return json.loads(t)


def telecharger(url, fichier):
    """Enregistre sans charger en mémoire. Retourne (taille, crc32)."""
    import binascii
    r = ouvrir(url)
    taille = crc = 0
    try:
        with open(fichier, "wb") as f:
            while True:
                d = r._bloc()
                if not d:
                    break
                f.write(d)
                taille += len(d)
                crc = binascii.crc32(d, crc)
    finally:
        r.fermer()
    return taille, crc & 0xFFFFFFFF


def url_enc(s):
    out = ""
    for b in str(s).encode():
        out += chr(b) if 48 <= b <= 57 or 65 <= b <= 90 or 97 <= b <= 122 or b in b"-_." else "%%%02X" % b
    return out
