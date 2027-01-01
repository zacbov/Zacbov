# Prépare textures, ciel et sons dans res/ (sources : voir SOURCES.md)
import numpy as np, os, glob, subprocess, json
from PIL import Image
import OpenEXR
W='/tmp/w/'; R='/home/claude/front/res/'
# nom du jeu : (id Poly Haven, taille couleur, taille normale)
M={'moellon':('castle_wall_slates',1024,1024),'pierre':('old_stone_wall',1024,1024),'crepi':('plaster_stone_wall_01',1024,1024),'taille':('old_sandstone_02',512,512),
'ardoise':('grey_roof_tiles_02',1024,768),'tuile':('clay_roof_tiles_02',1024,768),'pave':('cobblestone_floor_01',1024,1024),'boue':('brown_mud_03',1024,1024),'herbe':('forrest_ground_01',1024,1024),
'gravats':('brown_mud_rocks_01',1024,1024),'bois':('weathered_planks',1024,768),'boisclair':('brown_planks_09',768,512),'plancher':('old_wood_floor',768,512),'jute':('hessian_230',512,512),
'tole':('green_metal_rust',768,512),'rouille':('rusty_metal_02',512,512),'ecorce':('bark_brown_02',512,512),'brique':('red_brick_plaster_patch_02',1024,768),'platre':('damaged_plaster',1024,768)}
tot=0; moy={}
for k,(i,a,b) in M.items():
    def f(*s):
        for x in s:
            g=[y for y in glob.glob(W+'tx/'+i+'_*') if os.path.basename(y)[len(i):].startswith('_'+x.strip('_'))]
            if g: return Image.open(sorted(g)[0])
    d=f('_diff','_col').convert('RGB').resize((a,a),Image.LANCZOS)
    if k=='taille':
        q=np.asarray(d,dtype=np.float32); g=q.mean(2,keepdims=True); d=Image.fromarray(np.clip((g+(q-g)*.28)*np.array([1.12,1.08,1.0])*1.12,0,255).astype('uint8'))
    d.save(R+k+'_c.webp',quality=76,method=6)
    l=(np.asarray(d,dtype=np.float32)/255)**2.2; moy[k]=[round(float(v),4) for v in l.mean((0,1))]
    f('nor_gl').convert('RGB').resize((b,b),Image.LANCZOS).save(R+k+'_n.webp',quality=82,method=6)
    r=f('_rough'); r=(np.asarray(r.convert('I;16') if r.mode.startswith('I') else r.convert('L')).astype(np.float32)); r=r/(65535 if r.max()>255 else 255)
    Image.fromarray((r*255).astype('uint8')).resize((512,512)).save(R+k+'_r.webp',quality=70,method=6)
n=[y for y in glob.glob(W+'tx/rough_linen_nor_gl*')][0]; Image.open(n).convert('RGB').resize((512,512)).save(R+'drap_n.webp',quality=82)
json.dump(moy,open(R+'moyennes.json','w')); print(moy)
# ciel : hémisphère haut, racine carrée / 8
c=OpenEXR.File(W+'sky.exr').channels(); print({k:v.pixels.shape for k,v in c.items()})
k=list(c)[0]; a=c[k].pixels if len(c)==1 else np.stack([[v for q,v in c.items() if q.endswith(x)][0].pixels for x in 'RGB'],-1)
a=np.asarray(a,dtype=np.float32)[...,:3]; h=a.shape[0]//2; l=a.sum(-1); i=np.unravel_index(l.argmax(),l.shape); print(a.shape,'soleil elev',90-i[0]/a.shape[0]*180,'u',i[1]/a.shape[1],a.max(), 'moy haut',a[:h].mean((0,1)),np.percentile(a[:h],[50,90,99]))
s=a[:h+8]; e=np.sqrt(np.clip(s/8,0,1)); im=Image.fromarray((e*255+.5).astype('uint8')).resize((2048,int(2048*s.shape[0]/s.shape[1])),Image.BICUBIC); im.save(R+'ciel.webp',quality=90,method=6); print(im.size)
