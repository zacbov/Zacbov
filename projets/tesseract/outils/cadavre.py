# python3 outils/cadavre.py <dossier du pack Quaternius> : fabrique models/cadavre.js (modèle posé, sans chargeur glTF)
import json,struct,base64,io,os,sys,numpy as np
from PIL import Image
P=sys.argv[1]; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
raw=open(P+'/Exports/Godot - UE/Male.glb','rb').read(); n=struct.unpack('<I',raw[12:16])[0]; J=json.loads(raw[20:20+n]); BIN=raw[28+n:]
def acc(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t=np.dtype({5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]); k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride',t.itemsize*k)
    r=np.frombuffer(b''.join(BIN[o+j*s:o+j*s+t.itemsize*k] for j in range(a['count'])),t).reshape(a['count'],k).astype(float)
    return r/{1:255,2:65535}[t.itemsize] if a.get('normalized') else r
N=J['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def local(x):
    if 'matrix' in x: return np.array(x['matrix']).reshape(4,4).T
    qx,qy,qz,w=x.get('rotation',[0,0,0,1]); M=np.eye(4)
    M[:3,:3]=np.array([[1-2*(qy*qy+qz*qz),2*(qx*qy-qz*w),2*(qx*qz+qy*w)],[2*(qx*qy+qz*w),1-2*(qx*qx+qz*qz),2*(qy*qz-qx*w)],[2*(qx*qz-qy*w),2*(qy*qz+qx*w),1-2*(qx*qx+qy*qy)]])@np.diag(x.get('scale',[1,1,1])); M[:3,3]=x.get('translation',[0,0,0]); return M
def monde(i): return (monde(par[i]) if i in par else np.eye(4))@local(N[i])
W={i:monde(i) for i in range(len(N))}
ID={x.get('name'):i for i,x in enumerate(N)}
def desc(i): return [i]+[d for c in N[i].get('children',[]) for d in desc(c)]
def viser(os_,enfant,cible):   # oriente un os (espace modèle : y vers la tête, z vers l'avant, x à gauche)
    i=ID[os_]; p=W[i][:3,3]; a=W[ID[enfant]][:3,3]-p; a/=np.linalg.norm(a); b=np.array(cible,float); b/=np.linalg.norm(b)
    v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); R=np.eye(3)+K+K@K/(1+c)
    M=np.eye(4); M[:3,:3]=R; M[:3,3]=p-R@p
    for d in desc(i): W[d]=M@W[d]
# POSE : changer ces directions pour changer la position du corps
for o,e,c in [('neck_01','Head',(.3,1,0)),('upperarm_l','lowerarm_l',(.8,-.55,0)),('lowerarm_l','hand_l',(.3,-.95,.1)),
  ('upperarm_r','lowerarm_r',(-.85,.45,0)),('lowerarm_r','hand_r',(-.2,.98,0)),('thigh_l','calf_l',(.14,-1,0)),('calf_l','foot_l',(.05,-1,-.05)),
  ('thigh_r','calf_r',(-.4,-.9,.22)),('calf_r','foot_r',(.25,-.95,-.2))]: viser(o,e,c)
S=J['skins'][0]; ids=S['joints']; IBM=acc(S['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
SK=np.array([W[j]@IBM[k] for k,j in enumerate(ids)]); noms=[N[j]['name'] for j in ids]
pos,nor,uv,groupes=[],[],[],[[],[],[],[]]; base=0
for m in J['meshes']:
    for q in m['primitives']:
        A=q['attributes']; v=acc(A['POSITION']); nv=acc(A['NORMAL']); jo=acc(A['JOINTS_0']).astype(int); we=acc(A['WEIGHTS_0'])
        M=(SK[jo]*we[:,:,None,None]).sum(1); p=np.einsum('nij,nj->ni',M,np.c_[v,np.ones(len(v))])[:,:3]; nn=np.einsum('nij,nj->ni',M[:,:3,:3],nv); nn/=np.linalg.norm(nn,axis=1)[:,None]
        nom=J['materials'][q['material']]['name']; dom=[noms[jo[i,we[i].argmax()]] for i in range(len(v))]
        tri=acc(q['indices']).astype(int).reshape(-1,3)
        for t in tri:
            d=dom[t[0]]
            g=3 if 'Hair' in nom or 'Eyes' in nom else 0 if d in('Head','neck_01') or d.startswith(('hand','index','middle','ring','pinky','thumb')) else 2 if d.startswith(('foot','ball')) else 1
            groupes[g]+=list(t+base)
        habit=np.array([('Hair' not in nom) and not (d in('Head','neck_01') or d.startswith(('hand','index','middle','ring','pinky','thumb'))) for d in dom])
        p[habit]+=nn[habit]*0.012
        pos.append(p); nor.append(nn); uv.append(acc(A['TEXCOORD_0'])); base+=len(v)
pos,nor,uv=map(np.vstack,(pos,nor,uv))
R=np.array([[1,0,0],[0,0,1],[0,-1,0]]); pos=pos@R.T; nor=nor@R.T      # couché sur le dos, tête vers -z
pos[:,1]-=np.percentile(pos[:,1],2); pos[:,2]-=(pos[:,2].max()+pos[:,2].min())/2
b=lambda a,t:base64.b64encode(a.astype(t).tobytes()).decode()
im=Image.open(P+'/Exports/Textures/T_Human_Male_BaseColor.png').convert('RGB').resize((1024,1024)); o=io.BytesIO(); im.save(o,'JPEG',quality=82)
idx=np.array([i for g in groupes for i in g])
open(D+'/models/cadavre.js','w').write("const MODELE="+json.dumps(dict(p=b(pos,'<f4'),n=b(nor,'<f4'),u=b(uv,'<f4'),i=b(idx,'<u2'),g=[len(g) for g in groupes],peau='data:image/jpeg;base64,'+base64.b64encode(o.getvalue()).decode()))+";\n")
print(len(pos),[len(g)//3 for g in groupes],np.ptp(pos,axis=0).round(2))
