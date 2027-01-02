# Range les cartes de lumière cuites (soleil et indirect, faces et sol) en webp dans res/
import numpy as np, os; from PIL import Image
Image.MAX_IMAGE_PIXELS=None; R=os.path.dirname(os.path.abspath(__file__))+'/../res/'; W=4096
for nom in ('carte','lsol'):
    a=np.fromfile('/home/pilote/'+nom+'.bin',np.uint8).reshape(-1,W,2).astype(np.float32); v,c=a[...,0],a[...,1]; ok=c>20; v=np.where(ok,v/np.maximum(c,1)*255,0); print(nom,'couverture',ok.mean().round(3))
    for _ in range(5):  # les bords débordent dans les marges
        s=np.zeros_like(v); n=np.zeros_like(v)
        for dy,dx in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)): s+=np.roll(v*ok,(dy,dx),(0,1)); n+=np.roll(ok,(dy,dx),(0,1))
        m=(~ok)&(n>0); v[m]=s[m]/n[m]; ok|=m
    Image.fromarray(np.uint8(np.clip(v,0,255))).convert('RGB').save(R+nom+'_s.webp',quality=80,method=6); Image.open('/tmp/w/'+nom+'_i.ppm').save(R+nom+'_i.webp',quality=88,method=6)
print({f:os.path.getsize(R+f)//1024 for f in ('carte_s.webp','carte_i.webp','lsol_s.webp','lsol_i.webp')})
