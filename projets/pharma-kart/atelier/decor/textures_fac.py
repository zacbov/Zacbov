import numpy as np, shutil, os
from PIL import Image,ImageEnhance
from faclib import AT
T='../fac/tx/'; O='../fac/nuit/'
R=lambda f,s=1024: np.asarray(Image.open(T+f+'.jpg').convert('RGB').resize((s,s),Image.LANCZOS),np.float32)/255.
def W(a,f,q=82): Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(O+f+'.webp',quality=q,method=6)
def paire(nom,src,s=1024,contr=1.,teinte=.6,q=80,moy=.62):
    d=R(src+'_diff',s); n=R(src+'_nor_gl',s); a=R(src+'_arm',s); m=d.mean((0,1)); g=d/m; l=g.mean(-1,keepdims=True); c=l*(1-teinte)+g*teinte; c=1+(c-1)*contr; W(np.clip(c*moy,0,1),nom+'_c',q); W(np.dstack([n[...,0],n[...,1],a[...,1]]),nom+'_n',q+6); print(nom,'rugosité',a[...,1].mean().round(2),m.round(2))
paire('platre','painted_plaster_wall',512,1.3,.3); paire('bois','oak_wood_planks',512,1.3,.4); paire('planche','wood_planks',512,1.,.5); paire('dalle','large_grey_tiles',1024,1.,.6); paire('gazon','leafy_grass',1024,1.1,.6); paire('gravier','gravel_floor',512,1.,.3); paire('marbre','marble_01',1024,1.,.5)
for f in('pierre_c','pierre_n','beton_c','beton_n','toit_c','toit_n','ecorce_c','ecorce_n','bruit','ciel','amb_c','amb_n','amb_p','amb_e'): shutil.copy('nuit/'+f+'.webp',O)
for f in('atlasf_c','atlasf_e'): Image.open(f+'.png').save(O+f.replace('f_','_')+'.webp',quality=86,method=6)
# tableaux : un fichier par emplacement, pour être remplacés simplement
for nom,f,m,lum in(('sorbonne','437343',.012,1.35),('cidre','437345',.02,1.05),('ludus','437347',.012,1.05),('colonnade','437475',.015,1.1),('arches','437472',.015,1.1)):
    x,y,w,h=AT[nom]; a=Image.open('../fac/toiles/'+f+'.jpg').convert('RGB'); X,Y=a.size; a=a.crop((int(X*m),int(Y*m*2),int(X*(1-m)),int(Y*(1-m*2)))); a.thumbnail((w,2000)); ImageEnhance.Brightness(a).enhance(lum).save({'sorbonne':'../fac/tableaux/gromaire_nord.jpg','colonnade':'../fac/tableaux/gromaire_sud_1.jpg','arches':'../fac/tableaux/gromaire_sud_2.jpg','cidre':'../fac/tableaux/hall_nord_1.jpg','ludus':'../fac/tableaux/hall_nord_2.jpg'}[nom],quality=88); 
