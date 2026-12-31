# Trois affiches pour le mur nord de l'espace Gromaire : découvertes liées à l'École de pharmacie de Paris
from rdkit import Chem; from rdkit.Chem import AllChem; from PIL import Image,ImageDraw,ImageFont; import numpy as np,math
F=lambda n,s: ImageFont.truetype(f'../bl/fonts/{n}.ttf',s); W,H=510,860; U=3
def molecule(d,sm,box,col,ep=9):
    m=Chem.MolFromSmiles(sm); AllChem.Compute2DCoords(m); P=np.array(m.GetConformer().GetPositions())[:,:2]; P=P-P.min(0)
    if P[:,1].max()>P[:,0].max()*1.05: P=np.stack([P[:,1],P[:,0]],1)
    x0,y0,x1,y1=box; k=min((x1-x0)/P[:,0].max(),(y1-y0)/max(P[:,1].max(),.1)); P=P*k; P=P+[x0+(x1-x0-P[:,0].max())/2,y0+(y1-y0-P[:,1].max())/2]; Chem.Kekulize(m); R=k*.27
    for b in m.GetBonds():
        i,j=b.GetBeginAtom(),b.GetEndAtom(); a,c=P[i.GetIdx()].copy(),P[j.GetIdx()].copy(); u=(c-a)/np.linalg.norm(c-a); 
        if i.GetSymbol()!='C': a=a+u*R
        if j.GetSymbol()!='C': c=c-u*R
        n=np.array([-u[1],u[0]])*k*.075; dbl=b.GetBondTypeAsDouble()==2
        for s in((-1,1) if dbl else (0,)): d.line([tuple(a+n*s),tuple(c+n*s)],fill=col,width=ep if not dbl else int(ep*.75))
        for q in(a,c): d.ellipse([*(q-ep/2.2),*(q+ep/2.2)],fill=col)
    for a in m.GetAtoms():
        if a.GetSymbol()!='C': h=a.GetTotalNumHs(); t=a.GetSymbol()+('H' if h else ''); d.text(tuple(P[a.GetIdx()]),t,font=F('oswald-600-normal',int(k*.46)),fill=col,anchor='mm')
def affiche(nom,titre,an,qui,sm,fond,enc,acc):
    I=Image.new('RGB',(W*U,H*U),fond); d=ImageDraw.Draw(I); m=34*U
    d.text((m,30*U),an,font=F('playfair-display-900-normal',132*U),fill=acc); d.line((m,214*U,(W-34)*U,214*U),fill=enc,width=3*U)
    if sm: molecule(d,sm,(m+8*U,250*U,(W-42)*U,600*U),enc,5*U)
    else:
        f=F('playfair-display-900-normal',210*U); d.text((112*U,425*U),'F',font=f,fill=enc,anchor='mm'); d.text((398*U,425*U),'F',font=f,fill=enc,anchor='mm'); d.line((200*U,430*U,312*U,430*U),fill=enc,width=12*U)
    s=86
    while d.textlength(titre,font=F('playfair-display-900-normal',s*U))>(W-68)*U: s-=2
    d.text((m,636*U),titre,font=F('playfair-display-900-normal',s*U),fill=enc); y=748
    for l in qui: d.text((m,y*U),l,font=F('oswald-600-normal',25*U),fill=enc); y+=35
    I=I.resize((W,H),Image.LANCZOS); I.save('../fac/tableaux/'+nom+'.jpg',quality=92); return I
A=[affiche('affiche_quinine','Quinine','1820',('PELLETIER ET CAVENTOU','ÉCOLE DE PHARMACIE, PARIS'),'COc1ccc2nccc(C(O)C3CC4CCN3CC4C=C)c2c1',(16,74,62),(243,232,208),(238,176,64)),
   affiche('affiche_codeine','Codéine','1832',('PIERRE-JEAN ROBIQUET','ÉCOLE DE PHARMACIE, PARIS'),'CN1CCC23c4c5ccc(OC)c4OC2C(O)C=CC3C1C5',(178,58,34),(250,236,214),(28,30,46)),
   affiche('affiche_fluor','Fluor','1886',('HENRI MOISSAN','PRIX NOBEL DE CHIMIE 1906'),None,(228,182,70),(24,34,58),(168,44,28))]
o=Image.new('RGB',(W*3,H)); [o.paste(a,(i*W,0)) for i,a in enumerate(A)]; o.save('z_aff.jpg')
