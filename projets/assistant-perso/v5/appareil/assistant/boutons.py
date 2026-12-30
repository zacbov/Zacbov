# boutons.py : les 3 boutons, même pendant que l'écran se rafraîchit (interruptions).
import time
from machine import Pin
from . import carte

APPUI_LONG_MS = 1200     # durée d'un appui long
REBOND_MS = 180          # ignore les rebonds mécaniques

_pins = []
_file = []
_dernier = [0, 0, 0]
sans_long = (carte.SUIV,)     # ces boutons réagissent dès l'appui, sans attendre le relâchement
compteur = [0, 0, 0]     # pour le test des boutons


def _irq(i):
    def f(pin):
        t = time.ticks_ms()
        if time.ticks_diff(t, _dernier[i]) > REBOND_MS and pin.value() == 0:
            _dernier[i] = t
            compteur[i] += 1
            if len(_file) < 8:
                _file.append(i)
    return f


def demarrer():
    if _pins:
        return
    t = time.ticks_add(time.ticks_ms(), -1000)
    for i, n in enumerate(carte.BOUTONS):
        _dernier[i] = t
        p = Pin(n, Pin.IN, Pin.PULL_UP)
        _pins.append(p)
        p.irq(_irq(i), Pin.IRQ_FALLING)


def enfonce(i):
    return _pins[i].value() == 0


def lire():
    """Prochain appui : (bouton, long) ou None. Attend le relâchement pour mesurer la durée."""
    if not _file:
        return None
    i = _file.pop(0)
    return i, _long(i)


def _long(i):
    if i in sans_long:
        return False
    t = time.ticks_ms()
    while enfonce(i):
        if time.ticks_diff(time.ticks_ms(), t) > APPUI_LONG_MS:
            return True
        time.sleep_ms(20)
    return False


def _masque_reveil():
    """Broches qui ont réveillé la puce (masque de bits)."""
    import machine
    if hasattr(machine, "wake_pins"):
        try:
            m = 0
            for n in machine.wake_pins():
                m |= 1 << (n if isinstance(n, int) else 0)
            if m:
                return m
        except Exception:
            pass
    try:
        # Registre RTC_CNTL_EXT_WAKEUP1_STATUS de l'ESP32-S3
        return machine.mem32[0x600080E4] & 0x3FFFFF
    except Exception:
        return 0


def en_attente():
    return bool(_file)


def au_reveil():
    """Le bouton qui a réveillé l'appareil : (bouton, long) ou None."""
    import machine
    if machine.wake_reason() == getattr(machine, "TIMER_WAKE", 4):
        return None              # c'est la minuterie, pas un bouton (même si l'un est coincé)
    m = _masque_reveil()
    for i, n in enumerate(carte.BOUTONS):
        if m & (1 << n) or enfonce(i):
            compteur[i] += 1
            del _file[:]
            return i, _long(i)
    return None


def attendre_relachement():
    t = time.ticks_ms()
    while any(p.value() == 0 for p in _pins) and time.ticks_diff(time.ticks_ms(), t) < 5000:
        time.sleep_ms(20)


def armer_reveil():
    """Avant de dormir : chaque bouton relâché pourra réveiller l'appareil."""
    import esp32
    attendre_relachement()
    libres = [p for p in _pins if p.value() == 1]   # un bouton coincé empêcherait de dormir
    # Sur ESP32-S3, WAKEUP_ALL_LOW signifie « au moins un bouton appuyé »
    esp32.wake_on_ext1(libres if libres else None, esp32.WAKEUP_ALL_LOW)
