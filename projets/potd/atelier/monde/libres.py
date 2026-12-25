# passages dessinés comme des portes sur le plan mais restés sans vantail : largeur libre réelle et pièces reliées
import pickle
from base import *
R=pickle.load(open('regions.pkl','rb'))['REG'];K=pickle.load(open('bat3.pkl','rb')); PD={p['i']:p for p in K['PO']}; L=pickle.load(open('libre.pkl','rb')); n=0
for l,v in L.items():
    op=unary_union([g for g,b in zip(*R[l]) if b]).buffer(.15)
    def et(x,y):
        for g,b in zip(*R[l]):
            if b and g.contains(Point(x,y)): return b
    for ax,c,d in v:
        x,y,ux,uy,W=ax[:5]
        b=[et(x-uy*s*k,y+ux*s*k) for s,k in((1,14),(-1,14))]; nm=[PD[q[1]]['n'][:24] if q and q[0] in 'ph' and q[1] in PD else q for q in b]
        ln=LineString([(x-ux*60,y-uy*60),(x+ux*60,y+uy*60)]).intersection(op); w=max((g.length for g in (ln.geoms if hasattr(ln,'geoms') else [ln]) if g.length and g.distance(Point(x,y))<6),default=0)*U
        if nm[0]!=nm[1] and None not in nm and w<3.2: n+=1; print(l,round(x),round(y),(round(ux),round(uy)),'plan',round(W*U,2),'libre',round(w,2),nm,d.get('name'))
print(n,'sur',sum(len(v) for v in L.values()))
