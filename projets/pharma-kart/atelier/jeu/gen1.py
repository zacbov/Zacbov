# fac1.js : dérivé de nuit.js (réglages, matières, ciel, points lumineux), sol propre à la faculté
s=open('../src/nuit.js',encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r("//  RENDU « NUIT APRÈS LA PLUIE » — réglages faciles à modifier","//  LA FACULTÉ, DE NUIT APRÈS LA PLUIE — réglages faciles à modifier")
r("const REGLAGES={\n","""const REGLAGES={
  // Largeur réelle qu'occupe une ambulance dans le bâtiment, en mètres. Plus la valeur est petite, plus la faculté paraît grande.
  // 0.50 = conseillé (petits véhicules, courses plus longues), 0.64 = moyens, 0.80 = gros véhicules (aussi par l'adresse : ?taille=0.64)
  // Les escaliers et la bibliothèque sont prévus pour 0.50 ; au-delà de 0.60 les virages des paliers deviennent très serrés
  tailleVehicule: 0.50,
  // Nombre de tours proposés dans le menu, et choix par défaut
  toursProposes: [3,5,7], tours: 3,
  // Vitesse générale du jeu. 0.7 = tranquille, 1 = conseillé, 1.2 = rapide
  vitesse: 1.0,
""")
r("  exposition: 2.4,","  exposition: 2.1,"); r("1.5 = sombre, 2.4 = conseillé","1.5 = sombre, 2.1 = conseillé"); r("  // Quantité de flaques. 0 = route simplement humide, 0.5 = conseillé, 1 = route presque inondée","  // Quantité de flaques dehors. 0 = sol simplement humide, 0.5 = conseillé, 1 = presque inondé"); r("  // Intensité des reflets sur la route. 0 = mate, 1 = conseillé, 1.6 = miroir très marqué","  // Intensité des reflets au sol, dedans et dehors. 0 = mat, 1 = conseillé, 1.6 = miroir très marqué")
r("  // Brume de l'air. 0.001 = air pur, 0.0042 = conseillé, 0.012 = brouillard\n  brume: 0.0042,","  // Brume de l'air. 0.001 = air pur, 0.0032 = conseillé, 0.012 = brouillard\n  brume: 0.0032,")
r("cameraDistance: 7.6, cameraHauteur: 3.0, cameraChamp: 62,","cameraDistance: 7.4, cameraHauteur: 2.9, cameraChamp: 62,")
r("if(_Q.get(\"qualite\")) REGLAGES.qualite=_Q.get(\"qualite\");","""if(_Q.get("qualite")) REGLAGES.qualite=_Q.get("qualite");
{ const t=parseFloat(_Q.get("taille")); if(t>=.35&&t<=1.1) REGLAGES.tailleVehicule=t; }
const K=2.13/REGLAGES.tailleVehicule;                 // unités du jeu par mètre réel""")
r('const res=n=>(window.__RES&&window.__RES[n])||("nuit/"+n);','const res=n=>(window.__RES&&window.__RES[n])||((/\\.jpg$/.test(n)?"tableaux/":"nuit/")+n);')
r("vC=aT.rgb*aT.rgb*i*i;if(aT.g>.95&&aT.r<.4&&aT.b<.7){vC*=.72+.28*step(.12,fract(uT*.42+floor(w.x*.07)*.37));}","vC=aT.rgb*aT.rgb*i*i;")
r("vec3 n=normalize(d);float e=asin","vec3 n0=normalize(d);vec3 n=vec3(n0.z,n0.y,-n0.x);float e=asin")   # la lune se lève dans l'axe du hall, côté jardin
r("// .2018 = orientation de la lune (dans l’axe de la ligne droite des stands) ; ajouter .25 la tourne d’un quart de tour","// la lune est dans l’axe du hall d’honneur, au-dessus du jardin")
# --- sol
i=s.index("function matSol(secteur,o={}){"); j=s.index("// ruban de route (hors secteur)"); s=s[:i]+open('sol.js',encoding='utf8').read()+s[j:]
i=s.index("function rubanSol("); j=s.index("// ---------------------------------------------------------------- points lumineux"); s=s[:i]+"\n"+s[j:]
r("if(d2>1800) continue;","if(d2>900) continue;")
# --- chargement
i=s.index("{ const T={sol:1,asphalte:0"); j=s.index("// plaque de boost"); s=s[:i]+open('charge.js',encoding='utf8').read()+s[j:]
r("La pluie vient de s’arrêter…<br>","La faculté ferme ses portes…<br>")
r("vec2 p=vec2((u.x-.5)*15.4,u.y*7.);","vec2 p=vec2((u.x-.5)*8.,u.y*6.);"); r("min(u.x,1.-u.x)*15.4,min(u.y,1.-u.y)*7.)","min(u.x,1.-u.x)*8.,min(u.y,1.-u.y)*6.)"); r("float x=abs(mod(p.x+1.925,3.85)-1.925);","float x=abs(p.x);"); r("step(x,1.45)","step(x,3.2)"); r("(p.y+x*.75)/2.3","(p.y+x*.62)/2.")
# couleur et lumière interpolées peuvent devenir négatives au bord des triangles très fins (points noirs) : bornées à zéro
r("diffuseColor.rgb=vT.rgb*uK.x;","diffuseColor.rgb=max(vT.rgb,0.)*uK.x;"); r("iblIrradiance=PI*vLu;irradiance","vec3 vLp=max(vLu,0.);iblIrradiance=PI*vLp;irradiance"); r("clamp(lum3(vLu)*3.5,0.,1.)","clamp(lum3(vLp)*3.5,0.,1.)")
r("function matAmbulance(accent){","function matAmbulance(accent,pl=\"amb\"){"); r("tC:{value:NUIT.t.amb_c},tN:{value:NUIT.t.amb_n},tP:{value:NUIT.t.amb_p},tE:{value:NUIT.t.amb_e}","tC:{value:NUIT.t[pl+\"_c\"]},tN:{value:NUIT.t[pl+\"_n\"]},tP:{value:NUIT.t[pl+\"_p\"]},tE:{value:NUIT.t[pl+\"_e\"]}")
r("uKarts.y.value[i]=-99;}","uKarts.y.value[i]=-99;uKarts.d.value.push(new THREE.Vector3(.78,1.78,.72));}"); r("uKarts={p:{value:[]},","uKarts={d:{value:[]},p:{value:[]},")
open('fac1.js','w',encoding='utf8').write(s)
