/* Cellule en coupe (modèle de Tice, « Life on the inside — Micro Atlas », biochimie.html) : la construction des structures
   (bicouche lipidique explicite, enveloppe nucléaire et pores, RE rugueux et ribosomes, mitochondrie et crêtes, microtubules,
   actine, récepteur, Golgi, lysosome, peroxysome, centrosome, protéasome 26S, corps de Cajal, endosomes précoce et tardif,
   cavéole, cil primaire, autophagosome, P-corps) est reprise telle quelle ; seul le rendu passe de WebGL2 brut à three.js
   (InstancedMesh pour les perles, bâtonnets, anneaux ; maillages pour les surfaces). Unités du modèle : demi-axes 6,2 × 3,35 × 5,2. */
export function construireCellule(THREE, { mobile = false, cutaway = 0.72 } = {}) {
const TAU = Math.PI * 2; let seed = 20260802; const cut = 3.55 - 3.9 * cutaway;
function random(){
  seed=(seed+0x6D2B79F5)|0;
  let t=seed;t=Math.imul(t^(t>>>15),t|1);
  t^=t+Math.imul(t^(t>>>7),t|61);
  return ((t^(t>>>14))>>>0)/4294967296;
}
function clamp(x,a,b){return Math.max(a,Math.min(b,x));}
function mix(a,b,t){return a+(b-a)*t;}
function smooth(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function fract(x){return x-Math.floor(x);}
function add(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function mul(a,s){return [a[0]*s,a[1]*s,a[2]*s];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function length(a){return Math.hypot(a[0],a[1],a[2]);}
function normal(a){const l=length(a);return l>1e-9?mul(a,1/l):[0,1,0];}
function dist(a,b){return length(sub(a,b));}
function point(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];}
function frameY(n){
  n=normal(n);
  const ref=Math.abs(n[1])>.93?[0,0,1]:[0,1,0];
  const x=normal(cross(ref,n));
  return [x,n,cross(x,n)];
}
const identityBasis=[[1,0,0],[0,1,0],[0,0,1]];
function instance(out,p,s,color,emission,clip,clipY,basis,opacity){
  const b=basis||identityBasis;
  out.push(b[0][0]*s[0],b[0][1]*s[0],b[0][2]*s[0],0,
           b[1][0]*s[1],b[1][1]*s[1],b[1][2]*s[1],0,
           b[2][0]*s[2],b[2][1]*s[2],b[2][2]*s[2],0,
           p[0],p[1],p[2],1,
           color[0],color[1],color[2],emission||0,
           opacity===undefined?1:opacity,clip||0,clipY||0,0);
}
function ball(out,p,r,c,e,clip,clipY){instance(out,p,[r,r,r],c,e,clip,clipY);}
function rod(out,a,b,r,c,e,clip,clipY){
  const d=sub(b,a),l=length(d);
  if(l<1e-6)return;
  instance(out,point(a,b,.5),[r,l,r],c,e,clip,clipY,frameY(mul(d,1/l)));
}
function ring(out,p,r,n,c,e,flatten,clip,clipY){
  instance(out,p,[r,r*(flatten===undefined?1:flatten),r],c,e,clip,clipY,frameY(n));
}
function arrowHead(out,tip,dir,size,color,e){
  const d=normal(dir),perp=frameY(d),back=sub(tip,mul(d,size));
  rod(out,add(back,mul(perp[0],size*.5)),tip,size*.16,color,e);
  rod(out,add(back,mul(perp[0],-size*.5)),tip,size*.16,color,e);
}
function hexToRgb(hex){
  const n=parseInt(hex.slice(1),16);
  return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255];
}
function capsule(a,b,r,color,e){
  rod(staticData.rods,a,b,r,color,e);
  ball(staticData.beads,a,r,color,e);
  ball(staticData.beads,b,r,color,e);
}
function membraneProtein(center,radius,dir,len,r,color,e){
  const n=normal(dir),base=add(center,mul(n,radius*.55));
  capsule(sub(base,mul(n,radius*.28)),add(base,mul(n,len)),r,color,e);
}
function openShell(rows,cols,cap){
  return surface(function(u,v){
    const lat=-Math.PI/2+u*(Math.PI/2+cap),a=v*TAU;
    return [Math.cos(lat)*Math.cos(a),Math.sin(lat),Math.cos(lat)*Math.sin(a)];
  },rows,cols,false);
}
function lipidVesicle(center,radius,cap,colorOut,colorIn){
  const rows=Math.max(6,Math.round(radius*22));
  for(let i=0;i<rows;i++){
    const lat=-Math.PI/2+(i+.5)/rows*(Math.PI/2+cap);
    const count=Math.max(5,Math.round(TAU*7*Math.cos(lat)));
    for(let j=0;j<count;j++){
      const angle=TAU*(j+(i%2)*.5)/count+(random()-.5)*.03;
      const n=normal([Math.cos(lat)*Math.cos(angle),Math.sin(lat),Math.cos(lat)*Math.sin(angle)]);
      const p=add(center,mul(n,radius)),b=frameY(n),t=b[0];
      for(let side=-1;side<=1;side+=2){
        const hc=side===1?colorOut:colorIn;
        const hp=add(p,mul(n,side*radius*.11));
        ball(staticData.beads,hp,radius*.10+random()*radius*.02,hc,.02);
        const tail=add(add(p,mul(n,side*radius*.03)),mul(t,(random()-.5)*radius*.06));
        rod(staticData.rods,hp,tail,radius*.028,mul(hc,.62),.01);
      }
    }
  }
}
function surface(fn,nu,nv,flip){
  const vertices=[],indices=[];
  for(let i=0;i<=nu;i++){
    const u=i/nu;
    for(let j=0;j<=nv;j++){
      const v=j/nv,p=fn(u,v);
      const du=sub(fn(Math.min(1,u+.0001),v),fn(Math.max(0,u-.0001),v));
      const dv=sub(fn(u,Math.min(1,v+.0001)),fn(u,Math.max(0,v-.0001)));
      let n=normal(cross(du,dv));if(flip)n=mul(n,-1);
      vertices.push(p[0],p[1],p[2],n[0],n[1],n[2]);
    }
  }
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const a=i*(nv+1)+j,b=a+nv+1;
    if(flip)indices.push(a,a+1,b,a+1,b+1,b);
    else indices.push(a,b,a+1,a+1,b,b+1);
  }
  return {vertices:new Float32Array(vertices),indices:new Uint16Array(indices)};
}
function sphereMesh(nu,nv){
  return surface(function(u,v){
    const a=-Math.PI/2+u*Math.PI,b=v*TAU;
    return [Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)];
  },nu,nv,false);
}
function cylinderMesh(n){
  const v=[],idx=[];
  for(let i=0;i<=n;i++){
    const a=i/n*TAU,x=Math.cos(a),z=Math.sin(a);
    v.push(x,-.5,z,x,0,z,x,.5,z,x,0,z);
  }
  for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+1,a+2,a+2,a+1,a+3);}
  return {vertices:new Float32Array(v),indices:new Uint16Array(idx)};
}
const sphereLow=sphereMesh(mobile?4:5,8);
const sphereHigh=sphereMesh(16,24);
const cylinder=cylinderMesh(mobile?6:7);
const torus=surface(function(u,v){
  const a=u*TAU,b=v*TAU,r=1+.135*Math.cos(b);
  return [r*Math.cos(a),.135*Math.sin(b),r*Math.sin(a)];
},24,7,true);
const staticData={beads:[],rods:[],rings:[],large:[]};
const extras=[];
const aCell=6.2,bCell=3.35,cCell=5.2;
function cellPoint(lat,angle){
  return [aCell*Math.cos(lat)*Math.cos(angle),bCell*Math.sin(lat),cCell*Math.cos(lat)*Math.sin(angle)];
}
function cellNormal(p){return normal([p[0]/(aCell*aCell),p[1]/(bCell*bCell),p[2]/(cCell*cCell)]);}
function attachment(lat,angle){const p=cellPoint(lat,angle),n=cellNormal(p);return {p:p,n:n,b:frameY(n)};}
const channels=[attachment(.12,.32),attachment(.10,4.45)];
const receptor=attachment(.13,3.85);
const nucleusPosition=[-2.18,-.39,.12];
const mitoPosition=[1.7,-.44,.55],mitoAngle=.22;
const mitoBasis=[[Math.cos(mitoAngle),0,-Math.sin(mitoAngle)],[0,1,0],[Math.sin(mitoAngle),0,Math.cos(mitoAngle)]];
function mitoPoint(p){return add(mitoPosition,add(mul(mitoBasis[0],p[0]),add(mul(mitoBasis[1],p[1]),mul(mitoBasis[2],p[2]))));}
function nucleusPoint(p){return add(nucleusPosition,p);}
function extra(mesh,p,s,c,e,basis,clip){
  const data=[];instance(data,p,s,c,e,clip,0,basis);extras.push({mesh:mesh,data:data});
}
const latCut=Math.asin(clamp((cut-.075)/bCell,-1,1));
const membrane=surface(function(u,v){
  const lat=-Math.PI/2+u*(latCut+Math.PI/2);
  return cellPoint(lat,v*TAU);
},40,96,false);
// Every phospholipid is explicit: a head and two kinked tails in each leaflet.
const lipidRows=mobile?31:43,spacing=mobile?.30:.245;
for(let i=0;i<lipidRows;i++){
  const lat=-Math.PI/2+(i+.5)/lipidRows*Math.PI;
  const count=Math.max(6,Math.round(TAU*5.67*Math.cos(lat)/spacing));
  for(let j=0;j<count;j++){
    const angle=TAU*(j+(i%2)*.5)/count+(random()-.5)*.012;
    const p=cellPoint(lat+(random()-.5)*.011,angle);
    if(channels.some(function(c){return dist(p,c.p)<.65;})||dist(p,receptor.p)<.33)continue;
    const n=cellNormal(p),b=frameY(n),t=b[0],q=b[2];
    const brightness=(.59+.41*smooth(-2.2,.55,p[1]))*(.87+random()*.22);
    for(let side=-1;side<=1;side+=2){
      const hc=side===1?[.24,.64,.59]:[.13,.48,.51];
      const hp=add(p,mul(n,side*.235));
      ball(staticData.beads,hp,.077+random()*.007,mul(hc,brightness),.015,1,p[1]);
      for(let tail=-1;tail<=1;tail+=2){
        const start=add(add(p,mul(n,side*.182)),mul(t,tail*.034));
        const kink=add(add(add(p,mul(n,side*.081)),mul(t,tail*.052)),mul(q,(random()-.5)*.031));
        const end=add(add(add(p,mul(n,side*.013)),mul(t,tail*.059)),mul(q,.024));
        const tc=mul(side===1?[.33,.45,.33]:[.23,.39,.39],brightness);
        rod(staticData.rods,start,kink,.014,tc,.018,1,p[1]);
        rod(staticData.rods,kink,end,.013,tc,.018,1,p[1]);
      }
    }
  }
}

// Open nuclear envelope and its interior.
const nuclearCut=Math.asin(.61/1.36);
const nuclearOuter=surface(function(u,v){
  const lat=-Math.PI/2+u*(Math.PI/2+nuclearCut),a=v*TAU;
  return [1.53*Math.cos(lat)*Math.cos(a),1.36*Math.sin(lat),1.44*Math.cos(lat)*Math.sin(a)];
},28,64,false);
const nuclearInner=surface(function(u,v){
  const lat=-Math.PI/2+u*(Math.PI/2+nuclearCut),a=v*TAU;
  return [1.445*Math.cos(lat)*Math.cos(a),1.285*Math.sin(lat),1.36*Math.cos(lat)*Math.sin(a)];
},26,64,false);
extra(nuclearOuter,nucleusPosition,[1,1,1],[.25,.18,.37],.025);
extra(nuclearInner,nucleusPosition,[1,1,1],[.20,.125,.30],.035);
const nr=Math.cos(nuclearCut);
instance(staticData.rings,nucleusPoint([0,.61,0]),[1.53*nr,.19,1.44*nr],[.51,.36,.64],.12);
instance(staticData.rings,nucleusPoint([0,.578,0]),[1.445*nr,.12,1.36*nr],[.7,.49,.80],.14);
ball(staticData.large,nucleusPoint([-.13,.03,.06]),.46,[.57,.35,.64],.27);
for(let k=0;k<7;k++){
  const phase=k*.87;
  let prev=null;
  for(let j=0;j<=79;j++){
    const t=j/79*TAU;
    const r=.72+.19*Math.sin(t*2+phase);
    const p=nucleusPoint([Math.cos(t+phase)*r,-.03+.36*Math.sin(t*2.0+phase),Math.sin(t+phase)*r]);
    if(prev)rod(staticData.rods,prev,p,.023,[.47+.04*(k%3),.27,.60+.04*(k%2)],.17);
    prev=p;
  }
}
for(let i=0;i<76;i++){
  const y=1-2*(i+.5)/76;
  if(y>.36)continue;
  const a=i*2.3999632297,r=Math.sqrt(1-y*y);
  const local=[1.54*r*Math.cos(a),1.37*y,1.45*r*Math.sin(a)];
  const n=normal([local[0]/(1.54*1.54),local[1]/(1.37*1.37),local[2]/(1.45*1.45)]);
  const p=nucleusPoint(add(local,mul(n,.016)));
  instance(staticData.beads,p,[.073,.014,.073],[.063,.043,.105],0,0,0,frameY(n));
  ring(staticData.rings,add(p,mul(n,.014)),.101,n,[.60,.45,.71],.05,.75);
}

// Folded rough endoplasmic reticulum, carrying paired ribosomal subunits.
function meshBuilder(){
  return {v:[],i:[],quad:function(a,b,c,d){
    const n=normal(cross(sub(b,a),sub(c,a))),k=this.v.length/6;
    [a,b,c,d].forEach(function(p){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2]);},this);
    this.i.push(k,k+1,k+2,k,k+2,k+3);
  },finish:function(){return {vertices:new Float32Array(this.v),indices:new Uint16Array(this.i)};}};
}
function quadMesh(a,b,c,d){
  const mb=meshBuilder();mb.quad(a,b,c,d);mb.quad(d,c,b,a);return mb.finish();
}
// Un ruban plat qui suit une série de points (brin d'ARN/ARNm, chaîne peptidique) —
// une bande à deux faces, pas un tube rond.
function ribbon(points,width){
  const mb=meshBuilder();
  for(let i=0;i<points.length-1;i++){
    const p0=points[i],p1=points[i+1];
    const t0=normal(sub(p1,p0));
    const side=frameY(t0)[0];
    const a0=add(p0,mul(side,width/2)),b0=sub(p0,mul(side,width/2));
    const a1=add(p1,mul(side,width/2)),b1=sub(p1,mul(side,width/2));
    mb.quad(b0,b1,a1,a0);mb.quad(a0,a1,b1,b0);
  }
  return mb.finish();
}
// Un amas de molécules bosselé (plusieurs petites boules qui se chevauchent),
// plutôt qu'une seule sphère lisse — pour un aspect agrégat, pas "boudin".
function moleculeCluster(center,radius,color,emission,count){
  for(let i=0;i<(count||4);i++){
    const dir=normal([random()-.5,random()-.5,random()-.5]);
    const off=mul(dir,radius*.4*random());
    ball(staticData.beads,add(center,off),radius*.55+random()*radius*.35,mul(color,.85+random()*.3),emission);
  }
}
const erBuilder=meshBuilder();
for(let band=0;band<5;band++){
  const radius=1.83+band*.19;
  function erP(t,edge){
    const a=1.4+t*3.57;
    const rr=radius+edge*.065+.085*Math.sin(a*4+band);
    return nucleusPoint([Math.cos(a)*rr,-.38+.17*Math.sin(a*3+band*.4)-band*.035,Math.sin(a)*rr]);
  }
  for(let j=0;j<65;j++){
    const t=j/65,t2=(j+1)/65;
    erBuilder.quad(erP(t,-1),erP(t2,-1),erP(t2,1),erP(t,1));
    rod(staticData.rods,erP(t,1),erP(t2,1),.018,[.33,.28,.47],.035);
    if(j%9===0&&band%2===0){
      const p=add(erP(t,0),[0,.075,0]);
      ball(staticData.beads,p,.087,[.65,.43,.45],.04);
      ball(staticData.beads,add(p,[.049,.056,.028]),.064,[.80,.60,.52],.025);
    }
  }
}
extra(erBuilder.finish(),[0,0,0],[1,1,1],[.225,.185,.34],.025);

// A double-membrane mitochondrion, with the upper/front sector cut away.
const mitoLength=1.94,mitoStart=1.87,mitoEnd=6.10;
function mitoSurface(u,v,factor){
  const x=(u*2-1)*mitoLength;
  const rr=Math.sqrt(Math.max(0,1-Math.pow(x/mitoLength,2)));
  const a=mitoStart+(mitoEnd-mitoStart)*v;
  const wrinkle=1+.023*Math.cos(x*14+a*4)+.01*Math.sin(a*19+x*9);
  return [x,.035+.09*Math.cos(x*1.2)+.75*factor*rr*Math.cos(a)*wrinkle,.18*Math.sin(x*1.3)+.82*factor*rr*Math.sin(a)*wrinkle];
}
extra(surface(function(u,v){return mitoSurface(u,v,1);},62,40,true),mitoPosition,[1,1,1],[.57,.225,.205],.045,mitoBasis);
extra(surface(function(u,v){return mitoSurface(u,v,.87);},60,40,true),mitoPosition,[1,1,1],[.37,.13,.16],.025,mitoBasis);
for(let side=0;side<2;side++){
  let prev=null,innerPrev=null;
  for(let j=0;j<=100;j++){
    const p=mitoPoint(mitoSurface(j/100,side,1)),inner=mitoPoint(mitoSurface(j/100,side,.87));
    if(prev){
      rod(staticData.rods,prev,p,.033,[.91,.45,.32],.20);
      rod(staticData.rods,innerPrev,inner,.023,[.74,.30,.30],.14);
    }
    if(j%8===0)rod(staticData.rods,p,inner,.021,[.68,.32,.27],.06);
    prev=p;innerPrev=inner;
  }
}
const cristaBuilder=meshBuilder(),atpSites=[];
for(let k=0;k<9;k++){
  const x=-1.42+k*.35,rr=Math.sqrt(1-Math.pow(x/mitoLength,2));
  function crest(s,offset){
    return [x+.095*Math.sin(s*TAU+k*.28)+offset,
      .14+rr*.24*Math.sin(s*Math.PI),
      .18*Math.sin(x*1.3)+rr*(s-.5)*1.33];
  }
  for(let j=0;j<30;j++){
    const s=j/30,s2=(j+1)/30;
    const a=crest(s,-.04),b=crest(s2,-.04),c=crest(s2,.04),d=crest(s,.04);
    const lowerA=[a[0],-.47*rr+.08,a[2]],lowerB=[b[0],-.47*rr+.08,b[2]];
    const lowerC=[c[0],-.47*rr+.08,c[2]],lowerD=[d[0],-.47*rr+.08,d[2]];
    cristaBuilder.quad(a,b,lowerB,lowerA);
    cristaBuilder.quad(d,lowerD,lowerC,c);
    cristaBuilder.quad(a,d,c,b);
    rod(staticData.rods,mitoPoint(a),mitoPoint(b),.024,[.93,.44,.30],.22);
    rod(staticData.rods,mitoPoint(d),mitoPoint(c),.018,[.81,.33,.29],.14);
  }
  const site=crest(k%2===0?.64:.34,0);site[1]+=.035;
  atpSites.push(mitoPoint(site));
  rod(staticData.rods,mitoPoint(site),mitoPoint(add(site,[0,.22,0])),.022,[.84,.55,.48],.1);
  ring(staticData.rings,mitoPoint(site),.075,[0,1,0],[.82,.42,.32],.1,.55);
}
extra(cristaBuilder.finish(),mitoPosition,[1,1,1],[.63,.235,.22],.12,mitoBasis);

// Tubulin dimers form thirteen protofilaments around an empty lumen.
function bezier(a,b,c,t){const s=1-t;return [s*s*a[0]+2*s*t*b[0]+t*t*c[0],s*s*a[1]+2*s*t*b[1]+t*t*c[1],s*s*a[2]+2*s*t*b[2]+t*t*c[2]];}
const tracks=[
  function(t){return bezier([-4.27,-.20,-2.28],[.0,.75,-3.08],[4.55,.50,-1.35],t);},
  function(t){return bezier([-.74,-.84,3.66],[2.0,-.34,2.42],[4.57,.23,.07],t);}
];
function trackTangent(fn,t){return normal(sub(fn(Math.min(1,t+.001)),fn(Math.max(0,t-.001))));}
tracks.forEach(function(fn,index){
  const samples=index===0?(mobile?78:94):(mobile?58:71),rad=index===0?.152:.132;
  let previous=null;
  for(let i=0;i<=samples;i++){
    const t=i/samples,p=fn(t),tangent=trackTangent(fn,t),basis=frameY(tangent),row=[];
    for(let j=0;j<13;j++){
      const a=j/13*TAU+i*.011;
      const pos=add(p,add(mul(basis[0],Math.cos(a)*rad),mul(basis[2],Math.sin(a)*rad)));
      const color=(i%2)?[.19,.53,.50]:[.33,.67,.57];
      instance(staticData.beads,pos,[.042,index===0?.052:.047,.042],color,.055,0,0,basis);
      if(previous&&j%3===0)rod(staticData.rods,previous[j],pos,.013,[.16,.39,.38],.025);
      row.push(pos);
    }
    previous=row;
  }
  ring(staticData.rings,fn(0),rad,trackTangent(fn,0),[.47,.73,.62],.08,.4);
  ring(staticData.rings,fn(1),rad,trackTangent(fn,1),[.47,.73,.62],.08,.4);
});

// Actin double helices form a legible, branching cortical network.
const actinPaths=[
  [[-4.07,-.45,1.9],[-2.17,-1.02,3.71],[1.36,-.74,3.31]],
  [[-3.50,-.72,2.5],[-.58,-.70,2.15],[2.63,-.55,2.87]],
  [[-2.52,-.95,3.51],[-.29,-.70,1.94],[1.15,-.81,1.31]],
  [[-4.28,-.58,.65],[-3.5,-.88,1.65],[-1.26,-.85,3.36]]
];
actinPaths.forEach(function(points,pathIndex){
  const fn=function(t){return bezier(points[0],points[1],points[2],t);};
  const samples=mobile?54:75;
  const previous=[null,null];
  for(let i=0;i<=samples;i++){
    const t=i/samples,p=fn(t),tangent=trackTangent(fn,t),basis=frameY(tangent);
    for(let strand=0;strand<2;strand++){
      const a=t*TAU*12+strand*Math.PI;
      const pos=add(p,add(mul(basis[0],Math.cos(a)*.06),mul(basis[2],Math.sin(a)*.06)));
      const color=strand?[.40,.27,.45]:[.52,.34,.43];
      ball(staticData.beads,pos,.04,color,.025);
      if(previous[strand])rod(staticData.rods,previous[strand],pos,.019,mul(color,.75),.015);
      previous[strand]=pos;
    }
  }
});

// Transmembrane receptor with a geometrically matched binding pocket.
const rp=receptor.p,rn=receptor.n,ru=receptor.b[0],rv=receptor.b[2];
const receptorBase=add(rp,mul(rn,-.39)),receptorJoint=add(rp,mul(rn,.61));
rod(staticData.rods,receptorBase,receptorJoint,.086,[.43,.32,.55],.04,1,rp[1]);
ball(staticData.beads,receptorBase,.14,[.47,.33,.57],.035,1,rp[1]);
for(let side=-1;side<=1;side+=2){
  const end=add(add(rp,mul(rn,1.15)),mul(ru,side*.265));
  rod(staticData.rods,receptorJoint,end,.085,[.58,.39,.62],.055,1,rp[1]);
  ball(staticData.beads,end,.12,[.77,.49,.58],.09,1,rp[1]);
}
for(let j=0;j<20;j++){
  const t=j/19,a=t*TAU*3;
  const p=add(point(receptorBase,receptorJoint,t),add(mul(ru,Math.cos(a)*.085),mul(rv,Math.sin(a)*.085)));
  ball(staticData.beads,p,.035,[.64,.46,.67],.045,1,rp[1]);
}

const ribosomePositions=[];
for(let i=0;i<(mobile?21:32);i++){
  let p,tries=0;
  do{
    p=[(random()-.5)*8.5,-.92+random()*1.04,(random()-.5)*6.8];
    tries++;
  }while(tries<100&&(dist(p,nucleusPosition)<1.86||((p[0]-1.7)*(p[0]-1.7)/5+(p[2]-.55)*(p[2]-.55)/1.3<1.1)||p[0]*p[0]/34+p[2]*p[2]/23>.83));
  ribosomePositions.push(p);
  const r=.085+random()*.037;
  instance(staticData.beads,p,[r*1.24,r*.8,r],[.16,.46,.48],.03);
  ball(staticData.beads,add(p,[r*.4,r*.74,0]),r*.76,[.22,.56,.55],.045);
  ball(staticData.beads,add(p,[-r*.5,r*.55,r*.23]),r*.47,[.12,.38,.42],.02);
  // Texture de surface moléculaire : petites bosses irrégulières plutôt qu'une coque lisse.
  for(let b=0;b<9;b++){
    const dir=normal([random()-.5,random()-.5,random()-.5]);
    ball(staticData.beads,add(p,mul(dir,r*.85)),r*.32+random()*r*.12,[.18+random()*.08,.5+random()*.1,.5+random()*.08],.035);
  }
  // Un ARNt isolé, à proximité, comme sur le modèle de référence.
  const tRNA=add(p,mul(normal([random()-.5,.6+random()*.4,random()-.5]),.22+r));
  for(let b=0;b<3;b++)ball(staticData.beads,add(tRNA,[(random()-.5)*.05,(random()-.5)*.05,(random()-.5)*.05]),.024+random()*.012,[.78,.66,.28],.06);
  // Chaîne peptidique naissante : un ruban plat souple sortant du tunnel de sortie.
  {
    const pts=[add(p,[r*.1,r*.9,0])];
    for(let k=1;k<=5;k++)pts.push(add(pts[k-1],[(random()-.5)*.05,.05+random()*.03,(random()-.5)*.05]));
    extra(ribbon(pts,.045),[0,0,0],[1,1,1],[.75,.42,.6],.04);
  }
  if(i%5===0){
    const pts=[p];
    for(let j=1;j<12;j++)pts.push(add(p,[(j/11-.5)*.66,-.025+Math.sin(j*.7)*.025,Math.sin(j*.51)*.09]));
    extra(ribbon(pts,.05),[0,0,0],[1,1,1],[.7,.58,.28],.025);
  }
}

// Appareil de Golgi : un seul ruban continu et volumineux, replié en accordéon
// (relié à chaque niveau, en alternance d'un côté puis de l'autre).
const golgiPosition=[3.3,-.85,-2.5];
function golgiPoint(p){return add(golgiPosition,p);}
const golgiLevels=6,golgiCisternaP=[],golgiTops=[],golgiBottoms=[],golgiCols=[];
for(let lvl=0;lvl<golgiLevels;lvl++){
  const t=lvl/(golgiLevels-1);
  const levelY=-.45+t*.9;
  const arcStart=-1.55+t*.05,arcEnd=1.55-t*.05;
  const innerR=.46-t*.05,outerR=.86-t*.10;
  const cisternaP=function(u,v){
    const a=arcStart+u*(arcEnd-arcStart);
    const r=innerR+v*(outerR-innerR);
    const bow=.05*Math.sin(v*Math.PI);
    return [r*Math.cos(a),levelY+bow,r*Math.sin(a)*.66];
  };
  const halfThick=.085;
  const cisternaTop=function(u,v){const b=cisternaP(u,v),pinch=Math.sin(v*Math.PI);return [b[0],b[1]+halfThick*pinch,b[2]];};
  const cisternaBottom=function(u,v){const b=cisternaP(u,v),pinch=Math.sin(v*Math.PI);return [b[0],b[1]-halfThick*pinch,b[2]];};
  golgiCisternaP.push(cisternaP);golgiTops.push(cisternaTop);golgiBottoms.push(cisternaBottom);
  const col=[.64+.04*t,.53+.08*t,.22+.02*t];
  golgiCols.push(col);
  extra(surface(cisternaTop,28,7,false),golgiPosition,[1,1,1],col,.05+t*.02);
  extra(surface(cisternaBottom,28,7,false),golgiPosition,[1,1,1],mul(col,.82),.04+t*.02);
  for(let side=0;side<2;side++){
    const edgeV=side;
    let prev=null;
    for(let j=0;j<=20;j++){
      const u=j/20,p=golgiPoint(cisternaP(u,edgeV));
      if(prev)rod(staticData.rods,prev,p,.022,col,.045);
      prev=p;
    }
  }
  for(let j=0;j<8;j++){
    const v=j/7;
    if(lvl===0&&j%2===0)ball(staticData.beads,add(golgiPoint(cisternaP(0,v)),[-.12,-.03,0]),.045,[.55,.62,.38],.06);
    if(lvl===golgiLevels-1&&j%2===0)ball(staticData.beads,add(golgiPoint(cisternaP(1,v)),[.14,.06,0]),.05,[.68,.45,.22],.09);
    if(lvl===0){
      const drip=golgiPoint(cisternaP(v,1));
      let prev=drip,size=.052;
      for(let k=1;k<=3;k++){
        const next=add(prev,[(random()-.5)*.02,-.075-random()*.02,(random()-.5)*.02]);
        rod(staticData.rods,prev,next,size*.55,col,.03);
        size*=.68;
        ball(staticData.beads,next,size,col,.05);
        prev=next;
      }
    }
  }
}
for(let i=0;i<6;i++){
  const p=add(golgiPosition,[(random()-.5)*1.7,-.95-random()*.5,(random()-.5)*1.4]);
  ball(staticData.beads,p,.03+random()*.025,[.66+random()*.1,.5+random()*.1,.24],.06);
}

// Lysosome : vésicule à simple membrane, hydrolases acides, pH luminal 4,5-5,0.
const lysosomePosition=[-.6,-1.7,-3.6],lysosomeRadius=.52;
function lysosomePoint(p){return add(lysosomePosition,p);}
lipidVesicle(lysosomePosition,lysosomeRadius,.5,[.86,.74,.30],[.62,.50,.20]);
for(let i=0;i<7;i++){
  const a=i/7*TAU,dir=normal([Math.cos(a),Math.sin(i*1.6)*.7,Math.sin(a)]);
  moleculeCluster(lysosomePoint(mul(dir,lysosomeRadius*.5)),.14,[.85,.42,.14],.08,4);
}
const lysoProteins=[[.05,1,.15,[.30,.36,.62]],[.75,.55,.1,[.28,.62,.34]],[.7,-.5,.2,[.30,.42,.70]],[-.15,-.95,.3,[.66,.28,.55]],[-.7,.4,-.35,[.66,.28,.55]],[-.55,-.55,-.5,[.30,.62,.34]]];
lysoProteins.forEach(function(e){membraneProtein(lysosomePosition,lysosomeRadius,[e[0],e[1],e[2]],.24,.075,e[3],.07);});
const pumpDir=normal([.15,1,.15]),pumpBase=lysosomePoint(mul(pumpDir,lysosomeRadius*.85));
ring(staticData.rings,pumpBase,.075,pumpDir,[.66,.5,.78],.1,.6);

// Peroxysome : vésicule à simple membrane, détoxification du H₂O₂ par la catalase.
const peroxisomePosition=[2.0,.3,2.6],peroxisomeRadius=.32;
function peroxisomePoint(p){return add(peroxisomePosition,p);}
lipidVesicle(peroxisomePosition,peroxisomeRadius,.5,[.88,.76,.28],[.64,.52,.18]);
[[0,0,0],[.06,.03,-.02],[-.05,.02,.03],[.02,-.05,-.03],[-.03,-.02,.05],[.01,.05,.03]].forEach(function(o){
  ball(staticData.large,peroxisomePoint(o),.075+random()*.02,[.84,.84,.88],.08);
});
for(let i=0;i<7;i++){
  const a=i/7*TAU,dir=normal([Math.cos(a),Math.sin(i*1.7)*.6,Math.sin(a)]);
  moleculeCluster(peroxisomePoint(mul(dir,peroxisomeRadius*.62)),.11,[.42,.32,.72],.09,4);
}
const peroxProteins=[[.1,1,.15,[.75,.28,.3]],[-.7,.5,-.2,[.28,.62,.34]],[.6,-.6,.15,[.30,.42,.70]],[-.15,-.9,.35,[.66,.28,.55]],[.75,.45,-.1,[.66,.28,.55]],[-.6,-.4,-.6,[.28,.62,.34]]];
peroxProteins.forEach(function(e){membraneProtein(peroxisomePosition,peroxisomeRadius,[e[0],e[1],e[2]],.20,.06,e[3],.07);});

// Centrosome : deux centrioles perpendiculaires (9 triplets de microtubules) + matrice péricentriolaire.
const centrosomePosition=[-3.9,.9,-1.3];
[[[0,1,0],[0,0,0]],[[1,0,0],[.16,-.02,.14]]].forEach(function(entry){
  const axis=entry[0],basis=frameY(axis),center=add(centrosomePosition,entry[1]),half=mul(axis,.09);
  extra(cylinder,center,[.045,.18,.045],[.42,.46,.55],.05,basis);
  for(let j=0;j<9;j++){
    const a=j/9*TAU,radial=add(mul(basis[0],Math.cos(a)*.045),mul(basis[2],Math.sin(a)*.045));
    rod(staticData.rods,sub(add(center,radial),half),add(add(center,radial),half),.012,[.52,.58,.66],.06);
  }
});
for(let i=0;i<22;i++){
  const dir=normal([random()-.5,random()-.5,random()-.5]);
  ball(staticData.beads,add(centrosomePosition,mul(dir,.14+random()*.10)),.02+random()*.015,[.58,.52,.68],.05);
}
for(let i=0;i<9;i++){
  const dir=normal([Math.sin(i*2.4)*1.4,Math.cos(i*1.7)*.6+.3,Math.cos(i*2.4)*1.4]);
  rod(staticData.rods,centrosomePosition,add(centrosomePosition,mul(dir,.85+random()*.4)),.012,[.5,.56,.62],.03);
}

// Protéasome 26S : baril catalytique 20S (anneaux α7β7β7α7) coiffé par les particules régulatrices 19S.
const proteasomePosition=[1.6,1.7,3.3],proteasomeAxis=normal([.2,1,.15]);
[-.20,-.07,.07,.20].forEach(function(off,idx){
  const center=add(proteasomePosition,mul(proteasomeAxis,off));
  ring(staticData.rings,center,.11,proteasomeAxis,idx===0||idx===3?[.52,.56,.64]:[.40,.44,.58],.06,.41);
});
[-.32,.32].forEach(function(off){
  ball(staticData.large,add(proteasomePosition,mul(proteasomeAxis,off)),.10,[.58,.50,.42],.08);
});
let prevUbiquitin=add(proteasomePosition,mul(proteasomeAxis,.55));
for(let i=0;i<4;i++){
  const p=add(proteasomePosition,mul(proteasomeAxis,.42-i*.045));
  ball(staticData.beads,p,.028,[.70,.55,.28],.07);
  rod(staticData.rods,prevUbiquitin,p,.010,[.6,.48,.26],.03);
  prevUbiquitin=p;
}

// Corps de Cajal : condensat nucléaire non membraneux (coiline, complexe SMN), maturation des snRNP.
const cajalPosition=nucleusPoint([.58,-.32,.28]);
ball(staticData.large,cajalPosition,.11,[.86,.68,.32],.14);
for(let i=0;i<10;i++){
  const dir=normal([random()-.5,random()-.5,random()-.5]);
  ball(staticData.beads,add(cajalPosition,mul(dir,.14+random()*.06)),.028+random()*.016,[.92,.78,.42],.10);
}

// Endosome précoce (Rab5/EEA1) mûrissant en endosome tardif / corps multivésiculaire (Rab7, ESCRT).
const earlyEndosomePosition=[.6,1.3,1.9],lateEndosomeOffset=[-.42,-.34,.30];
const lateEndosomePosition=add(earlyEndosomePosition,lateEndosomeOffset);
lipidVesicle(earlyEndosomePosition,.28,.5,[.84,.72,.28],[.60,.48,.18]);
for(let i=0;i<11;i++){
  const dir=normal([random()-.5,random()-.5,random()-.5]);
  const r=Math.pow(random(),1/3)*.20;
  ball(staticData.beads,add(earlyEndosomePosition,mul(dir,r)),.045+random()*.02,[.40+random()*.1,.70+random()*.1,.46],.08);
}
const earlyProteins=[[.1,1,.2,[.75,.25,.3]],[-.6,.55,.4,[.30,.42,.70]],[.65,-.55,-.15,[.66,.28,.55]],[-.3,-.85,-.35,[.30,.36,.62]]];
earlyProteins.forEach(function(e){membraneProtein(earlyEndosomePosition,.28,[e[0],e[1],e[2]],.19,.055,e[3],.06);});
rod(staticData.rods,earlyEndosomePosition,lateEndosomePosition,.05,[.5,.6,.52],.03);
lipidVesicle(lateEndosomePosition,.35,.5,[.84,.72,.28],[.60,.48,.18]);
for(let i=0;i<6;i++){
  const a=i/6*TAU,dir=normal([Math.cos(a),Math.sin(i*1.5)*.6,Math.sin(a)]);
  moleculeCluster(add(lateEndosomePosition,mul(dir,.20)),.10,[.7,.42,.28],.07,4);
}
const lateProteins=[[.15,1,.1,[.28,.62,.34]],[-.7,.4,-.3,[.66,.28,.55]]];
lateProteins.forEach(function(e){membraneProtein(lateEndosomePosition,.35,[e[0],e[1],e[2]],.22,.06,e[3],.06);});

// Cavéoles : invagination en flacon de la membrane plasmique, revêtue de cavéoline-1.
const caveolaeSite=attachment(.06,5.55);
function caveolaShape(u,v){
  const neckR=.16,mouthR=.21,depth=.34,a=u*TAU;
  const r=neckR+(mouthR-neckR)*Math.pow(v,.6);
  const y=-depth*(1-Math.pow(1-v,1.4));
  return [r*Math.cos(a),y,r*Math.sin(a)];
}
extra(surface(caveolaShape,18,10,false),caveolaeSite.p,[1,1,1],[.5,.4,.58],.045,caveolaeSite.b);
function caveolaWorld(local){return add(caveolaeSite.p,add(mul(caveolaeSite.b[0],local[0]),add(mul(caveolaeSite.b[1],local[1]),mul(caveolaeSite.b[2],local[2]))));}
for(let i=0;i<8;i++){
  const a=i/8*TAU;
  ball(staticData.beads,caveolaWorld([Math.cos(a)*.225,-.02,Math.sin(a)*.225]),.032,[.44,.34,.56],.06);
}

// Cil primaire : antenne membranaire sensorielle, axonème 9+0 ancré sur le corps basal (centriole mère).
const ciliumBasePoint=mul(centrosomePosition,1.372),ciliumNormal=cellNormal(ciliumBasePoint),ciliumBasis=frameY(ciliumNormal),ciliumLength=.95;
const ciliumTip=add(ciliumBasePoint,mul(ciliumNormal,ciliumLength));
ring(staticData.rings,ciliumBasePoint,.09,ciliumNormal,[.5,.55,.62],.06,.5);
for(let j=0;j<9;j++){
  const a=j/9*TAU,radial=add(mul(ciliumBasis[0],Math.cos(a)*.055),mul(ciliumBasis[2],Math.sin(a)*.055));
  rod(staticData.rods,add(ciliumBasePoint,radial),add(ciliumTip,mul(radial,.4)),.014,[.56,.62,.7],.05);
}
extra(cylinder,add(ciliumBasePoint,mul(ciliumNormal,ciliumLength*.5)),[.075,ciliumLength*.5,.075],[.7,.82,.86],.02,ciliumBasis);

// Autophagosome (double membrane, LC3-II) séquestrant du cargo endommagé, puis fusion en autolysosome.
const autophagosomePosition=[-2.6,1.6,2.3],autolysosomePosition=add(autophagosomePosition,[.55,-.35,-.30]);
extra(openShell(18,22,.5),autophagosomePosition,[.34,.34,.34],[.42,.6,.56],.03);
extra(openShell(16,20,.5),autophagosomePosition,[.29,.29,.29],[.5,.7,.64],.05);
for(let i=0;i<4;i++)ball(staticData.beads,add(autophagosomePosition,[(i-1.5)*.07,Math.sin(i)*.05,Math.cos(i)*.05]),.075,[.7,.46,.34],.06);
rod(staticData.rods,autophagosomePosition,autolysosomePosition,.05,[.5,.55,.4],.03);
extra(openShell(18,22,.5),autolysosomePosition,[.34,.30,.30],[.56,.32,.26],.03);
for(let i=0;i<12;i++){
  const dir=normal([random()-.5,random()-.5,random()-.5]);
  ball(staticData.beads,add(autolysosomePosition,mul(dir,.10+random()*.16)),.032+random()*.02,[.7,.42,.28],.05);
}

// P-corps : condensats cytoplasmiques sans membrane, stockage et dégradation 5'→3' des ARNm.
const pBodyPositions=[[2.0,-1.5,-2.2],[2.3,-1.35,-1.95]];
pBodyPositions.forEach(function(pos,idx){
  const r=idx===0?.13:.09;
  ball(staticData.large,pos,r,[.55,.48,.62],.10);
  for(let i=0;i<8;i++){
    const dir=normal([random()-.5,random()-.5,random()-.5]);
    ball(staticData.beads,add(pos,mul(dir,r*.9+random()*r*.5)),.02+random()*.014,[.62,.55,.70],.07);
  }
});

/* ---------- rendu three.js ---------- */
const racine = new THREE.Group(); const col = new THREE.Color(), m4 = new THREE.Matrix4();
const geo = (mesh) => { const g = new THREE.BufferGeometry(), v = mesh.vertices, n = v.length / 6, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos.set(v.subarray(i * 6, i * 6 + 3), i * 3); nor.set(v.subarray(i * 6 + 3, i * 6 + 6), i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(mesh.indices, 1)); return g; };
const teinte = (d, o) => { const e = d[o + 19]; col.setRGB(Math.min(1, d[o + 16] * (1 + e * 1.6)), Math.min(1, d[o + 17] * (1 + e * 1.6)), Math.min(1, d[o + 18] * (1 + e * 1.6)), THREE.SRGBColorSpace); return col; };
const garde = (d, o) => !(d[o + 21] > 0.5 && d[o + 21] < 1.5 && d[o + 22] > cut);
function lot(mesh, data, mat) {
  const N = data.length / 24, ok = []; for (let i = 0; i < N; i++) if (garde(data, i * 24)) ok.push(i * 24); if (!ok.length) return null;
  const im = new THREE.InstancedMesh(geo(mesh), mat, ok.length);
  ok.forEach((o, k) => { m4.fromArray(data, o); im.setMatrixAt(k, m4); im.setColorAt(k, teinte(data, o)); });
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); return im;
}
const matI = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.02 });
[[sphereLow, staticData.beads], [cylinder, staticData.rods], [torus, staticData.rings], [sphereHigh, staticData.large]].forEach(([m, d]) => { const x = lot(m, d, matI); if (x) racine.add(x); });
extras.forEach((e) => { const d = e.data; m4.fromArray(d, 0); const mat = new THREE.MeshStandardMaterial({ color: teinte(d, 0).clone(), roughness: 0.6, side: THREE.DoubleSide, transparent: e.mesh === membrane, opacity: e.mesh === membrane ? 0.55 : 1, depthWrite: e.mesh !== membrane });
  const me = new THREE.Mesh(geo(e.mesh), mat); me.applyMatrix4(m4); racine.add(me); });
racine.userData.reperes = { noyau: nucleusPosition, mito: mitoPosition, golgi: golgiPosition, lysosome: lysosomePosition, peroxysome: peroxisomePosition, proteasome: proteasomePosition,
  endosomePrecoce: earlyEndosomePosition, endosomeTardif: lateEndosomePosition, centrosome: centrosomePosition, recepteur: receptor.p, cut, axes: [aCell, bCell, cCell],
  re: [0.08, 0.26, 0.74, 0.92].map((t) => { const a = 1.4 + t * 3.57, rr = 2.2; return nucleusPoint([Math.cos(a) * rr, -0.45, Math.sin(a) * rr]); }),
  tap: (() => { const a = 1.4 + 0.5 * 3.57; return nucleusPoint([Math.cos(a) * 2.2, -0.33, Math.sin(a) * 2.2]); })() };
return racine;
}
