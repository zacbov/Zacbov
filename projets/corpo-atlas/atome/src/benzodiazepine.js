/* ====================== 1. la synapse inhibitrice ====================== */
/* Un interneurone GABAergique freine un neurone excitateur. Échelle illustrée (≈ 2 µm). */
function sceneSynapse(){
  const s=new THREE.Scene(),U=groupes(),T=[],O=[];let id=1;
  O.push({p:[0,0,4.1],e:[5.4,4.6,3.9],c:[.86,.93,.86],id:id++,a:.3,bosse:.05,coupe:1},
         {p:[-7.6,.6,6.6],e:[3.4,2.6,2.3],c:[.86,.93,.86],id:id++,a:1.1,bosse:.08},
         {p:[0,0,-4.7],e:[7.6,5.8,4.4],c:[.98,.86,.82],id:id++,a:.15,bosse:.05,coupe:1},
         {p:[9.2,-1.2,-6.6],e:[3.4,2.6,2.6],c:[.98,.86,.82],id:id++,a:.4,bosse:.08});
  for(let i=0;i<7;i++){const x=-7.6-i*2.3,z=6.6+Math.sin(i*.6)*.5;
    T.push({a0:[x,.6,z],a1:[x-2.4,.6,z+Math.sin((i+1)*.6)*.5],b0:[x,.6,z],b1:[x-2.4,.6,z+Math.sin((i+1)*.6)*.5],c:[...[.86,.93,.86],1],g:[0],rr:7.5})}
  for(let i=0;i<3;i++)O.push({p:[-2+i*2,1.4+alea(),4.6+alea()*1.6],e:[1.1,.6,.6],c:C.mito,id:id++,a:alea()*3,bosse:.2,g:0});
  O.push({p:[1.2,1.2,-6.6],e:[2.4,2,1.8],c:C.noyau,id:id++,a:.5,bosse:.08});
  s.add(blobs(O,U,34));
  const NV=44,ves=Array.from({length:NV},(_,i)=>({i,p:[(alea()-.5)*7,(alea()-.5)*5.6,1.6+alea()*4.4],d:i<10,t:-1}));
  ves.filter((v)=>v.d).forEach((v,j)=>{v.p=[-3.6+j*.8,(alea()-.5)*1.4,.62]});
  const mV=spheres(ves.map((v)=>({p:v.p,r:.42,c:C.vesic,id:60+v.i})),U);s.add(mV);
  /* GABA libéré dans la fente */
  const NG=110,ga=Array.from({length:NG},(_,i)=>({i,x:0,y:0,on:0,a:alea()*6.28,v:.5+alea()}));
  const mG=spheres(ga.map((o)=>({p:[0,0,-99],r:.12,c:C.ampc,id:150+o.i})),U);s.add(mG);
  /* récepteurs GABA-A sur la membrane du neurone cible */
  const rec=[];for(let i=0;i<16;i++)rec.push({p:[(alea()-.5)*9,(alea()-.5)*5.6,-.3],r:.4,c:C.prot,id:200+i,ouv:0});
  s.add(spheres(rec,U));
  /* chlorure : entre quand un récepteur est ouvert */
  const NC=150,cl=Array.from({length:NC},(_,i)=>({i,r:rec[i%rec.length],on:0,a:alea()*6.28}));
  const mC=spheres(cl.map((o)=>({p:[0,0,-99],r:.15,c:C.chlore,id:30+o.i})),U);s.add(mC);
  /* diazépam : se pose sur les récepteurs */
  const ND=22,dz=Array.from({length:ND},(_,i)=>({i,a:alea()*6.28,r:4+alea()*5,z:alea(),c:rec[i%rec.length]}));
  const mD=spheres(dz.map((o)=>({p:[0,0,-99],r:.3,c:C.jaune,id:90+o.i})),U);s.add(mD);
  s.add(batons(T,U,.06));
  let ouvN=0,moy=2;
  return{s,U:[U],nm:100,uAO:.9,saut:.05,ao:.85,r:[17,46,88],y:.5,p:.12,cib:V(0,0,.4),br:[46,108],near:1,far:240,
    titre:()=>etat.c>.5?'La synapse qui freine':'La synapse sous benzodiazépine',ici:'2 µm de large',nav:'Synapse',
    txt:()=>etat.c>.5?`<p>Un interneurone libère du <b>GABA</b>, le frein du système nerveux. En face, les récepteurs <b>GABA-A</b> sont des canaux : quand deux molécules de GABA s'y fixent, ils laissent entrer du <b>chlorure</b> (bleu).</p><p>Cette entrée de charges négatives éloigne le neurone de son seuil : il se tait.</p>`
      :`<p>Le diazépam (jaune) ne se fixe pas là où se fixe le GABA, et <b>n'ouvre rien tout seul</b>.</p><p>Il se glisse dans une poche voisine et rend le canal plus sensible : pour la même quantité de GABA, le canal s'ouvre plus souvent. Le frein devient plus fort — d'où l'anxiolyse, le sommeil, et le risque de dépression respiratoire avec l'alcool ou un opioïde.</p>`,
    act:()=>[etat.c>.5?['Ajouter le diazépam',()=>{etat.c=0;ecrire()}]:['Retirer le diazépam',()=>{etat.c=1;ecrire()},1],
      ['Zoomer sur le récepteur',()=>aller(1),1]],
    mes:()=>[[`${fr(moy,1)}`,'canaux ouverts en même temps (modèle)'],[etat.cc>.5?'court':'prolongé',"temps d'ouverture"]],vif:1,
    src:"Échelle illustrée : proportions simplifiées, vésicules, récepteurs et ions grossis.",
    et:[{t:'Interneurone GABA',p:()=>V(-9.6,.6,8.4),g:1},{t:'Vésicules de GABA',p:()=>V(1.8,-1.4,5.2)},
      {t:'Récepteurs GABA-A',p:()=>V(-5.4,1.4,-.3),g:1},{t:'Chlorure',p:()=>V(5.6,0,-2.4)},
      {t:'Diazépam',p:()=>V(5.2,2.6,2.2),si:()=>etat.cc<.75},{t:'Neurone freiné',p:()=>V(0,0,-6.6),g:1}],
    maj(t,dt){
      U.uCut.value.set(Math.sin(orb.y),-Math.cos(orb.y),1.1);
      const per=1.9,on=(t%per)/per,pr=etat.cc>.5?1:.55;
      if(on<dt/per)for(const v of ves)if(v.d&&alea()<pr)v.t=t;
      const b=mV.geometry.attributes.aA;
      ves.forEach((v,i)=>{let z=v.p[2],r=.42;
        if(v.t>0){const k=(t-v.t)/.35;if(k<1){z=mix(v.p[2],.22,k);r=.42*(1-k*.8)}else{r=0;if(k>1.6&&v.d)v.t=-1}}
        b.setXYZW(i,v.p[0],v.p[1],z,r)});b.needsUpdate=true;
      const g=mG.geometry.attributes.aA;let gabaDispo=0;
      ga.forEach((o)=>{const src=ves.find((v)=>v.t>0&&t-v.t<.9);
        if(!o.on&&src&&alea()<dt*8){o.on=t;o.x=src.p[0];o.y=src.p[1]}
        if(!o.on){g.setXYZW(o.i,0,0,-99,0);return}
        const k=(t-o.on)/.9;if(k>1){o.on=0;g.setXYZW(o.i,0,0,-99,0);return}
        gabaDispo++;g.setXYZW(o.i,o.x+Math.cos(o.a)*k*1.8*o.v,o.y+Math.sin(o.a)*k*1.8*o.v,mix(.16,-.26,k),.12*(1-k*.4))});g.needsUpdate=true;
      /* un récepteur s'ouvre quand du GABA passe ; la benzodiazépine prolonge l'ouverture */
      const duree=etat.cc>.5?.5:1.15;ouvN=0;
      const re=spheres,ra=mC.geometry.attributes.aA;
      for(const r of rec){if(!r.ouv&&gabaDispo>6&&alea()<dt*2.6*(etat.cc>.5?1:1.5))r.ouv=t;
        if(r.ouv&&t-r.ouv>duree)r.ouv=0;if(r.ouv)ouvN++}
      moy=mix(moy,ouvN,.06);
      cl.forEach((o)=>{if(!o.on&&o.r.ouv&&alea()<dt*5)o.on=t;
        if(!o.on){ra.setXYZW(o.i,0,0,-99,0);return}
        const k=(t-o.on)/.7;if(k>1){o.on=0;ra.setXYZW(o.i,0,0,-99,0);return}
        ra.setXYZW(o.i,o.r.p[0]+Math.cos(o.a)*(1-k)*1.4,o.r.p[1]+Math.sin(o.a)*(1-k)*1.4,mix(.6,-2.6,k),.15)});ra.needsUpdate=true;
      const d=mD.geometry.attributes.aA,ar=1-etat.cc;
      dz.forEach((o)=>{const k=clamp(ar*1.6-o.z*.6);
        d.setXYZW(o.i,mix(o.c.p[0]+Math.cos(o.a)*o.r,o.c.p[0]+.5,k),mix(o.c.p[1]+Math.sin(o.a)*o.r,o.c.p[1],k),
          mix(6+o.z*3,o.c.p[2]+.5,k),k>.02?.3:0)});d.needsUpdate=true}}}

/* ====================== 2. le récepteur GABA-A ====================== */
const AXE=CENTRE(AT.filter((a)=>a.a==='CA'&&Math.abs(a.p[2])<18));console.log('axe',AXE.x.toFixed(1),AXE.y.toFixed(1));
const SITE=(c,n)=>CENTRE(LIG[c].filter((a)=>a.c===n[0]&&a.n===n[1]));
function sceneCanal(){
  const dz=SITE('dzp',['D',404]),g1=SITE('gaba',['A',405]),g2=SITE('gaba',['C',405]);
  return sceneProteine({
    couleurs:{A:C.gb,C:C.gb,B:C.prot,D:C.prot,E:C.cyc},
    coupeProt:1,
    groupes:{A:1,B:1,C:1,D:1,E:1},
    ligs:{dzp:{c:C.jaune,g:0,filtre:(a)=>a.c==='D'&&a.n===404,gros:1.4},
          gaba:{c:C.ampc,g:0,gros:1.5}},
    zmem:24,rayonMem:petit?58:74,
    cam:{r:[72,270,430],y:.3,p:.08,cib:V(AXE.x,AXE.y,16),br:[250,480],near:18,far:1000,uAO:8,saut:1.6,coupe:-2.5,coupeC:AXE},
    flux:{n:40,r:2.2,c:C.chlore,h:62,sens:-1,x:AXE.x,y:AXE.y,
      ouvert:(t)=>sm(.15,.6,t),
      rayon:(u)=>Math.abs(u)<26?2.4:2.4+(Math.abs(u)-26)*.42,
      bloque:(u,ouv)=>u<2&&ouv<.45?1:0},
    texte:{titre:'Le récepteur GABA-A',ici:'15 nm de haut',nav:'Récepteur',
      cur:['Ouverture du canal','Fermé','Ouvert'],duree:6,
      txt:()=>`<p>Le récepteur est fait de <b>cinq sous-unités</b> autour d'un pore : deux α (vertes), deux β (bleues) et une γ (violette). Le GABA (rose) se fixe <b>entre β et α</b>, tout en haut. Le diazépam (jaune), lui, se glisse <b>entre α et γ</b>.</p><p>${etat.t<.4?"Canal fermé : le chlorure s'accumule au-dessus du pore.":"Canal ouvert : le chlorure traverse la membrane et entre dans le neurone."}</p>`,
      act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Ouvrir le canal',jouer],['Zoomer dans la poche',()=>aller(2),1]],
      mes:()=>[['5','sous-unités autour du pore'],['2 + 1','sites : deux pour le GABA, un pour la benzodiazépine']],vif:1,
      src:'Structure <a href="https://www.rcsb.org/structure/6X3X">6X3X</a> (récepteur α1β2γ2 humain avec GABA et diazépam, cryo-microscopie). La structure résolue est <b>fermée</b> : le passage du chlorure est illustré, pas mesuré. Lipides illustrés.',
      et:[{t:'Site du GABA',p:()=>g1,g:1},{t:'Site du GABA',p:()=>g2},{t:'Site des benzodiazépines',p:()=>dz},
        {t:'Milieu extérieur',p:()=>V(AXE.x-58,AXE.y,30),d:1},{t:'Intérieur du neurone',p:()=>V(AXE.x-58,AXE.y,-32),d:1},
        {t:'Chlorure',p:()=>V(AXE.x+16,AXE.y,48),si:()=>etat.t<.45}]}})}

/* ====================== 3. la poche des benzodiazépines ====================== */
const CLES={
 'D:102':['His102',"La pièce maîtresse : le cycle du diazépam s'empile contre elle. Les sous-unités α4 et α6 portent ici une arginine — et ne répondent à aucune benzodiazépine.",0,0,'CB'],
 'D:205':['Ser205',"Liaison hydrogène avec le carbonyle du diazépam (3,1 Å)."],
 'D:206':['Ser206',"Borde la poche, juste derrière Ser205."],
 'D:159':['Ser159',"Paroi α1 de la poche."],
 'D:160':['Tyr160',"Grande paroi aromatique côté α1 ; retient le flumazénil."],
 'D:204':['Gln204',"Bord supérieur de la poche."],
 'D:210':['Tyr210',"Ferme la poche par le haut."],
 'E:58':['Tyr58 (γ2)',"Côté γ2 : sans cette sous-unité, aucune benzodiazépine ne se fixe."],
 'E:60':['Asn60 (γ2)',"Contact direct avec le cycle chloré du diazépam."],
 'E:77':['Phe77 (γ2)',"Fond aromatique de la poche, côté γ2."],
 'E:142':['Thr142 (γ2)',"Liaison hydrogène avec le flumazénil."],
};
function scenePocheBzd(){
  const fD=(a)=>a.c==='D'&&a.n===404;
  return scenePoche({chaines:'DE',cles:CLES,centre:'dzp',
    rubanCoul:(a)=>a.c==='E'?C.cyc:C.ruban,
    ligs:{dzp:{c:C.jaune,g:1,filtre:fD},flu:{c:C.car2,g:2}},
    actif:()=>etat.cat,bascule:['dzp','flu'],ecart:8,
    cam:{r:[12,34,62],y:1.1,p:.25,br:[36,58],near:1,far:140,uAO:1.9,saut:.35},
    texte:{titre:'La poche, atome par atome',ici:'1,5 nm de large',nav:'Atomes',
      txt:()=>etat.cat==='dzp'?`<p>La poche se trouve <b>entre deux sous-unités</b>, α1 et γ2 : il faut les deux pour qu'une benzodiazépine se fixe. Le diazépam s'y coince par empilement contre <b>His102</b> et une liaison hydrogène sur <b>Ser205</b>.</p><p>Rien ici ne touche le site du GABA, 2 nm plus loin : le diazépam ne fait que rendre le canal plus facile à ouvrir.</p>`
        :`<p>Le <b>flumazénil</b> occupe exactement la même poche, avec une liaison hydrogène encore plus courte sur Ser205. Mais sa forme ne déplace pas His102 : il se fixe <b>sans rien moduler</b>.</p><p>C'est l'antidote : injecté, il chasse la benzodiazépine du site et lève la sédation en quelques minutes.</p>`,
      act:()=>[['Diazépam',()=>{etat.cat='dzp';ecrire()},etat.cat!=='dzp'],['Flumazénil (antidote)',()=>{etat.cat='flu';ecrire()},etat.cat!=='flu']],
      mes:()=>etat.cat==='dzp'?[[DIST('dzp','D',205)+' Å','entre son carbonyle et Ser205'],['α1 + γ2','les deux sous-unités nécessaires']]
        :[[DIST('flu','D',205)+' Å','entre son azote et Ser205'],['0','effet sur le canal']],
      src:'Distances mesurées dans <a href="https://www.rcsb.org/structure/6X3X">6X3X</a> (diazépam) et <a href="https://www.rcsb.org/structure/6X3U">6X3U</a> (flumazénil), chacune dans sa propre structure. Touchez un acide aminé pour son rôle.'}})}

const PAGE={nav:[['Synapse','2 µm'],['Récepteur','15 nm'],['Atomes','1,5 nm']],
  scenes:[sceneSynapse,sceneCanal,scenePocheBzd]};
