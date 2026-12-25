# Prépare le décor du jeu : retire ce qui ne servait qu'aux courses (cordons, vibreurs, barrières), garde tout le reste tel quel
from lib import *
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
b,h,o=lire(S+'res/faculte.bin'); I=h['info']; U,OX,OZ=I['U'],I['OX'],I['OZ']
out=bytearray(); M=[]
def pose(x):
    x=np.ascontiguousarray(x)
    while len(out)%4: out.append(0)
    p=len(out); out.extend(x.tobytes()); return p
A=lambda T,off,n: np.frombuffer(b,T,n,o+off)
ZB=['hall','gromaire','perron','jardin','terrO','terrE','hallN','galerie','entree','arcN','arcS','cour','loin','bussy','resto','esc','escH','biblio']
nt=0
for m in h['m']:
    z=I['zones'][m['zone']]; zb=z.split('@')[0]
    if '@' in z and m['nom'] not in('toit34','zinc34','plast34'): continue
    p,i=maille(b,h,o,m); garde=np.ones(len(i),bool)
    if m['nom']=='plast34':                               # de cette pièce on ne garde que les matelas sous la fenêtre de la bibliothèque
        c=p[i].mean(1); X=c[:,0]/U+OX; Y=c[:,2]/U+OZ; garde=(X>4555)&(X<4669)&(Y>1180)&(Y<1486)
    if m['mat'] in('dore','tissu') and zb in('hall','hallN','galerie'):
        q=np.round(p*500).astype(int); _,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.ravel(); t=inv[i]; n=inv.max()+1
        g=coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(n,n)); k,lab=connected_components(g,False); lp=lab[inv]; retire=np.zeros(k,bool)
        for c in range(k):
            s=p[lp==c]; d=s.max(0)-s.min(0); hi=s[:,1].max(); lo=s[:,1].min()
            if m['mat']=='dore' and abs(lo)<.02 and .9<hi<1.02 and max(d[0],d[2])<.45: retire[c]=1
            if m['mat']=='tissu' and .60<lo<.64 and .82<hi<.86 and min(d[0],d[2])<.09: retire[c]=1
        garde=~retire[lp[i[:,0]]]; print(z,m['nom'],'retiré',(~garde).sum(),'triangles')
    if not garde.any(): continue
    i=i[garde]; us,inv=np.unique(i,return_inverse=True); inv=inv.reshape(i.shape); n=m['n']; k=len(us)
    e=dict(nom=m['nom'],mat=m['mat'],o=m['o'],s=m['s'],n=k,t=len(i),zone=ZB.index(zb))
    e['p']=pose(A(np.uint16,m['p'],n*4).reshape(-1,4)[us])
    if m.get('n16'): e['n16']=1
    e['nr']=pose(A(np.int16 if m.get('n16') else np.int8,m['nr'],n*4).reshape(-1,4)[us])
    if 'uv' in m: e['uv']=pose(A(np.uint16,m['uv'],n*2).reshape(-1,2)[us]); e['uvs']=m['uvs']; e['uvo']=m['uvo']
    for c in('c','l','e'):
        if c in m: e[c]=pose(A(np.uint8,m[c],n*4).reshape(-1,4)[us])
    e['iw']=16 if k<65536 else 32; e['i']=pose(inv.astype(np.uint16 if k<65536 else np.uint32)); M.append(e); nt+=len(i)
H=dict(m=M,info={k:v for k,v in I.items() if k not in('zones','circuits')}); H['info']['zones']=ZB
a=h['amp']; H['amp']=dict(n=a['n'],o=pose(A(np.float32,a['o'],a['n']*4)))
a=h['herbe']; print({k:(v if not isinstance(v,list) else len(v)) for k,v in a.items()}); H['herbe']=dict(n=a['n'],lots=a['lots'],o=pose(A(np.float32,a['o'],a['n']*4)))
# allées du jardin : réunion des tracés A et B, une case tous les 4 px
x0,y0,x1,y1=1250,550,3400,2300; w,hh=(x1-x0)//4,(y1-y0)//4; al=np.zeros((hh,w),np.uint8)
for c in I['circuits'][:2]:
    for n in c['nappes']:
        f=A(np.uint8,n['p'],n['w']*n['h']*2).reshape(n['h'],n['w'],2)[:,:,0]; f=f[:f.shape[0]//2*2,:f.shape[1]//2*2]; f=f.reshape(f.shape[0]//2,2,-1,2).max((1,3))
        i0,j0=(n['o'][0]-x0)//4,(n['o'][1]-y0)//4
        a0,b0=max(0,-j0),max(0,-i0); f=f[a0:,b0:]; i0,j0=max(0,i0),max(0,j0); f=f[:hh-j0,:w-i0]; al[j0:j0+f.shape[0],i0:i0+f.shape[1]]=np.maximum(al[j0:j0+f.shape[0],i0:i0+f.shape[1]],f)
H['allees']=dict(o=[x0,y0],w=w,h=hh,p=pose(al))
json.dump(H,open(S+'H.json','w')); open(S+'corps.bin','wb').write(out); print(len(M),'maillages',nt,'triangles',len(out)/1e6,'Mo')
