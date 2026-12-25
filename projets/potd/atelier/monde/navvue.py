# carte praticable d'un secteur : vert = atteint, rouge = praticable mais isolé, gris clair = case trop étroite ; navvue.py x0 y0 x1 y1 hmin hmax ech fichier
import sys; from nav3 import *
from PIL import Image,ImageDraw
x0,y0,x1,y1,h0,h1,s=[float(v) for v in sys.argv[1:8]]; vc=corps(R,G,D,noeud(3700,1600,0),.21/m) if False else vu
X=(ci[c]+.5)*2;Y=(cj[c]+.5)*2; k=(X>x0)&(X<x1)&(Y>y0)&(Y<y1)&(h>h0)&(h<h1)
im=Image.new('RGB',(int((x1-x0)*s),int((y1-y0)*s)),(30,30,40)); d=ImageDraw.Draw(im)
for i in np.nonzero(k)[0]:
    a,b=(X[i]-1-x0)*s,(Y[i]-1-y0)*s; w=D[i]*m; g=min(1,(h[i]-h0)/(h1-h0)); col=((60,int(120+120*g),70) if w>.21 else (170,170,90)) if vu[i] else (200,60,50); d.rectangle([a,b,a+2*s,b+2*s],fill=col)
for a in range(int(x0//100+1)*100,int(x1),100): d.line([(a-x0)*s,0,(a-x0)*s,8],fill='white'); d.text(((a-x0)*s+2,2),str(a),fill='white')
for a in range(int(y0//100+1)*100,int(y1),100): d.line([0,(a-y0)*s,8,(a-y0)*s],fill='white'); d.text((10,(a-y0)*s-6),str(a),fill='white')
im.save(sys.argv[8])
