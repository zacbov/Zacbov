import pickle,sys
from shapely.geometry import Point
from base import *
R=pickle.load(open('regions.pkl','rb'))['REG']; K=pickle.load(open('bat3.pkl','rb')); P,_,_,W=pickle.load(open('reseau.pkl','rb')); PD={p['i']:p for p in P}
for a in sys.argv[1:]:
    l,x,y=a.split(':'); q=Point(float(x),float(y)); b=[(L,g.area) for g,L in zip(*R[l]) if g.contains(q)]
    print(a,b[:1] or 'hors',[PD[z[0][1]]['n'] for z in b[:1] if z[0] and z[0][0] in 'ph'],'mur' if W[l].contains(q) else '','HM' if l in K['HM'] and K['HM'][l].contains(q) else '',[(p['i'],p['n']) for p in P if p['l']==l and p['g'].contains(q)])
