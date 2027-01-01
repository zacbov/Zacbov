# Range les cartes de lumière cuites (soleil et indirect) en webp dans res/
import numpy as np, os; from PIL import Image
R=os.path.dirname(os.path.abspath(__file__))+'/../res/'; S=4096
a=np.fromfile('/home/pilote/soleil.bin',np.uint8).reshape(S,S,2).astype(np.float32); v,c=a[...,0],a[...,1]; ok=c>20; v=np.where(ok,v/np.maximum(c,1)*255,0); print('couverture',ok.mean().round(3))
for _ in range(5):  # les bords débordent dans les marges
    s=np.zeros_like(v); n=np.zeros_like(v)
    for dy,dx in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)): s+=np.roll(v*ok,(dy,dx),(0,1)); n+=np.roll(ok,(dy,dx),(0,1))
    m=(~ok)&(n>0); v[m]=s[m]/n[m]; ok|=m
Image.fromarray(np.uint8(np.clip(v,0,255))).convert('RGB').save(R+'carte_s.webp',quality=82,method=6); Image.open('/tmp/w/carte_i.ppm').save(R+'carte_i.webp',quality=90,method=6); print({f:os.path.getsize(R+f)//1024 for f in ('carte_s.webp','carte_i.webp')})
