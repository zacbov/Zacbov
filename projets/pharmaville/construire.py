# python3 construire.py -> index.html : un seul fichier, jouable hors ligne (seul le 1 contre 1 a besoin d'internet)
import os,re,base64
D=os.path.dirname(os.path.abspath(__file__)); lire=lambda f:open(os.path.join(D,f),encoding='utf8').read(); b64=lambda f:base64.b64encode(open(os.path.join(D,f),'rb').read()).decode()
ORDRE=['reglages','cartes','jeu','moteur','batiments','ville','sons','vue','reseau','partie','interface','boucle']   # portée commune : l'ordre compte
def icones():
    s=''
    for f in sorted(os.listdir(D+'/donnees/icones')):
        x=lire('donnees/icones/'+f); s+=f'<symbol id="i-{f[:-4]}" viewBox="0 0 256 256">'+re.search(r'<svg[^>]*>(.*)</svg>',x,re.S).group(1)+'</symbol>'
    return f'<svg style="display:none" aria-hidden="true">{s}</svg>'
police=lambda n,f,w:f'@font-face{{font-family:"{n}";src:url(data:font/woff2;base64,{b64("donnees/polices/"+f)}) format("woff2");font-weight:{w};font-display:swap}}'
js='\n'.join(lire(f'src/{n}.js') for n in ORDRE)
html=f'''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><meta name="theme-color" content="#0c2b25"><title>PharmaVille</title>
<style>{police('Fraunces','fraunces.woff2','100 900')}{police('Plex','plex-500.woff2',500)}{police('Plex','plex-700.woff2','600 700')}
{lire('style.css')}</style></head><body>{icones()}{lire('page.html')}
<script>window.MUSIQUE="{b64('donnees/musique.mp3')}";const MODELES={lire('donnees/modeles.json')};</script>
<script>{lire('lib/three.iife.js').replace('</script','<\\/script')}</script>
<script type="module">\n{js}\n</script></body></html>'''
open(os.path.join(D,'index.html'),'w',encoding='utf8').write(html); print('index.html',round(len(html.encode())/1e6,2),'Mo')
