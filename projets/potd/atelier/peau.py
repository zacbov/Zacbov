# Habillage des infectés : peau livide et veinée, orbites creusées, yeux laiteux, sang et saleté. Planche corps | tête par personnage
import numpy as np,glob
from PIL import Image,ImageFilter
from scipy import ndimage as nd
S='/tmp/claude-0/s/242061180331/scratchpad/'; B=S+'dl/rb/Assets/Avatars/'
L=[('blouseF','Professions/Medical_Female_02'),('blouseM','Professions/Medical_Male_03'),('etudF','Adults/Female_Adult_08'),('etudM','Adults/Male_Adult_06'),('prof','Adults/Male_Adult_13'),('garde','Professions/Security_Male_01'),('jardin','Professions/Gardener_Male_01'),('etudM2','Adults/Male_Adult_09')]
N=1024
def bruit(r,oct=5,base=4,n=N):
    s=np.zeros((n,n),np.float32); a=1; t=0
    for o in range(oct):
        k=base*2**o; g=r.random((k,k)).astype(np.float32); s+=a*np.asarray(Image.fromarray((g*255).astype(np.uint8)).resize((n,n),Image.BICUBIC),np.float32)/255; t+=a; a*=.55
    return s/t
def ss(a,b,x): x=np.clip((x-a)/(b-a),0,1); return x*x*(3-2*x)
yy,xx=np.mgrid[0:N,0:N]/N
def tache(cx,cy,rx,ry,n,f=.55): d=np.hypot((xx-cx)/rx,(yy-cy)/ry); return ss(1.05,.35,d+(n-.5)*f*2)
for q,(nom,a) in enumerate(L):
    r=np.random.default_rng(40+q); out=[]; nout=[]
    for part in('body','head'):
        c=np.asarray(Image.open(glob.glob(B+a+f'/Textures/*{part}_color.tga')[0]).convert('RGB').resize((N,N),Image.LANCZOS),np.float32)/255; n=np.asarray(Image.open(glob.glob(B+a+f'/Textures/*{part}_normal.tga')[0]).convert('RGB').resize((N,N),Image.LANCZOS),np.float32)/255
        mx,mn=c.max(-1),c.min(-1); R,G,Bl=c[...,0],c[...,1],c[...,2]; sat=(mx-mn)/(mx+1e-4)
        peau=ss(.30,.45,R)*ss(.04,.13,R-G)*ss(-.02,.05,G-Bl)*ss(.75,.60,sat)*ss(.12,.22,sat)
        if part=='body' and nom in('garde',): peau*=(yy>.80)
        if part=='body' and nom=='jardin': peau*=0
        if part=='body' and nom in('etudM',): peau*=(yy>.70)
        if part=='body' and nom=='prof': peau*=(yy>.83)
        if part=='head': peau=np.where(yy<.8,peau,0)
        peau=nd.gaussian_filter(peau,1.2)[...,None]
        n1,n2,n3,n4=bruit(r,5,4),bruit(r,5,9),bruit(r,4,24),bruit(r,6,3)
        lum=(c@np.array([.3,.59,.11],np.float32))[...,None]; det=lum/np.maximum(nd.gaussian_filter(lum[...,0],14)[...,None],.05)
        liv=np.array([.50,.55,.47],np.float32)*(1-n1[...,None]*.35)+np.array([.10,.04,.12],np.float32)*(ss(.5,.72,n2)[...,None]); liv=liv*det**1.25*(.45+.75*lum)*1.18
        vein=np.abs(bruit(r,4,7)-bruit(r,4,8)); v=ss(.035,.0,vein)*ss(.42,.6,n4); liv*=1-(v*.42)[...,None]*np.array([1.,.75,.65])
        c2=c*(1-peau)+(c*.12+liv*.88)*peau
        mouille=np.zeros((N,N),np.float32); emi=np.zeros((N,N),np.float32); sang=np.zeros((N,N),np.float32)
        if part=='head':
            for ex in(.438,.566): c2*=1-(ss(1.,.15,np.hypot((xx-ex)/.062,(yy-.278)/.046))*.80)[...,None]*np.array([.80,1.,.92])
            for ex in(.40,.60): c2*=1-(ss(1.,.1,np.hypot((xx-ex)/.045,(yy-.375)/.075))*.45)[...,None]
            sang=np.maximum(sang,tache(.5,.425,.085,.055,n2)*.95); sang=np.maximum(sang,tache(.5,.52,.10,.14,n3,.9)*.85); sang=np.maximum(sang,ss(.63,.70,n2)*ss(.75,.4,yy)*.7*peau[...,0]); 
            sang*=1-(np.hypot((xx-.26)/.07,(yy-.93)/.08)<1.); sang=np.where(yy>.8,sang*0,sang)
            d=np.hypot((xx-.262),(yy-.932)); oeil=d<.085; ir=ss(.036,.028,d); pu=ss(.0085,.006,d); w=np.array([.74,.76,.60])*(.65+.35*n2[...,None]); rgb=w*(1-ir[...,None])+np.array([.62,.80,.52])*ir[...,None]; rgb=rgb*(1-pu[...,None])+.02*pu[...,None]; veine=ss(.02,.0,np.abs(bruit(r,3,40)-.5))*ss(.03,.07,d); rgb=rgb*(1-veine[...,None]*.6*np.array([.2,1,1])); c2=np.where(oeil[...,None],rgb,c2); emi=np.where(oeil,ir*(1-pu)*.9+.12,0)
            dent=(yy>.79)&(xx<.22); c2=np.where(dent[...,None],c2*np.array([.75,.62,.45])*1.15,c2); mouille=np.where(dent,.7,mouille)
        else:
            sang=np.maximum(sang,ss(.60,.68,n1*.55+n3*.45)*ss(.40,.55,n4)); cx={'etudF':.5,'blouseF':.5}.get(nom,.5); sang=np.maximum(sang,tache(cx,.47,.13,.20,n2,.8)*.95); sang=np.maximum(sang,ss(.70,.95,yy)*peau[...,0]*ss(.35,.6,n2)*.95)
            goutte=np.zeros((N,N),np.float32); 
            for _ in range(260): x,y,s=r.random(),r.random(),r.random()**3*.011+.0012; i0,i1,j0,j1=int(max(0,(y-s)*N)),int(min(N,(y+s)*N+1)),int(max(0,(x-s)*N)),int(min(N,(x+s)*N+1)); goutte[i0:i1,j0:j1]=np.maximum(goutte[i0:i1,j0:j1],np.hypot(xx[i0:i1,j0:j1]-x,yy[i0:i1,j0:j1]-y)<s)
            sang=np.maximum(sang,nd.gaussian_filter(goutte,.7)*.9)
        sal=(ss(.42,.72,n4)*.55+n3*.15)[...,None]*(1-peau*.6); c2=c2*(1-sal*.62)+np.array([.16,.13,.09])*sal*.25*(c2.mean(-1,keepdims=True)*1.6+.2)
        sg=np.clip(sang,0,1)[...,None]; frais=ss(.45,.65,n2)[...,None]; cs=np.array([.17,.012,.010])*(1-frais)+np.array([.36,.016,.014])*frais; c2=c2*(1-sg*.94)+cs*(.65+.5*n3[...,None])*sg*.94
        mouille=np.maximum(mouille,sang*(.35+.6*frais[...,0])); out.append(np.clip(c2,0,1))
        nn=n.copy(); nn[...,2]=np.clip(mouille*.5,0,.5); nn[...,2]=np.where(emi>0,.6+.4*emi,nn[...,2]); nout.append(nn)
    A=Image.fromarray((np.concatenate(out,1)*255).astype(np.uint8)).resize((1536,768),Image.LANCZOS); M=Image.fromarray((np.concatenate(nout,1)*255).astype(np.uint8)).resize((1024,512),Image.LANCZOS)
    A.save(S+f'jeu/donnees/z_{nom}_c.webp',quality=74,method=6); M.save(S+f'jeu/donnees/z_{nom}_n.webp',quality=70,method=6); A.resize((768,384)).save(S+f'zc_{q}.png')
import os
print(sum(os.path.getsize(f) for f in glob.glob(S+'jeu/donnees/z_*'))/1e3,'Ko')
c=Image.new('RGB',(1536,384*4))
for q in range(8): c.paste(Image.open(S+f'zc_{q}.png'),(q%2*768,q//2*384))
c.save(S+'zc.jpg',quality=88)
