import numpy as np
def rot(ax,a):
    c,s=np.cos(a),np.sin(a);z=np.zeros_like(a);o=np.ones_like(a)
    m={'X':[[o,z,z],[z,c,-s],[z,s,c]],'Y':[[c,z,s],[z,o,z],[-s,z,c]],'Z':[[c,-s,z],[s,c,z],[z,z,o]]}[ax]
    return np.moveaxis(np.array(m),(0,1),(-2,-1))
class BVH:
    def __init__(s,path,step=4):
        s.names=[];s.par=[];s.off=[];s.ch=[];st=[];end=False
        L=open(path).read().split('\n');i=0
        while not L[i].startswith('MOTION'):
            t=L[i].split();i+=1
            if not t: continue
            if t[0] in('ROOT','JOINT'): s.names.append(t[1]);s.par.append(st[-1] if st else -1);s.ch.append([]);s.off.append([0,0,0]);pend=len(s.names)-1
            elif t[0]=='End': pend=-2
            elif t[0]=='{': st.append(pend)
            elif t[0]=='}': st.pop()
            elif t[0]=='OFFSET' and st[-1]>=0: s.off[st[-1]]=[float(x) for x in t[1:4]]
            elif t[0]=='OFFSET': s.off_end=getattr(s,'off_end',{});s.off_end[st[-2]]=[float(x) for x in t[1:4]]
            elif t[0]=='CHANNELS': s.ch[st[-1]]=t[2:]
        n=int(L[i+1].split()[1]);s.dt=float(L[i+2].split()[-1])*step
        D=np.array([l.split() for l in L[i+3:i+3+n] if l.strip()],float)
        s.T=D[:1];D=D[1:][::step];s.D=D;s.off=np.array(s.off);s.fk()
        s.scale=1/ (0.45*39.37)  # pouces/0.45 -> m (approx)
    def fk(s):
        for key,D in(('t',s.T),('',s.D)):
            F=len(D);J=len(s.names);R=np.zeros((F,J,3,3));P=np.zeros((F,J,3));c=0
            for j in range(J):
                l=np.tile(np.eye(3),(F,1,1));p=np.tile(s.off[j],(F,1))
                for ch in s.ch[j]:
                    v=D[:,c];c+=1
                    if 'pos' in ch: p[:,'XYZ'.index(ch[0])]=v
                    else: l=l@rot(ch[0],np.radians(v))
                q=s.par[j]
                if q<0: R[:,j]=l;P[:,j]=p
                else: R[:,j]=R[:,q]@l;P[:,j]=P[:,q]+np.einsum('fij,fj->fi',R[:,q],p)
            setattr(s,'R'+key,R);setattr(s,'P'+key,P)
    def ix(s,n): return s.names.index(n)
