# range les cinq véhicules dans nuit/vehicules.bin et leur planche dans nuit/veh_*.webp
from export import *
V=pickle.load(open('vehicules.pkl','rb')); b=Bin(); I={}
for i,n in enumerate(('scooter','chariot','camion','fauteuil','civiere')):
    v=V[n]; P,N,T,F=v['corps']; b.maille(f'veh{i+1}','veh',P,N,F,T,fin=1); I[i+1]=dict(roues=[[float(q) for q in r] for r in v['roues']],tuyere=v['tuyere'],penche=v.get('penche',0))
    if v['fourche']: P,N,T,F=v['fourche']; b.maille(f'veh{i+1}_fourche','veh',P,N,F,T,fin=1)
    for q in('gyro','flamme'):
        if v[q]: g=v[q]; b.maille(f'veh{i+1}_{q}',q,g['P'],g['N'],g['F'],None,g['C'],fin=1)
b.ecrire('../fac/nuit/vehicules.bin',info=I)
for k in 'cnpe': Image.open(f'veh_{k}.png').save(f'../fac/nuit/veh_{k}.webp',quality={'c':90,'n':92,'p':88,'e':80}[k],method=6)
