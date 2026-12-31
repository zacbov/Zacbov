import * as THREE from 'three/webgpu';

// Modèles détaillés (« niveau 2 ») d'espèces précises, construits d'après les descriptions de Plantes.json (port, feuilles, fleurs, fruits).
// Une entrée DETAIL[id] reçoit `c`, la boîte à outils de vegetal.js (feuilles à nervures, tiges, pétales, lathe, placement…), et pose
// la géométrie dans c.bag. Elle remplace l'archétype générique de la plante (voir vegetal.js). Unités : mètres, y vers le haut.
// Pour détailler une autre plante : ajouter DETAIL.<id> ci-dessous (l'id est celui de plantes-json.js), la hauteur h vient de PJM.
export const DETAIL={};

// ---------------------------------------------------------------- briques communes
const M4=new THREE.Matrix4(),Q4=new THREE.Quaternion(),E4=new THREE.Euler(0,0,0,'YXZ'),V4=new THREE.Vector3(),S4=new THREE.Vector3();
// pose une pièce construite dans le repère local de la fleur (axe +y) : inclinaison `tilt` (vers +z) puis rotation `az` autour de y
const place=(g,x,y,z,az,tilt,sc=1)=>{E4.set(tilt,az,0,'YXZ');Q4.setFromEuler(E4);M4.compose(V4.set(x,y,z),Q4,S4.set(sc,sc,sc));g.applyMatrix4(M4);return g};
const dirOf=(dx,dy,dz)=>{const l=Math.hypot(dx,dy,dz)||1;return[Math.atan2(dx,dz),Math.acos(dy/l)]};   // [azimut, inclinaison] d'un vecteur

// fleur de lamiacée bilabiée de longueur s : calice à 5 dents, tube, lèvre supérieure en casque, lèvre inférieure à 3 lobes, 2 étamines
function lip(c,x,y,z,az,s,col,o={}){const{bag,sheet,lathe,put,pOv,pPet,pLin,rgb,noise3,mix3}=c,[a,b]=col,ca=o.calyx||['#5f8a3c','#86a856'],tilt=o.tilt??.95,A=rgb(ca[0]),B=rgb(ca[1]),P0=rgb(a),P1=rgb(b);
  const parts=[];
  parts.push(lathe([[.16*s,0],[.2*s,.16*s],[.18*s,.32*s],[.12*s,.46*s]],6,i=>{const t=Math.min(1,i.y/(.46*s)),m=.85+.3*noise3(i.x*900,i.y*900,i.z*900),q=mix3(A,B,t);return[q[0]*m,q[1]*m,q[2]*m]}));
  if(!o.lite)parts.push(lathe([[.09*s,.28*s],[.1*s,.55*s],[.15*s,.85*s],[.2*s,1.0*s]],6,i=>{const t=Math.min(1,i.y/s),q=mix3(P0,P1,t);return[q[0],q[1],q[2]]}));
  const lob=(L,W,x0,az0,el0,pf)=>parts.push(put(sheet({L:L*s,W:W*s,pf,nu:3,nv:2,fold:.45,droop:.2,c0:a,c1:b,cv:o.vein||b,nl:2,latv:.3,under:.15,cu:a}),x0*s,.97*s,0,az0,el0,0,1));
  if(o.lite){lob(.42,.3,0,0,.75,pOv);lob(.5,.3,0,0,-.25,pPet)}                          // version allégée (épis denses) : une lèvre de chaque
  else{lob(.42,.3,0,0,.75,pOv);                                   // lèvre supérieure (casque)
  lob(.5,.2,0,0,-.25,pPet);lob(.36,.14,.07,.6,-.15,pPet);lob(.36,.14,-.07,-.6,-.15,pPet)}   // lèvre inférieure : lobe central et deux lobes latéraux
  if(o.stamens)for(const k of [-1,1])parts.push(put(sheet({L:.7*s,W:.02*s,pf:pLin,nu:3,nv:1,c0:'#e8e0f0',c1:'#c8b8e0',nl:1}),.06*k*s,1.0*s,0,.1*k,.55,0,1));
  for(const g of parts)bag.petal.push(place(g,x,y,z,az,tilt))}

// fleurette en étoile à n tépales, de rayon s, tournée vers (az, tilt)
function star(c,x,y,z,az,tilt,s,col,o={}){const{bag,sheet,put,pPet}=c,n=o.n||6,[a,b]=col;
  for(let k=0;k<n;k++)bag.petal.push(place(put(sheet({L:s,W:s*(o.w||.3),pf:pPet,nu:o.nu||3,nv:o.nv||2,fold:.25,droop:.25,c0:a,c1:b,cv:o.vein||a,nl:1,midv:.7,under:.2,cu:b}),0,0,0,k*Math.PI*2/n,o.el??.35,0,1),x,y,z,az,tilt))}

// capitule globuleux bosselé (boutons de tanaisie, de pétasite…)
function knob(c,x,y,z,r,col,o={}){const{bag,lathe,rgb,noise3,mix3,clamp,at}=c,[a,b]=col,A=rgb(a),B=rgb(b),h=r*(o.h||.85);
  bag.petal.push(at(lathe([[.0002,h],[r*.5,h*.94],[r*.88,h*.58],[r,h*.12],[r*.97,0]],10,i=>{const n=noise3(i.x/r*7,i.y/r*7,i.z/r*7),q=mix3(A,B,clamp(.5+n,0,1)),m=.82+.36*noise3(i.x/r*13+3,i.y/r*13,i.z/r*13);return[q[0]*m,q[1]*m,q[2]*m]},i=>r*.1*(noise3(i.x/r*9,i.y/r*9,i.z/r*9)-.3)),x,y,z))}

// vrille spiralée partant de (x,y,z) dans la direction (dx,dz) et montant de `up`
function tendril(c,x,y,z,az,len,col=['#6a9a48','#86b460']){const{bag,stem,curveOf}=c,pts=[],n=34;let px=x,py=y,pz=z;
  for(let i=0;i<=n;i++){const t=i/n,coil=t>.3?(t-.3)/.7:0,a=t*14,r=.0035*coil;pts.push([x+Math.sin(az)*len*Math.min(t*1.6,1)+Math.cos(a)*r*Math.cos(az)-0,y+len*.45*Math.sin(t*2.2)+Math.sin(a)*r,z+Math.cos(az)*len*Math.min(t*1.6,1)+Math.cos(a)*r*(-Math.sin(az))])}
  stem(bag,curveOf(pts),.0008,.0004,col[0],col[1],{sides:3,n:44})}

// ---------------------------------------------------------------- basilic commun (Ocimum basilicum)
// herbe de 40-55 cm, tige quadrangulaire ; feuilles opposées décussées, ovales, bullées, vert brillant ; épis de verticillastres de fleurs bilabiées blanc-lilas
DETAIL.basilic_commun=c=>{const{bag,R,PHI,TAU,leafAt,stem,curveOf,axis,sheet,pOvate,petiole,petalAt}=c,h=R(.42,.55),base=R(0,6);
  const lf=(x,y,z,az,el,s)=>leafAt(sheet({L:.058*s,W:.036*s,pf:pOvate,nu:12,nv:7,fold:.3,droop:.28,wave:.3,wk:19,nl:6,latv:.6,midv:.65,mott:.14,nz:30,tooth:.05,nt:6,c0:'#2a7a2e',c1:'#58b04a',cv:'#a8dc90',cu:'#90cc7c',under:.35,seed:R(0,9)}),x,y,z,az,el,0,1);
  const pet=(x,y,z,az,s)=>petiole(x,y,z,az,.017*s,.004,'#7a9a50','#5a8a3a');
  const main=curveOf(axis(h,.03,base,.4));stem(bag,main,.0034,.0018,'#7a6a58','#4f8a3a',{sides:4,nodes:7,swell:.25});
  for(let i=0;i<8;i++){const t=.08+.55*i/7,p=main.getPointAt(t),s=1-.38*t,a0=base+i*Math.PI/2;
    for(const sg of [0,Math.PI]){const a=a0+sg,q=pet(p.x,p.y,p.z,a,s);lf(q[0],q[1],q[2],a,.3,s)}
    if(i>0&&i<7&&i%2){const a=a0+Math.PI/2,Lb=h*.2*(1-.4*t),e=[p.x+Math.sin(a)*Lb*.6,p.y+Lb,p.z+Math.cos(a)*Lb*.6],g=curveOf([[p.x,p.y,p.z],[(p.x+e[0])/2,p.y+Lb*.5,(p.z+e[2])/2],e]);stem(bag,g,.0018,.001,'#6a8a48','#5a9a40',{sides:4,n:8});
      for(let j=0;j<2;j++){const u=g.getPointAt(.5+.5*j);for(const sg of [0,Math.PI]){const aa=a+j*Math.PI/2+sg,q=pet(u.x,u.y,u.z,aa,.55*s);lf(q[0],q[1],q[2],aa,.35,.55*s)}}}}
  const lil=R(0,1)<.5?['#f4f0f2','#e4d8ec']:['#e8e0f0','#b89ad4'];     // blanc ou lilas
  const nw=8;for(let k=0;k<nw;k++){const t=.7+.3*k/(nw-1),p=main.getPointAt(Math.min(t,1)),a0=base+k*.9,s=1-.3*k/nw;
    for(let w=0;w<6;w++){const a=a0+w*TAU/6;lip(c,p.x+Math.sin(a)*.003,p.y,p.z+Math.cos(a)*.003,a,.0085*s,lil,{tilt:.85,stamens:true,calyx:['#5a7a38','#7a4a6a']})}
    for(const sg of [0,Math.PI])petalAt(sheet({L:.014*s,W:.007*s,pf:pOvate,nu:4,nv:3,fold:.3,droop:.2,c0:'#6a8a40',c1:'#8a6a7a',cv:'#a8c888',nl:3}),p.x,p.y-.002,p.z,a0+sg,.7,0,1)}};

// ---------------------------------------------------------------- mélisse officinale (Melissa officinalis)
// vivace de 30-80 cm, tiges quadrangulaires velues ; feuilles opposées ovales-cordiformes, crénelées, gaufrées, vert vif ; verticillastres axillaires de fleurs bilabiées blanc crème
DETAIL.melisse_officinale=c=>{const{bag,R,PHI,TAU,leafAt,stem,curveOf,axis,sheet,pCord,petiole,tuft}=c,h=R(.5,.7),n=3;
  const lf=(x,y,z,az,el,s)=>leafAt(sheet({L:.058*s,W:.036*s,pf:pCord,nu:12,nv:6,fold:.3,droop:.25,wave:.2,wk:18,nl:8,latv:.65,midv:.6,mott:.16,nz:34,tooth:.28,nt:11,c0:'#4a9a3a',c1:'#7ec45c',cv:'#b4e098',cu:'#a8d890',under:.4,seed:R(0,9)}),x,y,z,az,el,0,1);
  for(let k=0;k<n;k++){const base=R(0,6)+k*1.6,cv=curveOf(axis(h*R(.85,1.05),.12,base,.5));stem(bag,cv,.0032,.0016,'#7a8a58','#6aa048',{sides:4,nodes:7,swell:.25});
    for(let i=0;i<8;i++){const t=.07+.78*i/7,p=cv.getPointAt(t),s=1-.4*t,a0=base+i*Math.PI/2;
      for(const sg of [0,Math.PI]){const a=a0+sg,q=petiole(p.x,p.y,p.z,a,.022*s,.005,'#8aa868','#6a9a50');lf(q[0],q[1],q[2],a,.32,s);
        if(i>=4)for(let f=0;f<3;f++){const af=a+(f-1)*.55;lip(c,p.x+Math.sin(a)*.005,p.y+.002,p.z+Math.cos(a)*.005,af,.0095,['#f6f2e4','#efe4d4'],{tilt:.9,calyx:['#6a9a44','#9ab868']})}}}
    const tp=cv.getPointAt(1);tuft(tp.x,tp.y,tp.z,10,'#d8e8c0','#f4fae8',.006,.9,.0004)}};

// ---------------------------------------------------------------- ciboulette (Allium schoenoprasum)
// touffe de feuilles tubulaires creuses vert brillant, 20-30 cm ; hampes portant des ombelles sphériques rose-lilas de 2-3 cm
DETAIL.ciboulette=c=>{const{bag,R,PHI,TAU,stem,curveOf,sheet,put,pLanc,at,berry}=c;
  for(let i=0;i<18;i++){const a=i*PHI,L=R(.18,.3),lean=R(.12,.4),pts=[];for(let j=0;j<=8;j++){const t=j/8;pts.push([Math.sin(a)*(.006+lean*L*t*t),L*Math.sin(t*1.35)*.97,Math.cos(a)*(.006+lean*L*t*t)])}
    stem(bag,curveOf(pts),.0023,.0004,'#2f8a34','#6ac05a',{sides:7,n:20})}     // feuilles : tubes creux effilés
  for(let k=0;k<5;k++){const a=k*TAU/5+R(-.2,.2),H=R(.24,.34),d=.034+.012*(k%2),cv=curveOf([[Math.sin(a)*.012,0,Math.cos(a)*.012],[Math.sin(a)*(.016+d*.3),H*.5,Math.cos(a)*(.016+d*.3)],[Math.sin(a)*(.014+d),H,Math.cos(a)*(.014+d)]]);
    stem(bag,cv,.0026,.0017,'#4a9a3a','#6aaa50',{sides:7,n:14});const t=cv.getPointAt(1),r=.0125;
    bag.petal.push(place(put(sheet({L:.014,W:.005,pf:pLanc,nu:3,nv:2,fold:.4,droop:.4,c0:'#d8d0b8',c1:'#c8c0a8',cv:'#e8e0cc',nl:1}),0,0,0,0,.2,0,1),t.x,t.y-.004,t.z,0,0));    // spathe papyracée
    const cy=t.y+r*.9;bag.petal.push(at(berry(r*.92,'#8a3a98','#b868c0'),t.x,cy-r*.92,t.z));     // cœur de l'ombelle
    for(let f=0;f<28;f++){const y=1-2*(f+.5)/28,rr=Math.sqrt(1-y*y),b=f*2.39996,dx=Math.cos(b)*rr,dz=Math.sin(b)*rr,[az,tl]=dirOf(dx,y,dz);
      star(c,t.x+dx*r*.95,cy+y*r*.95,t.z+dz*r*.95,az,tl,.0065,['#c06ac8','#e6aeea'],{n:6,w:.32,el:.3,vein:'#8a3a98'})}}};

// ---------------------------------------------------------------- houx commun (Ilex aquifolium)
// arbuste persistant à écorce grise lisse ; feuilles alternes coriaces, vert foncé brillant, ondulées à lobes épineux (plus lisses en haut) ; baies rouge vif de 8-10 mm
DETAIL.houx_commun=c=>{const{bag,R,PHI,TAU,leafAt,stem,curveOf,axis,sheet,pOv,pOvate,at,berry}=c,h=R(1.7,2.1);
  const holly=u=>{const b=pOvate(u),t=(u*5.6)%1;return b*(.7+.5*Math.pow(t,.8))};                 // lobes épineux dirigés vers la pointe
  const lf=(x,y,z,az,el,s,smooth)=>leafAt(sheet({L:.078*s,W:.038*s,pf:smooth?pOv:holly,nu:11,nv:4,fold:.34,droop:.16,wave:smooth?.1:.55,wk:smooth?9:15,nl:7,latv:.35,midv:.5,mott:.08,nz:20,c0:'#17421f',c1:'#2d6a33',cv:'#6aa070',cu:'#a8c4a0',under:.55,seed:R(0,9)}),x,y,z,az,el,0,1);
  const ns=3;for(let k=0;k<ns;k++){const cv=curveOf(axis(h*R(.75,1),.28,k*PHI*1.6,.5));stem(bag,cv,.012,.0035,'#6c6a62','#8a8878',{sides:6,nodes:3,swell:.08});
    for(let b=0;b<6;b++){const t0=.3+.12*b,p=cv.getPointAt(t0),a=k*2.1+b*2.4,Lb=h*.3*(1.05-.35*t0),e=[p.x+Math.sin(a)*Lb,p.y+Lb*.28,p.z+Math.cos(a)*Lb],g=curveOf([[p.x,p.y,p.z],[(p.x+e[0])/2,p.y+Lb*.22,(p.z+e[2])/2],e]);
      stem(bag,g,.0042,.0012,'#6a7a4a','#5a7a42',{sides:5,n:10});
      for(let i=0;i<18;i++){const t=.08+.92*i/17,u=g.getPointAt(t),aa=i*PHI+k+b,s=1.05-.35*t,smooth=t>.75&&R(0,1)<.7;
        lf(u.x,u.y,u.z,i%2?aa+Math.PI:aa,.42,s,smooth);
        if(!smooth&&i%6===2)for(let j=0;j<3;j++){const aj=aa+j*2.1;bag.petal.push(at(berry(.0048,'#b0121a','#e8402a'),u.x+Math.sin(aj)*.007,u.y-.012,u.z+Math.cos(aj)*.007))}}}}};

// ---------------------------------------------------------------- passiflore bleue (Passiflora caerulea)
// liane à vrilles axillaires ; feuilles palmées à 5 lobes, vert brillant ; fleur de 8-10 cm : 10 tépales blanc verdâtre, triple couronne de filaments bleu-blanc-violet ; baie ovoïde orange
DETAIL.passiflore_bleue=c=>{const{bag,R,PHI,TAU,leafAt,stem,curveOf,palmate,sheet,put,pLanc,pLin,lathe,rgb,mix3,noise3,petiole,at}=c,H=R(2.1,2.6),pts=[];
  for(let i=0;i<=44;i++){const t=i/44,a=t*5*TAU;pts.push([.03+Math.cos(a)*.035,H*t,Math.sin(a)*.035])}const cv=curveOf(pts);
  stem(bag,curveOf([[.03,0,0],[.03,H*1.02,0]]),.0085,.007,'#7a6a52','#6a7a4a',{sides:6,n:12});stem(bag,cv,.0034,.0022,'#5a8a3c','#6aa048',{sides:5,n:90});
  const lf=(x,y,z,az,s)=>leafAt(palmate({n:5,sp:1.55,sg:.26,mn:.34,L:.085*s,cup:.5,crin:.3,nr:5,nf:38,c0:'#2a7430',c1:'#4fa046',cv:'#9ad48a',cu:'#8cc478',seed:R(0,9)}),x,y,z,az,.35,0,1);
  for(let i=0;i<54;i++){const t=.04+.95*i/53,p=cv.getPointAt(t),a=i*2.4,s=1.1-.25*t,q=petiole(p.x,p.y,p.z,a,.045*s,.01,'#6a9a48','#5a8a3c');lf(q[0],q[1],q[2],a,s);if(i%3===1)tendril(c,p.x,p.y,p.z,a+1.1,.1)}
  for(let i=0;i<3;i++){const t=.4+.2*i,p=cv.getPointAt(t),a=i*2.2+.5,fx=p.x+Math.sin(a)*.05,fz=p.z+Math.cos(a)*.05,fy=p.y+.02,tl=1.15;
    for(let k=0;k<10;k++){const sep=k%2===0;bag.petal.push(place(put(sheet({L:.043,W:.0125,pf:pLanc,nu:6,nv:3,fold:.2,droop:.18,c0:sep?'#dfe8d0':'#f6f6f0',c1:sep?'#f2f6ec':'#ffffff',cv:sep?'#8ab070':'#ece8f0',nl:1,midv:.5,under:.2,cu:'#eef2e8'}),0,0,0,k*TAU/10,.12,0,1),fx,fy,fz,a,tl))}
    for(let k=0;k<44;k++){const aa=k*TAU/44+R(-.04,.04);bag.petal.push(place(put(sheet({L:.0185,W:.0013,pf:pLin,nu:5,nv:1,fold:.2,droop:.15,c0:'#f4f4ff',c1:'#2a3a9a',cv:'#5a2a8a',nl:1,midv:.2}),.0,.0,0,aa,.55,0,1),fx,fy+.001,fz,a,tl))}
    for(let k=0;k<22;k++){const aa=k*TAU/22+.1;bag.petal.push(place(put(sheet({L:.0095,W:.0012,pf:pLin,nu:3,nv:1,c0:'#5a2a8a',c1:'#b8a0d8',cv:'#7a4a9a',nl:1,midv:.1}),0,.001,0,aa,.8,0,1),fx,fy,fz,a,tl))}
    bag.petal.push(place(lathe([[.0016,0],[.0018,.011],[.0014,.016]],6,i=>[.5,.72,.36]),fx,fy,fz,a,tl));
    for(let k=0;k<5;k++)bag.petal.push(place(lathe([[.0012,0],[.0026,.0016],[.0012,.0048]],6,i=>[.86,.82,.22]),fx+0,fy+.013,fz,k*TAU/5+a,tl*.9+.0));
    for(let k=0;k<3;k++)bag.petal.push(place(put(sheet({L:.012,W:.0012,pf:pLin,nu:3,nv:1,c0:'#6a9a48',c1:'#8aba58',nl:1}),0,.011,0,k*TAU/3+.4,.6,0,1),fx,fy,fz,a,tl))}
  {const t=.78,p=cv.getPointAt(t);bag.petal.push(at(lathe([[.0008,0],[.016,.012],[.021,.032],[.016,.056],[.0008,.066]],12,i=>{const m=.9+.2*noise3(i.x*300,i.y*300,i.z*300),q=mix3(rgb('#d86a10'),rgb('#f0a020'),Math.min(1,i.y/.066));return[q[0]*m,q[1]*m,q[2]*m]}),p.x+.045,p.y-.08,p.z))}};

// ---------------------------------------------------------------- vigne cultivée (Vitis vinifera)
// liane ligneuse à écorce fibreuse, vrilles opposées aux feuilles ; feuilles alternes palmatilobées à 3-5 lobes dentés, 10-20 cm, vert vif ; grappes pendantes de baies
DETAIL.vigne_cultivee=c=>{const{bag,R,PHI,TAU,leafAt,stem,curveOf,palmate,petiole,at,berry}=c,H=R(2.2,2.6),pt=[[.03,0,0],[.04,H*.3,.012],[.03,H*.62,-.01],[.035,H*.95,0]];
  const trunk=curveOf(pt);stem(bag,trunk,.0135,.0075,'#5a4a3a','#7a6a56',{sides:7,n:24,nodes:9,swell:.14});     // tronc à écorce fibreuse
  const lf=(x,y,z,az,s)=>leafAt(palmate({n:5,sp:1.35,sg:.3,mn:.5,L:.14*s,cup:.55,crin:.4,nr:5,nf:40,c0:'#3a8a34',c1:'#6ab84e',cv:'#b4e298',cu:'#a8d890',seed:R(0,9)}),x,y,z,az,.28,0,1);
  const col=R(0,1)<.5?['#9ab048','#c8d870']:['#2a1838','#5a3a6a'];
  for(let k=0;k<5;k++){const t0=.3+.17*k,p=trunk.getPointAt(Math.min(1,t0)),a=k*2.4+.4,Ls=R(.55,.85),
      sh=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(a)*Ls*.35,p.y+Ls*.32,p.z+Math.cos(a)*Ls*.35],[p.x+Math.sin(a)*Ls*.75,p.y+Ls*.3,p.z+Math.cos(a)*Ls*.75],[p.x+Math.sin(a)*Ls,p.y+Ls*.12,p.z+Math.cos(a)*Ls]]);
    stem(bag,sh,.0042,.0022,'#7a5a40','#6a8a40',{sides:6,n:32,nodes:8,swell:.22});
    for(let i=0;i<11;i++){const u=sh.getPointAt(.12+.88*i/10),aa=a+(i%2?1.45:-1.45),s=1.05-.35*i/10,q=petiole(u.x,u.y,u.z,aa,.07*s,.014,'#7a9a50','#6a8a40');lf(q[0],q[1],q[2],aa,s);
      if(i%3===1)tendril(c,u.x,u.y,u.z,aa+Math.PI,.11,['#7a8a40','#8a9a50']);
      if(i===3||(i===7&&k%2)){const nb=48,Lc=.13,x0=u.x+Math.sin(aa)*.02,z0=u.z+Math.cos(aa)*.02;stem(bag,curveOf([[u.x,u.y,u.z],[x0,u.y+.02,z0],[x0,u.y-.012,z0]]),.0018,.0011,'#7a8a40','#8a9a50',{sides:4,n:6});
        for(let b=0;b<nb;b++){const w=b/nb,yy=u.y-.012-w*Lc,rr=.027*Math.sin(Math.PI*Math.pow(w,.6))*(1-.4*w)+.004,ab=b*2.39996;bag.petal.push(at(berry(.0088*(1-.3*w),col[0],col[1]),x0+Math.cos(ab)*rr,yy-.008,z0+Math.sin(ab)*rr))}}}}};

// ---------------------------------------------------------------- tanaisie commune (Tanacetum vulgare)
// vivace de 60-120 cm, tiges cannelées rougeâtres ; feuilles alternes pinnatiséquées à nombreuses folioles dentées, vert foncé ; corymbes denses aplatis de capitules globuleux jaune vif, tubulés seulement
DETAIL.tanaisie_commune=c=>{const{bag,R,PHI,TAU,leafAt,stem,curveOf,axis,sheet,pLanc,pinnate}=c,h=R(.8,1.1);
  const fol=(x,y,z,az,el,s)=>leafAt(sheet({L:.034*s,W:.011*s,pf:pLanc,nu:6,nv:3,fold:.3,droop:.15,tooth:.8,nt:5,nl:3,latv:.3,c0:'#1f5a28',c1:'#3f8a3a',cv:'#78b070',cu:'#8cbc80',under:.3,seed:R(0,9)}),x,y,z,az,el,0,1);
  const lf=(x,y,z,az,el,L)=>pinnate(bag,x,y,z,az,el,L,11,.28,fol,'#3a6a3a','#4a8040');
  for(let k=0;k<3;k++){const base=R(0,6)+k*2.1,cv=curveOf(axis(h*R(.85,1),.1,base,.4));stem(bag,cv,.0042,.0022,'#8a4a40','#5a8a40',{sides:6,nodes:6,swell:.12});
    for(let i=0;i<8;i++){const t=.06+.65*i/7,p=cv.getPointAt(t);lf(p.x,p.y,p.z,i*PHI+k,.5,.19*(1-.45*t))}
    const top=cv.getPointAt(1),n=38,Rc=.036;for(let b=0;b<n;b++){const a=b*PHI,rr=Rc*Math.sqrt((b+.5)/n),ex=top.x+Math.sin(a)*rr,ez=top.z+Math.cos(a)*rr,ey=top.y+.03-(rr/Rc)*(rr/Rc)*.008;
      stem(bag,curveOf([[top.x,top.y-.012,top.z],[(top.x+ex)/2,top.y+.012,(top.z+ez)/2],[ex,ey-.004,ez]]),.0009,.0006,'#7a8a4a','#9aaa5a',{sides:3,n:4});knob(c,ex,ey-.004,ez,.0058,['#e6a800','#ffd42a'],{h:1})}}};

// ---------------------------------------------------------------- pétasite officinal (Petasites hybridus)
// feuilles basales géantes (jusqu'à 60-120 cm) réniformes, dentées, vert vif, blanches-cotonneuses dessous ; épis de capitules rose-pourpre sur hampes écailleuses apparaissant avant les feuilles
DETAIL.petasite_officinal=c=>{const{bag,R,PHI,TAU,leafAt,stem,curveOf,sheet,pKid,pLanc,tuft}=c;
  for(let i=0;i<4;i++){const a=i*PHI*1.35,d=.08+.07*i,x=Math.sin(a)*d,z=Math.cos(a)*d,H=R(.4,.55),cv=curveOf([[x,0,z],[x+Math.sin(a)*.05,H*.55,z+Math.cos(a)*.05],[x+Math.sin(a)*.12,H,z+Math.cos(a)*.12]]);
    stem(bag,cv,.0075,.0045,'#6a8a48','#8aa860',{sides:6,n:18});const t=cv.getPointAt(1),W=R(.22,.3);
    leafAt(sheet({L:W*.85,W:W,pf:pKid,nu:18,nv:12,fold:.08,droop:.3,wave:.12,wk:13,nl:11,latv:.55,midv:.6,mott:.12,nz:14,tooth:.55,nt:20,notch:.25,c0:'#3a7a3a',c1:'#62b254',cv:'#b8e0a8',cu:'#e6ece0',under:.9,seed:R(0,9)}),t.x,t.y,t.z,a,-.12,0,1)}
  for(let k=0;k<2;k++){const a=k*3+.5,x=Math.sin(a)*.16,z=Math.cos(a)*.16,H=R(.3,.4),cv=curveOf([[x,0,z],[x+.004,H*.5,z],[x+.01,H,z]]);stem(bag,cv,.0075,.0055,'#8a6a58','#a07a66',{sides:6,n:14});
    for(let i=0;i<10;i++){const p=cv.getPointAt(.1+.5*i/9);bag.petal.push(c.put(sheet({L:.05,W:.012,pf:pLanc,nu:4,nv:2,fold:.4,droop:.1,c0:'#7a8a50',c1:'#9a6a5a',cv:'#a07a6a',nl:2}),p.x,p.y,p.z,i*PHI,.7,0,1))}
    for(let j=0;j<22;j++){const u=.55+.45*j/21,p=cv.getPointAt(u),b=j*PHI,e=[p.x+Math.sin(b)*.035,p.y+.012,p.z+Math.cos(b)*.035];stem(bag,curveOf([[p.x,p.y,p.z],e]),.0009,.0007,'#8a7a58','#a08868',{sides:3,n:3});
      for(let m=0;m<5;m++){const bb=m*PHI;knob(c,e[0]+Math.sin(bb)*.007,e[1]+.002*m,e[2]+Math.cos(bb)*.007,.0042,['#a85088','#d48ab8'],{h:.9})}tuft(e[0],e[1]+.006,e[2],6,'#ecd8e6','#fff4fa',.008,.9,.0003)}}};

// ================================================================ lot 2 : ombellifères et menthes du premier carré
// bouton floral d'ombellifère (disque à 5 lobes de ~2 mm), coloré du bord vers le centre
function bud(c,x,y,z,r,col){const{bag,lathe,rgb,mix3,noise3,at}=c,A=rgb(col[0]),B=rgb(col[1]);
  bag.petal.push(at(lathe([[.0002,r*.45],[r*.55,r*.4],[r,r*.12],[r*.95,0]],6,i=>{const t=Math.min(1,i.r/r),q=mix3(A,B,t),m=.9+.2*noise3(i.x*2e3,i.y*2e3,i.z*2e3);return[q[0]*m,q[1]*m,q[2]*m]}),x,y,z))}

// ombelle composée : rayons primaires, puis ombellules portées par des rayons secondaires ; o.rim agrandit les fleurs du bord (berce)
function umbelC(c,x,y,z,o){const{bag,stem,curveOf,PHI,TAU,R,sheet,put,pLin,petalAt}=c,{Rad,rays,nf,col,fr,flat=.3}=o,ur=Rad*(o.ur||.2);
  for(let r=0;r<rays;r++){const a=r*PHI,rr=Rad*(.45+.55*((r*.618)%1)),ex=x+Math.sin(a)*rr,ez=z+Math.cos(a)*rr,ey=y+Rad*.22+Rad*flat*(1-Math.pow(rr/Rad,2));
    stem(bag,curveOf([[x,y,z],[x+(ex-x)*.5,y+Rad*.2,z+(ez-z)*.5],[ex,ey,ez]]),.0011,.0006,'#9aaa78','#b6c796',{sides:3,n:5});
    for(let f=0;f<nf;f++){const b=f*PHI+r,q=Math.sqrt((f+.5)/nf)*ur,fx=ex+Math.sin(b)*q,fz=ez+Math.cos(b)*q,fy=ey+.003;
      stem(bag,curveOf([[ex,ey,ez],[fx,fy-.002,fz]]),.0004,.0003,'#a8b888','#bccaa0',{sides:3,n:2});
      bud(c,fx,fy,fz,fr*(o.rim&&q>ur*.75?1.7:1),col)}}
  for(let k=0;k<(o.bracts||0);k++)petalAt(sheet({L:o.bractL||.03,W:.0022,pf:pLin,nu:3,nv:1,c0:'#8ab070',c1:'#a8c890',nl:1}),x,y,z,k*TAU/(o.bracts)+.3,-.3,0,1)}

// feuille à 2 ou 3 niveaux de division : n1 paires de segments, chacun divisé en n2 paires, éventuellement n3
function bip(c,x,y,z,az,el,L,o){const{bag,pinnate}=c,c0=o.c0||'#4a7a35',c1=o.c1||'#3a6a2c';
  const last=o.leaflet,mid=o.n3?(tx,ty,tz,taz,tel,ts)=>pinnate(bag,tx,ty,tz,taz,tel,o.L3*L*ts,o.n3,.15,last,c0,c1):last;
  const sub=(sx,sy,sz,saz,sel,s)=>pinnate(bag,sx,sy,sz,saz,sel,o.L2*L*s,o.n2,.2,mid,c0,c1);
  pinnate(bag,x,y,z,az,el,L,o.n1,.25,sub,c0,c1)}

// plante d'ombellifère : rosette de feuilles basales, tige creuse cannelée à gaines, ombelle terminale et ombelles latérales
function apiaceae(c,p){const{bag,R,PHI,TAU,stem,curveOf,axis,leafAt,sheet,pOv}=c,h=R(p.h*.9,p.h*1.08),base=R(0,6);
  for(let i=0;i<p.nb;i++){const a=i*PHI;p.leaf(Math.sin(a)*.02,.02,Math.cos(a)*.02,a,R(.6,1.0),p.Lb*R(.85,1.1))}
  const cv=curveOf(axis(h,.06,base,.3));stem(bag,cv,p.r0,p.r1,p.stem[0],p.stem[1],{sides:8,nodes:p.nodes||4,swell:.2});
  for(let i=0;i<p.ns;i++){const t=.14+.5*i/Math.max(1,p.ns-1),q=cv.getPointAt(t),a=base+i*2.4;
    p.leaf(q.x,q.y,q.z,a,.7,p.Lb*(.8-.4*t));
    for(const sg of [0,Math.PI])leafAt(sheet({L:.06*p.sheath,W:.014*p.sheath,pf:pOv,nu:5,nv:3,fold:.9,droop:-.1,c0:p.stem[1],c1:p.stem[0],cv:p.stem[1],nl:2}),q.x,q.y-.004,q.z,a+sg,1.25,0,1)}
  const top=cv.getPointAt(1);umbelC(c,top.x,top.y,top.z,p.umb);
  for(let k=0;k<p.nl;k++){const t=.62+.1*k,q=cv.getPointAt(t),a=base+k*2.1+.8,Lr=h*.16,e=[q.x+Math.sin(a)*Lr*.9,q.y+Lr*.8,q.z+Math.cos(a)*Lr*.9];
    stem(bag,curveOf([[q.x,q.y,q.z],[q.x+(e[0]-q.x)*.5,q.y+Lr*.5,q.z+(e[2]-q.z)*.5],e]),p.r1*.8,p.r1*.5,p.stem[0],p.stem[1],{sides:6,n:8});
    umbelC(c,e[0],e[1],e[2],{...p.umb,Rad:p.umb.Rad*.55,rays:Math.ceil(p.umb.rays*.6)})}
  if(p.root)bag.stem.push(c.at(c.lathe([[.0005,.016],[.012,.01],[.016,0]],8,i=>[.86,.8,.64]),0,-.004,0))}

// ---------------------------------------------------------------- grande berce (Heracleum sphondylium)
// feuilles très grandes (30-60 cm), pennatiséquées à segments lobés-dentés, rugueuses ; tige creuse cannelée, hérissée ; grandes ombelles de 15-30 rayons, fleurs blanc-rosé à pétales externes agrandis
DETAIL.grande_berce=c=>{const{bag,leafAt,sheet,pOvate,pinnate,R}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.15*s,W:.085*s,pf:pOvate,nu:12,nv:6,fold:.3,droop:.3,tooth:.95,nt:7,wave:.12,wk:12,nl:8,latv:.55,midv:.5,mott:.22,nz:40,c0:'#2f6a30',c1:'#5ea44a',cv:'#a8d890',cu:'#8cb878',under:.5,seed:R(0,9)}),x,y,z,az,el,0,1);
  apiaceae(c,{h:1.9,nb:4,ns:3,nl:2,r0:.0105,r1:.0055,stem:['#6a8a4a','#9aae6c'],nodes:3,sheath:1.7,Lb:.55,
    leaf:(x,y,z,az,el,L)=>pinnate(bag,x,y,z,az,el,L,3,.25,seg,'#5a8a40','#4a7a35'),
    umb:{Rad:.11,rays:24,nf:13,fr:.0022,col:['#eedada','#ffffff'],flat:.25,rim:true,bracts:5,bractL:.04}})};

// ---------------------------------------------------------------- livèche officinale (Levisticum officinale)
// feuilles bipennées brillantes, grandes, très aromatiques ; grandes ombelles de fleurs jaune-verdâtre de 10-15 cm
DETAIL.liveche_officinale=c=>{const{leafAt,sheet,pOv,R}=c,lflt=(x,y,z,az,el,s)=>leafAt(sheet({L:.05*s,W:.03*s,pf:pOv,nu:6,nv:3,fold:.3,droop:.25,tooth:.75,nt:3,nl:3,latv:.5,c0:'#17502a',c1:'#3d8a3e',cv:'#8cc880',cu:'#7ab070',under:.35,seed:R(0,9)}),x,y,z,az,el,0,1);
  apiaceae(c,{h:1.7,nb:4,ns:3,nl:3,r0:.009,r1:.005,stem:['#7a9a4c','#a8bc6c'],nodes:4,sheath:1.4,Lb:.42,
    leaf:(x,y,z,az,el,L)=>bip(c,x,y,z,az,el,L,{n1:3,n2:2,L2:.32,leaflet:lflt,c0:'#4a7a38',c1:'#3a6a30'}),
    umb:{Rad:.075,rays:20,nf:10,fr:.002,col:['#bcc040','#e0e486'],flat:.2,bracts:0}})};

// ---------------------------------------------------------------- carvi (Carum carvi)
// feuilles bi-tripennatiséquées très fines, comme le fenouil ; ombelles composées de petites fleurs blanches à roses
DETAIL.carvi=c=>{const{leafAt,sheet,pLin,R}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.022*s,W:.0014*s,pf:pLin,nu:3,nv:1,fold:.3,droop:.2,nl:1,c0:'#3f7a3a',c1:'#6aa656',cv:'#8cc080',cu:'#7ab06c',seed:R(0,9)}),x,y,z,az,el,0,1);
  apiaceae(c,{h:.75,nb:5,ns:3,nl:2,r0:.0034,r1:.002,stem:['#6a9a50','#9ab876'],nodes:3,sheath:.5,Lb:.2,
    leaf:(x,y,z,az,el,L)=>bip(c,x,y,z,az,el,L,{n1:5,n2:3,n3:2,L2:.3,L3:.32,leaflet:seg,c0:'#5a8a40',c1:'#4a7a35'}),
    umb:{Rad:.045,rays:9,nf:8,fr:.0017,col:['#f2dcdc','#ffffff'],flat:.25,bracts:0}})};

// ---------------------------------------------------------------- persil tubéreux (Petroselinum crispum var. tuberosum)
// feuilles tripennées vert brillant, frisées ; racine tubérisée blanche ; ombelles de petites fleurs jaune-verdâtre (2e année)
DETAIL.persil_tubereux=c=>{const{leafAt,sheet,pOvate,R}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.024*s,W:.016*s,pf:pOvate,nu:3,nv:2,fold:.4,droop:.3,tooth:1,nt:3,wave:.25,wk:14,nl:2,c0:'#1f6a2a',c1:'#4eaa48',cv:'#8cd080',cu:'#6aba64',seed:R(0,9)}),x,y,z,az,el,0,1);
  apiaceae(c,{h:.8,nb:4,ns:3,nl:2,r0:.0036,r1:.0022,stem:['#4a8a3a','#7ab05a'],nodes:3,sheath:.6,Lb:.26,root:true,
    leaf:(x,y,z,az,el,L)=>bip(c,x,y,z,az,el,L,{n1:4,n2:3,n3:1,L2:.34,L3:.36,leaflet:seg,c0:'#4a8a38',c1:'#3a7a30'}),
    umb:{Rad:.04,rays:12,nf:8,fr:.0018,col:['#bcc650','#e0e690'],flat:.22,bracts:0}})};

// ---------------------------------------------------------------- ajowan (Trachyspermum ammi)
// feuilles bipennatiséquées à segments filiformes, vert-gris ; ombelles composées de petites fleurs blanches
DETAIL.ajowan=c=>{const{leafAt,sheet,pLin,R}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.026*s,W:.0011*s,pf:pLin,nu:3,nv:1,fold:.2,droop:.15,nl:1,c0:'#5a8a58',c1:'#8cb48a',cv:'#a8c8a4',cu:'#9cbc98',seed:R(0,9)}),x,y,z,az,el,0,1);
  apiaceae(c,{h:.7,nb:4,ns:3,nl:2,r0:.003,r1:.0018,stem:['#7aa070','#a4c09a'],nodes:3,sheath:.4,Lb:.17,
    leaf:(x,y,z,az,el,L)=>bip(c,x,y,z,az,el,L,{n1:4,n2:3,L2:.34,leaflet:seg,c0:'#6a9a64',c1:'#5a8a54'}),
    umb:{Rad:.042,rays:11,nf:8,fr:.0016,col:['#f0f0ea','#ffffff'],flat:.25,bracts:0}})};

// ---------------------------------------------------------------- menthes : un constructeur, un jeu de paramètres par plante
// tiges quadrangulaires, feuilles opposées décussées ; inflorescence en épi cylindrique, en épis ramifiés ou en verticillastres axillaires de petites fleurs à 4 lobes
function mint(c,p){const{bag,R,PHI,TAU,leafAt,stem,curveOf,axis,sheet,pOvate,petiole}=c,h=R(p.h*.9,p.h*1.1),base=R(0,6);
  const lf=(x,y,z,az,el,s)=>leafAt(sheet({L:p.L*s,W:p.L*p.ratio*s,pf:p.pf||pOvate,nu:12,nv:6,fold:.28,droop:.2,wave:p.wave,wk:p.wk||18,nl:p.nl||7,latv:.6,midv:.6,mott:.15,nz:p.nz||30,tooth:p.tooth,nt:p.nt||12,c0:p.lc[0],c1:p.lc[1],cv:p.vein,cu:p.under,under:.4,seed:R(0,9)}),x,y,z,az,el,0,1);
  const whorl=(x,y,z,a0,n,rr,sz,tl)=>{for(let w=0;w<n;w++){const a=a0+w*TAU/n;star(c,x+Math.sin(a)*rr,y,z+Math.cos(a)*rr,a,tl,sz,p.fc,{n:4,w:.55,el:.25,vein:p.fc[0],nu:2,nv:1})}};
  for(let k=0;k<p.nst;k++){const b0=base+k*1.7,cv=curveOf(axis(h*R(.85,1.05),.14,b0,.5));stem(bag,cv,.0032,.0016,p.stem[0],p.stem[1],{sides:4,nodes:7,swell:.2});
    const np=9;for(let i=0;i<np;i++){const t=.06+.82*i/(np-1),q=cv.getPointAt(t),s=1-.45*t,a0=b0+i*Math.PI/2;
      for(const sg of [0,Math.PI]){const a=a0+sg,pt=p.petiole?petiole(q.x,q.y,q.z,a,p.petiole*s,.003,p.stem[1],p.stem[1]):[q.x,q.y,q.z];lf(pt[0],pt[1],pt[2],a,.3,s);
        if(p.inf==='whorls'&&t>.38)whorl(q.x+Math.sin(a)*.006,q.y+.001,q.z+Math.cos(a)*.006,a-.5,p.nfl,.004,.0036,.9)}}
    if(p.inf==='spike'||p.inf==='branched'){const top=cv.getPointAt(1),n=p.nw||9,L0=p.spike;
      for(let j=0;j<n;j++){const u=j/(n-1),y=top.y-L0*(1-u)+L0*.0,rr=.0075*(1-.55*u*u);whorl(top.x,y,top.z,j*.9,p.nfl,rr,.0046*(1-.3*u),1.15)}
      if(p.inf==='branched')for(let s2=0;s2<2;s2++){const q=cv.getPointAt(.74+.1*s2),a=b0+s2*Math.PI+.7,Ls=L0*.7,e=[q.x+Math.sin(a)*Ls*.3,q.y+Ls*.9,q.z+Math.cos(a)*Ls*.3];
        stem(bag,curveOf([[q.x,q.y,q.z],e]),.0013,.0008,p.stem[1],p.stem[1],{sides:4,n:5});for(let j=0;j<9;j++){const u=j/8;whorl(e[0]-(e[0]-q.x)*(1-u)*.3,e[1]-Ls*.55*(1-u),e[2]-(e[2]-q.z)*(1-u)*.3,j*.9,p.nfl-2,.0065*(1-.5*u*u),.0042,1.15)}}}}}

DETAIL.menthe_buddleia=c=>mint(c,{h:.75,nst:4,L:.05,ratio:.8,wave:.36,wk:24,nz:60,tooth:.2,nt:10,lc:['#5a7a50','#8eac7c'],vein:'#b4cca4',under:'#c4d0b8',stem:['#8a8a60','#7a9060'],inf:'branched',spike:.13,nw:15,nfl:8,fc:['#c488b8','#eebedc']});
DETAIL.menthe_marocaine=c=>mint(c,{h:.5,nst:4,L:.046,ratio:.5,wave:.16,wk:20,nz:28,tooth:.5,nt:15,lc:['#2f8a34','#64b850'],vein:'#a8dc90',under:'#88c878',stem:['#7a8a50','#5a9a3c'],inf:'spike',spike:.1,nw:14,nfl:7,fc:['#a484c6','#d4bce8']});
DETAIL.menthe_chinoise=c=>mint(c,{h:.45,nst:5,L:.05,ratio:.5,wave:.14,wk:18,nz:26,tooth:.55,nt:13,lc:['#4f9a40','#88cc66'],vein:'#b8e4a0',under:'#98d080',stem:['#8a8a58','#6aa048'],inf:'whorls',nfl:9,fc:['#a888cc','#dcc4ee']});
DETAIL.menthe_glaciale=c=>mint(c,{h:.6,nst:4,L:.055,ratio:.45,wave:.14,wk:20,nz:26,tooth:.42,nt:14,lc:['#1d552d','#3a8a44'],vein:'#78bc80',under:'#5aa062',stem:['#6a3a5a','#5a8a40'],inf:'spike',spike:.11,nw:15,nfl:8,fc:['#d888b4','#f4bcd8'],petiole:.004});
DETAIL.menthe_citron=c=>mint(c,{h:.55,nst:4,L:.05,ratio:.62,wave:.16,wk:20,nz:26,tooth:.38,nt:12,lc:['#5a4630','#72903a'],vein:'#a8b868',under:'#7a9a48',stem:['#6a3a50','#6a7a3a'],inf:'spike',spike:.1,nw:14,nfl:8,fc:['#bc88c0','#e8bcea'],petiole:.004});
DETAIL.menthe_des_champs=c=>mint(c,{h:.42,nst:5,L:.036,ratio:.55,wave:.14,wk:16,nz:24,tooth:.5,nt:12,lc:['#4a843a','#78b058'],vein:'#a0d088',under:'#8cc470',stem:['#7a6a5a','#6a9448'],inf:'whorls',nfl:12,fc:['#b48cd0','#e0c8ee']});

// ================================================================ lot 3 : lamiacées aromatiques (carré 2)
const bract=(c,x,y,z,a,L,W,col,el=.8)=>c.petalAt(c.sheet({L,W,pf:c.pOvate,nu:3,nv:2,fold:.3,droop:.2,c0:col[0],c1:col[1],cv:col[1],nl:2}),x,y,z,a,el,0,1);

// tiges quadrangulaires et paires de feuilles opposées décussées ; renvoie les tiges (courbes) pour y poser l'inflorescence
function lamiBase(c,p){const{bag,R,PHI,TAU,leafAt,stem,curveOf,axis,sheet,pOvate,petiole}=c,h=R(p.h*.9,p.h*1.08),base=R(0,6),stems=[];
  const lf=(x,y,z,az,el,s)=>leafAt(sheet({L:p.L*s,W:p.L*p.ratio*s,pf:p.pf||pOvate,nu:p.nu||10,nv:p.nv||5,fold:.28,droop:.22,wave:p.wave||.15,wk:p.wk||18,nl:p.nl||7,latv:.6,midv:.6,mott:p.mott??.14,nz:p.nz||28,tooth:p.tooth||0,nt:p.nt||10,c0:p.lc[0],c1:p.lc[1],cv:p.vein,cu:p.under,under:p.underAmt??.4,seed:R(0,9)}),x,y,z,az,el,0,1);
  if(p.rosette)for(let i=0;i<p.rosette.n;i++){const a=i*PHI;leafAt(sheet({L:p.rosette.L*R(.8,1.1),W:p.rosette.L*p.rosette.ratio,pf:p.pf||pOvate,nu:12,nv:5,fold:.3,droop:.3,wave:p.wave||.15,wk:p.wk||18,nl:8,latv:.55,midv:.6,mott:p.mott??.14,nz:p.nz||40,tooth:p.tooth||0,nt:p.nt||10,c0:p.lc[0],c1:p.lc[1],cv:p.vein,cu:p.under,under:p.underAmt??.4,seed:R(0,9)}),Math.sin(a)*.01,.006,Math.cos(a)*.01,a,R(.3,.7),0,1)}
  for(let k=0;k<p.nst;k++){const b0=base+k*(TAU/p.nst)+R(-.3,.3),cv=curveOf(axis(h*R(.85,1.05),p.lean??.14,b0,.5));stem(bag,cv,p.r0||.0034,p.r1||.0017,p.stem[0],p.stem[1],{sides:4,nodes:7,swell:.2});stems.push({cv,b0});
    const np=p.np||8,tmax=p.leafTo??.85;for(let i=0;i<np;i++){const t=(p.leafFrom??.06)+(tmax-(p.leafFrom??.06))*i/Math.max(1,np-1),q=cv.getPointAt(t),s=1-(p.taper??.4)*t,a0=b0+i*Math.PI/2;
      for(const sg of [0,Math.PI]){const a=a0+sg,pt=p.petiole?petiole(q.x,q.y,q.z,a,p.petiole*s,.003,p.stem[1],p.stem[1]):[q.x,q.y,q.z];lf(pt[0],pt[1],pt[2],a,p.el??.3,s)}}}
  return{stems,h,base}}

// verticille de fleurs bilabiées autour du point (x,y,z) ; o.side restreint les fleurs à un côté (hysope)
function lwhorl(c,x,y,z,a0,n,rr,s,col,o={}){for(let w=0;w<n;w++){const a=o.side!=null?o.side+(w-(n-1)/2)*(o.spread||.7):a0+w*c.TAU/n;lip(c,x+Math.sin(a)*rr,y,z+Math.cos(a)*rr,a,s,col,{tilt:o.tilt??.95,lite:o.lite,calyx:o.calyx,stamens:o.stamens})}}

// ---------------------------------------------------------------- sauge 'Caradonna' (Salvia nemorosa)
// feuilles rugueuses ovales-lancéolées vert foncé ; épis dressés de fleurs bleu-violet intense sur bractées et tiges noir-violet
DETAIL.sauge_caradonna=c=>{const{bag,R,curveOf}=c,p={h:.5,nst:4,L:.06,ratio:.32,wave:.3,wk:22,nz:60,tooth:.2,nt:14,lc:['#1f5a2c','#3f8a40'],vein:'#8cc080',under:'#78b070',stem:['#2c1a40','#3a2a4a'],np:6,leafTo:.55,rosette:{n:7,L:.1,ratio:.3},lean:.1},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems){const n=12;for(let j=0;j<n;j++){const u=j/(n-1),t=1-.14/B.h*(1-u);if(t<.55)continue;const q=cv.getPointAt(t);
      lwhorl(c,q.x,q.y,q.z,j*.9,3,.006,.011*(1-.25*u),['#3626a8','#6a58d8'],{calyx:['#2a1a3c','#4a2a5c'],tilt:.8,stamens:false,lite:u>.6});
      for(const sg of [0,Math.PI])bract(c,q.x,q.y-.002,q.z,j*.9+sg,.013*(1-.3*u),.007,['#2a1a3c','#4a2a5c'],.8)}}};

// ---------------------------------------------------------------- lavande aspic (Lavandula latifolia)
// feuilles plus larges et poilues que la lavande vraie, gris-vert ; longues tiges florales à épis ramifiés (2-3 épis), fleurs bleu-violacé
DETAIL.lavande_aspic=c=>{const{bag,R,PHI,TAU,leafAt,sheet,pLanc,stem,curveOf,axis}=c,h=R(.55,.7);
  for(let i=0;i<16;i++){const a=i*PHI;leafAt(sheet({L:R(.06,.09),W:.011,pf:pLanc,nu:8,nv:2,fold:.4,droop:.35,nl:1,midv:.7,mott:.1,nz:40,c0:'#7a9484',c1:'#b8c8bc',cv:'#d4dccc',cu:'#c8d4c8',under:.4,seed:R(0,9)}),Math.sin(a)*.012,.01,Math.cos(a)*.012,a,R(.5,1.0),0,1)}
  for(let k=0;k<5;k++){const b0=k*1.3+R(0,1),cv=curveOf(axis(h*R(.85,1.05),.16,b0,.4));stem(bag,cv,.0026,.0014,'#8a9a78','#a8b890',{sides:4,nodes:4,swell:.1});
    for(let i=0;i<3;i++){const q=cv.getPointAt(.1+.12*i);for(const sg of [0,Math.PI])leafAt(sheet({L:.05,W:.007,pf:pLanc,nu:6,nv:2,fold:.4,droop:.2,nl:1,c0:'#7a9484',c1:'#b8c8bc',cv:'#d4dccc',cu:'#c8d4c8',seed:R(0,9)}),q.x,q.y,q.z,b0+i*1.57+sg,.5,0,1)}
    const spike=(sx,sy,sz,L0,nw)=>{for(let j=0;j<nw;j++){const u=j/(nw-1);lwhorl(c,sx,sy-L0*(1-u),sz,j*.9,5,.0055,.0082*(1-.25*u),['#5a48a8','#9684d6'],{calyx:['#8a8aa0','#a8a8bc'],lite:true,tilt:.9})}};
    const top=cv.getPointAt(1);spike(top.x,top.y,top.z,.07,8);
    for(let s2=0;s2<2;s2++){const q=cv.getPointAt(.8+.08*s2),a=b0+s2*Math.PI,e=[q.x+Math.sin(a)*.03,q.y+.07,q.z+Math.cos(a)*.03];stem(bag,curveOf([[q.x,q.y,q.z],e]),.0013,.0008,'#8a9a78','#a8b890',{sides:4,n:5});spike(e[0],e[1],e[2],.055,7)}}};

// ---------------------------------------------------------------- hysope officinale (Hyssopus officinalis)
// sous-arbrisseau ; feuilles linéaires persistantes vert sombre, 1-3 cm ; épis unilatéraux de fleurs bleu-violet
DETAIL.hysope_officinale=c=>{const p={h:.5,nst:5,L:.026,ratio:.12,pf:c.pLanc,wave:.05,nz:18,lc:['#1f5a35','#3a8a50'],vein:'#78bc90',under:'#58a070',stem:['#7a6a50','#5a8a48'],np:12,taper:.25,el:.45,nu:6,nv:2,lean:.16},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems){for(let j=0;j<11;j++){const u=j/10,q=cv.getPointAt(1-.11/B.h*(1-u));lwhorl(c,q.x,q.y,q.z,0,3,.004,.0105*(1-.2*u),['#2a38b0','#6676e0'],{side:b0,spread:.55,calyx:['#3a6a48','#5a8a60'],tilt:.85,lite:true})}}};

// ---------------------------------------------------------------- calament nepeta (Clinopodium nepeta)
// touffe de tiges nombreuses ; petites feuilles opposées ovales-crénelées grisâtres-cotonneuses ; verticillastres denses de fleurs lilas à blanches
DETAIL.calament_nepeta=c=>{const p={h:.5,nst:7,L:.02,ratio:.75,wave:.14,tooth:.35,nt:9,nz:24,lc:['#6a8a60','#a4bc98'],vein:'#c4d4b8',under:'#c4d0bc',stem:['#8a8a68','#8aa070'],np:12,taper:.3,el:.4,nu:6,nv:4,r0:.0024,r1:.0012,lean:.18},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems)for(let i=0;i<5;i++){const t=.5+.1*i,q=cv.getPointAt(Math.min(t,1));lwhorl(c,q.x,q.y+.002,q.z,i*.8,5,.005,.0068,['#d6c4e8','#f4eef8'],{lite:true,tilt:.9,calyx:['#7a9a68','#a0b890']})}};

// ---------------------------------------------------------------- épiaire des marais (Stachys palustris)
// feuilles opposées sessiles lancéolées-crénelées, poilues, 5-10 cm ; verticillastres espacés de fleurs bilabiées rose-pourpre en épi
DETAIL.epiaire_des_marais=c=>{const p={h:.8,nst:3,L:.09,ratio:.24,pf:c.pLanc,wave:.1,tooth:.4,nt:16,nz:34,lc:['#2f6a34','#58a048'],vein:'#a8d890',under:'#8cc478',stem:['#7a8a58','#6a9a48'],np:7,leafTo:.7,taper:.3,el:.45,r0:.0038,r1:.002},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems){for(let j=0;j<8;j++){const t=.62+.38*j/7,q=cv.getPointAt(Math.min(t,1));lwhorl(c,q.x,q.y,q.z,j*.9,6,.004,.0135*(1-.2*j/8),['#a8407e','#d680b2'],{calyx:['#5a8a42','#7aa860'],tilt:.85});
      for(const sg of [0,Math.PI])bract(c,q.x,q.y-.003,q.z,j*.9+sg,.012,.005,['#4a7a38','#6a9a50'],.6)}}};

// ---------------------------------------------------------------- agripaume orientale (Leonurus cardiaca subsp. orientalis)
// feuilles basales palmatilobées à 5 lobes, vert foncé dessus, grisâtres dessous ; verticillastres denses de fleurs rose pâle, calices épineux
DETAIL.agripaume_orientale=c=>{const{bag,R,PHI,TAU,leafAt,palmate,petiole,stem,curveOf,axis,sheet,pLanc}=c,h=R(.8,1.05),base=R(0,6);
  const pal=(x,y,z,az,s)=>leafAt(palmate({n:5,sp:1.35,sg:.34,mn:.42,L:.085*s,cup:.5,crin:.5,nr:5,nf:36,c0:'#1f5a2c',c1:'#3e8a40',cv:'#86c078',cu:'#a8b8a0',seed:R(0,9)}),x,y,z,az,.35,0,1);
  for(let i=0;i<4;i++){const a=i*PHI,q=petiole(Math.sin(a)*.02,.02,Math.cos(a)*.02,a,.07,.03,'#7a9a58','#6a8a48');pal(q[0],q[1],q[2],a,1.1)}
  for(let k=0;k<3;k++){const b0=base+k*2.1,cv=curveOf(axis(h*R(.85,1.05),.1,b0,.5));stem(bag,cv,.0042,.0022,'#6a7a48','#5a8a40',{sides:4,nodes:7,swell:.2});
    for(let i=0;i<7;i++){const t=.1+.55*i/6,q=cv.getPointAt(t),s=1-.4*t;for(const sg of [0,Math.PI]){const a=b0+i*Math.PI/2+sg,pt=petiole(q.x,q.y,q.z,a,.03*s,.005,'#7a9a58','#6a8a48');if(i<4)pal(pt[0],pt[1],pt[2],a,.8*s);else leafAt(sheet({L:.06*s,W:.025*s,pf:pLanc,nu:6,nv:3,fold:.3,droop:.2,tooth:.8,nt:3,nl:3,c0:'#2f6a34',c1:'#58a048',cv:'#a8d890',cu:'#9cc490',seed:R(0,9)}),pt[0],pt[1],pt[2],a,.4,0,1)}}
    for(let j=0;j<6;j++){const t=.58+.4*j/5,q=cv.getPointAt(Math.min(t,1));lwhorl(c,q.x,q.y,q.z,j*.9,8,.005,.0115,['#f0c4d2','#f8e8ee'],{calyx:['#6a9a48','#8aba60'],tilt:.8,lite:j>3})}}};

// ---------------------------------------------------------------- origan commun (Origanum vulgare)
// feuilles opposées ovales entières glanduleuses ; corymbe d'épis ovoïdes à bractées rouge-pourpre, petites fleurs rose-violacé
DETAIL.origan_commun=c=>{const{bag,R,TAU,stem,curveOf}=c,p={h:.6,nst:4,L:.032,ratio:.62,wave:.08,nz:20,mott:.3,lc:['#34703a','#64a850'],vein:'#a0d088',under:'#80b870',stem:['#7a3a4a','#6a8a48'],np:8,leafTo:.7,taper:.3,el:.4,r0:.003,r1:.0016},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems){const top=cv.getPointAt(1);for(let s2=0;s2<8;s2++){const a=s2*2.4+b0,rr=.002+.028*Math.sqrt(s2/8),ex=top.x+Math.sin(a)*rr,ez=top.z+Math.cos(a)*rr,ey=top.y+.03-rr*rr*14;
      stem(bag,curveOf([[top.x,top.y-.006,top.z],[top.x+(ex-top.x)*.5,top.y+.015,top.z+(ez-top.z)*.5],[ex,ey,ez]]),.0009,.0006,'#7a3a4a','#8a4a58',{sides:3,n:5});
      for(let j=0;j<9;j++){const u=j/8,aa=j*1.5+s2;bract(c,ex,ey-.004+u*.013,ez,aa,.0075*(1-.3*u),.0042,['#7a2a4a','#b8688a'],.75);if(j%3===1)lip(c,ex+Math.sin(aa)*.0035,ey-.001+u*.012,ez+Math.cos(aa)*.0035,aa,.0075,['#d890b8','#f2c0da'],{lite:true,tilt:.9,calyx:['#7a3a4a','#9a5a6a']})}}}};

// ---------------------------------------------------------------- épiaire laineuse de Byzance (Stachys byzantina)
// rosette de feuilles ovales denses, blanc-argenté laineuses ; épis laineux de petites fleurs rose-pourpre noyées dans la laine blanche des calices
DETAIL.epiaire_laineuse_de=c=>{const{bag,R,PHI,TAU,stem,curveOf,axis,at,dome,tuft}=c,p={h:.45,nst:3,L:.05,ratio:.4,wave:.05,nz:80,mott:.4,lc:['#a4b4a4','#dce4d8'],vein:'#eef2ea',under:'#e8eee4',underAmt:.8,stem:['#c8d0c0','#dce4d4'],np:4,leafTo:.5,taper:.35,el:.5,rosette:{n:9,L:.1,ratio:.4},lean:.08,r0:.0034,r1:.002},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems){for(let j=0;j<9;j++){const t=.55+.45*j/8,q=cv.getPointAt(Math.min(t,1)),a0=j*.9;
      for(let w=0;w<6;w++){const a=a0+w*TAU/6,x=q.x+Math.sin(a)*.0045,z=q.z+Math.cos(a)*.0045;bag.petal.push(at(dome(.0042,.005,'#d8dcd4','#f4f6f2',R(0,9)),x,q.y,z));tuft(x,q.y+.002,z,7,'#e4e8e0','#fafcf8',.006,.9,.0004);
        if(w%2===0)lip(c,x+Math.sin(a)*.002,q.y+.002,z+Math.cos(a)*.002,a,.0085,['#c0587c','#e69ab4'],{lite:true,tilt:.8,calyx:['#d8dcd4','#f4f6f2']})}}}};

// ---------------------------------------------------------------- origan dictame de Crète (Origanum dictamnus)
// tiges arquées, feuilles rondes duveteuses blanc-grisâtre ; épis pendants de fleurs sous de grandes bractées ovales rose-violacé
DETAIL.origan_dictame_de=c=>{const{bag,R,PHI,TAU,stem,curveOf,leafAt,sheet,pOvate}=c;
  for(let k=0;k<6;k++){const b0=k*1.1+R(0,1),H=R(.22,.32),pts=[[0,0,0],[Math.sin(b0)*.03,H*.6,Math.cos(b0)*.03],[Math.sin(b0)*.09,H*.9,Math.cos(b0)*.09],[Math.sin(b0)*.14,H*.78,Math.cos(b0)*.14]],cv=curveOf(pts);
    stem(bag,cv,.0022,.0012,'#c4ccbc','#d8dcd0',{sides:4,nodes:6,swell:.2});
    for(let i=0;i<9;i++){const t=.08+.72*i/8,q=cv.getPointAt(t),s=1-.35*t;for(const sg of [0,Math.PI]){const a=b0+i*Math.PI/2+sg;leafAt(sheet({L:.02*s,W:.019*s,pf:pOvate,nu:7,nv:5,fold:.3,droop:.25,nl:5,latv:.5,mott:.3,nz:70,c0:'#8a9c88',c1:'#d4dccc',cv:'#e8eee4',cu:'#e4ece0',under:.8,seed:R(0,9)}),q.x,q.y,q.z,a,.35,0,1)}}
    const e=cv.getPointAt(1);for(let s2=0;s2<2;s2++){const a=b0+s2*Math.PI;for(let j=0;j<10;j++){const u=j/9,y=e.y-.002-.032*u,aa=j*1.1;bract(c,e.x+Math.sin(a)*.002,y,e.z+Math.cos(a)*.002,aa,.014*(1-.35*u),.011*(1-.3*u),['#a24a86','#dc94c0'],-.7);
        if(j%2===0)lip(c,e.x+Math.sin(aa)*.005,y-.004,e.z+Math.cos(aa)*.005,aa,.0075,['#e8a8c8','#f6d4e4'],{lite:true,tilt:2.3})}}}};

// ---------------------------------------------------------------- verveine citronnée (Aloysia citrodora)
// arbrisseau ; feuilles lancéolées rugueuses verticillées par 3, odeur citronnée ; longues panicules de petites fleurs lilas-blanches
DETAIL.verveine_citronnee=c=>{const{bag,R,PHI,TAU,stem,curveOf,axis,leafAt,sheet,pLanc}=c,h=R(1.0,1.25);
  for(let k=0;k<4;k++){const b0=k*1.6+R(0,1),cv=curveOf(axis(h*R(.8,1),.16,b0,.5));stem(bag,cv,.0055,.0022,'#7a6a52','#6a8a48',{sides:6,nodes:8,swell:.15});
    for(let i=0;i<12;i++){const t=.06+.68*i/11,q=cv.getPointAt(t),s=1-.35*t;for(let m=0;m<3;m++)leafAt(sheet({L:.1*s,W:.017*s,pf:pLanc,nu:11,nv:4,fold:.35,droop:.2,wave:.08,nl:9,latv:.6,midv:.9,mott:.12,nz:50,c0:'#4a8a34',c1:'#82c258',cv:'#b8e49a',cu:'#9cd078',under:.3,seed:R(0,9)}),q.x,q.y,q.z,b0+i*.7+m*TAU/3,.55,0,1)}
    const top=cv.getPointAt(1);for(let b=0;b<6;b++){const a=b*PHI+b0,Lb=.05*(1-b/10),e=[top.x+Math.sin(a)*Lb,top.y-.01+.025*b/6*-1+.02,top.z+Math.cos(a)*Lb];stem(bag,curveOf([[top.x,top.y-.02-b*.004,top.z],e]),.0011,.0007,'#7a9a58','#9ab870',{sides:3,n:4});
      for(let j=0;j<10;j++){const u=j/9,aa=j*PHI;star(c,e[0]+Math.sin(aa)*.004,e[1]-u*.03,e[2]+Math.cos(aa)*.004,aa,1.2,.0026,['#d4c8ea','#f4f0fa'],{n:4,w:.5,nu:2,nv:1,el:.25})}}}};

// ---------------------------------------------------------------- shiso (Perilla frutescens)
// feuilles opposées ovales dentées, 7-13 cm, vert ou pourpre-rouge selon la variété ; épis de petites fleurs bilabiées blanches à rose pâle
DETAIL.shiso=c=>{const{R}=c,red=R(0,1)<.6,p={h:.8,nst:3,L:.1,ratio:.7,pf:c.pCord,wave:.2,wk:20,tooth:.9,nt:13,nz:30,lc:red?['#561638','#8a3658']:['#2f7a34','#62b252'],vein:red?'#b07090':'#b0e098',under:red?'#7a2a48':'#8cc878',stem:red?['#6a1a3a','#8a3858']:['#6a8a48','#5a9a40'],np:7,leafTo:.7,taper:.35,el:.4,petiole:.025,r0:.004,r1:.002},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems){for(let j=0;j<12;j++){const u=j/11,q=cv.getPointAt(1-.13/B.h*(1-u));lwhorl(c,q.x,q.y,q.z,j*.9,4,.004,.0056,red?['#f0d4de','#fae8ee']:['#f6f6f2','#ffffff'],{lite:true,tilt:.9,calyx:red?['#6a2a48','#8a4a68']:['#6a9a48','#8aba60']})}}};

// ---------------------------------------------------------------- lépéchinie à fleurs nombreuses (Lepechinia floribunda)
// arbrisseau ; feuilles opposées ovales, blanc-tomenteuses dessous ; longues grappes de grandes fleurs tubulaires bilabiées blanc-rose
DETAIL.lepechinie_a_fleurs=c=>{const p={h:.8,nst:3,L:.09,ratio:.62,pf:c.pCord,wave:.25,wk:18,nz:50,mott:.25,tooth:.2,nt:9,lc:['#5a7a58','#8aa882'],vein:'#b0c8a8',under:'#e0e8dc',underAmt:.7,stem:['#8a8a68','#7a9a60'],np:6,leafTo:.65,taper:.35,el:.4,petiole:.02,r0:.0042,r1:.002},B=lamiBase(c,p);
  for(const {cv,b0} of B.stems){for(let j=0;j<8;j++){const t=.55+.45*j/7,q=cv.getPointAt(Math.min(t,1));lwhorl(c,q.x,q.y,q.z,j*.9,3,.006,.022*(1-.2*j/8),['#f4e4ea','#e6a4be'],{calyx:['#d8e8d0','#ecc8d4'],tilt:1.15,stamens:true})}}};

// ---------------------------------------------------------------- gattilier (Vitex agnus-castus)
// arbuste ; feuilles palmées à 5-7 folioles lancéolées, aromatiques ; longues panicules de fleurs lilas-violet
DETAIL.gattilier=c=>{const{bag,R,PHI,TAU,stem,curveOf,axis,leafAt,sheet,pLanc,petiole}=c,h=R(1.4,1.7);
  const digit=(x,y,z,az,s)=>{const nl=R(0,1)<.5?5:7;for(let j=0;j<nl;j++){const f=(j-(nl-1)/2),L=.085*s*(1-.18*Math.abs(f)/((nl-1)/2)),a=az+f*.34;leafAt(sheet({L,W:.011*s,pf:pLanc,nu:6,nv:2,fold:.35,droop:.2,nl:5,latv:.6,midv:.9,mott:.1,nz:20,c0:'#3a6a38',c1:'#6aa24e',cv:'#a8d488',cu:'#b4c8a8',under:.55,seed:R(0,9)}),x,y,z,a,.32,0,1)}};
  for(let k=0;k<3;k++){const b0=k*2.1,cv=curveOf(axis(h*R(.85,1),.2,b0,.5));stem(bag,cv,.011,.004,'#6a5a4a','#8a7a64',{sides:6,nodes:3,swell:.08});
    for(let b=0;b<5;b++){const t0=.35+.13*b,q=cv.getPointAt(t0),a=b0+b*2.4,Lb=h*.28*(1.1-.4*t0),e=[q.x+Math.sin(a)*Lb,q.y+Lb*.35,q.z+Math.cos(a)*Lb],g=curveOf([[q.x,q.y,q.z],[(q.x+e[0])/2,q.y+Lb*.25,(q.z+e[2])/2],e]);
      stem(bag,g,.0036,.0014,'#7a6a52','#7a9a5a',{sides:4,n:8});
      for(let i=0;i<6;i++){const u=g.getPointAt(.12+.88*i/5),aa=a+(i%2?1.6:-1.6)+i*.4,pt=petiole(u.x,u.y,u.z,aa,.035,.008,'#7a9a58','#6a8a48');digit(pt[0],pt[1],pt[2],aa,1-.2*i/5)}
      if(b%2===0){const e2=g.getPointAt(1);for(let j=0;j<9;j++){const u=j/8;lwhorl(c,e2.x,e2.y-.01+.14*u,e2.z,j*.9,5,.006,.0115*(1-.3*u),['#7a5ab0','#b0a0e0'],{lite:true,tilt:.9,calyx:['#7a8a68','#a8b090']})}}}}};

// ================================================================ lot 4 : thyms et plantes couvre-sol
// tiges rampantes rayonnant d'un point, sinueuses, avec des feuilles le long ; p.leaf(x,y,z,azimut,échelle) pose une feuille ; renvoie les courbes
function creep(c,p){const{bag,R,PHI,stem,curveOf}=c,out=[];
  for(let k=0;k<p.n;k++){const a=k*PHI+R(-.2,.2),L=R(p.len*.7,p.len*1.15),pts=[];let x=0,z=0,aa=a;
    for(let j=0;j<=6;j++){const t=j/6;pts.push([x,.004+p.rise*(p.arch?Math.sin(t*Math.PI*.95):t),z]);aa+=R(-.35,.35);x+=Math.sin(aa)*L/6;z+=Math.cos(aa)*L/6}
    const cv=curveOf(pts);stem(bag,cv,p.r0,p.r1,p.stem[0],p.stem[1],{sides:4,n:14});out.push(cv);
    const nn=Math.max(2,Math.round(L/p.step));for(let i=1;i<=nn;i++){const t=i/(nn+1),q=cv.getPointAt(t),ab=a+i*(p.opp?Math.PI/2:2.4);
      for(const sg of p.opp?[0,Math.PI]:[0])p.leaf(q.x,q.y,q.z,ab+sg,R(.8,1.2))}}
  return out}

// thym : tapis de tiges ligneuses rampantes (habit 'mat') ou touffe de tiges dressées (habit 'bush') ; petites feuilles opposées ; inflorescences en têtes ou en épis de fleurs bilabiées
function thyme(c,p){const{bag,R,PHI,TAU,stem,curveOf,axis,leafAt,sheet,pOv,tuft}=c,cvs=[];
  const leaf=(x,y,z,a,s)=>leafAt(sheet({L:p.L*s,W:p.L*p.ratio*s,pf:p.pf||pOv,nu:2,nv:1,fold:.55,droop:.1,nl:1,c0:p.lc[0],c1:p.lc[1],cv:p.lc[1],cu:p.under,under:.5,seed:R(0,9)}),x,y,z,a,.55,0,1);
  if(p.habit==='bush'){for(let k=0;k<p.n;k++){const a=k*PHI,H=p.h*R(.6,1),cv=curveOf(axis(H,.4,a,.4));stem(bag,cv,.0019,.0007,'#7a6048','#8a7a58',{sides:5,nodes:3,n:10});cvs.push(cv);
      for(let i=0;i<p.np;i++){const t=.12+.85*i/(p.np-1),q=cv.getPointAt(t);for(const sg of [0,Math.PI])leaf(q.x,q.y,q.z,a+i*Math.PI/2+sg,1-.2*t)}}}
  else{const st=creep(c,{n:p.n,len:p.len,rise:.012,r0:.0016,r1:.0008,stem:['#7a6048','#8a7a58'],step:.0055,opp:true,leaf});
    for(let k=0;k<p.shoots;k++){const base=st[k%st.length].getPointAt(R(.3,.9)),a=k*PHI,H=p.h*R(.7,1.1),cv=curveOf([[base.x,base.y,base.z],[base.x+Math.sin(a)*.008,base.y+H*.5,base.z+Math.cos(a)*.008],[base.x+Math.sin(a)*.014,base.y+H,base.z+Math.cos(a)*.014]]);
      stem(bag,cv,.0012,.0006,'#8a7a5a','#7a8a58',{sides:4,n:8});cvs.push(cv);for(let i=0;i<5;i++){const q=cv.getPointAt(.15+.8*i/4);for(const sg of [0,Math.PI])leaf(q.x,q.y,q.z,a+i*Math.PI/2+sg,.9)}}}
  for(const cv of cvs){const nw=p.spike?5:3;
    for(let j=0;j<nw;j++){const u=j/(nw-1),q=cv.getPointAt(1-(p.spike?.2:.07)*(1-u));
      for(let w=0;w<p.nfw;w++){const aa=j*1.2+w*TAU/p.nfw;lip(c,q.x+Math.sin(aa)*.003,q.y,q.z+Math.cos(aa)*.003,aa,.0045,p.fc,{lite:true,tilt:.9,calyx:p.calyx||['#5a4a6a','#7a6a8a']})}}
    if(p.hair)for(let i=0;i<7;i++){const q=cv.getPointAt(.2+.1*i);tuft(q.x,q.y,q.z,5,'#e4e8e0','#fcfcf8',.005,.9,.0003)}}}

// thym serpolet (Thymus serpyllum) : tapis prostré, très petites feuilles ovales à bords ciliés, têtes arrondies rose-lilas à pourpres
DETAIL.thym_serpolet=c=>thyme(c,{habit:'mat',n:24,len:.17,shoots:20,h:.07,L:.006,ratio:.62,lc:['#2a6a34','#58a04a'],under:'#8ab07c',fc:['#a8387a','#d878b0'],nfw:5,calyx:['#6a3a5a','#8a5a7a']});
// thym chevelu (Thymus polytrichus) : tapis prostré, feuilles et tiges poilues grisâtres, têtes lilas-rose
DETAIL.thym_chevelu=c=>thyme(c,{habit:'mat',n:24,len:.16,shoots:20,h:.06,L:.005,ratio:.6,lc:['#6a8a60','#a4bc98'],under:'#c4d0bc',fc:['#c070a8','#e8a8d0'],nfw:5,hair:true});
// thym hérissé (Thymus hirsutus) : feuilles hispides, touffe dense rose-lilas
DETAIL.thym_herisse=c=>thyme(c,{habit:'mat',n:22,len:.14,shoots:22,h:.08,L:.0065,ratio:.42,lc:['#4a7a48','#82a874'],under:'#b4c8a8',fc:['#c8609a','#eca0cc'],nfw:5,hair:true,spike:true});
// thym à linalol (Thymus vulgaris ct. linalool) : sous-arbrisseau dressé, petites feuilles linéaires grisâtres, fleurs lilas pâle
DETAIL.thym_a_linalol=c=>thyme(c,{habit:'bush',n:16,h:.2,np:10,L:.008,ratio:.22,pf:c.pLanc,lc:['#6a8a68','#a8c0a0'],under:'#c8d4c0',fc:['#b69ad0','#e0d0ee'],nfw:5,spike:true});
// thym à thymol (Thymus vulgaris ct. thymol) : feuilles elliptiques à bords enroulés grisâtres, fleurs rose pâle à lilas
DETAIL.thym_a_thymol=c=>thyme(c,{habit:'bush',n:16,h:.18,np:10,L:.007,ratio:.4,lc:['#5a7a58','#98b090'],under:'#d0dac8',fc:['#d89ab8','#f2d0e0'],nfw:5,spike:true});
// thym luisant (Thymus nitidus) : petit buisson compact, feuilles étroites luisantes, fleurs roses en épis
DETAIL.thym_luisant=c=>thyme(c,{habit:'bush',n:20,h:.12,np:9,L:.0068,ratio:.3,pf:c.pLanc,lc:['#1f6a34','#4aa456'],under:'#7ab07c',fc:['#d0507e','#f090b4'],nfw:5,spike:true});
// thym des Balkans (Thymus tosevii) : tapis ras, feuilles linéaires, épis rose-lilas
DETAIL.thym_des_balkans=c=>thyme(c,{habit:'mat',n:24,len:.15,shoots:20,h:.06,L:.0085,ratio:.18,pf:c.pLanc,lc:['#3a7a40','#6aaa5a'],under:'#98bc88',fc:['#c068a0','#e8a4cc'],nfw:5,spike:true});

// ---------------------------------------------------------------- raisin d'ours (Arctostaphylos uva-ursi)
// sous-arbrisseau rampant à tiges ligneuses rougeâtres ; feuilles coriaces obovales vert brillant dessus, pâles dessous ; grappes terminales de clochettes rose-blanc ; baies globuleuses rouge vif
DETAIL.raisin_d_ours=c=>{const{R,PHI,TAU,leafAt,sheet,pOv,at,berry}=c,leaf=(x,y,z,a,s)=>leafAt(sheet({L:.019*s,W:.0085*s,pf:pOv,nu:5,nv:3,fold:.3,droop:.2,nl:4,latv:.5,midv:.6,c0:'#175a30',c1:'#3a8a40',cv:'#78b878',cu:'#b4d0a8',under:.55,seed:R(0,9)}),x,y,z,a,.4,0,1);
  const st=creep(c,{n:10,len:.22,rise:.02,r0:.0022,r1:.001,stem:['#7a4a38','#9a6a50'],step:.011,opp:false,leaf});
  st.forEach((cv,k)=>{const e=cv.getPointAt(1);if(k%3===0)for(let j=0;j<6;j++){const a=j*PHI;at&&c.bag.petal.push(at(c.lathe([[.0014,0],[.0026,.0022],[.0034,.0052],[.003,.0075],[.0016,.0082]],8,i=>{const t=Math.min(1,i.y/.0082),q=c.mix3(c.rgb('#f6e8ea'),c.rgb('#e88ca4'),t);return[q[0],q[1],q[2]]}),e.x+Math.sin(a)*.005,e.y-.004*j*.3,e.z+Math.cos(a)*.005,a,1,Math.PI*.9))}
    else if(k%3===1)for(let j=0;j<5;j++){const a=j*PHI+k,q=cv.getPointAt(.7+.06*j);c.bag.petal.push(at(berry(.0046,'#a8101a','#e63a2a'),q.x+Math.sin(a)*.005,q.y-.002,q.z+Math.cos(a)*.005))}})};

// ---------------------------------------------------------------- camarine noire (Empetrum nigrum)
// sous-arbrisseau rampant ; très petites feuilles linéaires à bords roulés, persistantes, serrées ; minuscules fleurs pourpres ; baies noires globuleuses
DETAIL.camarine_noire=c=>{const{R,PHI,leafAt,sheet,pLin,at,berry,dome}=c,leaf=(x,y,z,a,s)=>leafAt(sheet({L:.0095*s,W:.0022*s,pf:pLin,nu:2,nv:1,fold:.7,droop:.1,nl:1,c0:'#245a30',c1:'#4a8a46',cv:'#6aa064',cu:'#a8c4a0',under:.3,seed:R(0,9)}),x,y,z,a,.6,0,1);
  const st=creep(c,{n:14,len:.2,rise:.018,r0:.0016,r1:.0008,stem:['#6a3a30','#8a5a48'],step:.0032,opp:false,leaf});
  st.forEach((cv,k)=>{for(let j=0;j<5;j++){const q=cv.getPointAt(.35+.12*j),a=j*PHI+k;if(k%2)c.bag.petal.push(at(berry(.0043,'#08040c','#34243c'),q.x+Math.sin(a)*.003,q.y-.002,q.z+Math.cos(a)*.003));else c.bag.petal.push(at(dome(.0018,.0014,'#7a2a6a','#b060a0',R(0,9)),q.x+Math.sin(a)*.003,q.y+.001,q.z+Math.cos(a)*.003))}})};

// ---------------------------------------------------------------- airelle rouge (Vaccinium vitis-idaea)
// rhizome rampant à tiges dressées de 10-20 cm ; feuilles coriaces obovales persistantes vert brillant ; grappes terminales de clochettes blanc-rose ; baies rouge vif
DETAIL.airelle_rouge=c=>{const{bag,R,PHI,TAU,stem,curveOf,leafAt,sheet,pOv,at,berry,lathe,mix3,rgb}=c,leaf=(x,y,z,a,s)=>leafAt(sheet({L:.017*s,W:.009*s,pf:pOv,nu:5,nv:3,fold:.3,droop:.2,nl:4,latv:.5,midv:.6,c0:'#175a30',c1:'#3a8a40',cv:'#78b878',cu:'#a8c8a0',under:.5,seed:R(0,9)}),x,y,z,a,.45,0,1);
  const rh=creep(c,{n:6,len:.2,rise:.004,r0:.0015,r1:.0008,stem:['#6a4a38','#8a6a50'],step:.02,opp:false,leaf});
  for(let k=0;k<18;k++){const b=rh[k%rh.length].getPointAt(R(.15,.95)),a=k*PHI,H=R(.1,.17),cv=curveOf([[b.x,b.y,b.z],[b.x+Math.sin(a)*.01,b.y+H*.5,b.z+Math.cos(a)*.01],[b.x+Math.sin(a)*.02,b.y+H,b.z+Math.cos(a)*.02]]);
    stem(bag,cv,.0013,.0007,'#7a5a40','#6a8a48',{sides:4,n:8});for(let i=0;i<12;i++){const q=cv.getPointAt(.1+.85*i/11);leaf(q.x,q.y,q.z,a+i*2.4,1-.3*i/12)}
    const e=cv.getPointAt(1);for(let j=0;j<5;j++){const aa=j*PHI,u=j/4;if(k%2===0)bag.petal.push(at(lathe([[.0014,0],[.0026,.0022],[.0036,.0052],[.0032,.0075],[.0017,.0082]],8,i=>{const q=mix3(rgb('#f8eef0'),rgb('#eaa0b4'),Math.min(1,i.y/.0082));return[q[0],q[1],q[2]]}),e.x+Math.sin(aa)*.005,e.y-.012*u,e.z+Math.cos(aa)*.005,aa,1,Math.PI*.88));
      else bag.petal.push(at(berry(.0052,'#a8101a','#e63a2a'),e.x+Math.sin(aa)*.005,e.y-.012*u-.006,e.z+Math.cos(aa)*.005))}}};

// ---------------------------------------------------------------- fuchsia rampant (Fuchsia procumbens)
// tiges rampantes grêles, petites feuilles rondes vert clair ; fleurs dressées sans pétales : tube jaune-vert, sépales orange-jaune étalés, anthères bleues ; grosses baies rose corail
DETAIL.fuchsia_rampant=c=>{const{bag,R,PHI,TAU,leafAt,sheet,pCord,put,pLanc,lathe,at,berry,rgb,mix3}=c,leaf=(x,y,z,a,s)=>leafAt(sheet({L:.012*s,W:.0115*s,pf:pCord,nu:6,nv:4,fold:.2,droop:.2,nl:3,latv:.5,midv:.6,c0:'#4a8a3a',c1:'#7ac058',cv:'#b0e098',cu:'#98d078',under:.3,seed:R(0,9)}),x,y,z,a,.35,0,1);
  const st=creep(c,{n:8,len:.32,rise:.01,r0:.0011,r1:.0006,stem:['#8a6a50','#7a8a50'],step:.02,opp:true,leaf});
  st.forEach((cv,k)=>{for(let j=0;j<3;j++){const t=.3+.22*j,q=cv.getPointAt(t),a=k*2.1+j*1.4;
      if((k+j)%2===0){const x=q.x+Math.sin(a)*.004,z=q.z+Math.cos(a)*.004;bag.petal.push(place(lathe([[.0018,0],[.0022,.004],[.0026,.009]],7,i=>{const m=mix3(rgb('#b8c868'),rgb('#e8c030'),Math.min(1,i.y/.009));return[m[0],m[1],m[2]]}),x,q.y+.002,z,0,0));
        for(let s=0;s<4;s++)bag.petal.push(place(put(c.sheet({L:.0085,W:.0034,pf:pLanc,nu:3,nv:2,fold:.2,droop:.3,c0:'#e0801a',c1:'#f6c038',cv:'#f6d868',nl:1}),0,0,0,s*Math.PI/2,.5,0,1),x,q.y+.011,z,0,0));
        for(let s=0;s<4;s++)bag.petal.push(place(c.lathe([[.0003,0],[.0008,.006]],5,i=>[.2,.3,.85]),x+Math.sin(s*1.57)*.002,q.y+.011,z+Math.cos(s*1.57)*.002,0,.5))}
      else bag.petal.push(at(c.lathe([[.0008,0],[.0058,.007],[.0075,.017],[.0058,.028],[.0008,.034]],10,i=>{const m=mix3(rgb('#e05a6a'),rgb('#f6948a'),Math.min(1,i.y/.034));return[m[0],m[1],m[2]]}),q.x+Math.sin(a)*.006,q.y-.03,q.z+Math.cos(a)*.006))}})};

// ---------------------------------------------------------------- romarin rampant (Salvia rosmarinus 'Prostratus')
// tiges retombantes en cascade ; feuilles linéaires vert foncé dessus, blanches dessous, aromatiques ; fleurs bleu-violacé pâle aux aisselles
DETAIL.romarin_rampant=c=>{const{R,PHI,leafAt,sheet,pLin}=c,leaf=(x,y,z,a,s)=>leafAt(sheet({L:.021*s,W:.0028*s,pf:pLin,nu:4,nv:1,fold:.8,droop:.1,nl:1,c0:'#1f5232',c1:'#3f7a48',cv:'#58906a',cu:'#e8eee2',under:.85,seed:R(0,9)}),x,y,z,a,.55,0,1);
  const st=creep(c,{n:9,len:.3,rise:.06,arch:true,r0:.0022,r1:.0009,stem:['#7a5a42','#8a8a58'],step:.011,opp:true,leaf});
  st.forEach((cv,k)=>{for(let j=0;j<6;j++){const q=cv.getPointAt(.45+.09*j),a=k*2+j*1.57;lip(c,q.x+Math.sin(a)*.004,q.y+.002,q.z+Math.cos(a)*.004,a,.011,['#6a8ad8','#b8cbf0'],{lite:true,tilt:.9,calyx:['#5a7a60','#8aa488']})}})};

// ---------------------------------------------------------------- lysimaque nummulaire (Lysimachia christinae)
// tiges rampantes ; feuilles opposées réniformes ou rondes, 1-3 cm, vert vif, pétiolées ; fleurs jaunes solitaires à 5 pétales aux aisselles
DETAIL.lysimachia_nummulaire=c=>{const{R,leafAt,sheet,pKid,petiole}=c,leaf=(x,y,z,a,s)=>{const q=petiole(x,y,z,a,.006,.002,'#8a9a58','#7a9a50');leafAt(sheet({L:.015*s,W:.019*s,pf:pKid,nu:5,nv:3,fold:.15,droop:.2,nl:5,latv:.5,midv:.5,c0:'#3a9a3a',c1:'#6ad25a',cv:'#b4f09c',cu:'#8ede78',under:.3,seed:R(0,9)}),q[0],q[1],q[2],a,.25,0,1)};
  const st=creep(c,{n:8,len:.34,rise:.006,r0:.0012,r1:.0007,stem:['#7a8a50','#8aa058'],step:.022,opp:true,leaf});
  st.forEach((cv,k)=>{for(let j=0;j<5;j++){const q=cv.getPointAt(.2+.15*j),a=k*2.1+j*1.5;star(c,q.x+Math.sin(a)*.008,q.y+.006,q.z+Math.cos(a)*.008,0,.1,.0085,['#e6b410','#f8dc50'],{n:5,w:.6,el:.15,vein:'#d8a008'})}})};

// ---------------------------------------------------------------- menthe de Corse (Mentha requienii)
// tapis très dense, ras ; très petites feuilles rondes vert vif, intensément parfumées ; minuscules fleurs lilas en verticillastres espacés
DETAIL.menthe_de_corse=c=>{const{R,leafAt,sheet,pOv}=c,leaf=(x,y,z,a,s)=>leafAt(sheet({L:.0046*s,W:.0044*s,pf:pOv,nu:3,nv:2,fold:.25,droop:.15,nl:1,c0:'#2f9a3a',c1:'#66d05e',cv:'#9af088',cu:'#78e070',under:.25,seed:R(0,9)}),x,y,z,a,.4,0,1);
  const st=creep(c,{n:22,len:.09,rise:.004,r0:.0009,r1:.0005,stem:['#8a9a58','#7ab058'],step:.0075,opp:true,leaf});
  st.forEach((cv,k)=>{for(let j=0;j<2;j++){const q=cv.getPointAt(.35+.35*j);for(let w=0;w<4;w++){const a=w*1.57+k;star(c,q.x+Math.sin(a)*.0028,q.y+.003,q.z+Math.cos(a)*.0028,a,1.2,.0017,['#a888d0','#d8c4ee'],{n:4,w:.5,nu:2,nv:1,el:.2})}}})};

// ================================================================ lot 5 : aulx et bulbes
// feuille en lanière à nervures parallèles, pliée en gouttière ; bande centrale claire si o.stripe
function strap(c,x,y,z,az,el,L,W,col,o={}){const{R,leafAt,sheet,pLin}=c;
  leafAt(sheet({L,W,pf:pLin,nu:o.nu||10,nv:o.nv||2,fold:o.fold??.55,droop:o.droop??.5,par:4,nl:1,midv:o.stripe?1.3:.5,c0:col[0],c1:col[1],cv:o.stripe||col[1],cu:o.under||col[1],under:.3,seed:R(0,9)}),x,y,z,az,el,0,1)}

// tube creux renflé (feuille ou hampe de ciboule) : fuseau dressé, incliné de `tilt` vers l'azimut az
function tube(c,x,y,z,az,tilt,L,r,col,bulge=.35){const{bag,lathe,rgb,mix3}=c,A=rgb(col[0]),B=rgb(col[1]);
  bag.stem.push(place(lathe([[r*.8,0],[r*(1+bulge*.6),L*.3],[r*(1+bulge),L*.5],[r*(1+bulge*.4),L*.72],[r*.5,L*.92],[.0004,L]],8,i=>{const q=mix3(A,B,Math.min(1,i.y/L));return[q[0],q[1],q[2]]}),x,y,z,az,tilt))}

// ombelle sphérique : cœur, fleurons en étoile sur pédicelles, bulbilles éventuelles
function umbelBall(c,x,y,z,r,o){const{bag,at,berry,stem,curveOf,R}=c,cy=y+r*.9;
  if(o.core)bag.petal.push(at(berry(r*.9,o.core[0],o.core[1]),x,cy-r*.9,z));
  for(let f=0;f<o.nf;f++){const yy=1-2*(f+.5)/o.nf,rr=Math.sqrt(1-yy*yy),b=f*2.39996,dx=Math.cos(b)*rr,dz=Math.sin(b)*rr,[az,tl]=dirOf(dx,yy,dz),px=x+dx*r,py=cy+yy*r*.95,pz=z+dz*r;
    if(o.pedicel)stem(bag,curveOf([[x,cy,z],[x+dx*r*.5,cy+yy*r*.5,z+dz*r*.5],[px,py,pz]]),.0004,.0003,'#a8b888','#bcc89c',{sides:3,n:2});
    star(c,px,py,pz,az,tl,o.sz,o.fl,{n:6,w:.3,el:.3,vein:o.vein||o.fl[0],nu:2,nv:1})}
  for(let k=0;k<(o.nbul||0);k++){const yy=R(-.2,1),rr=Math.sqrt(Math.max(0,1-yy*yy)),b=k*2.39996,rad=r*R(.55,1),px=x+Math.cos(b)*rr*rad,py=cy+yy*rad*.95,pz=z+Math.sin(b)*rr*rad;
    stem(bag,curveOf([[x,cy,z],[px,py-.003,pz]]),.0004,.0003,'#8a9a68','#9aaa78',{sides:3,n:2});bag.petal.push(at(berry(.0042,o.bul[0],o.bul[1]),px,py-.005,pz))}
  if(o.spathe)for(const sg of [0,Math.PI])bag.petal.push(place(c.put(c.sheet({L:r*1.1,W:r*.45,pf:c.pLanc,nu:3,nv:2,fold:.4,droop:.3,c0:'#d8d4b4',c1:'#c4c09c',cv:'#e4e0c4',nl:1}),0,0,0,sg,-.5,0,1),x,y-.004,z,0,0))}

// ---------------------------------------------------------------- érémure (Eremurus robustus)
// rosette de feuilles linéaires-lancéolées glauques de 30-100 cm ; hampe de 1-2 m portant des centaines de fleurs étoilées rose-blanc de 3 cm, qui s'ouvrent de bas en haut
DETAIL.eremure=c=>{const{bag,R,PHI,TAU,stem,curveOf,at,berry}=c;
  for(let i=0;i<20;i++){const a=i*PHI;strap(c,Math.sin(a)*.012,.01,Math.cos(a)*.012,a,R(.9,1.35),R(.45,.7),.02,['#5a8a78','#8cb8a0'],{stripe:'#a8ccb4',droop:.6,nu:12})}
  const H=R(1.35,1.55),cv=curveOf([[0,0,0],[.006,H*.5,.004],[.012,H,0]]);stem(bag,cv,.0075,.003,'#8aa878','#a8c090',{sides:6,n:20});
  const n=140;for(let j=0;j<n;j++){const u=j/(n-1),t=.62+.38*u,q=cv.getPointAt(t),a=j*2.39996,open=u<.72,ped=.012*(1-.3*u),
      ex=q.x+Math.sin(a)*ped,ez=q.z+Math.cos(a)*ped;stem(bag,curveOf([[q.x,q.y,q.z],[ex,q.y+.004,ez]]),.0006,.0004,'#98b480','#a8c490',{sides:3,n:2});
    if(open){star(c,ex,q.y+.005,ez,a,1.15,.014*(1-.2*u),['#f0b8cc','#fff4f6'],{n:6,w:.32,el:.2,vein:'#d8789c',nu:2,nv:1});for(let s=0;s<3;s++)stem(bag,curveOf([[ex,q.y+.006,ez],[ex+Math.sin(a+s)*.004,q.y+.01,ez+Math.cos(a+s)*.004],[ex+Math.sin(a)*.012+Math.sin(s)*.002,q.y+.016,ez+Math.cos(a)*.012]]),.0004,.0003,'#f0e0e4','#f4d060',{sides:3,n:3})}
    else bag.petal.push(at(berry(.0035*(1-.3*u),'#98b078','#d8a8b0'),ex,q.y+.002,ez))}};

// ---------------------------------------------------------------- poireau des vignes (Allium ampeloprasum)
// feuilles plates larges engainantes de 30-80 cm, glauques ; tige pleine jusqu'à 1,2 m ; grande ombelle globuleuse rose-lilas de 5-8 cm à spathe en bec
DETAIL.poireau_des_vignes=c=>{const{bag,R,PHI,TAU,stem,curveOf}=c,H=R(1.05,1.25);
  for(let i=0;i<5;i++){const a=i*PHI*1.6;strap(c,Math.sin(a)*.008,.01,Math.cos(a)*.008,a,R(.75,1.1),R(.5,.7),.026,['#4a8a6a','#78b090'],{stripe:'#8cc0a0',droop:.55})}
  const cv=curveOf([[0,0,0],[.01,H*.5,.006],[.014,H,0]]);stem(bag,cv,.0072,.0042,'#6a9a78','#8ab498',{sides:7,n:20});
  for(let i=0;i<4;i++){const q=cv.getPointAt(.08+.1*i),a=i*PHI*2;strap(c,q.x,q.y,q.z,a,.5,R(.3,.45)*(1-.2*i),.02,['#4a8a6a','#78b090'],{stripe:'#8cc0a0',droop:.4})}   // gaines foliaires le long de la tige
  const t=cv.getPointAt(1);umbelBall(c,t.x,t.y,t.z,.032,{core:['#8a4a8a','#b878b0'],fl:['#b86ab4','#ecb4e4'],nf:70,sz:.0085,vein:'#8a3a88',pedicel:true,spathe:true})};

// ---------------------------------------------------------------- tubéreuse (Polianthes tuberosa)
// feuilles basales linéaires de 40-60 cm ; hampe d'1 m portant par paires de grandes fleurs tubulaires blanc nacré, très parfumées, de 4-6 cm
DETAIL.tubereuse=c=>{const{bag,R,PHI,TAU,stem,curveOf,lathe,rgb,mix3,put,sheet,pLanc,pPet}=c;
  for(let i=0;i<10;i++){const a=i*PHI;strap(c,Math.sin(a)*.01,.01,Math.cos(a)*.01,a,R(.85,1.25),R(.35,.5),.014,['#2f8a3a','#62bc56'],{droop:.5})}
  const H=R(.85,1),cv=curveOf([[0,0,0],[.004,H*.5,.003],[.008,H,0]]);stem(bag,cv,.0042,.0022,'#6aa058','#8cbc78',{sides:6,n:18});
  for(let i=0;i<5;i++){const q=cv.getPointAt(.12+.1*i);strap(c,q.x,q.y,q.z,i*2.4,.6,.1*(1-.15*i),.007,['#3a8a3a','#62bc56'],{fold:.8,droop:.1})}
  const n=16;for(let j=0;j<n;j++){const u=j/(n-1),t=.52+.46*u,q=cv.getPointAt(t);for(let p=0;p<2;p++){const a=j*1.1+p*Math.PI,x=q.x+Math.sin(a)*.004,z=q.z+Math.cos(a)*.004;
      if(u<.8){bag.petal.push(place(lathe([[.0016,0],[.0026,.012],[.0034,.026],[.0048,.04]],8,i=>{const m=mix3(rgb('#e8f0dc'),rgb('#fdfdf8'),Math.min(1,i.y/.04));return[m[0],m[1],m[2]]}),x,q.y,z,a,1.0,1));
        for(let k=0;k<6;k++)bag.petal.push(place(put(sheet({L:.018,W:.008,pf:pPet,nu:3,nv:2,fold:.2,droop:.3,c0:'#f2f4ea',c1:'#ffffff',cv:'#e6eadb',nl:1,midv:.5,under:.2,cu:'#f8f8f2'}),0,.04,0,k*TAU/6,.5,0,1),x,q.y,z,a,1.0,1))}
      else bag.petal.push(place(lathe([[.0003,0],[.0026,.006],[.0038,.015],[.0016,.024],[.0003,.027]],8,i=>[.84,.9,.7]),x,q.y,z,a,.7,1))}}};

// ---------------------------------------------------------------- ail des vignes (Allium vineale)
// feuilles cylindriques creuses de 30-60 cm, très aromatiques ; ombelle mixte : nombreuses bulbilles vertes à queue et quelques fleurs rose-violacé sous une spathe en bec
DETAIL.ail_des_vignes=c=>{const{bag,R,PHI,stem,curveOf}=c,H=R(.62,.78);
  for(let i=0;i<4;i++){const a=i*PHI*1.7;tube(c,Math.sin(a)*.006,.006,Math.cos(a)*.006,a,R(.2,.6),R(.3,.55),.0026,['#3a8a50','#6cb27a'],.12)}
  const cv=curveOf([[0,0,0],[.006,H*.5,.004],[.01,H,0]]);stem(bag,cv,.0034,.0022,'#5a9a6a','#7ab488',{sides:7,n:16});
  for(let i=0;i<2;i++){const q=cv.getPointAt(.1+.1*i);tube(c,q.x,q.y,q.z,i*3,.45,.3,.0026,['#3a8a50','#6cb27a'],.1)}
  const t=cv.getPointAt(1);umbelBall(c,t.x,t.y,t.z,.026,{nf:9,sz:.0055,fl:['#a85a98','#d8a4cc'],vein:'#7a2a7a',pedicel:true,nbul:42,bul:['#76904a','#7a5a78'],spathe:true})};

// ---------------------------------------------------------------- ail rocambole (Allium scorodoprasum)
// feuilles plates de 20-40 cm ; tige d'environ 70 cm ; ombelle mixte de fleurs rose-violacé et de bulbilles pourpre sombre
DETAIL.ail_rocambole=c=>{const{bag,R,PHI,stem,curveOf}=c,H=R(.62,.78);
  for(let i=0;i<5;i++){const a=i*PHI*1.7;strap(c,Math.sin(a)*.006,.008,Math.cos(a)*.006,a,R(.8,1.2),R(.22,.38),.012,['#2f7a4a','#5eac72'],{droop:.5})}
  const cv=curveOf([[0,0,0],[.012,H*.4,.01],[-.006,H*.8,.012],[.004,H,0]]);stem(bag,cv,.0034,.0022,'#4a8a5a','#6aa478',{sides:7,n:20});
  for(let i=0;i<2;i++){const q=cv.getPointAt(.1+.1*i);strap(c,q.x,q.y,q.z,i*2.6,.5,.2,.01,['#2f7a4a','#5eac72'],{fold:.8,droop:.2})}
  const t=cv.getPointAt(1);umbelBall(c,t.x,t.y,t.z,.026,{nf:14,sz:.0065,fl:['#8a3a8a','#d098cc'],vein:'#5a1a6a',pedicel:true,nbul:26,bul:['#4a2a4e','#7a4a78'],spathe:true})};

// ---------------------------------------------------------------- ciboule de Chine (Allium fistulosum)
// tiges et feuilles fistuleuses cylindriques, renflées au milieu, vert brillant, sans vrai bulbe ; hampes creuses de 50-80 cm portant des ombelles sphériques blanc-verdâtre
DETAIL.ciboule_de_chine=c=>{const{R,PHI}=c;
  for(let i=0;i<9;i++){const a=i*PHI;tube(c,Math.sin(a)*.008,.004,Math.cos(a)*.008,a,R(.1,.45),R(.32,.5),.0042,['#2f8a48','#6cc074'],.4)}
  for(let k=0;k<3;k++){const a=k*2.1+.4,tl=R(.08,.18);tube(c,Math.sin(a)*.012,.004,Math.cos(a)*.012,a,tl,R(.5,.62),.0042,['#4a9a5a','#78c07e'],.55);
    const L=.56,tx=Math.sin(a)*.012+Math.sin(a)*Math.sin(tl)*L,tz=Math.cos(a)*.012+Math.cos(a)*Math.sin(tl)*L,ty=.004+Math.cos(tl)*L;
    umbelBall(c,tx,ty,tz,.026,{core:['#c8d098','#e0e4b0'],fl:['#dce2a8','#f8f8e0'],nf:60,sz:.0072,vein:'#9aa468',pedicel:true,spathe:true})}};

// ---------------------------------------------------------------- dame-d'onze-heures (Ornithogalum umbellatum)
// feuilles linéaires glauques à bande blanche centrale ; ombelle lâche de 6-20 étoiles blanches de 2-3 cm à bande verte au revers des tépales
DETAIL.dame_d_onze=c=>{const{bag,R,PHI,TAU,stem,curveOf,at,berry}=c;
  for(let i=0;i<7;i++){const a=i*PHI;strap(c,Math.sin(a)*.006,.006,Math.cos(a)*.006,a,R(.9,1.3),R(.2,.3),.0046,['#5a9a68','#8cc498'],{stripe:'#f2f6ec',droop:.6,fold:.3})}
  const H=.2,cv=curveOf([[0,0,0],[.004,H*.5,.002],[.006,H,0]]);stem(bag,cv,.0017,.0011,'#7ab078','#96c490',{sides:5,n:10});const top=cv.getPointAt(1);
  for(let f=0;f<12;f++){const a=f*PHI,rr=.022*Math.sqrt((f+.5)/12),ex=top.x+Math.sin(a)*rr,ez=top.z+Math.cos(a)*rr,ey=top.y+.02+.014*(1-(rr/.022)*(rr/.022))*(f<9?1:.6);
    stem(bag,curveOf([[top.x,top.y,top.z],[top.x+(ex-top.x)*.5,top.y+.014,top.z+(ez-top.z)*.5],[ex,ey,ez]]),.0006,.0004,'#8ab880','#9ac890',{sides:3,n:5});
    if(f<10)star(c,ex,ey+.002,ez,a,.25*(1+rr*20),.014,['#f2f6ee','#ffffff'],{n:6,w:.34,el:.2,vein:'#78a860',nu:3,nv:2});else bag.petal.push(at(berry(.0032,'#a8c488','#d8e4c0'),ex,ey,ez))}};

// ---------------------------------------------------------------- safran cultivé (Crocus sativus)
// feuilles linéaires étroites à bande blanche centrale, apparaissant avec les fleurs ; fleurs lilas-violet à nervures sombres, 3 stigmates rouge-orangé vif, longs et retombants
DETAIL.safran_cultive=c=>{const{bag,R,PHI,TAU,stem,curveOf,lathe,rgb,mix3,put,sheet,pPet}=c;
  for(let i=0;i<7;i++){const a=i*PHI;strap(c,Math.sin(a)*.006,.004,Math.cos(a)*.006,a,R(.95,1.35),R(.18,.28),.0034,['#3a8a4a','#68b874'],{stripe:'#eef4e8',droop:.7,fold:.3})}
  for(let f=0;f<3;f++){const a=f*2.1,x=Math.sin(a)*.016,z=Math.cos(a)*.016,tb=R(.05,.07),tl=R(.05,.25);
    stem(bag,curveOf([[x,.002,z],[x,tb*.6,z],[x+Math.sin(a)*Math.sin(tl)*.01,tb,z+Math.cos(a)*Math.sin(tl)*.01]]),.0012,.0016,'#f4f6ec','#e4e0f4',{sides:5,n:6});
    const fx=x+Math.sin(a)*Math.sin(tl)*.01,fz=z+Math.cos(a)*Math.sin(tl)*.01;
    for(let k=0;k<6;k++)bag.petal.push(place(put(sheet({L:.038,W:.0135,pf:pPet,nu:5,nv:3,fold:.35,droop:.25,c0:k<3?'#7a50b8':'#8a62c4',c1:'#b496e0',cv:'#4a2a88',nl:5,latv:.3,midv:.8,under:.3,cu:'#c8b4ea',seed:k}),0,0,0,k*TAU/6,.55,0,1),fx,tb,fz,0,0));
    for(let s=0;s<3;s++)stem(bag,curveOf([[fx,tb+.003,fz],[fx+Math.sin(s*2.1+a)*.004,tb+.018,fz+Math.cos(s*2.1+a)*.004],[fx+Math.sin(s*2.1+a)*.016,tb+.03,fz+Math.cos(s*2.1+a)*.016]]),.0004,.0012,'#d42a10','#e8501a',{sides:4,n:10});
    for(let s=0;s<3;s++)bag.petal.push(place(lathe([[.0005,0],[.0014,.009],[.0012,.012]],5,i=>[.95,.78,.1]),fx+Math.sin(s*2.1+a+1)*.003,tb,fz+Math.cos(s*2.1+a+1)*.003,0,0))}};

// ================================================================ lot 6 : astéracées et armoises
// disque de fleurons tubulés, bosselé (repère local, axe +y)
function discGeo(c,r,col,h=.5){const{lathe,rgb,mix3,noise3,clamp}=c,A=rgb(col[0]),B=rgb(col[1]);
  return lathe([[.0002,r*h],[r*.5,r*h*.93],[r*.9,r*h*.55],[r,r*h*.1],[r*.97,0]],10,i=>{const n=noise3(i.x/r*9,i.y/r*9,i.z/r*9),q=mix3(A,B,clamp(.5+n,0,1)),m=.82+.36*noise3(i.x/r*17+3,i.y/r*17,i.z/r*17);return[q[0]*m,q[1]*m,q[2]*m]},i=>r*.08*(noise3(i.x/r*11,i.y/r*11,i.z/r*11)-.3))}

// capitule à ligules (marguerite, chrysanthème, pyrèthre) : disque, anneaux de ligules, involucre de bractées vertes
function daisyHead(c,x,y,z,az,tilt,o){const{bag,sheet,put,pLanc,pPet,TAU,R}=c,r=o.r,parts=[discGeo(c,r,o.disc,o.h||.6)];
  o.rings.forEach(([n,L,W,el,off],ri)=>{for(let k=0;k<n;k++){const a=k*TAU/n+off;parts.push(put(sheet({L,W,pf:o.pf||pLanc,nu:o.nu||4,nv:2,fold:o.fold??.25,droop:o.droop??.3,c0:o.ray[0],c1:o.ray[1],cv:o.ray[0],nl:o.nl||3,latv:.2,midv:.3,under:.2,cu:o.ray[1],seed:R(0,9)}),Math.sin(a)*r*.85,-.0004*ri,Math.cos(a)*r*.85,a,el,0,1))}});
  for(let k=0;k<14;k++){const a=k*TAU/14;parts.push(put(sheet({L:r*.9,W:r*.35,pf:pLanc,nu:3,nv:2,fold:.4,droop:.2,c0:'#5a8a44',c1:'#8aaa66',cv:'#a8c488',nl:1}),Math.sin(a)*r*.7,-.0015,Math.cos(a)*r*.7,a,-.8,0,1))}
  for(const g of parts)bag.petal.push(place(g,x,y,z,az,tilt))}

// capitule de centaurée : involucre ovoïde à marge de bractées sombre, grandes fleurs périphériques stériles frangées, cœur de fleurons tubuleux
function thistleHead(c,x,y,z,o){const{bag,lathe,sheet,put,pLanc,rgb,mix3,noise3,clamp,tuft,TAU,R}=c,r=o.r,A=rgb(o.green||'#5a8a46'),B=rgb(o.margin),parts=[];
  parts.push(lathe([[.0003,0],[r*.75,r*.3],[r,r*.85],[r*.88,r*1.5],[r*.5,r*1.85]],10,i=>{const t=clamp(i.y/(r*1.85),0,1),m=.85+.3*noise3(i.x/r*12,i.y/r*12,i.z/r*12),band=clamp((t-.5)*3.2,0,1)*(.6+.4*noise3(i.x/r*20,i.y/r*20,i.z/r*20)>.55?1:.7),q=mix3(A,B,band);return[q[0]*m,q[1]*m,q[2]*m]}));
  for(let k=0;k<o.nrad;k++){const a=k*TAU/o.nrad;parts.push(put(sheet({L:o.rl,W:o.rl*.16,pf:pLanc,nu:4,nv:2,fold:.4,droop:.3,tooth:.9,nt:4,c0:o.ray[0],c1:o.ray[1],cv:o.ray[0],nl:1,seed:k}),Math.sin(a)*r*.9,r*1.7,Math.cos(a)*r*.9,a,.45+R(-.1,.1),0,1))}
  for(const g of parts)bag.petal.push(c.at(g,x,y,z));tuft(x,y+r*1.75,z,o.nt,o.core[0],o.core[1],o.rl*.7,1.1,.0006)}

// tige à feuilles alternes ; renvoie la courbe
function altStem(c,p){const{bag,R,PHI,stem,curveOf,axis,leafAt,sheet,pLanc}=c,cv=curveOf(axis(p.h*R(.9,1.05),p.lean??.12,p.az??R(0,6),.5));stem(bag,cv,p.r0,p.r1,p.stem[0],p.stem[1],{sides:p.sides||6,nodes:p.nodes||5,swell:.12});
  for(let i=0;i<p.nl;i++){const t=(p.from??.08)+((p.to??.8)-(p.from??.08))*i/Math.max(1,p.nl-1),q=cv.getPointAt(t);p.leaf(q.x,q.y,q.z,i*2.4+(p.az||0),.5,1-(p.taper??.4)*t)}
  return cv}

// ---------------------------------------------------------------- menthe coq / balsamite (Tanacetum balsamita)
// grandes feuilles basales ovales dentées, argentées-cotonneuses, à long pétiole ; petits capitules jaunes tubulés (sans ligules) en corymbes
DETAIL.menthe_coq=c=>{const{bag,R,PHI,leafAt,sheet,pOvate,petiole,stem,curveOf}=c,silver=['#7a9a80','#b4ccb4'];
  const lf=(x,y,z,a,e,s,L)=>leafAt(sheet({L:L*s,W:L*.4*s,pf:pOvate,nu:12,nv:6,fold:.2,droop:.3,tooth:.5,nt:16,nl:8,latv:.6,midv:.6,mott:.25,nz:60,c0:silver[0],c1:silver[1],cv:'#d8e4d4',cu:'#d8e4d4',under:.6,seed:R(0,9)}),x,y,z,a,e,0,1);
  for(let i=0;i<7;i++){const a=i*PHI,q=petiole(Math.sin(a)*.02,.02,Math.cos(a)*.02,a,.12,.06,'#9ab088','#8aa078');lf(q[0],q[1],q[2],a,.35,1,.2)}
  for(let k=0;k<3;k++){const cv=altStem(c,{h:.85,nl:7,r0:.0042,r1:.0024,stem:['#8aa478','#a4bc90'],az:k*2.1,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,e,s*.7,.12),taper:.5});
    const top=cv.getPointAt(1),n=38;for(let b=0;b<n;b++){const a=b*PHI,rr=.04*Math.sqrt((b+.5)/n),ex=top.x+Math.sin(a)*rr,ez=top.z+Math.cos(a)*rr,ey=top.y+.022-(rr/.04)*(rr/.04)*.008;
      stem(bag,curveOf([[top.x,top.y-.012,top.z],[top.x+(ex-top.x)*.5,top.y+.01,top.z+(ez-top.z)*.5],[ex,ey,ez]]),.0009,.0006,'#9ab088','#aec498',{sides:3,n:5});knob(c,ex,ey,ez,.0058,['#d4b020','#f2d84c'],{h:.7})}}};

// ---------------------------------------------------------------- estragon français (Artemisia dracunculus var. sativa)
// tiges dressées grêles et ramifiées ; feuilles linéaires-lancéolées entières, vert brillant, anisées ; capitules globuleux jaunâtres rarement formés
DETAIL.estragon_francais=c=>{const{bag,R,PHI,leafAt,sheet,pLanc,stem,curveOf,dome,at}=c,lf=(x,y,z,a,e,s)=>leafAt(sheet({L:.045*s,W:.0062*s,pf:pLanc,nu:8,nv:2,fold:.4,droop:.2,nl:1,midv:.8,c0:'#1f7a38',c1:'#58b852',cv:'#90d48c',cu:'#78c474',under:.3,seed:R(0,9)}),x,y,z,a,e,0,1);
  for(let k=0;k<5;k++){const cv=altStem(c,{h:.85,nl:16,r0:.0032,r1:.0016,stem:['#7a8a58','#5a9a46'],az:k*1.3,lean:.1,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.55,s),taper:.3,sides:5});
    for(let b=0;b<5;b++){const t=.35+.12*b,q=cv.getPointAt(t),a=b*2.4+k,Lb=.14*(1-.4*t),e2=[q.x+Math.sin(a)*Lb*.8,q.y+Lb,q.z+Math.cos(a)*Lb*.8],g=curveOf([[q.x,q.y,q.z],[(q.x+e2[0])/2,q.y+Lb*.5,(q.z+e2[2])/2],e2]);
      stem(bag,g,.0014,.0007,'#7a9a58','#68aa50',{sides:4,n:6});for(let i=0;i<7;i++){const u=g.getPointAt(.15+.85*i/6);lf(u.x,u.y,u.z,i*2.4+a,.5,.7*(1-.2*i/7))}
      if(b>2&&k%2===0){const u=g.getPointAt(1);for(let j=0;j<3;j++)bag.petal.push(at(dome(.003,.0032,'#c8c870','#e4e49c',R(0,9)),u.x+Math.sin(j*2.1)*.004,u.y-.004*j,u.z+Math.cos(j*2.1)*.004))}}}};

// ---------------------------------------------------------------- centaurée scabieuse (Centaurea scabiosa)
// rosette de feuilles pinnatiséquées vert foncé, rudes ; grands capitules à involucre globuleux à bractées bordées de noir, fleurs rose-lilas frangées
DETAIL.centauree_scabieuse=c=>{const{bag,R,PHI,leafAt,sheet,pLanc,pinnate,stem,curveOf}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.075*s,W:.022*s,pf:pLanc,nu:8,nv:3,fold:.3,droop:.2,tooth:.9,nt:3,nl:4,latv:.5,mott:.2,nz:40,c0:'#1f5a30',c1:'#3f8a42',cv:'#86bc7c',cu:'#9cc490',seed:R(0,9)}),x,y,z,az,el,0,1);
  const lf=(x,y,z,a,e,L)=>pinnate(bag,x,y,z,a,e,L,4,.25,seg,'#4a7a3a','#3a6a30');
  for(let i=0;i<6;i++){const a=i*PHI;lf(Math.sin(a)*.015,.02,Math.cos(a)*.015,a,R(.4,.8),R(.25,.34))}
  for(let k=0;k<3;k++){const cv=altStem(c,{h:.9,nl:5,r0:.0036,r1:.0018,stem:['#6a8a50','#8aa468'],az:k*2.1,lean:.14,sides:6,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.6,.2*s),taper:.5});
    for(let b=0;b<2;b++){const t=1-.14*b,q=cv.getPointAt(t),a=b*Math.PI+k,e2=[q.x+Math.sin(a)*.05*b,q.y+.04+.02*b,q.z+Math.cos(a)*.05*b];if(b)stem(bag,curveOf([[q.x,q.y,q.z],e2]),.0016,.001,'#6a8a50','#8aa468',{sides:4,n:6});
      thistleHead(c,e2[0],e2[1],e2[2],{r:.013,green:'#6a9a4a',margin:'#2a1a20',nrad:15,rl:.032,ray:['#9a3a94','#cc80c4'],core:['#b858b0','#e8a8e0'],nt:40})}}};

// ---------------------------------------------------------------- armoise du Valais (Artemisia vallesiaca)
// base ligneuse ; feuilles pennatiséquées à segments très fins vert-gris argenté ; panicules grêles de petits capitules ovoïdes blanchâtres
DETAIL.armoise_du_valais=c=>{const{bag,R,PHI,leafAt,sheet,pLin,stem,curveOf,dome,at}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.02*s,W:.0013*s,pf:pLin,nu:3,nv:1,fold:.3,droop:.15,nl:1,c0:'#8a9c88',c1:'#cdd8c8',cv:'#e0e8dc',cu:'#dde6d8',under:.5,seed:R(0,9)}),x,y,z,az,el,0,1);
  const lf=(x,y,z,a,e,L)=>bip(c,x,y,z,a,e,L,{n1:4,n2:3,L2:.3,leaflet:seg,c0:'#9aac98',c1:'#8a9c88'});
  for(let i=0;i<5;i++){const a=i*PHI;lf(Math.sin(a)*.012,.015,Math.cos(a)*.012,a,R(.5,.9),.14)}
  for(let k=0;k<5;k++){const cv=altStem(c,{h:.7,nl:8,r0:.003,r1:.0016,stem:['#8a7a62','#a4a888'],az:k*1.3,lean:.12,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.7,.1*s),taper:.5,sides:5});
    for(let b=0;b<7;b++){const t=.5+.07*b,q=cv.getPointAt(t),a=b*2.4+k,Lb=.1*(1-.5*(t-.5)),e2=[q.x+Math.sin(a)*Lb,q.y+Lb*.55,q.z+Math.cos(a)*Lb],g=curveOf([[q.x,q.y,q.z],[(q.x+e2[0])/2,q.y+Lb*.4,(q.z+e2[2])/2],e2]);
      stem(bag,g,.0009,.0005,'#9aa888','#aab698',{sides:3,n:5});for(let j=0;j<5;j++){const u=g.getPointAt(.3+.17*j);bag.petal.push(at(dome(.0032,.0036,'#d4d4b0','#eeeed0',R(0,9)),u.x+Math.sin(j*2)*.002,u.y-.004,u.z+Math.cos(j*2)*.002))}}}};

// ---------------------------------------------------------------- chrysanthème à grandes fleurs (Chrysanthemum × grandiflorum)
// feuilles alternes lobées-dentées vert foncé, aromatiques ; très grands capitules (5-20 cm) à ligules nombreuses en plusieurs anneaux, coloris variables
DETAIL.chrysantheme_a_grandes=c=>{const{bag,R,PHI,leafAt,sheet,pOvate,stem,curveOf}=c,col=[['#e07a18','#f8c040'],['#d86a9a','#f8c0da'],['#f4f0e0','#ffffff'],['#d8b020','#f8e66a']][Math.floor(R(0,4))%4];
  const lf=(x,y,z,a,e,s)=>leafAt(sheet({L:.085*s,W:.06*s,pf:pOvate,nu:12,nv:6,fold:.25,droop:.25,tooth:.95,nt:5,wave:.1,wk:10,nl:7,latv:.55,midv:.6,mott:.14,nz:26,c0:'#1f5a2e',c1:'#3f8a40',cv:'#86bc7c',cu:'#a4c898',under:.45,seed:R(0,9)}),x,y,z,a,e,0,1);
  for(let k=0;k<3;k++){const cv=altStem(c,{h:.7,nl:10,r0:.0046,r1:.0026,stem:['#6a7a48','#7a9a58'],az:k*2.1,lean:.1,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.45,s),taper:.4,sides:6}),top=cv.getPointAt(1);
    daisyHead(c,top.x,top.y+.005,top.z,0,.15*(k-1),{r:.017,disc:['#c8a800','#e8d040'],h:.9,ray:col,rings:[[26,.05,.0085,.15,0],[24,.044,.0085,.45,.1],[22,.036,.008,.8,.2],[18,.028,.0075,1.1,.3]],nl:3,droop:.4,nu:5})}};

// ---------------------------------------------------------------- davana (Artemisia pallens)
// feuilles finement découpées vert-grisâtre, très aromatiques ; grappes denses de petits capitules globuleux jaune vif
DETAIL.davana=c=>{const{bag,R,PHI,leafAt,sheet,pLin,stem,curveOf,dome,at}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.018*s,W:.0012*s,pf:pLin,nu:3,nv:1,fold:.3,droop:.15,nl:1,c0:'#6a8a68',c1:'#a8c0a4',cv:'#c4d8c0',cu:'#b4ccb0',under:.4,seed:R(0,9)}),x,y,z,az,el,0,1);
  const lf=(x,y,z,a,e,L)=>bip(c,x,y,z,a,e,L,{n1:4,n2:3,L2:.3,leaflet:seg,c0:'#7a9a74',c1:'#6a8a64'});
  for(let i=0;i<4;i++){const a=i*PHI;lf(Math.sin(a)*.012,.015,Math.cos(a)*.012,a,R(.5,.9),.13)}
  for(let k=0;k<4;k++){const cv=altStem(c,{h:.7,nl:8,r0:.0032,r1:.0017,stem:['#7a8a62','#98a878'],az:k*1.6,lean:.12,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.7,.1*s),taper:.5,sides:5});
    for(let b=0;b<8;b++){const t=.45+.065*b,q=cv.getPointAt(t),a=b*2.4+k,Lb=.09*(1.1-.5*(t-.45)),e2=[q.x+Math.sin(a)*Lb,q.y+Lb*.6,q.z+Math.cos(a)*Lb],g=curveOf([[q.x,q.y,q.z],[(q.x+e2[0])/2,q.y+Lb*.4,(q.z+e2[2])/2],e2]);
      stem(bag,g,.0009,.0005,'#8a9a70','#a0b080',{sides:3,n:5});for(let j=0;j<9;j++){const u=g.getPointAt(.22+.09*j);bag.petal.push(at(dome(.0036,.0038,'#e8b800','#ffe040',R(0,9)),u.x+Math.sin(j*2.4)*.003,u.y-.003,u.z+Math.cos(j*2.4)*.003))}}}};

// ---------------------------------------------------------------- centaurée blanchâtre (Centaurea dealbata)
// feuilles pinnatiséquées vert foncé dessus, blanc-farineuses dessous ; capitules à grandes fleurs périphériques rose-lilas frangées autour d'un cœur plus clair
DETAIL.centauree_blanchatre=c=>{const{bag,R,PHI,leafAt,sheet,pLanc,pinnate,curveOf}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.07*s,W:.02*s,pf:pLanc,nu:8,nv:3,fold:.3,droop:.2,tooth:.85,nt:3,nl:4,latv:.5,mott:.15,nz:30,c0:'#2a6a3a',c1:'#4a9a50',cv:'#9ccc90',cu:'#e8eee4',under:.85,seed:R(0,9)}),x,y,z,az,el,0,1);
  const lf=(x,y,z,a,e,L)=>pinnate(bag,x,y,z,a,e,L,4,.25,seg,'#5a8a48','#4a7a3c');
  for(let i=0;i<6;i++){const a=i*PHI;lf(Math.sin(a)*.015,.02,Math.cos(a)*.015,a,R(.4,.8),R(.22,.3))}
  for(let k=0;k<3;k++){const cv=altStem(c,{h:.7,nl:4,r0:.0032,r1:.0017,stem:['#7a8a60','#9aae7c'],az:k*2.1,lean:.14,sides:6,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.6,.16*s),taper:.5});
    for(let b=0;b<2;b++){const t=1-.13*b,q=cv.getPointAt(t),a=b*Math.PI+k,e2=[q.x+Math.sin(a)*.045*b,q.y+.04+.02*b,q.z+Math.cos(a)*.045*b];if(b)c.stem(bag,curveOf([[q.x,q.y,q.z],e2]),.0016,.001,'#7a8a60','#9aae7c',{sides:4,n:6});
      thistleHead(c,e2[0],e2[1],e2[2],{r:.0125,green:'#7a9a60',margin:'#8a6a4a',nrad:13,rl:.034,ray:['#c0488a','#f0a4cc'],core:['#e8c0d8','#fff0f6'],nt:36})}}};

// ---------------------------------------------------------------- pyrèthre de Dalmatie (Tanacetum cinerariifolium)
// feuilles bipennatiséquées gris-vert argenté, proches de la camomille ; capitules à ligules blanches et disque jaune, 3-4 cm, en corymbe lâche
DETAIL.pyrethre_de_dalmatie=c=>{const{bag,R,PHI,leafAt,sheet,pLin,stem,curveOf}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.017*s,W:.0016*s,pf:pLin,nu:3,nv:1,fold:.3,droop:.15,nl:1,c0:'#7a9a82',c1:'#b8ccbc',cv:'#d0dcd0',cu:'#cad8cc',under:.45,seed:R(0,9)}),x,y,z,az,el,0,1);
  const lf=(x,y,z,a,e,L)=>bip(c,x,y,z,a,e,L,{n1:5,n2:3,L2:.3,leaflet:seg,c0:'#8aa48c',c1:'#7a947c'});
  for(let i=0;i<6;i++){const a=i*PHI;lf(Math.sin(a)*.012,.015,Math.cos(a)*.012,a,R(.5,.9),.14)}
  for(let k=0;k<4;k++){const cv=altStem(c,{h:.6,nl:6,r0:.0032,r1:.0018,stem:['#7a9a80','#98b49a'],az:k*1.6,lean:.1,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.7,.1*s),taper:.5,sides:6}),top=cv.getPointAt(1);
    for(let h=0;h<(k<2?2:1);h++){const a=h*Math.PI+k,q=cv.getPointAt(1-.12*h),e2=h?[q.x+Math.sin(a)*.04,q.y+.04,q.z+Math.cos(a)*.04]:[top.x,top.y,top.z];if(h)stem(bag,curveOf([[q.x,q.y,q.z],e2]),.0013,.0008,'#7a9a80','#98b49a',{sides:4,n:6});
      daisyHead(c,e2[0],e2[1]+.004,e2[2],0,.1*(h?1:-1),{r:.0105,disc:['#d8a800','#f8d838'],h:.9,ray:['#f4f2ec','#ffffff'],rings:[[21,.019,.0046,.1,0],[16,.016,.0044,.4,.12]],nl:3})}}};

// ---------------------------------------------------------------- hélichryse italienne (Helichrysum italicum)
// base ligneuse ; feuilles linéaires blanc-argenté laineuses, serrées le long des tiges, odeur de curry ; corymbes denses de petits capitules globuleux jaune vif persistants
DETAIL.helichryse_italienne=c=>{const{bag,R,PHI,leafAt,sheet,pLin,stem,curveOf}=c,lf=(x,y,z,a,e,s)=>leafAt(sheet({L:.032*s,W:.0022*s,pf:pLin,nu:5,nv:1,fold:.5,droop:.2,nl:1,midv:.6,mott:.2,nz:50,c0:'#9aac9c',c1:'#d8e2d6',cv:'#eef2ec',cu:'#eef2ec',under:.6,seed:R(0,9)}),x,y,z,a,e,0,1);
  for(let k=0;k<7;k++){const cv=altStem(c,{h:.5,nl:24,r0:.0026,r1:.0012,stem:['#8a7a62','#b4b8a0'],az:k*.9,lean:.14,leaf:(x,y,z,a,e,s)=>lf(x,y,z,a,.55,s),taper:.25,sides:5,from:.04,to:.9}),top=cv.getPointAt(1),n=40;
    for(let b=0;b<n;b++){const a=b*PHI,rr=.026*Math.sqrt((b+.5)/n),ex=top.x+Math.sin(a)*rr,ez=top.z+Math.cos(a)*rr,ey=top.y+.014-(rr/.026)*(rr/.026)*.004;
      stem(bag,curveOf([[top.x,top.y-.01,top.z],[ex,ey-.004,ez]]),.0007,.0005,'#b4bca4','#c8ccb4',{sides:3,n:3});knob(c,ex,ey-.003,ez,.0038,['#f0b800','#ffe24a'],{h:1})}}};

// ================================================================ lot 7 : arbustes et baies
// fruit ellipsoïde (goji, cynorhodon, drupe allongée) ; base posée en (x,y,z), axe vertical
function ell(c,x,y,z,r,h,col){const{bag,lathe,rgb,mix3,noise3,at}=c,A=rgb(col[0]),B=rgb(col[1]);
  bag.petal.push(at(lathe([[.0003,0],[r*.75,h*.12],[r,h*.45],[r*.85,h*.8],[.0003,h]],8,i=>{const q=mix3(A,B,Math.min(1,i.y/h)),m=.88+.24*noise3(i.x*500,i.y*500,i.z*500);return[q[0]*m,q[1]*m,q[2]*m]}),x,y,z))}

// fleur en coupe à plusieurs anneaux de pétales : rings = [[nombre, longueur relative, élévation], …] ; étamines dorées au centre
function cup(c,x,y,z,az,tilt,s,col,o={}){const{bag,sheet,put,pPet,TAU,R,tuft}=c,rings=o.rings||[[5,1,.55]];
  rings.forEach(([n,lf,el],ri)=>{for(let k=0;k<n;k++){const a=k*TAU/n+ri*.5+R(-.08,.08);bag.petal.push(place(put(sheet({L:s*lf,W:s*lf*(o.w||.62),pf:pPet,nu:o.nu||3,nv:o.nv||2,fold:.35,droop:.3,tooth:o.ruffle?.25:0,nt:7,wave:o.ruffle?.18:0,wk:12,c0:col[0],c1:col[1],cv:o.vein||col[0],nl:3,latv:.2,midv:.3,under:.2,cu:col[1],seed:R(0,9)}),0,.0006*ri,0,a,el,0,1),x,y,z,az,tilt))}});
  if(o.stamens!==false)tuft(x,y+s*.08,z,o.ns||14,o.stc?.[0]||'#e0b010',o.stc?.[1]||'#fce060',s*.3,.8,.0006)}

// fleurette stérile d'hortensia : 4 sépales larges, plate
const hydFloret=(c,x,y,z,az,tilt,s,col)=>star(c,x,y,z,az,tilt,s,col,{n:4,w:.8,el:.12,nu:3,nv:2,vein:col[0]});

// clochette pendante
function bellF(c,x,y,z,az,len,r,col){const{bag,lathe,rgb,mix3}=c,A=rgb(col[0]),B=rgb(col[1]);bag.petal.push(place(lathe([[r*.4,0],[r*.75,len*.3],[r,len*.7],[r*.8,len]],7,i=>{const q=mix3(A,B,Math.min(1,i.y/len));return[q[0],q[1],q[2]]}),x,y,z,az,Math.PI*.85))}

// épine courte
const thorn=(c,x,y,z,az,len=.012)=>c.bag.stem.push(place(c.lathe([[.0013,0],[.0003,len]],4,i=>[.38,.3,.24]),x,y,z,az,1.15));

// arbuste : plusieurs tiges ligneuses, rameaux arqués, feuilles ; callbacks p.leaf, p.node (à chaque nœud), p.tip (au bout du rameau)
function shrub(c,p){const{bag,R,PHI,stem,curveOf,axis}=c,h=R(p.h*.92,p.h*1.05);
  for(let k=0;k<p.ns;k++){const az=k*PHI*1.6,cv=curveOf(axis(h*R(.8,1),p.lean??.25,az,.5));stem(bag,cv,p.rad,p.rad*.3,p.bark[0],p.bark[1],{sides:p.sides||6,nodes:3,swell:.08});
    for(let b=0;b<p.nb;b++){const t0=(p.b0??.3)+(.95-(p.b0??.3))*b/Math.max(1,p.nb-1),q=cv.getPointAt(t0),a=az+b*2.4+k,Lb=h*(p.Lb??.28)*(1.1-.4*t0),rs=p.rise??.35,e=[q.x+Math.sin(a)*Lb,q.y+Lb*rs,q.z+Math.cos(a)*Lb],g=curveOf([[q.x,q.y,q.z],[(q.x+e[0])/2,q.y+Lb*rs*.7,(q.z+e[2])/2],e]);
      stem(bag,g,p.rad*.45,p.rad*.15,p.bark[0],p.bark[1],{sides:4,n:8});
      if(p.thorn)for(let i=0;i<3;i++){const u=g.getPointAt(.25+.25*i);thorn(c,u.x,u.y,u.z,a+i*2,p.thorn)}
      for(let i=0;i<p.nl;i++){const t=.12+.88*i/Math.max(1,p.nl-1),u=g.getPointAt(t),aa=i*PHI+k+b,sc=1.05-.3*t;
        if(!p.bare){if(p.opp){p.leaf(u.x,u.y,u.z,aa,.45,sc);p.leaf(u.x,u.y,u.z,aa+Math.PI,.45,sc)}else p.leaf(u.x,u.y,u.z,i%2?aa+Math.PI:aa,.45,sc)}
        if(p.node)p.node(u,aa,i,t,k,b)}
      if(p.tip)p.tip(g.getPointAt(1),a,b,k,g)}}}

// feuille générique paramétrée
const lfn=(c,o)=>(x,y,z,az,el,s)=>c.leafAt(c.sheet({L:o.L*s,W:o.L*o.r*s,pf:o.pf||c.pOv,nu:o.nu||8,nv:o.nv||4,fold:o.fold??.3,droop:o.droop??.2,wave:o.wave||0,wk:o.wk||12,tooth:o.tooth||0,nt:o.nt||10,nl:o.nl||6,latv:.5,midv:.6,mott:o.mott??.1,nz:o.nz||22,c0:o.c[0],c1:o.c[1],cv:o.vein||o.c[1],cu:o.under||o.c[1],under:o.ua??.4,seed:c.R(0,9)}),x,y,z,az,el,0,1);

// ---------------------------------------------------------------- rouiou (Cassine orientalis)
DETAIL.rouiou=c=>{const{bag,at,berry,R}=c;shrub(c,{h:2.4,ns:3,nb:5,nl:11,rad:.012,bark:['#6a5a48','#8a7a66'],Lb:.3,leaf:lfn(c,{L:.085,r:.45,c:['#164a28','#2c7a38'],vein:'#78b078',under:'#98c890',nu:9,nz:16}),
  node:(u,a,i)=>{if(i%4===1)for(let j=0;j<4;j++)ell(c,u.x+Math.sin(a+j*1.6)*.006,u.y-.012,u.z+Math.cos(a+j*1.6)*.006,.0052,.011,['#d8481a','#f08a30'])}})};
// ---------------------------------------------------------------- baie de saule / viorne lantane (Viburnum lantana)
DETAIL.baie_de_saule=c=>{const{bag,R,PHI,stem,curveOf,at,berry}=c;shrub(c,{h:2.2,ns:3,nb:5,nl:6,rad:.01,bark:['#7a6a58','#9a8a74'],opp:true,Lb:.27,leaf:lfn(c,{L:.09,r:.62,pf:c.pCord,tooth:.4,nt:16,wave:.25,wk:16,nz:44,mott:.25,c:['#3a6a34','#68a050'],vein:'#a8d890',under:'#d4d8c0',ua:.7}),
  tip:(e,a,b,k)=>{const n=22;for(let f=0;f<n;f++){const aa=f*PHI,rr=.036*Math.sqrt((f+.5)/n),ex=e.x+Math.sin(aa)*rr,ez=e.z+Math.cos(aa)*rr,ey=e.y+.014-(rr/.036)*(rr/.036)*.006;stem(bag,curveOf([[e.x,e.y-.004,e.z],[ex,ey-.002,ez]]),.0007,.0005,'#8a9a68','#a0ae80',{sides:3,n:2});
      if((b+k)%2===0)star(c,ex,ey,ez,aa,.3,.0055,['#f2ecd6','#fffdf0'],{n:5,w:.4,nu:2,nv:1});else bag.petal.push(at(berry(.0042,f%3?'#b01818':'#14101a',f%3?'#e03a2a':'#3a2a40'),ex,ey-.004,ez))}}})};
// ---------------------------------------------------------------- figuier commun (Ficus carica)
DETAIL.figuier_commun=c=>{const{bag,R,PHI,leafAt,palmate,at,lathe,rgb,mix3,petiole}=c,pal=(x,y,z,az,el,s)=>{const q=petiole(x,y,z,az,.05*s,.01,'#8a9a5a','#7a8a50');leafAt(palmate({n:5,sp:1.5,sg:.34,mn:.42,L:.15*s,cup:.5,crin:.4,nr:5,nf:30,c0:'#2a5a28',c1:'#5a9640',cv:'#a0cc84',cu:'#8cb470',seed:R(0,9)}),q[0],q[1],q[2],az,el,0,1)};
  shrub(c,{h:2.2,ns:3,nb:5,nl:4,rad:.016,bark:['#8a8478','#a8a294'],Lb:.34,rise:.28,sides:7,leaf:pal,
    node:(u,a,i)=>{if(i%2===1&&i<5){const col=(i+Math.floor(a))%2?['#6a9a3a','#a8c050']:['#3a1a3a','#8a4a6a'];bag.petal.push(at(lathe([[.0008,0],[.008,.004],[.016,.016],[.01,.032],[.004,.04]],9,j=>{const q=mix3(rgb(col[0]),rgb(col[1]),Math.min(1,j.y/.04));return[q[0],q[1],q[2]]}),u.x+Math.sin(a)*.008,u.y-.03,u.z+Math.cos(a)*.008))}}})};
// ---------------------------------------------------------------- lentisque (Pistacia lentiscus)
DETAIL.lentisque=c=>{const{R,leafAt,sheet,pOv,pinnate,bag}=c,fol=(x,y,z,az,el,s)=>leafAt(sheet({L:.032*s,W:.011*s,pf:pOv,nu:5,nv:3,fold:.35,droop:.15,nl:3,midv:.7,c0:'#1f5232',c1:'#3f804c',cv:'#6aaa7a',cu:'#7aaa80',under:.3,seed:R(0,9)}),x,y,z,az,el,0,1);
  shrub(c,{h:1.9,ns:3,nb:5,nl:5,rad:.011,bark:['#7a5a48','#9a7a60'],Lb:.26,leaf:(x,y,z,az,el,s)=>pinnate(bag,x,y,z,az,el,.07*s,4,.2,fol,'#3a5a38','#4a6a42'),
    node:(u,a,i)=>{if(i%3===1)for(let j=0;j<8;j++)c.bag.petal.push(c.at(c.berry(.0032,j%2?'#c02a1a':'#14100c',j%2?'#e8503a':'#3a2a2a'),u.x+Math.sin(a+j*.8)*.008,u.y-.006,u.z+Math.cos(a+j*.8)*.008))}})};
// ---------------------------------------------------------------- lyciet (goji) : Barbarie et Chine
const goji=(c,p)=>shrub(c,{h:1.7,ns:5,nb:5,nl:12,rad:.007,bark:['#9a8a68','#b8aa88'],Lb:.34,rise:.2,thorn:p.thorn,leaf:lfn(c,{L:p.L,r:p.r,pf:c.pLanc,c:p.lc,vein:'#c0d0b0',under:'#b4c4a8'}),
  node:(u,a,i)=>{if(i%3===0)star(c,u.x+Math.sin(a)*.004,u.y,u.z+Math.cos(a)*.004,a,.9,.0075,['#8a58b8','#c8aae6'],{n:5,w:.45,nu:2,nv:1,el:.25});else if(i%3===1)ell(c,u.x+Math.sin(a)*.005,u.y-.016,u.z+Math.cos(a)*.005,p.br,p.bh,['#d8381a','#f07a2a'])}});
DETAIL.lyciet_de_barbarie=c=>goji(c,{L:.055,r:.2,lc:['#6a8a60','#9ab88c'],thorn:.012,br:.0068,bh:.018});
DETAIL.lyciet_de_chine=c=>goji(c,{L:.045,r:.3,lc:['#5a8a58','#8cb482'],thorn:0,br:.0075,bh:.016});
// ---------------------------------------------------------------- edgeworthia (Edgeworthia chrysantha)
DETAIL.edgeworthia_chrysantha=c=>{shrub(c,{h:1.4,ns:4,nb:4,nl:5,rad:.014,bark:['#7a5a40','#9a7a58'],Lb:.3,sides:6,leaf:lfn(c,{L:.12,r:.2,pf:c.pLanc,c:['#2f7a38','#58b050'],vein:'#a0d890',under:'#a8c8a0'}),
  tip:(e,a)=>{umbelBall(c,e.x,e.y+.006,e.z,.019,{core:['#e8e4d2','#f4f0e0'],fl:['#e8c010','#fadc3c'],nf:46,sz:.0072,vein:'#d8a008'})}})};
// ---------------------------------------------------------------- cognassier du Japon (Chaenomeles japonica)
DETAIL.cognassier_du_japon=c=>{const{R,at,berry}=c;shrub(c,{h:1.4,ns:5,nb:5,nl:7,rad:.008,bark:['#6a4a3a','#8a6a54'],Lb:.3,thorn:.016,leaf:lfn(c,{L:.055,r:.55,tooth:.5,nt:14,c:['#2a6a30','#58a048'],vein:'#a8d890'}),
  node:(u,a,i,t,k,b)=>{if(i%3===1)cup(c,u.x+Math.sin(a)*.006,u.y+.004,u.z+Math.cos(a)*.006,a,.9,.017,['#c8280e','#f06a38'],{ns:10});else if(i===6&&(k+b)%3===0)at&&c.bag.petal.push(at(berry(.017,'#8ea43a','#d8cc50'),u.x,u.y-.032,u.z))}})};
// ---------------------------------------------------------------- symphorine à grappes (Symphoricarpos albus)
DETAIL.symphorine_a_grappes=c=>{const{at,berry}=c;shrub(c,{h:1.15,ns:5,nb:4,nl:7,rad:.006,bark:['#8a6a48','#a88a64'],opp:true,Lb:.34,rise:.2,leaf:lfn(c,{L:.04,r:.7,c:['#4a7a58','#82ae8c'],vein:'#b8d4be',under:'#a8c4ae'}),
  node:(u,a,i)=>{if(i>3&&i%2===0)for(let j=0;j<3;j++)at&&c.bag.petal.push(at(berry(.0062,'#e8e8e4','#fcfcf8'),u.x+Math.sin(a+j*1.5)*.006,u.y-.008-.003*j,u.z+Math.cos(a+j*1.5)*.006));else if(i===3)bellF(c,u.x,u.y,u.z,a,.007,.0028,['#f6dce0','#e8a0b4'])}})};
// ---------------------------------------------------------------- hortensia du Japon (Hydrangea macrophylla)
DETAIL.hydrangea_du_japon=c=>{const{R,PHI}=c;shrub(c,{h:1.1,ns:5,nb:3,nl:5,rad:.01,bark:['#7a6a58','#9a8a72'],opp:true,Lb:.24,leaf:lfn(c,{L:.14,r:.62,pf:c.pCord,tooth:.55,nt:14,nl:8,c:['#2f8a3a','#66bc58'],vein:'#b0e49c',under:'#98d088'}),
  tip:(e,a,b)=>{const col=['#6a86e0','#c6d2fa'];for(let f=0;f<52;f++){const y=1-2*(f+.5)/52,rr=Math.sqrt(1-y*y),bb=f*2.39996,dx=Math.cos(bb)*rr,dz=Math.sin(bb)*rr,[az,tl]=dirOf(dx,Math.max(y,-.2),dz),R0=.052;
      if(y>-.3)hydFloret(c,e.x+dx*R0,e.y+.05+Math.max(y,-.3)*R0*.85,e.z+dz*R0,az,tl,.017,col)}}})};
// ---------------------------------------------------------------- amandier nain (Prunus dulcis var. nana)
DETAIL.amandier_nain=c=>{shrub(c,{h:1.0,ns:5,nb:5,nl:6,rad:.006,bark:['#5a4838','#7a6450'],Lb:.3,rise:.45,leaf:lfn(c,{L:.06,r:.22,pf:c.pLanc,tooth:.5,nt:16,c:['#3a7a38','#6aac52'],vein:'#a8d890'}),
  node:(u,a,i)=>{if(i%2===0)cup(c,u.x+Math.sin(a)*.004,u.y+.003,u.z+Math.cos(a)*.004,a,.8,.014,['#e888a8','#fcecf2'],{vein:'#d0507a',ns:12,stc:['#e0b0b8','#fcd8e0']})}})};
// ---------------------------------------------------------------- thé du Labrador (Rhododendron groenlandicum)
DETAIL.the_du_labrador=c=>{shrub(c,{h:.85,ns:7,nb:4,nl:10,rad:.005,bark:['#6a4a38','#8a6a52'],Lb:.28,rise:.5,leaf:lfn(c,{L:.042,r:.22,pf:c.pLanc,fold:.6,c:['#244a2c','#3f6a3a'],vein:'#5a8a58',under:'#b0643a',ua:.7}),
  tip:(e,a)=>{for(let f=0;f<9;f++){const aa=f*2.4,rr=.016*Math.sqrt((f+.5)/9);c.stem(c.bag,c.curveOf([[e.x,e.y,e.z],[e.x+Math.sin(aa)*rr,e.y+.01,e.z+Math.cos(aa)*rr]]),.0006,.0004,'#8a8a60','#a0a078',{sides:3,n:3});star(c,e.x+Math.sin(aa)*rr,e.y+.012,e.z+Math.cos(aa)*rr,aa,.5,.0062,['#f2f0ea','#ffffff'],{n:5,w:.5,nu:2,nv:1,el:.2})}}})};
// ---------------------------------------------------------------- câprier commun (Capparis spinosa)
DETAIL.caprier_commun=c=>{const{bag,R,TAU,put,sheet,pPet,stem,curveOf,at}=c;shrub(c,{h:.55,ns:7,nb:4,nl:8,rad:.004,bark:['#7a8a58','#9aa874'],Lb:.45,rise:.1,lean:.7,leaf:lfn(c,{L:.04,r:.8,c:['#4a8a68','#82b8a0'],vein:'#b8dcc8',under:'#a4c8b4'}),
  node:(u,a,i,t,k,b)=>{thorn(c,u.x,u.y,u.z,a+1.6,.007);if(i===3&&(k+b)%2===0){const x=u.x+Math.sin(a)*.012,z=u.z+Math.cos(a)*.012;for(let q=0;q<4;q++)bag.petal.push(place(put(sheet({L:.026,W:.012,pf:pPet,nu:4,nv:3,fold:.2,droop:.3,c0:'#f2f0ee',c1:'#ffffff',cv:'#e0d8e8',nl:2}),0,0,0,q*TAU/4+.4,.35,0,1),x,u.y+.006,z,0,0));
      for(let s=0;s<22;s++){const aa=s*2.4,rr=R(.006,.02);stem(bag,curveOf([[x,u.y+.006,z],[x+Math.sin(aa)*rr*.7,u.y+.02,z+Math.cos(aa)*rr*.7],[x+Math.sin(aa)*rr,u.y+.03,z+Math.cos(aa)*rr]]),.0002,.0002,'#f4f0f0','#7a3a9a',{sides:3,n:4})}}
    else if(i===5)ell(c,u.x,u.y-.018,u.z,.0035,.012,['#7a9a58','#a4c070'])}})};

// ---------------------------------------------------------------- morelle de Faya (Morella faya)
DETAIL.morelle_de_faya=c=>{shrub(c,{h:2.3,ns:3,nb:5,nl:9,rad:.012,bark:['#5a4838','#7a6450'],Lb:.28,leaf:lfn(c,{L:.07,r:.2,pf:c.pLanc,tooth:.3,nt:14,c:['#1f5a34','#3f8a4a'],vein:'#78b080',under:'#7aaa80'}),
  node:(u,a,i)=>{if(i%3===1)for(let j=0;j<9;j++)c.bag.petal.push(c.at(c.berry(.0034,j%3===0?'#14101a':'#7a1a3a',j%3===0?'#3a2a40':'#c0384a'),u.x+Math.sin(a+j*.7)*.008,u.y-.006-.002*j,u.z+Math.cos(a+j*.7)*.008))}})};
// ---------------------------------------------------------------- plaqueminier kaki (Diospyros kaki)
DETAIL.plaqueminier_kaki=c=>{const{bag,lathe,rgb,mix3,sheet,put,pOvate,TAU}=c;shrub(c,{h:2.2,ns:3,nb:5,nl:5,rad:.015,bark:['#6a5848','#8a7a68'],Lb:.3,sides:7,leaf:lfn(c,{L:.13,r:.55,pf:c.pOvate,c:['#1f5a2a','#448a3a'],vein:'#90c880',under:'#a8c898',nl:8}),
  node:(u,a,i,t,k,b)=>{if(i===2||i===3&&(k+b)%2===0){const x=u.x+Math.sin(a)*.01,z=u.z+Math.cos(a)*.01,y=u.y-.04;bag.petal.push(c.at(lathe([[.001,0],[.02,.004],[.028,.016],[.026,.03],[.012,.04],[.002,.042]],12,j=>{const q=mix3(rgb('#d8480a'),rgb('#f6902a'),Math.min(1,j.y/.04));return[q[0],q[1],q[2]]}),x,y,z));
      for(let q=0;q<4;q++)bag.petal.push(place(put(sheet({L:.016,W:.012,pf:pOvate,nu:3,nv:2,fold:.3,droop:.2,c0:'#5a7a30',c1:'#8aa84a',cv:'#a8c068',nl:1}),0,0,0,q*TAU/4+.4,-.15,0,1),x,y+.042,z,0,0))}}})};
// ---------------------------------------------------------------- tasmannia aromatique (Tasmannia lanceolata)
DETAIL.tasmannia_aromatique=c=>{shrub(c,{h:1.9,ns:4,nb:5,nl:10,rad:.01,bark:['#7a2a2a','#a04a3a'],Lb:.27,leaf:lfn(c,{L:.085,r:.22,pf:c.pLanc,c:['#1a4a2c','#366e3a'],vein:'#9a4a3a',under:'#8ab090'}),
  node:(u,a,i)=>{if(i%4===2)star(c,u.x+Math.sin(a)*.004,u.y,u.z+Math.cos(a)*.004,a,.9,.0065,['#f0e8c0','#fff8dc'],{n:5,w:.5,nu:2,nv:1,el:.25});else if(i%4===0)c.bag.petal.push(c.at(c.berry(.004,'#0c0814','#3a2c48'),u.x+Math.sin(a)*.006,u.y-.006,u.z+Math.cos(a)*.006))}})};
// ---------------------------------------------------------------- jasmin d'hiver (Jasminum nudiflorum)
DETAIL.jasmin_d_hiver=c=>{const{bag,R,PHI,leafAt,sheet,pOv}=c,tri=(x,y,z,az,el,s)=>{for(let j=-1;j<=1;j++)leafAt(sheet({L:(j?.018:.024)*s,W:.009*s,pf:pOv,nu:5,nv:3,fold:.3,droop:.2,nl:3,c0:'#2f7a38',c1:'#58b050',cv:'#a0d890',cu:'#8cc87c',seed:R(0,9)}),x,y,z,az+j*.5,el,0,1)};
  shrub(c,{h:1.4,ns:6,nb:6,nl:9,rad:.0045,bark:['#5a9a48','#7ab25e'],sides:4,Lb:.36,rise:.2,lean:.5,leaf:(x,y,z,az,el,s)=>{if(R(0,1)<.35)tri(x,y,z,az,el,s)},
  node:(u,a,i)=>{if(i%2===0)star(c,u.x+Math.sin(a)*.004,u.y,u.z+Math.cos(a)*.004,a,.9,.013,['#f2c010','#fde24c'],{n:6,w:.42,nu:3,nv:2,el:.2,vein:'#d89800'})}})};
// ---------------------------------------------------------------- pivoine en arbre (Paeonia suffruticosa)
DETAIL.pivoine_en_arbre=c=>{const{bag,R,PHI,leafAt,sheet,pLanc,pinnate,tuft,at,berry}=c,col=R(0,1)<.5?['#e898c0','#fdeef6']:['#f6f0f2','#ffffff'],fol=(x,y,z,az,el,s)=>leafAt(sheet({L:.055*s,W:.027*s,pf:pLanc,nu:4,nv:2,fold:.3,droop:.2,tooth:.4,nt:3,nl:3,c0:'#4a7a50',c1:'#7aa868',cv:'#a8d098',cu:'#98b8a8',under:.5,seed:R(0,9)}),x,y,z,az,el,0,1);
  shrub(c,{h:1.4,ns:4,nb:4,nl:3,rad:.014,bark:['#6a5a48','#8a7a66'],Lb:.28,leaf:(x,y,z,az,el,s)=>bip(c,x,y,z,az,el,.16*s,{n1:2,n2:1,L2:.4,leaflet:fol,c0:'#6a8a58',c1:'#5a7a4c'}),
  tip:(e,a,b)=>{if(b%2===0){cup(c,e.x,e.y+.012,e.z,0,.12,.07,col,{rings:[[8,1,.95],[9,.88,.75],[9,.72,.55],[8,.55,.35]],ruffle:true,w:.8,nu:4,nv:3,vein:'#c0508a',ns:30,stc:['#d8a808','#fadc50']});
    for(let q=0;q<5;q++)at&&bag.petal.push(at(berry(.004,'#2a1a3a','#6a3a6a'),e.x+Math.sin(q*1.26)*.01,e.y+.018,e.z+Math.cos(q*1.26)*.01))}}})};
// ---------------------------------------------------------------- rosier de Damas (Rosa × damascena)
DETAIL.rosier_de_damas=c=>{const{R,PHI,bag,leafAt,sheet,pOv,pinnate,at}=c,fol=(x,y,z,az,el,s)=>leafAt(sheet({L:.04*s,W:.026*s,pf:pOv,nu:6,nv:3,fold:.3,droop:.2,tooth:.6,nt:12,nl:4,latv:.5,c0:'#3a6a40',c1:'#6a9a58',cv:'#a0c890',cu:'#a0c0a0',under:.4,seed:R(0,9)}),x,y,z,az,el,0,1);
  shrub(c,{h:1.4,ns:5,nb:5,nl:4,rad:.007,bark:['#5a7a48','#8a8a58'],Lb:.3,rise:.3,thorn:.012,sides:5,leaf:(x,y,z,az,el,s)=>pinnate(bag,x,y,z,az,el,.1*s,2,.2,fol,'#5a7a48','#4a6a40'),
  tip:(e,a,b)=>{if(b%2===0)cup(c,e.x,e.y+.01,e.z,0,.2,.03,['#d8508a','#f8b8d0'],{rings:[[5,1,.8],[7,.85,.6],[9,.68,.4],[11,.5,.22],[6,.3,.05]],ruffle:true,w:.8,nu:3,nv:2,vein:'#c03a78',ns:8,stc:['#e8c020','#fce060']});else at&&bag.petal.push(at(c.lathe([[.0008,0],[.007,.006],[.008,.016],[.003,.026]],8,i=>[.5,.62,.3]),e.x,e.y,e.z))}})};
// ---------------------------------------------------------------- dichroa fébrifuge (Dichroa febrifuga)
DETAIL.dichroa_febrifuge=c=>{shrub(c,{h:1.15,ns:5,nb:4,nl:5,rad:.008,bark:['#7a5a48','#9a7a64'],opp:true,Lb:.25,leaf:lfn(c,{L:.15,r:.4,pf:c.pLanc,tooth:.35,nt:14,nl:8,c:['#144a2a','#2f7a3c'],vein:'#78b880',under:'#98c8a0'}),
  tip:(e,a,b)=>{const n=24;for(let f=0;f<n;f++){const aa=f*2.39996,rr=.026*Math.sqrt((f+.5)/n),ex=e.x+Math.sin(aa)*rr,ez=e.z+Math.cos(aa)*rr,ey=e.y+.012-(rr/.026)*(rr/.026)*.005;c.stem(c.bag,c.curveOf([[e.x,e.y-.004,e.z],[ex,ey-.002,ez]]),.0006,.0004,'#8a9a78','#a0ae90',{sides:3,n:2});
    if((b)%2===0)star(c,ex,ey,ez,aa,.4,.0058,['#5a74d4','#b8c8f4'],{n:5,w:.45,nu:2,nv:1,el:.25});else c.bag.petal.push(c.at(c.berry(.0046,'#1f3aa8','#6a8ae0'),ex,ey-.004,ez))}}})};
// ---------------------------------------------------------------- éphédra vert (Ephedra viridis)
DETAIL.ephedra_vert=c=>{const{bag,R,PHI,stem,curveOf,axis,sheet,put,pLanc,at,berry,dome}=c,h=R(.9,1.05);
  for(let k=0;k<12;k++){const a=k*PHI,cv=curveOf(axis(h*R(.55,1),.2,a,.4));stem(bag,cv,.0026,.0012,'#6a9a3c','#98c456',{sides:6,nodes:11,swell:.5,n:24});
    for(let i=0;i<9;i++){const q=cv.getPointAt(.12+.86*i/8);for(const sg of [0,Math.PI])bag.petal.push(place(put(sheet({L:.006,W:.0022,pf:pLanc,nu:2,nv:1,fold:.5,c0:'#7a6a48',c1:'#a89868',cv:'#a89868',nl:1}),0,0,0,sg+i*1.2,.9,0,1),q.x,q.y,q.z,0,0));
      if(i>4&&k%3===0)bag.petal.push(at(berry(.0043,'#a81a10','#e84a30'),q.x+Math.sin(i)*.004,q.y-.003,q.z+Math.cos(i)*.004));else if(i>4&&k%3===1)bag.petal.push(at(dome(.0026,.003,'#d8d070','#eee8a0',R(0,9)),q.x,q.y+.002,q.z))}}};
// ---------------------------------------------------------------- danaé à feuilles de laurier (Danae racemosa)
DETAIL.danae_a_feuilles=c=>{const{bag,R,PHI,stem,curveOf,axis,at,berry,leafAt,sheet,pLanc}=c,clad=(x,y,z,az,el,s)=>leafAt(sheet({L:.09*s,W:.021*s,pf:pLanc,nu:9,nv:3,fold:.3,droop:.35,nl:5,latv:.4,midv:.8,c0:'#175c2a',c1:'#3a9a48',cv:'#78c888',cu:'#5aa862',under:.3,seed:R(0,9)}),x,y,z,az,el,0,1);
  for(let k=0;k<9;k++){const a=k*PHI,cv=curveOf(axis(.9*R(.8,1.05),.55,a,.35));stem(bag,cv,.0036,.0018,'#5a9a4a','#7ab464',{sides:5,nodes:7,swell:.2,n:20});
    for(let i=0;i<12;i++){const t=.2+.78*i/11,q=cv.getPointAt(t);clad(q.x,q.y,q.z,a+(i%2?1.2:-1.2)+i*.2,.35,1-.3*t)}
    const e=cv.getPointAt(1);for(let j=0;j<8;j++){const aa=j*PHI;bag.petal.push(at(berry(.0078,'#b8100e','#f03a24'),e.x+Math.sin(aa)*.01,e.y-.004*j+.004,e.z+Math.cos(aa)*.01))}}};
// ---------------------------------------------------------------- sarcococca à feuilles de fragon (Sarcococca ruscifolia)
DETAIL.sarcococca_a_feuilles=c=>{shrub(c,{h:.8,ns:7,nb:4,nl:9,rad:.005,bark:['#5a7a48','#7a9a5c'],Lb:.26,rise:.4,leaf:lfn(c,{L:.06,r:.34,pf:c.pLanc,c:['#144a2a','#2c7a3a'],vein:'#78b880',under:'#6a9a70',nl:5}),
  node:(u,a,i)=>{if(i%3===1)c.tuft(u.x+Math.sin(a)*.004,u.y,u.z+Math.cos(a)*.004,7,'#f0f0e4','#ffffff',.007,.9,.0004);else if(i%3===2)c.bag.petal.push(c.at(c.berry(.0036,i%2?'#b0100e':'#14101a',i%2?'#e83a2a':'#3a2a30'),u.x+Math.sin(a)*.004,u.y-.005,u.z+Math.cos(a)*.004))}})};

// ================================================================ lot 8 : plantes toxiques majeures
// ---------------------------------------------------------------- férule commune (Ferula communis)
// feuilles très grandes (50-100 cm) décomposées en segments filiformes vert vif ; tige pleine de 2-3 m ; grandes ombelles jaune vif
DETAIL.ferule_commune=c=>{const{leafAt,sheet,pLin,R}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.034*s,W:.0013*s,pf:pLin,nu:3,nv:1,fold:.3,droop:.15,nl:1,c0:'#3a8a30',c1:'#7ac84e',cv:'#a0e070',cu:'#8ccc60',seed:R(0,9)}),x,y,z,az,el,0,1);
  apiaceae(c,{h:2.4,nb:4,ns:3,nl:3,r0:.0125,r1:.006,stem:['#7aa050','#a4bc6c'],nodes:4,sheath:2,Lb:.7,
    leaf:(x,y,z,az,el,L)=>bip(c,x,y,z,az,el,L,{n1:3,n2:3,n3:1,L2:.3,L3:.34,leaflet:seg,c0:'#5a9a3a',c1:'#4a8a30'}),
    umb:{Rad:.1,rays:20,nf:9,fr:.0022,col:['#d8c000','#f4e43c'],flat:.25,bracts:0}})};
// ---------------------------------------------------------------- ciguë aquatique (Cicuta virosa)
// tige creuse épaisse striée de pourpre ; feuilles 2-4 fois pennatiséquées, triangulaires, à folioles lancéolées dentées ; ombelles blanches à bractéoles réfléchies
DETAIL.cigue_aquatique=c=>{const{leafAt,sheet,pLanc,R}=c,seg=(x,y,z,az,el,s)=>leafAt(sheet({L:.04*s,W:.009*s,pf:pLanc,nu:6,nv:2,fold:.3,droop:.2,tooth:.8,nt:5,nl:3,latv:.5,c0:'#1f6a30',c1:'#4aa84a',cv:'#8cd488',cu:'#78c078',under:.3,seed:R(0,9)}),x,y,z,az,el,0,1);
  apiaceae(c,{h:1.2,nb:4,ns:3,nl:3,r0:.0085,r1:.0045,stem:['#6a8a48','#8a5a5a'],nodes:4,sheath:1.3,Lb:.4,
    leaf:(x,y,z,az,el,L)=>bip(c,x,y,z,az,el,L,{n1:3,n2:3,L2:.34,leaflet:seg,c0:'#4a7a38',c1:'#3a6a30'}),
    umb:{Rad:.065,rays:16,nf:9,fr:.002,col:['#eceee0','#ffffff'],flat:.2,bracts:6,bractL:.016}})};
// ---------------------------------------------------------------- actée rouge et actée à gros pédicelles (Actaea rubra, A. pachypoda)
// feuilles bi-tripennées à folioles ovales dentées ; grappe terminale de petites fleurs blanches, puis de baies : rouge vif (rubra) ou blanches à point noir sur gros pédicelles rouges (pachypoda)
const actee=(c,p)=>{const{bag,R,PHI,stem,curveOf,leafAt,sheet,pOvate,at,berry,dome,TAU}=c,fol=(x,y,z,az,el,s)=>leafAt(sheet({L:.05*s,W:.03*s,pf:pOvate,nu:6,nv:3,fold:.3,droop:.2,tooth:.9,nt:6,nl:4,latv:.5,c0:'#2f7a34',c1:'#62b052',cv:'#a8dc98',cu:'#90c880',under:.3,seed:R(0,9)}),x,y,z,az,el,0,1);
  const lf=(x,y,z,az,el,L)=>bip(c,x,y,z,az,el,L,{n1:2,n2:2,L2:.4,leaflet:fol,c0:'#6a8a58',c1:'#5a7a4c'});
  for(let i=0;i<3;i++){const a=i*2.1;lf(Math.sin(a)*.02,.02,Math.cos(a)*.02,a,R(.5,.9),.28)}
  const cv=curveOf([[0,0,0],[.01,.3,.006],[.014,.62,0]]);stem(bag,cv,.0042,.0026,'#8a7a58','#8aa468',{sides:5,n:14});
  for(let i=0;i<2;i++){const q=cv.getPointAt(.35+.12*i);lf(q.x,q.y,q.z,i*3,.6,.2)}
  const top=cv.getPointAt(1),n=26;
  for(let j=0;j<n;j++){const u=j/(n-1),y=top.y-.01+.17*u*.0-.012*0+j*.0055,a=j*PHI,rr=.014*(1-.35*u),ex=top.x+Math.sin(a)*rr*1.6,ez=top.z+Math.cos(a)*rr*1.6,ey=top.y+j*.0058;
    stem(bag,curveOf([[top.x,ey-.004,top.z],[ex,ey,ez]]),p.ped,p.ped*.8,p.pedc[0],p.pedc[1],{sides:4,n:3});
    if(u>.78)star(c,ex,ey+.004,ez,a,.5,.006,['#f4f4ec','#ffffff'],{n:5,w:.3,nu:2,nv:1,el:.2});
    else{bag.petal.push(at(berry(p.r,p.bc[0],p.bc[1]),ex,ey+.002,ez));if(p.dot)bag.petal.push(at(dome(.0017,.0012,'#0a0a0a','#2a2a2a',R(0,9)),ex+Math.sin(a)*p.r*.9,ey+p.r*1.05,ez+Math.cos(a)*p.r*.9))}}};
DETAIL.actee_rouge=c=>actee(c,{ped:.0007,pedc:['#c0b890','#d8d0a8'],r:.0036,bc:['#b8101a','#f03a2a'],dot:false});
DETAIL.actee_a_gros=c=>actee(c,{ped:.0016,pedc:['#c02a3a','#e8506a'],r:.0052,bc:['#e8e8e0','#ffffff'],dot:true});
// ---------------------------------------------------------------- aconit de Carmichael (Aconitum carmichaelii)
// feuilles palmatiséquées à 5-7 lobes profonds, vert brillant ; longues grappes dressées de grandes fleurs en casque bleu-violet intense
DETAIL.aconit_de_carmichael=c=>{const{bag,R,PHI,TAU,stem,curveOf,axis,leafAt,palmate,petiole,lathe,rgb,mix3,put,sheet,pOv,pLanc}=c,H=R(1.2,1.4);
  const lf=(x,y,z,az,s,el=.35)=>leafAt(palmate({n:7,sp:1.9,sg:.2,mn:.4,L:.11*s,cup:.5,crin:.4,nr:5,nf:34,c0:'#1a5a2c',c1:'#3f9a48',cv:'#90d090',cu:'#7ac078',seed:R(0,9)}),x,y,z,az,el,0,1);
  for(let i=0;i<5;i++){const a=i*PHI,q=petiole(Math.sin(a)*.02,.02,Math.cos(a)*.02,a,.09,.03,'#6a9a50','#5a8a44');lf(q[0],q[1],q[2],a,1.1)}
  for(let k=0;k<2;k++){const cv=curveOf(axis(H*R(.9,1.05),.06,k*3,.5));stem(bag,cv,.0052,.003,'#5a8a48','#7aa660',{sides:6,nodes:6,swell:.12});
    for(let i=0;i<8;i++){const t=.1+.5*i/7,q=cv.getPointAt(t),a=i*2.4+k,pt=petiole(q.x,q.y,q.z,a,.05*(1-.5*t),.012,'#6a9a50','#5a8a44');lf(pt[0],pt[1],pt[2],a,.95*(1-.4*t),.4)}
    const hood=lathe([[.0003,0],[.0055,.003],[.0105,.012],[.0115,.024],[.008,.033],[.0003,.0365]],9,i=>{const q=mix3(rgb('#2020a0'),rgb('#6a64e0'),Math.min(1,i.y/.0365));return[q[0],q[1],q[2]]});
    for(let j=0;j<22;j++){const u=j/21,t=.58+.42*u,q=cv.getPointAt(Math.min(t,1)),a=j*PHI,s=1-.35*u,x=q.x+Math.sin(a)*.012,z=q.z+Math.cos(a)*.012;
      stem(bag,curveOf([[q.x,q.y,q.z],[x,q.y+.004,z]]),.0008,.0006,'#6a8a58','#8aa070',{sides:3,n:2});
      const fl=[hood.clone()];
      for(const sg of [-1,1])fl.push(put(sheet({L:.018*s,W:.013*s,pf:pOv,nu:4,nv:3,fold:.3,droop:.3,c0:'#2828b0',c1:'#7a76e8',cv:'#2a2a90',nl:2}),.009*sg,.012,0,sg*1.45,-.25,0,1));
      for(const sg of [-1,1])fl.push(put(sheet({L:.012*s,W:.004*s,pf:pLanc,nu:3,nv:2,fold:.3,droop:.2,c0:'#3a3ab8',c1:'#6a68d8',cv:'#3a3ab8',nl:1}),.003*sg,.002,.003,sg*.5,-.7,0,1));
      for(const g of fl)bag.petal.push(place(g,x,q.y+.004,z,a,1.15,s))}}};
// ---------------------------------------------------------------- vératre noir (Veratrum nigrum)
// grandes feuilles ovales-elliptiques plissées, alternes, à nervures parallèles saillantes ; longues panicules de petites fleurs étoilées brun-noir à rouge foncé
DETAIL.veratre_noir=c=>{const{bag,R,PHI,stem,curveOf,axis,leafAt,sheet,pLanc,at,TAU}=c,H=R(1.35,1.6);
  const lf=(x,y,z,az,el,s)=>leafAt(sheet({L:.25*s,W:.11*s,pf:pLanc,nu:14,nv:6,fold:.35,droop:.3,wave:.45,wk:9,par:6,nl:9,latv:.2,midv:.6,mott:.12,nz:14,c0:'#2f7a34',c1:'#62b852',cv:'#a8e098',cu:'#7ac070',under:.4,seed:R(0,9)}),x,y,z,az,el,0,1);
  for(let i=0;i<5;i++){const a=i*PHI;lf(Math.sin(a)*.02,.02,Math.cos(a)*.02,a,R(.45,.8),1.05)}
  const cv=curveOf(axis(H,.04,R(0,6),.4));stem(bag,cv,.0085,.0042,'#6a8a48','#8aa860',{sides:6,nodes:5,swell:.1});
  for(let i=0;i<6;i++){const q=cv.getPointAt(.1+.45*i/5);lf(q.x,q.y,q.z,i*2.4,.55,.85*(1-.55*i/6))}
  const top=cv.getPointAt(1);
  for(let b=0;b<9;b++){const t=.62+.04*b,q=cv.getPointAt(Math.min(1,t)),a=b*2.4,Lb=.2*(1-.5*(t-.62)/.4),e=[q.x+Math.sin(a)*Lb*.55,q.y+Lb*.6,q.z+Math.cos(a)*Lb*.55],g=curveOf([[q.x,q.y,q.z],[(q.x+e[0])/2,q.y+Lb*.25,(q.z+e[2])/2],e]);
    stem(bag,g,.0018,.001,'#7a7a50','#8a7a58',{sides:4,n:6});
    for(let f=0;f<10;f++){const u=g.getPointAt(.12+.88*f/9),aa=f*PHI;star(c,u.x+Math.sin(aa)*.003,u.y,u.z+Math.cos(aa)*.003,aa,1.0,.0058,['#3a1220','#8a3a48'],{n:6,w:.4,nu:2,nv:1,el:.25})}}
  for(let f=0;f<14;f++){const u=f/13,q=cv.getPointAt(1-.1*(1-u));star(c,q.x+Math.sin(f*PHI)*.003,q.y,q.z+Math.cos(f*PHI)*.003,f*PHI,1.0,.0056,['#3a1220','#8a3a48'],{n:6,w:.4,nu:2,nv:1,el:.25})}};
// ---------------------------------------------------------------- lys de Malabar (Gloriosa superba)
// liane grimpante à feuilles lancéolées terminées en vrille ; grandes fleurs à 6 tépales ondulés et réfléchis, jaunes et rouges, 6 étamines étalées
DETAIL.lys_de_malabar=c=>{const{bag,R,PHI,TAU,stem,curveOf,leafAt,sheet,pLanc,pLin,put,lathe}=c,H=R(1.7,2.1),pts=[];
  for(let i=0;i<=40;i++){const t=i/40,a=t*4*TAU;pts.push([.02+Math.cos(a)*.03,H*t,Math.sin(a)*.03])}const cv=curveOf(pts);stem(bag,cv,.0034,.0022,'#5a9a48','#7ab25a',{sides:5,n:80});
  const lf=(x,y,z,az)=>leafAt(sheet({L:.12,W:.026,pf:pLanc,nu:10,nv:3,fold:.35,droop:.25,nl:5,latv:.4,midv:.8,c0:'#1f7a34',c1:'#4ac058',cv:'#a0f0a8',cu:'#78d888',seed:R(0,9)}),x,y,z,az,.4,0,1);
  for(let i=0;i<26;i++){const t=.05+.9*i/25,q=cv.getPointAt(t),a=i*PHI*1.3;lf(q.x,q.y,q.z,a);if(i%2)tendril(c,q.x+Math.sin(a)*.1,q.y+.02,q.z+Math.cos(a)*.1,a+.6,.06)}
  for(let f=0;f<3;f++){const q=cv.getPointAt(.6+.12*f),a=f*2.2,fx=q.x+Math.sin(a)*.05,fz=q.z+Math.cos(a)*.05,fy=q.y-.02;
    stem(bag,curveOf([[q.x,q.y,q.z],[fx*.5+q.x*.5,q.y+.02,fz*.5+q.z*.5],[fx,fy+.01,fz]]),.0011,.0008,'#7aa060','#9ac078',{sides:4,n:6});
    for(let k=0;k<6;k++)bag.petal.push(place(put(sheet({L:.065,W:.0125,pf:pLanc,nu:8,nv:3,fold:.35,droop:-.2,wave:.5,wk:6,c0:'#f4c818',c1:'#d4180e',cv:'#e8480e',nl:3,latv:.3,under:.2,cu:'#f0a010',seed:k}),0,0,0,k*TAU/6,1.35,0,1),fx,fy,fz,a,2.6));
    for(let s=0;s<6;s++){const aa=s*TAU/6+.3;stem(bag,curveOf([[fx,fy,fz],[fx+Math.sin(aa)*.012,fy-.006,fz+Math.cos(aa)*.012],[fx+Math.sin(aa)*.03,fy-.004,fz+Math.cos(aa)*.03]]),.0006,.0004,'#e8d060','#e8d060',{sides:3,n:4});
      bag.petal.push(place(lathe([[.0003,0],[.0016,.007],[.0003,.014]],5,i=>[.95,.5,.1]),fx+Math.sin(aa)*.03,fy-.004,fz+Math.cos(aa)*.03,aa,1.4))}}};
// ---------------------------------------------------------------- anis étoilé de Floride (Illicium floridanum)
// arbuste à feuilles persistantes elliptiques, brillantes, aromatiques ; fleurs rouge foncé à nombreux pétales étroits ; follicules en étoile (toxiques)
DETAIL.anis_etoile_de=c=>{const{bag,put,sheet,pLanc,TAU}=c;shrub(c,{h:1.9,ns:4,nb:5,nl:8,rad:.01,bark:['#6a5848','#8a7868'],Lb:.28,leaf:lfn(c,{L:.11,r:.36,pf:c.pLanc,c:['#144a2a','#2f7a3c'],vein:'#78b880',under:'#8cc090',nl:6}),
  node:(u,a,i,t,k,b)=>{const x=u.x+Math.sin(a)*.008,z=u.z+Math.cos(a)*.008;
    if(i===3||i===6){for(let q=0;q<19;q++){const aa=q*TAU/19,ring=q%2?1:.8;bag.petal.push(place(put(sheet({L:.024*ring,W:.0028,pf:pLanc,nu:4,nv:2,fold:.3,droop:.3,c0:'#7a0a28',c1:'#c8384a',cv:'#5a0a20',nl:1}),0,0,0,aa,.3+.5*(q%2),0,1),x,u.y,z,a,1.2))}}
    else if(i===5&&(k+b)%2===0){for(let q=0;q<8;q++)bag.petal.push(place(put(sheet({L:.016,W:.006,pf:pLanc,nu:4,nv:2,fold:.6,droop:.1,c0:'#6a4a30',c1:'#a08058',cv:'#4a3020',nl:1}),0,0,0,q*TAU/8,.05,0,1),x,u.y-.012,z,0,0))}}})};
// ---------------------------------------------------------------- pommier d'amour (Solanum pseudocapsicum)
// arbrisseau à feuilles lancéolées ondulées vert foncé brillant ; petites fleurs étoilées blanches à cône d'étamines jaunes ; baies globuleuses vertes, jaunes puis rouge-orangé
DETAIL.pommier_d_amour=c=>{const{bag,at,berry,tuft}=c;shrub(c,{h:.9,ns:6,nb:4,nl:8,rad:.0055,bark:['#6a7a48','#88a060'],Lb:.3,rise:.4,leaf:lfn(c,{L:.065,r:.26,pf:c.pLanc,wave:.4,wk:12,c:['#1a5a2a','#3a8a42'],vein:'#7ab87a',under:'#78b078'}),
  node:(u,a,i)=>{const x=u.x+Math.sin(a)*.006,z=u.z+Math.cos(a)*.006;
    if(i%4===1){star(c,x,u.y,z,a,.7,.008,['#f4f4ee','#ffffff'],{n:5,w:.35,nu:2,nv:1,el:-.35});tuft(x,u.y+.003,z,6,'#e8c010','#fce048',.005,.8,.0006)}
    else if(i%4===3)for(let q=0;q<2;q++){const col=[['#5a9a3a','#9ac860'],['#d8b818','#f0dc48'],['#c8280e','#f06a2a']][(i+q)%3];bag.petal.push(at(berry(.0075,col[0],col[1]),x+Math.sin(a+q*2)*.006,u.y-.017,z+Math.cos(a+q*2)*.006))}}})};
// ---------------------------------------------------------------- corroyère du Japon (Coriaria japonica)
// arbrisseau à tiges arquées ; feuilles opposées ovales à 3-5 nervures saillantes (aspect de myrte) ; grappes de faux-fruits noirs brillants ressemblant à des mûres
DETAIL.corroyere_du_japon=c=>{const{bag,at,berry,stem,curveOf}=c;shrub(c,{h:1.5,ns:5,nb:5,nl:7,rad:.0085,bark:['#6a4a38','#8a6a52'],opp:true,Lb:.32,rise:.2,sides:4,leaf:lfn(c,{L:.045,r:.5,pf:c.pOvate,nl:5,latv:.3,c:['#164a2a','#2f7a3c'],vein:'#a8d8a0',under:'#78b078'}),
  tip:(e,a,b)=>{if(b%2)return;for(let j=0;j<8;j++){const u=j/7,aa=j*2.4,y=e.y-.003-.036*u,x=e.x+Math.sin(aa)*.006,z=e.z+Math.cos(aa)*.006;stem(bag,curveOf([[e.x,y+.002,e.z],[x,y,z]]),.0006,.0005,'#5a7a48','#7a9a60',{sides:3,n:2});
    for(let q=0;q<3;q++){const ab=q*2.1;bag.petal.push(at(berry(.0029,'#06040a','#2a2036'),x+Math.sin(ab)*.0035,y-.004+.002*q,z+Math.cos(ab)*.0035))}}}})};
// ---------------------------------------------------------------- podophylle américain (Podophyllum peltatum)
// deux grandes feuilles peltées palmatilobées en parasol (30-40 cm) ; fleur solitaire blanche pendante sous les feuilles
DETAIL.podophylle_americain=c=>{const{bag,R,TAU,stem,curveOf,leafAt,sheet,pLanc,at,lathe,rgb,mix3,put}=c;
  for(let k=0;k<2;k++){const a=k*Math.PI+R(0,.6),H=R(.3,.38),cv=curveOf([[Math.sin(a)*.012,0,Math.cos(a)*.012],[Math.sin(a)*.014,H*.5,Math.cos(a)*.014],[Math.sin(a)*.016,H,Math.cos(a)*.016]]);
    stem(bag,cv,.0042,.0028,'#8aa868','#9ab876',{sides:5,n:12});const t=cv.getPointAt(1);
    for(let l=0;l<7;l++){const aa=l*TAU/7;leafAt(sheet({L:.15,W:.075,pf:pLanc,nu:9,nv:4,fold:.12,droop:.35,tooth:.7,nt:3,nl:6,latv:.4,midv:.7,mott:.1,c0:'#2f7a34',c1:'#62b852',cv:'#a8e098',cu:'#7ac070',under:.35,seed:l+k}),t.x,t.y,t.z,aa,-.12,0,1)}
    if(k===0){const fx=t.x+Math.sin(a)*.02,fz=t.z+Math.cos(a)*.02;stem(bag,curveOf([[t.x,t.y-.01,t.z],[t.x+.002,t.y-.05,t.z],[fx,t.y-.085,fz]]),.001,.0008,'#8aa868','#a8c088',{sides:4,n:8});
      for(let q=0;q<7;q++)bag.petal.push(place(put(sheet({L:.032,W:.014,pf:c.pPet,nu:4,nv:3,fold:.25,droop:.3,c0:'#f4f2ec',c1:'#ffffff',cv:'#e0dcc8',nl:2}),0,0,0,q*TAU/7,.55,0,1),fx,t.y-.085,fz,0,Math.PI))}}};

// ================================================================ lot 9 : vivaces diverses (euphorbes, gingembres, rubiacées, plantes isolées)
// herbe vivace paramétrée : rosette basale, tiges à feuilles le long, inflorescence posée par p.inf(courbe, tige, azimut)
function herb(c,p){const{bag,R,PHI,TAU,leafAt,sheet,pLanc,stem,curveOf,axis,petiole}=c,h=R(p.h*.9,p.h*1.08),stems=[];
  const LF=(L,W,x,y,z,az,el,s,o={})=>leafAt(sheet({L:L*s,W:W*s,pf:o.pf||p.pf||pLanc,nu:p.nu||8,nv:p.nv||3,fold:p.fold??.3,droop:o.droop??p.droop??.25,wave:p.wave||0,wk:p.wk||12,tooth:p.tooth||0,nt:p.nt||8,nl:p.nl||5,latv:.5,midv:.6,mott:p.mott??.1,nz:p.nz||24,par:p.par||0,c0:p.lc[0],c1:p.lc[1],cv:p.vein||p.lc[1],cu:p.under||p.lc[1],under:p.ua??.4,seed:R(0,9)}),x,y,z,az,el,0,1);
  if(p.ros)for(let i=0;i<p.ros.n;i++){const a=i*PHI,s=R(.8,1.1);let q=[Math.sin(a)*.015,.015,Math.cos(a)*.015];if(p.ros.pet)q=petiole(q[0],q[1],q[2],a,p.ros.pet*s,.02,p.stem[1],p.stem[1]);LF(p.ros.L,p.ros.W,q[0],q[1],q[2],a,R(.35,.7),s,p.ros.o)}
  for(let k=0;k<p.nst;k++){const b0=R(0,6)+k*TAU/p.nst,cv=curveOf(axis(h*R(.85,1.05),p.lean??.1,b0,.5));stem(bag,cv,p.r0,p.r1,p.stem[0],p.stem[1],{sides:p.sides||5,nodes:p.nodes||5,swell:.12});stems.push({cv,b0});
    if(p.sl){const{n,L,W,from=.06,to=.8,opp=false,el=.5,taper=.4}=p.sl;for(let i=0;i<n;i++){const t=from+(to-from)*i/Math.max(1,n-1),q=cv.getPointAt(t),s=1-taper*t,a=b0+i*(opp?Math.PI/2:2.4);
      for(const sg of opp?[0,Math.PI]:[0])LF(L,W,q.x,q.y,q.z,a+sg,el,s,p.sl.o)}}
    if(p.inf)p.inf(cv,k,b0)}
  return stems}

// euphorbe : cyathes (coupe verte + glandes) entourés de bractées jaune-vert, en ombelle terminale à p.rays rayons (bifurqués si p.fork)
function euphorbia(c,p){const{bag,R,PHI,TAU,stem,curveOf,leafAt,sheet,pOvate,lathe,rgb,mix3,at,dome}=c;
  const cy=(x,y,z,a)=>{bag.petal.push(at(lathe([[.0008,0],[.0024,.001],[.0034,.0042],[.0036,.0058]],7,i=>{const q=mix3(rgb('#9ab048'),rgb('#c8d468'),Math.min(1,i.y/.0058));return[q[0],q[1],q[2]]}),x,y,z));
    for(let g=0;g<3;g++){const ga=g*2.1+a;bag.petal.push(at(dome(.0017,.0011,p.gl[0],p.gl[1],R(0,9)),x+Math.sin(ga)*.0033,y+.0058,z+Math.cos(ga)*.0033))}};
  const bracts=(x,y,z,a,s)=>{for(const sg of [0,Math.PI])leafAt(sheet({L:p.bl*s,W:p.bl*.8*s,pf:pOvate,nu:5,nv:4,fold:.25,droop:.2,c0:p.bc[0],c1:p.bc[1],cv:p.bc[1],nl:3,latv:.3,under:.2,cu:p.bc[1],seed:R(0,9)}),x,y,z,a+sg,.8,0,1)};
  herb(c,{...p,inf:(cv,k,b0)=>{const top=cv.getPointAt(1);
    for(let r=0;r<p.rays;r++){const a=r*TAU/p.rays+b0,Lr=p.Lr*R(.85,1.1),e=[top.x+Math.sin(a)*Lr,top.y+Lr*.55,top.z+Math.cos(a)*Lr];
      stem(bag,curveOf([[top.x,top.y-.004,top.z],[(top.x+e[0])/2,top.y+Lr*.3,(top.z+e[2])/2],e]),.0016,.0011,p.stem[1],p.stem[1],{sides:4,n:6});
      bracts(e[0],e[1],e[2],a,1);cy(e[0],e[1]+.004,e[2],a);
      if(p.fork)for(let f=0;f<2;f++){const af=a+(f?.9:-.9),L2=Lr*.45,e2=[e[0]+Math.sin(af)*L2,e[1]+L2*.5,e[2]+Math.cos(af)*L2];stem(bag,curveOf([[e[0],e[1],e[2]],e2]),.001,.0007,p.stem[1],p.stem[1],{sides:3,n:3});bracts(e2[0],e2[1],e2[2],af,.7);cy(e2[0],e2[1]+.003,e2[2],af)}}
    bracts(top.x,top.y,top.z,b0,1.3)}})}
const EUPH_GL=['#a8601a','#6a3a10'];
DETAIL.euphorbe_des_garrigues=c=>euphorbia(c,{h:1.1,nst:5,r0:.0075,r1:.0042,stem:['#5a8a78','#88b0a0'],lc:['#3a7a72','#78b0a8'],vein:'#a8d0c8',ua:.3,sl:{n:26,L:.1,W:.014,from:.04,to:.9,el:.6,taper:.15},bc:['#a8b838','#d8e070'],bl:.034,rays:7,Lr:.09,fork:true,gl:EUPH_GL,sides:6});
DETAIL.euphorbe_polychrome=c=>euphorbia(c,{h:.45,nst:9,r0:.0028,r1:.0018,stem:['#6a8a48','#8aaa5a'],lc:['#3a8a3a','#6ac058'],pf:c.pOvate,sl:{n:9,L:.04,W:.02,from:.1,to:.85,el:.5},bc:['#e8d810','#fcf45a'],bl:.024,rays:5,Lr:.045,fork:true,gl:['#d89a10','#b87a08']});
DETAIL.euphorbe_epurge=c=>euphorbia(c,{h:.85,nst:2,r0:.0058,r1:.0034,stem:['#6a9a88','#9ac0b0'],lc:['#4a8a82','#88c0b4'],vein:'#b0d8cc',sl:{n:14,L:.09,W:.012,from:.04,to:.85,opp:true,el:.45,taper:.35},bc:['#b8c850','#e0e888'],bl:.03,rays:4,Lr:.1,fork:true,gl:EUPH_GL,sides:4});
DETAIL.euphorbe_des_bois=c=>euphorbia(c,{h:.55,nst:6,r0:.0038,r1:.0024,stem:['#8a3a3a','#aa5a4a'],lc:['#1f5a2c','#3a8a42'],pf:c.pOvate,sl:{n:18,L:.06,W:.02,from:.05,to:.85,el:.55,taper:.2},bc:['#c4d430','#eaf064'],bl:.028,rays:5,Lr:.06,fork:true,gl:EUPH_GL});
DETAIL.euphorbe_petit_cypres=c=>euphorbia(c,{h:.275,nst:9,nu:4,nv:1,r0:.0016,r1:.001,stem:['#7a9a68','#9ab87a'],lc:['#6a9a82','#a0c4aa'],pf:c.pLin,sl:{n:16,L:.02,W:.0018,from:.05,to:.95,el:.7,taper:.1,o:{pf:c.pLin,fold:.5}},bc:['#c8c040','#e8a030'],bl:.014,rays:5,Lr:.03,fork:true,gl:['#d8a010','#b88008']});
DETAIL.euphorbe_reveil_matin=c=>euphorbia(c,{h:.25,nst:1,r0:.0028,r1:.002,stem:['#9a4a3a','#7aaa58'],lc:['#3a9a3a','#72d058'],pf:c.pOvate,sl:{n:8,L:.035,W:.017,from:.05,to:.7,el:.5},bc:['#9ac838','#d0e870'],bl:.034,rays:5,Lr:.04,fork:true,gl:['#c89418','#a87610']});

// gingembre et apparentés : pseudo-tiges (gaines emboîtées), feuilles distiques, inflorescence en cône de bractées ou en épi
function bractCone(c,x,y,z,n,L,W,cols,tilt=0){const{bag,sheet,put,pOvate,PHI}=c;
  for(let i=0;i<n;i++){const u=i/(n-1),a=i*PHI,rr=.006*(1-.3*u)*(1+L*20),col=u<.7?cols[0]:cols[1];
    bag.petal.push(place(put(sheet({L:L*(1-.15*u),W:W*(1-.2*u),pf:pOvate,nu:4,nv:3,fold:.3,droop:.15,c0:col[0],c1:col[1],cv:col[1],nl:3,latv:.3,under:.2,cu:col[1],seed:i}),Math.sin(a)*rr,u*L*3.2,Math.cos(a)*rr,a,.9-.4*u,0,1),x,y,z,0,tilt))}}
function zingi(c,p){const{bag,R,stem,curveOf,leafAt,sheet,pLanc}=c,out=[];
  for(let k=0;k<p.nst;k++){const b0=k*2.1+R(0,1),H=p.h*R(.85,1.05),cv=curveOf([[Math.sin(b0)*.01,0,Math.cos(b0)*.01],[Math.sin(b0)*.014,H*.5,Math.cos(b0)*.014],[Math.sin(b0)*.018,H*.72,Math.cos(b0)*.018]]);
    stem(bag,cv,p.r0,p.r1,p.stem[0],p.stem[1],{sides:7,n:16,nodes:p.nl,swell:.15});
    for(let i=0;i<p.nl;i++){const t=.3+.7*i/(p.nl-1),q=cv.getPointAt(Math.min(1,t)),a=b0+i*Math.PI,s=1-.25*(i/p.nl);
      leafAt(sheet({L:p.L*s,W:p.W*s,pf:pLanc,nu:12,nv:3,fold:.35,droop:.35,par:5,nl:9,latv:.3,midv:p.mid||.6,c0:p.lc[0],c1:p.lc[1],cv:p.vein||p.lc[1],cu:p.lc[1],under:.3,seed:R(0,9)}),q.x,q.y,q.z,a,.55,0,1)}
    out.push({cv,b0,top:cv.getPointAt(1)})}
  if(p.inf)p.inf(out);return out}
DETAIL.curcuma=c=>zingi(c,{h:.7,nst:4,nl:6,L:.45,W:.075,r0:.007,r1:.0045,stem:['#6a9a50','#8aba68'],lc:['#2a7a34','#58b84e'],vein:'#e8f0e0',mid:1.2,inf:(o)=>{const{top}=o[0];bractCone(c,top.x,top.y+.03,top.z,34,.032,.022,[['#5a9a44','#8aca68'],['#d86a9a','#f4a8c8']])}});
DETAIL.gingembre=c=>zingi(c,{h:.9,nst:5,nl:9,L:.2,W:.022,r0:.006,r1:.0038,stem:['#7aaa58','#98c470'],lc:['#2f7a34','#5eb450'],inf:()=>{const x=.06,z=.04;for(let k=0;k<2;k++){c.stem(c.bag,c.curveOf([[x+k*.03,0,z],[x+k*.03,.12,z+.01],[x+k*.03,.22,z+.012]]),.0022,.0016,'#a8c088','#98b878',{sides:5,n:8});bractCone(c,x+k*.03,.2,z+.012,26,.02,.014,[['#4a8a3a','#8aaa48'],['#d8c040','#f0e078']])}}});
DETAIL.gingembre_de_l=c=>zingi(c,{h:1.0,nst:4,nl:9,L:.4,W:.065,r0:.0065,r1:.0045,stem:['#6aa058','#8aba70'],lc:['#2a8a3a','#62c456'],vein:'#a8e0a0',inf:(o)=>{for(const{top,b0} of o){for(let j=0;j<22;j++){const u=j/21,a=j*2.4+b0,y=top.y+.01+.13*u,rr=.01*(1-.3*u);
    star(c,top.x+Math.sin(a)*rr,y,top.z+Math.cos(a)*rr,a,.9,.018*(1-.2*u),['#f6f0d8','#ffffff'],{n:3,w:.3,nu:3,nv:2,el:.3});
    c.stem(c.bag,c.curveOf([[top.x+Math.sin(a)*rr,y,top.z+Math.cos(a)*rr],[top.x+Math.sin(a)*(rr+.012),y+.014,top.z+Math.cos(a)*(rr+.012)],[top.x+Math.sin(a)*(rr+.028),y+.012,top.z+Math.cos(a)*(rr+.028)]]),.0006,.0004,'#f0e0c0','#e87a18',{sides:3,n:4})}}}});
DETAIL.gingembre_du_japon=c=>zingi(c,{h:.8,nst:5,nl:7,L:.35,W:.05,r0:.005,r1:.0034,stem:['#8aa860','#a8c27a'],lc:['#2f7a34','#5eb450'],inf:()=>{for(let k=0;k<3;k++){const a=k*2.2,x=Math.sin(a)*.05,z=Math.cos(a)*.05;bractCone(c,x,0,z,18,.02,.014,[['#e8e0a0','#f6f0c0'],['#f0e8a0','#fffacc']])}}});
DETAIL.cardamome=c=>zingi(c,{h:1.7,nst:3,nl:10,L:.5,W:.06,r0:.007,r1:.0048,stem:['#7aaa58','#98c470'],lc:['#144a2a','#2f8a3c'],vein:'#e8f0e0',mid:1,inf:()=>{for(let k=0;k<3;k++){const a=k*2.1,pts=[[Math.sin(a)*.03,.01,Math.cos(a)*.03],[Math.sin(a)*.09,.012,Math.cos(a)*.09],[Math.sin(a)*.16,.01,Math.cos(a)*.16]],cv=c.curveOf(pts);c.stem(c.bag,cv,.0012,.0009,'#9aae78','#a8b888',{sides:4,n:10});
    for(let j=0;j<7;j++){const q=cv.getPointAt(.15+.12*j);star(c,q.x,q.y+.004,q.z,j*2,.7,.011,['#f0ecd8','#fffaf0'],{n:3,w:.35,nu:3,nv:2,el:.3,vein:'#7a4a9a'})}}}});
DETAIL.cardamome_noire=c=>zingi(c,{h:1.5,nst:3,nl:9,L:.6,W:.075,r0:.0075,r1:.005,stem:['#6a9a50','#8aba68'],lc:['#1f6a30','#48a448'],inf:()=>{for(let k=0;k<2;k++){const a=k*3,x=Math.sin(a)*.05,z=Math.cos(a)*.05;bractCone(c,x,0,z,38,.026,.018,[['#b04a1a','#d8702a'],['#e0481a','#f08a3a']])}}});

// rubiacées : tige quadrangulaire, feuilles en verticilles de p.nw, panicule ou cymes de minuscules fleurs
function whorled(c,p){const{bag,R,PHI,TAU,stem,curveOf,axis,leafAt,sheet,pLanc,at,berry}=c,h=R(p.h*.9,p.h*1.08);
  for(let k=0;k<p.nst;k++){const b0=R(0,6)+k*TAU/p.nst,cv=curveOf(axis(h*R(.85,1.05),p.lean??.2,b0,.5));stem(bag,cv,p.r0,p.r1,p.stem[0],p.stem[1],{sides:4,nodes:7,swell:.12,n:14});
    for(let i=0;i<p.nn;i++){const t=.06+.74*i/(p.nn-1),q=cv.getPointAt(t);for(let m=0;m<p.nw;m++)leafAt(sheet({L:p.L*(1-.3*t),W:p.W,pf:p.pf||pLanc,nu:p.nu||6,nv:2,fold:.4,droop:.2,nl:p.nlv||3,midv:.6,c0:p.lc[0],c1:p.lc[1],cv:p.lc[1],cu:p.lc[1],under:.3,seed:R(0,9)}),q.x,q.y,q.z,b0+i*.7+m*TAU/p.nw,p.el||.5,0,1)}
    const top=cv.getPointAt(1);for(let f=0;f<p.nf;f++){const u=f/p.nf,a=f*PHI,rr=p.fr*Math.sqrt(u+.05),ex=top.x+Math.sin(a)*rr,ez=top.z+Math.cos(a)*rr,ey=top.y-.02*(1-u)*p.fy+.01;
      stem(bag,curveOf([[top.x,top.y-.01,top.z],[ex,ey,ez]]),.0006,.0004,p.stem[1],p.stem[1],{sides:3,n:2});
      if(p.fruit&&f%3===0)bag.petal.push(at(berry(.0034,p.fruit[0],p.fruit[1]),ex,ey,ez));else star(c,ex,ey+.002,ez,a,.6,p.fs,p.fc,{n:4,w:.5,nu:2,nv:1,el:.2})}}}
DETAIL.caille_lait_jaune=c=>whorled(c,{h:.5,nst:6,nn:9,nw:9,L:.026,W:.0016,pf:c.pLin,lc:['#1f5a2c','#3f8a46'],r0:.0018,r1:.0011,stem:['#8aa468','#a0b87a'],nf:60,fr:.028,fy:2.5,fs:.0034,fc:['#e8b800','#ffe030'],lean:.3,el:.6});
DETAIL.gaillet_croisette=c=>whorled(c,{h:.375,nst:6,nn:6,nw:4,L:.022,W:.011,pf:c.pOv,lc:['#3a7a38','#6aac52'],r0:.0022,r1:.0014,stem:['#7a9a58','#9ab478'],nf:28,fr:.02,fy:1,fs:.0036,fc:['#e0d070','#f8f0a0'],el:.5});
DETAIL.asperule_odorante=c=>whorled(c,{h:.275,nst:7,nn:5,nw:8,L:.03,W:.0048,pf:c.pLanc,lc:['#2a7a38','#58b050'],r0:.0016,r1:.001,stem:['#8aaa68','#a0c07e'],nf:12,fr:.022,fy:.5,fs:.0052,fc:['#f6f6f0','#ffffff'],lean:.25,el:.55});
DETAIL.garance_des_teinturiers=c=>whorled(c,{h:.9,nst:4,nn:8,nw:5,L:.07,W:.014,pf:c.pLanc,lc:['#2a6a32','#52a448'],r0:.0034,r1:.002,stem:['#6a8a48','#8aa862'],nf:46,fr:.05,fy:2,fs:.0046,fc:['#c8d070','#e8ee98'],fruit:['#14081a','#3a2a48'],lean:.3,el:.5});

// fleur papilionacée : étendard dressé, deux ailes latérales, carène (repère local, axe +y puis posée par place)
function pea(c,x,y,z,az,tilt,s,col){const{bag,sheet,put,pOv,pPet}=c,mk=(L,W,pf,px,pz,a,el)=>bag.petal.push(place(put(sheet({L:L*s,W:W*s,pf,nu:4,nv:3,fold:.35,droop:.25,c0:col[0],c1:col[1],cv:col[0],nl:3,latv:.2,midv:.3,under:.2,cu:col[1]}),px*s,0,pz*s,a,el,0,1),x,y,z,az,tilt));
  mk(1,.85,pOv,0,0,0,.95);mk(.8,.4,pPet,.35,.1,1.3,.35);mk(.8,.4,pPet,-.35,.1,-1.3,.35);mk(.55,.3,pPet,0,.2,0,.1)}
// cyme scorpioïde : épi enroulé en crosse portant des fleurs alternes
function scorpioid(c,x,y,z,a0,R0,n,col,fs,o={}){const{bag,stem,curveOf}=c,pts=[];
  for(let i=0;i<=24;i++){const t=i/24,ang=t*5.5,r=R0*(1-t)*.9;pts.push([x+Math.sin(a0)*(t*R0*.6),y+Math.sin(ang)*r*.6+t*R0*.4,z+Math.cos(a0)*(t*R0*.6)])}
  const cv=curveOf(pts);stem(bag,cv,.0009,.0006,'#7a9a68','#8aaa78',{sides:3,n:30});
  for(let j=0;j<n;j++){const q=cv.getPointAt(.12+.85*j/(n-1));star(c,q.x,q.y+.003,q.z,j*2.2,.8,fs*(1-.3*j/n),col,{n:5,w:.45,nu:2,nv:1,el:.2,vein:o.vein||col[0]})}}
// feuille palmée à folioles (potentille, lupin) : n folioles en éventail
function palmLeaf(c,x,y,z,az,n,L,W,col,o={}){const{leafAt,sheet,R}=c;for(let j=0;j<n;j++){const f=j-(n-1)/2,s=1-.2*Math.abs(f)/Math.max(1,(n-1)/2);
  leafAt(sheet({L:L*s,W:W*s,pf:o.pf||c.pOvate,nu:6,nv:3,fold:.3,droop:.25,tooth:o.tooth||0,nt:o.nt||7,nl:4,latv:.5,midv:.6,c0:col[0],c1:col[1],cv:col[1],cu:o.under||col[1],under:o.ua??.4,seed:R(0,9)}),x,y,z,az+f*.42,.4,0,1)}}
const TAU2=Math.PI*2;

// ---------------------------------------------------------------- baptisie (Baptisia australis)
DETAIL.baptisie_australis=c=>herb(c,{h:1.0,nst:5,r0:.0048,r1:.003,stem:['#4a6a58','#6a8a78'],lc:['#4a7a68','#88b4a0'],vein:'#b0d0c4',pf:c.pOvate,sl:{n:9,L:.055,W:.03,from:.12,to:.85,el:.5},
  inf:(cv,k,b0)=>{for(let j=0;j<28;j++){const u=j/27,q=cv.getPointAt(.62+.38*u),a=j*2.4+b0;pea(c,q.x+Math.sin(a)*.008,q.y,q.z+Math.cos(a)*.008,a,1.1,.02*(1-.25*u),['#2a2a98','#6a62d8'])}}});
// ---------------------------------------------------------------- lobélie siphilitique (Lobelia siphilitica)
DETAIL.lobelie_siphilitique=c=>herb(c,{h:.9,nst:3,r0:.0046,r1:.0028,stem:['#6a8a48','#8aaa60'],lc:['#2f7a34','#5eb450'],tooth:.4,nt:10,sl:{n:14,L:.08,W:.022,from:.05,to:.8,el:.5,taper:.35},
  inf:(cv,k,b0)=>{for(let j=0;j<22;j++){const u=j/21,q=cv.getPointAt(.66+.34*u),a=j*2.4+b0;lip(c,q.x+Math.sin(a)*.005,q.y,q.z+Math.cos(a)*.005,a,.021*(1-.25*u),['#4a7ae0','#a8c6f6'],{tilt:.9,lite:u>.5,calyx:['#5a8a48','#7aaa60']})}}});
// ---------------------------------------------------------------- coquelourde des jardins (Lychnis coronaria)
DETAIL.coquelourde_des_jardins=c=>herb(c,{h:.8,nst:4,r0:.0034,r1:.002,stem:['#a0b098','#c0ccb8'],lc:['#8a9c88','#d0d8cc'],vein:'#e8eee4',nz:70,mott:.3,ua:.7,pf:c.pLanc,ros:{n:8,L:.09,W:.035},sl:{n:6,L:.05,W:.018,opp:true,from:.1,to:.55,el:.5},
  inf:(cv,k,b0)=>{for(let b=0;b<5;b++){const t=.55+.1*b,q=cv.getPointAt(Math.min(1,t)),a=b*2.4+b0,Lb=.1*(1-.2*b),e=[q.x+Math.sin(a)*Lb*.6,q.y+Lb*.6,q.z+Math.cos(a)*Lb*.6];c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],e]),.0013,.0009,'#a0b098','#c0ccb8',{sides:4,n:5});cup(c,e[0],e[1]+.004,e[2],0,.2,.015,['#c8146a','#f06aa8'],{ns:6,stc:['#f0f0f0','#ffffff']})}}});
// ---------------------------------------------------------------- buglosse officinale / d'Alkanet (Anchusa officinalis, Alkanna tinctoria)
const buglosse=(c,p)=>herb(c,{h:p.h,nst:p.nst,r0:.0032,r1:.002,stem:['#7a8a68','#9aaa88'],lc:p.lc,vein:'#c8d4c0',nz:60,mott:.3,pf:c.pLanc,sl:{n:p.nl,L:p.L,W:p.W,from:.05,to:.85,el:.5,taper:.3},
  inf:(cv,k,b0)=>{const top=cv.getPointAt(1);for(let s=0;s<p.nc;s++){const a=b0+s*TAU2/p.nc;scorpioid(c,top.x,top.y-.005,top.z,a,p.cr,p.nf,p.fc,p.fs)}}});
DETAIL.buglosse_officinale=c=>buglosse(c,{h:.7,nst:3,lc:['#4a7a48','#7aa86c'],nl:12,L:.09,W:.018,nc:3,cr:.05,nf:7,fc:['#2848c0','#8aa4f0'],fs:.0085});
DETAIL.buglosse_d_alkanet=c=>buglosse(c,{h:.3,nst:6,lc:['#6a8a78','#a0b8a8'],nl:9,L:.05,W:.009,nc:2,cr:.03,nf:6,fc:['#4a3ab8','#9a8ae0'],fs:.0058});
// ---------------------------------------------------------------- caméline cultivée (Camelina sativa)
DETAIL.cameline_cultivee=c=>herb(c,{h:.7,nst:4,r0:.0026,r1:.0014,stem:['#6a8a58','#8aaa6a'],lc:['#6a8a60','#a0bc94'],vein:'#c4d4bc',pf:c.pLanc,sl:{n:12,L:.05,W:.008,from:.08,to:.8,el:.55,taper:.4},
  inf:(cv,k,b0)=>{for(let j=0;j<26;j++){const u=j/25,q=cv.getPointAt(.6+.4*u),a=j*2.4+b0,x=q.x+Math.sin(a)*.007,z=q.z+Math.cos(a)*.007;c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[x,q.y+.004,z]]),.0005,.0004,'#8aaa6a','#9ab878',{sides:3,n:2});
    if(u>.6)star(c,x,q.y+.005,z,a,.7,.0042,['#f0e070','#fffaa8'],{n:4,w:.5,nu:2,nv:1,el:.2});else ell(c,x,q.y,z,.0026,.007,['#8aa84a','#c0c868'])}}});
// ---------------------------------------------------------------- cérinthe majeur (Cerinthe major)
DETAIL.cerinthe_majeur=c=>herb(c,{h:.5,nst:3,r0:.0034,r1:.0022,stem:['#5a8a88','#88b4b0'],lc:['#4a8a88','#88c0bc'],vein:'#bcdcd8',mott:.7,nz:90,pf:c.pOv,sl:{n:8,L:.07,W:.034,from:.08,to:.9,el:.5,taper:.45},
  inf:(cv,k,b0)=>{for(let j=0;j<7;j++){const q=cv.getPointAt(.6+.065*j),a=j*2.4+b0;
    for(const sg of [0,Math.PI])c.leafAt(c.sheet({L:.032,W:.022,pf:c.pOvate,nu:5,nv:3,fold:.4,droop:.2,c0:'#2a2aa8',c1:'#7a62d0',cv:'#4a3ab8',nl:2,seed:j}),q.x,q.y,q.z,a+sg,.8,0,1);
    bellF(c,q.x+Math.sin(a)*.006,q.y-.002,q.z+Math.cos(a)*.006,a,.02,.0048,['#e8c640','#6a2a8a'])}}});
// ---------------------------------------------------------------- tolmie de Menzies (Tolmiea menziesii)
DETAIL.tolmie_de_menzies=c=>herb(c,{h:.4,nst:3,r0:.002,r1:.0012,stem:['#8a7a68','#a08a78'],lc:['#4a9a3a','#82cc62'],vein:'#b8e8a0',pf:c.pCord,tooth:.85,nt:5,wave:.2,nz:36,ros:{n:9,L:.07,W:.065,pet:.07},nl:7,
  inf:(cv,k,b0)=>{for(let j=0;j<14;j++){const q=cv.getPointAt(.4+.6*j/13),a=j*2.4+b0;star(c,q.x+Math.sin(a)*.005,q.y,q.z+Math.cos(a)*.005,a,.9,.009,['#6a2a3a','#a85a68'],{n:4,w:.18,nu:3,nv:1,el:.1})}}});
// ---------------------------------------------------------------- arum en corne (Dracunculus vulgaris)
DETAIL.arum_en_corne=c=>{const{bag,R,PHI,stem,curveOf,leafAt,sheet,pLanc,lathe,rgb,mix3,put}=c,H=R(.95,1.15);
  const pedate=(x,y,z,az,s)=>{for(let j=0;j<11;j++){const f=j-5,L=.16*s*(1-.08*Math.abs(f));leafAt(sheet({L,W:.019*s,pf:pLanc,nu:8,nv:2,fold:.3,droop:.25,nl:3,midv:.8,mott:.5,nz:60,c0:'#1f6a30',c1:'#5ab450',cv:'#f2f6e8',cu:'#e8f4e0',under:.3,seed:j}),x,y,z,az+f*.22,.35+.04*Math.abs(f),0,1)}};
  for(let i=0;i<4;i++){const a=i*PHI*1.4,pts=[[Math.sin(a)*.02,0,Math.cos(a)*.02],[Math.sin(a)*.04,.2,Math.cos(a)*.04],[Math.sin(a)*.08,.32,Math.cos(a)*.08]],cv=curveOf(pts);stem(bag,cv,.0062,.0036,'#6a7a48','#9a8a68',{sides:6,n:10});const t=cv.getPointAt(1);pedate(t.x,t.y,t.z,a,R(.85,1.1))}
  const cv=curveOf([[0,0,0],[.006,H*.5,.004],[.012,H,0]]);stem(bag,cv,.0125,.0075,'#7a8a58','#8a5a58',{sides:7,n:16,nodes:5,swell:.1});
  const top=cv.getPointAt(1);
  bag.petal.push(c.at(lathe([[.0035,0],[.0085,.1],[.011,.25],[.0075,.33],[.0006,.34]],9,i=>{const q=mix3(rgb('#1a0412'),rgb('#3a0a26'),Math.min(1,i.y/.34));return[q[0],q[1],q[2]]}),top.x,top.y-.01,top.z));
  bag.petal.push(place(put(sheet({L:.36,W:.1,pf:pLanc,nu:12,nv:6,fold:.7,droop:.05,wave:.18,wk:8,c0:'#2a0818',c1:'#6a1a48',cv:'#1a0410',nl:7,latv:.25,midv:.4,under:.4,cu:'#7a8a48',seed:5}),0,0,0,0,.18,0,1),top.x,top.y-.14,top.z,0,0))};
// ---------------------------------------------------------------- digitale à grandes fleurs (Digitalis grandiflora)
DETAIL.digitale_a_grandes=c=>herb(c,{h:.9,nst:2,r0:.0048,r1:.003,stem:['#7a9a68','#9ab07e'],lc:['#6a8a6a','#a4bca0'],vein:'#d0dccb',nz:60,mott:.3,pf:c.pLanc,wave:.15,ros:{n:8,L:.14,W:.035},sl:{n:8,L:.09,W:.02,from:.1,to:.58,el:.5,taper:.45},
  inf:(cv,k,b0)=>{for(let j=0;j<13;j++){const u=j/12,q=cv.getPointAt(.58+.42*u);bellF(c,q.x+Math.sin(b0)*.008,q.y,q.z+Math.cos(b0)*.008,b0,.034*(1-.2*u),.0105*(1-.15*u),['#f0e2a0','#a86a2a']);
    c.leafAt(c.sheet({L:.026*(1-.5*u),W:.007,pf:c.pLanc,nu:4,nv:2,fold:.3,c0:'#6a8a6a',c1:'#a4bca0',cv:'#a4bca0',nl:1}),q.x,q.y+.003,q.z,b0+3,.7,0,1)}}});
// ---------------------------------------------------------------- grande oseille (Rumex acetosa)
DETAIL.grande_oseille=c=>{const{bag,R,PHI,leafAt,sheet,pLanc,stem,curveOf,at,dome,petiole}=c,arrow=(x,y,z,az,s,el)=>{leafAt(sheet({L:.16*s,W:.045*s,pf:pLanc,nu:10,nv:3,fold:.35,droop:.3,nl:8,latv:.5,midv:.7,c0:'#2f8a34',c1:'#68c452',cv:'#b0e898',cu:'#8cd478',under:.3,seed:R(0,9)}),x,y,z,az,el,0,1);
    for(const sg of [-1,1])leafAt(sheet({L:.05*s,W:.016*s,pf:pLanc,nu:5,nv:2,fold:.3,droop:.3,nl:3,c0:'#2f8a34',c1:'#68c452',cv:'#b0e898',cu:'#8cd478',seed:3}),x,y,z,az+Math.PI+sg*.7,el*.6,0,1)};
  for(let i=0;i<6;i++){const a=i*PHI,q=petiole(Math.sin(a)*.015,.015,Math.cos(a)*.015,a,.08,.04,'#8aa868','#7a9a58');arrow(q[0],q[1],q[2],a,R(.8,1.1),R(.4,.8))}
  herb(c,{h:.8,nst:2,r0:.0036,r1:.0024,stem:['#9a4a3a','#6a8a48'],lc:['#2f8a34','#68c452'],sl:{n:5,L:.1,W:.03,from:.1,to:.55,el:.5,taper:.5},
  inf:(cv,k,b0)=>{for(let b=0;b<9;b++){const t=.55+.045*b,q=cv.getPointAt(Math.min(1,t)),a=b*2.4+b0,Lb=.1*(1-.4*(t-.55)),e=[q.x+Math.sin(a)*Lb*.4,q.y+Lb,q.z+Math.cos(a)*Lb*.4],g=curveOf([[q.x,q.y,q.z],e]);stem(bag,g,.0011,.0007,'#8a4a3a','#a85a48',{sides:3,n:4});
    for(let f=0;f<12;f++){const u=g.getPointAt(.15+.85*f/11),aa=f*2.4;bag.petal.push(at(dome(.0026,.0026,'#8a2a1a','#c8503a',R(0,9)),u.x+Math.sin(aa)*.003,u.y,u.z+Math.cos(aa)*.003))}}}})};
// ---------------------------------------------------------------- dicliptera (Dicliptera suberecta)
DETAIL.dicliptera_suberecta=c=>herb(c,{h:.7,nst:5,r0:.0036,r1:.0022,stem:['#7a8a68','#98a880'],lc:['#6a8a70','#a4bca8'],vein:'#c8d8c8',nz:80,mott:.3,pf:c.pOvate,ua:.5,sl:{n:9,L:.08,W:.042,opp:true,from:.08,to:.8,el:.45,taper:.4},
  inf:(cv,k,b0)=>{for(let j=0;j<8;j++){const q=cv.getPointAt(.7+.04*j),a=j*2.4+b0;lip(c,q.x+Math.sin(a)*.008,q.y,q.z+Math.cos(a)*.008,a,.024,['#d62a10','#f27a3c'],{tilt:.9,lite:true,calyx:['#7a9a60','#9ab878']})}}});
// ---------------------------------------------------------------- persicaire odorante (Persicaria odorata)
DETAIL.persicaire_odorante=c=>herb(c,{h:.6,nst:4,r0:.0034,r1:.002,stem:['#9a4a4a','#7a9a58'],lc:['#2a7a34','#58b84e'],vein:'#4a1a5a',mid:1.4,pf:c.pLanc,sl:{n:9,L:.09,W:.026,from:.06,to:.82,el:.5,taper:.35},
  inf:(cv,k,b0)=>{const top=cv.getPointAt(1);for(let s=0;s<3;s++){const a=b0+s*2.1,Lb=.045;for(let j=0;j<16;j++){const u=j/15,x=top.x+Math.sin(a)*u*.02,z=top.z+Math.cos(a)*u*.02,y=top.y-.006+u*Lb;star(c,x+Math.sin(j*2.4)*.004,y,z+Math.cos(j*2.4)*.004,j*2.4,1.0,.0042*(1-.3*u),['#e8508a','#f8b8d0'],{n:5,w:.5,nu:2,nv:1,el:.2})}}}});
// ---------------------------------------------------------------- souchet comestible (Cyperus esculentus)
DETAIL.souchet_comestible=c=>{const{bag,R,PHI,TAU,stem,curveOf,lathe}=c;
  for(let i=0;i<30;i++){const a=i*PHI;strap(c,Math.sin(a)*.012,.004,Math.cos(a)*.012,a,R(.6,1.1),R(.28,.42),.0085,['#3a9a3a','#6ad45a'],{droop:.5,fold:.7})}
  for(let k=0;k<5;k++){const a=k*TAU/5+R(0,1),H=R(.42,.52),cv=curveOf([[Math.sin(a)*.014,0,Math.cos(a)*.014],[Math.sin(a)*.016,H*.5,Math.cos(a)*.016],[Math.sin(a)*.02,H,Math.cos(a)*.02]]);stem(bag,cv,.0028,.0018,'#7ab058','#98c470',{sides:3,n:12});const t=cv.getPointAt(1);
    for(let b=0;b<4;b++)strap(c,t.x,t.y,t.z,b*TAU/4+a,.9,.1,.004,['#4aaa44','#78d868'],{droop:.3});
    for(let r=0;r<7;r++){const ra=r*TAU/7,Lr=R(.03,.06),e=[t.x+Math.sin(ra)*Lr,t.y+.014,t.z+Math.cos(ra)*Lr];stem(bag,curveOf([[t.x,t.y,t.z],e]),.0008,.0006,'#a8a860','#b8a860',{sides:3,n:4});
      for(let s=0;s<5;s++){const sa=s*2.4;bag.petal.push(place(lathe([[.0002,0],[.0012,.004],[.0014,.014],[.0002,.02]],5,()=>[.78,.56,.2]),e[0]+Math.sin(ra+sa)*.002,e[1],e[2]+Math.cos(ra+sa)*.002,ra,1.2+.05*s))}}}};
// ---------------------------------------------------------------- flouve odorante (Anthoxanthum odoratum)
DETAIL.flouve_odorante=c=>{const{bag,R,PHI,TAU,stem,curveOf,lathe,tuft}=c;
  for(let i=0;i<34;i++){const a=i*PHI;strap(c,Math.sin(a)*.012,.004,Math.cos(a)*.012,a,R(.5,1.1),R(.12,.24),.0042,['#4a8a38','#82c058'],{droop:.55,fold:.5})}
  for(let k=0;k<7;k++){const a=k*TAU/7,H=R(.36,.46),cv=curveOf([[Math.sin(a)*.012,0,Math.cos(a)*.012],[Math.sin(a)*.015,H*.5,Math.cos(a)*.015],[Math.sin(a)*.02,H,Math.cos(a)*.02]]);stem(bag,cv,.0012,.0008,'#8aaa58','#a8be70',{sides:3,n:10});
    for(let j=0;j<14;j++){const u=j/13,q=cv.getPointAt(.82+.18*u),aa=j*2.4;bag.petal.push(place(lathe([[.0002,0],[.0014,.0024],[.0016,.0062],[.0002,.0092]],5,()=>[.8,.66,.22]),q.x+Math.sin(aa)*.004*(1-.4*u),q.y,q.z+Math.cos(aa)*.004*(1-.4*u),aa,.5));
      if(j%2===0)tuft(q.x+Math.sin(aa)*.004,q.y+.006,q.z+Math.cos(aa)*.004,3,'#e8c820','#fce860',.005,.9,.0003)}}};
// ---------------------------------------------------------------- potentille argentée (Potentilla argentea)
DETAIL.potentille_a_feuilles=c=>{const{bag,R,PHI,stem,curveOf,petiole}=c;
  for(let i=0;i<6;i++){const a=i*PHI,q=petiole(Math.sin(a)*.012,.012,Math.cos(a)*.012,a,.09,.04,'#a8b898','#c0ccb0');palmLeaf(c,q[0],q[1],q[2],a,R(0,1)<.5?5:7,.05,.02,['#4a8a48','#7ab866'],{tooth:.7,nt:5,under:'#eef2ea',ua:.9})}
  for(let k=0;k<5;k++){const a=k*1.4+R(0,1),H=R(.22,.34),cv=curveOf([[Math.sin(a)*.01,0,Math.cos(a)*.01],[Math.sin(a)*.05,H*.5,Math.cos(a)*.05],[Math.sin(a)*.1,H*.8,Math.cos(a)*.1]]);stem(bag,cv,.0017,.001,'#b0a890','#c4bca4',{sides:4,n:10});
    for(let f=0;f<4;f++){const q=cv.getPointAt(.5+.15*f),aa=f*2.2;cup(c,q.x,q.y+.004,q.z,0,.2,.0105,['#f0c400','#fce55a'],{ns:10});if(f%2)palmLeaf(c,q.x,q.y,q.z,aa,5,.03,.012,['#4a8a48','#7ab866'],{ua:.8,under:'#eef2ea'})}}};
// ---------------------------------------------------------------- cochléaire officinale (Cochlearia officinalis)
DETAIL.cochleaire_officinale=c=>herb(c,{h:.25,nst:6,r0:.0016,r1:.001,stem:['#8aaa68','#a0bc7a'],lc:['#2f8a3a','#62c056'],vein:'#a0e098',pf:c.pKid,ua:.2,ros:{n:10,L:.026,W:.032,pet:.05,o:{pf:c.pKid}},sl:{n:3,L:.02,W:.014,from:.2,to:.6,el:.5},
  inf:(cv,k,b0)=>{for(let j=0;j<15;j++){const u=j/14,q=cv.getPointAt(.55+.45*u),a=j*2.4+b0,x=q.x+Math.sin(a)*.005,z=q.z+Math.cos(a)*.005;if(u>.45)star(c,x,q.y+.003,z,a,.7,.0048,['#f2f2ee','#ffffff'],{n:4,w:.5,nu:2,nv:1,el:.2});else c.bag.petal.push(c.at(c.berry(.0026,'#7aa850','#a8c870'),x,q.y,z))}}});
// ---------------------------------------------------------------- igname de Chine (Dioscorea polystachya)
DETAIL.igname_de_chine=c=>{const{bag,R,PHI,TAU,stem,curveOf,leafAt,sheet,pCord,at,berry}=c,H=R(2.2,2.6),pts=[];
  for(let i=0;i<=40;i++){const t=i/40,a=t*5*TAU;pts.push([.02+Math.cos(a)*.03,H*t,Math.sin(a)*.03])}const cv=curveOf(pts);stem(bag,cv,.0032,.002,'#7a8a50','#8aa868',{sides:4,n:90});
  for(let i=0;i<24;i++){const t=.06+.9*i/23,q=cv.getPointAt(t),a=i*PHI*1.6;for(const sg of [0,Math.PI])leafAt(sheet({L:.09*(1-.25*t),W:.075*(1-.25*t),pf:pCord,nu:9,nv:5,fold:.2,droop:.25,nl:7,latv:.5,midv:.6,c0:'#1f7a34',c1:'#4ac05a',cv:'#a8f0a8',cu:'#88d890',seed:R(0,9)}),q.x,q.y,q.z,a+sg,.4,0,1);
    if(i%3===0)bag.petal.push(at(berry(.005,'#6a4a30','#a08060'),q.x+Math.sin(a)*.006,q.y-.004,q.z+Math.cos(a)*.006))}
  for(let j=0;j<4;j++){const q=cv.getPointAt(.5+.1*j),a=j*2.1,e=[q.x+Math.sin(a)*.06,q.y-.02,q.z+Math.cos(a)*.06],g=curveOf([[q.x,q.y,q.z],[(q.x+e[0])/2,q.y+.01,(q.z+e[2])/2],e]);stem(bag,g,.0008,.0005,'#8aaa68','#9ab878',{sides:3,n:6});
    for(let f=0;f<9;f++){const u=f/8,pp=g.getPointAt(.3+.7*u);star(c,pp.x,pp.y-.004,pp.z,f*2.4,2.4,.004,['#f2f6ee','#ffffff'],{n:6,w:.4,nu:2,nv:1,el:.2})}}};

// ================================================================ lot 10 : composées
// constructeur : feuilles basales p.base(x,y,z,az,el,s), tiges feuillées p.leaf(...), capitules posés par p.top(courbe, n°, azimut)
function compo(c,p){const{bag,R,PHI,TAU,stem,curveOf,axis}=c,h=R(p.h*.92,p.h*1.06);
  for(let i=0;i<(p.nb||0);i++){const a=i*PHI;p.base(Math.sin(a)*.012,.012,Math.cos(a)*.012,a,R(.25,.7),R(.8,1.1))}
  for(let k=0;k<p.nst;k++){const b0=R(0,6)+k*TAU/p.nst,cv=curveOf(axis(h*R(.85,1.04),p.lean??.1,b0,.5));stem(bag,cv,p.r0,p.r1,p.stem[0],p.stem[1],{sides:p.sides||6,nodes:5,swell:.1});
    for(let i=0;i<(p.nl||0);i++){const t=(p.from??.08)+((p.to??.75)-(p.from??.08))*i/Math.max(1,p.nl-1),q=cv.getPointAt(t);p.leaf(q.x,q.y,q.z,b0+i*2.4,.5,1-(p.taper??.4)*t)}
    p.top(cv,k,b0)}}
// feuille simple paramétrée, et feuille très découpée (segments filiformes)
const sl=(c,o)=>(x,y,z,a,el,s)=>c.leafAt(c.sheet({L:o.L*s,W:o.W*s,pf:o.pf||c.pLanc,nu:o.nu||8,nv:o.nv||3,fold:.3,droop:o.droop??.25,wave:o.wave||0,tooth:o.tooth||0,nt:o.nt||8,nl:o.nl||5,latv:.5,midv:.6,mott:o.mott??.12,nz:o.nz||30,c0:o.c[0],c1:o.c[1],cv:o.vein||o.c[1],cu:o.under||o.c[1],under:o.ua??.4,seed:c.R(0,9)}),x,y,z,a,el,0,1);
const cut=(c,o)=>{const seg=(x,y,z,az,el,s)=>c.leafAt(c.sheet({L:o.sl*s,W:o.sw*s,pf:c.pLin,nu:3,nv:1,fold:.3,droop:.15,nl:1,c0:o.c[0],c1:o.c[1],cv:o.c[1],cu:o.under||o.c[1],under:.4,seed:c.R(0,9)}),x,y,z,az,el,0,1);
  return(x,y,z,a,el,s)=>bip(c,x,y,z,a,el,o.L*s,{n1:o.n1||3,n2:o.n2||2,L2:.33,leaflet:seg,c0:o.c[0],c1:o.c[0]})};
// branches terminales portant chacune un capitule : n rameaux depuis le haut de la tige
function sprays(c,cv,b0,n,len,rise,head,col){const{bag,R,TAU,stem,curveOf}=c;for(let b=0;b<n;b++){const t=1-.22*b/Math.max(1,n),q=cv.getPointAt(t),a=b0+b*2.4,L=len*R(.7,1.15)*(b?1:.3),e=[q.x+Math.sin(a)*L*.7,q.y+L*rise,q.z+Math.cos(a)*L*.7];
  stem(bag,curveOf([[q.x,q.y,q.z],[(q.x+e[0])/2,q.y+L*rise*.6,(q.z+e[2])/2],e]),.0016,.001,col[0],col[1],{sides:4,n:5});head(e[0],e[1],e[2],a,b)}}
const ray1=(n,L,W,el=.1)=>[[n,L,W,el,0]];

DETAIL.arnica_des_montagnes=c=>compo(c,{h:.4,nb:6,base:sl(c,{L:.11,W:.028,pf:c.pOvate,c:['#4a8a34','#82bc56'],nl:5}),nst:2,r0:.0032,r1:.0022,stem:['#6a8a44','#8aa858'],nl:2,from:.35,to:.55,leaf:sl(c,{L:.05,W:.014,c:['#4a8a34','#82bc56']}),
  top:(cv,k)=>{const t=cv.getPointAt(1);daisyHead(c,t.x,t.y+.004,t.z,0,.15,{r:.012,disc:['#d89000','#f0b820'],ray:['#f09800','#fcc41c'],rings:ray1(17,.034,.0065,.05),nl:3})}});
DETAIL.anthemis_des_teinturiers=c=>compo(c,{h:.4,nst:7,r0:.0024,r1:.0014,stem:['#7a9a68','#9ab47e'],nl:6,from:.08,to:.6,leaf:cut(c,{L:.055,sl:.012,sw:.0018,c:['#5a8a50','#8ab878']}),lean:.18,
  top:(cv)=>{const t=cv.getPointAt(1);daisyHead(c,t.x,t.y+.002,t.z,0,.1,{r:.009,disc:['#e0a000','#f8c820'],h:.9,ray:['#f4c800','#fce848'],rings:ray1(24,.016,.0042)})}});
DETAIL.camomille_romaine=c=>compo(c,{h:.2,nst:12,r0:.0014,r1:.001,stem:['#8aaa70','#a0c084'],nl:6,from:.05,to:.65,lean:.3,leaf:cut(c,{L:.035,sl:.008,sw:.0009,c:['#5a9a48','#90c874']}),
  top:(cv)=>{const t=cv.getPointAt(1);daisyHead(c,t.x,t.y+.002,t.z,0,.05,{r:.0058,disc:['#e0b000','#f8da30'],h:1.5,ray:['#eeeee6','#ffffff'],rings:ray1(16,.0125,.0038,-.45)})}});
DETAIL.grande_camomille=c=>compo(c,{h:.5,nst:5,r0:.0032,r1:.0018,stem:['#7a9a50','#98b868'],nl:8,from:.06,to:.65,leaf:sl(c,{L:.06,W:.035,pf:c.pOvate,tooth:.95,nt:5,c:['#7aaa38','#b0d460']}),
  top:(cv,k,b0)=>sprays(c,cv,b0,7,.09,.75,(x,y,z)=>daisyHead(c,x,y,z,0,.1,{r:.0056,disc:['#e0a800','#f8d428'],h:.6,ray:['#f4f4ee','#ffffff'],rings:ray1(15,.0065,.0032)}),['#8aa858','#a0bc6c'])});
DETAIL.paquerette_vivace=c=>{const{R,PHI,stem,curveOf,bag}=c,lf=sl(c,{L:.04,W:.018,pf:c.pOvate,tooth:.25,nt:10,c:['#3a8a30','#72bc4c']});
  for(let i=0;i<16;i++){const a=i*PHI;lf(Math.sin(a)*.008,.006,Math.cos(a)*.008,a,R(.1,.5),R(.7,1.15))}
  for(let k=0;k<9;k++){const a=k*PHI,d=R(.01,.05),H=R(.06,.13),e=[Math.sin(a)*d,H,Math.cos(a)*d];stem(bag,curveOf([[Math.sin(a)*.008,0,Math.cos(a)*.008],[e[0]*.7,H*.55,e[2]*.7],e]),.0012,.001,'#8a9a60','#a0ac74',{sides:4,n:6});
    daisyHead(c,e[0],e[1]+.001,e[2],a,.15,{r:.0042,disc:['#e0a800','#fcd828'],h:.8,ray:['#f4f4f0',k%3?'#ffffff':'#f0a8c0'],rings:[[18,.0095,.0022,.1,0],[14,.008,.002,.3,.1]],nl:2})}};
DETAIL.helenie_d_automne=c=>compo(c,{h:1.15,nst:4,r0:.0052,r1:.003,stem:['#5a8a40','#7aa454'],sides:4,nl:14,from:.06,to:.72,leaf:sl(c,{L:.11,W:.02,tooth:.35,nt:10,c:['#2f7a30','#5eac48']}),
  top:(cv,k,b0)=>sprays(c,cv,b0,5,.14,.8,(x,y,z)=>{daisyHead(c,x,y,z,0,.1,{r:.0095,disc:['#5a2a10','#8a4a1a'],h:1.6,ray:['#e8a800','#fcd830'],rings:ray1(13,.022,.0085,-.55)})},['#6a9448','#88ac5c'])});
DETAIL.aunee=c=>compo(c,{h:1.5,nb:5,base:sl(c,{L:.38,W:.12,pf:c.pOvate,tooth:.25,nt:18,nu:12,nv:5,nl:9,c:['#4a8a3a','#7ab458'],under:'#b8ccaa',ua:.7}),nst:3,r0:.0095,r1:.0048,stem:['#6a8a48','#8aa862'],nl:7,from:.12,to:.7,leaf:sl(c,{L:.16,W:.06,pf:c.pOvate,tooth:.25,nt:12,c:['#4a8a3a','#7ab458']}),
  top:(cv,k,b0)=>sprays(c,cv,b0,3,.18,.8,(x,y,z)=>daisyHead(c,x,y,z,0,.15,{r:.016,disc:['#b07a10','#d8a828'],ray:['#e8b400','#fce040'],rings:[[34,.032,.0024,.05,0],[24,.028,.0022,.25,.1]],nl:2}),['#7a9a56','#94ae6a'])});
DETAIL.grindelia=c=>compo(c,{h:.55,nst:5,r0:.0038,r1:.0022,stem:['#a8985a','#8aa452'],nl:10,from:.06,to:.72,leaf:sl(c,{L:.045,W:.022,pf:c.pOvate,tooth:.6,nt:10,c:['#4a8a38','#7ab456']}),
  top:(cv,k,b0)=>sprays(c,cv,b0,4,.09,.8,(x,y,z)=>{c.tuft(x,y-.004,z,30,'#5a8a30','#98bc58',.012,1.5,.0007);daisyHead(c,x,y,z,0,.15,{r:.0095,disc:['#c89000','#ecc020'],ray:['#eec000','#fce448'],rings:ray1(26,.014,.0032)})},['#8a9a50','#a0b064'])});
DETAIL.piloselle=c=>{const{R,PHI,bag,stem,curveOf}=c,lf=sl(c,{L:.055,W:.014,pf:c.pOvate,nz:80,mott:.3,c:['#6a9464','#a4c49a'],under:'#e4ece0',ua:.8});
  for(let i=0;i<18;i++){const a=i*PHI;lf(Math.sin(a)*.008,.006,Math.cos(a)*.008,a,R(.1,.45),R(.7,1.15))}
  for(let k=0;k<4;k++){const a=k*PHI*2,H=R(.13,.22),e=[Math.sin(a)*.04,H,Math.cos(a)*.04];stem(bag,curveOf([[0,0,0],[e[0]*.6,H*.55,e[2]*.6],e]),.0015,.0012,'#9a9a70','#b0ac80',{sides:4,n:8});
    c.tuft(e[0],e[1]-.008,e[2],14,'#4a5a38','#7a8a54',.009,.6,.0006);daisyHead(c,e[0],e[1],e[2],a,.1,{r:.004,disc:['#e8b800','#fcdc30'],ray:['#f4c800','#fcec60'],rings:[[24,.014,.0022,.05,0],[18,.011,.002,.35,.1]],nl:2})}
  for(let s=0;s<3;s++){const a=s*2.2,cv=curveOf([[0,.004,0],[Math.sin(a)*.07,.01,Math.cos(a)*.07],[Math.sin(a)*.13,.004,Math.cos(a)*.13]]);stem(bag,cv,.0009,.0007,'#9a7a60','#a89070',{sides:3,n:6});const t=cv.getPointAt(1);for(let j=0;j<4;j++)lf(t.x,t.y,t.z,j*1.6,.3,.6)}};
DETAIL.chicoree_sauvage=c=>compo(c,{h:.75,nb:9,base:sl(c,{L:.17,W:.032,tooth:1,nt:6,c:['#3a7a34','#6aa84c']}),nst:2,r0:.0045,r1:.0022,stem:['#6a8a48','#8aa45c'],nl:5,from:.15,to:.65,leaf:sl(c,{L:.06,W:.012,c:['#4a8a3a','#7ab052']}),lean:.14,
  top:(cv,k,b0)=>{for(let b=0;b<9;b++){const q=cv.getPointAt(.42+.064*b),a=b0+b*2.4,L=b%3===0?.12:.025,e=[q.x+Math.sin(a)*L*.7,q.y+L*.8,q.z+Math.cos(a)*L*.7];c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],e]),.0015,.001,'#6a8a48','#8aa45c',{sides:4,n:4});
    if(b%2===0)daisyHead(c,e[0],e[1],e[2],a,.7,{r:.0035,disc:['#4a60c0','#8aa0e8'],ray:['#5a78d8','#a0bcf8'],rings:[[18,.018,.0036,.05,0]],nl:3});else c.bag.petal.push(c.at(c.dome(.0032,.008,'#5a7a48','#6a70b0',c.R(0,9)),e[0],e[1],e[2]))}}});
DETAIL.salsifis_cultive=c=>compo(c,{h:.85,nb:7,base:sl(c,{L:.28,W:.008,pf:c.pLin,droop:.5,c:['#5a8a6a','#8ab496']}),nst:3,r0:.0042,r1:.003,stem:['#6a9472','#8aaa88'],nl:6,from:.1,to:.7,leaf:sl(c,{L:.14,W:.008,pf:c.pLin,c:['#5a8a6a','#8ab496']}),
  top:(cv)=>{const{put,sheet,bag,pLanc,TAU}=c,t=cv.getPointAt(1);for(let q=0;q<9;q++)bag.petal.push(c.at(put(sheet({L:.048,W:.0046,pf:pLanc,nu:5,nv:2,fold:.3,droop:.05,c0:'#5a8a60',c1:'#8aaa80',cv:'#8aaa80',nl:1}),0,0,0,q*TAU/9,.55,0,1),t.x,t.y,t.z));
    daisyHead(c,t.x,t.y+.008,t.z,0,.15,{r:.005,disc:['#6a2a80','#a860b8'],ray:['#8a40a0','#c488d4'],rings:[[18,.028,.0055,.25,0],[14,.02,.0045,.6,.15]]})}});
DETAIL.tussilage=c=>{const{R,PHI,bag,stem,curveOf,leafAt,sheet,pKid,petiole}=c;
  for(let i=0;i<3;i++){const a=i*PHI*1.3+1,q=petiole(Math.sin(a)*.02,.01,Math.cos(a)*.02,a,.09,.05,'#8a6a60','#8a9a68');leafAt(sheet({L:.075,W:.092,pf:pKid,nu:14,nv:8,fold:.12,droop:.3,tooth:.35,nt:22,notch:.25,nl:9,latv:.55,c0:'#2f7a38',c1:'#5eac52',cv:'#b0e0a0',cu:'#eef2ea',under:.9,seed:R(0,9)}),q[0],q[1],q[2],a,.1,0,1)}
  for(let k=0;k<6;k++){const a=k*PHI,d=R(.02,.07),H=R(.08,.16),cv=curveOf([[Math.sin(a)*d*.5,0,Math.cos(a)*d*.5],[Math.sin(a)*d,H*.55,Math.cos(a)*d],[Math.sin(a)*d*1.1,H,Math.cos(a)*d*1.1]]);stem(bag,cv,.0022,.0019,'#b0a088','#c4b8a0',{sides:5,n:10});
    for(let i=0;i<7;i++){const q=cv.getPointAt(.12+.11*i);bag.petal.push(c.put(sheet({L:.014,W:.004,pf:c.pLanc,nu:3,nv:2,fold:.4,c0:'#8a4a50',c1:'#a86a60',cv:'#a86a60',nl:1}),q.x,q.y,q.z,i*PHI,.95,0,1))}
    const t=cv.getPointAt(1);daisyHead(c,t.x,t.y,t.z,a,.2,{r:.0052,disc:['#d89800','#f8c818'],ray:['#f2c000','#fce442'],rings:[[30,.012,.0012,.15,0],[22,.01,.0011,.45,.1]],nl:1})}};
DETAIL.antennaire_dioique=c=>{const{R,PHI,bag,stem,curveOf,dome,at,tuft}=c,lf=sl(c,{L:.022,W:.009,pf:c.pOvate,nz:70,c:['#6a9464','#a0c094'],under:'#eef2ea',ua:.85}),pink=R(0,1)<.6;
  for(let r=0;r<8;r++){const a=r*PHI,d=r?R(.025,.085):0,x=Math.sin(a)*d,z=Math.cos(a)*d;for(let i=0;i<9;i++)lf(x,.004,z,i*PHI+r,R(.15,.55),R(.7,1.1));if(r)stem(bag,curveOf([[0,.003,0],[x*.5,.01,z*.5],[x,.003,z]]),.0007,.0006,'#9a8a70','#a89880',{sides:3,n:5})}
  for(let k=0;k<6;k++){const a=k*PHI*1.7,d=R(.005,.07),H=R(.08,.15),e=[Math.sin(a)*d,H,Math.cos(a)*d];stem(bag,curveOf([[e[0]*.8,0,e[2]*.8],[e[0]*.95,H*.5,e[2]*.95],e]),.0012,.001,'#c0ccb8','#d4dccc',{sides:4,n:6});
    for(let i=0;i<5;i++)lf(e[0]*.9,H*(.2+.13*i),e[2]*.9,i*2.4,.9,.55);
    for(let h=0;h<6;h++){const ha=h*PHI,hr=h?.0065:0,x=e[0]+Math.sin(ha)*hr,z=e[2]+Math.cos(ha)*hr;bag.petal.push(at(dome(.0032,.0068,pink?'#c86a80':'#e0e0d4',pink?'#f0b0c0':'#fafaf2',R(0,9)),x,e[1],z));tuft(x,e[1]+.0062,z,6,'#f4e8ea','#ffffff',.003,.8,.0003)}}};
DETAIL.senecon_commun=c=>compo(c,{h:.25,nst:5,r0:.0024,r1:.0015,stem:['#8a7a60','#8aa468'],nl:8,from:.06,to:.72,lean:.16,leaf:sl(c,{L:.05,W:.014,tooth:1,nt:5,wave:.2,c:['#4a7a48','#84ac74'],under:'#b8c8b0'}),
  top:(cv,k,b0)=>sprays(c,cv,b0,6,.05,.7,(x,y,z)=>{c.bag.petal.push(c.at(c.lathe([[.0016,0],[.0028,.003],[.0024,.009],[.002,.0105]],8,i=>i.y>.0006&&i.y<.0018?[.12,.1,.08]:[.45,.6,.28]),x,y,z));c.tuft(x,y+.0105,z,12,'#e0b000','#f8dc30',.0035,.45,.0005)},['#8aa468','#9ab478'])});
DETAIL.vergerette_du_canada=c=>compo(c,{h:.9,nst:2,r0:.0045,r1:.0022,stem:['#6a8a48','#8aa45c'],nl:30,from:.04,to:.66,taper:.35,leaf:sl(c,{L:.075,W:.0075,tooth:.2,nt:6,nu:6,nv:2,c:['#4a8434','#7cb050']}),
  top:(cv,k,b0)=>{const{bag,R,stem,curveOf,dome,at,tuft}=c;for(let b=0;b<22;b++){const t=.62+.38*b/22,q=cv.getPointAt(t),a=b0+b*2.4,L=.11*(1.1-.7*(t-.62)/.38),e=[q.x+Math.sin(a)*L*.55,q.y+L*.75,q.z+Math.cos(a)*L*.55],g=curveOf([[q.x,q.y,q.z],[(q.x+e[0])/2,q.y+L*.3,(q.z+e[2])/2],e]);stem(bag,g,.0009,.0005,'#7a9450','#94aa64',{sides:3,n:5});
    for(let j=0;j<5;j++){const u=g.getPointAt(.35+.16*j),x=u.x+Math.sin(j*2.4)*.006,y=u.y+.006,z=u.z+Math.cos(j*2.4)*.006;bag.petal.push(at(dome(.0018,.0042,'#6a8a40','#a8b870',R(0,9)),x,y,z));tuft(x,y+.004,z,6,'#ece8d0','#fcfaf0',.0026,.9,.0004)}}}});
DETAIL.ambroisie_a_feuilles=c=>compo(c,{h:.6,nst:3,r0:.0038,r1:.0018,stem:['#8a6a58','#7a9a54'],nl:12,from:.06,to:.66,taper:.35,leaf:cut(c,{L:.08,sl:.016,sw:.0034,n1:3,n2:2,c:['#5a9a40','#90c866']}),
  top:(cv,k,b0)=>{const{bag,R,stem,curveOf,dome,at}=c;for(let s=0;s<6;s++){const t=1-.055*s,q=cv.getPointAt(t),a=b0+s*2.4,L=s?.1:.09,e=s?[q.x+Math.sin(a)*L*.4,q.y+L,q.z+Math.cos(a)*L*.4]:[q.x,q.y+L,q.z],g=curveOf([[q.x,q.y,q.z],e]);stem(bag,g,.001,.0006,'#7a9a54','#94ac68',{sides:3,n:5});
    for(let j=0;j<14;j++){const u=g.getPointAt(.12+.88*j/13),aa=j*2.4;bag.petal.push(at(dome(.0026,.0022,'#a8b030','#e0dc60',R(0,9)),u.x+Math.sin(aa)*.003,u.y,u.z+Math.cos(aa)*.003))}}}});
// armoises : grandes panicules de capitules minuscules, feuillage propre à chaque espèce
const armoise=(c,p)=>compo(c,{h:p.h,nst:p.nst,r0:p.r0,r1:p.r0*.45,stem:p.stem,nl:p.nl,from:.05,to:.55,taper:.45,leaf:p.leaf,
  top:(cv,k,b0)=>{const{bag,R,stem,curveOf,dome,at}=c;for(let b=0;b<p.nbr;b++){const t=.45+.55*b/p.nbr,q=cv.getPointAt(t),a=b0+b*2.4,L=p.bl*(1.15-.75*(t-.45)/.55),e=[q.x+Math.sin(a)*L*.75,q.y+L*.6,q.z+Math.cos(a)*L*.75],g=curveOf([[q.x,q.y,q.z],[(q.x+e[0])/2,q.y+L*.5,(q.z+e[2])/2],e]);stem(bag,g,.0009,.0004,p.stem[1],p.stem[1],{sides:3,n:5});
    for(let j=0;j<p.nh;j++){const u=g.getPointAt(.2+.8*j/(p.nh-1)),aa=j*2.4;bag.petal.push(at(dome(p.hr,p.hr*1.2,p.hc[0],p.hc[1],R(0,9)),u.x+Math.sin(aa)*.003,u.y-p.hr,u.z+Math.cos(aa)*.003))}}}});
DETAIL.absinthe=c=>armoise(c,{h:.8,nst:4,r0:.0042,stem:['#a0ac94','#c0ccb4'],nl:9,leaf:cut(c,{L:.085,sl:.016,sw:.0028,c:['#8a9c84','#c4d2bc'],under:'#dce4d6'}),nbr:14,bl:.11,nh:8,hr:.0028,hc:['#b0a830','#e4dc68']});
DETAIL.armoise_annuelle=c=>armoise(c,{h:1.25,nst:2,r0:.0062,stem:['#8a5a44','#7a9a4c'],nl:14,leaf:cut(c,{L:.11,sl:.015,sw:.0016,n1:4,c:['#4a9a34','#8cd060']}),nbr:26,bl:.19,nh:12,hr:.0018,hc:['#b8b828','#e8e458']});
DETAIL.armoise_commune=c=>armoise(c,{h:1.05,nst:4,r0:.0048,stem:['#8a3a3a','#a05a4a'],nl:12,leaf:sl(c,{L:.09,W:.04,pf:c.pOvate,tooth:1,nt:4,c:['#24521e','#4a7e34'],under:'#e4ece0',ua:.8}),nbr:18,bl:.14,nh:9,hr:.0022,hc:['#8a5a48','#b89880']});
// ---------------------------------------------------------------- grande bardane (Arctium lappa) : capitules globuleux à bractées en crochets
DETAIL.grande_bardane=c=>compo(c,{h:1.05,nb:4,base:(x,y,z,a,el,s)=>{const q=c.petiole(x,y,z,a,.16*s,.08,'#8a6a60','#8a9a68');c.leafAt(c.sheet({L:.3*s,W:.19*s,pf:c.pCord,nu:14,nv:8,fold:.12,droop:.4,wave:.35,wk:9,notch:.2,nl:9,latv:.55,midv:.7,c0:'#3a7230',c1:'#66a04a',cv:'#b0d498',cu:'#c4ccb8',under:.75,seed:c.R(0,9)}),q[0],q[1],q[2],a,el*.4,0,1)},
  nst:2,r0:.0095,r1:.0042,stem:['#8a5a54','#7a924e'],nl:6,from:.18,to:.6,leaf:sl(c,{L:.14,W:.085,pf:c.pCord,wave:.3,c:['#3a7230','#66a04a'],under:'#c4ccb8'}),
  top:(cv,k,b0)=>sprays(c,cv,b0,7,.17,.7,(x,y,z)=>{const r=.016;c.bag.petal.push(c.at(c.lathe([[.0003,0],[r*.7,r*.25],[r,r],[r*.75,r*1.65],[r*.3,r*1.85]],9,()=>[.38,.52,.22]),x,y,z));
    for(let h=0;h<46;h++){const u=1-2*(h+.5)/46,rr=Math.sqrt(1-u*u),b=h*2.39996,dx=Math.cos(b)*rr,dz=Math.sin(b)*rr,p=[x+dx*r,y+r+u*r*.85,z+dz*r],e=[p[0]+dx*.007,p[1]+u*.006,p[2]+dz*.007];c.stem(c.bag,c.curveOf([p,e,[e[0]+dz*.0016,e[1]-.0016,e[2]-dx*.0016]]),.0004,.0002,'#8aa450','#c8b860',{sides:3,n:3})}
    c.tuft(x,y+r*1.85,z,34,'#7a2a80','#c060b8',.012,.55,.0007)},['#7a8a50','#94a064'])});
// ---------------------------------------------------------------- artichaut (Cynara scolymus) : très grandes feuilles découpées grises, gros capitules à écailles charnues
DETAIL.artichaut=c=>compo(c,{h:1.45,nb:9,base:(x,y,z,a,el,s)=>c.pinnate(c.bag,x,y,z,a,el+.35,.62*s,5,.45,(sx,sy,sz,az,e2,ss)=>c.leafAt(c.sheet({L:.17*ss,W:.055*ss,pf:c.pLanc,nu:9,nv:3,fold:.3,droop:.25,tooth:.95,nt:5,nl:4,mott:.15,c0:'#5a7a5c',c1:'#94b090',cv:'#c8d8c0',cu:'#d4dcce',under:.6,seed:c.R(0,9)}),sx,sy,sz,az,e2,0,1),'#8aa080','#7a9074'),
  nst:3,r0:.012,r1:.0085,stem:['#7a9070','#90a484'],sides:8,nl:5,from:.15,to:.7,leaf:sl(c,{L:.17,W:.05,tooth:.95,nt:5,c:['#5a7a5c','#94b090']}),
  top:(cv,k)=>{const{bag,sheet,put,pOvate,PHI}=c,t=cv.getPointAt(1),n=48,open=k===0;
    for(let i=0;i<n;i++){const u=i/(n-1),a=i*PHI,rr=.028*(1-.45*u*u);bag.petal.push(c.at(put(sheet({L:.05*(1-.15*u),W:.024*(1-.35*u),pf:pOvate,nu:5,nv:3,fold:.55,droop:-.15,c0:'#4a6a38',c1:u>.45?'#8a5a78':'#8aa460',cv:'#8aa460',nl:3,seed:i}),Math.sin(a)*rr*(1-u*.4),u*.048,Math.cos(a)*rr*(1-u*.4),a,.65+.7*u,0,1),t.x,t.y,t.z))}
    if(open){c.tuft(t.x,t.y+.078,t.z,150,'#4a30b0','#9a70e8',.042,.55,.0009)}}});
// ---------------------------------------------------------------- eupatoire chanvrine (Eupatorium cannabinum)
DETAIL.eupatoire_chanvrine=c=>compo(c,{h:1,nst:5,r0:.0052,r1:.003,stem:['#8a3a40','#9a5a50'],nl:8,from:.12,to:.78,leaf:(x,y,z,a,el,s)=>{for(const sg of [0,Math.PI])palmLeaf(c,x,y,z,a+sg,3,.1*s,.022*s,['#3a7a30','#6aac4a'],{pf:c.pLanc,tooth:.5,nt:9})},
  top:(cv)=>{const{bag,R,PHI,stem,curveOf,dome,at,tuft}=c,t=cv.getPointAt(1);for(let h=0;h<34;h++){const a=h*PHI,rr=.065*Math.sqrt((h+.5)/34),e=[t.x+Math.sin(a)*rr,t.y+.05-rr*rr*5,t.z+Math.cos(a)*rr];stem(bag,curveOf([[t.x,t.y-.01,t.z],[(t.x+e[0])/2,t.y+.028,(t.z+e[2])/2],e]),.001,.0006,'#9a5a58','#b07a70',{sides:3,n:4});
    for(let q=0;q<4;q++){const x=e[0]+Math.sin(q*1.6+h)*.0048,z=e[2]+Math.cos(q*1.6+h)*.0048;bag.petal.push(at(dome(.0022,.004,'#a86a7a','#d098a8',R(0,9)),x,e[1],z));tuft(x,e[1]+.004,z,5,'#c880a8','#f4c8dc',.0045,.9,.0003)}}}});

// ================================================================ lot 11 : lianes et plantes grimpantes
// charpente : tuteur, tige volubile en hélice, rameaux retombants ; p.leaf(x,y,z,az,s) pose les feuilles, p.node(point,az,i,pos) les fleurs et fruits
function climber(c,p){const{bag,R,PHI,TAU,stem,curveOf}=c,H=R(p.h*.9,p.h*1.05),pts=[];
  for(let i=0;i<=40;i++){const t=i/40,a=t*(p.turns||4)*TAU,r=.04*(1-.3*t);pts.push([.02+Math.cos(a)*r,H*t,Math.sin(a)*r])}
  const cv=curveOf(pts),col=p.stem||['#6a7a48','#8a9a60'];stem(bag,curveOf([[.02,0,0],[.02,H*1.01,0]]),.008,.006,'#6a5a48','#8a7a62',{sides:5,n:8});stem(bag,cv,p.r||.0038,(p.r||.0038)*.55,col[0],col[1],{sides:5,n:80});
  const put1=(q,a,i,t,s)=>{p.leaf(q.x,q.y,q.z,a,s);if(p.tendril&&i%3===1)tendril(c,q.x,q.y,q.z,a+1.3,.09);if(p.node)p.node(q,a,i,t)};
  for(let i=0;i<p.nl;i++){const t=.06+.92*i/(p.nl-1),q=cv.getPointAt(t),a=i*2.4;put1(q,a,i,t,1.08-.3*t)}
  const ns=p.ns??4;for(let k=0;k<ns;k++){const t=.35+.6*k/Math.max(1,ns-1),q=cv.getPointAt(Math.min(1,t)),a=k*2.4+1,L=(p.sl||.45)*R(.75,1.1),
      sh=curveOf([[q.x,q.y,q.z],[q.x+Math.sin(a)*L*.45,q.y+L*.2,q.z+Math.cos(a)*L*.45],[q.x+Math.sin(a)*L*.8,q.y+L*.03,q.z+Math.cos(a)*L*.8],[q.x+Math.sin(a)*L*.92,q.y-L*.28,q.z+Math.cos(a)*L*.92]]);
    stem(bag,sh,(p.r||.0038)*.5,(p.r||.0038)*.25,col[0],col[1],{sides:4,n:20});
    for(let i=0;i<(p.sn??8);i++){const u=.12+.88*i/((p.sn??8)-1),w=sh.getPointAt(u);put1(w,a+(i%2?1.4:-1.4),i+1,.5+.5*u,.95-.3*u)}}
  return cv}
// fabriques de feuilles
const vSimple=(c,o)=>(x,y,z,a,s)=>{const q=c.petiole(x,y,z,a,(o.pet??.025)*s,.006,'#6a8a48','#7a9a54');sl(c,o)(q[0],q[1],q[2],a,.3,s)};
const vPal=(c,o)=>(x,y,z,a,s)=>{const q=c.petiole(x,y,z,a,(o.pet??.05)*s,.01,'#6a8a48','#7a9a54');c.leafAt(c.palmate({n:o.n,sp:o.sp||1.35,sg:o.sg||.3,mn:o.mn??.45,L:o.L*s,cup:.5,crin:.4,nr:5,nf:34,c0:o.c[0],c1:o.c[1],cv:o.vein||'#b0e098',cu:o.under||o.c[1],seed:c.R(0,9)}),q[0],q[1],q[2],a,.3,0,1)};
const vTri=(c,o)=>(x,y,z,a,s)=>{const q=c.petiole(x,y,z,a,(o.pet??.06)*s,.012,'#6a8a48','#7a9a54');palmLeaf(c,q[0],q[1],q[2],a,o.n||3,o.L*s,o.W*s,o.c,{pf:o.pf,tooth:o.tooth,nt:o.nt})};
const vPin=(c,o)=>(x,y,z,a,s)=>c.pinnate(c.bag,x,y,z,a,.25,o.len*s,o.pairs,.3,(sx,sy,sz,az,el,ss)=>sl(c,{L:o.L*ss,W:o.W*ss,pf:o.pf||c.pOvate,tooth:o.tooth,nt:o.nt,c:o.c,nu:6,nv:2})(sx,sy,sz,az,el,1),'#6a8a48','#7a9a54');
// grappe pendante : tige vers le bas, fn(x,y,z,az,j) pose chaque élément
function hang(c,q,a,len,n,fn,col='#7a9a58'){const{bag,stem,curveOf}=c,x=q.x+Math.sin(a)*.03,z=q.z+Math.cos(a)*.03,g=curveOf([[q.x,q.y,q.z],[x,q.y+.008,z],[x+Math.sin(a)*.006,q.y-len*.5,z+Math.cos(a)*.006],[x,q.y-len,z]]);
  stem(bag,g,.0012,.0007,col,col,{sides:3,n:8});for(let j=0;j<n;j++){const p=g.getPointAt(.3+.7*j/Math.max(1,n-1));fn(p.x,p.y,p.z,j*2.4,j)}}
const ber=(c,x,y,z,r,c0,c1)=>c.bag.petal.push(c.at(c.berry(r,c0,c1),x,y-2*r,z));
const peas=(c,len,n,s,col,every=5)=>(q,a,i)=>{if(i%every===2)hang(c,q,a,len,n,(x,y,z,az)=>pea(c,x+Math.sin(az)*.007,y,z+Math.cos(az)*.007,az,1.3,s,col))};
const G=['#2a6a30','#5aa848'],GD=['#16492a','#328040'],GL=['#3f8a30','#78bc54'];

DETAIL.aristoloche_clematite=c=>climber(c,{h:1.5,nl:26,ns:2,leaf:vSimple(c,{L:.065,W:.062,pf:c.pKid,c:GL}),node:(q,a,i)=>{if(i%4===1){bellF(c,q.x+Math.sin(a)*.008,q.y,q.z+Math.cos(a)*.008,a,.022,.004,['#e0d860','#8a6a20'])}else if(i%9===3)ell(c,q.x+Math.sin(a)*.012,q.y-.045,q.z+Math.cos(a)*.012,.012,.042,['#7a9a48','#a8b868'])}});
DETAIL.ayahuasca=c=>climber(c,{h:2.4,nl:22,ns:5,r:.006,leaf:vSimple(c,{L:.13,W:.06,pf:c.pOvate,c:GD,nl:7}),node:(q,a,i)=>{if(i%7===2)hang(c,q,a,.12,14,(x,y,z,az)=>cup(c,x+Math.sin(az)*.012,y,z+Math.cos(az)*.012,az,1.6,.009,['#d8609a','#f4a8c8'],{ns:5}));else if(i%7===5)for(const sg of [-1,1])c.bag.petal.push(c.at(c.put(c.sheet({L:.036,W:.01,pf:c.pLanc,nu:5,nv:2,fold:.2,c0:'#b89858',c1:'#d8c080',cv:'#8a7040',nl:6}),0,0,0,a+sg*.8,-.3,0,1),q.x+Math.sin(a)*.01,q.y-.012,q.z+Math.cos(a)*.01))}});
DETAIL.bryone_dioique=c=>climber(c,{h:2,nl:24,ns:4,tendril:true,leaf:vPal(c,{n:5,L:.075,sg:.28,mn:.35,c:GL}),node:(q,a,i)=>{if(i%5===1)for(let j=0;j<5;j++)star(c,q.x+Math.sin(a+j)*.016,q.y+.008*(j%3),q.z+Math.cos(a+j)*.016,a,.9,.007,['#dce8c0','#f4f8e0'],{n:5,w:.4,nu:2,nv:1,vein:'#6a9a40'});else if(i%5===3)for(let j=0;j<6;j++){const col=[['#c81a14','#f04a2a'],['#c81a14','#f04a2a'],['#e0b818','#f4dc40'],['#4a8a34','#7ab04c']][j%4];ber(c,q.x+Math.sin(a+j*1.3)*.012,q.y-.003*j,q.z+Math.cos(a+j*1.3)*.012,.0045,col[0],col[1])}}});
DETAIL.chondrodendron=c=>climber(c,{h:2.5,nl:18,ns:4,r:.0065,leaf:vSimple(c,{L:.2,W:.17,pf:c.pCord,c:GD,under:'#a8b8a0',pet:.07,nl:7,nu:11,nv:6}),node:(q,a,i)=>{if(i%6===2)hang(c,q,a,.14,16,(x,y,z,az)=>ell(c,x+Math.sin(az)*.015,y-.028,z+Math.cos(az)*.015,.009,.026,['#0e0810','#2a1c34']))}});
DETAIL.clematite_des_haies=c=>climber(c,{h:2.4,nl:22,ns:5,leaf:vPin(c,{len:.13,pairs:2,L:.045,W:.026,tooth:.6,nt:6,c:G}),node:(q,a,i)=>{if(i%4===1)for(let j=0;j<5;j++)star(c,q.x+Math.sin(a+j*1.4)*.035,q.y+.025+.006*(j%2),q.z+Math.cos(a+j*1.4)*.035,a+j,.5,.011,['#ece8cc','#fbf8e8'],{n:4,w:.38,nu:3,nv:2});else if(i%4===3)for(let j=0;j<3;j++){const x=q.x+Math.sin(a+j*2)*.035,y=q.y+.02,z=q.z+Math.cos(a+j*2)*.035;ber(c,x,y,z,.004,'#8a7a50','#b0a070');c.tuft(x,y,z,34,'#c8ccc0','#f4f6f0',.028,1.5,.0004)}}});
DETAIL.concombre_d_ane=c=>{const{R,PHI,at,berry,tuft}=c,leaf=(x,y,z,a,s)=>{const q=c.petiole(x,y,z,a,.04*s,.03,'#8aa068','#9ab078');sl(c,{L:.085*s,W:.07*s,pf:c.pCord,tooth:.45,nt:9,wave:.3,nz:50,mott:.25,c:['#5a8448','#90b470'],under:'#c0ccb0'})(q[0],q[1],q[2],a,.25,1)};
  const st=creep(c,{n:8,len:.42,rise:.06,r0:.0048,r1:.0028,stem:['#8a9a68','#a8b484'],step:.055,opp:false,leaf});
  st.forEach((cv,k)=>{for(let j=0;j<4;j++){const q=cv.getPointAt(.3+.2*j),a=k*2+j*1.6;if(j%2===0)cup(c,q.x+Math.sin(a)*.012,q.y+.03,q.z+Math.cos(a)*.012,a,.4,.015,['#e8d860','#faf0a0'],{ns:8});else{const x=q.x+Math.sin(a)*.025,z=q.z+Math.cos(a)*.025;ell(c,x,q.y+.008,z,.013,.042,['#6a8a58','#a0b880']);tuft(x,q.y+.028,z,30,'#c8d0b0','#e8ecd8',.017,1.5,.0005)}}})};
DETAIL.houblon=c=>climber(c,{h:3,nl:28,ns:5,leaf:vPal(c,{n:5,L:.095,sg:.33,mn:.45,c:G}),node:(q,a,i)=>{if(i%4===1)for(let k=0;k<3;k++){const x=q.x+Math.sin(a+k*2)*.03,z=q.z+Math.cos(a+k*2)*.03,y=q.y-.015*k;c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[x,y,z]]),.0007,.0005,'#8aa458','#a0b868',{sides:3,n:2});
    for(let s=0;s<20;s++){const u=s/19,b=s*2.4,r=.008*Math.sin(Math.PI*(.15+.75*u));c.bag.petal.push(c.at(c.put(c.sheet({L:.014,W:.008,pf:c.pOvate,nu:3,nv:2,fold:.4,droop:.2,c0:'#a8c050',c1:'#d8e488',cv:'#c0d070',nl:1}),Math.sin(b)*r,-u*.042,Math.cos(b)*r,b,-1.05,0,1),x,y,z))}}}});
DETAIL.jasmin_officinal=c=>climber(c,{h:2.2,nl:24,ns:6,leaf:vPin(c,{len:.09,pairs:3,L:.03,W:.014,c:G}),node:(q,a,i)=>{if(i%4===2)for(let j=0;j<5;j++){const x=q.x+Math.sin(a+j*1.5)*.028,y=q.y+.02+.006*(j%2),z=q.z+Math.cos(a+j*1.5)*.028;c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[x,y-.022,z],[x,y,z]]),.0009,.0012,'#c8d8a8','#f4f4ec',{sides:5,n:6});star(c,x,y,z,a,.2,.012,['#f4f4ee','#ffffff'],{n:5,w:.36,nu:3,nv:2,el:.15})}}});
DETAIL.chevrefeuille_du_japon=c=>climber(c,{h:2.2,nl:28,ns:5,leaf:(x,y,z,a)=>{for(const sg of [0,Math.PI])vSimple(c,{L:.055,W:.033,pf:c.pOvate,c:GD,pet:.01})(x,y,z,a+sg,1)},node:(q,a,i)=>{if(i%4===1)for(let j=0;j<2;j++){const col=j?['#e8c838','#f8e070']:['#f4f2e8','#ffffff'];lip(c,q.x+Math.sin(a+j)*.008,q.y+.006,q.z+Math.cos(a+j)*.008,a+j*1.2,.036,col,{tilt:.9,stamens:true,calyx:['#5a8a44','#7aa45c']})}else if(i%7===3)for(let j=0;j<2;j++)ber(c,q.x+Math.sin(a+j*.4)*.012,q.y,q.z+Math.cos(a+j*.4)*.012,.0038,'#08060a','#28202e')}});
DETAIL.chevrefeuille_des_bois=c=>climber(c,{h:2.4,nl:26,ns:5,leaf:(x,y,z,a)=>{for(const sg of [0,Math.PI])vSimple(c,{L:.06,W:.034,pf:c.pOvate,c:['#2f6a40','#5a9a60'],pet:.008})(x,y,z,a+sg,1)},node:(q,a,i)=>{if(i%6===2)for(let j=0;j<12;j++)lip(c,q.x+Math.sin(j*.52)*.006,q.y+.012,q.z+Math.cos(j*.52)*.006,j*.52,.044,['#e8a8a0','#f8ecc0'],{tilt:1.15,lite:true,calyx:['#8a5a58','#a87a70']});else if(i%6===5)for(let j=0;j<9;j++)ber(c,q.x+Math.sin(j*2.4)*.009,q.y+.012+.002*(j%3),q.z+Math.cos(j*2.4)*.009,.0047,'#c8201a','#f4603a')}});
DETAIL.pois_mascate=c=>{const pe=peas(c,.2,14,.024,['#4a1a6a','#8a4aa8'],6);climber(c,{h:2.5,nl:16,ns:4,leaf:vTri(c,{L:.11,W:.066,c:GD}),node:(q,a,i)=>{pe(q,a,i);if(i%6===5)for(let j=0;j<3;j++){const x=q.x+Math.sin(a+j*.7)*.025,z=q.z+Math.cos(a+j*.7)*.025;ell(c,x,q.y-.1,z,.008,.095,['#5a3418','#8a5a30']);c.tuft(x,q.y-.055,z,26,'#c87a30','#e8a050',.012,1.5,.0004)}}})};
const vierge=(c,leaf,h=2.4)=>climber(c,{h,nl:30,ns:6,tendril:true,leaf,node:(q,a,i)=>{if(i%5===2)for(let j=0;j<9;j++){const x=q.x+Math.sin(j*2.4)*.018,y=q.y-.018-.0025*j,z=q.z+Math.cos(j*2.4)*.018;c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[x,y,z]]),.0006,.0004,'#a82a3a','#c84a4a',{sides:3,n:2});ber(c,x,y,z,.0036,'#14183a','#4a5a90')}}});
const autumn=(c)=>c.R(0,1)<.35?['#8a1a14','#d85a1a']:G;
DETAIL.vigne_vierge_a=c=>vierge(c,vTri(c,{n:5,L:.07,W:.032,tooth:.6,nt:9,c:autumn(c)}));
DETAIL.vigne_vierge_de=c=>vierge(c,vTri(c,{n:5,L:.085,W:.035,tooth:.7,nt:8,c:autumn(c),pf:c.pLanc}),2.7);
DETAIL.vigne_vierge_du=c=>vierge(c,vPal(c,{n:3,L:.11,sp:1.1,sg:.42,mn:.45,c:autumn(c),pet:.07}),2.7);
DETAIL.passiflore=c=>climber(c,{h:2.2,nl:24,ns:4,tendril:true,leaf:vPal(c,{n:3,L:.1,sp:1,sg:.3,mn:.25,c:G}),node:(q,a,i)=>{const{bag,put,sheet,pLanc,pLin,TAU,R}=c,x=q.x+Math.sin(a)*.045,z=q.z+Math.cos(a)*.045,y=q.y+.012;
  if(i%8===3){for(let k=0;k<10;k++)bag.petal.push(place(put(sheet({L:.038,W:.01,pf:pLanc,nu:5,nv:2,fold:.2,droop:.15,c0:'#d8c8ec',c1:'#f6f0fc',cv:'#c8b8e0',nl:1}),0,0,0,k*TAU/10,.12,0,1),x,y,z,a,1.1));
    for(let k=0;k<52;k++)bag.petal.push(place(put(sheet({L:.033,W:.0011,pf:pLin,nu:5,nv:1,wave:1,wk:22,droop:.2,c0:'#4a1a6a',c1:'#e0a8e0',cv:'#f8e8f8',nl:1}),0,0,0,k*TAU/52,.45+R(-.08,.08),0,1),x,y,z,a,1.1));
    for(let k=0;k<5;k++)bag.petal.push(place(c.lathe([[.0012,0],[.0026,.002],[.001,.005]],5,()=>[.85,.8,.2]),x,y+.012,z,k*1.26+a,1))}
  else if(i%9===6)ber(c,x,q.y-.01,z,.021,'#c89818','#e8c840')}});
DETAIL.feve_de_calabar=c=>{const pe=peas(c,.2,12,.015,['#6a1a5a','#b0509a'],6);climber(c,{h:2.5,nl:18,ns:4,r:.0055,leaf:vTri(c,{L:.11,W:.062,c:GD}),node:(q,a,i)=>{pe(q,a,i);if(i%8===5)for(let j=0;j<2;j++)ell(c,q.x+Math.sin(a+j)*.03,q.y-.19,q.z+Math.cos(a+j)*.03,.017,.18,['#3a2210','#6a4428'])}})};
DETAIL.poivre_noir=c=>climber(c,{h:2.2,nl:22,ns:5,leaf:vSimple(c,{L:.12,W:.07,pf:c.pOvate,c:GD,nl:5,midv:.9}),node:(q,a,i)=>{if(i%4===2)hang(c,q,a,.12,26,(x,y,z,az,j)=>{const col=[['#3a7a30','#6aac4a'],['#3a7a30','#6aac4a'],['#b8201a','#e85030'],['#14100c','#3a3024']][Math.floor(c.R(0,4))%4];ber(c,x+Math.sin(az)*.0042,y+.004,z+Math.cos(az)*.0042,.0033,col[0],col[1])})}});
DETAIL.salsepareille=c=>climber(c,{h:1.9,nl:28,ns:5,tendril:true,leaf:vSimple(c,{L:.08,W:.058,pf:c.pCord,c:['#143f26','#3a7a44'],mott:.6,nz:110,tooth:.3,nt:14}),node:(q,a,i)=>{thorn(c,q.x,q.y,q.z,a+2,.008);if(i%5===2){const x=q.x+Math.sin(a)*.025,z=q.z+Math.cos(a)*.025;c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[x,q.y+.005,z]]),.0008,.0006,'#6a8a48','#8aa460',{sides:3,n:2});for(let j=0;j<12;j++){const y=1-2*(j+.5)/12,r=Math.sqrt(1-y*y),b=j*2.4;ber(c,x+Math.cos(b)*r*.011,q.y+y*.011,z+Math.sin(b)*r*.011,.0038,j%3?'#b81a14':'#14080a',j%3?'#e8402a':'#3a2028')}}}});
DETAIL.douce_amere=c=>climber(c,{h:1.6,nl:20,ns:6,turns:2,leaf:(x,y,z,a,s)=>{const q=c.petiole(x,y,z,a,.022,.006,'#5a7a44','#6a8a50'),f=sl(c,{L:.075,W:.042,pf:c.pOvate,c:G});f(q[0],q[1],q[2],a,.3,s);for(const sg of [-1,1])f(q[0],q[1],q[2],a+sg*1.15,.2,s*.38)},node:(q,a,i)=>{if(i%4===1)for(let j=0;j<7;j++){const x=q.x+Math.sin(a)*.03+Math.sin(j*2.4)*.022,y=q.y+.02-.006*j,z=q.z+Math.cos(a)*.03+Math.cos(j*2.4)*.022;star(c,x,y,z,a,.8,.0085,['#5a2a9a','#8a58c8'],{n:5,w:.34,el:-.45,nu:3,nv:2});c.bag.petal.push(c.at(c.lathe([[.0018,0],[.0006,.007]],5,()=>[.95,.8,.1]),x,y,z))}else if(i%4===3)for(let j=0;j<7;j++){const col=[['#c81a14','#f04a2a'],['#c81a14','#f04a2a'],['#e0a818','#f4d040'],['#4a8a34','#7ab04c']][j%4];ell(c,q.x+Math.sin(a)*.022+Math.sin(j*2.4)*.012,q.y-.018-.004*j,q.z+Math.cos(a)*.022+Math.cos(j*2.4)*.012,.0048,.012,col)}}});
DETAIL.curare=c=>climber(c,{h:2.6,nl:22,ns:5,r:.0065,leaf:vSimple(c,{L:.15,W:.07,pf:c.pOvate,c:GD,nl:4,midv:.9}),node:(q,a,i)=>{if(i%8===2)hang(c,q,a,.08,12,(x,y,z,az)=>star(c,x+Math.sin(az)*.012,y,z+Math.cos(az)*.012,az,1,.005,['#e4e8c8','#f8fae4'],{n:5,w:.4,nu:2,nv:1}));else if(i%8===5)for(let j=0;j<5;j++)ell(c,q.x+Math.sin(a+j*1.3)*.022,q.y-.04-.007*j,q.z+Math.cos(a+j*1.3)*.022,.012,.03,['#0c080c','#241a2c'])}});
DETAIL.tamier_commun=c=>climber(c,{h:2,nl:28,ns:5,leaf:vSimple(c,{L:.085,W:.064,pf:c.pCord,c:GL,pet:.045,nl:7}),node:(q,a,i)=>{if(i%4===2)hang(c,q,a,.11,14,(x,y,z,az)=>ber(c,x+Math.sin(az)*.009,y,z+Math.cos(az)*.009,.0055,'#c40e0e','#f83a24'))}});
DETAIL.sumac_veneneux=c=>climber(c,{h:1.9,nl:24,ns:5,leaf:vTri(c,{L:.085,W:.048,tooth:.3,nt:5,c:c.R(0,1)<.3?['#8a2a14','#c8601a']:G,pet:.07}),node:(q,a,i)=>{if(i%5===2)hang(c,q,a,.07,16,(x,y,z,az)=>ber(c,x+Math.sin(az)*.009,y,z+Math.cos(az)*.009,.0029,'#d8d4a8','#f4f0d0'))}});
DETAIL.capucine=c=>{const{R,PHI,bag}=c,hues=[['#e86a08','#fca028'],['#e8b808','#fcdc40'],['#c42008','#f05a20']];
  const leaf=(x,y,z,a,s)=>{const q=c.petiole(x,y,z,a,.08*s,.075,'#8ab060','#9ac070');for(const sg of [0,Math.PI])c.leafAt(c.sheet({L:.036*s,W:.07*s,pf:c.pKid,nu:8,nv:8,fold:.04,droop:.12,wave:.12,wk:6,nl:7,latv:.6,c0:'#3a8a44',c1:'#6abc5c',cv:'#cceeb8',cu:'#a8d098',seed:R(0,9)}),q[0],q[1],q[2],a+sg,.02,0,1)};
  const st=creep(c,{n:8,len:.4,rise:.07,arch:true,r0:.0036,r1:.0022,stem:['#90b060','#a8c478'],step:.05,opp:false,leaf});
  st.forEach((cv,k)=>{for(let j=0;j<3;j++){const q=cv.getPointAt(.3+.3*j),a=k*2.2+j*1.7,col=hues[(k+j)%3],x=q.x+Math.sin(a)*.03,z=q.z+Math.cos(a)*.03,y=q.y+.11;c.stem(bag,c.curveOf([[q.x,q.y,q.z],[x,y-.03,z],[x,y,z]]),.0014,.001,'#a8c068','#c0d080',{sides:4,n:6});
    cup(c,x,y,z,a,.55,.033,col,{rings:[[5,1,.5]],ns:8,vein:'#8a1a08'});c.stem(bag,c.curveOf([[x,y,z],[x-Math.sin(a)*.016,y-.014,z-Math.cos(a)*.016],[x-Math.sin(a)*.026,y-.03,z-Math.cos(a)*.026]]),.0035,.0005,col[0],col[1],{sides:5,n:6})}})};
DETAIL.tylophora=c=>climber(c,{h:1.7,nl:24,ns:5,r:.0026,leaf:(x,y,z,a)=>{for(const sg of [0,Math.PI])vSimple(c,{L:.075,W:.045,pf:c.pOvate,c:GD,pet:.012})(x,y,z,a+sg,1)},node:(q,a,i)=>{if(i%4===2)for(let j=0;j<8;j++){const x=q.x+Math.sin(a)*.025+Math.sin(j*2.4)*.018,y=q.y+.012+.004*(j%3),z=q.z+Math.cos(a)*.025+Math.cos(j*2.4)*.018;c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[x,y,z]]),.0005,.0004,'#8a6a60','#a88078',{sides:3,n:2});star(c,x,y,z,a,.3,.0062,['#a84880','#d890b8'],{n:5,w:.42,nu:2,nv:1})}else if(i%8===5)for(const sg of [-1,1]){const g=c.curveOf([[q.x,q.y,q.z],[q.x+Math.sin(a+sg*.8)*.04,q.y-.01,q.z+Math.cos(a+sg*.8)*.04],[q.x+Math.sin(a+sg*.9)*.085,q.y-.035,q.z+Math.cos(a+sg*.9)*.085]]);c.stem(c.bag,g,.006,.0006,'#8a7a50','#b0a070',{sides:6,n:10,swell:0})}}});
DETAIL.griffe_du_chat=c=>climber(c,{h:2.5,nl:22,ns:5,r:.006,leaf:(x,y,z,a)=>{for(const sg of [0,Math.PI])vSimple(c,{L:.085,W:.045,pf:c.pOvate,c:GD,pet:.012})(x,y,z,a+sg,1)},node:(q,a,i)=>{for(const sg of [-1,1])c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[q.x+Math.sin(a+1.57*sg)*.018,q.y+.004,q.z+Math.cos(a+1.57*sg)*.018],[q.x+Math.sin(a+1.57*sg)*.024,q.y-.011,q.z+Math.cos(a+1.57*sg)*.024],[q.x+Math.sin(a+1.57*sg)*.014,q.y-.016,q.z+Math.cos(a+1.57*sg)*.014]]),.0022,.0004,'#7a5030','#a87848',{sides:4,n:8});
  if(i%5===2)for(let j=0;j<3;j++){const x=q.x+Math.sin(a+j*2)*.04,y=q.y+.03-.008*j,z=q.z+Math.cos(a+j*2)*.04;c.stem(c.bag,c.curveOf([[q.x,q.y,q.z],[x,y,z]]),.0008,.0006,'#7a8a48','#9aa860',{sides:3,n:3});knob(c,x,y,z,.01,['#d8b828','#f4e470'],{h:1.3});c.tuft(x,y+.005,z,28,'#e8d860','#fff4a0',.008,1.5,.0004)}}});
DETAIL.guarana=c=>climber(c,{h:2.1,nl:18,ns:5,tendril:true,leaf:vPin(c,{len:.19,pairs:2,L:.09,W:.046,tooth:.25,nt:8,c:GD}),node:(q,a,i)=>{if(i%5===2)hang(c,q,a,.14,18,(x,y,z,az,j)=>{const px=x+Math.sin(az)*.014,pz=z+Math.cos(az)*.014;ber(c,px,y,pz,.008,'#c01810','#f04828');if(j%2)ber(c,px+Math.sin(az)*.007,y-.002,pz+Math.cos(az)*.007,.0042,'#f4f2e8','#ffffff'),ber(c,px+Math.sin(az)*.011,y-.0035,pz+Math.cos(az)*.011,.0022,'#060404','#1a100c')})}});
DETAIL.philodendron=c=>climber(c,{h:1.8,nl:14,ns:3,r:.0075,sn:5,stem:['#3a6a30','#5a8a40'],leaf:vPal(c,{n:7,L:.17,sp:2.1,sg:.24,mn:.55,c:['#0f4a24','#2f8a3a'],pet:.13,vein:'#90d880'}),node:(q,a,i)=>{if(i===7){const x=q.x+Math.sin(a)*.05,z=q.z+Math.cos(a)*.05;c.bag.petal.push(place(c.put(c.sheet({L:.14,W:.038,pf:c.pLanc,nu:10,nv:5,fold:.85,droop:.05,c0:'#b8d090',c1:'#f0f4d8',cv:'#c8d8a0',nl:4}),0,0,0,0,1.45,0,1),x,q.y,z,a,.1));c.bag.petal.push(c.at(c.lathe([[.005,0],[.008,.06],[.0005,.1]],7,()=>[.92,.88,.62]),x,q.y+.01,z))}}});
DETAIL.abrus=c=>{const pe=peas(c,.06,10,.008,['#b85898','#e8a0c8'],6);climber(c,{h:1.8,nl:22,ns:5,r:.0028,leaf:vPin(c,{len:.09,pairs:9,L:.016,W:.0065,c:GL}),node:(q,a,i)=>{pe(q,a,i);if(i%6===5)for(let k=0;k<3;k++){const x=q.x+Math.sin(a+k)*.028,y=q.y-.012*k,z=q.z+Math.cos(a+k)*.028;for(const sg of [-1,1])c.bag.petal.push(c.at(c.put(c.sheet({L:.038,W:.009,pf:c.pLanc,nu:5,nv:2,fold:.7,c0:'#8a6a40',c1:'#b89868',cv:'#6a5030',nl:1}),sg*.004,0,0,a,-1.2,sg*.5,1),x,y,z));for(let s=0;s<4;s++){const sy=y-.006-.008*s;ber(c,x,sy,z+.004,.0036,'#c80c08','#f83018');ber(c,x,sy+.0006,z+.0068,.0017,'#040202','#140c08')}}}})};
DETAIL.glycine_tubereuse=c=>{const pe=peas(c,.1,18,.012,['#6a3040','#b87a98'],5);climber(c,{h:2.2,nl:24,ns:5,r:.0026,leaf:vPin(c,{len:.14,pairs:3,L:.05,W:.026,c:G}),node:pe})};
DETAIL.bignone_a_vrilles=c=>climber(c,{h:2.5,nl:20,ns:6,leaf:vPin(c,{len:.19,pairs:4,L:.055,W:.028,tooth:.7,nt:7,c:G}),node:(q,a,i)=>{if(i%5===3)for(let j=0;j<6;j++){const az=a+(j-2.5)*.55,x=q.x+Math.sin(az)*.03,y=q.y+.012*(j%2),z=q.z+Math.cos(az)*.03;bag1(c,x,y,z,az)}}});
// trompette orange-rouge à 5 lobes (bignone)
function bag1(c,x,y,z,az){const{bag,lathe,rgb,mix3,put,sheet,pOv,TAU}=c,parts=[lathe([[.004,0],[.006,.022],[.01,.05],[.016,.064]],9,i=>{const q=mix3(rgb('#d85a10'),rgb('#f08a28'),Math.min(1,i.y/.064));return[q[0],q[1],q[2]]})];
  for(let k=0;k<5;k++)parts.push(put(sheet({L:.022,W:.019,pf:pOv,nu:4,nv:3,fold:.2,droop:.35,c0:'#d42a0c',c1:'#f05a20',cv:'#a81808',nl:4}),Math.sin(k*TAU/5)*.014,.062,Math.cos(k*TAU/5)*.014,k*TAU/5,.3,0,1));
  for(const g of parts)bag.petal.push(place(g,x,y,z,az,1.15))}

// ================================================================ lot 12 : arbustes (première moitié)
const at3=(u,a,d,dy=0)=>[u.x+Math.sin(a)*d,u.y+dy,u.z+Math.cos(a)*d];
// plusieurs feuilles en verticille ou en faisceau autour d'un nœud
const whorlLeaf=(f,n,el=.45)=>(x,y,z,a,e,s)=>{for(let m=0;m<n;m++)f(x,y,z,a+m*Math.PI*2/n,el,s)};
// grappe ou corymbe au bout d'un rameau : fn(x,y,z,az) pose chaque fleur ou fruit
const spray=(e,n,r,h,fn)=>{for(let f=0;f<n;f++){const a=f*2.39996,rr=r*Math.sqrt((f+.5)/n);fn(e.x+Math.sin(a)*rr,e.y+h*(1-f/n),e.z+Math.cos(a)*rr,a)}};
const pod=(c,x,y,z,az,L,W,col)=>c.bag.petal.push(c.at(c.put(c.sheet({L,W,pf:c.pLanc,nu:7,nv:2,fold:.5,droop:.25,c0:col[0],c1:col[1],cv:col[0],nl:3}),0,0,0,az,-1.1,0,1),x,y,z));

DETAIL.verveine_citronnelle=c=>{const lf=lfn(c,{L:.085,r:.17,pf:c.pLanc,nz:45,c:['#4a9434','#86c858'],vein:'#bce498'});shrub(c,{h:1.5,ns:5,nb:5,nl:6,rad:.007,bark:['#8a7a5a','#8a9a60'],Lb:.3,leaf:whorlLeaf(lf,3,.6),
  tip:(e)=>{spray(e,26,.035,.07,(x,y,z,a)=>star(c,x,y,z,a,.8,.0042,['#d8ccee','#f8f4fc'],{n:4,w:.5,nu:2,nv:1}))}})};
DETAIL.rooibos=c=>{const nd=(x,y,z,a)=>{for(let m=0;m<6;m++)c.leafAt(c.sheet({L:.034,W:.0011,pf:c.pLin,nu:3,nv:1,c0:'#3a7a30',c1:'#8ac050',nl:1,seed:m}),x,y,z,a+m*1.05,.5+.15*(m%3),0,1)};
  shrub(c,{h:1.25,ns:7,nb:5,nl:9,rad:.006,bark:['#8a3a24','#a85a34'],Lb:.34,rise:.55,leaf:nd,node:(u,a,i)=>{if(i%3===1){const p=at3(u,a,.008,.006);pea(c,...p,a,.9,.009,['#e8b800','#fce030'])}else if(i===6){const p=at3(u,a,.008);pod(c,...p,a,.012,.002,['#8a7a40','#b8a860'])}}})};
DETAIL.aucuba_du_japon=c=>shrub(c,{h:1.6,ns:5,nb:4,nl:6,rad:.011,bark:['#3a6a2a','#5a8a3a'],opp:true,Lb:.26,leaf:lfn(c,{L:.16,r:.42,pf:c.pOvate,tooth:.3,nt:8,mott:.85,nz:34,c:['#14542a','#2f8038'],vein:'#e8d848',nu:10,nv:5}),
  node:(u,a,i)=>{if(i===3)for(let j=0;j<6;j++){const p=at3(u,a+j*1.05,.014,-.026-.004*j);ell(c,...p,.0065,.018,['#b81008','#f8341a'])}}});
DETAIL.ipeca=c=>shrub(c,{h:.5,ns:5,nb:3,nl:5,rad:.0042,bark:['#6a5a3a','#6a8a48'],opp:true,Lb:.3,rise:.6,leaf:lfn(c,{L:.09,r:.42,pf:c.pOvate,c:['#14522a','#2c7c3c'],vein:'#80c488'}),
  tip:(e,a,b)=>{if(b%3===2)spray(e,10,.014,.006,(x,y,z)=>ber(c,x,y+.008,z,.0046,'#2a0a34','#6a2a78'));else spray(e,18,.016,.01,(x,y,z,aa)=>{bellF(c,x,y+.012,z,aa,-.001,.001,['#ffffff','#ffffff']);star(c,x,y+.008,z,aa,.3,.0052,['#f2f2ee','#ffffff'],{n:5,w:.4,nu:2,nv:1})})}});
DETAIL.corroyere_a_feuilles=c=>shrub(c,{h:1.6,ns:6,nb:5,nl:7,rad:.008,bark:['#7a6a5a','#9a8a74'],opp:true,Lb:.3,rise:.3,sides:4,leaf:lfn(c,{L:.042,r:.55,pf:c.pOvate,nl:3,latv:.2,midv:1,c:['#1f5a2a','#3f8a3c'],vein:'#b8e0a0'}),
  node:(u,a,i,t,k,b)=>{if(i===3&&(k+b)%2===0)hang(c,u,a,.055,9,(x,y,z)=>{for(let q=0;q<4;q++)ber(c,x+Math.sin(q*1.6)*.0038,y+.002*q,z+Math.cos(q*1.6)*.0038,.0028,'#08050a','#2c2038')})}});
DETAIL.genet_a_balais=c=>shrub(c,{h:1.6,ns:9,nb:6,nl:8,rad:.0055,bark:['#2a6a24','#4a9434'],sides:5,Lb:.36,rise:1.1,lean:.3,leaf:(x,y,z,a,e,s)=>{if(c.R(0,1)<.4)palmLeaf(c,x,y,z,a,3,.014*s,.006*s,['#2f7a30','#62ac4a'])},
  node:(u,a,i)=>{if(i%2===0){const p=at3(u,a,.012,.005);pea(c,...p,a,1.1,.023,['#e8b400','#ffdc18'])}else if(i===5){const p=at3(u,a,.008);pod(c,...p,a,.045,.0055,['#120c08','#3a2a18'])}}});
DETAIL.bois_joli=c=>{const lf=lfn(c,{L:.065,r:.24,pf:c.pLanc,c:['#4a8a5a','#86bc86'],vein:'#c0e0b8'});shrub(c,{h:1,ns:5,nb:4,nl:11,rad:.0075,bark:['#8a7a64','#a89a80'],Lb:.3,rise:.75,bare:true,leaf:lf,
  node:(u,a,i,t,k)=>{if(i>0&&i<9)for(let j=0;j<3;j++){const p=at3(u,a+j*2.1,.007,.002*j);if(k<3){star(c,...p,a+j*2.1,1.3,.0075,['#a81a66','#e0569c'],{n:4,w:.55,nu:3,nv:2,el:.15})}else if(i%2)ber(c,p[0],p[1],p[2],.0048,'#b8100c','#f8381c')}},
  tip:(e)=>{for(let j=0;j<9;j++)lf(e.x,e.y,e.z,j*2.4,.8,.85)}})};
DETAIL.eleutherocoque=c=>shrub(c,{h:2,ns:5,nb:5,nl:5,rad:.01,bark:['#8a7a5a','#a09470'],Lb:.3,rise:.6,leaf:(x,y,z,a,e,s)=>{const q=c.petiole(x,y,z,a,.07*s,.02,'#8a6a50','#6a8a48');palmLeaf(c,q[0],q[1],q[2],a,5,.085*s,.038*s,['#1f6a2c','#4a9c40'],{tooth:.6,nt:11})},
  node:(u,a)=>{thorn(c,u.x,u.y,u.z,a+1,.008);thorn(c,u.x,u.y-.01,u.z,a+3,.008)},tip:(e,a,b)=>{const y=e.y+.06;c.stem(c.bag,c.curveOf([[e.x,e.y,e.z],[e.x,y,e.z]]),.0016,.0012,'#7a8a50','#8a9a60',{sides:4,n:3});for(let f=0;f<34;f++){const u=1-2*(f+.5)/34,r=Math.sqrt(1-u*u),g=f*2.4,px=e.x+Math.cos(g)*r*.028,py=y+u*.028,pz=e.z+Math.sin(g)*r*.028;c.stem(c.bag,c.curveOf([[e.x,y,e.z],[px,py,pz]]),.0004,.0003,'#8a9a60','#a0aa74',{sides:3,n:2});if(b%2)ber(c,px,py+.004,pz,.0048,'#08060c','#2a2438');else star(c,px,py,pz,g,1,.0042,['#b890c0','#e8e0a8'],{n:5,w:.35,nu:2,nv:1})}}});
DETAIL.ephedra_a_chatons=c=>{const{bag,R,PHI,stem,curveOf,axis}=c;for(let k=0;k<26;k++){const a=k*PHI,H=R(.2,.5),cv=curveOf(axis(H,.5,a,.4));stem(bag,cv,.0022,.001,'#4a7a3c','#86b060',{sides:5,nodes:9,swell:.45,n:18});
  for(let i=1;i<8;i++){const q=cv.getPointAt(i/8);for(const sg of [0,Math.PI])bag.petal.push(c.at(c.put(c.sheet({L:.005,W:.0019,pf:c.pLanc,nu:2,nv:1,c0:'#7a6a48',c1:'#a89868',nl:1}),0,0,0,sg+i*1.57,.9,0,1),q.x,q.y,q.z));
    if(i>4&&k%2===0)for(const sg of [-1,1])ber(c,q.x+sg*.0036,q.y+.006,q.z,.0038,'#c01408','#f84420')}}};
DETAIL.coca=c=>shrub(c,{h:1.5,ns:4,nb:6,nl:10,rad:.008,bark:['#7a4a34','#9a6a48'],Lb:.3,rise:.6,leaf:lfn(c,{L:.062,r:.46,pf:c.pOvate,nl:3,latv:.25,midv:1,c:['#2f7a2c','#68b448'],vein:'#b8e488'}),
  node:(u,a,i)=>{if(i%4===1){const p=at3(u,a,.007);star(c,...p,a,1.2,.0052,['#eceeda','#fdfdf2'],{n:5,w:.45,nu:2,nv:1})}else if(i%5===3){const p=at3(u,a,.008,-.014);ell(c,...p,.0048,.011,['#b81408','#f8441c'])}}});
DETAIL.fusain_d_europe=c=>shrub(c,{h:2.1,ns:4,nb:6,nl:6,rad:.012,bark:['#5a7a4a','#7a9460'],opp:true,Lb:.29,sides:4,leaf:lfn(c,{L:.08,r:.34,pf:c.pLanc,tooth:.2,nt:22,c:c.R(0,1)<.5?['#8a2a30','#c8605a']:['#2a6a30','#5aa048'],vein:'#c0dca0'}),
  node:(u,a,i)=>{if(i%2===1&&i<5)hang(c,u,a,.035,3,(x,y,z,aa)=>{const px=x+Math.sin(aa)*.012,pz=z+Math.cos(aa)*.012;for(let q=0;q<4;q++)ber(c,px+Math.sin(q*1.57)*.005,y,pz+Math.cos(q*1.57)*.005,.0055,'#d8407a','#f880a8');ber(c,px,y-.009,pz,.0036,'#e85a08','#fc9020')})}});
DETAIL.bourdaine=c=>shrub(c,{h:2.3,ns:4,nb:6,nl:8,rad:.01,bark:['#4a3a34','#6a5a48'],Lb:.3,rise:.5,leaf:lfn(c,{L:.065,r:.54,pf:c.pOvate,nl:9,latv:.8,c:['#2a7030','#56a446'],vein:'#b0dc90'}),
  node:(u,a,i)=>{if(i%3===1)for(let j=0;j<3;j++){const p=at3(u,a+j*1.4,.01,-.002*j),col=[['#c01810','#f04828'],['#10080c','#34222c'],['#10080c','#34222c'],['#6a9a34','#a0c458']][(i+j)%4];ber(c,...p,.0047,...col)}else if(i%5===2){const p=at3(u,a,.005);star(c,...p,a,1.1,.0038,['#d8e4b8','#f0f4dc'],{n:5,w:.45,nu:2,nv:1})}}});
DETAIL.genet_des_teinturiers=c=>shrub(c,{h:.55,ns:9,nb:3,nl:9,rad:.0028,bark:['#4a7a34','#6a9a44'],Lb:.42,rise:1.2,lean:.55,leaf:lfn(c,{L:.02,r:.24,pf:c.pLanc,nu:4,nv:2,c:['#2a6a30','#58a044']}),
  tip:(e,a)=>{for(let j=0;j<8;j++){const aa=j*2.4;pea(c,e.x+Math.sin(aa)*.006,e.y+.008*j,e.z+Math.cos(aa)*.006,aa,1.1,.012*(1-.03*j),['#e8b400','#ffdc18'])}}});
DETAIL.cotonnier_herbace=c=>shrub(c,{h:.9,ns:4,nb:4,nl:4,rad:.0065,bark:['#6a3a30','#7a8a48'],Lb:.34,rise:.6,leaf:vPal(c,{n:5,L:.085,sp:1.6,sg:.3,mn:.55,c:['#2f7430','#5ca844'],pet:.06}),
  node:(u,a,i,t,k,b)=>{if(i!==2)return;const p=at3(u,a,.035,.015),m=(k+b)%3;if(m===0){cup(c,...p,a,.45,.038,['#f0dc88','#fcf4c8'],{rings:[[5,1,.8]],vein:'#8a1a40',stc:['#7a1a40','#d8b848'],ns:18})}else if(m===1){for(let q=0;q<4;q++){const x=p[0]+Math.sin(q*1.57)*.012,z=p[2]+Math.cos(q*1.57)*.012;knob(c,x,p[1],z,.015,['#e4e2da','#ffffff'],{h:1.5});c.tuft(x,p[1]+.01,z,50,'#f4f2ec','#ffffff',.012,1.5,.0005)}for(let q=0;q<4;q++)pod(c,p[0],p[1],p[2],q*1.57+.8,.028,.01,['#5a3a20','#8a6434'])}else ell(c,p[0],p[1]-.015,p[2],.013,.036,['#5a7a34','#8aa84c'])}});
DETAIL.hamamelis_de_virginie=c=>shrub(c,{h:2,ns:5,nb:6,nl:7,rad:.012,bark:['#6a5a4a','#8a7a66'],Lb:.33,rise:.5,leaf:(x,y,z,a,e,s)=>{if(c.R(0,1)<.4)lfn(c,{L:.1,r:.68,pf:c.pOvate,tooth:.35,nt:7,nl:7,latv:.7,c:['#a88a10','#d8b828'],vein:'#e8d870'})(x,y,z,a,e,s)},
  node:(u,a,i)=>{if(i%2===0)for(let j=0;j<3;j++){const p=at3(u,a+j*1.9,.008,.003*j);for(let q=0;q<4;q++)c.bag.petal.push(c.at(c.put(c.sheet({L:.019,W:.0014,pf:c.pLin,nu:6,nv:1,wave:1,wk:16,droop:.5,c0:'#c87800',c1:'#ffd818',nl:1}),0,0,0,q*1.57+j,.25,0,1),...p));ber(c,p[0],p[1]+.003,p[2],.0028,'#7a2a18','#b85028')}}});
DETAIL.millepertuis_androseme=c=>shrub(c,{h:.75,ns:8,nb:3,nl:5,rad:.0042,bark:['#8a4a34','#a86a44'],opp:true,Lb:.34,rise:.8,leaf:lfn(c,{L:.085,r:.55,pf:c.pOvate,c:['#2a6a30','#5aa444'],vein:'#b0dc90'}),
  tip:(e,a,b,k)=>{spray(e,5,.028,.012,(x,y,z,aa)=>{if((b+k)%2){ber(c,x,y+.012,z,.0062,...(aa%2<1?['#b8201a','#e8582c']:['#14060c','#3a1a2a']))}else{cup(c,x,y+.008,z,0,.15,.012,['#eeb800','#ffdc28'],{stamens:false});c.tuft(x,y+.01,z,36,'#e8a800','#ffd840',.014,1.0,.0004)}})}});
DETAIL.troene_commun=c=>shrub(c,{h:2,ns:6,nb:6,nl:8,rad:.0085,bark:['#7a7260','#8a8a6a'],opp:true,Lb:.28,leaf:lfn(c,{L:.048,r:.34,pf:c.pLanc,c:['#14482a','#2e7438'],vein:'#78b478'}),
  tip:(e,a,b,k)=>{spray(e,24,.022,.05,(x,y,z,aa)=>{if((b+k)%3===0)ber(c,x,y+.008,z,.0042,'#06040c','#24243c');else star(c,x,y,z,aa,.8,.0044,['#eeeedc','#ffffff'],{n:4,w:.45,nu:2,nv:1})})}});
DETAIL.lomatia_tinctoria=c=>shrub(c,{h:1.3,ns:4,nb:4,nl:3,rad:.0075,bark:['#6a4a30','#8a6a44'],Lb:.3,rise:.7,leaf:(x,y,z,a,e,s)=>bip(c,x,y,z,a,.35,.13*s,{n1:3,n2:2,L2:.34,leaflet:(px,py,pz,az,el)=>c.leafAt(c.sheet({L:.022,W:.0042,pf:c.pLanc,nu:4,nv:2,tooth:.4,nt:4,c0:'#144a24',c1:'#33783a',nl:1}),px,py,pz,az,el,0,1),c0:'#4a6a34',c1:'#3a5a2c'}),
  tip:(e,a,b)=>{spray(e,18,.018,.09,(x,y,z,aa)=>{if(b%3===2)ell(c,x,y,z,.0042,.022,['#4a2e14','#8a6030']);else star(c,x,y,z,aa,1.1,.0075,['#e8e4b4','#fbf8e0'],{n:4,w:.18,nu:3,nv:1,el:-.3})})}});
DETAIL.chevrefeuille_des_haies=c=>shrub(c,{h:1.5,ns:6,nb:5,nl:7,rad:.007,bark:['#8a8270','#a8a08c'],opp:true,Lb:.33,rise:.4,leaf:lfn(c,{L:.048,r:.58,pf:c.pOvate,nz:60,c:['#507c54','#86ae80'],vein:'#c0d8b8'}),
  node:(u,a,i,t,k)=>{if(i%2===1)for(const sg of [-1,1]){const p=at3(u,a+sg*.35,.016,.006);if(k%2)ber(c,p[0],p[1],p[2],.0044,'#b81008','#f8341c');else lip(c,...p,a+sg*.35,.015,['#ece4b0','#fbf8e4'],{tilt:1,lite:true,stamens:true})}}});
DETAIL.mahonia_faux_houx=c=>shrub(c,{h:1.3,ns:7,nb:3,nl:4,rad:.008,bark:['#8a6a44','#a8885c'],Lb:.24,rise:.8,leaf:(x,y,z,a,e,s)=>c.pinnate(c.bag,x,y,z,a,.3,.17*s,3,.2,(px,py,pz,az,el,ss)=>c.leafAt(c.sheet({L:.055*ss,W:.03*ss,pf:c.pOvate,nu:12,nv:3,tooth:.85,nt:6,wave:.3,wk:11,c0:c.R(0,1)<.12?'#7a2414':'#0f3f22',c1:c.R(0,1)<.12?'#b8502a':'#2a6c34',cv:'#78b070',nl:5,seed:c.R(0,9)}),px,py,pz,az,el,0,1),'#8a4a30','#7a5a38'),
  tip:(e,a,b)=>{for(let s=0;s<3;s++){const az=s*2.1+a,end={x:e.x+Math.sin(az)*.04,y:e.y+.07,z:e.z+Math.cos(az)*.04};c.stem(c.bag,c.curveOf([[e.x,e.y,e.z],[end.x,end.y,end.z]]),.0012,.0008,'#8aa050','#a8b860',{sides:3,n:4});for(let j=0;j<7;j++){const u=.25+.75*j/6,x=e.x+(end.x-e.x)*u+Math.sin(j*2.4)*.008,y=e.y+(end.y-e.y)*u,z=e.z+(end.z-e.z)*u+Math.cos(j*2.4)*.008;if(b%3===2)ber(c,x,y,z,.0048,'#101434','#56689a');else cup(c,x,y,z,j*2.4,1,.0055,['#eeba00','#ffe030'],{rings:[[6,1,.8]],stamens:false,nu:2,nv:1})}}}});
DETAIL.geranium_rosat=c=>shrub(c,{h:.65,ns:7,nb:3,nl:5,rad:.0048,bark:['#7a7a50','#8aa460'],Lb:.34,rise:.7,leaf:vPal(c,{n:7,L:.052,sp:2.1,sg:.17,mn:.42,c:['#4a9440','#8cc86c'],pet:.04,vein:'#c0e8a8'}),
  tip:(e,a,b)=>{if(b%2)return;const y=e.y+.055;c.stem(c.bag,c.curveOf([[e.x,e.y,e.z],[e.x,y,e.z]]),.0014,.001,'#8a9a5a','#a0a86a',{sides:4,n:3});for(let f=0;f<7;f++){const aa=f*.9,x=e.x+Math.sin(aa)*.018,z=e.z+Math.cos(aa)*.018,py=y+.014+.003*(f%3);c.stem(c.bag,c.curveOf([[e.x,y,e.z],[x,py,z]]),.0006,.0005,'#8a7a5a','#a08a68',{sides:3,n:2});cup(c,x,py,z,aa,.9,.0105,['#d8468a','#f8a0c4'],{rings:[[5,1,.35]],vein:'#8a1a58',ns:5,w:.6})}}});
