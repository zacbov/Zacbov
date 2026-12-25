# petites images de contrôle par lancer de rayons
import numpy as np, trimesh
from base import *
from PIL import Image,ImageDraw
from trimesh.ray.ray_pyembree import RayMeshIntersector
COUL=np.array([[205,200,185],[200,185,150],[190,205,200],[225,225,220],[215,212,205],[150,160,140],[170,165,150],[160,150,135],[150,110,70],[140,140,140],[170,160,150],[120,80,50],[110,115,120],[150,140,120],[90,120,60],[110,110,115],[70,70,74],[90,110,130],[150,120,90],[120,120,130]],float)
class Vue:
    def __init__(s,D,hero=False,autres=()):
        V=[];T=[];C=[];n=0
        for c,v,t,m,te,q,z,l in D.F: V.append(v);T.append(t+n);n+=len(v);C.append(np.tile(COUL[m]*np.array(te)/255*(1.15 if te!=(255,255,255) else 1),(len(t),1)))
        for v,t,co in autres: V.append(v);T.append(t+n);n+=len(v);C.append(np.tile(np.array(co,float),(len(t),1)))
        if hero:
            import heros as h
            hc=dict(taille=(205,190,155),platre=(215,205,185),pierre=(190,175,145),bois=(120,85,55),metal=(90,95,100),vitre=(60,80,100),marbre=(200,195,185),dore=(180,150,80),feuille=(80,110,60),ecorce=(95,80,65),tableau=(140,90,80),toit=(90,95,105),zinc=(120,125,130),neon=(255,255,230))
            for m in h.H['m']:
                if m['mat']=='verre': continue
                p=h.pos(m); V.append(p);T.append(h.idx(m)+n);n+=len(p);C.append(np.tile(np.array(hc.get(m['mat'],(180,160,160)),float),(m['t'],1)))
        s.M=trimesh.Trimesh(np.vstack(V),np.vstack(T),process=False); s.C=np.vstack(C); s.N=np.cross(s.M.triangles[:,1]-s.M.triangles[:,0],s.M.triangles[:,2]-s.M.triangles[:,0]); s.N/=np.maximum(np.linalg.norm(s.N,axis=1,keepdims=True),1e-12); s.R=RayMeshIntersector(s.M)
    def image(s,px,py,alt,ax,ay,w=640,h=360,oeil=1.65,tang=0.,fov=78):
        O=np.array([mx(px),alt+oeil,mz(py)]); f=np.array([mx(ax)-O[0],0,mz(ay)-O[2]]); f/=np.linalg.norm(f); f[1]=tang; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); k=np.tan(np.radians(fov/2))
        X,Y=np.meshgrid((np.arange(w)+.5)/w*2-1,1-(np.arange(h)+.5)/h*2); d=f+X[...,None]*r*k+Y[...,None]*u*k*h/w; d=d.reshape(-1,3); d/=np.linalg.norm(d,axis=1,keepdims=True)
        o=np.tile(O,(len(d),1)); im=np.tile(np.array([170,180,190.]),(len(d),1)); act=np.arange(len(d)); oo=o.copy()
        for _ in range(4):               # faces vues de dos : on passe au travers
            t=s.R.intersects_first(oo[act],d[act]); ok=t>=0; i=act[ok]; t=t[ok]
            if not len(i): break
            nn=s.N[t]; dn=(nn*d[i]).sum(1); front=dn<0
            a=s.M.triangles[t][:,0]; dist=((a-oo[i])*nn).sum(1)/np.where(abs(dn)<1e-9,1e-9,dn)
            j=i[front]; tt=t[front]; P=oo[j]+d[j]*dist[front][:,None]; full=np.linalg.norm(P-O,axis=1)
            sh=.62+.25*nn[front][:,1]+.13*abs(nn[front][:,0]); im[j]=s.C[tt]*sh[:,None]*(1/(1+full[:,None]*.018))
            act=i[~front]; oo[act]=oo[act]+d[act]*(dist[~front][:,None]+.002)
            if not len(act): break
        return Image.fromarray(np.clip(im,0,255).astype(np.uint8).reshape(h,w,3))
def planche(V,L,out,col=4,w=440,h=260):
    c=Image.new('RGB',(w*col,h*((len(L)+col-1)//col))); d=ImageDraw.Draw(c)
    for i,(t,*a) in enumerate(L): c.paste(V.image(*a,w=w,h=h),(i%col*w,i//col*h)); d.text((i%col*w+6,i//col*h+4),t,fill=(200,0,0))
    c.save(out,quality=88)
