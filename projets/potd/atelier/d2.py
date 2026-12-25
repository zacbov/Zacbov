from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
serveur(S+'jeu',8122); p,b,g=ouvre('http://127.0.0.1:8122/dev.html?qualite=basse#test',320,180)
g.wait_for_function('window.PRET',timeout=240000)
print(g.evaluate('''()=>{ JEU.SAUVE.sorties=0; JEU.partir(); const J=JEU.J,S=JEU.S; for(const z of S.inf) z.act.retire(); S.inf.length=0; S.tDir=999; const R=[]; for(const i of S.inter.filter(i=>i.k==="fouille").slice(0,6)){ const m=JEU.noeud(i.x,i.z,i.y); J.x=JEU.RES.X[m];J.z=JEU.RES.Z[m];J.y=JEU.RES.Y[m]; J.lacet=Math.atan2(-(i.x-J.x),-(i.z-J.z)); J.tangage=Math.atan2(i.y+i.h-J.y-J.oeil,Math.max(.3,Math.hypot(i.x-J.x,i.z-J.z))); let k=0; for(;k<80&&i.actif;k++){ JEU.K.KeyE=true; JEU.tick(.033); } R.push([i.type,k,i.actif,JEU.cible&&JEU.cible.k,J.tangage.toFixed(2),Math.hypot(i.x-J.x,i.z-J.z).toFixed(2)].join(" ")); }
 const L=[]; for(let y=640;y<900;y+=20)for(let x=4205;x<4745;x+=15){ const p=JEU.murPlat?0:0; } return R.join("\\n"); }'''))
g.evaluate('window.REGL=12'); g.add_script_tag(content=open(S+'at/bot.js').read().replace("tBut=25;","tBut=25; ").replace("but=b; if(b)","but=b; log.push(X.S.t.toFixed(0)+'>'+(b?b.k+':'+(b.type||b.lieu||b.c||''):'rien')+' '+bd.toFixed(0)); if(b)").replace("log.slice(0,8)","log.slice(0,40)")); print(g.evaluate('BOT({lieux:3,comp:1,sortir:4})'))
b.close(); p.stop()
