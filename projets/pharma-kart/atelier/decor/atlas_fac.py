# Atlas de la faculté : vitrines et fenêtres du témoin + tableaux CC0 + plaques et écrans
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance
import numpy as np
from faclib import AT
F=lambda n,s: ImageFont.truetype(f'fonts/{n}.ttf',s)
c0,e0=Image.open('atlas_c.png').convert('RGB'),Image.open('atlas_e.png').convert('RGB'); C=Image.new('RGB',(2048,2048),(10,11,13)); E=Image.new('RGB',(2048,2048)); C.paste(c0.crop((0,0,2048,826)),(0,0)); E.paste(e0.crop((0,0,2048,826)),(0,0))
T='../fac/toiles/'
def toile(nom,f,m=.012,lum=1.):
    x,y,w,h=AT[nom]; a=Image.open(T+f+'.jpg').convert('RGB'); W,H=a.size; a=a.crop((int(W*m),int(H*m*2),int(W*(1-m)),int(H*(1-m*2)))); W,H=a.size; r=w/h
    if W/H>r: d=(W-H*r)/2; a=a.crop((int(d),0,int(W-d),H))
    else: d=(H-W/r)/2; a=a.crop((0,int(d),W,int(H-d)))
    a=ImageEnhance.Brightness(a.resize((w,h),Image.LANCZOS)).enhance(lum); C.paste(a,(x,y))
# les tableaux sont des fichiers à part (dossier tableaux), composés au chargement du jeu
def plaque(box,txt,font,col,fond=None,halo=7,esp=2,force=1.,lum=True):
    x,y,w,h=AT[box]; 
    if fond: ImageDraw.Draw(C).rectangle((x,y,x+w,y+h),fill=fond)
    f=F(*font); L=Image.new('L',(w,h)); d=ImageDraw.Draw(L); lg=lambda: sum(d.textlength(c,font=f)+esp for c in txt)-esp
    while lg()>w-46: font=(font[0],font[1]-2); f=F(*font)
    q=(w-lg())/2; b=f.getbbox('H'); yy=(h-(b[3]-b[1]))/2-b[1]
    for c in txt: d.text((q,yy),c,font=f,fill=255); q+=d.textlength(c,font=f)+esp
    a=np.array(L)/255.; g=np.array(L.filter(ImageFilter.GaussianBlur(halo)))/255.; k=np.array(col)
    if lum: E.paste(Image.fromarray(np.clip(a[...,None]*k*force+g[...,None]*k*.3,0,255).astype('uint8')),(x,y))
    z=np.array(C.crop((x,y,x+w,y+h))).astype(float); z=z*(1-a[...,None])+a[...,None]*k; C.paste(Image.fromarray(z.astype('uint8')),(x,y))
OR=(255,205,130); BR=(30,21,12)
for i,t in enumerate(("HALL D’HONNEUR","ESPACE GROMAIRE","CRÊPES","FACULTÉ DE PHARMACIE","HUMA PHARMA","SALLE PARMENTIER","ALEE","CITCOM")):
    if i==1:                                                        # panneau clair, comme dans le vrai hall
        x,y,w,h=AT['pl1']; d=ImageDraw.Draw(C); d.rectangle((x,y,x+w,y+h),fill=(226,224,216)); d.text((x+w/2,y+24),'Galerie',font=F('oswald-600-normal',26),fill=(24,24,26),anchor='mm'); d.text((x+w/2,y+58),'Maurice-Marie JANOT',font=F('oswald-600-normal',30),fill=(24,24,26),anchor='mm'); z=np.asarray(C.crop((x,y,x+w,y+h))).astype(float); E.paste(Image.fromarray((z*.5).astype('uint8')),(x,y))
    elif i==2: plaque('pl2','Crêpes & Potions',('playfair-display-700-italic',56),(255,190,110),(24,12,8),9,1)
    else: plaque(f'pl{i}',t,('playfair-display-900-normal',46),OR,BR,5,5,.8)
plaque('ecr0','PHARMA KART',('orbitron-900-normal',92),(190,255,225),(3,5,6),12,12); plaque('ecr1','GRAND PRIX DE LA FACULTÉ',('orbitron-800-normal',52),(190,255,225),(3,5,6),10,6)
for k in range(2):
    x,y,w,h=AT[f'ecr{k}']; e=np.array(E.crop((x,y,x+w,y+h))).astype(float)+np.array((2,16,12)); m=np.ones((h,w,1)); m[::4]*=.45; m[:,::4]*=.45; E.paste(Image.fromarray(np.clip(e*m,0,255).astype('uint8')),(x,y))
# livres : quatre rangées de reliures
import random
def livres(box,g,neuf=False):
    q=random.Random(g); x0,y0,w,h=AT[box]; D=ImageDraw.Draw(C); De=ImageDraw.Draw(E); D.rectangle((x0,y0,x0+w,y0+h),fill=(14,8,5)); R=h/5
    N8=8 if neuf else 5; R=h/N8
    PAL=[(196,190,178),(176,40,36),(40,78,130),(214,208,198),(48,122,96),(222,170,52),(120,52,104),(60,64,72),(206,96,44),(120,170,186),(230,226,214),(30,44,84),(150,30,60)] if neuf else [(92,30,22),(38,52,38),(30,38,62),(110,74,34),(70,44,28),(128,104,72),(54,22,30),(26,58,60),(140,120,92),(84,60,20),(48,48,52),(120,48,26)]
    for r in range(N8):
        yb=y0+(r+1)*R-7; D.rectangle((x0,yb,x0+w,yb+7),fill=(122,78,40) if neuf else (52,30,16)); D.rectangle((x0,yb,x0+w,yb+1),fill=(168,116,64) if neuf else (92,58,34)); x=x0+2
        while x<x0+w-8:
            if q.random()<.05: x+=q.randint(8,26); continue
            serie=q.choice((1,1,1,2,3)) if neuf else q.randint(1,6); bw=q.randint(5,12) if neuf else q.randint(8,19); bh=int((R-10)*q.uniform(.72,.98)); c=q.choice(PAL); f=q.uniform(.75,1.2); c=tuple(int(min(255,v*f)) for v in c); pl=q.random()<.10
            for s in range(serie):
                if x+bw>x0+w-2: break
                D.rectangle((x,yb-bh,x+bw-1,yb-1),fill=c); D.line((x,yb-bh,x,yb-1),fill=tuple(int(v*.45) for v in c)); D.line((x+2,yb-bh,x+2,yb-1),fill=tuple(int(min(255,v*1.35)) for v in c)); D.line((x+bw-1,yb-bh,x+bw-1,yb-1),fill=tuple(int(v*.55) for v in c)); o=(186,150,78) if q.random()<.75 else (200,196,184)
                if neuf:
                    if q.random()<.75: D.rectangle((x,yb-9,x+bw-1,yb-3),fill=(226,112,40))
                    if bw>6: D.line((x+bw//2,yb-int(bh*.85),x+bw//2,yb-int(bh*.42)),fill=(250,246,236) if sum(c)<420 else (40,36,34))
                    x+=bw; continue
                for t in(.12,.18,.80,.86): yy=yb-int(bh*t); D.line((x+1,yy,x+bw-2,yy),fill=o)
                if bw>10: D.rectangle((x+3,yb-int(bh*.68),x+bw-4,yb-int(bh*.52)),fill=tuple(int(v*.8) for v in o) if q.random()<.4 else (24,16,12)); D.line((x+4,yb-int(bh*.60),x+bw-5,yb-int(bh*.60)),fill=o)
                x+=bw
    z=np.asarray(C.crop((x0,y0,x0+w,y0+h))).astype(float); E.paste(Image.fromarray(np.clip(z*np.array((.85,.58,.34))*.55,0,255).astype('uint8')),(x0,y0))
livres('livres',5); livres('livres2',12,True)
for i,t in enumerate(("AMPHITHÉÂTRE GUIGNARD","AMPHITHÉÂTRE MOISSAN","AMPHITHÉÂTRE BUSSY","SCOLARITÉ","SALLE VAUQUELIN","SALLE HOUËL","ACCUEIL","AMPHITHÉÂTRE BOURQUELOT")): plaque(f'pl{8+i}',t,('playfair-display-900-normal',44),OR,BR,5,4,.8)
plaque('self','RESTAURANT UNIVERSITAIRE',('oswald-600-normal',56),(255,238,205),(14,62,48),4,6,.9); plaque('bibl','BIBLIOTHÈQUE',('playfair-display-900-normal',58),OR,(34,16,10),6,12,.9); plaque('saut','SORTIE RAPIDE > COUR D’HONNEUR',('orbitron-800-normal',34),(255,140,60),(18,6,3),8,3)
# étages (le grand escalier dessert l'entresol, puis les étages 1 à 3 avant la bibliothèque, au 4e) et affiches du self
CE=[(120,190,255),(190,120,255),(255,140,70),(255,205,110)]
for i,(a,b) in enumerate((('E',''),('1','er'),('2','e'),('3','e'))):
    x,y,w,h=AT[f'et{i+1}']; plaque(f'et{i+1}',a+(' ' if b else ''),('oswald-600-normal',84),CE[i],(12,12,16),8,0,1.)
    for I in(E,C): d=ImageDraw.Draw(I); d.text((x+w-30,y+34),b,font=F('oswald-600-normal',30),fill=CE[i],anchor='mm') if b else d.text((x+w/2,y+h-17),'ENTRESOL',font=F('oswald-600-normal',17),fill=CE[i],anchor='mm')
    ImageDraw.Draw(E).rectangle((x+3,y+3,x+w-4,y+h-4),outline=CE[i],width=3)
M=[("PLAT DU JOUR",("Magnésium","poêlé, purée","de potassium"),(214,92,40)),("LE COIN SALADE",("Fibres 25 g","sans ordonnance"),(70,140,62)),("DESSERTS",("Crème","anglaise,","ou pommade ?"),(160,60,96)),("CAFÉ",("Caféine 80 mg","1 à 3 prises","par matinée"),(92,58,36))]
for i,(t,l,c) in enumerate(M):
    x,y,w,h=AT[f'menu{i}']; D=ImageDraw.Draw(C); D.rectangle((x,y,x+w,y+h),fill=(238,230,212)); D.rectangle((x,y,x+w,y+74),fill=c); f=F('oswald-600-normal',30); D.text((x+w/2,y+37),t,font=f,fill=(255,248,232),anchor='mm'); g=F('playfair-display-700-italic',27)
    for j,s in enumerate(l): D.text((x+w/2,y+118+j*36),s,font=g,fill=(44,34,28),anchor='mm')
    D.line((x+60,y+232,x+w-60,y+232),fill=c,width=4); D.text((x+w/2,y+254),'CROUS DE PHARMACIE' if i<3 else 'EFFET : IMMÉDIAT',font=F('oswald-600-normal',15),fill=(90,76,64),anchor='mm'); z=np.asarray(C.crop((x,y,x+w,y+h))).astype(float); E.paste(Image.fromarray((z*.42).astype('uint8')),(x,y))
C.save('atlasf_c.png'); E.save('atlasf_e.png')
