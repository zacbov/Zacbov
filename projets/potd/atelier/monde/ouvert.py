# choix des pièces ouvertes : couloirs, escaliers, dehors, salles des étudiants, et ce qu'il faut traverser pour les relier
import pickle,re,heapq
from lieux import *
P,PORTES,A,W=pickle.load(open('reseau.pkl','rb'))
ESS=[r'^Salle [A-S] · ',r'^Amphi',r'^TP ',r'^Salle Acip',r'^Informatique (verte|bleue)',r'^Espace Courtois',r'^Salle Quinine',r'^Salle Aspirine',r'^Labo \d+$',r'^Labo TP',r'^Circulation interlabo',r'^Salle Caventou',r'^Salle Pelletier',r'^Salle Bolet',r'^Salle Cèpe',r'^Salle Girolle',r'^Salle PEPS',r'^Salle Parmentier',r'^Salle des actes',r'^Hall des étudiants',r'^Restaurant universitaire',r'^Espace vente',r'^Salle Vauquelin',r'^Salle Houël',r'^Salle des Thèses',r'^Salle CAR-T',r'^Salle Fialon',r'^Salle Dorveaux',r'^Musée Tillequin',r'^Galerie des pots',r'^Salle René Fabre',r'^Hall ',r'^Salle de convivialité',r'^Espace PHI',r'^Circulation horloge']
ess=lambda p: any(re.match(e,p['n']) for e in ESS) and p['a']>3
lib=lambda p: p['t'] in('corridor','outdoor','stair','stairwell')
REJET=re.compile('Terrasse$|Chambre|Animalerie')
def calcule():
    D=[p['i'] for p in P if p['l']=='rdc' and p['t']=='corridor' and p['g'].contains(Point(3700,1600))][0]
    vu={D}
    def etend():
        f=list(vu)
        while f:
            i=f.pop()
            for j,*_ in A.get(i,()):
                if j not in vu and (lib(P[j]) or ess(P[j])): vu.add(j); f.append(j)
    etend(); ajout=[]
    NON=[('e3',4686,168),('rdc',3339,1909),('e2',3549,2373),('ssol1',3411,1443),('ssol1',3621,1647),('ssol1',3549,764),('ssol1',3081,1704),('ssol1',3357,1626),('e4',2748,99),('e4',3369,516),('e5',4353,603),('e4',4110,1473)]
    non=lambda p: any(p['l']==l and abs(p['g'].bounds[0]-x)<9 and abs(p['g'].bounds[1]-y)<9 for l,x,y in NON)
    cible=lambda p: not non(p) and ((ess(p) and p['a']>25) or (p['t'] in('corridor',) and p['a']>5) or (p['t'] in('stair','stairwell') and p['a']>15))
    while True:
        dist={i:0 for i in vu}; prev={}; h=[(0,i) for i in vu]; heapq.heapify(h); fin=None
        while h:
            d,i=heapq.heappop(h)
            if d>dist[i]: continue
            if i not in vu and cible(P[i]): fin=i; break
            for j,t,_ in A.get(i,()):
                c=d+(0.1 if lib(P[j]) or ess(P[j]) else 25+P[j]['a']*.5)
                if c<dist.get(j,1e9): dist[j]=c; prev[j]=i; heapq.heappush(h,(c,j))
        if fin is None or dist[fin]>130: break
        i=fin; ch=[]
        while i not in vu: ch.append(i); i=prev[i]
        t=[j for j in ch if not lib(P[j]) and not ess(P[j])]; ajout+=t; vu.update(ch); etend()
        print('pour',P[fin]['l'],P[fin]['n'][:36],round(P[fin]['a']),'->',[(P[j]['n'][:30],round(P[j]['a'])) for j in t])
    return vu,ajout
PRIVE=re.compile('Chambre|Salon|Cuisine|Académie')
FORCE=[('ssol1',3240,127),('e2',2589,1230),('rdc',747,282),('e5',3960,2352)]     # passages sans lesquels une aile reste coupée
FERME=[('ssol2',2892,1326),('rdc',1212,243),('e1',1212,243),('e1',3402,1038),('rdc',3381,1353),('e1',3378,1353),('e2',2553,2115),('e2',2586,2130)]     # rampe du -3 et recoins sans issue
def ouvre():
    vu,aj=calcule(); vu={i for i in vu if not PRIVE.search(P[i]['n'])}
    vu|={p['i'] for p in P for l,x,y in FORCE if p['l']==l and abs(p['g'].bounds[0]-x)<9 and abs(p['g'].bounds[1]-y)<9}
    vu-={p['i'] for p in P for l,x,y in FERME if p['l']==l and abs(p['g'].bounds[0]-x)<9 and abs(p['g'].bounds[1]-y)<9}
    # on retire les morceaux que plus rien ne relie
    D=[p['i'] for p in P if p['l']=='rdc' and p['t']=='corridor' and p['g'].contains(Point(3700,1600))][0]; ok={D}; f=[D]
    while f:
        for j,*_ in A.get(f.pop(),()):
            if j in vu and j not in ok: ok.add(j); f.append(j)
    return ok,aj
# ---- pièces derrière une porte fermée à clé : tout ce que relie une porte, sauf logements, locaux techniques, réserves dangereuses, animalerie
EXCLU=re.compile(r"Chambre(?! (de culture|noire))|Salon|Cuisine|Acad[ée]mie|Salle de bain|S[ée]jour|Salle [àa] manger|^Local|^Locaux|animal|comportement|grenouille|biberon|cages|autoclave|TGBT|transfo|haute tension|onduleur|lectrique|serv(er|eur)|compteur|gaz|azote|solvant|distillation|alcool|produits? chimi|animerie|risques|livraison|machinerie|technique|d[ée]chets|batterie|financier|informatique$|projection|mise au frais|atelier|surveillance|s[ée]curit[ée]|chaufferie|sous-station|CTA|Monte|Rampe|VTP aile|Combles|combles|mphi|gradins|ovo[iï]de|Terrasse|Kiosque|Jardin",re.I)
def cle(vu):
    NG=[('e3',4686,168),('rdc',3339,1909),('e2',3549,2373),('ssol1',3411,1443),('ssol1',3621,1647),('ssol1',3549,764),('ssol1',3081,1704),('ssol1',3357,1626),('e4',2748,99),('e4',3369,516),('e5',4353,603),('e4',4110,1473)]+FERME
    ng=lambda p: any(p['l']==l and abs(p['g'].bounds[0]-x)<9 and abs(p['g'].bounds[1]-y)<9 for l,x,y in NG)
    n=set(vu); f=list(vu)
    while f:
        for j,*_ in A.get(f.pop(),()):
            p=P[j]
            if j in n or p['t'] in('outdoor','stair','stairwell') or p['a']<2.2 or EXCLU.search(p['n']) or ng(p): continue
            n.add(j); f.append(j)
    return n
if __name__=='__main__':
    vu,aj=ouvre(); pickle.dump(vu,open('ouvert_base.pkl','wb')); vu=cle(vu); pickle.dump(vu,open('ouvert.pkl','wb')); s=0; print('pièces',len(vu))
    for l in NIV:
        a=sum(P[i]['a'] for i in vu if P[i]['l']==l and P[i]['t']!='outdoor'); s+=a; print(l,round(a),end=' | ')
    print('total intérieur',round(s)); 
    for p in P:
        if p['i'] not in vu and ((ess(p) and p['a']>8) or (lib(p) and p['a']>5)): print('PAS OUVERT',p['l'],p['n'][:40],round(p['a']),[int(q) for q in p['g'].bounds])
