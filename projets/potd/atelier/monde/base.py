# briques communes : faces planes regroupées par « carte de lumière »
import numpy as np, math, pickle
from lieux import *
from shapely.geometry import MultiLineString
from shapely.prepared import prep
import mapbox_earcut as earcut
U=MP; OX,OZ=3000.,1500.
mx=lambda p:(p-OX)*U
mz=lambda p:(p-OZ)*U
# matières
MUR,PIERRE,CARMUR,PLAFD,PLAF,LINO,CARSOL,TERR,PARQ,BETON,MARCHE,BOIS,METAL,GRAVIER,HERBE,TOIT,BITUME,VITRE,TABLE,SIEGE=range(20)
class Decor:
    def __init__(s): s.C=[]; s.F=[]            # cartes : (O,a,b,w,h,texel) ; faces : (carte, sommets, triangles, matière, teinte, param, zone, niveau)
    def carte(s,O,a,b,w,h,px=.16): s.C.append((np.array(O,float),np.array(a,float),np.array(b,float),w,h,px)); return len(s.C)-1
    def face(s,c,v,t,m,teinte=(255,255,255),q=0,zone=0,lv=0): s.F.append((c,np.asarray(v,np.float32),np.asarray(t,np.int32),m,teinte,q,zone,lv))
    # quadrilatère : O + u*a + v*b sur [u0,u1]x[v0,v1] de la carte c ; la normale est a x b
    def quad(s,c,u0,u1,v0,v1,*r):
        if u1-u0<1e-3 or v1-v0<1e-3: return
        O,a,b=s.C[c][:3]; s.face(c,[O+a*u0+b*v0,O+a*u1+b*v0,O+a*u1+b*v1,O+a*u0+b*v1],[[0,1,2],[0,2,3]],*r)
    def rect(s,O,a,b,w,h,*r,px=.16): c=s.carte(O,a,b,w,h,px); s.quad(c,0,w,0,h,*r); return c
    # polygone horizontal (coordonnées du plan) à l'altitude y ; haut=True : regarde vers le haut
    def plat(s,g,y,haut,*r,px=.16,dalle=11.):
        gs=[q for q in (g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='Polygon' and q.area>1]
        for q in gs:
            x0,y0,x1,y1=q.bounds; d=dalle/U; nx=max(1,math.ceil((x1-x0)/d)) if q.area<.8*(x1-x0)*(y1-y0) or max(x1-x0,y1-y0)*U>40 else 1; ny=max(1,math.ceil((y1-y0)/d)) if nx>1 or (y1-y0)*U>40 else 1
            for i in range(nx):
                for j in range(ny):
                    k=q if nx*ny==1 else q.intersection(box(x0+(x1-x0)*i/nx,y0+(y1-y0)*j/ny,x0+(x1-x0)*(i+1)/nx,y0+(y1-y0)*(j+1)/ny))
                    for e in (k.geoms if hasattr(k,'geoms') else [k]):
                        if e.geom_type!='Polygon' or e.area<.5: continue
                        s.tri(e,y,haut,*r,px=px)
    def tri(s,e,y,haut,*r,px=.16):
        e=e.simplify(.02); rg=[np.array(e.exterior.coords)[:-1]]+[np.array(i.coords)[:-1] for i in e.interiors]; v=np.vstack(rg); ends=np.cumsum([len(k) for k in rg]).astype(np.uint32)
        t=earcut.triangulate_float64(v,ends).reshape(-1,3).astype(int)
        if not len(t): return
        x0,y0,x1,y1=e.bounds; O=(mx(x0),y,mz(y1)) if haut else (mx(x0),y,mz(y0)); c=s.carte(O,(1,0,0),(0,0,-1) if haut else (0,0,1),(x1-x0)*U,(y1-y0)*U,px)
        P=np.c_[mx(v[:,0]),np.full(len(v),y),mz(v[:,1])]; a=P[t]; n=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])[:,1]; f=(n>0)!=haut; t[f]=t[f][:,::-1]; s.face(c,P,t,*r)
    # boîte (coordonnées en mètres) ; faces : lettres parmi x X y Y z Z
    def boite(s,x0,x1,y0,y1,z0,z1,m,teinte,q=0,zone=0,lv=0,faces='xXyYzZ',px=.16):
        a=(m,teinte,q,zone,lv)
        if 'X' in faces: s.rect((x1,y0,z1),(0,0,-1),(0,1,0),z1-z0,y1-y0,*a,px=px)
        if 'x' in faces: s.rect((x0,y0,z0),(0,0,1),(0,1,0),z1-z0,y1-y0,*a,px=px)
        if 'Z' in faces: s.rect((x0,y0,z1),(1,0,0),(0,1,0),x1-x0,y1-y0,*a,px=px)
        if 'z' in faces: s.rect((x1,y0,z0),(-1,0,0),(0,1,0),x1-x0,y1-y0,*a,px=px)
        if 'Y' in faces: s.rect((x0,y1,z1),(1,0,0),(0,0,-1),x1-x0,z1-z0,*a,px=px)
        if 'y' in faces: s.rect((x0,y0,z0),(1,0,0),(0,0,1),x1-x0,z1-z0,*a,px=px)
polys=lambda g:[q for q in (g.geoms if hasattr(g,'geoms') else [g]) if q.geom_type=='Polygon' and not q.is_empty]
def morceaux(ligne,zones):
    """découpe [0,L] le long d'une ligne selon des polygones : renvoie [(t0,t1,indice ou -1)]"""
    L=ligne.length; B=[0,L]; Z=[]
    for k,g in zones:
        i=ligne.intersection(g)
        for q in (i.geoms if hasattr(i,'geoms') else [i]):
            if q.geom_type!='LineString' or q.length<.4: continue
            a=ligne.project(Point(q.coords[0])); b=ligne.project(Point(q.coords[-1])); a,b=min(a,b),max(a,b); Z.append((a,b,k)); B+=[a,b]
    B=sorted(set(round(x,3) for x in B)); o=[]
    for a,b in zip(B,B[1:]):
        if b-a<.05: continue
        m=(a+b)/2; k=[z[2] for z in Z if z[0]-.02<=m<=z[1]+.02]; k=k[0] if k else -1
        if o and o[-1][2]==k: o[-1]=(o[-1][0],b,k)
        else: o.append((a,b,k))
    return o
