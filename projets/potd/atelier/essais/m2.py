from pw import *
import sys,json
S='/tmp/claude-0/s/242061180331/scratchpad/'; port=int(sys.argv[1]); serveur(S+'v2/jeu',port); p,b,g=ouvre(f'http://127.0.0.1:{port}/dev.html?qualite=basse#test',320,180)
g.wait_for_function('window.PRET',timeout=240000); g.add_script_tag(content=open(S+'at/marche.js').read()); t=time.time(); r=g.evaluate('MARCHE()'); print(round(time.time()-t),'s'); print(json.dumps(r,ensure_ascii=False,indent=0)); b.close(); p.stop()
