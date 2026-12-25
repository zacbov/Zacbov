# mesure.py "niv,x,y,ux,uy" ... : largeur et hauteur libres d'une ouverture dans la géométrie finale
import sys; A=sys.argv[1:]; sys.argv=['quoi.py']
from quoi import *
import numpy as np
def tir(o,d,m=30):
    r=SCN.run(np.array([o],np.float32),np.array([d],np.float32),output=1); return float(r['tfar'][0]) if r['primID'][0]>=0 else m, (S[int(r['primID'][0])] if r['primID'][0]>=0 else None)
if __name__=='__main__':
    for a in A:
        l,x,y,ux,uy=a.split(','); x,y,ux,uy=map(float,(x,y,ux,uy)); y0=ALT[l]; print('==',a)
        for n in(-10,-6,-3,0,3,6,10):
            px_,py_=x-uy*n,y+ux*n; r=[]
            for h in(.3,1.0,1.9):
                o=(mx(px_),y0+h,mz(py_)); a1=tir(o,(ux,0,uy)); a2=tir(o,(-ux,0,-uy)); r.append(f'{-a2[0]/U:6.1f}..{a1[0]/U:6.1f}')
            t=tir((mx(px_),y0+1.2,mz(py_)),(0,1,0)); print(f'  n={n:4d}px',' | '.join(r),' plafond',round(t[0]+1.2,2),t[1])
