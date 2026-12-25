# murs isolés au milieu d'un espace praticable (avec ou sans porte)
import pickle
from base import *
R=pickle.load(open('regions.pkl','rb'))['REG'];K=pickle.load(open('bat3.pkl','rb')); PD={p['i']:p for p in K['PO']}; n=0; O=[]
CG=[(c['x']-6,c['y']-6,c['x']+c['w']+6,c['y']+c['h']+6) for c in G['STAIR_CAGES'].values()]
for l in R:
    # portes praticables ou non : le vantail n'est pas un appui
    op=unary_union([g for g,b in zip(*R[l]) if b]).buffer(.3)
    for q in polys(op):
        for i in q.interiors:
            h=Polygon(i); x0,y0,x1,y1=h.bounds
            if h.area*U*U>9: continue
            c=h.centroid
            if any(a<c.x<e and b<c.y<f for a,b,e,f in CG): continue
            h2=h.minimum_rotated_rectangle; e=np.array(h2.exterior.coords); d=sorted([np.hypot(*(e[1]-e[0])),np.hypot(*(e[2]-e[1]))]) if h2.geom_type=='Polygon' else [0,0]
            dr=[k for k,v in enumerate(K['VANT']) if v['l']==l and h.buffer(10).contains(Point(v['m'][0]/U+OX,v['m'][2]/U+OZ))]
            tl={b for g,b in zip(*R[l]) if b and g.buffer(2).intersects(h)}; nm={PD[b[1]]['n'] for b in tl if b[0]=='p'}; seul=len(nm)==1 and not any(b[0] in 'hax' for b in tl); long_=d[1]*U
            if seul and (long_<5.3) and not any(PD[b[1]]['cage'] or 'mphi' in PD[b[1]]['n'] or PD[b[1]]['ext'] for b in tl if b[0]=='p'): O.append((l,h.wkt,max((b[1] for b in tl if b[0]=='p'),key=lambda i:PD[i]['a'])))
            else: continue
            z=[PD[b[1]]['n'][:22] for g,b in zip(*R[l]) if b and b[0]=='p' and g.buffer(3).intersects(h)]
            print(l,round(c.x),round(c.y),'long',round(d[1]*U,2),'ép',round(d[0]*U,2),'aire',round(h.area*U*U,2),'portes',len(dr),z[:2]); n+=1
print(n)

pickle.dump(O,open('ilots.pkl','wb'))
