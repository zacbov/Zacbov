import json,gzip,struct,numpy as np
S='/tmp/claude-0/s/242061180331/scratchpad/'
def lire(p):
    b=open(p,'rb').read()
    if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
    n=struct.unpack('<I',b[:4])[0]; h=json.loads(b[4:4+n]); return b,h,4+n
def maille(b,h,o,m):
    p=np.frombuffer(b,np.uint16,m['n']*4,o+m['p']).reshape(-1,4)[:,:3]/65535.*m['s']+np.array(m['o'])
    dt=np.uint16 if m['iw']==16 else np.uint32
    i=np.frombuffer(b,dt,m['t']*3,o+m['i']).reshape(-1,3).astype(int)
    return p,i
