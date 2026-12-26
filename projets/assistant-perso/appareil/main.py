# main.py : lance l'assistant. En cas d'erreur, la note dans erreur.txt et réessaie plus tard.
import sys
import time

import gc
gc.collect()
try:
    from assistant import principal
    principal.demarrer()
except KeyboardInterrupt:
    print("Assistant arrêté : la carte est à toi.")
except Exception as e:
    sys.print_exception(e)
    try:
        with open("erreur.txt", "w") as f:
            sys.print_exception(e, f)
    except OSError:
        pass
    try:
        from assistant import maj
        maj.secours()
    except Exception as x:
        print("[maj]", repr(x))
    print("Nouvel essai dans 10 min (30 s pour intervenir avec Ctrl-C)")
    time.sleep(30)
    try:
        principal.dormir(600)          # les boutons peuvent réveiller la carte
    except Exception:
        import machine
        machine.deepsleep(600000)
