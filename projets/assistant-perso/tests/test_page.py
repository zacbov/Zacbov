"""Page de réglages dans un navigateur (Playwright, format téléphone)."""
import sys, os, time, tempfile, shutil, socket, threading, json
I = os.path.dirname(os.path.abspath(__file__)); D = tempfile.mkdtemp(); shutil.copytree(I + "/../appareil", D, dirs_exist_ok=True); os.chdir(D); sys.path[:0] = [I + "/faux", D]
time.ticks_ms = lambda: int(time.monotonic() * 1000); time.ticks_diff = lambda a, b: a - b; time.ticks_add = lambda a, b: a + b; time.sleep_ms = lambda m: 0
import gc; gc.mem_free = lambda: 0
from assistant import serveur, reglages, boutons, reseau
open("config.py", "w").write('WIFI_SSID="Maison"\nWIFI_PASSWORD="secret"\nREFRESH_MINUTES=20\n'); reglages.charger()
open("donnees.json", "w").write('{"t":0,"err":{"Agenda":"<b>réponse HTTP 404</b>"}}')
S = serveur.Serveur("123456", (3.9, 68)); s = socket.socket(); s.bind(("127.0.0.1", 0)); s.listen(5); U = "http://127.0.0.1:%d/" % s.getsockname()[1]
def boucle():
    while True:
        c, _ = s.accept(); c.settimeout(3)
        try: S.traiter(reseau.flux_de(c))
        except Exception as e: print("srv", repr(e))
        c.close()
threading.Thread(target=boucle, daemon=True).start()
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(args=["--no-proxy-server"]); x = b.new_context(**p.devices["Pixel 7"]); g = x.new_page(); errs = []; g.on("pageerror", lambda e: errs.append(str(e)))
    g.goto(U); g.wait_for_selector("#pcode:not([hidden])"); g.fill("#code", "123456"); g.click("text=Entrer"); g.wait_for_selector("#f:not([hidden])"); g.click("summary")
    assert g.input_value("#WIFI_SSID") == "Maison" and g.input_value("#WIFI_PASSWORD") == "" and g.input_value("#REFRESH_MINUTES") == "20"
    assert "<b>" in g.inner_text("#erreurs")
    boutons.compteur[1] = 2; g.wait_for_selector("#touches .on"); g.screenshot(path=os.environ.get("APERCUS", D) + "/10-page-telephone.png")
    assert g.evaluate("document.documentElement.scrollWidth<=innerWidth")
    g.route("**/geocoding-api*/**", lambda r: r.fulfill(json={"results": [{"name": "Lyon", "country": "France", "latitude": 45.75, "longitude": 4.85}]}, headers={"access-control-allow-origin": "*"}))
    g.fill("#ville", "lyon"); g.click("text=Chercher"); g.wait_for_selector("#choix:not([hidden])")
    assert g.evaluate("localStorage.getItem(\"tel\").length") == 24; g.click("label:has([value=mission])"); g.click("label:has([value=veille])"); g.screenshot(path=os.environ.get("APERCUS", D) + "/15-reglages-rapides.png"); g.fill("#CERVEAU_JETON", "abc"); g.check("#HORLOGE");
    g.set_input_files("#fic", {"name": "main.py", "mimeType": "text/x-python", "buffer": b"# maj\n" * 9000}); g.wait_for_function("envoi.textContent.startsWith('Reçu')")
    g.click("#barre button"); g.wait_for_selector("#info.ok", timeout=3000); time.sleep(.3); v = reglages.valeurs
    assert v["THEME"] == "mission" and v["MODE"] == "veille" and S.fini and v["WEATHER_CITY"] == "Lyon" and v["WEATHER_LAT"] == 45.75 and v["HORLOGE"] and v["CERVEAU_JETON"] == "abc" and v["WIFI_PASSWORD"] == "secret" and os.path.getsize("main.py") == 54000
    assert not errs, errs; print("page de réglages : OK")
