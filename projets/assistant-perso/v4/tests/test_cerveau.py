"""Réponses du Cerveau lues par morceaux : erreurs, listes vides, objets coupés n'importe où."""
import os, sys, json
I = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [I + "/faux", I + "/../appareil"]
from assistant import donnees, reseau
class F:
    def __init__(s, t, n): s.b = [t[i:i+n] for i in range(0, len(t), n)]
    def _bloc(s): return s.b.pop(0) if s.b else b""
    def fermer(s): pass
R = {"CERVEAU_URL": "x", "CERVEAU_JETON": ""}
def lire(t, n):
    reseau.ouvrir = lambda u: F(t.encode(), n); return list(donnees._cerveau(R, "a"))
objs = [{"a": 'é"{}\\', "b": {"c": [{"d": 1}]}}, {"a": "}]"}]
for n in (1, 2, 7, 5000):
    assert lire(json.dumps({"ok": True, "events": objs}), n) == objs and lire('{"ok":true,"rows":[]}', n) == []
    for t, m in (('{"ok":false,"error":"Jeton invalide"}', "Jeton invalide"), ("<html>non</html>", "adresse")):
        try: lire(t, n); assert 0
        except ValueError as e: assert m in str(e)
print("Cerveau : OK")
