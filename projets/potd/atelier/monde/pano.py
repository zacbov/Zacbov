# panoramas de contrôle : rose = envers d'une face, cyan = vide ; usage pano.py fichier niveau:x:y ...
import sys; ARG=sys.argv[:]; sys.argv=[sys.argv[0],'10','10']
from audit import *
from PIL import Image,ImageDraw
nA=nQ+len(K['FENP']); Vv=[];Tv=[];n0=len(V)
MATF=np.array([D.F[k][3] for k in range(nF)]); COUL={}
rgm=np.random.default_rng(5); PAL=rgm.uniform(.45,1,(60,3))
def pano(l,x,y,w=900,h=260,haut=1.62):
    X,Z=mx(x),mz(y); vv=(RN['ci'] if 0 else None); yy=NV[l]
    c=np.nonzero((np.abs((CI[CN]+.5)*2-x)<4)&(np.abs((CJ[CN]+.5)*2-y)<4)&(np.abs(HN-yy)<1.6))[0]
    if len(c): yy=HN[c].mean()
    a=np.linspace(-math.pi,math.pi,w,False); e=np.linspace(.62,-.62,h); A,E=np.meshgrid(a,e); d=np.c_[(np.cos(E)*np.sin(A)).ravel(),np.sin(E).ravel(),(-np.cos(E)*np.cos(A)).ravel()].astype(np.float32); o=np.tile(np.array([X,yy+haut,Z],np.float32),(len(d),1))
    r=S.run(o,d,output=1); t=r['primID']; ok=t>=0; N=NO[t]/np.maximum(np.linalg.norm(NO[t],axis=1,keepdims=True),1e-9); s=(N*d).sum(1); f=np.where(ok,F[t],0); env=(s>=0)&ok&~DB[t]
    m=np.where(f<nF,MATF[np.clip(f,0,nF-1)],np.where(f<nQ,20+(f-nF)%30,59)); col=PAL[m]*(.35+.65*np.abs(s))[:,None]*(.75+.25*np.abs(N[:,0]))[:,None]/(1+r['tfar']*.02)[:,None]
    col[(f>=nQ)&ok]=[.3,.45,.9]; col[env]=np.array([1,.1,.7])*(.5+.5*np.abs(s[env]))[:,None]; col[~ok]=[.4,1,1]
    im=Image.fromarray((np.clip(col,0,1)*255).astype(np.uint8).reshape(h,w,3)); ImageDraw.Draw(im).text((4,4),f'{l} {x} {y} +{round(yy-NV[l],2)}',fill=(255,255,0)); return im
if __name__=='__main__':
    L=[]
    for a in ARG[2:]: l,x,y=a.split(':'); L.append(pano(l,float(x),float(y)))
    im=Image.new('RGB',(900,sum(i.height+4 for i in L))); y=0
    for i in L: im.paste(i,(0,y)); y+=i.height+4
    im.save(ARG[1])
