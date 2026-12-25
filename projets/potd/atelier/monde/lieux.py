# lecture du plan 3D : pièces, portes, escaliers ; choix des pièces ouvertes
import json,re,sys
from collections import defaultdict
from shapely.geometry import box,Polygon,Point,LineString,MultiPolygon
from shapely.ops import unary_union
S='/tmp/claude-0/s/242061180331/scratchpad/'
G=json.load(open(S+'p3/geom.json')); MP=.0443; H0=3.8125
NIV=['ssol2','ssol1','entresol','rdc','e1','e2','e3','e4','e5']; ALT=dict(ssol3=-3*H0,ssol2=-2*H0,ssol1=-H0,entresol=-H0/2,rdc=0,e1=H0,e2=2*H0,e3=3*H0,e4=4*H0,e5=5*H0)
R={}   # (niveau,rid) -> pièce
for l in NIV:
    for w in G['lv'][l]['walk']:
        if w['type']=='door': continue
        k=(l,w.get('rid',w['name'])); r=R.setdefault(k,dict(k=k,l=l,n=w['name'],t=w['type'],c=w.get('cat'),s=w.get('sub') or '',b=[])); r['b'].append((w['x'],w['y'],w['w'],w['h']))
for r in R.values(): r['g']=unary_union([box(x,y,x+w,y+h) for x,y,w,h in r['b'] if w>0 and h>0]); r['a']=r['g'].area*MP*MP
if __name__=='__main__':
    for l in NIV:
        print('##',l)
        for k,r in sorted(R.items(),key=lambda q:-q[1]['a']):
            if r['l']==l and r['t'] in('corridor','outdoor','stair','stairwell') : print(f"{r['t'][0]}|{k[1]}|{r['n']}|{r['s']}|{r['a']:.0f}|{[int(q) for q in r['g'].bounds]}|{r['g'].geom_type[:5]}",end=' ; ')
        print()
