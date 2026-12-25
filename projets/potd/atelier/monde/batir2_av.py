# suite : portes, escaliers, rampes, amphithéâtres, dehors, façades et toits
from batir import *
B2=(200,196,182)
# ------------------------------------------------------------------ portes : tableaux, sous-face du linteau, seuil
VANT=[]      # vantaux : dict(l, x,z charnière (m), ux,uz direction fermée, L, h, sens, ouvrable, p0,p1, porte)
for l in NIV:
    y=ALT[l]
    for d in DRL[l]:
        x,yy,ux,uy,L=d['ax']; nx,ny=-uy,ux; t0,t1=d['t']; h=d['h']; a,b=d['c']; oa=a in OUV; ob=b in OUV; tc=(t0+t1)/2
        # côté s=+1 : pièce a (direction +n) ; on ne montre que les côtés ouverts
        lo=t0 if ob else tc; hi=t1 if oa else tc; e=max(.8,hi-lo); r=(PLAF,(196,190,172),0,a if oa else b,l)
        if hi-lo<.5: lo,hi=tc-1,tc+1
        c=lambda u,n:np.array([mx(x+ux*u+nx*n),y,mz(yy+uy*u+ny*n)]); L2=L/2; U3=np.array([ux,0,uy]); N3=np.array([nx,0,ny])
        D.rect(c(-L2,hi),-N3,(0,1,0),(hi-lo)*U,h,*r); D.rect(c(L2,lo),N3,(0,1,0),(hi-lo)*U,h,*r)
        D.rect(c(-L2,lo)+[0,h,0],U3,N3,L*U,(hi-lo)*U,*r)
        st=P[a if oa else b]['st'] if 'st' in P[a if oa else b] else dict(sol=TERR,q=0)
        D.rect(c(-L2,hi+7)+[0,-.003,0],U3,-N3,L*U,(hi-lo+14)*U,st['sol'],(255,255,255),st['q'],a if oa else b,l)
        if not d['ouvrable'] and not(d['baie'] and oa and ob):
            for s,o in((1,oa),(-1,ob)):
                if o: D.rect(c(-L2*s,tc),U3*s,(0,1,0),L*U,h,BOIS,(60,52,44),0,a if oa else b,l)
        if d['baie'] and oa and ob: continue
        q=d['d']; hg=q.get('hinge'); sw=q.get('swing') or [nx,ny]
        sens=1 if sw[0]*nx+sw[1]*ny>=0 else -1
        if d['ouvrable']==False: sens=1 if oa else -1
        m=c(0,tc); av=1 if (hg is None or (hg[0]-x)*ux+(hg[1]-yy)*uy<0) else -1
        VANT.append(dict(l=l,m=[float(q) for q in m],u=[ux,uy],n=[nx,ny],L=L*U-.02,h=h,dbl=d['dbl'],cote=av,sens=sens,ouvrable=bool(d['ouvrable']),p=[a if oa else -1,b if ob else -1],nom=q.get('name',''),ep=(hi-lo)*U,grille=bool(q.get('grille'))))
print('vantaux',len(VANT),'ouvrables',sum(v['ouvrable'] for v in VANT))
# ------------------------------------------------------------------ escaliers
def cr(c,u0,v0,u1,v1):
    if c.get('mir'): w=c['D']['W']; u0,u1=w-u1,w-u0
    o=c['o']
    if o=='S': return (c['x']+u0,c['y']+c['h']-v1,u1-u0,v1-v0)
    if o=='N': return (c['x']+c['w']-u1,c['y']+v0,u1-u0,v1-v0)
    if o=='E': return (c['x']+c['w']-v1,c['y']+c['h']-u1,v1-v0,u1-u0)
    return (c['x']+v0,c['y']+u0,v1-v0,u1-u0)
def volee(c,u0,v0,u1,v1,z0,z1,plein,zone,l,m=MARCHE,te=(255,255,255),N=None):
    """marches de v0 (altitude z0) à v1 (z1) ; plein : remplies jusqu'à z0"""
    N=N or max(3,round(abs(z1-z0)/.172)); A0=cr(c,u0,min(v0,v1),u1,max(v0,v1)); s=1 if v1>v0 else -1
    # repère : origine au pied, a = sens de la montée, b = travers
    k={'S':(0,-1),'N':(0,1),'E':(-1,0),'W':(1,0)}[c['o']]; a=np.array([k[0]*s,0,k[1]*s],float); x,y,w,h=A0; run=(w if abs(a[0])>.5 else h)*U; la=(h if abs(a[0])>.5 else w)*U
    cx,cy=x+w/2,y+h/2; pied=np.array([mx(cx),0,mz(cy)])-a*run/2; b=np.array([-a[2],0,a[0]]); O=pied-b*la/2; r=(m,te,0,zone,l); g=run/N; dz=(z1-z0)/N; ep=.16
    ct=D.carte(O,a,b,run,la,.2); cc=D.carte(O+[0,z0,0],b,(0,1,0),la,abs(z1-z0),.2); g1=D.carte(O+[0,z0-ep-dz,0],a,(0,1,0),run,z1-z0+ep+dz,.2); g2=D.carte(O+b*la+[0,z0-ep-dz,0],a,(0,1,0),run,z1-z0+ep+dz,.2); so=D.carte(O,a,b,run,la,.25)
    f=lambda p,yy:[p[0],yy,p[2]]
    for i in range(N):
        p0,p1=O+a*g*i,O+a*g*(i+1); za,zb=z0+dz*i,z0+dz*(i+1)
        # le dessus regarde vers le haut : a x b = (.,.,.) ; b = (-az,0,ax) => a x b = -y ; on inverse
        D.face(ct,[f(p0,zb),f(p1,zb),f(p1+b*la,zb),f(p0+b*la,zb)],[[0,2,1],[0,3,2]],*r)
        D.face(cc,[f(p0,za),f(p0+b*la,za),f(p0+b*la,zb),f(p0,zb)],[[0,1,2],[0,2,3]],*r)
        bas=z0 if plein else max(z0-ep,za-ep) ; bas2=z0 if plein else max(z0-ep,za-ep)
        D.face(g1,[f(p0,bas),f(p1,bas),f(p1,zb),f(p0,zb)],[[0,2,1],[0,3,2]],*r); D.face(g2,[f(p0+b*la,bas),f(p1+b*la,bas),f(p1+b*la,zb),f(p0+b*la,zb)],[[0,1,2],[0,2,3]],*r)
    if not plein:
        q0,q1=O,O+a*run; D.face(so,[f(q0,z0-ep),f(q1,z1-ep-dz),f(q1+b*la,z1-ep-dz),f(q0+b*la,z0-ep)],[[0,1,2],[0,2,3]],PLAF,B2,0,zone,l)
def dalle(c,u0,v0,u1,v1,z,zone,l,ep=.2,m=MARCHE,faces='xXyYzZ'):
    x,y,w,h=cr(c,u0,v0,u1,v1); D.boite(mx(x),mx(x+w),z-ep,z,mz(y),mz(y+h),m,(255,255,255),0,zone,l,faces,.2)
CU=defaultdict(dict)
for p in PO:
    if p['cage']: CU[p['cage']].setdefault(p['l'],p['i'])
MARCH=[]
for sid,c in CAGES.items():
    if sid not in CU or c.get('type')=='ramp' or c.get('amphi'): continue
    d=c['D']; lv=[l for l in c['levels']]; W_,LS,LW,DW,FL,LN,DD=d['W'],d['LS'],d['LW'],d['DW'],d['FL'],d['LN'],d['D']
    for k,l in enumerate(lv):
        if l not in ALT: continue
        z=ALT[l]; zone=CU[sid].get(l,next(iter(CU[sid].values()))); up=(ALT[lv[k+1]]-z) if k<len(lv)-1 else 0; hero=sid in('stGA',) and k==0
        if c.get('type')=='spiral':
            cx,cy,ri,ro,dr,L=c['cx'],c['cy'],c['rin'],c['rout'],c.get('dir',1),c['land']; ph=c['phi']; Pp=lambda r,a:(mx(cx+r*math.cos(a)),mz(cy+r*math.sin(a)))
            def coin(a0,a1,r0,r1,y0,y1,m=METAL,te=(150,152,150)):
                a0,a1=min(a0,a1),max(a0,a1); A,B,C_,E=Pp(r0,a0),Pp(r1,a0),Pp(r1,a1),Pp(r0,a1); q=[(A[0],y1,A[1]),(B[0],y1,B[1]),(C_[0],y1,C_[1]),(E[0],y1,E[1]),(A[0],y0,A[1]),(B[0],y0,B[1]),(C_[0],y0,C_[1]),(E[0],y0,E[1])]
                ct=D.carte((mx(cx-ro),y1,mz(cy-ro)),(1,0,0),(0,0,1),2*ro*U,2*ro*U,.35); r=(m,te,0,zone,l)
                D.face(ct,[q[0],q[1],q[2],q[3]],[[0,2,1],[0,3,2]],*r); D.face(ct,[q[4],q[5],q[6],q[7]],[[0,1,2],[0,2,3]],*r); D.face(ct,[q[0],q[1],q[5],q[4]],[[0,1,2],[0,2,3]],*r); D.face(ct,[q[3],q[2],q[6],q[7]],[[0,2,1],[0,3,2]],*r); D.face(ct,[q[1],q[2],q[6],q[5]],[[0,1,2],[0,2,3]],*r)
            n=max(4,math.ceil(2*L/.3)); 
            for i in range(n): coin((ph[k]-L+2*L*i/n)*dr,(ph[k]-L+2*L*(i+1)/n)*dr,ri,ro,z-.12,z)
            sq=box(c['x'],c['y'],c['x']+c['w'],c['y']+c['h']).difference(Point(cx,cy).buffer(ro*(.98 if k else .001),quad_segs=12)); D.plat(sq,z,True,BETON,(230,230,225),0,zone,l,px=.25)
            if k: D.plat(sq,z-.12,False,PLAF,B2,0,zone,l,px=.3)
            if up:
                p0,p1=ph[k]+L,ph[k+1]-L; n=max(8,round(up/.19))
                for i in range(n): zz=z+up*(i+1)/n; coin((p0+(p1-p0)*i/n)*dr,(p0+(p1-p0)*(i+1)/n)*dr,ri,ro,max(z,zz-.06),zz)
                for i in range(8): coin(i*math.pi/4,(i+1)*math.pi/4,.01,ri,z,z+up)
            continue
        if c.get('type')=='straight':
            L1=DD-LN; run=(L1-LS)
            if k==0: 
                dalle(c,0,0,W_,DD,z,zone,l,.02,faces='Y')
                volee(c,0,LS,W_,L1,z,z+up,c.get('outdoor',False),zone,l,PIERRE if c.get('outdoor') else MARCHE)
            else: dalle(c,0,L1,W_,DD,z,zone,l,.2)
            continue
        if c.get('imp'):
            sw,lf=c['imp']['sw'],c['imp']['lf']; E=DD-lf
            if k==0:
                if sid!='stGA':
                    for u0,u1 in((0,sw),(W_-sw,W_)): volee(c,u0,E,u1,LS,z,z+up,False,zone,l)
            else:
                dalle(c,0,0,W_,LS,z,zone,l)
                if up:
                    volee(c,sw+DW,LS,W_-sw-DW,LS+FL,z,z+up/2,False,zone,l); dalle(c,0,LS+FL,W_,DD,z+up/2,zone,l)
                    for u0,u1 in((0,sw),(W_-sw,W_)): volee(c,u0,LS+FL,u1,LS,z+up/2,z+up,False,zone,l)
            continue
        ext=bool(c.get('outdoor')); m=PIERRE if ext else MARCHE
        if k==0: dalle(c,0,0,W_,DD,z,zone,l,.02,m,'Y')
        else: dalle(c,0,0,W_,LS,z,zone,l,.2,m)
        if up:
            N=max(6,round(up/2/.172)); run=min(FL,N*.40/U); v1=LS+run
            volee(c,0,LS,LW,v1,z,z+up/2,ext,zone,l,m,N=N); dalle(c,0,v1,W_,DD,z+up/2,zone,l,(up/2 if ext else .2),m)
            volee(c,LW+DW,v1,W_,LS,z+up/2,z+up,ext,zone,l,m,N=N)
            if ext and False: pass
# palier du 4e étage menant au labo 17, au-dessus de la volée
x_,y_=[next(p['i'] for p in PO if p['l']=='e4' and p['cage']=='stQ')]*2; D.boite(mx(724),mx(799),ALT['e4']-.18,ALT['e4'],mz(184),mz(222.5),MARCHE,(255,255,255),0,x_,'e4','xXyYzZ',.2)
# perrons de la cour anglaise
def boxpx(x0,y0,x1,y1,z0,z1,m,te,zone,l,f='xXyYzZ'): D.boite(mx(x0),mx(x1),z0,z1,mz(y0),mz(y1),m,te,0,zone,l,f,.2)
ZR={}
for p in PO:
    if RAMPE(p): ZR.setdefault(p['n'],p['i'])
def rampe_z(c,x,y):
    b=1e18;z=0
    for (ax,ay,az),(bx,by,bz) in zip(c['path'],c['path'][1:]):
        L2=(bx-ax)**2+(by-ay)**2; t=min(1,max(0,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/L2)) if L2 else 0; d=(x-ax-t*(bx-ax))**2+(y-ay-t*(by-ay))**2
        if d<b: b=d; z=az+(bz-az)*t
    return z*H0
for sid,c in CAGES.items():
    if c.get('type')!='ramp' or sid=='rpV': continue
    zone=ZR.get(c['name'],0); l='ssol1'
    if c.get('perron'):
        for r,s in zip(c['rects'],c['segs']):
            x0,y0,x1,y1=r[0],r[1],r[0]+r[2],r[1]+r[3]; z0,z1=s[2]*H0,s[5]*H0
            if abs(z1-z0)<1e-3: boxpx(x0,y0,x1,y1,-H0,z0,PIERRE,(255,255,255),zone,l); continue
            n=max(3,round(abs(z1-z0)/.172)); ax=abs(s[3]-s[0])>abs(s[4]-s[1]); a0,a1=(s[0],s[3]) if ax else (s[1],s[4])
            for k in range(n):
                zt=z0+(z1-z0)*(k+.5)/n; u0,u1=a0+(a1-a0)*k/n,a0+(a1-a0)*(k+1)/n; lo,hi=min(u0,u1),max(u0,u1)
                boxpx(*((lo,y0,hi,y1) if ax else (x0,lo,x1,hi)),-H0,zt,PIERRE,(255,255,255),zone,l)
        continue
    g=unary_union([box(r[0],r[1],r[0]+r[2],r[1]+r[3]) for r in c['rects']]); m=HERBE if c.get('mat')=='grass' else BITUME; x0,y0,x1,y1=g.bounds; pas=36
    for i in range(math.ceil((x1-x0)/pas)):
        for j in range(math.ceil((y1-y0)/pas)):
            for e in polys(g.intersection(box(x0+i*pas,y0+j*pas,x0+(i+1)*pas,y0+(j+1)*pas))):
                n0=len(D.F); D.tri(e,0,True,m,(255,255,255),0,zone,l,px=.4)
                for k in range(n0,len(D.F)):
                    v=D.F[k][1]
                    for q in v: q[1]=rampe_z(c,q[0]/U+OX,q[2]/U+OZ)+.01
    top=(c.get('wallTop') or 0)*H0
    for pl in c['walls']:
        for (ax,ay),(bx,by) in zip(pl,pl[1:]):
            L=math.hypot(bx-ax,by-ay); n=max(1,math.ceil(L/120)); ux,uy=(bx-ax)/L,(by-ay)/L
            for k in range(n):
                p0=(ax+(bx-ax)*k/n,ay+(by-ay)*k/n); p1=(ax+(bx-ax)*(k+1)/n,ay+(by-ay)*(k+1)/n); z=min(rampe_z(c,*p0),rampe_z(c,*p1))-.05; hh=(top if c.get('wallMode')!='below' else max(rampe_z(c,*p0),rampe_z(c,*p1)))+.95; e=3.
                O=np.array([mx(p0[0]),0,mz(p0[1])]); a=np.array([ux,0,uy]); nn=np.array([uy,0,-ux]); w=L/n*U; r=(PIERRE,(230,226,214),0,zone,l); zb=z if c.get('wallMode')!='below' else -H0
                D.rect(O+nn*e*U+[0,zb,0]+a*w,-a,(0,1,0),w,hh-zb,*r,px=.3); D.rect(O-nn*e*U+[0,zb,0],a,(0,1,0),w,hh-zb,*r,px=.3); D.rect(O-nn*e*U+[0,hh,0],a,nn,w,2*e*U,*r,px=.3); D.F[-1]=(*D.F[-1][:2],D.F[-1][2],*D.F[-1][3:])
