from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8123); p,b,g=ouvre('http://127.0.0.1:8123/dev.html?qualite=basse#test',320,180)
g.wait_for_function('window.PRET',timeout=240000)
print(g.evaluate('''()=>{ const L=[]; for(let y=620;y<905;y+=19)for(let x=4005;x<4745;x+=17){ const p=JEU.murPlat(x,y,15.25,.02,0.1); if(p){ const c=JEU.sol(p.x,p.z,p.y+.3,.6).c; const i=Math.floor((JEU.pxDe(p.x-Math.sin(p.a)*.12)-c.ox)/2),j=Math.floor((JEU.pyDe(p.z-Math.cos(p.a)*.12)-c.oy)/2); if((c.Ht[j*c.w+i]||0)>=250) L.push([Math.round(JEU.pxDe(p.x)),Math.round(JEU.pyDe(p.z)),(p.a*57.3).toFixed(0)].join(",")); } } return [...new Set(L)].join(" "); }'''))
b.close(); p.stop()
