from lib import *
import pickle
from PIL import Image
L=pickle.load(open(S+'couches.pkl','rb'))
for n,l in enumerate(L):
    v=l['H']>-50; im=np.zeros((l['h'],l['w'],3),np.uint8)+20
    im[v]=np.stack([80+l['H'][v]%3.3*30+(l['H'][v]<-1)*-20,110+l['H'][v]%3.3*20+(l['H'][v]<-1)*30,120+0*l['H'][v]],-1).clip(0,255)
    im[l['B']&v]=[235,120,60]; im[l['M']&v]=[255,235,200]
    Image.fromarray(im).save(S+f'c{n}.png')
