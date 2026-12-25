# images tirées des photos de Tice : redressées et rangées dans jeu/donnees (les originaux ne sont pas modifiés)
import cv2,numpy as np,glob,json,sys
from PIL import Image,ImageDraw,ImageFont
PH=glob.glob('/mnt/user-data/attachments/*/')[0]; OUT='../jeu/donnees/'; k=2576/1400
def lit(n): return cv2.imread(glob.glob(PH+n+'*')[0])
def droit(im,q,w,h,marge=(0,0,0,0),ech=k):
    """q : coins haut-gauche, haut-droite, bas-droite, bas-gauche ; marge : g,h,d,b (en part du rectangle) à garder autour"""
    g,t,d,b=marge; W=w/(1+g+d);H=h/(1+t+b); dst=np.float32([(g*W,t*H),(g*W+W,t*H),(g*W+W,t*H+H),(g*W,t*H+H)]); M=cv2.getPerspectiveTransform(np.float32(q)*ech,dst*2); r=cv2.warpPerspective(im,M,(w*2,h*2),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); return cv2.resize(r,(w,h),interpolation=cv2.INTER_AREA)
def ecrit(n,im,q=84): cv2.imwrite(OUT+n+'.jpg',im,[cv2.IMWRITE_JPEG_QUALITY,q]); L.append((n,im.shape[1],im.shape[0]))
L=[]; ton=lambda im,g=1.,gm=1.: np.clip(255*(im/255.)**gm*g,0,255).astype(np.uint8)
R=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
# Gromaire (photos de face)
for n,f in(('gromaire_chimiste','5e315536'),('gromaire_zoologie','6642b244'),('gromaire_plantes','b91b2a5e'),('gromaire_alchimiste','563dea92'),('gromaire_apothicaire','98fcf996')):
    im=lit(f); h,w=im.shape[:2]; 
    im=cv2.resize(im,(510,860),interpolation=cv2.INTER_AREA)
    if n=='gromaire_plantes':      # une rampe d'escalier cache le coin bas droit : repris de l'ancienne image de face
        o=cv2.resize(cv2.imread('/tmp/jeu_gris/donnees/gromaire_plantes.jpg'),(510,860)); o=o.astype(float); i_=im.astype(float); z=np.s_[300:620]; o=(o-o[z].mean((0,1)))/o[z].std((0,1))*i_[z].std((0,1))+i_[z].mean((0,1)); mq=np.zeros((860,510),np.float32); cv2.fillPoly(mq,[np.int32([(200,860),(510,652),(510,860)])],1.); mq=cv2.GaussianBlur(mq,(0,0),4)[...,None]; im=np.clip(i_*(1-mq)+o*mq,0,255).astype(np.uint8)
    ecrit(n,im,86)
# vitraux
v=lit('4366caa0'); v=cv2.resize(v,(2576,round(v.shape[0]*2576/v.shape[1]))); ecrit('vitrail_botanique',droit(v,[(1012,30),(1248,718),(42,785),(163,5)],480,740,(0,.235,0,0)),86)
ecrit('vitrail_apothicaires',droit(lit('f3a9f85b'),R(2,62,918,1358),460,640,ech=2576/1400),84)
# peintures de Dufresne, hall des étudiants
h=lit('f1f18213')
for n,q in(('dufresne_1',[(17,62),(279,212),(284,612),(24,710)]),('dufresne_2',[(414,283),(480,312),(481,580),(415,598)]),('dufresne_3',[(1122,212),(1386,52),(1388,702),(1127,620)]),('dufresne_4',[(867,356),(902,340),(903,555),(866,552)])): ecrit(n,droit(h,q,300,420),86)
# salle des actes : mur de la cheminée (deux photos fondues), porte de N. Houel, portraits
a=lit('dd13c937'); b=lit('ae860535'); W,H=1200,760; f=droit(a,[(207,252),(1080,300),(1092,790),(172,800)],W,H).astype(float)
def ds(p): M=cv2.getPerspectiveTransform(np.float32([(207,252),(1080,300),(1092,790),(172,800)]),np.float32([(0,0),(W,0),(W,H),(0,H)])); return cv2.perspectiveTransform(np.float32([p]),M)[0]
# points communs aux deux photos : coins du cadre central, sommets des ovales
pa=np.float32([(545,452),(742,452),(738,681),(537,681),(343,350),(937,370),(340,560),(937,577)]); pb=np.float32([(478,313),(895,313),(908,817),(467,817),(153,200),(1217,200),(127,575),(1230,573)]); M,_=cv2.findHomography(pb*k,ds(pa),0); g=cv2.warpPerspective(b,M,(W,H),flags=cv2.INTER_AREA).astype(float); mk=cv2.warpPerspective(np.full(b.shape[:2],255,np.uint8),M,(W,H)); mk=cv2.GaussianBlur(cv2.erode(mk,np.ones((9,9))),(0,0),6)/255.; mk[int(H*.985):]=0
g=np.clip(255*(g/255.)**.68*1.02,0,255); f=np.clip(255*(f/255.)**1.05*.86,0,255); ecrit('actes_cheminee',(f*(1-mk[...,None])+g*mk[...,None]).astype(np.uint8),84)
c=lit('f7a834b1'); ecrit('actes_porte',ton(droit(c,[(437,338),(830,342),(836,930),(430,930)],420,620),1.05,.85),84)
P=[(292,467,420,619),(845,471,970,623),(a,204,572,271,668),(a,206,458,272,559),(a,1003,591,1070,690),(a,1004,480,1069,578),(a,406,462,472,560),(996,826,1122,931)]; A=np.zeros((364,600,3),np.uint8)
for i,p_ in enumerate(P):
    S_=c if len(p_)==4 else p_[0]; x0,y0,x1,y1=p_[-4:]
    if y1>925: y1=y0+110; q=droit(S_,R(x0,y0,x1,y1),150,130); q=np.vstack([q,cv2.resize(q[-46:],(150,52))])
    else: q=droit(S_,R(x0,y0,x1,y1),150,182)
    A[(i//4)*182:(i//4)*182+182,(i%4)*150:(i%4)*150+150]=ton(q,1.1,.85) if len(p_)==4 else ton(q,.95,1.)
ecrit('actes_portraits',A,84)
# verres dépolis, inscriptions
rg=np.random.default_rng(4); 
for n,c0,c1 in(('verre_nuit',(150,112,62),(205,176,128)),('verre_jour',(150,190,226),(205,232,250))):
    t=np.linspace(0,1,216)[:,None,None]; z=(np.array(c0)[::-1]*(t)+np.array(c1)[::-1]*(1-t))*(.72 if n=='verre_nuit' else .55)*(1+cv2.GaussianBlur(rg.normal(0,1,(216,120)).astype(np.float32),(0,0),14)[...,None]*2.2); ecrit(n,np.clip(z,0,255).astype(np.uint8),88)
F=lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',s)
def texte(n,l,w,h,s,fd,en,ombre=None):
    im=Image.new('RGB',(w,h),fd); a=np.asarray(im).astype(float)+rg.normal(0,4,(h,w,1)); im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)); d=ImageDraw.Draw(im); y=(h-len(l)*s*1.16)/2
    for q in l: x=(w-d.textlength(q,font=F(s)))/2; ombre and d.text((x+1,y+1),q,font=F(s),fill=ombre); d.text((x,y),q,font=F(s),fill=en); y+=s*1.16
    ecrit(n,np.asarray(im)[...,::-1].copy(),90)
texte('insc_moissan',['AMPHITHÉÂTRE HENRI MOISSAN'],400,64,19,(206,190,160),(92,74,52),(236,224,200)); texte('insc_guignard',['AMPHITHÉÂTRE GUIGNARD'],400,64,24,(206,190,160),(92,74,52),(236,224,200)); texte('insc_botanique',['LABORATOIRE','DE BOTANIQUE'],400,90,30,(38,92,96),(226,214,168),(16,40,48))
texte('insc_parmentier',['Parmentier'],160,64,24,(168,28,40),(245,240,236)); texte('insc_etudiants',['Hall des étudiants'],230,64,22,(30,96,72),(245,240,236))
# faïence bleue et blanche des pots
z=np.full((200,400,3),(236,234,226),np.uint8); d=Image.fromarray(z); q=ImageDraw.Draw(d)
for i in range(4):
    for y in(12,22,172,184): q.line([0,y,400,y],fill=(40,62,150),width=3 if y in(12,184) else 1)
    x=50+i*100; q.rectangle([x-40,84,x+40,118],outline=(40,62,150),width=2,fill=(246,244,236)); q.text((x-33,92),['QUINQUINA','THERIACA','OPIUM','BELLADONA'][i],fill=(30,30,60),font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf',12))
    for j in range(26):
        a=rg.uniform(0,6.3); r=rg.uniform(4,40); yy=(52 if j%2 else 146)+r*.42*np.sin(a); xx=x+r*np.cos(a); e=rg.uniform(2,6); q.ellipse([xx-e,yy-e*.6,xx+e,yy+e*.6],fill=[(52,80,170),(92,122,200),(40,60,140)][j%3])
ecrit('faience',np.asarray(d)[...,::-1].copy(),88)
POS=dict(gromaire_zoologie=(0,0),gromaire_chimiste=(512,0),gromaire_plantes=(1024,0),gromaire_alchimiste=(2048,0),gromaire_apothicaire=(2560,0),vitrail_botanique=(3072,0),vitrail_apothicaires=(3554,0),verre_nuit=(3554,642),verre_jour=(3676,642),insc_etudiants=(3798,642),insc_parmentier=(3798,708),actes_cheminee=(2048,864),actes_porte=(3250,864),insc_moissan=(3674,864),insc_guignard=(3674,930),insc_botanique=(3674,996),faience=(3674,1090),actes_portraits=(3256,1486),dufresne_1=(2048,1626),dufresne_2=(2350,1626),dufresne_3=(2652,1626),dufresne_4=(2954,1626))
json.dump({n:[*POS[n],w,h] for n,w,h in L},open('images.json','w')); r=[(n,(*POS[n],POS[n][0]+w,POS[n][1]+h)) for n,w,h in L]
for i,(a_,p) in enumerate(r):
    if p[2]>4096 or p[3]>2048: print('déborde',a_,p)
    for b_,q_ in r[i+1:]:
        if p[0]<q_[2] and p[2]>q_[0] and p[1]<q_[3] and p[3]>q_[1]: print('recouvre',a_,b_,p,q_)
json.dump({n:[*POS[n],w,h] for n,w,h in L},open('images.json','w'))
S=Image.new('RGB',(4096,2048))
for n,w,h_ in L: S.paste(Image.open(OUT+n+'.jpg'),POS[n])
S.resize((2048,1024)).save('/tmp/s.png')
