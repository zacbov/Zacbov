from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8102); p,b,g=ouvre('http://127.0.0.1:8102/essai.html?qualite=moyenne',640,360,False)
g.wait_for_function('window.PRET',timeout=240000)
V=dict(jardin=(2200,1700,-3.3,2500,1560,-1),cour=(4700,1576,0,4200,1576,2),hall=(3380,1576,0,3900,1576,0))
for n,a in V.items():
    print(n,g.evaluate('a=>vueA(...a)',list(a)+[1,0]),g.evaluate('dbg()'))
print(g.evaluate('E.SONDES.map(s=>[s.x,s.y,s.z].map(v=>+v.toFixed(1)).join())'))
g.evaluate('E.SONDES.length=1'); 
print('sonde hall',g.evaluate('a=>vueA(...a)',list(V['jardin'])+[1,0]),g.evaluate('dbg()')); g.screenshot(path=S+'d1.png')
g.evaluate('E.SONDES.length=0'); 
print('sans sonde',g.evaluate('a=>vueA(...a)',list(V['jardin'])+[1,0]),g.evaluate('dbg()')); g.screenshot(path=S+'d2.png')
b.close(); p.stop()
