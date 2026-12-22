/* ====================== 1. la cellule pariétale ====================== */
/* L'estomac : la cellule pariétale creuse un canalicule, y déverse des protons
   et atteint pH 1. Échelle illustrée (≈ 20 µm). */
function sceneCellule(){
  const s=new THREE.Scene(),U=groupes(),O=[],T=[];let id=1;
  /* lumière gastrique en haut, cellule au milieu, capillaire en bas */
  O.push({p:[0,0,-1.2],e:[8.4,6.2,5.4],c:[.99,.85,.72],id:id++,a:.2,bosse:.05,coupe:1},
         {p:[-12.4,1,-2.6],e:[5.4,4.4,4.2],c:[.97,.82,.74],id:id++,a:.6,bosse:.07},
         {p:[12.6,-1,-2.2],e:[5.2,4.2,4],c:[.97,.82,.74],id:id++,a:1.2,bosse:.07},
         {p:[2.2,1.6,-3.6],e:[2.2,1.9,1.7],c:C.noyau,id:id++,a:.4,bosse:.07});
  /* le canalicule : une cheminée qui descend dans la cellule, ouverte vers la lumière */
  const CAN=[];for(let i=0;i<13;i++){const z=4.2-i*.62,r=2.5-i*.085;
    for(let j=0;j<26;j++){const a=j/26*6.283+i*.12;
      CAN.push({p:[Math.cos(a)*r,Math.sin(a)*r*.8,z],r:.3,c:[.98,.75,.62],id:40+j%7,l:[Math.cos(a)*r,Math.sin(a)*r*.8]})}}
  /* mitochondries : la cellule pariétale en est bourrée */
  for(let i=0;i<22;i++){const a=alea()*6.283,r=3.6+alea()*3.4;
    O.push({p:[Math.cos(a)*r,Math.sin(a)*r*.75,-2.4+alea()*4],e:[1.1,.52,.52],c:C.mito,id:id++,a:alea()*3,bosse:.22,g:0})}
  s.add(blobs(O,U,30));
  /* pompes dans la paroi du canalicule, et tubulovésicules qui viennent s'y ajouter */
  const pom=[],tub=[];
  for(let i=0;i<34;i++){const a=alea()*6.283,k=alea(),z=4-k*7,r=2.5-k*.95;
    pom.push({p:[Math.cos(a)*r,Math.sin(a)*r*.8,z],r:.42,c:C.prot,id:60+i,act:alea()})}
  for(let i=0;i<26;i++){const a=alea()*6.283,r=4.4+alea()*2.6;
    tub.push({p:[Math.cos(a)*r,Math.sin(a)*r*.75,-1+alea()*3.4],r:.46,c:C.cyc,id:100+i})}
  const mP=spheres(pom,U),mT=spheres(tub,U);s.add(mP,mT,spheres(CAN,U));
  /* protons sécrétés, potassium recyclé, oméprazole */
  const NH=120,H=Array.from({length:NH},(_,i)=>({i,p:pom[i%pom.length],on:0,a:alea()*6.28}));
  const mH=spheres(H.map((o)=>({p:[0,0,-99],r:.16,c:C.acide,id:150+o.i})),U);s.add(mH);
  const NO=34,om=Array.from({length:NO},(_,i)=>({i,a:alea()*6.283,r:7+alea()*5,z:alea(),c:pom[i%pom.length],on:0}));
  const mO=spheres(om.map((o)=>({p:[0,0,-99],r:.34,c:C.jaune,id:190+o.i})),U);s.add(mO);
  const ph=()=>mix(5.5,1,sm(.12,.55,etat.t));
  return{s,U:[U],nm:1000,uAO:1.1,saut:.06,ao:.8,r:[14,40,78],y:.45,p:.26,cib:V(0,0,-.4),br:[40,96],near:1,far:220,
    titre:()=>etat.t<.12?'La cellule au repos':etat.t<.62?'La cellule sécrète':"L'oméprazole arrive",
    ici:'20 µm de large',nav:'Cellule',cur:["Repas, puis prise d'oméprazole",'Repos','Pompes bloquées'],duree:12,
    txt:()=>etat.t<.12?`<p>La <b>cellule pariétale</b> de l'estomac creuse un <b>canalicule</b> ouvert sur la lumière gastrique. Au repos, ses pompes attendent, rangées dans des vésicules (violettes) à l'intérieur de la cellule.</p>`
      :etat.t<.62?`<p>Le repas déclenche tout : les vésicules fusionnent avec le canalicule, les <b>pompes à protons</b> s'y installent et expulsent des protons contre un gradient énorme. Le pH tombe vers 1.</p><p>Chaque proton sorti est échangé contre un ion potassium qui rentre.</p>`
      :`<p>L'oméprazole arrive par le sang sous une forme <b>inactive</b>. C'est une base faible : elle ne se concentre que là où il y a de l'acide, c'est-à-dire dans ce canalicule.</p><p>Là, l'acidité la transforme en quelques secondes en une forme réactive qui se fixe <b>définitivement</b> sur les pompes. Il faudra en fabriquer de nouvelles : l'effet dure des jours, bien plus longtemps que le médicament dans le sang.</p>`,
    act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Lancer le repas',jouer],['Zoomer sur la pompe',()=>aller(1),1]],
    mes:()=>[[`pH ${fr(ph(),1)}`,'dans le canalicule (ordre de grandeur)'],[etat.t<.62?'actives':'bloquées','les pompes du canalicule']],vif:1,
    src:"Échelle illustrée : proportions simplifiées, pompes et ions grossis. L'accumulation de l'oméprazole dans le compartiment acide et sa fixation covalente sont réelles.",
    et:[{t:'Lumière de l\'estomac',p:()=>V(0,0,5.6),d:1},{t:'Canalicule',p:()=>V(2.2,0,1.4),g:1},
      {t:'Pompes à protons',p:()=>V(-2.1,0,.4),g:1},{t:'Vésicules de réserve',p:()=>V(5.8,0,1.2),si:()=>etat.t<.4},
      {t:'Mitochondries',p:()=>V(-6.4,0,-2.6),g:1},{t:'Noyau',p:()=>V(2.2,1.6,-3.6)},
      {t:'Oméprazole',p:()=>V(7.4,0,-4.2),si:()=>etat.t>.62}],
    maj(t,dt){
      U.uCut.value.set(Math.sin(orb.y),-Math.cos(orb.y),1.4);
      const sec=sm(.12,.55,etat.t),blo=sm(.66,.92,etat.t);
      /* les vésicules rejoignent la paroi du canalicule */
      const tb=mT.geometry.attributes.aA;
      tub.forEach((o,i)=>{const c=pom[i%pom.length],k=sec;
        tb.setXYZW(i,mix(o.p[0],c.p[0],k),mix(o.p[1],c.p[1],k),mix(o.p[2],c.p[2],k),k>.9?0:.46*(1-k*.4))});tb.needsUpdate=true;
      const pa=mP.geometry.attributes.aA;
      pom.forEach((o,i)=>{const on=sec>o.act*.8;pa.setXYZW(i,o.p[0],o.p[1],o.p[2],on?.42:.3);
        const c=pa.getW(i)});pa.needsUpdate=true;
      /* protons expulsés vers la lumière */
      const h=mH.geometry.attributes.aA;
      H.forEach((o)=>{const actif=sec>.3&&blo<.75;
        if(!o.on&&actif&&alea()<dt*3.2){o.on=t}
        if(!o.on){h.setXYZW(o.i,0,0,-99,0);return}
        const k=(t-o.on)/1.1;if(k>1){o.on=0;h.setXYZW(o.i,0,0,-99,0);return}
        const q=o.p.p,r=Math.hypot(q[0],q[1])||1,d=1+k*1.4;
        h.setXYZW(o.i,q[0]/r*(r+ .5)*1+Math.cos(o.a)*.3*k,q[1]/r*(r+.5)+Math.sin(o.a)*.3*k,mix(q[2],5.6,k*k),.16)});h.needsUpdate=true;
      /* oméprazole : du sang vers le canalicule, puis sur les pompes */
      const m=mO.geometry.attributes.aA;
      om.forEach((o)=>{const k=clamp(blo*1.5-o.z*.5);
        const x=mix(Math.cos(o.a)*o.r,o.c.p[0],k),y=mix(Math.sin(o.a)*o.r*.8,o.c.p[1],k),z=mix(-5.4,o.c.p[2],k);
        m.setXYZW(o.i,x,y,z,k>.02?.34:0)});m.needsUpdate=true}}}

/* ====================== 2. la pompe dans la membrane ====================== */
const VON=CENTRE(LIG.von),KPR=LIG.k.filter((a)=>Math.hypot(...a.p.map((v,i)=>v-VON.toArray()[i]))<26);
function scenePompe(){
  return sceneProteine({
    couleurs:{A:C.prot,B:C.gg},groupes:{A:1,B:1},
    ligs:{von:{c:C.jaune,g:2,gros:1.15},k:{c:C.ion,g:3,gros:1.6,filtre:(a)=>KPR.includes(a)}},
    morph:(t)=>sm(.1,.9,t),
    zmem:24,rayonMem:petit?56:72,
    cam:{r:[80,300,470],y:.5,p:.12,cib:V(0,0,-14),br:[290,540],near:20,far:1100,uAO:8,saut:1.8,coupe:9},
    anim(U,t){const k=etat.t;U.uS.value[2]=sm(.55,.95,k);U.uS.value[3]=sm(.45,.05,k);
      U.uFen.value.set(VON.x,VON.y,VON.z,7)},
    texte:{titre:'La pompe à protons',ici:'16 nm de haut',nav:'Pompe',
      cur:['Cycle de la pompe','Potassium capté','Bloquée'],duree:8,
      txt:()=>`<p>La pompe (H⁺/K⁺-ATPase) a une grande partie <b>dans le cytoplasme</b> : ce sont ses moteurs, qui coupent l'ATP. Chaque coup d'ATP fait basculer la partie membranaire et échange un proton sortant contre un <b>potassium entrant</b> (bleu).</p><p>${etat.t<.45?"Ici, le potassium est pris en charge au cœur de la membrane.":"Ici, un bloqueur (jaune) s'est glissé dans le passage du potassium : le cycle s'arrête."}</p><p>Déplacez le curseur : les atomes vont d'une structure à l'autre.</p>`,
      act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Faire tourner la pompe',jouer],['Zoomer dans le site',()=>aller(2),1]],
      mes:()=>[['3','protons pour un ATP (environ)'],['10⁶','rapport de concentration en H⁺ entre les deux faces']],vif:1,
      src:'Structures <a href="https://www.rcsb.org/structure/5YLU">5YLU</a> (pompe bloquée par le vonoprazan) et <a href="https://www.rcsb.org/structure/6JXH">6JXH</a> (potassium capté). Le trajet entre les deux est interpolé. Lipides illustrés.',
      et:[{t:'Moteurs ATP',p:()=>V(0,0,-62),d:1},{t:'Membrane',p:()=>V(-56,0,0),d:1},
        {t:'Lumière de l\'estomac',p:()=>V(-56,0,32),d:1},
        {t:'Potassium',p:()=>CENTRE(KPR),si:()=>etat.t<.5},{t:'Bloqueur',p:()=>VON,si:()=>etat.t>.5}]}})}

/* ====================== 3. le site du potassium ====================== */
const CLES={
 'A:813':['Cys813',"La cystéine clé : l'oméprazole activé forme avec elle un <b>pont disulfure</b>. La pompe est alors neutralisée pour de bon.",0,0,'SG'],
 'A:795':['Glu795',"Charge négative qui accueille le potassium au cœur de la membrane."],
 'A:343':['Glu343',"Deuxième carboxylate du site du potassium."],
 'A:339':['Ala339',"Liaison hydrogène avec l'azote du bloqueur (2,7 Å), par son carbonyle de squelette."],
 'A:335':['Ala335',"Borde le couloir du potassium."],
 'A:799':['Tyr799',"Grande paroi aromatique du passage."],
 'A:811':['Leu811',"Paroi hydrophobe, juste avant Cys813."],
 'A:141':['Leu141',"Paroi du couloir, côté lumière."],
 'A:138':['Asn138',"Bord supérieur du site."],
 'A:137':['Asp137',"Bord du vestibule, côté lumière de l'estomac."],
 'A:334':['Met334',"Paroi souple du couloir."],
 'A:792':['Asn792',"Participe à la cage du potassium."],
};
function scenePocheK(){
  return scenePoche({chaines:'A',cles:CLES,centre:'von',
    ligs:{von:{c:C.jaune,g:1},k:{c:C.ion,g:2,filtre:(a)=>KPR.includes(a)}},
    actif:()=>etat.cat,bascule:['von','k'],ecart:7,pres:8,
    cam:{r:[13,36,66],y:1.6,p:.18,br:[38,62],near:1,far:140,uAO:1.9,saut:.35},
    texte:{titre:'Le site, atome par atome',ici:'1,5 nm de large',nav:'Atomes',
      txt:()=>etat.cat==='von'?`<p>Voici le couloir par lequel le potassium descend jusqu'au cœur de la pompe. Un <b>bloqueur</b> (jaune) s'y coince et ferme le passage : plus d'échange, plus d'acide.</p><p>La molécule montrée est le <b>vonoprazan</b>, qui se fixe sans liaison covalente. L'<b>oméprazole</b>, lui, s'accroche par un pont disulfure sur <b>Cys813</b>, juste là — aucune structure publique ne le montre, mais la cible est la même.</p>`
        :`<p>Sans bloqueur, ce sont les <b>ions potassium</b> (bleus) qui occupent ce couloir. Deux charges négatives, <b>Glu795</b> et <b>Glu343</b>, les attirent au cœur de la membrane.</p><p>C'est en prenant leur place qu'un IPP arrête la sécrétion d'acide.</p>`,
      act:()=>[['Bloqueur',()=>{etat.cat='von';ecrire()},etat.cat!=='von'],['Potassium',()=>{etat.cat='k';ecrire()},etat.cat!=='k']],
      mes:()=>etat.cat==='von'?[[DIST('von','A',339)+' Å',"entre son azote et le squelette d'Ala339"],['covalente',"la liaison de l'oméprazole sur Cys813"]]
        :[['2','charges négatives qui retiennent le potassium'],['K⁺','échangé contre chaque proton sorti']],
      src:'Distances mesurées dans <a href="https://www.rcsb.org/structure/5YLU">5YLU</a> (vonoprazan) et <a href="https://www.rcsb.org/structure/6JXH">6JXH</a> (potassium). La fixation de l\'oméprazole sur Cys813 est établie par la biochimie, pas par une structure. Touchez un acide aminé pour son rôle.'}})}

const PAGE={nav:[['Cellule','20 µm'],['Pompe','16 nm'],['Atomes','1,5 nm']],
  scenes:[sceneCellule,scenePompe,scenePocheK]};
