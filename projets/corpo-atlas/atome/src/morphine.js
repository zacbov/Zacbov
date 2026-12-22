/* ====================== 1. la synapse de la douleur ====================== */
/* Corne dorsale de la moelle : la fibre nociceptive arrive, libère ses vésicules,
   le deuxième neurone transmet vers le cerveau. Échelle illustrée (≈ 2 µm). */
function sceneSynapse(){
  const s=new THREE.Scene(),U=groupes(),B=[],T=[],O=[];let id=1;
  const bouton=V(0,0,2.6),post=V(0,0,-3.4);
  /* terminaison présynaptique et neurone postsynaptique */
  O.push({p:[0,0,4.1],e:[5.4,4.6,3.9],c:C.nerf,id:id++,a:.3,bosse:.05,coupe:1},
         {p:[-7.6,.6,6.6],e:[3.4,2.6,2.3],c:C.nerf,id:id++,a:1.1,bosse:.08},
         {p:[0,0,-4.7],e:[7.6,5.8,4.4],c:[.96,.78,.86],id:id++,a:.15,bosse:.05,coupe:1},
         {p:[9.2,-1.2,-6.6],e:[3.4,2.6,2.6],c:[.96,.78,.86],id:id++,a:.4,bosse:.08});
  /* axone d'arrivée */
  for(let i=0;i<7;i++){const x=-7.6-i*2.3,z=6.6+Math.sin(i*.6)*.5;
    T.push({a0:[x,.6,z],a1:[x-2.4,.6,z+Math.sin((i+1)*.6)*.5],b0:[x,.6,z],b1:[x-2.4,.6,z+Math.sin((i+1)*.6)*.5],c:[...C.nerf,(id%250+2)/255],g:[0],rr:7.5})}
  /* mitochondries et noyau */
  for(let i=0;i<3;i++)O.push({p:[-2+i*2,1.4+alea(),4.6+alea()*1.6],e:[1.1,.6,.6],c:C.mito,id:id++,a:alea()*3,bosse:.2,g:0});
  O.push({p:[1.2,1.2,-6.6],e:[2.4,2,1.8],c:C.noyau,id:id++,a:.5,bosse:.08});
  s.add(blobs(O,U,34));
  /* vésicules : au repos dans le bouton, arrimées à la zone active */
  const NV=46,ves=Array.from({length:NV},(_,i)=>({i,p:[(alea()-.5)*7,(alea()-.5)*5.6,1.6+alea()*4.4],
    d:i<10,t:-1,a:alea()*6.28}));
  ves.filter((v)=>v.d).forEach((v,j)=>{v.p=[-3.6+j*.8,(alea()-.5)*1.4,.62];v.t=-1});
  const mV=spheres(ves.map((v)=>({p:v.p,r:.42,c:C.vesic,id:60+v.i})),U);s.add(mV);
  /* neurotransmetteur dans la fente, puis récepteurs */
  const NT=120,nt=Array.from({length:NT},(_,i)=>({i,x:0,y:0,z:0,on:0,a:alea()*6.28,v:.5+alea()}));
  const mN=spheres(nt.map((o)=>({p:[0,0,-99],r:.1,c:C.ampc,id:150+o.i})),U);s.add(mN);
  const rec=[];for(let i=0;i<22;i++){const x=(alea()-.5)*8,y=(alea()-.5)*5.4,h=alea()<.45;
    rec.push({p:[x,y,h?.22:-.26],r:.3,c:C.prot,id:200+i})}
  /* canaux calciques et potassiques */
  const can=[];for(let i=0;i<9;i++)can.push({p:[-3.8+i*.95,(alea()-.5)*1.2,.24],r:.34,c:C.sang,id:230+i});
  for(let i=0;i<10;i++)can.push({p:[(alea()-.5)*8,(alea()-.5)*5,-.3],r:.32,c:C.chlore,id:120+i});
  s.add(spheres([...rec,...can],U));
  /* morphine : arrive du sang et se pose sur les récepteurs */
  const NM=30,mo=Array.from({length:NM},(_,i)=>({i,a:alea()*6.28,r:4+alea()*6,z:alea(),c:rec[i%rec.length]}));
  const mM=spheres(mo.map((o)=>({p:[0,0,-99],r:.3,c:C.jaune,id:90+o.i})),U);s.add(mM);
  s.add(batons(T,U,.06));
  let onde=-1,lib=10,tot=0;
  return{s,U:[U],nm:100,uAO:.9,saut:.05,ao:.85,r:[17,46,88],y:.5,p:.12,cib:V(0,0,.4),br:[46,108],near:1,far:240,
    titre:()=>etat.c>.5?'La synapse de la douleur':'La synapse sous morphine',ici:'2 µm de large',nav:'Synapse',
    txt:()=>etat.c>.5?`<p>Une fibre de la douleur arrive dans la <b>corne dorsale de la moelle</b>. À chaque message, du calcium entre dans la terminaison : des <b>vésicules</b> fusionnent et libèrent leur neurotransmetteur. Le deuxième neurone prend le relais vers le cerveau.</p>`
      :`<p>La morphine (jaune) se pose sur les <b>récepteurs mu</b> des deux côtés de la fente.</p><p>Côté terminaison, elle ferme les canaux calciques : moins de vésicules partent. Côté neurone suivant, elle ouvre des canaux potassiques qui l'éloignent de son seuil. Le message passe mal — c'est l'analgésie.</p>`,
    act:()=>[etat.c>.5?['Injecter la morphine',()=>{etat.c=0;ecrire()}]:['Revenir sans morphine',()=>{etat.c=1;ecrire()},1],
      ['Zoomer sur le récepteur',()=>aller(1),1]],
    mes:()=>[[`${Math.round(lib)}`,'vésicules libérées par message (modèle)'],[`${etat.cc>.5?'ouverts':'fermés'}`,'canaux calciques de la terminaison']],vif:1,
    src:"Échelle illustrée : proportions simplifiées, vésicules et canaux grossis. Les récepteurs mu sont réellement présents des deux côtés de la synapse.",
    et:[{t:'Fibre de la douleur',p:()=>V(-9.6,.6,8.4),g:1},{t:'Vésicules',p:()=>V(1.8,-1.4,5.2)},
      {t:'Fente synaptique',p:()=>V(6.4,0,0)},{t:'Deuxième neurone',p:()=>V(0,0,-6.4),g:1},
      {t:'Récepteurs mu',p:()=>V(-5,1.4,.3),g:1},{t:'Morphine',p:()=>V(5.2,2.6,2.2),si:()=>etat.cc<.75}],
    maj(t,dt){
      /* la terminaison et le neurone sont ouverts du côté de la caméra */
      U.uCut.value.set(Math.sin(orb.y),-Math.cos(orb.y),1.1);
      /* un message arrive toutes les 2,4 s */
      const per=2.4;onde=(t%per)/per;
      const pr=etat.cc>.5?1:.3;                      /* probabilité de fusion sous morphine */
      if(onde<dt/per){tot=0;for(const v of ves)if(v.d&&alea()<pr){v.t=t;tot++}
        lib=mix(lib,tot,.5)}
      const b=mV.geometry.attributes.aA;
      ves.forEach((v,i)=>{let z=v.p[2],r=.42;
        if(v.t>0){const k=(t-v.t)/.35;if(k<1){z=mix(v.p[2],.22,k);r=.42*(1-k*.8)}else{r=0;if(k>1.6&&v.d){v.t=-1}}}
        b.setXYZW(i,v.p[0],v.p[1],z,r)});b.needsUpdate=true;
      const n=mN.geometry.attributes.aA;
      nt.forEach((o)=>{const src=ves.find((v)=>v.t>0&&t-v.t<.9);
        if(!o.on&&src&&alea()<dt*7*pr){o.on=t;o.x=src.p[0];o.y=src.p[1]}
        if(!o.on){n.setXYZW(o.i,0,0,-99,0);return}
        const k=(t-o.on)/.8;if(k>1){o.on=0;n.setXYZW(o.i,0,0,-99,0);return}
        n.setXYZW(o.i,o.x+Math.cos(o.a)*k*1.6*o.v,o.y+Math.sin(o.a)*k*1.6*o.v,mix(.16,-.24,k),.1*(1-k*.4))});n.needsUpdate=true;
      const m=mM.geometry.attributes.aA,ar=1-etat.cc;
      mo.forEach((o)=>{const k=clamp(ar*1.6-o.z*.6);const x=mix(o.c.p[0]+Math.cos(o.a)*o.r,o.c.p[0],k),
        y=mix(o.c.p[1]+Math.sin(o.a)*o.r,o.c.p[1],k),z=mix(6+o.z*3,o.c.p[2]+.34,k);
        m.setXYZW(o.i,x,y,z,k>.02?.3:0)});m.needsUpdate=true}}}

/* ====================== 2. le récepteur mu dans la membrane ====================== */
const C268=()=>ATOME('R',272,'CA');
function sceneRecepteurMu(){
  const d=Math.hypot(...C268().p.map((v,i)=>v-C268().q[i]));
  const lg=CENTRE(LIG.mor);
  return sceneProteine({
    couleurs:{R:C.prot,A:C.ga,B:C.gb,G:C.gg,C:C.gg},
    groupes:{R:1,A:2,B:2,C:2},
    surligne:[['R',262,300,C.h6]],
    ligs:{mor:{c:C.jaune,g:3}},
    morph:(t)=>sm(.3,.62,t),
    zmem:24,rayonMem:petit?50:62,
    cam:{r:[62,225,340],y:1.0,p:.1,cib:V(0,0,-30),br:[195,375],near:12,far:700,coupe:9,uAO:7,saut:1.5},
    anim(U,t){const k=etat.t,a=sm(0,.3,k),de=sm(.5,.95,k);
      U.uFen.value.set(lg.x,lg.y,lg.z,6.4);
      U.uG.value[3].makeTranslation((1-a)*-6,0,(1-a)*46);
      U.uG.value[2].makeTranslation((1-de)*10,0,-(1-de)*85);U.uS.value[2]=de>.001?1:0;
      orb.cib.z=mix(-8,-30,sm(.42,.8,k))},
    texte:{titre:'Le récepteur mu',ici:'12 nm de haut',nav:'Récepteur',
      cur:['Activation du récepteur','Inactif','Actif + protéine G'],duree:7,
      txt:()=>`<p>${etat.t<.3?"Chaque bille est un atome. Le récepteur mu traverse la membrane du neurone par <b>sept hélices</b>, et sa poche s'ouvre vers l'extérieur."
        :etat.t<.62?"La morphine est en place. En bas, l'<b>hélice 6</b> (bleu ciel) s'écarte."
        :"La <b>protéine Gi</b> (rouge, vert, citron) vient se loger dans l'espace libéré. C'est elle qui, ensuite, ferme les canaux calciques et ouvre les canaux potassiques."}</p><p>Déplacez le curseur : les atomes vont d'une structure à l'autre.</p>`,
      act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Activer le récepteur',jouer],['Zoomer dans la poche',()=>aller(2),1]],
      mes:()=>[[`${fr(d*SC[1].U[0].uT.value)} Å`,"déplacement du bas de l'hélice 6 (Thr272)"],['≈ 300','acides aminés dans le récepteur']],vif:1,
      src:'Structures <a href="https://www.rcsb.org/structure/8EF6">8EF6</a> (morphine + protéine Gi, cryo-microscopie) et <a href="https://www.rcsb.org/structure/4DKL">4DKL</a> (récepteur inactif). Le trajet entre les deux est interpolé. Lipides illustrés.',
      et:[{t:'Morphine',p:()=>lg.clone().add(V((1-sm(0,.3,etat.t))*-6,0,(1-sm(0,.3,etat.t))*46))},
        {t:'Hélice 6',p:()=>V(...C268().q).lerp(V(...C268().p),SC[1]?SC[1].U[0].uT.value:0),g:1},
        {t:'Milieu extérieur',p:()=>V(-48,0,30),d:1},{t:"Intérieur du neurone",p:()=>V(-48,0,-34),d:1},
        {t:'Protéine Gi',p:()=>V(...(ATOME('A',300,'CA')||ATOME('A',250,'CA')).p),si:()=>etat.t>.8}]}})}

/* ====================== 3. la poche, atome par atome ====================== */
const CLES={
 'R:149':['Asp149',"Chargé négativement : il retient l'azote protoné de la morphine. C'est l'ancre commune à tous les opioïdes — sans elle, plus aucune ne se fixe."],
 'R:150':['Tyr150',"Liaison hydrogène avec le phénol de la morphine (2,8 Å)."],
 'R:153':['Met153',"Paroi souple de la poche, contre le cycle de la morphine."],
 'R:238':['Val238',"Contact hydrophobe, sur la boucle extracellulaire 2."],
 'R:295':['Trp295',"Au fond de la poche, juste au-dessus de l'hélice 6 qui bascule."],
 'R:298':['Ile298',"Contact hydrophobe du cycle aromatique."],
 'R:299':['His299',"Relie la morphine à un réseau de molécules d'eau, sous la poche."],
 'R:302':['Val302',"Plancher hydrophobe de la poche."],
 'R:320':['Trp320',"Grande paroi aromatique, sur l'hélice 7."],
 'R:324':['Ile324',"Contact hydrophobe, hélice 7."],
 'R:328':['Tyr328',"Verrou du fond de la poche."],
 'R:235':['Lys235',"La β-funaltrexamine s'y attache par une liaison covalente : le récepteur est bloqué pour de bon."],
};
function scenePocheMu(){
  const lgM=CENTRE(LIG.mor);
  return scenePoche({chaines:'R',cles:CLES,centre:'mor',
    ligs:{mor:{c:C.jaune,g:1},bfn:{c:C.car2,g:2}},
    actif:()=>etat.cat,bascule:['mor','bfn'],ecart:9,
    cam:{r:[12,34,62],y:2.2,p:.2,br:[36,58],near:1,far:140,uAO:1.9,saut:.35},
    texte:{titre:'La poche, atome par atome',ici:'1,5 nm de large',nav:'Atomes',
      txt:()=>etat.cat==='mor'?`<p>La morphine est petite et tient par <b>deux points</b> : son azote, chargé positivement, est retenu par <b>Asp149</b> ; son phénol fait une liaison hydrogène avec <b>Tyr150</b>. Tout le reste n'est que contacts hydrophobes.</p><p>C'est peu — et c'est pour cela qu'un antagoniste de forme voisine peut la chasser.</p>`
        :`<p>La <b>β-funaltrexamine</b> occupe la même poche et s'ancre sur le même <b>Asp149</b>. Mais son bras va plus loin et forme une <b>liaison covalente</b> avec Lys235 : le récepteur est bloqué définitivement.</p><p>La naloxone, elle, se fixe au même endroit sans liaison covalente : elle déloge la morphine en quelques secondes, le temps d'une injection d'urgence.</p>`,
      act:()=>[['Morphine',()=>{etat.cat='mor';ecrire()},etat.cat!=='mor'],['Antagoniste',()=>{etat.cat='bfn';ecrire()},etat.cat!=='bfn']],
      mes:()=>etat.cat==='mor'?[['3,7 Å',"entre son azote et Asp149"],['2,8 Å','entre son phénol et Tyr150']]
        :[['2,6 Å',"entre son azote et Asp149"],['covalente','la liaison avec Lys235']],
      src:'Distances mesurées dans <a href="https://www.rcsb.org/structure/8EF6">8EF6</a> (morphine) et <a href="https://www.rcsb.org/structure/4DKL">4DKL</a> (β-funaltrexamine), chacune dans sa propre structure. Touchez un acide aminé pour son rôle.'}})}

const PAGE={nav:[['Synapse','2 µm'],['Récepteur','12 nm'],['Atomes','1,5 nm']],
  scenes:[sceneSynapse,sceneRecepteurMu,scenePocheMu]};
