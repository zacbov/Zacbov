# portes dont un montant ne s'appuie sur aucun mur, et portes dont une face ne donne sur rien
import pickle
from base import *
from shapely import STRtree
R=pickle.load(open('regions.pkl','rb'))['REG'];K=pickle.load(open('bat3.pkl','rb')); P,PT,_,W=pickle.load(open('reseau.pkl','rb')); PD={p['i']:p for p in P}
TR={l:STRtree(R[l][0]) for l in R}
def et(l,x,y):
    q=Point(x,y)
    for k in TR[l].query(q):
        if R[l][0][k].contains(q): return R[l][1][k]
nf=nm=0
for v in K['VANT']:
    l=v['l'];x,y=v['m'][0]/U+OX,v['m'][2]/U+OZ;k=v['L']/U/2; u,n=v['u'],v['n']
    e=[et(l,x+u[0]*s*(k+2.5),y+u[1]*s*(k+2.5)) for s in(-1,1)]
    if any(q is not None for q in e): nf+=1; print('montant',l,round(x),round(y),'ouvrable' if v['ouvrable'] else 'fausse',round(v['L'],2),e,v['nom'][:30],[PD[i]['n'][:24] if i>=0 else '-' for i in v['p']])
    t=v['ep']/U
    c=[min(sum(1 for r in range(3,16,3) if et(l,x+n[0]*s*(t+r)+u[0]*w,y+n[1]*s*(t+r)+u[1]*w) is None) for w in(-k*.4,0,k*.4)) for s in(1,-1)]
    if v['ouvrable'] and max(c)>=2: nm+=1; print('MUR',l,round(x),round(y),c,v['nom'][:30],[PD[i]['n'][:24] if i>=0 else '-' for i in v['p']])
print('montants dans le vide',nf,'portes sur mur',nm,'sur',len(K['VANT']))
