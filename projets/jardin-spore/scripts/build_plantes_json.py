#!/usr/bin/env python3
"""Génère à partir de Plantes.json (plantes marquées garden_source) :
  - plantes-json.js  : PJM (archétype + paramètres de forme par plante), lus par vegetal.js
  - fiches-json.js   : FICHES_JSON (fiches du menu, texte tiré du JSON)
  - le plan des nouveaux carrés (imprimé en JSON, collé dans layout.js par le script appelant)
Usage : python3 scripts/build_plantes_json.py chemin/Plantes.json
Les archétypes (lami, tapis, allium, bulbe, ombelle, compo, arbuste, vivace, herbe, liane) sont codés dans vegetal.js ;
ici on choisit l'archétype de chaque plante par nom latin et on en tire taille et couleurs des descriptions."""
import json, re, sys, os, unicodedata, subprocess, collections
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from classify_auto import auto
data = json.load(open(sys.argv[1], encoding='utf-8'))['Plantes']
LOTS_WANTED = set(int(x) for x in (sys.argv[2] if len(sys.argv) > 2 else '1,2,3,4,5,6').split(','))   # ex. : python3 scripts/build_plantes_json.py Plantes.json 1,2

def norm(s): return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn').replace('×', '').strip()
def slug(s):
    s = norm(re.sub(r'\(.*?\)', '', s)); s = re.sub(r"[^a-z0-9]+", '_', s).strip('_'); return '_'.join(s.split('_')[:3])

# plantes déjà au jardin (par nom latin ou par nom) + exclusions volontaires
# fiches déjà au jardin, en excluant celles que ce script a lui-même générées (fiches-json.js), pour qu'il soit relançable
have = json.loads(subprocess.run(['node', '-e', "Promise.all([import('./fiches.js'),import('./fiches-json.js')]).then(([m,j])=>console.log(JSON.stringify(Object.entries(m.FICHES).filter(([k])=>!(k in j.FICHES_JSON)).flatMap(([k,v])=>[v.latin,v.nom]))))"], cwd=ROOT, capture_output=True, text=True).stdout)
have = {norm(x) for x in have}
have |= {'salvia rosmarinus', 'romarin officinal'}                         # romarin est déjà au jardin
SKIP_TREES = ('fagus', 'acer saccharum', 'cinnamomum', 'sapindus')          # grands arbres : à faire avec EZ-Tree

# (regex sur le nom latin normalisé, archétype, paramètres)  — le premier qui correspond gagne
RULES = [
 (r'^mentha requienii', 'tapis', dict(h=.05, fc=('#a878c8', '#d0b0e8'), leaf='small')),
 (r'^mentha .*glacialis', 'lami', dict(s='spike', h=.55, lc=('#4a8a58', '#8cc890'), fc=('#a878c8', '#d4b8ec'))),
 (r'^mentha .*citrata', 'lami', dict(s='spike', h=.55, lc=('#4a6a40', '#7a7a58'), fc=('#a878c8', '#d4b8ec'))),
 (r'^mentha suaveolens', 'lami', dict(s='spike', h=.6, ls=.05, lt='co', lc=('#5a8a58', '#a8c8a0'), fc=('#e8d8e8', '#ffffff'))),
 (r'^mentha spicata', 'lami', dict(s='spike', h=.6, lt='la', fc=('#c8a0d8', '#ecd8f4'))),
 (r'^mentha arvensis', 'lami', dict(s='whorl', h=.45, fc=('#b890d0', '#e0c8f0'))),
 (r'^mentha', 'lami', dict(s='spike', h=.6, fc=('#a878c8', '#d4b8ec'))),
 (r'^melissa', 'lami', dict(s='whorl', h=.7, lt='co', fc=('#ecdfd0', '#ffffff'))),
 (r'^ocimum', 'lami', dict(s='head', h=.5, ls=.07, fc=('#e8e8e0', '#ffffff'), lc=('#2f7a38', '#58b050'))),
 (r'^perilla', 'lami', dict(s='spike', h=.8, ls=.08, lt='co', lc=('#6a2a4a', '#a04a68'), fc=('#e8b8cc', '#f8e0ea'))),
 (r'^origanum dictamnus', 'lami', dict(s='wool', h=.3, lt='co', ls=.025, fc=('#c06a98', '#e8a0c8'), lc=('#8a9c88', '#d0d8cc'))),
 (r'^origanum', 'lami', dict(s='head', h=.6, ls=.035, fc=('#c06a98', '#e8a0c8'))),
 (r'^hyssopus', 'lami', dict(s='spike', h=.5, lt='li', fc=('#4a58b8', '#8890e0'))),
 (r'^leonurus', 'lami', dict(s='whorl', h=1.0, ls=.08, lt='co', fc=('#d890b8', '#f4c8dc'))),
 (r'^stachys byzantina', 'lami', dict(s='wool', h=.45, ls=.14, lt='ov', fc=('#d8a0c8', '#f0d0e4'), lc=('#8a9c88', '#d0d8cc'))),
 (r'^stachys palustris', 'lami', dict(s='whorl', h=.8, ls=.09, lt='la', fc=('#b8688a', '#e0a0bc'))),
 (r'^salvia nemorosa', 'lami', dict(s='spike', h=.6, ls=.06, lt='la', fc=('#4a38a8', '#7a68d0'))),
 (r'^clinopodium', 'lami', dict(s='whorl', h=.4, ls=.03, fc=('#c890c0', '#ecc8e4'))),
 (r'^lepechinia', 'lami', dict(s='whorl', h=.8, ls=.08, lt='co', fc=('#c8b0e0', '#ece0f8'), lc=('#6a8a60', '#a8c0a0'))),
 (r'^lavandula', 'lami', dict(s='spike', h=.6, lt='li', ls=.06, lc=('#6a8a70', '#b0c4b0'), fc=('#6a58b0', '#a090d8'))),
 (r'^aloysia', 'lami', dict(s='spike', h=1.2, lt='li', ls=.08, fc=('#e0d8f0', '#ffffff'))),
 (r'^vitex', 'lami', dict(s='spike', h=1.6, lt='la', ls=.09, lc=('#5a7a58', '#98b890'), fc=('#7a58b0', '#b098dc'))),
 (r'^thymus', 'tapis', dict(h=.1, fc=('#c070a8', '#e8a8d0'))),
 (r'^salvia rosmarinus', 'tapis', dict(h=.2, leaf='narrow', fc=('#6a8ad8', '#a8c0f0'))),
 (r'^empetrum', 'tapis', dict(h=.2, leaf='narrow', fc=('#c08098', '#e0a8b8'), berry='#1a0e1e')),
 (r'^vaccinium', 'tapis', dict(h=.2, leaf='small', fc=('#f0e0e0', '#ffffff'), berry='#c01828')),
 (r'^arctostaphylos', 'tapis', dict(h=.25, leaf='small', fc=('#f0d8d8', '#ffffff'), berry='#c82a30')),
 (r'^fuchsia', 'tapis', dict(h=.2, leaf='small', fc=('#c82a68', '#e85a98'))),
 (r'^lysimachia', 'tapis', dict(h=.1, leaf='small', fc=('#e8c020', '#f8e460'))),
 (r'^allium (schoenoprasum)', 'allium', dict(h=.3, leaf='tube', fc=('#b060b8', '#e0a0e0'), ball=.028)),
 (r'^allium fistulosum', 'allium', dict(h=.6, leaf='tube', fc=('#e0dcb0', '#f8f4d8'), ball=.035)),
 (r'^allium vineale', 'allium', dict(h=.7, leaf='tube', fc=('#8a9a58', '#b8b090'), ball=.025)),
 (r'^allium scorodoprasum', 'allium', dict(h=.7, leaf='flat', fc=('#8a4a9a', '#b888c8'), ball=.03)),
 (r'^allium ampeloprasum', 'allium', dict(h=1.2, leaf='flat', fc=('#c8a0c8', '#f0e0f0'), ball=.06)),
 (r'^crocus', 'bulbe', dict(s='crocus', h=.12, fc=('#7a4ab0', '#b090e0'))),
 (r'^polianthes', 'bulbe', dict(s='raceme', h=.9, fc=('#f4f0e8', '#ffffff'))),
 (r'^eremurus', 'bulbe', dict(s='spike', h=1.5, fc=('#f0d0d8', '#ffffff'))),
 (r'^ornithogalum', 'bulbe', dict(s='star', h=.25, fc=('#f0f0e8', '#ffffff'))),
 (r'^ferula', 'ombelle', dict(h=2.4, ls=.45, fc=('#d8c020', '#f0e060'), size=.2)),
 (r'^heracleum', 'ombelle', dict(h=2.0, ls=.5, fc=('#ecece0', '#ffffff'), size=.2)),
 (r'^cicuta', 'ombelle', dict(h=1.2, ls=.3, fc=('#ecece0', '#ffffff'), size=.1)),
 (r'^carum', 'ombelle', dict(h=.8, ls=.1, fc=('#f0e8e0', '#ffffff'), size=.06)),
 (r'^levisticum', 'ombelle', dict(h=1.8, ls=.32, fc=('#c8c840', '#e8e888'), size=.12)),
 (r'^petroselinum', 'ombelle', dict(h=.8, ls=.1, fc=('#c8d060', '#e8ec98'), size=.07, lc=('#2f7a30', '#58a848'))),
 (r'^trachyspermum', 'ombelle', dict(h=.7, ls=.08, fc=('#ecece0', '#ffffff'), size=.06)),
 (r'^centaurea dealbata', 'compo', dict(s='thistle', h=.7, fc=('#c8508a', '#f0a0c8'), lc=('#6a8a68', '#b8c8b0'))),
 (r'^centaurea scabiosa', 'compo', dict(s='thistle', h=.9, fc=('#8a3a9a', '#c080d0'))),
 (r'^helichrysum', 'compo', dict(s='button', h=.5, lt='li', ls=.05, lc=('#8a9c88', '#d0d8cc'), fc=('#e8b800', '#f8e048'))),
 (r'^tanacetum vulgare', 'compo', dict(s='button', h=1.0, lt='pin', fc=('#e0b000', '#f8d838'))),
 (r'^tanacetum balsamita', 'compo', dict(s='button', h=.9, lt='ov', ls=.12, fc=('#f0e8a0', '#fffbe0'))),
 (r'^tanacetum cinerariifolium', 'compo', dict(s='daisy', h=.6, lt='pin', lc=('#7a9a78', '#b8ccb4'), fc=('#f0f0e8', '#ffffff'))),
 (r'^artemisia vallesiaca', 'compo', dict(s='tassel', h=.7, lt='pin', lc=('#8a9c88', '#d0d8cc'), fc=('#c8c070', '#e0dca0'))),
 (r'^artemisia pallens', 'compo', dict(s='tassel', h=.7, lt='pin', lc=('#6a8a68', '#a8c0a0'), fc=('#c8c070', '#e0dca0'))),
 (r'^artemisia dracunculus', 'compo', dict(s='tassel', h=.9, lt='li', ls=.08, lc=('#2f6a30', '#58a048'), fc=('#c8c070', '#e0dca0'))),
 (r'^petasites', 'compo', dict(s='petasites', h=.8, fc=('#d8a0b0', '#f0d0d8'))),
 (r'^chrysanthemum', 'compo', dict(s='daisy', h=.7, lt='pin', fc=('#e8a0c0', '#fff0f4'))),
 (r'^fagus', 'arbre', dict(h=3.2, lt='ov', ls=.075, lc=('#2a5a2e', '#4a8040'), fs='none')),
 (r'^acer saccharum', 'arbre', dict(h=3.2, lt='lobe', ls=.11, lc=('#3f7a3a', '#6aa050'), fs='none')),
 (r'^cinnamomum', 'arbre', dict(h=3.0, lt='ov', ls=.1, lc=('#1f5a30', '#3f8a44'), fs='none')),
 (r'^sapindus', 'arbre', dict(h=3.0, lt='pin', ls=.2, lc=('#3f7a3a', '#6aa050'), fs='none')),
 (r'^ilex', 'arbuste', dict(h=2.0, leaf='holly', fc=('#f0f0e8', '#ffffff'), berry='#c01820', fs='cluster')),
 (r'^rhododendron groenlandicum', 'arbuste', dict(h=.9, lt='la', ls=.05, fs='umbel', fc=('#f0f0e8', '#ffffff'))),
 (r'^rhododendron', 'arbuste', dict(h=2.0, lt='la', ls=.14, fs='umbel', fc=('#a868b8', '#d8a8e0'), lc=('#2a5a2e', '#4a8040'))),
 (r'^pieris', 'arbuste', dict(h=1.5, lt='la', ls=.07, fs='bell', fc=('#f0ece8', '#ffffff'), lc=('#2a5a2e', '#4a8040'))),
 (r'^andromeda', 'arbuste', dict(h=.4, lt='li', ls=.04, fs='bell', fc=('#e898b0', '#f8d0dc'), lc=('#4a7a6a', '#88b0a0'))),
 (r'^symphoricarpos', 'arbuste', dict(h=1.2, lt='ov', ls=.04, fs='none', berry='#f4f4f0')),
 (r'^danae', 'arbuste', dict(h=.9, lt='la', ls=.1, fs='none', berry='#e8601c', lc=('#2a6a30', '#58a048'))),
 (r'^sarcococca', 'arbuste', dict(h=.8, lt='la', ls=.08, fs='cluster', fc=('#f4f0e4', '#ffffff'), lc=('#2a5a2e', '#4a8040'))),
 (r'^chaenomeles', 'arbuste', dict(h=1.5, lt='ov', ls=.05, fs='cup', fc=('#d03a1c', '#f07848'))),
 (r'^hydrangea', 'arbuste', dict(h=1.2, lt='co', ls=.12, fs='umbel', fc=('#6a88d0', '#b0c0f0'))),
 (r'^jasminum', 'arbuste', dict(h=1.5, lt='ov', ls=.03, fs='star', fc=('#e8c818', '#f8e868'))),
 (r'^paeonia', 'arbuste', dict(h=1.5, lt='ov', ls=.12, fs='cup', fc=('#e8a8c8', '#fff0f6'))),
 (r'^edgeworthia', 'arbuste', dict(h=1.5, lt='la', ls=.12, fs='umbel', fc=('#e8d048', '#fff4c0'))),
 (r'^tasmannia', 'arbuste', dict(h=2.0, lt='la', ls=.09, fs='star', fc=('#f4f0e0', '#ffffff'), berry='#2a1a3a', lc=('#2a5a2e', '#4a8040'))),
 (r'^pistacia', 'arbuste', dict(h=2.0, lt='la', ls=.04, fs='none', berry='#b02a20', lc=('#2a4a28', '#487040'))),
 (r'^capparis', 'arbuste', dict(h=.6, lt='ov', ls=.05, fs='star', fc=('#f8f0f0', '#ffffff'))),
 (r'^ephedra', 'arbuste', dict(h=1.0, leaf='none', fs='none', lc=('#5a8a40', '#98c068'), berry='#c04028')),
 (r'^morella', 'arbuste', dict(h=2.4, lt='la', ls=.08, fs='none', berry='#4a1a3a', lc=('#2f5a2c', '#58883a'))),
 (r'^lycium', 'arbuste', dict(h=1.8, lt='la', ls=.06, fs='star', fc=('#a080c8', '#d0b8f0'), berry='#d02a20')),
 (r'^viburnum', 'arbuste', dict(h=2.4, lt='ov', ls=.09, fs='umbel', fc=('#f4f0e4', '#ffffff'), berry='#c82a20', lc=('#6a8a58', '#a8c090'))),
 (r'^cassine', 'arbuste', dict(h=2.6, lt='ov', ls=.07, fs='none', lc=('#2a5a2e', '#4a8040'))),
 (r'^coriaria', 'arbuste', dict(h=1.5, lt='ov', ls=.07, fs='none', berry='#240a2a')),
 (r'^dichroa', 'arbuste', dict(h=1.2, lt='la', ls=.12, fs='umbel', fc=('#6a88e0', '#b0c8f8'))),
 (r'^solanum', 'arbuste', dict(h=.9, lt='la', ls=.07, fs='none', berry='#e8601c')),
 (r'^ficus', 'arbuste', dict(h=2.4, lt='co', ls=.2, fs='none', berry='#6a3a5a', lc=('#3f7a38', '#6aa850'))),
 (r'^diospyros', 'arbuste', dict(h=2.4, lt='ov', ls=.13, fs='none', berry='#e87818')),
 (r'^prunus', 'arbuste', dict(h=1.0, lt='la', ls=.07, fs='cup', fc=('#f0a8c0', '#fff0f4'))),
 (r'^rosa', 'arbuste', dict(h=1.5, lt='ov', ls=.05, fs='cup', fc=('#e898b8', '#fff0f6'), thorn=True)),
 (r'^illicium', 'arbuste', dict(h=2.0, lt='la', ls=.1, fs='star', fc=('#a82a28', '#d85a48'), lc=('#2a5a2e', '#4a8040'))),
 (r'^pennisetum', 'herbe', dict(h=.6)),
 (r'^anthoxanthum', 'herbe', dict(h=.45, s='panicle')),
 (r'^cyperus', 'herbe', dict(h=.5, s='umbel')),
 (r'^passiflora', 'liane', dict(h=2.6, lt='lobe', fc=('#6a58c0', '#f0eaf8'), s='passion')),
 (r'^dioscorea', 'liane', dict(h=2.6, lt='co', fc=('#e8f0d0', '#ffffff'), s='none')),
 (r'^vitis', 'liane', dict(h=3.0, lt='lobe', ls=.12, fc=('#b8c868', '#d8e098'), s='grape')),
 (r'^gloriosa', 'liane', dict(h=2.0, lt='la', ls=.1, fc=('#d02a18', '#f8c818'), s='gloriosa')),
 (r'^digitalis', 'vivace', dict(h=.9, s='bells', lt='la', ls=.16, fc=('#d8c060', '#f0e0a0'))),
 (r'^euphorbia characias', 'vivace', dict(h=1.1, s='bract', lt='li', ls=.1, lc=('#5a8a80', '#98c0b8'), fc=('#a8b838', '#d4dc70'))),
 (r'^euphorbia', 'vivace', dict(h=.45, s='bract', lt='ov', ls=.04, fc=('#d8d818', '#f4f468'))),
 (r'^lobelia', 'vivace', dict(h=.9, s='spike', lt='la', ls=.1, fc=('#3a58c8', '#8098f0'))),
 (r'^baptisia', 'vivace', dict(h=1.0, s='spike', lt='ov', ls=.05, lc=('#4a7a68', '#88b0a0'), fc=('#3a38a8', '#6a68d8'))),
 (r'^veratrum', 'vivace', dict(h=1.5, s='panicle', lt='ov', ls=.28, fc=('#4a1a2a', '#7a3a4a'), lc=('#3f7a38', '#6aa850'))),
 (r'^actaea', 'vivace', dict(h=.7, s='raceme', lt='lobe', ls=.12, fc=('#f4f4ec', '#ffffff'), berry='#c01828')),
 (r'^podophyllum', 'vivace', dict(h=.4, s='umbrella', lt='lobe', ls=.22, fc=('#f4f0f0', '#ffffff'))),
 (r'^aconitum', 'vivace', dict(h=1.4, s='spike', lt='lobe', ls=.12, fc=('#3a3ab8', '#7a78e0'))),
 (r'^cerinthe', 'vivace', dict(h=.5, s='bells', lt='ov', ls=.08, lc=('#5a8a88', '#98c0b8'), fc=('#5a4aa8', '#e0c860'))),
 (r'^alkanna', 'vivace', dict(h=.3, s='cup', lt='la', ls=.06, lc=('#6a8a68', '#a8c0a0'), fc=('#4a58c8', '#8898f0'))),
 (r'^hedychium', 'vivace', dict(h=1.2, s='spike', lt='la', ls=.25, fc=('#f0e8c8', '#fffaf0'))),
 (r'^zingiber', 'vivace', dict(h=.8, s='cone', lt='la', ls=.25, fc=('#f0e8c8', '#fffaf0'))),
 (r'^persicaria', 'vivace', dict(h=.6, s='spike', lt='la', ls=.1, fc=('#e898b0', '#f8d0dc'))),
 (r'^tolmiea', 'vivace', dict(h=.4, s='raceme', lt='lobe', ls=.08, fc=('#b8a050', '#d8c880'))),
 (r'^cochlearia', 'vivace', dict(h=.25, s='cup', lt='co', ls=.04, fc=('#f4f4ec', '#ffffff'))),
 (r'^camelina', 'vivace', dict(h=.7, s='raceme', lt='la', ls=.06, fc=('#e8c820', '#f8e468'))),
 (r'^dicliptera', 'vivace', dict(h=.7, s='bells', lt='ov', ls=.07, fc=('#d83a68', '#f08ca8'))),
 (r'^rumex', 'vivace', dict(h=.8, s='panicle', lt='la', ls=.2, fc=('#8a3a28', '#c06a48'))),
 (r'^lychnis', 'vivace', dict(h=.8, s='cup', lt='la', ls=.1, lc=('#8a9c88', '#d0d8cc'), fc=('#c8286a', '#f06aa0'))),
 (r'^potentilla', 'vivace', dict(h=.3, s='cup', lt='pin', ls=.1, lc=('#8a9c88', '#d0d8cc'), fc=('#e8c820', '#f8e468'))),
 (r'^anchusa', 'vivace', dict(h=.7, s='cup', lt='la', ls=.12, lc=('#5a7a50', '#98b088'), fc=('#3a48c0', '#7888e8'))),
 (r'^dracunculus', 'vivace', dict(h=1.1, s='spathe', lt='lobe', ls=.2, lc=('#3f6a38', '#6a9a58'), fc=('#4a1a3a', '#8a3a68'))),
]
PAL = [('blanc', ('#ecece4', '#ffffff')), ('cr[eè]me', ('#ecdfb0', '#f8f0d0')), ('jaune', ('#e8c020', '#f8e460')), ('orang', ('#e87818', '#f8a838')),
       ('rouge|carmin', ('#c02828', '#e85848')), ('rose', ('#d878a0', '#f4b8cc')), ('pourpre', ('#8a2a6a', '#b85a98')), ('violet|lilas|mauve', ('#7a58b0', '#b098dc')),
       ('bleu', ('#4a68c0', '#88a0e8')), ('brun|marron', ('#6a3a2a', '#9a6a4a')), ('vert', ('#7aa850', '#a8c878'))]
def flower_color(txt):
    t = (txt or '').lower(); best = None
    for rx, pal in PAL:
        m = re.search(rx, t)
        if m and (best is None or m.start() < best[0]): best = (m.start(), pal)
    return best[1] if best else ('#e8e8e0', '#ffffff')
def height_of(txt):
    m = re.search(r'(\d+(?:[,.]\d+)?)\s*(?:[–\-]\s*(\d+(?:[,.]\d+)?))?\s*(m|cm)\b', txt or '')
    if not m: return None
    a = float(m.group(1).replace(',', '.')); b = float(m.group(2).replace(',', '.')) if m.group(2) else a
    v = (a + b) / 2; return v / 100 if m.group(3) == 'cm' else v
def leaf_colors(p):
    t = ((p.get('leaves') or '') + ' ' + (p.get('vegetative') or '')).lower()
    if re.search(r'argent|grisâtre|laineu|tomenteu|cotonneu|feutr', t): return ('#8a9c88', '#c0ccbc')
    if re.search(r'luisant|coriace|vert foncé|persistant', t): return ('#2a5a2e', '#4a8040')
    return ('#3f7a3a', '#6aa050')

DEF = dict(lami=dict(h=.6, ls=.06, lt='ov'), tapis=dict(h=.1), allium=dict(h=.5), bulbe=dict(h=.4), ombelle=dict(h=1.0, ls=.15, size=.08, lt='pin'),
           compo=dict(h=.7, ls=.13, lt='la'), arbuste=dict(h=1.5, ls=.07, lt='ov', fs='cluster'), vivace=dict(h=.6, ls=.1, lt='ov', s='spike'),
           herbe=dict(h=.5), liane=dict(h=2.5, ls=.08, lt='co', s='none'), arbre=dict(h=3.0))
HLIM = dict(lami=(.2, 1.8), tapis=(.04, .3), allium=(.2, 1.3), bulbe=(.1, 1.6), ombelle=(.5, 2.6), compo=(.3, 1.4), arbuste=(.3, 2.8), vivace=(.2, 1.6), herbe=(.3, .9), liane=(1.5, 3.2), arbre=(1.6, 3.4))

LOT_OF = dict(lami=2, ombelle=2, compo=2, herbe=2, bulbe=2, allium=2, vivace=3, fougere=3, coussin=3, tapis=3, arbuste=4, liane=5, arbre=6)
LOT_NAMES = {1: 'plantes marquées garden_source', 2: 'herbes : lamiacées, ombellifères, composées, graminées, bulbes', 3: 'autres vivaces, fougères, mousses', 4: 'arbustes', 5: 'lianes', 6: 'arbres'}
seen, used_ids, rows, fiches, skipped = set(), set(), [], {}, []
for p in sorted(data, key=lambda p: not p.get('garden_source')):   # les plantes marquées d'abord : elles gagnent sur les doublons de même nom latin
    lat = norm(p['latin'])
    if lat in seen: continue
    seen.add(lat)
    if lat in have or norm(p['name']) in have: skipped.append((p['name'], 'déjà au jardin')); continue
    rule = next(((a, d) for rx, a, d in RULES if re.search(rx, lat)), None) if p.get('garden_source') else None
    if rule:
        arch, ov = rule; par = dict(DEF[arch]); par.update(ov)
        hv = height_of(p.get('vegetative'))
        if 'h' not in ov and hv: lo, hi = HLIM[arch]; par['h'] = max(lo, min(hi, hv))
        par.setdefault('lc', leaf_colors(p))
        if 'fc' not in par: par['fc'] = flower_color(p.get('flowers'))
    else:
        arch, par = auto(p)
    lot = 1 if p.get('garden_source') else LOT_OF[arch]
    if lot not in LOTS_WANTED: skipped.append((p['name'], f'lot {lot} non demandé')); continue
    iid = slug(p['name']); n = 2
    while iid in used_ids: iid = slug(p['name']) + f'_{n}'; n += 1
    used_ids.add(iid)
    par['a'] = arch; par['id'] = iid
    tox = p.get('toxic_level') or ''
    rows.append(dict(par, _name=p['name'], _tox=tox, _fam=p['family'], _lot=lot))
    use = (p.get('usage') or '').strip()
    if tox or isinstance(p.get('toxic'), str):
        use += (' ' if use else '') + '⚠ Toxicité' + (f' ({tox})' if tox else '') + (' : ' + p['toxic'] if isinstance(p.get('toxic'), str) else '')
    if isinstance(p.get('interactions'), str) and p['interactions'].strip(): use += ' Interactions : ' + p['interactions'].strip()
    fiches[iid] = dict(nom=p['name'], latin=p['latin'], famille=p['family'], molecule=p.get('molecule') or '', proprietes=(p.get('properties') or '').strip(), usage=use.strip())

def jsval(v):
    if isinstance(v, tuple): return '[' + ','.join(jsval(x) for x in v) + ']'
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (int, float)): return repr(round(v, 3))
    return json.dumps(v, ensure_ascii=False)
with open(os.path.join(ROOT, 'plantes-json.js'), 'w', encoding='utf-8') as f:
    f.write("// Paramètres de forme des plantes de Plantes.json (marquées garden_source), générés par scripts/build_plantes_json.py.\n// a = archétype (codé dans vegetal.js) ; h = hauteur en m ; lc/fc = couleurs feuilles/fleurs ; les autres clés dépendent de l'archétype.\nexport const PJM={\n")
    for r in rows:
        d = {k: v for k, v in r.items() if not k.startswith('_') and k != 'id'}
        f.write(f"  {r['id']}:{{" + ','.join(f'{k}:{jsval(v)}' for k, v in d.items()) + "},\n")
    f.write("};\nexport const PJ_IDS=Object.keys(PJM);\n")
with open(os.path.join(ROOT, 'fiches-json.js'), 'w', encoding='utf-8') as f:
    f.write("// Fiches des plantes de Plantes.json ajoutées au jardin (texte tiré du fichier), générées par scripts/build_plantes_json.py.\nexport const FICHES_JSON=" + json.dumps(fiches, ensure_ascii=False, indent=0) + ";\n")

# ---- carrés : par lot, un thème par famille/ensemble, plantes hautes au fond ; grille de 4 colonnes intérieures puis 4 extérieures
def theme(r):
    if r['_lot'] == 1:
        if r['_tox'] in ('mortel', 'toxique grave'): return 'Toxiques majeures'
        if (r['a'] == 'lami' and r['id'].startswith('menthe')) or r['a'] == 'ombelle': return 'Menthes & ombellifères'
        return dict(lami='Lamiacées aromatiques', tapis='Thyms & couvre-sol', allium='Aulx & bulbes', bulbe='Aulx & bulbes', compo='Astéracées & armoises', arbuste='Arbustes & baies', arbre='Arbustes & baies',
                    vivace='Vivaces diverses', herbe='Vivaces diverses', liane='Vivaces diverses').get(r['a'], 'Divers')
    return r['_fam']
def subtheme(r):
    a, st = r['a'], r.get('s') or r.get('fs') or ''
    if a == 'fougere': return 'Fougères & prêles'
    if a == 'coussin': return 'Mousses, lichens & algues'
    if a == 'tapis': return 'Couvre-sol'
    if a == 'arbre': return 'Conifères' if r.get('leaf') == 'needle' else 'Arbres à fruits' if r.get('berry') else 'Arbres feuillus'
    if a == 'liane': return 'Lianes à fruits en grappes' if st == 'grape' else 'Lianes'
    if a == 'arbuste': return 'Arbustes à baies' if r.get('berry') else {'umbel': 'Arbustes à ombelles', 'cluster': 'Arbustes à grappes', 'bell': 'Arbustes à cloches', 'cup': 'Arbustes à grandes fleurs', 'star': 'Arbustes à petites fleurs'}.get(st, 'Arbustes divers')
    if a == 'vivace': return {'cup': 'Vivaces à fleurs en coupe', 'bells': 'Vivaces à cloches', 'raceme': 'Vivaces à grappes', 'spike': 'Vivaces à épis', 'panicle': 'Vivaces à panicules', 'bract': 'Euphorbes', 'cone': 'Gingembres & apparentées'}.get(st, 'Vivaces diverses')
    return {'compo': 'Composées', 'lami': 'Lamiacées', 'ombelle': 'Ombellifères', 'herbe': 'Graminées & joncs', 'bulbe': 'Bulbes', 'allium': 'Aulx'}.get(a, 'Divers')
CAP = {'Thyms & couvre-sol': 14, 'Toxiques majeures': 8, 'Arbustes & baies': 8}   # moins de plantes par carré : jardin plus aéré
CAP_ARCH = dict(arbuste=8, arbre=7, liane=9)
BIG = ('arbre', 'arbuste', 'liane')   # carrés d'arbres, d'arbustes et de lianes : plus larges
MERGE_LABEL = {2: 'Herbes diverses', 3: 'Vivaces diverses', 4: 'Arbustes divers', 5: 'Lianes', 6: 'Arbres divers'}
beds = []
for lot in sorted(LOTS_WANTED):
    lr = [r for r in rows if r['_lot'] == lot]
    if not lr: continue
    groups = collections.OrderedDict()
    for r in sorted(lr, key=lambda r: -r['h']): groups.setdefault(theme(r), []).append(r)
    if lot > 1:   # familles trop petites : regroupées par forme (fougères, mousses, grappes, cloches, conifères…), puis le reste en « divers »
        merged = collections.OrderedDict(); other = []
        for k, v in groups.items(): (merged.__setitem__(k, v) if len(v) >= 6 else other.extend(v))
        sub = collections.OrderedDict()
        for r in sorted(other, key=lambda r: -r['h']): sub.setdefault(subtheme(r), []).append(r)
        rest_ = []
        for k, v in sub.items(): (merged.__setitem__(k, merged.get(k, []) + v) if len(v) >= 5 else rest_.extend(v))
        if rest_ and len(rest_) < 4 and merged: last = list(merged)[-1]; merged[last] = sorted(merged[last] + rest_, key=lambda r: -r['h'])   # trop peu pour un carré : rejoint le dernier groupe
        elif rest_: merged[MERGE_LABEL[lot]] = sorted(rest_, key=lambda r: -r['h'])
        groups = merged
    order = ['Menthes & ombellifères', 'Lamiacées aromatiques', 'Thyms & couvre-sol', 'Aulx & bulbes', 'Astéracées & armoises', 'Arbustes & baies', 'Toxiques majeures', 'Vivaces diverses'] if lot == 1 else list(groups)
    for k in order + [k for k in groups if k not in order]:
        lst = groups.get(k, [])
        if not lst: continue
        cap = CAP.get(k, CAP_ARCH.get(lst[0]['a'], 12) if lot > 1 else 12)
        n = -(-len(lst) // cap)
        for i in range(n):
            part = sorted(lst[i::n], key=lambda r: -r['h'])
            beds.append(dict(label=k + (f' ({i+1}/{n})' if n > 1 else ''), items=[r['id'] for r in part], lot=lot, big=sum(r['a'] in BIG for r in part) * 2 >= len(part)))
# grille aérée : colonnes tous les 21 m (carrés de 15 ou 19 m), rangées tous les 12 m (carrés de 8 m), blocs de 3 rangées
INNER, OUTER = [-31.5, -10.5, 10.5, 31.5], [-73.5, -52.5, 52.5, 73.5]
def slot(i):
    blk, j = divmod(i, 12); return (INNER if blk % 2 == 0 else OUTER)[j % 4], 33 + 40 * (blk // 2) + 12 * (j // 4)
lines = []
for i, b in enumerate(beds):
    cx, cz = slot(i); b['cx'], b['cz'] = cx, cz
    lines.append("  {cx:%s,cz:%d,w:%d,d:8,label:%s,items:[%s]}," % (cx, cz, 19 if b['big'] else 15, json.dumps(b['label'], ensure_ascii=False), ','.join("['%s',1]" % x for x in b['items'])))
lp = os.path.join(ROOT, 'layout.js'); L = open(lp, encoding='utf-8').read()
block = "  // >>> carrés de Plantes.json (généré par scripts/build_plantes_json.py)\n" + "\n".join(lines) + "\n  // <<<\n"
if '// >>> carrés de Plantes.json' in L:
    L = re.sub(r"  // >>> carrés de Plantes\.json.*?// <<<\n", lambda m: block, L, flags=re.S)
else:
    anchor = "];\nfor(const b of BEDS)"; assert L.count(anchor) == 1; L = L.replace(anchor, block + anchor)
if 'export const GROUND' not in L:
    L = L.rstrip() + """

// Étendue du sol : englobe tous les carrés avec une marge, et au moins le carré de 70 m d'origine (utilisée par forest.js et la vue d'ensemble).
export const GROUND=(()=>{let x0=-35,x1=35,z0=-35,z1=35;for(const b of BEDS){x0=Math.min(x0,b.cx-b.w/2-8);x1=Math.max(x1,b.cx+b.w/2+8);z1=Math.max(z1,b.cz+b.d/2+8)}return{x0,x1,z0,z1,w:x1-x0,d:z1-z0,cx:(x0+x1)/2,cz:(z0+z1)/2}})();
"""
open(lp, 'w', encoding='utf-8').write(L)
print(json.dumps(dict(count=len(rows), skipped=skipped, beds=beds, lots={l: sum(1 for r in rows if r['_lot'] == l) for l in sorted(LOTS_WANTED)}), ensure_ascii=False))
