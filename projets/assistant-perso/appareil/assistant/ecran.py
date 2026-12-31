# ecran.py : écran 7,5" 800x480 noir et blanc (UC8179) + dessin.
# Trois façons de rafraîchir :
#   "complet" : ~3,5 s, clignote, image parfaitement propre
#   "rapide"  : plus court, pour changer de page
#   "partiel" : moins d'une seconde, sans clignoter, pour l'horloge
# Séquences reprises du pilote epd7in5_V2 de Waveshare (voir SOURCES.md).
import framebuf
import gc
import os
import struct
import time
from machine import Pin, SPI
from . import carte

W, H = 800, 480
NOIR, BLANC = 0, 1
VITESSE_SPI = 10000000      # baisse à 4000000 si l'image a des lignes parasites
DELAI_MAX_MS = 12000        # au-delà, l'écran est considéré comme muet

retourner = False
inverser = False

tampon = bytearray(W * H // 8)
fb = framebuf.FrameBuffer(tampon, W, H, framebuf.MONO_HLSB)
_ENCRE = framebuf.FrameBuffer(bytearray(b"\x80"), 2, 1, framebuf.MONO_HLSB)   # fond -> 1, encre -> 0


# ---------------- Polices bitmap ----------------
# La carte n'a qu'une centaine de Ko de mémoire : les polices restent sur la flash.
# Seul leur index (8 octets par caractère) est chargé ; chaque dessin est lu à la demande.
ABONDANCE = 1000000            # octets libres à partir desquels on garde tout en mémoire
_glyphe = bytearray(8192)      # reçoit le caractère en cours
_vue = memoryview(_glyphe)


class Police:
    def __init__(self, nom):
        self.f = open("assistant/polices/" + nom + ".pf", "rb")
        _, self.h, self.n = struct.unpack("<3sBH", self.f.read(6))
        self.index = self.f.read(8 * self.n)
        self.debut = 6 + 8 * self.n
        self.ram = None
        if gc.mem_free() > ABONDANCE:       # mémoire étendue : tout en mémoire, dessin bien plus rapide
            d = bytearray(self.f.seek(0, 2) - self.debut)
            self.f.seek(self.debut)
            self.f.readinto(d)
            self.ram = memoryview(d)
            self.dico = {}
            for i in range(self.n):
                c, w, av, off = struct.unpack_from("<HBBI", self.index, i * 8)
                self.dico[c] = (w, av, off)

    def cherche(self, cp):
        """(largeur du dessin, avance, position), ou None. Recherche dichotomique."""
        if self.ram:
            return self.dico.get(cp)
        a, b = 0, self.n - 1
        while a <= b:
            m = (a + b) // 2
            c, w, av, off = struct.unpack_from("<HBBI", self.index, m * 8)
            if c == cp:
                return w, av, off
            if c < cp:
                a = m + 1
            else:
                b = m - 1
        return None


_polices = {}
_REMPLACE = {0x2019: 39, 0x2018: 39, 0xA0: 32, 0x202F: 32, 0x2011: 45, 0x2012: 0x2013}


def police(nom):
    if nom not in _polices:
        _polices[nom] = Police(nom)
    return _polices[nom]


def fermer_polices():
    if gc.mem_free() > ABONDANCE:
        return
    for p in _polices.values():
        p.f.close()
    _polices.clear()


def _glyphes(s, p):
    for c in s:
        c = ord(c)
        g = p.cherche(_REMPLACE.get(c, c)) if c < 0x10000 else None
        if g:                        # emojis et caractères inconnus : ignorés
            yield g


def largeur(s, nom):
    return sum(g[1] for g in _glyphes(s, police(nom)))


def couper(s, nom, maxi):
    """Raccourcit avec « … » pour tenir dans maxi pixels."""
    if largeur(s, nom) <= maxi:
        return s
    maxi -= largeur("…", nom)
    p, l, i = police(nom), 0, 0
    for i, c in enumerate(s):
        for g in _glyphes(c, p):
            l += g[1]
        if l > maxi:
            break
    return s[:i].rstrip(" ,;:-") + "…"


def texte(x, y, s, nom, couleur=NOIR, maxi=None, aligne="g"):
    """Écrit s ; (x, y) = coin haut-gauche. aligne : g(auche), c(entre), d(roite)."""
    if maxi:
        s = couper(s, nom, maxi)
    if aligne != "g":
        l = largeur(s, nom)
        x -= l if aligne == "d" else l // 2
    p = police(nom)
    for w, av, off in _glyphes(s, p):
        if w:
            n = (w + 7) // 8 * p.h
            if p.ram:
                g = p.ram[off:off + n]
            else:
                p.f.seek(p.debut + off)
                p.f.readinto(_vue[:n])
                g = _glyphe
            g = framebuf.FrameBuffer(g, w, p.h, framebuf.MONO_HLSB)
            if couleur == NOIR:
                fb.blit(g, x, y, 1, _ENCRE)
            else:
                fb.blit(g, x, y, 0)
        x += av
    return x


def pointille(x0, x1, y, pas=4):
    for x in range(x0, x1, pas):
        fb.pixel(x, y, NOIR)


# ---------------- Pilote UC8179 ----------------
class EcranMuet(Exception):
    pass


class _Bus:
    def __init__(self):
        self.cs = Pin(carte.EPD_CS, Pin.OUT, value=1)
        self.dc = Pin(carte.EPD_DC, Pin.OUT, value=0)
        self.rst = Pin(carte.EPD_RST, Pin.OUT, value=1)
        self.busy = Pin(carte.EPD_BUSY, Pin.IN, Pin.PULL_UP)
        self.spi = SPI(1, baudrate=VITESSE_SPI, polarity=0, phase=0, sck=Pin(carte.EPD_SCK),
                       mosi=Pin(carte.EPD_MOSI), miso=Pin(carte.EPD_MISO))

    def cmd(self, c, *donnees):
        self.cs.value(0)
        self.dc.value(0)
        self.spi.write(bytes((c,)))
        self.dc.value(1)
        if donnees:
            self.spi.write(bytes(donnees))
        self.cs.value(1)

    def image(self, c, buf, negatif):
        self.cmd(c)
        self.cs.value(0)
        self.dc.value(1)
        mv = memoryview(buf)
        if negatif:                      # inversion par bandes de 40 lignes, faite par framebuf (rapide)
            bande = bytearray(4000)
            fbande = framebuf.FrameBuffer(bande, W, 40, framebuf.MONO_HLSB)
            for i in range(0, len(buf), 4000):
                fbande.blit(framebuf.FrameBuffer(mv[i:i + 4000], W, 40, framebuf.MONO_HLSB), 0, 0, -1, _ENCRE)
                self.spi.write(bande)
        else:
            for i in range(0, len(buf), 4000):
                self.spi.write(mv[i:i + 4000])
        self.cs.value(1)

    def fichier(self, c, nom):
        """Comme image(), depuis un fichier et sans le charger en mémoire."""
        self.cmd(c)
        self.cs.value(0)
        self.dc.value(1)
        ligne = bytearray(4000)
        with open(nom, "rb") as f:
            while f.readinto(ligne):
                self.spi.write(ligne)
        self.cs.value(1)

    def attendre(self):
        t = time.ticks_ms()
        while self.busy.value() == 0:
            if time.ticks_diff(time.ticks_ms(), t) > DELAI_MAX_MS:
                raise EcranMuet("l'écran ne répond pas : vérifie la nappe et le cavalier 24 broches")
            time.sleep_ms(10)

    def reset(self):
        self.rst.value(1)
        time.sleep_ms(20)
        self.rst.value(0)
        time.sleep_ms(2)
        self.rst.value(1)
        time.sleep_ms(20)

    def allumer(self):
        self.cmd(0x04)
        time.sleep_ms(100)
        self.attendre()


def _orienter():
    """Applique « retourner » et « inverser » au tampon."""
    if inverser:
        for i in range(len(tampon)):
            tampon[i] ^= 0xFF
    if retourner:
        t = bytearray(256)
        for i in range(256):
            r = 0
            for b in range(8):
                if i & (1 << b):
                    r |= 128 >> b
            t[i] = r
        n = len(tampon) - 1
        for i in range(len(tampon) // 2):
            a = t[tampon[i]]
            tampon[i] = t[tampon[n - i]]
            tampon[n - i] = a


def _debut_partiel(b):
    b.reset()
    b.cmd(0x00, 0x1F)
    b.allumer()
    b.cmd(0xE0, 0x02)
    b.cmd(0xE5, 0x6E)
    b.cmd(0x50, 0xA9, 0x07)
    b.cmd(0x91)
    b.cmd(0x90, 0, 0, 0x03, 0x1F, 0, 0, 0x01, 0xDF, 0x01)


def _montrer(b, pause=100):
    b.cmd(0x12)
    time.sleep_ms(pause)
    b.attendre()


def _fin(b):
    b.cmd(0x50, 0xF7)
    b.cmd(0x02)
    b.attendre()
    b.cmd(0x07, 0xA5)          # l'écran garde l'image sans consommer
    b.spi.deinit()


def afficher(mode="complet", ancienne=None, pret=False):
    """Envoie le dessin. ancienne : fichier de l'image actuellement à l'écran, nécessaire au mode « partiel ».
    pret : le tampon vient d'un fichier déjà orienté."""
    fermer_polices()
    if not pret:
        _orienter()
    if mode == "partiel":
        try:
            if os.stat(ancienne)[6] != len(tampon):
                mode = "rapide"
        except (OSError, TypeError):
            mode = "rapide"
    b = _Bus()
    if mode == "partiel":
        _debut_partiel(b)
        b.fichier(0x10, ancienne)
        b.image(0x13, tampon, False)
    else:
        b.reset()
        if mode == "complet":
            b.cmd(0x06, 0x17, 0x17, 0x28, 0x17)
            b.cmd(0x01, 0x07, 0x07, 0x28, 0x17)
            b.allumer()
            b.cmd(0x00, 0x1F)
            b.cmd(0x61, 0x03, 0x20, 0x01, 0xE0)
            b.cmd(0x15, 0x00)
            b.cmd(0x50, 0x10, 0x07)
            b.cmd(0x60, 0x22)
        else:
            b.cmd(0x00, 0x1F)
            b.cmd(0x50, 0x10, 0x07)
            b.allumer()
            b.cmd(0x06, 0x27, 0x27, 0x18, 0x17)
            b.cmd(0xE0, 0x02)
            b.cmd(0xE5, 0x5A)
        b.image(0x10, tampon, False)
        b.image(0x13, tampon, True)
    _montrer(b)
    _fin(b)
    return mode


def animer(dessiner, nombre, ancienne, stop):
    """Joue une animation : dessiner(i) prépare l'image i dans le tampon. stop() -> True pour arrêter.
    L'écran reste allumé entre deux images ; il met seul de côté l'image précédente."""
    b = _Bus()
    _debut_partiel(b)
    b.fichier(0x10, ancienne)
    i = 0
    while i < nombre and not stop():
        dessiner(i)
        _orienter()
        b.image(0x13, tampon, False)
        _montrer(b, 10)
        i += 1
    fermer_polices()
    _fin(b)
    return i
