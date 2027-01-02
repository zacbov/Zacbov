"""Assemble appareil/ en un seul fichier : installation/main.py"""
import base64, os, zlib
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

# Version automatique : si le code a changé depuis la dernière construction, on augmente le numéro.
import glob, re, zlib, json, os
_init = os.path.join(R, "appareil", "assistant", "__init__.py")
_src = zlib.crc32(b"".join(open(p, "rb").read().replace(b"\r\n", b"\n") for p in sorted(glob.glob(os.path.join(R, "appareil", "**", "*"), recursive=True))
                          if os.path.isfile(p) and p.endswith((".py", ".html")) and not p.endswith("__init__.py")))
_emp = os.path.join(R, "outils", "empreinte.json")
_avant = json.load(open(_emp)) if os.path.exists(_emp) else {}
_txt = open(_init, encoding="utf-8").read()
_v = re.search(r'VERSION = "(\d+)\.(\d+)"', _txt)
if _avant.get("src") not in (None, _src) and _avant.get("v") == _v[1] + "." + _v[2]:
    _txt = _txt.replace(_v[0], 'VERSION = "%s.%d"' % (_v[1], int(_v[2]) + 1))
    open(_init, "w", encoding="utf-8").write(_txt)
json.dump({"src": _src, "v": re.search(r'VERSION = "([\d.]+)"', _txt)[1]}, open(_emp, "w"))
A = os.path.join(R, "appareil")
fs = [os.path.relpath(os.path.join(d, f), A).replace(os.sep, "/") for d, _, x in os.walk(A) for f in x if not f.endswith(".pyc") and "__pycache__" not in d]
fs.sort(key=lambda n: (n == "main.py", n))
out = open(os.path.join(R, "outils", "installateur_modele.py"), encoding="utf-8").read().encode() + b"\n\n"
for n in fs:
    d = open(os.path.join(A, n), "rb").read()
    out += b"#@ %s %d %d\n" % (n.encode(), len(d), zlib.crc32(d))
    for i in range(0, len(d), 90): out += b"#=" + base64.b64encode(d[i:i+90]) + b"\n"
    out += b"#;\n"
out += b"#FIN\n"
os.makedirs(os.path.join(R, "installation"), exist_ok=True)
open(os.path.join(R, "installation", "main.py"), "wb").write(out)
print(len(fs), "fichiers,", len(out), "octets")
import json, re
v = re.search('"(.+)"', open(os.path.join(A, "assistant", "__init__.py")).read()).group(1)
json.dump({"version": v, "taille": len(out), "crc": zlib.crc32(out)}, open(os.path.join(R, "installation", "version.json"), "w"))
print("version", v)
