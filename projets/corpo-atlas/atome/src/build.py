"""Assemble chaque page en un fichier HTML autonome (données comprises)."""
import json, sys, re, os
D = os.path.dirname(os.path.abspath(__file__)); S = lambda f: open(os.path.join(D, f)).read()
TROIS = ('<script src="https://cdn.jsdelivr.net/npm/three@0.159.0/build/three.min.js"></script>\n'
 '<script>if(!window.THREE)document.write(\'<scr\'+\'ipt src="https://cdnjs.cloudflare.com/ajax/libs/three.js/0.159.0/three.min.js"><\\/scr\'+\'ipt>\')</script>')

PAGES = json.load(open(os.path.join(D, 'pages.json')))

def bati(pid):
    P = PAGES[pid]
    don = json.load(open(os.path.join(D, P['donnees'] + '.json')))
    don.pop('bouge', None); don.pop('M', None); don.pop('t', None)
    js = '\n'.join([
        'window.PAL=' + json.dumps(P.get('pal', {})) + ';',
        'const DON=' + json.dumps(don, separators=(',', ':')) + ';',
        S('_gen1.js'), S('_gen1c.js'), S('_gen1b.js'), S('_gen4.js'),
        'const SC=[];const etat={i:-1,t:0,joue:0,vers:null,cat:%s,c:1,cc:1};'
        'const orb={cib:V(0,0,0),r:10,rc:10,y:0,yc:0,p:.2,pc:.2};' % json.dumps(P.get('cat', '')),
        S(pid + '.js'), S('_gen2.js'), S('_gen3.js')])
    h = (S('_tpl.html').replace('@TITRE@', P['titre']).replace('@META@', P['meta']).replace('@H1@', P.get('h1', P['titre']))
         + '\n' + TROIS + '\n<script>\n{\n' + js + '\n}\n</script>\n')
    doc = ('<!doctype html>\n<html lang="fr"><head><meta charset="utf-8">'
           '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
           '<style>:root{color-scheme:light}body{margin:0}[hidden]{display:none!important}</style>\n'
           + h + '</body></html>\n')
    doc = doc.replace('<style>', '</head><body>\n<style>', 1)
    out = os.path.join(D, '..', P['fichier'])
    open(out, 'w').write(doc)
    return out, len(doc)

if __name__ == '__main__':
    for p in (sys.argv[1:] or PAGES):
        f, n = bati(p); print(f'{p:16s} {n/1024:7.0f} Ko  {os.path.basename(f)}')
