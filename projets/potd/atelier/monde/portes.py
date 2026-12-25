# place chaque porte du plan exactement dans l'ouverture du mur qu'elle ferme
import pickle,math,sys,numpy as np
from lieux import *
from shapely import contains_xy,prepare
from shapely.strtree import STRtree
from shapely.geometry.polygon import orient
def prepare_libre(P):
    LIB={}
    for l in NIV:
        g=[p['g'].buffer(.7,join_style=2) for p in P if p['l']==l]
        LIB[l]=unary_union(g)
    return LIB
class Solveur:
    def __init__(s,P,W):
        s.P=P; s.W=W; s.L=prepare_libre(P)
        for l in NIV: s.L[l]=s.L[l].difference(W[l].buffer(-.05)); prepare(s.L[l]); prepare(W[l])
        s.T={l:([p for p in P if p['l']==l]) for l in NIV}; s.S={l:STRtree([p['g'] for p in s.T[l]]) for l in NIV}
    def piece(s,l,x,y,r=1.6):
        q=Point(x,y); b=[s.T[l][k] for k in s.S[l].query(q.buffer(r))]; b=[p for p in b if p['g'].distance(q)<r]
        return min(b,key=lambda p:p['g'].distance(q))['i'] if b else -1
    def ligne(s,l,x,y,ux,uy,seeds,M,R_):
        us=np.arange(-M,M+.1,.5); X=x+ux*us; Y=y+uy*us; ok=contains_xy(s.L[l],X,Y); m=(X>R_[0]-.1)&(X<R_[2]+.1)&(Y>R_[1]-.1)&(Y<R_[3]+.1)&~ok; ok[m]=~contains_xy(s.W[l],X[m],Y[m]); best=None
        for u in seeds:
            k=int(round((u+M)*2))
            if not ok[k]: continue
            a=k
            while a>0 and ok[a-1]: a-=1
            b=k
            while b<len(us)-1 and ok[b+1]: b+=1
            g=(us[a]-.25,us[b]+.25)
            if best is None or g[1]-g[0]<best[1]-best[0]: best=g
        return best
    def cherche(s,l,d):
        cx,cy=d['x']+d['w']/2,d['y']+d['h']/2; sp=d.get('span'); Lp=max(12,math.hypot(*sp)) if sp else max(d['w'],d['h']); C=[]
        dirs=[(1.,0.),(0.,1.)]
        if d.get('obl'): o=d['obl']; dirs=[(o['dx'],o['dy'])]; cx,cy=o['hx']+o['dx']*o['L']/2,o['hy']+o['dy']*o['L']/2; Lp=o['L']
        for ux,uy in dirs:
            nx,ny=-uy,ux; hn=(d['h'] if abs(ux)>.5 else d['w'])/2 if not d.get('obl') else 8; hu=(d['w'] if abs(ux)>.5 else d['h'])/2 if not d.get('obl') else o['L']/2
            os_=np.arange(-hn-8,hn+8.1,.5); g=[s.ligne(l,cx+nx*o_,cy+ny*o_,ux,uy,(0,-hu*.5,hu*.5,-hu+3,hu-3),max(48,round(hu)+20),(d['x'],d['y'],d['x']+d['w'],d['y']+d['h'])) for o_ in os_]; i=0
            while i<len(os_):
                if g[i] is None or not 9.5<=g[i][1]-g[i][0]<=max(66,2*hu+10) : i+=1; continue
                j=i; a,b=g[i]
                while j+1<len(os_) and g[j+1] is not None and abs(g[j+1][0]-g[i][0])<1.6 and abs(g[j+1][1]-g[i][1])<1.6: j+=1; a=max(a,g[j][0]); b=min(b,g[j][1])
                t0,t1=os_[i]-.25,os_[j]+.25; w=b-a; ep=t1-t0
                if w>=9.5 and ep>=2:
                    m=(a+b)/2; px_,py_=cx+ux*m,cy+uy*m; c=[]
                    for sg,t in((1,t1),(-1,t0)):
                        r=-1
                        for e in(1.5,3,5,8,11): 
                            r=s.piece(l,px_+nx*(t+sg*e),py_+ny*(t+sg*e))
                            if r>=0: break
                        c.append(r)
                    def large(k): return k<0 or k>=len(os_) or g[k] is None or g[k][1]-g[k][0]>w+4
                    ouv=(0 if i==0 or not large(i-1) or g[i-1] is None else 1)+(0 if j+1>=len(os_) or not large(j+1) or g[j+1] is None else 1)
                    co=abs(w-Lp)*.35+max(0,ep-7)*.5+(6 if ep<3.5 else 0)+math.hypot(m,(t0+t1)/2)*.45+(2-ouv)*4+14*sum(q<0 for q in c)
                    if sp and not d.get('obl') and max(map(abs,sp))>8 and (abs(sp[0])>=abs(sp[1]))!=(abs(ux)>.5): co+=7
                    C.append((co,px_+nx*(t0+t1)/2,py_+ny*(t0+t1)/2,ux,uy,w,ep,c))
                i=j+1
        return min(C,key=lambda q:q[0]) if C else None
if __name__=='__main__':
    P,PORTES,A,W=pickle.load(open('reseau.pkl','rb')); S_=Solveur(P,W); O=pickle.load(open('ouvert.pkl','rb')); n=0; mauv=[]; res={}
    from collections import Counter
    ct=Counter()
    for d in PORTES:
        r=S_.cherche(d['l'],d['d']); 
        if r is None: ct['rien']+=1; mauv.append((d['l'],d['n'],'RIEN',d['d']['x'],d['d']['y'],[P[c]['n'][:20] if c>=0 else None for c in d['c']],any(c in O for c in d['c']))); continue
        co,x,y,ux,uy,w,ep,c=r; res[(d['l'],d['n'])]=r; ct['ok' if min(c)>=0 else 'un côté']+=1
        if co>12: mauv.append((d['l'],d['n'],round(co,1),round(x),round(y),(ux,uy),round(w),round(ep),[P[q]['n'][:20] if q>=0 else None for q in c],any(q in O for q in c)))
        if set(c)!=set(d['c']): ct['pièces différentes']+=1
        if abs(ux*d['ax'][2]+uy*d['ax'][3])<.5: ct['orientation différente']+=1
    print(ct); print(len(mauv),'dont côté ouvert',sum(m[-1] for m in mauv)); [print(m) for m in mauv if m[-1]]
    pickle.dump(res,open('portes.pkl','wb'))
