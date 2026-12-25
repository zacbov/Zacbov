from vue import *
import sys,math
import scene as sc
q=pickle.load(open('prep.pkl','rb')); Q=pickle.load(open('her2.pkl','rb'))['M']; Z=np.load('lum.npz'); nT=int(Z['nT']); S_=Z['D_S']+Z['I_S']; L_=Z['D_L']+Z['I_L']
EXTT=q['E'][Z['ys'],Z['xs']]>0
IS=np.zeros((q['HA'],sc.LARG),np.float32); IL=IS.copy(); IS[Z['ys'],Z['xs']]=S_[:nT]; IL[Z['ys'],Z['xs']]=L_[:nT]; EX=q['E']>0
BI=float(6)
IS=np.where(EX,IS,np.minimum(IS*BI,1.2))
class VL(Vue):
    pass
def scene(j=1.,n=0.):
    D=sc.D; autres=[]; col=[]; k=nT
    from e4 import HC
    V_=Vue(D,autres=[(d['p'],d['i'],HC.get(d['mat'],(180,160,160))) for d in Q if d['mat']!='verre'])
    # couleur par triangle -> lumière : évaluée à l'impact
    V_.sommets=[];o=nT; T0=len(q['T']); VS=[];HX={'cour','jardin','terrO','terrE','loin','perron','arcN','arcS'}
    for d in Q:
        if d['mat']=='verre': continue
        m=len(d['p']); s=S_[o:o+m]; s=s if d['zone'] in HX else np.minimum(s*BI,1.2); VS.append(np.c_[s,L_[o:o+m]]); o+=m
    VS=np.vstack(VS); hoff=len(q['V']); V_.VS=VS; V_.j=j; V_.n=n; V_.T0=T0; V_.hoff=hoff; return V_
def eclaire(V_,t,P):
    s=np.zeros(len(t));l=np.zeros(len(t)); a=t<V_.T0
    c=q['TC'][t[a]]; C=sc.C; O_=np.array([C[i][0] for i in c]).reshape(-1,3); A=np.array([C[i][1] for i in c]).reshape(-1,3); B=np.array([C[i][2] for i in c]).reshape(-1,3); r=P[a]-O_; w=np.array([C[i][3] for i in c]);h=np.array([C[i][4] for i in c])
    u=(r*A).sum(1)/w*sc.W[c]-.5; v=(r*B).sum(1)/h*sc.Hh[c]-.5; u0=np.floor(u).astype(int);v0=np.floor(v).astype(int); fu=u-u0;fv=v-v0; X=q['X'][c];Y=q['Y'][c]
    def g(I,i,j): return I[np.clip(Y+j,0,I.shape[0]-1),np.clip(X+i,0,I.shape[1]-1)]
    for I,o in((IS,s),(IL,l)): o[a]=(g(I,u0,v0)*(1-fu)+g(I,u0+1,v0)*fu)*(1-fv)+(g(I,u0,v0+1)*(1-fu)+g(I,u0+1,v0+1)*fu)*fv
    b=~a
    if b.any():
        f=V_.M.faces[t[b]]; T=V_.M.vertices[f]; p=P[b]; v0_=T[:,1]-T[:,0];v1_=T[:,2]-T[:,0];v2_=p-T[:,0]; d00=(v0_*v0_).sum(1);d01=(v0_*v1_).sum(1);d11=(v1_*v1_).sum(1);d20=(v2_*v0_).sum(1);d21=(v2_*v1_).sum(1); de=np.maximum(d00*d11-d01*d01,1e-12); y=(d11*d20-d01*d21)/de; z=(d00*d21-d01*d20)/de; W=np.c_[1-y-z,y,z]; e=(V_.VS[f-V_.hoff]*W[...,None]).sum(1); s[b]=e[:,0]; l[b]=e[:,1]
    return V_.j*s+V_.n*l
import types
def image(s,px,py,alt,ax,ay,w=640,h=360,oeil=1.65,tang=0.,fov=78):
    O=np.array([mx(px),alt+oeil,mz(py)]); f=np.array([mx(ax)-O[0],0,mz(ay)-O[2]]); f/=np.linalg.norm(f); f[1]=tang; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); k=np.tan(np.radians(fov/2))
    X,Y=np.meshgrid((np.arange(w)+.5)/w*2-1,1-(np.arange(h)+.5)/h*2); d=f+X[...,None]*r*k+Y[...,None]*u*k*h/w; d=d.reshape(-1,3); d/=np.linalg.norm(d,axis=1,keepdims=True)
    im=np.tile(np.array([.55,.58,.6])*s.j,(len(d),1)); act=np.arange(len(d)); oo=np.tile(O,(len(d),1))
    for _ in range(5):
        t=s.R.intersects_first(oo[act],d[act]); ok=t>=0; i=act[ok]; t=t[ok]
        if not len(i): break
        nn=s.N[t]; dn=(nn*d[i]).sum(1); front=dn<0; a=s.M.triangles[t][:,0]; dist=((a-oo[i])*nn).sum(1)/np.where(abs(dn)<1e-9,1e-9,dn); j=i[front]; P=oo[j]+d[j]*dist[front][:,None]; im[j]=(s.C[t[front]]/255)**2.2*eclaire(s,t[front],P)[:,None]
        act=i[~front]; oo[act]=oo[act]+d[act]*(dist[~front][:,None]+.002)
        if not len(act): break
    x=np.maximum(im,0)*1.6; x=x/(1+x*.6); return Image.fromarray((np.clip(x,0,1)**(1/2.2)*255).astype(np.uint8).reshape(h,w,3))
Vue.image=image
L=[('salle E',1690,900,ALT['ssol2'],1830,780),('couloir 700 -1',1500,275,ALT['ssol1'],2600,275),('quinine',2580,1680,ALT['ssol1'],2750,1880),('parmentier',3590,1000,0,3790,1380),('actes',3900,1690,0,4080,2100),('CAR-T',2560,960,ALT['e2'],2780,1150),('labo 9',3300,300,ALT['e2'],2700,430),('TP42',3910,1090,ALT['e4'],4100,1460),('couloir 5e',3860,900,ALT['e5'],3860,2100),('stSE',4090,2290,ALT['e2'],4090,2500),('hall',3500,1576,0,4090,1576),('RU',2690,1300,0,2650,950),('biblio',4250,760,4*H0,4730,760),('cour',4700,2100,0,4300,1000),('gal amphis',4120,900,ALT['ssol1'],4120,2300),('moissan',3315,1100,0,3000,1230)]
if __name__=='__main__':
    V=scene(1,0); planche(V,L,S+'z.jpg'); V.j=0;V.n=1; planche(V,L,S+'z2.jpg')
