# petites briques pour dessiner les lieux des photos : maillages au format de l'ancien décor (lumière par sommet)
import numpy as np, math
from heros import mx,mz,U
class Mail:
    """repère local : u le long du mur, h la hauteur, d vers la pièce ; origine O (mètres), a : direction de u, n : direction de d"""
    def __init__(s,zone,nom='photo'): s.z=zone; s.nom=nom; s.L={}; s.repere((0,0,0),(1,0,0),(0,0,1))
    def repere(s,O,a,n): s.O=np.array(O,float); s.a=np.array(a,float); s.n=np.array(n,float); s.main=np.sign(np.dot(np.cross(s.a,[0,1,0]),s.n)) or 1; return s
    def mur(s,p,q,y):       # origine au point p du plan, u vers q, d à droite de p->q vu du dessus (z plan vers le bas)
        v=np.array([q[0]-p[0],0,q[1]-p[1]],float); L=np.linalg.norm(v); v/=L; s.repere((mx(p[0]),y,mz(p[1])),v,(-v[2],0,v[0])); return L*U
    def W(s,P): P=np.asarray(P,float); return s.O+P[...,0:1]*s.a+P[...,1:2]*np.array([0,1.,0])+P[...,2:3]*s.n
    def tri(s,mat,P,T,col,uv=None,al=255,N=None):
        """P : points locaux n x 3 ; T : triangles, sens direct vu de l'extérieur dans le repère (u,h,d) direct"""
        P=np.asarray(P,float).reshape(-1,3); T=np.asarray(T,int).reshape(-1,3); w=s.W(P)
        if s.main<0: T=T[:,::-1]
        a=w[T]; f=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]); L=np.linalg.norm(f,axis=1); T=T[L>1e-9]; f=f[L>1e-9]
        if not len(T): return
        if N is None: # normales par face
            w=w[T].reshape(-1,3); f=f/np.linalg.norm(f,axis=1,keepdims=True); n=np.repeat(f,3,0); uv=None if uv is None else np.asarray(uv,float)[T].reshape(-1,2); P=P[T].reshape(-1,3); T=np.arange(len(w)).reshape(-1,3)
        else: N=np.asarray(N,float); n=N[:,0:1]*s.a+N[:,1:2]*np.array([0,1.,0])+N[:,2:3]*s.n
        if uv is None:
            m=np.abs(n@np.c_[s.a,[0,1,0],s.n]); k=m.argmax(1); uv=np.where((k==0)[:,None],P[:,[2,1]],np.where((k==1)[:,None],P[:,[0,2]],P[:,[0,1]]))*dict(taille=.35,platre=.35,pierre=.35,bois=.5,beton=.36,toit=.4,planche=.5).get(mat,.5)
        s.L.setdefault(mat,[]).append((w,n,T,np.tile(np.r_[np.asarray(col,float)[:3],al]/255.,(len(w),1)),uv))
    def quad(s,mat,O,A,B,col,uv=None,al=255,sub=1.1):
        """O + a*A + b*B ; face visible du côté A x B ; uv=(u0,v0,u1,v1)"""
        O,A,B=[np.array(x,float) for x in(O,A,B)]; n=max(1,math.ceil(np.linalg.norm(A)/sub)); m=max(1,math.ceil(np.linalg.norm(B)/sub)); i,j=np.meshgrid(np.arange(n+1)/n,np.arange(m+1)/m); i=i.ravel();j=j.ravel(); P=O+i[:,None]*A+j[:,None]*B; q=lambda x,y:y*(n+1)+x
        T=[t for y in range(m) for x in range(n) for t in((q(x,y),q(x+1,y),q(x+1,y+1)),(q(x,y),q(x+1,y+1),q(x,y+1)))]; w=None if uv is None else np.c_[uv[0]+(uv[2]-uv[0])*i,uv[1]+(uv[3]-uv[1])*j]
        N=np.cross(A,B); N=np.tile(N/np.linalg.norm(N),(len(P),1)); s.tri(mat,P,T,col,w,al,N)
    def boite(s,mat,u0,u1,h0,h1,d0,d1,col,faces='uUhHdD',al=255,sub=1.1):
        a,b,c=u1-u0,h1-h0,d1-d0
        if 'D' in faces: s.quad(mat,(u0,h0,d1),(a,0,0),(0,b,0),col,None,al,sub)
        if 'd' in faces: s.quad(mat,(u1,h0,d0),(-a,0,0),(0,b,0),col,None,al,sub)
        if 'U' in faces: s.quad(mat,(u1,h0,d1),(0,0,-c),(0,b,0),col,None,al,sub)
        if 'u' in faces: s.quad(mat,(u0,h0,d0),(0,0,c),(0,b,0),col,None,al,sub)
        if 'H' in faces: s.quad(mat,(u0,h1,d1),(a,0,0),(0,0,-c),col,None,al,sub)
        if 'h' in faces: s.quad(mat,(u0,h0,d0),(a,0,0),(0,0,c),col,None,al,sub)
    def tour(s,mat,c,prof,col,n=14,al=255):
        """solide de révolution autour de la verticale passant par c=(u,h,d) ; prof : [(rayon,hauteur)...] de bas en haut"""
        prof=np.array(prof,float); m=len(prof); t=np.linspace(0,2*math.pi,n+1); P=[];N=[]
        dr=np.gradient(prof[:,0]);dh=np.gradient(prof[:,1]); L=np.hypot(dr,dh)+1e-9
        for k in range(m):
            for a in t: P.append((c[0]+prof[k,0]*math.sin(a),c[1]+prof[k,1],c[2]+prof[k,0]*math.cos(a))); N.append((math.sin(a)*dh[k]/L[k],-dr[k]/L[k],math.cos(a)*dh[k]/L[k]))
        q=lambda k,i:k*(n+1)+i; T=[x for k in range(m-1) for i in range(n) for x in((q(k,i),q(k,i+1),q(k+1,i+1)),(q(k,i),q(k+1,i+1),q(k+1,i)))]; s.tri(mat,P,T,col,None,al,N)
    def tube(s,mat,pts,r,col,n=5,al=255):
        pts=[np.array(p,float) for p in pts]; P=[];N=[]
        for k,p in enumerate(pts):
            d=pts[min(k+1,len(pts)-1)]-pts[max(k-1,0)]; d/=np.linalg.norm(d)+1e-9; x=np.cross(d,[0,1,0] if abs(d[1])<.9 else [1,0,0]); x/=np.linalg.norm(x); y=np.cross(d,x)
            for i in range(n+1): a=2*math.pi*i/n; v=x*math.cos(a)+y*math.sin(a); P.append(p+v*r);N.append(v)
        q=lambda k,i:k*(n+1)+i; T=[x for k in range(len(pts)-1) for i in range(n) for x in((q(k,i),q(k+1,i),q(k+1,i+1)),(q(k,i),q(k+1,i+1),q(k,i+1)))]; s.tri(mat,P,T,col,None,al,N)
    # ---- arcs. forme d'une baie : u0,u1, naissance ys, flèche f (arc surbaissé ou plein cintre)
    @staticmethod
    def arc(u0,u1,ys,f,n=12):
        w=(u1-u0)/2; c=(u0+u1)/2; R=(w*w+f*f)/(2*f); t0=math.asin(min(1,w/R)) if f<=w else math.pi-math.asin(w/R); return [(c+R*math.sin(t),ys+f-R+R*math.cos(t)) for t in np.linspace(-t0,t0,n+1)]
    def paroi(s,mat,u0,u1,h0,h1,baies,d,col,ep=.3,colr=None,matr=None):
        """mur plein dans le plan d, percé de baies (b0,b1,bas,naissance,fleche) ; ep : profondeur du tableau vers l'arrière"""
        u=u0; baies=sorted(baies); colr=colr or col; matr=matr or mat
        for b0,b1,bas,ys,f in baies:
            if b0-u>.005: s.quad(mat,(u,h0,d),(b0-u,0,0),(0,h1-h0,0),col)
            if bas-h0>.005: s.quad(mat,(b0,h0,d),(b1-b0,0,0),(0,bas-h0,0),col); s.quad(matr,(b0,bas,d),(b1-b0,0,0),(0,0,-ep),colr)
            A=s.arc(b0,b1,ys,f) if f>.01 else [(b0,ys),(b1,ys)]
            for (x0,y0),(x1,y1) in zip(A,A[1:]):
                s.tri(mat,[(x0,y0,d),(x1,y1,d),(x1,h1,d),(x0,h1,d)],[(0,1,2),(0,2,3)],col); s.tri(matr,[(x0,y0,d-ep),(x1,y1,d-ep),(x1,y1,d),(x0,y0,d)],[(0,1,2),(0,2,3)],colr)
            s.quad(matr,(b0,bas,d),(0,0,-ep),(0,ys-bas,0),colr); s.quad(matr,(b1,bas,d-ep),(0,0,ep),(0,ys-bas,0),colr); u=b1
        if u1-u>.005: s.quad(mat,(u,h0,d),(u1-u,0,0),(0,h1-h0,0),col)
    def fond(s,mat,b,d,col,uv=None,al=255,n=12):
        """remplit une baie (b0,b1,bas,naissance,fleche) ; uv : rectangle d'image couvrant toute la baie"""
        b0,b1,bas,ys,f=b; A=s.arc(b0,b1,ys,f,n) if f>.01 else [(b0,ys),(b1,ys)]; top=ys+f; P=[];T=[]
        for (x0,y0),(x1,y1) in zip(A,A[1:]):
            m=4
            for k in range(m): i=len(P); P+=[(x0,bas+(y0-bas)*k/m,d),(x1,bas+(y1-bas)*k/m,d),(x1,bas+(y1-bas)*(k+1)/m,d),(x0,bas+(y0-bas)*(k+1)/m,d)]; T+=[(i,i+1,i+2),(i,i+2,i+3)]
        P=np.array(P); w=None if uv is None else np.c_[uv[0]+(uv[2]-uv[0])*(P[:,0]-b0)/(b1-b0),uv[1]+(uv[3]-uv[1])*(P[:,1]-bas)/(top-bas)]; s.tri(mat,P,T,col,w,al)
    def archivolte(s,mat,b,d,larg,sail,col,jamb=False,n=12):
        b0,b1,bas,ys,f=b; A=s.arc(b0,b1,ys,f,n) if f>.01 else [(b0,ys),(b1,ys)]; c=(b0+b1)/2; w=(b1-b0)/2
        B=s.arc(b0-larg,b1+larg,ys,f+larg,n) if f>.01 else [(b0-larg,ys+larg),(b1+larg,ys+larg)]
        if jamb: A=[(b0,bas)]+A+[(b1,bas)]; B=[(b0-larg,bas)]+B+[(b1+larg,bas)]
        for i in range(len(A)-1):
            a0,a1,c0,c1=A[i],A[i+1],B[i],B[i+1]; e=d+sail
            s.tri(mat,[(*a0,e),(*a1,e),(*c1,e),(*c0,e)],[(0,1,2),(0,2,3)],col); s.tri(mat,[(*c0,e),(*c1,e),(*c1,d),(*c0,d)],[(0,1,2),(0,2,3)],col); s.tri(mat,[(*a0,d),(*a1,d),(*a1,e),(*a0,e)],[(0,1,2),(0,2,3)],col)
    def croisee(s,b,d,col,nx=4,ny=5,mat='bois',l=.035,imposte=None):
        """petits-bois d'une fenêtre dans une baie"""
        b0,b1,bas,ys,f=b; A=np.array(s.arc(b0,b1,ys,f,24)) if f>.01 else np.array([(b0,ys),(b1,ys)]); haut=lambda u: float(np.interp(u,A[:,0],A[:,1]))
        for i in range(nx+1): u=b0+(b1-b0)*i/nx; e=l*(1.6 if i in(0,nx,nx//2) else .8)/2; u=min(max(u,b0+e),b1-e); s.boite(mat,u-e,u+e,bas,haut(u),d,d+l,col,'uUD',sub=9)
        for j in range(ny+1):
            h=bas+(ys+f-bas)*j/ny; e=l*(1.6 if j==0 else .8)/2
            if h>ys+f*.96: continue
            k=A[A[:,1]>=h-1e-6] if h>ys else A; x0,x1=k[:,0].min(),k[:,0].max(); s.boite(mat,x0,x1,max(bas,h-e),h+e,d,d+l,col,'hHD',sub=9)
        if imposte: s.boite(mat,b0,b1,imposte-.07,imposte+.07,d-.02,d+.09,col,'hHD',sub=9)
    def sortie(s):
        o=[]
        for mat,L in s.L.items():
            n=0;P=[];N=[];T=[];C=[];V=[]
            for p,nn,t,c,uv in L: P.append(p);N.append(nn);T.append(t+n);C.append(c);V.append(uv);n+=len(p)
            d=dict(p=np.vstack(P),nr=np.vstack(N),i=np.vstack(T),c=np.vstack(C),l=np.zeros((n,4)),mat=mat,zone=s.z,nom=s.nom+'_'+mat)
            if mat in('taille','platre','bois','pierre','beton','vitre','enseigne','livre','toit','zinc','tableau','planche','vitrail','ecorce'): d['uv']=np.vstack(V)
            o.append(d)
        return o
