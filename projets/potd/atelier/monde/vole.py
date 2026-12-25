# meubles posés au sol qui n'ont pas de sol sous eux
from nav3 import *
from base import U,OX,OZ,ALT
from collections import Counter
from meubles_dim import DIM
M=pickle.load(open('meubles.pkl','rb')); L=[]
MUR={'affichage','tableau','extincteur','radiateur','ecran','pc'}
for k,o in enumerate(M):
    if o[0] in MUR: continue
    x,y,z=o[1]/U+OX,o[2],o[3]/U+OZ; hs=[]
    for dx in(-6,0,6):
        for dy in(-6,0,6):
            q=COL[int((z+dy)//2),int((x+dx)//2)]
            if q>=0: hs+=[float(v) for v in h[deb[q]:deb[q+1]] if v<y+.3]
    e=min((abs(v-y) for v in hs),default=9)
    if e>.12: L.append((k,o[0],o[10],round(x),round(z),round(y,2),round(e,2)))
if __name__=='__main__':
    print(len(L),Counter((a[1],a[2]) for a in L).most_common(30)); [print(a) for a in L if a[1] not in('banc','pupitre')][:60]
