# les lieux : chacun a son éclairage, son tableau électrique et sa page de carnet
# (clé, [(niveaux, x0,y0,x1,y1)]) ; le premier rectangle qui contient un point l'emporte
RDC=('rdc',)
ZL=[
 ('actes',      [(RDC,3882,1674,4094,2232)]),
 ('parmentier', [(RDC,3540,960,3885,1482)]),
 ('moissan',    [(('rdc','e1'),2940,972,3342,1425)]),
 ('guignard',   [(('rdc','e1'),2930,1726,3342,2240)]),
 ('arcades',    [(RDC,4086,900,4207,2260)]),
 ('honneur',    [(('rdc',),3337,1425,4094,1716)]),
 ('gromaire',   [(('rdc',),2500,1376,3337,1770)]),
 ('resto',      [(RDC,2500,935,2819,1490)]),
 ('restosud',   [(RDC,2500,1640,3000,2245)]),
 ('etudiants',  [(('rdc',),3200,60,3541,1000)]),
 ('galerie',    [(RDC,3541,560,4860,905)]),
 ('sud',        [(RDC,3180,1770,4860,2600)]),
 ('phi',        [(RDC,0,0,3345,470)]),
 ('terrasse',   [(RDC,1180,460,3345,1100)]),
 ('cour',       [(RDC,4207,880,4900,2320),(('ssol1',),4715,900,4900,2250)]),
 ('couloirsrdc',[(RDC,2800,900,3600,1500)]),
 ('ed',         [(('ssol2',),1100,520,2620,935)]),
 ('parking',    [(('ssol2',),2500,520,3300,2300)]),
 ('bussy',      [(('ssol2',),4000,900,4860,1590),(('ssol1',),4195,1000,4715,1590)]),
 ('bourquelot', [(('ssol2',),4000,1590,4860,2320),(('ssol1',),4150,1590,4715,2235)]),
 ('info',       [(('ssol1',),1180,560,2560,925)]),
 ('labos18',    [(('ssol1',),2480,560,3360,925)]),
 ('assas',      [(('ssol1',),0,0,3380,465)]),
 ('boudier',    [(('ssol1',),3540,930,3885,1500)]),
 ('acip',       [(('ssol1',),3870,930,4115,1490)]),
 ('galamphis',  [(('ssol1',),3540,1480,4860,2300)]),
 ('couloirboudier',[(('ssol1',),3280,60,4860,1500)]),
 ('sudbas',     [(('ssol1',),3300,2230,4860,2600)]),
 ('quinine',    [(('ssol1',),2562,930,3440,2230)]),
 ('bolet',      [(('ssol1',),1240,1640,2180,2560)]),
 ('jardin',     [(('ssol1','entresol','ssol2'),0,440,3400,2600)]),
 ('parasito',   [(('e1',),2400,900,3700,2260)]),
 ('ctac',       [(('e1',),3340,0,4860,2600)]),
 ('cart',       [(('e2',),2400,900,3040,2260)]),
 ('labos9',     [(('e2',),0,0,3440,640)]),
 ('musee',      [(('e2',),3336,440,4860,990)]),
 ('fialon',     [(('e2',),3300,960,4300,2230)]),
 ('sud2',       [(('e2','e3','e4','e5'),3700,2225,4860,2600)]),
 ('labo36',     [(('e3',),2400,900,3040,2260)]),
 ('couloir3',   [(('e3',),0,0,4860,2600)]),
 ('labos13',    [(('e4',),0,0,3480,600)]),
 ('tp42',       [(('e4',),3860,960,4210,2240)]),
 ('biblio',     [(('e4',),3860,560,4860,990)]),
 ('combles',    [(('e5',),0,0,2900,400)]),
 ('tp43',       [(('e5',),3300,560,4860,2600)]),
 ('ailleurs',   [(None,0,0,9999,9999)]),
]
CAGE={'stNE':'vauquelin','stSE':'escsud','stN':'escnord','stH':'escnord','stGA':'gromaire','stT':'galamphis'}
NOMS=[k for k,_ in ZL]+['vauquelin','escsud','escnord']
def lieu(niv,x,y,cage=None):
    if cage in CAGE: return NOMS.index(CAGE[cage])
    for i,(k,R) in enumerate(ZL):
        for lv,x0,y0,x1,y1 in R:
            if (lv is None or niv in lv) and x0<=x<=x1 and y0<=y<=y1: return i
    return NOMS.index('ailleurs')
