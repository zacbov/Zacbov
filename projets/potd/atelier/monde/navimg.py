import numpy as np,sys
from PIL import Image
Z=np.load('nav.npz'); h,c,vu,lay,ci,cj,BL=[Z[k] for k in('h','c','vu','lay','ci','cj','BL')]
AL=[-7.625,-3.8125,0,3.8125,7.625,11.4375,15.25,19.0625]
def img(l,x0,y0,x1,y1,k=1):
    im=np.full((1330,2430,3),25,np.uint8); s=(lay==l)&(h-AL[l]<2.2)
    for m,col in((s&(vu==0),(190,70,50)),(s&(vu>0),(90,160,90))):
        e=((h[m]-AL[l])/3.8+.6).clip(.5,1.4)[:,None]; im[cj[c[m]],ci[c[m]]]=(np.array(col)*e).clip(0,255)
    m=s&BL; im[cj[c[m]],ci[c[m]]]=(20,20,90)
    a=Image.fromarray(im[y0//2:y1//2,x0//2:x1//2]); return a.resize((a.width*k,a.height*k),0)
if __name__=='__main__':
    a=sys.argv; img(int(a[1]),*map(int,a[2:6]),int(a[6])).save('/tmp/claude-0/s/242061180331/scratchpad/z.jpg')
