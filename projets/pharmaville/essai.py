# python3 essai.py — joue une partie entière contre l'IA, une reprise, puis une partie en ligne avec un FAUX Firestore.
# Demande : pip install playwright && playwright install chromium. Durée : quelques minutes sans carte graphique.
import os,sys,time,subprocess
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); PORT='8124'; ADR=f'http://localhost:{PORT}/index.html#test'; bilan=[]
def ok(c,m): bilan.append(bool(c)); print('ok   ' if c else 'ÉCHEC',m)
def pas(g,n): g.evaluate('n=>(async()=>{for(let i=0;i<n;i++){JEUX.avance(1/20);await new Promise(r=>setTimeout(r,0));}})()',n)
def ouvrir(c,err):
    g=c.new_page(); g.set_default_timeout(180000); g.on('pageerror',lambda e:err.append(str(e))); g.goto(ADR); g.wait_for_function('window.JEUX'); g.evaluate('()=>{JEUX.PREF.vitesse=9;JEUX.muet=1}'); return g
JOUER='()=>{const P=JEUX.P;if(!P.E||P.E.fini>=0||!JEUX.peutAgir())return "";const a=JEUX.IA.choisir(P.E,"difficile");JEUX.agir(a);return a.k}'
ETAT='()=>{const P=JEUX.P;return P.E&&{t:P.E.tour,f:P.E.fini,o:P.occupe,E:JSON.stringify(P.E),ar:JEUX.V.argent,vrai:P.E.j.map(p=>p.argent),nb:JEUX.VILLE.b.length,mo:JEUX.VILLE.m.length}}'
srv=subprocess.Popen([sys.executable,'-m','http.server',PORT,'-d',D],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    # 1. contre l'IA
    err=[]; c=b.new_context(viewport={'width':1000,'height':600}); g=ouvrir(c,err); g.click('[data-a=ia]'); t0=time.time(); repris=False
    while time.time()-t0<240:
        pas(g,8); g.evaluate(JOUER); e=g.evaluate(ETAT)
        if e['t']>=12 and not repris:
            repris=True; g.reload(); g.wait_for_function('window.JEUX'); g.evaluate('()=>{JEUX.PREF.vitesse=9;JEUX.muet=1}'); g.click('[data-a=reprendre]'); pas(g,10); r=g.evaluate(ETAT); ok(abs(r['t']-e['t'])<=1,f"reprise après rechargement : tour {e['t']} -> {r['t']}")
        if e['f']>=0 and not e['o']: break
    ok(e['f']>=0,f"partie contre l'IA finie au tour {e['t']}"); ok(e['ar']==e['vrai'],'argent affiché = argent réel'); ok(not err,f'aucune erreur {err[:2]}'); c.close()
    # 2. en ligne
    err=[]; c=b.new_context(viewport={'width':1000,'height':600})
    js=lambda t:(lambda r:r.fulfill(body=t,content_type='text/javascript'))
    c.route('**/firebase-app.js',js('export const initializeApp=()=>1')); c.route('**/firebase-auth.js',js('export const getAuth=()=>1,signInAnonymously=async()=>({user:{uid:Math.random().toString(36)}})'))
    c.route('**/firebase-firestore.js',lambda r:r.fulfill(path=D+'/atelier/faux/firestore.js',content_type='text/javascript'))
    H,I=ouvrir(c,err),ouvrir(c,err)
    H.click('[data-a=ligne]'); H.click('[data-n=creer]'); H.wait_for_selector('.codeg'); code=H.inner_text('.codeg'); I.click('[data-a=ligne]'); I.fill('.code',code.lower()); I.click('[data-n=rejoindre]')
    for _ in range(30): pas(H,2); pas(I,2); H.wait_for_timeout(50)
    ok(H.evaluate(ETAT) and I.evaluate(ETAT),'salle rejointe par code'); ok(H.evaluate('()=>JEUX.VILLE.saison()')==I.evaluate('()=>JEUX.VILLE.saison()'),'même saison des deux côtés'); coups=[0,0]; t0=time.time(); pauses=0; suivi=12
    while time.time()-t0<420:
        for j,g in enumerate((H,I)): coups[j]+=bool(g.evaluate(JOUER))
        pas(H,5); pas(I,5); H.wait_for_timeout(30); h=H.evaluate(ETAT)
        if h['t']>=suivi or h['f']>=0:      # on laisse la synchronisation se terminer, puis on compare
            suivi+=20
            for _ in range(25): pas(H,4); pas(I,4); H.wait_for_timeout(30)
            h,i=H.evaluate(ETAT),I.evaluate(ETAT); ok(h['E']==i['E'] and h['ar']==i['ar']==h['vrai'] and h['nb']==i['nb'] and h['mo']==i['mo'],f"tour {h['t']} : les deux écrans sont identiques")
            if h['f']>=0: break
    ok(h['f']>=0,f"partie en ligne finie au tour {h['t']}, coups {coups}"); ok(not err,f'aucune erreur {err[:2]}'); b.close()
finally: srv.kill()
print(sum(bilan),'/',len(bilan)); sys.exit(not all(bilan))
