import sys; from coupe import *
from PIL import ImageDraw
def planche(L,fic,r=70,s=3.2,nc=5):
    n=int(2*r*s); im=Image.new('RGB',(nc*(n+6),((len(L)+nc-1)//nc)*(n+6)),'black')
    for k,(l,x,y) in enumerate(L): coupe(l,x-r,y-r,x+r,y+r,s,'/tmp/_q.png'); q=Image.open('/tmp/_q.png'); d=ImageDraw.Draw(q); d.text((4,4),f'{l} {x} {y}',fill=(200,0,200)); d.line([(n/2-6,n/2),(n/2+6,n/2)],fill=(255,0,255)); im.paste(q,((k%nc)*(n+6),(k//nc)*(n+6)))
    im.save(fic)
if __name__=='__main__': planche([(a.split(':')[0],int(a.split(':')[1]),int(a.split(':')[2])) for a in sys.argv[2:]],sys.argv[1])
