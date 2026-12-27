# plafonniers : milieu des couloirs, grille dans les salles ; lampes déjà présentes dans l'ancien décor
import pickle,math,re
import numpy as np
from base import *
from zones import *
import heros as HE
K=pickle.load(open('bat3.pkl','rb')); PO=K['PO']; HM=K['HM']; CAGE_=[]; L=[]      # (x,y,z, a (axe long), long, larg, puissance, zone, genre)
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
        CAGE_.append((p,c))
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
# ---- contrôle : un plafonnier touche son plafond, laisse 2 m dessous et ne traverse aucun mur ; sinon il est remonté, décalé ou retiré
import audlampes as AU
SC_=AU.Sc(); CPT=dict(bons=0,remontes=0,decales=0,retires=0); L2=[]
def bon(l): h,b,c=AU.etat(SC_,*l[:6]); return h<.16 and b>=2.05 and all(c)
for l in L:
    if l[8]=='heros': L2.append(l); continue
    if bon(l): CPT['bons']+=1; L2.append(l); continue
    x,y,z,ax,lo,la=l[:6]; fait=None; y0=max(ALT[n_] for n_ in ALT if ALT[n_]<y-1.2)
    for r_ in(0,.35,.7,1.05,1.4):
        for a_ in range(8 if r_ else 1):
            X,Z=x+r_*math.cos(a_*math.pi/4),z+r_*math.sin(a_*math.pi/4); o=np.array([X,y0+1.7,Z]); H=float(SC_.r(o,[0,1,0])[0])
            if not .4<H<6: continue
            for ax_,lo_ in((ax,lo),(1-ax,lo),(ax,.6)):
                t=(X,y0+1.7+H-.01,Z,ax_,lo_,min(la,.3) if lo_==.6 else la,*l[6:])
                if t[1]<=y+1.3 and bon(t): fait=t; break
            if fait: break
        if fait: break
    if fait is None: CPT['retires']+=1
    else: CPT['remontes' if r_==0 else 'decales']+=1; L2.append(fait)
L=L2; print('plafonniers',CPT)
nF_=0
for p in PO:            # aucune pièce sans lampe
    if p['ext'] or p['cage'] or p['t']=='outdoor' or p['a']<1.1 or 'mphi' in p['n']: continue
    a_=ALT[p['l']]
    if any(a_+1<l[1]<a_+4.2 and p['g'].contains(Point(l[0]/U+OX,l[2]/U+OZ)) for l in L): continue
    g=p.get('neuf',p['g']); g=g if not g.is_empty else p['g']; g=max(g.geoms,key=lambda q:q.area) if hasattr(g,'geoms') else g; ok_=False; b=g.buffer(-4); x0,y0,x1,y1=g.bounds
    for q in [(b if not b.is_empty else g).representative_point()]+[Point(x0+(x1-x0)*i/6,y0+(y1-y0)*j/6) for i in range(1,6) for j in range(1,6)]:
        if not g.contains(q): continue
        X,Z=mx(q.x),mz(q.y); H=float(SC_.r(np.array([X,a_+1.7,Z]),[0,1,0])[0])
        if not .3<H<6: continue
        for ax_,lo_,la_ in((0,.6,.3),(1,.6,.3),(0,.3,.2),(1,.3,.2)):
            t=(X,a_+1.7+H-.01,Z,ax_,lo_,la_,1.6,lieu(p['l'],q.x,q.y),'plafonnier')
            if bon(t): L.append(t); nF_+=1; ok_=True; break
        if ok_: break
print('pièces rattrapées',nF_)
# ---- cages d'escalier : appliques fixées au mur, à portée de tête au-dessus des marches et des paliers
PV=np.array([v['m'] for v in K['VANT']]); PF=np.array([[f_[2][0],f_[2][1]+f_[5]/2,f_[2][2]] for f_ in K['FENP']]); rg_=np.random.default_rng(5); nA=0; SANSA=[]
DIR=np.array([[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],float)
for p,c in CAGE_:
    x0,x1,z0,z1=mx(c['x']),mx(c['x']+c['w']),mz(c['y']),mz(c['y']+c['h']); Y0=ALT[p['l']]; q=box(c['x'],c['y'],c['x']+c['w'],c['y']+c['h']).centroid; zn=lieu(p['l'],q.x,q.y,p['cage'])
    N=5000; P_=np.c_[rg_.uniform(x0,x1,N),rg_.uniform(Y0+1.9,Y0+H0+1.2,N),rg_.uniform(z0,z1,N)]; b=SC_.r(P_,np.tile([0,-1,0],(N,1))); h=SC_.r(P_,np.tile([0,1,0],(N,1))); k=(b>2.0)&(b<2.45)&(h>.3)&(P_[:,1]-b>Y0-.2)&(P_[:,1]-b<Y0+H0-.3); P_=P_[k]; C_=[]
    for o in P_:
        w=SC_.r(np.tile(o,(4,1)),DIR); i=int(np.argmin(w)); d=DIR[i]
        if not .12<w[i]<.9: continue
        t=np.array([d[2],0,d[0]]); E_=np.array([o+t*a_+np.array([0,b_,0]) for a_ in(-.28,0,.28) for b_ in(-.12,.12)]); w2=SC_.r(E_,np.tile(d,(6,1)))
        if abs(w2-w[i]).max()>.012: continue
        m=o+d*w[i]; e=o-d*0
        if SC_.r(m-d*.05,-d)[0]<.9: continue                       # il faut de l'air devant
        if len(PV) and (np.hypot(PV[:,0]-m[0],PV[:,2]-m[2])[abs(PV[:,1]-m[1]+1.2)<1.8]<1.0).any(): continue
        if (np.hypot(PF[:,0]-m[0],PF[:,2]-m[2])[abs(PF[:,1]-m[1])<1.5]<1.2).any(): continue
        C_.append((m,d))
    ch=[]
    for _ in range(2 if min(c['w'],c['h'])>45 else 1):
        if not C_: break
        s_=[min([np.linalg.norm(m-n_) for n_,_ in ch] or [0]) if ch else SC_.r(m-d*.05,-d)[0] for m,d in C_]; i=int(np.argmax(s_))
        if ch and s_[i]<1.8: break
        ch.append(C_[i])
    if not ch: SANSA.append((p['l'],p['n'],round(q.x),round(q.y))); continue
    for m,d in ch:
        nA+=1; L.append((*[float(v) for v in m-d*.24],0,0,0,1.9 if len(ch)>1 else 2.6,zn,'heros',0.,0.)); L.append((float(m[0]),float(m[1]),float(m[2]),float(math.atan2(-d[0],-d[2])),.5,-.09,0.,zn,'applique'))
print('appliques',nA,'cages sans applique',SANSA)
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
print(n,'luminaires',len(L)-n,'lampes reprises',C); w=np.array([l[6] for l in L[n:]]); print('puissances reprises',np.percentile(w,[5,25,50,75,95]) if len(w) else '')
L=[(*l[:6],l[6]*2.,*l[7:]) if l[8]=='heros' and NOMS[l[7]]=='honneur' else l for l in L]      # hall d'honneur : lampes doublées
pickle.dump(L,open('lampes.pkl','wb')); print([ (NOMS[l[7]],round(l[6],2),l[9:]) for l in L[n::37]])
