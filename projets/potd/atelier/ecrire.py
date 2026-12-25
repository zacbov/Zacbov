import json,gzip,struct,sys,pickle,numpy as np
S='/tmp/claude-0/s/242061180331/scratchpad/'
def ecrire(H,corps,p,niv=9):
    j=json.dumps(H,separators=(',',':')).encode(); j+=b' '*(-(len(j)+4)%4); d=struct.pack('<I',len(j))+j+bytes(corps); g=gzip.compress(d,niv); open(p,'wb').write(g); print(p,len(d)/1e6,'->',len(g)/1e6,'Mo'); return g
