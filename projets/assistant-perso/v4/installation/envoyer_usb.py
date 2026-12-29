"""Envoie main.py sur la carte par le câble USB (remplace l'ancien uploader).
     pip install pyserial
     python envoyer_usb.py          (trouve le port tout seul)
     python envoyer_usb.py COM4     (ou indique-le)
     python envoyer_usb.py reglages (règle Wi-Fi, agenda, etc. au clavier, sans la page web)
Lance-le, PUIS appuie sur RESET : il attrape la carte dès qu'elle se réveille.
"""
import base64, os, sys, time, zlib

BLOC = 1536              # octets par bloc ; baisse à 512 si l'envoi échoue
FICHIER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "main.py")


class Carte:
    def __init__(self, s):
        self.s = s

    def attendre(self, fin, delai=10):
        b, t = b"", time.time() + delai
        while not b.endswith(fin):
            d = self.s.read(1)
            if d:
                b += d
            elif time.time() > t:
                raise TimeoutError("pas de réponse (reçu : %r)" % b[-60:])
        return b

    def entrer(self, delai=40):
        """Interrompt le programme et passe en mode « raw REPL », sans écho."""
        t = time.time() + delai
        while time.time() < t:
            self.s.write(b"\r\x03\x03")
            time.sleep(0.15)
            self.s.reset_input_buffer()
            self.s.write(b"\r\x01")
            try:
                self.attendre(b"raw REPL; CTRL-B to exit\r\n>", 1)
                return
            except TimeoutError:
                pass
        raise TimeoutError("la carte n'a pas rendu la main")

    def executer(self, code, delai=15):
        c = code.encode()
        for i in range(0, len(c), 256):
            self.s.write(c[i:i + 256])
            time.sleep(0.005)
        self.s.write(b"\x04")
        self.attendre(b"OK")
        sortie = self.attendre(b"\x04", delai)[:-1]
        erreur = self.attendre(b"\x04")[:-1]
        self.attendre(b">")
        if erreur:
            raise RuntimeError(erreur.decode("utf-8", "replace"))
        return sortie.decode().strip()


def envoyer(carte, data, dire=print):
    carte.entrer()
    carte.executer("import ubinascii,os\nf=open('envoi.tmp','wb')")
    for i in range(0, len(data), BLOC):
        carte.executer("n=f.write(ubinascii.a2b_base64('%s'))" % base64.b64encode(data[i:i + BLOC]).decode())
        dire("\r  %3d %%" % min(100, (i + BLOC) * 100 // len(data)), end="", flush=True)
    dire()
    crc = carte.executer("f.close()\nc=0\nf=open('envoi.tmp','rb')\nwhile 1:\n b=f.read(1024)\n if not b:break\n"
                         " c=ubinascii.crc32(b,c)\nf.close()\nprint(c&0xffffffff)")
    if int(crc) != zlib.crc32(data):
        raise RuntimeError("fichier abîmé pendant l'envoi, recommence")
    carte.executer("try:\n os.remove('main.py')\nexcept OSError:pass\nos.rename('envoi.tmp','main.py')")


QUESTIONS = (
    ("WIFI_SSID", "Nom du Wi-Fi (2,4 GHz)"),
    ("WIFI_PASSWORD", "Mot de passe du Wi-Fi"),
    ("CERVEAU_URL", "Adresse Apps Script du Cerveau (.../exec)"),
    ("CERVEAU_JETON", "Jeton du Cerveau"),
    ("GCAL_ICS_URL", "OU adresse secrète iCal de Google Agenda (contient « private »)"),
    ("GARDE_MANGER_URL", "Adresse Apps Script du Garde-Manger (.../exec)"),
)


def questionner(demander=input):
    print("Entrée = ne rien changer, - = effacer.\n")
    j = {}
    for cle, q in QUESTIONS:
        v = demander(q + " : ").strip()
        if v:
            j[cle] = "" if v == "-" else v
    return j


def regler(carte, j):
    """Fusionne j dans reglages.json, sur la carte."""
    carte.entrer()
    carte.executer("import json\ntry:\n f=open('reglages.json')\n r=json.load(f)\n f.close()\nexcept Exception:r={}")
    for cle, v in j.items():
        carte.executer("r[%r]=%s" % (cle, ascii(v)))
    carte.executer("f=open('reglages.json','w')\njson.dump(r,f)\nf.close()")


def ouvrir_port(nom=None, delai=90):
    import serial
    from serial.tools import list_ports
    print("J'attends la carte. Appuie sur son bouton RESET…")
    t = time.time() + delai
    while time.time() < t:
        for p in [nom] if nom else [p.device for p in list_ports.comports() if p.vid in (0x303A, 0x2886)]:
            try:
                return serial.Serial(p, 115200, timeout=0.2, write_timeout=3)
            except (serial.SerialException, OSError):
                pass
        time.sleep(0.1)
    sys.exit("Carte introuvable. Vérifie que le câble USB transmet les données, ferme Thonny, puis recommence.")


if __name__ == "__main__":
    args = sys.argv[1:]
    choix = questionner() if "reglages" in args else None
    args = [a for a in args if a != "reglages"]
    if choix == {}:
        sys.exit("Rien à changer.")
    data = open(FICHIER, "rb").read()
    for essai in range(3):
        port = ouvrir_port(args[0] if args else None)
        try:
            if choix:
                regler(Carte(port), choix)
                port.write(b"import machine;machine.reset()\x04")
                print("Réglages enregistrés, la carte redémarre.")
                break
            print("Carte trouvée, envoi de %d Ko" % (len(data) // 1024))
            envoyer(Carte(port), data)
            port.write(b"import machine;machine.reset()\x04")
            print("Terminé. L'assistant s'installe et redémarre seul.")
            break
        except Exception as e:
            print("\nInterrompu :", e, "| nouvel essai")
        finally:
            port.close()
    else:
        sys.exit("Échec après 3 essais : envoie main.py par le Wi-Fi, comme la dernière fois.")
