# SHT41 (température, humidité) en I2C. Retourne (°C, %) ou None s'il n'est pas branché.
import time
from . import carte

def lire():
    try:
        from machine import Pin, SoftI2C
        i = SoftI2C(sda=Pin(carte.CAPTEUR_SDA), scl=Pin(carte.CAPTEUR_SCL), freq=100000)
        i.writeto(0x44, b"\xfd")
        time.sleep_ms(10)
        b = i.readfrom(0x44, 6)
        return (-45 + 175 * (b[0] << 8 | b[1]) / 65535,
                min(100, max(0, -6 + 125 * (b[3] << 8 | b[4]) / 65535)))
    except Exception:
        return None
