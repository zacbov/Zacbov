# reglages.py : réglages = valeurs ci-dessous, puis ton config.py, puis la page web.
# La page web (appui long sur KEY1) écrit reglages.json, qui l'emporte toujours.
import json

FICHIER = "reglages.json"

DEFAUTS = {
    "WIFI_SSID": "",
    "WIFI_PASSWORD": "",
    "WEATHER_LAT": 48.8443,
    "WEATHER_LON": 2.3332,
    "WEATHER_CITY": "Paris",
    "CERVEAU_URL": "",         # Apps Script du Cerveau (.../exec) : agenda + tâches
    "CERVEAU_JETON": "",
    "GCAL_ICS_URL": "",        # secours si le Cerveau n'est pas renseigné
    "GARDE_MANGER_URL": "",    # Apps Script du Garde-Manger (.../exec)
    "REFRESH_MINUTES": 30,     # 10 à 240 : plus c'est long, plus la batterie dure
    "HORLOGE": False,          # True : heure à la minute, mais batterie bien plus courte
    "NUIT_DEBUT": 23,          # pas de Wi-Fi entre ces deux heures ; égales = pas de nuit
    "NUIT_FIN": 6,
    "TRAFIC_URL": "",          # Apps Script du trafic (.../exec) ; vide = pas de page
    "CASE1": "date", "CASE2": "meteo", "CASE3": "soleil",    # accueil Bento : widget de chaque case
    "CASE4": "agenda", "CASE5": "frigo", "CASE6": "pluie",
    "PHOTO_MODE": "plein",     # plein ou carre (carré à droite, panneau à gauche)
    "PHOTO_PANNEAU": "heure",  # heure, meteo ou citation
    "GRILLE": "6",             # accueil Bento : 4, 6 ou 7 cases
    "CASE7": "piece",          # 4e case du haut (grille 7)
    "DEPART": True,            # écran « prêt à partir » en semaine
    "DEPART_DEBUT": "07:30", "DEPART_FIN": "08:00",
    "PAGES": "",               # pages affichées, dans l'ordre (vide = toutes)
    "TOUR_PAGES": "TRAFIC,JOUR,PHOTO",
    "TOUR_S": 10,              # secondes par écran pendant le tour (5 à 60)
    "PHOTO_SOURCE": "github",  # github ou tel (envoyée depuis le téléphone)
    "TOUR": False,             # True : une fois par heure (hors nuit), fait défiler quelques écrans
    "PLANTES": True,           # pages « Plante » et « Affiche »
    "AFFICHE_NUIT": True,      # l'affiche s'installe seule pendant la nuit
    "ATELIERS": "zacbov/workplace,zacbov/Anecdotes",   # dépôts publics suivis ; vide = pas de page
    "MAJ_AUTO": True,          # installe seul les nouvelles versions publiées sur SITE
    "SITE": "https://zacbov.github.io/Zacbov/projets/assistant-perso/",
    "MODE": "normal",          # normal, eco (toutes les 2 h) ou veille (une fois par jour)
    "VEILLE_HEURE": 4,         # heure de la mise à jour quotidienne en mode veille
    "THEME": "editorial",      # editorial, mission, suisse ou bento
    "FLUIDE": True,            # changement de page sans clignotement (parfois de légères traces)
    "TEL": "",                 # clé du téléphone déjà associé, créée toute seule
    "RETOURNER": False,        # True : image tournée de 180 degrés
    "INVERSER": False,         # True : échange le noir et le blanc
}
_PETITS = ("date", "meteo", "soleil", "pluie", "frigo", "taches", "trafic", "citation", "piece", "vide")
CHOIX = {"GRILLE": ("4", "6", "7"), "PHOTO_SOURCE": ("github", "tel"), "CASE7": _PETITS,
         "PHOTO_MODE": ("plein", "carre"), "PHOTO_PANNEAU": ("heure", "meteo", "citation"),
         "CASE4": ("agenda", "taches", "trafic", "citation", "vide"),
         "CASE1": _PETITS, "CASE2": _PETITS, "CASE3": _PETITS, "CASE5": _PETITS, "CASE6": _PETITS,
         "MODE": ("normal", "eco", "veille"), "THEME": ("editorial", "mission", "suisse", "bento")}
SECRETS = ("TEL", "WIFI_PASSWORD", "CERVEAU_JETON", "CERVEAU_URL", "GCAL_ICS_URL", "GARDE_MANGER_URL", "TRAFIC_URL")

valeurs = {}


def _convertir(cle, v):
    """Ramène une valeur au type attendu ; None si elle est inutilisable."""
    d = DEFAUTS[cle]
    try:
        if isinstance(d, bool):
            return v if isinstance(v, bool) else str(v).lower() in ("1", "true", "on", "oui")
        if isinstance(d, float):
            v = float(v)
            return v if -180 <= v <= 180 else None
        if isinstance(d, int):
            v = int(v)
            if cle == "REFRESH_MINUTES":
                return max(10, min(240, v))
            return max(0, min(23, v))
        if cle in CHOIX:
            return v if v in CHOIX[cle] else None
        return str(v).strip() if cle != "WIFI_PASSWORD" else str(v)
    except (ValueError, TypeError):
        return None


def charger():
    valeurs.clear()
    valeurs.update(DEFAUTS)
    try:
        import config
        for c in DEFAUTS:
            if hasattr(config, c):
                v = _convertir(c, getattr(config, c))
                if v is not None:
                    valeurs[c] = v
    except Exception as e:
        print("[reglages] config.py ignoré :", e)
    try:
        with open(FICHIER) as f:
            for c, v in json.load(f).items():
                if c in DEFAUTS:
                    v = _convertir(c, v)
                    if v is not None:
                        valeurs[c] = v
    except (OSError, ValueError):
        pass
    for exemple in ("TON_SSID", "XXXX"):     # valeurs d'exemple jamais remplies
        for c in ("WIFI_SSID", "GCAL_ICS_URL"):
            if exemple in valeurs[c]:
                valeurs[c] = ""
    return valeurs


def enregistrer(nouveaux):
    """Fusionne et enregistre. Un secret vide signifie « ne pas changer », « - » l'efface."""
    try:
        with open(FICHIER) as f:
            j = json.load(f)
    except (OSError, ValueError):
        j = {}
    for c, v in nouveaux.items():
        if c not in DEFAUTS:
            continue
        if c in SECRETS:
            if v == "":
                continue
            if v == "-":
                v = ""
        v = _convertir(c, v)
        if v is not None:
            j[c] = v
    with open(FICHIER, "w") as f:
        json.dump(j, f)
    charger()


def publics():
    """Pour la page web : les secrets ne ressortent jamais, on dit seulement s'ils existent."""
    return {c: (bool(v) if c in SECRETS else v) for c, v in valeurs.items()}
