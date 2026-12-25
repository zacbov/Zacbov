from pw import *
import sys,json
S='/tmp/claude-0/s/242061180331/scratchpad/'; port=int(sys.argv[1]); n=int(sys.argv[2]); opt=json.loads(sys.argv[3]); sauve=json.loads(sys.argv[4]) if len(sys.argv)>4 else {}
serveur(S+'v2/jeu',port); p,b,g=ouvre(f'http://127.0.0.1:{port}/dev.html?qualite=basse#test',320,180)
g.wait_for_function('window.PRET',timeout=240000); g.evaluate('window.REGL=18'); g.add_script_tag(content=open(S+'at/bot2.js').read())
g.evaluate('s=>Object.assign(JEU.SAUVE,s)',sauve)
for i in range(n):
    t=time.time(); g.evaluate('i=>JEU.SAUVE.sorties=i',opt.get('s0',0)+i); r=g.evaluate('o=>BOT(o)',opt); print(i,round(time.time()-t,1),'s',json.dumps(r,ensure_ascii=False)); sys.stdout.flush(); g.wait_for_timeout(1900)
b.close(); p.stop()
