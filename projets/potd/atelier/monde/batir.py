import shapely
# construit la faculté : murs, sols, plafonds, fenêtres, portes, escaliers, amphithéâtres, façades et toits
import re,json,math,pickle,sys
from base import *
from shapely.strtree import STRtree
from shapely.geometry.polygon import orient
from shapely import affinity,contains_xy
P,PORTES,A,W=pickle.load(open('reseau.pkl','rb')); OUV=pickle.load(open('ouvert.pkl','rb')); BASE=pickle.load(open('ouvert_base.pkl','rb'))
# passage ajouté : sur le plan, le bout de l'aile d'Assas (rdc) ne se rejoint que par un vide de 27 cm
PORTES.append(dict(l='rdc',n=9999,ax=(744.,306.,0,1,34),c=[539,555],baie=True,sc=False,d=dict(name='Passage',x=741,y=289,w=6,h=34,slabs=[dict(x=741,y=289,w=6,h=34)])))
for p in P:
    if p['l']=='e2' and [int(v) for v in p['g'].bounds][:2]==[3408,1488]: p['g']=p['g'].union(box(3452,1660,3482,1686))
for l,x,y,b in(('e4',3980,2335,(3963,2306,3987,2352)),('rdc',400,500,(500,321,578,347))):      # couloirs trop étroits sur le plan (moins de 60 cm)
    p=next(p for p in P if p['l']==l and p['g'].buffer(1).contains(Point(x,y))); p['g']=p['g'].union(box(*b))
# bouts de mur isolés au milieu d'une seule et même pièce (parfois avec une porte plantée dedans) : retirés, voir ilots.py
from shapely import wkt as _wkt
_PD={p['i']:p for p in P}; _NI=0; _HP=[]
for l,w,i in pickle.load(open('ilots_retires.pkl','rb')):
    h=_wkt.loads(w); c=h.centroid
    if any(l==a_ and abs(c.x-b_)<4 and abs(c.y-c_)<4 for a_,b_,c_ in(('ssol1',1485,1930),('ssol1',1851,2494),('ssol1',1521,1943),('rdc',4136,2246),('ssol1',4319,710))): continue
    q=h.buffer(.5,join_style=2)
    for d in [d for d in PORTES if d['l']==l and d['n']!=9999]:
        b=box(d['d']['x'],d['d']['y'],d['d']['x']+d['d']['w'],d['d']['y']+d['d']['h'])
        if b.distance(h)<6 and (len({_PD[k]['n'] for k in d['c'] if k in _PD})<=1): q=q.union(b.buffer(.5,join_style=2)); _HP.append((l,round(b.centroid.x),round(b.centroid.y),d['d'].get('name'))); PORTES.remove(d)
    q=q.difference(unary_union([p['g'] for p in P if p['l']==l and p['i']!=i])); _PD[i]['g']=max(polys(_PD[i]['g'].union(q).buffer(.05,join_style=2)),key=lambda e:e.area); W[l]=W[l].difference(h.buffer(.6,join_style=2)); _NI+=1
for l,b in(('ssol1',(1409,243,1419,273.5)),('e4',(3969,2340,3984,2366)),('e2',(2898,962,2909,982)),('e2',(474,246,490,262))):      # passages de moins de 70 cm : élargis
    b=box(*b); i=min((p for p in P if p['l']==l and p['i'] in OUV and p['t']!='outdoor' and p['g'].distance(b)<.6),key=lambda p:-p['g'].intersection(b.buffer(3)).area)['i']; W[l]=W[l].difference(b.buffer(.1,join_style=2)); q=b.difference(unary_union([p['g'] for p in P if p['l']==l and p['i']!=i])); _PD[i]['g']=max(polys(_PD[i]['g'].union(q).buffer(.05,join_style=2)),key=lambda e:e.area)
print('murs isolés retirés',_NI,'portes seules',_HP)
# portes posées dans une pièce : le vantail doit couper le passage, sinon on le tourne d'un quart de tour
from portes import Solveur
def _en(l,x,y): return next((p['i'] for p in P if p['l']==l and p['g'].buffer(.6).contains(Point(x,y))),-1)
# trois amphithéâtres ont une entrée sans vantail sur le plan : on leur en donne un, sans rien changer aux murs
AJOUT=[('Amphithéâtre Moissan','rdc',3297.,994.,1,0),('Amphithéâtre Moissan','rdc',3297.,1409.5,1,0),('Amphithéâtre Guignard','rdc',3297.,1750.5,1,0),('Amphithéâtre Bussy','ssol2',4326.,1451.,1,0)]
SOLV=Solveur(P,W); RES_={}
for d in PORTES: 
    if d['n']!=9999: RES_[(d['l'],d['n'])]=SOLV.cherche(d['l'],d['d'])
D=Decor(); HD,HB=2.12,2.35
# ------------------------------------------------------------------ hauteurs réelles du listing
HAUT=defaultdict(list)
for r in json.load(open(S+'p3/ROOM_REFS.json')):
    if isinstance(r[6],(int,float)): HAUT[r[0]].append((r[2],r[3],r[6]))
def hauteur(p):
    q=[h for x,y,h in HAUT[p['l']] if p['g'].buffer(6).contains(Point(x,y))]
    h=float(np.median(q)) if q else {'ssol2':2.65,'ssol1':2.9,'rdc':3.0,'e1':3.0,'e2':3.1,'e3':3.0,'e4':3.4,'e5':3.0}.get(p['l'],2.9)
    return min(3.45,max(2.45,h))
# ------------------------------------------------------------------ zone déjà décorée au rez-de-chaussée et au jardin (reprise de Pharma Kart)
sys.path.insert(0,'.')
from heros import I as INF
RET=[(3990,590,4200,807),(3879,1671,4094,2150),(3200,722,3363,815)]            # le grand escalier Vauquelin est refait d'après le plan
def masque(h,types,ex=()):
    a=[box(*s[1:5]) for s in INF['sols'] if s[0] in types and abs(s[5]-h)<.1 and abs(s[6]-h)<.1]
    g=unary_union(a)
    for e in ex: g=g.difference(box(*e))
    return g.buffer(1,join_style=2).buffer(-1,join_style=2)
HM={'rdc':masque(0,('int','ext','carrel','parquet','gazon','tapis'),RET+[(2300,1400,2584,1720),(1960,918,2050,1100),(4094,2236,4860,2300)]),
    'ssol1':masque(-3.3,('gazon','eau'),[]), 'e4':masque(15.25,('parquet','int'),[(3990,590,4200,905)])}
AILE9=unary_union([p['g'].buffer(14,join_style=2) for p in P if p['l'] in('ssol1','entresol') and p['g'].centroid.x<2200 and p['g'].centroid.y>1640 and p['t']!='outdoor' and p['t']!='stairwell'])
HM['ssol1']=HM['ssol1'].difference(AILE9).difference(box(2420,1420,2510,1725)).difference(box(1960,1080,2050,1225))
HH={'rdc':5.2,'ssol1':99,'e4':4.2}
# ------------------------------------------------------------------ portes : chacune exactement dans l'ouverture de son mur
TPIECE={l:[p for p in P if p['l']==l] for l in NIV}
DR=[]; LIBRE=defaultdict(list); vues=defaultdict(list); NP_=[0,0,0]
def etend(l,x,y,ux,uy,w,t,sg,k):
    """de la face du mur jusqu'à la pièce k"""
    nx,ny=-uy,ux; g=P[k]['g'].buffer(.12)
    for e in np.arange(0,14,.25):
        if sum(g.contains(Point(x+ux*u+nx*(t+sg*e),y+uy*u+ny*(t+sg*e))) for u in np.linspace(-.42*w,.42*w,7))>=5: return t+sg*e
    return None
def pose(d,x,y,ux,uy,w,ep,c,baie,dbl):
    l=d['l']; nx,ny=-uy,ux; a,b=c; oa,ob=a in OUV,b in OUV
    if not(oa or ob): return False
    t0,t1=-ep/2,ep/2
    if oa and ob and w<20 and not(a in BASE and b in BASE) and etend(l,x,y,ux,uy,20,t1,1,a) is not None and etend(l,x,y,ux,uy,20,t0,-1,b) is not None: w=20      # portes à clef trop étroites pour passer
    if oa:
        t=etend(l,x,y,ux,uy,w,t1,1,a); 
        if t is None: oa=False
        else: t1=t
    if ob:
        t=etend(l,x,y,ux,uy,w,t0,-1,b)
        if t is None: ob=False
        else: t0=t
    if not(oa or ob): return False
    if any(math.hypot(x-q[0],y-q[1])<13 for q in vues[l]): return False
    vues[l].append((x,y)); ouvr=oa and ob and not d['sc']
    if not(oa and ob): baie=False
    if not ouvr:                       # une seule pièce est ouverte : la porte reste fermée, son vantail est au milieu du mur
        if oa: t0=0.
        else: t1=0.
    q=lambda u,n:(x+ux*u+nx*n,y+uy*u+ny*n); g=Polygon([q(-w/2,t0),q(w/2,t0),q(w/2,t1),q(-w/2,t1)]).buffer(0)
    d=dict(d); d.update(ax=(x,y,ux,uy,w),c=[a,b],oa=oa,ob=ob,baie=baie,g=g,t=(t0,t1),tc=0.,dbl=bool(dbl) and w>=30 or w>=40,ouvrable=ouvr and not baie,h=3.49 if l=='e1' and baie and w>300 else HB if (baie or dbl or w>=40) else HD,neuf=True); DR.append(d); return True
ordre=sorted([d for d in PORTES if d['n']!=9999],key=lambda d:RES_[(d['l'],d['n'])][0] if RES_[(d['l'],d['n'])] else 99)
for d in ordre:
    r=RES_[(d['l'],d['n'])]; l=d['l']
    lim=16 if r is None or r[7][0]==r[7][1] else 21
    if r is None or r[0]>lim:
        if any(k in OUV for k in d['c']): LIBRE[l].append(d); NP_[1]+=1
        continue
    co,x,y,ux,uy,w,ep,c=r
    if pose(d,x,y,ux,uy,w,ep,c,d['baie'],d['d'].get('dbl')): NP_[0]+=1
    elif any(k in OUV for k in c): NP_[2]+=1
for nom_,l,x,y,ux,uy in AJOUT:
    r=SOLV.cherche(l,dict(x=x-19,y=y-8,w=38,h=16)); print('ajout',nom_,None if r is None else [round(float(v),1) for v in r[:7]],r and [P[k]['n'] if k>=0 else None for k in r[7]])
    pose(dict(l=l,n=9900,sc=False,baie=False,d=dict(name=nom_,dbl=True)),*r[1:7],r[7],False,True)
# secours : l'ouverture du mur est plus large que la porte ; on pose le vantail là où le plan le dessine et l'on referme le reste
BOUTS=defaultdict(list); SEC=[]
for l in list(LIBRE):
    reste=[]
    def trait_(q): (hx,hy),(sx,sy)=q['hinge'],q['span']; return LineString([(hx,hy),(hx+sx,hy+sy)]).buffer(2.2,cap_style=2)
    trs=[(id(d),trait_(d['d'])) for d in LIBRE[l] if d['d'].get('hinge') and d['d'].get('span') and math.hypot(*d['d']['span'])>14]
    for d in LIBRE[l]:
        q=d['d']; ok=False; appui=unary_union([W[l].intersection(box(q['x']-70,q['y']-70,q['x']+110,q['y']+110))]+[t_ for i_,t_ in trs if i_!=id(d)]+BOUTS[l]+[e['g'] for e in DR if e['l']==l and abs(e['ax'][0]-q['x'])<90 and abs(e['ax'][1]-q['y'])<90])
        if not q.get('baie') and q.get('hinge') and q.get('span'):
            hx,hy=q['hinge']; sx,sy=q['span']; L=math.hypot(sx,sy)
            for dec in (0,4,-4,8,-8,12,-12):
                if ok or L<14: break
                ux,uy=sx/L,sy/L; nx,ny=-uy,ux; hx_,hy_=hx+nx*dec,hy+ny*dec; fin=[]
                for s_,(x_,y_) in((-1,(hx_,hy_)),(1,(hx_+sx,hy_+sy))):
                    e_=next((e for e in np.arange(-5,26,.5) if appui.contains(Point(x_+ux*s_*e,y_+uy*s_*e))),None); fin.append(e_)
                if None in fin: continue
                mu=[W[l].buffer(.6).contains(Point(x_+ux*s_*f_,y_+uy*s_*f_)) for s_,(x_,y_),f_ in((-1,(hx_,hy_),fin[0]),(1,(hx_+sx,hy_+sy),fin[1]))]
                if any(f_>((20 if min(abs(ux),abs(uy))<.2 else 10) if m_ else 6) for m_,f_ in zip(mu,fin)) or not any(mu) and len(trs)<3: continue
                x0_,y0_=hx_-ux*fin[0],hy_-uy*fin[0]; Lt=L+fin[0]+fin[1]
                if Lt<17: continue
                cen=(x0_+ux*Lt/2,y0_+uy*Lt/2); Lp=min(Lt,L+6) if Lt>L+6 else Lt; k0=min(max(0,fin[0]-3),Lt-Lp) if Lt>Lp else 0      # vantail à sa place, le reste en cloison
                if k0<6: k0=0
                if Lt-k0-Lp<6: Lp=Lt-k0
                if LineString([(x0_+ux*1.,y0_+uy*1.),(x0_+ux*(Lt-1),y0_+uy*(Lt-1))]).buffer(2.4,cap_style=2).intersection(W[l]).area>.12*Lt*4.8: continue
                xc,yc=x0_+ux*(k0+Lp/2),y0_+uy*(k0+Lp/2); c=[next((p['i'] for p in TPIECE[l] if p['g'].buffer(.5).contains(Point(xc+nx*z*9,yc+ny*z*9))),-1) for z in(1,-1)]
                if pose(d,xc,yc,ux,uy,Lp-.05,5.3,c,False,q.get('dbl')):
                    ok=True; SEC.append((l,round(xc),round(yc)))
                    for k1,k2 in((-1.,k0),(k0+Lp,Lt+1.)):
                        if k2-k1>1.5: BOUTS[l].append(Polygon([(x0_+ux*i+nx*j,y0_+uy*i+ny*j) for i,j in((k1,-2.65),(k2,-2.65),(k2,2.65),(k1,2.65))]))
        if not ok: reste.append(d)
    LIBRE[l]=reste
print('portes de secours',len(SEC),'cloisons de complément',sum(len(v) for v in BOUTS.values()))
d=next(d for d in PORTES if d['n']==9999); pose(d,744.,306.,0.,1.,34.,6.,_or([539,555]) if False else [_en('rdc',730,306),_en('rdc',758,306)],True,False)
print('portes posées',NP_[0],'laissées libres',NP_[1],'doublons ou sans pièce',NP_[2],'ouvrables',sum(d['ouvrable'] for d in DR))
DRL=defaultdict(list)
for d in DR: DRL[d['l']].append(d)
# ------------------------------------------------------------------ fenêtres : comme sur le plan 3D (travées régulières)
OUTG={l:unary_union([p['g'] for p in P if p['l']==l and p['t']=='outdoor']+[box(*[c['x'],c['y'],c['x']+c['w'],c['y']+c['h']]) for c in G['STAIR_CAGES'].values() if c.get('outdoor') and l in c['levels']]) for l in NIV}
BAT={l:unary_union([p['g'].buffer(4,join_style=2) for p in P if p['l']==l and p['t']!='outdoor' and not('rampe' in p['s'] or p['s']=='escalier')]) for l in NIV}
# petits vides que le plan laisse sans nom entre deux endroits ouverts, sans mur : on y passe
VIDE=defaultdict(list)
for l in DRL:
    tout=unary_union([p['g'] for p in P if p['l']==l]+[W[l]]); x0,y0,x1,y1=tout.bounds; ov=[p for p in P if p['l']==l and p['i'] in OUV]
    po_=unary_union([d['g'] for d in DRL[l] if d['oa'] and d['ob'] or d['baie']]); og=unary_union([p['g'] for p in ov]).union(po_)
    for e in polys(box(x0,y0,x1,y1).difference(tout).difference(po_)):
        if not 30<e.area<3200: continue
        c=[q for q in polys(e.buffer(.6,join_style=2).boundary.intersection(og).buffer(.3)) if q.length>18]
        eb=e.buffer(.7,join_style=2); np_=sum(p['g'].intersection(eb).area>6 for p in ov)
        if len(c)<2 and np_<2: continue
        t=[p for p in ov if p['g'].distance(e)<.7 and p['t']!='outdoor']
        if not t: continue
        p=min(t,key=lambda p:(p['t'] in('stair','stairwell'),'mphi' in p['n'],-p['a'])); VIDE[l].append((p['i'],e.buffer(.05,join_style=2)))
print('vides réunis',[(l,round(e.centroid.x),round(e.centroid.y),round(e.area*U*U,1)) for l in VIDE for _,e in VIDE[l]])
# contrôle : une porte ouvrable doit donner, des deux côtés, sur un endroit où l'on peut se tenir
SANS={('rdc',3903,772),('rdc',4272,2330),('rdc',516,324),('rdc',3444,913),('rdc',3362,279)}      # vantaux dessinés au milieu d'un passage, sans mur pour les porter
NC=[0,0,0]; FAUX={('ssol1',1935,2446):1,('ssol1',2532,227):1,('ssol1',1662,220):1,('ssol1',2458,222):1,('rdc',2802,1298):1,('e5',1330,219):0,('e5',2641,219):1,('ssol2',1182,738):1,('e4',648,348):0}      # derrière : une salle fermée, ou rien
for l in list(DRL):
    esp=unary_union([p['g'] for p in P if p['l']==l and p['i'] in OUV]+[box(q['d']['x'],q['d']['y'],q['d']['x']+q['d']['w'],q['d']['y']+q['d']['h']) for q in LIBRE[l] if sum(p['g'].distance(box(q['d']['x'],q['d']['y'],q['d']['x']+q['d']['w'],q['d']['y']+q['d']['h']))<.5 for p in P if p['l']==l and p['i'] in OUV)]+[d['g'] for d in DRL[l]]+[e for _,e in VIDE[l]]).buffer(.3); shapely.prepare(esp); gard=[]; lieu=unary_union([p['g'] for p in P if p['l']==l and p['i'] in OUV]); shapely.prepare(lieu); clos=unary_union([p['g'] for p in P if p['l']==l and p['i'] not in OUV]); shapely.prepare(clos)
    for d in DRL[l]:
        x,y,ux,uy,L=d['ax']; nx,ny=-uy,ux
        if any(l==a and abs(x-b)<4 and abs(y-c)<4 for a,b,c in SANS): LIBRE[l].append(d); NC[2]+=1; continue
        if (d['oa'] or d['ob']) and not d['baie']:
            etait=bool(d['oa'] and d['ob'])
            bon=[max(sum(bool(esp.contains(Point(x+nx*s*(t+r)+ux*w,y+ny*s*(t+r)+uy*w))) for r in(3,6,9,12,15)) for w in(-L*.2,0,L*.2))>3 for s,t in((1,max(d['t'])),(-1,-min(d['t'])))]
            loc=esp.intersection(box(x-70,y-70,x+70,y+70)).difference(d['g'].buffer(1.2,join_style=2))
            for i_,(s_,t_) in enumerate(((1,max(d['t'])),(-1,-min(d['t'])))):
                if bon[i_]:
                    q_=Point(x+nx*s_*(t_+7),y+ny*s_*(t_+7)); bon[i_]=any(e.area>1000 and e.distance(q_)<2 for e in polys(loc))
            for i_,(s_,t_) in enumerate(((1,max(d['t'])),(-1,-min(d['t'])))):      # un seuil laissé en blanc juste derrière la porte : on le relie s'il mène à un endroit ouvert
                if bon[i_]: continue
                for k_ in range(6,46,2):
                    w_=L/2-1; b_=Polygon([(x+ux*a+nx*s_*b,y+uy*a+ny*s_*b) for a,b in((-w_,t_-.1),(w_,t_-.1),(w_,t_+k_),(-w_,t_+k_))])
                    if b_.intersection(W[l]).area>.03*b_.area or b_.intersection(clos).area>.03*b_.area: break
                    if k_>7 and all(lieu.contains(Point(x+nx*s_*(t_+k_)+ux*w,y+ny*s_*(t_+k_)+uy*w)) for w in(-w_*.7,0,w_*.7)):
                        c_=[p for p in P if p['l']==l and p['i'] in OUV and p['t']!='outdoor' and p['g'].distance(b_)<.5]
                        if c_: VIDE[l].append((min(c_,key=lambda p:p['g'].distance(b_))['i'],b_.buffer(.05,join_style=2))); bon[i_]=True; NC.append((l,round(x),round(y),k_)); d['c'][i_]=VIDE[l][-1][0]
                        break
            for k_,v_ in FAUX.items():
                if k_[0]==l and abs(k_[1]-x)<3 and abs(k_[2]-y)<3: bon[v_]=False; etait=True
            if not any(bon):
                if etait: NC[1]+=1; continue
            for i_,(s_,t_) in enumerate(((1,max(d['t'])),(-1,-min(d['t'])))):
                if bon[i_] and d['c'][i_] not in OUV: q_=Point(x+nx*s_*(t_+6),y+ny*s_*(t_+6)); d['c'][i_]=min((p for p in P if p['l']==l and p['i'] in OUV),key=lambda p:p['g'].distance(q_))['i']
            if all(bon): d['oa']=d['ob']=d['ouvrable']=True
            elif etait: d['oa'],d['ob']=bon; d['ouvrable']=False; NC[0]+=1
        gard.append(d)
    DRL[l]=gard
gard_={id(d) for l in DRL for d in DRL[l]}; DR[:]=[d for d in DR if id(d) in gard_]
print('portes donnant sur un mur : fermées',NC[0],'ôtées',NC[1],'; vantaux sans mur',NC[2],'; seuils reliés',NC[3:])
FEN=[]   # dict(l, x,y milieu, ux,uy, L, t épaisseur, sens vers l'intérieur (nx,ny))
def travees(L,ouv=34.,pil=26.):
    n=int((L-pil)//(ouv+pil))
    if n>=1: st=(L-(n*ouv+(n+1)*pil))/2; return [(st+pil+i*(ouv+pil),st+pil+i*(ouv+pil)+ouv) for i in range(n)]
    if L>=30: w=min(ouv,L-14); return [((L-w)/2,(L+w)/2)]
    return []
for l in NIV:
    bat=prep(BAT[l].buffer(-1)); dehors=prep(OUTG[l].buffer(8))
    seg=[]
    for w in G['lv'][l]['walls']:
        if not w.get('f') or (w.get('k') or 0) or w.get('sk'): continue
        h=w['w']>=w['h']; seg.append((w['x'],w['y']+w['h']/2,1,0,w['w'],w['h']) if h else (w['x']+w['w']/2,w['y'],0,1,w['h'],w['w']))
    for o in G['lv'][l]['obl']:
        if o.get('f') and not (o.get('k') or 0): seg.append((o['ax'],o['ay'],o['ux'],o['uy'],o['L'],o['t']))
    for x,y,ux,uy,L,t in seg:
        for a,b in travees(L):
            m=(a+b)/2; cx,cy=x+ux*m,y+uy*m; ok=None
            for s in(1,-1):
                nx,ny=-uy*s,ux*s; e=Point(cx-nx*(t/2+9),cy-ny*(t/2+9)); i=Point(cx+nx*(t/2+9),cy+ny*(t/2+9))
                if bat.contains(i) and not bat.contains(e) and (l in('rdc','e1','e2','e3','e4','e5') or dehors.contains(e)): ok=(nx,ny)
            if ok and not any(d['g'].buffer(3).intersects(LineString([(x+ux*a,y+uy*a),(x+ux*b,y+uy*b)])) for d in DRL[l]): FEN.append(dict(l=l,x=cx,y=cy,ux=ux,uy=uy,L=b-a,t=t,n=ok))
FT={l:[f for f in FEN if f['l']==l] for l in NIV}; FS={l:STRtree([Point(f['x'],f['y']) for f in FT[l]]) if FT[l] else None for l in NIV}
for i_,f_ in enumerate(FEN): f_['num']=i_
import os
FENFAC={}
print('fenêtres',len(FEN),'sur façade',len(FENFAC))
SILL=1.0
# ------------------------------------------------------------------ style des pièces : (sol, mur, plafond, teinte du bas, teinte du haut)
def style(p):
    n,l,t=p['n'],p['l'],p['t']; clair=(214,208,190); a=p['g'].centroid
    if t in('stair','stairwell') and 3950<a.x<4215 and l in('ssol1','rdc','e1'): return dict(sol=MARCHE,mur=PIERRE,pla=PLAF,bas=(222,212,190),haut=(232,224,206),q=0)      # grands escaliers : pierre (photo de la cabine téléphonique)
    if t in('stair','stairwell'): return dict(sol=MARCHE,mur=MUR,pla=PLAF,bas=(150,146,130),haut=(205,200,184),q=1)
    if l=='ssol2':
        if n.startswith('Salle'): return dict(sol=LINO,mur=MUR,pla=PLAFD,bas=(142,150,134),haut=(208,204,188),q=1)
        if 'Amphi' in n: return dict(sol=LINO,mur=MUR,pla=PLAFD,bas=(120,92,64),haut=(196,188,168),q=2)
        if a.x>2540 and a.x<3000 and a.y>880: return dict(sol=BETON,mur=BETON,pla=BETON,bas=(150,150,146),haut=(165,165,160),q=0)
        return dict(sol=CARSOL,mur=MUR,pla=PLAFD,bas=(156,142,108),haut=(206,200,182),q=1)
    if re.match(r'Labo|TP |Circulation interlabo',n): return dict(sol=CARSOL,mur=CARMUR,pla=PLAF,bas=(196,202,196),haut=(210,208,196),q=1)
    if 'CAR-T' in n: return dict(sol=LINO,mur=MUR,pla=PLAFD,bas=(176,190,190),haut=(214,214,206),q=1)
    if n.startswith('Informatique verte'): return dict(sol=LINO,mur=MUR,pla=PLAFD,bas=(104,132,96),haut=(206,206,188),q=1)
    if n.startswith('Informatique bleue'): return dict(sol=LINO,mur=MUR,pla=PLAFD,bas=(94,120,142),haut=(206,206,194),q=1)
    if n.startswith('Salle des actes'): return dict(sol=PARQ,mur=BOIS,pla=PLAF,bas=(112,74,44),haut=(150,128,96),q=2)
    if 'Amphi' in n or 'Parmentier' in n: return dict(sol=LINO,mur=MUR,pla=PLAFD,bas=(118,84,56),haut=(204,196,174),q=2)
    if n=='Hall des étudiants' and l=='rdc': return dict(sol=TERR,mur=MUR,pla=PLAF,bas=(232,229,219),haut=(238,235,226),q=1)      # murs blancs (photo)
    if re.match('Salle|Espace Courtois|Hall',n): return dict(sol=LINO,mur=MUR,pla=PLAFD,bas=(158,138,98),haut=(210,204,184),q=1)
    if 'Musée' in n or 'Galerie des pots' in n: return dict(sol=PARQ,mur=MUR,pla=PLAF,bas=(214,208,194),haut=(232,228,216),q=2)
    if 'Restaurant' in n or 'convivialité' in n or 'Espace vente' in n: return dict(sol=CARSOL,mur=MUR,pla=PLAFD,bas=(166,118,80),haut=(208,202,186),q=1)
    if t=='outdoor': return dict(sol=GRAVIER,mur=PIERRE,pla=PLAF,bas=(190,180,160),haut=(190,180,160),q=0)
    bas={'ssol1':(134,148,130),'rdc':(176,166,142),'e1':(158,140,106),'e2':(128,142,150),'e3':(156,128,104),'e4':(130,146,126),'e5':(150,142,112)}.get(l,(150,146,130))
    return dict(sol=TERR if l=='rdc' else LINO if l in('e1','e3','e5') else CARSOL,mur=MUR,pla=PLAFD if l!='rdc' else PLAF,bas=bas,haut=(208,202,184),q=1)
# ------------------------------------------------------------------ pièces ouvertes
EXT=lambda p: p['t']=='outdoor'
RAMPE=lambda p: 'rampe' in p['s'] or p['s']=='escalier'
ESCAL=lambda p: p['t'] in('stair','stairwell') and not RAMPE(p)
CAGES=G['STAIR_CAGES']
def cage_de(p):
    for sid,c in CAGES.items():
        if p['l'] in c['levels'] and c.get('type')!='ramp' and p['g'].intersection(box(c['x']-4,c['y']-4,c['x']+c['w']+4,c['y']+c['h']+4)).area>.6*p['g'].area: return sid,c
    return None,None
PO=[P[i] for i in sorted(OUV)]
for p in PO:
    p['cage']=cage_de(p)[0] if ESCAL(p) else None
    c=CAGES.get(p['cage']) if p['cage'] else None
    p['ext']=EXT(p) or RAMPE(p) or bool(c and c.get('outdoor'))
    p['H']=99 if p['ext'] else hauteur(p); p['st']=style(p)
    if c: k=c['levels'].index(p['l']); p['haut']=k==len(c['levels'])-1; p['H']=H0 if not p['haut'] else 3.4
    if 'Amphi' in p['n'] and 'Boudier' not in p['n'] and p['s']!='amphithéâtre': p['H']=7.3 if p['l'] in('rdc','ssol2') else 7.3-H0
    if p['n']=='Salle des actes': p['H']=6.3
def garde(l,g): return g
# bandes occupées par les façades et les murs de l'ancien décor : les salles des étages s'arrêtent devant
RETIRE={('e1',False):box(2893,1424,3346,1716)}
for l in('e1','e2','e3'): RETIRE[(l,False)]=unary_union([RETIRE.get((l,False),Polygon()),box(4204,887,4834,1015),box(4204,2150,4834,2250)])
RETIRE[('rdc',False)]=box(4080,1660,4100,2160)

# ------------------------------------------------------------------ masse bâtie, telle que vue du dehors
HAL=unary_union([box(3330,1425,4094,1712),box(2584,1430,3336,1712)]); SHELL={}
for l in NIV:
    g=[p['g'].buffer(6.2,join_style=2) for p in P if p['l']==l and p['t']!='outdoor' and not RAMPE(p) and not(p['t'] in('stair','stairwell') and CAGES.get(cage_de(p)[0],{}).get('outdoor'))]
    if l in('e1','rdc'): g.append(HAL)
    s=unary_union(g).buffer(2,join_style=2).buffer(-2,join_style=2).simplify(.4); SHELL[l]=unary_union([Polygon(q.exterior,[i for i in q.interiors if Polygon(i).area>900]) for q in polys(s) if q.area>400])
OR=['ssol1','rdc','e1','e2','e3','e4','e5']; S0=dict(SHELL); FAC=dict(SHELL)
for k in range(1,6):
    l=OR[k]; dessus=unary_union([S0[q] for q in OR[k+1:]]); pl=S0[l].union(S0[OR[k-1]].intersection(dessus)).difference(OUTG[l]).buffer(3,join_style=2).buffer(-6,join_style=2).buffer(3,join_style=2)
    FAC[l]=unary_union([Polygon(q.exterior,[i for i in q.interiors if Polygon(i).area>900]) for q in polys(pl) if q.area>400])
MASSE={l:FAC[l] for l in NIV}
def prof(l,c,n,defaut):
    """distance du mur intérieur à la façade, le long de n ; le défaut si l'on n'en sort pas"""
    for t in np.arange(1.,32,.25):
        if not MASSE[l].contains(Point(c[0]+n[0]*t,c[1]+n[1]*t)): return t+.02
    return defaut
COUPES=[]; FENP=[]; HER=[]
def bande(l,a,b,H,h0,p,nid):
    """mur de a vers b (plan), vu du côté intérieur ; h0..H ; avec ses fenêtres"""
    st=p['st']; y=ALT[l]; dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy)
    if L<.1: return
    ux,uy=dx/L,dy/L; c=D.carte((mx(a[0]),y,mz(a[1])),(ux,0,uy),(0,1,0),L*U,H); r=(st['mur'],st['haut'],st['q'],p['i'],l)
    tr=[]
    if FS[l] is not None and h0==0 and H>2.2:
        ln=LineString([a,b])
        for k in FS[l].query(ln.buffer(30)):
            f=FT[l][k]
            if abs(f['ux']*uy-f['uy']*ux)>.04: continue
            ox,oy=f['x']-a[0],f['y']-a[1]; e=ox*(-uy)+oy*ux      # distance au mur, vers l'intérieur
            if f['n'][0]*(-uy)+f['n'][1]*ux<.9 or not(-f['t']-4<e<2.5): continue
            m=ox*ux+oy*uy; t0,t1=max(m-f['L']/2,2.5),min(m+f['L']/2,L-2.5)
            if t1-t0<10: continue
            tr.append((t0,t1,f,-e+f['t']/2))
    tr.sort(key=lambda q:q[0]); t=0; hl=min(2.62,H-.12)
    for t0,t1,f,ep in tr:
        if t0<t+1: continue
        D.quad(c,t*U,t0*U,0,H,*r); D.quad(c,t0*U,t1*U,0,SILL,*r); D.quad(c,t0*U,t1*U,hl,H,*r)
        # ébrasement, appui, linteau
        O=np.array([mx(a[0]),y,mz(a[1])]); u=np.array([ux,0,uy]); n=np.array([uy,0,-ux]); e=max(2.,prof(l,(a[0]+ux*(t0+t1)/2,a[1]+uy*(t0+t1)/2),(uy,-ux),ep-2.5))*U; bl=(PLAF,(206,202,188),0,p['i'],l)
        D.rect(O+u*t0*U+[0,SILL,0],n,(0,1,0),e,hl-SILL,*bl); D.rect(O+u*t1*U+n*e+[0,SILL,0],-n,(0,1,0),e,hl-SILL,*bl)
        D.rect(O+u*t0*U+[0,SILL,0],u,n,(t1-t0)*U,e,*bl); D.rect(O+u*t0*U+n*e+[0,hl,0],u,-n,(t1-t0)*U,e,*bl)
        f['vue']=1; FENP.append((f,p['i'],O+u*(t0+t1)/2*U+n*max(e*.35,e-2.2*U)+[0,SILL,0],u,(t1-t0)*U,hl-SILL)); t=t1
    D.quad(c,t*U,L*U,h0,H,*r) if not tr or t>0 else D.quad(c,0,L*U,h0,H,*r)
# ------------------------------------------------------------------ ancien décor : surfaces, pour ne pas doubler ce qui est déjà en place
import heros as HE_, trimesh as _tm
from trimesh.ray.ray_pyembree import RayMeshIntersector as _RMI
_v=[];_f=[];_n=0
for m_ in HE_.H['m']:
    if m_['mat'] in('taille','platre','pierre','bois','beton','vitre','verriere') and HE_.ZB[m_['zone']] not in('esc','escH','loin') and not m_['nom'].startswith('plast34'):
        p_=HE_.pos(m_).copy(); p_[:,1]=np.where(p_[:,1]<0,p_[:,1]*H0/3.3,p_[:,1]); _v.append(p_); _f.append(HE_.idx(m_)+_n); _n+=len(p_)
RHD=_RMI(_tm.Trimesh(np.vstack(_v),np.vstack(_f),process=False))
_v=[];_f=[];_n=0
for m_ in HE_.H['m']:
    if m_['mat'] in('taille','platre','pierre','beton') and HE_.ZB[m_['zone']] not in('esc','escH','loin') and not m_['nom'].startswith('plast34'):
        p_=HE_.pos(m_).copy(); p_[:,1]=np.where(p_[:,1]<0,p_[:,1]*H0/3.3,p_[:,1]); _v.append(p_); _f.append(HE_.idx(m_)+_n); _n+=len(p_)
RHS=_RMI(_tm.Trimesh(np.vstack(_v),np.vstack(_f),process=False))      # sans vitrages ni menuiseries
def touche(o,d,lim):
    """première surface de l'ancien décor : distance en mètres, ou inf"""
    lo,ir,it=RHD.intersects_location(np.array(o,float),np.array(d,float),multiple_hits=False); r=np.full(len(o),np.inf)
    if len(lo): r[ir]=np.where((RHD.mesh.face_normals[it]*np.array(d,float)[ir]).sum(1)<0,np.linalg.norm(lo-np.array(o)[ir],axis=1),np.inf)      # l'envers d'une paroi ne compte pas
    r[r>lim]=np.inf; return r
E1O=unary_union([p['g'] for p in PO if p['l']=='e1' and not p['ext']]); shapely.prepare(E1O)
def bande_h(l,a,b,h0,p):
    """mur du plan le long de l'ancien décor : on ne le pose que là où l'ancien décor n'a pas le sien"""
    y=ALT[l]; dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy)
    if L<.1: return
    ux,uy=dx/L,dy/L; nx,ny=-uy,ux; n=max(1,round(L/9)); st=p['st']; et=[]
    for k in range(n):
        m=(k+.5)*L/n; cx,cz=mx(a[0]+ux*m),mz(a[1]+uy*m)
        o=[(cx+nx*.45,y+1.7,cz+ny*.45)]; t=touche(o,[(0,1,0)],9)[0]; hh=1.7+t if t<9 else (3.5 if l!='e4' else 3.75)
        if l=='rdc' and E1O.distance(Point(a[0]+ux*m+nx*10,a[1]+uy*m+ny*10))<14: hh=min(hh,H0-.06)      # l'étage passe au-dessus
        hs=np.linspace(max(h0,0)+.25,hh-.15,6) if hh-.4>h0 else []
        if not len(hs): et.append((False,hh)); continue
        t=touche([(cx+nx*.95,y+v,cz+ny*.95) for v in hs],[(-nx,0,-ny)]*len(hs),1.75); et.append((bool(((t<1.75)&(t>.93)).sum()>=.5*len(hs)),hh))      # paroi ancienne en retrait (porte, fenêtre dans l'épaisseur) : on la laisse voir ; sinon le mur du plan double tout
    k=0
    while k<n:
        if et[k][0]: k+=1; continue
        j=k
        while j+1<n and not et[j+1][0] and abs(et[j+1][1]-et[k][1])<.12: j+=1
        hh=et[k][1]+.05; A_=(a[0]+ux*L*k/n-nx*.45,a[1]+uy*L*k/n-ny*.45); B_=(a[0]+ux*L*(j+1)/n-nx*.45,a[1]+uy*L*(j+1)/n-ny*.45)
        if hh>h0+.1:
            c=D.carte((mx(A_[0]),y,mz(A_[1])),(ux,0,uy),(0,1,0),math.hypot(B_[0]-A_[0],B_[1]-A_[1])*U,hh); D.quad(c,0,D.C[c][3],h0,hh,st['mur'],st['haut'],st['q'],p['i'],l); HER.append((l,round((A_[0]+B_[0])/2),round((A_[1]+B_[1])/2),round(L*(j+1-k)/n*U,1),round(h0,1),round(hh,1)))
        k=j+1
# coupe horizontale de l'ancien décor : le vide laissé derrière ses parois n'appartient à aucune pièce
def coupe_h(l,g):
    y=ALT[l]; x0,y0,x1,y1=g.bounds; T_=RHD.mesh.triangles; sg=[]
    for hh in(1.3,2.):
        Y_=y+hh+.0137; m=(T_[:,:,1].min(1)<Y_)&(T_[:,:,1].max(1)>Y_)&(T_[:,:,0].max(1)/U+OX>x0-9)&(T_[:,:,0].min(1)/U+OX<x1+9)&(T_[:,:,2].max(1)/U+OZ>y0-9)&(T_[:,:,2].min(1)/U+OZ<y1+9)
        for t in T_[m]:
            c=[]
            for i,j in((0,1),(1,2),(2,0)):
                a,b=t[i],t[j]
                if (a[1]>Y_)!=(b[1]>Y_): k=(Y_-a[1])/(b[1]-a[1]); c.append(((a[0]+(b[0]-a[0])*k)/U+OX,(a[2]+(b[2]-a[2])*k)/U+OZ))
            if len(c)==2 and c[0]!=c[1]: sg.append(LineString(c))
    if not sg: return Polygon()
    return unary_union([q.buffer(.7,cap_style=2) for q in sg])
def sans_poches(l,g,portes,dehors,suite):
    s=coupe_h(l,g.buffer(3)); pc=[]      # au droit des portes, l'ancien décor sera percé
    for d in DRL[l]:
        if d['oa'] and d['ob']:
            x_,y_,ux,uy,L_=d['ax']; k0,k1=min(d['t'])-19,max(d['t'])+19; w_=L_/2-.4; pc.append(Polygon([(x_+ux*i-uy*j,y_+uy*i+ux*j) for i,j in((-w_,k0),(w_,k0),(w_,k1),(-w_,k1))]))
    if pc: s=s.difference(unary_union(pc))
    if s.is_empty: return g
    libre=g.union(portes.intersection(g.buffer(12))).difference(s); ou=libre.buffer(-6.2).buffer(6.6,join_style=1).intersection(libre.buffer(.3))
    # l'espace gardé : le plus grand vide et ce qui y touche
    q=[e for e in polys(ou) if e.area>1500]
    if not q: return g
    ou=unary_union(q); perdu=[e for e in polys(g.difference(ou.buffer(.8))) if e.area>6 and e.distance(g.boundary)<1 and not e.buffer(-1.1).is_empty and e.distance(dehors)>13]; perdu=[z_ for e in perdu for z_ in polys(e.difference(suite.buffer(9))) if z_.area>6]; return g.difference(unary_union(perdu).buffer(.05)) if perdu else g
# ------------------------------------------------------------------ partage du niveau : chaque point appartient à une pièce, à une porte, au dehors ou au plein
from shapely import set_precision,node
from shapely.ops import polygonize
from shapely import unary_union as _uu
def solsanciens():
    TYP=('int','ext','carrel','parquet','gazon','eau'); RT={'rdc':RET+[(2300,1400,2584,1720),(1960,900,2050,1100),(4094,2236,4860,2300)],'e4':[(3990,590,4200,905)],'ssol1':[]}; o={}
    for l,y in(('rdc',0),('e4',15.25)):
        g=unary_union([box(*s[1:5]) for s in INF['sols'] if s[0] in TYP and abs(s[5]-y)<.1 and abs(s[6]-y)<.1])
        for e in RT[l]: g=g.difference(box(*e))
        o[l]=g.buffer(.6,join_style=2).buffer(-.6,join_style=2)
    return o
SOLA=solsanciens(); PPO={p['i']:p for p in PO}
def trouve(l,nom,sub=None): return max([p for p in PO if p['l']==l and nom in p['n'] and (sub is None or sub in p['s'])],key=lambda p:p['a'])
AMPH={}; AMPHI={}
for nom in('Moissan','Guignard'):
    b_=trouve('rdc',nom,'scène'); h_=trouve('e1',nom,'salle'); m_=trouve('e1',nom,'haut'); F=unary_union([q['g'].buffer(2,join_style=2) for q in(b_,h_,m_)]).buffer(3,join_style=2).buffer(-5.,join_style=2); F=max(polys(F),key=lambda q:q.area); AMPH[nom]=F; AMPHI[('e1',nom)]=(F,h_['i'],{h_['i'],m_['i']}); AMPHI[('rdc',nom)]=(b_['g'],b_['i'],{b_['i']})
for nom in('Bussy','Bourquelot'):
    b_=trouve('ssol2',nom,'scène'); h_=trouve('ssol1',nom,'haut des gradins'); F=max(polys(b_['g']),key=lambda q:q.area); F2=unary_union([F.buffer(2,join_style=2),h_['g'].buffer(2,join_style=2)]).buffer(-2,join_style=2); AMPHI[('ssol1',nom)]=(max(polys(F2),key=lambda q:q.area),h_['i'],{q['i'] for q in PO if q['l']=='ssol1' and nom in q['n']}); AMPHI[('ssol2',nom)]=(F,b_['i'],{b_['i']})
ALBL={}      # étiquette d'amphi -> hauteur
# ouvertures franches entre une pièce et le dehors : le passage traverse l'épaisseur du mur
BAIES=defaultdict(list)
for i,v in A.items():
    for j,t_,k in v:
        if t_!='c' or i not in PPO or j not in PPO or P[i]['l']!=P[j]['l'] or PPO[i]['ext'] or not PPO[j]['ext']: continue
        l=P[i]['l']
        for q in polys(P[i]['g'].buffer(1.3,join_style=2).intersection(P[j]['g'].buffer(1.3,join_style=2))):
            x0,y0,x1,y1=q.bounds
            if max(x1-x0,y1-y0)<12: continue
            hz=x1-x0>=y1-y0; b=box(x0+1.3,y0-8,x1-1.3,y1+8) if hz else box(x0-8,y0+1.3,x1+8,y1-1.3); b=max(polys(b.intersection(P[j]['g'])) or [Polygon()],key=lambda e:e.area)
            if b.is_empty or any(d['g'].intersection(b).area>.4*b.area for d in DRL[l]): continue
            c=b.centroid; BAIES[l].append(dict(l=l,n=-1,g=b.buffer(.05,join_style=2),h=5.6 if l=='rdc' and 4150<c.x<4880 and 880<c.y<2250 else 2.75,c=[i,j],oa=True,ob=False,baie=True,ouvrable=False,ax=(c.x,c.y,1. if hz else 0.,0. if hz else 1.,(x1-x0 if hz else y1-y0)-2.6),d={},sc=False))
print('ouvertures franches vers le dehors',{l:len(v) for l,v in BAIES.items()})
MURSP=[]; NBL=[0,0]; REG={}; POCH=[]; BOUCH=[]; SASA=[]; FENH=[]
for l in NIV:
    y=ALT[l]; hm=HM.get(l); pre=[]; dl=DRL[l]+BAIES[l]; occ=[]
    for k,d in enumerate(dl): pre.append((('d',k),d['g']))
    pris=unary_union([d['g'] for d in dl]) if dl else Polygon(); bouts_=unary_union(BOUTS[l]).difference(pris) if BOUTS[l] else Polygon()
    amp={}
    for (lv,nom),(F,zi,ids) in AMPHI.items():
        if lv!=l: continue
        pre.append((('a',zi),F.difference(pris))); amp.update({i:zi for i in ids}); ALBL[zi]=H0 if l in('rdc','ssol2') else 7.3-H0; pris=pris.union(F)
    ouv=[p for p in PO if p['l']==l and not p['ext'] and p['i'] not in amp]; ex=[p for p in PO if p['l']==l and p['ext']]
    # emprise des portes sans vantail : passage libre
    lib=defaultdict(list)
    for i_,e in VIDE[l]: lib[i_].append(e)
    libre_=unary_union([p['g'] for p in ouv+ex]+[p['g'] for p in PO if p['i'] in amp]+[d['g'] for d in dl])
    for d in LIBRE[l]:
        q=d['d']; r=box(q['x'],q['y'],q['x']+q['w'],q['y']+q['h']); mr=[e for e in polys(W[l].intersection(r.buffer(5))) if not r.buffer(4,join_style=2).contains(e)]; r=r.difference(unary_union(mr).buffer(-.02)) if mr else r      # un vantail dessiné comme un mur ne barre pas le passage
        i_=r.buffer(1.6,join_style=2).boundary.intersection(libre_); i_=unary_union([i_]).buffer(.3); cotes=[e for e in polys(i_) if e.length>16]
        if len(cotes)<2: BOUCH.append((l,round(q['x']+q['w']/2),round(q['y']+q['h']/2))); continue
        cp=[p for p in ouv if p['i'] in d['c'] and p['g'].distance(r)<4] or [p for p in ouv if p['g'].distance(r)<1.5]
        if cp: lib[min(cp,key=lambda p:(bool(p['cage']),p['i'] not in d['c'],p['g'].distance(r)))['i']].append(r)
    if l=='rdc': W[l]=W[l].difference(box(3413,909,3428,917)).difference(box(3461,909,3473,917))
    for i,d in enumerate(dl):          # coin d'une porte posée : le reste de son emprise dessinée sur le plan
        q=d['d']; r=box(q['x'],q['y'],q['x']+q['w'],q['y']+q['h']).difference(W[l].buffer(-.02)).difference(d['g'].buffer(.05)) if 'x' in q else Polygon()
        for e in polys(r):
            v_=(e.centroid.x-d['ax'][0])*-d['ax'][3]+(e.centroid.y-d['ax'][1])*d['ax'][2]
            if not d['baie'] and not(d['oa'] if v_>0 else d['ob']): continue
            c_=[p for p in ouv if p['i'] in d['c'] and p['g'].buffer(.3).intersection(e).area>.3*e.length*.25]
            if c_ and not e.intersects(LineString([(d['ax'][0]-d['ax'][2]*200,d['ax'][1]-d['ax'][3]*200),(d['ax'][0]+d['ax'][2]*200,d['ax'][1]+d['ax'][3]*200)])): lib[c_[0]['i']].append(e)
    fermees=unary_union([p['g'] for p in P if p['l']==l and p['i'] not in OUV]) if l in ALT else Polygon()
    G0={}
    for p in ouv:
        g=p['g']
        if lib.get(p['i']): g=unary_union([g]+lib[p['i']]).buffer(.05,join_style=2)
        ret=RETIRE.get((l,bool(p['cage'])))
        if ret is not None: g=g.difference(ret)
        G0[p['i']]=g
    for p in PO:                       # sas et dégagements rattachés à un amphithéâtre, hors de la salle elle-même
        if p['l']==l and p['i'] in amp:
            q_=[e for e in polys(p['g'].difference(unary_union([F.buffer(2.5,join_style=2) for (lv,_),(F,_,_) in AMPHI.items() if lv==l]))) if e.area>150 and not e.buffer(-3).is_empty]
            if q_: G0[p['i']]=unary_union(q_); ouv.append(p); SASA.append((l,p['n'],p['i'],round(sum(e.area for e in q_)*U*U),p['H']))
    # jointures : deux pièces ouvertes qui se touchent sans mur ne laissent pas de fente
    U_=unary_union(list(G0.values())+[d['g'] for d in dl]+[p['g'] for p in ex]); fen_=U_.buffer(1.4,join_style=2).buffer(-1.4,join_style=2).difference(U_).difference(W[l].buffer(-.02)).difference(fermees)
    T_=list(G0); TS=STRtree([G0[i] for i in T_]) if T_ else None
    for e in polys(fen_):
        if e.area<.02 or TS is None: continue
        eb=e.buffer(.15); b=[(G0[T_[k]].intersection(eb).area,T_[k]) for k in TS.query(eb)]
        if b and max(b)[0]>0: i=max(b)[1]; G0[i]=G0[i].union(e.buffer(.04,join_style=2)); NBL[0]+=1
    for p in ouv:
        g=G0[p['i']].difference(pris).difference(bouts_); pris=pris.union(g)
        if hm is not None: 
            gh=g.intersection(hm); g=g.difference(hm)
            if gh.area>1:
                a_=gh.area; gh=sans_poches(l,gh,unary_union([d['g'] for d in dl]+[g]),unary_union([p_['g'] for p_ in ex]),G0[p['i']].difference(hm)); POCH.append((l,p['n'],round((a_-gh.area)*U*U,1))); pre.append((('h',p['i']),gh))
        pre.append((('p',p['i']),g))
    exg=unary_union([p['g'] for p in ex]).difference(bouts_).difference(MASSE[l]).difference(pris) if ex else Polygon()
    pre.append((('x',ex[0]['i'] if ex else 0),exg))
    pre=[(k,set_precision(g,.02)) for k,g in pre]; pre=[(k,g) for k,g in pre if not g.is_empty and g.area>.01]
    lignes=[]
    for k,g in pre:
        for q in polys(g): lignes+=[LineString(q.exterior.coords)]+[LineString(i.coords) for i in q.interiors]
    if not lignes: continue
    N_=_uu(lignes,grid_size=.02); F_=[orient(q,1.0) for q in polygonize(N_)]; TT=STRtree([g for _,g in pre]); lab=[]
    for q in F_:
        c=q.representative_point(); b=[k for k in TT.query(c) if pre[k][1].contains(c)]; lab.append(pre[min(b)][0] if b else None)
    # échardes : un vide très mince entre deux pièces rejoint sa voisine
    ar={}; K_=lambda a,b: (a,b) if a<b else (b,a)
    rd=lambda c:(round(c[0],2),round(c[1],2)); An=[[ [rd(c) for c in r.coords] for r in [q.exterior]+list(q.interiors)] for q in F_]
    for i,rs in enumerate(An):
        for r in rs:
            for a,b in zip(r,r[1:]): ar.setdefault(K_(a,b),[]).append(i)
    REG[l]=(F_,lab)
    HA=lambda k: None if k is None else (0,dl[k[1]]['h']) if k[0]=='d' else (0,ALBL[k[1]]) if k[0]=='a' else (0,PPO[k[1]]['H']) if k[0]=='p' else (0,98) if k[0]=='h' else (0,99)
    for i,rs in enumerate(An):
        s=lab[i]
        if s is None or s[0]=='x': continue
        for r in rs:
            seg=[]
            for a,b in zip(r,r[1:]):
                L=math.hypot(b[0]-a[0],b[1]-a[1])
                if L<1e-6: continue
                v=[j for j in ar[K_(a,b)] if j!=i]; k=lab[v[0]] if v else None; u=((b[0]-a[0])/L,(b[1]-a[1])/L)
                if seg and seg[-1][2]==k and (seg[-1][3][0]*u[0]+seg[-1][3][1]*u[1]>.99999 or (L<.12 and seg[-1][3][0]*u[0]+seg[-1][3][1]*u[1]>.9)): seg[-1][1]=b
                else: seg.append([a,b,k,u])
            if len(seg)>1 and seg[0][2]==seg[-1][2] and seg[0][3][0]*seg[-1][3][0]+seg[0][3][1]*seg[-1][3][1]>.99999: seg[0][0]=seg[-1][0]; seg.pop()
            for a,b,k,u in seg:
                if k==s: continue
                H=HA(s)[1]; h=HA(k)[1] if k else 0
                if h>=H-.015: continue
                if s[0]=='d':
                    d=dl[s[1]]; pi=PPO.get(d['c'][0] if d['oa'] else d['c'][1]); z=pi['i']; L=math.hypot(b[0]-a[0],b[1]-a[1]); O=(mx(a[0]),y+h,mz(a[1])); m_=((a[0]+b[0])/2,(a[1]+b[1])/2); e_=abs((m_[0]-d['ax'][0])*-d['ax'][3]+(m_[1]-d['ax'][1])*d['ax'][2])
                    if k is None and not d['ouvrable'] and not d['baie'] and e_<.3 and abs(u[0]*d['ax'][2]+u[1]*d['ax'][3])>.9: D.rect(O,(u[0],0,u[1]),(0,1,0),L*U,H-h,BOIS,(60,52,44),0,z,l)
                    else: D.rect(O,(u[0],0,u[1]),(0,1,0),L*U,H-h,PLAF,(196,190,172),0,z,l)
                elif s[0]=='h':
                    fe=[]
                    if FS[l] is not None and h==0:
                        for kf in FS[l].query(LineString([a,b]).buffer(30)):
                            f=FT[l][kf]; e_=(f['x']-a[0])*(-u[1])+(f['y']-a[1])*u[0]; m__=(f['x']-a[0])*u[0]+(f['y']-a[1])*u[1]
                            if abs(f['ux']*u[1]-f['uy']*u[0])<=.04 and f['n'][0]*(-u[1])+f['n'][1]*u[0]>=.9 and -f['t']-4<e_<2.5 and 8<m__<math.hypot(b[0]-a[0],b[1]-a[1])-8: fe.append((m__,f))
                    cm=((a[0]+b[0])/2,(a[1]+b[1])/2); t_=touche([(mx(cm[0]-u[1]*21),y+1.7,mz(cm[1]+u[0]*21))],[(0,1,0)],9)[0]; hh=1.7+t_ if t_<9 else 3.6
                    x_f=[touche([(mx(a[0]+u[0]*q_-u[1]*21),y+1.8,mz(a[1]+u[1]*q_+u[0]*21))],[(u[1],0,-u[0])],2.2)[0] for q_,_ in fe]      # fenêtre du plan que l'ancien décor ne montre pas
                    if fe and min(x_f)>=2.2: bande(l,a,b,min(hh+.05,H0-.06) if l=='rdc' and E1O.distance(Point(cm[0]-u[1]*10,cm[1]+u[0]*10))<14 else hh+.05,0,PPO[s[1]],None); FENH.append((l,round(cm[0]),round(cm[1]),len(fe)))
                    else: bande_h(l,a,b,h,PPO[s[1]])
                else:
                    if s[0]=='a' and l=='rdc':        # sous les gradins : les rangs passent, pas de mur
                        nom=next(n_ for n_,f_ in AMPH.items() if f_.buffer(6).contains(Point(a))); 
                        if AMPH[nom].buffer(-5).contains(Point((a[0]+b[0])/2,(a[1]+b[1])/2)): continue
                    bande(l,a,b,H,h,PPO[s[1]],None); MURSP.append((l,s,k,a,b))
        # sols et plafonds
        q=F_[i]
        if s[0]=='d':
            d=dl[s[1]]; pi=PPO[d['c'][0] if d['oa'] else d['c'][1]]; d['h']<5 and D.plat(q,y+d['h'],False,PLAF,(196,190,172),0,pi['i'],l)
            if l=='e1' and d['ax'][4]>300: continue
            D.plat(q,y-.002,True,pi['st']['sol'],(255,255,255),pi['st']['q'],pi['i'],l)
        elif s[0] in('p','h'):
            p=PPO[s[1]]; so=q.difference(SOLA[l]) if s[0]=='h' and l in SOLA else q
            if not p['cage']: D.plat(so,y,True,p['st']['sol'],(255,255,255),p['st']['q'],p['i'],l)
            if s[0]=='p' and not(p['cage'] and not p['haut']): D.plat(q,y+p['H'],False,p['st']['pla'],(214,210,198),p['st']['q'],p['i'],l)
    # raccords ancien / neuf au milieu d'un passage libre : on y perce l'ancien décor
    if hm is not None:
        lb=hm.boundary.intersection(U_.buffer(-1.5)).difference(W[l].buffer(5))
        for e in (lb.geoms if hasattr(lb,'geoms') else [lb]):
            if e.geom_type!='LineString': continue
            cs=list(e.coords)
            for a,b in zip(cs,cs[1:]):
                if math.hypot(b[0]-a[0],b[1]-a[1])>8:
                    p=next((p for p in ouv if p['g'].buffer(1).contains(Point((a[0]+b[0])/2,(a[1]+b[1])/2))),None)
                    if p: COUPES.append((l,a,b,min(p['H'],HH[l]),p['i']))
for p in PO:      # volume neuf (hors ancien décor), pour repérer les morceaux d'ancien décor qui dépasseraient dans une salle
    g=p['g'].difference(HM[p['l']].buffer(.2,join_style=2)) if p['l'] in HM else p['g']; r_=RETIRE.get((p['l'],bool(p['cage']))); p['neuf']=(g.difference(r_) if r_ is not None else g).buffer(-.3,join_style=2).buffer(.3,join_style=2)
print('poches de l ancien décor',[q for q in POCH if q[2]>.3])
print('dégagements d amphi',SASA); print('murs à fenêtres refaits le long de l ancien décor',FENH)
print('emprises sans vis-à-vis',len(BOUCH),BOUCH)
print('jointures',NBL[0],'murs',len(MURSP),'murs ajoutés le long de l ancien décor',len(HER),'soit',round(sum(h_[3] for h_ in HER)),'m')
print('faces',len(D.F),'cartes',len(D.C),'coupes',len(COUPES),'fenêtres vues',len(FENP))
pickle.dump(dict(HER=HER,REG=REG),open('regions.pkl','wb'))
