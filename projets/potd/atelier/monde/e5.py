from e4 import *
L=[('terrasse ->O',2900,560,0,1500,440),('terrasse ->E',2300,700,0,3350,700),('terrasse nord',2300,700,0,2350,300),('terrasse sud-est',2600,600,0,3000,950),('jardin ->E',1900,1600,-H0,2580,1500),('jardin ->N',1700,1700,-H0,1900,900),('jardin haut',2100,1900,-H0,2560,1200),('jardin sud',2300,2300,-H0,2900,2200),('cour O',4600,1500,0,4100,1500),('cour N',4500,1700,0,4500,900),('cour S',4500,1300,0,4500,2240),('assas -1 cour anglaise',1800,530,-H0,2700,520)]
if __name__=='__main__':
    V=scene(); planche(V,L,S+'z.jpg',col=3,w=560,h=330)
