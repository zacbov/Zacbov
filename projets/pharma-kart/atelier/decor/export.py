# Range la géométrie cuite dans deux fichiers compacts lus directement par le jeu
import numpy as np, pickle, json, struct, gzip, math, sys
from geo import *
from PIL import Image
LMAX=4.0
class Bin:
    def __init__(s): s.h=[]; s.d=bytearray()
    def put(s,a):
        while len(s.d)%4: s.d.append(0)
        o=len(s.d); s.d+=a.tobytes(); return o
    def maille(s,nom,mat,P,N,F,T=None,C=None,L=None,E=None,**k):
        lo=P.min(0); sc=float(max(1e-6,(P.max(0)-lo).max())); q=np.round((P-lo)/sc*65535).astype(np.uint16); q=np.hstack([q,np.zeros((len(q),1),np.uint16)])
        N=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9); fin=k.pop('fin',0); n=np.hstack([np.round(N*32767).astype(np.int16),np.zeros((len(N),1),np.int16)]) if fin else np.hstack([np.round(N*127).astype(np.int8),np.zeros((len(N),1),np.int8)]); k.update(n16=1) if fin else 0; u8=lambda a: np.round(np.clip(a,0,1)*255).astype(np.uint8)
        m=dict(nom=nom,mat=mat,o=[float(x) for x in lo],s=sc,n=len(P),t=len(F),p=s.put(q),nr=s.put(n),**k)
        if T is not None: tl=T.min(0); ts=float(max(1e-6,(T-tl).max())); m['uvo']=[float(x) for x in tl]; m['uvs']=ts; m['uv']=s.put(np.round((T-tl)/ts*65535).astype(np.uint16))
        if C is not None: c=C.copy(); c[:,:3]=np.sqrt(np.clip(c[:,:3],0,1)); m['c']=s.put(u8(c))
        if L is not None: m['l']=s.put(u8(np.hstack([np.sqrt(np.clip(L/LMAX,0,1)),np.ones((len(L),1))])))
        if E is not None: e=E.copy(); e[:,:3]=np.sqrt(np.clip(e[:,:3],0,1)); m['e']=s.put(u8(e))
        w=16 if len(P)<65536 else 32; m['iw']=w; m['i']=s.put(F.astype(np.uint16 if w==16 else np.uint32)); s.h.append(m)
    def ecrire(s,f,**k):
        j=json.dumps(dict(m=s.h,**k),separators=(',',':')).encode(); j+=b' '*((4-len(j)%4)%4); b=struct.pack('<I',len(j))+j+bytes(s.d); open(f,'wb').write(gzip.compress(b,9)); print(f,round(len(b)/1e6,1),'Mo brut',round(len(gzip.compress(b,9))/1e6,2),'Mo')
def sommets_utiles(P,N,F,*A_):
    u,i=np.unique(F.ravel(),return_inverse=True); return P[u],N[u],i.reshape(F.shape),[a[u] for a in A_]
if __name__=='__main__':
    D=pickle.load(open('decor.pkl','rb')); L=np.load('cuit_som.npy'); cles=sorted(D['m']); b=Bin(); o=0
    for k in cles:
        g=D['m'][k]; n=len(g['P']); l=L[o:o+n]; o+=n; mt,c=k; un=mt=='neon'; tx=mt not in('neon','foule','metal','terre'); P,N,F,(T,C,l)=sommets_utiles(g['P'],g['N'],g['F'],g['T'],g['C'],l); b.maille(f'{mt}{c}',mt,P,N,F,T if tx else None,C,None if un else l)
    # bande du sol
    a=np.load('cuit_sol.npy'); import cv2
    a=np.clip(a,0,LMAX); f=cv2.bilateralFilter(np.sqrt(a).astype(np.float32),5,.12,1.6); 
    noir=(a.max(-1)<=0); f[noir]=0; im=(np.clip(f/math.sqrt(LMAX),0,1)*255+np.random.default_rng(0).random(f.shape)-.5).round().clip(0,255).astype('uint8'); Image.fromarray(im[::-1]).save('nuit/sol_lum.webp',quality=92,method=6)
    amp=np.array([[*p,i] for p,c,i in D['amp']],np.float32); lum=[dict(t=l['t'],p=[round(x,2) for x in l['p']],c=[round(x,3) for x in l['c']],w=l['w'],**({'n':[round(x,3) for x in l['n']]} if 'n' in l else {})) for l in D['lum']]
    q=b.put(amp); b.ecrire('nuit/secteur.bin',S0=D['S0'],S1=D['S1'],lmax=LMAX,amp=dict(o=q,n=len(amp)),lum=lum)
    # ---- objets mobiles
    V=pickle.load(open('voiture.pkl','rb')); b=Bin(); P,N,T,F=V['coque']; b.maille('amb_coque','amb',P,N,F,T,fin=1)
    def dyn(nom,g,em=None):
        for (mt,_),m in g.items():
            C=m['C']; me=((C[:,3]<.25)&(C[:,:3].mean(1)>.25)).astype(float)[:,None]; E=np.hstack([np.zeros((len(C),3)),me]); 
            if mt=='neon': i=(C[:,3:4]*12)**2; E=np.hstack([C[:,:3]*np.clip(i/40,0,1),np.zeros((len(C),1))]); C=np.hstack([C[:,:3]*.2,np.full((len(C),1),.4)])
            b.maille(nom+('_'+mt if mt=='bleu' else '_neon' if mt=='neon' and nom=='lampe' else ''),'uni',m['P'],m['N'],m['F'],None,C,None,E,fin=1)
    dyn('amb_det',V['details']); dyn('roue',V['roue'])
    import decor as X
    class Droit: L=1e9; f=lambda s,m:(A([0.,m]),A([0.,1.])); at=lambda s,m,l,y=0.:A([-l,y,m]); axes=lambda s,m:(A([0,0,1.]),A([-1.,0,0]))
    X.PI=Droit(); X.G=g=Geo(); X.lampadaire(0,0.); g.fin(); dyn('lampe',{('d',0):g.m[('metal',0)] if ('metal',0) in g.m else [v for (m,_),v in g.m.items() if m=='metal'][0]}|{('neon',0):[v for (m,_),v in g.m.items() if m=='neon'][0]})
    U,Z=A([1.,0,0]),A([0,0,1.])
    g=Geo(); AC=(.62,.64,.66,.2); BL=(.75,.77,.78,.35); VT=(.05,.42,.28,.4); RG=(.6,.05,.05,.4)      # chariot de soins
    for x in(-1.4,1.4):
        for z in(-.9,.9): g.tube('d',[A([x,.32,z]),A([x,1.85,z])],.045,8,AC); g.lathe('d',(x,.0,z),[(0,.0),(.12,.05),(.17,.17),(.12,.29),(0,.34)],10,(.03,.03,.03,.8))
    for y in(.42,1.05,1.70): g.box('d',(0,y,0),U,Y,Z,2.9,.07,1.9,BL,seg=9)
    g.tube('d',[A([1.4,1.8,-.9]),A([1.75,2.1,-.8]),A([1.75,2.1,.8]),A([1.4,1.8,.9])],.045,8,AC)
    for i in range(5): g.box('d',(-1.08+i*.54,1.27,.1),U,Y,Z,.46,.36,1.3,[VT,BL,RG,BL,VT][i],seg=9)
    for i in range(3): g.box('d',(-.9+i*.9,.70,0),U,Y,Z,.8,.48,1.5,[BL,VT,BL][i],seg=9)
    r=np.random.default_rng(3)
    for i in range(12): x,z=-1.2+(i%6)*.48,(-.45 if i<6 else .45); h=r.uniform(.22,.5); g.lathe('d',(x,1.74,z),[(0,0),(.12,0),(.13,.02),(.13,h*.7),(.06,h*.85),(.07,h),(0,h)],10,[(.55,.22,.04,.1),(.05,.35,.2,.1),(.75,.75,.72,.2),(.06,.12,.45,.1)][i%4])
    for s in(-1,1): g.box('neon',(0,.33,s*.93),U,Y,Z,2.6,.05,.03,(1,.55,.1,.36),seg=9)
    dyn('chariot',g.fin().m)
    g=Geo(); g.lathe('d',(0,.08,0),[(1.45,0),(1.6,.10),(1.62,.30),(1.5,.46),(1.1,.58),(.5,.62),(0,.62)],36,(.70,.72,.73,.22)); g.lathe('d',(0,.06,0),[(1.3,0),(1.5,.04)],36,(.02,.02,.02,.8)); g.lathe('neon',(0,.33,0),[(1.625,0),(1.635,.03),(1.625,.06)],36,(.1,.85,1.,.40)); g.lathe('d',(0,.68,0),[(.42,0),(.42,.16),(.34,.24),(0,.26)],20,(.03,.03,.035,.1)); g.lathe('neon',(0,.90,0),[(.14,0),(.12,.05),(0,.07)],12,(1.,.08,.05,.42)); dyn('robot',g.fin().m)
    X.G=g=Geo(); X.PI=Droit(); X.arbre(0,0.,3); g.fin(); m=[v for (q,_),v in g.m.items() if q=='ecorce'][0]; b.maille('arbre','uni',m['P']-A([0,.16,0]),m['N'],m['F'])
    b.ecrire('nuit/objets.bin',RZ=V['RZ'],voie=V['voie'],ry=V['ry'])
