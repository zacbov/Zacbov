/* ====================== 1. le tubule proximal ====================== */
/* Le rein filtre tout le glucose du sang, puis le reprend dans le tubule proximal.
   Échelle illustrée (≈ 30 µm). */
function sceneTubule(){
  const s=new THREE.Scene(),U=groupes(),O=[],T=[];let id=1;
  /* paroi du tubule : des cellules côte à côte, bordure en brosse vers la lumière */
  const NC=7;
  for(let i=0;i<NC;i++){const x=-((NC-1)/2)*5.4+i*5.4;
    O.push({p:[x,0,-4.2],e:[2.5,3.4,3.1],c:[.97,.86,.76],id:id++,a:.1,bosse:.05,coupe:1},
           {p:[x,.6,-5.4],e:[.9,.8,.8],c:C.noyau,id:id++,a:.3,bosse:.08});
    for(let j=0;j<4;j++)O.push({p:[x+(alea()-.5)*3.4,(alea()-.5)*3.4,-3.4-alea()*2],e:[.62,.3,.3],c:C.mito,id:id++,a:alea()*3,bosse:.2,g:0})}
  /* capillaire sous l'épithélium */
  for(let i=0;i<9;i++){const x=-24+i*6;
    T.push({a0:[x,0,-9.4],a1:[x+6,0,-9.4],b0:[x,0,-9.4],b1:[x+6,0,-9.4],c:[...C.sang,1],g:[0],rr:26})}
  s.add(blobs(O,U,26));s.add(batons(T,U,.06));
  /* microvillosités : la bordure en brosse */
  const mv=[];
  for(let i=0;i<NC;i++){const x0=-((NC-1)/2)*5.4+i*5.4;
    for(let j=0;j<46;j++){const x=x0+(alea()-.5)*4.4,y=(alea()-.5)*5.2;
      for(let k=0;k<5;k++)mv.push({p:[x,y,-1.05+k*.28],r:.14,c:[.98,.84,.74],id:20+j%9})}}
  /* transporteurs : SGLT2 côté lumière, GLUT2 et pompe côté sang */
  const sg=[],gl=[];
  for(let i=0;i<NC;i++){const x0=-((NC-1)/2)*5.4+i*5.4;
    for(let j=0;j<5;j++)sg.push({p:[x0+(alea()-.5)*3.8,(alea()-.5)*4.6,-1.3],r:.42,c:C.prot,id:60+j});
    for(let j=0;j<3;j++)gl.push({p:[x0+(alea()-.5)*3.8,(alea()-.5)*4.6,-7.3],r:.42,c:C.cyc,id:80+j})}
  s.add(spheres([...mv,...sg,...gl],U));
  /* glucose filtré : il descend la lumière, et se fait reprendre */
  const NG=150,gu=Array.from({length:NG},(_,i)=>({i,x:-30+alea()*60,y:(alea()-.5)*5,z:1.5+alea()*4,
    s:sg[Math.floor(alea()*sg.length)],et:0,t0:0}));
  const mG=spheres(gu.map((o)=>({p:[0,0,-99],r:.3,c:C.sucre,id:120+o.i})),U);s.add(mG);
  /* gliflozine */
  const NF=40,fl=Array.from({length:NF},(_,i)=>({i,s:sg[i%sg.length],a:alea()*6.28,z:alea()}));
  const mF=spheres(fl.map((o)=>({p:[0,0,-99],r:.34,c:C.jaune,id:170+o.i})),U);s.add(mF);
  let pris=0,fuit=0,tot=1;
  return{s,U:[U],nm:1000,uAO:1.1,saut:.06,ao:.8,r:[20,62,124],y:.22,p:.3,cib:V(0,0,-2.4),br:[62,150],near:1.5,far:300,
    titre:()=>etat.c>.5?'Le tubule reprend le sucre':'Le sucre part dans les urines',ici:'30 µm de large',nav:'Tubule',
    txt:()=>etat.c>.5?`<p>Le rein filtre chaque jour environ 180 g de glucose, et le <b>reprend presque entièrement</b> dans le tubule proximal.</p><p>Le travail se fait en deux temps : <b>SGLT2</b> (bleu) le fait entrer depuis l'urine primitive en le couplant au sodium, puis GLUT2 (violet) le renvoie vers le sang.</p>`
      :`<p>La gliflozine (jaune) bouche SGLT2. Le glucose filtré continue son chemin et sort dans les urines : c'est la <b>glycosurie</b>, voulue cette fois.</p><p>Environ 60 à 80 g de sucre partent chaque jour. La glycémie baisse sans faire travailler l'insuline — et comme du sodium et de l'eau partent avec, la pression et la charge du cœur baissent aussi.</p><p>Le revers : du sucre dans les urines, donc plus de mycoses génitales, et le risque d'acidocétose même sans glycémie élevée.</p>`,
    act:()=>[etat.c>.5?['Donner la gliflozine',()=>{etat.c=0;ecrire()}]:['Arrêter la gliflozine',()=>{etat.c=1;ecrire()},1],
      ['Zoomer sur le transporteur',()=>aller(1),1]],
    mes:()=>[[`${Math.round(100*pris/Math.max(1,pris+fuit))} %`,'du glucose repris (modèle)'],
      [etat.cc>.5?'nulle':'forte','quantité de sucre dans les urines']],vif:1,
    src:"Échelle illustrée : proportions simplifiées, transporteurs et molécules grossis. Les ordres de grandeur (180 g filtrés, 60 à 80 g éliminés sous gliflozine) sont réels.",
    et:[{t:'Urine primitive',p:()=>V(0,0,5.4),d:1},{t:'Bordure en brosse',p:()=>V(-9,0,.4),g:1},
      {t:'SGLT2',p:()=>V(4.6,0,-1.3)},{t:'GLUT2',p:()=>V(-6.2,0,-7.3),g:1},
      {t:'Sang',p:()=>V(0,0,-11.4),d:1},{t:'Gliflozine',p:()=>V(9.4,0,-.2),si:()=>etat.cc<.8}],
    maj(t,dt){
      U.uCut.value.set(Math.sin(orb.y),-Math.cos(orb.y),2.2);
      const blo=1-etat.cc,b=mG.geometry.attributes.aA;
      gu.forEach((o)=>{
        if(o.et===0){o.x+=dt*5.5;
          if(o.x>30){o.x=-30;o.y=(alea()-.5)*5;o.s=sg[Math.floor(alea()*sg.length)]}
          /* assez près d'un transporteur libre : il est repris */
          if(Math.abs(o.x-o.s.p[0])<.5&&alea()<dt*4){if(alea()>blo){o.et=1;o.t0=t;pris++}else fuit++}
          b.setXYZW(o.i,o.x,o.y,o.z,.3);return}
        const k=(t-o.t0)/2.2;
        if(k>1){o.et=0;o.x=-30;o.y=(alea()-.5)*5;o.z=1.5+alea()*4;b.setXYZW(o.i,o.x,o.y,o.z,.3);return}
        /* de la lumière vers le sang, en passant par la cellule */
        const z=mix(1.4,-9.4,sm(0,1,k)),x=mix(o.s.p[0],o.s.p[0]+(alea()-.5)*.1,k),y=mix(o.y,o.s.p[1],sm(0,.4,k));
        b.setXYZW(o.i,x,y,z,.3)});b.needsUpdate=true;
      const f=mF.geometry.attributes.aA;
      fl.forEach((o)=>{const k=clamp(blo*1.5-o.z*.5);
        f.setXYZW(o.i,mix(o.s.p[0]+Math.cos(o.a)*6,o.s.p[0],k),mix(o.s.p[1]+Math.sin(o.a)*6,o.s.p[1],k),
          mix(6.4,o.s.p[2]+.5,k),k>.02?.34:0)});f.needsUpdate=true;
      if(pris+fuit>260){pris*=.5;fuit*=.5}}}}

/* ====================== 2. le transporteur SGLT2 ====================== */
const EMP=CENTRE(LIG.emp);
function sceneTransporteur(){
  const axe=CENTRE(AT.filter((a)=>a.a==='CA'&&a.c==='A'&&Math.abs(a.p[2])<12));
  return sceneProteine({
    couleurs:{A:C.prot,B:C.gg},groupes:{A:1,B:1},coupeProt:1,
    ligs:{emp:{c:C.jaune,g:2,gros:1.15}},
    zmem:22,rayonMem:petit?48:62,
    cam:{r:[52,180,300],y:1.5,p:.08,cib:V(axe.x,axe.y,0),br:[170,330],near:12,far:700,uAO:6,saut:1.3,coupe:-2,coupeC:axe},
    anim(U,t){U.uS.value[2]=sm(.35,.7,etat.t)},
    texte:{titre:'Le transporteur SGLT2',ici:'8 nm de haut',nav:'Transporteur',
      cur:['Blocage du transporteur','Transport libre','Bloqué par la gliflozine'],duree:6,
      txt:()=>`<p>SGLT2 n'est pas un canal : c'est une <b>navette</b>. Elle fixe un sodium et un glucose du côté de l'urine, bascule, et les relâche dans la cellule. Le sodium descend son gradient et paie le voyage du sucre — c'est pour cela que la pompe sodium-potassium, à l'autre bout de la cellule, est indispensable.</p><p>${etat.t<.45?'Ici, le passage est libre.':"Ici, la gliflozine (jaune) occupe la place du sucre et bloque la bascule."}</p><p>La petite chaîne verte à côté est <b>MAP17</b>, sans laquelle SGLT2 ne fonctionne pas.</p>`,
      act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Bloquer le transporteur',jouer],['Zoomer dans le site',()=>aller(2),1]],
      mes:()=>[['1 + 1','un sodium pour un glucose'],['≈ 90 %','du glucose filtré repris par SGLT2']],vif:1,
      src:'Structure <a href="https://www.rcsb.org/structure/7VSI">7VSI</a> (SGLT2 humain avec MAP17 et empagliflozine, cryo-microscopie). Le mouvement de bascule est illustré, pas mesuré : une seule conformation est résolue. Lipides illustrés.',
      et:[{t:'Site du sucre',p:()=>EMP},{t:'MAP17',p:()=>CENTRE(AT.filter((a)=>a.c==='B')),g:1},
        {t:'Urine primitive',p:()=>V(axe.x-46,axe.y,26),d:1},{t:'Intérieur de la cellule',p:()=>V(axe.x-46,axe.y,-28),d:1}]}})}

/* ====================== 3. le site du sucre ====================== */
const CLES={
 'A:287':['Ser287',"Liaison hydrogène avec un hydroxyle du sucre (2,6 Å) : une des prises qui font croire au transporteur qu'il tient du glucose."],
 'A:454':['Asp454',"Carboxylate qui saisit l'hydroxyle en 6 du sucre (3,0 Å)."],
 'A:98':['Phe98',"Contact le plus serré (2,4 Å) : son squelette ferme la cage autour du sucre.",0,0,'CZ'],
 'A:99':['Glu99',"Retient un autre hydroxyle du sucre."],
 'A:75':['Asn75',"Participe au réseau de liaisons hydrogène du site."],
 'A:321':['Lys321',"Charge positive qui complète la cage du sucre."],
 'A:457':['Gln457',"Liaison hydrogène avec l'hydroxyle en 2."],
 'A:87':['Thr87',"Liaison hydrogène avec la partie non sucrée de la molécule."],
 'A:80':['His80',"Verrou de la porte extérieure : la gliflozine l'empêche de se refermer.",0,0,'NE2'],
 'A:290':['Tyr290',"Grande paroi aromatique contre laquelle s'empile le cycle chloré.",0,0,'OH'],
 'A:453':['Phe453',"Paroi aromatique du vestibule extérieur.",0,0,'CZ'],
 'A:84':['Leu84',"Paroi hydrophobe du couloir de sortie."],
};
function scenePocheSucre(){
  return scenePoche({chaines:'A',cles:CLES,centre:'emp',
    ligs:{emp:{c:C.jaune,g:0}},actif:()=>'emp',pres:9,
    cam:{r:[13,36,66],y:2.9,p:.18,br:[38,62],near:1,far:140,uAO:1.9,saut:.35},
    texte:{titre:'Le site, atome par atome',ici:'1,5 nm de large',nav:'Atomes',
      txt:()=>`<p>La gliflozine est une molécule en deux parties. D'un côté un <b>sucre</b> (un glucose modifié) qui se glisse exactement là où va le vrai glucose : huit liaisons hydrogène le tiennent, sur <b>Ser287</b>, <b>Asp454</b>, <b>Glu99</b>, <b>Gln457</b>, <b>Asn75</b>, <b>Lys321</b>…</p><p>De l'autre côté un <b>bras aromatique</b> qui, lui, n'a rien à faire là : il reste coincé dans le vestibule extérieur, contre <b>Tyr290</b>, et empêche la navette de basculer.</p><p>Le sucre donne l'affinité, le bras donne le blocage : c'est tout le principe des gliflozines.</p>`,
      act:()=>[['Zoomer sur le transporteur',()=>aller(1),1]],
      mes:()=>[['8','liaisons hydrogène mesurées'],[DIST('emp','A',287)+' Å','la plus courte, sur Ser287']],
      src:'Distances mesurées dans <a href="https://www.rcsb.org/structure/7VSI">7VSI</a>. Touchez un acide aminé pour son rôle.'}})}

const PAGE={nav:[['Tubule','30 µm'],['Transporteur','8 nm'],['Atomes','1,5 nm']],
  scenes:[sceneTubule,sceneTransporteur,scenePocheSucre]};
