# Sols : découpe, et place de chaque dalle dans la carte de lumière (3072 x 2048)
# haut de la carte : tout ce qui se voit d'en haut, en projection ; bas : dalles superposées (rampes, volées, étages), rangées une par une
import sys,os; sys.path.insert(0,'../fac'); import plan_fac as PF
PACK=os.environ.get('PACK','D')
# paquet : (largeur, hauteur de la carte de lumière, hauteur de la projection, emprise en pixels du plan)
LW,LH,LP,(FX0,FY0,FX1,FY1)={'D':(3072,2304,1944,(1230,440,3380,1800)),'E':(2560,2048,1936,(2560,980,4120,2160)),'F':(3072,2304,1808,(880,880,3020,2140))}[PACK]; E=LW/(FX1-FX0)
def dalles(S):
    O=[]
    for t,x0,y0,x1,y1,h0,h1,a in PF.decoupe([s[:8] for s in S if not s[8]]): O.append(dict(t=t,r=(x0,y0,x1,y1),h=(h0,h1),axe=a,uv=((x0-FX0)*E,(y0-FY0)*LP/(FY1-FY0),(x1-FX0)*E,(y1-FY0)*LP/(FY1-FY0)),p=0))
    Q=sorted([s for s in S if s[8]],key=lambda s:-(s[4]-s[2])); x,y,hl=6,LP+8,0
    for t,x0,y0,x1,y1,h0,h1,a,_ in Q:
        w,h=(x1-x0)*E,(y1-y0)*E
        if x+w+6>LW: x=6; y+=hl+10; hl=0
        assert y+h+4<LH,'carte de lumière trop petite'; O.append(dict(t=t,r=(x0,y0,x1,y1),h=(h0,h1),axe=a,uv=(x,y,x+w,y+h),p=1)); x+=w+10; hl=max(hl,h)
    return O
