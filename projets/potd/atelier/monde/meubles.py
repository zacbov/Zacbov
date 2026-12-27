# mobilier : chaque pièce reçoit ce qu'on y trouve ; un objet = (type, x,y,z en mètres, rx,ry,rz, sx,sy,sz, niveau, pièce)
import pickle,re,math,random,json
import numpy as np
from base import *
from shapely import affinity
from shapely.strtree import STRtree
K=pickle.load(open('bat3.pkl','rb')); PO=K['PO']; HM=K['HM']; rnd=random.Random(7)
O=[]                                   # objets
# encombrement au sol (largeur x, profondeur z, hauteur) en mètres ; l'avant regarde vers +z
DIM=dict(table=(1.3,.55,.75),chaise=(.44,.46,.85),paillasse=(3.0,1.5,1.45),tabouret=(.36,.36,.6),hotte=(1.5,.85,2.35),pc=(.5,.35,.45),casiers=(1.2,.46,1.9),armoire=(1.0,.45,1.95),bureau=(1.5,.75,.76),tableau=(3.2,.07,1.25),banquette=(1.5,.5,.45),poubelle=(.36,.36,.7),extincteur=(.2,.2,.62),chariot=(.95,.55,.95),cartons=(.9,.7,.8),frigo=(.7,.7,1.85),affichage=(1.6,.05,1.1),distributeur=(.95,.85,1.85),radiateur=(1.1,.14,.62),vitrine=(1.4,.55,1.9),chaise_bois=(.46,.48,.98),canape=(1.7,.8,.8),estrade=(4,1.6,.18),ecran=(2.6,.06,1.6),lit=(2.0,.75,.8),etagere=(1.2,.4,2.0),fontaine=(.35,.35,1.1),palette=(1.2,.8,.9))
def pose(t,px_,py_,y,ry,l,p,sx=1,sy=1,sz=1,rx=0,rz=0): O.append((t,mx(px_),y,mz(py_),rx,ry,rz,sx,sy,sz,l,p))
def emprise(t,x,y,ry,k=1.,sx=1.):
    w,d,_=DIM[t]; w,d=w*sx/U/2*k,d/U/2*k; c,s=math.cos(ry),math.sin(ry)      # x local -> (c,-s), z local -> (s,c)
    return Polygon([(x+c*a+s*b,y-s*a+c*b) for a,b in((-w,-d),(w,-d),(w,d),(-w,d))])
PORT=defaultdict(list)
for l,x,y in(('e4',3960,2390),('e4',3990,2394),('rdc',532,330)): PORT[l].append(Point(x,y).buffer(30))
for sid,c in G['STAIR_CAGES'].items():      # paliers d'escalier dégagés
    for l in c['levels']:
        if l in ALT and c.get('type')!='ramp' and not sid.startswith('am'): PORT[l].append(box(c['x']-20,c['y']-20,c['x']+c['w']+20,c['y']+c['h']+20))
for v in K['VANT']:
    x,y=v['m'][0]/U+OX,v['m'][2]/U+OZ
    for s in(1,-1): PORT[v['l']].append(Point(x+v['n'][0]*s*16,y+v['n'][1]*s*16).buffer(max(17,v['L']/U*.62)))
for d in K['DR']:
    if d['baie']: PORT[d['l']].append(Point(*d['ax'][:2]).buffer(34))
FENL=defaultdict(list)
for f,z,O_,u,w,h in K['FENP']: FENL[f['l']].append(LineString([(O_[0]/U+OX-u[0]*w/2/U,O_[2]/U+OZ-u[2]*w/2/U),(O_[0]/U+OX+u[0]*w/2/U,O_[2]/U+OZ+u[2]*w/2/U)]).buffer(11))
OCC=defaultdict(list)
class Piece:
    def __init__(s,p,gg=None):
        s.p=p; s.l=p['l']; s.y=ALT[s.l]; s.i=p['i']; g=p.get('neuf',p['g']) if gg is None else gg; s.g=max(polys(g),key=lambda q:q.area) if polys(g) else Polygon(); s.a=s.g.area*U*U
        ports=[q for q in PORT[s.l] if q.distance(s.g)<3]; s.fen=[f for f in FENL[s.l] if f.distance(s.g)<6]; s.lib=s.g.buffer(-1.5,join_style=2).difference(unary_union(ports)) if ports else s.g.buffer(-1.5,join_style=2); s.occ=[]
        q=s.g.minimum_rotated_rectangle; c=list(q.exterior.coords) if q.geom_type=='Polygon' and not q.is_empty else [(0,0)]*5; e=[(c[1][0]-c[0][0],c[1][1]-c[0][1]),(c[2][0]-c[1][0],c[2][1]-c[1][1])]; L=[math.hypot(*k) for k in e]
        k=0 if L[0]>=L[1] else 1; s.L,s.W=max(L),min(L); s.u=(e[k][0]/s.L,e[k][1]/s.L) if s.L else (1,0); s.c=(q.centroid.x,q.centroid.y)
        a=math.atan2(s.u[1],s.u[0]); 
        if abs(math.sin(2*a))<.12: a=round(a/(math.pi/2))*math.pi/2
        s.u=(math.cos(a),math.sin(a)); s.v=(-s.u[1],s.u[0])
    def ok(s,e,marge=0):
        if not s.lib.contains(e): return False
        return not any(q.intersects(e.buffer(marge,join_style=2) if marge else e) for q in s.occ)
    def met(s,t,x,y,ry,dy=0,marge=0,force=False,sx=1,**k):
        e=emprise(t,x,y,ry,.78 if t in('chaise','tabouret','chaise_bois') else 1.,sx=sx)
        if not force and not s.ok(e,marge): return False
        s.occ.append(e); pose(t,x,y,s.y+dy,ry,s.l,s.i,sx=sx,**k); return True
    def grille(s,pasu,pasv,mu,mv):
        """points réguliers dans le repère de la pièce, centrés"""
        nu=max(1,int((s.L*U-2*mu)//pasu)+1); nv=max(1,int((s.W*U-2*mv)//pasv)+1)
        for i in range(nu):
            for j in range(nv):
                a=(i-(nu-1)/2)*pasu/U; b=(j-(nv-1)/2)*pasv/U; yield i,j,nu,nv,s.c[0]+s.u[0]*a+s.v[0]*b,s.c[1]+s.u[1]*a+s.v[1]*b
    def murs(s,lmin=.8):
        q=s.g.simplify(1.2)
        for r in [q.exterior]+list(q.interiors):
            cs=list(r.coords); ccw=(r is q.exterior)==(q.exterior.is_ccw) if r is q.exterior else None
            for a,b in zip(cs,cs[1:]):
                L=math.hypot(b[0]-a[0],b[1]-a[1])
                if L*U<lmin: continue
                ux,uy=(b[0]-a[0])/L,(b[1]-a[1])/L; n=(-uy,ux); m=((a[0]+b[0])/2,(a[1]+b[1])/2)
                if not s.g.contains(Point(m[0]+n[0]*2.5,m[1]+n[1]*2.5)): n=(uy,-ux)
                if not s.g.contains(Point(m[0]+n[0]*2.5,m[1]+n[1]*2.5)): continue
                yield a,(ux,uy),n,L
    def contre(s,t,n=1,essais=30,passage=1.15,dy=0,sx=1,ecart=.02,portee=None):
        """pose n objets dos au mur ; laisse un passage devant"""
        M=[m for m in s.murs(DIM[t][0]*sx+.1)]; k=0
        if not M: return 0
        W=[m[3] for m in M]
        for _ in range(essais):
            if k>=n: break
            a,u,nn,L=rnd.choices(M,W)[0]; w=DIM[t][0]*sx/U; r=rnd.uniform(w/2+1.5,L-w/2-1.5) if L>w+3 else L/2; d=DIM[t][1]/U/2+2.1+ecart/U; x,y=a[0]+u[0]*r+nn[0]*d,a[1]+u[1]*r+nn[1]*d; ry=math.atan2(nn[0],nn[1])
            if passage:
                e=d+DIM[t][1]/U/2; f=LineString([(x+nn[0]*DIM[t][1]/U/2,y+nn[1]*DIM[t][1]/U/2),(x+nn[0]*(DIM[t][1]/U/2+passage/U),y+nn[1]*(DIM[t][1]/U/2+passage/U))])
                if not s.g.contains(f) or any(q.intersects(f) for q in s.occ): continue
            if DIM[t][2]+dy>1.05 and any(f.intersects(emprise(t,x,y,ry)) for f in s.fen): continue
            if s.met(t,x,y,ry,dy,.5,sx=sx): k+=1
        return k
def ang(v): return math.atan2(v[0],v[1])          # ry pour que l'avant (+z) regarde dans la direction v du plan
def devant(P):
    """mur du tableau : le petit côté le plus éloigné des portes"""
    pts=[q.centroid for q in PORT[P.l] if q.distance(P.g)<3]; b=None
    for s in(1,-1):
        c=Point(P.c[0]+P.u[0]*s*P.L/2,P.c[1]+P.u[1]*s*P.L/2); d=min([c.distance(q) for q in pts] or [999])
        if b is None or d>b[0]: b=(d,s)
    return b[1]
def chaises(P,x,y,ry,n,t='chaise',ecart=.52,larg=.6,chute=.10,manque=.12):
    """n chaises derrière une table regardant vers ry"""
    f=(math.sin(ry),math.cos(ry)); r=(math.cos(ry),-math.sin(ry))
    for i in range(n):
        if rnd.random()<manque: continue
        a=(i-(n-1)/2)*larg/U; e=ecart/U; X,Y=x+r[0]*a+f[0]*e,y+r[1]*a+f[1]*e
        if rnd.random()<chute:
            X+=rnd.uniform(-9,9); Y+=rnd.uniform(-9,9)
            if P.ok(emprise(t,X,Y,ry,1.5)): P.occ.append(emprise(t,X,Y,ry)); pose(t,X,Y,P.y+.23,rnd.uniform(0,6.28),P.l,P.i,rx=-math.pi/2)
        else: P.met(t,X+rnd.uniform(-1.5,1.5),Y+rnd.uniform(-1.5,1.5),ry+math.pi+rnd.gauss(0,.12))
OBS={l:[(o['x'],o['y'],o['w'],o['h']) for o in G['lv'][l]['obstacles'] if o['kind']=='table_salle'] for l in NIV}
def tableau(P,s,t='tableau'):
    v=(P.u[0]*s,P.u[1]*s); best=None
    for a,u,n,L in P.murs(2.0):
        if n[0]*v[0]+n[1]*v[1]>-.9: continue
        m=(a[0]+u[0]*L/2,a[1]+u[1]*L/2); d=(m[0]-P.c[0])*v[0]+(m[1]-P.c[1])*v[1]
        if best is None or L+d*.5>best[0]: best=(L+d*.5,m,n,L)
    if best:
        _,m,n,L=best; sx=min(1,(L*U-.4)/DIM[t][0]); pose(t,m[0]+n[0]*1.2,m[1]+n[1]*1.2,P.y+.95,ang(n),P.l,P.i,sx=sx); return m,n
    return None
def salle_cours(P,ordi=False):
    s=devant(P); tb=tableau(P,s); T=[o for o in OBS[P.l] if P.g.buffer(2).contains(box(o[0],o[1],o[0]+o[2],o[1]+o[3]).centroid)]; f=(P.u[0]*s,P.u[1]*s)
    if tb: m,n=tb; P.met('bureau',m[0]+n[0]*34+P.v[0]*20,m[1]+n[1]*34+P.v[1]*20,ang((-n[0],-n[1]))); chaises(P,m[0]+n[0]*34+P.v[0]*20,m[1]+n[1]*34+P.v[1]*20,ang((-n[0],-n[1])),1,larg=0)
    if len(T)>=4:
        for x,y,w,h in T:
            hz=w>=h; c=(x+w/2,y+h/2); r=ang((0,-1) if hz else (1,0)); 
            v=(0,1) if hz else (-1,0)                                  # assises du côté opposé au tableau quand c'est net
            if v[0]*f[0]+v[1]*f[1]>.3: v=(-v[0],-v[1])
            ry=ang(v); n=2 if max(w,h)*U<2.2 else 3
            if P.met('table',c[0],c[1],ry,sx=max(w,h)*U/1.3*.96):
                chaises(P,c[0],c[1],ry,n)
                if ordi: [pose('pc',c[0]+math.cos(ry)*a/U,c[1]-math.sin(ry)*a/U,P.y+.75,ry+rnd.gauss(0,.1),P.l,P.i) for a in(-.45,.45) if rnd.random()<.85]
        return
    ry=ang((-f[0],-f[1]))
    for i,j,nu,nv,x,y in P.grille(1.35,1.75,1.5,1.0):
        if (i-(nu-1)/2)*s>(nu-1)/2-.6: continue
        dx=rnd.gauss(0,.6); 
        if P.met('table',x+dx,y,ry+rnd.gauss(0,.02),marge=.5):
            chaises(P,x+dx,y,ry,2)
            if ordi: [pose('pc',x+dx+math.cos(ry)*a/U,y-math.sin(ry)*a/U,P.y+.75,ry+rnd.gauss(0,.1),P.l,P.i) for a in(-.35,.35) if rnd.random()<.85]
def labo(P):
    s=devant(P); tableau(P,s); T=0; etroit=P.W*U<5.2
    # paillasses en travers si la salle est large, dans la longueur sinon
    if etroit: 
        for i,j,nu,nv,x,y in P.grille(4.1,9,2.2,1.5): T+=bool(P.met('paillasse',x,y,ang(P.v),marge=17))
    else:
        for i,j,nu,nv,x,y in P.grille(3.1,3.35 if P.W*U>8.5 else 4.6,1.9,2.4 if P.W*U>8.5 else P.W*U/2): 
            if P.met('paillasse',x,y,ang(P.u),marge=8): T+=1
    for o in [q for q in O if q[0]=='paillasse' and q[11]==P.i]:
        ry=o[5]; X,Y=o[1]/U+OX,o[3]/U+OZ
        for sg in(1,-1):
            for a in(-1.0,0,1.0):
                if rnd.random()<.45: P.met('tabouret',X+math.cos(ry)*a/U+math.sin(ry)*sg*1.0/U,Y-math.sin(ry)*a/U+math.cos(ry)*sg*1.0/U,rnd.uniform(0,6),marge=1)
    P.contre('hotte',max(1,int(P.a//45)),40,1.2); P.contre('armoire',max(1,int(P.a//50)),30); P.contre('frigo',int(P.a//80)+1,20); P.contre('cartons',int(P.a//70),20)
def rangees(P,t='table',c='chaise',pu=1.0,pv=1.5,n=2):
    s=devant(P); tb=tableau(P,s,'ecran'); f=(P.u[0]*s,P.u[1]*s); ry=ang((-f[0],-f[1]))
    if tb: m,n_=tb; P.met('bureau',m[0]+n_[0]*36,m[1]+n_[1]*36,ang((-n_[0],-n_[1])))
    for i,j,nu,nv,x,y in P.grille(pu,pv,2.2,1.1):
        if (i-(nu-1)/2)*s>(nu-1)/2-2: continue
        if t: 
            if P.met(t,x,y,ry): chaises(P,x,y,ry,n,c)
        elif abs(j-(nv-1)/2)>.6: P.met(c,x+rnd.gauss(0,.5),y+rnd.gauss(0,.5),ry+math.pi+rnd.gauss(0,.05))
def couloir(P):
    a=P.a; k=lambda q: int(a/q+rnd.random())
    for t,q,pa in(('casiers',70,1.25),('banquette',55,1.2),('affichage',45,0),('poubelle',60,.9),('distributeur',420,1.4),('fontaine',260,1.1),('chariot',110,1.1),('cartons',90,1.1),('armoire',160,1.2)):
        if t=='affichage': P.contre(t,k(q),20,0,1.05,ecart=0)
        else: P.contre(t,k(q),24,pa)
    # chaises et tables abandonnées, au milieu
    for _ in range(k(130)):
        x0,y0,x1,y1=P.g.bounds; x,y=rnd.uniform(x0,x1),rnd.uniform(y0,y1)
        if P.lib.buffer(-26).contains(Point(x,y)): P.occ.append(emprise('chaise',x,y,0,1.4)); pose('chaise',x,y,P.y+.23,rnd.uniform(0,6.28),P.l,P.i,rx=-math.pi/2)
# ---- pièces derrière une porte fermée à clé : bureaux, laboratoires de recherche, réserves, sanitaires
BASE=pickle.load(open('ouvert_base.pkl','rb'))
def piece_cle(P,n):
    a=P.a
    if re.match(r'WC|Vestiaire|Salle de bain',n): P.contre('casiers',int(a>7)+int(a>14) if 'Vest' in n else 0,30,.8); P.contre('poubelle',1,20,.6); return
    if re.search(r'Réserve|Cave|archives|Herbier|magasin|compactus|Laverie|Vaisselle|Cagibi|Buanderie|Reprographie|Entretien',n):
        P.contre('etagere',max(1,int(a//7)),50,.9); P.contre('armoire',1+int(a//22),30,.9); P.contre('cartons',1+int(a//10),30,.7); P.contre('chariot',int(a>12),20,.8); return
    if re.search(r'Labo|CITCOM|OPTEN|UTCBS|FPRM|MERIT|UMS|recherche|Préparation|Chimie|Toxico|Galénique|Physiologie|Pharmacol|Pharmacogn|culture|Spectro|balances|Photo|photo|CEPP',n) and a>=9:
        if a>26 and P.W*U>4.4: labo(P); return
        k=P.contre('paillasse',1+int(a//17),40,.8)
        if not k: P.met('bureau',*P.c,ang(P.v))
        P.contre('hotte',int(a>13),30,1.); P.contre('frigo',int(a>11),30,.9); P.contre('armoire',1,30,.9); P.contre('tabouret',2,20,.5); P.contre('poubelle',1,20,.6); return
    if re.search(r'réunion|détente|repos|Anglais|Droit|Salle en projet|Autre salle|délibérations|Réfectoire',n) and a>12:
        P.met('table',*P.c,ang(P.v)) and (chaises(P,*P.c,ang(P.v),2),chaises(P,*P.c,ang(P.v)+math.pi,2)); P.contre('armoire',1,30,.9); P.contre('affichage',1,10,0,1.05,ecart=0); P.contre('distributeur',int('repos' in n or 'détente' in n),20); return
    # bureau : table de travail, ordinateur, chaise, rangements
    for q in range(max(1,min(4,int(a//11)))):
        for _ in range(14):
            x0,y0,x1,y1=P.g.bounds; x,y=(P.c if q==0 and _==0 else (rnd.uniform(x0,x1),rnd.uniform(y0,y1))); r=ang(P.u)+rnd.choice((0,1,2,3))*math.pi/2
            if P.met('bureau',x,y,r,marge=9):
                pose('pc',x-math.cos(r)*8,y+math.sin(r)*8,P.y+.76,r,P.l,P.i); chaises(P,x,y,r,1,larg=0,ecart=.7,manque=.05); break
    P.contre('armoire',1+int(a//18),30,.9); P.contre('etagere',int(a>9),30,.9); P.contre('poubelle',1,20,.6); P.contre('cartons',int(rnd.random()<.4),20,.7)
for p in PO:
    if p['ext'] or p['cage'] or p['a']<(5 if p['i'] in BASE else 2.5): continue
    n=p['n']; hm=HM.get(p['l'])
    if p['t']=='corridor' and len(polys(p['neuf']))>1:
        for q in polys(p['neuf']):
            if q.area*U*U>7: couloir(Piece(p,q))
        continue
    if p.get('neuf',p['g']).is_empty: continue
    P=Piece(p)
    if P.g.is_empty or P.a<(4 if p['i'] in BASE else 2.): continue
    if hm is not None and P.g.intersection(hm).area>.5*P.g.area: continue
    if p['i'] not in BASE and p['t']=='room': piece_cle(P,n); continue
    if re.match(r'Labo|TP |Circulation interlabo|Laboratoire',n) and P.a>18 and 'Circulation' not in n: labo(P)
    elif n.startswith('Informatique') and P.a>20: salle_cours(P,True)
    elif 'CAR-T' in n: salle_cours(P); P.contre('frigo',3,30); P.contre('hotte',2,30)
    elif n.startswith('Amphi Boudier') or 'Parmentier' in n: rangees(P,'table','chaise',1.05,1.75) if P.a>50 else None
    elif 'Amphi' in n: pass
    elif n=='Salle des actes': rangees(P,None,'chaise_bois',.95,.62)
    elif re.match(r'Salle Fialon|Galerie des pots|Musée',n): 
        P.contre('vitrine',int(P.a//9)+1,60,1.1); [P.met('vitrine',x,y,ang(P.v),marge=26) for *_,x,y in P.grille(3.2,3.0,2.0,2.0) if P.W*U>5.5]
    elif 'Restaurant' in n or 'convivialité' in n or n=='Espace PHI':
        for *_,x,y in P.grille(2.3,2.1,1.4,1.2):
            r=ang(P.u); 
            if P.met('table',x,y,r,marge=12): chaises(P,x,y,r,2); chaises(P,x,y,r+math.pi,2)
        P.contre('distributeur',1 if P.a>50 else 0,20); P.contre('canape',2 if 'conv' in n or 'PHI' in n else 0,20)
    elif n.startswith('Salle') or n.startswith('Espace Courtois') or n.startswith('Hall des étudiants'): salle_cours(P) if P.a>16 and p['t']=='room' else couloir(P)
    elif p['l']=='ssol2' and 2540<P.c[0]<3000: P.contre('palette',8,40); P.contre('etagere',6,40); P.contre('cartons',8,40)
    else: couloir(P)
    if p['t']=='room' and P.a>16: P.contre('armoire',1,14); P.contre('poubelle',1,10,.8); P.contre('affichage',1,8,0,1.05,ecart=0)
for f,z,O_,u,w,h in K['FENP']:
    if rnd.random()<.45 and w>.9 and O_[1]-ALT[f['l']]>.7:
        x,y=O_[0]/U+OX,O_[2]/U+OZ; n=f['n']; p=next((p for p in PO if p['i']==z),None)
        if p is None or p['ext']: continue
        g=p['g'].buffer(-3); 
        if g.is_empty: continue
        b=g.boundary; c=b.interpolate(b.project(Point(x,y)))
        if c.distance(Point(x,y))>16 or any(q.contains(c) for q in PORT[f['l']]): continue
        O.append(('radiateur',mx(c.x),ALT[f['l']]+.12,mz(c.y),0,ang((c.x-x,c.y-y)) if abs(n[0])+abs(n[1])==0 else ang(n) if (c.x-x)*n[0]+(c.y-y)*n[1]>0 else ang((-n[0],-n[1])),0,min(1.2,w*.8/1.1),1,1,f['l'],z))
# extincteurs : emplacements réels
SD=json.load(open(S+'p3/SD.json')); PIX={l:[p for p in PO if p['l']==l and not p['ext']] for l in NIV}; TR={l:STRtree([p['g'] for p in PIX[l]]) for l in NIV if PIX[l]}
for l,q in SD['pic'].items():
    if l not in TR: continue
    for t,x,y,_ in q:
        if not t.startswith('ext_'): continue
        b=[PIX[l][k] for k in TR[l].query(Point(x,y).buffer(14)) if PIX[l][k]['g'].distance(Point(x,y))<12]
        if not b: continue
        p=min(b,key=lambda p:p['g'].distance(Point(x,y))); r=max(polys(p['g']),key=lambda e:e.area).exterior; d=r.project(Point(x,y)); c=r.interpolate(d); c2=p['g'].buffer(-3.2)
        if c2.is_empty: continue
        z=c2.boundary; e=z.interpolate(z.project(c)); v=(e.x-c.x,e.y-c.y); O.append(('extincteur',mx(e.x),ALT[l]+.55,mz(e.y),0,ang(v),0,1,1,1,l,p['i']))
for t,x,y,z,a,L_,zn,l in K['PLACES']: O.append(('banc',mx(x),z,mz(y),0,a,0,L_,1,1,l,zn))
# dans les amphithéâtres, rien de posé au sol au-dessus ou en dessous des gradins
_am={p['i'] for p in PO if 'mphith' in p['n']}; O=[o for o in O if not(o[11] in _am and o[0] in('armoire','poubelle','casiers','chariot','cartons','frigo') and not(o[10]=='rdc' and o[1]/U+OX>3276))]
# casiers qui bouchaient un couloir étroit du 5e étage
O=[o for o in O if not(o[0]=='casiers' and o[10]=='e5' and abs(o[1]/U+OX-4051)<6 and abs(o[3]/U+OZ-826)<8)]
# lieux redessinés d'après photo : leur mobilier est dans photos.py
_PH=[('rdc',3340,560,3545,1000,('table','chaise','bureau','banquette','tableau','armoire','affichage','distributeur')),('e2',4040,905,4195,1405,('vitrine','radiateur','affichage','poubelle','armoire')),('rdc',3880,1670,4090,1760,('bureau','ecran')),('rdc',3880,2020,4090,2150,('chaise_bois','bureau','ecran','armoire')),('rdc',3880,1670,4090,2150,('ecran','affichage','radiateur','armoire')),('rdc',3985,770,4100,815,('cartons','casiers','chariot','banquette')),('rdc',4200,2236,4830,2275,('radiateur','cartons','casiers','armoire','distributeur')),('ssol1',1480,1640,1960,2400,('banc','poubelle'))]
O=[o for o in O if not any(o[10]==l and x0<o[1]/U+OX<x1 and y0<o[3]/U+OZ<y1 and o[0] in t for l,x0,y0,x1,y1,t in _PH)]
from collections import Counter
print(len(O),Counter(o[0] for o in O).most_common()); pickle.dump(O,open('meubles.pkl','wb'))
