function sceneBronche(){
  const s=new THREE.Scene(),U={uC:{value:1},uH:{value:0},uG:{value:[]}};
  const FORME=`uniform float uC,uH;float R0(){return mix(3.05,1.72,uC);}float pli(float t,float z){return sin(t*7.+z*.35+sin(z*.6)*.7)*.62+sin(t*12.-z*.5)*.24;}
vec3 F(float t,float d,float z){float a=mix(.09,.44,uC)*(1.-smoothstep(-.1,.75,d));float r=mix(R0(),3.05,smoothstep(.75,3.2,d))+d+a*pli(t,z);r+=.05*sin(z*1.3+t*2.);return vec3(cos(t)*r,sin(t)*r,z);}`;
  const forme=(g,L,cil)=>{const G=new THREE.InstancedBufferGeometry();G.index=g.index;G.setAttribute('position',g.attributes.position);G.setAttribute('normal',g.attributes.normal);G.instanceCount=L.length;const A=(k,n)=>G.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((o)=>o[k])),n));A('o',3);A('e',3);A('c',4);A('w',2);
    const m=new THREE.Mesh(G,new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:U,side:THREE.DoubleSide,vertexShader:`${FORME}in vec3 o,e;in vec4 c;in vec2 w;out vec3 vN,vL,vW;flat out vec4 vC;flat out float vK;
vec3 G(vec3 p){float d=o.y+p.y*e.y,r=max(R0()+o.y,1.);float t=o.x+(p.x*e.x*cos(w.x)-p.z*e.z*sin(w.x))/r,z=o.z+p.x*e.x*sin(w.x)+p.z*e.z*cos(w.x);${cil?'float b=max(0.,-p.y+.5);z+=b*b*.13*sin(uH*5.+o.z*1.6+o.x*2.);':''}return F(t,d,z);}
void main(){vec3 p=position,a=G(p);float h=.02;vec3 X=G(p+vec3(h,0,0))-a,Y=G(p+vec3(0,h,0))-a,Z=G(p+vec3(0,0,h))-a;vec3 n=normal.x*cross(Y,Z)+normal.y*cross(Z,X)+normal.z*cross(X,Y);
n=normalize(n);vN=mat3(viewMatrix)*vec3(n.x,-n.z,n.y);vL=p;vC=c;vK=w.y;vec4 q=viewMatrix*vec4(a.x,-a.z,a.y,1.);vW=q.xyz;gl_Position=projectionMatrix*q;}`,
fragmentShader:`in vec3 vN,vL,vW;flat in vec4 vC;flat in float vK;${SORT}void main(){vec3 c=vC.rgb;if(vK>0.&&vL.z>0.){vec2 q=(vL.xy-vec2(0,.16))/vec2(.27,.17);float k=length(q);c=mix(c,vec3(.45,.13,.42),smoothstep(1.08,.94,k)*vK);}oC=vec4(c,vC.a);vec3 n=normalize(vN);if(dot(n,vW)>0.)n=-n;oN=vec4(n*.5+.5,${cil?'.25':'1.'});}`}));m.frustumCulled=false;s.add(m)};
  const boite=(a,b,p)=>{const g=new THREE.SphereGeometry(1,a,b),q=g.attributes.position,n=g.attributes.normal;for(let i=0;i<q.count;i++){const v=V(q.getX(i),q.getY(i),q.getZ(i)),k=Math.pow(Math.abs(v.x)**p+Math.abs(v.y)**p+Math.abs(v.z)**p,-1/p);const w=v.clone().multiplyScalar(k*.5);q.setXYZ(i,w.x,w.y,w.z);const f=(c)=>Math.sign(c)*Math.abs(c)**(p-1);const N=V(f(w.x),f(w.y),f(w.z)).normalize();n.setXYZ(i,N.x,N.y,N.z)}return g};
  const ep=[],cils=[],mus=[],tis=[],nz=petit?20:30,nt=78,prof=.27;let id=1;
  for(let k=0;k<nz;k++)for(let i=0;i<nt;i++){const t=(i+(k%2)*.5)/nt*6.2832,z=-k*prof,gob=alea()<.13,v=.9+alea()*.16;id++;
    const c=gob?[1*v,.86*v,.55*v]:[.97*v,.55*v,.56*v];ep.push({o:[t,-.02-(gob?.05:0),z-.13],e:[.262,.56+(gob?.12:alea()*.06),.285],c:[...c,(id%250+2)/255],w:[0,k===0?1:0]});
    if(!gob)for(let j=0;j<(petit?4:6);j++)cils.push({o:[t+(alea()-.5)*.07,-.41,z-.13+(alea()-.5)*.24],e:[.021,.24,.021],c:[1,.9,.8,1],w:[0,0]})}
  forme(boite(14,12,5),ep);const cg=new THREE.ConeGeometry(1,1,5,4,true);cg.rotateX(Math.PI);forme(cg,cils,true);
  /* muscle lisse : cellules en fuseau, en anneaux obliques croisés */
  const fus=new THREE.SphereGeometry(1,22,8);{fus.rotateZ(Math.PI/2);const q=fus.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),k=.35+.65*Math.sqrt(Math.max(0,1-x*x));q.setXYZ(i,x*.5,q.getY(i)*.5*k,q.getZ(i)*.5*k)}fus.computeVertexNormals()}
  for(let c=0;c<4;c++)for(let k=0;k<(petit?30:46);k++)for(let i=0;i<8;i++){id++;const v=.85+alea()*.25;mus.push({o:[(i+k*.37+c*.5)/8*6.2832,.5+c*.125,-.1-k*nz*prof/(petit?30:46)],e:[2.35,.17,.2],c:[.86*v,.2*v,.27*v,(id%250+2)/255],w:[(c%2?-1:1)*.13,0]})}
  forme(fus,mus);
  /* tissu conjonctif, capillaires, alvéoles */
  const bo=new THREE.SphereGeometry(.5,10,8);for(let i=0;i<900;i++){id++;const v=.92+alea()*.12;tis.push({o:[alea()*6.2832,.33+alea()*.07,-alea()*nz*prof],e:[.3,.1,.16],c:[1*v,.78*v,.66*v,(id%250+2)/255],w:[alea()*3,0]})}
  for(let i=0;i<2600;i++){id++;tis.push({o:[alea()*6.2832,1.0+alea()*.34,-alea()*nz*prof],e:[.85,.09,.09],c:[.99,.83,.72,(id%250+2)/255],w:[alea()*3,0]})}
  forme(bo,tis);
  const cu=new THREE.SphereGeometry(1,26,14,0,6.2832,.5*Math.PI/2,Math.PI*.75);cu.rotateX(Math.PI/2);cu.scale(.5,.5,.5);const alv=[],pts=[];
  const AX=-5.1,AY=2.9;for(let e=0;e<16000&&alv.length<230;e++){const t=alea()*6.2832,r=e<5000?.72+alea()*.42:.3+alea()*.35,d=1.5+r*.95+alea()*4.9,X=(3.05+d)*Math.cos(t),Y=(3.05+d)*Math.sin(t);if(Math.hypot(X-AX,Y-AY)<r+1.05)continue;if(pts.some((p)=>Math.hypot(p[0]-X,p[1]-Y)<(p[2]+r)*.93))continue;pts.push([X,Y,r]);id++;const v=.94+alea()*.1;alv.push({o:[t,d,-.4],e:[r*2,r*2,r*2],c:[1*v,.72*v,.66*v,(id%250+2)/255],w:[0,0]})}
  forme(cu,alv);
  const gr2=[];alv.forEach((a)=>{for(let j=0;j<14;j++){const b=alea()*6.283,r=a.e[0]*.5,X=(3.05+a.o[1])*Math.cos(a.o[0])+Math.cos(b)*r*1.02,Y=(3.05+a.o[1])*Math.sin(a.o[0])+Math.sin(b)*r*1.02;gr2.push({p:[X,.32+alea()*.5,Y],r:.07,c:[.85,.12,.16],id:3+j})}});
  /* l'artériole qui accompagne la bronchiole */
  for(let k=0;k<9;k++)for(let c=0;c<3;c++)for(let i=0;i<30+c*5;i++){const t=(i+k*.5)/(30+c*5)*6.283,r=.66+c*.13;gr2.push({p:[AX+Math.cos(t)*r,.05+k*.17,AY+Math.sin(t)*r],r:.1,c:c?[.86,.27,.31]:[1,.72,.62],id:12+c*20+i%9})}
  for(let i=0;i<150;i++){const t=alea()*6.283,r=Math.sqrt(alea())*.52;gr2.push({p:[AX+Math.cos(t)*r,.1+alea()*1.1,AY+Math.sin(t)*r],r:.085,c:[.84,.1,.15],id:90+i%60})}
  const U2=groupes();s.add(spheres(gr2,U2));
  /* air et gouttelettes de salbutamol, animés en JS */
  const air=Array.from({length:90},(_,i)=>({p:[0,0,0],r:.045,c:[1,1,1],id:i,a:alea()*6.283,k:Math.sqrt(alea()),z:alea()}));const go=Array.from({length:130},(_,i)=>({p:[0,0,0],r:.055,c:C.jaune,id:i+20,a:alea()*6.283,k:alea(),z:alea()}));
  const mA=spheres([...air,...go],U2);s.add(mA);
  let bouffee=-1;
  const F=(t,d,z,c)=>{const a=mix(.09,.44,c),r=mix(3.05,1.72,c)+d+a*(Math.sin(t*7+z*.35+Math.sin(z*.6)*.7)*.62+Math.sin(t*12-z*.5)*.24)+.05*Math.sin(z*1.3+t*2);return r};
  const rayon=(c)=>{let s=0;for(let i=0;i<180;i++)s+=F(i/180*6.2832,-.42,-2,c)**2;return Math.sqrt(s/180)};const ouvert=rayon(0);
  return{s,U:[U2],nm:1e5,uAO:.5,saut:.09,r:[7,17,30],y:.38,p:.2,cib:V(-.3,.8,.1),br:[18,46],ao:.72,near:.5,far:80,
    titre:()=>etat.c>.5?'La bronchiole en crise':"La bronchiole s'ouvre",ici:'1 mm de large',nav:'Bronchiole',
    txt:()=>etat.c>.5?`<p>Pendant une crise d'asthme, l'anneau de <b>muscle lisse</b> (rouge) se contracte. La muqueuse se plisse et la lumière se ferme.</p><p>Une bouffée de salbutamol agit en quelques minutes.</p>`:`<p>Le muscle s'est relâché : les plis s'effacent et l'air passe.</p><p>Pour voir comment, <b>zoomez</b> vers une cellule musculaire : la molécule doit d'abord trouver son récepteur.</p>`,
    act:()=>[etat.c>.5?['Inhaler le salbutamol',()=>{etat.c=0;bouffee=0;ecrire()}]:['Refaire la crise',()=>{etat.c=1;bouffee=-1;ecrire()},1],['Zoomer dans le muscle',()=>aller(1),1]],
    mes:()=>{const k=rayon(etat.cc)/ouvert;return[[`${Math.round(k*100)} %`,'du rayon normal'],[`× ${fr((1/k)**4,(1/k)**4<10?1:0)}`,"résistance à l'air (loi de Poiseuille)"]]},vif:1,
    src:'Modèle illustré, proportions simplifiées : cils et cellules musculaires grossis.',
    et:[{t:'Muscle lisse',p:()=>V(-(mix(3.05,1.72,etat.cc)+.72)*.8,.05,(mix(3.05,1.72,etat.cc)+.72)*.6),g:1},{t:'Cellules ciliées',p:()=>V((mix(3.05,1.72,etat.cc)-.1)*.75,.05,(mix(3.05,1.72,etat.cc)-.1)*.66)},{t:'Alvéole',p:()=>V(5.6,.1,-2.6)},{t:'Artériole',p:()=>V(-4.6,0,2.5)}],
    maj(t,dt){U.uH.value=t;U.uC.value=etat.cc;if(bouffee>=0)bouffee+=dt;const v=.12+.75*(1-etat.cc),b=mA.geometry.attributes.aA,L=nz*prof;
      air.forEach((a,i)=>{a.z=(a.z+dt*v*.35)%1;const z=2.4-a.z*(L+2.2),r=a.k*Math.max(.15,rayon(etat.cc)-.35);b.setXYZW(i,Math.cos(a.a)*r,-z,Math.sin(a.a)*r,.045)});
      go.forEach((a,i)=>{const k=bouffee<0?-1:bouffee*.55-a.z*1.1;let R=0,z=0,r=0;if(k>0){z=2.6-Math.min(k,1)*(2.6+a.k*L*.9);const f=clamp(k*1.1);r=f**2*(F(a.a,-.55,z,etat.cc));R=.06*(1-sm(1.6,4.5,k))}b.setXYZW(90+i,Math.cos(a.a)*r,-z,Math.sin(a.a)*r,R)});b.needsUpdate=true}}}

/* --- 2. membrane et cascade --- */
function sceneMembrane(){
  const s=new THREE.Scene(),U=groupes(),L=[];const R=V(-88,0,0),CY=V(74,6,0);
  const col={R:C.recep,A:C.ga,B:C.gb,G:C.gg};
  for(const a of AT)if('RABG'.includes(a.c)){const h6=a.c==='R'&&a.n>=265&&a.n<=298;L.push({p:a.p,q:a.q,r:RAY[a.e]*1.12,c:h6?C.h6:col[a.c],g:{R:1,A:2,B:3,G:3}[a.c],id:{R:50,A:80,B:110,G:140}[a.c]})}
  const lig=LIG.sal;const lig0=V(0,0,0);lig.forEach((a)=>{lig0.add(V(...a.p));L.push({p:a.p,r:2.3,c:C.jaune,g:4,id:200})});lig0.divideScalar(lig.length);
  const perles=(m,c,X,ang,id,z=0)=>{const k=Math.cos(ang),i=Math.sin(ang),o=[];for(const b of PERL)if(b.m===m){const v=b.k?1:.86;o.push({p:[X.x+b.p[0]*k-b.p[1]*i,X.y+b.p[0]*i+b.p[1]*k,b.p[2]+z],r:b.k?2.4+b.k*.13:2.5,c:c.map((q)=>q*v),id:id+(b.c.charCodeAt(0)%4)*7})}L.push(...o);return o};
  const obst=[];const prot=(o,l)=>{for(const b of o){if(l)b.l=l;if(Math.abs(b.p[2])<26)obst.push(b.p)}};
  const TA=.35;prot(perles('AC',C.cyc,CY,TA,20));
  prot(perles('BK',C.bk,V(195,70,0),.4,60),[195,70]);for(const[x,y,a]of[[-10,95,1],[-190,60,2.4],[110,118,4],[-160,-70,.4]])prot(perles('NK',C.pompe,V(x,y,0),a,Math.round(100+x/3)),[x,y]);
  /* récepteurs voisins, au repos */
  const vois=[[-215,-20,1],[-60,-88,3],[10,-60,5],[60,80,2],[-110,100,4.4],[230,-40,.7]];vois.forEach(([x,y,g],n)=>{const k=Math.cos(g),i=Math.sin(g);for(const a of AT)if(a.c==='R'&&(a.a==='CA'||a.a==='CB'||a.a==='CG')){const p=[x+a.q[0]*k-a.q[1]*i,y+a.q[0]*i+a.q[1]*k,a.q[2]];L.push({p,r:2.5,c:C.recep.map((c)=>c*.9+.06),id:150+n*5,l:[x,y]});if(Math.abs(p[2])<26)obst.push(p)}});
  for(const a of AT)if(a.c==='R')obst.push([a.p[0]+R.x,a.p[1]+R.y,a.p[2]]);
  const gri=new Set(),cle=(x,y,h)=>`${Math.round(x/4)},${Math.round(y/4)},${h}`;for(const p of obst)for(const h of[1,-1])if(p[2]*h>2)for(const[dx,dy]of[[0,0],[4,0],[-4,0],[0,4],[0,-4]])gri.add(cle(p[0]+dx,p[1]+dy,h));
  L.push(...bicouche(petit?230:360,petit?120:150,petit?9.4:8.3,(x,y,h)=>gri.has(cle(x,y,h)),false));
  s.add(spheres(L,U));
  /* AMPc */
  const nA=110,am=[];for(let i=0;i<nA;i++)for(const[k,c]of[[0,C.ampc],[1,C.ampc],[2,C.phos]])am.push({p:[0,0,0],r:k===2?2.6:3,c,id:i,g:0,i,k});const mAm=spheres(am,U);s.add(mAm);const gra=Array.from({length:nA},()=>({a:alea()*6.283,b:alea(),v:.5+alea(),f:alea()*6}));
  /* Gα : de sa place contre le récepteur (7DHI) à sa place contre la cyclase (6R3Q) */
  const M=new THREE.Matrix4().set(.8997,.2841,-.3314,24.36,-.3718,.8966,-.2407,-7.18,.2287,.3398,.9123,-27.49,0,0,0,1);
  const mR=new THREE.Matrix4().makeTranslation(R.x,R.y,0),mC=new THREE.Matrix4().makeRotationZ(TA).setPosition(CY).multiply(M);
  const cA=V(-0,0,0);{let n=0;for(const a of AT)if(a.c==='A'){cA.add(V(...a.p));n++}cA.divideScalar(n)}
  const d0=[new THREE.Quaternion(),V(0,0,0)],d1=[new THREE.Quaternion(),V(0,0,0)],un=V(1,1,1);d0[0].setFromRotationMatrix(mR);d0[1].copy(cA).applyMatrix4(mR);d1[0].setFromRotationMatrix(mC);d1[1].copy(cA).applyMatrix4(mC);
  const site=V(10,0,-62).applyMatrix4(new THREE.Matrix4().makeRotationZ(TA).setPosition(CY));
  return{s,U:[U],nm:.1,uAO:16,saut:3.2,r:[260,660,1100],y:-.16,p:.15,cib:V(0,0,-26),br:[720,1350],near:60,far:3200,coupe:3,fixe:1,
    titre:'La membrane du muscle',ici:'60 nm de large',nav:'Membrane',cur:['Déroulé de la cascade','Repos','Relaxation'],duree:11,
    txt:()=>{const t=etat.t;return`<p>${t<.05?"La cellule musculaire est entourée d'une <b>double couche de lipides</b> de 4 nm. Les récepteurs bêta-2 (bleus) la traversent et attendent.":t<.24?"<b>1.</b> Le salbutamol (jaune) arrive par l'extérieur et se loge dans le récepteur. La protéine G s'y accroche côté cellule.":t<.52?"<b>2.</b> La sous-unité <b>Gα</b> (rouge) échange son GDP contre un GTP, se détache et glisse vers l'adénylate cyclase.":t<.62?"<b>3.</b> Gα se plaque sous l'<b>adénylate cyclase</b> (violette) et la met en marche.":"<b>4.</b> La cyclase transforme l'ATP en <b>AMPc</b> (rose). L'AMPc active la protéine kinase A : le calcium baisse, des canaux potassiques comme BKCa s'ouvrent, le muscle se relâche."}</p>${t>.9?'<p>Le même signal stimule la pompe Na⁺/K⁺ du muscle squelettique : à forte dose, le potassium sanguin baisse.</p>':''}`},
    act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Déclencher la cascade',jouer],['Zoomer sur le récepteur',()=>aller(2),1]],
    mes:()=>[],src:'Protéines : coordonnées réelles (PDB 7DHI, 6R3Q, 4HQJ, 6V38), orientées dans la membrane par la base OPM. Lipides, molécules d\'AMPc grossies et trajets : illustrés.',
    et:[{t:'Récepteur bêta-2',p:()=>V(R.x,0,33),g:1},{t:'Protéine G',p:()=>V(R.x-6,0,-88),g:1,si:()=>etat.t>.16&&etat.t<.34},{t:'Gα',p:()=>d0[1].clone().lerp(d1[1],sm(.28,.52,etat.t)).add(V(0,0,-22)),si:()=>etat.t>=.34},{t:'Adénylate cyclase',p:()=>V(CY.x+16,CY.y,30)},{t:'AMPc',p:()=>site.clone().add(V(40,0,-40)),si:()=>etat.t>.72},{t:'Canal BKCa',p:()=>V(195,70,30),si:()=>etat.t>.85}],
    maj(t){U.uFen.value.set(R.x+lig0.x,R.y+lig0.y,lig0.z,8);const k=etat.t,a=sm(.02,.14,k),d=sm(.08,.22,k),g=sm(.28,.52,k),G=U.uG.value;U.uT.value=sm(.12,.22,k);
      G[1].copy(mR);G[4].makeTranslation(R.x+(1-a)*-26,R.y,(1-a)*75);U.uS.value[4]=1;
      const Q=d0[0].clone().slerp(d1[0],g),P=d0[1].clone().lerp(d1[1],g);P.z-=Math.sin(g*Math.PI)*9+(1-d)*34;P.x-=(1-d)*22;G[2].compose(P,Q,un).multiply(new THREE.Matrix4().makeTranslation(-cA.x,-cA.y,-cA.z));
      G[3].makeTranslation(R.x-(1-d)*22-g*24,R.y+g*10,-(1-d)*34-g*3);
      const b=mAm.geometry.attributes.aA,q=mAm.geometry.attributes.aB;for(let i=0;i<nA;i++){const o=gra[i],ag=(k-.6-o.b*.24)*3*o.v,v=sm(0,.05,ag),x=site.x+Math.cos(o.a)*ag*150+Math.sin(t*.7+o.f)*4,y=site.y+Math.sin(o.a)*ag*90,z=site.z-Math.abs(Math.sin(o.a*3))*ag*60-ag*22+Math.cos(t*.9+o.f)*4,w=t*.8+o.f;for(let j=0;j<3;j++){const e=(j-1)*4;const p=[x+Math.cos(w)*e,y+Math.sin(w)*e*.4,z+Math.sin(w)*e];b.setXYZW(i*3+j,...p,ag>0?v*(j===2?2.6:3):0);q.setXYZW(i*3+j,...p,0)}}b.needsUpdate=q.needsUpdate=true;
      if(etat.t>.15)U.uS.value[2]=1}}}

/* --- 3. récepteur dans sa membrane, tous les atomes --- */
let dTM6=14;
function sceneRecepteur(){
  const s=new THREE.Scene(),U=groupes(),L=[],col={R:C.recep,A:C.ga,B:C.gb,G:C.gg};
  for(const a of AT)if('RABG'.includes(a.c)){const h6=a.c==='R'&&a.n>=265&&a.n<=298,b=h6?C.h6:col[a.c],v=a.e==='C'?1:.8,c=a.e==='O'?b.map((x,i)=>mix(x,C.oxy[i],.3)):a.e==='N'?b.map((x,i)=>mix(x,C.azo[i],.35)):b.map((x)=>x*v);L.push({p:a.p,q:a.q,r:RAY[a.e],c,g:{R:1,A:2,B:2,G:2}[a.c],id:({R:0,A:60,B:120,G:180}[a.c])+(h6?40:0)})}
  for(const a of LIG.sal)L.push({p:a.p,r:RAY[a.e]*1.05,c:a.e==='O'?C.oxy:a.e==='N'?C.azo:C.jaune,g:3,id:240});
  const occ=AT.filter((a)=>a.c==='R'&&Math.abs(a.p[2])<24).flatMap((a)=>[a.p,a.q]),lib=(x,y,h)=>!occ.some((p)=>p[2]*h>-4&&(p[0]-x)**2+(p[1]-y)**2<30);const rr=petit?48:60;
  L.push(...bicouche(rr,rr,8.3,(x,y,h)=>x*x+y*y>rr*rr||!lib(x,y,h),true));
  s.add(spheres(L,U));
  const c268=AT.find((a)=>a.c==='R'&&a.n===268&&a.a==='CA');dTM6=Math.hypot(...c268.p.map((v,i)=>v-c268.q[i]));
  const lg=V(0,0,0);{const l=LIG.sal;l.forEach((a)=>lg.add(V(...a.p)));lg.divideScalar(l.length)}
  return{s,U:[U],nm:.1,uAO:7,saut:1.5,r:[62,222,340],y:1.0,p:.1,cib:V(0,0,-32),br:[190,370],near:12,far:700,coupe:9,
    titre:'Le récepteur bêta-2',ici:'12 nm de haut',nav:'Récepteur',cur:['Activation du récepteur','Inactif','Actif + protéine G'],duree:7,
    txt:()=>`<p>${etat.t<.3?"Chaque bille est un atome. Le récepteur traverse la membrane par <b>sept hélices</b>. La poche s'ouvre vers l'extérieur, en haut.":etat.t<.62?"Le salbutamol est en place. En bas, l'<b>hélice 6</b> (bleu ciel) bascule vers l'extérieur.":"L'espace libéré accueille la <b>protéine G</b> (rouge, vert, citron). Le message est passé à l'intérieur de la cellule sans que le salbutamol y entre."}</p><p>Déplacez le curseur : les atomes vont de la structure inactive à la structure active.</p>`,
    act:()=>[[etat.t>.98?'Rejouer':etat.joue?'Pause':'Activer le récepteur',jouer],['Zoomer dans la poche',()=>aller(3),1]],
    mes:()=>[[`${fr(dTM6*U.uT.value)} Å`,"déplacement du bas de l'hélice 6 (Glu268)"],['3,26 Å','résolution de la structure active']],vif:1,
    src:'<a href="https://www.rcsb.org/structure/7DHI">PDB 7DHI</a> (Yang et al., 2020, cryo-microscopie) pour l\'état actif, <a href="https://www.rcsb.org/structure/2RH1">2RH1</a> (cristal) pour l\'état inactif. Le trajet entre les deux est interpolé. Les segments absents d\'une des deux structures sont déduits de leurs voisins. Lipides illustrés. Nanocorps de laboratoire retiré.',
    et:[{t:'Salbutamol',p:()=>lg.clone().add(V((1-sm(0,.3,etat.t))*-8,0,(1-sm(0,.3,etat.t))*46))},{t:'Hélice 6',p:()=>V(...c268.q).lerp(V(...c268.p),U.uT.value),g:1},{t:'Milieu extérieur',p:()=>V(-52,0,34),g:0,d:1},{t:'Intérieur de la cellule',p:()=>V(-52,0,-36),d:1},{t:'Gα',p:()=>V(...AT.find((a)=>a.c==='A'&&a.n===300&&a.a==='CA').p),si:()=>etat.t>.8},{t:'Gβγ',p:()=>V(...AT.find((a)=>a.c==='B'&&a.n===150&&a.a==='CA').p),g:1,si:()=>etat.t>.8}],
    maj(){U.uFen.value.set(lg.x,lg.y,lg.z,6.2);const k=etat.t,a=sm(0,.3,k),d=sm(.5,.95,k);U.uT.value=sm(.3,.62,k);U.uG.value[3].makeTranslation((1-a)*-8,0,(1-a)*46);U.uG.value[2].makeTranslation((1-d)*10,0,-(1-d)*85);U.uS.value[2]=d>.001?1:0;orb.cib.z=mix(-6,-32,sm(.42,.8,k))}}}

/* --- 4. poche de liaison --- */
const CLE={113:['Asp113','Sa charge négative retient l\'azote chargé positivement : c\'est l\'ancre de tous les ligands bêta.'],312:['Asn312','Tient l\'azote et l\'oxygène du bras latéral.'],203:['Ser203','Liaison hydrogène avec la tête aromatique : le contact qui fait l\'agoniste.'],207:['Ser207','Liaison hydrogène avec la tête aromatique, sur l\'hélice 5.'],193:['Phe193','Couvercle hydrophobe de la poche.'],289:['Phe289','Paroi aromatique, sur l\'hélice 6.'],290:['Phe290','Paroi aromatique, sur l\'hélice 6.'],286:['Trp286','Fond de la poche, au contact de l\'hélice 6 qui bascule.'],117:['Val117','Serre le cycle aromatique par contact hydrophobe.'],114:['Val114','Contact hydrophobe.'],293:['Asn293','Lie l\'isoprénaline, pas le salbutamol : une des raisons de son effet partiel.'],316:['Tyr316','Ferme la cage autour de l\'azote.'],109:['Trp109','Contact avec le groupe tert-butyle.'],308:['Tyr308','Entrée de la poche. Présente en bêta-2, remplacée en bêta-1 : elle compte dans la sélectivité.'],204:['Ser204','Voisine de Ser203, sans liaison directe avec le salbutamol.']};
function scenePoche(){
  const s=new THREE.Scene(),U=groupes(),B=[],K=[],res=AT.filter((a)=>a.c==='R'),pick=[];
  const ca=res.filter((a)=>a.a==='CA');let run=[];const sorties=[];ca.forEach((a,i)=>{if(i&&a.n!==ca[i-1].n+1){sorties.push(run);run=[]}run.push(a)});sorties.push(run);
  sorties.forEach((r,i)=>{const m=ruban(r.map((a)=>a.p),r.map((a)=>a.q),r.map((a)=>a.n>=265&&a.n<=298?C.h6:[.56,.66,.93]),U,10+i*20);if(m)s.add(m)});
  const pal=(a)=>a.e==='O'?C.oxy:a.e==='N'?C.azo:a.e==='S'?C.jaune:C.carb,D=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
  const lier=(L,g,ct,ray)=>{for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(D(L[i].p,L[j].p)<1.95){const a=L[i],b=L[j],mp=a.p.map((v,k)=>(v+b.p[k])/2),mq=a.q.map((v,k)=>(v+b.q[k])/2);for(const[o,m,n]of[[a,mp,mq],[b,mp,mq]])K.push({a0:o.p,a1:m,b0:o.q,b1:n,c:[...(ct&&o.e==='C'?ct:pal(o)),(o.id+2)/255],g:[g]})}};
  for(const n of Object.keys(CLE).map(Number)){const L=res.filter((a)=>a.n===n&&!['N','C','O'].includes(a.a));L.forEach((a)=>{a.id=n%200;B.push({p:a.p,q:a.q,r:a.e==='C'?.4:.52,c:pal(a),g:0,id:a.id});pick.push(a)});lier(L,0)}
  const lig={};for(const[k,g,ct]of[['sal',1,C.jaune],['car',2,C.car2]]){const L=lig[k]=LIG[k];L.forEach((a)=>{a.id=230+g*5;B.push({p:a.p,r:a.e==='C'?.62:.7,c:a.e==='C'?ct:pal(a),g,id:a.id})});const n=K.length;lier(L,g,ct);const e=K.splice(n);K.push(...e)}
  const at=(n,a)=>res.find((x)=>x.n===n&&x.a===a),la=(k,a)=>lig[k].find((x)=>x.a===a);
  const HB={sal:[['N1',113,'OD1'],['O2',203,'OG'],['O1',207,'OG'],['O3',113,'OD2'],['N1',312,'ND2']],car:[['O17',113,'OD1'],['N19',312,'OD1'],['N19',113,'OD2'],['N7',203,'OG']]};
  const EH=[];for(const k of['sal','car'])for(const[l,n,a]of HB[k]){const p=la(k,l),q=at(n,a),Q=k==='sal'?q.p:q.q,d=D(p.p,Q),nb=Math.max(3,Math.round(d/.42));for(let i=1;i<nb;i++){const f=i/nb,v=p.p.map((x,j)=>mix(x,Q[j],f));if(D(v,p.p)>.62&&D(v,Q)>.45)B.push({p:v,r:.1,c:C.vin,g:k==='S'?1:2,id:248})}EH.push({t:`${fr(d)} Å`,p:()=>V(...p.p).lerp(V(...Q),.5),d:1,si:()=>etat.cat===k})}
  s.add(spheres(B,U),batons(K,U,.2));
  const lg=V(0,0,0);lig.sal.forEach((a)=>lg.add(V(...a.p)));lg.divideScalar(lig.sal.length);
  const nom=(n,a,g)=>({t:CLE[n][0],g,p:()=>V(...at(n,a).q).lerp(V(...at(n,a).p),U.uT.value)});
  let k=1;
  return{s,U:[U],nm:.1,uAO:1.9,saut:.35,r:[12,36,64],y:2.42,p:.16,cib:lg,br:[38,60],near:1,far:140,rapide:1,pick,U0:U,
    titre:'La poche, atome par atome',ici:'1,5 nm de large',nav:'Atomes',
    txt:()=>etat.cat==='sal'?`<p>Le salbutamol (jaune) tient par <b>deux bouts</b>. Son azote, chargé positivement, s'ancre sur <b>Asp113</b>. Sa tête aromatique s'accroche aux sérines <b>203 et 207</b> de l'hélice 5.</p><p>Ce second contact tire l'hélice 5 vers la poche (Ser207 avance de 2 Å). C'est lui qui fait basculer le récepteur : le salbutamol est un <b>agoniste</b> (partiel).</p>`:`<p>Le carazolol, un <b>bêtabloquant</b>, s'ancre au même <b>Asp113</b>. Mais il ne saisit pas Ser207 et n'attire pas l'hélice 5 : le récepteur reste fermé.</p><p>La place est prise. Voilà pourquoi un bêtabloquant non cardiosélectif est contre-indiqué chez l'asthmatique : il bloque aussi son salbutamol.</p>`,
    act:()=>[['Salbutamol',()=>{etat.cat='sal';ecrire()},etat.cat!=='sal'],['Carazolol (bêtabloquant)',()=>{etat.cat='car';ecrire()},etat.cat!=='car']],
    mes:()=>etat.cat==='sal'?[['2,9 Å','entre son azote et Asp113'],['2,8 Å','entre sa tête et Ser207']]:[['2,9 Å','entre son azote et Asp113'],['aucune','liaison avec Ser207']],
    src:'Distances mesurées dans les structures <a href="https://www.rcsb.org/structure/7DHI">7DHI</a> et <a href="https://www.rcsb.org/structure/2RH1">2RH1</a>. À 3,26 Å de résolution, elles sont indicatives à quelques dixièmes près. Touchez un acide aminé pour son rôle.',
    et:[nom(113,'CB'),nom(203,'CB',1),nom(207,'CB',1),nom(312,'CB'),nom(286,'CH2'),nom(193,'CZ',1),...EH],
    maj(t,dt){U.uPres.value=orb.r-7;k+=clamp((etat.cat==='sal'?1:0)-k,-dt*1.3,dt*1.3);const e=sm(0,1,k);U.uT.value=e;U.uS.value[1]=sm(.55,1,k);U.uS.value[2]=sm(.45,0,k);U.uG.value[1].makeTranslation(0,0,(1-sm(.5,1,k))*9);U.uG.value[2].makeTranslation(0,0,sm(0,.5,k)*9)}}}

const PAGE={nav:[['Bronchiole','1 mm'],['Membrane','60 nm'],['Récepteur','12 nm'],['Atomes','1,5 nm']],
  scenes:[sceneBronche,sceneMembrane,sceneRecepteur,scenePoche]};
