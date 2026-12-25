import sys,pickle
from PIL import Image,ImageDraw
P,PORTES,A,W=pickle.load(open('reseau.pkl','rb')); I=[]
for a in sys.argv[1:]:
    l,x,y=a.split(','); x=int(x);y=int(y); r=110
    im=Image.open(f'../../p3/plan_{l}.png').convert('RGB'); s=im.size[0]/4860; c=im.crop((int((x-r)*s),int((y-r)*s),int((x+r)*s),int((y+r)*s))).resize((620,620),Image.LANCZOS); d=ImageDraw.Draw(c)
    for p in PORTES:
        if p['l']==l and abs(p['ax'][0]-x)<r and abs(p['ax'][1]-y)<r:
            q=((p['ax'][0]-x+r)*620/2/r,(p['ax'][1]-y+r)*620/2/r); d.ellipse((q[0]-4,q[1]-4,q[0]+4,q[1]+4),fill=(255,0,0)); d.text((q[0]+6,q[1]),str(p['n']),fill=(200,0,0))
    d.text((5,5),a,fill=(0,0,255)); I.append(c)
o=Image.new('RGB',(620*min(3,len(I)),620*((len(I)+2)//3)))
for i,c in enumerate(I): o.paste(c,(620*(i%3),620*(i//3)))
o.save('../../at/c1.png')
