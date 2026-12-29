# Matières peintes par le calcul : dos de livres reliés (couleur + relief) et acajou ciré. Rien n'est repris d'une photo.
#   python3 cuisson/textures.py   →   client/matieres/{livres_c,livres_n,acajou_c,acajou_n}.webp
import numpy as np, os, io
from scipy.ndimage import gaussian_filter as flou, map_coordinates, distance_transform_edt
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
ici = os.path.dirname(os.path.abspath(__file__)); racine = ici + '/..'; sortie = racine + '/client/matieres/'; R = np.random.default_rng(1918)
def police(paquet, px):
    f = TTFont(f'{racine}/node_modules/@fontsource/{paquet}/files/{paquet}-latin-400-normal.woff2'); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); return ImageFont.truetype(b, px)
def bruit(h, w, s, boucle=False):
    a = flou(R.standard_normal((h, w)), s, mode='wrap' if boucle else 'reflect'); return (a - a.mean()) / (a.std() + 1e-9)
def lin(c): c = np.array([int(c[i:i+2], 16) for i in (1, 3, 5)]) / 255; return c ** 2.2
def normale(H, k):
    """Relief H (en pixels) → carte : x, y de la normale ; bleu : rugosité, ajoutée après."""
    dy, dx = np.gradient(H); n = np.stack([-dx * k, dy * k, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n[..., :2] * .5 + .5
def ecrire(nom, c, n, q=84):
    Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)).save(sortie + nom + '_c.webp', quality=q, method=6); Image.fromarray((np.clip(n, 0, 1) * 255).astype(np.uint8)).save(sortie + nom + '_n.webp', quality=q + 4, method=6)
    print(nom, os.path.getsize(sortie + nom + '_c.webp') // 1024, '+', os.path.getsize(sortie + nom + '_n.webp') // 1024, 'Ko')

# ------------------------------------------------------------------ les dos : 16 colonnes × 2 rangées, puis une bande plats / tranches
TW, TH = 128, 640; W, H = 2048, 1536
C = np.zeros((H, W, 3)); N = np.full((H, W, 3), .5)
CUIRS = ['#5a2017', '#2c3a22', '#6b4420', '#1f2b3f', '#7a5a34', '#43161f', '#3a2517', '#23221f', '#74301c', '#364236', '#8a6c46', '#2d1c2a']
TITRES = [('TRAITÉ', 'DE', 'TOXICOLOGIE'), ('ORFILA', '', 'POISONS'), ('BACTÉ-', 'RIOLOGIE', '1908'), ('CODE', 'CIVIL', ''), ('BUFFON', '', 'TOME IV'), ('ATLAS', 'DES', 'CHAMPIGNONS'), ('MONTAIGNE', '', 'ESSAIS'), ('ZOLA', '', 'NANA'), ('BALZAC', '', 'I'), ('BALZAC', '', 'II'), ('BALZAC', '', 'III'), ('HUGO', '', 'MISÉRABLES'), ('CHIMIE', '', 'ORGANIQUE'), ('MATIÈRE', 'MÉDICALE', ''), ('ASSURANCES', 'SUR LA', 'VIE'), ('VOLTAIRE', '', 'CONTES'),
  ('LITTRÉ', '', 'A—C'), ('LITTRÉ', '', 'D—H'), ('LITTRÉ', '', 'I—P'), ('LITTRÉ', '', 'Q—Z'), ('FLORE', 'DE', 'FRANCE'), ('CODEX', '', '1908'), ('MICHELET', '', 'HISTOIRE'), ('PASTEUR', '', 'ÉTUDES'), ('DUMAS', '', 'LA REINE MARGOT'), ('RACINE', '', 'THÉÂTRE'), ('HYGIÈNE', '', 'PUBLIQUE'), ('POÉSIES', '', ''), ('PHARMACIE', '', 'PRATIQUE'), ('ANNUAIRE', '', '1912'), ('STENDHAL', '', ''), ('SCIENCES', 'OCCULTES', '')]
OR = np.array([.78, .50, .17])
def fleuron(d, x, y, r, k):
    if k == 0: d.polygon([(x, y - r), (x + r * .62, y), (x, y + r), (x - r * .62, y)], outline=255, width=2); d.ellipse([x - r * .2, y - r * .2, x + r * .2, y + r * .2], fill=255)
    elif k == 1:
        for a in range(8): t = a * np.pi / 4; d.ellipse([x + np.cos(t) * r * .6 - 3, y + np.sin(t) * r * .6 - 3, x + np.cos(t) * r * .6 + 3, y + np.sin(t) * r * .6 + 3], fill=255)
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=255); d.ellipse([x - r, y - r, x + r, y + r], outline=255, width=1)
    elif k == 2:
        for s in (-1, 1): d.arc([x - r * .5 + s * r * .5, y - r, x + r * .5 + s * r * .5, y + r * .2], 0 if s < 0 else 90, 90 if s < 0 else 180, fill=255, width=2); d.arc([x - r * .5 + s * r * .5, y - r * .2, x + r * .5 + s * r * .5, y + r], 270 if s < 0 else 180, 360 if s < 0 else 270, fill=255, width=2)
        d.line([(x, y - r), (x, y + r)], fill=255, width=2)
    else: d.line([(x - r, y), (x + r, y)], fill=255, width=2); d.line([(x, y - r), (x, y + r)], fill=255, width=2); d.ellipse([x - r * .45, y - r * .45, x + r * .45, y + r * .45], outline=255, width=2)
def grain_cuir(h, w): return bruit(h, w, 1.1) * .35 + bruit(h, w, 2.6) * .5 + bruit(h, w, 14) * .4
for i in range(32):
    x0, y0 = (i % 16) * TW, (i // 16) * TH; famille = i % 5; base = lin(CUIRS[(i * 7 + i // 12) % 12])
    if i in (8, 9, 10): base = lin('#5a2017'); famille = 0
    if 16 <= i < 20: base = lin('#23221f'); famille = 2
    toile = famille == 4   # reliure de toile, sans nerfs
    g = grain_cuir(TH, TW); relief = g * (.35 if not toile else .1)
    if toile: yy, xx = np.mgrid[0:TH, 0:TW]; relief += .35 * (np.sin(xx * 1.57) * np.sin(yy * 1.57))
    col = base * (1 + .13 * bruit(TH, TW, 9)[..., None] + .10 * g[..., None]); rug = np.full((TH, TW), .62 if not toile else .92) + .05 * g
    nerfs = [] if toile else [int(TH * k) for k in ((.14, .31, .48, .65, .82) if famille != 3 else (.2, .4, .6, .8))]
    yy = np.arange(TH)[:, None]
    for n in nerfs: relief += 9 * np.exp(-((yy - n) / 6.) ** 2); col *= 1 - .28 * (np.exp(-((yy - n - 11) / 4.) ** 2) + np.exp(-((yy - n + 11) / 4.) ** 2))[..., None]
    # dorures et pièce de titre
    m = Image.new('L', (TW, TH)); d = ImageDraw.Draw(m); piece = None; t = TITRES[i]
    bords = [18] + nerfs + [TH - 18] if nerfs else [40, 74, 210, TH - 90, TH - 40]
    if nerfs:
        for n in nerfs:
            for s in (-1, 1): d.line([(8, n + s * 14), (TW - 8, n + s * 14)], fill=235, width=2)
            if famille in (0, 2):
                for x in range(10, TW - 6, 7): d.point((x, n), fill=255); d.ellipse([x - 1, n - 1, x + 1, n + 1], fill=230)
        ct = 1; a, b = bords[ct] + 18, bords[ct + 1] - 18; piece = (a, b)
        for k in range(len(bords) - 1):
            if k == ct: continue
            c = (bords[k] + bords[k + 1]) / 2
            if k == ct + 2 and t[2] and len(t[2]) <= 7: d.text((TW / 2, c), t[2], font=police('im-fell-english-sc', 30 if len(t[2]) < 5 else 23), fill=255, anchor='mm')
            else: fleuron(d, TW / 2, c, 22, (i * 3 + famille) % 4)
        lignes = [q for q in (t if len(t[2]) > 7 or t[1] else t[:1]) if q]
    else:
        for y in (30, 36, TH - 36, TH - 30): d.line([(6, y), (TW - 6, y)], fill=230, width=2)
        a, b = 90, 240; lignes = [q for q in t if q]; fleuron(d, TW / 2, TH * .62, 26, i % 4)
    for k, q in enumerate(lignes):
        px = 34
        while px > 10 and police('im-fell-english', px).getlength(q) > TW - 22: px -= 2
        d.text((TW / 2, (a + b) / 2 + (k - (len(lignes) - 1) / 2) * 27), q, font=police('im-fell-english', px), fill=255, anchor='mm')
    if piece:
        p = np.zeros((TH, TW)); p[piece[0]:piece[1], 5:TW - 5] = 1; p = flou(p, .7)[..., None]; col = col * (1 - p) + lin('#7a1c14' if base[0] < .1 else '#171a16') * (1 + .1 * g[..., None]) * p; relief += p[..., 0] * 1.2
    o = np.asarray(m, float) / 255; use = np.clip(.95 - .34 * np.clip(bruit(TH, TW, 5) + .7 * bruit(TH, TW, 1), 0, 9), 0, 1); o = flou(o, .5) * use
    col = col * (1 - o[..., None]) + OR * (1 + .15 * g[..., None]) * o[..., None]; relief -= o * 1.5; rug = rug * (1 - o) + .3 * o
    # usure : coiffes, mors et nerfs frottés jusqu'à la fleur claire du cuir ; poussière en tête
    xx = np.arange(TW)[None, :]; bord = np.exp(-np.minimum(xx, TW - 1 - xx) / 5.) + 1.3 * np.exp(-np.minimum(yy, TH - 1 - yy) / 11.)
    for n in nerfs: bord = bord + .75 * np.exp(-((yy - n) / 4.) ** 2) * np.exp(-((xx - TW / 2) / 40.) ** 2)
    u = np.clip(bord * (.55 + .5 * bruit(TH, TW, 3) + .3 * bruit(TH, TW, 12)) - .28, 0, 1) * (.75 if not toile else .5); clair = np.clip(base * 2.6 + .07, 0, .5)
    col = col * (1 - u[..., None]) + clair * u[..., None]; rug += .2 * u; relief -= u * 1.4
    ray = np.zeros((TH, TW))
    for _ in range(9): x, y, l = R.integers(6, TW - 6), R.integers(20, TH - 80), R.integers(10, 60); dx = R.normal() * .12; k = np.arange(l); ray[(y + k), np.clip((x + k * dx).astype(int), 0, TW - 1)] = 1
    ray = flou(ray, .6); col += ray[..., None] * .10; relief -= ray * 1.5
    C[y0:y0 + TH, x0:x0 + TW] = col; N[y0:y0 + TH, x0:x0 + TW, :2] = normale(relief, .34); N[y0:y0 + TH, x0:x0 + TW, 2] = rug
# bande du bas (y 1280 → 1536) : [0,1024) cuir uni des plats (gris, teinté par sommet) ; [1024,2048) tranches de papier
h = H - 1280; g = grain_cuir(h, 1024); C[1280:, :1024] = np.clip(.62 * (1 + .12 * bruit(h, 1024, 12) + .12 * g), 0, 1)[..., None]; N[1280:, :1024, :2] = normale(g * .5, .34); N[1280:, :1024, 2] = .66
f = R.standard_normal((h, 1)) @ np.ones((1, 1024)) * .55 + bruit(h, 1024, (0.6, 60)) * .6; pap = lin('#c9b387') * (1 + .16 * f + .10 * bruit(h, 1024, 26))[..., None]; pap *= (1 - .35 * np.clip(bruit(h, 1024, (3, 40)), 0, 1) * .5)[..., None]
C[1280:, 1024:] = pap; N[1280:, 1024:, :2] = normale(f * 1.1, .4); N[1280:, 1024:, 2] = .95
ecrire('livres', C, N)

# ------------------------------------------------------------------ acajou ciré, fil vertical, raccordable
S = 1024; yy, xx = np.mgrid[0:S, 0:S] / S; T = 2 * np.pi
onde = .05 * np.sin(T * yy + 1) + .03 * np.sin(T * 2 * yy + 3) + .02 * np.sin(T * (yy + xx))
# cernes en flammes : paraboles empilées, comme une bille sciée en long
f = 7.5 * ((xx + onde * .6 - .5) * 2) ** 2 + 1.5 * np.sin(T * yy) + .35 * bruit(S, S, (120, 60), True) + .10 * bruit(S, S, (60, 9), True)
cern = .5 + .5 * np.cos(T * f); cern = cern ** 1.6 * (.6 + .4 * np.clip(.5 + .5 * bruit(S, S, (160, 30), True), 0, 1))
fibre = bruit(S, S, (34, .8), True); fibre2 = bruit(S, S, (90, 2.4), True); pores = np.clip(bruit(S, S, (11, .6), True) - 1.55, 0, 2); moire = bruit(S, S, (9, 46), True)
v = .50 + .26 * (cern - .5) + .07 * fibre + .07 * fibre2 + .05 * moire; a, b = lin('#2c150c'), lin('#70432a'); col = a + (b - a) * np.clip(v, 0, 1)[..., None]
col *= (1 - .55 * np.clip(pores, 0, 1))[..., None] * (1 + .10 * bruit(S, S, 90, True))[..., None]
ray = np.zeros((S, S))
for _ in range(26): x, y, l, t = R.integers(0, S), R.integers(0, S), R.integers(20, 160), R.uniform(-.6, .6); k = np.arange(l); ray[(y + k) % S, (x + (k * t).astype(int)) % S] = R.uniform(.3, 1)
ray = flou(ray, .55, mode='wrap'); col += ray[..., None] * .05
rel = -pores * 1.6 + fibre * .16 - ray * 1.2; n = np.zeros((S, S, 3)); n[..., :2] = normale(rel, .5); n[..., 2] = .36 + .10 * np.clip(pores, 0, 1) + .07 * bruit(S, S, 40, True) + .12 * ray
ecrire('acajou', col, n)
