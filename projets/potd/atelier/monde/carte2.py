# vue de dessus d'un niveau : plan (murs gris), pièces ouvertes (vert), ancien décor (rose), portes ouvrables (bleu) / fausses (rouge) / baies (jaune)
import sys,pickle; from PIL import Image,ImageDraw
from base import *
P,PO_,A,W=pickle.load(open('reseau.pkl','rb')); K=pickle.load(open('bat3.pkl','rb')); OUV={p['i'] for p in K['PO']}
def dess(l,x0,y0,x1,y1,s,f):
    im=Image.new('RGB',(int((x1-x0)*s),int((y1-y0)*s)),(255,255,255)); d=ImageDraw.Draw(im); t=lambda c:[((x-x0)*s,(y-y0)*s) for x,y in c]
    def pol(g,c):
        for q in polys(g): d.polygon(t(q.exterior.coords),fill=c); [d.polygon(t(i.coords),fill=(255,255,255)) for i in q.interiors]
    for p in P:
        if p['l']==l: pol(p['g'],((205,235,205) if not p['t']=='outdoor' else (225,240,200)) if p['i'] in OUV else (232,232,232))
    if K['HM'].get(l) is not None: 
        for q in polys(K['HM'][l]): d.line(t(q.exterior.coords),fill=(230,60,160),width=2)
    pol(W[l],(90,90,90))
    for v in K['VANT']:
        if v['l']!=l: continue
        x,y=v['m'][0]/U+OX,v['m'][2]/U+OZ; k=v['L']/U/2; d.line(t([(x-v['u'][0]*k,y-v['u'][1]*k),(x+v['u'][0]*k,y+v['u'][1]*k)]),fill=(30,80,230) if v['ouvrable'] else (230,30,30),width=max(2,int(3*s)))
    for q in K['DR']:
        if q['l']==l and q['baie']: d.ellipse([a-3 for a in t([q['ax'][:2]])[0]]+[a+3 for a in t([q['ax'][:2]])[0]],fill=(240,190,0))
    im.save(f)
if __name__=='__main__': a=sys.argv; dess(a[1],*[float(v) for v in a[2:7]],a[7])
