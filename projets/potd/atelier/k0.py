from pw import *
S='/tmp/claude-0/s/242061180331/scratchpad/'
p,b,g=ouvre('file://'+S+'pharma_of_the_dead.html?qualite=basse',640,360)
for i in range(6):
    g.wait_for_timeout(8000); print(i, g.evaluate('[...document.querySelectorAll(".ecran.vu,#chargement")].map(e=>e.id+":"+e.innerText.slice(0,120).replace(/\\n/g," | "))'))
g.screenshot(path=S+'k_titre.png'); b.close(); p.stop()
