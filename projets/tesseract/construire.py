# python3 construire.py -> jeu.html : un seul fichier, jouable hors ligne
import os
D=os.path.dirname(os.path.abspath(__file__)); lire=lambda f:open(os.path.join(D,f),encoding='utf8').read()
ORDRE=['reglages','moteur','reserves','entrees','sons','jeu','vue','interface','boucle']      # portée commune : l'ordre compte
js='\n'.join(lire(f'src/{n}.js') for n in ORDRE)
import base64
img=lambda n:'data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(D,'textures',n+'.jpg'),'rb').read()).decode()
js=f"const IMAGES={{dalle:'{img('dalle')}',trappe:'{img('trappe')}'}};\n"+js
html=f'''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arête</title>
<style>{lire('style.css')}</style></head><body>{lire('page.html')}<script>{lire('lib/three.iife.js').replace('</script','<\\/script')}</script>
<script type="module">\n{js}\n</script></body></html>'''
open(os.path.join(D,'jeu.html'),'w',encoding='utf8').write(html); print('jeu.html', round(len(html.encode())/1e6,2),'Mo')
