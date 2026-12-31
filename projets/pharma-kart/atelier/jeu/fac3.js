// =====================================================================
//  RENDU NUIT — éclats, projections d'eau, éclairage des karts, caméras
// =====================================================================
const _eclats=nuee(420,true), _embruns=nuee(520,false), LE=[], LB=[];
function spawnParticle(x,y,z,color,spread,life){ const c=new THREE.Color(color), mx=Math.max(c.r,c.g,c.b), mn=Math.min(c.r,c.g,c.b); if(mx-mn<.18*mx){ embrun(x,y,z,(Math.random()-.5)*spread*.5,Math.random()*spread*.35,(Math.random()-.5)*spread*.5,life*1.2,.35,1.5,.07); return; }
  if(LE.length<420) LE.push({x,y,z,vx:(Math.random()-.5)*spread,vy:Math.random()*spread,vz:(Math.random()-.5)*spread,l:life,m:life,r:c.r*7,g:c.g*7,b:c.b*7}); }
function embrun(x,y,z,vx,vy,vz,vie,r0,r1,a,rg=0){ if(LB.length>=520) return; const l=lumiereEn(x,y,z,0,1,0); LB.push({x,y,z,vx,vy,vz,l:vie,m:vie,r0,r1,a,rg,R:.02+l[0]*.55,G:.024+l[1]*.60,B:.035+l[2]*.70}); }
function updateParticles(dt){
  for(let i=LE.length-1;i>=0;i--){const p=LE[i];p.l-=dt;if(p.l<=0){LE[i]=LE[LE.length-1];LE.pop();continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=5*dt;}
  for(let i=LB.length-1;i>=0;i--){const p=LB[i];p.l-=dt;if(p.l<=0){LB[i]=LB[LB.length-1];LB.pop();continue;}const f=Math.exp(-2.2*dt);p.vx*=f;p.vz*=f;p.vy=p.vy*f-1.4*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;}
  LE.forEach((p,i)=>{const k=p.l/p.m;_eclats.p.array.set([p.x,p.y,p.z,.05+.10*k],i*4);_eclats.c.array.set([p.r*k*k,p.g*k*k,p.b*k*k,1],i*4);}); _eclats.g.instanceCount=LE.length; _eclats.p.needsUpdate=_eclats.c.needsUpdate=true;
  LB.forEach((p,i)=>{const t=1-p.l/p.m; _embruns.p.array.set([p.x,p.y,p.z,p.r0+(p.r1-p.r0)*Math.sqrt(t)],i*4);_embruns.c.array.set([p.R+p.rg*.25*(1-t),p.G,p.B,p.a*(1-t)*Math.min(1,t*9)],i*4);}); _embruns.g.instanceCount=LB.length; _embruns.p.needsUpdate=_embruns.c.needsUpdate=true;
}
// place occupée au sol par chaque véhicule : demi-largeur, demi-longueur de l'ombre, écartement des phares (unités du jeu)
const EMPREINTE=[[.78,1.78,.72],[.20,1.55,0],[.86,1.70,.42],[.92,2.10,.82],[.70,.92,.26],[.55,1.80,.25]];
function eclairerObjet(U,x,y,z){                                       // les 3 lampadaires qui comptent le plus
  const B=[null,null,null],S=[0,0,0]; for(const l of LAMPES){const d=(l.p.x-x)**2+(l.p.y-y)**2+(l.p.z-z)**2; if(d>2600) continue; const s=(l.c.x+l.c.y+l.c.z)/(d+4); if(s>S[0]){S[2]=S[1];B[2]=B[1];S[1]=S[0];B[1]=B[0];S[0]=s;B[0]=l;}else if(s>S[1]){S[2]=S[1];B[2]=B[1];S[1]=s;B[1]=l;}else if(s>S[2]){S[2]=s;B[2]=l;}}
  for(let i=0;i<3;i++){ if(B[i]){U.uL.value[i].copy(B[i].p);U.uLC.value[i].copy(B[i].c).multiplyScalar(i===2?Math.max(0,1-S[2]*0):1);} else U.uLC.value[i].set(0,0,0); } return B[0]; }
function majKarts(dt){
  const t=worldTime, f=(t*1.35)%1, d=x=>(x%.16)<.085?1:0; uFlash.value.set(f<.5?d(f):0,f>=.5?d(f-.5):0); uTemps.value=t;
  const K=allKarts(); for(let i=0;i<NK;i++){ const p=K[i], P=uKarts.p.value[i],C=uKarts.c.value[i],O=uKarts.s.value[i]; const vis=!!p&&(p.active||p.isNPC); if(p) p.mesh.visible=vis; if(!vis){uKarts.y.value[i]=-99;continue;}
    const m=p.mesh,ch=m.userData.chassis,U=ch.userData, y=p.worldY||0; m.rotation.order="YXZ"; if(m.userData.shadow) m.userData.shadow.visible=false; const h=p.spinTime>0?m.rotation.y-Math.PI:p.heading, fx=Math.sin(h),fz=Math.cos(h);
    // la caisse prend du roulis vers l'extérieur du virage et plonge au freinage ; seul le scooter se penche
    if(p.vehicle!==1){ const r=(p._roll||0); m.rotation.z=0; const a=((p.vel-(p._v0??p.vel))/Math.max(dt,.004)); p._v0=p.vel; p._tg=(p._tg||0)+(Math.max(-1,Math.min(1,a/30))-(p._tg||0))*Math.min(1,dt*6); U.caisse.rotation.z=r*.34; U.caisse.rotation.x=-p._tg*.030+Math.sin(t*31+i)*.0016*Math.min(1,Math.abs(p.vel)/20); }
    P.set(p.pos.x,p.pos.y,fx,fz); uKarts.y.value[i]=y; uKarts.d.value[i].set(...EMPREINTE[p.vehicle]); const fr=p.brake?1:0, l=eclairerObjet(U.mats[0].userData.U,p.pos.x,y+1,p.pos.y); for(const q of U.mats){const u=q.userData.U; if(u!==U.mats[0].userData.U){for(let k=0;k<3;k++){u.uL.value[k].copy(U.mats[0].userData.U.uL.value[k]);u.uLC.value[k].copy(U.mats[0].userData.U.uLC.value[k]);}} } if(U.feux) U.mats[0].userData.U.uEm.value.set(fr?26:7,15,U.flamme?2+Math.abs(p.vel)*.12:0);
    if(U.flamme){ const v=Math.min(1,Math.abs(p.vel)/(p.maxv||35)), l=.35+v*.75+(p.boost>0?.9:0)+Math.sin(t*41+i)*.05; U.flamme.f.scale.set(1+(p.boost>0?.25:0),1+(p.boost>0?.25:0),l); U.flamme.m.uniforms.uP.value=.25+v*.5+(p.boost>0?.6:0); }
    const g=U.gyro*(uFlash.value.x+uFlash.value.y)*.13; C.set(.012*g,.10*g,1.*g,1); if(l){const dx=p.pos.x-l.p.x,dz=p.pos.y-l.p.z,q=Math.hypot(dx,dz)+.01,k=Math.min(1.7,q*.32);O.set(dx/q*k,dz/q*k,.42*Math.min(1,9/(q+3)),fr?.8:.22);} else O.set(0,0,0,fr?.8:.22);
    // gerbe d'eau derrière les roues
    const v=Math.abs(p.vel); const mo=dehors(p.pos.x,p.pos.y,y); if(!p.airborne&&v>7&&mo*REGLAGES.eau>0){ p._eau=(p._eau||0)+dt*Math.min(60,v*1.5)*REGLAGES.eau*mo; while(p._eau>1){p._eau--; const s=Math.random()<.5?-1:1, q=Math.random(); embrun(p.pos.x-fx*(1.5+q*.6)+fz*s*(.85+.2*q),y+.18+q*.2,p.pos.y-fz*(1.5+q*.6)-fx*s*(.85+.2*q),fx*v*.34+(Math.random()-.5)*1.8+fz*s*1.1,.9+Math.random()*v*.050,fz*v*.34+(Math.random()-.5)*1.8-fx*s*1.1,.30+Math.random()*.34,.07,.34+v*.012,.10,.10);} } }
  for(const o of obstacles) if(o.mt){ const y=o.mesh.position.y; eclairerObjet(o.mt.userData.U,o.mesh.position.x,y+1,o.mesh.position.z); }
}

// ---- caméras
const _v=new THREE.Vector3(),_w=new THREE.Vector3(); let _dep=0;
// recule depuis le véhicule tant que rien ne gêne : la caméra ne traverse ni mur ni colonne
// la caméra glisse le long des murs au lieu de les traverser : écartée du mur, puis rapprochée si un angle cache le véhicule
function degager(x,z,m){ for(let i=0;i<4;i++){ const d=distBord(x,z); if(d>=m) break; pente(x,z); x+=_g[0]*(m-d); z+=_g[1]*(m-d); } _dg[0]=x;_dg[1]=z; return _dg; }
const _dg=[0,0];
function reculer(x,z,a,D){ const n=14; for(let i=2;i<=n;i++){ const d=D*i/n; if(distBord(x-Math.sin(a)*d,z-Math.cos(a)*d)<.45) return Math.max(2.2,D*(i-1)/n); } return D; }
function cameraJoueur(p,dt){
  NAP=p.nap??sampleNap[START_IDX]; const c=p.cam, R=REGLAGES, v=Math.min(1,Math.abs(p.vel)/(p.maxv||35)); if(p._ch===undefined) p._ch=p.heading; let e=p.heading-p._ch; e=Math.atan2(Math.sin(e),Math.cos(e)); p._ch+=e*Math.min(1,dt*7.5);
  p.shake=Math.max(0,(p.shake||0)-dt*3.2); const sh=p.shake*.5, y=p.worldY||0; let a=p._ch, D=R.cameraDistance+v*1.3+(p.boost>0?1.3:0), H=R.cameraHauteur+v*.25, ty=1.15, av=3.2+v*2.5;
  if(raceState==="countdown"){ const k=Math.min(1,(performance.now()-_dep)/3300), s=k*k*(3-2*k); if(WANTED_PLAYERS>1){ a+=(1-s)*.55; D+=(1-s)*2.5; H+=(1-s)*1.3; } else { a+=(1-s)*2.75; D=5.4+(D-5.4)*s; H=.85+(H-.85)*s; ty=.95+.2*s; av*=s; } }   // à plusieurs, départ vu de derrière : la grille est trop serrée pour tourner autour
  else if(p.finished){ p._fin=(p._fin||0)+dt; a+=p._fin*.35; D=6.2; H=1.7; av=0; }
  const Dl=reculer(p.pos.x,p.pos.y,a,D); p._cd=(p._cd??Dl)+(Dl-(p._cd??Dl))*Math.min(1,dt*(Dl<(p._cd??Dl)?22:4)); let x=p.pos.x-Math.sin(a)*p._cd, z=p.pos.y-Math.cos(a)*p._cd; const t=worldTime;
  { let k=0; for(;k<6;k++){ degager(x,z,.75); x=_dg[0];z=_dg[1]; let vu=true; for(let i=1;i<8&&vu;i++) vu=distBord(x+(p.pos.x-x)*i/8,z+(p.pos.y-z)*i/8)>.12; if(vu) break; x+=(p.pos.x-x)*.22; z+=(p.pos.y-z)*.22; } } H+=(D-p._cd)*.10; p._cy=(p._cy??y)+(y-(p._cy??y))*Math.min(1,dt*(p.airborne?5:10)); const yc=Math.max(p._cy+H,solY(x,z)+1.3);
  c.position.set(x+(Math.random()-.5)*sh+Math.sin(t*1.7)*.02,yc+(Math.random()-.5)*sh+Math.sin(t*23)*.010*v,z+(Math.random()-.5)*sh); c.up.set(0,1,0); c.lookAt(p.pos.x+Math.sin(p._ch)*av,p._cy*.6+y*.4+ty,p.pos.y+Math.cos(p._ch)*av); p._rl=(p._rl||0)+((p.steer||0)*.030*v-(p._rl||0))*Math.min(1,dt*4); c.rotateZ(p._rl);
  const f=R.cameraChamp+v*9+(p.boost>0?11:0); c.fov+=(f-c.fov)*Math.min(1,dt*4); c.near=.3;c.far=1400; p._flou=(p._flou||0)+(((p.boost>0?1.6:0)+Math.max(0,v-.5)*.9)-(p._flou||0))*Math.min(1,dt*5);
}
// plan de cinéma pendant le menu et le salon d'attente : travelling au ras de la route
const camCine=new THREE.PerspectiveCamera(46,1,.3,1400); camCine._flou=0;
// (plans de caméra : PLANS_CINE, dans la partie « objets placés sur chaque circuit »)
function cameraCine(){ const T=11, n0=PLANS_CINE.length, t=Math.max(0,worldTime)%(T*n0), n=Math.floor(t/T), u=(t%T)/T, [a,b,h,c,hc,hs]=PLANS_CINE[n]; camCine._sol=hs*K; camCine.position.set(xDe(a[0]+(b[0]-a[0])*u),(h+.15*u)*K,zDe(a[1]+(b[1]-a[1])*u)); camCine.lookAt(xDe(c[0]),hc*K,zDe(c[1])); camCine._fondu=Math.min(1,Math.min(u,1-u)*T/.9); }

// =====================================================================
//  CHAÎNE D'IMAGE : miroir de la route, scène, halos, étalonnage
// =====================================================================
const HF=THREE.HalfFloatType, _fsC=new THREE.OrthographicCamera(-1,1,1,-1,0,1), _fsS=new THREE.Scene(), _fsG=new THREE.BufferGeometry(); _fsG.setAttribute("position",new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)); const _fsM=new THREE.Mesh(_fsG); _fsM.frustumCulled=false; _fsS.add(_fsM);
const VS="varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}", plein=(fs,un,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,...o});
const mBas=plein(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;vec3 s(vec2 o){vec3 c=textureLod(t,u+o*p,0.).rgb;if(!(c.r+c.g+c.b<1e5))c=vec3(0.);c=min(c,vec3(60.));return k>.5?c/(1.+max(c.r,max(c.g,c.b))):c;}
  void main(){vec3 a=s(vec2(0.))*.125+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625+(s(vec2(-2.,-2.))+s(vec2(2.,-2.))+s(vec2(-2.,2.))+s(vec2(2.,2.)))*.03125;if(k>.5)a/=max(1.-max(a.r,max(a.g,a.b)),.02);gl_FragColor=vec4(a,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},k:{value:0}});
const mHaut=plein(`varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 a=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.)/16.;a+=textureLod(t,u+vec2(x,y)*p,0.).rgb*w;}gl_FragColor=vec4(a*k,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()},k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
const mFin=plein(`varying vec2 u;uniform sampler2D t,h;uniform vec4 a,b;uniform float g,uT,fd;uniform vec2 p;
  vec3 agx(vec3 c){const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859),B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
    const mat3 R=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
    c=A*(R*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;return c;}
  vec3 agxFin(vec3 c){const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),Q=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);c=B*c;c=pow(max(c,vec3(0.)),vec3(2.2));return clamp(Q*c,0.,1.);}
  void main(){ vec2 q=u-.5; float r2=dot(q,q); vec3 c; float f=b.w*smoothstep(.02,.32,r2);
    if(f>.001){c=vec3(0.);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<7;i++){float k=1.-f*.060*(float(i)+n)/7.;vec2 z=(u-vec2(.5,.46))*k+vec2(.5,.46);float ca=f*.0011;c+=vec3(texture2D(t,z*(1.)+q*ca).r,texture2D(t,z).g,texture2D(t,z-q*ca).b);}c/=7.;}
    else {c=texture2D(t,u).rgb; if(b.z>0.){vec3 m=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*.25; vec3 lo=min(c,m)*.7,hi=max(c,m)*1.3; c=clamp(c+(c-m)*b.z,lo,hi);}}
    vec3 hl=texture2D(h,u).rgb; c=mix(c,hl,a.y); c*=a.x; c*=1.-a.w*smoothstep(.10,.62,r2)*1.15;
    vec3 x=agx(c); x=clamp((x-.5)*a.z+.5,0.,1.); float l=dot(x,vec3(.2126,.7152,.0722)); x=l+(x-l)*b.x; x+=mix(vec3(-.010,.000,.014),vec3(.012,.003,-.010),smoothstep(.1,.75,l)); x=agxFin(x);
    x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x)); float gr=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453)-.5; x+=gr*(b.y*(1.-l*.6)+.004); gl_FragColor=vec4(x*fd,1.); }`,
  {t:{value:null},h:{value:null},a:{value:new THREE.Vector4()},b:{value:new THREE.Vector4()},g:{value:0},uT:uTemps,fd:{value:1},p:{value:new THREE.Vector2()}});
function passe(m,cible){ _fsM.material=m; renderer.setRenderTarget(cible); renderer.render(_fsS,_fsC); }
let RT=null, _cle="";
function cibles(w,h){ const N=NIVEAUX[niveau]; w=Math.max(64,Math.round(w*N.def));h=Math.max(64,Math.round(h*N.def)); const k=w+"x"+h+"_"+niveau; if(k===_cle) return; _cle=k; if(RT) [RT.m,RT.r,...RT.b].forEach(t=>t.dispose());
  const m=new THREE.WebGLRenderTarget(w,h,{type:HF,samples:N.aa,generateMipmaps:false}), rw=Math.max(32,Math.round(w*N.ref)),rh=Math.max(32,Math.round(h*N.ref)); const r=new THREE.WebGLRenderTarget(rw,rh,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter}); const b=[]; let x=w,y=h; for(let i=0;i<N.halo;i++){x=Math.max(4,x>>1);y=Math.max(4,y>>1);b.push(new THREE.WebGLRenderTarget(x,y,{type:HF,depthBuffer:false}));} RT={m,r,b,w,h}; uMiroir.t.value=r.texture; uMiroir.px.value.set(1/rw,1/rh); }
const camMir=new THREE.PerspectiveCamera(); camMir.layers.set(C_REFLET); const _pl=new THREE.Plane(), _haut=new THREE.Vector3(0,1,0);
function vue(cam,x,y,w,h,flou,yPlan,fondu=1){
  cam.aspect=w/h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); uHaut.value=RT.h; const cp=cam.position, zc=zoneDe(cp.x,cp.z,cp.y), VI=VUE_IDX[zc], etage=zc==="escH"||zc==="biblio"; for(const d of DECOR) d.o.visible=VI.has(d.z)&&(!d.herbe||d.herbe.distanceTo(cp)<d.r+26*K/3.3); for(const s of SOLS) s.o.visible=s.haut?etage||zc==="esc":zc!=="escH"; AMP_HAUT.visible=etage||zc==="esc"||zc==="entree"||zc==="galerie"; scene.environment=sondeProche(cp.x,cp.y,cp.z);
  const PL=yPlan+.02, ok=cp.y>PL+.05; uMiroir.ok.value=ok?1:0; uMiroir.y.value=PL;
  if(ok){ cam.getWorldDirection(_v); _w.set(0,1,0).applyQuaternion(cam.quaternion); camMir.position.set(cp.x,2*PL-cp.y,cp.z); camMir.up.set(-_w.x,_w.y,-_w.z); camMir.lookAt(cp.x+_v.x,2*PL-cp.y-_v.y,cp.z+_v.z); camMir.projectionMatrix.copy(cam.projectionMatrix); camMir.updateMatrixWorld(); camMir.matrixWorldInverse.copy(camMir.matrixWorld).invert(); uMiroir.M.value.multiplyMatrices(camMir.projectionMatrix,camMir.matrixWorldInverse);
    _pl.set(_haut,-(PL-.06)).applyMatrix4(camMir.matrixWorldInverse); const e=camMir.projectionMatrix.elements, qx=(Math.sign(_pl.normal.x)+e[8])/e[0], qy=(Math.sign(_pl.normal.y)+e[9])/e[5], qw=(1+e[10])/e[14], k=2/(_pl.normal.x*qx+_pl.normal.y*qy-_pl.normal.z+_pl.constant*qw); e[2]=_pl.normal.x*k;e[6]=_pl.normal.y*k;e[10]=_pl.normal.z*k+1;e[14]=_pl.constant*k; camMir.projectionMatrixInverse.copy(camMir.projectionMatrix).invert();
    uHaut.value=RT.r.height; renderer.setRenderTarget(RT.r); renderer.render(scene,camMir); uHaut.value=RT.h; }
  const caches=[]; for(const k of allKarts()) if(k.mesh.visible&&k.cam!==cam&&k.mesh.position.distanceToSquared(cam.position)<20){k.mesh.visible=false;caches.push(k.mesh);}   // un kart collé à l'objectif est masqué dans cette vue
  renderer.setRenderTarget(RT.m); renderer.render(scene,cam); caches.forEach(m=>m.visible=true);
  let s=RT.m; RT.b.forEach((b,i)=>{mBas.uniforms.t.value=s.texture;mBas.uniforms.p.value.set(1/s.width,1/s.height);mBas.uniforms.k.value=i?0:1;passe(mBas,b);s=b;}); renderer.autoClear=false; for(let i=RT.b.length-1;i>0;i--){mHaut.uniforms.t.value=RT.b[i].texture;mHaut.uniforms.p.value.set(1/RT.b[i].width,1/RT.b[i].height);mHaut.uniforms.k.value=.85;passe(mHaut,RT.b[i-1]);} renderer.autoClear=true;
  const U=mFin.uniforms,R=REGLAGES; U.t.value=RT.m.texture;U.h.value=RT.b[0].texture;U.a.value.set(R.exposition,R.halo*.30,R.contraste,R.vignettage);U.b.value.set(R.saturation,R.grain,NIVEAUX[niveau].def<1?.55:.22,flou*R.flouVitesse);U.fd.value=fondu;U.p.value.set(1/RT.w,1/RT.h);
  renderer.setRenderTarget(null); renderer.setViewport(x,y,w,h); renderer.setScissor(x,y,w,h); renderer.setScissorTest(true); passe(mFin,null); renderer.setScissorTest(false);
}
// environnement reflété par les carrosseries et les vitrines : photographié dans la scène elle-même
function photographier(x,y,z){ const rt=new THREE.WebGLCubeRenderTarget(256,{type:HF,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}), c=new THREE.CubeCamera(.3,900,rt), K=allKarts(),v=K.map(k=>k.mesh.visible); K.forEach(k=>k.mesh.visible=false); uMiroir.ok.value=0; c.position.set(x,y,z); scene.add(c); c.update(renderer,scene); scene.remove(c); K.forEach((k,i)=>k.mesh.visible=v[i]); const g=new THREE.PMREMGenerator(renderer), e=g.fromCubemap(rt.texture).texture; rt.dispose(); return e; }
const SONDES=[];
function installerSondes(){ DECOR.forEach(d=>d.o.visible=true); SOLS.forEach(s=>s.o.visible=true); for(const [a,b,h] of PTS_SONDES){ const x=xDe(a),z=zDe(b),VI=VUE_IDX[zoneDe(x,z,h*K)]; DECOR.forEach(d=>d.o.visible=VI.has(d.z)); SONDES.push({x,z,y:h*K,e:photographier(x,h*K,z)}); } scene.environment=SONDES[0].e; }
function sondeProche(x,y,z){ let b=SONDES[0],d=1e9; for(const s of SONDES){const q=(s.x-x)**2+(s.z-z)**2+((s.y-y)*2)**2;if(q<d){d=q;b=s;}} return b?b.e:null; }

// ---- disposition des vues selon le nombre de joueurs (plus aucune vue calculée pour rien)
const DISPO={1:[[0,0,1,1]],2:[[0,.5,1,.5],[0,0,1,.5]],3:[[0,.5,.5,.5],[.5,.5,.5,.5],[0,0,.5,.5],[.5,0,.5,.5]],4:[[0,.5,.5,.5],[.5,.5,.5,.5],[0,0,.5,.5],[.5,0,.5,.5]]};
function disposer(n){ document.body.dataset.joueurs=n; }
let _cw=0,_ch2=0;
function render(){
  const W=innerWidth,H=innerHeight; if(W!==_cw||H!==_ch2){_cw=W;_ch2=H;renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(W,H,false);} const pr=renderer.getPixelRatio(); renderer.info.reset();
  const course=MENU_DONE&&raceState!=="waiting"; if(!course){ cameraCine(); cibles(W*pr,H*pr); camCine.fov=W>H?44:62; vue(camCine,0,0,W,H,0,camCine._sol,camCine._fondu); return; }
  const n=WANTED_PLAYERS,D=DISPO[n]; cibles(W*D[0][2]*pr,H*D[0][3]*pr);
  D.forEach(([fx,fy,fw,fh],i)=>{ let p=players[i],cam=p.cam,flou=p._flou||0; if(i>=n){ const l=allKarts().filter(k=>k.active).sort((a,b)=>b.prog-a.prog)[0]; if(!l) return; p=l; cam=cameraTele(l); flou=0; }   // à 3 joueurs, la 4e case devient la régie télé
    const g=1; vue(cam,Math.floor(fx*W),Math.floor(fy*H),Math.floor(fw*W)-(fw<1?g:0),Math.floor(fh*H)-(fh<1?g:0),flou,planMiroir(p,cam)); });
}
// altitude du sol horizontal qui sert de miroir : celui du véhicule, ou celui de la caméra pendant un saut
function planMiroir(p,cam){ NAP=p.nap??sampleNap[START_IDX]; return p.airborne?solY(cam.position.x,cam.position.z,1):solY(p.pos.x,p.pos.y,1); }
const _tele=new THREE.PerspectiveCamera(34,1,.3,1400); function cameraTele(k){ const m=Math.floor(k.lastT*SAMPLES/70)*70+50,i=m%SAMPLES,p=samplePts[i],t=sampleTan[i],s=(Math.floor(m/70)%2)?1:-1; let l=9; NAP=sampleNap[i]; while(l>1&&distBord(p.x-t.z*l*s,p.z+t.x*l*s)<.6) l-=.5; _tele.position.set(p.x-t.z*l*s,p.y+3.4,p.z+t.x*l*s); _tele.lookAt(k.pos.x,(k.worldY||0)+.9,k.pos.y); return _tele; }

// ---- qualité automatique : l'image s'allège si la machine peine, remonte quand elle a de la marge
const _qa={t:[],der:0,mauvais:9,quand:0};
function adapterQualite(now){ if(REGLAGES.qualite!=="auto"||document.hidden){_qa.t.length=0;return;} const T=_qa.t; if(T.length&&now-T[T.length-1]>250) T.length=0; T.push(now); if(T.length>50) T.shift(); if(T.length<50||now-_qa.der<1500) return; const dt=(now-T[0])/49, vise=1000/REGLAGES.imagesParSeconde; let n=niveau; if(dt>vise*1.22&&n>0){n--;_qa.mauvais=niveau;_qa.quand=now;} else if(dt<vise*1.06&&n<NIVEAUX.length-1&&(n+1<_qa.mauvais||now-_qa.quand>45000)) n++; if(n!==niveau){niveau=n;_qa.der=now;T.length=0;} }
addEventListener("keydown",e=>{ if(e.key.toLowerCase()==="i") document.getElementById("perf").style.display=(window._perf=!window._perf)?"block":"none"; });
