# après heros2 : chaque fenêtre doit donner dehors. Façade non percée devant elle : on la perce. Mur, autre salle : on rebouche.
import pickle
from base import *
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh
K=pickle.load(open('bat3.pkl','rb')); D=K['D']; Q=pickle.load(open('her2.pkl','rb'))['M']; F=D.F; FP=K['FENP']
def scene():
    V=[];T=[];n=0; own=[]
    for k,f in enumerate(F):
        if f[3]==VITRE: continue
        V.append(f[1]);T.append(f[2]+n);n+=len(f[1])
    for d in Q:
        if d['mat'] in('feuille','ecorce','metal','verre','verriere'): continue
        V.append(d['p'].astype(np.float32));T.append(d['i']+n);n+=len(d['p'])
    V=np.vstack(V).astype(np.float32);T=np.vstack(T).astype(np.int32); S=rtcore_scene.EmbreeScene(); m=TriangleMesh(scene=S,vertices=V,indices=T); return S,(V,T,m)
def libre(S,O,u,w,h,n,dep): P=[O+u*w*a+[0,h*b,0]+n*dep for a in(-.3,0,.3) for b in(.25,.5,.75)]; r=S.run(np.array(P,np.float32),np.tile(n,(9,1)).astype(np.float32),query='DISTANCE'); return float(np.sort(r)[2])       # au moins sept rayons sur neuf doivent passer
from maille import Mail
from photos import uv
M2=[]; perce=bouche=depoli=0
for passe in(0,1):
    S,_k=scene(); EXTE={l:unary_union([p['g'] for p in K['PO'] if p['l']==l and p['ext']]).buffer(2) for l in ALT}; IN={l:unary_union([p['g'] for p in K['PO'] if p['l']==l and not p['ext']]+([K['HM'][l]] if l in K['HM'] and l!='ssol1' else [])) for l in ALT}
    BB=[(f[1].min(0),f[1].max(0)) for f in F]; lo=np.array([b[0] for b in BB]);hi=np.array([b[1] for b in BB]); mort=set(); neuf=[]; oter=[]
    for i,(f,z,O,u,w,h) in enumerate(FP):
        O=np.array(O,float);u=np.array(u,float); n=np.array([-f['n'][0],0,-f['n'][1]],float); n/=np.linalg.norm(n); l=f['l']
        if libre(S,O,u,w,h,n,.03)>=2.2: continue
        if passe==1 and l in('rdc','e1','e2','e3','e4') and 4185<O[0]/U+OX<4225 and 900<O[2]/U+OZ<2260:      # derrière les façades de la cour : verre dépoli plutôt qu'une vue sur l'envers du mur
            uu=u if np.dot(np.cross(u,[0,1,0]),n)<0 else -u; m=Mail('cour','fenetre_depolie'); m.repere(O,uu,-n); m.quad('vitrail',(-w/2,0,.0),(w,0,0),(0,h,0),(255,255,255),uv('verre_jour'),150); m.croisee((-w/2,w/2,0,h,0),.005,(150,130,104),3,4,'bois',.04); M2+=m.sortie(); oter.append(i); depoli+=1; continue
        dep=None if passe==1 else next((d for d in(.25,.4,.6,.8,1.0) if libre(S,O,u,w,h,n,d)>=3.),None); c=O+n*(dep or 1)
        q=Point(c[0]/U+OX,c[2]/U+OZ); q2=Point((O+n*1.3)[0]/U+OX,(O+n*1.3)[2]/U+OZ); int_=IN[l].buffer(3).contains(q2) and not EXTE[l].contains(q2)
        if dep and not int_:       # percer ce qui se trouve entre la vitre et l'air libre
            A=O-u*w/2; B=O+u*w/2+[0,h,0]+n*dep; a,b=np.minimum(A,B)-.002,np.maximum(A,B)+.002
            for k in np.nonzero(((lo<b)&(hi>a)).all(1))[0]:
                g=F[k]
                if k in mort or g[7] not in(l,) and g[6]>=0: continue
                v=g[1]; s=(v-O)@u; y=v[:,1]-O[1]; e=(v-O)@n
                if e.max()<.02: continue
                nn=np.cross(v[g[2][0][1]]-v[g[2][0][0]],v[g[2][0][2]]-v[g[2][0][0]]); nn/=np.linalg.norm(nn)+1e-9
                if g[3]==VITRE: mort.add(k); continue
                if abs(nn@n)<.95 or len(v)!=4:
                    if (s.max()-s.min())<w+.5 and y.max()-y.min()<h+.4 and g[6]==-1 and s.min()>-w/2-.02 and s.max()<w/2+.02 and y.min()>.0 and y.max()<h: mort.add(k)
                    continue
                s0,s1,y0,y1=s.min(),s.max(),y.min(),y.max()
                if s1<=-w/2 or s0>=w/2 or y1<=0 or y0>=h: continue
                mort.add(k); C=O+n*e.mean(); d_=1 if nn@n>0 else -1; uu=u*(1 if np.dot(np.cross(u,[0,1,0]),nn)>0 else -1)
                for p0,p1,r0,r1 in((s0,min(s1,-w/2),y0,y1),(max(s0,w/2),s1,y0,y1),(max(s0,-w/2),min(s1,w/2),y0,min(y1,0)),(max(s0,-w/2),min(s1,w/2),max(y0,h),y1)):
                    if p1-p0<.01 or r1-r0<.01: continue
                    o=C+u*(p0 if uu@u>0 else p1)+[0,r0,0]; cn=D.C[g[0]]; cid=D.carte(o,uu,(0,1,0),p1-p0,r1-r0,cn[5]); neuf.append((cid,np.array([o,o+uu*(p1-p0),o+uu*(p1-p0)+[0,r1-r0,0],o+[0,r1-r0,0]],np.float32),np.array([[0,1,2],[0,2,3]],np.int32),*g[3:]))
            r=(PLAF,(206,202,188),0,z,l); 
            for o,a_,n_ in((A,n,dep),(A+u*w+n*dep,-n,dep)): D.rect(o,a_,(0,1,0),n_,h,*r); neuf.append(D.F.pop())
            D.rect(A,u,n,w,dep,*r); neuf.append(D.F.pop()); D.rect(A+n*dep+[0,h,0],u,-n,w,dep,*r); neuf.append(D.F.pop()); perce+=1
        else:                      # reboucher au nu du mur intérieur
            m=(O[1]+h/2); best=None
            for sg in(-1,1):
                pt=O+u*sg*(w/2+.12)+[0,h/2,0]
                for k in np.nonzero((lo[:,1]<m)&(hi[:,1]>m)&(lo[:,0]<pt[0]+1.3)&(hi[:,0]>pt[0]-1.3)&(lo[:,2]<pt[2]+1.3)&(hi[:,2]>pt[2]-1.3))[0]:
                    g=F[k]
                    if g[6]!=z or g[3]==PLAF or len(g[1])!=4: continue
                    v=g[1]; s=(v-O)@u; e=(v-O)@n; nn=np.cross(v[1]-v[0],v[2]-v[0]); nn/=np.linalg.norm(nn)+1e-9
                    if nn@n>-.95 or not(s.min()-.02<=sg*(w/2+.12)<=s.max()+.02): continue
                    if best is None or abs(e.mean())<abs(best[0]): best=(float(e.mean()),g)
            oter.append(i); bouche+=1
            e_,g=best if best else (-.02,None); mt=g[3:] if g is not None else (MUR,(206,202,188),1,z,l)
            uu=-u if np.dot(np.cross(u,[0,1,0]),n)>0 else u; D.rect(O+n*(e_)-uu*w/2+[0,-.0,0],uu,(0,1,0),w,h,*mt); neuf.append(D.F.pop())
    D.F[:]=[g for k,g in enumerate(F) if k not in mort]+neuf
    for i in oter[::-1]: del FP[i]
    F=D.F

print('fenêtres ouvertes sur dehors',perce,'rebouchées',bouche,'verre dépoli',depoli,'restent',len(FP)); pickle.dump(K,open('bat3.pkl','wb'))
for d in M2: d['photo']=1; d['fant']=np.zeros(len(d['i']),bool)
B_=pickle.load(open('her2.pkl','rb')); B_['M']=[d for d in B_['M'] if not d['nom'].startswith('fenetre_depolie')]+M2; pickle.dump(B_,open('her2.pkl','wb'))
