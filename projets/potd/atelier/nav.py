from lib import *
import pickle
from scipy import ndimage as nd
from collections import deque
from PIL import Image
L=pickle.load(open(S+'couches.pkl','rb')); sols=[s[:8] for s in json.load(open(S+'H.json'))['info']['sols']]; PAS=2; M=PAS*.0443
RAY=.27
for l in L:
    v=l['H']>-50; bl=l['B']|~v; bl[0]=bl[-1]=True; bl[:,0]=bl[:,-1]=True
    # le bord d'une couche qui touche une autre couche à la même hauteur ne bloque pas
    for q in L:
        if q is l: continue
        dx=(l['o'][0]-q['o'][0])//PAS; dy=(l['o'][1]-q['o'][1])//PAS
        Y,X=np.where(~v|(np.arange(l['h'])[:,None]==0)|(np.arange(l['w'])[None,:]==0)); a,b_=Y+dy,X+dx; ok=(a>=0)&(b_>=0)&(a<q['h'])&(b_<q['w']); Y,X,a,b_=Y[ok],X[ok],a[ok],b_[ok]
        # hauteur locale de l : la plus proche valide
        if len(Y)==0: continue
        idx=nd.distance_transform_edt(~v,return_distances=False,return_indices=True); hl=l['H'][idx[0][Y,X],idx[1][Y,X]]
        t=(np.abs(q['H'][a,b_]-hl)<.45)&~q['B'][a,b_]; bl[Y[t],X[t]]=l['B'][Y[t],X[t]]
    l['bl']=bl; l['D']=nd.distance_transform_edt(~bl)*M
# inondation : partir du hall d'honneur, à travers toutes les couches
W=[(l['D']>RAY)&(l['H']>-50) for l in L]; G=[np.zeros_like(w) for w in W]
def px(l,x,y): return int((x-l['o'][0])/PAS),int((y-l['o'][1])/PAS)
i,j=px(L[0],3700,1570); print('départ',W[0][j,i],L[0]['D'][j,i]); f=deque([(0,j,i)]); G[0][j,i]=1; liens=set()
while f:
    n,j,i=f.popleft(); l=L[n]; hh=l['H'][j,i]
    for dj,di in((0,1),(1,0),(0,-1),(-1,0)):
        a,c=j+dj,i+di
        if 0<=a<l['h'] and 0<=c<l['w'] and W[n][a,c] and not G[n][a,c] and abs(l['H'][a,c]-hh)<.35: G[n][a,c]=1; f.append((n,a,c))
        x=l['o'][0]+c*PAS;y=l['o'][1]+a*PAS
        for m,q in enumerate(L):
            if m==n: continue
            a2,c2=(y-q['o'][1])//PAS,(x-q['o'][0])//PAS
            if 0<=a2<q['h'] and 0<=c2<q['w'] and W[m][a2,c2] and not G[m][a2,c2] and abs(q['H'][a2,c2]-hh)<.35: G[m][a2,c2]=1; f.append((m,a2,c2)); liens.add((n,m))
for n,(g,w) in enumerate(zip(G,W)): print(n,'marchable',round(w.sum()*M*M),'m²  atteint',round(g.sum()*M*M),'m²')
print(sorted(liens))
for n,l in enumerate(L):
    l['G']=G[n]; im=np.zeros((l['h'],l['w'],3),np.uint8)+18; im[l['H']>-50]=[60,66,80]; im[W[n]]=[150,60,60]; im[G[n]]=[90,190,140]; im[l['B']]=[240,200,150]; Image.fromarray(im).save(S+f'n{n}.png')
pickle.dump(L,open(S+'couches2.pkl','wb'))

# écriture dans le paquet : distance au mur (2 cm par pas) et hauteur de l'obstacle (1 cm par pas)
from ecrire import *
H=json.load(open(S+'H.json')); out=bytearray(open(S+'corps.bin','rb').read()); H['couches']=[]
def pose(x):
    while len(out)%4: out.append(0)
    p=len(out); out.extend(np.ascontiguousarray(x).tobytes()); return p
for n,l in enumerate(L):
    D=l['D'].copy(); D[~(l['G']|nd.binary_dilation(l['G'],iterations=5))]=0
    Ht=np.where(l['bl'],np.where(l['B'],l['Ht'],2.55),0); Ht[(l['H']<-50)]=2.55; Ht=np.where(l['B']&(l['Ht']>1.9),2.55,Ht)
    ks=sorted(set(l['T'].ravel())-{0}); 
    H['couches'].append(dict(o=l['o'],w=l['w'],h=l['h'],pas=2,sols=[[*sols[k-1][1:8],sols[k-1][0]] for k in ks],D=pose((D/.02).clip(0,255).astype(np.uint8)),Ht=pose((Ht*100).clip(0,255).astype(np.uint8))))
ecrire(H,out,S+'decor2.bin')
