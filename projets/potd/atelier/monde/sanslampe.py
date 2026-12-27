import pickle
from base import *
K=pickle.load(open('bat3.pkl','rb')); L=pickle.load(open('lampes.pkl','rb')); B=pickle.load(open('ouvert_base.pkl','rb')); n=0
for p in K['PO']:
    if p['ext'] or p['cage'] or p['t']=='outdoor': continue
    a=ALT[p['l']]
    if not any(a+1<l[1]<a+(9 if 'mphi' in p['n'] else 4.2) and p['g'].contains(Point(l[0]/U+OX,l[2]/U+OZ)) for l in L): n+=1; print(p['l'],p['n'][:26],round(p['a'],1),p['i'] in B,[round(v) for v in p['g'].bounds])
print(n)
