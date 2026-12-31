# Petite bibliothèque de construction : tout est rangé par (matière, tronçon), sommets prêts pour la cuisson
import numpy as np, json, math
A=np.array
Y=A([0.,1.,0.])
def nrm(v): return v/(np.linalg.norm(v)+1e-12)
class Geo:
    def __init__(s): s.m={}; s.ch=0; s.lum=[]; s.amp=[]
    def _b(s,mat): return s.m.setdefault((mat,s.ch),dict(P=[],N=[],T=[],C=[],I=[],F=[],n=0))
    def add(s,mat,P,N,T,C,I,F):
        b=s._b(mat); k=len(P); b['P'].append(P);b['N'].append(N);b['T'].append(T)
        C=np.asarray(C,float); C=np.tile(C,(k,1)) if C.ndim==1 else C
        if C.shape[1]==3: C=np.hstack([C,np.ones((k,1))])
        b['C'].append(C);b['I'].append(I);b['F'].append(np.asarray(F)+b['n']);b['n']+=k
    def grid(s,mat,a,b,c,d,nu=1,nv=1,uv=(0,0,1,1),col=(1,1,1)):
        """quadrilatère a(bas g) b(bas d) c(haut d) d(haut g), vu de face"""
        a,b,c,d=map(np.asarray,(a,b,c,d)); u=np.linspace(0,1,nu+1); v=np.linspace(0,1,nv+1); U,V=np.meshgrid(u,v); U=U.ravel()[:,None];V=V.ravel()[:,None]
        P=(a*(1-U)+b*U)*(1-V)+(d*(1-U)+c*U)*V; n=nrm(np.cross(b-a,d-a) if np.linalg.norm(d-a)>1e-6 else np.cross(b-a,c-a)); N=np.tile(n,(len(P),1))
        T=np.hstack([uv[0]+(uv[2]-uv[0])*U,uv[1]+(uv[3]-uv[1])*V]); ce=P.mean(0); D=ce-P; L=np.linalg.norm(D,axis=1,keepdims=True)+1e-9
        I=P+D/L*np.minimum(.13,L*.3)+n*.012; F=[]
        for j in range(nv):
            for i in range(nu): q=j*(nu+1)+i; F+=[(q,q+1,q+nu+2),(q,q+nu+2,q+nu+1)]
        s.add(mat,P,N,T,col,I,F)
    def box(s,mat,c,ax,ay,az,sx,sy,sz,col=(1,1,1),faces='xXyYzZ',k=.35,seg=1.6):
        """pavé orienté ; faces x X y Y z Z à garder ; k = répétition de texture par mètre"""
        c=np.asarray(c,float); X,YY,Z=ax*sx/2,ay*sy/2,az*sz/2
        Q={'X':(c+X+Z-YY,c+X-Z-YY,c+X-Z+YY,c+X+Z+YY,sz,sy),'x':(c-X-Z-YY,c-X+Z-YY,c-X+Z+YY,c-X-Z+YY,sz,sy),
           'Z':(c+Z-X-YY,c+Z+X-YY,c+Z+X+YY,c+Z-X+YY,sx,sy),'z':(c-Z+X-YY,c-Z-X-YY,c-Z-X+YY,c-Z+X+YY,sx,sy),
           'Y':(c+YY-X+Z,c+YY+X+Z,c+YY+X-Z,c+YY-X-Z,sx,sz),'y':(c-YY-X-Z,c-YY+X-Z,c-YY+X+Z,c-YY-X+Z,sx,sz)}
        for f in faces: a,b,d,e,w,h=Q[f]; s.grid(mat,a,b,d,e,max(1,round(w/seg)),max(1,round(h/seg)),(0,0,w*k,h*k),col)
    def tube(s,mat,pts,rad,n=6,col=(1,1,1),k=.5,cap=False):
        pts=[np.asarray(p,float) for p in pts]; R=rad if hasattr(rad,'__len__') else [rad]*len(pts); P=[];N=[];T=[]; L=0; ref=None
        for i,p in enumerate(pts):
            d=nrm(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])
            if ref is None: ref=A([1.,0,0]) if abs(d[0])<.8 else A([0,0,1.])
            e=nrm(ref-d*ref.dot(d)); ref=e; f=np.cross(d,e)
            if i: L+=np.linalg.norm(p-pts[i-1])
            for q in range(n+1): a=2*math.pi*q/n; o=e*math.cos(a)+f*math.sin(a); P.append(p+o*R[i]);N.append(o);T.append((q/n*max(1,round(2*math.pi*R[0]*k*2)),L*k))
        F=[]
        for i in range(len(pts)-1):
            for q in range(n): a=i*(n+1)+q; b=a+n+1; F+=[(a,a+1,b+1),(a,b+1,b)]
        P=A(P);N=A(N); s.add(mat,P,N,A(T),col,P+N*.02,F)
    def lathe(s,mat,o,prof,n=12,col=(1,1,1),k=.5,ax=None):
        o=np.asarray(o,float); P=[];N=[];T=[];C=[]; m=len(prof); colv=np.asarray(col).ndim>1
        for i,(r,y) in enumerate(prof):
            a,b=prof[max(i-1,0)],prof[min(i+1,m-1)]; dr,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dr,dy)+1e-9
            for q in range(n+1):
                t=2*math.pi*q/n; cx,sz=math.cos(t),math.sin(t); P.append(o+A([r*cx,y,r*sz])); N.append((dy/l*cx,-dr/l,dy/l*sz)); T.append((q/n*4,y*k)); 
                if colv: C.append(col[i])
        F=[]
        for i in range(m-1):
            for q in range(n): a=i*(n+1)+q; b=a+n+1; F+=[(a,b+1,a+1),(a,b,b+1)]
        P=A(P);N=A(N); s.add(mat,P,N,A(T),A(C) if colv else col,P+N*.02,F)
    def lampe(s,typ,pos,col,W,**k): s.lum.append(dict(t=typ,p=[float(x) for x in pos],c=list(col),w=float(W),**k))
    def fin(s):
        for b in s.m.values():
            for q in 'PNTCI': b[q]=np.concatenate(b[q]).astype(np.float32)
            b['F']=np.concatenate(b['F']).astype(np.int32)
        return s
class Piste:
    def __init__(s,f):
        d=json.load(open(f)); s.L=d['len']; s.P=A(d['P']); s.T=A(d['T']); s.n=len(s.P)
    def f(s,m):
        x=(m/s.L*s.n)%s.n; i=int(x); u=x-i; j=(i+1)%s.n; return s.P[i]*(1-u)+s.P[j]*u, nrm(s.T[i]*(1-u)+s.T[j]*u)
    def at(s,m,lat,y=0.): p,t=s.f(m); return A([p[0]-t[1]*lat,y,p[1]+t[0]*lat])
    def axes(s,m): p,t=s.f(m); return A([t[0],0,t[1]]),A([-t[1],0,t[0]])
