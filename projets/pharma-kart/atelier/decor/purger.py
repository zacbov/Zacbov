# Retire du décor les triangles d'une façade voisine qui dépassent à l'intérieur d'une salle (embrasures de fenêtres)
import pickle,numpy as np
D=pickle.load(open('decor_fac.pkl','rb')); Z=D['zones']; U=.0443
S=[('resto',2565,2808,945.5,1481,.03,3.34,{'resto'}),('biblio',4202,4740,613.5,896,15.3,19.6,{'biblio'}),('escH',3998,4190,584,790,.05,18.5,{'esc','escH'}),('bussy',4726,4820,908,1418,-3.2,-.35,{'bussy'})]
for n,x0,x1,y0,y1,h0,h1,ok in S:
    for k,g in D['m'].items():
        if Z[k[1]].split('@')[0] in ok: continue
        P=g['P']; c=np.stack([P[:,0]/U+3000,P[:,2]/U+1500,P[:,1]],1)[g['F']]; t=c.mean(1); lo,hi=c.min(1),c.max(1); m=(hi[:,0]>x0+.3)&(lo[:,0]<x1)&(hi[:,1]>y0+.3)&(lo[:,1]<y1)&(hi[:,2]>h0)&(lo[:,2]<h1) if n=='resto' else (t[:,0]>x0)&(t[:,0]<x1)&(t[:,1]>y0)&(t[:,1]<y1)&(t[:,2]>h0)&(t[:,2]<h1)
        if m.any(): print(n,'<-',k[0],Z[k[1]],int(m.sum()),'triangles',c[m].min((0,1)).round(1),c[m].max((0,1)).round(1)); g['F']=g['F'][~m]
for k,g in D['m'].items():                                           # embrasures de la cour d'honneur : ramenées à l'aplomb du mur de la galerie
    if Z[k[1]].split('@')[0]=='cour': P=g['P']; x,y=P[:,0]/U+3000,P[:,2]/U+1500; m=(x>4216)&(x<4737)&(y>880)&(y<897.6)&(P[:,1]<4.6); P[m,2]=(897.6-1500)*U; m.any() and print('cour',k[0],int(m.sum()),'sommets reculés')
pickle.dump(D,open('decor_fac.pkl','wb'))
