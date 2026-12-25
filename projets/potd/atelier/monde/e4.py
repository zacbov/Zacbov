from vue import *
import sys
HC=dict(taille=(205,190,155),platre=(215,205,185),pierre=(190,175,145),bois=(120,85,55),metal=(90,95,100),vitre=(60,80,100),marbre=(200,195,185),dore=(180,150,80),feuille=(80,110,60),ecorce=(95,80,65),tableau=(140,90,80),toit=(90,95,105),zinc=(120,125,130),neon=(255,255,230),livre=(130,70,50),plast=(150,60,60),terre=(100,70,50),beton=(140,140,135),enseigne=(60,120,90),tissu=(150,50,60))
def scene():
    B=pickle.load(open('bat3.pkl','rb')); Q=pickle.load(open('her2.pkl','rb'))
    return Vue(B['D'],autres=[(d['p'],d['i'],HC.get(d['mat'],(180,160,160))) for d in Q['M'] if d['mat']!='verre'])
if __name__=='__main__':
    V=scene()
    planche(V,[('hall vers est',3500,1576,0,4090,1576),('gromaire',3300,1576,0,2700,1576),('gromaire monte',3060,1490,0,2900,1488),('e1 gromaire',2850,1500,H0,2850,2000),('gromaire porte ouest',2760,1570,0,2590,1570),('RU N',2690,1300,0,2650,950),('perron haut',2560,1580,0,2430,1572),('perron dehors',2250,1700,-H0,2500,1560),('terrasse RU',2700,760,0,2650,950),('gal E',4600,850,0,4830,850),('etud-gal',3480,852,0,3560,852),('vestib',3300,760,0,3210,760),('biblio',4250,760,4*H0,4730,760),('biblio fen',4600,700,4*H0,4600,905),('jardin serre',1500,1200,-H0,2500,1700),('cour',4700,2100,0,4300,1000)],S+'z.jpg')
