from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8121); p,b,g=ouvre('http://127.0.0.1:8121/dev.html?qualite=basse#test',320,180)
g.wait_for_function('window.PRET',timeout=240000)
print(g.evaluate('''()=>{ JEU.SAUVE.sorties=0; JEU.partir(); const q=JEU.noeud(JEU.J.x,JEU.J.z,JEU.J.y); JEU.CHAMP.calcule(q); return JEU.S.inter.map(i=>{ const m=JEU.noeud(i.x,i.z,i.y); return [i.k,i.lieu||i.type||i.c||i.s.nom,Math.round(JEU.pxDe(i.x)),Math.round(JEU.pyDe(i.z)),+i.y.toFixed(1),m,m>=0?JEU.CHAMP.d[m]:-1,m>=0?+Math.hypot(JEU.RES.X[m]-i.x,JEU.RES.Z[m]-i.z).toFixed(2):0].join(" "); }).join("\\n"); }'''))
b.close(); p.stop()
