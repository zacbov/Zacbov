# Extrait les modèles de l'ancien pharmaville.html vers des tableaux bruts (un .json par modèle)
import sys,json,re
from playwright.sync_api import sync_playwright
src=open(sys.argv[1],encoding='utf8').read().split('\n')
a=next(i for i,l in enumerate(src) if l=='<script>'); b=next(i for i in range(a,len(src)) if src[i]=='</script>')
js='\n'.join(src[a+1:b])
m=re.search(r'data:audio/mpeg;base64,([A-Za-z0-9+/=]+)','\n'.join(src[b:]))
import base64; open(sys.argv[3]+'/musique.mp3','wb').write(base64.b64decode(m.group(1)))
with sync_playwright() as p:
    g=p.chromium.launch().new_page(); g.on('pageerror',lambda e:print('ERR',e)); g.set_content('<html></html>')
    g.add_script_tag(path=sys.argv[2]); g.add_script_tag(content=js)
    r=g.evaluate('''()=>{const F={hopital:createHopitalModel,pharmacie:createPharmacieModel,maison:createMaisonModel,appart:createAppartModel,store:createStoreModel,store2:createStore2Model,store3:createStore3Model,route:createRoutePack},o={};
     for(const k in F){const m=F[k]();m.updateMatrixWorld(true);const L=[];m.traverse(c=>{if(!c.isMesh)return;let q=c.geometry.index?c.geometry.toNonIndexed():c.geometry.clone();q.applyMatrix4(c.matrixWorld);const M=c.material;
       L.push({nom:c.name,p:Array.from(q.attributes.position.array),n:Array.from(q.attributes.normal.array),c:q.attributes.color&&M.vertexColors?Array.from(q.attributes.color.array):null,ci:q.attributes.color?q.attributes.color.itemSize:0,col:[M.color.r,M.color.g,M.color.b],map:!!M.map,plat:!!M.flatShading,mat:c.matrixWorld.elements.slice(12,15)});});o[k]=L;}return o;}''')
for k,L in r.items():
    json.dump(L,open(f'{sys.argv[3]}/{k}.json','w'))
    P=[x for m in L for x in m['p']]; print(k,len(P)//9,'tri', [round(min(P[i::3]),2) for i in range(3)],[round(max(P[i::3]),2) for i in range(3)])
    print('   ',[(m['nom'],len(m['p'])//9,[round(x,2) for x in m['col']],'vc%d'%m['ci'] if m['c'] else '','MAP' if m['map'] else '') for m in L][:40])
