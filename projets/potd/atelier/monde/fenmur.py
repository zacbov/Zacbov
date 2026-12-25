# fenêtres qui donnent sur un mur : distance libre derrière la vitre, vers le dehors
import pickle; from coul import *
K=pickle.load(open('bat3.pkl','rb')); D=K['D']; Q=pickle.load(open('her2.pkl','rb'))['M']; V=[];T=[];n=0
for f in D.F: 
    if f[3]==VITRE: continue
    V.append(f[1]);T.append(f[2]+n);n+=len(f[1])
for d in Q:
    if d['mat'] in('feuille','ecorce','metal','verre','verriere'): continue
    V.append(d['p'].astype(np.float32));T.append(d['i']+n);n+=len(d['p'])
V=np.vstack(V).astype(np.float32);T=np.vstack(T).astype(np.int32); S=rtcore_scene.EmbreeScene(); TriangleMesh(scene=S,vertices=V,indices=T); L=[]
for i,(f,z,O,u,w,h) in enumerate(K['FENP']):
    n_=np.array([-f['n'][0],0,-f['n'][1]]); u=np.array(u); P=[np.array(O)+u*w*a+[0,h*b,0]+n_*.03 for a in(-.3,0,.3) for b in(.25,.5,.75)]; r=S.run(np.array(P,np.float32),np.tile(n_,(9,1)).astype(np.float32),query='DISTANCE'); L.append((float(np.median(r)),i))
bad=[(round(d,2),i) for d,i in L if d<2.2]; print(len(bad),'/',len(L))
if __name__=='__main__':
    for d,i in sorted(bad): f,z,O,*_=K['FENP'][i]; print(d,f['l'],round(O[0]/U+OX),round(O[2]/U+OZ),[round(v) for v in f['n']],next(p['n'] for p in K['PO'] if p['i']==z)[:30])
    pickle.dump([i for _,i in bad],open('fenmur.pkl','wb'))
