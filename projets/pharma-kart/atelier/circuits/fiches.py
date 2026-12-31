# lettre, nom, description, couleur, demi-largeur au départ (m)
FICHES=[('A',"Tour d’honneur","Hall d’honneur · jardin · terrasse · arcades","#3fb98f",2.17),
 ('B',"Rush au restaurant universitaire","Bussy · escalier métallique · cour d’honneur · CROUS · terrasse","#ff8c42",1.95),
 ('C',"Détente à la bibliothèque","Arcades · grand escalier jusqu’au 4e étage · bibliothèque · saut par la fenêtre","#7aa7ff",1.86),
 ('D',"Les serres","Terrasse · escalier du jardin · cinq serres en enfilade · bassin · pergola","#ff7ac0",2.0),
 ('E',"Amphis en folie","Tableau noir de Moissan · espace Gromaire · grand escalier · gradins de Guignard · tracé en huit","#ffd34d",1.9),
 ('F',"Parking et rampes","Rue d’Assas · rampe des pompiers · galerie du −2 · parking du −3 dans le noir","#b79bff",1.5)]
if __name__=='__main__':
    import pickle,json,sys; sys.path.insert(0,'../fac'); import plan_fac as PF; R={**pickle.load(open('../fac/circuits.pkl','rb')),**pickle.load(open('../fac/circ_DEF.pkl','rb'))}; O=[]
    for c,n,d,k,l in FICHES:
        r=R[c]; m=max(1,len(r['P'])//150); O.append(dict(id=c,nom=n,desc=d,color=k,decor='faculte' if c in 'ABC' else 'pack_'+c,sol='sol_lum' if c in 'ABC' else 'sol_'+c,trace=[[round(float(PF.mx(p[0])),1),round(float(PF.mz(p[1])),1),round(float(h),1)] for p,h in zip(r['P'][::m],r['h'][::m])]))
    open('catalogue.json','w',encoding='utf8').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in O)+']')
