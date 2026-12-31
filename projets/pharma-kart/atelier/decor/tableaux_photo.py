# Redresse les vrais tableaux photographiés et comble ce que cachent colonnes, rampe et statues
import cv2,numpy as np,sys
R=lambda f: cv2.imread(f+'.png')
def redresse(f,q,w,h): return cv2.warpPerspective(R(f),cv2.getPerspectiveTransform(np.float32(q),np.float32([[0,0],[w,0],[w,h],[0,h]])),(w,h),flags=cv2.INTER_AREA if 0 else cv2.INTER_CUBIC)
def combler(I,M,p=9,src=None,pas=None):
    """remplissage par morceaux ressemblants (d'après Criminisi) : I image, M masque à combler, src zones où puiser"""
    I=I.copy(); h,w=M.shape; m=(M>0).astype(np.uint8); ok=cv2.erode((m==0).astype(np.uint8) if src is None else ((m==0)&(src>0)).astype(np.uint8),np.ones((2*p+1,)*2),borderValue=0); C=(m==0).astype(np.float32); K=2*p+1; L=cv2.cvtColor(I,cv2.COLOR_BGR2LAB).astype(np.float32); rg=np.random.default_rng(0); it=0
    while m.any():
        b=m-cv2.erode(m,np.ones((3,3),np.uint8),borderValue=1); ys,xs=np.nonzero(b); Cm=cv2.blur(C,(K,K),borderType=cv2.BORDER_CONSTANT); g=cv2.cvtColor(I,cv2.COLOR_BGR2GRAY).astype(np.float32); g[m>0]=np.nan; gx=np.nan_to_num(np.gradient(g,axis=1)); gy=np.nan_to_num(np.gradient(g,axis=0)); G=cv2.blur(np.hypot(gx,gy),(K,K)); s=Cm[ys,xs]*(1+G[ys,xs]*.08); i=np.argmax(s); y,x=ys[i],xs[i]; y0,y1,x0,x1=max(0,y-p),min(h,y+p+1),max(0,x-p),min(w,x+p+1); T=L[y0:y1,x0:x1]; mk=(m[y0:y1,x0:x1]==0).astype(np.float32); D=cv2.matchTemplate(L,T,cv2.TM_SQDIFF,mask=cv2.merge([mk]*3)); D=np.nan_to_num(D,nan=1e30,posinf=1e30); oy,ox=y-y0,x-x0; V=ok[oy:oy+D.shape[0],ox:ox+D.shape[1]]; D=np.where(V>0,D,1e30); k=np.argpartition(D.ravel(),3)[:3]; k=k[0 if it%4 else rg.integers(3)]; qy,qx=np.unravel_index(k,D.shape); P=I[qy:qy+y1-y0,qx:qx+x1-x0]; f=m[y0:y1,x0:x1]>0; I[y0:y1,x0:x1][f]=P[f]; L[y0:y1,x0:x1][f]=L[qy:qy+y1-y0,qx:qx+x1-x0][f]; C[y0:y1,x0:x1][f]=Cm[y,x]; m[y0:y1,x0:x1]=0; it+=1
    print('morceaux',it); return I
def masque(w,h,polys):
    M=np.zeros((h,w),np.uint8)
    for p in polys: cv2.fillPoly(M,[np.int32(p)],255)
    return M
W,H=510,860
if __name__=='__main__':
    a=redresse('grom',[(68,612),(433,590),(400,1300),(43,1287)],W,H); b=redresse('grom',[(962,577),(1397,560),(1399,1327),(945,1316)],W,H); c=redresse('grom',[(1998,549),(2455,549),(2493,1324),(2015,1327)],W,H)
    d=redresse('actes',[(254,40),(822,40),(817,1180),(230,1177)],460,890); e=redresse('actes',[(1940,38),(2508,38),(2529,1178),(1946,1177)],460,890); f=redresse('etud',[(2060,326),(2375,95),(2375,868),(2060,866)],508,508); g=redresse('etud',[(1797,475),(1877,395),(1877,848),(1797,848)],300,508)
    for n,i in zip('abcdefg',(a,b,c,d,e,f,g)): cv2.imwrite('r_'+n+'.png',i)
    o=np.zeros((890,W*3+460*2+508+300,3),np.uint8); x=0
    for i in(a,b,c,d,e,f,g): o[:i.shape[0],x:x+i.shape[1]]=i; x+=i.shape[1]
    cv2.imwrite('r_tous.jpg',o)
