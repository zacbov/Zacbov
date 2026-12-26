"""Débloque les 8 Mo de mémoire de la carte, puis réinstalle l'assistant et tes réglages.
     python memoire.py
Il s'arrête sans rien modifier si la puce n'a pas cette mémoire ou si la sauvegarde échoue.
"""
import os, re, subprocess, sys, time, urllib.request
import envoyer_usb as usb

VERSION = "20260824-v1.29.0"
NOM = "ESP32_GENERIC_S3-SPIRAM_OCT-%s.bin" % VERSION
URL = "https://micropython.org/resources/firmware/" + NOM
# Hors du projet : ces fichiers contiennent ton mot de passe Wi-Fi et ne doivent pas partir sur GitHub
COFFRE = os.path.join(os.path.expanduser("~"), "assistant-eink-sauvegarde")
A_GARDER = ("config.py", "reglages.json")


def sauvegarder(carte):
    """Copie les réglages de la carte vers le PC. Retourne {nom: contenu}."""
    carte.entrer()
    out = {}
    for nom in A_GARDER:
        r = carte.executer("import ubinascii\ntry:\n f=open(%r,'rb')\n while 1:\n  b=f.read(300)\n  if not b:break\n"
                           "  print(ubinascii.b2a_base64(b).decode().strip())\n f.close()\n print('FIN')\nexcept OSError:print('ABSENT')" % nom)
        if r.endswith("FIN"):
            import base64
            out[nom] = b"".join(base64.b64decode(l) for l in r.split()[:-1])
    return out


def ecrire(carte, nom, data):
    import base64
    carte.executer("import ubinascii\nf=open(%r,'wb')" % nom)
    for i in range(0, len(data), 600):
        carte.executer("n=f.write(ubinascii.a2b_base64('%s'))" % base64.b64encode(data[i:i + 600]).decode())
    carte.executer("f.close()")


def esptool(*a):
    p = subprocess.run([sys.executable, "-m", "esptool", *a], capture_output=True, text=True, encoding="utf-8", errors="replace")
    return p.returncode, p.stdout + p.stderr


def memoire_ok(sortie):
    """La puce doit être un ESP32-S3 avec 8 Mo de PSRAM intégrée."""
    return "ESP32-S3" in sortie and re.search(r"PSRAM\s+8\s*MB", sortie) is not None


def port_boot(delai=180):
    from serial.tools import list_ports
    t = time.time() + delai
    while time.time() < t:
        for p in list_ports.comports():
            if p.vid == 0x303A and p.pid == 0x1001:
                time.sleep(1)
                return p.device
        time.sleep(0.3)
    sys.exit("Mode BOOT non détecté. Rien n'a été modifié : tu peux recommencer.")


def main():
    print("1/5  Sauvegarde de tes réglages")
    port = usb.ouvrir_port()
    try:
        garde = sauvegarder(usb.Carte(port))
    except Exception as e:
        sys.exit("Sauvegarde impossible (%s). Rien n'a été modifié : relance et appuie sur RESET." % e)
    finally:
        port.close()
    if not garde:
        sys.exit("Aucun réglage trouvé sur la carte. Rien n'a été modifié.")
    os.makedirs(COFFRE, exist_ok=True)
    for nom, data in garde.items():
        with open(os.path.join(COFFRE, nom), "wb") as f:
            f.write(data)
    print("     Copie dans", COFFRE)

    print("2/5  Téléchargement de MicroPython avec mémoire étendue")
    fw = os.path.join(COFFRE, NOM)
    if not os.path.exists(fw):
        q = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
        data = urllib.request.urlopen(q, timeout=60).read()
        if len(data) < 1000000 or data[0] != 0xE9:
            sys.exit("Fichier téléchargé invalide. Rien n'a été modifié.")
        with open(fw, "wb") as f:
            f.write(data)

    print("3/5  Passe la carte en mode BOOT :")
    print("     garde le petit bouton B (BOOT) appuyé, appuie puis relâche R (RESET), puis relâche B.")
    p = port_boot()
    code, sortie = esptool("--chip", "esp32s3", "--port", p, "--after", "no_reset", "flash_id")
    if code or not memoire_ok(sortie):
        print(sortie[-1500:])
        sys.exit("Je ne retrouve pas les 8 Mo sur cette puce. Rien n'a été modifié : copie ce texte à Claude, puis appuie sur RESET.")
    print("     8 Mo confirmés.")

    print("4/5  Installation (1 à 2 minutes, ne débranche pas)")
    for a in (["erase_flash"], ["write_flash", "0", fw]):
        code, sortie = esptool("--chip", "esp32s3", "--port", p, "--before", "no_reset", "--after", "no_reset", *a)
        if code:
            print(sortie[-1500:])
            sys.exit("Interrompu. Rien n'est cassé : relance 3-SUITE-MEMOIRE.bat, tes réglages sont dans " + COFFRE)
    print("5/5  Appuie sur R (RESET).")
    reinstaller(garde)


def reinstaller(garde=None):
    if garde is None:
        garde = {n: open(os.path.join(COFFRE, n), "rb").read() for n in A_GARDER if os.path.exists(os.path.join(COFFRE, n))}
    time.sleep(3)
    for essai in range(4):
        port = usb.ouvrir_port()
        try:
            c = usb.Carte(port)
            c.entrer()
            print("     Mémoire libre : %d Ko" % (int(c.executer("import gc\ngc.collect()\nprint(gc.mem_free())")) // 1024))
            for nom, data in garde.items():
                ecrire(c, nom, data)
            usb.envoyer(c, open(usb.FICHIER, "rb").read())
            port.write(b"import machine;machine.reset()\x04")
            print("Terminé. L'assistant redémarre avec tes réglages.")
            return
        except Exception as e:
            print("     Interrompu :", e, "| nouvel essai")
        finally:
            port.close()
    sys.exit("La carte ne répond pas : appuie sur RESET et relance 3-SUITE-MEMOIRE.bat")


def flasher_et_reinstaller():
    """Reprise après une interruption : la sauvegarde existe déjà."""
    fw = os.path.join(COFFRE, NOM)
    if not os.path.exists(fw) or not any(os.path.exists(os.path.join(COFFRE, n)) for n in A_GARDER):
        sys.exit("Aucune sauvegarde : lance d'abord 0-MEMOIRE.bat")
    print("Mode BOOT : garde B appuyé, appuie puis relâche R, relâche B.")
    p = port_boot()
    code, sortie = esptool("--chip", "esp32s3", "--port", p, "--before", "no_reset", "--after", "no_reset", "write_flash", "--erase-all", "0", fw)
    if code:
        print(sortie[-1500:])
        sys.exit("Échec : copie ce texte à Claude.")
    print("Appuie sur R (RESET).")
    reinstaller()


if __name__ == "__main__":
    flasher_et_reinstaller() if "suite" in sys.argv[1:] else main()
