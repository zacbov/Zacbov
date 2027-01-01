import sys
from PIL import Image
n=sys.argv[2:]; c=2; w,h=960,540; W=Image.new('RGB',(c*w,((len(n)+1)//c)*h))
for i,f in enumerate(n): W.paste(Image.open('/home/pilote/'+f+'.png').resize((w,h)),(i%c*w,i//c*h))
W.save(sys.argv[1])
