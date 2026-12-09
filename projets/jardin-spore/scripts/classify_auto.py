"""Classification automatique des plantes de Plantes.json qui n'ont pas de règle écrite à la main (lots 2 à 6).
auto(p) -> (archétype, paramètres) d'après la famille, le port (arbre, arbuste, liane, herbe) et les mots-clés des descriptions.
Importé par build_plantes_json.py."""
import re, unicodedata
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD', (s or '').lower()) if unicodedata.category(c) != 'Mn')

PAL = [('blanc', ('#ecece4', '#ffffff')), ('creme|ivoire', ('#ecdfb0', '#f8f0d0')), ('jaune|dore', ('#e8c020', '#f8e460')), ('orange', ('#e87818', '#f8a838')),
       ('rouge|carmin|ecarlate', ('#c02828', '#e85848')), ('rose', ('#d878a0', '#f4b8cc')), ('pourpre', ('#8a2a6a', '#b85a98')), ('violet|lilas|mauve|lavande', ('#7a58b0', '#b098dc')),
       ('bleu|azur', ('#4a68c0', '#88a0e8')), ('brun|marron|chocolat', ('#6a3a2a', '#9a6a4a')), ('verdatre|vert', ('#7aa850', '#a8c878'))]
def color_of(txt, default=('#e8e8e0', '#ffffff')):
    t = norm(txt); best = None
    for rx, pal in PAL:
        m = re.search(rx, t)
        if m and (best is None or m.start() < best[0]): best = (m.start(), pal)
    return best[1] if best else default
def berry_color(txt):
    t = norm(txt)
    if not re.search(r'baie|drupe|pomme|fruit charnu|cerise|prune|raisin|noix|capsule charnue|bacc', t): return None
    for rx, c in (('noir|sombre|violace|bleu-noir', '#1c1020'), ('rouge|ecarlate|carmin|corail|orange', '#c82a20'), ('blanc', '#f0f0e8'), ('jaune|dore', '#e8b820'), ('bleu', '#34406a'), ('vert', '#6a9a48')):
        if re.search(rx, t): return c
    return '#7a2a3a'
def height_of(txt):
    m = re.search(r'(\d+(?:[,.]\d+)?)\s*(?:[–\-à]\s*(\d+(?:[,.]\d+)?))?\s*(m|cm)\b', txt or '')
    if not m: return None
    a = float(m.group(1).replace(',', '.')); b = float(m.group(2).replace(',', '.')) if m.group(2) else a
    v = (a + b) / 2; return v / 100 if m.group(3) == 'cm' else v
def leaf_cm(txt):
    m = re.search(r'(\d+(?:[,.]\d+)?)\s*(?:[–\-à]\s*(\d+(?:[,.]\d+)?))?\s*cm', txt or '')
    if not m: return None
    a = float(m.group(1).replace(',', '.')); b = float(m.group(2).replace(',', '.')) if m.group(2) else a
    return (a + b) / 2 / 100
def leaf_colors(txt):
    t = norm(txt)
    upper = ' '.join(c for c in re.split(r'[,;.]', t) if not re.search(r'dessous|inferieur|revers|envers', c))   # on ne regarde que la face supérieure
    if re.search(r'argent|grisatre|laineu|tomenteu|cotonneu|feutr|glauque', upper): return ('#8a9c88', '#c0ccbc')
    if re.search(r'luisant|coriace|vert fonce|persistant|brillant', t): return ('#2a5a2e', '#4a8040')
    if re.search(r'pourpre|rougeatre|violace', t): return ('#5a3a4a', '#8a5a68')
    return ('#3f7a3a', '#6aa050')
def leaf_type(txt):
    t = norm(txt)
    if re.search(r'aiguille|acicul|ecaille', t): return 'needle'
    if re.search(r'palm|palmati|lobe|trilobe|digit', t): return 'lobe'
    if re.search(r'penn|composee|bipenn|decoupe|divise|foliole|dentelee-profond|laciniee', t): return 'pin'
    if re.search(r'corde|cordiforme|reniforme|arrondi|orbiculaire|suborbiculaire', t): return 'co'
    if re.search(r'lineaire|graminoide|rubane|ensiforme|filiforme', t): return 'li'
    if re.search(r'lanceol|elliptique-allonge|oblong|etroit', t): return 'la'
    return 'ov'

ASTER_THISTLE = ('cirsium', 'carduus', 'centaurea', 'silybum', 'cynara', 'echinops', 'onopordum', 'carlina', 'arctium', 'cnicus', 'serratula', 'saussurea')
GRASS_FAM = ('poacees', 'cyperacees', 'joncacees', 'typhacees')
BULB_FAM = ('amaryllidacees', 'liliacees', 'asparagacees', 'iridacees', 'orchidacees', 'colchicacees', 'melanthiacees', 'asphodelacees', 'hyacinthacees', 'dioscoreacees')

def habit(p):
    t = norm((p.get('vegetative') or '')[:260])
    if re.search(r'\bliane\b|grimpant|volubile|sarmenteu|\bgrimpe\b', t): return 'liane'
    if re.search(r'\barbre\b|grand arbre|petit arbre|arbre ', t[:60]) or re.match(r'\s*(arbre|petit arbre|grand arbre|conifere)', t): return 'arbre'
    if re.search(r'arbuste|buisson|sous-arbrisseau|arbrisseau|subligneu|ligneu', t[:90]): return 'arbuste'
    return 'herbe'

def auto(p):
    fam = norm(p.get('family')); lat = norm(p.get('latin')); veg = p.get('vegetative') or ''; lv = p.get('leaves') or ''; fl = p.get('flowers') or ''; fr = p.get('fruits') or ''
    hb = habit(p); hv = height_of(veg)
    nm = norm(p.get('name')); v80 = norm(veg[:90])
    # fougères, prêles, mousses, lichens, algues
    if re.search(r'pteridac|dryopterid|osmundac|aspleniac|cystopterid|athyriac|dennstaedt|polypodiac|thelypterid|blechnac|woodsiac', fam) or v80.startswith(('fougere', 'grande fougere', 'petite fougere')):
        par = dict(lc=('#3a6a38', '#6aa050'), fc=('#e8e8e0', '#ffffff'), h=max(.15, min(1.4, hv or .6)), s='tongue' if re.search(r'entiere|langue', norm(veg)) else 'frond', lt='pin', ls=.14)
        return 'fougere', par
    if re.search(r'equisetac', fam): return 'fougere', dict(lc=('#5a8a40', '#98c068'), fc=('#e8e8e0', '#ffffff'), h=max(.3, min(1.0, hv or .6)), s='prele')
    if re.search(r'lycopodiac', fam): return 'tapis', dict(lc=('#4a7a38', '#80b060'), fc=('#c8c070', '#e0dca0'), h=.08, leaf='narrow')
    if re.search(r'sphagn|polytrich|marchant|bryac|cladon|parmel|ulvac|usnea|physc|peltiger|lichen', fam + ' ' + nm + ' ' + v80) or v80.startswith(('mousse', 'lichen', 'algue', 'hepatique')):
        lich = re.search(r'lichen|cladon|parmel|usnea|peltiger', fam + ' ' + nm + ' ' + v80)
        col = ('#8a9a78', '#c8d0b0') if lich else ('#e8f0e0', '#b8e098') if 'ulvac' in fam else ('#7a2a30', '#c0504a') if 'sphagn' in fam and re.search(r'rouge', norm(veg)) else ('#2f6a30', '#6aa848')
        return 'coussin', dict(lc=col, fc=('#e8e8e0', '#ffffff'), h=max(.03, min(.12, hv or .06)))
    lc = leaf_colors(lv + ' ' + veg[:160]); lt = leaf_type(lv); lcm = leaf_cm(lv)
    par = dict(lc=lc, fc=color_of(fl), lt=lt if lt != 'needle' else 'li')
    ls = max(.03, min(.35, lcm)) if lcm else None
    if ls: par['ls'] = ls
    if hb == 'arbre':
        conifer = lt == 'needle' or re.search(r'conifere|resineux|pinac|cupressac|taxac', fam + ' ' + norm(veg[:80]))
        par.update(h=max(1.6, min(3.4, (hv or 8) * .35)), real=hv or 8, fs='none')
        if conifer: par.update(leaf='needle', lc=('#24462c', '#40703e'))
        if re.search(r'ginkgo', fam): par.update(lt='co', ls=.08, lc=('#7a9a40', '#b8cc60'))
        b = berry_color(fr)
        if b: par['berry'] = b
        return 'arbre', par
    if hb == 'liane':
        par.update(h=max(1.6, min(3.2, (hv or 2.5))), s='grape' if re.search(r'raisin|grappe de baies', norm(fr)) else 'none')
        return 'liane', par
    if hb == 'arbuste':
        t = norm(fl); fs = 'none' if re.search(r'discret|inconspicu|insignifiant|reduit', t) else 'umbel' if re.search(r'ombelle|corymbe|cyme', t) else 'bell' if re.search(r'clochet|campanul|urceol|pendant|tubulaire', t) else 'cluster' if re.search(r'grappe|panicule|\bepi\b|racem|chaton', t) else 'cup' if re.search(r'grande fleur|solitaire|coupe|rosace|\b5 petales', t) else 'star'
        par.update(h=max(.5, min(2.8, hv or 1.5)), fs=fs)
        b = berry_color(fr)
        if b: par['berry'] = b
        if re.search(r'epine|piquant|spinesc', norm(veg + lv)): par['thorn'] = True
        if re.search(r'aiguille|acicul|ecaille', norm(lv)) or re.search(r'cupressac|pinac|taxac', fam): par['leaf'] = 'needle'
        if re.search(r'ephedrac', fam): par.update(leaf='none', fs='none')
        return 'arbuste', par
    # --- herbes
    h = max(.15, min(1.7, hv or .6)); par['h'] = h
    if 'lamiacees' == fam:
        t = norm(fl); par['s'] = 'spike' if re.search(r'\bepi\b|racem|grappe', t) else 'head' if re.search(r'capitule|glomerule', t) else 'whorl'
        par.update(ls=ls or .06); par['lt'] = 'ov' if lt in ('pin', 'lobe') else lt; return 'lami', par
    if 'apiacees' == fam:
        par.update(lt='pin', ls=max(.1, min(.5, ls or .15)), size=max(.05, min(.2, h * .1)), h=max(.4, h)); return 'ombelle', par
    if 'asteracees' == fam:
        t = norm(fl + ' ' + veg)
        par['s'] = 'thistle' if lat.startswith(ASTER_THISTLE) or re.search(r'chardon|epineu', t) else 'daisy' if re.search(r'ligule|rayon|marguerite|petale', t) else 'button' if re.search(r'jaune|dore', t) else 'tassel'
        par.update(ls=ls or .12, lt='la' if lt == 'ov' else lt); return 'compo', par
    if fam in GRASS_FAM or re.search(r'graminee|herbe en touffe|joncs?\b', norm(veg[:80])):
        par['h'] = max(.3, min(1.2, hv or .6)); par['s'] = 'umbel' if lat.startswith('cyperus') else 'panicle'; return 'herbe', par
    if fam in BULB_FAM:
        if lat.startswith('allium'): par.update(leaf='tube', ball=.03, h=max(.3, h)); return 'allium', par
        t = norm(fl); par['s'] = 'star' if re.search(r'etoile|6 tepales|tepales', t) and h < .5 else 'spike' if re.search(r'\bepi\b', t) else 'raceme'; return 'bulbe', par
    if fam == 'aracees': par['s'] = 'spathe'; par.update(ls=ls or .18, lt='lobe' if lt != 'li' else 'la', h=max(.3, h)); return 'vivace', par
    if fam == 'euphorbiacees': par.update(s='bract', fc=('#a8b838', '#d4dc70') if par['fc'] == ('#e8e8e0', '#ffffff') else par['fc'], ls=ls or .08); return 'vivace', par
    if fam == 'brassicacees' or fam == 'fabacees' or fam == 'rubiacees' or fam == 'polygonacees' or fam == 'plantaginacees':
        par['s'] = 'panicle' if fam == 'polygonacees' else 'spike' if fam == 'plantaginacees' else 'raceme'; par['lt'] = 'pin' if fam == 'fabacees' else par['lt']; par['ls'] = ls or .08
        b = berry_color(fr)
        if b: par['berry'] = b
        return 'vivace', par
    if fam in ('solanacees', 'boraginacees', 'apocynacees', 'campanulacees', 'gentianacees'): par['s'] = 'bells'; par['ls'] = ls or .1; return 'vivace', par
    if fam in ('zingiberacees', 'cannacees', 'musacees'): par.update(s='cone', lt='la', ls=max(.15, ls or .25), h=max(.5, h)); return 'vivace', par
    # renonculacées, rosacées, malvacées, papavéracées, primulacées, caryophyllacées, etc. : fleurs en coupe
    par['s'] = 'cup'; par['ls'] = ls or .1; b = berry_color(fr)
    if b and fam == 'renonculacees': par['berry'] = b
    return 'vivace', par
