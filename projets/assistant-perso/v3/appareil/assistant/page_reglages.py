# page_reglages.py : écran des réglages (QR code) et messages. Séparé pour économiser la mémoire.
from . import ecran as e, qr


def message(titre, lignes):
    e.fb.fill(e.BLANC)
    e.fb.fill_rect(0, 0, 24, e.H, e.NOIR)
    e.texte(64, 120, titre, "titre")
    for i, l in enumerate(lignes):
        e.texte(64, 184 + 34 * i, l, "corps", maxi=710)


def _qr(x, y, texte, taille=7):
    for j, l in enumerate(qr.matrice(texte)):
        for i, v in enumerate(l):
            if v:
                e.fb.fill_rect(x + i * taille, y + j * taille, taille, taille, e.NOIR)


def dessiner(url, code, point_acces=None, raison="", wifi=""):
    e.fb.fill(e.BLANC)
    e.fb.fill_rect(0, 0, e.W, 70, e.NOIR)
    e.texte(30, 14, "Réglages", "titre", e.BLANC)
    e.texte(770, 26, "CODE " + code, "mono", e.BLANC, aligne="d")
    if point_acces:
        nom, mdp = point_acces
        if raison:
            e.texte(30, 84, raison, "ital", maxi=740)
        for x, t, q in ((90, "1. Rejoins mon Wi-Fi", "WIFI:T:WPA;S:%s;P:%s;;" % (nom, mdp)),
                        (490, "2. Ouvre la page", url + "?c=" + code)):
            e.texte(x, 122, t, "corps")
            _qr(x, 160, q)
        e.texte(90, 376, nom + " / " + mdp, "mono")
        e.texte(490, 376, url, "mono")
    else:
        _qr(60, 110, url + "?c=" + code, 9)
        e.texte(370, 130, "Scanne avec ton téléphone", "titre", maxi=410)
        e.texte(370, 186, "Il doit être sur le Wi-Fi « " + wifi + " ».", "corps", maxi=415)
        e.texte(370, 236, "Ou tape cette adresse :", "corps")
        e.texte(370, 270, url, "mono")
    e.texte(30, 430, "KEY1 long : quitter.   KEY2 long : passer par mon propre Wi-Fi.", "ital")
