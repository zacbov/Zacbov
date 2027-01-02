# Icônes 20 x 20 de la barre du bas. coul = trait, fond = couleur derrière.
from . import ecran as e


def icone(nom, x, y, c, fond):
    f = e.fb
    R, P, L, O = f.rect, f.fill_rect, f.line, f.ellipse
    if nom == "JOUR":                        # horloge
        O(x + 10, y + 10, 10, 10, c)
        L(x + 10, y + 4, x + 10, y + 10, c)
        L(x + 10, y + 10, x + 15, y + 12, c)
    elif nom == "SEMAINE":                   # soleil et nuage
        O(x + 13, y + 6, 4, 4, c)
        for a, b in ((13, 0), (19, 2), (20, 8)):
            P(x + a - 1, y + b, 2, 2, c)
        O(x + 6, y + 14, 5, 5, c, True)
        O(x + 12, y + 13, 6, 6, c, True)
        P(x + 5, y + 14, 12, 6, c)
    elif nom in ("FRIGO", "LISTES"):         # panier
        L(x + 4, y + 8, x + 9, y + 1, c)
        L(x + 16, y + 8, x + 11, y + 1, c)
        R(x, y + 8, 20, 4, c)
        R(x + 3, y + 12, 14, 8, c)
        L(x + 8, y + 12, x + 8, y + 19, c)
        L(x + 12, y + 12, x + 12, y + 19, c)
    elif nom == "TRAFIC":                    # train
        R(x + 3, y, 14, 16, c)
        P(x + 5, y + 3, 10, 5, c)
        P(x + 5, y + 11, 3, 3, c)
        P(x + 12, y + 11, 3, 3, c)
        L(x + 6, y + 16, x + 2, y + 20, c)
        L(x + 13, y + 16, x + 17, y + 20, c)
    elif nom == "PHOTO":                     # appareil
        R(x, y + 5, 20, 14, c)
        P(x + 6, y + 2, 8, 3, c)
        O(x + 10, y + 12, 4, 4, c)
    elif nom == "PLANTE":                    # feuille
        O(x + 11, y + 8, 8, 6, c, True)
        L(x + 2, y + 19, x + 16, y + 4, c)
        L(x + 7, y + 14, x + 16, y + 5, fond)
    elif nom == "+":                         # suite
        P(x + 8, y + 3, 4, 14, c)
        P(x + 3, y + 8, 14, 4, c)
    elif nom == "AFFICHE":                   # poster
        R(x + 3, y, 14, 20, c)
        O(x + 12, y + 6, 2, 2, c, True)
        L(x + 3, y + 16, x + 8, y + 10, c)
        L(x + 8, y + 10, x + 16, y + 17, c)
    elif nom == "ATELIERS":                  # marteau
        P(x + 3, y + 1, 14, 6, c)
        P(x + 8, y + 7, 4, 13, c)
    elif nom == "PIXEL":                     # patte de chat
        O(x + 10, y + 14, 6, 5, c, True)
        for a, b in ((2, 8), (7, 3), (13, 3), (18, 8)):
            O(x + a, y + b, 2, 3, c, True)
    else:                                    # ÉTAT : engrenage
        for a, b in ((8, 0), (8, 16), (0, 8), (16, 8), (2, 2), (14, 2), (2, 14), (14, 14)):
            P(x + a, y + b, 4, 4, c)
        O(x + 10, y + 10, 7, 7, c, True)
        O(x + 10, y + 10, 3, 3, fond, True)
