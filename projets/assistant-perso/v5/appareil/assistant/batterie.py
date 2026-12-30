# batterie.py : tension et pourcentage de la batterie LiPo.
import time
from machine import ADC, Pin
from . import carte

# Courbe de décharge typique d'une LiPo (volts, %)
COURBE = ((4.15, 100), (4.0, 82), (3.9, 68), (3.8, 50), (3.7, 25), (3.6, 10), (3.45, 4), (3.3, 0))


def pourcent(v):
    if v >= COURBE[0][0]:
        return 100
    for i in range(1, len(COURBE)):
        v0, p0 = COURBE[i - 1]
        v1, p1 = COURBE[i]
        if v >= v1:
            return int(p1 + (p0 - p1) * (v - v1) / (v0 - v1) + 0.5)
    return 0


def lire():
    """(volts, pourcent), ou (0, None) si aucune batterie n'est mesurable."""
    en = Pin(carte.BAT_EN, Pin.OUT, value=1)
    try:
        time.sleep_ms(10)
        a = ADC(Pin(carte.BAT_ADC), atten=ADC.ATTN_11DB)
        v = sum(a.read_uv() for _ in range(16)) / 16e6 * carte.BAT_RAPPORT
    except Exception as e:
        print("[batterie]", e)
        return 0, None
    finally:
        en.value(0)
    return (v, pourcent(v)) if v > 2.5 else (v, None)
