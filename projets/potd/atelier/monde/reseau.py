# réseau des pièces : composantes, portes, contacts directs, escaliers
from lieux import *
import math,pickle
import numpy as np
from shapely.strtree import STRtree
def solide(l):
    L=G['lv'][l]; a=[box(w['x'],w['y'],w['x']+w['w'],w['y']+w['h']) for w in L['walls'] if (w.get('k') or 0)==0 and not w.get('sk')]
    for o in L['obl']:
        if (o.get('k') or 0)==0: a.append(LineString([(o['ax'],o['ay']),(o['bx'],o['by'])]).buffer(o['t']/2,cap_style=3))
    return unary_union(a)
P=[]      # composantes : dict(l,n,t,s,c,g(polygone libre),rid)
W={}
for l in NIV:
    W[l]=solide(l)
    for k,r in R.items():
        if r['l']!=l: continue
        g=r['g'].difference(W[l]); g=g.buffer(-.8,join_style=2).buffer(.8,join_style=2)
        for q in (g.geoms if hasattr(g,'geoms') else [g]):
            if q.is_empty or q.area*MP*MP<.8: continue
            P.append(dict(l=l,n=r['n'],t=r['t'],s=r['s'],c=r['c'],g=q,rid=k[1],a=q.area*MP*MP))
for i,p in enumerate(P): p['i']=i
def axe(d):
    # ligne du vantail : (x,y) milieu, (ux,uy) direction, L longueur
    if d.get('obl'): o=d['obl']; return (o['hx']+o['dx']*o['L']/2,o['hy']+o['dy']*o['L']/2,o['dx'],o['dy'],o['L'])
    sl=[] if d.get('noWall') else (d.get('slabs') or []); aw=sum(s['w']*s['h'] for s in sl if s['w']>=s['h']); ah=sum(s['w']*s['h'] for s in sl if s['w']<s['h'])
    h=(aw>=ah) if sl else d['w']>=d['h']; sp=d.get('span')
    if sp and max(abs(sp[0]),abs(sp[1]))>8 and min(abs(sp[0]),abs(sp[1]))<.45*max(abs(sp[0]),abs(sp[1])):      # le sens du vantail dessiné sur le plan l'emporte
        h2=abs(sp[0])>=abs(sp[1])
        if h2!=h:
            x0,y0,x1,y1=d['x'],d['y'],d['x']+d['w'],d['y']+d['h']; g_=d.get('hinge') or [(x0+x1)/2,(y0+y1)/2]; m=[s for s in sl if (s['w']>=s['h'])==h2]
            if h2: yc=(min(s['y'] for s in m)+max(s['y']+s['h'] for s in m))/2 if m else g_[1]; return ((x0+x1)/2,yc if abs(yc-g_[1])<9 else g_[1],1,0,x1-x0)
            xc=(min(s['x'] for s in m)+max(s['x']+s['w'] for s in m))/2 if m else g_[0]; return (xc if abs(xc-g_[0])<9 else g_[0],(y0+y1)/2,0,1,y1-y0)
    q=[s for s in sl if (s['w']>=s['h'])==h]
    if q: x0=min(s['x'] for s in q);y0=min(s['y'] for s in q);x1=max(s['x']+s['w'] for s in q);y1=max(s['y']+s['h'] for s in q)
    else: x0,y0,x1,y1=d['x'],d['y'],d['x']+d['w'],d['y']+d['h']
    return ((x0+x1)/2,(y0+y1)/2,1,0,x1-x0) if h else ((x0+x1)/2,(y0+y1)/2,0,1,y1-y0)
A=defaultdict(set); PORTES=[]
for l in NIV:
    ps=[p for p in P if p['l']==l]; T=STRtree([p['g'] for p in ps])
    def en(x,y):
        q=Point(x,y); b=[ps[k] for k in T.query(q.buffer(3)) if ps[k]['g'].distance(q)<3]
        return min(b,key=lambda p:p['g'].distance(q))['i'] if b else -1
    for n,d in enumerate(G['lv'][l]['doors']):
        x,y,ux,uy,L=axe(d); nx,ny=-uy,ux; c=[]
        for s in(1,-1):
            r=-1
            for e in(8,12,16,22,28):
                r=en(x+nx*e*s,y+ny*e*s)
                if r>=0: break
            c.append(r)
        PORTES.append(dict(l=l,n=n,d=d,ax=(x,y,ux,uy,L),c=c,baie=bool(d.get('baie')),sc=bool(d.get('sealed'))))
        if min(c)>=0 and c[0]!=c[1] and not d.get('sealed'): A[c[0]].add((c[1],'p',len(PORTES)-1)); A[c[1]].add((c[0],'p',len(PORTES)-1))
    gb=[p['g'].buffer(1.2,join_style=2) for p in ps]; TB=STRtree(gb)
    for a in range(len(ps)):
        for b in TB.query(gb[a]):
            if b<=a: continue
            z=gb[a].intersection(gb[b]).area
            if z>2.4*8: A[ps[a]['i']].add((ps[b]['i'],'c',0)); A[ps[b]['i']].add((ps[a]['i'],'c',0))
# escaliers : une cage relie les paliers de ses niveaux
for sid,c in G['STAIR_CAGES'].items():
    q=box(c['x'],c['y'],c['x']+c['w'],c['y']+c['h']).buffer(4); v=[l for l in c['levels'] if l in NIV]; f={}
    for l in v:
        f[l]=[p['i'] for p in P if p['l']==l and p['t'] in('stair','stairwell') and p['g'].intersection(q).area>.5*p['g'].area]
    for a,b in zip(v,v[1:]):
        for i in f[a]:
            for j in f[b]: A[i].add((j,'e',sid)); A[j].add((i,'e',sid))
if __name__=='__main__':
    pickle.dump((P,PORTES,dict(A),W),open('reseau.pkl','wb')); print(len(P),'pièces',len(PORTES),'portes')
    # parcours en restant dans les couloirs, escaliers et dehors
    lib=lambda p: p['t'] in('corridor','outdoor','stair','stairwell')
    D=[p['i'] for p in P if p['l']=='rdc' and p['t']=='corridor' and p['g'].contains(Point(3700,1600))][0]; vu={D}; f=[D]
    while f:
        i=f.pop()
        for j,*_ in A.get(i,()):
            if j not in vu and lib(P[j]): vu.add(j); f.append(j)
    print('atteint',len(vu)); 
    for p in P:
        if lib(p) and p['i'] not in vu and p['a']>4: print('isolé',p['l'],p['i'],p['t'][:5],p['n'][:40],round(p['a']),[int(q) for q in p['g'].bounds],'voisins:',[(P[j]['n'][:26],round(P[j]['a']),t) for j,t,_ in A.get(p['i'],())][:6])
