/* ====================== 1. la fibre nerveuse ====================== */
/* Un axone myélinisé : le potentiel d'action saute de nœud en nœud, jusqu'à ce que
   l'anesthésique infiltre une portion du nerf. Échelle illustrée (≈ 100 µm). */
function sceneNerf(){
  const s=new THREE.Scene(),U=groupes(),O=[],T=[],N=8,PAS=7.2;
  let id=1;
  /* axone : un long cylindre, entouré de manchons de myéline séparés par les nœuds */
  for(let i=0;i<=N;i++){const x=-N/2*PAS+i*PAS;
    T.push({a0:[x-PAS*.46,0,0],a1:[x+PAS*.46,0,0],b0:[x-PAS*.46,0,0],b1:[x+PAS*.46,0,0],c:[...C.nerf,1],g:[0],rr:12})}
  for(let i=0;i<N;i++){const x=-N/2*PAS+i*PAS+PAS/2;
    O.push({p:[x,0,0],e:[PAS*.49,1.5,1.5],c:[.98,.93,.86],id:id++,a:0,bosse:.03,coupe:1})}
  /* fibres voisines, pour l'ambiance */
  for(const[dy,dz,r]of[[6.2,3.4,1.1],[-5.8,-3.6,.95]])
    for(let i=0;i<N;i++){const x=-N/2*PAS+i*PAS+PAS/2;
      O.push({p:[x,dy,dz],e:[PAS*.49,r,r],c:[.97,.9,.84],id:id++,a:0,bosse:.03})}
  s.add(blobs(O,U,22));s.add(batons(T,U,.06));
  /* canaux sodiques, serrés dans les nœuds de Ranvier */
  const can=[];for(let i=0;i<=N;i++){const x=-N/2*PAS+i*PAS;
    for(let j=0;j<16;j++){const a=j/16*6.283;
      can.push({p:[x+(alea()-.5)*.8,Math.cos(a)*.78,Math.sin(a)*.78],r:.3,c:C.prot,id:40+i,noeud:i})}}
  s.add(spheres(can,U));
  /* sodium qui entre au nœud actif */
  const NA=160,na=Array.from({length:NA},(_,i)=>({i,c:can[(i*7)%can.length],on:0,a:alea()*6.28}));
  const mN=spheres(na.map((o)=>({p:[0,0,-99],r:.16,c:C.ion,id:90+o.i})),U);s.add(mN);
  /* lidocaïne : infiltrée autour de la moitié droite du nerf */
  const NL=90,li=Array.from({length:NL},(_,i)=>({i,x:1+alea()*18,a:alea()*6.28,r:1.4+alea()*3.4,z:alea()}));
  const mL=spheres(li.map((o)=>({p:[0,0,-99],r:.2,c:C.jaune,id:170+o.i})),U);s.add(mL);
  const xBlo=()=>mix(40,-2,sm(.1,.9,1-etat.cc));
  let front=-1,passe=0;
  return{s,U:[U],nm:4000,uAO:1,saut:.05,ao:.8,r:[26,74,150],y:.12,p:.26,cib:V(0,0,.2),br:[74,180],near:2,far:380,
    titre:()=>etat.c>.5?'Le message court le long du nerf':"Le nerf est anesthésié",ici:'100 µm de large',nav:'Nerf',
    txt:()=>etat.c>.5?`<p>L'axone est emballé dans la <b>myéline</b>, sauf à intervalles réguliers : les <b>nœuds de Ranvier</b>. Les canaux sodiques y sont entassés.</p><p>Le signal saute d'un nœud à l'autre : à chaque nœud, les canaux s'ouvrent, le sodium (bleu) entre, et le voltage repart.</p>`
      :`<p>L'anesthésique local a été infiltré autour de la moitié droite du nerf. Sous sa forme non chargée, il traverse la myéline et la membrane, puis se reprotone à l'intérieur et <b>bloque les canaux sodiques par le dedans</b>.</p><p>Le signal s'arrête net là où l'infiltration commence. En aval, plus rien ne part : la zone est insensible.</p><p>C'est aussi pourquoi un tissu enflammé, donc acide, s'anesthésie mal : la molécule y reste chargée et traverse moins bien.</p>`,
    act:()=>[etat.c>.5?["Infiltrer l'anesthésique",()=>{etat.c=0;ecrire()}]:['Laisser passer le message',()=>{etat.c=1;ecrire()},1],
      ['Zoomer sur le canal',()=>aller(1),1]],
    mes:()=>[[`${passe}/${N+1}`,'nœuds franchis par le dernier message'],[etat.cc>.5?'conduit':'bloqué','le nerf']],vif:1,
    src:"Échelle illustrée : proportions simplifiées, canaux et ions grossis. Le blocage par la face interne du canal et l'effet de l'acidité sont réels.",
    et:[{t:'Myéline',p:()=>V(-18,0,2.2),g:1},{t:'Nœud de Ranvier',p:()=>V(-3.6,0,1.4)},
      {t:'Canaux sodiques',p:()=>V(-10.8,0,-1.6),g:1},{t:'Anesthésique',p:()=>V(14,0,3.4),si:()=>etat.cc<.8}],
    maj(t,dt){
      U.uCut.value.set(0,0,0);
      const per=3.2,u=(t%per)/per,xb=xBlo();
      front=-N/2*PAS+u*(N*PAS+PAS);passe=0;
      for(let i=0;i<=N;i++)if(-N/2*PAS+i*PAS<Math.min(front,xb))passe++;
      const b=mN.geometry.attributes.aA;
      na.forEach((o)=>{const xc=o.c.p[0],actif=Math.abs(xc-front)<1.6&&xc<xb;
        if(!o.on&&actif&&alea()<dt*7){o.on=t}
        if(!o.on){b.setXYZW(o.i,0,0,-99,0);return}
        const k=(t-o.on)/.5;if(k>1){o.on=0;b.setXYZW(o.i,0,0,-99,0);return}
        b.setXYZW(o.i,xc,mix(o.c.p[1]*1.5,o.c.p[1]*.2,k),mix(o.c.p[2]*1.5,o.c.p[2]*.2,k),.16)});b.needsUpdate=true;
      const l=mL.geometry.attributes.aA,ar=1-etat.cc;
      li.forEach((o)=>{const k=clamp(ar*1.4-o.z*.4);
        l.setXYZW(o.i,o.x,Math.cos(o.a)*mix(o.r+3,o.r*.5,k),Math.sin(o.a)*mix(o.r+3,o.r*.5,k),k>.02?.2:0)});l.needsUpdate=true;
      /* les canaux bloqués changent de teinte */
      const c=spheres;}}}

/* ====================== 2. le canal sodique ====================== */
const QUI=CENTRE(LIG.qui);
function sceneCanal(){
  const axe=CENTRE(AT.filter((a)=>a.a==='CA'&&Math.abs(a.p[2])<12));
  return sceneProteine({
    couleurs:{B:C.prot},groupes:{B:1},coupeProt:1,
    surligne:[['B',1750,1790,C.h6],['B',395,420,C.h6],['B',1400,1430,C.h6],['B',1700,1720,C.h6]],
    ligs:{qui:{c:C.jaune,g:2,gros:1.15}},
    morph:(t)=>sm(.2,.8,t),
    zmem:24,rayonMem:petit?58:74,
    cam:{r:[78,290,460],y:.9,p:.06,cib:V(axe.x,axe.y,0),br:[260,500],near:18,far:1000,uAO:8,saut:1.7,coupe:-3,coupeC:axe},
    flux:{n:34,r:1.9,c:C.ion,h:56,sens:-1,x:axe.x,y:axe.y,
      ouvert:()=>1,rayon:(u)=>Math.abs(u)<24?2.2:2.2+(Math.abs(u)-24)*.5,
      bloque:(u)=>u<6&&etat.t>.5?1:0},
    anim(U,t){U.uS.value[2]=sm(.35,.75,etat.t)},
    texte:{titre:'Le canal sodique',ici:'13 nm de large',nav:'Canal',
      cur:['Blocage du canal','Canal libre','Canal bloqué'],duree:7,
      txt:()=>`<p>Le canal est un seul long filament replié en <b>quatre domaines</b> autour d'un pore central. Quand la membrane se dépolarise, il s'ouvre et le <b>sodium</b> (bleu) se précipite à l'intérieur de la cellule.</p><p>${etat.t<.5?"Ici, le passage est libre : les ions traversent."
        :"Une molécule (jaune) s'est logée dans la <b>cavité centrale</b>, juste sous le filtre : les ions ne passent plus. C'est là que se fixent les anesthésiques locaux, et ils y arrivent par l'intérieur de la cellule ou par les ouvertures latérales dans la membrane."}</p>`,
      act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Bloquer le canal',jouer],['Zoomer dans la poche',()=>aller(2),1]],
      mes:()=>[['4','domaines autour du pore'],['≈ 2 000','acides aminés dans une seule chaîne']],vif:1,
      src:'Structures <a href="https://www.rcsb.org/structure/6LQA">6LQA</a> (canal Nav1.5 humain avec la quinidine dans le site des anesthésiques locaux) et <a href="https://www.rcsb.org/structure/7DTC">7DTC</a> (même canal sans molécule). Le passage du sodium est illustré, pas mesuré. Lipides illustrés.',
      et:[{t:'Filtre de sélectivité',p:()=>V(axe.x,axe.y,12),d:1},{t:'Cavité centrale',p:()=>QUI,si:()=>etat.t>.45},
        {t:'Milieu extérieur',p:()=>V(axe.x-58,axe.y,30),d:1},{t:"Intérieur de la cellule",p:()=>V(axe.x-58,axe.y,-34),d:1},
        {t:'Sodium',p:()=>V(axe.x+14,axe.y,44)}]}})}

/* ====================== 3. le site des anesthésiques locaux ====================== */
const CLES={
 'B:1760':['Phe1760',"Le résidu clé du site des anesthésiques locaux : le cycle aromatique de la lidocaïne s'empile contre lui. Le remplacer supprime presque tout le blocage.",0,0,'CZ'],
 'B:1767':['Tyr1767',"Second partenaire aromatique du site, un tour d'hélice plus bas.",0,0,'OH'],
 'B:1763':['Val1763',"Paroi hydrophobe de la cavité."],
 'B:1759':['Ser1759',"Bord du site, côté intérieur de la cellule."],
 'B:1756':['Ile1756',"Paroi hydrophobe de l'hélice du domaine IV."],
 'B:405':['Val405',"Contact le plus proche de la molécule (2,9 Å) : paroi du domaine I."],
 'B:402':['Phe402',"Paroi aromatique du domaine I."],
 'B:1417':['Thr1417',"Plancher de la cavité, domaine III."],
 'B:1418':['Phe1418',"Paroi aromatique du domaine III."],
 'B:1708':['Thr1708',"Bord de l'ouverture latérale par laquelle la molécule peut entrer depuis la membrane."],
 'B:1710':['Ser1710',"Paroi polaire de la cavité."],
 'B:371':['Gln371',"Seul contact polaire mesuré avec la molécule."],
};
function scenePocheLA(){
  return scenePoche({chaines:'B',cles:CLES,centre:'qui',
    ligs:{qui:{c:C.jaune,g:0}},actif:()=>'qui',pres:9,
    cam:{r:[13,36,66],y:2.4,p:.2,br:[38,62],near:1,far:140,uAO:1.9,saut:.35},
    texte:{titre:'La poche, atome par atome',ici:'1,5 nm de large',nav:'Atomes',
      txt:()=>`<p>La cavité est tapissée de cycles aromatiques : <b>Phe1760</b> et <b>Tyr1767</b> sont les deux résidus dont dépend le blocage par les anesthésiques locaux. Il n'y a presque <b>aucune liaison hydrogène</b> : la molécule tient par contacts hydrophobes et empilement.</p><p>Une poche grasse et peu spécifique, cela explique beaucoup : la lidocaïne, la quinidine, la flécaïnide, plusieurs antiarythmiques et certains antidépresseurs s'y logent — et les effets indésirables cardiaques suivent.</p>`,
      act:()=>[['Zoomer sur le canal',()=>aller(1),1]],
      mes:()=>[['2,9 Å','contact le plus proche (Val405)'],['0','liaison hydrogène forte']],
      src:"Distances mesurées dans <a href=\"https://www.rcsb.org/structure/6LQA\">6LQA</a>. <b>Aucune structure publique ne montre la lidocaïne elle-même</b> dans Nav1.5 : la molécule affichée est la <b>quinidine</b>, qui occupe la même cavité et les mêmes contacts (Phe1760). Touchez un acide aminé pour son rôle."}})}

const PAGE={nav:[['Nerf','100 µm'],['Canal','13 nm'],['Atomes','1,5 nm']],
  scenes:[sceneNerf,sceneCanal,scenePocheLA]};
