#!/usr/bin/env python3
"""Assemble le jeu : python3 construire.py        -> pharma_of_the_dead.html (un seul fichier, sans connexion)
                     python3 construire.py dev    -> dev.html (lit donnees/ à côté, pour les essais)"""
import sys,os,base64,json,re,glob
D=os.path.dirname(os.path.abspath(__file__)); L=lambda f:open(os.path.join(D,f),encoding='utf8').read(); dev='dev' in sys.argv
JS=['moteur.js','acteurs.js','objets.js','mobilier.js','monde.js','signes.js','sons.js','jeu.js','visite.js','interface.js']
if 'essai' in sys.argv: JS=JS[:6]+['essai2.js']
P=[('Fraunces',900,'normal','fraunces-latin-900-normal'),('Fraunces',700,'normal','fraunces-latin-700-normal'),('Fraunces',400,'italic','fraunces-latin-400-italic'),('IBM Plex Mono',500,'normal','ibm-plex-mono-latin-500-normal'),('IBM Plex Mono',600,'normal','ibm-plex-mono-latin-600-normal')]
b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
polices=''.join("@font-face{font-family:'%s';font-weight:%s;font-style:%s;font-display:block;src:url(data:font/woff2;base64,%s) format('woff2')}"%(a,b,c,b64(os.path.join(D,'polices',f+'.woff2'))) for a,b,c,f in P).replace("font-weight:500","font-weight:400 500").replace("font-weight:600","font-weight:600 700")
MIME={'webp':'image/webp','jpg':'image/jpeg','bin':'application/octet-stream'}
res='' if dev else '<script>window.__RES='+json.dumps({os.path.basename(f):'data:%s;base64,%s'%(MIME[f.rsplit('.',1)[1]],b64(f)) for f in sorted(glob.glob(os.path.join(D,'donnees','*')))},separators=(',',':'))+'</script>\n'
tete='<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>Pharma of the Dead</title>\n</head>\n<body>\n'
corps='<title>Pharma of the Dead</title>\n<style>'+polices+'</style>\n<style>\n'+L('style.css')+'</style>\n'+L('page.html')+'<script type="module">\nconst THREE=window.THREE;\n'+L('reglages.js')+L('textes.js')+''.join(L(f) for f in JS)+'</script>\n'
i=corps.index('<script type="module">'); corps=corps[:i]+'<script type="application/json" id="mains">'+L('mains.json')+'</script>\n'+res+'<script>'+L('three.iife.js')+'</script>\n'+corps[i:]
if dev: open(os.path.join(D,'dev.html'),'w',encoding='utf8').write(tete+corps+'</body></html>')
else:
    s=os.path.join(D,'..','pharma_of_the_dead.html'); open(s,'w',encoding='utf8').write(tete+corps.replace('<title>Pharma of the Dead</title>\n','',1)+'</body>\n</html>\n'); open(os.path.join(D,'..','artefact.html'),'w',encoding='utf8').write(corps.replace('<title>Pharma of the Dead</title>','<title>Pharma of the Dead - Version 1 plus realiste</title>',1).replace('</title>\n','</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="claude:search" content="Jeu 3D en français, à la première personne, au clavier et à la souris : un jeu d’extraction avec des zombies dans la faculté de pharmacie de Paris, sur huit niveaux. On ouvre et ferme les portes, on rallume les lieux, on fouille meubles et coffres, on rapporte cinq composants d’antidote et on ressort avant l’aube. Un mode visite avec une clef ouvre toutes les portes et permet de noter les défauts. Autres noms : extraction shooter, survival horror, jeu de zombies.">\n',1)); print(round(os.path.getsize(s)/1e6,2),'Mo')
