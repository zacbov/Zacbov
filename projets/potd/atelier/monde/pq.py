from nav3 import *
K=pickle.load(open('bat3.pkl','rb')); PD={p['i']:p for p in K['PO']}; BLb=BL.astype(bool)
Q=[('ssol1',1861,2412),('ssol1',1974,2469),('ssol1',2070,2471),('ssol1',3167,2112),('ssol1',3186,2037),('ssol1',3168,2202),('ssol1',3717,1674),('rdc',4616,240),('rdc',3690,774),('rdc',4059,2232),('rdc',4038,2194),('rdc',4086,2198),('e1',4194,643),('e1',3972,980),('e1',4002,1023),('e1',3336,1145),('e1',3370,1331),('e1',3389,1438),('e4',4271,702),('e5',4350,746)]
for l,X,Y in Q:
    v=min((v for v in K['VANT'] if v['l']==l),key=lambda v:abs(v['m'][0]/U+OX-X)+abs(v['m'][2]/U+OZ-Y)); x,y=v['m'][0]/U+OX,v['m'][2]/U+OZ; n=v['n']; L=[]
    for d in (-24,-18,-13,-9,-5,0,5,9,13,18,24):
        q=COL[int((y+n[1]*d)//2),int((x+n[0]*d)//2)]
        if q<0: L.append('--'); continue
        r=[(round(float(h[j]-ALT[l]),2),('B' if BL[j] else '')+('v' if vu[j] else '')) for j in range(deb[q],deb[q+1]) if -1.6<h[j]-ALT[l]<1.6]; L.append(' '.join(f'{a}{b}' for a,b in r) or '.')
    print(l,X,Y,round(v['L'],2),'ep',round(v['ep'],2),v['ouvrable'],v['nom'][:18],[PD[i]['n'][:14] if i>=0 else '-' for i in v['p']],'\n    ',' | '.join(L))
