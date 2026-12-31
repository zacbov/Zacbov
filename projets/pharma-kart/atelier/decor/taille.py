# Pierre de taille blonde : 5 assises de 57 cm et 2 blocs par assise dans un carreau de 2,857 m (1024 px), joints fins ; granito des arcades
import numpy as np; from PIL import Image; from scipy import ndimage as nd
rg=np.random.default_rng(7); N=1024; O='../fac/nuit/'
def bruit(s,g,anis=(1,1),ang=0.):                                    # bruit doux et raccordable
    f=np.fft.fft2(rg.normal(size=(N,N))); ky=np.fft.fftfreq(N)[:,None]*N; kx=np.fft.fftfreq(N)[None]*N; c,s_=np.cos(ang),np.sin(ang); u=(kx*c+ky*s_)*anis[0]; v=(-kx*s_+ky*c)*anis[1]; a=np.fft.ifft2(f*np.exp(-(u*u+v*v)/(2*s*s))).real; return (a-a.mean())/a.std()*g
Yp,Xp=np.mgrid[:N,:N].astype(float); H=N/5; r=np.floor(Yp/H).astype(int); dec=np.array([0,.27,.55,.12,.40])[r]*N/2; x=(Xp+dec*1.0)%N; b=np.floor(x/(N/2)).astype(int); q=r*2+b
dx=np.minimum(x%(N/2),N/2-x%(N/2)); dy=np.minimum(Yp%H,H-Yp%H); dj=np.minimum(dx,dy)+bruit(60,.35)
T=np.array([[1.02,1.,.97],[.96,.95,.93],[1.05,1.02,.96],[.98,.99,1.],[1.03,.98,.93],[.94,.95,.95],[1.,1.,.98],[1.06,1.03,.98],[.97,.94,.89],[1.01,1.02,1.02]]); T=1+(T-T.mean())*np.array([.75,.75,.75]); T=T.mean(1,keepdims=True)*.75+T*.25; base=T[q]
v=np.zeros((N,N)); 
for k in range(10): m=q==k; a=[.35,-.5,.15,.62,-.2,-.7,.45,.05,-.38,.25][k]; st=bruit(90,1.,(1.,.10),a)*.5+bruit(180,1.,(1.,.06),a+.08)*.4; v[m]=st[m]                       # lits de carrière, chacun son inclinaison
grain=bruit(300,1.)*.45+bruit(120,1.)*.35; nu=bruit(7,1.); ta=np.clip(bruit(16,1.)-1.1,0,1.5)
L=1+v*.020+grain*.016+nu*.022-ta*.05; jt=np.exp(-(dj/1.7)**2); ar=np.exp(-((dj-3.8)/2.2)**2)
C=base*L[...,None]; C=C*(1-ar[...,None]*.10)*(1-jt[...,None])+jt[...,None]*np.array([.93,.91,.88]); C*=np.array([1+.012,1,1-.02])**(nu[...,None]*.35)
C=C/C.mean()*.66*np.array([1.035,1.0,.93]); Image.fromarray((np.clip(C,0,1)*255+.5).astype('uint8')).save(O+'taille_c.webp',quality=84,method=6); Image.fromarray((np.clip(C,0,1)*255+.5).astype('uint8')).save('taille_c.png')
h=nd.gaussian_filter(-np.exp(-(dj/3.)**2)*2.6+grain*.10+v*.12-ta*.4+T[q][...,0]*3,.8,mode='wrap'); gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2; gy=(np.roll(h,-1,0)-np.roll(h,1,0))/2; n=np.dstack([-gx*1.1,gy*1.1,np.ones_like(h)]); n/=np.linalg.norm(n,axis=-1,keepdims=True); ro=.80+grain*.02+ta*.06
Image.fromarray((np.clip(np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,ro]),0,1)*255+.5).astype('uint8')).save(O+'taille_n.webp',quality=88,method=6); print('taille',C.mean((0,1)).round(3))
