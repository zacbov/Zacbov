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
