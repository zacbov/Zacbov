# Version autonome : toutes les ressources dans un seul HTML. argument 3 : "local" embarque aussi Three.js, "cdn" le laisse sur jsDelivr
import base64,sys,os,glob
W,out,mode=sys.argv[1:4]; h=open(W+'/game.html',encoding='utf8').read(); PAQ=lambda f: os.path.basename(f).startswith(('pack_','sol_D','sol_E','sol_F')); b=lambda p: base64.b64encode(open(p,'rb').read()).decode()
R=",".join('"%s":"data:%s;base64,%s"'%(os.path.basename(f),{'.webp':'image/webp','.jpg':'image/jpeg'}.get(os.path.splitext(f)[1],'application/octet-stream'),b(f)) for f in sorted(x for x in glob.glob(W+'/nuit/*') if (mode=='demo' or 'mobile' not in x) and not (mode=='demo' and PAQ(x)))+sorted(glob.glob(W+'/tableaux/*')))
if mode=='demo': R+=','+','.join('"leger/%s":"data:image/webp;base64,%s"'%(os.path.basename(f),b(f)) for f in sorted(glob.glob(W+'/leger/*')) if not PAQ(f))      # version téléphone
if mode=='local':
    u="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"; assert h.count(u)==1; h=h.replace(u,"data:text/javascript;base64,"+b('/tmp/claude-0/s/754770548526/scratchpad/three/node_modules/three/build/three.module.min.js'))
if mode=='demo':
    import re
    i=h.index('<style>'); t=h[:i]; assert '<title>' in t; h=h[i:]                       # tout ce qui précède les styles est l'en-tête d'origine
    for q in('</head>','<body>','</body>','</html>'): assert h.count(q)==1,(q,h.count(q)); h=h.replace(q,'')
    h='<title>Pharma Kart à la faculté</title>\n<meta name="claude:search" content="Course de karts en 3D jouable au clavier, ou sur téléphone en l’inclinant. De petits véhicules de pharmacie (ambulance, scooter, chariot, camion, fauteuil, civière à réaction) roulent la nuit dans une faculté. Six circuits : le tour du rez-de-chaussée, le restaurant universitaire, la bibliothèque, les serres du jardin, les amphithéâtres et le parking souterrain. Quatre adversaires, objets à utiliser, 3, 5 ou 7 tours.">\n<style>#pcount .mbtn:not([data-n="1"]){display:none}#menu .mhint{display:none}</style>\n'+h.strip()
if mode=='local': assert h.count('</head>')==1; h=h.replace('</head>','<style>/* un seul fichier : clavier seulement, les téléphones demandent la version en ligne */ #pcount .mbtn:not([data-n="1"]){display:none}</style></head>')
a='<script type="importmap">'; assert h.count(a)==1; h=h.replace(a,'<script>'+('window.__DEMO=true;' if mode!='cdn' else '')+'window.__RES={'+R+'};</script>\n'+a); open(out,'w',encoding='utf8').write(h); print(out,round(os.path.getsize(out)/1e6,1),'Mo')
