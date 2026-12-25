# planche des portes suspectes : vportes.py fichier 'l:x:y' ...  (vue de face, des deux côtés quand ils sont ouverts)
import sys; from coul import *
K=pickle.load(open('bat3.pkl','rb')); c=C3(); L=[]
for a in sys.argv[2:]:
    l,x,y=a.split(':'); x,y=float(x),float(y); v=min((v for v in K['VANT'] if v['l']==l),key=lambda v:abs(v['m'][0]/U+OX-x)+abs(v['m'][2]/U+OZ-y)); X,Y=v['m'][0]/U+OX,v['m'][2]/U+OZ; n=v['n']
    for s,p in((1,v['p'][0]),(-1,v['p'][1])):
        if p<0 and v['p'][0 if s<0 else 1]>=0: continue
        for r in(70,50,34,22):
            Q=(X+n[0]*s*r,Y+n[1]*s*r); 
            if any(q['l']==l and q['g'].contains(Point(Q)) for q in K['PO']): break
        im=c.im(l,Q[0],Q[1],math.degrees(math.atan2(n[0]*s,n[1]*s)),0,1.6,330,220,95); ImageDraw.Draw(im).text((5,16),f'{X:.0f},{Y:.0f} '+('ouvre' if v['ouvrable'] else 'fausse'),fill=(255,0,0)); L.append(im)
k=6; o=Image.new('RGB',(330*k,220*((len(L)+k-1)//k)))
for i,m in enumerate(L): o.paste(m,(i%k*330,i//k*220))
o.save(sys.argv[1])
