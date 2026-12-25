# amphithéâtres, dehors, murets, façades, toits
from batir2 import *
# ------------------------------------------------------------------ gradins
PLACES=[]     # bancs d'amphithéâtre et tables : (type, x,y,z, angle, longueur, zone, niveau)
def gradins(F,x0,axe,sens,hs,prof,zone,l,y0,allees,rang0=1,pup=True):
    """F : emprise (plan) ; les rangs s'éloignent de x0 selon l'axe ('x' ou 'y') dans le sens donné ; hs : hauteurs successives"""
    bx0,by0,bx1,by1=F.bounds
    for k,h in enumerate(hs):
        a,b=x0+sens*prof*k,x0+sens*prof*(k+1); a,b=min(a,b),max(a,b); last=k==len(hs)-1
        if last: b=max(b,bx1 if axe=='x' and sens>0 else by1 if axe=='y' and sens>0 else b); a=min(a,(bx0 if axe=='x' else by0) if sens<0 else a)
        R_=box(a,by0-5,b,by1+5) if axe=='x' else box(bx0-5,a,bx1+5,b)
        g=F.intersection(R_)
        if g.is_empty: continue
        hp=hs[k-1] if k else 0
        D.plat(g,y0+h,True,PARQ,(196,176,150),0,zone,l,px=.2)
        # contremarche
        e=(a if sens>0 else b)+0.0
        ln=(LineString([(e,by0-5),(e,by1+5)]) if axe=='x' else LineString([(bx0-5,e),(bx1+5,e)])).intersection(F.buffer(.5))
        for s in (ln.geoms if hasattr(ln,'geoms') else [ln]):
            if s.geom_type!='LineString' or s.length<2 or h-hp<.01: continue
            (xa,ya),(xb,yb)=s.coords[0],s.coords[-1]; O=np.array([mx(xa),y0+hp,mz(ya)]); w=np.array([mx(xb)-mx(xa),0,mz(yb)-mz(ya)]); L=np.linalg.norm(w); w/=L; n=np.array([-w[2],0,w[0]]); v=np.array([-sens,0,0]) if axe=='x' else np.array([0,0,-sens])
            if n@v<0: O=O+w*L; w=-w
            D.rect(O,w,(0,1,0),L,h-hp,BOIS,(150,112,74),0,zone,l,px=.2)
            # demi-marches dans les allées
            for al in allees:
                q=box(e-sens*0,al-13,e+sens*0,al+13) if False else None
        for al in allees:                       # demi-marche d'allée
            d2=prof*.5; a1,b1=(a-sens*0,a+d2) if sens>0 else (b-d2,b)
            pr=h-hp
            if pr>.24:
                c0,c1=((a-d2*.9,a) if sens>0 else (b,b+d2*.9)); 
                (D.boite(mx(c0),mx(c1),y0+hp,y0+hp+pr/2,mz(al-13),mz(al+13),PARQ,(170,150,126),0,zone,l,'xXYzZ',.2) if axe=='x' else D.boite(mx(al-13),mx(al+13),y0+hp,y0+hp+pr/2,mz(c0),mz(c1),PARQ,(170,150,126),0,zone,l,'xXYzZ',.2))
        if not pup or k<rang0 or (last): continue
        # bancs entre les allées, face à la chaire
        m=(a+b)/2; L=(by0,by1) if axe=='x' else (bx0,bx1); z=[L[0]+8]+[q for al in allees for q in(al-14,al+14)]+[L[1]-8]
        for u0,u1 in zip(z[::2],z[1::2]):
            c=LineString([(m,u0),(m,u1)] if axe=='x' else [(u0,m),(u1,m)]).intersection(F.buffer(-10))
            for s in (c.geoms if hasattr(c,'geoms') else [c]):
                if s.geom_type!='LineString' or s.length<30: continue
                (xa,ya),(xb,yb)=s.coords[0],s.coords[-1]; PLACES.append(('banc',(xa+xb)/2,(ya+yb)/2,y0+h,{('x',1):math.pi/2*-1,('x',-1):math.pi/2,('y',1):math.pi,('y',-1):0}[(axe,sens)],s.length*U,zone,l))
for nom,ya in(('Moissan',(1134,1272)),('Guignard',(1884,2016))):
    b=trouve('rdc',nom,'scène'); h=trouve('e1',nom,'salle'); m=trouve('e1',nom,'haut'); F=AMPH[nom].buffer(.4,join_style=2)
    x0=3270; n=9; prof=(x0-3110)/n; hs=[H0*(k+1)/n for k in range(n)]+[H0]*3+[H0+.3,H0+.6,H0+.9]
    hs=hs[:n]+[H0,H0,H0+.28,H0+.56,H0+.84]; pass
    gradins(F,x0,'x',-1,hs,prof,h['i'],'e1',0,ya); D.plat(F.intersection(box(x0,0,4000,3000)),.0,True,PARQ,(190,170,140),0,b['i'],'rdc')
    D.boite(mx(3296),mx(3312),0,.95,mz(F.centroid.y-60),mz(F.centroid.y+60),BOIS,(130,92,60),0,b['i'],'rdc','xXYzZ')
    D.plat(AMPHI[('e1',nom)][0],7.3,False,PLAFD,(214,210,198),2,h['i'],'e1')
    # murs du bas, du sol de l'estrade au premier étage, là où seul le premier étage en avait
    q=orient(F,1.0)
for nom,sens in(('Bussy',-1),('Bourquelot',1)):
    b=trouve('ssol2',nom,'scène'); F=max(polys(b['g']),key=lambda q:q.area); x0_,y0_,x1_,y1_=F.bounds; e=(y1_-72) if sens<0 else (y0_+72); n=17; prof=348/n
    hs=[H0*(k+1)/n for k in range(n)]; al=[x0_+(x1_-x0_)/3,x0_+(x1_-x0_)*2/3]
    gradins(F,e,'y',sens,hs,prof,b['i'],'ssol2',ALT['ssol2'],al)
    D.plat(F.intersection(box(0,e,5000,3000) if sens<0 else box(0,0,5000,e)),ALT['ssol2'],True,PARQ,(190,170,140),0,b['i'],'ssol2')
    cy=(e+36) if sens<0 else (e-36); D.boite(mx((x0_+x1_)/2-70),mx((x0_+x1_)/2+70),ALT['ssol2'],ALT['ssol2']+.95,mz(cy-9),mz(cy+9),BOIS,(130,92,60),0,b['i'],'ssol2','xXYzZ')
    h=trouve('ssol1',nom,'haut des gradins'); D.plat(AMPHI[('ssol1',nom)][0],ALT['ssol2']+7.3,False,PLAFD,(214,210,198),2,h['i'],'ssol1')
    for g_ in polys(AMPHI[('ssol1',nom)][0].difference(F.buffer(-.05))):      # seuils et haut des gradins, jusqu'au nu du mur
        if g_.centroid.y>e if sens>0 else g_.centroid.y<e: D.plat(g_,ALT['ssol1'],True,PARQ,(196,176,150),0,h['i'],'ssol1',px=.2)
# ------------------------------------------------------------------ dehors : sols hors de l'ancien décor
def hors(l,g):
    h=HM.get(l); return g.difference(h) if h is not None else g
for p in PO:
    if p['t']!='outdoor': continue
    g=hors(p['l'],p['g'])
    if p['l']=='rdc': g=g.difference(box(4094,890,4860,2300)).difference(box(3200,500,3363,1000))
    if p['l']=='ssol1': g=g.difference(AILE9).difference(RAMPE_P)
    for q in polys(g):
        if q.area*U*U<.6: continue
        c=q.representative_point(); m=HERBE if (p['l']=='ssol1' and c.y>1086 and c.x<2560) or p['l']=='entresol' else BITUME if p['l']=='ssol1' and c.y<918 else GRAVIER
        D.plat(q,ALT[p['l']]+(.0 if m!=HERBE else -.002),True,m,(255,255,255),0,p['i'],p['l'],px=.5,dalle=30)
from rue import A_,B_,C_
RUE_=LineString([A_,C_])
# ------------------------------------------------------------------ murets et garde-corps
def visible_dehors(l,x,y): return True
for l in NIV:
    zg=unary_union([p['g'] for p in PO if p['l']==l]).buffer(10)
    for w in G['lv'][l]['walls']:
        if (w.get('k') or 0)!=1 or w.get('rail'): continue
        b_=box(w['x'],w['y'],w['x']+w['w'],w['y']+w['h'])
        if not b_.intersects(zg): continue
        if HM.get(l) is not None and HM[l].buffer(4).contains(b_.centroid): continue
        if l=='rdc' and w['x']>4090: continue
        if l=='ssol1' and (RUE_.distance(b_)<60 or b_.centroid.x<1330 and any(LineString(pl).distance(b_)<46 for pl in CAGES['rpP']['walls'])): continue      # murets en escalier : la grille et les murs de la rampe suffisent
        if l=='ssol1' and 2480<b_.centroid.x<2520 and 1090<b_.centroid.y<2290:      # muret de la douve : on passe entre les deux volées du perron et aux deux bouts
            for y0_,y1_ in((1100,1424),(1720,2284)):
                q_=b_.intersection(box(2000,y0_,3000,y1_))
                if q_.area>1: boxpx(*[(q_.bounds[i]) for i in(0,1,2,3)],ALT[l]-.3,ALT[l]+.95,PIERRE,(236,230,216),next((p['i'] for p in PO if p['l']==l and p['g'].distance(q_)<8),0),l,'xXYyzZ')
            continue
        z=next((p['i'] for p in PO if p['l']==l and p['g'].distance(b_)<8),0); y=ALT[l]; boxpx(w['x'],w['y'],w['x']+w['w'],w['y']+w['h'],y-.3,y+.95,PIERRE,(236,230,216),z,l,'xXYzZ')
# ------------------------------------------------------------------ façades et toits
import heros as HE, trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
fv=[];ft=[];n=0
for m in HE.H['m']:
    if m['mat'] in('taille','pierre','vitre') and HE.ZB[m['zone']] in('jardin','cour','loin','arcN','arcS','entree','bussy') : p=HE.pos(m).copy(); p[:,1]=np.where(p[:,1]<0,p[:,1]*H0/3.3,p[:,1]); fv.append(p); ft.append(HE.idx(m)+n); n+=len(p)
RH=RayMeshIntersector(trimesh.Trimesh(np.vstack(fv),np.vstack(ft),process=False))
FF_={}
def facade(l,a,b,y):
    L=math.hypot(b[0]-a[0],b[1]-a[1]); ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; nx,ny=uy,-ux
    c=D.carte((mx(b[0]),y,mz(b[1])),(-ux,0,-uy),(0,1,0),L*U,H0,.4); r=(PIERRE,(232,224,206),0,-1,l)
    trous=[]
    ln=LineString([a,b])
    if FS[l] is not None:
        for k in FS[l].query(ln.buffer(34)):
            f=FT[l][k]
            if abs(f['ux']*uy-f['uy']*ux)>.04 or f['n'][0]*nx+f['n'][1]*ny>-.9: continue
            m=(f['x']-a[0])*ux+(f['y']-a[1])*uy; e=(f['x']-a[0])*nx+(f['y']-a[1])*ny
            if (-12<e<8 or f.get('vue') and -30<e<8) and m-f['L']/2>1 and m+f['L']/2<L-1: trous.append((L-m-f['L']/2,L-m+f['L']/2,f)); FF_[f['num']]=(a,b,nx,ny)
    pas=[]
    for d in DRL[l]:
        if not(d['oa'] and d['ob']): continue
        x,y_,vx,vy,Ld=d['ax']; k0,k1=min(d['t'])-3,max(d['t'])+3; w_=Ld/2
        pas.append((Polygon([(x+vx*i-vy*j,y_+vy*i+vx*j) for i,j in((-w_,k0),(w_,k0),(w_,k1),(-w_,k1))]),d['h'],0))
    pas+=[(d['g'].buffer(.5,join_style=2),d['h'],.5) for d in BAIES[l]]
    for g,h_,rt in pas:
        i=ln.intersection(g)
        if i.is_empty or i.length<.5: continue
        t_=[(q[0]-a[0])*ux+(q[1]-a[1])*uy for e in ([i] if i.geom_type=='LineString' else i.geoms) if e.geom_type=='LineString' for q in e.coords]
        m0,m1=min(t_),max(t_); m0+=rt if m0>.5 else 0; m1-=rt if m1<L-.5 else 0
        if m1-m0>.5: trous.append((max(0,L-m1),min(L,L-m0),dict(porte=h_)))
    pt=[q for q in trous if 'porte' in q[2]]; trous=[q for q in trous if 'porte' in q[2] or not any(q[0]<r[1]+1 and q[1]>r[0]-1 for r in pt)]
    if l not in('ssol2','ssol1') and L>66 and not any('porte' not in q[2] for q in trous) and not any('porte' in q[2] for q in trous):
        trous+=[(t0,t1,dict()) for t0,t1 in travees(L)]          # baies aveugles : l'étage n'a pas de salle ouverte derrière
    trous.sort(key=lambda q:q[0]); t=0; O=np.array([mx(b[0]),y,mz(b[1])]); U3=np.array([-ux,0,-uy])
    for t0,t1,f in trous:
        if t1<=t+.3: continue
        if 'porte' not in f and t0<t: continue
        t0=max(t0,t)
        if 'porte' in f: D.quad(c,t*U,t0*U,0,H0,*r); D.quad(c,t0*U,t1*U,f['porte'],H0,*r); t=t1; continue
        D.quad(c,t*U,t0*U,0,H0,*r); D.quad(c,t0*U,t1*U,0,SILL,*r); D.quad(c,t0*U,t1*U,2.62,H0,*r); t=t1
        cr=.14 if f.get('vue') else .055
        if not f.get('vue'): D.rect(O+U3*t0*U-np.array([nx,0,ny])*cr+[0,SILL,0],U3,(0,1,0),(t1-t0)*U,2.62-SILL,VITRE,(60,68,72),0,-1,l,px=.8)
        for s,w in((t0,1),(t1,-1)): D.rect(O+U3*s*U-(np.array([nx,0,ny])*cr if w>0 else 0)+[0,SILL,0],np.array([nx,0,ny])*w,(0,1,0),cr,2.62-SILL,PIERRE,(200,194,180),0,-1,l,px=.4)
        N3=np.array([nx,0,ny]); D.rect(O+U3*t0*U+[0,SILL,0],U3,-N3,(t1-t0)*U,cr,PIERRE,(200,194,180),0,-1,l,px=.4)
        enc=(PIERRE,(246,240,224),0,-1,l); w_=(t1-t0)*U; o_=O+U3*t0*U+N3*.035      # encadrement et appui
        D.rect(o_-U3*.16+[0,SILL,0],U3,(0,1,0),.16,2.62-SILL,*enc,px=.8); D.rect(o_+U3*w_+[0,SILL,0],U3,(0,1,0),.16,2.62-SILL,*enc,px=.8); D.rect(o_-U3*.16+[0,2.62,0],U3,(0,1,0),w_+.32,.2,*enc,px=.8)
        a_=O+U3*(t0*U-.2)+[0,SILL-.12,0]; D.rect(a_+N3*.12,U3,(0,1,0),w_+.4,.12,*enc,px=.8); D.rect(a_+N3*.12+[0,.12,0],U3,-N3,w_+.4,.12,*enc,px=.8); D.rect(a_,U3,N3,w_+.4,.12,*enc,px=.8)
    D.quad(c,t*U,L*U,0,H0,*r)

nf=0
for l in NIV:
    if l=='entresol': continue
    y=ALT[l]
    dehors=OUTG[l].buffer(12).union(unary_union([box(r[0],r[1],r[0]+r[2],r[1]+r[3]) for r in CAGES['rpP']['rects']]).buffer(12)) if l in('ssol1','ssol2') else None
    for q in polys(FAC[l]):
        q=orient(q,1.0)
        for rg in [q.exterior]+list(q.interiors):
            cs=list(rg.coords)
            for a,b in zip(cs,cs[1:]):
                L=math.hypot(b[0]-a[0],b[1]-a[1])
                if L<1.5: continue
                ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; nx,ny=uy,-ux         # vers l'extérieur
                # tronçons : découverts seulement
                nb=max(1,math.ceil(L/22)); vis=[]
                for k in range(nb):
                    t=(k+.5)*L/nb; ex,ey=a[0]+ux*t+nx*7,a[1]+uy*t+ny*7
                    ok=dehors is None or dehors.contains(Point(ex,ey)) or (l=='ssol1' and ex<2350 and ey>1600)
                    if ok and l in('ssol1','rdc','e1','e2','e3','e4'):
                        O=np.array([[mx(a[0]+ux*t+nx*20),y+h_,mz(a[1]+uy*t+ny*20)] for h_ in(.6,1.8,3.2)]); d=np.tile([-nx,0,-ny],(3,1)).astype(float); pt,ir,it=RH.intersects_location(O,d,multiple_hits=False)
                        if len(pt) and np.sum(np.hypot(pt[:,0]-O[0,0],pt[:,2]-O[0,2])<(20+16)*U)>=2: ok=False
                    if l=='rdc' and 4150<ex<4880 and 880<ey<2250: ok=False      # la cour d'honneur : arcades de l'ancien décor
                    vis.append(ok)
                runs=[]; k=0
                while k<nb:
                    if vis[k]:
                        j=k
                        while j<nb and vis[j]: j+=1
                        runs.append((k*L/nb,j*L/nb)); k=j
                    else: k+=1
                for r0,r1 in runs: facade(l,(a[0]+ux*r0,a[1]+uy*r0),(a[0]+ux*r1,a[1]+uy*r1),y); nf+=1
    # toit : ce qui n'est pas recouvert par le niveau du dessus
    k=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5'].index(l); haut=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5'][k+1] if k<7 else None
    if l=='ssol2': continue
    t=FAC[l]
    if haut: t=t.difference(FAC[haut]).difference(OUTG[haut])
    if l=='ssol1': t=t.difference(HM['rdc']).difference(unary_union([p['g'] for p in P if p['l']=='rdc']).buffer(7))
    if l=='rdc': t=t.difference(box(4090,890,4860,2300))
    bas=['ssol2','ssol1','rdc','e1','e2','e3','e4','e5'][k-1]
    if l not in('ssol1','rdc'):      # dessous de ce qui dépasse de l'étage inférieur
        so=FAC[l].difference(FAC[bas].buffer(.5)).buffer(-1.2,join_style=2).buffer(1.2,join_style=2)
        for q in polys(so): D.plat(q,y-.03,False,PLAF,(200,194,180),0,-1,l,px=.5)
    D.plat(t.buffer(-1).buffer(1),y+H0+.02,True,TOIT,(255,255,255),0,-1,l,px=.6,dalle=40)

