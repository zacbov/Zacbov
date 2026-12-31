from tableaux_photo import *
import os; O='../fac/tableaux/'
a,b,c,d,e,f,g=[cv2.imread('r_'+n+'.png') for n in 'abcdefg']; t=lambda i,k,g_=1.: np.clip((i/255.)**g_*255*k,0,255).astype(np.uint8)
d=cv2.resize(d[:,:455],(460,890),interpolation=cv2.INTER_CUBIC); e=cv2.resize(e[:,3:],(460,890),interpolation=cv2.INTER_CUBIC)
# rampe de l'escalier devant le jardin
M=masque(W,H,[[(232,832),(240,850),(262,848),(510,702),(510,668),(505,668)]])
for x in(306,342,373,409,443,476,507): y=int(848-(x-262)*146/248); cv2.line(M,(x,y-4),(x+1,860),255,6)
c=combler(c,M,6)
M=masque(W,H,[[(355,812),(378,806),(400,795),(405,830),(400,860),(352,860)]]); a_=a.copy()
def arche(w,h,ys,yc):                                                # vrai sous l'arc
    y,x=np.mgrid[:h,:w]; return (((x-w/2)/(w/2))**2+((y-ys)/(ys-yc))**2<1)|(y>=ys)
S_=arche(460,890,128,9).astype(np.uint8)*255; S1=cv2.erode(S_,np.ones((13,13),np.uint8))
M=masque(460,890,[[(395,0),(460,0),(460,328),(443,328),(436,305),(424,245),(406,220),(406,172),(392,140),(392,100)],[(0,150),(20,165),(16,240),(0,268)]]); M[S_==0]=0; d[S_==0]=(40,60,80); d=combler(d,M,8,S1)
M=masque(460,890,[[(0,0),(48,0),(48,98),(72,100),(70,140),(56,172),(56,222),(38,246),(24,305),(18,330),(0,330)],[(460,150),(440,165),(446,240),(460,268)]]); M[S_==0]=0; e[S_==0]=(40,60,80); e=combler(e,M,8,S1)
M=masque(508,508,[[(372,445),(382,412),(408,398),(440,394),(472,398),(508,414),(508,508),(425,508),(400,482),(378,468)],[(470,0),(508,0),(508,125),(466,125),(446,112),(470,92),(446,60),(446,42),(480,38)]]); f=combler(f,M,8)
g=cv2.resize(g[26:430,6:296],(400,508),interpolation=cv2.INTER_CUBIC)
for n,i in dict(gromaire_zoologie=t(a,.86,1.12),gromaire_chimiste=t(b,.86,1.12),gromaire_plantes=t(c,.86,1.12),actes_convalescence=t(d,1.05),actes_malade=t(e,1.05),etudiants_dissection=t(f,1.),etudiants_officine=t(g,1.)).items(): cv2.imwrite(O+n+'.jpg',i,[1,90]); print(n,i.shape,os.path.getsize(O+n+'.jpg')//1024,'ko')
L=[cv2.imread(O+n+'.jpg') for n in('gromaire_plantes','actes_convalescence','actes_malade','etudiants_dissection','etudiants_officine')]; o=np.zeros((890,sum(i.shape[1] for i in L),3),np.uint8); x=0
for i in L: o[:i.shape[0],x:x+i.shape[1]]=i; x+=i.shape[1]
cv2.imwrite('z_fini.jpg',o)
