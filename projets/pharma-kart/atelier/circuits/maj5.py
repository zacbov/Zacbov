# maj5.py : six circuits. Catalogue commun, décor chargé circuit par circuit, matières de sol, phares, buée des serres
import sys,json,pickle; sys.path.insert(0,'/tmp/claude-0/s/754770548526/scratchpad/bl3')
F=sys.argv[1]; h=open(F,encoding='utf8').read()
def rem(a,b,n=1):
    global h
    c=h.count(a); assert c==n,(c,a[:110]); h=h.replace(a,b)
def bloc(a,b,neuf):
    global h
    assert h.count(a)==1,(h.count(a),a[:80]); i=h.index(a); j=h.index(b,i+1); h=h[:i]+neuf+h[j:]
CAT=open('/tmp/claude-0/s/754770548526/scratchpad/bl3/catalogue.json',encoding='utf8').read()
# ---- choix du circuit avant le chargement
bloc('// ---------------------------------------------------------------- choix du circuit : adresse','// ---------------------------------------------------------------- nappes','// circuit choisi : voir CATALOGUE\nconst CIRC=FI.circuits.find(c=>c.id===LETTRE);\n')
rem('{ const T={bruit:0,ciel:1,','''// ---------------------------------------------------------------- les six circuits : nom, description, couleur du menu, fichiers du décor (dossier « nuit ») et tracé miniature
// Les circuits A, B et C partagent le même décor ; D, E et F ont chacun le leur, chargé seulement quand on y joue
const CATALOGUE='''+CAT+''';
const _memo={lire(){ try{ const v=localStorage.getItem("pk_circuit"); if(v!==null) return v; }catch(e){} const m=/pk_circuit=(\\d)/.exec(window.name||""); return m?m[1]:null; },
  ecrire(v){ try{ localStorage.setItem("pk_circuit",v); }catch(e){} window.name="pk_circuit="+v; }};
// adresse (?track=0 à 5), sinon dernier choix fait dans le menu
const TRACK_ID=Math.max(0,Math.min(CATALOGUE.length-1,parseInt(_Q.get("track")??_memo.lire()??"0",10)||0)), FICHE=CATALOGUE[TRACK_ID], LETTRE=FICHE.id, PAQUET="DEF".includes(LETTRE);
{ const T={bruit:0,ciel:1,''')
rem('sol_lum:0};','[FICHE.sol]:0};'); rem('"sol_lum","amb_c"','FICHE.sol,"amb_c"',1)
rem('NUIT.t.ciel.generateMipmaps=true;','NUIT.t.sol_lum=NUIT.t[FICHE.sol]; NUIT.t.ciel.generateMipmaps=true;')
rem('(!window.__RES||window.__RES["faculte_mobile.bin"])?"faculte_mobile.bin":"faculte.bin")','(!window.__RES||window.__RES[FICHE.decor+"_mobile.bin"]||(PAQUET&&!window.__RES[FICHE.decor+".bin"]))?FICHE.decor+"_mobile.bin":FICHE.decor+".bin")')
rem('"ciel","sol_lum","veh_c"','"ciel","sol_lum","sol_D","sol_E","sol_F","veh_c"')
rem('LEGER.has(n)&&!window.__RES?"leger/"+n','LEGER.has(n)&&(!window.__RES||(/^sol_[DEF]/.test(n)&&!window.__RES[n]))?"leger/"+n')
rem('const TRACKS=FI.circuits.map((c,i)=>({id:i,name:c.nom,desc:c.desc,color:c.color,ctrl:c.piste.filter((p,j)=>j%6===0)})), TRACK=TRACKS[TRACK_ID];','const TRACKS=CATALOGUE.map((c,i)=>({id:i,name:c.nom,desc:c.desc,color:c.color,ctrl:c.trace})), TRACK=TRACKS[TRACK_ID];')
# ---- suivi du tracé : au croisement des amphis, un véhicule reste sur sa branche
rem('function trackInfo(x,z,y){','''// fil : indice où se trouvait le véhicule juste avant ; un saut lointain (croisement, voie d'en face) coûte cher
const SAUT_IDX=70, COUT_SAUT=900, VOIES=LETTRE==="D"||LETTRE==="F"; let _fil=-1;
function suivre(p,x,z,y){ if(p._fil!==undefined&&(p._fx-x)**2+(p._fz-z)**2<100) _fil=p._fil; const t=trackInfo(x,z,y); _fil=-1; p._fil=t.idx; p._fx=x; p._fz=z; return t; }
function trackInfo(x,z,y){''')
rem('+POIDS_Y*(p.y-y)**2;if(d<bd)','+POIDS_Y*(p.y-y)**2+(_fil>=0&&Math.min((i-_fil+SAMPLES)%SAMPLES,(_fil-i+SAMPLES)%SAMPLES)>SAUT_IDX?COUT_SAUT:0);if(d<bd)')
rem('const ti=trackInfo(p.pos.x,p.pos.y,p.worldY||0); p.nap=NAP=ti.nap; p.onCurb=false;','const ti=suivre(p,p.pos.x,p.pos.y,p.worldY||0); p.nap=NAP=ti.nap; p.onCurb=false;')
i=h.index('k.nap=NAP=trackInfo(x,z,'); h=h[:i]+h[i:].replace('k.nap=NAP=trackInfo(x,z,','k.nap=NAP=suivre(k,x,z,',1)
# voies parallèles séparées par un muret : un choc ne doit pas faire passer dans la voie d'en face ni dans la trémie
rem('  // plaques de boost\n','  if(VOIES){ const j=trackInfo(p.pos.x,p.pos.y,p.worldY||0).idx, e=Math.min((j-p._fil+SAMPLES)%SAMPLES,(p._fil-j+SAMPLES)%SAMPLES); if(e>SAUT_IDX&&p._bx!==undefined){ p.pos.x=p._bx; p.pos.y=p._bz; p.vel*=.4; } else { p._bx=p.pos.x; p._bz=p.pos.y; } }\n  // plaques de boost\n',1)
# ---- objets, caméras, sondes
rem('      obstacles:[{px:[4148,1270],type:"cart",amp:1.0,speed:.9},{px:[4500,716,15.25],type:"robot",amp:.8,speed:1.2},{px:[4612,1720],type:"robot",amp:1.2,speed:1.1}] }\n}[LETTRE];','''      obstacles:[{px:[4148,1270],type:"cart",amp:1.0,speed:.9},{px:[4500,716,15.25],type:"robot",amp:.8,speed:1.2},{px:[4612,1720],type:"robot",amp:1.2,speed:1.1}] },
  D:{ boost:[[2880,858],[2960,665],[2330,644],[2004,960],[1800,1275],[1520,1464],[2160,1432],[2440,1180]],
      cases:[[3060,835],[2620,727],[2080,705],[1850,1285],[1470,1262],[1700,1464],[2270,1432],[2560,855]],
      obstacles:[{px:[2480,690],type:"robot",amp:1.3,speed:1.1},{px:[1440,1455],type:"cart",amp:.8,speed:.8},{px:[2090,1445],type:"robot",amp:1.1,speed:1.2}] },
  E:{ boost:[[3150,1615],[2960,1665,1.7],[3014,1900,3.5],[3150,2068,1.7],[3286,1960],[3150,1525],[2960,1475,1.7],[3014,1240,3.5],[3150,1072,1.7]],
      cases:[[3286,1390],[2830,1790,3.5],[3014,1980,3.5],[3286,2030],[3286,1760],[2830,1350,3.5],[3014,1160,3.5],[3286,1110]],
      obstacles:[{px:[3286,1880],type:"robot",amp:.8,speed:1.0},{px:[2800,1475,3.5],type:"cart",amp:.7,speed:.8}] },
  F:{ boost:[[1750,1044,-5.0],[2250,1044,-6.7],[2936,1560,-9],[2656,1900,-10.8],[2733,1250,-9.7],[2350,960,-6.9],[1750,960,-5.0],[1175,1200,-4]],
      cases:[[2000,1044,-5.8],[2650,1220,-7.3],[2850,1360,-7.3],[2778,1940,-10.8],[2738,1500,-10.8],[2450,960,-7.1],[1500,960,-4.3],[1110,1600,-3.3],[1247,1220,-4]],
      obstacles:[{px:[2650,1280,-7.3],type:"cart",amp:.8,speed:.9},{px:[2725,1700,-10.8],type:"robot",amp:.9,speed:1.1},{px:[1075,1650,-3.3],type:"robot",amp:1.2,speed:1.0}] }
}[LETTRE];''')
i=h.index('const PLANS_CINE={'); j=h.index('\n}[LETTRE];',i); h=h[:j]+''',
  D:[[[2760,850],[2950,866],1.0,[3260,900],1.2,0],[[3110,700],[3060,664],1.1,[2600,740],1.0,0],[[2030,1370],[1975,1345],1.1,[1700,1262],1.4,FI.H1],[[1860,1300],[1700,1262],.9,[1420,1262],1.2,FI.H1],[[1440,1285],[1395,1370],1.0,[1460,1480],1.1,FI.H1],[[1600,1462],[1760,1450],.9,[1980,1462],1.0,FI.H1],[[2020,1470],[2140,1440],1.0,[2330,1330],.3,FI.H1]],
  E:[[[3290,1080],[3284,1200],1.1,[3292,1420],1.3,0],[[3110,1650],[3170,1600],1.2,[3290,1440],1.7,0],[[3010,1330],[3014,1200],1.5,[3300,1240],-1.4,3.5],[[3040,1078],[3120,1072],1.5,[3336,1200],1.6,2.4],[[2850,1472],[2780,1440],1.1,[2900,1345],1.0,3.5],[[3280,2060],[3290,1960],1.2,[3290,1740],1.3,0],[[3230,1500],[3120,1500],1.1,[2960,1475],2.4,0]],
  F:[[[1440,1044],[1620,1044],1.2,[2300,1044],-1.6,-4.4],[[1250,1260],[1262,1190],1.1,[1330,1050],.2,-4],[[2640,1120],[2650,1240],1.1,[2760,1400],.4,FI.H1-4],[[2936,1470],[2936,1580],1.0,[2930,1800],-1.5,FI.H1-5],[[2780,1880],[2770,2000],.9,[2680,2090],.7,FI.H1-7.5],[[2690,1780],[2725,1660],.9,[2735,1340],1.0,FI.H1-7.5],[[1190,1720],[1225,1640],1.1,[1255,1470],.8,FI.H1]]'''+h[j:]
i=h.index('const PTS_SONDES={'); j=h.index('\n}[LETTRE];',i); h=h[:j]+''',
  D:[[2700,855,1.4],[3000,858,1.4],[3130,740,1.4],[2880,692,1.4],[2560,715,1.4],[2250,645,1.4],[2040,760,1.4],[2004,1000,1.4],[1985,1320,-2],[1800,1275,-2],[1618,1262,-2],[1470,1262,-2],[1375,1370,-2],[1470,1463,-2],[1618,1464,-2],[1800,1450,-2],[2050,1450,-2],[2300,1430,-2],[2440,1300,-2]],
  E:[[3190,1570,1.5],[3288,1500,1.5],[3060,1475,1.5],[2960,1475,3.3],[2800,1450,5],[2860,1342,5],[3010,1300,5],[3016,1120,5],[3130,1074,3.5],[3286,1110,1.4],[3286,1320,1.4],[3060,1665,1.5],[2960,1665,3.3],[2800,1690,5],[2860,1798,5],[3010,1840,5],[3016,2020,5],[3130,2066,3.5],[3286,2030,1.4],[3286,1820,1.4]],
  F:[[1100,1700,-2],[1240,1560,-2],[1200,1380,-2.4],[1270,1300,-2.6],[1200,1050,-2.8],[1400,1000,-2.8],[1800,1000,-4.2],[2200,1000,-5.6],[2480,1000,-6.4],[2650,1080,-6],[2650,1250,-6],[2740,1370,-6],[2900,1365,-6],[2936,1520,-7.4],[2930,1760,-9.6],[2780,1900,-9.6],[2690,2060,-9.6],[2660,1850,-9.6],[2738,1600,-9.6],[2738,1420,-9.6],[2733,1200,-8],[2690,990,-6]]'''+h[j:]
# ---- zones visibles
rem('const VUE_IDX=','''// circuits D, E et F : zones propres à chaque décor
if(PAQUET){ for(const k in VUES) delete VUES[k]; Object.assign(VUES,{
  D:{terrO:"terrO terrE jardin serres plantes perron",terrE:"terrO terrE jardin serres plantes perron",jardin:"terrO terrE jardin serres plantes perron",serres:"serres plantes jardin terrO perron"},
  E:{gromaire:"gromaire hall amN amS hautN hautS",amN:"amN hautN gromaire amS",amS:"amS hautS gromaire amN",hautN:"hautN hautS amN gromaire",hautS:"hautN hautS amS gromaire"},
  F:{rue:"rue rampe",rampe:"rue rampe gal",gal:"gal rampe park",park:"park gal"}}[LETTRE]); }
// intérieur des serres (pixels du plan) : passages vitrés compris
const DANS_SERRE=(p,q)=>(p>1674&&p<1936&&q>1392&&q<1532)||(p>1674&&p<1911&&q>1161&&q<1359)||(p>1563&&p<=1674&&q>1131&&q<1531)||(p>1332&&p<=1563&&q>1176&&q<1359)||(p>1302&&p<=1563&&q>1359&&q<1532);
function zonePaquet(p,q,h){
  if(LETTRE==="D") return q>1085?(DANS_SERRE(p,q)?"serres":"jardin"):p<2560?"terrO":"terrE";
  if(LETTRE==="E") return h>2.9&&p<2950?(q<1570?"hautN":"hautS"):q<1430?"amN":q>1710?"amS":"gromaire";
  return h<FI.H1-4.8?"park":p>2520?"gal":q>1470?"rue":"rampe"; }
const VUE_IDX=''')
rem('h=y/K; if(h>13.4&&q<905)','h=y/K; if(PAQUET) return zonePaquet(p,q,h); if(h>13.4&&q<905)')
rem('q=pyDe(z); if(y>2*K) return p>4200&&q>905?1:0;','q=pyDe(z); if(PAQUET) return LETTRE==="D"?(q>1085&&DANS_SERRE(p,q)?0:1):LETTRE==="F"?(p<2518?1:0):0; if(y>2*K) return p>4200&&q>905?1:0;')
rem('return y>6||(p>3996','return PAQUET?0:y>6||(p>3996')
rem('s.o.visible=s.haut?etage||zc==="esc":zc!=="escH"','s.o.visible=PAQUET||(s.haut?etage||zc==="esc":zc!=="escH")')
rem('Math.max(h0,h1)>1?1:0','Math.max(h0,h1)>1&&!PAQUET?1:0')
rem('ZN.indexOf(cy<-1?"jardin"','ZN.indexOf(PAQUET?zoneDe(cx*K,cz*K,cy*K):cy<-1?"jardin"')
# panneaux photo : [x, y, altitude, quart de tour, joueur]
rem('[[1006,0],[1163,1],[1320,2],[1399,3]].forEach(([y,s])=>{','''({D:[[2850,939,2.0,1],[2925,939,2.0,1],[3000,939,2.0,1],[3075,939,2.0,1]],E:[[3334,1090,3.0,0],[3334,1350,3.0,0],[3334,2050,3.0,0],[3334,1790,3.0,0]],F:[[1720,1081,-3.0,1],[1880,1081,-3.6,1],[2040,1081,-4.2,1],[2200,1081,-4.8,1]]}[LETTRE]||[1006,1163,1320,1399].map(y=>[4094,y,2.05,0])).forEach(([bx,y,bh,tq],s)=>{''')
rem('o.position.set(xDe(4094)+.10*K,2.05*K,zDe(y));','o.position.set(xDe(bx)+(tq||PAQUET?0:.10)*K,bh*K,zDe(y)); if(tq) o.rotation.y=Math.PI/2;'); rem('scene.add(o); DECOR.push({o,z:ZN.indexOf("arcN")});','scene.add(o); DECOR.push({o,z:ZN.indexOf(PAQUET?zoneDe(xDe(bx),zDe(y),bh*K):"arcN")});')
# ---- sols nouveaux : béton des rampes et du parking, gradins et volées
rem('matelas:[T.platre_c,T.dalle_n]}[t]','matelas:[T.platre_c,T.dalle_n],beton:[T.beton_c,T.beton_n],gradin:[T.planche_c,T.planche_n]}[t]')
rem('        #ifdef BOIS\n','''        #ifdef BETON
          // béton : enrobé détrempé dehors, dalle cirée et lignes jaunes dedans
          float dh=smoothstep(2524.,2512.,px.x); vec3 c=texture2D(tC,m*.35).rgb, c2=texture2D(tC,m*1.3+.3).rgb; vec2 n=texture2D(tN,m*.8).xy*2.-1.; alb=c*c2*mix(vec3(.62,.64,.62),vec3(.40,.40,.41),dh)*(.75+.5*b1.g);
          vec2 jo=abs(fract(m/vec2(5.,4.)+.5)-.5)*vec2(5.,4.); float ew=fwidth(m.x)+fwidth(m.y); alb*=1.-.5*(1.-smoothstep(.006,.008+ew,min(jo.x,jo.y))); float ta=smoothstep(.60,.80,b2.r*.5+b3.b*.55); alb*=1.-.45*ta*(1.-dh);
          float li=smoothstep(.035+ew,.035,abs(bord-.16))*(.35+.65*smoothstep(.30,.55,b2.g)); alb=mix(alb,vec3(.72,.46,.05),li*.85*(1.-dh)); alb=mix(alb,vec3(.55,.55,.52),smoothstep(.04+ew,.04,abs(bord-.12))*.55*dh*smoothstep(.35,.6,b2.g));
          float cx=b1.r*.55+b3.g*.45+.04, seuil=mix(1.02,.44,uR.x); eau=smoothstep(seuil,seuil+.05,cx+(b2.g-.5)*.04)*dh; float film=smoothstep(seuil-.34,seuil+.02,cx)*dh; alb*=mix(1.,.55,film); alb*=1.-.35*gom;
          rug=mix(mix(.15+.12*b1.r,.30,dh),mix(.16,.035,eau),max(film*dh,eau)); rug+=.12*ta*(1.-dh); rn=n*mix(.10,.6,dh)*(1.-eau)+(b3.rg-.5)*.012; rel=mix(1.,.05,eau); poli=(1.-dh)*.75; F0=mix(.045,.021,dh);
        #endif
        #ifdef GRADIN
          // marches : pierre et tapis rouge dans l'espace Gromaire, chêne à nez de laiton dans les amphis
          float gm=step(px.x,3036.), pas=mix(.42,.315,gm), n0=m.x/pas, s=fract(n0), w1=fwidth(n0), fl=clamp(1.-w1*1.6,0.,1.); float nez=smoothstep(.12+w1,.12-w1,s)*fl, ombre=smoothstep(.55,1.,s)*fl; vec3 bo=texture2D(tC,m.yx*vec2(.62,.62)+floor(n0)*.37).rgb*vec3(.44,.215,.085)*(.8+.4*b1.g);
          float ay=px.y<1570.?abs(px.y-1475.5):abs(px.y-1648.5), ta=smoothstep(26.+fwidth(px.y),26.,ay), ga=smoothstep(1.6,1.0,abs(ay-23.)); vec3 pie=vec3(.42,.37,.29)*(.85+.3*b1.g), ro=mix(vec3(.30,.016,.016)*(.75+.5*b2.g),vec3(.62,.40,.12),ga); alb=mix(bo,mix(pie,ro,ta),gm); alb=mix(alb,vec3(.70,.50,.20),nez*(1.-gm*.9)*.75); alb*=1.-.55*ombre; alb*=1.-.18*gom;
          rug=mix(mix(.24,.14,b1.r),mix(.22,.85,ta),gm); refl=mix(.8,mix(.7,.12,ta),gm); poli=.5*(1.-ta*gm); rn=vec2((s-.5)*.06*fl,0.); F0=.045;
        #endif
        #ifdef BOIS
''')
# ---- parking : les phares éclairent aussi les murs, les piliers et les voitures garées
rem('const D=(o.c?"#define T_C\\n":"")','const PH=LETTRE==="F"; const D=(PH?"#define T_PH\\n":"")+(o.c?"#define T_C\\n":"")')
rem('uK:{value:new THREE.Vector4(o.gain??1,o.relief??1,o.eclat??3,1)}});','uK:{value:new THREE.Vector4(o.gain??1,o.relief??1,o.eclat??3,1)}}); if(PH) Object.assign(s.uniforms,{uKp:uKarts.p,uKc:uKarts.c,uKs:uKarts.s,uKy:uKarts.y});')
rem('varying vec4 vT;varying vec3 vLu;varying vec2 vU;")\n      .replace("#include <begin_vertex>",`#include <begin_vertex>\\nvT=','varying vec4 vT;varying vec3 vLu;varying vec2 vU;"+(PH?"varying vec3 vWq,vNq;":""))\n      .replace("#include <begin_vertex>",`#include <begin_vertex>\\n${PH?"vWq=(modelMatrix*vec4(position,1.)).xyz;vNq=normal;":""}vT=')
rem('varying vec4 vT;varying vec3 vLu;varying vec2 vU;"+GLSL_TBN)','varying vec4 vT;varying vec3 vLu;varying vec2 vU;"+(PH?GLSL_PHARES:"")+GLSL_TBN)')
rem('vec3 vLp=max(vLu,0.);iblIrradiance','vec3 vLp=max(vLu,0.);\\n#ifdef T_PH\\nvLp+=phares();\\n#endif\\niblIrradiance')
rem('// matière dont la lumière a été calculée d\'avance dans Blender','''// phares des véhicules sur le décor (parking). PORTEE_PHARES : 0.002 = très loin, 0.006 = conseillé, 0.02 = court ; FORCE_PHARES : 0 = éteints, 1.5 = conseillé, 3 = très forts
const PORTEE_PHARES=.006, FORCE_PHARES=1.5;
const GLSL_PHARES=`varying vec3 vWq,vNq;uniform vec4 uKp[8];uniform vec4 uKc[8];uniform vec4 uKs[8];uniform float uKy[8];
  vec3 phares(){ vec3 L=vec3(0.),n=normalize(vNq); for(int i=0;i<${MOBILE?4:8};i++){ if(uKy[i]<-90.) continue; vec3 d=vec3(vWq.x-uKp[i].x,vWq.y-uKy[i]-.75,vWq.z-uKp[i].y); float l2=dot(d,d); if(l2>5200.) continue; float l=sqrt(l2); vec3 u=d/l; float c=dot(u,normalize(vec3(uKp[i].z,.02,uKp[i].w))), nd=clamp(-dot(n,u)*.85+.15,0.,1.);
    L+=vec3(1.,.90,.74)*uKc[i].a*(smoothstep(.72,.97,c)+.10*smoothstep(.1,.8,c))*nd/(1.+l2*${PORTEE_PHARES.toFixed(4)})*${FORCE_PHARES.toFixed(2)}; L+=vec3(1.,.03,.015)*uKs[i].w*smoothstep(.35,.95,-c)*nd/(1.+l2*.05)*.8; } return L; }`;
// matière dont la lumière a été calculée d'avance dans Blender''')
rem('L=L*om+Lk*mix(om,1.,.5);','#ifdef BETON\n        Lk*=2.2;\n        #endif\n        L=L*om+Lk*mix(om,1.,.5);')
# au -3, une lueur discrète suit chaque véhicule : on le voit même loin des lampes. LUEUR_PARKING : 0 = noir complet, 20 = conseillé, 60 = bien visible
rem('eclairerObjet(U.mats[0].userData.U,p.pos.x,y+1,p.pos.y)','eclairerObjet(U.mats[0].userData.U,p.pos.x,y+1,p.pos.y,fx,fz)')
rem('function eclairerObjet(U,x,y,z){','const LUEUR_PARKING=20;\nfunction eclairerObjet(U,x,y,z,fx=0,fz=0){ const l=eclairerObjet0(U,x,y,z); if(LETTRE==="F"&&y<(FI.H1-5)*K){ U.uL.value[2].set(x-fx*6.5,y+4.5,z-fz*6.5); U.uLC.value[2].set(LUEUR_PARKING*.85,LUEUR_PARKING*.95,LUEUR_PARKING*1.2); } return l; }\nfunction eclairerObjet0(U,x,y,z){')
# ---- serres : buée et gouttes sur l'objectif
rem('fragmentShader:fs,uniforms:un','fragmentShader:fs,uniforms:un',h.count('fragmentShader:fs,uniforms:un'))
rem('uniform float g,uT,fd;uniform vec2 p;','''uniform float g,uT,fd;uniform vec2 p;uniform vec4 bu;
  float hB(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*45758.5453);}
  // gouttes : grille de cellules, une goutte au hasard dans chacune, certaines glissent ; rend le décalage de l'image, et la netteté sous la goutte
  vec3 gouttes(vec2 u,float k){ vec3 o=vec3(0.); for(int j=0;j<3;j++){ float n=j==0?7.:j==1?13.:24.; vec2 q=vec2(u.x*bu.z,u.y)*n; float gl=j==0?1.:0.; q.y+=gl*uT*(.10+.25*hB(vec2(floor(q.x),3.))); vec2 c=floor(q); float r=hB(c+float(j)*17.); if(r>k*(j==2?.55:.42)) continue; vec2 e=q-c-vec2(.3+.4*hB(c+5.1),.3+.4*hB(c+9.7)); e.y*=gl>0.?.72:.9; float ra=.10+.17*hB(c+2.3),d=length(e)/ra; if(d<1.){float m=smoothstep(1.,.72,d); o=vec3(-e/ra*.055*m,max(o.z,m));} } return o; }''')
rem('vec3 hl=texture2D(h,u).rgb;','if(bu.x>.004||bu.y>.004){ vec3 go=gouttes(u,bu.y); float v=bu.x*(.42+.9*smoothstep(.02,.45,r2))*(1.-go.z); vec3 fl=textureLod(h,u,0.).rgb*.26; c=mix(c,fl+vec3(.010,.014,.012),clamp(v,0.,.80)); if(go.z>0.){ vec3 q2=texture2D(t,clamp(u+go.xy,.002,.998)).rgb; c=mix(c,q2*1.08+vec3(.02)*smoothstep(.02,.05,go.y),go.z); } } vec3 hl=texture2D(h,u).rgb;')
rem('fd:{value:1},p:{value:new THREE.Vector2()}});','fd:{value:1},p:{value:new THREE.Vector2()},bu:{value:new THREE.Vector4()}});')
rem('  const U=mFin.uniforms,R=REGLAGES;','''  { // dans les serres : bouffée de buée en entrant, puis voile léger et gouttes ; dehors tout sèche en quelques secondes
    const t=uTemps.value, dt=Math.min(.1,Math.max(0,t-(cam._bt??t))); cam._bt=t; const s=LETTRE==="D"&&zc==="serres"; if(s&&!cam._bs) cam._bv=1; cam._bs=s; cam._bv=Math.max(0,(cam._bv||0)-dt*.45); const v=(s?.15+.65*cam._bv:0)*REGLAGES.buee, g=(s?1:0)*REGLAGES.gouttes;
    cam._b0=(cam._b0||0)+(v-(cam._b0||0))*Math.min(1,dt*(s?5:.9)); cam._b1=(cam._b1||0)+(g-(cam._b1||0))*Math.min(1,dt*(s?1.2:.35)); mFin.uniforms.bu.value.set(cam._b0,cam._b1,w/h,0); }
  const U=mFin.uniforms,R=REGLAGES;''')
rem('  // Projections d\'eau derrière les roues.','''  // Serres : buée sur l'image (0 = aucune, 1 = conseillé, 1.5 = très dense) et gouttes sur l'objectif (0 = aucune, 0.8 = conseillé, 1.5 = beaucoup)
  buee: 1.0, gouttes: 0.8,
  // Projections d'eau derrière les roues.''')
rem('if(MOBILE){ REGLAGES.imagesParSeconde','if(MOBILE){ REGLAGES.gouttes*=.6; REGLAGES.imagesParSeconde')
# ---- menu : six cartes sur deux rangées
rem('  .trk .tcard.sel{','''  #tsel{display:grid;grid-template-columns:repeat(3,204px);gap:10px;justify-content:center;} #tsel .tcard canvas{height:64px;width:auto;max-width:100%;margin-left:auto;margin-right:auto;display:block;}
  @media(max-width:720px){ #tsel{grid-template-columns:repeat(2,minmax(0,1fr));} #tsel .tcard{width:auto!important;} } @media(max-height:900px){ #tsel .tdesc{display:none;} #tsel .tcard canvas{height:48px;} }
  .mob #tsel{grid-template-columns:repeat(3,minmax(0,180px));gap:6px;} .mob #tsel .tcard{width:auto!important;} .mob #tsel .tcard canvas{display:none;} .mob #tsel .tname{min-height:0!important;font-size:13px;}
  .trk .tcard.sel{''')
open(F,'w',encoding='utf8').write(h); print('six circuits',len(h))
