import { PJM, PJ_IDS } from './plantes-json.js';
import { DETAIL } from './detail.js';
import * as THREE from 'three/webgpu';
import { vertexColor, positionLocal, time, vec3, sin, cos, float } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, lerp, sstep, mulberry32, noise3, fbm3, mix3, toLin, tubeGeo, lathe, placed, finish, colorize } from './especes.js';

// Plantes herbacées réalistes, construites comme les champignons : géométrie paramétrique + couleurs par sommet
// (dégradés base→pointe, nervures, marbrures, revers plus clair, bords foncés). Unités : mètres.
const rgb=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const pOv=u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.75)),.85),pLin=u=>Math.min(1,u*9,(1-u)*5),pOvate=u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.6)),.7),pKid=u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.45)),.8),pSword=u=>Math.min(1,u*7)*Math.pow(1-u,.6),pPet=u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.7)),.6);

// limbe à deux faces : nervure centrale, nervures latérales, parallèles, dents, ondulation, échancrure, zonage
function sheet(o){const nu=o.nu||12,nv=o.nv||6,pf=o.pf||pOv,fo=o.fold??.18,dr=o.droop??.14,P=[],Cl=[],I=[],s0=o.seed||0,c0=rgb(o.c0),c1=rgb(o.c1||o.c0),cv=rgb(o.cv||o.c1||o.c0),cu=rgb(o.cu||o.c0);
  for(let s=0;s<2;s++){const b0=P.length/3;
    for(let i=0;i<=nu;i++){const u=i/nu,p=pf(u);
      for(let j=0;j<=nv;j++){const v=j/nv*2-1,av=Math.abs(v),w=o.W*p*(1+(o.tooth||0)*(((u*(o.nt||14))%1)-.5)),a=(o.twist||0)*u,x=v*w+(o.asym||0)*w*u;
        const z=av*w*fo-dr*o.L*u*u+(o.wave||0)*o.W*Math.sin(u*(o.wk||11)+v*2)*av*p,y=u*o.L*(1-.1*dr*u)*(1-(o.notch||0)*sstep(.78,1,u)*Math.exp(-((v*3)**2)));
        P.push(x*Math.cos(a),y,z+x*Math.sin(a)-s*.0012);
        const mid=1-sstep(0,.08,av),lat=Math.pow(Math.abs(Math.sin((u*(o.nl||7)-av*.9)*Math.PI)),10)*sstep(.06,.3,av)*(1-sstep(.8,1,av)),par=o.par?Math.pow(Math.abs(Math.sin(v*o.par*Math.PI)),14):0;
        let c=mix3(c0,c1,sstep(0,1,u));const m=1+(o.mott??.16)*(fbm3(x*(o.nz||9)+s0,y*(o.nz||9),z*(o.nz||9)+s,3)-.5)*2;
        c=mix3(c,cv,clamp(mid*(o.midv??.55)+lat*(o.latv??.4)+par*.45,0,1));c=[c[0]*m,c[1]*m,c[2]*m];const e=1-.16*sstep(.82,1,av);c=[c[0]*e,c[1]*e,c[2]*e];
        if(o.zone){const d=Math.hypot(u-.42,v*.75);c=mix3(c,rgb(o.zone),sstep(.07,0,Math.abs(d-.27))*.6)}
        if(s)c=mix3(c,cu,o.under??.6);
        Cl.push(toLin(c[0]),toLin(c[1]),toLin(c[2]))}}
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=b0+i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;s?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cl,3));g.setIndex(I);g.computeVertexNormals();return g}
// feuille palmée / palmatiséquée : lobes pilotés par des gaussiennes, nervures rayonnantes
function palmate(o){const th=[],n=o.n,sp=o.sp,sg=o.sg,nr=o.nr||6,nf=o.nf||48,P=[],Cl=[],I=[],c0=rgb(o.c0),c1=rgb(o.c1),cv=rgb(o.cv),cu=rgb(o.cu||o.c0);for(let k=0;k<n;k++)th.push((k/(n-1)-.5)*sp);
  for(let s=0;s<2;s++){const b0=P.length/3;
    for(let i=0;i<=nr;i++){const u=i/nr;for(let j=0;j<=nf;j++){const ph=clamp((j/nf-.5)*(sp+sg*3.4),-1.5,1.5);let lb=0,dk=9;for(const t of th){lb=Math.max(lb,Math.exp(-Math.pow((ph-t)/sg,2)));dk=Math.min(dk,Math.abs(ph-t))}
      const r=u*o.L*(o.mn+(1-o.mn)*lb),x=Math.sin(ph)*r,y=Math.cos(ph)*r,z=-r*r*(o.cup??.8)/o.L+(o.crin??.5)*Math.sin(r*120+ph*9)*.003*u-s*.0012;P.push(x,y,z);
      let c=mix3(c0,c1,u);const ray=Math.exp(-Math.pow(dk/(sg*.3),2))*sstep(.04,.35,u),m=1+.14*(fbm3(x*9+(o.seed||0),y*9,z*9+s,3)-.5)*2;c=mix3(c,cv,clamp(ray*.6,0,1));c=[c[0]*m,c[1]*m,c[2]*m];const e=1-.2*(1-lb)*u;c=[c[0]*e,c[1]*e,c[2]*e];if(s)c=mix3(c,cu,.6);Cl.push(toLin(c[0]),toLin(c[1]),toLin(c[2]))}}
    for(let i=0;i<nr;i++)for(let j=0;j<nf;j++){const a=b0+i*(nf+1)+j,b=a+1,c=a+nf+1,d=c+1;s?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cl,3));g.setIndex(I);g.computeVertexNormals();return g}

const _f=new THREE.Vector3(),_s=new THREE.Vector3(),_n=new THREE.Vector3(),_u=new THREE.Vector3(0,1,0),_m=new THREE.Matrix4(),_q=new THREE.Quaternion();
// pose une lame dont l'axe Y part vers (azimut, élévation), la face visible vers le haut (roulis pour tourner autour de l'axe)
function put(g,x,y,z,az,el,roll=0,sc=1,dispose=true){_f.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));_s.crossVectors(_f,_u);if(_s.lengthSq()<1e-6)_s.set(1,0,0);_s.normalize();_n.crossVectors(_s,_f);
  if(roll){_q.setFromAxisAngle(_f,roll);_s.applyQuaternion(_q);_n.applyQuaternion(_q)}_m.makeBasis(_s,_f,_n);if(sc!==1)_m.scale(new THREE.Vector3(sc,sc,sc));_m.setPosition(x,y,z);const c=g.clone();c.applyMatrix4(_m);if(dispose)g.dispose();return c}
// pose un objet vertical (corolle, capitule...) : rotation autour de Y puis inclinaison
function at(g,x,y,z,az=0,s=1,rx=0){const m=new THREE.Matrix4().makeRotationY(az).multiply(new THREE.Matrix4().makeRotationX(rx)).scale(new THREE.Vector3(s,s,s)).setPosition(x,y,z);const c=g.clone();c.applyMatrix4(m);g.dispose();return c}
function stem(bag,curve,r0,r1,c0,c1,o={}){const a=rgb(c0),b=rgb(c1);bag.stem.push(tubeGeo(curve,o.n||Math.max(8,Math.round(curve.getLength()*60)),o.sides||6,t=>lerp(r0,r1,t)*(1+(o.swell||0)*Math.pow(Math.max(0,Math.sin(t*(o.nodes||5)*Math.PI)),8)),(t,ang,p)=>{const m=.88+.24*noise3(p.x*60,p.y*60,p.z*60),c=mix3(a,b,t);return[c[0]*m,c[1]*m,c[2]*m]}))}
const curveOf=pts=>new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
const axis=(H,lean,az,w,n=10)=>{const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push([Math.sin(az)*lean*H*t*t+Math.sin(t*6+az)*w*H*.015,H*t,Math.cos(az)*lean*H*t*t+Math.cos(t*5+az)*w*H*.015])}return pts};
const PHI=2.399963,pCord=u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.55)),.7),pLanc=u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.9)),1.1);
// feuille pennée : rachis + paires de folioles produites par `mk`
function pinnate(bag,x,y,z,az,el,L,n,dr,mk,c0='#4a7a35',c1='#3a6a2c'){const ca=Math.cos(el),f=u=>[x+Math.sin(az)*ca*L*u,y+Math.sin(el)*L*u-dr*L*u*u,z+Math.cos(az)*ca*L*u],p=[];for(let i=0;i<=5;i++)p.push(f(i/5));
  stem(bag,curveOf(p),.0022*(1+L*4),.0006,c0,c1,{sides:L<.06?3:4,n:L<.02?3:L<.06?5:10});for(let k=1;k<=n;k++){const u=.14+.76*k/n,q=f(u),s=.45+.55*Math.sin(Math.PI*Math.min(1,u*.9));for(const sg of [-1,1])mk(q[0],q[1],q[2],az+sg*1.05,el-.08,s)}const e=f(1);mk(e[0],e[1],e[2],az,el-dr*1.2,.85)}
// petit cône (filament, soie) avec dégradé
const coneG=(r,h,c0,c1)=>{const g=new THREE.ConeGeometry(r,h,3,1);g.translate(0,h/2,0);const a=rgb(c0),b=rgb(c1);return finish(colorize(g,(x,y)=>mix3(a,b,clamp(y/h,0,1))))};
const dome=(r,h,c0,c1,seed)=>{const a=rgb(c0),b=rgb(c1);return lathe([[.0003,h],[r*.5,h*.97],[r*.85,h*.7],[r,h*.25],[r*1.02,0]],10,info=>{const m=.85+.3*noise3(info.x*400+seed,info.y*400,info.z*400),c=mix3(a,b,clamp(info.r/r,0,1));return[c[0]*m,c[1]*m,c[2]*m]},info=>.0004*(noise3(info.x*500,info.y*500,info.z*500)-.5))};

function species(id,rnd,bag){const R=(a,b)=>a+(b-a)*rnd();
  const leafAt=(g,x,y,z,az,el,roll,s)=>bag.leaf.push(put(g,x,y,z,az,el,roll,s)),petalAt=(g,x,y,z,az,el,roll,s)=>bag.petal.push(put(g,x,y,z,az,el,roll,s));
  const petiole=(x,y,z,az,len,lift,c0,c1)=>{const q=[x+Math.sin(az)*len,y+lift,z+Math.cos(az)*len];stem(bag,curveOf([[x,y,z],[(x+q[0])/2,y+lift*1.2,(z+q[2])/2],q]),.0028,.0016,c0,c1,{sides:5,n:8});return q};
  if(id==='achillee'){
    const fe=(x,y,z,az,el,s)=>leafAt(sheet({L:.016*s,W:.0035*s,pf:pLin,nu:3,nv:2,fold:.4,c0:'#3f6a30',c1:'#6f8f55',cu:'#a9b99a',seed:rnd()*9,nl:3,mott:.1}),x,y,z,az,el,0,1);
    const sub=(x,y,z,a,e,s)=>pinnate(bag,x,y,z,a,e,.034*s,2,.1,fe,'#4a7a35','#4a7a35');
    for(let i=0;i<5;i++){const a=i*PHI+R(0,.3);pinnate(bag,Math.sin(a)*.02,.02,Math.cos(a)*.02,a,R(.45,.7),R(.13,.18),6,.3,sub)}
    for(let n=0;n<3;n++){const H=R(.5,.65),ax=axis(H,.12,n*2.1+R(0,1),1),cv=curveOf(ax);stem(bag,cv,.0036,.0018,'#5a7f3e','#8aa06a',{nodes:6,swell:.25});
      for(let i=0;i<5;i++){const t=.07+.62*i/4,p=cv.getPointAt(t);pinnate(bag,p.x,p.y,p.z,i*PHI+n,.35,.12*(1-.55*t),6,.3,sub)}
      const c=cv.getPointAt(1);for(let k=0;k<22;k++){const a=k*PHI,r=.085*Math.sqrt(k/22),yy=c.y+.02+.03*(1-Math.pow(r/.085,2)),px=c.x+Math.sin(a)*r,pz=c.z+Math.cos(a)*r;
        stem(bag,curveOf([[c.x,c.y-.01,c.z],[(c.x+px)/2,yy-.012,(c.z+pz)/2],[px,yy-.004,pz]]),.0011,.0008,'#6f8f55','#a9b99a',{sides:4,n:4});
        for(let q=0;q<5;q++)petalAt(sheet({L:.0095,W:.0048,pf:pPet,nu:3,nv:2,fold:.2,droop:.2,notch:.35,c0:'#f4f1e8',c1:'#fbfaf4',cv:'#e3dcc8',nl:3,mott:.05}),px,yy,pz,a+q*TAU/5,.45,0,1);
        bag.petal.push(at(dome(.0032,.0028,'#e0b63a','#f0d878',rnd()*9),px,yy+.0005,pz))}}}
  if(id==='napel'||id==='lycoctonum'){const nap=id==='napel',k=nap?1:2.3,c0=nap?'#4a55d8':'#e9dc62',c1=nap?'#1f2a8a':'#b5a028',cvn=nap?'#7a80f0':'#fff3a0';
    const ax=axis(1.15,.08,R(0,6),1),cv=curveOf(ax);stem(bag,cv,.009,.004,'#4f7a3a','#7a8a4a',{nodes:8,swell:.2,sides:7});
    const lf=(x,y,z,a,L)=>{const q=petiole(x,y,z,a,.09,.03,'#4f7a3a','#3f6a30');leafAt(palmate({L,n:7,sp:2.5,sg:nap?.13:.2,mn:.16,c0:'#1d4a22',c1:'#2f6a2c',cv:'#7fb070',cu:'#6f9a68',seed:rnd()*9}),q[0],q[1],q[2],a,.12,0,1)};
    for(let i=0;i<5;i++){const a=i*1.26+R(0,.5);lf(Math.sin(a)*.1,.06,Math.cos(a)*.1,a,.17)}
    for(let i=0;i<10;i++){const t=.06+.5*i/9,p=cv.getPointAt(t),a=i*PHI;lf(p.x,p.y,p.z,a,.15*(1-.55*t)+.03)}
    const fl=(x,y,z,a,s)=>{const gl=lathe([[.0003,0],[.009,.002],[.0125,.011],[.012,.022],[.0085,.031],[.0035,.038],[.0003,.041]].map(p=>[p[0],p[1]*k]),14,info=>{const t=clamp(info.y/(.041*k),0,1),m=.9+.2*noise3(info.x*80,info.y*80,info.z*80),c=mix3(rgb(c1),rgb(c0),sstep(0,.9,t));return[c[0]*m,c[1]*m,c[2]*m]},info=>.0004*Math.sin(info.a*10+info.y*60));
      stem(bag,curveOf([[x,y,z],[x+Math.sin(a)*.006*s,y+.004*s,z+Math.cos(a)*.006*s],[x+Math.sin(a)*.014*s,y+.003*s,z+Math.cos(a)*.014*s]]),.0011,.0009,'#6f8a4a','#6f8a4a',{sides:4,n:5});
      bag.petal.push(at(gl,x+Math.sin(a)*.014*s,y+.002*s,z+Math.cos(a)*.014*s,a,s,-.5));
      for(const sg of [-1,1])petalAt(sheet({L:.017*s,W:.0085*s,pf:pOv,nu:4,nv:4,fold:.45,droop:.25,c0:c0,c1:c1,cv:cvn,nl:5}),x+Math.sin(a)*.014*s,y+.002*s,z+Math.cos(a)*.014*s,a+sg*1.3,.25,0,1)};
    for(let q=0;q<24;q++){const p=cv.getPointAt(.54+.44*q/23);fl(p.x,p.y,p.z,q*PHI,1-.4*q/23)}
    for(let s=0;s<2;s++){const p=cv.getPointAt(.5+.08*s),ab=s*3.1+R(0,.6),g2=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(ab)*.08,p.y+.1,p.z+Math.cos(ab)*.08],[p.x+Math.sin(ab)*.16,p.y+.38,p.z+Math.cos(ab)*.16]]);stem(bag,g2,.004,.002,'#4f7a3a','#6f8a4a',{sides:5});
      for(let q=0;q<7;q++){const pp=g2.getPointAt(.35+.65*q/6);fl(pp.x,pp.y,pp.z,q*PHI+s,.7*(1-.35*q/6))}}}
  if(id==='actee'){const lfl=(x,y,z,a,e,s)=>leafAt(sheet({L:.07*s,W:.032*s,pf:pOvate,nu:6,nv:4,fold:.3,tooth:.35,nt:9,c0:'#1f4a22',c1:'#3a6a2a',cv:'#8fbf80',cu:'#6f9a68',nl:6,seed:rnd()*9}),x,y,z,a,e,0,1),pin=(x,y,z,a,e,s)=>pinnate(bag,x,y,z,a,e,.17*s,2,.15,lfl,'#3a6a2a','#2f5a2a');
    for(let i=0;i<3;i++){const a=i*2.1;pinnate(bag,Math.sin(a)*.05,.03,Math.cos(a)*.05,a,.55,.5,2,.35,pin)}
    for(let n=0;n<2;n++){const ax=axis(1.45-.2*n,.05,n*3.1,1),cv=curveOf(ax);stem(bag,cv,.009,.004,'#5a6a3a','#7f8f55',{nodes:7,swell:.2,sides:7});
      for(let i=0;i<3;i++){const p=cv.getPointAt(.08+.38*i/2);pinnate(bag,p.x,p.y,p.z,i*2.3+n,.15,.42,2,.3,pin)}
      const cn=coneG(.0007,.013,'#f8f4e4','#f3e6a8');for(let k=0;k<44;k++){const t=.7+.3*k/43,p=cv.getPointAt(t),a=k*PHI,s=.5+.5*Math.sin(Math.PI*Math.min(1,(1-k/43)*1.1+.1)),px=p.x+Math.sin(a)*.03,pz=p.z+Math.cos(a)*.03;
        stem(bag,curveOf([[p.x,p.y,p.z],[px,p.y+.008,pz]]),.0009,.0007,'#8f9f70','#a9b99a',{sides:4,n:3});
        for(let j=0;j<8;j++){const aa=rnd()*TAU,el=R(.3,1.3);bag.petal.push(placed(cn,new THREE.Vector3(px,p.y+.01,pz),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.cos(el)*Math.sin(aa)*1.2,0,-Math.cos(el)*Math.cos(aa)*1.2)),new THREE.Vector3(s,s,s)))}}}}
  if(id==='thym'||id==='romarin'){const th=id==='thym',H=th?.22:1,nb=th?12:9,nr=th?5:6,nl=th?8:9;
    for(let i=0;i<nb;i++){const az=i*PHI+R(0,.5),h=H*R(.7,1),cv=curveOf(axis(h,R(.25,.6)*(th?2.6:.55),az,1));stem(bag,cv,th?.0035:.008,.0014,th?'#7a6a52':'#6a5a44','#5a7a3a',{sides:5});
      for(let k=0;k<nr;k++){const t=.3+.65*k/nr,p=cv.getPointAt(t),a2=az+(k%2?1:-1)*R(.6,1.5)+k,l2=h*R(.22,.4)*(1.15-t*.5),e2=R(.2,.9),c2=Math.cos(e2),q=[p.x+Math.sin(a2)*c2*l2,p.y+Math.sin(e2)*l2,p.z+Math.cos(a2)*c2*l2];
        stem(bag,curveOf([[p.x,p.y,p.z],q]),.0014,.0008,'#6a5a44','#6f8a4a',{sides:4,n:4});
        for(let j=1;j<=nl;j++){const u=j/nl,x=p.x+(q[0]-p.x)*u,y=p.y+(q[1]-p.y)*u,z=p.z+(q[2]-p.z)*u;for(const sg of [-1,1])leafAt(th?sheet({L:.0075,W:.0034,pf:pOv,nu:3,nv:2,fold:.6,c0:'#7d8a62',c1:'#9aa684',cu:'#c4ccb4',nl:2,mott:.1,seed:rnd()*9}):sheet({L:.034,W:.0026,pf:pLin,nu:4,nv:2,fold:.9,droop:.1,c0:'#25502f',c1:'#3f6a45',cu:'#d4d8cc',under:.85,nl:2,mott:.08,seed:rnd()*9}),x,y,z,a2+sg*1.2,e2*.4,0,1)}
        const nfl=th?4:3;for(let j=0;j<nfl;j++){const ox=R(-.012,.012),oy=R(-.01,.012),oz=R(-.012,.012),a3=rnd()*TAU;
          petalAt(sheet({L:th?.0065:.011,W:th?.0035:.0055,pf:pPet,nu:3,nv:3,fold:.4,droop:.3,c0:th?'#d6a0d8':'#7a8fe0',c1:th?'#e8c4ea':'#a9b4f0',cv:th?'#a060a8':'#4a5ab8',nl:2}),q[0]+ox,q[1]+oy,q[2]+oz,a3,.9,0,1);
          petalAt(sheet({L:th?.005:.009,W:th?.0035:.006,pf:pPet,nu:3,nv:3,fold:.2,droop:.6,c0:th?'#d6a0d8':'#6a7ad0',c1:th?'#c080c4':'#8a98e4',cv:th?'#7a3f80':'#2a3a98',nl:2}),q[0]+ox,q[1]+oy-.002,q[2]+oz,a3+.2,.1,0,1)}}}}
  if(id==='florence'||id==='dalmatie'){const fl=id==='florence',pc=fl?'#f8f6f0':'#a9b3ea',pc2=fl?'#ece8dc':'#c9d0f4',fc=fl?'#f2f0ea':'#8d98dc',fv=fl?'#9a8fc0':'#4a4fa0';
    bag.stem.push(placed(finish(colorize(new THREE.SphereGeometry(.03,10,8),(x,y,z)=>mix3(rgb('#8b7a5c'),rgb('#6b7a40'),clamp(noise3(x*60,y*60,z*60),0,1)))),new THREE.Vector3(0,.02,0),new THREE.Quaternion(),new THREE.Vector3(2.8,.8,1.1)));
    for(let i=0;i<10;i++){const sd=i/9*2-1,L=(.7-.22*Math.abs(sd))*R(.88,1.08);leafAt(sheet({L,W:.03,pf:pSword,nu:16,nv:8,fold:.6,droop:.3,twist:R(-.4,.4),par:13,c0:'#b9cfc0',c1:'#6f9b86',cv:'#8fb5a0',cu:'#9fbfae',under:.35,mott:.12,seed:rnd()*9}),sd*.06,.03,R(-.01,.01),sd>=0?Math.PI/2:-Math.PI/2,1.3-.35*Math.abs(sd)+R(-.08,.08),Math.PI/2,1)}
    const cv=curveOf(axis(.95,.07,.8,.6));stem(bag,cv,.008,.004,'#4f7d4a','#7a9a5a',{sides:6,nodes:3,swell:.3});const c=cv.getPointAt(1);
    for(const a of [.3,3.4])leafAt(sheet({L:.09,W:.014,pf:pOv,nu:6,nv:3,fold:.5,c0:'#6a8a50',c1:'#c9d4a8',cu:'#d8dcc0',nl:3}),c.x,c.y-.04,c.z,a,.9,0,1);
    for(let i=0;i<3;i++){const a=i*TAU/3;
      petalAt(sheet({L:.085,W:.04,pf:pPet,nu:10,nv:8,fold:-.2,droop:.25,wave:.14,wk:9,c0:pc2,c1:pc,cv:fv,nl:9,latv:.15,midv:.2,mott:.06}),c.x,c.y,c.z,a,1.2,0,1);
      petalAt(sheet({L:.095,W:.048,pf:pPet,nu:12,nv:10,fold:.1,droop:.85,wave:.35,wk:12,c0:pc2,c1:fc,cv:fv,nl:11,latv:.55,midv:.4,mott:.06}),c.x,c.y,c.z,a+Math.PI/3,-.15,0,1);
      petalAt(sheet({L:.055,W:.02,pf:pOv,nu:5,nv:3,fold:.5,droop:.5,c0:pc2,c1:pc,cv:fv,nl:3}),c.x,c.y+.005,c.z,a+Math.PI/3,.5,0,1);
      const bc=coneG(.0012,.012,'#f2c040','#e8a820');for(let j=0;j<14;j++){const sx=R(-.008,.008),r=R(.02,.058);bag.petal.push(placed(bc,new THREE.Vector3(c.x+Math.sin(a+Math.PI/3)*r+sx,c.y-.006,c.z+Math.cos(a+Math.PI/3)*r),new THREE.Quaternion(),new THREE.Vector3(1,1,1)))}}}
  if(id==='pelargonium'){for(let n=0;n<3;n++){const H=R(.38,.5),cv=curveOf(axis(H,.35,n*2.1,1));stem(bag,cv,.007,.003,'#7a5a48','#5a7f3a',{sides:6,nodes:5,swell:.3});
      for(let i=0;i<16;i++){const t=.16+.8*i/15,p=cv.getPointAt(t),a=i*PHI+n,q=petiole(p.x,p.y,p.z,a,.07,.025,'#6a7a48','#5a7f3a');
        leafAt(sheet({L:.055,W:.034,pf:pKid,nu:12,nv:10,fold:.35,droop:.25,wave:.2,wk:14,tooth:.14,nt:20,nl:7,c0:'#3f7a2a',c1:'#6fa83a',cv:'#a8d070',cu:'#8fb070',zone:'#4a3a28',under:.5,seed:rnd()*9}),q[0],q[1],q[2],a,.15,0,1)}
      const c=cv.getPointAt(1),cy=c.y+.06;stem(bag,curveOf([[c.x,c.y-.1,c.z],[c.x,c.y,c.z],[c.x,cy,c.z]]),.0025,.002,'#6a7a48','#7a8a58',{sides:5,n:6});
      for(let k=0;k<13;k++){const a=k*PHI,r=k?.05*Math.sqrt(k/12):0,px=c.x+Math.sin(a)*r,pz=c.z+Math.cos(a)*r,py=cy+.025-r*.2;stem(bag,curveOf([[c.x,cy,c.z],[px,py,pz]]),.0009,.0007,'#7a8a58','#9a7a68',{sides:4,n:3});
        for(let q=0;q<5;q++){const up=q<2;petalAt(sheet({L:up?.018:.015,W:up?.0115:.01,pf:pPet,nu:5,nv:5,fold:.2,droop:.3,wave:.1,c0:'#f3a785',c1:up?'#ea7f5c':'#f7b89c',cv:'#c8402a',nl:5,latv:up?.55:.2,midv:.15}),px,py,pz,a+(q-2)*.55,.5,0,1)}}}}


  // ---- nouvelles espèces (Plantes_1.json)
  const tuft=(x,y,z,n,c0,c1,len,spread,r=.0005)=>{const cn=coneG(r,len,c0,c1);for(let j=0;j<n;j++){const aa=rnd()*TAU,el=R(.2,spread);bag.petal.push(placed(cn,new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(aa)*el,0,-Math.cos(aa)*el)),new THREE.Vector3(1,1,1)))}};
  const tube1=(len,r0,r1,c0,c1,seg=8)=>{const a=rgb(c0),b=rgb(c1);return lathe([[.0008,0],[r0,len*.12],[r1,len*.7],[r1*.8,len]],seg,info=>{const t=clamp(info.y/len,0,1),c=mix3(a,b,t),m=.9+.2*noise3(info.x*300,info.y*300,info.z*300);return[c[0]*m,c[1]*m,c[2]*m]})};
  if(id==='viperine'){const lf=(L,W,x,y,z,a,e)=>leafAt(sheet({L,W,pf:pLanc,nu:9,nv:4,fold:.4,droop:.3,c0:'#4f6a38',c1:'#8aa070',cv:'#c8d4b0',cu:'#b5c4a0',nl:2,midv:.8,mott:.22,seed:rnd()*9}),x,y,z,a,e,0,1);
    for(let i=0;i<9;i++){const a=i*PHI;lf(R(.16,.24),.026,Math.sin(a)*.02,.02,Math.cos(a)*.02,a,R(.35,.7))}
    const cv=curveOf(axis(.8,.1,R(0,6),1));stem(bag,cv,.006,.003,'#6a7a4a','#8a9a6a',{sides:6,nodes:8,swell:.2});
    for(let i=0;i<10;i++){const t=.1+.5*i/9,p=cv.getPointAt(t);lf(.12*(1-.5*t),.016,p.x,p.y,p.z,i*PHI,.5)}
    for(let s=0;s<7;s++){const p=cv.getPointAt(.45+.5*s/6),ab=s*PHI,g2=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(ab)*.05,p.y+.03,p.z+Math.cos(ab)*.05],[p.x+Math.sin(ab)*.1,p.y+.05,p.z+Math.cos(ab)*.1],[p.x+Math.sin(ab)*.12,p.y+.02,p.z+Math.cos(ab)*.12]]);stem(bag,g2,.0025,.0012,'#6a7a4a','#8a9a6a',{sides:4,n:8});
      for(let k=0;k<8;k++){const q=g2.getPointAt(.2+.8*k/7),bud=k>5;bag.petal.push(at(tube1(.02,.0055,.0075,bud?'#c05080':'#6a80f0',bud?'#e07aa0':'#2f4ad8',8),q.x,q.y,q.z,ab+k,1,-1.1));
        if(!bud)tuft(q.x,q.y+.004,q.z,4,'#c8d0e8','#c83030',.022,1.1,.0004)}}}
  if(id==='rhubarbe'){for(let i=0;i<7;i++){const a=i*PHI,len=R(.45,.7),q=[Math.sin(a)*.18,len,Math.cos(a)*.18];stem(bag,curveOf([[0,0,0],[Math.sin(a)*.06,len*.5,Math.cos(a)*.06],q]),.022,.012,'#a8403a','#7a8a4a',{sides:7,n:14});
      leafAt(sheet({L:R(.4,.55),W:.3,pf:pCord,nu:14,nv:10,fold:.15,droop:.3,wave:.35,wk:7,nl:8,latv:.5,midv:.6,c0:'#2f5a2a',c1:'#4f8a3a',cv:'#a8403a',cu:'#7f9a68',seed:rnd()*9}),q[0],q[1],q[2],a,.35,0,1)}
    const cv=curveOf(axis(1.7,.05,R(0,6),1));stem(bag,cv,.014,.006,'#8a7a4a','#a89a68',{sides:7,nodes:6,swell:.3});
    for(let b=0;b<12;b++){const p=cv.getPointAt(.55+.45*b/11),ab=b*PHI,g2=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(ab)*.07,p.y+.05,p.z+Math.cos(ab)*.07],[p.x+Math.sin(ab)*.13,p.y+.1,p.z+Math.cos(ab)*.13]]);stem(bag,g2,.003,.0015,'#8a7a4a','#a89a68',{sides:4,n:6});
      for(let k=0;k<8;k++){const q=g2.getPointAt(.2+.8*k/7);bag.petal.push(at(dome(.0032,.003,'#e8e0b8','#f4efd0',rnd()*9),q.x+R(-.01,.01),q.y,q.z+R(-.01,.01)))}}}
  if(id==='scille'){bag.stem.push(placed(finish(colorize(new THREE.SphereGeometry(.07,12,10),(x,y,z)=>mix3(rgb('#c9b890'),rgb('#8a6a48'),clamp(noise3(x*40,y*40,z*40)*1.4,0,1)))),new THREE.Vector3(0,.05,0),new THREE.Quaternion(),new THREE.Vector3(1,.9,1)));
    for(let i=0;i<6;i++){const a=i*PHI;leafAt(sheet({L:R(.4,.55),W:.05,pf:pLanc,nu:10,nv:4,fold:.55,droop:.4,c0:'#5f8a6a',c1:'#8fb59a',cv:'#b5d0bc',cu:'#9fbfa8',par:5,mott:.14,seed:rnd()*9}),Math.sin(a)*.03,.08,Math.cos(a)*.03,a,.9,0,1)}
    const cv=curveOf(axis(1.3,.04,R(0,6),.6));stem(bag,cv,.008,.004,'#6a8a5a','#8aa07a',{sides:6});
    for(let k=0;k<46;k++){const p=cv.getPointAt(.42+.58*k/45),a=k*PHI,s=1-.45*k/45,px=p.x+Math.sin(a)*.012,pz=p.z+Math.cos(a)*.012;stem(bag,curveOf([[p.x,p.y,p.z],[px,p.y+.004,pz]]),.0009,.0007,'#8aa07a','#b5c8a0',{sides:4,n:3});
      for(let q=0;q<6;q++)petalAt(sheet({L:.013*s,W:.0045*s,pf:pPet,nu:3,nv:2,fold:.3,droop:.2,c0:'#fbfbf4',c1:'#ffffff',cv:'#8fbf70',nl:2,midv:.5}),px,p.y+.005,pz,a+q*TAU/6,.55,0,1);
      bag.petal.push(at(dome(.0025,.003,'#8fbf70','#b5d890',rnd()*9),px,p.y+.005,pz))}}
  if(id==='aloes'){for(let i=0;i<13;i++){const a=i*PHI,ring=i/13;leafAt(sheet({L:R(.3,.4)*(1-.25*ring),W:.055,pf:u=>Math.min(1,u*5)*Math.pow(1-u,.5),nu:10,nv:6,fold:.9,droop:.4,tooth:.55,nt:18,mott:.35,nz:30,nl:1,c0:'#9ab59a',c1:'#6a9a72',cv:'#d8e8d8',cu:'#a8c4a8',under:.3,seed:rnd()*9}),Math.sin(a)*.02,.03,Math.cos(a)*.02,a,.9-ring*.7,0,1)}
    const cv=curveOf(axis(.85,.06,R(0,6),.5));stem(bag,cv,.008,.004,'#8a7a4a','#a8b070',{sides:6});
    for(let k=0;k<28;k++){const p=cv.getPointAt(.5+.5*k/27),a=k*PHI,t=k/27;bag.petal.push(at(tube1(.04,.006,.0075,t<.5?'#e8e060':'#f0b030',t<.5?'#e07a20':'#e8c040',8),p.x+Math.sin(a)*.012,p.y,p.z+Math.cos(a)*.012,a,1,2.3));tuft(p.x+Math.sin(a)*.02,p.y-.035,p.z+Math.cos(a)*.02,3,'#f0e0a0','#e8c040',.012,.6)}}
  if(id==='marrube'){const lf=(x,y,z,a,t)=>leafAt(sheet({L:.05*(1-.4*t),W:.03*(1-.3*t),pf:pKid,nu:8,nv:6,fold:.3,droop:.2,wave:.3,wk:10,tooth:.25,nt:12,mott:.2,nz:25,c0:'#8a9a80',c1:'#c0ccb4',cv:'#e8eee0',cu:'#dfe6d6',nl:5,seed:rnd()*9}),x,y,z,a,.35,0,1);
    for(let n=0;n<4;n++){const cv=curveOf(axis(R(.3,.55),.25,n*1.6,1));stem(bag,cv,.0045,.002,'#a9b8a0','#d8e0d0',{sides:4,nodes:5,swell:.2});
      for(let i=0;i<9;i++){const t=.1+.8*i/8,p=cv.getPointAt(t);for(const sg of [0,Math.PI])lf(p.x,p.y,p.z,i*1.57+sg,t);
        if(i>=4)for(let q=0;q<10;q++)petalAt(sheet({L:.007,W:.003,pf:pPet,nu:3,nv:2,fold:.3,droop:.3,c0:'#f4f4ea',c1:'#ffffff',cv:'#d8d8c8',nl:2}),p.x,p.y+.003,p.z,q*TAU/10,.7,0,1);
        if(i>=4)tuft(p.x,p.y,p.z,8,'#b0b8a0','#8a9078',.008,1.2,.0006)}}}
  if(id==='rhodiole'){for(let n=0;n<7;n++){const cv=curveOf(axis(R(.18,.32),.15,n*PHI,1));stem(bag,cv,.0035,.002,'#8a6a58','#7aa078',{sides:6});
      for(let i=0;i<10;i++){const p=cv.getPointAt(.1+.8*i/9);leafAt(sheet({L:.035,W:.014,pf:pOv,nu:5,nv:3,fold:.5,droop:.1,tooth:.2,nt:5,mott:.1,c0:'#6a9a82',c1:'#9ac0a8',cv:'#c8e0d0',cu:'#b0d0bc',under:.3,seed:rnd()*9}),p.x,p.y,p.z,i*PHI,.6,0,1)}
      const c=cv.getPointAt(1);for(let k=0;k<18;k++){const a=k*PHI,r=.02*Math.sqrt(k/18),px=c.x+Math.sin(a)*r,pz=c.z+Math.cos(a)*r,py=c.y+.012-r*.3;for(let q=0;q<4;q++)petalAt(sheet({L:.006,W:.003,pf:pPet,nu:2,nv:2,fold:.2,c0:'#d8a020',c1:'#f0d040',cv:'#c05030',nl:2}),px,py,pz,a+q*1.57,.6,0,1)}}}
  if(id==='sanguinaire'){bag.stem.push(placed(finish(colorize(new THREE.SphereGeometry(.012,8,6),(x,y,z)=>mix3(rgb('#a8402a'),rgb('#7a2a20'),clamp(noise3(x*80,y*80,z*80),0,1)))),new THREE.Vector3(0,.005,0),new THREE.Quaternion(),new THREE.Vector3(3,.7,1)));
    stem(bag,curveOf([[0,0,0],[.01,.07,0],[.02,.15,.01]]),.003,.002,'#c8905a','#9ab088',{sides:5,n:8});leafAt(palmate({L:.14,n:7,sp:3.2,sg:.55,mn:.7,crin:.8,cup:.5,c0:'#6a9a82',c1:'#9fc4ad',cv:'#d8ece0',cu:'#b5d4c0',seed:rnd()*9}),.02,.15,.01,0,.35,0,1);
    const cv=curveOf([[-.02,0,.01],[-.025,.1,.01],[-.02,.2,.01]]);stem(bag,cv,.002,.0015,'#d0b090','#b0c0a0',{sides:5,n:8});const c=cv.getPointAt(1);
    for(let r=0;r<2;r++)for(let q=0;q<(r?4:6);q++)petalAt(sheet({L:.04,W:.013,pf:pPet,nu:6,nv:3,fold:.3,droop:.2,c0:'#f8f8f0',c1:'#ffffff',cv:'#e8e0d0',nl:3,midv:.2}),c.x,c.y,c.z,q*TAU/(r?4:6)+r*.5,.5+r*.3,0,1);
    tuft(c.x,c.y+.003,c.z,26,'#f0e080','#e8b820',.012,.9,.0007)}
  if(id==='hydraste'){const cv=curveOf([[0,0,0],[.01,.15,0],[.02,.3,.01]]);stem(bag,cv,.003,.0022,'#a8c060','#8aa060',{sides:5,n:10});
    for(let i=0;i<2;i++){const p=cv.getPointAt(i?.7:.95),a=i*2.6;leafAt(palmate({L:.13,n:5,sp:2.3,sg:.28,mn:.3,crin:1.2,cup:.6,c0:'#2f6a2a',c1:'#5f9a3a',cv:'#a8d080',cu:'#7fb068',seed:rnd()*9}),p.x,p.y,p.z,a,.15,0,1)}
    const c=cv.getPointAt(1);tuft(c.x,c.y+.01,c.z,22,'#f4f8e0','#e8f0c0',.016,1,.0006);for(let q=0;q<3;q++)petalAt(sheet({L:.01,W:.005,pf:pOv,nu:3,nv:2,c0:'#a8c880',c1:'#c8dca0',nl:1}),c.x,c.y+.008,c.z,q*2.09,.7,0,1)}
  if(id==='piment'){const pep=(c0,c1)=>{const a=rgb(c0),b=rgb(c1);return lathe([[.0003,0],[.008,.004],[.01,.02],[.007,.05],[.003,.075],[.0003,.085]],10,info=>{const t=clamp(info.y/.085,0,1),c=mix3(a,b,t),m=.92+.16*noise3(info.x*200,info.y*200,info.z*200);return[c[0]*m,c[1]*m,c[2]*m]})};
    for(let n=0;n<4;n++){const cv=curveOf(axis(R(.5,.8),.3,n*1.6,1));stem(bag,cv,.0045,.0022,'#6a8a4a','#8aa060',{sides:4,nodes:5,swell:.15});
      for(let i=0;i<10;i++){const t=.15+.8*i/9,p=cv.getPointAt(t);leafAt(sheet({L:.085,W:.035,pf:pOvate,nu:8,nv:5,fold:.3,droop:.3,c0:'#2f7a2a',c1:'#5fb040',cv:'#a8e080',cu:'#7fb068',nl:5,seed:rnd()*9}),p.x,p.y,p.z,i*PHI+n,.45,0,1)}
      for(let f=0;f<3;f++){const p=cv.getPointAt(.4+.5*f/2),a=f*PHI+n,ripe=R(0,1),cs=ripe<.34?['#3f8a2a','#2f7a22']:ripe<.7?['#e8601a','#d84a14']:['#d82a1a','#a81a10'];bag.petal.push(at(pep(cs[0],cs[1]),p.x+Math.sin(a)*.02,p.y-.005,p.z+Math.cos(a)*.02,a,1,Math.PI));}
      for(let f=0;f<2;f++){const p=cv.getPointAt(.55+.4*f),a=f*2+n;for(let q=0;q<5;q++)petalAt(sheet({L:.012,W:.005,pf:pPet,nu:3,nv:2,fold:.2,droop:.2,c0:'#f8f8f0',c1:'#ffffff',cv:'#d8e0c0',nl:2}),p.x,p.y,p.z,a+q*TAU/5,.4,0,1);bag.petal.push(at(dome(.0025,.003,'#e8c030','#f0d860',rnd()*9),p.x,p.y+.002,p.z))}}}

  // ---- deuxième série (Plantes_1.json)
  const pea=(x,y,z,az,sc,c0,c1)=>{petalAt(sheet({L:.014*sc,W:.0075*sc,pf:pPet,nu:4,nv:3,fold:.2,droop:-.1,c0,c1,cv:c1,nl:3}),x,y,z,az,1.2,0,1);for(const sg of [-1,1])petalAt(sheet({L:.012*sc,W:.005*sc,pf:pPet,nu:3,nv:2,fold:.2,droop:.3,c0,c1,nl:2}),x,y,z,az+sg*.9,.2,0,1);petalAt(sheet({L:.01*sc,W:.004*sc,pf:pPet,nu:3,nv:2,fold:.4,droop:.6,c0:c1,c1:c0,nl:1}),x,y,z,az,-.3,0,1)};
  const pod=(x,y,z,az,len,c0,c1)=>{const a=rgb(c0),b=rgb(c1);bag.petal.push(at(lathe([[.0005,0],[len*.18,len*.15],[len*.2,len*.6],[len*.08,len*.95],[.0005,len]],8,info=>{const c=mix3(a,b,clamp(info.y/len,0,1)),m=.9+.2*noise3(info.x*200,info.y*200,info.z*200);return[c[0]*m,c[1]*m,c[2]*m]}),x,y,z,az,1,Math.PI))};
  if(id==='crotalaire'){for(let n=0;n<3;n++){const cv=curveOf(axis(R(.7,1),.15,n*2.1,1));stem(bag,cv,.005,.0025,'#6a8a4a','#8aa060',{sides:6,nodes:6,swell:.2});
      for(let i=0;i<11;i++){const t=.1+.55*i/10,p=cv.getPointAt(t);leafAt(sheet({L:.09,W:.045,pf:pOvate,nu:8,nv:5,fold:.3,droop:.3,c0:'#3a7a2f',c1:'#6aa83f',cv:'#b0d888',cu:'#8cb872',nl:6,seed:rnd()*9}),p.x,p.y,p.z,i*PHI+n,.4,0,1)}
      for(let k=0;k<14;k++){const p=cv.getPointAt(.68+.32*k/13);const a=k*PHI;pea(p.x+Math.sin(a)*.012,p.y,p.z+Math.cos(a)*.012,a,1.3,'#f2d020','#e8a810')}
      for(let k=0;k<3;k++){const p=cv.getPointAt(.7+.1*k),a=k*2.1+n;pod(p.x+Math.sin(a)*.02,p.y,p.z+Math.cos(a)*.02,a,.04,'#8aa050','#b09a50')}}}
  if(id==='astragale'){const lfl=(x,y,z,a,e,sc)=>leafAt(sheet({L:.022*sc,W:.01*sc,pf:pOvate,nu:4,nv:3,fold:.3,c0:'#6a8a58',c1:'#9ab888',cv:'#d0e0c0',cu:'#b8ccaa',nl:3,mott:.12,seed:rnd()*9}),x,y,z,a,e,0,1);
    for(let n=0;n<3;n++){const cv=curveOf(axis(R(.6,.85),.12,n*2.1,1));stem(bag,cv,.0045,.0022,'#7a8a5a','#9aaa7a',{sides:6,nodes:6,swell:.15});
      for(let i=0;i<7;i++){const p=cv.getPointAt(.12+.6*i/6);pinnate(bag,p.x,p.y,p.z,i*PHI+n,.4,.12,6,.25,lfl,'#7a8a5a','#6a7a50')}
      for(let r=0;r<2;r++){const p=cv.getPointAt(.6+.2*r),ab=r*3+n,g2=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(ab)*.03,p.y+.05,p.z+Math.cos(ab)*.03],[p.x+Math.sin(ab)*.05,p.y+.1,p.z+Math.cos(ab)*.05]]);stem(bag,g2,.0018,.0012,'#7a8a5a','#9aaa7a',{sides:4,n:6});
        for(let k=0;k<12;k++){const q=g2.getPointAt(.15+.85*k/11);pea(q.x,q.y,q.z,k*PHI,1,'#f4ecb0','#e8dc88')}
        pod(p.x+Math.sin(ab)*.025,p.y+.03,p.z+Math.cos(ab)*.025,ab,.035,'#b8d0a0','#e0e8c8')}}}
  if(id==='gelsemium'){for(let n=0;n<8;n++){const L=R(.9,1.5),cv=curveOf(axis(L,R(.7,1.1),n*PHI,1.4));stem(bag,cv,.0025,.0012,'#7a5a48','#4a6a3a',{sides:4});
      for(let i=0;i<14;i++){const p=cv.getPointAt(.12+.85*i/13);for(const sg of [0,Math.PI])leafAt(sheet({L:.06,W:.02,pf:pLanc,nu:6,nv:3,fold:.35,droop:.2,c0:'#1f5a2a',c1:'#3a8a3a',cv:'#8fc080',cu:'#6a9a60',nl:4,seed:rnd()*9}),p.x,p.y,p.z,i*1.57+sg+n,.3,0,1)}
      for(let k=0;k<4;k++){const p=cv.getPointAt(.3+.6*k/3),a=k*PHI+n,px=p.x+Math.sin(a)*.012,pz=p.z+Math.cos(a)*.012;bag.petal.push(at(tube1(.035,.006,.014,'#d8a808','#f8dc50',10),px,p.y,pz,a,1,-1.2));for(let q=0;q<5;q++)petalAt(sheet({L:.012,W:.008,pf:pPet,nu:3,nv:3,fold:.2,droop:.3,c0:'#f4cc20',c1:'#fae660',cv:'#c89a08',nl:2}),px+Math.sin(a)*.018,p.y+.012,pz+Math.cos(a)*.018,a+(q-2)*.6,.2,0,1)}}}
  if(id==='kalmia'){for(let n=0;n<6;n++){const cv=curveOf(axis(R(1.1,1.5),.22,n*PHI,1));stem(bag,cv,.01,.004,'#6a5a4a','#8a7a62',{sides:6,nodes:5,swell:.2});
      for(let i=0;i<16;i++){const p=cv.getPointAt(.2+.8*i/15);leafAt(sheet({L:.09,W:.035,pf:pOv,nu:8,nv:5,fold:.35,droop:.25,c0:'#1a4a22',c1:'#2f6a30',cv:'#7fa870',cu:'#6a9a60',nl:6,mott:.1,seed:rnd()*9}),p.x,p.y,p.z,i*PHI+n,.35,0,1)}
      if(n<4){const c=cv.getPointAt(1);for(let k=0;k<12;k++){const a=k*PHI,r=.05*Math.sqrt(k/12),px=c.x+Math.sin(a)*r,pz=c.z+Math.cos(a)*r,py=c.y+.02-r*.2,bud=k>8;stem(bag,curveOf([[c.x,c.y,c.z],[px,py-.01,pz]]),.0012,.0009,'#9a8a6a','#c08a8a',{sides:4,n:3});
        bag.petal.push(at(lathe(bud?[[.0005,0],[.005,.003],[.007,.009],[.003,.014],[.0005,.016]]:[[.0008,0],[.008,.003],[.014,.012],[.017,.019]],10,info=>{const t=clamp(info.y/(bud?.016:.019),0,1),c=mix3(rgb(bud?'#d870a0':'#f8c8d8'),rgb(bud?'#f0a0c0':'#fff4f6'),t),m=.92+.16*Math.abs(Math.sin(info.a*5));return[c[0]*m,c[1]*m,c[2]*m]}),px,py,pz,a,1,.3))}}}}
  if(id==='noisetier'){for(let n=0;n<6;n++){const cv=curveOf(axis(R(1.3,1.8),.35,n*PHI,1));stem(bag,cv,.011,.004,'#6a5a4a','#8a7a68',{sides:6,nodes:6,swell:.15});
      for(let i=0;i<14;i++){const p=cv.getPointAt(.2+.8*i/13);leafAt(sheet({L:.09,W:.07,pf:pKid,nu:8,nv:6,fold:.3,droop:.25,tooth:.3,nt:16,nl:7,c0:'#3f7a2a',c1:'#6aa040',cv:'#b0d088',cu:'#a8c488',seed:rnd()*9}),p.x,p.y,p.z,i*PHI+n,.35,0,1)}
      for(let k=0;k<4;k++){const p=cv.getPointAt(.55+.4*k/3),a=k*PHI;bag.petal.push(at(lathe([[.0005,0],[.004,.004],[.0045,.04],[.003,.06],[.0005,.065]],8,info=>{const m=.8+.4*noise3(info.x*300,info.y*300,info.z*300),c=mix3(rgb('#c8b850'),rgb('#e8d870'),clamp(info.y*14,0,1));return[c[0]*m,c[1]*m,c[2]*m]}),p.x+Math.sin(a)*.01,p.y,p.z+Math.cos(a)*.01,a,1,Math.PI))}}}
  if(id==='manioc'){const cv=curveOf(axis(1.8,.05,R(0,6),.5));stem(bag,cv,.014,.007,'#8a8070','#6a8a58',{sides:7,nodes:12,swell:.35});
    for(let i=0;i<10;i++){const t=.5+.5*i/9,p=cv.getPointAt(t),a=i*PHI,len=R(.28,.4),q=[p.x+Math.sin(a)*len,p.y+.08,p.z+Math.cos(a)*len];stem(bag,curveOf([[p.x,p.y,p.z],[(p.x+q[0])/2,p.y+.14,(p.z+q[2])/2],q]),.004,.0025,'#b0485a','#8a8a58',{sides:5,n:10});
      leafAt(palmate({L:.22,n:7,sp:2.6,sg:.14,mn:.1,cup:.5,crin:.2,c0:'#2f5a2a',c1:'#4f8a3a',cv:'#a8d890',cu:'#7fa868',seed:rnd()*9}),q[0],q[1],q[2],a,.1,0,1)}}
  if(id==='mimosa'){const fe=(x,y,z,a,e,sc)=>leafAt(sheet({L:.012*sc,W:.0022*sc,pf:pLin,nu:2,nv:1,fold:.3,c0:'#4a7a38',c1:'#7aa858',cu:'#a8c488',nl:1,mott:.1,seed:rnd()*9}),x,y,z,a,e,0,1),sub=(x,y,z,a,e,sc)=>pinnate(bag,x,y,z,a,e,.045*sc,3,.1,fe,'#6a5a48','#6a5a48');
    for(let n=0;n<4;n++){const cv=curveOf(axis(R(1.6,2.1),.3,n*1.6,1));stem(bag,cv,.011,.004,'#6a4a3a','#8a6a50',{sides:6,nodes:6,swell:.2});
      for(let i=0;i<8;i++){const p=cv.getPointAt(.25+.7*i/7);pinnate(bag,p.x,p.y,p.z,i*PHI+n,.4,.16,5,.3,sub,'#6a5a48','#6a5a48')}
      for(let k=0;k<6;k++){const p=cv.getPointAt(.7+.3*k/5),a=k*PHI;bag.petal.push(at(lathe([[.0005,0],[.005,.003],[.006,.025],[.0045,.05],[.0005,.055]],8,info=>{const m=.85+.3*noise3(info.x*400,info.y*400,info.z*400),c=mix3(rgb('#f8f0d0'),rgb('#fffaf0'),clamp(info.y*20,0,1));return[c[0]*m,c[1]*m,c[2]*m]}),p.x+Math.sin(a)*.02,p.y,p.z+Math.cos(a)*.02,a,1,.25))}}}
  if(id==='hordeum'){for(let i=0;i<26;i++){const a=i*PHI;leafAt(sheet({L:R(.18,.35),W:.008,pf:pLin,nu:8,nv:2,fold:.4,droop:.55,par:3,c0:'#7aa84a',c1:'#a8c868',cv:'#c8e090',cu:'#9ac070',under:.3,nl:1,seed:rnd()*9}),Math.sin(a)*.012,.005,Math.cos(a)*.012,a,R(.7,1.2),0,1)}
    for(let n=0;n<7;n++){const cv=curveOf(axis(R(.3,.5),.25,n*PHI,1));stem(bag,cv,.0012,.0008,'#8aa860','#c8c890',{sides:4,nodes:4,swell:.4});const c=cv.getPointAt(1);
      bag.petal.push(at(lathe([[.0005,0],[.007,.005],[.008,.04],[.004,.06],[.0005,.065]],6,info=>{const m=.85+.3*noise3(info.x*300,info.y*300,info.z*300),c2=mix3(rgb('#b8c070'),rgb('#d8cc88'),clamp(info.y*15,0,1));return[c2[0]*m,c2[1]*m,c2[2]*m]}),c.x,c.y-.01,c.z,0,1,.1));tuft(c.x,c.y+.03,c.z,40,'#d8d0a0','#b8b080',.045,1.3,.0003)}}

  // ---- troisième série : petites herbes, lichen, lianes (Plantes_1.json)
  const petals=(n,x,y,z,a0,L,W,c0,c1,cv,el=.5)=>{for(let q=0;q<n;q++)petalAt(sheet({L,W,pf:pPet,nu:3,nv:2,fold:.2,droop:.3,c0,c1,cv,nl:2}),x,y,z,a0+q*TAU/n,el,0,1)};
  const vine=(H,turns,r,c0,c1)=>{const pts=[];for(let i=0;i<=40;i++){const t=i/40,a=t*turns*TAU;pts.push([.03+Math.cos(a)*r,H*t,Math.sin(a)*r])}const cv=curveOf(pts);stem(bag,curveOf([[.03,0,0],[.03,H*1.02,0]]),.009,.008,'#8a7a62','#7a6a52',{sides:6,n:12});stem(bag,cv,.0045,.003,c0,c1,{sides:5,n:80});return cv};
  if(id==='arabette'){for(let i=0;i<8;i++){const a=i*PHI;leafAt(sheet({L:.035,W:.012,pf:pOv,nu:5,nv:3,fold:.3,droop:.25,tooth:.15,nt:6,c0:'#6a8a50',c1:'#9ab870',cv:'#c8dca8',cu:'#b0c898',nl:3,seed:rnd()*9}),Math.sin(a)*.008,.004,Math.cos(a)*.008,a,R(.1,.5),0,1)}
    for(let n=0;n<2;n++){const cv=curveOf(axis(R(.25,.35),.1,n*3,.6));stem(bag,cv,.0014,.0008,'#7a9a5a','#a8b870',{sides:4});
      for(let k=0;k<12;k++){const p=cv.getPointAt(.4+.6*k/11),a=k*PHI;petals(4,p.x+Math.sin(a)*.004,p.y,p.z+Math.cos(a)*.004,a,.0035,.0016,'#f8f8f2','#ffffff','#e0e8d0',.5);const cn=coneG(.0005,.014,'#7a9a5a','#a8b870');bag.petal.push(placed(cn,new THREE.Vector3(p.x,p.y-.01*(k>6),p.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a)*.25,0,-Math.cos(a)*.25)),new THREE.Vector3(1,1,1)))}}}
  if(id==='paturin'){for(let i=0;i<20;i++){const a=i*PHI;leafAt(sheet({L:R(.08,.15),W:.004,pf:pLin,nu:6,nv:2,fold:.4,droop:.5,par:2,c0:'#8ac04a',c1:'#b8dc78',cv:'#d0eca0',cu:'#a8d070',under:.3,nl:1,seed:rnd()*9}),Math.sin(a)*.008,.003,Math.cos(a)*.008,a,R(.7,1.2),0,1)}
    for(let n=0;n<6;n++){const cv=curveOf(axis(R(.14,.22),.2,n*PHI,1));stem(bag,cv,.0008,.0005,'#9ac060','#c8d890',{sides:4});const c=cv.getPointAt(1);
      for(let b=0;b<5;b++){const a=b*PHI,q=[c.x+Math.sin(a)*.015,c.y-.01+b*.004,c.z+Math.cos(a)*.015];stem(bag,curveOf([[c.x,c.y-.015,c.z],q]),.0004,.0003,'#b8d080','#c8d890',{sides:3,n:3});for(let k=0;k<3;k++)bag.petal.push(at(dome(.0022,.0035,'#b8d070','#e0e8b0',rnd()*9),q[0]+R(-.003,.003),q[1]+k*.003,q[2]+R(-.003,.003)))}}}
  if(id==='mercuriale'){for(let n=0;n<3;n++){const cv=curveOf(axis(R(.3,.45),.2,n*2.1,1));stem(bag,cv,.0028,.0015,'#8aaa60','#a8c078',{sides:4,nodes:6,swell:.15});
      for(let i=0;i<8;i++){const t=.12+.8*i/7,p=cv.getPointAt(t);for(const sg of [0,Math.PI])leafAt(sheet({L:.05*(1-.35*t),W:.022,pf:pOvate,nu:6,nv:4,fold:.3,droop:.2,tooth:.25,nt:8,c0:'#4a8a38',c1:'#7ab858',cv:'#b8e090',cu:'#9ac878',nl:5,seed:rnd()*9}),p.x,p.y,p.z,i*1.57+sg+n,.4,0,1);
        if(i>3)for(let k=0;k<4;k++)bag.petal.push(at(dome(.0018,.002,'#a8c070','#c8d890',rnd()*9),p.x+R(-.006,.006),p.y+.004+k*.004,p.z+R(-.006,.006)))}}}
  if(id==='heliotrope'){for(let n=0;n<4;n++){const cv=curveOf(axis(R(.2,.32),.35,n*1.6,1));stem(bag,cv,.0022,.0012,'#a8b898','#c8d4b8',{sides:5});
      for(let i=0;i<7;i++){const p=cv.getPointAt(.15+.7*i/6);leafAt(sheet({L:.04,W:.02,pf:pOv,nu:6,nv:4,fold:.3,droop:.3,wave:.15,c0:'#8a9a78',c1:'#b8c6a8',cv:'#e0e8d4',cu:'#d4dcc8',nl:5,mott:.2,seed:rnd()*9}),p.x,p.y,p.z,i*PHI+n,.35,0,1)}
      for(let sp=0;sp<2;sp++){const p=cv.getPointAt(.8+.15*sp),ab=sp*3+n,g2=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(ab)*.03,p.y+.03,p.z+Math.cos(ab)*.03],[p.x+Math.sin(ab)*.06,p.y+.035,p.z+Math.cos(ab)*.06],[p.x+Math.sin(ab)*.075,p.y+.015,p.z+Math.cos(ab)*.075]]);stem(bag,g2,.0012,.0007,'#a8b898','#c8d4b8',{sides:4,n:8});
        for(let k=0;k<12;k++){const q=g2.getPointAt(.1+.9*k/11);petals(5,q.x,q.y+.002,q.z,k,.0035,.0018,'#fafaf4','#ffffff','#e8e8d8',.3)}}}}
  if(id==='tribule'){for(let n=0;n<8;n++){const a=n*PHI,L=R(.25,.45),pts=[];for(let i=0;i<=6;i++){const t=i/6;pts.push([Math.sin(a)*L*t+Math.sin(t*5+n)*.02,.012+.01*Math.sin(t*3),Math.cos(a)*L*t+Math.cos(t*4+n)*.02])}const cv=curveOf(pts);stem(bag,cv,.0022,.0012,'#9a7a58','#8a9a68',{sides:4,n:14});
      for(let i=0;i<6;i++){const p=cv.getPointAt(.15+.8*i/5);pinnate(bag,p.x,p.y,p.z,a+1.4*(i%2?1:-1),.25,.05,5,.1,(x,y,z,aa,ee,sc)=>leafAt(sheet({L:.014*sc,W:.007*sc,pf:pOvate,nu:3,nv:2,fold:.3,c0:'#5a8a48',c1:'#8ab868',cu:'#a8c888',nl:2,seed:rnd()*9}),x,y,z,aa,ee,0,1),'#7a8a58','#6a7a50')}
      const p=cv.getPointAt(.4+.4*(n%3)/2);petals(5,p.x,p.y+.006,p.z,n,.008,.0045,'#f4d020','#f8e460','#d8a808',.45);if(n%2)bag.petal.push(at(dome(.0055,.005,'#8a6a40','#a88858',rnd()*9),p.x+.012,p.y,p.z+.008));}}
  if(id==='lycopode'){for(let n=0;n<6;n++){const a=n*PHI,H=R(.14,.22),lean=R(.1,.3),cv=curveOf(axis(H,lean,a,.5,8));stem(bag,cv,.0035,.0025,'#6a8a4a','#8aa860',{sides:5});
      for(let i=0;i<22;i++){const p=cv.getPointAt(.05+.95*i/21);tuft(p.x,p.y,p.z,6,'#4f7a3a','#8aa858',.011,1.25,.0011)}
      if(n%2){const c=cv.getPointAt(1);stem(bag,curveOf([[c.x,c.y,c.z],[c.x+.012,c.y+.03,c.z],[c.x+.022,c.y+.06,c.z+.01]]),.003,.002,'#6a8a4a','#8aa860',{sides:4,n:6});for(let i=0;i<10;i++)tuft(c.x+.01+i*.001,c.y+.01+i*.005,c.z+.004,5,'#5a8a3a','#9ab860',.009,1.2,.0011)}}}
  if(id==='lichen'){for(let i=0;i<16;i++){const a=i*PHI,r=R(.005,.03);leafAt(sheet({L:R(.025,.05),W:.0065,pf:pLin,nu:6,nv:2,fold:.6,droop:.3,wave:.5,wk:18,tooth:.4,nt:6,c0:'#6a5a34',c1:'#a89860',cv:'#c8b878',cu:'#8a7a48',under:.5,nl:1,mott:.25,seed:rnd()*9}),Math.sin(a)*r,.003,Math.cos(a)*r,a,R(.9,1.4),R(0,6),1)}
    for(let i=0;i<5;i++){const a=rnd()*TAU,r=R(.005,.025);bag.petal.push(at(dome(.003,.0015,'#5a3a24','#7a5030',rnd()*9),Math.sin(a)*r,.02,Math.cos(a)*r))}}
  if(id==='schisandra'||id==='vanille'){const sch=id==='schisandra',cv=vine(2.2,sch?5:4,sch?.022:.02,sch?'#7a5a48':'#6a9a5a',sch?'#6a8a4a':'#5a8a4a');
    for(let i=0;i<(sch?22:14);i++){const t=.1+.88*i/(sch?21:13),p=cv.getPointAt(t),a=i*PHI;
      leafAt(sch?sheet({L:.075,W:.04,pf:pOv,nu:8,nv:5,fold:.3,droop:.3,tooth:.1,nt:8,c0:'#3a7a30',c1:'#6aa84a',cv:'#b0d890',cu:'#8cb872',nl:5,seed:rnd()*9}):sheet({L:.16,W:.045,pf:pLanc,nu:10,nv:5,fold:.5,droop:.3,c0:'#2f6a2a',c1:'#4f9a3f',cv:'#a8d890',cu:'#7ab068',under:.3,nl:6,seed:rnd()*9}),p.x,p.y,p.z,a,.2,0,1)}
    if(sch){const cn=null;for(let k=0;k<6;k++){const p=cv.getPointAt(.35+.12*k),a=k*PHI,gx=p.x+Math.sin(a)*.03,gz=p.z+Math.cos(a)*.03;stem(bag,curveOf([[p.x,p.y,p.z],[gx,p.y-.03,gz],[gx,p.y-.13,gz]]),.0012,.0009,'#a85a48','#c86a58',{sides:4,n:8});for(let j=0;j<16;j++)bag.petal.push(at(dome(.0042,.0045,'#a81a1a','#e83a2a',rnd()*9),gx+R(-.006,.006),p.y-.03-.006*j,gz+R(-.006,.006)))}}
    else{for(let k=0;k<4;k++){const p=cv.getPointAt(.55+.1*k),a=k*PHI,px=p.x+Math.sin(a)*.03,pz=p.z+Math.cos(a)*.03;for(let q=0;q<5;q++)petalAt(sheet({L:.04,W:.008,pf:pLanc,nu:4,nv:2,fold:.4,droop:.2,c0:'#c8d070',c1:'#e8e898',cv:'#a8b850',nl:1}),px,p.y,pz,a+q*1.25,.45,0,1);petalAt(sheet({L:.035,W:.016,pf:pPet,nu:4,nv:3,fold:.5,droop:.3,c0:'#e8e8a8',c1:'#f8f4c0',cv:'#d8c850',nl:3}),px,p.y,pz,a,.05,0,1)}}}

  // ---- quatrième série : plantes emblématiques de Plantes.json / Plantes_1.json
  const pBroad=u=>Math.pow(Math.sin(Math.PI*Math.pow(u,.6)),.5);
  const umbel=(c,rays,R0,h,nf,c0,c1)=>{for(let r=0;r<rays;r++){const a=r*PHI,rr=R0*(.6+.4*((r%3)/2)),ex=c.x+Math.sin(a)*rr,ez=c.z+Math.cos(a)*rr,ey=c.y+h-Math.pow(rr/R0,2)*h*.5;stem(bag,curveOf([[c.x,c.y,c.z],[(c.x+ex)/2,c.y+h*.6,(c.z+ez)/2],[ex,ey,ez]]),.0016,.0008,'#9aaa7a','#b8c898',{sides:4,n:5});
    for(let f=0;f<nf;f++){const b=f*PHI,rf=.018*Math.sqrt(f/nf);bag.petal.push(at(dome(.0028,.003,c0,c1,rnd()*9),ex+Math.sin(b)*rf,ey+.006,ez+Math.cos(b)*rf))}}};
  const rosette=(n,mk)=>{for(let i=0;i<n;i++){const a=i*PHI;mk(Math.sin(a)*.015,.015,Math.cos(a)*.015,a,i)}};
  if(id==='digitale'){const lf=(L,W,x,y,z,a,e)=>leafAt(sheet({L,W,pf:pOv,nu:10,nv:6,fold:.35,droop:.3,wave:.25,wk:12,tooth:.2,nt:10,nl:8,latv:.35,mott:.2,nz:22,c0:'#5a7a44',c1:'#8aa070',cv:'#c8d4b0',cu:'#c0ccaa',under:.55,seed:rnd()*9}),x,y,z,a,e,0,1);
    rosette(7,(x,y,z,a)=>lf(R(.18,.26),.075,x,y,z,a,R(.35,.65)));const cv=curveOf(axis(1.3,.08,R(0,6),.6));stem(bag,cv,.009,.004,'#6a8a4a','#9aaa7a',{sides:6,nodes:5,swell:.15});
    for(let i=0;i<9;i++){const p=cv.getPointAt(.08+.4*i/8);lf(.14*(1-.5*i/8),.05*(1-.4*i/8),p.x,p.y,p.z,i*PHI,.5)}
    const bell=(len,r,bud)=>lathe([[.002,0],[r*.45,len*.1],[r*.75,len*.4],[r,len*.8],[r*.95,len]],10,info=>{const t=clamp(info.y/len,0,1),m=.9+.2*noise3(info.x*300,info.y*300,info.z*300),c=mix3(rgb(bud?'#7a9a58':'#b83a8a'),rgb(bud?'#a0b878':'#eab0d4'),t),sp=bud?0:sstep(.7,.95,t)*(noise3(info.x*700,info.y*700,info.z*700)>.62?.7:0),d=mix3(c,rgb('#5a1a48'),sp);return[d[0]*m,d[1]*m,d[2]*m]});
    for(let k=0;k<24;k++){const t=.42+.58*k/23,p=cv.getPointAt(t),a=k*2.5,bud=k>19,len=bud?.012:.04*(1-.25*t),r=bud?.005:.014;bag.petal.push(at(bell(len,r,bud),p.x+Math.sin(a)*.012,p.y,p.z+Math.cos(a)*.012,a,1,bud?Math.PI*.2:Math.PI*.82))}}
  if(id==='lavande'){for(let i=0;i<30;i++){const a=i*PHI;leafAt(sheet({L:R(.05,.08),W:.0035,pf:pLin,nu:4,nv:2,fold:.7,droop:.3,c0:'#6a8a70',c1:'#a8c0a8',cu:'#d0dcd0',under:.8,nl:1,seed:rnd()*9}),Math.sin(a)*.03,.04,Math.cos(a)*.03,a,R(.5,1.1),0,1)}
    for(let n=0;n<22;n++){const a=n*PHI,cv=curveOf(axis(R(.3,.5),.25,a,.4));stem(bag,cv,.0012,.0007,'#7a9a68','#9ab088',{sides:4,n:8});const c=cv.getPointAt(1);
      bag.petal.push(at(lathe([[.0004,0],[.005,.004],[.0065,.03],[.005,.05],[.0004,.056]],8,info=>{const m=.8+.4*noise3(info.x*400,info.y*400,info.z*400),c2=mix3(rgb('#5a3a98'),rgb('#9a7ad0'),clamp(info.y*14,0,1));return[c2[0]*m,c2[1]*m,c2[2]*m]}),c.x,c.y-.01,c.z,0,1));
      for(let w=0;w<5;w++)bag.petal.push(at(dome(.0045,.004,'#6a4aa8','#a888d8',rnd()*9),c.x+R(-.003,.003),c.y-.008+w*.01,c.z+R(-.003,.003)))}}
  if(id==='coquelicot'){rosette(7,(x,y,z,a)=>leafAt(sheet({L:R(.09,.12),W:.03,pf:pLanc,nu:9,nv:5,fold:.3,droop:.35,tooth:.6,nt:6,wave:.3,c0:'#5a8a40',c1:'#8ab060',cv:'#c0d8a0',cu:'#a8c888',nl:4,seed:rnd()*9}),x,y,z,a,R(.3,.6),0,1));
    for(let n=0;n<4;n++){const cv=curveOf(axis(R(.55,.8),.15,n*1.6,.6));stem(bag,cv,.0025,.0013,'#7a9a58','#a8b878',{sides:5,nodes:4,swell:.1});
      for(let i=0;i<4;i++){const p=cv.getPointAt(.15+.4*i/3);leafAt(sheet({L:.06*(1-.4*i/4),W:.02,pf:pLanc,nu:6,nv:3,fold:.3,tooth:.5,nt:5,c0:'#5a8a40',c1:'#8ab060',cu:'#a8c888',nl:3}),p.x,p.y,p.z,i*PHI+n,.5,0,1)}
      const c=cv.getPointAt(1);if(n<3){for(let q=0;q<4;q++)petalAt(sheet({L:.04,W:.045,pf:pBroad,nu:6,nv:6,fold:.1,droop:.3,wave:.5,wk:7,c0:'#2a0a08',c1:'#e8301c',cv:'#a01810',nl:5,mott:.1}),c.x,c.y,c.z,q*1.57+.3,.6,0,1);bag.petal.push(at(dome(.008,.01,'#8aa050','#a8b868',rnd()*9),c.x,c.y,c.z));tuft(c.x,c.y+.006,c.z,28,'#2a1a3a','#5a3a6a',.012,1.2,.0006)}
      else bag.petal.push(at(dome(.007,.014,'#b04a3a','#8a8a58',rnd()*9),c.x,c.y-.012,c.z,0,1,Math.PI*.9))}}
  if(id==='bleuet'){for(let n=0;n<5;n++){const cv=curveOf(axis(R(.5,.75),.2,n*1.3,.8));stem(bag,cv,.0022,.0012,'#7a9a68','#a0b088',{sides:5,nodes:5,swell:.1});
      for(let i=0;i<6;i++){const p=cv.getPointAt(.1+.5*i/5);leafAt(sheet({L:.09*(1-.5*i/6),W:.005,pf:pLin,nu:6,nv:2,fold:.5,droop:.3,c0:'#6a8a70',c1:'#98b098',cu:'#c8d4c0',under:.7,nl:1}),p.x,p.y,p.z,i*PHI+n,.5,0,1)}
      const c=cv.getPointAt(1);for(let q=0;q<13;q++)petalAt(sheet({L:.02,W:.005,pf:pPet,nu:3,nv:2,fold:.4,droop:.2,tooth:.5,nt:3,c0:'#1a3ab8',c1:'#4a7af0',cv:'#2a4ad0',nl:1}),c.x,c.y,c.z,q*TAU/13,.45,0,1);
      tuft(c.x,c.y+.003,c.z,18,'#4a1a6a','#8a4aa8',.015,.6,.0008);bag.petal.push(at(dome(.006,.008,'#5a7a48','#8a9a60',rnd()*9),c.x,c.y-.007,c.z))}}
  if(id==='tournesol'){const cv=curveOf(axis(1.8,.05,R(0,6),.4));stem(bag,cv,.014,.008,'#5a7a3a','#8a9a5a',{sides:7,nodes:8,swell:.1});
    for(let i=0;i<9;i++){const p=cv.getPointAt(.1+.7*i/8),a=i*PHI,q=petiole(p.x,p.y,p.z,a,.08,.03,'#5a7a3a','#7a9a50');leafAt(sheet({L:.22,W:.16,pf:pCord,nu:12,nv:9,fold:.2,droop:.3,wave:.15,tooth:.25,nt:14,nl:7,latv:.35,c0:'#2f6a28',c1:'#5a9a3a',cv:'#a8d080',cu:'#8cb872',nz:16,seed:rnd()*9}),q[0],q[1],q[2],a,.3,0,1)}
    const c=cv.getPointAt(1);bag.petal.push(at(dome(.1,.012,'#4a2a10','#8a5a20',rnd()*9),c.x,c.y,c.z));
    for(let k=0;k<60;k++){const a=k*PHI,r=.09*Math.sqrt(k/60);bag.petal.push(at(dome(.005,.004,'#6a3a14','#c08a30',rnd()*9),c.x+Math.sin(a)*r,c.y+.011,c.z+Math.cos(a)*r))}
    for(let q=0;q<32;q++)petalAt(sheet({L:.065,W:.02,pf:pLanc,nu:4,nv:3,fold:.15,droop:.2,c0:'#e8a010',c1:'#f8d030',cv:'#d89010',nl:1}),c.x,c.y,c.z,q*TAU/32,.12,0,1)}
  if(id==='angelique'||id==='fenouil'){const an=id==='angelique',cv=curveOf(axis(an?1.6:1.4,.05,R(0,6),.4));stem(bag,cv,an?.022:.011,an?.01:.005,an?'#6a8a50':'#6a9a78',an?'#a8a870':'#9ab898',{sides:8,nodes:5,swell:.2});
    const lfl=(x,y,z,a,e,sc)=>leafAt(an?sheet({L:.09*sc,W:.05*sc,pf:pOvate,nu:6,nv:4,fold:.3,tooth:.35,nt:8,nl:5,c0:'#3f7a2f',c1:'#6aa840',cv:'#b0d888',cu:'#8cb872',seed:rnd()*9}):sheet({L:.05*sc,W:.0009,pf:pLin,nu:4,nv:1,fold:.2,droop:.3,c0:'#4f8a58',c1:'#8ab88a',cu:'#a8c8a8',nl:1}),x,y,z,a,e,0,1);
    const pin=(x,y,z,a,e,sc)=>pinnate(bag,x,y,z,a,e,(an?.2:.07)*sc,an?3:4,.2,lfl,'#6a8a50','#5a7a45');
    for(let i=0;i<(an?5:9);i++){const a=i*1.3;pinnate(bag,Math.sin(a)*.03,.02,Math.cos(a)*.03,a,.7,an?.5:.3,an?3:6,.4,pin,'#6a8a50','#5a7a45')}
    for(let i=0;i<3;i++){const p=cv.getPointAt(.25+.2*i);pinnate(bag,p.x,p.y,p.z,i*2.1,.5,an?.35:.25,an?3:5,.35,pin,'#6a8a50','#5a7a45')}
    const c=cv.getPointAt(1);umbel(c,an?14:12,an?.13:.1,.06,an?8:6,an?'#e4eccc':'#e0c820',an?'#f4f8e4':'#f4e050');
    for(let u=0;u<2;u++){const p=cv.getPointAt(.7+.1*u),ab=u*3+1,g2=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(ab)*.05,p.y+.12,p.z+Math.cos(ab)*.05],[p.x+Math.sin(ab)*.1,p.y+.25,p.z+Math.cos(ab)*.1]]);stem(bag,g2,.004,.002,'#8a9a68','#a8b888',{sides:5,n:8});const e=g2.getPointAt(1);umbel(e,9,an?.08:.06,.04,5,an?'#e4eccc':'#e0c820',an?'#f4f8e4':'#f4e050')}}
  if(id==='prele'){for(let n=0;n<12;n++){const a=n*PHI,cv=curveOf(axis(R(.2,.4),.1,a,.4));stem(bag,cv,.0035,.0025,'#7a9a58','#a8b878',{sides:6,n:12,nodes:4,swell:.5});
      for(let k=1;k<=4;k++){const t=k/5,p=cv.getPointAt(t);for(let b=0;b<6;b++){const ab=b*TAU/6+k,L2=.05*(1-t*.5),q=[p.x+Math.sin(ab)*L2,p.y+L2*.5,p.z+Math.cos(ab)*L2];stem(bag,curveOf([[p.x,p.y,p.z],q]),.0009,.0004,'#6a8a48','#8aa860',{sides:3,n:3})}}}}
  if(id==='fougere'){const pn=(x,y,z,a,e,sc)=>leafAt(sheet({L:.11*sc,W:.022*sc,pf:pLanc,nu:6,nv:3,fold:.3,droop:.2,tooth:.5,nt:9,c0:'#2f6a2a',c1:'#5a9a3f',cv:'#a0d080',cu:'#6aa058',nl:6,seed:rnd()*9}),x,y,z,a,e,0,1);
    for(let i=0;i<14;i++){const a=i*PHI;pinnate(bag,Math.sin(a)*.03,.02,Math.cos(a)*.03,a,R(.75,1.05),R(.7,.95),12,.65,pn,'#5a7a3a','#4a6a30')}
    for(let i=0;i<3;i++){const pts=[];for(let k=0;k<=12;k++){const t=k/12,r=.025*(1-t)+.004,an=t*7;pts.push([Math.sin(i*2.1)*.04+Math.cos(an)*r*.3,.08+.12*t+Math.sin(an)*r*.3*0,Math.cos(i*2.1)*.04+Math.sin(an)*r])}stem(bag,curveOf(pts),.0035,.0012,'#a8c060','#7aa040',{sides:5,n:24})}}
  if(id==='bourrache'){rosette(7,(x,y,z,a)=>leafAt(sheet({L:.13,W:.06,pf:pOv,nu:9,nv:6,fold:.3,droop:.3,wave:.3,nz:30,mott:.3,nl:6,c0:'#5a7a4a',c1:'#8aa878',cv:'#d0e0c8',cu:'#c0d0b8',under:.5,seed:rnd()*9}),x,y,z,a,R(.3,.6),0,1));
    for(let n=0;n<4;n++){const cv=curveOf(axis(R(.5,.7),.25,n*1.6,.8));stem(bag,cv,.004,.002,'#8aa878','#b8c8a8',{sides:5,nodes:4,swell:.1});
      for(let i=0;i<4;i++){const p=cv.getPointAt(.15+.4*i/3);leafAt(sheet({L:.09*(1-.4*i/4),W:.04,pf:pOv,nu:6,nv:4,fold:.3,wave:.25,nz:30,mott:.3,c0:'#5a7a4a',c1:'#8aa878',cu:'#c0d0b8',nl:4}),p.x,p.y,p.z,i*PHI+n,.4,0,1)}
      for(let k=0;k<8;k++){const p=cv.getPointAt(.7+.3*k/7),a=k*PHI+n;for(let q=0;q<5;q++)petalAt(sheet({L:.014,W:.006,pf:pLanc,nu:3,nv:2,fold:.2,c0:'#3a6ae0',c1:'#8ab0f8',nl:1}),p.x+Math.sin(a)*.012,p.y,p.z+Math.cos(a)*.012,a+q*TAU/5,-.2,0,1);tuft(p.x+Math.sin(a)*.012,p.y,p.z+Math.cos(a)*.012,5,'#2a1a4a','#5a3a7a',.01,.3,.0007)}}}
  if(id==='echinacee'){for(let n=0;n<3;n++){const cv=curveOf(axis(R(.6,.85),.15,n*2.1,.6));stem(bag,cv,.004,.002,'#6a8a4a','#9aaa6a',{sides:5,nodes:5,swell:.1});
      for(let i=0;i<7;i++){const p=cv.getPointAt(.1+.6*i/6);leafAt(sheet({L:.1*(1-.4*i/7),W:.03,pf:pLanc,nu:7,nv:4,fold:.3,droop:.25,nl:4,mott:.15,c0:'#3a6a2f',c1:'#6a9a48',cv:'#a8d088',cu:'#8cb872',seed:rnd()*9}),p.x,p.y,p.z,i*PHI+n,.4,0,1)}
      const c=cv.getPointAt(1);bag.petal.push(at(lathe([[.0004,0],[.02,.004],[.026,.016],[.018,.03],[.006,.038],[.0004,.04]],12,info=>{const m=.8+.4*noise3(info.x*500,info.y*500,info.z*500),c2=mix3(rgb('#8a3a10'),rgb('#d87a1c'),clamp(info.y*25,0,1));return[c2[0]*m,c2[1]*m,c2[2]*m]},info=>.0015*Math.sin(info.a*18)*Math.sin(info.y*200)),c.x,c.y,c.z));
      for(let q=0;q<14;q++)petalAt(sheet({L:.05,W:.012,pf:pLanc,nu:4,nv:3,fold:.15,droop:.8,c0:'#a83a90',c1:'#e070c0',cv:'#c050a8',nl:1}),c.x,c.y+.006,c.z,q*TAU/14,-.25,0,1)}}
  if(id==='molene'){rosette(8,(x,y,z,a)=>leafAt(sheet({L:R(.22,.3),W:.09,pf:pOv,nu:10,nv:6,fold:.3,droop:.35,mott:.35,nz:30,nl:7,c0:'#8a9a78',c1:'#c8d0b8',cv:'#e8ecd8',cu:'#dce2cc',seed:rnd()*9}),x,y,z,a,R(.3,.6),0,1));
    const cv=curveOf(axis(1.6,.05,R(0,6),.4));stem(bag,cv,.01,.005,'#8a9a68','#b8c098',{sides:6,nodes:6,swell:.15});
    for(let i=0;i<10;i++){const p=cv.getPointAt(.08+.45*i/9);leafAt(sheet({L:.15*(1-.6*i/10),W:.05*(1-.5*i/10),pf:pOv,nu:6,nv:4,fold:.3,mott:.35,nz:30,c0:'#8a9a78',c1:'#c8d0b8',cu:'#dce2cc',nl:5}),p.x,p.y,p.z,i*PHI,.5,0,1)}
    for(let k=0;k<55;k++){const p=cv.getPointAt(.55+.45*k/54),a=k*PHI,px=p.x+Math.sin(a)*.012,pz=p.z+Math.cos(a)*.012;for(let q=0;q<5;q++)petalAt(sheet({L:.009,W:.008,pf:pBroad,nu:2,nv:2,fold:.2,c0:'#e8b810',c1:'#f8dc30',nl:1}),px,p.y,pz,a+q*TAU/5,.4,0,1)}}
  if(id==='pissenlit'){rosette(14,(x,y,z,a)=>leafAt(sheet({L:R(.14,.22),W:.035,pf:pLanc,nu:10,nv:4,fold:.4,droop:.3,tooth:.6,nt:6,wave:.25,nl:5,midv:.8,c0:'#3f7a2a',c1:'#6aa83f',cv:'#d0e8a8',cu:'#8cb872',seed:rnd()*9}),x,y,z,a,R(.1,.5),0,1));
    for(let n=0;n<4;n++){const cv=curveOf(axis(R(.18,.3),.15,n*1.6+.5,.6));stem(bag,cv,.003,.0022,'#8ab070','#a8c888',{sides:5,n:8});const c=cv.getPointAt(1);
      if(n<3){for(let q=0;q<26;q++)petalAt(sheet({L:.02,W:.0035,pf:pPet,nu:3,nv:2,fold:.2,c0:'#f0c008',c1:'#f8e040',cv:'#d8a808',nl:1}),c.x,c.y,c.z,q*TAU/26,.4+.2*(q%2),0,1)}
      else{const cn=coneG(.0003,.022,'#f4f4f0','#ffffff');for(let j=0;j<70;j++){const v=new THREE.Vector3(rnd()-.5,rnd()-.1,rnd()-.5).normalize();bag.petal.push(placed(cn,new THREE.Vector3(c.x,c.y+.004,c.z),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v),new THREE.Vector3(1,1,1)))}bag.petal.push(at(dome(.004,.004,'#8a7a48','#a89868',rnd()*9),c.x,c.y,c.z))}}}
  if(id==='chardon'){rosette(8,(x,y,z,a)=>leafAt(sheet({L:R(.25,.35),W:.11,pf:pOv,nu:12,nv:7,fold:.3,droop:.35,tooth:.6,nt:8,wave:.4,nl:8,latv:.9,midv:.9,c0:'#2f6a2a',c1:'#4a8a38',cv:'#f4f4ec',cu:'#8cb872',seed:rnd()*9}),x,y,z,a,R(.25,.55),0,1));
    const cv=curveOf(axis(1.2,.1,R(0,6),.5));stem(bag,cv,.009,.005,'#5a7a40','#8a9a5a',{sides:6,nodes:5,swell:.15});
    for(let i=0;i<6;i++){const p=cv.getPointAt(.12+.5*i/5);leafAt(sheet({L:.14*(1-.4*i/6),W:.05,pf:pOv,nu:8,nv:5,fold:.3,tooth:.6,nt:7,wave:.4,nl:6,latv:.9,midv:.9,c0:'#2f6a2a',c1:'#4a8a38',cv:'#f4f4ec',cu:'#8cb872'}),p.x,p.y,p.z,i*PHI,.5,0,1)}
    for(let h=0;h<3;h++){const p=cv.getPointAt(.75+.12*h),a=h*2.1,c={x:p.x+Math.sin(a)*.04*h,y:p.y+.05+.03*h,z:p.z+Math.cos(a)*.04*h};stem(bag,curveOf([[p.x,p.y,p.z],[c.x,c.y-.02,c.z]]),.003,.0025,'#5a7a40','#7a9a58',{sides:5,n:5});
      bag.petal.push(at(dome(.022,.028,'#3f6a30','#6a9a48',rnd()*9),c.x,c.y-.025,c.z));tuft(c.x,c.y,c.z,40,'#4f7a3a','#7aa858',.02,1.2,.001);tuft(c.x,c.y+.012,c.z,60,'#8a2a9a','#d060e0',.028,.7,.0006)}}
  if(id==='roseau'){for(let n=0;n<8;n++){const H=R(1.8,2.4),a=n*PHI,cv=curveOf(axis(H,.12,a,.4));stem(bag,cv,.007,.004,'#8aa060','#a8b878',{sides:6,n:20,nodes:12,swell:.3});
      for(let i=0;i<12;i++){const p=cv.getPointAt(.1+.78*i/11);leafAt(sheet({L:R(.4,.55),W:.022,pf:pSword,nu:10,nv:3,fold:.5,droop:.7,par:5,c0:'#6a9a48',c1:'#9ac068',cv:'#c0e090',cu:'#a0c078',under:.3,seed:rnd()*9}),p.x,p.y,p.z,i*PHI+n,.45,0,1)}
      const c=cv.getPointAt(1);tuft(c.x,c.y-.05,c.z,70,'#a8908a','#d8c8b8',.05,.7,.0014);tuft(c.x,c.y-.1,c.z,40,'#8a7a70','#c8b8a8',.04,.9,.0014)}}
  if(id==='saule'){const H=8.5,tr=curveOf([[0,0,0],[.15,H*.25,.05],[.05,H*.55,-.1],[-.1,H*.75,0]]);stem(bag,tr,.38,.14,'#4f4232','#6a5c48',{sides:9,n:24,nodes:9,swell:.12});
    for(let b=0;b<6;b++){const a=b*PHI+R(0,.5),p=tr.getPointAt(.55+.4*b/5),L=R(2.4,3.4),e=[p.x+Math.sin(a)*L,p.y+L*.55,p.z+Math.cos(a)*L],br=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(a)*L*.4,p.y+L*.4,p.z+Math.cos(a)*L*.4],e]);stem(bag,br,.1,.03,'#4f4232','#7a6a4a',{sides:6,n:20});
      for(let k=0;k<34;k++){const q=br.getPointAt(.25+.75*k/33),d=R(2.5,5),ox=R(-.15,.15),oz=R(-.15,.15),wc=curveOf([[q.x,q.y,q.z],[q.x+Math.sin(a)*.2+ox,q.y-d*.3,q.z+Math.cos(a)*.2+oz],[q.x+Math.sin(a)*.3+ox,q.y-d*.7,q.z+Math.cos(a)*.3+oz],[q.x+Math.sin(a)*.3+ox,q.y-d,q.z+Math.cos(a)*.3+oz]]);
        stem(bag,wc,.007,.003,'#8a9a4a','#b0b860',{sides:4,n:6});
        for(let j=1;j<=9;j++){const p2=wc.getPointAt(j/10),sd=j%2?1:-1;leafAt(sheet({L:.1,W:.011,pf:pOvate,nu:3,nv:2,fold:.3,droop:.3,c0:'#7f9a3a',c1:'#a6b84a',cu:'#c4d08a',cv:'#d4dc8a',nl:4,seed:rnd()*9}),p2.x,p2.y,p2.z,a+sd*1.4,-.9,0,1)}}}}
  if(id==='nenuphar'){for(let i=0;i<5;i++){const a=i*1.3,r=i?R(.3,.7):0,rad=R(.18,.3),pad=lathe([[.0003,.002],[rad*.45,.003],[rad*.9,.007],[rad,.012],[rad*.96,.004]],28,info=>{const v=Math.pow(Math.abs(Math.sin(info.a*11)),12)*sstep(.08,.5,info.r/rad),m=.9+.2*noise3(info.x*20,info.y*20,info.z*20),c=mix3(mix3(rgb('#2f6a30'),rgb('#4f8a3a'),clamp(info.r/rad,0,1)),rgb('#b5c47a'),v*.5);return[c[0]*m,c[1]*m,c[2]*m]});bag.leaf.push(at(pad,Math.sin(a)*r,0,Math.cos(a)*r,R(0,6)))}
    for(let ring=0;ring<3;ring++){const n=ring?8:6;for(let q=0;q<n;q++)petalAt(sheet({L:.07-.012*ring,W:.018,pf:pPet,nu:5,nv:3,fold:.3,droop:.15,c0:'#f4d8e0',c1:'#fff6f6',cv:'#f0a0c0',nl:3,mott:.05}),.12,.012,.05,q*TAU/n+ring*.3,.35+ring*.35,0,1)}
    bag.petal.push(at(dome(.018,.008,'#e8b020','#f4d060',rnd()*9),.12,.014,.05))}
  if(id==='massette'){const sp=lathe([[.0003,0],[.018,.01],[.02,.1],[.02,.15],[.012,.19],[.0003,.2]],10,info=>{const m=.8+.4*noise3(info.x*300,info.y*300,info.z*300),c=mix3(rgb('#5a3a24'),rgb('#7a5030'),clamp(info.y*5,0,1));return[c[0]*m,c[1]*m,c[2]*m]});
    for(let i=0;i<6;i++){const x=R(-.25,.25),z=R(-.25,.25),h=R(1.1,1.6);stem(bag,curveOf([[x,0,z],[x+.03,h*.5,z],[x+.05,h,z]]),.007,.004,'#6a8a45','#8aa05a',{sides:5,n:8});
      if(i<4)bag.petal.push(at(sp,x+.05,h*.8,z));
      for(let b=0;b<2;b++)leafAt(sheet({L:R(1,1.4),W:.014,pf:pSword,nu:12,nv:3,fold:.5,droop:.8,par:5,c0:'#4a7a38',c1:'#7a9a50',cu:'#8fa868',cv:'#9ab870',under:.3,seed:rnd()*9}),x,0,z,rnd()*TAU,1.3,0,1)}}
  // ---- cinquième série : plantes médicinales courantes (camomille, menthe, sauge, ortie, plantain, millepertuis, souci, belladone, consoude, valériane)
  const bellG=(len,r,c0,c1,spot)=>{const a=rgb(c0),b=rgb(c1);return lathe([[.0015,0],[r*.5,len*.15],[r*.8,len*.5],[r,len*.85],[r*.9,len]],10,info=>{const t=clamp(info.y/len,0,1),m=.88+.24*noise3(info.x*300,info.y*300,info.z*300),c=mix3(a,b,t),d=spot?mix3(c,rgb(spot),sstep(.55,.95,t)*(noise3(info.x*500,info.y*500,info.z*500)>.55?.5:.15)):c;return[d[0]*m,d[1]*m,d[2]*m]})};
  const berry=(r,c0,c1)=>{const a=rgb(c0),b=rgb(c1);return lathe([[.0003,0],[r*.75,r*.12],[r,r],[r*.75,r*1.88],[.0003,r*2]],8,info=>{const c=mix3(a,b,clamp(info.y/(r*2),0,1)),m=.85+.3*noise3(info.x*600,info.y*600,info.z*600);return[c[0]*m,c[1]*m,c[2]*m]})};
  if(id==='camomille'){const fe=(x,y,z,az,el,s)=>leafAt(sheet({L:.011*s,W:.0014*s,pf:pLin,nu:3,nv:1,fold:.3,c0:'#4a8a3a',c1:'#7ab058',cu:'#a0c880',nl:1,seed:rnd()*9}),x,y,z,az,el,0,1);
    const sub=(x,y,z,a,e,s)=>pinnate(bag,x,y,z,a,e,.03*s,3,.15,fe,'#5a8a40','#5a8a40');
    for(let i=0;i<7;i++){const a=i*PHI;pinnate(bag,Math.sin(a)*.015,.015,Math.cos(a)*.015,a,R(.5,.8),R(.07,.1),5,.3,sub,'#5a8a40','#5a8a40')}
    for(let n=0;n<5;n++){const cv=curveOf(axis(R(.3,.5),.25,n*1.3,.8));stem(bag,cv,.0022,.0011,'#7aa058','#a0b878',{sides:5,nodes:5,swell:.1});
      for(let i=0;i<4;i++){const p=cv.getPointAt(.1+.5*i/3);pinnate(bag,p.x,p.y,p.z,i*PHI+n,.4,.07*(1-.3*i/4),5,.25,sub,'#5a8a40','#5a8a40')}
      const c=cv.getPointAt(1);
      bag.petal.push(at(lathe([[.0003,0],[.006,.003],[.0075,.012],[.005,.02],[.0003,.024]],10,info=>{const m=.85+.3*noise3(info.x*500,info.y*500,info.z*500),c2=mix3(rgb('#d8a010'),rgb('#f8d838'),clamp(info.y*40,0,1));return[c2[0]*m,c2[1]*m,c2[2]*m]}),c.x,c.y,c.z));
      for(let q=0;q<15;q++)petalAt(sheet({L:.017,W:.0035,pf:pLanc,nu:4,nv:2,fold:.2,droop:.5,c0:'#f0f0e4',c1:'#ffffff',cv:'#e0e4d0',nl:1}),c.x,c.y+.002,c.z,q*TAU/15,-.3,0,1)}}
  if(id==='menthe'){const lf=(s,x,y,z,a,e)=>leafAt(sheet({L:.07*s,W:.035*s,pf:pOvate,nu:8,nv:5,fold:.3,droop:.25,tooth:.35,nt:12,nl:6,latv:.5,mott:.14,nz:20,c0:'#2f5a30',c1:'#4f8a42',cv:'#8a6a8a',cu:'#7aa066',under:.5,seed:rnd()*9}),x,y,z,a,e,0,1);
    for(let n=0;n<5;n++){const cv=curveOf(axis(R(.4,.6),.15,n*1.3,.5));stem(bag,cv,.0032,.0017,'#6a4a5a','#7a9a5a',{sides:4,nodes:7,swell:.2});
      for(let i=0;i<7;i++){const t=.08+.62*i/6,p=cv.getPointAt(t),s=1-.45*t;for(const sg of [0,Math.PI])lf(s,p.x,p.y,p.z,i*1.57+n+sg,.45)}
      for(let k=0;k<5;k++){const p=cv.getPointAt(.7+.3*k/4);for(let w=0;w<7;w++){const a=w*TAU/7+k;bag.petal.push(at(dome(.0035,.004,'#8a5ab0','#c8a0e0',rnd()*9),p.x+Math.sin(a)*.007,p.y,p.z+Math.cos(a)*.007))}}}}
  if(id==='sauge'){const lf=(L,W,x,y,z,a,e)=>leafAt(sheet({L,W,pf:pOv,nu:9,nv:5,fold:.2,droop:.3,wave:.3,wk:14,nz:40,mott:.4,nl:9,latv:.5,c0:'#6f8f70',c1:'#a0b8a0',cv:'#d0dcc8',cu:'#c8d4c0',under:.55,seed:rnd()*9}),x,y,z,a,e,0,1);
    rosette(7,(x,y,z,a)=>lf(R(.09,.13),.035,x,y,z,a,R(.3,.6)));
    for(let n=0;n<3;n++){const cv=curveOf(axis(R(.5,.7),.12,n*2.1,.5));stem(bag,cv,.003,.0016,'#7a9a78','#a8bca0',{sides:4,nodes:4,swell:.15});
      for(let i=0;i<4;i++){const p=cv.getPointAt(.1+.3*i/3);for(const sg of [0,Math.PI])lf(.07*(1-.3*i/4),.025,p.x,p.y,p.z,i*1.57+n+sg,.4)}
      for(let k=0;k<6;k++){const p=cv.getPointAt(.55+.45*k/5);for(let w=0;w<2;w++){const a=w*Math.PI+k*.9;bag.petal.push(at(bellG(.022,.005,'#6a4ab0','#a890e0'),p.x,p.y,p.z,a,1,Math.PI*.38));bag.petal.push(at(dome(.006,.003,'#5a3a98','#8a6ad0',rnd()*9),p.x+Math.sin(a)*.014,p.y+.006,p.z+Math.cos(a)*.014))}}}}
  if(id==='ortie'){const lf=(s,x,y,z,a,e)=>leafAt(sheet({L:.09*s,W:.055*s,pf:pCord,nu:8,nv:5,fold:.25,droop:.3,tooth:.6,nt:13,nl:6,latv:.5,mott:.16,nz:24,c0:'#2f5a28',c1:'#4f8a3a',cv:'#a0cc80',cu:'#7aa862',seed:rnd()*9}),x,y,z,a,e,0,1);
    for(let n=0;n<3;n++){const cv=curveOf(axis(R(.7,1),.08,n*2.1,.5));stem(bag,cv,.0045,.0022,'#6a8a4a','#9aaa6a',{sides:4,nodes:7,swell:.2});
      for(let i=0;i<7;i++){const t=.08+.8*i/6,p=cv.getPointAt(t),s=1-.4*t;for(const sg of [0,Math.PI]){const a=i*1.57+n+sg,q=petiole(p.x,p.y,p.z,a,.025*s,.012,'#6a8a4a','#8aaa5a');lf(s,q[0],q[1],q[2],a,.3);
          if(i>2){const g=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(a)*.03,p.y+.025,p.z+Math.cos(a)*.03],[p.x+Math.sin(a)*.045,p.y-.01,p.z+Math.cos(a)*.045],[p.x+Math.sin(a)*.05,p.y-.05,p.z+Math.cos(a)*.05]]);stem(bag,g,.0008,.0006,'#9ab070','#b8c888',{sides:3,n:8});
            for(let k=0;k<10;k++){const q2=g.getPointAt(.25+.75*k/9);bag.petal.push(at(dome(.0025,.003,'#a8b868','#d0d890',rnd()*9),q2.x+R(-.003,.003),q2.y,q2.z+R(-.003,.003)))}}}}}}
  if(id==='plantain'){rosette(6,(x,y,z,a)=>leafAt(sheet({L:R(.14,.2),W:.028,pf:pLanc,nu:12,nv:4,fold:.4,droop:.3,par:3,nl:1,c0:'#3a6a30',c1:'#6a9a48',cv:'#a8cc80',cu:'#8cb470',under:.3,seed:rnd()*9}),x,y,z,a,R(.45,.8),0,1));
    for(let n=0;n<4;n++){const a=n*PHI,cv=curveOf(axis(R(.25,.38),.12,a,.3));stem(bag,cv,.0025,.0015,'#6a8a50','#8a9a68',{sides:5,n:10});const c=cv.getPointAt(1);
      bag.petal.push(at(lathe([[.0003,0],[.006,.004],[.0075,.03],[.006,.055],[.0003,.062]],8,info=>{const m=.75+.5*noise3(info.x*500,info.y*500,info.z*500),c2=mix3(rgb('#4a3020'),rgb('#7a5a38'),clamp(info.y*14,0,1));return[c2[0]*m,c2[1]*m,c2[2]*m]}),c.x,c.y-.004,c.z));
      for(let k=0;k<12;k++)tuft(c.x,c.y+.008+k*.004,c.z,3,'#e8e0c0','#fffaf0',.007,1.3,.0004)}}
  if(id==='millepertuis'){for(let n=0;n<5;n++){const cv=curveOf(axis(R(.45,.65),.1,n*1.3,.4));stem(bag,cv,.0026,.0013,'#8a5a40','#8aaa58',{sides:4,nodes:6,swell:.1});
      for(let i=0;i<9;i++){const t=.1+.7*i/8,p=cv.getPointAt(t);for(const sg of [0,Math.PI])leafAt(sheet({L:.03*(1-.3*t),W:.012,pf:pOv,nu:5,nv:3,fold:.3,droop:.2,nl:1,mott:.5,nz:70,c0:'#3a7a30',c1:'#5a9a40',cv:'#b0d888',cu:'#8cbc70',seed:rnd()*9}),p.x,p.y,p.z,i*1.57+n+sg,.35,0,1)}
      for(let k=0;k<4;k++){const p=cv.getPointAt(.78+.22*k/3),a=k*PHI+n,fx=p.x+Math.sin(a)*.02,fz=p.z+Math.cos(a)*.02;petals(5,fx,p.y,fz,a,.012,.007,'#f0c010','#f8e040','#e0a808',.4);tuft(fx,p.y+.004,fz,16,'#e8b810','#f8e868',.012,.8,.0004)}}}
  if(id==='souci'){rosette(7,(x,y,z,a)=>leafAt(sheet({L:R(.09,.12),W:.028,pf:pLanc,nu:8,nv:4,fold:.3,droop:.3,nl:4,mott:.14,c0:'#5a8a40',c1:'#8ab45a',cv:'#c0dc98',cu:'#a4c880',seed:rnd()*9}),x,y,z,a,R(.4,.7),0,1));
    for(let n=0;n<4;n++){const cv=curveOf(axis(R(.3,.45),.2,n*1.6,.6));stem(bag,cv,.003,.0016,'#7a9a58','#a0b070',{sides:5,nodes:4,swell:.1});
      for(let i=0;i<3;i++){const p=cv.getPointAt(.15+.4*i/2);leafAt(sheet({L:.06*(1-.3*i/3),W:.016,pf:pLanc,nu:6,nv:3,fold:.3,nl:3,c0:'#5a8a40',c1:'#8ab45a',cu:'#a4c880'}),p.x,p.y,p.z,i*PHI+n,.4,0,1)}
      const c=cv.getPointAt(1);bag.petal.push(at(dome(.01,.008,'#a05010','#d88020',rnd()*9),c.x,c.y,c.z));
      for(let r=0;r<2;r++){const m=r?22:30;for(let q=0;q<m;q++)petalAt(sheet({L:.027-.005*r,W:.0045,pf:pLanc,nu:4,nv:2,fold:.2,droop:.4,c0:'#e07010',c1:'#fab020',cv:'#d06008',nl:1}),c.x,c.y+.002*r,c.z,q*TAU/m+r*.1,.18+r*.25,0,1)}}}
  if(id==='belladone'){const cv=curveOf(axis(.9,.06,R(0,6),.5));stem(bag,cv,.01,.004,'#6a4a4a','#7a9a5a',{sides:6,nodes:4,swell:.2});
    for(let i=0;i<9;i++){const t=.18+.72*i/8,p=cv.getPointAt(t),a=i*PHI,s=1-.35*t,q=petiole(p.x,p.y,p.z,a,.05*s,.025,'#7a8a5a','#8aaa5a');
      leafAt(sheet({L:.15*s,W:.07*s,pf:pOvate,nu:8,nv:5,fold:.2,droop:.3,nl:6,latv:.4,mott:.12,c0:'#3a6a34',c1:'#6a9a4a',cv:'#b0d890',cu:'#8cb872',seed:rnd()*9}),q[0],q[1],q[2],a,.25,0,1);
      if(i>2){const b=a+2.2,fx=p.x+Math.sin(b)*.03,fz=p.z+Math.cos(b)*.03;
        if(i%3)bag.petal.push(at(bellG(.028,.009,'#5a2a5a','#a07090','#3a1a3a'),fx,p.y-.005,fz,b,1,Math.PI*.8));
        else{const by=p.y-.012;bag.petal.push(at(berry(.008,'#10060e','#3a2a40'),fx,by-.016,fz));for(let k=0;k<5;k++)petalAt(sheet({L:.01,W:.005,pf:pLanc,nu:3,nv:2,fold:.3,c0:'#4a7a38',c1:'#6a9a48',nl:1}),fx,by,fz,k*TAU/5,-.1,0,1)}}}}
  if(id==='consoude'){const lf=(L,W,x,y,z,a,e)=>leafAt(sheet({L,W,pf:pLanc,nu:10,nv:5,fold:.25,droop:.3,wave:.2,nl:8,latv:.45,mott:.3,nz:36,c0:'#3f6a38',c1:'#6a9a58',cv:'#b0d098',cu:'#98b888',under:.5,seed:rnd()*9}),x,y,z,a,e,0,1);
    rosette(6,(x,y,z,a)=>lf(R(.2,.28),.075,x,y,z,a,R(.35,.65)));
    for(let n=0;n<2;n++){const cv=curveOf(axis(R(.6,.85),.12,n*3+R(0,1),.5));stem(bag,cv,.006,.003,'#7a9a5a','#a0b078',{sides:5,nodes:5,swell:.15});
      for(let i=0;i<5;i++){const p=cv.getPointAt(.1+.4*i/4);lf(.14*(1-.5*i/5),.04,p.x,p.y,p.z,i*PHI+n,.45)}
      for(let br=0;br<2;br++){const p=cv.getPointAt(.8+.12*br),ab=br*3+n,g2=curveOf([[p.x,p.y,p.z],[p.x+Math.sin(ab)*.03,p.y+.04,p.z+Math.cos(ab)*.03],[p.x+Math.sin(ab)*.06,p.y+.03,p.z+Math.cos(ab)*.06],[p.x+Math.sin(ab)*.075,p.y,p.z+Math.cos(ab)*.075]]);stem(bag,g2,.0016,.0009,'#8a9a68','#a8b888',{sides:4,n:8});
        for(let k=0;k<8;k++){const q=g2.getPointAt(.15+.85*k/7);bag.petal.push(at(bellG(.016,.0045,'#9a5a9a','#d8b0d8'),q.x,q.y,q.z,k*2.4,1,Math.PI*.85))}}}}
  if(id==='valeriane'){const fe=(x,y,z,az,el,s)=>leafAt(sheet({L:.045*s,W:.012*s,pf:pLanc,nu:5,nv:3,fold:.3,droop:.2,tooth:.4,nt:6,nl:3,c0:'#3a7a38',c1:'#6aa850',cv:'#b0dc90',cu:'#8cbc78',seed:rnd()*9}),x,y,z,az,el,0,1);
    for(let i=0;i<5;i++){const a=i*PHI;pinnate(bag,Math.sin(a)*.02,.02,Math.cos(a)*.02,a,R(.5,.8),R(.2,.28),5,.35,fe,'#6a8a50','#5a7a45')}
    const cv=curveOf(axis(1.2,.05,R(0,6),.4));stem(bag,cv,.0055,.0025,'#7a9a58','#a0b078',{sides:5,nodes:4,swell:.2});
    for(let i=0;i<3;i++){const p=cv.getPointAt(.18+.2*i);for(const sg of [0,Math.PI])pinnate(bag,p.x,p.y,p.z,i*1.1+sg,.45,.16*(1-.2*i),4,.3,fe,'#6a8a50','#5a7a45')}
    umbel(cv.getPointAt(1),12,.08,.035,8,'#f0c4d2','#fff0f4')}
  // ---- sixième série : plantes de Plantes.json, par archétypes paramétrés (plantes-json.js : h, lc, fc, lt, ls, s…)
  const PJA=DETAIL[id]?null:PJM[id];   // une plante qui a un modèle détaillé (detail.js) remplace son archétype
  if(PJA){const h=PJA.h,[l0,l1]=PJA.lc,[f0,f1]=PJA.fc||['#e8e8e0','#ffffff'],ls=PJA.ls||.08,q=clamp(h/.6,.5,1.8),s=PJA.s,fs=PJA.fs,lt=PJA.lt||'ov';
    const SHP={ov:pOv,la:pLanc,li:pLin,co:pCord},RAT={ov:.55,la:.28,li:.1,co:.85,lobe:.9,holly:.45};
    const fe=(x,y,z,az,el,sc)=>leafAt(sheet({L:ls*.3*sc,W:ls*.07*sc,pf:pLanc,nu:4,nv:2,fold:.3,droop:.2,tooth:.3,nt:5,nl:3,c0:l0,c1:l1,cv:'#b8d898',cu:l1,seed:rnd()*9}),x,y,z,az,el,0,1);
    const leafOf=(sc,x,y,z,a,e)=>{if(lt==='pin')return pinnate(bag,x,y,z,a,e,ls*sc,5,.3,fe,'#6a8a50','#5a7a45');
      const L=ls*sc,lobed=lt==='lobe',holly=PJA.leaf==='holly';
      return leafAt(sheet({L,W:L*(RAT[lt]||.5),pf:lobed?pCord:(SHP[lt]||pOv),nu:8,nv:5,fold:.25,droop:.25,nl:5,latv:.5,mott:.12,nz:24,tooth:lobed?.8:holly?.9:(PJA.tooth||0),nt:lobed?5:holly?9:9,c0:l0,c1:l1,cv:'#b8d898',cu:l1,under:.4,seed:rnd()*9}),x,y,z,a,e,0,1)};
    const stm=(H,lean,az,r0,r1,c0='#7a9a58',c1='#a0b078',nodes=5)=>{const cv=curveOf(axis(H,lean,az,.5));stem(bag,cv,r0,r1,c0,c1,{sides:5,nodes,swell:.15});return cv};
    const ball=(c,r,n,c0_,c1_,dr)=>{for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,rr=Math.sqrt(1-y*y),a=i*2.39996;bag.petal.push(at(dome(dr,dr*1.1,c0_,c1_,rnd()*9),c.x+Math.cos(a)*rr*r,c.y+y*r*.9,c.z+Math.sin(a)*rr*r))}};
    const umb=(c,R0,rays,nf,a0,a1,hh)=>{for(let r=0;r<rays;r++){const a=r*PHI,rr=R0*(.55+.45*((r%3)/2)),ex=c.x+Math.sin(a)*rr,ez=c.z+Math.cos(a)*rr,ey=c.y+hh-Math.pow(rr/R0,2)*hh*.5;
      stem(bag,curveOf([[c.x,c.y,c.z],[(c.x+ex)/2,c.y+hh*.6,(c.z+ez)/2],[ex,ey,ez]]),.0012+R0*.004,.0006+R0*.002,'#9aaa7a','#b8c898',{sides:4,n:5});
      for(let f=0;f<nf;f++){const b=f*PHI,rf=R0*.2*Math.sqrt(f/nf);bag.petal.push(at(dome(R0*.04+.002,R0*.04+.002,a0,a1,rnd()*9),ex+Math.sin(b)*rf,ey+.004,ez+Math.cos(b)*rf))}}};
    const A=PJA.a,pl=(x,y,z,a,sz,n=5,el=.45)=>petals(n,x,y,z,a,sz,sz*.55,f0,f1,f0,el);
    if(A==='lami'){const n=s==='wool'?3:4;
      if(s==='wool'||PJA.wool)rosette(8,(x,y,z,a)=>leafOf(R(.8,1.1),x,y,z,a,R(.3,.6)));
      for(let k=0;k<n;k++){const cv=stm(h*R(.85,1.05),.1,k*2.1+R(0,1),.0034*q,.0017*q,'#6a8a58','#a0b078',6);
        if(s!=='wool')for(let i=0;i<6;i++){const t=.1+.6*i/5,p=cv.getPointAt(t);for(const sg of [0,Math.PI])leafOf(1-.4*t,p.x,p.y,p.z,i*1.57+k+sg,.45)}
        const wh=(t,m,rr)=>{const p=cv.getPointAt(t);for(let w=0;w<m;w++){const a=w*TAU/m+t*9;bag.petal.push(at(dome(.0035*q,.004*q,f0,f1,rnd()*9),p.x+Math.sin(a)*rr,p.y,p.z+Math.cos(a)*rr))}};
        if(s==='spike')for(let j=0;j<7;j++)wh(.62+.38*j/6,6,.007*q);
        else if(s==='head'){const p=cv.getPointAt(1);for(let w=0;w<16;w++){const a=w*PHI;bag.petal.push(at(dome(.004*q,.005*q,f0,f1,rnd()*9),p.x+Math.sin(a)*.012*q*Math.sqrt(w/16),p.y+.004*q*(1-w/20),p.z+Math.cos(a)*.012*q*Math.sqrt(w/16)))}}
        else for(const t of [.5,.66,.82,.97])wh(t,8,.012*q)}}
    else if(A==='tapis'){const r0=PJA.r||.1+h,small=PJA.leaf==='small'||PJA.leaf==='narrow'||!PJA.leaf;
      for(let k=0;k<14;k++){const a=k*PHI,L=r0*R(.7,1.2),pts=[[0,.004,0],[Math.sin(a)*L*.4,.01+h*.4,Math.cos(a)*L*.4],[Math.sin(a)*L*.8,.012+h*.6,Math.cos(a)*L*.8],[Math.sin(a)*L,.008+h*.5,Math.cos(a)*L]],cv=curveOf(pts);
        stem(bag,cv,.0012,.0006,'#7a6a50','#8a9a58',{sides:4,n:8});
        for(let i=0;i<6;i++){const p=cv.getPointAt(.15+.85*i/5);for(const sg of [0,Math.PI])leafAt(sheet({L:PJA.leaf==='narrow'?.02:.011,W:PJA.leaf==='narrow'?.003:.006,pf:pOv,nu:4,nv:3,fold:.3,droop:.2,nl:1,c0:l0,c1:l1,cv:l1,cu:l1,seed:rnd()*9}),p.x,p.y,p.z,a+sg+i*.5,.5,0,1)}
        const e=cv.getPointAt(1);bag.petal.push(PJA.berry&&k%2?at(berry(.0035,PJA.berry,PJA.berry),e.x,e.y-.003,e.z):at(dome(.004,.0045,f0,f1,rnd()*9),e.x,e.y,e.z))}}
    else if(A==='allium'){const nl=PJA.leaf==='flat'?5:7;
      for(let i=0;i<nl;i++){const a=i*PHI;leafAt(sheet({L:h*R(.6,.95),W:PJA.leaf==='flat'?.012:.006,pf:pLin,nu:10,nv:2,fold:.5,droop:.4,par:3,nl:1,c0:l0,c1:l1,cv:l1,cu:l1,under:.3,seed:rnd()*9}),Math.sin(a)*.006,.004,Math.cos(a)*.006,a,R(.9,1.3),0,1)}
      for(let k=0;k<(h<.4?3:2);k++){const cv=stm(h*R(.85,1.05),.08,k*2.4,.0025,.0016,'#7a9a58','#a0b078',3),c=cv.getPointAt(1),r=PJA.ball||.03;
        bag.petal.push(at(dome(.004,.006,'#9aa878','#b8c098',rnd()*9),c.x,c.y-.008,c.z));ball(new THREE.Vector3(c.x,c.y+r*.9,c.z),r,70,f0,f1,.0032)}}
    else if(A==='bulbe'){const nl=s==='crocus'?5:6;
      for(let i=0;i<nl;i++){const a=i*PHI;leafAt(sheet({L:s==='crocus'?.12:h*R(.35,.6),W:s==='crocus'?.004:.014,pf:pLin,nu:10,nv:2,fold:.5,droop:.5,par:3,nl:1,c0:l0,c1:l1,cv:l1,cu:l1,under:.3,seed:rnd()*9}),Math.sin(a)*.008,.004,Math.cos(a)*.008,a,R(.8,1.2),0,1)}
      if(s==='crocus')for(let k=0;k<3;k++){const a=k*2.1,x=Math.sin(a)*.012,z=Math.cos(a)*.012;stem(bag,curveOf([[x,.002,z],[x,.05,z],[x,.09,z]]),.0018,.0012,'#e8f0d8','#d8e8c8',{sides:4,n:6});petals(6,x,.09,z,a,.032,.012,f0,f1,'#5a2a8a',.9);tuft(x,.092,z,3,'#e83a18','#f06a30',.02,.6,.0007)}
      else{const cv=stm(h,.06,R(0,6),.004*q,.0022*q,'#8aa868','#a8bc80',4),top=s==='spike'?.5:s==='star'?.9:.55,n=s==='spike'?60:s==='star'?6:12;
        for(let j=0;j<n;j++){const t=1-top+top*j/n,p=cv.getPointAt(t),a=j*PHI,rr=.01*q;
          if(s==='spike')bag.petal.push(at(dome(.0045,.005,f0,f1,rnd()*9),p.x+Math.sin(a)*.008,p.y,p.z+Math.cos(a)*.008));else pl(p.x+Math.sin(a)*rr,p.y,p.z+Math.cos(a)*rr,a,s==='star'?.016:.022,6,.7)}}}
    else if(A==='ombelle'){const sz=PJA.size||.08;
      for(let i=0;i<5;i++){const a=i*PHI;leafOf(R(.85,1.1),Math.sin(a)*.02,.02,Math.cos(a)*.02,a,R(.5,.9))}
      const cv=stm(h,.05,R(0,6),.006*q,.0028*q,'#8aaa68','#aab882',5);
      for(let i=0;i<3;i++){const p=cv.getPointAt(.25+.18*i);leafOf(1-.2*i,p.x,p.y,p.z,i*2.1,.6)}
      for(let b=0;b<3;b++){const t=.55+.1*b,p=cv.getPointAt(t),a=b*2.1+1,e=[p.x+Math.sin(a)*sz*1.2,p.y+h*.1,p.z+Math.cos(a)*sz*1.2],g=curveOf([[p.x,p.y,p.z],[(p.x+e[0])/2,p.y+h*.12,(p.z+e[2])/2],e]);stem(bag,g,.003*q,.0016*q,'#8aaa68','#aab882',{sides:4,n:8});umb(new THREE.Vector3(...e),sz*.55,10,8,f0,f1,sz*.2)}
      umb(cv.getPointAt(1),sz,16,12,f0,f1,sz*.35)}
    else if(A==='compo'){
      rosette(6,(x,y,z,a)=>leafOf(R(.8,1.1),x,y,z,a,R(.3,.65)));
      if(s==='petasites'){for(let i=0;i<4;i++){const a=i*PHI*1.3,x=Math.sin(a)*.1,z=Math.cos(a)*.1,t=stem(bag,curveOf([[x,.01,z],[x,h*.5,z],[x,h*.85,z]]),.004,.003,'#8aa868','#a0b078',{sides:5,n:8});
          leafAt(sheet({L:.25,W:.23,pf:pCord,nu:10,nv:6,fold:.1,droop:.3,tooth:.3,nt:14,nl:8,latv:.4,mott:.1,nz:20,c0:l0,c1:l1,cv:'#b8d898',cu:'#c8d4b8',under:.6,seed:rnd()*9}),x,h*.85,z,a,-.15,0,1)}
        const cv=stm(h*.55,.05,1,.007,.005,'#8a6a60','#a08878',3);for(let j=0;j<16;j++){const p=cv.getPointAt(.4+.6*j/16),a=j*PHI;ball(new THREE.Vector3(p.x+Math.sin(a)*.015,p.y,p.z+Math.cos(a)*.015),.01,10,f0,f1,.003)}}
      else for(let k=0;k<4;k++){const cv=stm(h*R(.7,1.05),.2,k*1.6,.003*q,.0016*q,'#7a9a58','#a0b070',4);
        for(let i=0;i<4;i++){const p=cv.getPointAt(.15+.5*i/3);leafOf(.8*(1-.3*i/4),p.x,p.y,p.z,i*PHI+k,.4)}
        const c=cv.getPointAt(1);
        if(s==='daisy'){bag.petal.push(at(dome(.01,.008,'#d8a010','#f8d838',rnd()*9),c.x,c.y,c.z));for(let m=0;m<22;m++)petalAt(sheet({L:.026,W:.0045,pf:pLanc,nu:4,nv:2,fold:.2,droop:.4,c0:f0,c1:f1,cv:f0,nl:1}),c.x,c.y+.002,c.z,m*TAU/22,.2,0,1)}
        else if(s==='button'){for(let m=0;m<10;m++){const a=m*PHI,rr=.02*Math.sqrt(m/10),e=[c.x+Math.sin(a)*rr,c.y+.01,c.z+Math.cos(a)*rr];stem(bag,curveOf([[c.x,c.y-.01,c.z],e]),.0008,.0006,'#8aa868','#a0b078',{sides:3,n:3});bag.petal.push(at(dome(.0055,.005,f0,f1,rnd()*9),e[0],e[1],e[2]))}}
        else if(s==='thistle'){bag.petal.push(at(dome(.013,.012,'#6a8a50','#8aa868',rnd()*9),c.x,c.y-.008,c.z));tuft(c.x,c.y+.004,c.z,60,f0,f1,.03,.9,.0007)}
        else{for(let m=0;m<8;m++){const p=cv.getPointAt(.55+.45*m/7),a=m*PHI;stem(bag,curveOf([[p.x,p.y,p.z],[p.x+Math.sin(a)*.025,p.y+.01,p.z+Math.cos(a)*.025],[p.x+Math.sin(a)*.045,p.y-.004,p.z+Math.cos(a)*.045]]),.0009,.0006,'#8aa060','#a0b078',{sides:3,n:5});for(let j=0;j<3;j++)bag.petal.push(at(dome(.0035,.0035,f0,f1,rnd()*9),p.x+Math.sin(a)*(.02+.012*j),p.y+.002-.003*j,p.z+Math.cos(a)*(.02+.012*j)))}}}}
    else if(A==='arbuste'){const ns=PJA.leaf==='none'?9:4,rad=.012*Math.sqrt(h);
      for(let k=0;k<ns;k++){const cv=curveOf(axis(h*R(.7,1),.25,k*PHI*1.7,.5));stem(bag,cv,rad,rad*.35,'#6a5040','#8a7058',{sides:5,nodes:4,swell:.1});
        if(PJA.leaf==='none'){for(let i=0;i<10;i++){const p=cv.getPointAt(.15+.85*i/9);stem(bag,curveOf([[p.x,p.y,p.z],[p.x+Math.sin(i+k)*.05,p.y+.05,p.z+Math.cos(i+k)*.05]]),.0018,.001,'#5a8a40','#98c068',{sides:3,n:4})}continue}
        for(let b=0;b<3;b++){const t0=.4+.22*b,p=cv.getPointAt(t0),a=k*2.1+b*2.2,Lb=h*.28,e=[p.x+Math.sin(a)*Lb,p.y+Lb*.35,p.z+Math.cos(a)*Lb],g=curveOf([[p.x,p.y,p.z],[(p.x+e[0])/2,p.y+Lb*.3,(p.z+e[2])/2],e]);
          stem(bag,g,rad*.4,rad*.15,'#7a6048','#8a7a58',{sides:4,n:8});
          const nL=lt==='pin'?6:12;for(let i=0;i<nL;i++){const u=g.getPointAt(.1+.9*i/(nL-1));if(PJA.leaf==='needle')tuft(u.x,u.y,u.z,12,l0,l1,.05,.4,.0007);else leafOf((.9+.3*(i%2))*1.6,u.x,u.y,u.z,i*PHI+k,.5)}
          const e2=g.getPointAt(1);
          if(fs==='bell')for(let j=0;j<3;j++){bag.petal.push(at(bellG(.014,.0055,f0,f1),e2.x+Math.sin(j*PHI)*.012,e2.y-.003*j,e2.z+Math.cos(j*PHI)*.012,j*PHI,1,Math.PI*.8))}
          else if(fs==='cluster'){ball(new THREE.Vector3(e2.x,e2.y+.012,e2.z),.012,6,f0,f1,.0045)}
          else if(fs==='umbel')ball(new THREE.Vector3(e2.x,e2.y+.02,e2.z),.03,12,f0,f1,.0085);
          else if(fs==='star')pl(e2.x,e2.y,e2.z,a,.014,5,.4);
          else if(fs==='cup')pl(e2.x,e2.y+.01,e2.z,a,.03,5,.6);
          if(PJA.berry)for(let j=0;j<4;j++){const u=g.getPointAt(.4+.18*j);bag.petal.push(at(berry(.0065,PJA.berry,PJA.berry),u.x+Math.sin(j*2)*.006,u.y-.012,u.z+Math.cos(j*2)*.006))}}}}
    else if(A==='arbre'){const H=h,rad=.022*Math.sqrt(H),conifer=PJA.leaf==='needle';
      const cv=curveOf(axis(H*(conifer?.95:.6),.05,R(0,6),.5));stem(bag,cv,rad,rad*(conifer?.2:.5),'#5a4a3a','#7a6a58',{sides:6,nodes:5,swell:.15});
      if(conifer){for(let i=0;i<12;i++){const t=.12+.88*i/11,p=cv.getPointAt(t),rr=H*.3*(1-t*.88);for(let b=0;b<9;b++){const a=b*TAU/9+i*.7,ex=p.x+Math.sin(a)*rr,ez=p.z+Math.cos(a)*rr,ey=p.y-rr*.22;
          stem(bag,curveOf([[p.x,p.y,p.z],[(p.x+ex)/2,p.y+.01,(p.z+ez)/2],[ex,ey,ez]]),rad*.18,rad*.06,'#5a4a3a','#6a5a48',{sides:3,n:4});tuft(ex,ey,ez,30,l0,l1,rr*.45+.06,.15,.0009);tuft((p.x+ex)/2,p.y-rr*.08,(p.z+ez)/2,22,l0,l1,rr*.38+.05,.2,.0009);tuft(p.x+(ex-p.x)*.2,p.y,p.z+(ez-p.z)*.2,12,l0,l1,rr*.25+.04,.3,.0009)}}}
      else for(let b=0;b<7;b++){const t=.5+.5*b/6,p=cv.getPointAt(t),a=b*PHI*1.7,Lb=H*.32*(1.1-.5*t),e=[p.x+Math.sin(a)*Lb,p.y+Lb*.3,p.z+Math.cos(a)*Lb],g=curveOf([[p.x,p.y,p.z],[(p.x+e[0])/2,p.y+Lb*.25,(p.z+e[2])/2],e]);
        stem(bag,g,rad*.45,rad*.14,'#6a5a48','#8a7a60',{sides:4,n:8});
        const nL=lt==='pin'?8:16;for(let i=0;i<nL;i++){const u=g.getPointAt(.15+.85*i/(nL-1));leafOf((1+.25*(i%2))*(lt==='pin'?1.7:1.4),u.x,u.y,u.z,i*PHI+b,.5)}
        if(PJA.berry)for(let j=0;j<3;j++){const u=g.getPointAt(.5+.15*j);bag.petal.push(at(berry(.008,PJA.berry,PJA.berry),u.x,u.y-.014,u.z))}}}
    else if(A==='fougere'){
      if(s==='prele'){for(let i=0;i<10;i++){const a=i*PHI,cv=curveOf(axis(h*R(.6,1),.05,a,.3));stem(bag,cv,.0025,.0015,'#7a9a58','#a0b878',{sides:6,nodes:9,swell:.35});
          for(let j=1;j<9;j++){const p=cv.getPointAt(j/9);for(let w=0;w<6;w++){const aa=w*TAU/6;stem(bag,curveOf([[p.x,p.y,p.z],[p.x+Math.sin(aa)*.03*(1-j/10),p.y+.006,p.z+Math.cos(aa)*.03*(1-j/10)]]),.0007,.0004,'#7a9a58','#98b068',{sides:3,n:3})}}}}
      else for(let i=0;i<8;i++){const a=i*PHI,ll=h*R(.8,1.1);
        if(s==='tongue')leafAt(sheet({L:ll,W:ll*.13,pf:pLanc,nu:12,nv:3,fold:.3,droop:.5,nl:1,c0:l0,c1:l1,cv:l1,cu:l1,under:.3,seed:rnd()*9}),Math.sin(a)*.01,.01,Math.cos(a)*.01,a,R(.7,1),0,1);
        else pinnate(bag,Math.sin(a)*.01,.01,Math.cos(a)*.01,a,R(.7,1.1),ll,9,.35,fe,'#4a6a3a','#5a7a45')}}
    else if(A==='coussin'){const r=.06+h;for(let i=0;i<130;i++){const a=i*2.39996,rr=r*Math.sqrt(i/130),hh=(h+.01)*(1-.5*Math.pow(rr/r,2));
        leafAt(sheet({L:hh*R(.8,1.2),W:.004,pf:pLin,nu:3,nv:1,fold:.4,droop:.3,nl:1,c0:l0,c1:l1,cv:l1,cu:l1,seed:rnd()*9}),Math.sin(a)*rr,.002,Math.cos(a)*rr,a,R(1,1.4),0,1)}}
    else if(A==='herbe'){for(let i=0;i<34;i++){const a=i*PHI;leafAt(sheet({L:h*R(.5,1.1),W:.006,pf:pLin,nu:10,nv:2,fold:.4,droop:.55,par:3,nl:1,c0:l0,c1:l1,cv:l1,cu:l1,under:.3,seed:rnd()*9}),Math.sin(a)*.012,.005,Math.cos(a)*.012,a,R(.7,1.2),0,1)}
      for(let n=0;n<6;n++){const cv=stm(h*R(.8,1.1),.2,n*PHI,.0012,.0008,'#8aa860','#c8c890',3),c=cv.getPointAt(1);
        if(s==='umbel')for(let r=0;r<7;r++){const a=r*PHI;stem(bag,curveOf([[c.x,c.y,c.z],[c.x+Math.sin(a)*.02,c.y+.02,c.z+Math.cos(a)*.02],[c.x+Math.sin(a)*.045,c.y+.01,c.z+Math.cos(a)*.045]]),.0007,.0005,'#a08850','#c8a060',{sides:3,n:5});bag.petal.push(at(dome(.003,.012,'#a8782a','#c89a48',rnd()*9),c.x+Math.sin(a)*.045,c.y+.01,c.z+Math.cos(a)*.045))}
        else tuft(c.x,c.y,c.z,36,'#d8d0a0','#b8b080',.04,1.2,.0004)}}
    else if(A==='liane'){const cv=vine(h,5,.04,'#6a8a50','#7a9a58');
      for(let i=0;i<38;i++){const p=cv.getPointAt(.06+.94*i/37);leafOf(1.35*(1-.35*(i/37)),p.x,p.y,p.z,i*2.4,.4)}
      for(let i=0;i<5;i++){const p=cv.getPointAt(.45+.1*i),a=i*2.4;
        if(s==='passion'){const x=p.x+Math.sin(a)*.03,z=p.z+Math.cos(a)*.03;petals(10,x,p.y,z,a,.035,.012,'#f4f0f8','#ffffff','#d8d0e8',.15);tuft(x,p.y+.003,z,26,'#4a2a98','#a888e0',.02,.7,.0006)}
        else if(s==='grape')for(let j=0;j<40;j++){const b=j*PHI,hh=j/40;bag.petal.push(at(berry(.006*(1-.4*hh),f0,f1),p.x+Math.sin(b)*.02*(1-hh*.6),p.y-.01-hh*.12,p.z+Math.cos(b)*.02*(1-hh*.6)))}
        else if(s==='gloriosa')petals(6,p.x,p.y,p.z,a,.05,.012,f0,f1,f0,1.3)}}
    else{ // vivace
      const nr=s==='bract'||s==='bells'?7:5;
      if(s!=='spathe'&&s!=='umbrella')rosette(nr,(x,y,z,a)=>leafOf(R(.8,1.15),x,y,z,a,R(.35,.7)));
      if(s==='umbrella'){const cv=stm(h*.6,.05,0,.003,.002,'#8a8a60','#a09878',3),c=cv.getPointAt(1);for(const sg of [1,-1])leafAt(sheet({L:ls*1.2,W:ls*1.1,pf:pCord,nu:9,nv:6,fold:.1,droop:.3,tooth:.9,nt:6,nl:7,latv:.4,mott:.12,c0:l0,c1:l1,cv:'#b8d898',cu:l1,seed:rnd()*9}),c.x,c.y,c.z,sg>0?0:Math.PI,-.1,0,1);bag.petal.push(at(bellG(.02,.012,f0,f1),c.x,c.y-.012,c.z,0,1,Math.PI*.85))}
      else if(s==='spathe'){const cv=stm(h,.03,0,.012,.008,'#7a5a58','#a08878',4),c=cv.getPointAt(1);
        leafAt(sheet({L:ls*1.6,W:ls*.55,pf:pLanc,nu:10,nv:5,fold:.5,droop:.1,c0:f0,c1:f1,cv:'#6a2a58',nl:3,seed:1}),c.x,c.y-.2*h,c.z,0,.9,0,1);stem(bag,curveOf([[c.x,c.y-.15*h,c.z],[c.x,c.y+.05*h,c.z]]),.01,.004,'#2a1018','#4a1a2a',{sides:6,n:6});
        for(let i=0;i<4;i++){const a=i*PHI,p=cv.getPointAt(.15+.2*i);leafOf(1-.2*i,p.x,p.y,p.z,a,.4)}}
      else for(let k=0;k<(s==='bells'||s==='spike'||s==='panicle'?2:3);k++){const cv=stm(h*R(.85,1.05),.12,k*2.2+R(0,1),.004*q,.002*q,'#7a9a58','#a0b078',5);
        for(let i=0;i<5;i++){const p=cv.getPointAt(.12+.5*i/4);leafOf(.7*(1-.3*i/5),p.x,p.y,p.z,i*PHI+k,.45)}
        const top=cv.getPointAt(1);
        if(s==='bells')for(let j=0;j<10;j++){const p=cv.getPointAt(.55+.45*j/9);bag.petal.push(at(bellG(.022,.008,f0,f1,'#6a3a28'),p.x+Math.sin(k)*.008,p.y,p.z+Math.cos(k)*.008,k+j*.4,1,Math.PI*.8))}
        else if(s==='spike')for(let j=0;j<36;j++){const p=cv.getPointAt(.6+.4*j/36),a=j*PHI;pl(p.x+Math.sin(a)*.008,p.y,p.z+Math.cos(a)*.008,a,.014,5,.5)}
        else if(s==='raceme')for(let j=0;j<14;j++){const p=cv.getPointAt(.55+.45*j/14),a=j*PHI,e=[p.x+Math.sin(a)*.025,p.y+.008,p.z+Math.cos(a)*.025];stem(bag,curveOf([[p.x,p.y,p.z],e]),.0008,.0006,'#a0aa80','#b8c098',{sides:3,n:3});if(PJA.berry&&j%2)bag.petal.push(at(berry(.005,PJA.berry,PJA.berry),e[0],e[1],e[2]));else pl(e[0],e[1],e[2],a,.012,5,.5)}
        else if(s==='panicle')for(let j=0;j<7;j++){const p=cv.getPointAt(.5+.5*j/7),a=j*PHI;stem(bag,curveOf([[p.x,p.y,p.z],[p.x+Math.sin(a)*.04,p.y+.03,p.z+Math.cos(a)*.04]]),.0012,.0008,'#8a7058','#a08868',{sides:3,n:4});for(let m=0;m<6;m++)bag.petal.push(at(dome(.004,.004,f0,f1,rnd()*9),p.x+Math.sin(a)*(.01+.007*m),p.y+.007*m,p.z+Math.cos(a)*(.01+.007*m)))}
        else if(s==='cup')for(let j=0;j<3;j++){const p=cv.getPointAt(.78+.11*j),a=j*2.1;pl(p.x+Math.sin(a)*.02,p.y,p.z+Math.cos(a)*.02,a,.02,5,.55);tuft(p.x+Math.sin(a)*.02,p.y+.003,p.z+Math.cos(a)*.02,10,'#e8c010','#f8e460',.008,.8,.0004)}
        else if(s==='bract')for(let j=0;j<6;j++){const p=cv.getPointAt(.7+.3*j/5),a=j*PHI;for(const sg of [0,Math.PI])leafAt(sheet({L:.03,W:.022,pf:pOv,nu:5,nv:4,fold:.2,droop:.2,c0:f0,c1:f1,cv:f1,cu:f1,nl:2,seed:rnd()*9}),p.x,p.y,p.z,a+sg,.7,0,1);bag.petal.push(at(dome(.004,.004,'#d8c820','#f0e060',rnd()*9),p.x+Math.sin(a)*.004,p.y+.006,p.z+Math.cos(a)*.004))}
        else if(s==='cone'){bag.petal.push(at(lathe([[.0005,0],[.012,.006],[.014,.03],[.008,.05],[.0005,.058]],8,info=>{const m=.8+.4*noise3(info.x*400,info.y*400,info.z*400),c2=mix3(rgb(f0),rgb('#a83028'),clamp(info.y*14,0,1));return[c2[0]*m,c2[1]*m,c2[2]*m]}),top.x,top.y-.02,top.z))}}}}
  // ---- niveau de détail 2 : modèles propres à une espèce (detail.js)
  if(DETAIL[id])DETAIL[id]({bag,R,PHI,TAU,rnd,leafAt,petalAt,stem,curveOf,axis,sheet,palmate,put,lathe,rgb,mix3,noise3,clamp,at,berry,dome,petiole,tuft,pinnate,pOv,pOvate,pCord,pLanc,pLin,pPet,pKid});
}

export async function createHerbs(night,sssNode,own,tick,{skip=new Set()}={}){   // skip : identifiants construits ailleurs (treegen-bridge.js)
  const nf=night.mul(.85).add(.15),wind=()=>{const hy=positionLocal.y.clamp(0,2);return positionLocal.add(vec3(sin(time.mul(1.3).add(positionLocal.x.mul(4)).add(positionLocal.z.mul(3))),0,cos(time.mul(1.1).add(positionLocal.z.mul(4)))).mul(hy.mul(hy).mul(.012)))};
  const sss=(thick,scale,em)=>{const m=new THREE.MeshSSSNodeMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.5});m.thicknessColorNode=vertexColor().mul(thick);m.thicknessAttenuationNode=sssNode.mul(.7);m.thicknessDistortionNode=float(.28);m.thicknessPowerNode=float(3);m.thicknessScaleNode=float(scale);m.thicknessAmbientNode=float(.06);m.emissiveNode=em;m.positionNode=wind();m.specularIntensity=.25;return m};
  const leafM=sss(1.6,1.2,vertexColor().mul(positionLocal.y.mul(.5).clamp(0,1).mul(.22).add(.05)).mul(nf)),petalM=sss(1.7,1.6,vertexColor().mul(.7).mul(nf)),stemM=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.7});stemM.positionNode=wind();
  own.push(leafM,petalM,stemM);
  const make=(id,seed)=>{const bag={leaf:[],stem:[],petal:[]};species(id,mulberry32(seed),bag);const g=new THREE.Group();
    for(const [k,m] of [['leaf',leafM],['stem',stemM],['petal',petalM]])if(bag[k].length)g.add(new THREE.Mesh(mergeGeometries(bag[k]),m));return g};
  const ids=['achillee','napel','lycoctonum','actee','thym','romarin','florence','dalmatie','pelargonium','viperine','rhubarbe','scille','aloes','marrube','rhodiole','sanguinaire','hydraste','piment','crotalaire','astragale','gelsemium','kalmia','noisetier','manioc','mimosa','hordeum','arabette','paturin','mercuriale','heliotrope','tribule','lycopode','lichen','schisandra','vanille','digitale','lavande','coquelicot','bleuet','tournesol','angelique','fenouil','prele','fougere','bourrache','echinacee','molene','pissenlit','chardon','roseau','saule','nenuphar','massette','camomille','menthe','sauge','ortie','plantain','millepertuis','souci','belladone','consoude','valeriane',...PJ_IDS],out={};
  for(let i=0;i<ids.length;i++){const id=ids[i];if(!skip.has(id))out[id]=PJM[id]&&!DETAIL[id]?[make(id,100+id.length*13)]:[make(id,100+id.length*13),make(id,900+id.length*29)];if(tick)await tick(id,i+1,ids.length)}
  return out}
