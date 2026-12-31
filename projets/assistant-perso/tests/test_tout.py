"""Tests sur PC, sans la carte : python tests/test_tout.py  (numpy, pillow, opencv, python-dateutil)"""
import sys, os, time, tempfile, shutil, json, random, threading, socket, datetime as dt, zlib, io
ICI = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(ICI, "..")
D = tempfile.mkdtemp(); shutil.copytree(R + "/appareil", D, dirs_exist_ok=True); os.chdir(D)
sys.path[:0] = [ICI + "/faux", D]; os.environ["TZ"] = "UTC"; time.tzset()
vrai = time.time; T0 = [dt.datetime(2026, 12, 28, 9, 20, tzinfo=dt.timezone.utc).timestamp()]
time.time = lambda: T0[0]
time.ticks_ms = lambda: int(time.monotonic() * 1000); time.ticks_diff = lambda a, b: a - b; time.ticks_add = lambda a, b: a + b
time.sleep_ms = lambda m: None if m < 400 else time.sleep(m / 1000)
import machine, network, esp32, framebuf, gc; gc.mem_free = lambda: 0
from assistant import heure, ics, qr, reseau, reglages, donnees, ecran, pages, page_reglages, boutons, principal, serveur, carte, batterie
from assistant import extras, maj, pages_plus, themes, pixel
principal._oublier = lambda *n: None   # les tests gardent les modules pour les observer
SORTIE = os.environ.get("APERCUS", D); n_ok = 0
def ok(c, m):
    global n_ok
    assert c, m
    n_ok += 1
# --- heure
from zoneinfo import ZoneInfo
P = ZoneInfo("Europe/Paris"); E2 = dt.datetime(2000, 1, 1, tzinfo=dt.timezone.utc)
for n in range(0, 20000, 7):
    x = dt.date(2000, 1, 1) + dt.timedelta(n); ok(heure.date(n) == (x.year, x.month, x.day) and heure.jour(*heure.date(n)) == n and heure.jds(n) == x.weekday(), x)
for _ in range(5000):
    u = random.randrange(8 * 10**8, 10**9); x = E2 + dt.timedelta(seconds=u)
    ok(heure.decalage(u) == x.astimezone(P).utcoffset().total_seconds(), x)
ok(heure.lire_iso("2026-12-26T13:30:00.000Z")[1] == 870, "iso")
# --- récurrences comparées à dateutil
from dateutil.rrule import rrulestr
regles = ["FREQ=DAILY", "FREQ=DAILY;INTERVAL=3;COUNT=9", "FREQ=WEEKLY;BYDAY=MO,WE,FR", "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH;COUNT=7;WKST=MO",
 "FREQ=WEEKLY", "FREQ=WEEKLY;COUNT=5", "FREQ=WEEKLY;UNTIL=20261115T225959Z", "FREQ=MONTHLY", "FREQ=MONTHLY;BYDAY=2TU", "FREQ=MONTHLY;BYDAY=-1FR;COUNT=4",
 "FREQ=MONTHLY;BYMONTHDAY=15,-1", "FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=31", "FREQ=YEARLY", "FREQ=YEARLY;COUNT=2", "FREQ=YEARLY;BYMONTH=11;BYDAY=4TH", "FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"]
for reg in regles:
    for d0 in (dt.datetime(2026, 9, 1, 10), dt.datetime(2026, 10, 31, 10), dt.datetime(2026, 9, 10, 10)):
        att = set(rrulestr(reg.replace("225959Z", "225959"), dtstart=d0).between(d0, d0 + dt.timedelta(500), inc=True)) | {d0}
        # COUNT avec un DTSTART hors règle est indéfini par la norme : on ne compare que les cas cohérents
        if "COUNT" in reg and d0 not in set(rrulestr(reg, dtstart=d0)): continue
        att = {x.date() for x in att}; j0 = heure.jour(d0.year, d0.month, d0.day); rr = ics._regle(reg)
        a = {dt.date(*heure.date(j0 + k)) for k in range(501) if ics.tombe(j0, rr, j0 + k)}
        ok(a == att, (reg, d0, sorted(a ^ att)[:5]))
# --- fichier iCal complet
ICS = "\r\n".join("""BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
DTSTART;TZID=Europe/Paris:20260907T090000
DTEND;TZID=Europe/Paris:20260907T103000
RRULE:FREQ=WEEKLY;BYDAY=MO
EXDATE;TZID=Europe/Paris:20270104T090000
SUMMARY:TP Chimie\\, analytique très lon
 gue
BEGIN:VALARM
SUMMARY:Rappel
END:VALARM
END:VEVENT
BEGIN:VEVENT
UID:b
DTSTART:20261228T133000Z
DTEND:20261228T143000Z
SUMMARY:Réunion labo
LOCATION:Salle Houël
END:VEVENT
BEGIN:VEVENT
UID:c
DTSTART;VALUE=DATE:20261227
DTEND;VALUE=DATE:20261230
SUMMARY:Vacances
END:VEVENT
BEGIN:VEVENT
UID:d
DTSTART:20261201T080000Z
DTEND:20261201T090000Z
RRULE:FREQ=DAILY
SUMMARY:Point
END:VEVENT
BEGIN:VEVENT
UID:d
RECURRENCE-ID:20261228T080000Z
DTSTART:20261228T170000Z
DTEND:20261228T180000Z
SUMMARY:Point décalé
END:VEVENT
END:VCALENDAR""".split("\n")).encode()
J = heure.jour(2026, 12, 28); it = iter(ICS.split(b"\r\n")); evs = ics.lire(lambda: next(it, None), J, 7)
auj = [(e[1], e[2], e[3]) for e in evs if e[0] == J]
ok(auj == [(-1, 1440, "Vacances"), (540, 630, "TP Chimie, analytique très longue"), (870, 930, "Réunion labo"), (1080, 1140, "Point décalé")], auj)
ok([e[3] for e in evs if e[0] == J + 1] == ["Vacances", "Point"] and [e[3] for e in evs if e[0] == J + 2] == ["Point"], evs)
# --- QR relu par OpenCV
import cv2, numpy as np
for t in ("http://192.168.1.42/?c=482913", "WIFI:T:WPA;S:Assistant-eink;P:83920174;;", "a" * 53, "x"):
    m = np.kron(np.array([[0 if v else 255 for v in l] for l in qr.matrice(t)], np.uint8), np.ones((8, 8), np.uint8))
    ok(cv2.QRCodeDetector().detectAndDecode(cv2.copyMakeBorder(m, 40, 40, 40, 40, cv2.BORDER_CONSTANT, value=255))[0] == t, t)
# --- faux Google : redirection + réponse en morceaux
iso = lambda j, h, m=0: "2026-12-%02dT%02d:%02d:00.000Z" % (j, h, m)
EV = [("TP Chimie analytique", iso(28, 8), iso(28, 11), False, "Labo 33, Paris"), ("Déjeuner avec Élodie", iso(28, 11, 30), iso(28, 12, 30), False, ""), ("Réunion de labo : préparation du rapport annuel", iso(28, 13, 30), iso(28, 14, 30), False, "Salle Houël"),
 ("Course à pied", iso(28, 17, 30), iso(28, 18, 30), False, "Luxembourg"), ("Vaccin Shiva", iso(29, 9), iso(29, 9, 30), False, "Clinique du Parc"), ("Congés", iso(29, 23), "2027-01-01T23:00:00.000Z", True, ""), ("Réveillon", iso(31, 19), "2027-01-01T01:00:00.000Z", False, "")]
VER = {"version": "3.1", "taille": 0, "crc": 0}; NEUF = b"# nouvelle version" * 500
def brut(ch):
    """Fichiers du site, avec prise en charge de Range."""
    if "version.json" in ch: return json.dumps(VER).encode()
    if "installation/main.py" in ch: return NEUF
    if "progress.json" in ch: return b'{\n "total": 805,\n "fait": 503,\n "reste": 302,\n "done": [' + b'{"slug":"x"},' * 500
    if "/actions/runs" in ch:
        mal = "Anecdotes" in ch
        return json.dumps({"total_count": 9, "workflow_runs": [{"id": i, "name": "N", "path": "p", "run_number": i, "event": "schedule", "display_title": ["Planificateur autonome", 'Dit "bonjour", oui', "Génération des storyboards", "D", "E"][i], "status": "completed" if i else "in_progress", "conclusion": None if not i else "failure" if mal and i == 2 else "success", "workflow_id": 1, "pull_requests": [], "created_at": "2026-12-%02dT0%d:12:00Z" % (28 - i // 2, 8 - i), "actor": {"login": "z" * 3000}} for i in range(5)]}, separators=(",", ":"), ensure_ascii=False).encode()
    if "/contenu/" in ch:
        p = R + "/contenu/" + ch.split("/contenu/")[1]
        return open(p, "rb").read() if os.path.exists(p) else b""   # fichier absent
def rep(ch):
    if "cal_list" in ch: return {"ok": "token=je%26ton" in ch, "error": "Jeton invalide", "events": [dict(id="x", title=a, start=b, end=c, allDay=d, location=l, description="é" * 300) for a, b, c, d, l in EV]}
    if "todo_list" in ch: return {"ok": True, "rows": [{"ID": "1", "Tâche": "Rendre le rapport de stage", "Statut": "À faire", "Échéance": "2026-12-28", "Priorité": "Haute"}, {"Tâche": "Appeler la banque", "Statut": "À faire", "Échéance": "", "Priorité": "Normale"}, {"Tâche": "Fini", "Statut": "Fait"}, {"Tâche": "Imprimer un support pour l'écran", "Statut": "À faire", "Échéance": "2027-01-03", "Priorité": "Basse"}, {"Tâche": "Acheter du café", "Statut": "À faire", "Échéance": "2026-12-20", "Priorité": "Normale"}]}
    if "periode" in ch: return {"items": ["Yaourts nature périmé depuis 2 jours", "Lait demi-écrémé périme aujourd’hui", "Crème fraîche d'Isigny périme demain", "Saumon fumé périme dans 4 jours"]}
    js = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]
    return {"current": {"temperature_2m": 4.6, "weather_code": 2}, "daily": {"time": js, "weather_code": [2, 61, 71, 3, 0, 45, 95], "temperature_2m_min": [1.2, 3, -2.6, -1, 0, 2, 5], "temperature_2m_max": [7.8, 9, 1, 3, 4, 6, 11], "precipitation_probability_max": [60, 90, 70, 10, 0, 5, 95], "sunrise": [j + "T08:44" for j in js], "sunset": [j + "T17:01" for j in js]}, "hourly": {"precipitation_probability": [0] * 17 + [60] * 7 + [0] * 144}}
def faux(s):
    while True:
        c, _ = s.accept(); f = c.makefile("rwb"); ch = f.readline().decode().split()[1]
        pl = None
        while True:
            l = f.readline().strip()
            if not l: break
            if l.lower().startswith(b"range: bytes="): pl = [int(v) for v in l[13:].split(b"-")]
        b = brut(ch)
        if b is not None:
            code = 206 if pl else 200
            if pl: b = b[pl[0]:pl[1] + 1]
            f.write(b"HTTP/1.1 %d OK\r\nContent-Length: %d\r\n\r\n" % (code, len(b)) + b); f.flush(); f.close(); c.close(); continue
        if ch.startswith("/exec"): f.write(b"HTTP/1.1 302 Found\r\nLocation: /suite" + ch[5:].encode() + b"\r\n\r\n")
        else:
            b = json.dumps(rep(ch), ensure_ascii=False).encode(); f.write(b"HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n")
            for i in range(0, len(b), 777): f.write(b"%x\r\n" % len(b[i:i+777]) + b[i:i+777] + b"\r\n")
            f.write(b"0\r\n\r\n")
        f.flush(); f.close(); c.close()
s = socket.socket(); s.bind(("127.0.0.1", 0)); s.listen(9); PORT = s.getsockname()[1]; threading.Thread(target=faux, args=(s,), daemon=True).start()
B = "http://127.0.0.1:%d" % PORT; ouvrir = reseau.ouvrir
def _ouvre(u, plage=None):
    for h in ("https://api.open-meteo.com", "https://api.github.com", "https://raw.githubusercontent.com", "https://zacbov.github.io"): u = u.replace(h, B)
    return ouvrir(u, plage)
reseau.ouvrir = _ouvre
open("config.py", "w").write('WIFI_SSID="Maison"\nWIFI_PASSWORD="secret"\nTZ_OFFSET_H=2\nPIN_BTN_UP=1\nREFRESH_MINUTES=15\n')
reglages.enregistrer({"CERVEAU_URL": B + "/exec", "CERVEAU_JETON": "je&ton", "GARDE_MANGER_URL": B + "/exec", "REFRESH_MINUTES": "30"})
r = reglages.valeurs; ok(r["WIFI_SSID"] == "Maison" and r["REFRESH_MINUTES"] == 30, r)
ok(reglages.publics()["WIFI_PASSWORD"] is True and "secret" not in json.dumps(reglages.publics()), "secret")
# --- cycle complet
from PIL import Image
def photo(nom):
    Image.frombytes("1", (800, 480), bytes(ecran.tampon)).save(os.path.join(SORTIE, nom + ".png"))
principal.EVEIL_DEMARRAGE_S = principal.EVEIL_BOUTON_S = 0
def vie(cause=machine.DEEPSLEEP_RESET, reveil=()):
    """Un réveil complet, jusqu'au sommeil ; retourne (secondes de sommeil, commandes envoyées à l'écran)."""
    machine.cause, machine.reveil = cause, reveil; machine.journal.clear(); boutons._pins.clear(); principal.etat.update(p=0, n=0, s=0, m=0, g=0, v=-1, c=0, t=0, np=0, pa=-1, px=-1, q=0, im=None)
    try: principal.demarrer()
    except machine.Dodo as e: return e.args[0] / 1000, [c[0] for c in machine.journal]
    except machine.Reset: return "reset", None
dodo, cmds = vie(machine.PWRON_RESET); photo("1-aujourdhui")
d = donnees.charger(); ok(d["err"] == {}, d["err"]); ok(len(d["ev"]) == 7 + 2 + 1, [x[:4] for x in d["ev"]])
ok(cmds.count(0x12) == 1 and cmds[-1] == 7 and [len(c[1]) for c in machine.journal if c[0] in (0x10, 0x13)] == [48000] * 2, cmds)
a, b = [c[1] for c in machine.journal if c[0] in (0x10, 0x13)]; ok(bytes(a) == bytes(x ^ 255 for x in b), "polarité")
ok(esp32.arme == [2, 3, 5], esp32.arme); ok(dodo == 1800, dodo)
principal.est_nuit(r, 0)
for br, nom, p in ((3, "2-semaine", 1), (3, "3-listes", 2), (3, "14-citation", 3), (3, "15-photo", 4), (3, "10-plante", 5), (3, "11-suite", 6), (3, "12-affiche", 7), (3, "13-ateliers", 8), (3, None, 9), (3, "4-appareil", 10), (3, None, 0), (5, None, 10)):
    x, cmds = vie(reveil=(br,)); ok(json.loads(machine.mem)["p"] == p, (nom, machine.mem)); ok(0x12 in cmds, "affiché")
    if nom: photo(nom)
vie(reveil=(3,)); ok(json.loads(machine.mem)["p"] == 0, "retour")
# réveil sans synchro à la fin d'un événement
T0[0] += 1200; x, _ = vie(); ok(abs(x - 600) <= 5, x)
T0[0] += 600; x, _ = vie(); ok(json.loads(machine.mem)["s"] == heure.utc(), "synchro")
# changement de page : la page préparée d'avance part sans dessin, en mode fluide
def suivre(reveil):
    machine.cause, machine.reveil = machine.DEEPSLEEP_RESET, reveil; machine.journal.clear(); boutons._pins.clear()
    try: principal.demarrer()
    except machine.Dodo as e: return [q[0] for q in machine.journal]
vie(); e0 = dict(principal.etat); ok(e0["c"] == 1 | 2 | 1 << e0["np"] - 1, bin(e0["c"]))
dess = []; vrai_ds = pages.dessiner; pages.dessiner = lambda *a: (dess.append(a[1]), vrai_ds(*a)); avant = open("page0.bin", "rb").read(); page1 = open("page1.bin", "rb").read()
cm = suivre((3,)); im = [bytes(q[1]) for q in machine.journal if q[0] in (0x10, 0x13)]
ok(not dess and 0x91 in cm and im == [avant, page1], (dess, cm)); ok(principal.etat["im"] == "page1.bin", "im")
for k in range(12): cm = suivre((3,))
ok(principal.etat["q"] < 12, principal.etat); principal.etat["p"] = principal.etat["px"] - 1; machine.mem = json.dumps(principal.etat).encode()
cm = suivre((3,)); ok(cm.count(0x12) == 1 + pixel.IMAGES, cm.count(0x12)); pages.dessiner = vrai_ds; photo("14-pixel")
# une page préparée est identique à une page dessinée sur le moment
vie(); g1 = open("page1.bin", "rb").read(); principal.etat["c"] = 0; machine.mem = json.dumps(principal.etat).encode(); suivre((3,)); ok(open("page1.bin", "rb").read() == g1, "identique")
# veille : une fois par jour, sans doublon si l'horloge dérive
reglages.enregistrer({"MODE": "veille", "VEILLE_HEURE": 4}); t_ = T0[0]
x, _ = vie(); ok(abs(x - (24 + 4 - heure.local() % 86400 / 3600) * 3600) < 20, x)
T0[0] += x - 200; x, _ = vie(); ok(86400 < x < 86800, x); T0[0] = t_
principal.etat["s"] = heure.utc() - 90000; ok(principal.synchro_due(r, heure.utc(), 240) and principal.synchro_due(r, heure.utc(), 900), "veille")
vrai_long = boutons._long; boutons._long = lambda i: i == 2; time.sleep = lambda q: None; vie(reveil=(5,)); ok(r["MODE"] == "normal", r["MODE"]); boutons._long = vrai_long
reglages.enregistrer({"MODE": "eco"}); x, _ = vie(); ok(x == 7200, x); reglages.enregistrer({"MODE": "n'importe quoi"}); ok(r["MODE"] == "eco", r["MODE"]); reglages.enregistrer({"MODE": "normal"})
# horloge : rafraîchissement partiel, ancienne image puis nouvelle
reglages.enregistrer({"HORLOGE": True}); vie(machine.PWRON_RESET); avant = bytes(ecran.tampon); T0[0] += 60; x, cmds = vie(); photo("5-horloge")
im = [bytes(c[1]) for c in machine.journal if c[0] in (0x10, 0x13)]; ok(0x91 in cmds and im[0] == avant and im[1] == bytes(ecran.tampon) and im[0] != im[1], cmds); ok(x <= 60, x)
reglages.enregistrer({"HORLOGE": False})
# les 6 premiers essais de mémoire : reprise à vide, puis abandon si ça recommence
vrai_d = pages.dessiner
def plein(*a): raise MemoryError
machine.mem = b""; principal.etat.update(p=0, n=0, s=0, m=0, g=0); pages.dessiner = plein; x, _ = vie(machine.PWRON_RESET); ok(x == 0.1 and json.loads(machine.mem)["m"] == 1, x)
pages.dessiner = vrai_d; x, cmds = vie(); ok(x > 1 and 0x12 in cmds and json.loads(machine.mem)["m"] == 0, x)
machine.mem = b""; pages.dessiner = plein; vie(machine.PWRON_RESET)
try: vie(); ok(False, "boucle")
except MemoryError: ok(True, "")
pages.dessiner = vrai_d; vie(machine.PWRON_RESET)
# KEY1 long : redémarre à vide puis ouvre les réglages
lance = []; vrai_l = serveur.lancer; serveur.lancer = lambda r, b: lance.append(1); vrai_long = boutons._long; boutons._long = lambda i: True
x, _ = vie(reveil=(2,)); ok(x == 0.1 and json.loads(machine.mem)["g"] == 1 and not lance, x); boutons._long = vrai_long
x, _ = vie(); ok(x == "reset" and lance == [1], x); serveur.lancer = vrai_l; vie(machine.PWRON_RESET)
# polices : seul l'index reste en mémoire, et chaque dessin tient dans le petit tampon
ids = [ecran.Police(f[:-3]) for f in os.listdir("assistant/polices")]; ok(sum(len(p.index) for p in ids) < 14000, "index")
import struct
for p in ids: ok(max((struct.unpack_from("<HBBI", p.index, i * 8)[1] + 7) // 8 * p.h for i in range(p.n)) <= 8192, "glyphe")
# nuit, passage de minuit, Wi-Fi coupé, bouton coincé, batterie vide
L = heure.local(); m0 = L - L % 86400; principal.etat["s"] = heure.utc()
ok(principal.sommeil_s(r, {}, 0, m0 + 23 * 3600 + 1800) == 1805 and principal.sommeil_s(r, {}, 0, m0 + 3600) == 5 * 3600, "nuit")
network.marche = False; mono = time.ticks_ms; h = [0]
def rapide(): h[0] += 500; return h[0]
time.ticks_ms = rapide; vie(machine.PWRON_RESET); photo("6-hors-ligne"); d = donnees.charger(); ok("introuvable" in d["err"]["Wi-Fi"] and d["ev"], d["err"])
network.marche = True; machine.niveaux[5] = 0; vie(); ok(esp32.arme == [2, 3], esp32.arme); machine.niveaux[5] = 1
machine.tension = 1.6; x, _ = vie(); ok(x == 21600, x); machine.tension = 1.95; time.ticks_ms = mono
# écran muet : erreur claire, pas de blocage
machine.niveaux[4] = 0; time.ticks_ms = rapide
try: ecran.afficher(); ok(False, "devait échouer")
except ecran.EcranMuet: ok(True, "")
machine.niveaux[4] = 1; time.ticks_ms = mono
# rotation
ecran.fb.fill(1); ecran.fb.pixel(3, 5, 0); ecran.retourner = True; ecran._orienter(); q = ecran.fb.arr(); ok(q[474, 796] == 0 and (q == 0).sum() == 1, "rotation"); ecran.retourner = False
# sans rien de configuré + texte difficile
c = {"d": {"t": 0, "err": {}}, "r": r, "jour": J, "mn": 600, "ok": True, "bat": (0, None), "fige": False}
pages.dessiner(c, 0); photo("7-premier-jour")
c["d"] = {"t": heure.utc(), "ev": [[J, 600, 700, "🎉 " + "Très long titre d'événement œuvre " * 3, "Bâtiment extrêmement éloigné"]] * 12, "todo": [[1, J, "x" * 80]] * 20, "gm": ["Truc"] * 20, "err": {"Agenda": "e" * 90}}
for p in range(5): pages.dessiner(c, p)
# les designs supportent le vide, l'excès et la veille
for th in ("mission", "suisse", "bento"):
    for dd in ({"t": 0, "err": {}}, c["d"], dict(c["d"], ev=[[J, -1, 1440, "Congés", ""]], meteo=donnees.charger().get("meteo"))):
        for fg in (False, True): pages.dessiner(dict(c, d=dd, fige=fg, r=dict(r, THEME=th)), 0)
for tps in (0, 2, 3, 48, 61, 71, 95):
    for mn in (600, 1300):
        pixel.preparer(dict(c, mn=mn, d={"meteo": dict(donnees.charger()["meteo"], code=tps)}))
        for i in range(pixel.IMAGES): pixel.dessiner(i)
# les 805 plantes tiennent dans leurs deux pages
b = open(R + "/contenu/plantes.bin", "rb").read(); nb, tl = map(int, b[:32].split()); court = 0
ok(nb == 805 and len(b) == 32 + nb * tl, "plantes")
vraies = ecran.texte; ecran.texte = lambda *a, **k: 0; perdu = []
vraic = pages_plus._colonnes
def espion(l, *a):
    q = vraic(l, *a); espion.reste = q; return q
pages_plus._colonnes = espion; larg = {}
_l = ecran.largeur
def rapide_l(s, n):
    k = (s, n)
    if k not in larg: larg[k] = _l(s, n)
    return larg[k]
ecran.largeur = rapide_l
for i in range(nb):
    p = json.loads(b[32 + i * tl:32 + (i + 1) * tl]); cc = dict(c, d={"pl": p})
    if pages_plus.a_une_suite(p):
        pages_plus.suite(cc)
        if espion.reste: perdu.append((p["n"], len(espion.reste)))
    else:
        court += 1; pages_plus.plante(cc)
        if espion.reste: perdu.append((p["n"], "p1"))
ecran.texte = vraies; ecran.largeur = _l; pages_plus._colonnes = vraic
print("plantes sur une page :", court); ok(not perdu, perdu[:9])
# affiche de nuit
reglages.enregistrer({"HORLOGE": False}); t_ = T0[0]; T0[0] = dt.datetime(2026, 12, 28, 22, 30, tzinfo=dt.timezone.utc).timestamp(); vie()
ok(open(principal.etat["im"], "rb").read() == open("planche.bin", "rb").read() and not principal.etat["c"] & 1, "nuit"); T0[0] = t_
# mises à jour : rien si même version, installation si plus récente, refus si abîmée
os.chdir(D); garde = open("main.py", "rb").read(); ok(maj.verifier(r) is False, "même version")
VER.update(version="3.10", taille=len(NEUF), crc=1)
try: maj.verifier(r); ok(False, "crc")
except ValueError: ok(open("main.py", "rb").read() == garde and not os.path.exists("envoi.tmp"), "crc")
VER["crc"] = zlib.crc32(NEUF); x, _ = vie(reveil=(2,)); ok(x == "reset" and open("main.py", "rb").read() == NEUF, x); open("main.py", "wb").write(garde)
VER["version"] = "2.9"; ok(maj.verifier(r) is False, "ancienne"); ok(maj.verifier(r, True) is True, "secours"); open("main.py", "wb").write(garde); VER["version"] = "3.1"
page_reglages.dessiner("http://192.168.4.1/", "482913", ("Assistant-eink", "83920174"), "Wi-Fi « SFR » introuvable (2,4 GHz requis)"); photo("8-reglages-wifi-perso")
page_reglages.dessiner("http://192.168.1.42/", "482913", wifi="Maison"); photo("9-reglages")
g = cv2.imread(os.path.join(SORTIE, "9-reglages.png"), 0); ok(cv2.QRCodeDetector().detectAndDecode(g)[0] == "http://192.168.1.42/?c=482913", "QR sur l'écran")
ok(not framebuf.FrameBuffer.hors, framebuf.FrameBuffer.hors[:5])
# --- serveur
class F(io.BytesIO):
    pass
def req(srv, m, ch, corps=b""):
    e, s2 = io.BytesIO(("%s %s HTTP/1.1\r\nContent-Length: %d\r\n\r\n" % (m, ch, len(corps))).encode() + corps), io.BytesIO()
    e.write = s2.write; 
    class X: readline = staticmethod(e.readline); read = staticmethod(e.read); write = staticmethod(s2.write)
    srv.traiter(X); return int(s2.getvalue().split()[1]), s2.getvalue().split(b"\r\n\r\n", 1)[1]
srv = serveur.Serveur("123456", (4.0, 82))
j = json.loads(req(srv, "GET", "/api/etat?c=123456")[1])["tel"]; ok(len(j) == 24 and req(srv, "GET", "/api/etat?c=" + j)[0] == 200 and req(srv, "GET", "/api/etat?c=")[0] == 403, "téléphone"); srv.faux = 0
req(srv, "POST", "/api/reglages?c=123456", b'{"TEL":"pirate"}'); ok(reglages.valeurs["TEL"] == j, "clé protégée")
ok(req(srv, "GET", "/")[1].startswith(b"<!DOCTYPE"), "page"); ok(req(srv, "GET", "/api/etat?c=0")[0] == 403, "code")
st, b = req(srv, "GET", "/api/etat?c=123456"); ok(st == 200 and b"secret" not in b and b"je&ton" not in b, b)
ok(req(srv, "POST", "/api/reglages?c=123456", b'{"WIFI_PASSWORD":"","CERVEAU_JETON":"-","NUIT_FIN":"7","PIRATE":1}')[0] == 200, "post")
ok(r["WIFI_PASSWORD"] == "secret" and r["CERVEAU_JETON"] == "" and r["NUIT_FIN"] == 7 and "PIRATE" not in r, r)
for mauvais in ("../x", "/x", "a/../../x", "", "a%00"): ok(req(srv, "POST", "/api/fichier?c=123456&nom=" + mauvais, b"x")[0] == 400, mauvais)
ok(req(srv, "POST", "/api/fichier?c=123456&nom=essai/a.txt", b"abc" * 3000)[0] == 200 and os.path.getsize("essai/a.txt") == 9000, "envoi")
for _ in range(10): req(srv, "GET", "/api/etat?c=9")
ok(srv.fini, "blocage après 10 codes faux")
# --- installateur : complet, tronqué, abîmé
src = open(R + "/installation/main.py", "rb").read()
def installe(data):
    d2 = tempfile.mkdtemp(); os.chdir(d2); open("main.py", "wb").write(data); open("config.py", "w").write("MOI=1")
    sys.print_exception = lambda e, f=None: None
    try: exec(compile(data, "main.py", "exec"), {"__name__": "__main__"})
    except machine.Reset: return d2, True
    return d2, False
import ubinascii_ as _u; sys.modules["ubinascii"] = _u
d2, fait = installe(src); ok(fait, "installation")
for a, _, fs in os.walk(R + "/appareil"):
    if "__pycache__" in a: continue
    for f in fs: rel = os.path.relpath(os.path.join(a, f), R + "/appareil"); ok(open(os.path.join(a, f), "rb").read() == open(os.path.join(d2, rel), "rb").read(), rel)
ok(open(d2 + "/config.py").read() == "MOI=1", "config intact")
ok(not installe(src[:100000])[1] and open("main.py", "rb").read() == src[:100000], "tronqué")
i = src.index(b"#=", 60000) + 9; ok(not installe(src[:i] + (b"A" if src[i:i+1] != b"A" else b"B") + src[i+1:])[1] and not os.path.exists("assistant/pages.py"), "abîmé")
# --- envoi USB contre une fausse carte en « raw REPL »
sys.path.insert(0, R + "/installation"); import envoyer_usb, contextlib
d3 = tempfile.mkdtemp(); os.chdir(d3); open("main.py", "w").write("vieux")
class Port:
    def __init__(s): s.out, s.buf, s.raw, s.env = b"", b"", False, {}
    def reset_input_buffer(s): s.out = b""
    def read(s, n): r, s.out = s.out[:n], s.out[n:]; return r
    def write(s, d):
        for c in d:
            c = bytes([c])
            if c == b"\x01": s.raw, s.buf = True, b""; s.out += b"raw REPL; CTRL-B to exit\r\n>"
            elif c == b"\x03": s.buf = b""
            elif c == b"\x04" and s.raw:
                o, e = io.StringIO(), ""
                try:
                    with contextlib.redirect_stdout(o): exec(s.buf.decode(), s.env)
                except Exception as x: e = repr(x)
                s.out += b"OK" + o.getvalue().encode() + b"\x04" + e.encode() + b"\x04>"; s.buf = b""
            else: s.buf += c
        return len(d)
t = vrai(); time.time = vrai; envoyer_usb.envoyer(envoyer_usb.Carte(Port()), src, lambda *a, **k: None); ok(open("main.py", "rb").read() == src, "USB")
open("reglages.json", "w").write('{"NUIT_FIN": 7}'); rq = iter(["Maison é'1", "", "", "-", "https://x/private-1/basic.ics", ""]); envoyer_usb.regler(envoyer_usb.Carte(Port()), envoyer_usb.questionner(lambda q: next(rq)))
import memoire
open("config.py", "wb").write(b"A=1\n" * 400); g = memoire.sauvegarder(envoyer_usb.Carte(Port())); ok(g["config.py"] == b"A=1\n" * 400 and "reglages.json" in g, "sauvegarde")
c_ = envoyer_usb.Carte(Port()); c_.entrer(); memoire.ecrire(c_, "copie.py", g["config.py"]); ok(open("copie.py", "rb").read() == g["config.py"], "restauration")
ok(memoire.memoire_ok("Chip is ESP32-S3\nFeatures: WiFi, BLE, Embedded PSRAM 8MB (AP_3v3)") and not memoire.memoire_ok("ESP32-S3 Embedded PSRAM 2MB") and not memoire.memoire_ok("ESP32-S3"), "puce")
ok(json.load(open("reglages.json")) == {"NUIT_FIN": 7, "WIFI_SSID": "Maison é'1", "CERVEAU_JETON": "", "GCAL_ICS_URL": "https://x/private-1/basic.ics"}, "réglages USB")
os.chdir(D)
import subprocess
o = subprocess.run([sys.executable, "-c", """import sys,time;sys.path[:0]=[%r,%r]
import gc;gc.mem_free=lambda:0
from assistant import principal as p, pages, donnees, reseau
a=pages;p._oublier('pages','donnees','reseau');assert 'assistant.pages' not in sys.modules
from assistant import pages;assert pages is not a and pages.dessiner;print('ok')""" % (ICI + "/faux", D)], capture_output=True, text=True); ok(o.stdout.strip() == "ok", o.stderr)
print(n_ok, "vérifications réussies")
