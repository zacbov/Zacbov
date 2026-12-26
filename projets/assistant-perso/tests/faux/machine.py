DEEPSLEEP_RESET, PWRON_RESET = 4, 1
cause, mem, reveil, journal = PWRON_RESET, b"", (), []
niveaux, tension = {}, 1.95
class Reset(BaseException): pass
class Dodo(BaseException): pass
def reset_cause(): return cause
def wake_pins(): return reveil
TIMER_WAKE = 4
def wake_reason(): return 3 if reveil else 4
def reset(): raise Reset
def deepsleep(ms): raise Dodo(ms)
class RTC:
    def memory(self, v=None):
        global mem
        if v is None: return mem
        assert len(v) < 2048; mem = bytes(v)
class Pin:
    IN, OUT, PULL_UP, IRQ_FALLING = 0, 1, 2, 2
    def __init__(s, n, mode=None, pull=None, value=None):
        s.n = n
        if value is not None: niveaux[n] = value
    def value(s, v=None):
        if v is None: return niveaux.get(s.n, 1)
        niveaux[s.n] = v
    def irq(s, f, t): irqs[s.n] = (f, s)
irqs = {}
def appuyer(n):
    niveaux[n] = 0; irqs[n][0](irqs[n][1]); niveaux[n] = 1
class ADC:
    ATTN_11DB = 3
    def __init__(s, pin, atten=None): s.n = pin.n
    def read_uv(s): return int(tension * 1e6) if s.n == 1 and niveaux.get(6) == 1 else 0
class SPI:
    def __init__(s, *a, **k): pass
    def write(s, d): 
        if niveaux[44] != 0: raise AssertionError("CS haut")
        if niveaux[10] == 0: journal.append([d[0], bytearray()])
        else: journal[-1][1].extend(d)
    def deinit(s): pass
