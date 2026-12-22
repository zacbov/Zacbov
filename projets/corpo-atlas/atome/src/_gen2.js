/* ---------- texte, étiquettes, navigation ---------- */
const eti=$('#etiquettes');let ETL=[];
function ecrire(){const S=SC[etat.i];$('#titre').textContent=S.titre.call?S.titre():S.titre;$('#ici').textContent=S.ici;const h=S.txt();if($('#corps')._h!==h){$('#corps').innerHTML=h;$('#corps')._h=h}
  const A=S.act(),cle=A.map((a)=>a[0]+!!a[2]).join();if($('#actions')._c!==cle+etat.i){$('#actions')._c=cle+etat.i;$('#actions').replaceChildren(...A.map(([t,f,non])=>{const b=document.createElement('button');b.textContent=t;b.className=non?'non':'';b.onclick=f;return b}))}
  $('#src').innerHTML=S.src;mesurer()}
function mesurer(){const h=SC[etat.i].mes().map(([a,b])=>`<div><strong>${a}</strong>${b}</div>`).join('');if($('#mesures')._h!==h){$('#mesures').innerHTML=h;$('#mesures')._h=h}}
function entrer(i,sens){const S=SC[i];etat.i=i;etat.joue=0;etat.t=0;$('#avance').value=0;$('#curseur').hidden=!S.cur;if(S.cur){$('#avanceL').textContent=S.cur[0];const b=$('#bornes').children;b[0].textContent=S.cur[1];b[1].textContent=S.cur[2]}
  const f=petitR();orb.cib.copy(S.cib);orb.rc=S.r[1]*f;orb.r=calme||!sens?orb.rc:sens>0?S.r[2]*1.7*f:S.r[0]*.6*f;orb.y=orb.yc=S.y;orb.p=orb.pc=S.p;
  eti.replaceChildren();ETL=S.et.map((e)=>{const d=document.createElement('div');d.className='et'+(e.g?' g':'')+(e.d?' d':'');const q=document.createElement('span');q.textContent=e.t;d.append(q);eti.append(d);return{e,d}});
  document.querySelectorAll('nav button').forEach((b,k)=>b.setAttribute('aria-current',k===i));$('#info').style.opacity=0;ecrire();try{history.replaceState(null,'','#'+PAGE.nav[i][0].toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,''))}catch(e){}}
const petitR=()=>Math.max(1,1.18/Math.max(.45,W/H));
function aller(i){if(i<0||i>=SC.length||etat.vers||i===etat.i)return;etat.vers={i,k:0,s:Math.sign(i-etat.i)}}
function jouer(){if(etat.joue){etat.joue=0}else{if(etat.t>.98)etat.t=0;etat.joue=1}ecrire()}
$('#avance').oninput=(e)=>{etat.joue=0;etat.t=e.target.value/1000;ecrire()};

/* gestes */
{const Z=$('#scene'),P=new Map();let ec=0,bouge=0;const cv=rendu.domElement;
cv.addEventListener('pointerdown',(e)=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);bouge=0;Z.classList.add('tient')});
cv.addEventListener('pointermove',(e)=>{const p=P.get(e.pointerId);if(!p){montrer(e);return}const dx=e.clientX-p[0],dy=e.clientY-p[1];bouge+=Math.abs(dx)+Math.abs(dy);
  if(P.size===1){orb.yc-=dx*.0062;orb.pc=clamp(orb.pc+dy*.0055,-1.35,1.35)}P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===2){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ec)zoom(ec/d);ec=d}});
const fin=(e)=>{if(P.size===1&&bouge<7)montrer(e);P.delete(e.pointerId);ec=0;if(!P.size)Z.classList.remove('tient')};cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);
cv.addEventListener('wheel',(e)=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-90,90)*.0016))},{passive:false});
let pousse=0;function zoom(k){const S=SC[etat.i];if(!S||etat.vers)return;const f=petitR(),a=S.r[0]*f,b=S.r[2]*f;const v=orb.rc*k;if(v<a){pousse+=1-k;if(pousse>.3){pousse=0;aller(etat.i+1)}}else if(v>b){pousse+=k-1;if(pousse>.3){pousse=0;aller(etat.i-1)}}else pousse=0;orb.rc=clamp(v,a,b)}
addEventListener('keydown',(e)=>{if(e.target.matches('input'))return;const k={ArrowLeft:()=>orb.yc+=.18,ArrowRight:()=>orb.yc-=.18,ArrowUp:()=>orb.pc=clamp(orb.pc+.12,-1.35,1.35),ArrowDown:()=>orb.pc=clamp(orb.pc-.12,-1.35,1.35),'+':()=>zoom(.85),'=':()=>zoom(.85),'-':()=>zoom(1.18)}[e.key];if(k){k();e.preventDefault()}});
function montrer(e){const S=SC[etat.i],I=$('#info');if(!S?.pick)return;const r=cv.getBoundingClientRect(),v=V((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1),.5).unproject(cam).sub(cam.position).normalize();let m=null,md=1e9;const t=S.U0.uT.value;
  for(const a of S.pick){const p=V(...a.q).lerp(V(...a.p),t).sub(cam.position),b=p.dot(v),h=p.lengthSq()-b*b;if(b>0&&h<.75&&b<md){md=b;m=a}}
  if(!m){I.style.opacity=0;return}I.innerHTML=`<b>${CLE[m.n][0]}</b><br>${CLE[m.n][1]}`;I.style.opacity=1;I.style.left=clamp(e.clientX-r.left+16,8,W-250)+'px';I.style.top=clamp(e.clientY-r.top+16,8,H-120)+'px'}}

/* ---------- boucle ---------- */
let av=0,lents=0,vus=0;
function image(now){requestAnimationFrame(image);const t=(now-T0)/1000,dt=Math.min(.05,t-av);const vrai=t-av;av=t;const S=SC[etat.i];if(!S)return;
  if(!document.hidden&&vus++>30){if(vrai>.045)lents++;if(vus>120){if(lents>55&&qual>.8){qual*=.75;taille()}lents=0;vus=31}}
  etat.cc+=(etat.c-etat.cc)*(1-Math.exp(-dt*.85));
  if(etat.joue){etat.t=Math.min(1,etat.t+dt/S.duree);$('#avance').value=etat.t*1000;if(etat.t>=1)etat.joue=0;ecrire()}else if(S.vif)mesurer();
  let vo=0;const Q=etat.vers;if(Q){Q.k+=dt/(calme?.5:.75);if(Q.k<1){vo=sm(.35,1,Q.k);if(!calme)orb.rc*=1-Q.s*dt*2.4;}else{if(!Q.f){Q.f=1;entrer(Q.i,Q.s)}vo=1-sm(1,1.7,Q.k);if(Q.k>1.75)etat.vers=null}}
  const am=1-Math.exp(-dt*(Q?3.2:7));orb.r+=(orb.rc-orb.r)*am;orb.y+=(orb.yc-orb.y)*am;orb.p+=(orb.pc-orb.p)*am;
  dessine(SC[etat.i],t,dt,vo)}
/* étiquettes : on écarte verticalement celles qui se chevauchent */
function ecarter(L){L.sort((a,b)=>a.y-b.y);for(let n=0;n<4;n++)for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],v=(a.h+b.h)/2+3-Math.abs(b.y+b.o-a.y-a.o);if(v>0&&a.x0<b.x1&&b.x0<a.x1){const s=b.y+b.o>=a.y+a.o?1:-1;a.o-=s*v/2;b.o+=s*v/2}}for(const a of L){a.d._o=mix(a.d._o??a.o,a.o,.2);a.d.firstChild.style.marginTop=a.d._o+'px'}}
function dessine(S,t,dt,vo){
  const osc=calme?0:Math.sin(t*.22)*.07,y=orb.y+osc,p=orb.p,f=petitR();cam.position.set(Math.sin(y)*Math.cos(p),-Math.cos(y)*Math.cos(p),Math.sin(p)).multiplyScalar(orb.r).add(orb.cib);
  cam.near=S.rapide?Math.max(.5,orb.r-10):S.near;cam.far=S.far*f;cam.lookAt(orb.cib);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  for(const u of S.U){u.uH.value=calme?0:t;if(S.coupe!==undefined){const nx=S.fixe?0:Math.sin(orb.y),ny=S.fixe?(Math.cos(y)>0?-1:1):-Math.cos(orb.y);
      const o=S.coupeC?nx*S.coupeC.x+ny*S.coupeC.y:0;u.uCut.value.set(nx,ny,S.coupe+o)}}
  S.maj(t,calme?dt:dt);
  UE.uR.value=S.uAO;UE.uAO.value=S.ao||1;UE.uSaut.value=S.saut;const dz=orb.r-S.r[1]*f;UE.uBr.value.set(S.br[0]*f+dz,S.br[1]*f+dz);UE.uVoile.value=vo;
  rendu.setRenderTarget(cible);rendu.setClearColor(0,0);rendu.clear();rendu.render(S.s,cam);
  quad.material=mAO;rendu.setRenderTarget(cibleA);rendu.render(scP,camP);quad.material=mFin;rendu.setRenderTarget(null);rendu.render(scP,camP);
  const lis=[];for(const{e,d}of ETL){const v=e.p().clone().project(cam),on=vo<.2&&v.z<1&&Math.abs(v.x)<.97&&v.y<.95&&v.y>-.78&&(!e.si||e.si());d.classList.toggle('on',on);if(on)d.style.transform=`translate(${(v.x*.5+.5)*W}px,${(.5-v.y*.5)*H}px)`;if(on){const w=d._w||=d.firstChild.offsetWidth,X=(v.x*.5+.5)*W,x0=e.d?X-w/2:e.g?X-14-w:X+14;lis.push({d,x0,x1:x0+w,y:(.5-v.y*.5)*H,h:e.d?20:26,o:0})}}
  ecarter(lis);
  /* barre d'échelle */
  const parPx=2*orb.r*Math.tan(16*Math.PI/180)/H*S.nm,vise=parPx*110,q=10**Math.floor(Math.log10(vise)),n=vise/q>=5?5*q:vise/q>=2?2*q:q,E=$('#echelle');E.children[0].textContent=n>=1e6?`${n/1e6} mm`:n>=1e3?`${n/1e3} µm`:n>=.95?`${Math.round(n)} nm`:`${fr(n*10,n<.095?1:0)} Å`;E.children[1].style.width=n/parPx+'px'}
