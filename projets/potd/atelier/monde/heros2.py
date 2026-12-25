# ancien décor : retire les libertés de la course, perce les portes du plan, remet les étages à la bonne hauteur
import pickle,sys,math
from heros import *
import numpy as np
from shapely.geometry import box,Point,Polygon
from shapely import contains_xy
from shapely.ops import unary_union
H0=3.8125
K=pickle.load(open('bat3.pkl','rb')); HM=K['HM']; PO={p['i']:p for p in K['PO']}
AILE9=unary_union([box(1240,1640,1250,1650)]+[p['g'].buffer(16,join_style=2) for p in K['PO'] if p['l']=='ssol1' and p['g'].centroid.x<2200 and p['g'].centroid.y>1640 and p['t'] not in('outdoor','stairwell')]).convex_hull
def lire(m):
    n=m['n']; A=lambda T,o,k: np.frombuffer(B,T,n*k,o).reshape(-1,k)
    d=dict(p=pos(m).astype(float),nr=A(np.int16 if m.get('n16') else np.int8,m['nr'],4)[:,:3]/(32767. if m.get('n16') else 127.),i=idx(m),mat=m['mat'],zone=ZB[m['zone']],nom=m['nom'])
    if 'uv' in m: d['uv']=A(np.uint16,m['uv'],2)/65535.*m['uvs']+np.array(m['uvo'])
    if d['mat']=='tableau':      # planche d'images élargie ; deux Gromaire remplacent deux affiches de l'espace Gromaire
        u=d['uv']; u[:,0]*=.5; IM=__import__('json').load(open('images.json')); o_=u.copy()
        for x0,n_ in((928,'gromaire_alchimiste'),(1302,'gromaire_apothicaire')):
            q=(o_[:,0]*4096>x0-3)&(o_[:,0]*4096<x0+373)&((1-o_[:,1])*2048>861)&((1-o_[:,1])*2048<1491); X_,Y_,w,h=IM[n_]; u[q,1]=1-(Y_+((1-o_[q,1])*2048-864)/624*h)/2048; u[q,0]=(X_+(o_[q,0]*4096-x0)/370*w)/4096
    d['c']=A(np.uint8,m['c'],4)/255. if 'c' in m else np.ones((n,4)); d['l']=A(np.uint8,m['l'],4)/255. if 'l' in m else np.zeros((n,4)); return d
def garde(d,k):
    i=d['i'][k]; u,inv=np.unique(i,return_inverse=True); 
    for a in('p','nr','uv','c','l'):
        if a in d: d[a]=d[a][u]
    d['i']=inv.reshape(-1,3); return d
def perce(d,bx):
    """retire de la maille ce qui se trouve dans la boîte (x0,x1,y0,y1,z0,z1)"""
    p=d['p'][d['i']]; lo,hi=p.min(1),p.max(1); x0,x1,y0,y1,z0,z1=bx
    t=(lo[:,0]<x1)&(hi[:,0]>x0)&(lo[:,1]<y1)&(hi[:,1]>y0)&(lo[:,2]<z1)&(hi[:,2]>z0)
    if not t.any(): return d
    A=[a for a in('p','nr','uv','c','l') if a in d]; w=[d[a].shape[1] for a in A]; X=np.hstack([d[a] for a in A]); ps=X.shape[0]; add=[];tri=[]
    for f in d['i'][t]:
        poly=X[f]; ok=True
        for ax,v,s in((0,x0,-1),(0,x1,1),(1,y0,-1),(1,y1,1),(2,z0,-1),(2,z1,1)):
            if len(poly)<3: break
            e=(poly[:,ax]-v)*s; dehors=[];ded=[]          # dehors : e>0
            for k in range(len(poly)):
                a,b=poly[k],poly[(k+1)%len(poly)]; ea,eb=e[k],e[(k+1)%len(poly)]
                (dehors if ea>0 else ded).append(a)
                if ea*eb<0: q=a+(b-a)*(ea/(ea-eb)); dehors.append(q); ded.append(q)
            if len(dehors)>=3:
                b0=ps+len(add); add+=dehors; tri+=[[b0,b0+k,b0+k+1] for k in range(1,len(dehors)-1)]
            poly=np.array(ded) if ded else np.zeros((0,X.shape[1]))
    if add: X=np.vstack([X,np.array(add)])
    I_=np.vstack([d['i'][~t],np.array(tri,int).reshape(-1,3)]); o=0
    for a,k in zip(A,w): d[a]=X[:,o:o+k]; o+=k
    d['i']=I_; q=d['p'][I_]; ar=np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1); return garde(d,ar>1e-7)
# ------------------------------------------------------------------ boîtes à percer
COUP=[]     # (x0,x1,y0,y1,z0,z1)
def bseg(a,b,h0,h1,ep,al):
    xa,xb=sorted((a[0],b[0])); ya,yb=sorted((a[1],b[1])); 
    if xb-xa>yb-ya: return (mx(xa)+al,mx(xb)-al,h0,h1,mz(ya)-ep,mz(yb)+ep)
    return (mx(xa)-ep,mx(xb)+ep,h0,h1,mz(ya)+al,mz(yb)-al)
ALT=dict(rdc=0,e4=4*H0,ssol1=-H0)
for l,a,b,h,z in K['COUPES']:
    L=math.hypot(b[0]-a[0],b[1]-a[1])
    if L<9: continue
    COUP.append(bseg(a,b,ALT[l]+.02,ALT[l]+h-.01,.75,.06))
CLOIS=[]
for d in K['DR']:
    if d['l'] not in('rdc','e4') or not(d['oa'] and d['ob']): continue
    h=HM[d['l']]; x,y,ux,uy,L=d['ax']; n=(-uy,ux); s=[h.buffer(3).contains(Point(x+n[0]*k,y+n[1]*k)) for k in(14,-14)]
    if not any(s) or L<12: continue
    if x>4090 and y>890 and y<2200 and d['l']=='rdc' and not(all(s)): pass
    if d['l']=='rdc' and x<2600: continue
    a=(x-ux*L/2,y-uy*L/2); b=(x+ux*L/2,y+uy*L/2); d['heros']=True
    COUP.append(bseg(a,b,ALT[d['l']]+.02,ALT[d['l']]+d['h'],.85,.0))
for d in K['DR']:
    if d['oa'] and d['ob'] and d['l'] in('ssol1','e4') and d['c'][0] in PO and d['c'][1] in PO and (PO[d['c'][0]]['ext']!=PO[d['c'][1]]['ext']):
        x,y,ux,uy,L=d['ax']; COUP.append(bseg((x-ux*L/2,y-uy*L/2),(x+ux*L/2,y+uy*L/2),ALT[d['l']]+.02,ALT[d['l']]+d['h'],.75,.0))
COUP.append((mx(3334),mx(3458),4.2,9.,mz(1670),mz(1738)))      # l'escalier central passe à travers un toit de l'ancien décor
COUP.append((mx(1941),mx(2055),-.05,1.5,mz(572),mz(592)))      # garde-corps en travers de la passerelle de l'horloge
print('percées',len(COUP))
# le vieux toit de la cour (un seul étage de comble) traversait les salles du 4e : redressé en brisis devant leur façade, comme sur les photos
F5=unary_union([K['SHELL']['e5']]) if 'e5' in K['SHELL'] else None
def comble(d):
    P_=d['p']; X,Y,h=px(P_[:,0]),py(P_[:,2]),P_[:,1]
    def T(e,h):      # e : recul depuis la corniche, h : hauteur
        f=np.clip(e/54,0,1); r=np.clip(e-54,0,None)
        return f*9+r*.75, np.where(h<17.04,14.94+(h-14.94)*1.93,19.0+(h-17.04)*.08)
    o=(h>14.93)&(h<18.6)&(X>4060)&(X<4218.5)&(Y>900)&(Y<2238); s_=(h>14.93)&(h<18.6)&(X>4150)&(Y>2239.5)&(Y<2560); t=d['i']
    if o.any(): e,g=T(4217-X[o],h[o]); P_[o,0]=mx(4217-e); P_[o,1]=g
    if s_.any(): e,g=T(Y[s_]-2240,h[s_]); P_[s_,2]=mz(2233+e*.45); P_[s_,1]=g
    # terrasson couvert par le 5e étage
    c=P_[t].mean(1); k=(c[:,1]>18.9)&(c[:,1]<19.4)&(d['mat'] in('toit','zinc'))
    if k.any(): k&=contains_xy(F5.buffer(3),px(c[:,0]),py(c[:,2]))
    if k.any(): garde(d,~k)
AL2=dict(ssol2=-2*H0,ssol1=-H0,rdc=0,e1=H0,e2=2*H0,e3=3*H0,e4=4*H0,e5=5*H0); DEPASSE=[]
for p in K['PO']:
    if p['ext'] or p.get('neuf') is None or p['l'] not in('e1','e2','e3'): continue
    from shapely.geometry import box as bx_
    for g in ([p['neuf']] if p['neuf'].geom_type=='Polygon' else p['neuf'].geoms):
        x0,z0,x1,z1=g.bounds
        if x1<2800: continue
        n_=max(1,int((x1-x0)//60)); m_=max(1,int((z1-z0)//60))
        for i in range(n_):
            for j in range(m_):
                u=bx_(x0+(x1-x0)*i/n_,z0+(z1-z0)*j/m_,x0+(x1-x0)*(i+1)/n_,z0+(z1-z0)*(j+1)/m_)
                if g.buffer(1).contains(u.buffer(-1)): b=u.bounds; DEPASSE.append((mx(b[0]),mx(b[2]),AL2[p['l']]-.02,AL2[p['l']]+p['H'],mz(b[1]),mz(b[3])))
for x0,y0,x1,y1 in((3112,1000,3332,1406),(3112,1756,3332,2144)): DEPASSE.append((mx(x0),mx(x1),.02,7.28,mz(y0),mz(y1)))      # les deux amphithéâtres
print('volumes à dégager',len(DEPASSE))
# ------------------------------------------------------------------ passes
M=[]; st=dict(); RUE=[]
for m in H['m']:
    d=lire(m); z=d['zone']
    if z in('esc','escH','bussy'): continue
    if z in('terrO','terrE','perron') and d['mat'] in('taille','vitre','toit','zinc','platre','dore','enseigne','marbre','verre'): continue
    if d['mat'] in('planche',) or m['nom'].startswith('plast3 ') or m['nom']=='plast3' or m['nom'].startswith('plast34') or (d['mat']=='tissu' and z=='cour'): continue
    c=d['p'][d['i']].mean(1); X,Y,A=px(c[:,0]),py(c[:,2]),c[:,1]; k=np.ones(len(c),bool)
    if z=='perron': k&=~((X<2583)&(Y>1405)&(Y<1735)&(A<6)&(d['mat'] not in('taille','toit','zinc','vitre'))); k&=~((X<2575)&(Y>1405)&(Y<1735)&(A<2.2))
    if z in('jardin','perron','terrO','terrE'):
        k&=~contains_xy(AILE9,X,Y); k&=~((X>1955)&(X<2052)&(Y>1078)&(Y<1300)&(A<2.5)&(A>-3.6)); k&=~((X>2085)&(X<2600)&(Y>1500)&(Y<1640)&(A<4)&np.isin(d['mat'],['metal','neon','plast','dore','bois','beton','pierre','taille'])&(X<2570))
    k&=~(d['p'][d['i']][:,:,1].max(1)<-3.55)                 # ancien passage creusé sous le jardin
    q_=d['p'][d['i']]; XM=px(q_[:,:,0])
    if z=='jardin' and d['mat'] in('taille','toit','zinc','vitre'):      # la rangée d'immeubles plantée au milieu du jardin : passée de l'autre côté de la rue d'Assas (voir rue.py)
        im_=(XM.max(1)<1262)&(py(q_[:,:,2]).max(1)>1098)
        if im_.any(): RUE.append(garde({a_:(b_.copy() if hasattr(b_,'copy') else b_) for a_,b_ in d.items()},im_)); k&=~im_
    if d['mat'] in('marbre','bois','dore','plast','tissu','livre','metal','verre'):      # bustes et tables posés devant deux portes du hall d'honneur
        for x0,y0,x1,y1 in((3538,1484,3580,1514),(3538,1636,3580,1668)): k&=~((X>x0)&(X<x1)&(Y>y0)&(Y<y1)&(A>.02)&(A<2.3))
    if z=='galerie': k&=~((X>3543)&(X<4090)&(((Y>845)&(Y<915))|((A>3.0)&(Y>806)&(X>4212))))       # galerie nord : mur aux portes blanches et voûte
    if z=='galerie' and d['mat']=='vitre': k&=~((X>3885)&(X<3996)&(Y>806)&(Y<812))      # imposte ouverte sur le vide
    if z=='entree': k&=~((Y>884)&(X>4207)&(X<4812)&(A<4.4))
    if z=='hallN': k&=~((X<3366)&(Y>900)&(d['mat']=='vitre'))
    if z=='hallN': k&=~((Y>560)&(Y<1000)&(d['mat'] in('tableau','marbre','tissu','plast','bois','metal','neon','verre','enseigne','taille'))&~((d['mat']=='marbre')&(Y>830)&(Y<945))); k&=~((Y>800)&(Y<1000)&(d['mat']=='platre')&(A<3.2))
    if not k.any(): continue
    d=garde(d,k); d['p'][:,1]=np.where(d['p'][:,1]<0,d['p'][:,1]*H0/3.3,d['p'][:,1])
    for b in COUP: d=perce(d,b)
    if z=='gromaire':     # volées jumelles : ancien décor coupé net (coupé triangle par triangle, il laissait des dents de scie)
        d=perce(d,(mx(2700),mx(2893),3.75/1.114,30.,mz(1380),mz(1760)))
        if d['mat'] in('bois','marbre','metal','taille','platre'):
            for y0_,y1_ in((1436,1523),(1606,1690)): d=perce(d,(mx(2886),mx(3029.5),.03,4.62,mz(y0_),mz(y1_)))
        if not len(d['i']): continue
    if z=='galerie':      # haut des murs coupé net sous la voûte basse
        for b in((mx(3543),mx(3996),3.0,30.,mz(795),mz(846)),(mx(3885),mx(3996),2.6,30.,mz(795),mz(846))): d=perce(d,b)
    # plafonds abaissés sous les étages
    P_=d['p']; X,Y=px(P_[:,0]),py(P_[:,2]); bas=((X>3538)&(X<4212)&(Y>700)&(Y<912))|((z=='hallN')&(Y>806))
    if z in('galerie','entree','hallN'): h=P_[:,1]; P_[:,1]=np.where(bas&(h>2.5)&(h<6.5),2.5+(h-2.5)*(1.02/2.7),h)
    if z=='gromaire' and d['mat'] in('bois','metal','marbre','verre','dore','plast'): h=P_[:,1]; r=(X>2880)&(X<3060)&(Y>1430)&(Y<1712)&(h>.0)&(h<4.8); P_[:,1]=np.where(r,h*1.114,h)
    if z=='biblio': h=P_[:,1]; P_[:,1]=np.where(h>17.75,17.75+(h-17.75)*.55,h)
    if z=='cour': comble(d)
    if z in('gromaire','galerie','entree','hall','cour','hallN'):      # ancien décor qui dépassait dans une pièce d'étage
        for b in DEPASSE: d=perce(d,b)
    if len(d['i']): M.append(d)
from rue import ajoute; ajoute(M,RUE)
from photos import lieux; _n=len(M); M+=lieux(K)
for d in M[_n:]: d['photo']=1
# morceaux de l'ancien décor pris dans une salle neuve : visibles du dehors, mais ni ombre ni obstacle
rg=np.random.default_rng(2).dirichlet((.8,.8,.8),50); NB=0; AL2=dict(ssol2=-2*H0,ssol1=-H0,rdc=0,e1=H0,e2=2*H0,e3=3*H0,e4=4*H0,e5=5*H0)
from shapely import prepare
VOL=[]
for p in K['PO']:
    if p['ext'] or p.get('neuf') is None: continue
    g=p['neuf'].buffer(-3)
    if not g.is_empty: prepare(g); VOL.append((g,g.bounds,AL2.get(p['l'],-1.9)+.05,AL2.get(p['l'],-1.9)+p['H']-.05,p['l']))
for d in M:
    if d.get('photo'): d['fant']=np.zeros(len(d['i']),bool); continue
    q=d['p'][d['i']]; X=px(q[:,:,0]);Z=py(q[:,:,2]);h=q[:,:,1]; f=np.zeros(len(q),bool); X0,X1,Z0,Z1,h0,h1=X.min(1),X.max(1),Z.min(1),Z.max(1),h.min(1),h.max(1)
    for g,(x0,z0,x1,z1),y0,y1,l in VOL:
        i=np.nonzero((X1>x0)&(X0<x1)&(Z1>z0)&(Z0<z1)&(h1>y0)&(h0<y1)&~f)[0]
        if not len(i): continue
        s=np.einsum('kj,njc->nkc',rg,q[i]); f[i]|=(contains_xy(g,px(s[:,:,0]),py(s[:,:,2]))&(s[:,:,1]>y0)&(s[:,:,1]<y1)).any(1)
    if d['zone'] in('jardin','terrO','terrE','perron','loin'):      # objets du dehors restés dans une salle du plan : enlevés
        k=np.ones(len(q),bool); cx,cz,cy=X.mean(1),Z.mean(1),h.mean(1)
        for g,(x0,z0,x1,z1),y0,y1,l in VOL: k&=~((cx>x0)&(cx<x1)&(cz>z0)&(cz<z1)&(cy>y0-.4)&(cy<y1)&contains_xy(g,cx,cz))
        if (~k).any(): print('  enlevés',d['nom'],(~k).sum()); garde(d,k); f=f[k]
    d['fant']=f; NB+=f.sum()
    if f.sum()>30: print('  fantômes',d['nom'],f.sum(),'/',len(f))
print('maillages',len(M),'triangles',sum(len(d['i']) for d in M),'sommets',sum(len(d['p']) for d in M))
pickle.dump(dict(M=M,DR=K['DR']),open('her2.pkl','wb'))
