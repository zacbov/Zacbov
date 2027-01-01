import json,numpy as np,io
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,p):
        b=open(p,'rb').read(); n=int.from_bytes(b[12:16],'little'); s.g=json.loads(b[20:20+n]); s.b=b[28+n:]
    def acc(s,i):
        a=s.g['accessors'][i]; v=s.g['bufferViews'][a['bufferView']]; d=CT[a['componentType']]; n=NC[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',0); z=np.dtype(d).itemsize*n
        if st and st!=z: r=np.stack([np.frombuffer(s.b,d,n,o+k*st) for k in range(a['count'])])
        else: r=np.frombuffer(s.b,d,a['count']*n,o).reshape(-1,n)
        return r.astype(np.float64)/np.iinfo(d).max if a.get('normalized') else r
    def img(s,t):
        i=s.g['images'][s.g['textures'][t]['source']]; v=s.g['bufferViews'][i['bufferView']]; o=v.get('byteOffset',0); return Image.open(io.BytesIO(s.b[o:o+v['byteLength']]))
    def parts(s):
        out=[]
        def M(n):
            if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
            T=np.eye(4); T[:3,3]=n.get('translation',[0,0,0]); x,y,z,w=n.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); T[:3,:3]=R*np.array(n.get('scale',[1,1,1])); return T
        def go(i,P,path):
            n=s.g['nodes'][i]; W=P@M(n); path=path+[n.get('name','')]
            if 'mesh' in n:
                for p in s.g['meshes'][n['mesh']]['primitives']:
                    a=p['attributes']; q=s.acc(a['POSITION'])@W[:3,:3].T+W[:3,3]; m=np.linalg.inv(W[:3,:3]).T; N=s.acc(a['NORMAL'])@m.T if 'NORMAL' in a else None
                    if N is not None: N=N/np.maximum(1e-9,np.linalg.norm(N,axis=1,keepdims=True))
                    I=s.acc(p['indices']).ravel().astype(int) if 'indices' in p else np.arange(len(q)); 
                    if np.linalg.det(W[:3,:3])<0: I=I.reshape(-1,3)[:,::-1].ravel()
                    out.append(dict(nom='/'.join(path[-3:]),P=q,N=N,U=s.acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None,I=I,m=p.get('material',0)))
            for c in n.get('children',[]): go(c,W,path)
        for r in s.g['scenes'][s.g.get('scene',0)]['nodes']: go(r,np.eye(4),[])
        return out
