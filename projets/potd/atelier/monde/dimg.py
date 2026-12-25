import numpy as np,sys
from PIL import Image,ImageDraw
Z=np.load('nav.npz'); h,c,vu,ci,cj,deb,BL=[Z[k] for k in('h','c','vu','ci','cj','deb','BL')]; Y=np.load('nav3.npz'); D=Y['D'];vc=Y['vc']
def carte(x0,y0,x1,y1,a0,a1,k=6):
    im=np.full((1330,2430,3),20,np.uint8); s=(h>=a0)&(h<=a1); 
    x=ci[c];y=cj[c]; m=s&(vu==0); im[y[m],x[m]]=(120,40,40); m=s&(vu>0)&~BL; g=(D/8).clip(0,1); g=np.where(D*.0886>=.25,.55+.45*g,.25); 
    im[y[m],x[m]]=np.c_[g[m]*60,g[m]*230,g[m]*90]; m=s&(vc>0); im[y[m],x[m],2]=240; m=s&BL; im[y[m],x[m]]=(230,200,40)
    a=Image.fromarray(im[int(y0)//2:int(y1)//2,int(x0)//2:int(x1)//2]); return a.resize((a.width*k,a.height*k),0)
def planche(L,out,W=1700):
    ims=[carte(*a) for a in L]; x=y=mh=0;pos=[]
    for i in ims:
        if x+i.width>W: x=0;y+=mh+10;mh=0
        pos.append((x,y)); x+=i.width+10; mh=max(mh,i.height)
    o=Image.new('RGB',(W,y+mh),'white'); d=ImageDraw.Draw(o)
    for i,p,a in zip(ims,pos,L): o.paste(i,p); d.text((p[0]+4,p[1]+4),str(a),fill=(255,255,255))
    o.save(out); print(o.size)
if __name__=='__main__':
    planche([(2400,1400,2600,1740,-4,0.3),(3200,2220,3380,2450,-4,.3),(3860,2310,4040,2450,15,19.2),(480,280,620,360,-.2,.3),(400,250,500,340,-.2,4),(3330,1640,3480,1750,7,11.6),(2550,2080,2840,2230,7.5,7.8),(2150,570,2370,730,-4,-3.6),(2880,910,2960,990,0,4)],'/tmp/claude-0/s/242061180331/scratchpad/z.jpg')
