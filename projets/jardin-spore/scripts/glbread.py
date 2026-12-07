import struct,json,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,path):
        b=open(path,'rb').read();off=12;s.j=None
        while off<len(b):
            cl,ct=struct.unpack('<II',b[off:off+8])
            if ct==0x4E4F534A:s.j=json.loads(b[off+8:off+8+cl])
            elif ct==0x004E4942:s.bin=memoryview(b)[off+8:off+8+cl]
            off+=8+cl
    def acc(s,i):
        a=s.j['accessors'][i];bv=s.j['bufferViews'][a['bufferView']]
        dt=CT[a['componentType']];n=NC[a['type']];st=bv.get('byteStride')
        o=bv.get('byteOffset',0)+a.get('byteOffset',0);cnt=a['count']
        if st and st!=dt().itemsize*n:
            raw=np.frombuffer(s.bin,dtype=np.uint8,count=st*cnt,offset=o).reshape(cnt,st)
            return np.frombuffer(raw[:,:dt().itemsize*n].tobytes(),dtype=dt).reshape(cnt,n)
        return np.frombuffer(s.bin,dtype=dt,count=cnt*n,offset=o).reshape(cnt,n)
    def mesh(s,mi):
        p=s.j['meshes'][mi]['primitives'][0]
        d={k:s.acc(v) for k,v in p['attributes'].items()}
        d['idx']=s.acc(p['indices']).reshape(-1,3) if 'indices' in p else None
        return d
