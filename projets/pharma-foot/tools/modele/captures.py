"""Transfère les captures de mouvement CMU sur le footballeur et range le tout,
corps compris, dans src/render/modele.data.js.
   python3 captures.py <dossier bvh> <corps.npz> <modele.data.js>"""
import sys,base64,json,numpy as np
from scipy.spatial.transform import Rotation as Ro, Slerp
from bvh import BVH
SRC,CORPS,OUT=sys.argv[1]+'/',sys.argv[2],sys.argv[3]
C=np.load(CORPS);J=C['J'];PAR=C['PAR'];BN=list(C['B']);FPS=30
src={'hips':'Hips','spine':'LowerBack','chest':'Spine1','neck':'Neck1','head':'Head'}
for s,n in(('L','Left'),('R','Right')):
    src.update({'clav'+s:n+'Shoulder','arm'+s:n+'Arm','fore'+s:n+'ForeArm','hand'+s:n+'Hand','thigh'+s:n+'UpLeg','shin'+s:n+'Leg','foot'+s:n+'Foot','toe'+s:n+'ToeBase'})
child={'arm':'fore','fore':'hand','thigh':'shin','shin':'foot','foot':'toe'}
def align(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);s=np.linalg.norm(c)
    return Ro.identity() if s<1e-6 else Ro.from_rotvec(c/s*np.arctan2(s,a@b))
cache={}
def load(n):
    if n in cache: return cache[n]
    b=BVH(SRC+n+'.bvh');F=len(b.P);W=np.zeros((F,21,3,3));Tp=b.Pt[0]
    for i,k in enumerate(BN):
        j=b.ix(src[k]);D=b.R[:,j]@b.Rt[0,j].T;base=k.rstrip('LR')
        if base in child:                                   # os du corps ramené dans l'axe de l'os capté
            c=child[base]+k[-1];corr=align(J[BN.index(c)]-J[i],Tp[b.ix(src[c])]-Tp[j]).as_matrix()
            if base=='foot': corr=np.eye(3)
            D=D@corr
        elif base=='hand':
            f=BN.index('fore'+k[-1]);D=D@align(J[i]-J[f],Tp[j]-Tp[b.ix(src['fore'+k[-1]])]).as_matrix()
        elif base=='toe': D=b.R[:,b.ix(src['foot'+k[-1]])]@b.Rt[0,b.ix(src['foot'+k[-1]])].T
        W[:,i]=D
    leg=lambda P:np.linalg.norm(P[b.ix('LeftUpLeg')]-P[b.ix('LeftLeg')])+np.linalg.norm(P[b.ix('LeftLeg')]-P[b.ix('LeftFoot')])
    k=(np.linalg.norm(J[13]-J[14])+np.linalg.norm(J[14]-J[15]))/leg(Tp)
    hips=(b.P[:,b.ix('LeftUpLeg')]+b.P[:,b.ix('RightUpLeg')])/2*k
    low=np.min([b.P[:,b.ix(q),1] for q in('LeftFoot','RightFoot','LeftToeBase','RightToeBase')],0)*k
    x=W[:,0,:,0];yaw=np.unwrap(np.arctan2(-x[:,2],x[:,0]))
    cache[n]=(W,hips,yaw);return cache[n]
def fk(L,hy):
    F=len(L);Wm=np.zeros((F,21,3,3));P=np.zeros((F,21,3))
    for i in range(21):
        if PAR[i]<0: Wm[:,i]=L[:,i];P[:,i]=np.stack([0*hy,hy,0*hy],1)
        else: q=PAR[i];Wm[:,i]=Wm[:,q]@L[:,i];P[:,i]=P[:,q]+np.einsum('fij,j->fi',Wm[:,q],J[i]-J[q])
    return Wm,P
SOLE=C['P'][(C['R']==4)&(C['P'][:,1]<.02)];SB=np.where(SOLE[:,0]>0,15,19)
def solelow(Wm,P):
    r=np.zeros((len(P),len(SOLE)))
    for b in(15,19):
        m=SB==b;r[:,m]=P[:,b,1:2]+np.einsum('fj,vj->fv',Wm[:,b,1],SOLE[m]-J[b])
    return r.min(1)
def clip(n,t0,t1,yaw0=None,turn=None,mirror=False,ground=True,face=None):
    W,h,yaw=load(n);a,b=int(round(t0*FPS)),min(int(round(t1*FPS)),len(W)-1)
    W=W[a:b+1].copy();h=h[a:b+1].copy();y=yaw[a:b+1]
    d=h[-1]-h[0];ref=y[0] if face is None else np.arctan2(d[0],d[2]) if face=='path' else np.radians(face)
    lin=np.zeros(len(y)) if turn is None else (np.radians(turn)-(y[-1]-y[0]))*np.linspace(0,1,len(y))
    Q=Ro.from_euler('y',(-ref+lin)[:,None]).as_matrix();W=np.einsum('fij,fbjk->fbik',Q,W);h=np.einsum('ij,fj->fi',Ro.from_euler('y',-ref).as_matrix(),h)
    L=np.zeros_like(W)
    for i in range(21): L[:,i]=W[:,i] if PAR[i]<0 else np.swapaxes(W[:,PAR[i]],1,2)@W[:,i]
    if mirror:
        M=np.diag([-1,1,1]);L=M@L@M;sw=[0,1,2,3,4,9,10,11,12,5,6,7,8,17,18,19,20,13,14,15,16];L=L[:,sw];h=h*[-1,1,1]
    hy=h[:,1].copy();Wm,P=fk(L,hy);lo=solelow(Wm,P)
    if ground: hy-=np.minimum(lo,0)+0;lo=solelow(*fk(L,hy));hy-=np.percentile(lo,12)
    hy-=np.minimum(solelow(*fk(L,hy)),0) if ground else 0
    return L,hy,h
def cycle(n,t0=0,lo=.4,hi=1.6,mirror=False,face='path'):
    """Isole une foulée complète, pied gauche devant au départ, et referme la boucle."""
    W,h,yaw=load(n);L,hy,H=clip(n,t0,len(W)/FPS,mirror=mirror,face=face);_,P=fk(L,hy)
    g=P[:,15,2]-P[:,19,2];pk=[i for i in range(1,len(g)-1) if g[i]>=g[i-1] and g[i]>g[i+1] and g[i]>.5*g.max()]
    best=None
    for i in pk:
        for j in pk:
            T=(j-i)/FPS
            if lo<T<hi:
                e=np.abs(L[i]-L[j]).mean()
                if best is None or e<best[0]: best=(e,i,j)
    if best is None:                                        # prise trop courte : demi-foulée + son miroir
        tr=[i for i in range(1,len(g)-1) if g[i]<=g[i-1] and g[i]<g[i+1] and g[i]<.5*g.min()]
        c=[(abs(i-j),i,j) for i in pk for j in tr if lo/2<abs(i-j)/FPS<hi/2]
        if not c: raise SystemExit(f'{n}: pas de foulée {pk} {tr}')
        _,i,j=min(c);M=np.diag([-1,1,1]);sw=[0,1,2,3,4,9,10,11,12,5,6,7,8,17,18,19,20,13,14,15,16]
        a,b=min(i,j),max(i,j);k=b-a;h1=L[a:b+1].copy();mir=lambda x:(M@x@M)[...,sw,:,:];goal=mir(h1[0])
        for u in range(21):                                 # la demi-foulée finit exactement sur le miroir de son début
            dq=(Ro.from_matrix(goal[u])*Ro.from_matrix(h1[-1,u]).inv()).as_rotvec()
            h1[:,u]=(Ro.from_rotvec(dq*np.linspace(0,1,k+1)[:,None])*Ro.from_matrix(h1[:,u])).as_matrix()
        y1=hy[a:b+1]-np.linspace(0,hy[b]-hy[a],k+1);h2=mir(h1);L=np.concatenate([h1[:-1],h2]);hy=np.concatenate([y1[:-1],y1]);d=(H[b]-H[a])*[0,0,1]
        if i>j: L=np.concatenate([L[k:],L[1:k+1]])
        H=np.linspace(0,1,len(L))[:,None]*2*d;best=(0,0,len(L)-1)
    e,i,j=best;n2=j-i;q=Ro.from_matrix(L[i:j+1].reshape(-1,3,3)).as_quat().reshape(n2+1,21,4);out=np.zeros((n2,21,3,3));hy=hy[i:j+1]-np.linspace(0,hy[j]-hy[i],n2+1)
    for b in range(21):
        dq=(Ro.from_quat(q[0,b])*Ro.from_quat(q[-1,b]).inv()).as_rotvec()
        out[:,b]=(Ro.from_rotvec(dq*(np.linspace(0,1,n2+1)[:-1,None]))*Ro.from_quat(q[:-1,b])).as_matrix()
    st=np.hypot(*(H[j]-H[i])[[0,2]]);v=st/n2*FPS
    print(f'{n:7} foulée {n2/FPS:.2f}s longueur {st:.2f} vitesse {v:.2f} (hauteurs/s) écart {e:.3f}');return out,hy[:-1],st
def contact(n,t0,t1,foot='R'):
    L,hy,h=clip(n,t0,t1);_,P=fk(L,hy);P=P+(h*[1,0,1])[:,None];i=19 if foot=='R' else 15
    v=np.linalg.norm(np.gradient(P[:,i],axis=0),axis=1)*FPS;k=v.argmax();return t0+k/FPS,v.max()
CL=[]
def put(name,L,hy,loop=0,c=0,st=0): CL.append((name,L,hy,loop,c,st));print(f'  {name:9} {len(L):3} images')
for nm,n in(('walk','35_01'),('jog','35_18'),('run','16_55'),('sprint','102_10')): put(nm,*(lambda r:(r[0],r[1]))(cy:=cycle(n)),1,0,cy[2])
L,hy,_=clip('10_01',0.2,2.0);k=len(L)-1;mid=np.r_[0:k:1,k:0:-1];put('idle',L[mid],hy[mid],1)
for nm,n,a,b in(('kick','10_03',.6,1.9),('kick2','10_06',2.7,4.2),('pass','10_02',2.4,3.7)):
    c,v=contact(n,a,b);W,h,y=load(n);f=int(round(c*FPS));print(n,'contact',round(c,2),'vitesse pied',round(v,2),'yaw',np.degrees(y[f]).round())
    L,hy,H=clip(n,c-.4,c+.55);T=fk(L,hy)[1][:,19]+H*[1,0,1];d=T[13]-T[11];print('   sens de la frappe',np.degrees(np.arctan2(d[0],d[2])).round());L,hy,H=clip(n,c-.4,c+.55,face=np.degrees(y[max(0,f-12)]+np.arctan2(d[0],d[2])))
    put(nm,L,hy,0,.4)
put('jump',*clip('16_03',1.33,2.4)[:2],0,.55)
put('joyjump',*clip('13_39',.9,2.1)[:2],0,.65)
put('fall',*clip('90_18',.55,1.55,ground=False)[:2])
put('throw',*clip('33_01',2.35,3.2)[:2],0,.32)
put('stop',*clip('16_08',.75,1.6,turn=0)[:2])
put('spin',*clip('78_17',.1,1.45,turn=360)[:2])
put('feint',*clip('78_20',.35,1.4,turn=0)[:2])

put('stumble',*clip('91_59',.5,1.5,turn=0)[:2])
# --- rangement compact
b64=lambda a:base64.b64encode(a.tobytes()).decode()
q=[];h=[];meta={};o=0
for name,L,hy,loop,c,st in CL:
    a=Ro.from_matrix(L.reshape(-1,3,3)).as_quat().reshape(len(L),21,4)
    for f in range(1,len(a)): a[f]*=np.where((a[f]*a[f-1]).sum(1,keepdims=True)<0,-1,1)
    q.append(np.round(a*32767).astype('<i2'));h.append(np.round(hy*10000).astype('<i2'))
    meta[name]=dict(o=o,n=len(L),loop=loop,c=round(c,3),st=round(float(st),3));o+=len(L)
P=C['P'];print('images',o)
D=dict(fps=FPS,bones=BN,par=PAR.tolist(),joints=np.round(J,5).tolist(),clips=meta,nv=len(P),
 q=b64(np.concatenate(q)),h=b64(np.concatenate(h)),pos=b64(np.round(P*30000).astype('<i2')),nrm=b64(np.round(C['N']*127).astype('i1')),
 reg=b64(C['R'].astype('u1')),si=b64(C['I'].astype('u1')),sw=b64(np.round(C['W']*255).astype('u1')),idx=b64(C['F'].astype('<u2')))
s='/* Généré par tools/modele — ne pas modifier à la main.\n   Corps : MakeHuman (CC0). Mouvements : mocap.cs.cmu.edu (NSF EIA-0196217). */\nexport default '+json.dumps(D,separators=(',',':'))+';\n'
open(OUT,'w').write(s);print(len(s)//1024,'Ko')
