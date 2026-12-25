# fidélité : depuis des points au hasard des pièces ouvertes, distance au premier mur dans le jeu et dans le plan
from audit import *
import shapely
P_,PO_,A_,W_=pickle.load(open('reseau.pkl','rb')); N_=int(sys.argv[1]) if len(sys.argv)>1 else 40000
rg=np.random.default_rng(23); R_=pickle.load(open('regions.pkl','rb'))['REG']; tot=[0]*6; mau=defaultdict(int); LI={}
for l in NV:
    X=[];
    fermees=unary_union([p['g'] for p in P_ if p['l']==l and p['i'] not in {q['i'] for q in K['PO']}])
    port=unary_union([d['g'] for d in K['DR'] if d['l']==l and d['ouvrable']]+[d['g'] for d in K['DR'] if d['l']==l and d['baie']] or [Polygon()])
    mur=W_[l].difference(port.buffer(.3)); faux=unary_union([d['g'] for d in K['DR'] if d['l']==l and not d['ouvrable'] and not d['baie']] or [Polygon()])
    ob=unary_union([mur,faux,fermees]); T_=shapely.STRtree(polys(ob))
    I_=np.nonzero(np.array([q==l for q in np.array([min(NV,key=lambda q:abs(NV[q]-y)) for y in np.round(HN[s],1)])]))[0] if len(s) else []
    if not len(I_): continue
    ii=rg.choice(I_,N_//8); px=(CI[CN[s[ii]]]+.5)*2; py=(CJ[CN[s[ii]]]+.5)*2; hh=HN[s[ii]]; k=np.abs(hh-NV[l])<.25; px,py,hh=px[k],py[k],hh[k]
    an=rg.uniform(0,2*math.pi,len(px)); d=np.c_[np.cos(an),0*an,np.sin(an)].astype(np.float32); o=np.c_[mx(px),hh+1.9,mz(py)].astype(np.float32)
    r=S.run(o,d,output=1)['tfar']; LS=shapely.linestrings(np.stack([np.c_[px,py],np.c_[px+np.cos(an)*700,py+np.sin(an)*700]],1)); pl=np.full(len(px),700.)
    a_,b_=T_.query(LS,predicate='intersects'); g_=T_.geometries
    dist=shapely.distance(shapely.points(px[a_],py[a_]),shapely.intersection(LS[a_],g_[b_])); np.minimum.at(pl,a_,dist); pl*=U; r=np.minimum(r,700*U); k=pl<30
    e=(r-pl)[k]; print(l,len(e),'à 15 cm près',round((abs(e)<.15).mean(),3),'plus loin >0,5 m',round((e>.5).mean(),4),'plus près >0,5 m',round((e<-.5).mean(),4))
    LI[l]=[(round(a),round(b),round(float(c),1),round(float(d_),1),round(math.cos(t),2),round(math.sin(t),2)) for a,b,c,d_,t in zip(px[k][e>.5],py[k][e>.5],pl[k][e>.5],r[k][e>.5],an[k][e>.5])]
pickle.dump(LI,open('fidele.pkl','wb'))
