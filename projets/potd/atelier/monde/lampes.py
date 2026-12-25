# plafonniers : milieu des couloirs, grille dans les salles ; lampes déjà présentes dans l'ancien décor
import pickle,math,re
import numpy as np
from base import *
from zones import *
import heros as HE
K=pickle.load(open('bat3.pkl','rb')); PO=K['PO']; HM=K['HM']; L=[]      # (x,y,z, a (axe long), long, larg, puissance, zone, genre)
def place(p,g):
    x0,y0,x1,y1=g.bounds; e=3.3/U; b=g.buffer(-13); 
    if b.is_empty: b=g.buffer(-8)
    if b.is_empty: return []
    rect=g.area/((x1-x0)*(y1-y0))>.86 and min(x1-x0,y1-y0)*U>3.6
    if rect:
        nx,ny=max(1,round((x1-x0)/e)),max(1,round((y1-y0)/e)); return [(x0+(x1-x0)*(i+.5)/nx,y0+(y1-y0)*(j+.5)/ny) for i in range(nx) for j in range(ny)]
    X,Y=np.meshgrid(np.arange(x0+6,x1,10),np.arange(y0+6,y1,10)); from shapely import contains_xy,distance,points
    k=contains_xy(b,X.ravel(),Y.ravel()); pt=np.c_[X.ravel()[k],Y.ravel()[k]]
    if not len(pt): c=b.representative_point(); return [(c.x,c.y)]
    d=distance(points(pt),g.boundary); o=np.argsort(-np.minimum(d,38)+pt[:,0]*1e-5+pt[:,1]*1e-5); S=[]
    for i in o:
        if all((pt[i,0]-a)**2+(pt[i,1]-c)**2>(e*1.02)**2 for a,c in S): S.append(tuple(pt[i]))
    return S
for p in PO:
    if p['ext']: continue
    if p['cage']:
        c=G['STAIR_CAGES'][p['cage']]
        if c.get('type')=='spiral': continue
        q=box(c['x'],c['y'],c['x']+c['w'],c['y']+c['h']); m=q.centroid
        for sx,sy in((.25,.5),(.75,.5)) if min(c['w'],c['h'])>70 else ((.5,.5),): L.append((mx(c['x']+c['w']*sx),ALT[p['l']]+(3.2 if not p['haut'] else 3.3),mz(c['y']+c['h']*sy),0,.5,.5,1.5,lieu(p['l'],m.x,m.y,p['cage']),'plafonnier'))
        continue
    if p['n']=='Salle des actes':      # six lustres : la lumière part des bougies, pas du plafond
        if p['a']>50:
            for x_ in(.22,.78):
                for d_ in(4.9,9.6,14.6):
                    for a_ in(0,2.1,4.2): L.append((mx(4080-(4080-3886)*x_)+.62*math.cos(a_),4.1,mz(2144)-d_+.62*math.sin(a_),0,0,0,2.6,lieu('rdc',3980,1900),'heros',90.,.3))
        continue
    amph='Amphi' in p['n'] and 'Boudier' not in p['n']
    if amph and p['l'] in('rdc','ssol2'): continue
    g=p.get('neuf',p['g'])
    if amph:
        nom=[k for k in K['AMPH'] if k in p['n']]; 
        if nom: 
            if 'salle' not in p['s']: continue
            g=K['AMPH'][nom[0]]
        elif p['s']!='haut des gradins': pass
    for q in polys(g):
        if q.area*U*U<2.5: continue
        for x,y in place(p,q):
            y_=ALT[p['l']]+p['H']-.01
            if amph and p['s']!='amphithéâtre': y_=(0 if p['l']=='e1' else ALT['ssol2'])+7.29
            bd=q.bounds; ax=0 if (bd[2]-bd[0])>=(bd[3]-bd[1]) else 1
            L.append((mx(x),y_,mz(y),ax,1.2,.3 if not re.match('Labo|TP',p['n']) else .6,2.2 if amph else 1.35 if p['H']>4 else 1.,lieu(p['l'],x,y),'plafonnier'))
for d_,h_ in((3.6,2.55),(7.2,2.55),(10.8,2.55),(16.9,2.42)): L.append((mx(3450),h_,mz(478)+d_,0,0,0,4.,lieu('rdc',3450,478+d_/U),'heros',90.,.3))      # lampes rondes du hall des étudiants
for x_,y_,w_ in((4050,822,1.6),(3380,985,1.2)): L.append((mx(x_),2.7,mz(y_),0,0,0,w_,lieu('rdc',x_,y_),'heros',90.,.3))      # cabine téléphonique, passage vers l'amphithéâtre Moissan
n=len(L); from collections import Counter
C=Counter()
for q in HE.I['lum']:
    z=q['p']; x,y=px_(z[0]) if False else z[0]/U+OX,z[2]/U+OZ; h=z[1]*(H0/3.3 if z[1]<0 else 1); C[(q['t'],round(q.get('r') or 0,2))]+=1
    if y<806 and 3985<x<4204 and h>-1: continue                        # ancien escalier
    if x>4720 and y<1430 and h<0: continue
    if q['t'] not in('point','spot','neonp'): continue
    niv='e4' if h>14 else 'rdc' if h>-.2 else 'ssol1'
    if 3538<x<4212 and y<912 and h>2.5 and h<6.5: h=2.5+(h-2.5)*(1.02/2.7)
    if niv=='e4' and h>18.9: h=18.55                       # tubes de la bibliothèque : sous le plafond, pas dedans
    w=float(np.dot(q['c'],[.21,.72,.07]))
    L.append((z[0],h,z[2],0,0,0,float(min(2.4,{'point':q['w']/75,'spot':q['w']/260,'neonp':q['w']/30}[q['t']])),lieu(niv,x,y),'heros',float(q.get('w') or 0),float(q.get('r') or 0)))
print(n,'plafonniers',len(L)-n,'lampes reprises',C); w=np.array([l[6] for l in L[n:]]); print('puissances reprises',np.percentile(w,[5,25,50,75,95]) if len(w) else '')
L=[(*l[:6],l[6]*2.,*l[7:]) if l[8]=='heros' and NOMS[l[7]]=='honneur' else l for l in L]      # hall d'honneur : lampes doublées
pickle.dump(L,open('lampes.pkl','wb')); print([ (NOMS[l[7]],round(l[6],2),l[9:]) for l in L[n::37]])
