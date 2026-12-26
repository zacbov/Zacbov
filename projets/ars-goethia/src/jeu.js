/* ===== LOGIQUE PURE (testable hors navigateur) ===== */
const GW=18,GH=12,CS=1.4;
const CENTER={Est:0,Sud:90,Ouest:180,Nord:270,"Nord-Ouest":225};
const cx=i=>(i+.5-GW/2)*CS,cz=j=>(j+.5-GH/2)*CS;
const cellI=x=>Math.floor(x/CS+GW/2),cellJ=z=>Math.floor(z/CS+GH/2);
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mkNoise(rn){const P=[];for(let i=0;i<256;i++)P.push(rn());const h=(a,b)=>P[((Math.imul(a,73856093)^Math.imul(b,19349663))&255)];
return(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
return(h(xi,yi)*(1-u)+h(xi+1,yi)*u)*(1-v)+(h(xi,yi+1)*(1-u)+h(xi+1,yi+1)*u)*v}}
const ok8=(blk,x,y,dx,dy)=>{const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH||blk[nx+ny*GW])return false;if(dx&&dy&&(blk[x+dx+y*GW]||blk[x+(y+dy)*GW]))return false;return true};
function flowField(blk,goal){const N=GW*GH,d=new Float32Array(N).fill(Infinity),done=new Uint8Array(N);d[goal[0]+goal[1]*GW]=0;
for(;;){let b=-1,bv=Infinity;for(let k=0;k<N;k++)if(!done[k]&&d[k]<bv){bv=d[k];b=k}if(b<0)break;done[b]=1;const x=b%GW,y=b/GW|0;
for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;if(!ok8(blk,x,y,dx,dy))continue;const k=x+dx+(y+dy)*GW,nd=bv+(dx&&dy?1.414:1);if(nd<d[k])d[k]=nd}}return d}
function nextCell(blk,d,i,j){let best=null,bv=d[i+j*GW];for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;if(!ok8(blk,i,j,dx,dy))continue;const v=d[i+dx+(j+dy)*GW];if(v<bv){bv=v;best=[i+dx,j+dy]}}return best}
function genLevel(n){
const NX=6,NY=4,X=a=>1+3*a,Y=b=>1+3*b;
for(let tr=0;tr<40;tr++){
const rn=mulberry(n*977+tr*131+7),bnd=[];for(let a=0;a<NX;a++)for(let b=0;b<NY;b++)if(a==0||a==NX-1||b==0||b==NY-1)bnd.push([a,b]);
const s=bnd[rn()*bnd.length|0];let g=bnd[0];for(let k=0;k<60;k++){g=bnd[rn()*bnd.length|0];if(Math.abs(g[0]-s[0])+Math.abs(g[1]-s[1])>=5)break}
let best=null;
for(let at=0;at<200;at++){const vis=new Uint8Array(NX*NY),path=[s];vis[s[0]+s[1]*NX]=1;let it=0;
const dfs=()=>{const c=path[path.length-1];if(c[0]==g[0]&&c[1]==g[1])return true;if(++it>4000)return false;
const nb=[[1,0],[-1,0],[0,1],[0,-1]].sort(()=>rn()-.5);
for(const[d0,d1]of nb){const a=c[0]+d0,b=c[1]+d1;if(a<0||b<0||a>=NX||b>=NY||vis[a+b*NX])continue;vis[a+b*NX]=1;path.push([a,b]);if(dfs())return true;path.pop();vis[a+b*NX]=0}return false};
if(dfs()&&(!best||path.length>best.length))best=path.slice();if(best&&best.length>=16)break}
if(!best||best.length<10)continue;
const cells=[],ext=(nd,first)=>{const a=nd[0],b=nd[1],x=X(a),y=Y(b);return a==0?[0,y]:a==NX-1?[GW-1,y]:b==0?[x,0]:[x,GH-1]};
cells.push(ext(best[0]));
for(let k=0;k<best.length;k++){const A=best[k],x=X(A[0]),y=Y(A[1]);if(k==0){cells.push([x,y]);continue}const P=best[k-1],px=X(P[0]),py=Y(P[1]),dx=Math.sign(x-px),dy=Math.sign(y-py);for(let s2=1;s2<=3;s2++)cells.push([px+dx*s2,py+dy*s2])}
cells.push(ext(best[best.length-1]));
const road=new Uint8Array(GW*GH),pad=new Uint8Array(GW*GH),terr=new Uint8Array(GW*GH),blk=new Uint8Array(GW*GH).fill(1);
cells.forEach(c=>{road[c[0]+c[1]*GW]=1;blk[c[0]+c[1]*GW]=0});
for(let i=0;i<GW;i++)for(let j=0;j<GH;j++){const k=i+j*GW;if(road[k])continue;let near=false;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const ni=i+a,nj=j+b;if(ni>=0&&nj>=0&&ni<GW&&nj<GH&&road[ni+nj*GW])near=true}if(near)pad[k]=1;else terr[k]=1}
return{blk,terr,pad,road,spawns:[cells[0]],goal:cells[cells.length-1],path:cells,seed:n}}
const r=[];for(let i=0;i<GW;i++)r.push([i,5]);const road=new Uint8Array(GW*GH),pad=new Uint8Array(GW*GH),terr=new Uint8Array(GW*GH),blk=new Uint8Array(GW*GH).fill(1);r.forEach(c=>{road[c[0]+c[1]*GW]=1;blk[c[0]+c[1]*GW]=0});for(let i=0;i<GW;i++)for(let j=4;j<=6;j++)if(j!=5)pad[i+j*GW]=1;
return{blk,terr,pad,road,spawns:[r[0]],goal:r[GW-1],path:r,seed:n}}
function inSector(dir,x,z){if(dir==="Joker")return true;const a=(Math.atan2(z,x)*180/Math.PI+360)%360,c=CENTER[dir];return Math.abs(((a-c+540)%360)-180)<=45}
function waveComp(w,rn){const n=60+28*w,out=[];for(let i=0;i<n;i++){const r=rn();let t="soldat";if(w>=2&&r<.25)t="coureur";else if(w>=3&&r<.34)t="ange";else if(w>=4&&r<.37)t="tank";else if(w>=5&&r<.39)t="pretre";out.push(t)}return out}
function pickHand(DEM,n,rn){const pool=DEM.filter(d=>d.n!==n),by={};pool.forEach(d=>(by[d.el]=by[d.el]||[]).push(d));
const sh=a=>a.map(v=>[rn(),v]).sort((p,q)=>p[0]-q[0]).map(p=>p[1]);const hand=[];
["Feu","Eau","Terre","Air"].forEach(e=>sh(by[e]).slice(0,2).forEach(d=>hand.push(d)));
sh(pool.filter(d=>!hand.includes(d))).slice(0,2).forEach(d=>hand.push(d));return hand.sort((a,b)=>a.cost-b.cost||a.n-b.n)}

const U={uTime:{value:0}};
const VS="varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const NZ="float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}";
/* sigil : champ de distance + animation selon le pouvoir (uMode) */
const SIGIL_FS=NZ+`uniform sampler2D uTex;uniform vec3 uColor;uniform float uTime,uReveal,uPulse,uWrong,uSeed,uMode;varying vec2 vUv;
void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);vec2 uv=vUv;float on=step(.001,uPulse),pk=on*(1.-uPulse);
if(abs(uMode)<.5)uv.y-=(noise(vec2(uv.x*9.,uTime*3.))-.5)*.02;
else if(abs(uMode-1.)<.5)uv+=vec2(sin(uTime*45.),cos(uTime*39.))*(.002+.012*pk);
else if(abs(uMode-4.)<.5)uv+=vec2(sin(uv.y*18.+uTime*3.),cos(uv.x*18.+uTime*2.6))*.008;
else if(abs(uMode-5.)<.5)uv=.5+(uv-.5)*(1.+.04*sin(uTime*1.6)-.05*pk);
else if(abs(uMode-7.)<.5){float an=sin(uTime*.9)*.18*(1.-min(r,1.))+pk*.5;mat2 R=mat2(cos(an),-sin(an),sin(an),cos(an));uv=.5+R*(uv-.5);}
if(uWrong>0.){float g=step(.9,noise(vec2(floor(uTime*9.),floor(vUv.y*18.))));uv.x+=g*.035*uWrong;}
float d=texture2D(uTex,uv).r;float m=smoothstep(.46,.54,d);float h=pow(smoothstep(.22,.5,d),2.)*(1.-m*.5);
float rv=smoothstep(0.,.1,uReveal*1.35-r+(noise(p*7.)-.5)*.35);
float fl=.85+.15*sin(uTime*3.+uSeed*6.28)+uWrong*(noise(vec2(uTime*14.,uSeed*9.))-.5)*1.1;
float ring=smoothstep(.014,0.,abs(r-.95))*step(.5,fract(a*1.909859*2.+uTime*.25));
float ring2=smoothstep(.01,0.,abs(r-.89))*.55;
float w=smoothstep(.07,0.,abs(r-uPulse*1.05))*pk;
vec3 col=mix(uColor,vec3(1.),m*.4)*(m*1.5+h*.9)*(1.+pk*.9);
if(abs(uMode)<.5)col*=.7+.9*noise(vec2(uv.x*10.,uv.y*10.-uTime*4.));
if(abs(uMode-2.)<.5){float sc=smoothstep(.05,0.,abs(fract(uTime*.4)-vUv.y));col+=uColor*sc*(m+h)*2.;}
if(abs(uMode-3.)<.5)col*=.5+.5*step(.3,noise(vec2(uTime*5.,uSeed*7.)));
if(abs(uMode-6.)<.5){float arc=smoothstep(.03,0.,abs(noise(uv*13.+uTime*12.)-.5));col+=vec3(.8,.9,1.)*arc*(m*.4+h)*1.8;}
col+=uColor*(ring*.9+ring2)+uColor*w*1.4;
col*=rv*fl;col=mix(col,vec3(1.,.12,.1)*length(col),uWrong*.75);
col*=1.-smoothstep(.96,1.,r);gl_FragColor=vec4(col*.6,1.);}`;
const PIL_FS=NZ+"uniform vec3 uColor;uniform float uTime,uAlpha;varying vec2 vUv;void main(){float y=vUv.y;float f=pow(max(0.,1.-y),1.4)*smoothstep(0.,.04,y);float s=noise(vec2(vUv.x*16.+uTime*.6,y*3.-uTime*2.2));float a=f*(.3+s*.9)*uAlpha;gl_FragColor=vec4(uColor*a*1.7,1.);}";
const EMB_VS="attribute vec3 aSeed;uniform float uTime,uS;varying float vA;void main(){float t=fract(uTime*.25*(.6+aSeed.x*.8)+aSeed.y);float ang=aSeed.z*6.2832+uTime*.8*(aSeed.x-.5);float rad=.4+aSeed.x*.8*(1.-t*.6);vec3 p=vec3(cos(ang)*rad,.2+t*2.8,sin(ang)*rad)*uS;vA=(1.-t)*smoothstep(0.,.1,t);vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=(70.*(.4+aSeed.x*.6))/-mv.z;gl_Position=projectionMatrix*mv;}";
const EMB_FS="uniform vec3 uColor;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d)*vA;gl_FragColor=vec4(uColor*a*1.6,1.);}";
/* impacts : un effet par pouvoir */
const FX_FS=NZ+`uniform float uT,uK;uniform vec3 uColor;varying vec2 vUv;
void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x),t=uT,e=1.-pow(1.-t,2.),v=0.,f=1.-t;
if(uK<.5){float rad=.25+.75*e;v=smoothstep(rad*.7,0.,r)*f*1.6+pow(abs(sin(a*7.+t*3.)),6.)*smoothstep(rad*1.2,rad*.3,r)*f+smoothstep(.06,0.,abs(r-rad))*f;}
else if(uK<1.5){float rad=.15+.85*e;float x=(a+noise(vec2(r*8.,3.))*.7)/6.2832*6.;float w=abs(fract(x)-.5)*r*1.05;v=smoothstep(.04,0.,w)*step(r,rad)*(1.-t*t)*1.6+smoothstep(.08,0.,abs(r-rad))*.6*f;}
else if(uK<2.5){float c=smoothstep(.03,0.,abs(r-.5+.1*t))+smoothstep(.03,0.,abs(r-.22))+smoothstep(.02,0.,min(abs(p.x),abs(p.y))*2.)*step(r,.75)*step(.15,r);v=c*f*(.7+.5*sin(t*30.));}
else if(uK<3.5){v=pow(abs(sin(a*3.+t*4.)),30.)*smoothstep(1.,0.,r)*f*2.+smoothstep(.3,0.,r)*(1.-t*t)*1.5+smoothstep(.04,0.,abs(r-e))*f;}
else if(uK<4.5){float rp=pow(sin(r*38.-t*22.)*.5+.5,3.);v=rp*smoothstep(1.,.2,r)*f*step(r,.2+.8*e)*.9+smoothstep(.3,0.,r)*f*.4;}
else if(uK<5.5){float rad=.1+.9*e;v=smoothstep(.2*f+.04,0.,abs(r-rad))*1.6+smoothstep(.4,0.,r)*pow(f,3.)*2.+step(.8,noise(p*14.+t*3.))*step(r,rad)*f;}
else if(uK<6.5){v=pow(abs(sin(a*5.+t*20.)),12.)*smoothstep(.8,0.,r)*f+smoothstep(.2,0.,r)*f;}
else{float sp=pow(sin(a*3.-r*14.+t*10.)*.5+.5,2.);v=sp*smoothstep(1.,.1,r)*step(r,.3+.7*e)*f*1.2+smoothstep(.05,0.,abs(r-(.3+.7*e)))*f*.5;}
gl_FragColor=vec4(uColor*v*1.3*(1.-smoothstep(.92,1.,r)),1.);}`;
const BOLT_FS=NZ+"uniform float uA,uJ,uTime;uniform vec3 uColor;varying vec2 vUv;void main(){float x=vUv.x;float ds=(noise(vec2(x*14.,floor(uTime*25.)))-.5)*.5*uJ*sin(x*3.1416);float d=abs(vUv.y-.5-ds);float c=smoothstep(.07,0.,d),g=smoothstep(.45,0.,d)*.5;float tp=smoothstep(0.,.05,x)*smoothstep(1.,.9,x);float f=(c*1.5+g)*tp*uA;gl_FragColor=vec4(mix(uColor,vec3(1.),c)*f,1.);}";
const SLOT_FS="uniform float uTime,uHover;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);float v=smoothstep(.04,0.,abs(r-.95))*(.35+.65*step(.5,fract(a*1.909859+uTime*.15)))+smoothstep(.02,0.,abs(r-.7))*.35+(1.-r)*.06;v*=.55+uHover*1.1;gl_FragColor=vec4(vec3(.79,.64,.29)*v*step(r,1.),1.);}";
const RNG_FS="uniform float uTime;uniform vec3 uColor;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);float ring=smoothstep(.014,0.,abs(r-.985));float dash=step(.5,fract(a*3.8197-uTime*.2));gl_FragColor=vec4(uColor*(ring*(.4+.6*dash)+smoothstep(.3,1.,r)*.028*step(r,1.))*1.3,1.);}";
const GATE_FS="uniform float uTime,uInt;uniform vec3 uC;varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);float sw=sin(a*4.+r*10.-uTime*(1.+uInt*3.))*.5+.5;float ring=smoothstep(.05,0.,abs(r-.9))+smoothstep(.03,0.,abs(r-.6))*.6;float core=smoothstep(.55,0.,r)*sw;float v=(ring*(.25+.9*min(uInt,1.5))+core*(.15+uInt*1.2))*step(r,1.);gl_FragColor=vec4(uC*v,1.);}";

/* ===== NOUVEAUX SHADERS ===== */
const LIQ_VS="varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}";
/* liquides : uType 0 lave, 1 eau, 2 vide étoilé ; uBord adoucit les rives */
const LIQ_FS=NZ+`uniform float uTime,uType;uniform sampler2D uBord;varying vec2 vW;
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){vec2 p=vW*.55;float t=uTime,b=texture2D(uBord,vW/vec2(25.2,16.8)+.5).r;float rive=smoothstep(.5,.95,b);vec3 c;
if(uType<.5){vec2 q=vec2(fb(p+t*.05),fb(p+4.3-t*.04));float n=fb(p*1.3+q*1.7+vec2(0.,t*.07));float cr=smoothstep(.06,0.,abs(n-.47))+smoothstep(.56,.75,n)*.75;float pl=smoothstep(.3,.62,n);
c=mix(vec3(.035,.012,.014),vec3(.17,.03,.012),pl)*(.6+.8*fb(p*5.))+vec3(1.9,.44,.05)*cr*(.72+.28*sin(t*1.3+q.x*9.))+vec3(1.6,1.,.3)*pow(cr,3.)*.5;c+=vec3(.9,.2,.03)*(1.-rive)*.6;}
else if(uType<1.5){vec2 q=vec2(fb(p*1.2+t*.12),fb(p*1.2+7.-t*.1));float n=fb(p*2.+q*1.4),e=.02;vec2 g=vec2(fb(p*2.+q*1.4+vec2(e,0.))-n,fb(p*2.+q*1.4+vec2(0.,e))-n)/e;float s=pow(max(0.,dot(normalize(vec3(-g*.32,1.)),normalize(vec3(-.35,-.3,.85)))),42.);
c=mix(vec3(.008,.05,.085),vec3(.03,.2,.27),n)+vec3(.75,.9,1.)*s*.55+vec3(.3,.55,.65)*smoothstep(.78,.5,b)*(.45+.4*sin(b*26.-t*2.+n*6.));}
else{float s=0.;for(int i=0;i<2;i++){vec2 g=vW*(5.+float(i)*4.);vec2 k=floor(g);float h=hash(k+float(i)*7.);s+=step(.965,h)*smoothstep(.32,0.,length(fract(g)-.5))*(.5+.5*sin(t*(1.+h*2.)+h*90.));}float n=fb(p*1.1-t*.03+fb(p*1.7+t*.04));c=vec3(.012,.008,.04)+vec3(.34,.2,.78)*pow(n,2.2)*1.1+vec3(.1,.4,.7)*pow(fb(p*.8+9.),3.)+vec3(1.)*s*1.4;c+=vec3(.5,.35,1.)*(1.-rive)*.28;}
c*=mix(.35,1.,smoothstep(.45,.62,b));gl_FragColor=vec4(c,1.);}`;
const PART_VS="attribute vec3 aSeed;uniform float uTime,uMode;varying float vA;void main(){vec3 s=aSeed;vec3 p=vec3((s.x-.5)*52.,0.,(s.y-.5)*38.);float t=uTime,a=1.,sz=260.;"+
"if(uMode<.5){float h=fract(t*.06*(.5+s.z)+s.x*7.);p.y=h*9.;p.x+=sin(t*.7+s.z*30.)*1.2;p.z+=cos(t*.5+s.x*20.)*1.2;a=sin(h*3.1416);}"+
"else if(uMode<1.5){float h=fract(-t*.9*(.7+s.z*.6)+s.x*13.);p.y=h*14.;p.x+=h*2.;a=.5;sz=110.;}"+
"else if(uMode<2.5){p.y=.4+s.z*3.;p.x+=sin(t*.3+s.x*40.)*2.;p.z+=cos(t*.25+s.y*40.)*2.;a=.5+.5*sin(t*2.+s.z*50.);}"+
"else{float h=fract(t*.03*(.5+s.z)+s.x*3.);p.x=(h-.5)*56.;p.y=1.+s.z*6.+sin(t+s.y*20.)*.7;p.z+=sin(t*.5+s.x*30.)*3.;a=.6;}"+
"vA=a;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=sz*(.4+s.z)/-mv.z;gl_Position=projectionMatrix*mv;}";
const PART_FS="uniform vec3 uColor;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uColor*smoothstep(1.,0.,d)*vA,1.);}";
const DECAL_FS=NZ+`uniform float uK,uF;varying vec2 vUv;
void main(){vec2 p=vUv-.5;float r=length(p)*2.,a=atan(p.y,p.x);float n=noise(p*6.+uK*7.);vec3 c;float al;
if(uK<.5){float m=1.-smoothstep(.25,.85,r+n*.35-.15);c=mix(vec3(.02,.015,.015),vec3(1.,.4,.08),smoothstep(.55,.9,n)*m*uF*uF);al=m*.75*uF;}
else if(uK<1.5){float m=1.-smoothstep(.3,.9,r+n*.3-.1);float st=smoothstep(.04,0.,abs(sin(a*6.)*r*.45))*step(r,.9);c=mix(vec3(.55,.8,1.),vec3(1.),st);al=(m*.45+st*.5)*uF;}
else if(uK<2.5){float x=(a+noise(vec2(r*8.,5.))*.8)/6.2832*7.;float w=abs(fract(x)-.5)*r*1.1;c=vec3(.03,.02,.02);al=smoothstep(.05,0.,w)*step(r,.95)*.85*uF;}
else{float sp=pow(sin(a*3.-r*10.)*.5+.5,2.)*smoothstep(1.,.2,r);c=vec3(.75,.7,.85);al=sp*.25*uF;}
gl_FragColor=vec4(c,al);}`;
const SEC_FS="uniform float uA,uOn,uJ,uTime;uniform vec2 uSz;varying vec2 vUv;void main(){vec2 q=(vUv-.5)*uSz;float ang=mod(degrees(atan(-q.y,q.x))+360.,360.);float dd=abs(mod(ang-uA+540.,360.)-180.);float inn=1.-step(45.,dd);float ed=smoothstep(2.5,0.,abs(dd-45.));"+
"float v=uOn*(uJ>.5?.05:inn*(.09+.03*sin(uTime*2.))+ed*.22);gl_FragColor=vec4(vec3(1.,.85,.4)*v,1.);}";
const FRAME_FS="uniform vec3 uColor;uniform float uTime;varying vec2 vUv;void main(){vec2 p=abs(vUv-.5)*2.;float m=max(p.x,p.y);float b=smoothstep(.07,0.,abs(m-.93))*(.7+.3*sin(uTime*6.));gl_FragColor=vec4(uColor*(b+.12*step(m,.93)),1.);}";

/* ===== DONNÉES DE JEU ===== */
const T=THREE,EL={Feu:0xff6a2a,Eau:0x3fa7ff,Terre:0xc2a24a,Air:0xc7b8ff},ELK={Feu:0,Eau:1,Terre:2,Air:3};
/* ÉQUILIBRAGE NUÉE — dmg : dégâts par coup ; rate : coups/s ; range : portée ;
   splash : rayon de zone (plus grand = touche plus d’ennemis) ; chain : nb de cibles de la foudre ;
   pierce : le rayon traverse toute la ligne ; slow : vitesse restante (0.35 = très ralenti) */
const ARCH={
fire:{k:0,dmg:11,rate:.9,range:5.5,splash:2,ps:1.3,psp:11,sh:.06,lab:"Brasier"},
quake:{k:1,dmg:5,rate:1.2,range:5,splash:2.2,slow:.5,ps:.8,psp:14,sh:.1,lab:"Séisme"},
vision:{k:2,dmg:14,rate:.8,range:8,beam:1,pierce:1,jit:0,bw:.7,lab:"Vision"},
stun:{k:3,dmg:6,rate:1,range:5.5,splash:1.4,stun:.6,ps:.8,psp:24,lab:"Trouble"},
water:{k:4,dmg:6,rate:1.3,range:5.5,splash:1.6,slow:.6,ps:.9,psp:16,lab:"Flots"},
heavy:{k:5,dmg:30,rate:.5,range:6,splash:1.9,ps:1.5,psp:11,sh:.25,lab:"Frappe lourde"},
chain:{k:6,dmg:10,rate:1.1,range:5.5,chain:8,beam:1,jit:1,bw:1,lab:"Foudre en chaîne"},
wind:{k:7,dmg:5,rate:1,range:5.5,splash:1.8,knock:.8,ps:.8,psp:20,lab:"Vent"},
charm:{k:7,dmg:4,rate:1.1,range:5.5,splash:1.5,slow:.35,ps:.9,psp:14,lab:"Charme"}};
const ELD={Feu:"fire",Eau:"water",Terre:"heavy",Air:"wind"};
function stats(dn){const sup=dn.arch==="support",a=Object.assign({},ARCH[sup?ELD[dn.el]:dn.arch]);if(sup)a.dmg*=.5;
return Object.assign({},dn,a,{sup,lab:sup?"Mentor (renforce)":ARCH[dn.arch].lab,t:null})}
const BIO={
Feu:{g1:"#1b0f0e",g2:"#2a1611",fog:0x1a0705,amb:0xff8a4a,ai:.55,dir:0xffa070,pm:0,pc:0xff7a30,obs:0,props:["basalt","deadtree","rock","rock"],pcol:0x3a2420,rd:"#3b2a22",pd:"#22130f",wall:0x6a4034,acc:0xff5a1a,nm:"Caldeira"},
Eau:{g1:"#0e1a22",g2:"#142634",fog:0x07151c,amb:0x7ab8ff,ai:.55,dir:0x9fd0ff,pm:1,pc:0x9fd6ff,obs:1,props:["pillar","reeds","rock","pillar"],pcol:0x3c5566,rd:"#2c3d47",pd:"#0f1d27",wall:0x6a8294,acc:0x3fa7ff,nm:"Cathédrale engloutie"},
Terre:{g1:"#19130c",g2:"#241b10",fog:0x110c08,amb:0xd0b070,ai:.6,dir:0xffe0a0,pm:2,pc:0xc8e060,obs:3,props:["deadtree","tomb","rock","tomb"],pcol:0x3a3228,rd:"#3d301d",pd:"#1c140b",wall:0x7a6848,acc:0xc2a24a,nm:"Catacombes et forêt morte"},
Air:{g1:"#15132b",g2:"#1f1b40",fog:0x0d0b22,amb:0xb8a8ff,ai:.6,dir:0xd8ccff,pm:3,pc:0xd8c8ff,obs:2,props:["pillar","arch","floatrock","floatrock"],pcol:0x5a5478,rd:"#383458",pd:"#16132e",wall:0x8a84b0,acc:0xc7b8ff,nm:"Ruines suspendues"}};
const EN={soldat:{hp:1,sp:1,col:0xb0386e,y:.4,g:()=>new T.IcosahedronGeometry(.38,0),lab:"soldats"},coureur:{hp:.6,sp:1.8,col:0xe0a030,y:.35,g:()=>new T.OctahedronGeometry(.3,0),lab:"coureurs"},
tank:{hp:6,sp:.65,col:0x7a4aa0,y:.4,g:()=>new T.BoxGeometry(.7,.7,.7),lab:"tanks"},ange:{hp:1,sp:1.2,col:0xfff2b0,y:1.9,fly:1,g:()=>new T.OctahedronGeometry(.42,0),lab:"anges (volants)"},
pretre:{hp:1.5,sp:.9,col:0xffffff,y:0,g:()=>null,lab:"prêtres (soignent)"},boss:{hp:1,sp:.55,col:0xffffff,y:1,g:()=>new T.OctahedronGeometry(.9,0),lab:"BOSS"}};

/* ===== SCÈNE ===== */
const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.1,120),camBase=new T.Vector3();
const ren=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"});ren.setPixelRatio(Math.min(devicePixelRatio,2));
document.getElementById("stage").appendChild(ren.domElement);
let zoom=1;function fit(){const w=innerWidth,h=innerHeight;ren.setSize(w,h);cam.aspect=w/h;const k=Math.max(1,1.4/cam.aspect);camBase.set(0,19*k*zoom,13*k*zoom);cam.position.copy(camBase);cam.lookAt(0,0,.5);cam.updateProjectionMatrix()}
addEventListener("resize",()=>fit());
const gt=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.3,"rgba(255,255,255,.5)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const $=id=>document.getElementById(id),say=t=>$("msg").textContent=t;
let LV=null,st,towers,occ,en,pr,fxs,bolts,decals,props,braz,hand,sel,hov,shake=0,flow,blk,lvl,bio,dom,ground,secM,frM,rrM,lastKey="",lastOk=0,queue=[],corpses=[],wisps=[],swarm={},dying=[],lastPt=null,selT=null,cast=null,cdS=[0,0],pKey="",dnums=[];
const CH=new T.Color(0x120a08),IC=new T.Color(0xbfe6ff);
const isEnd=(i,j)=>lvl.spawns.some(p=>p[0]==i&&p[1]==j)||(lvl.goal[0]==i&&lvl.goal[1]==j);
const sm=(fs,u,vs,add=true)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,uniforms:u,vertexShader:vs||VS,fragmentShader:fs});
const pts=()=>hand.reduce((a,d)=>a+(d.t?d.cost:0),0);

/* sigils (champs de distance, chargés à la demande) */
function sg(dn){if(dn.tex)return dn.tex;const im=new Image();dn.im=im;dn.cbs=[];dn.tex=new T.Texture(im);dn.tex.minFilter=dn.tex.magFilter=T.LinearFilter;dn.tex.generateMipmaps=false;
im.onload=()=>{dn.tex.needsUpdate=true;dn.cbs.forEach(f=>f())};im.src=SDF[dn.n];return dn.tex}
function iconOf(dn,el){sg(dn);const f=()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.drawImage(dn.im,0,0,128,128);const id=x.getImageData(0,0,128,128),q=id.data;
for(let i=0;i<q.length;i+=4){const a=Math.max(0,Math.min(1,(q[i]/255-.44)/.12));q[i]=q[i+1]=q[i+2]=255;q[i+3]=a*255}x.putImageData(id,0,0);el.src=c.toDataURL()};
if(dn.im.complete&&dn.im.naturalWidth)f();else dn.cbs.push(f)}
const sigMat=(dn,wrong,rev)=>sm(SIGIL_FS,{uTex:{value:sg(dn)},uColor:{value:new T.Color(EL[dn.el])},uTime:U.uTime,uReveal:{value:rev},uPulse:{value:0},uWrong:{value:wrong},uSeed:{value:(dn.n*37%100)/100},uMode:{value:dn.k}});

/* ===== DÉCOR PROCÉDURAL ===== */
function mkProp(kind,x,z,sc,col){const mat=new T.MeshPhongMaterial({specular:0x000000,shininess:1,color:col,flatShading:true}),g=new T.Group(),M=(geo,y)=>{const m=new T.Mesh(geo,mat);m.position.y=y;g.add(m);return m};let h=1,y0=0;
if(kind==="deadtree"){h=2.2;/* tronc tordu, branches qui se divisent */const V=(x,y,z)=>new T.Vector3(x,y,z),br=(a,b,r0,r1)=>{const d=b.clone().sub(a),m=new T.Mesh(new T.CylinderGeometry(r1,r0,d.length()*1.04,5),mat);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());g.add(m)};let p=V(0,-.05,0),r=.15;const N=[];for(let i=0;i<4;i++){const q=p.clone().add(V((Math.random()-.5)*.34,.46+Math.random()*.1,(Math.random()-.5)*.34));br(p,q,r,r*.76);r*=.76;p=q;if(i)N.push([q,r])}
N.forEach(([o,r])=>{for(let k=0;k<2;k++){const a=Math.random()*6.28,q=o.clone().add(V(Math.cos(a)*.42,.26+Math.random()*.2,Math.sin(a)*.42));br(o,q,r*.62,r*.36);for(let j=0;j<2;j++){const c=a+(j?.7:-.7);br(q,q.clone().add(V(Math.cos(c)*.27,.16+Math.random()*.16,Math.sin(c)*.27)),r*.36,.008)}}});for(let k=0;k<4;k++){const a=k*1.57+Math.random();br(V(0,.12,0),V(Math.cos(a)*.34,-.04,Math.sin(a)*.34),.07,.02)}}
else if(kind==="basalt"){h=1.6;for(let i=0;i<3;i++){const hh=.8+Math.random()*1.2,m=M(new T.CylinderGeometry(.3,.34,hh,6),hh/2);m.position.x=(i-1)*.5+Math.random()*.2;m.position.z=Math.random()*.4}}
else if(kind==="rock"){h=.7;for(let q=0;q<3;q++){const ge=new T.IcosahedronGeometry(q?.24:.52,1),P=ge.attributes.position,s=Math.random()*9;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=.82+.24*Math.sin(x*5.1+s)*Math.cos(z*4.7+s*2)+.12*Math.sin(y*9+s);P.setXYZ(i,x*k,Math.max(-.2,y*k),z*k)}const m=M(ge,q?.08:.22);m.scale.set(1+Math.random()*.5,.7+Math.random()*.3,1+Math.random()*.4);if(q){m.position.x=(Math.random()-.5)*1.3;m.position.z=(Math.random()-.5)*1.3}}}
else if(kind==="pillar"){h=2.4;M(new T.BoxGeometry(.8,.25,.8),.12);const hh=1.2+Math.random()*1.3;M(new T.CylinderGeometry(.28,.32,hh,8),.25+hh/2);if(Math.random()<.5){const d=M(new T.CylinderGeometry(.25,.28,.5,8),.2);d.position.x=.8;d.rotation.z=1.4}}
else if(kind==="reeds"){h=1.2;for(let i=0;i<7;i++){const m=M(new T.ConeGeometry(.04,.9+Math.random()*.6,4),.5);m.position.set(Math.random()*.6-.3,.5,Math.random()*.6-.3);m.rotation.z=Math.random()*.3-.15}}
else if(kind==="tomb"){M(new T.BoxGeometry(.55,.8,.16),.4);const t=M(new T.CylinderGeometry(.275,.275,.16,8),.8);t.rotation.x=Math.PI/2}
else if(kind==="arch"){h=2.6;[-.9,.9].forEach(px=>{const p=M(new T.CylinderGeometry(.22,.26,2,6),1);p.position.x=px});M(new T.TorusGeometry(.9,.18,5,10,Math.PI),2)}
else if(kind==="floatrock"){h=1;y0=1.6+Math.random()*1.2;const m=M(new T.IcosahedronGeometry(.7,0),0);m.scale.set(1,.7,1)}
g.position.set(x,y0,z);g.scale.setScalar(sc);g.rotation.y=Math.random()*6;
g.userData={mat,base:new T.Color(col),h:h*sc,sw:kind==="floatrock"?0:1,ph:Math.random()*6,y0,bob:kind==="floatrock",burn:0,frost:0,r:null,fl:null};LV.add(g);props.push(g);return g}
function react(p,el,rad){props.forEach(o=>{const dx=o.position.x-p.x,dz=o.position.z-p.z,d=Math.hypot(dx,dz);if(d<rad){const u=o.userData;u.r={t:1,dx:dx/(d||1),dz:dz/(d||1),el};if(el==="Feu")u.burn=Math.min(1,u.burn+.5);if(el==="Eau")u.frost=Math.min(1,u.frost+.5)}})}
function decal(p,el,rad){if(decals.length>24){const o=decals.shift();LV.remove(o.m);o.m.material.dispose()}
const m=new T.Mesh(new T.PlaneGeometry(rad*2.2,rad*2.2),sm(DECAL_FS,{uK:{value:ELK[el]},uF:{value:1}},null,false));m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*6;m.position.set(p.x,.045+decals.length*.0004,p.z);LV.add(m);decals.push({m,life:9})}
function updProps(dt,now){props.forEach(o=>{const u=o.userData;if(u.bob)o.position.y=u.y0+Math.sin(now/900+u.ph)*.25;
let rx=0,rz=Math.sin(now/1100+u.ph)*.015*u.sw;const r=u.r;
if(r){r.t-=dt*.7;if(r.t<=0)u.r=null;else{const a=r.t;if(r.el==="Terre"){rx+=Math.sin(now/25)*a*.1;rz+=Math.cos(now/31)*a*.1}else if(r.el==="Air"){rx+=r.dz*a*.4;rz-=r.dx*a*.4}else{rx+=Math.sin(now/40)*a*.04;rz+=Math.cos(now/37)*a*.04}}}
o.rotation.x=rx;o.rotation.z=rz;
if(u.burn>0||u.frost>0){u.burn=Math.max(0,u.burn-dt*.04);u.frost=Math.max(0,u.frost-dt*.02);u.mat.color.copy(u.base).lerp(CH,u.burn).lerp(IC,u.frost)}
if(u.burn>.25){if(!u.fl){u.fl=new T.Sprite(new T.SpriteMaterial({map:gt,color:0xff7a20,blending:T.AdditiveBlending,depthWrite:false}));u.fl.position.y=u.h*.8/o.scale.y;LV.add(u.fl);u.fl.userData.o=o}
u.fl.visible=true;u.fl.position.set(o.position.x,u.h*.8+o.position.y,o.position.z);u.fl.scale.setScalar((1.2+.5*Math.sin(now/70+u.ph))*Math.max(.8,u.h*.7))}else if(u.fl)u.fl.visible=false})}

function groundTex(){const W=1040,H=760,c=document.createElement("canvas");c.width=W*2;c.height=H*2;const x=c.getContext("2d"),Q=20,rn=mulberry(dom.n*13),cw=CS*Q,gx=(W-GW*cw)/2,gy=(H-GH*cw)/2;x.scale(2,2);
x.fillStyle=bio.g1;x.fillRect(0,0,W,H);for(let i=0;i<2600;i++){x.fillStyle=`rgba(255,255,255,${rn()*.035})`;x.fillRect(rn()*W,rn()*H,2+rn()*10,2+rn()*10);x.fillStyle=`rgba(0,0,0,${rn()*.12})`;x.fillRect(rn()*W,rn()*H,2+rn()*14,2+rn()*8)}
x.fillStyle=bio.g2;x.fillRect(gx,gy,GW*cw,GH*cw);
for(let i=0;i<GW;i++)for(let j=0;j<GH;j++){const k=i+j*GW,px=gx+i*cw,py=gy+j*cw;if(lvl.road[k]){x.fillStyle=bio.rd;x.fillRect(px,py,cw,cw);for(let q=0;q<9;q++){x.fillStyle=q%2?`rgba(255,255,255,${.04+rn()*.09})`:`rgba(0,0,0,${.08+rn()*.18})`;x.beginPath();x.ellipse(px+(q%3+.5)*cw/3+(rn()-.5)*4,py+((q/3|0)+.5)*cw/3+(rn()-.5)*4,cw*.15,cw*.12,rn()*3,0,7);x.fill()}}else if(lvl.pad[k]){x.fillStyle=bio.pd;x.fillRect(px+1,py+1,cw-2,cw-2);x.strokeStyle="rgba(201,162,74,.4)";x.lineWidth=2;x.strokeRect(px+4,py+4,cw-8,cw-8)}}
x.fillStyle="rgba(233,223,200,.22)";lvl.path.forEach((c,k)=>{const nx=lvl.path[k+1];if(!nx)return;const ax=gx+(c[0]+.5)*cw,ay=gy+(c[1]+.5)*cw,dx=nx[0]-c[0],dy=nx[1]-c[1],s=cw*.16;x.beginPath();x.moveTo(ax+dx*s*1.6,ay+dy*s*1.6);x.lineTo(ax-dx*s-dy*s*1.2,ay-dy*s+dx*s*1.2);x.lineTo(ax-dx*s+dy*s*1.2,ay-dy*s-dx*s*1.2);x.closePath();x.fill()});
for(let i=0;i<GW;i++)for(let j=0;j<GH;j++)if((i+j)%2){x.fillStyle="rgba(255,255,255,.025)";x.fillRect(gx+i*cw,gy+j*cw,cw,cw)}
x.strokeStyle="rgba(201,162,74,.12)";x.lineWidth=1;for(let i=0;i<=GW;i++){x.beginPath();x.moveTo(gx+i*cw,gy);x.lineTo(gx+i*cw,gy+GH*cw);x.stroke()}for(let j=0;j<=GH;j++){x.beginPath();x.moveTo(gx,gy+j*cw);x.lineTo(gx+GW*cw,gy+j*cw);x.stroke()}
x.strokeStyle="rgba(201,162,74,.55)";x.lineWidth=3;x.strokeRect(gx,gy,GW*cw,GH*cw);
x.fillStyle="rgba(233,223,200,.5)";x.font="bold 26px Palatino,Georgia,serif";x.textAlign="center";
x.fillText("NORD",W/2,gy-16);x.fillText("SUD",W/2,gy+GH*cw+34);x.fillText("EST",gx+GW*cw+46,H/2+8);x.fillText("OUEST",gx-52,H/2+8);return new T.CanvasTexture(c)}

function bodyOf(dn){const col=EL[dn.el],mat=new T.MeshPhongMaterial({specular:0x000000,shininess:1,color:col,emissive:col,emissiveIntensity:.4,flatShading:true}),g=new T.Group(),M=(geo,x,y,z)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};let top=1;
if(dn.body==="bete"){M(new T.BoxGeometry(.8,.4,.4),0,.5,0);M(new T.BoxGeometry(.3,.3,.3),.5,.75,0);M(new T.CylinderGeometry(.05,.05,.35,4),-.3,.18,.15);M(new T.CylinderGeometry(.05,.05,.35,4),.3,.18,-.15);top=1}
else if(dn.body==="oiseau"){const b=M(new T.OctahedronGeometry(.35,0),0,.7,0);b.scale.set(.7,.8,1.2);const w=M(new T.BoxGeometry(1.1,.04,.35),0,.75,0);w.rotation.z=.25;top=1}
else if(dn.body==="serpent"){const t=M(new T.TorusGeometry(.32,.1,5,10),0,.4,0);t.rotation.x=Math.PI/2;M(new T.SphereGeometry(.16,6,5),.34,.75,0);top=.95}
else if(dn.body==="flamme"){const o=M(new T.OctahedronGeometry(.45,0),0,.7,0);o.scale.y=1.4;top=1.3}
else{M(new T.CylinderGeometry(.2,.32,.8,6),0,.4,0);M(new T.SphereGeometry(.2,6,5),0,1,0);top=1.25}
if(dn.crown){const c=new T.Mesh(new T.ConeGeometry(.2,.28,5),new T.MeshBasicMaterial({color:0xffd870}));c.position.set(0,top+.1,0);g.add(c)}return g}

/* ===== CONSTRUCTION D'UN DOMAINE ===== */
function clearLV(){if(!LV)return;scene.remove(LV);LV.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});if(ground)ground.material.map.dispose()}
function mkNext(){const w=st.wave+1;if(w>9){st.next=[];return}const rn=mulberry(st.n*7+w);st.next=w===9?["boss",...waveComp(6,rn).slice(0,120)]:waveComp(w,rn);
const c={};st.next.forEach(t=>c[t]=(c[t]||0)+1);$("h5").innerHTML="Prochaine vague : "+Object.entries(c).map(([t,n])=>t==="boss"?`<b>BOSS ${dom.nom}</b>`:`<b>${n}</b> ${EN[t].lab}`).join(" · ")}
function build(n){clearLV();LV=new T.Group();scene.add(LV);
dom=DEM.find(d=>d.n===n);bio=BIO[dom.el];lvl=genLevel(n,dom.el);blk=lvl.blk.slice();flow=flowField(blk,lvl.goal);occ={};towers=[];en=[];pr=[];fxs=[];bolts=[];decals=[];props=[];braz=[];corpses=[];wisps=[];dnums=[];swarm={};dying=[];sel=null;selT=null;cast=null;cdS=[0,0];hov=null;lastKey="";queue=[];
st={n,wave:0,life:80,souls:100,max:10,spawning:false,left:0,t:0,over:false,next:[]};
const rn=mulberry(n*31+5);hand=pickHand(DEM,n,rn).map(stats);
scene.background=new T.Color(bio.fog);scene.fog=new T.FogExp2(bio.fog,.013);
LV.add(new T.AmbientLight(bio.amb,bio.ai));const dl=new T.DirectionalLight(bio.dir,.7);dl.position.set(-8,16,6);LV.add(dl);
sol();
/* liquides / obstacles */
const liq=new T.ShaderMaterial({uniforms:{uTime:U.uTime,uType:{value:bio.obs},uBord:{value:bordTex()}},vertexShader:LIQ_VS,fragmentShader:LIQ_FS}),lg=new T.PlaneGeometry(CS,CS),pr2=mulberry(n*53);
for(let i=0;i<GW;i++)for(let j=0;j<GH;j++)if(lvl.terr[i+j*GW]){if(bio.obs<3){const m=new T.Mesh(lg,liq);m.rotation.x=-Math.PI/2;m.position.set(cx(i),.025,cz(j));LV.add(m)}
else if(pr2()<.62)mkProp(pr2()<.42?"deadtree":pr2()<.5?"tomb":"rock",cx(i)+(pr2()-.5)*.3,cz(j)+(pr2()-.5)*.3,.9+pr2()*.5,bio.pcol)}
/* murs le long du chemin */
murs();
/* décor en marge */
const hx=GW*CS/2+1.3,hz=GH*CS/2+1.3;for(let k=0;k<80;k++){const x=(pr2()-.5)*48,z=(pr2()-.5)*34;if(Math.abs(x)<hx&&Math.abs(z)<hz)continue;mkProp(bio.props[pr2()*bio.props.length|0],x,z,.9+pr2()*.9,bio.pcol)}
/* brasiers */
[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b],i)=>{const x=a*(hx+.2),z=b*(hz+.2),g=new T.Group(),c=new T.Mesh(new T.CylinderGeometry(.3,.18,.6,6),new T.MeshPhongMaterial({specular:0x000000,shininess:1,color:0x2a2024,flatShading:true}));c.position.y=.3;g.add(c);
const fl=new T.Sprite(new T.SpriteMaterial({map:gt,color:bio.acc,blending:T.AdditiveBlending,depthWrite:false}));fl.position.y=1;fl.scale.setScalar(1.5);g.add(fl);g.position.set(x,0,z);LV.add(g);
const L=new T.PointLight(bio.acc,1.2,14,1.4);L.position.set(x,1.4,z);LV.add(L);braz.push({fl,L,i})});
/* lune / soleil lointain */
const mo=new T.Sprite(new T.SpriteMaterial({map:gt,color:bio.acc,blending:T.AdditiveBlending,depthWrite:false,opacity:.35,fog:false}));mo.position.set(-28,24,-34);mo.scale.setScalar(26);LV.add(mo);
/* particules */
const N=320,ge=new T.BufferGeometry(),sd=new Float32Array(N*3);for(let i=0;i<N*3;i++)sd[i]=Math.random();ge.setAttribute("position",new T.BufferAttribute(new Float32Array(N*3),3));ge.setAttribute("aSeed",new T.BufferAttribute(sd,3));
const pa=new T.Points(ge,sm(PART_FS,{uTime:U.uTime,uMode:{value:bio.pm},uColor:{value:new T.Color(bio.pc)}},PART_VS));pa.frustumCulled=false;LV.add(pa);
/* portes d'invasion et sanctuaire */
const gateAt=(i,j,col,int,sz)=>{const m=new T.Mesh(new T.PlaneGeometry(sz,sz),sm(GATE_FS,{uTime:U.uTime,uInt:{value:int},uC:{value:new T.Color(col)}}));m.rotation.x=-Math.PI/2;m.position.set(cx(i),.06,cz(j));LV.add(m)};
gateAt(lvl.goal[0],lvl.goal[1],0xffd870,1,3.6);sanctuaire();portail();ruban();brume();
/* overlays */
secM=new T.Mesh(new T.PlaneGeometry(GW*CS,GH*CS),sm(SEC_FS,{uA:{value:0},uOn:{value:0},uJ:{value:0},uTime:U.uTime,uSz:{value:new T.Vector2(GW*CS,GH*CS)}}));secM.rotation.x=-Math.PI/2;secM.position.y=.035;LV.add(secM);
frM=new T.Mesh(new T.PlaneGeometry(CS,CS),sm(FRAME_FS,{uColor:{value:new T.Color(0x66ff88)},uTime:U.uTime}));frM.rotation.x=-Math.PI/2;frM.position.y=.07;frM.visible=false;LV.add(frM);
rrM=new T.Mesh(new T.PlaneGeometry(2,2),sm(RNG_FS,{uTime:U.uTime,uColor:{value:new T.Color(0xffffff)}}));rrM.rotation.x=-Math.PI/2;rrM.visible=false;LV.add(rrM);
buildCards();mkNext();panel();$("go").disabled=false;$("go").textContent="Lancer la vague 1";$("end").hidden=true;
$("h0").textContent=`Domaine ${n} · ${dom.nom} — ${bio.nm}`;const bn=$("bn");bn.innerHTML=`<div class="t1">Domaine de ${dom.nom}</div><div class="t2">${bio.nm} · ${dom.rang} · ${dom.dir}</div>`;bn.className="";void bn.offsetWidth;bn.className="show";say(`Domaine de ${dom.nom} (${dom.rang}, ${dom.dir}, ${dom.el}). Choisissez un démon, puis une dalle le long du chemin.`);ui()}

function buildCards(){const bar=$("bar");bar.innerHTML="";hand.forEach(dn=>{const c=document.createElement("div"),col="#"+EL[dn.el].toString(16).padStart(6,"0");c.className="card";c.style.borderColor=col+"88";
c.innerHTML=`<img alt="" style="filter:drop-shadow(0 0 4px ${col})"><div class="nm">${dn.nom}</div><div class="sub">${dn.rang} · ${dn.leg} lég.</div><div style="color:${col}">${dn.dir} · ${dn.el}</div><div class="sub">Coût ${dn.cost} · ${dn.lab}</div>`;
c.title=`${dn.nom} — ${dn.rang}\nApparence : ${dn.app}\nPouvoirs : ${dn.pw}`;iconOf(dn,c.querySelector("img"));
c.onclick=()=>{cast=null;if(dn.t){selT=dn.t;sel=null;panel();say(dn.nom+" : améliorez-le ou libérez-le dans sa fiche.")}else{selT=null;panel();sel=sel===dn?null:dn;say(sel?`${dn.nom} : ${dn.pw}. Direction ${dn.dir} : ×1,5 dans son secteur, ×0,5 ailleurs.`:"")}lastKey="";ui()};dn.card=c;bar.appendChild(c)})}

/* ===== TOURS (démons liés) ===== */
function place(i,j,dn){const g=new T.Group(),col=EL[dn.el],x=cx(i),z=cz(j),wrong=inSector(dn.dir,x,z)?0:1;
const sgm=new T.Mesh(new T.PlaneGeometry(2.3,2.3),sigMat(dn,wrong,0));sgm.rotation.x=-Math.PI/2;sgm.position.y=.06;g.add(sgm);
const pil=new T.Mesh(new T.CylinderGeometry(.25,.55,3,24,1,true),sm(PIL_FS,{uColor:{value:new T.Color(col)},uTime:U.uTime,uAlpha:{value:1}}));pil.position.y=1.5;g.add(pil);
const NN=30,ge=new T.BufferGeometry(),sd=new Float32Array(NN*3);for(let k=0;k<NN*3;k++)sd[k]=Math.random();ge.setAttribute("position",new T.BufferAttribute(new Float32Array(NN*3),3));ge.setAttribute("aSeed",new T.BufferAttribute(sd,3));
const em=new T.Points(ge,sm(EMB_FS,{uColor:{value:new T.Color(col)},uTime:U.uTime,uS:{value:.5}},EMB_VS));em.frustumCulled=false;g.add(em);
const body=bodyOf(dn);body.scale.setScalar(.2);g.add(body);
if(dn.sup){const a=new T.Mesh(new T.PlaneGeometry(2,2),sm(RNG_FS,{uTime:U.uTime,uColor:{value:new T.Color(0xffd870)}}));a.rotation.x=-Math.PI/2;a.position.y=.08;a.scale.setScalar(3.6);g.add(a);dn._a=a}
g.position.set(x,0,z);LV.add(g);const t={i,j,p:new T.Vector3(x,0,z),d:dn,g,sg:sgm,pil,body,sum:0,pp:.001,cd:.3,lv:[0,0],orb:[],inv:0,aura:dn._a};dn.t=t;towers.push(t);occ[i+j*GW]=t}
function sell(t){st.souls+=Math.floor(t.inv*.6);if(selT===t)selT=null;LV.remove(t.g);t.d.t=null;towers=towers.filter(o=>o!==t);delete occ[t.i+t.j*GW];lastKey=""}
function placeable(i,j){const k=i+j*GW;return lvl.pad[k]&&!occ[k]?1:0}
function mult(t){const d=t.d;let n=0,au=0;towers.forEach(o=>{if(o===t)return;const dd=o.p.distanceTo(t.p);if(o.d.el===d.el&&dd<2.4)n++;if(o.d.sup&&dd<3.6+.8*o.lv[1])au+=.25+.1*o.lv[0]});
const dm=d.dir==="Joker"?1.2:(inSector(d.dir,t.p.x,t.p.z)?1.5:.5);return dm*Math.sqrt(d.leg/30)*(1+.25*Math.min(n,2))*(1+Math.min(au,.75))}

/* ===== INTERACTION ===== */
const ray=new T.Raycaster(),mv=new T.Vector2();
function pickCell(e){const r=ren.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mv,cam);const h=ray.intersectObject(ground)[0];if(!h)return null;lastPt=h.point.clone();const i=cellI(h.point.x),j=cellJ(h.point.z);return(i>=0&&j>=0&&i<GW&&j<GH)?{i,j}:null}
function ui(){compteurs();
hand.forEach(d=>{d.card.classList.toggle("sel",sel===d);d.card.classList.toggle("used",!!d.t)});
const t=hov&&occ[hov.i+hov.j*GW],d=sel||(t&&t.d);secM.material.uniforms.uOn.value=d?1:0;if(d){secM.material.uniforms.uA.value=CENTER[d.dir]||0;secM.material.uniforms.uJ.value=d.dir==="Joker"?1:0}
if(hov){frM.visible=true;frM.position.x=cx(hov.i);frM.position.z=cz(hov.j);const key=hov.i+","+hov.j+(sel?sel.n:"");if(key!==lastKey){lastKey=key;lastOk=t?3:(sel?placeable(hov.i,hov.j):1)}
const col=lastOk===1?0x66ff88:lastOk===3?0xffd870:lastOk===2?0xff9a3a:0xff4455;frM.material.uniforms.uColor.value.setHex(sel||t?col:0x777777);
const dd=t?eff(t):sel;if(dd&&(t||lastOk===1)){rrM.visible=true;rrM.position.set(cx(hov.i),.06,cz(hov.j));rrM.scale.setScalar(dd.range);rrM.material.uniforms.uColor.value.setHex(EL[dd.el])}else rrM.visible=false}else{frM.visible=false;rrM.visible=false}
if(selT&&!rrM.visible&&!cast){const q=eff(selT);rrM.visible=true;rrM.position.set(selT.p.x,.06,selT.p.z);rrM.scale.setScalar(q.range);rrM.material.uniforms.uColor.value.setHex(EL[q.el])}
if(cast){frM.visible=false;rrM.visible=!!lastPt;if(lastPt){rrM.position.set(lastPt.x,.06,lastPt.z);rrM.scale.setScalar(cast==="colere"?3:4);rrM.material.uniforms.uColor.value.setHex(cast==="colere"?0xff5a1a:0x9fd6ff)}}
if(pk()!==pKey)panel()}
ren.domElement.addEventListener("pointermove",e=>{hov=pickCell(e);ui();if(hov&&!st.over){const t=occ[hov.i+hov.j*GW];if(sel&&!t){const ok=sel.dir==="Joker"||inSector(sel.dir,cx(hov.i),cz(hov.j));say(lastOk===0?"Rien à lier ici : visez une dalle gravée, au bord de la route.":`${sel.nom} (${sel.dir}) : ${sel.dir==="Joker"?"×1,2 partout":ok?"dans son secteur ×1,5":"hors secteur ×0,5 (sigil instable)"}`)}else if(t)say(`${t.d.nom} · ${t.d.lab} · ${t.d.dir} ×${mult(t).toFixed(2)} — toucher pour ouvrir sa fiche`)}ui()});
ren.domElement.addEventListener("tap",e=>{if(e.button!==0)return;hov=pickCell(e);if(st.over){ui();return}
if(cast){if(lastPt)castSpell(lastPt);return}
if(!hov){selT=null;panel();ui();return}lastKey="";const{i,j}=hov,t=occ[i+j*GW];
if(t){if(!sel){selT=t;panel();say(`${t.d.nom} · ${t.d.lab}`)}else say("Case occupée.")}
else if(sel){const ok=placeable(i,j);if(!ok)say("Les démons se posent sur les dalles, le long du chemin.");else if(pts()+sel.cost>st.max)say("Plus assez de liens : libérez un démon ou finissez la vague.");else{place(i,j,sel);sfx("place");say(`${sel.nom} lié en ${inSector(sel.dir,cx(i),cz(j))||sel.dir==="Joker"?"son secteur":"dehors de son secteur"}.`);sel=null;selT=null;panel()}}
else{selT=null;panel()}
ui()});
$("pv").onclick=()=>build((st.n+70)%72+1);$("nx").onclick=()=>build(st.n%72+1);$("rd").onclick=()=>build(1+Math.random()*72|0);

/* ===== PERSONNAGES ENNEMIS (modèles procéduraux animés) ===== */
const GC={},G=(k,f)=>GC[k]||(GC[k]=f()),BX=(w,h,d)=>G("b"+w+"_"+h+"_"+d,()=>new T.BoxGeometry(w,h,d)),CY=(a,b,h,s)=>G("c"+a+"_"+b+"_"+h+"_"+s,()=>new T.CylinderGeometry(a,b,h,s)),SP=r=>G("s"+r,()=>new T.SphereGeometry(r,8,6));
const pm=(c,sh)=>new T.MeshPhongMaterial({color:c,specular:0x333333,shininess:sh||18,flatShading:true,emissive:0x000000});
const EYE=new T.MeshBasicMaterial({color:0xffe27a}),REDM=new T.MeshBasicMaterial({color:0xc02828}),GOLDM=new T.MeshBasicMaterial({color:0xffd870}),SHADOW=new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.38,depthWrite:false});
const part=(g,geo,mat,x,y,z,rx,ry,rz)=>{const m=new T.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);m.rotation.x=rx||0;m.rotation.y=ry||0;m.rotation.z=rz||0;g.add(m);return m};
const pivot=(g,x,y,z)=>{const p=new T.Group();p.position.set(x,y,z);g.add(p);return p};
const glow=(col,sc,op)=>{const s=new T.Sprite(new T.SpriteMaterial({map:gt,color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:op||1}));s.scale.setScalar(sc);return s};
const KN={soldat:{cl:0xece6d6,ar:0x9aa3ad,w:1,sc:1,wp:0,big:0},tank:{cl:0x4b3a6e,ar:0x6a717d,w:1.35,sc:1.22,wp:1,big:1}};
function mkKnight(o){const g=new T.Group(),sk=pm(0xe0b890),ar=pm(o.ar,45),cl=pm(o.cl),dk=pm(0x1a1a1f),P={},w=o.w;
P.lL=pivot(g,-.09*w,.36,0);P.lR=pivot(g,.09*w,.36,0);[P.lL,P.lR].forEach(l=>{part(l,CY(.06*w,.07*w,.34,6),ar,0,-.17,0);part(l,BX(.1*w,.07,.16),dk,0,-.35,.03)});
const b=P.body=pivot(g,0,0,0);
part(b,BX(.32*w,.38,.2*w),o.big?ar:cl,0,.56,0);part(b,BX(.36*w,.07,.24*w),dk,0,.38,0);
if(!o.big){part(b,BX(.045,.22,.01),REDM,0,.58,.105);part(b,BX(.17,.045,.01),REDM,0,.62,.105)}
else{[-1,1].forEach(s=>part(b,SP(.13),ar,s*.24,.74,0));part(b,BX(.04,.3,.01),GOLDM,0,.58,.105*w)}
part(b,SP(.115),sk,0,.84,0);
if(o.big){part(b,CY(.15,.15,.24,8),ar,0,.88,0);part(b,BX(.2,.03,.02),dk,0,.88,.15);part(b,BX(.03,.14,.02),GOLDM,0,.97,.15);part(b,CY(.02,.05,.2,4),GOLDM,0,1.12,0)}
else{part(b,G("hel",()=>new T.SphereGeometry(.14,8,6,0,6.283,0,1.7)),ar,0,.84,0);part(b,BX(.14,.03,.02),dk,0,.84,.125);part(b,BX(.035,.12,.02),ar,0,.86,.135)}
P.aR=pivot(b,.21*w,.7,0);part(P.aR,CY(.045*w,.05*w,.3,5),ar,0,-.14,0);
if(o.wp){part(P.aR,CY(.025,.025,.55,5),pm(0x5a4030),0,-.25,.12,Math.PI/2.3);part(P.aR,BX(.2,.14,.14),ar,0,-.5,.28)}
else{part(P.aR,BX(.035,.42,.02),pm(0xe6ecf2,90),0,-.32,.12,Math.PI/2.4);part(P.aR,BX(.14,.03,.03),GOLDM,0,-.2,.07)}
P.aL=pivot(b,-.21*w,.7,0);part(P.aL,CY(.045*w,.05*w,.3,5),ar,0,-.14,0);
const S=o.big?1.35:1;part(P.aL,CY(.2*S,.2*S,.04,10),pm(o.big?0x3a3f4a:0xf2eee2),0,-.2,.14,Math.PI/2);part(P.aL,BX(.05*S,.26*S,.01),o.big?GOLDM:REDM,0,-.2,.165);part(P.aL,BX(.2*S,.05*S,.01),o.big?GOLDM:REDM,0,-.2,.165);
g.scale.setScalar(o.sc);return{g,P,mats:[sk,ar,cl,dk],h:1.15*o.sc}}
function mkMonk(){const g=new T.Group(),rb=pm(0x3a2a52),sk=pm(0xd8b896),tr=pm(0xc9a24a,60),P={},ex=[];
const body=P.body=pivot(g,0,0,0);body.rotation.x=.2;
P.lL=pivot(g,-.07,.3,0);P.lR=pivot(g,.07,.3,0);[P.lL,P.lR].forEach(l=>part(l,BX(.08,.3,.12),rb,0,-.12,.02));
part(body,CY(.1,.2,.6,7),rb,0,.45,0);part(body,CY(.115,.12,.06,7),tr,0,.5,0);
part(body,SP(.11),pm(0x2a1d3d),0,.82,0);part(body,CY(0,.14,.22,6),rb,0,.92,-.03);
part(body,SP(.03),EYE,-.045,.83,.1);part(body,SP(.03),EYE,.045,.83,.1);
P.aR=pivot(body,.16,.68,0);part(P.aR,CY(.035,.04,.28,5),rb,0,-.13,0);part(P.aR,CY(.02,.02,.3,4),pm(0x5a4030),0,-.3,.1);
const fl=glow(0xffa030,.5);fl.position.set(0,-.12,.12);P.aR.add(fl);ex.push(fl.material);
P.aL=pivot(body,-.16,.68,0);part(P.aL,CY(.035,.04,.28,5),rb,0,-.13,0);part(P.aL,BX(.03,.14,.01),tr,0,-.3,.06);part(P.aL,BX(.09,.03,.01),tr,0,-.27,.06);
return{g,P,mats:[rb,sk,tr],ex,h:1.15}}
function mkAngel(){const g=new T.Group(),rb=pm(0xf4efe0),tr=pm(0xe0b850,60),sk=pm(0xf0d8c0),P={},ex=[];
const body=P.body=pivot(g,0,0,0);
part(body,CY(.1,.2,.6,8),rb,0,.5,0);part(body,CY(.11,.13,.06,8),tr,0,.58,0);part(body,SP(.11),sk,0,.9,0);
part(body,G("halo",()=>new T.TorusGeometry(.14,.025,5,14)),GOLDM,0,1.08,0,Math.PI/2);
P.wL=pivot(body,-.08,.72,-.08);P.wR=pivot(body,.08,.72,-.08);
[[P.wL,-1],[P.wR,1]].forEach(([w,s])=>{for(let i=0;i<4;i++)part(w,BX(.06,.5-i*.07,.14),rb,s*(.1+i*.12),.05-i*.03,-.02,0,0,-s*(.15+i*.18))});
P.aR=pivot(body,.17,.7,0);part(P.aR,CY(.035,.04,.28,5),rb,0,-.13,0);part(P.aR,CY(.02,.02,1.1,4),GOLDM,0,-.1,.12,Math.PI/2.6);part(P.aR,CY(0,.05,.2,4),GOLDM,0,.12,.72,Math.PI/2.6);
const gl=glow(0xfff0b0,1.8,.6);gl.position.set(0,.7,-.1);body.add(gl);ex.push(gl.material);
return{g,P,mats:[rb,tr,sk],ex,h:1.35}}
function mkBoss(){const dn=stats(dom),b=bodyOf(dn),g=new T.Group(),P={},mats=[],ex=[];b.scale.setScalar(2.3);g.add(b);P.body=b;
b.traverse(o=>{if(o.material&&o.material.emissive&&!mats.includes(o.material))mats.push(o.material)});
const au=glow(EL[dom.el],5,.5);au.position.y=1.2;g.add(au);ex.push(au.material);
const pl=new T.Mesh(new T.PlaneGeometry(3.6,3.6),sigMat(dn,0,1));pl.rotation.x=-Math.PI/2;pl.position.y=.05;g.add(pl);ex.push(pl.material);
return{g,P,mats,ex,h:2.7}}
function mkBar(m,w,y){const bg=new T.Sprite(new T.SpriteMaterial({color:0x000000,depthTest:false,transparent:true,opacity:.7})),fl=new T.Sprite(new T.SpriteMaterial({color:0x6bd36b,depthTest:false,transparent:true}));
bg.scale.set(w+.06,.13,1);fl.scale.set(w,.09,1);bg.position.set(0,y,0);fl.position.set(0,y,0);bg.renderOrder=10;fl.renderOrder=11;bg.visible=fl.visible=false;m.add(bg);m.add(fl);return{bg,fl,w}}
function updBar(e){if(!e.bar)return;const b=e.bar,r=Math.max(0,e.hp/e.max);b.bg.visible=b.fl.visible=r<1&&r>0;b.fl.scale.x=Math.max(.001,b.w*r);b.fl.position.x=-(1-r)*b.w/2;b.fl.material.color.setHex(r>.5?0x6bd36b:r>.25?0xe0b040:0xe04040)}
function tint(e){const s=e.flash>0?0x888888:e.stun>0?(Math.floor(U.uTime.value*10)%2?0x554400:0x222200):e.slow>0?0x0a2a55:-1;e.mats.forEach((m,i)=>m.emissive.setHex(s<0?e.base[i]:s))}
function animE(e,dt,now){const P=e.parts,g=e.mdl.g;let d=e.hd-g.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));g.rotation.y+=d*Math.min(1,dt*10+.02);
const s=Math.sin(e.walk*e.freq)*e.amp;if(P.lL){P.lL.rotation.x=s;P.lR.rotation.x=-s}if(P.aL){P.aL.rotation.x=-s*.8;P.aR.rotation.x=s*.6}
if(P.body)P.body.position.y=(e.boss?.12:.04)*Math.abs(Math.cos(e.walk*e.freq))+(e.fly?Math.sin(now/260+e.ox*7)*.05:0);
if(P.wL){const f=Math.sin(now/120+e.ox*9)*.55;P.wL.rotation.z=.35+f;P.wR.rotation.z=-.35-f}
if(e.boss)P.body.rotation.z=Math.sin(e.walk*e.freq*.5)*.08}
function wisp(e){const s=glow(e.boss?0xffd870:0xbfe0ff,e.boss?1.6:.6);s.position.set(e.m.position.x,e.m.position.y+.7,e.m.position.z);LV.add(s);wisps.push({s,t:0})}
const disp=e=>e.disp.forEach(m=>m.dispose());

/* ===== AAA : économie, améliorations, sorts, élites, retours ===== */
const REW={soldat:.5,coureur:.5,tank:6,ange:2,pretre:4,boss:80}; // âmes par ennemi tué
const PB={fire:"Étendue",quake:"Fracas",vision:"Portée",stun:"Paralysie",water:"Marée",heavy:"Cadence",chain:"Arcs",wind:"Rafale",charm:"Emprise",support:"Rayonnement"};
const SPEC={fire:"zone +25 %",quake:"ralentit plus fort",vision:"portée +20 %",stun:"étourdit +0,4 s",water:"ralentit plus fort",heavy:"cadence +20 %",chain:"+3 cibles",wind:"repousse +0,5",charm:"ralentit plus fort",support:"rayon +0,8"};
const archOf=d=>d.sup?"support":d.arch;
function eff(t){const d=Object.assign({},t.d),a=t.lv[0],b=t.lv[1],ar=archOf(t.d);d.dmg*=1+.35*a;
if(ar==="fire")d.splash=(d.splash||1.7)*(1+.25*b);else if(ar==="quake"){d.slow=Math.max(.15,.5-.12*b);d.splash*=1+.15*b}else if(ar==="vision")d.range*=1+.2*b;else if(ar==="stun")d.stun+=.4*b;
else if(ar==="water"||ar==="charm")d.slow=Math.max(.12,d.slow-.1*b);else if(ar==="heavy")d.rate*=1+.2*b;else if(ar==="chain")d.chain+=3*b;else if(ar==="wind")d.knock+=.5*b;return d}
const upCost=(t,i)=>Math.round([50,100,170][Math.min(2,t.lv[i])]*(.85+.15*(t.d.cost-1))/5)*5;
function canUp(t,i){if(t.lv[i]>=3)return false;const n=t.lv.slice();n[i]++;return Math.max(n[0],n[1])<=3&&Math.min(n[0],n[1])<=1}
const pk=()=>selT?selT.i+","+selT.j+","+selT.lv+","+(st.souls>=upCost(selT,0))+(st.souls>=upCost(selT,1)):"";
function panel(){const p=$("up");pKey=pk();if(!selT){p.hidden=true;return}const t=selT,d=t.d,q=eff(t),ar=archOf(d),L=t.lv,refund=Math.floor(t.inv*.6);p.hidden=false;
const row=(i,nm,tx)=>{const ok=canUp(t,i),c=upCost(t,i),aff=st.souls>=c;return `<button id="u${i}" class="${ok&&aff?"":"dis"}"><b>${nm}</b> ${"◆".repeat(L[i])}${"◇".repeat(3-L[i])}<br><span style="color:var(--dim)">${ok?tx+" — "+c+" âmes":(L[i]>=3?"Niveau max":"Voie bloquée")}</span></button>`};
p.innerHTML=`<div class="t">${d.nom}</div><div style="color:var(--dim)">${d.lab} · ${d.dir}</div><div>Dégâts ${q.dmg.toFixed(0)} · ${q.rate.toFixed(1)}/s · portée ${q.range.toFixed(1)}</div>`+row(0,"Puissance","dégâts +35 %")+row(1,PB[ar],SPEC[ar])+legRow(t)+`<button id="u2">Libérer le démon (+${refund} âmes)</button>`;
$("u0").onclick=()=>upgrade(t,0);$("u1").onclick=()=>upgrade(t,1);if(!t.legion&&$("u3"))$("u3").onclick=()=>postLegion(t);$("u2").onclick=()=>{const n=t.d.nom;sell(t);selT=null;panel();say(n+" libéré.");ui()}}
function upgrade(t,i){const c=upCost(t,i);if(!canUp(t,i)){say("Cette voie est bloquée ou au maximum.");return}if(st.souls<c){say(`Il faut ${c} âmes.`);return}
st.souls-=c;t.inv+=c;t.lv[i]++;sfx("up");const o=new T.Mesh(G("orb",()=>new T.OctahedronGeometry(.1,0)),GOLDM);t.g.add(o);t.orb.push(o);fx(t.p,i?3:0,2.2,EL[t.d.el]);
if(t.aura)t.aura.scale.setScalar(3.6+.8*t.lv[1]);say(`${t.d.nom} : niveaux ${t.lv[0]} / ${t.lv[1]}.`);ui();panel()}

/* sorts actifs */
const spBtn=(i,name)=>{if(cdS[i]>0){say("Sort en recharge.");return}cast=cast===name?null:name;sel=null;selT=null;panel();ui();if(cast)say(cast==="colere"?"Colère divine : touchez le terrain, dégâts massifs dans la zone.":"Sceau de Salomon : touchez le terrain, la zone se fige.")};
$("s1").onclick=()=>spBtn(0,"colere");$("s2").onclick=()=>spBtn(1,"sceau");
addEventListener("keydown",e=>{if(e.key==="1")spBtn(0,"colere");else if(e.key==="2")spBtn(1,"sceau");else if(e.key==="Escape"){cast=null;sel=null;selT=null;panel();ui()}});
function castSpell(p){const c=cast;cast=null;
if(c==="colere"){cdS[0]=28;fx(p,0,5,0xff7a30);fx(p,5,4,0xffc060);decal(p,"Feu",2.6);react(p,"Feu",4.5);shake=Math.max(shake,.55);sfx("k0");sfx("k5");en.forEach(o=>{if(!o.dead&&o.m.position.distanceTo(p)<3.5)hurt(o,120,{el:"Feu"})});say("Colère divine !")}
else if(c==="sceau"){cdS[1]=22;fx(p,3,6,0x9fd6ff);decal(p,"Air",3.2);sfx("k3");en.forEach(o=>{if(!o.dead&&o.m.position.distanceTo(p)<4)hurt(o,4,{stun:3,slow:.4,el:"Air"})});say("Sceau de Salomon !")}
ui()}
let spT=["",""];const SPL=[["s1","⚡ Colère","[1]","colere"],["s2","❄ Sceau","[2]","sceau"]];
function spellUI(){SPL.forEach(([id,nm,key,name],i)=>{const c=cdS[i],t=c>0?`${nm} ${Math.ceil(c)}s`:`${nm} ${key}`,k=t+(cast===name);if(spT[i]!==k){spT[i]=k;const b=$(id);b.textContent=t;b.className="sp"+(c<=0?" rdy":"")+(cast===name?" on":"")}})}

/* chiffres de dégâts */
const DNT={};
function dnum(p,v,col,e){if(v<1||dnums.length>40)return;const k=Math.round(v)+"_"+col;let tx=DNT[k];
if(!tx){const c=document.createElement("canvas");c.width=96;c.height=48;const x=c.getContext("2d");x.font="bold 34px Georgia,serif";x.textAlign="center";x.lineWidth=6;x.strokeStyle="rgba(0,0,0,.85)";x.strokeText(Math.round(v),48,36);x.fillStyle="#"+col.toString(16).padStart(6,"0");x.fillText(Math.round(v),48,36);tx=DNT[k]=new T.CanvasTexture(c);const cle=Object.keys(DNT);if(cle.length>160){const v=cle.find(q=>q[0]!=="L"&&!dnums.some(d=>d.s.material.map===DNT[q])&&q!==k);if(v){DNT[v].dispose();delete DNT[v]}}}
const s=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthTest:false}));s.scale.set(.9,.45,1);s.position.set(p.x+(Math.random()-.5)*.5,(e&&e.fly?2.4:1.5)+(e&&e.boss?1.4:0),p.z);s.renderOrder=20;LV.add(s);dnums.push({s,t:0})}

/* prêtre soigneur (élite) */
function mkPriest(){const g=new T.Group(),rb=pm(0xe8f0ff),tr=pm(0x4a9a6a,60),sk=pm(0xe6c8a8),P={},ex=[];
const body=P.body=pivot(g,0,0,0);
P.lL=pivot(g,-.07,.3,0);P.lR=pivot(g,.07,.3,0);[P.lL,P.lR].forEach(l=>part(l,BX(.08,.3,.12),rb,0,-.12,.02));
part(body,CY(.1,.22,.62,8),rb,0,.46,0);part(body,CY(.115,.13,.07,8),tr,0,.58,0);part(body,CY(.23,.23,.04,8),tr,0,.14,0);
part(body,SP(.11),sk,0,.86,0);part(body,CY(0,.12,.2,6),tr,0,1.02,0);
P.aR=pivot(body,.17,.7,0);part(P.aR,CY(.035,.04,.28,5),rb,0,-.13,0);part(P.aR,CY(.02,.02,1.2,4),pm(0x6a5030),0,-.1,.1);
const orb=glow(0x66ff88,.45);orb.position.set(0,.5,.1);P.aR.add(orb);ex.push(orb.material);
P.aL=pivot(body,-.17,.7,0);part(P.aL,CY(.035,.04,.28,5),rb,0,-.13,0);
const au=glow(0x66ff88,2.2,.35);au.position.y=.1;g.add(au);ex.push(au.material);
return{g,P,mats:[rb,tr,sk],ex,h:1.3}}

/* audio synthétisé (aucun fichier) */
let AC=null,muted=false,ambN=null;const lastS={};
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}return AC}
function tone(f,d,ty,v,sl){const c=AC;if(!c||muted)return;try{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type=ty||"sine";o.frequency.setValueAtTime(f,t);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*sl),t+d);g.gain.setValueAtTime(v||.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(sortie(c));o.start(t);o.stop(t+d)}catch(e){}}
function nzs(d,v,fq,q){const c=AC;if(!c||muted)return;try{const n=c.sampleRate*d|0,b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type="bandpass";f.frequency.value=fq||800;f.Q.value=q||1;g.gain.value=v||.05;s.connect(f);f.connect(g);g.connect(sortie(c));s.start()}catch(e){}}
const SX={k0:()=>{nzs(.25,.09,500,.7);tone(110,.25,"sawtooth",.04,.5)},k1:()=>{tone(55,.35,"sine",.09,.6);nzs(.2,.05,200)},k2:()=>tone(1400,.2,"triangle",.04,.4),k3:()=>{tone(500,.12,"square",.03,1.5);tone(900,.2,"sine",.03)},k4:()=>tone(420,.18,"sine",.05,1.7),k5:()=>{tone(65,.4,"sawtooth",.08,.5);nzs(.25,.08,150)},k6:()=>nzs(.15,.07,3000,2),k7:()=>nzs(.3,.05,1200,3),
die:()=>tone(260,.35,"triangle",.04,.4),up:()=>{tone(660,.15,"sine",.05);setTimeout(()=>tone(990,.25,"sine",.05),90)},place:()=>{tone(440,.3,"sine",.05);tone(880,.4,"triangle",.03)},horn:()=>{tone(110,.9,"sawtooth",.06,1.2);tone(165,.9,"sawtooth",.04,1.2)},wave:()=>{tone(523,.2,"triangle",.05);setTimeout(()=>tone(784,.35,"triangle",.05),150)},heal:()=>tone(700,.25,"sine",.03,1.4),hurt:()=>tone(80,.4,"sine",.1,.5)};
function sfx(k){const n=performance.now();if(lastS[k]&&n-lastS[k]<70)return;lastS[k]=n;if(SX[k])SX[k]()}
function amb(){const c=AC;if(!c||muted||ambN)return;try{const g=c.createGain();g.gain.value=.02;g.connect(sortie(c));[55,82.5,110.2].forEach((f,i)=>{const o=c.createOscillator();o.type=i?"sine":"triangle";o.frequency.value=f*(1+bio.pm*.06);const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.07+i*.05;lg.gain.value=3;l.connect(lg);lg.connect(o.frequency);o.connect(g);o.start();l.start()});ambN=g}catch(e){}}
addEventListener("pointerdown",()=>{const c=ac();if(c&&c.state==="suspended")c.resume();amb()});
$("mu").onclick=()=>{muted=!muted;$("mu").textContent=muted?"🔇":"🔊";if(ambN)ambN.gain.value=muted?0:.02};

/* ===== NUÉE : ennemis instanciés (quelques appels de dessin pour des centaines d’unités) ===== */
const CAP=600; // nombre max d’unités affichées par type
const SWARM={soldat:()=>mkKnight(KN.soldat),coureur:()=>mkMonk(),ange:()=>mkAngel()},BK={};
function bake(root,skip){root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),P=[],N=[],C=[];
const walk=o=>{if(skip&&skip.includes(o))return;if(o.isMesh){const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
const p=g.attributes.position.array,n=g.attributes.normal.array,c=o.material.color;for(let i=0;i<p.length;i+=3){P.push(p[i],p[i+1],p[i+2]);N.push(n[i],n[i+1],n[i+2]);C.push(c.r,c.g,c.b)}g.dispose()}o.children.forEach(walk)};walk(root);
const r=new T.BufferGeometry();r.setAttribute("position",new T.Float32BufferAttribute(P,3));r.setAttribute("normal",new T.Float32BufferAttribute(N,3));r.setAttribute("color",new T.Float32BufferAttribute(C,3));return r}
function baked(type){if(BK[type])return BK[type];const m=SWARM[type](),limbs=[];[["lL",1],["lR",-1],["wL",1],["wR",-1]].forEach(([k,s])=>{if(m.P[k])limbs.push({p:m.P[k],s,wing:k[0]==="w"})});
return BK[type]={body:bake(m.g,limbs.map(l=>l.p)),limbs:limbs.map(l=>({geo:bake(l.p),x:l.p.position.x,y:l.p.position.y,z:l.p.position.z,s:l.s,wing:l.wing}))}}
function instMesh(geo,mat,tinted){const m=new T.InstancedMesh(geo,mat,CAP);m.frustumCulled=false;if(tinted){const w=new T.Color(1,1,1);for(let i=0;i<CAP;i++)m.setColorAt(i,w)}m.count=0;LV.add(m);return m}
function inst(type){if(swarm[type])return swarm[type];const b=baked(type),mat=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,specular:0x222222,shininess:15});
return swarm[type]={b,body:instMesh(b.body,mat,true),limbs:b.limbs.map(l=>instMesh(l.geo,mat,true)),n:0}}
let OB,LB,MX,TC;
function drawSwarm(now,dt){if(!OB){OB=new T.Object3D();LB=new T.Object3D();MX=new T.Matrix4();TC=new T.Color()}
if(!swarm.shadow){const g=new T.CircleGeometry(.28,8);g.rotateX(-Math.PI/2);swarm.shadow=instMesh(g,SHADOW,false)}
for(const k in swarm)if(k!=="shadow")swarm[k].n=0;let ns=0;
const put=(e,fall)=>{const S=inst(e.type),i=S.n;if(i>=CAP)return;S.n++;const p=e.m.position;
let d=e.hd-e.rot;d=Math.atan2(Math.sin(d),Math.cos(d));e.rot+=d*Math.min(1,dt*10);
const y=e.fly?1.7+Math.sin(now/300+e.ox*9)*.2-fall*1.5:Math.abs(Math.cos(e.walk*e.freq))*.06,sc=e.sc*(1-.4*fall);
OB.position.set(p.x,y,p.z);OB.rotation.set(-fall*1.4,e.rot,0,"YXZ");OB.scale.set(sc,sc,sc);OB.updateMatrix();
if(e.flash>0)TC.setRGB(2.6,2.6,2.6);else if(e.stun>0)TC.setRGB(1.8,1.5,.3);else if(e.slow>0)TC.setRGB(.45,.7,1.9);else TC.setRGB(1.35,1.3,1.25);
S.body.setMatrixAt(i,OB.matrix);S.body.setColorAt(i,TC);
S.b.limbs.forEach((l,j)=>{LB.position.set(l.x,l.y,l.z);if(l.wing)LB.rotation.set(0,0,l.s*(.35+Math.sin(now/120+e.ox*9)*.55));else LB.rotation.set(Math.sin(e.walk*e.freq)*.7*l.s,0,0);LB.updateMatrix();MX.multiplyMatrices(OB.matrix,LB.matrix);S.limbs[j].setMatrixAt(i,MX);S.limbs[j].setColorAt(i,TC)});
if(!e.fly&&fall===0&&ns<CAP){OB.position.y=.03;OB.rotation.set(0,0,0);OB.updateMatrix();swarm.shadow.setMatrixAt(ns++,OB.matrix)}};
en.forEach(e=>{if(e.inst&&!e.dead)put(e,0)});
dying=dying.filter(c=>{c.t+=dt/.45;if(c.t>1)return false;put(c.e,c.t);return true});
for(const k in swarm){if(k==="shadow")continue;const S=swarm[k];[S.body,...S.limbs].forEach(m=>{m.count=S.n;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true})}
swarm.shadow.count=ns;swarm.shadow.instanceMatrix.needsUpdate=true}

/* ===== COMBAT ===== */
function fx(p,k,sz,col){const m=new T.Mesh(new T.PlaneGeometry(2,2),sm(FX_FS,{uT:{value:0},uK:{value:k},uColor:{value:new T.Color(col)}}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.12,p.z);m.scale.setScalar(sz);LV.add(m);fxs.push({m,t:0})}
function bolt(a,b,col,jit,w,life){const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||.01,g=new T.Group();g.position.set((a.x+b.x)/2,.9,(a.z+b.z)/2);g.rotation.y=-Math.atan2(dz,dx);
const mt=sm(BOLT_FS,{uA:{value:1},uJ:{value:jit},uTime:U.uTime,uColor:{value:new T.Color(col)}}),m=new T.Mesh(new T.PlaneGeometry(len,w),mt);m.rotation.x=-Math.PI/2;g.add(m);LV.add(g);bolts.push({g,mt,t:0,life})}
function spawn(type){const D0=EN[type],sp=lvl.spawns[Math.random()*lvl.spawns.length|0],boss=type==="boss";
if(SWARM[type]){const m=new T.Group(),ox=(Math.random()-.5)*.8,oz=(Math.random()-.5)*.8,hp=(6+3.2*st.wave)*D0.hp;m.position.set(cx(sp[0])+ox,D0.fly?1.7:0,cz(sp[1])+oz);
en.push({m,inst:true,type,fly:!!D0.fly,boss:false,hp,max:hp,sp:(1+.05*st.wave)*D0.sp*2.4*(.85+Math.random()*.3),slow:0,sf:1,stun:0,flash:0,dead:false,t:null,tc:-1,ox,oz,walk:Math.random()*6,hd:0,rot:0,freq:type==="coureur"?9:6.5,sc:.88+Math.random()*.18,mats:[],base:[],disp:[],bar:null});return}
const mdl=boss?mkBoss():type==="soldat"?mkKnight(KN.soldat):type==="tank"?mkKnight(KN.tank):type==="coureur"?mkMonk():type==="pretre"?mkPriest():mkAngel();
const m=new T.Group();m.add(mdl.g);if(!D0.fly){const sh=new T.Mesh(G("sh",()=>new T.CircleGeometry(.4,12)),SHADOW);sh.rotation.x=-Math.PI/2;sh.position.y=.03;sh.scale.setScalar(boss?3:type==="tank"?1.3:1);m.add(sh)}
m.position.set(cx(sp[0]),D0.fly?D0.y:0,cz(sp[1]));LV.add(m);
const hp=boss?900+dom.leg*6:(6+3.2*st.wave)*D0.hp,e={m,mdl,parts:mdl.P,mats:mdl.mats,base:mdl.mats.map(x=>x.emissive.getHex()),disp:[...mdl.mats,...(mdl.ex||[])],type,fly:!!D0.fly,boss,hp,max:hp,sp:(1+.05*st.wave)*D0.sp*2.4,slow:0,sf:1,stun:0,flash:0,dead:false,t:null,tc:-1,ox:(Math.random()-.5)*.5,oz:(Math.random()-.5)*.5,walk:Math.random()*6,hd:0,freq:boss?3:type==="coureur"?9:type==="tank"?4.5:6.5,amp:boss?0:type==="tank"?.45:.7};
if(type==="tank"){e.res=["Feu","Eau","Terre","Air"][Math.random()*4|0];const gl=glow(EL[e.res],1.1,.8);gl.position.set(-.3,.55,.22);mdl.g.add(gl);e.disp.push(gl.material)}
e.bar=mkBar(m,boss?2.2:.8,mdl.h+.2);e.disp.push(e.bar.bg.material,e.bar.fl.material);en.push(e)}
function hurt(o,dm,d){if(o.res&&d.el===o.res)dm*=.4;o.hp-=dm;o.flash=.1;updBar(o);if(!o.inst)dnum(o.m.position,dm,d.el?EL[d.el]:0xffffff,o);
if(d.slow&&!o.boss){o.slow=1.8;o.sf=d.slow}if(d.stun&&!o.boss)o.stun=d.stun;
if(d.knock&&!o.boss){const g=lvl.goal,dx=o.m.position.x-cx(g[0]),dz=o.m.position.z-cz(g[1]),l=Math.hypot(dx,dz)||1,nx=o.m.position.x+dx/l*d.knock,nz=o.m.position.z+dz/l*d.knock,i=cellI(nx),j=cellJ(nz);if(i>=0&&j>=0&&i<GW&&j<GH&&!blk[i+j*GW]){o.m.position.x=nx;o.m.position.z=nz;o.t=null}}
if(o.hp<=0&&!o.dead){o.dead=true;o.corpse=true;if(!o.inst||Math.random()<.12)wisp(o);st.souls+=REW[o.type]||4;sfx("die");ui()}}
function hit(q){const d=q.d,dm=d.dmg*q.mu,p=q.last.clone(),col=EL[d.el];fx(p,d.k,(d.splash||1.2)*1.1,col);sfx("k"+d.k);decal(p,d.el,(d.splash||1)*1.1);react(p,d.el,Math.max(2.4,(d.splash||1)*1.6));shake=Math.max(shake,d.sh||0);
const seg=o=>{const ax=q.src.x,az=q.src.z,bx=q.end.x-ax,bz=q.end.z-az,u=Math.max(0,Math.min(1,((o.m.position.x-ax)*bx+(o.m.position.z-az)*bz)/(bx*bx+bz*bz||1)));return Math.hypot(o.m.position.x-ax-bx*u,o.m.position.z-az-bz*u)};
const tg=d.pierce?en.filter(o=>!o.dead&&seg(o)<.8):d.splash?en.filter(o=>!o.dead&&o.m.position.distanceTo(p)<d.splash):(q.e.dead?[]:[q.e]);tg.forEach(o=>hurt(o,dm,d));
if(d.chain){en.filter(o=>!o.dead&&!tg.includes(o)&&o.m.position.distanceTo(p)<3.2).sort((a,b)=>a.m.position.distanceTo(p)-b.m.position.distanceTo(p)).slice(0,d.chain-1).forEach(o=>{bolt(p,o.m.position,col,1,.8,.25);fx(o.m.position,d.k,.9,col);hurt(o,dm*.7,d)})}}
function arrive(e){if(e.dead)return;e.dead=true;sfx("hurt");st.life-=e.boss?30:1;ui();say(e.boss?"Le boss atteint le sanctuaire !":"Le sanctuaire est frappé !");if(st.life<=0)finish(false)}
function move(e,dt){const p0=e.m.position,x0=p0.x,z0=p0.z;move0(e,dt);const dx=p0.x-x0,dz=p0.z-z0,l=Math.hypot(dx,dz);if(l>1e-4){e.walk+=l;e.hd=Math.atan2(dx,dz)}}
function move0(e,dt){const p=e.m.position,g=lvl.goal,v=e.sp*(e.slow>0?e.sf:1)*dt;
if(e.fly){const dx=cx(g[0])-p.x,dz=cz(g[1])-p.z,l=Math.hypot(dx,dz);if(l<.5)return arrive(e);p.x+=dx/l*v;p.z+=dz/l*v;return}
const ci=Math.max(0,Math.min(GW-1,cellI(p.x))),cj=Math.max(0,Math.min(GH-1,cellJ(p.z)));
if(ci==g[0]&&cj==g[1]&&Math.hypot(p.x-cx(ci),p.z-cz(cj))<.6)return arrive(e);
if(!e.t||blk[e.tc]){const nx=nextCell(blk,flow,ci,cj);if(nx){e.t=[cx(nx[0])+e.ox,cz(nx[1])+e.oz];e.tc=nx[0]+nx[1]*GW}else{e.t=[cx(g[0]),cz(g[1])];e.tc=-1}}
const dx=e.t[0]-p.x,dz=e.t[1]-p.z,l=Math.hypot(dx,dz);if(l<=v){p.x=e.t[0];p.z=e.t[1];e.t=null}else{p.x+=dx/l*v;p.z+=dz/l*v}}
function step(dt){const g=lvl.goal,gx=cx(g[0]),gz=cz(g[1]);
if(st.spawning&&st.left>0){st.t-=dt;if(st.t<=0){spawn(queue.shift());st.left--;st.t=st.pas||.2}}
for(const e of en){if(e.dead)continue;e.flash=Math.max(0,e.flash-dt);tint(e);e.slow=Math.max(0,e.slow-dt);e.stun=Math.max(0,e.stun-dt);if(!e.stun)move(e,dt);if(e.type==="pretre"){e.hc=(e.hc===undefined?2:e.hc)-dt;if(e.hc<=0){e.hc=3;const p=e.m.position;en.forEach(o=>{if(!o.dead&&o!==e&&o.m.position.distanceTo(p)<3){o.hp=Math.min(o.max,o.hp+o.max*.1);updBar(o)}});fx(p,4,2.3,0x66ff88);sfx("heal")}}}
for(const t of towers){if(t.sum<.6)continue;if(t.muet>0){t.muet-=dt;continue}t.cd-=dt;if(t.cd>0)continue;const d=eff(t);let best=null,bp=1e9;
for(const e of en){if(e.dead)continue;if(e.m.position.distanceTo(t.p)<=d.range){const k=t.vise===1?-e.hp:t.vise===2?e.m.position.distanceTo(t.p):avance(e);if(k<bp){bp=k;best=e}}}
if(!best){t.cd=0;continue}t.cd=1/d.rate;t.pp=.001;t.aim=Math.atan2(best.m.position.x-t.p.x,best.m.position.z-t.p.z);const mu=mult(t);
if(d.beam){let end=best.m.position;if(d.pierce){const dx=end.x-t.p.x,dz=end.z-t.p.z,l=Math.hypot(dx,dz)||1;end=new T.Vector3(t.p.x+dx/l*d.range,0,t.p.z+dz/l*d.range)}bolt(t.p,end,EL[d.el],d.jit,d.bw,.28);hit({d,mu,e:best,last:best.m.position.clone(),src:t.p,end})}
else{const m=new T.Sprite(new T.SpriteMaterial({map:gt,color:EL[d.el],blending:T.AdditiveBlending,depthWrite:false}));m.scale.setScalar(d.ps);m.position.set(t.p.x,1.1,t.p.z);LV.add(m);pr.push({m,e:best,d,mu,last:best.m.position.clone()})}}
for(const q of pr){const tp=q.e.dead?q.last:q.e.m.position;q.last.copy(tp);const v=tp.clone();v.y+=q.e.fly?0:.6;v.sub(q.m.position);const l=v.length();if(l<.4){hit(q);q.done=true}else q.m.position.addScaledVector(v,q.d.psp*dt/l)}
pr=pr.filter(q=>{if(q.done){LV.remove(q.m);q.m.material.dispose()}return!q.done});
en=en.filter(e=>{if(e.dead){if(e.inst){if(e.corpse&&dying.length<150)dying.push({e,t:0})}else if(e.corpse)corpses.push({m:e.m,t:0,e});else{LV.remove(e.m);disp(e)}}return!e.dead});
if(st.spawning&&st.left==0&&!en.length&&!st.over)finVague()}
function finVague(){{st.spawning=false;st.max++;st.souls+=15+5*st.wave;sfx("wave");const hl=towers.filter(t=>t.d.heal).length;if(hl)st.life=Math.max(st.life,Math.min(80,st.life+6*hl));ui();
if(st.wave>=9)finish(true);else{mkNext();$("go").disabled=false;$("go").textContent=st.wave==8?"Lancer le boss":`Lancer la vague ${st.wave+1}`;say("Vague repoussée. Un lien de plus"+(hl?`, le sanctuaire guérit de ${hl}.`:"."))}}}
function finish(win){st.over=true;$("end").hidden=false;$("endt").textContent=win?`Victoire : le domaine de ${dom.nom} est tombé.`:"Le sanctuaire est tombé."}
$("go").onclick=()=>{if(st.spawning||st.over)return;sfx("horn");st.wave++;queue=st.next.slice();st.spawning=true;st.left=queue.length;st.t=0;$("go").disabled=true;say("");ui()};

/* ===== BOUCLE ===== */
let spd=1,paused=false;$("sp").onclick=()=>{spd=spd%3+1;$("sp").textContent="×"+spd};$("ps").onclick=()=>{paused=!paused;$("ps").textContent=paused?"▶":"⏸"};
let last=performance.now();
function tick(now){const dt=paused?0:Math.max(0,Math.min(.05,(now-last)/1000))*spd;last=now;U.uTime.value=now/1000;const sub=Math.ceil(dt/.05);for(let s=0;s<sub;s++)if(!st.over)step(dt/sub);
if(shake>.002){cam.position.set(camBase.x+(Math.random()-.5)*shake,camBase.y+(Math.random()-.5)*shake,camBase.z+(Math.random()-.5)*shake);shake*=Math.exp(-dt*9)}else cam.position.copy(camBase);
braz.forEach(b=>{b.L.intensity=1.1+.35*Math.sin(now/130+b.i*7)+.2*Math.sin(now/53+b.i);b.fl.scale.setScalar(1.4+.25*Math.sin(now/90+b.i*3))});
LV.children.forEach(o=>{if(o.userData.core){o.rotation.y+=dt;o.position.y=1.1+Math.sin(now/500)*.15}});
towers.forEach(t=>{t.sum=Math.min(1,t.sum+dt/1.4);const e=1-Math.pow(1-t.sum,2),su=t.sg.material.uniforms;su.uReveal.value=e;t.pil.material.uniforms.uAlpha.value=.1+(1-t.sum)*1.1;
if(t.pp>0){t.pp+=dt*1.8;if(t.pp>=1)t.pp=0}su.uPulse.value=t.pp;t.body.scale.setScalar((.2+.8*e)*(1+.08*(t.lv[0]+t.lv[1])));face(t,dt);t.body.position.y=.15+Math.sin(now/400+t.i)*.08});
en.forEach(e=>{if(e.inst)return;animE(e,dt,now);if(e.fly)e.m.position.y=1.9+Math.sin(now/300+e.ox*9)*.2});
corpses=corpses.filter(c=>{c.t+=dt/.55;const k=c.t;c.m.rotation.x=-Math.min(1,k*1.6)*1.4;c.m.position.y=(c.e.fly?1.9-k*1.6:-k*.05);c.m.scale.setScalar(1-.3*Math.min(1,k));if(k>1){LV.remove(c.m);disp(c.e)}return k<=1});
wisps=wisps.filter(w=>{w.t+=dt/.9;w.s.position.y+=dt*1.2;w.s.material.opacity=Math.max(0,1-w.t);if(w.t>1){LV.remove(w.s);w.s.material.dispose()}return w.t<=1});
cdS[0]=Math.max(0,cdS[0]-dt);cdS[1]=Math.max(0,cdS[1]-dt);spellUI();
towers.forEach(t=>t.orb.forEach((o,i)=>{const an=now/700+i*6.283/t.orb.length;o.position.set(Math.cos(an)*.65,1.7+Math.sin(now/400+i)*.1,Math.sin(an)*.65);o.rotation.y+=dt*3}));
dnums=dnums.filter(n=>{n.t+=dt/.8;n.s.position.y+=dt*1.1;n.s.material.opacity=1-n.t*n.t;if(n.t>1){LV.remove(n.s);n.s.material.dispose()}return n.t<=1});
drawSwarm(now,dt);updProps(dt,now);
decals=decals.filter(d=>{d.life-=dt;d.m.material.uniforms.uF.value=Math.min(1,d.life/3);if(d.life<=0){LV.remove(d.m);d.m.material.dispose()}return d.life>0});
fxs=fxs.filter(f=>{f.t+=dt/.5;f.m.material.uniforms.uT.value=Math.min(1,f.t);if(f.t>1){LV.remove(f.m);f.m.material.dispose()}return f.t<=1});
bolts=bolts.filter(b=>{b.t+=dt;b.mt.uniforms.uA.value=Math.max(0,1-b.t/b.life);if(b.t>b.life){LV.remove(b.g);b.mt.dispose()}return b.t<=b.life});
renderFrame()}
/* ===== MÉTA : réactions, pièges, légions, formes finales, collection, reliques, bilan ===== */
/* RÉGLAGES D’ÉQUILIBRAGE (modifiables)
   BAL   : multiplicateur global des PV ennemis (plus haut = plus dur ; réglé à 4 d’après des parties simulées ; conseillé 3 à 5)
   DIFF  : facteurs des trois niveaux de difficulté
   TRAPS : prix (âmes) des pièges ; TRAPMAX : nombre maximal posés
   LEGCOST : prix d’une légion ; ULT : secondes entre deux pouvoirs de forme finale */
let BAL=4;const DIFF=[["Apprenti",.7],["Mage",1],["Archimage",1.6]];let diff=1;
const TRAPS={fosse:["🔥 Fosse",60,0xff6a2a],toile:["🕸 Toile",45,0xc7b8ff],mine:["💥 Mine",30,0xffd870]},TRAPMAX=6,LEGCOST=60,ULT=10;
let R,STA,traps=[],blocks=[],trapMode=null,offerList=null,offered=0;
const hpW=()=>6+3.2*Math.max(1,st.wave);
const newR=()=>({dmg:1,rate:1,range:1,souls:1,trap:1,leg:1,react:1,cd:1,got:[]});
const SAVE="goetia-grimoire";let COL={};try{COL=JSON.parse(localStorage.getItem(SAVE))||{}}catch(e){}
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(COL))}catch(e){}};
R=newR();STA={dmg:{},kill:{},react:0,leak:0};
function label(p,text,col){if(dnums.length>50)return;const k="L"+text+col;let tx=DNT[k];
if(!tx){const c=document.createElement("canvas");c.width=320;c.height=56;const x=c.getContext("2d");x.font="bold 34px Georgia,serif";x.textAlign="center";x.lineWidth=7;x.strokeStyle="rgba(0,0,0,.9)";x.strokeText(text,160,40);x.fillStyle="#"+col.toString(16).padStart(6,"0");x.fillText(text,160,40);tx=DNT[k]=new T.CanvasTexture(c)}
const s=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthTest:false}));s.scale.set(2.4,.42,1);s.position.set(p.x,2.1,p.z);s.renderOrder=21;LV.add(s);dnums.push({s,t:0})}
const near=(p,r)=>en.filter(o=>!o.dead&&Math.hypot(o.m.position.x-p.x,o.m.position.z-p.z)<r);

/* 1. RÉACTIONS ÉLÉMENTAIRES : un ennemi marqué par un élément puis frappé par un autre */
const RX={"Eau+Feu":["Vapeur",0xdfeaff],"Air+Feu":["Embrasement",0xff8a30],"Feu+Terre":["Lave",0xff5010],"Air+Eau":["Électrocution",0x8ff0ff],"Eau+Terre":["Boue",0xa08050],"Air+Terre":["Tempête de sable",0xe0c878]};
let rxT=0;
function combo(o,el){const now=st.time||0,m=o.mark;o.mark={el,t:now+3};if(!m||m.el===el||m.t<now||now<(o.rxAt||0)||now<rxT)return;
const key=[m.el,el].sort().join("+"),r=RX[key];if(!r)return;o.rxAt=now+2.5;rxT=now+.3;o.mark=null;STA.react++;
const p=o.m.position.clone(),D0={nom:"Réactions",noReact:1},v=hpW()*R.react;label(p,r[0]+" !",r[1]);
if(key==="Eau+Feu"){near(p,1.8).forEach(e=>{hurt(e,v*.25,D0);if(!e.boss)e.stun=Math.max(e.stun,1)});fx(p,3,1.8,r[1])}
else if(key==="Air+Feu"){near(p,2.2).forEach(e=>hurt(e,v*.7,D0));fx(p,0,2.2,r[1])}
else if(key==="Feu+Terre"){near(p,1.6).forEach(e=>hurt(e,v*.9,D0));fx(p,5,1.6,r[1]);decal(p,"Feu",1.4)}
else if(key==="Air+Eau"){near(p,3).slice(0,8).forEach(e=>{bolt(p,e.m.position,r[1],1,.7,.22);hurt(e,v*.6,D0)})}
else if(key==="Eau+Terre"){near(p,2.2).forEach(e=>{if(!e.boss){e.slow=3;e.sf=.35}hurt(e,v*.2,D0)});fx(p,4,2.2,r[1])}
else{near(p,2.2).forEach(e=>{if(!e.boss){e.slow=2;e.sf=.6}hurt(e,v*.45,D0)});fx(p,7,2.2,r[1])}}
const hurt0=hurt;
hurt=function(o,dm,d){if(o.dead)return;const hp=o.hp,so=st.souls,src=d.nom||"Sorts";hurt0(o,dm,d);
STA.dmg[src]=(STA.dmg[src]||0)+Math.max(0,hp-Math.max(0,o.hp));
if(o.dead){STA.kill[src]=(STA.kill[src]||0)+1;if(st.souls>so)st.souls+=(st.souls-so)*(R.souls-1)}else if(d.el&&!d.noReact)combo(o,d.el)};

/* 2. PIÈGES posés sur le chemin */
function putTrap(i,j,type){const k=i+j*GW,[,cost,col]=TRAPS[type],price=Math.round(cost*R.trap);
if(!lvl.road[k]||isEnd(i,j)){say("Les pièges se posent sur le chemin.");return false}
if(traps.some(t=>t.k===k)){say("Il y a déjà un piège ici.");return false}
if(traps.length>=TRAPMAX){say(`Maximum ${TRAPMAX} pièges.`);return false}
if(st.souls<price){say(`Il faut ${price} âmes.`);return false}
st.souls-=price;const g=new T.Group(),ring=new T.Mesh(new T.PlaneGeometry(2,2),sm(RNG_FS,{uTime:U.uTime,uColor:{value:new T.Color(col)}}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;ring.scale.setScalar(.75);g.add(ring);
for(let n=0;n<5;n++){const a=n*1.256;part(g,CY(0,.09,.28,4),pm(col),Math.cos(a)*.35,.14,Math.sin(a)*.35)}
g.position.set(cx(i),0,cz(j));LV.add(g);traps.push({k,type,g,p:g.position,cd:0,until:st.wave+3});sfx("place");ui();return true}
const dropTrap=t=>{LV.remove(t.g);traps=traps.filter(o=>o!==t)};
function trapStep(dt){for(const t of traps.slice()){t.cd-=dt;if(t.cd>0)continue;const l=near(t.p,1.2).filter(e=>!e.fly);if(!l.length)continue;const D0={nom:"Pièges",noReact:0},v=hpW()*(R.trap<1?2:1);
if(t.type==="fosse"){t.cd=.5;l.forEach(e=>hurt(e,v*.3,Object.assign({el:"Feu"},D0)));fx(t.p,0,1.2,0xff6a2a)}
else if(t.type==="toile"){t.cd=.25;l.forEach(e=>{if(!e.boss){e.slow=Math.max(e.slow,.5);e.sf=.4}})}
else if(l.length>=6){near(t.p,2.6).forEach(e=>hurt(e,v*3,Object.assign({el:"Terre"},D0)));fx(t.p,5,2.8,0xffd870);decal(t.p,"Terre",2);shake=Math.max(shake,.3);sfx("k5");dropTrap(t)}}}

/* 3. LÉGIONS : des bloqueurs postés sur le chemin (effectif et PV tirés du nombre de légions) */
const legRow=t=>t.legion?`<div style="color:var(--dim)">Légion postée (retient ${t.legion.cap} ennemis)</div>`:`<button id="u3" class="${st.souls>=LEGCOST?"":"dis"}"><b>Poster une légion</b><br><span style="color:var(--dim)">bloque le chemin — ${LEGCOST} âmes</span></button>`;
function postLegion(t){if(t.legion)return;if(st.souls<LEGCOST){say(`Il faut ${LEGCOST} âmes.`);return}
let best=null,bd=1e9;lvl.path.forEach(c=>{if(isEnd(c[0],c[1])||blocks.some(b=>b.i===c[0]&&b.j===c[1]))return;const d=Math.hypot(cx(c[0])-t.p.x,cz(c[1])-t.p.z);if(d<bd){bd=d;best=c}});if(!best)return;
st.souls-=LEGCOST;const g=new T.Group(),mat=pm(EL[t.d.el]),horn=pm(0xf0e0c0);
for(let n=0;n<5;n++){const im=new T.Group();part(im,CY(.02,.15,.42,5),mat,0,.21,0);part(im,SP(.11),mat,0,.52,0);part(im,CY(0,.03,.14,4),horn,-.07,.66,0,0,0,.4);part(im,CY(0,.03,.14,4),horn,.07,.66,0,0,0,-.4);part(im,SP(.022),EYE,-.04,.54,.1);part(im,SP(.022),EYE,.04,.54,.1);im.position.set((n%3-1)*.34,0,(n/3|0)*.34-.17);g.add(im)}
g.position.set(cx(best[0]),0,cz(best[1]));LV.add(g);const max=(30+t.d.leg*1.5)*R.leg,b={i:best[0],j:best[1],g,p:g.position,hp:max,max,cap:Math.round(Math.min(14,4+t.d.leg/10)),held:0,off:0,t};
b.bar=mkBar(g,1.1,1.05);blocks.push(b);t.legion=b;sfx("place");say(`Les légions de ${t.d.nom} barrent le chemin.`);ui();panel()}
const move1=move;
move=function(e,dt){if(!e.fly&&!e.boss){const p=e.m.position;for(const b of blocks){if(b.off<=0&&b.held<b.cap&&Math.hypot(p.x-b.p.x,p.z-b.p.z)<.9){b.held++;b.hp-=dt*(e.type==="tank"?5:1);return}}}move1(e,dt)};
function blockStep(dt){for(const b of blocks){if(b.off>0){b.off-=dt;if(b.off<=0){b.hp=b.max;b.g.visible=true;updBar(b)}continue}updBar(b);if(b.hp<=0){b.off=14;b.g.visible=false;fx(b.p,3,1.4,EL[b.t.d.el])}}}
const sell0=sell;sell=function(t){if(t.legion){LV.remove(t.legion.g);blocks=blocks.filter(b=>b!==t.legion)}sell0(t)};

/* 4. FORMES FINALES : au niveau 3 d’une voie, transformation + pouvoir périodique */
const UN={fire:"Pluie de feu",quake:"Cataclysme",vision:"Regard total",stun:"Cécité",water:"Raz-de-marée",heavy:"Météore",chain:"Orage",wind:"Cyclone",charm:"Extase",support:"Couronnement"};
function transform(t){t.final=true;t.ult=3;const col=EL[t.d.el],wm=new T.MeshBasicMaterial({color:col,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
[-1,1].forEach(s=>{for(let i=0;i<4;i++)part(t.g,BX(.12,1-i*.16,.03),wm,s*(.45+i*.18),1.35-i*.06,-.2,0,0,-s*(.35+i*.28))});
const au=glow(col,3.4,.55);au.position.y=1.1;t.g.add(au);fx(t.p,0,3.5,col);fx(t.p,5,3,0xffffff);shake=Math.max(shake,.4);sfx("horn");label(t.p,t.d.nom+" — "+UN[archOf(t.d)],col)}
function ultimate(t){const d=eff(t),ar=archOf(t.d),l=near(t.p,d.range+.5);if(!l.length)return false;const col=EL[d.el],dm=d.dmg*mult(t)*1.6,D0={nom:d.nom,el:d.el,noReact:1},stun=(e,s)=>{if(!e.boss)e.stun=Math.max(e.stun,s)};
if(ar==="fire")for(let n=0;n<4;n++){const p=l[Math.random()*l.length|0].m.position.clone();near(p,2).forEach(e=>hurt(e,dm,D0));fx(p,0,2.4,col);decal(p,d.el,1.6)}
else if(ar==="quake"){l.forEach(e=>{hurt(e,dm,D0);stun(e,1.6)});fx(t.p,1,d.range,col);shake=Math.max(shake,.5)}
else if(ar==="vision")l.slice(0,18).forEach(e=>{bolt(t.p,e.m.position,col,0,.35,.4);hurt(e,dm,D0)})
else if(ar==="stun"){l.forEach(e=>{hurt(e,dm,D0);stun(e,2.2)});fx(t.p,3,d.range,col)}
else if(ar==="water"||ar==="wind"){l.forEach(e=>{hurt(e,dm*1.4,Object.assign({knock:2.4},D0))});fx(t.p,ar==="water"?4:7,d.range,col)}
else if(ar==="heavy"){const p=l.slice(0,30).map(e=>[near(e.m.position,2.4).length,e]).sort((a,b)=>b[0]-a[0])[0][1].m.position.clone();near(p,2.8).forEach(e=>hurt(e,dm*1.3,D0));fx(p,5,3.2,col);decal(p,d.el,2.4);shake=Math.max(shake,.6)}
else if(ar==="chain")l.slice(0,16).forEach(e=>{bolt(t.p,e.m.position,col,1,.8,.3);hurt(e,dm*1.5,D0)})
else if(ar==="charm"){l.forEach(e=>{if(!e.boss){e.slow=4;e.sf=.2}hurt(e,dm*2,D0)});fx(t.p,7,d.range,col)}
else{st.souls+=8;st.life=Math.max(st.life,Math.min(maxLife(),st.life+2));l.forEach(e=>hurt(e,dm,D0));fx(t.p,0,d.range,0xffd870)}
label(t.p,UN[ar],col);sfx("k"+d.k);return true}
const up0=upgrade;upgrade=function(t,i){up0(t,i);if(t.lv[i]>=3&&!t.final){transform(t);ui()}};

/* 5. COLLECTION (grimoire sauvegardé dans le navigateur) */
const pick0=pickHand;
pickHand=function(all,n,rn){const h=pick0(all,n,rn),mine=all.filter(d=>COL[d.n]&&d.n!==n&&!h.includes(d)).map(v=>[rn(),v]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(v=>v[1]);
let k=h.length-1;for(const d of mine){while(k>=0&&COL[h[k].n])k--;if(k>=0)h[k--]=d}return h.sort((a,b)=>a.cost-b.cost||a.n-b.n)};
const eff0=eff;eff=function(t){const d=eff0(t),m=(COL[t.d.n]?1.15:1)*(t.final?1.25:1);d.dmg*=R.dmg*m;d.rate*=R.rate;d.range*=R.range;return d};
function closeOv(){$("ov").hidden=true;paused=false}
function grimoire(){if(offerList)return;const o=$("ov");if(!o.hidden){closeOv();return}paused=true;o.hidden=false;const n=Object.keys(COL).length;
o.innerHTML=`<div class="box"><div class="t">Grimoire — ${n}/72 démons liés</div><div style="color:var(--dim)">Un démon conquis reste dans ta main et gagne +15 % de dégâts. Clique pour voyager vers un domaine (la partie en cours est perdue).</div><div class="grid">`+DEM.map(d=>`<button id="g${d.n}" class="${COL[d.n]?"got":""}">${d.n}. ${d.nom} ${COL[d.n]?"★".repeat(COL[d.n]):""}</button>`).join("")+`</div><button id="ovx">Fermer</button></div>`;
DEM.forEach(d=>$("g"+d.n).onclick=()=>{closeOv();build(d.n)});$("ovx").onclick=closeOv}

/* 6. RELIQUES : un choix parmi trois après les vagues 2, 4, 6 et 8 */
const REL=[["Anneau de Salomon","deux liens de plus",()=>st.max+=2],["Encre noire","dégâts +20 %",()=>R.dmg*=1.2],["Clepsydre","cadence +15 %",()=>R.rate*=1.15],["Œil de Vassago","portée +12 %",()=>R.range*=1.12],["Dîme des âmes","âmes gagnées +50 %",()=>R.souls+=.5],["Soufre consumé","pièges : prix -30 %, dégâts ×2",()=>R.trap=.7],["Bannière de guerre","prochaines légions : PV ×2",()=>R.leg*=2],["Prisme élémentaire","réactions ×1,8",()=>R.react*=1.8],["Sablier brisé","sorts : recharge -30 %",()=>R.cd*=.7],["Cœur d’obsidienne","sanctuaire +25",()=>st.life+=25]];
function offer(){const pool=REL.map((_,i)=>i).filter(i=>!R.got.includes(i)).map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(v=>v[1]);offerList=pool;paused=true;const o=$("ov");o.hidden=false;
o.innerHTML=`<div class="box"><div class="t">Une relique vous attend</div><div class="rel">`+pool.map((i,k)=>`<button id="r${k}"><b>${REL[i][0]}</b><br>${REL[i][1]}</button>`).join("")+`</div></div>`;pool.forEach((_,k)=>$("r"+k).onclick=()=>pickRelic(k))}
function pickRelic(k){const i=offerList[k];R.got.push(i);REL[i][2]();offerList=null;closeOv();say("Relique obtenue : "+REL[i][0]+".");sfx("up");ui()}
const cast0=castSpell;castSpell=function(p){const c=cast==="colere"?0:1;cast0(p);cdS[c]*=R.cd};

/* 7. BILAN DE FIN + étoiles */
const maxLife=()=>80;
const finish0=finish;
finish=function(win){if(st.over)return;finish0(win);const stars=win?(st.life>=60?3:st.life>=30?2:1):0,neu=win&&!COL[st.n];if(win){COL[st.n]=Math.max(COL[st.n]||0,stars);save()}
const rows=Object.entries(STA.dmg).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([n,v])=>`<tr><td>${n}</td><td>${Math.round(v)}</td><td>${STA.kill[n]||0}</td></tr>`).join("");
$("endt").innerHTML=(win?`Victoire ${"★".repeat(stars)}${"☆".repeat(3-stars)}`:`Le sanctuaire est tombé à la vague ${st.wave}`)+(neu?`<div style="font-size:18px;color:var(--gold)">${dom.nom} rejoint ton grimoire !</div>`:"")+
`<table><tr><th>Source</th><th>Dégâts</th><th>Morts</th></tr>${rows}</table><div style="font-size:15px">Réactions : ${STA.react} · Ennemis passés : ${STA.leak} · Vie restante : ${Math.max(0,st.life)}</div>`};
$("again").onclick=()=>build(st.n);$("next").onclick=()=>build(st.n%72+1);
const arrive0=arrive;arrive=function(e){if(!e.dead)STA.leak++;arrive0(e)};

/* boucle, niveaux de difficulté, interface */
const step0=step;
step=function(dt){st.time=(st.time||0)+dt;const was=st.spawning;for(const b of blocks)b.held=0;step0(dt);if(st.over)return;trapStep(dt);blockStep(dt);
towers.forEach(t=>{if(!t.final)return;t.ult-=dt;if(t.ult<=0)t.ult=ultimate(t)?ULT:1});
if(was&&!st.spawning)apresVague()};
function apresVague(){traps.slice().forEach(t=>{if(st.wave>=t.until)dropTrap(t)});if(st.wave%2==0&&st.wave<9&&offered<st.wave){offered=st.wave;offer()}ui()}
const spawn0=spawn;spawn=function(type){spawn0(type);const e=en[en.length-1],k=BAL*DIFF[diff][1]*(e.boss?1:1+.06*Math.max(0,st.wave-4));e.hp*=k;e.max*=k};
let trTxt="";
function trapUI(){const k=trapMode+"|"+R.trap+"|"+traps.length;if(k===trTxt)return;trTxt=k;Object.entries(TRAPS).forEach(([id,[nm,c]])=>{const b=$("t_"+id);b.textContent=`${nm} ${Math.round(c*R.trap)}`;b.className="sp"+(trapMode===id?" on":"")})}
Object.keys(TRAPS).forEach(id=>$("t_"+id).onclick=()=>{trapMode=trapMode===id?null:id;sel=null;selT=null;cast=null;panel();ui();trapUI();if(trapMode)say("Touchez une case de la route pour poser le piège.")});
ren.domElement.addEventListener("tap",e=>{if(e.button!==0||!trapMode||!hov||st.over)return;if(putTrap(hov.i,hov.j,trapMode)){trapMode=null;trapUI()}});
const ui0=ui;ui=function(){ui0();trapUI()};

$("df").onclick=()=>{diff=(diff+1)%3;$("df").textContent=DIFF[diff][0];build(st.n);say(`Difficulté ${DIFF[diff][0]} : la partie recommence.`)};
const build0=build;
build=function(n){R=newR();STA={dmg:{},kill:{},react:0,leak:0};traps=[];blocks=[];trapMode=null;offerList=null;offered=0;rxT=0;paused=false;$("ov").hidden=true;build0(n);$("df").textContent=DIFF[diff][0];trapUI()};

/* ===== RENDU ET MODÈLES V8 ===== */
/* RÉGLAGES GRAPHIQUES (modifiables)
   EXPO      : exposition générale (1 = neutre ; conseillé 1.0 à 1.5, plus haut = plus clair)
   BLOOM_K   : intensité du halo lumineux (0 = aucun ; conseillé 0.4 à 1.2)
   BLOOM_TH  : luminosité à partir de laquelle un pixel rayonne (0 à 1 ; plus bas = plus de halo)
   SHADOWRES : finesse des ombres (1024 = rapide, 2048 = net) */
const EXPO=1.25,BLOOM_K=.8,BLOOM_TH=.55,SHADOWRES=2048;
let fine=true,BL=null;
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=EXPO;
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
const QVS="varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}";
function initBloom(){const w=Math.max(2,innerWidth>>2),h=Math.max(2,innerHeight>>2);
if(!BL){const o={minFilter:T.LinearFilter,magFilter:T.LinearFilter};BL={a:new T.WebGLRenderTarget(w,h,o),b:new T.WebGLRenderTarget(w,h,o),sc:new T.Scene(),cam:new T.OrthographicCamera(-1,1,1,-1,0,1)};
BL.blur=new T.ShaderMaterial({uniforms:{tex:{value:null},d:{value:new T.Vector2()},th:{value:0}},vertexShader:QVS,depthTest:false,depthWrite:false,fragmentShader:"uniform sampler2D tex;uniform vec2 d;uniform float th;varying vec2 vUv;vec3 s(vec2 u){vec3 c=texture2D(tex,u).rgb;return c*smoothstep(th,th+.25,max(c.r,max(c.g,c.b)));}void main(){vec3 c=s(vUv)*.227;c+=(s(vUv+d*1.385)+s(vUv-d*1.385))*.316;c+=(s(vUv+d*3.231)+s(vUv-d*3.231))*.07;gl_FragColor=vec4(c,1.);}"});
BL.add=new T.ShaderMaterial({uniforms:{tex:{value:null},k:{value:BLOOM_K}},vertexShader:QVS,transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,fragmentShader:"uniform sampler2D tex;uniform float k;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(tex,vUv).rgb*k,1.);}"});
BL.q=new T.Mesh(new T.PlaneGeometry(2,2),BL.blur);BL.q.frustumCulled=false;BL.sc.add(BL.q)}
BL.a.setSize(w,h);BL.b.setSize(w,h);BL.w=w;BL.h=h}
function blurPass(src,dst,x,y,th){BL.q.material=BL.blur;const u=BL.blur.uniforms;u.tex.value=src.texture;u.d.value.set(x,y);u.th.value=th;ren.setRenderTarget(dst);ren.render(BL.sc,BL.cam)}
function renderFrame(){if(fine)ren.shadowMap.needsUpdate=true;ren.setRenderTarget(null);ren.render(scene,cam);if(!fine)return;
ren.setRenderTarget(BL.a);ren.render(scene,cam);const x=1/BL.w,y=1/BL.h;
blurPass(BL.a,BL.b,x,0,BLOOM_TH);blurPass(BL.b,BL.a,0,y,0);blurPass(BL.a,BL.b,x*2,0,0);blurPass(BL.b,BL.a,0,y*2,0);
ren.setRenderTarget(null);ren.autoClear=false;BL.q.material=BL.add;BL.add.uniforms.tex.value=BL.a.texture;ren.render(BL.sc,BL.cam);ren.autoClear=true}
initBloom();addEventListener("resize",initBloom);

/* fusion des pièces par matériau : beaucoup de détails, peu d’appels de dessin */
function merge(g,min){const by=new Map();g.children.filter(o=>o.isMesh&&o.geometry.attributes).forEach(m=>{if(!by.has(m.material))by.set(m.material,[]);by.get(m.material).push(m)});
by.forEach((list,mat)=>{if(list.length<(min||2))return;const P=[],N=[];list.forEach(m=>{m.updateMatrix();const q=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();q.applyMatrix4(m.matrix);const p=q.attributes.position.array,n=q.attributes.normal.array;for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i])}q.dispose();g.remove(m)});
const r=new T.BufferGeometry();r.setAttribute("position",new T.Float32BufferAttribute(P,3));r.setAttribute("normal",new T.Float32BufferAttribute(N,3));const m=new T.Mesh(r,mat);m.castShadow=m.receiveShadow=true;g.add(m)});return g}
const shade=g=>g.traverse(o=>{if(o.isMesh&&o.material&&o.material.isMeshPhongMaterial){o.castShadow=!o.userData.sol;o.receiveShadow=true}});

/* ----- DÉMONS détaillés (silhouette selon l’apparence, variations selon le numéro) ----- */
const mix=(a,b,k)=>{const f=s=>((a>>s&255)*(1-k)+(b>>s&255)*k)|0;return f(16)<<16|f(8)<<8|f(0)};
bodyOf=function(dn){const c=EL[dn.el],rn=mulberry(dn.n*101+9),g=new T.Group();
const skin=pm(mix(c,0x2a1424,.42),35),dark=pm(mix(c,0x0c0814,.76),25),acc=pm(c,70),bone=pm(0xeadfc2,40);skin.emissive.setHex(mix(c,0,.86));acc.emissive.setHex(mix(c,0,.4));
const P=(geo,mat,x,y,z,rx,ry,rz)=>part(g,geo,mat,x,y,z,rx,ry,rz),cone=(r,h)=>CY(0,r,h,5),S=[-1,1];
const eyes=(x,y,z)=>S.forEach(s=>P(SP(.036),EYE,s*x,y,z));
const horns=(y,z)=>{const k=.8+rn()*.6;S.forEach(s=>{P(CY(.045,.065,.18,5),bone,s*.13,y,z,0,0,-s*.8);P(CY(.026,.045,.2*k,5),bone,s*.23,y+.11*k,z-.02,0,0,-s*.3);P(cone(.026,.18*k),bone,s*.24,y+.27*k,z,.2,0,s*.3)})};
const wings=(y,z,m,k)=>S.forEach(s=>{P(CY(.02,.035,.62*k,4),bone,s*.34*k,y+.2,z,0,0,-s*1.05);for(let i=0;i<5;i++)P(BX(.11*k,(.72-i*.09)*k,.025),m,s*(.24+i*.13)*k,y+.02+i*.035,z-.01*i,0,s*.2,-s*(.35+i*.16))});
let top=1.5;
if(dn.body==="bete"){const b=P(SP(.3),skin,0,.56,-.05);b.scale.set(1,.92,1.55);P(SP(.27),dark,0,.66,.24);
for(let i=0;i<10;i++){const a=i*.628;P(cone(.07,.3),acc,Math.cos(a)*.22,.8+Math.sin(a)*.22,.26,-1,0,a-1.57)}
P(BX(.3,.28,.28),skin,0,.95,.45);P(BX(.18,.14,.2),dark,0,.89,.66);S.forEach(s=>{P(cone(.028,.1),bone,s*.06,.8,.72,3.14);P(CY(.085,.065,.32,6),skin,s*.22,.38,.3);P(CY(.11,.07,.34,6),skin,s*.22,.4,-.36);[.3,-.34].forEach(z=>{P(CY(.055,.05,.22,5),dark,s*.23,.16,z);P(BX(.15,.08,.2),dark,s*.23,.04,z+.04);P(cone(.02,.07),bone,s*.23,.04,z+.18,1.57)})});
for(let i=0;i<7;i++)P(SP(.095-i*.009),i>4?acc:skin,0,.62+i*.1,-.5-Math.sin(i*.5)*.18);horns(1.1,.42);eyes(.08,.99,.6);top=1.3}
else if(dn.body==="oiseau"){const b=P(SP(.27),skin,0,.76,0);b.scale.set(.95,1.25,1);const br=P(SP(.2),acc,0,.7,.13);br.scale.set(.9,1.2,.8);P(SP(.17),dark,0,1.22,.04);P(cone(.075,.28),GOLDM,0,1.18,.27,1.57);
for(let i=-2;i<=2;i++){P(cone(.035,.24-Math.abs(i)*.03),acc,i*.05,1.44-Math.abs(i)*.02,0,-.3,0,-i*.28);P(BX(.09,.56-Math.abs(i)*.08,.025),dark,i*.09,.38,-.3,.75,0,i*.14)}
S.forEach(s=>{P(CY(.028,.028,.34,5),GOLDM,s*.11,.28,0);for(let k=-1;k<=1;k++)P(cone(.022,.14),GOLDM,s*.11+k*.05,.1,.07,1.4,0,-k*.3)});wings(.86,-.12,skin,1.25);eyes(.075,1.26,.18);top=1.45}
else if(dn.body==="serpent"){for(let i=0;i<22;i++){const a=i*.52,r=.36-i*.006;P(SP(.15-i*.002),i%2?skin:dark,Math.cos(a)*r,.1+i*.014,Math.sin(a)*r)}
for(let i=0;i<10;i++){const u=i/9;P(SP(.14-u*.035),i%2?skin:dark,Math.sin(u*3.14)*.1,.42+u*.86,-.16+Math.sin(u*4)*.14+u*.16);if(i%2)P(cone(.04,.14),acc,0,.46+u*.86,-.33+u*.2,-1.2)}
S.forEach(s=>P(BX(.3,.5,.035),acc,s*.17,1.24,-.02,0,s*.45,-s*.35));P(BX(.26,.17,.34),skin,0,1.38,.16);P(BX(.2,.06,.3),dark,0,1.25,.2,.25);
S.forEach(s=>{P(cone(.022,.14),bone,s*.07,1.26,.32,3.14);P(cone(.03,.16),bone,s*.1,1.52,.05,-.6,0,-s*.4)});eyes(.09,1.43,.3);top=1.55}
else if(dn.body==="flamme"){P(SP(.25),acc,0,.95,0);P(CY(.2,0,.62,6),dark,0,.48,0);P(CY(.3,.12,.14,6),GOLDM,0,.74,0);
for(let i=0;i<8;i++){const a=i*.785,h=.34+rn()*.3;P(cone(.075,h),i%2?acc:skin,Math.cos(a)*.44,.95+Math.sin(a*2)*.12,Math.sin(a)*.44,Math.sin(a)*.5,0,-Math.cos(a)*.5)}
for(let i=0;i<5;i++)P(cone(.08,.3+rn()*.3),acc,(i-2)*.09,1.28,0,0,0,(2-i)*.22);horns(1.12,.05);eyes(.085,.99,.23);const gl=glow(c,1.6,.7);gl.position.y=.95;g.add(gl);top=1.55}
else{P(CY(.17,.38,.62,9),dark,0,.32,0);P(CY(.385,.395,.05,9),acc,0,.05,0);P(BX(.08,.56,.04),GOLDM,0,.34,.27,-.3);
P(CY(.25,.17,.42,7),skin,0,.83,0);P(SP(.09),acc,0,.88,.17);P(CY(.2,.2,.07,8),GOLDM,0,.63,0);
S.forEach(s=>{P(SP(.14),dark,s*.29,1.01,0);P(cone(.045,.2),bone,s*.37,1.13,0,0,0,-s*.7);P(CY(.065,.055,.28,5),skin,s*.33,.84,0,0,0,s*.3);P(CY(.052,.04,.28,5),dark,s*.39,.62,.08,-.5,0,s*.08);for(let k=-1;k<=1;k++)P(cone(.015,.11),bone,s*.4+k*.035,.45,.17,2.6)});
for(let i=0;i<5;i++)P(BX(.15,.95-Math.abs(i-2)*.08,.025),i%2?dark:acc,(i-2)*.13,.62,-.26-Math.abs(i-2)*.01,.2,0,(i-2)*.07);
P(SP(.17),skin,0,1.25,0);P(BX(.2,.07,.06),dark,0,1.31,.14);horns(1.38,0);eyes(.065,1.26,.16);
if(rn()<.5){P(CY(.025,.03,1.4,5),dark,.47,.72,.14);P(SP(.1),acc,.47,1.5,.14);S.forEach(s=>P(cone(.025,.2),GOLDM,.47+s*.1,1.52,.14,0,0,-s*.5));const gl=glow(c,.8,.8);gl.position.set(.47,1.5,.14);g.add(gl)}
else{P(BX(.08,.95,.022),bone,.47,.95,.16);P(cone(.04,.14),bone,.47,1.49,.16);P(BX(.28,.055,.07),GOLDM,.47,.46,.16);P(CY(.025,.025,.2,5),dark,.47,.34,.16)}}
if(dn.el==="Terre")S.forEach(s=>{for(let i=0;i<3;i++)P(G("ico",()=>new T.IcosahedronGeometry(.085,0)),dark,s*(.3+i*.07),1.08-i*.14,-.2-i*.03,i,i)});
else if(dn.el==="Eau")for(let i=0;i<4;i++)P(cone(.11,.34-i*.04),acc,0,1.15-i*.2,-.34,-1.1);
else if(dn.el==="Air"&&dn.body!=="oiseau")wings(.85,-.27,acc,.85);
else if(dn.el==="Feu"){for(let i=0;i<5;i++)P(cone(.07,.34+rn()*.25),acc,(i-2)*.11,1.08-Math.abs(i-2)*.08,-.32,-.45,0,(2-i)*.2);const gl=glow(c,1.3,.4);gl.position.set(0,1,-.3);g.add(gl)}
if(dn.crown){P(CY(.15,.14,.07,8),GOLDM,0,top+.08,0);for(let i=0;i<6;i++){const a=i*1.047;P(cone(.03,.14),GOLDM,Math.cos(a)*.13,top+.17,Math.sin(a)*.13)}P(SP(.035),acc,0,top+.12,.15)}
return merge(g)};

/* ----- ENNEMIS : détails ajoutés (gratuits grâce à l’instanciation) ----- */
const K8=mkKnight;mkKnight=o=>{const r=K8(o),b=r.P.body,red=pm(o.big?0x6a1f2a:0xb02a2a),steel=pm(o.ar,60),lea=pm(0x4a3020);
[-1,1].forEach(s=>{part(b,SP(.085),steel,s*.2*o.w,.73,0);part(r.P[s<0?"lL":"lR"],SP(.06*o.w),steel,0,-.17,.04)});
for(let i=-1;i<=1;i++)part(b,BX(.11*o.w,.52,.02),red,i*.11*o.w,.46,-.14-Math.abs(i)*-.005,.16,0,i*.06);
for(let i=0;i<4;i++)part(b,SP(.045-i*.004),red,0,.99-i*.02,-.02-i*.05);part(b,BX(.06,.07,.05),lea,.14*o.w,.38,.12);part(b,CY(.075,.09,.06,8),steel,0,.76,0);r.mats.push(red,steel,lea);return r};
const M8=mkMonk;mkMonk=()=>{const r=M8(),b=r.P.body,lea=pm(0x5a3a24),pale=pm(0xd8cfe8);
part(b,CY(.13,.13,.045,8),lea,0,.38,0);part(b,BX(.16,.22,.1),lea,0,.52,-.16);part(b,CY(.03,.03,.2,5),pale,0,.66,-.17,0,0,1.57);part(b,BX(.05,.3,.015),pale,0,.34,.165,-.15);
for(let i=0;i<5;i++)part(b,SP(.018),GOLDM,-.07+i*.035,.6-Math.sin(i*.8)*.05,.12);r.mats.push(lea,pale);return r};
const A8=mkAngel;mkAngel=()=>{const r=A8(),b=r.P.body,gold=pm(0xe0b850,80),white=pm(0xfffaf0),hair=pm(0xf0d070);
part(b,BX(.24,.2,.08),gold,0,.68,.07);part(b,SP(.125),hair,0,.93,-.035);part(b,CY(.2,.24,.05,10),gold,0,.21,0);
[[r.P.wL,-1],[r.P.wR,1]].forEach(([w,s])=>{for(let i=0;i<5;i++)part(w,BX(.07,.3-i*.035,.02),white,s*(.14+i*.11),-.2-i*.015,.02,0,0,-s*(.3+i*.2));part(w,CY(.02,.035,.55,4),gold,s*.27,.2,0,0,0,-s*1.1)});r.mats.push(gold,white,hair);return r};

/* ----- décor, ombres, socles, lumière ----- */
const MP=mkProp;mkProp=(...a)=>merge(MP(...a));
const IM0=instMesh;instMesh=(geo,mat,t)=>{const m=IM0(geo,mat,t);if(t)m.castShadow=true;return m};
function face(t,dt){let d=(t.aim||0)-t.body.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));t.body.rotation.y+=d*Math.min(1,dt*8);t.body.rotation.x=t.pp>0?Math.sin(t.pp*Math.PI)*.2:0}
const place8=place;place=function(i,j,d){place8(i,j,d);const t=towers[towers.length-1],st0=pm(0x2a2436),rim=pm(EL[d.el],60);rim.emissive.setHex(mix(EL[d.el],0,.55));
const ped=new T.Group();part(ped,CY(.5,.62,.2,8),st0,0,.1,0);part(ped,CY(.43,.43,.05,8),rim,0,.215,0);for(let k=0;k<4;k++){const a=k*1.571+.785;part(ped,CY(0,.07,.34,4),st0,Math.cos(a)*.55,.3,Math.sin(a)*.55)}merge(ped);t.g.add(ped);
let b=null,bd=1e9;lvl.path.forEach(c=>{const v=Math.hypot(cx(c[0])-t.p.x,cz(c[1])-t.p.z);if(v<bd){bd=v;b=c}});t.aim=Math.atan2(cx(b[0])-t.p.x,cz(b[1])-t.p.z);shade(t.g)};
const spawn8=spawn;spawn=function(type){spawn8(type);const e=en[en.length-1];if(!e.inst)shade(e.m)};
const build8=build;build=function(n){build8(n);merge(LV,12);
const hemi=new T.HemisphereLight(mix(bio.amb,0xffffff,.35),mix(bio.fog,0x000000,.3),.45);LV.add(hemi);
LV.children.forEach(o=>{if(!o.isDirectionalLight)return;o.intensity=1;o.position.set(-12,22,9);o.castShadow=true;o.shadow.mapSize.set(SHADOWRES,SHADOWRES);const c=o.shadow.camera;c.left=-28;c.right=28;c.top=22;c.bottom=-22;c.near=2;c.far=60;c.updateProjectionMatrix();o.shadow.bias=-.0006;o.shadow.normalBias=.03});
shade(LV);
lvl.path.forEach((c,k)=>{if(k%6!==3)return;const x=cx(c[0]),z=cz(c[1]),y=.55,l=glow(bio.acc,1.1,.7);l.position.set(x+CS*.5,y,z+CS*.5);LV.add(l)})};
$("fx").onclick=()=>{fine=!fine;$("fx").textContent=fine?"✨ Beau":"⚡ Rapide";ren.shadowMap.needsUpdate=true;LV.children.forEach(o=>{if(o.isDirectionalLight)o.castShadow=fine;if(o.material&&o.material.isShadowMaterial)o.visible=fine})};
$("fx").textContent="✨ Beau";



