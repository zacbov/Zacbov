# ASSISTANT E-INK : installateur en un seul fichier.
# Envoie ce fichier sur la carte sous le nom main.py, puis appuie sur RESET : il s'installe seul.
# Ton config.py et tes réglages ne sont pas modifiés.
import os
import sys
import time


def installer():
    import ubinascii
    f = open("main.py", "rb")
    noms, sortie, attendu, crc, taille = [], None, None, 0, 0
    complet = False
    while True:
        l = f.readline()
        if not l:
            break
        if l.startswith(b"#@ "):
            nom, t, c = l[3:].decode().split()
            d = ""
            for x in nom.split("/")[:-1]:
                d = d + "/" + x if d else x
                try:
                    os.mkdir(d)
                except OSError:
                    pass
            sortie = open(nom + ".new", "wb")
            attendu, crc, taille = (int(t), int(c)), 0, 0
            noms.append(nom)
        elif l.startswith(b"#=") and sortie:
            d = ubinascii.a2b_base64(l[2:])
            sortie.write(d)
            crc = ubinascii.crc32(d, crc)
            taille += len(d)
        elif l.startswith(b"#;") and sortie:
            sortie.close()
            if (taille, crc & 0xFFFFFFFF) != attendu:
                raise ValueError("fichier abime : " + noms[-1])
            print("  ok", noms[-1])
            sortie = None
        elif l.startswith(b"#FIN"):
            complet = True
    f.close()
    if not complet:
        raise ValueError("main.py est incomplet : renvoie-le")
    for nom in noms:                 # main.py est le dernier remplacé
        try:
            os.remove(nom)
        except OSError:
            pass
        os.rename(nom + ".new", nom)


try:
    print("Installation de l'assistant...")
    installer()
except Exception as e:
    sys.print_exception(e)
    print("Installation interrompue, rien n'a ete remplace.")
else:
    print("Installation terminee, redemarrage.")
    time.sleep(1)
    import machine
    machine.reset()
