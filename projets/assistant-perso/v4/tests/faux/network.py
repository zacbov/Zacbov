STA_IF, AP_IF, STAT_WRONG_PASSWORD, STAT_NO_AP_FOUND = 0, 1, 202, 201
marche = True
class WLAN:
    PM_NONE = 0
    def __init__(s, i): s.i = i
    def active(s, v=None): pass
    def isconnected(s): return marche
    def connect(s, a, b): pass
    def disconnect(s): pass
    def status(s): return STAT_NO_AP_FOUND
    def ifconfig(s): return ("127.0.0.1" if s.i == 0 else "192.168.4.1",)
    def config(s, **k): pass
