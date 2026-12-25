# coupe horizontale d'un secteur : régions, murs du plan, ancien décor (rouge), murs posés (bleu)
import pickle,sys
from base import *
from PIL import Image,ImageDraw
import scene as sc
R=pickle.load(open('regions.pkl','rb'))['REG'];K=sc.K; W=pickle.load(open('reseau.pkl','rb'))[3]
def coupe(l,x0,y0,x1,y1,s,fic,hh=1.31):
    im=Image.new('RGB',(int((x1-x0)*s),int((y1-y0)*s)),'white'); d=ImageDraw.Draw(im); t=lambda c:[((x-x0)*s,(y-y0)*s) for x,y in c]; Y=ALT[l]+hh
    for q in polys(W[l]): d.polygon(t(q.exterior.coords),fill=(170,170,170)); [d.polygon(t(i.coords),fill='white') for i in q.interiors]
    for g,b in zip(*R[l]):
        if b: d.polygon(t(g.exterior.coords),fill={'p':(200,240,200),'h':(200,220,255),'d':(255,220,150),'x':(240,240,180)}.get(b[0],(255,200,255)),outline=(0,0,0)); [d.polygon(t(i.coords),fill='white',outline=(0,0,0)) for i in g.interiors]
    for q in polys(W[l]): d.line(t(q.exterior.coords),fill=(120,120,120),width=1); [d.line(t(i.coords),fill=(120,120,120),width=1) for i in q.interiors]
    for q in sc.Q:
        T=q['p'][q['i'][~q['fant']]]; m=(T[:,:,1].min(1)<Y)&(T[:,:,1].max(1)>Y)&(T[:,:,0].max(1)/U+OX>x0)&(T[:,:,0].min(1)/U+OX<x1)&(T[:,:,2].max(1)/U+OZ>y0)&(T[:,:,2].min(1)/U+OZ<y1)
        for tr in T[m]:
            c=[]
            for i,j in((0,1),(1,2),(2,0)):
                a,b=tr[i],tr[j]
                if (a[1]>Y)!=(b[1]>Y): k=(Y-a[1])/(b[1]-a[1]); c.append(((a[0]+(b[0]-a[0])*k)/U+OX,(a[2]+(b[2]-a[2])*k)/U+OZ))
            if len(c)==2: d.line(t(c),fill=(220,0,0),width=1)
    for f in K['D'].F:
        if f[7]==l and f[6]!=-2:
            a,b=f[1].min(0),f[1].max(0)
            if a[1]<Y<b[1]:
                v=f[1]; i=int(np.argmin(v[:,0]+v[:,2]*.001)); j=int(np.argmax(v[:,0]+v[:,2]*.001)); d.line(t([(v[i][0]/U+OX,v[i][2]/U+OZ),(v[j][0]/U+OX,v[j][2]/U+OZ)]),fill=(0,0,220) if f[6]>=0 else (0,140,0),width=2)
    for v in K['VANT']:
        if v['l']!=l: continue
        x,y=v['m'][0]/U+OX,v['m'][2]/U+OZ; k=v['L']/U/2; d.line(t([(x-v['u'][0]*k,y-v['u'][1]*k),(x+v['u'][0]*k,y+v['u'][1]*k)]),fill=(0,190,220) if v['ouvrable'] else (240,120,0),width=3)
    im.save(fic)
if __name__=='__main__': a=sys.argv; coupe(a[1],*[float(v) for v in a[2:7]],a[7])
