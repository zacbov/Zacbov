# vues de contrôle rapides et colorées : coul.py fichier 'l:x:y:lacet:tangage[:h]' ...   (lacet 0=nord, 90=ouest, 180=sud, 270=est)
import sys,pickle,math,numpy as np
from base import *
from vue import COUL
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
from PIL import Image,ImageDraw
HC=dict(taille=(205,190,155),platre=(215,205,185),pierre=(190,175,145),bois=(120,80,50),metal=(90,95,100),vitre=(60,90,130),verre=(60,90,130),verriere=(110,140,160),marbre=(210,205,195),dore=(200,160,70),feuille=(70,120,50),ecorce=(95,80,65),tableau=(190,70,60),toit=(90,95,115),zinc=(120,130,135),neon=(255,255,200),livre=(150,60,60),terre=(100,80,60),plast=(120,160,120),tissu=(160,60,80),beton=(150,150,150),enseigne=(220,60,60))
class C3:
    def __init__(s):
        K=pickle.load(open('bat3.pkl','rb')); D=K['D']; Q=pickle.load(open('her2.pkl','rb'))['M']; V=[];T=[];C=[];n=0; UVT=[]
        for c,v,t,m,te,q,z,l in D.F: V.append(v);T.append(t+n);n+=len(v);C.append(np.tile(np.array(te,float)*(COUL[m]/230 if m not in(PIERRE,MUR,PLAF) else 1),(len(t),1)))
        for d in Q:
            i=d['i']; V.append(d['p'].astype(np.float32));T.append(i+n);n+=len(d['p'])
            if d['mat'] in('tableau','vitrail') and 'uv' in d:
                import json
                if not hasattr(s,'pl'):
                    s.pl=np.zeros((2048,4096,3),np.uint8)
                    for nn,(a,b,w,h) in json.load(open('images.json')).items(): s.pl[b:b+h,a:a+w]=np.asarray(Image.open('../jeu/donnees/'+nn+'.jpg').convert('RGB').resize((w,h)))
                q=d['uv'][i]; q=q.mean(1); C.append(s.pl[np.clip((1-q[:,1])*2048,0,2047).astype(int),np.clip(q[:,0]*4096,0,4095).astype(int)].astype(float)*1.25); UVT.append((n-len(d['p']),i,d['uv']))
            elif d.get('photo') or d['nom'].startswith('rue'): C.append(d['c'][i].mean(1)[:,:3]*255.)
            else: C.append(np.tile(np.array(HC.get(d['mat'],(180,120,160)),float),(len(i),1)))
        for f,z,O_,u,w,h in K['FENP']: o=np.array(O_);u=np.array(u); V.append(np.array([o-u*w/2,o+u*w/2,o+u*w/2+[0,h,0],o-u*w/2+[0,h,0]],np.float32));T.append(np.array([[0,1,2],[0,2,3]])+n);n+=4;C.append(np.tile([90.,150,220],(2,1)))
        for v in K['VANT']:
            m=np.array(v['m']);u=np.array([v['u'][0],0,v['u'][1]]); L=v['L']; V.append(np.array([m-u*L/2,m+u*L/2,m+u*L/2+[0,v['h'],0],m-u*L/2+[0,v['h'],0]],np.float32));T.append(np.array([[0,1,2],[0,2,3]])+n);n+=4;C.append(np.tile([60.,200,200] if v['ouvrable'] else [240.,120,20],(2,1)))
        s.V=np.vstack(V).astype(np.float32);s.T=np.vstack(T).astype(np.int32);s.C=np.vstack(C); s.UV=np.full((len(s.V),2),-1.); [s.UV.__setitem__(slice(a,a+len(u)),u) for a,i,u in UVT]; s.N=np.cross(s.V[s.T[:,1]]-s.V[s.T[:,0]],s.V[s.T[:,2]]-s.V[s.T[:,0]]); s.N/=np.maximum(np.linalg.norm(s.N,axis=1,keepdims=True),1e-12)
        s.S=rtcore_scene.EmbreeScene(); TriangleMesh(scene=s.S,vertices=s.V,indices=s.T)
    def im(s,l,x,y,lac,tan=0,h=1.62,w=620,ha=372,fov=80):
        O=np.array([mx(x),ALT[l]+h,mz(y)],np.float32); a=math.radians(lac); f=np.array([-math.sin(a),math.tan(math.radians(tan)),-math.cos(a)]); f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); k=math.tan(math.radians(fov/2))
        X,Y=np.meshgrid((np.arange(w)+.5)/w*2-1,1-(np.arange(ha)+.5)/ha*2); d=(f+X[...,None]*r*k+Y[...,None]*u*k*ha/w).reshape(-1,3); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d.astype(np.float32); o=np.tile(O,(len(d),1))
        R=s.S.run(o,d,output=1); t=R['primID']; ok=t>=0; n=s.N[t]; dn=(n*d).sum(1); n=np.where((dn>0)[:,None],-n,n); sh=.5+.28*n[:,1]+.14*np.abs(n[:,0])+.1*n[:,2]; cc=s.C[t].copy(); wv=s.UV[s.T[t]]; im_=(wv[:,:,0]>=0).all(1)&ok; bc=np.c_[1-R['u']-R['v'],R['u'],R['v']]; uu=(wv*bc[:,:,None]).sum(1); cc[im_]=s.pl[np.clip((1-uu[im_,1])*2048,0,2047).astype(int),np.clip(uu[im_,0]*4096,0,4095).astype(int)]*1.3 if im_.any() else 0; c=cc*sh[:,None]*(1/(1+R['tfar']*.008))[:,None]; c[~ok]=[150,190,235]
        # arêtes : profondeur
        z=np.where(ok,R['tfar'],200).reshape(ha,w); g=np.abs(np.diff(z,axis=0,prepend=z[:1]))+np.abs(np.diff(z,axis=1,prepend=z[:,:1])); c=c.reshape(ha,w,3); c[g>.12*np.sqrt(z)]*=.55
        im=Image.fromarray(np.clip(c,0,255).astype(np.uint8)); ImageDraw.Draw(im).text((5,4),f'{l} {x:.0f},{y:.0f} {lac:.0f}°',fill=(255,0,0)); return im
if __name__=='__main__':
    c=C3(); L=[]
    for a in sys.argv[2:]: q=a.split(':'); L.append(c.im(q[0],*[float(v) for v in q[1:]]))
    k=3 if len(L)>4 else 2; w,h=L[0].size; o=Image.new('RGB',(w*k,h*((len(L)+k-1)//k)))
    for i,m in enumerate(L): o.paste(m,(i%k*w,i//k*h))
    o.save(sys.argv[1])
