import sys,collections
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',chromium_sandbox=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':640,'height':360}); g.goto('file:///home/pilote/jeu/index.html?photo=1&q=bas'); g.wait_for_function('window.__pret',timeout=170000)
    c=g.context.new_cdp_session(g); g.evaluate("()=>{const V=window.__V;for(let i=0;i<600;i++)V.avancer(1/30)}"); c.send('Profiler.enable'); c.send('Profiler.setSamplingInterval',{'interval':500}); c.send('Profiler.start')
    print(g.evaluate("()=>{const V=window.__V;const t=performance.now();for(let i=0;i<900;i++)V.avancer(1/30);return (performance.now()-t)/900}"),'ms/image')
    pr=c.send('Profiler.stop')['profile']; N={n['id']:n for n in pr['nodes']}; s=collections.Counter(); d=pr['timeDeltas']
    for i,t in zip(pr['samples'],d): n=N[i]['callFrame']; s[n['functionName']+':'+str(n['lineNumber'])]+=t
    T=sum(d); [print(f'{v/T*100:5.1f}% {k}') for k,v in s.most_common(22)]
    print(g.evaluate("()=>{const j=window.__V.jeu,o={};for(const s of j.S)if(!s.mort)o[s.nom]=[s.b.etat,s.b.ch.length,+Math.hypot(s.vel.x,s.vel.z).toFixed(1),s.b.obj&&s.b.obj.n,!!s.b.but,s.pos.x.toFixed(0)+','+s.pos.z.toFixed(0)].join(' ');return JSON.stringify(o)}")); b.close()
