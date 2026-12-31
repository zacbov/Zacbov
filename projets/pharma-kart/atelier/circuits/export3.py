# Range la faculté cuite dans des fichiers compacts lus par le jeu
import sys,os; sys.path.insert(0,'../fac'); PACK=os.environ['PACK']; import plan_fac as PF, circuits as CI, dalles as DA
from export import *; import cv2
D=pickle.load(open(PACK+'_decor.pkl','rb')); O='../fac/nuit/'; cles=sorted(D['m']); b=Bin(); o=0; import lisser; U=PF.U
if len(sys.argv)>1 and sys.argv[1]=='essai': L=np.full((sum(len(D['m'][k]['P']) for k in cles),3),.25,np.float32)      # essais du moteur avant la fin de la cuisson
else: L=np.load(PACK+'_som.npy')
assert sum(len(D['m'][k]['P']) for k in cles)==len(L),'cuisson à refaire'
SANS_UV={'neon','metal','terre','marbre','dore','plast','tissu','feuille','verre','verriere','pierre2'}
for k in cles:
    g=D['m'][k]; n=len(g['P']); l=L[o:o+n]; o+=n; mt,c=k
    if mt!='neon': l=lisser.lisse(g['P'],g['N']/(np.linalg.norm(g['N'],axis=1,keepdims=True)+1e-9),g['F'],np.minimum(l,LMAX),{'platre':2,'pierre':2,'taille':2,'beton':2,'feuille':0,'planche':2}.get(mt,4))
    P,N,F,(T,C,l)=sommets_utiles(g['P'],g['N'],g['F'],g['T'],g['C'],l); b.maille(f'{mt}{c}','marbre' if mt=='pierre2' else mt,P,N,F,None if mt in SANS_UV else T,C,None if mt=='neon' else l,zone=c)
# ---- les circuits : nappes (champ de distance, altitudes) et trajectoire
import fiches; FICHE=[f for f in fiches.FICHES if f[0]==PACK]
RC=pickle.load(open('../fac/circ_DEF.pkl','rb')); circ=[]; m2=lambda x: round(float(x),3)
for i,(c,nom,desc,coul,larg) in enumerate(FICHE):
    r=RC[c]; NP=[]; P_,q_=r['P'],r['q']; n=len(P_)
    for j,N in enumerate(r['NP']):
        d=N['D']; h,w=(d.shape[0]//2)*2,(d.shape[1]//2)*2; d=d[:h,:w].reshape(h//2,2,w//2,2).mean((1,3)); ox,oy=N['o']; im=np.ones((h,w),np.uint8); a=np.round((P_-[ox,oy])*8).astype(np.int32)
        for k in range(n):
            if q_[k]==j or q_[(k+1)%n]==j: cv2.line(im,tuple(int(v) for v in a[k]),tuple(int(v) for v in a[(k+1)%n]),0,1,8,3)
        t=(cv2.distanceTransform(im,cv2.DIST_L2,5)*U)[1::2,1::2] if (im==0).any() else np.full(d.shape,9.); C_=np.stack([np.clip(np.round((d+1.5)*40),0,255),np.clip(np.round(t*80),0,255)],-1).astype(np.uint8)
        NP.append(dict(o=[ox,oy],w=w//2,h=h//2,p=b.put(C_),H=[[*[m2(v) for v in s[:6]],s[6]] for s in N['H']],d=m2(N['d'])))
    circ.append(dict(id=c,nom=nom,desc=desc,color=coul,larg=larg,nappes=NP,long=m2(r['L']),piste=[[m2(PF.mx(x)),m2(PF.mz(y)),m2(z),int(j)] for (x,y),z,j in zip(P_,r['h'],q_)])); print(c,'nappes',len(NP),'textes',sum(v['w']*v['h']*2 for v in NP)//1000,'ko')
# ---- touffes d'herbe au bord des tracés (jamais sur la piste, quel que soit le circuit)
if PACK=='D':
    N=RC['D']['NP'][0]; rg=np.random.default_rng(8); X=np.r_[rg.uniform(1905,3340,230000),rg.uniform(1300,2500,60000)]; Yv=np.r_[rg.uniform(590,935,230000),rg.uniform(1100,1720,60000)]; d=CI.ev(N,'D',np.stack([X,Yv],1)); hors=(X<N['o'][0]+2)|(Yv<N['o'][1]+2)|(X>N['o'][0]+N['D'].shape[1]-2)|(Yv>N['o'][1]+N['D'].shape[0]-2); d=np.where(hors,-9,d); hh=CI.haut(N,X,Yv)
    ter=(Yv<918)&(X>1905)&~((X>3212)&(Yv>722)&(Yv<816))&~((X>3252)&(Yv>893))&~((X<2046)&(Yv>880))&~((X>2400)&(X<2480)&(Yv>880)); se=(X>1295)&(X<1942)&(Yv>1125)&(Yv<1538); jar=(X<2550)&(Yv>1100)&~((X>2030)&(X<2382)&(Yv>1246)&(Yv<1376))&~se&~((X>2095)&(Yv>1520)&(Yv<1620))&~((X>1962)&(X<2046)&(Yv<1250))&~((X>2400)&(X<2480)&(Yv<1280))&~((X>2415)&(Yv>1410)&(Yv<1730))
    k=(ter|jar)&(d<-.10)&(rg.random(len(d))<np.exp((d+.1)*.42)); X,Yv,hh,ter=X[k],Yv[k],hh[k],ter[k]; ch=np.where(ter,((X-1905)/180).astype(int),20+((X-1300)/200).astype(int)); q=np.argsort(ch,kind='stable'); X,Yv,hh,ch=X[q],Yv[q],hh[q],ch[q]; T=np.stack([PF.mx(X),hh,PF.mz(Yv),rg.random(len(X))],1).astype(np.float32); u,st=np.unique(ch,return_index=True); lots=[[int(a),int(b_-a)] for a,b_ in zip(st,list(st[1:])+[len(X)])]; print('touffes',len(T),'lots',len(lots))
else: T=np.zeros((1,4),np.float32); lots=[]
lum=[dict(t=l['t'],p=[round(x,2) for x in l['p']],c=[round(x,3) for x in l['c']],w=round(l['w'],1),r=l.get('r',0),s=1 if 'sx' in l else 0) for l in D['lum']]; amp=np.array([[*p,i] for p,c,i in D['amp']] or [[0,-99,0,0]],np.float32)
DL=DA.dalles(D['sols']); sols=[[d['t'],*[m2(v) for v in d['r']],m2(d['h'][0]),m2(d['h'][1]),d['axe'],*[round(float(v),2) for v in d['uv']]] for d in DL]
info=dict(U=U,OX=PF.OX,OZ=PF.OZ,H1=PF.H1,F=[DA.FX0,DA.FY0,DA.FX1,DA.FY1],LM=[DA.LW,DA.LH,DA.LP],lmax=LMAX,zones=D['zones'],sols=sols,circuits=circ,tableaux=D['TB'],lum=lum,col=PF.COL)
b.ecrire(O+f'pack_{PACK}.bin',info=info,amp=dict(o=b.put(amp),n=len(amp)),herbe=dict(o=b.put(T),n=len(T),lots=lots))
if len(sys.argv)<2:
    a=np.load(PACK+'_sol.npy'); a=np.clip(a,0,LMAX); f=np.sqrt(a).astype(np.float32); trou=(a.max(-1)<=0).astype(np.uint8); R_=a.copy()
    # débruitage région par région : la projection d'ensemble, puis chaque dalle superposée (l'image de Blender est rangée de bas en haut)
    regs=[(0,0,DA.LW,DA.LP)]+[tuple(int(round(v)) for v in(d['uv'][0]-2,d['uv'][1]-2,d['uv'][2]+2,d['uv'][3]+2)) for d in DL if d['p']]
    for x0,y0,x1,y1 in regs:
        x0,y0=max(0,x0),max(0,y0); y0_,y1_=DA.LH-y1,DA.LH-y0; z=np.ascontiguousarray(a[y0_:y1_,x0:x1])
        if min(z.shape[:2])<16: continue
        R_[y0_:y1_,x0:x1]=lisser.debruite(z)
    r_=np.sqrt(np.clip(R_,0,LMAX)); f=np.where(trou[...,None]>0,f,r_); g=f.copy(); W=1-trou.astype(np.float32)
    for r in(3,7,15,31,61): bl=cv2.blur(g*W[...,None],(r,r)); bw=cv2.blur(W,(r,r)); n_=np.where((W<=0)&(bw>0)); g[n_]=(bl/np.maximum(bw,1e-6)[...,None])[n_]; W[n_]=1      # déborde sous les murs pour éviter les liserés
    im=(np.clip(g/math.sqrt(LMAX),0,1)*255+np.random.default_rng(0).random(g.shape)-.5).round().clip(0,255).astype('uint8'); Image.fromarray(im[::-1]).save(O+f'sol_{PACK}.webp',quality=92,method=6); print('sol',im.shape,im.mean())

if len(sys.argv)>1: Image.fromarray(np.full((64,64,3),90,'uint8')).save(O+f'sol_{PACK}.webp')
