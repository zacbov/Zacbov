/* Corps animés : démarche, élan, frappe calée sur la télégraphie, mort et dissolution. */
import * as THREE from 'three';
import {instancier,corpsMat} from './bake.js';
import {modele,CAST,arme,ver2} from './models.js';
import {ECH} from '../engine/config.js';
let fab; export const initActors=f=>{fab=f;};
const BAS=['racine','bassin','cuisse_g','cuisse_d','jambe_g','jambe_d','pied_g','pied_d'], tq=Array.from({length:8},()=>new THREE.Quaternion()), tp=[new THREE.Vector3(),new THREE.Vector3()], ex=(r,dt)=>1-Math.exp(-r*dt), W=new THREE.Vector3();
const dA=(a,b)=>{ let d=(b-a)%6.28319; if(d>Math.PI)d-=6.28319; if(d<-Math.PI)d+=6.28319; return d; };
/* jambes d'une animation, buste d'une autre, puis fondu vers la pose précédente */
function poser(me,bas,tb,obas,haut,th,k,ohaut){ const B=me.userData.os; fab.animer(me,bas,tb,obas);
  if(haut){ for(let i=0;i<8;i++) tq[i].copy(B[BAS[i]].quaternion); tp[0].copy(B.racine.position); tp[1].copy(B.bassin.position); fab.animer(me,haut,th,ohaut); for(let i=0;i<8;i++) B[BAS[i]].quaternion.copy(tq[i]); B.racine.position.copy(tp[0]); B.bassin.position.copy(tp[1]); }
  fondu(me,k); }
function fondu(me,k){ for(const b of me.userData.bones){ const u=b.userData; if(!u.q){ u.q=b.quaternion.clone(); u.v=b.position.clone(); continue; } u.q.slerp(b.quaternion,k); b.quaternion.copy(u.q); u.v.lerp(b.position,k); b.position.copy(u.v); } }
export class Corps{
  constructor(k,o={}){ this.k=k; const M=this.M=modele(k), D=this.D=M.def||CAST.gob; this.mat=corpsMat({expo:o.expo,rim:o.rim||D.ghost||'#1b2236',ghost:!!D.ghost,dis:o.dis}); this.me=instancier(M,this.mat); this.g=new THREE.Group(); this.g.add(this.me); this.me.castShadow=!D.ghost&&!o.noShadow; this.me.receiveShadow=true;
    const st=M.perso&&M.perso.stature?M.perso.stature/(1.78*(M.perso.k||1)):1; this.s=(D.h||1)*st*ECH; this.g.scale.setScalar(this.s); this.haut=(M.haut||1.7)*this.s; this.t=Math.random()*20; this.ry=0; this.v=0; this.hit=0; this.stk=9; this.mort=0; this.x=this.y=null; this.dx=this.dy=0; for(const n in D.os||{}) if(this.me.userData.os[n]) this.me.userData.os[n].scale.setScalar(D.os[n]); if(D.stone) this.mat.userData.u.uTint.value.set('#6f7480');
    if(k==='worm'){ this.seg=[]; const g=ver2(); for(let i=0;i<8;i++){ const s=instancier(g,this.mat); s.castShadow=true; s.userData.sc=1-.075*i; this.seg.push({me:s,x:null,y:null}); } } }
  attacher(scene){ scene.add(this.g); if(this.seg) for(const s of this.seg) scene.add(s.me); }
  voir(v){ this.g.visible=v; if(this.seg) for(const s of this.seg) s.me.visible=v; }
  liberer(scene){ scene.remove(this.g); if(this.seg) for(const s of this.seg) scene.remove(s.me); this.me.skeleton&&this.me.skeleton.dispose(); this.mat.dispose(); }
  /* m : entité de la logique ; T : temps */
  maj(m,dt,T){ const D=this.D, u=this.mat.userData.u; if(this.x===null){ this.x=m.x; this.y=m.y; this.ry=Math.atan2(m.fx||Math.sin(m.ph||0),m.fy||Math.cos(m.ph||0)); }
    const ox=this.x,oy=this.y,k=ex(26,dt); this.x+=(m.x-this.x)*k; this.y+=(m.y-this.y)*k; const vx=(this.x-ox)/Math.max(dt,.001),vy=(this.y-oy)/Math.max(dt,.001), sp=Math.hypot(vx,vy); this.v+=(sp-this.v)*ex(10,dt);
    let cible=this.ry; if(m.aggroed&&m.fx!==undefined) cible=Math.atan2(m.fx,m.fy); else if(sp>.3) cible=Math.atan2(vx,vy); this.ry+=dA(this.ry,cible)*ex(D.big?7:12,dt);
    this.t+=dt*(1+Math.min(1,this.v*.05)); this.hit=Math.max(0,this.hit-dt*6); u.uFlash.value=Math.min(.85,(m.flash||0)*5); this.stk+=dt;
    const wd=m.state==='wind'?Math.max(0,Math.min(1,1-m.wt/m.wind)):-1; const fz=m.st&&m.st.etourdi; const S=this.s*(m.gen&&m.k==='slime'?m.r/.36:1)*(m.vm?(this.D.f==='rat'?1.45:this.D.f==='bat'?1.25:.95):1); this.g.scale.setScalar(S);
    let y=0,rx=0,rz=0; if(D.fly) y=D.fly+Math.sin(T*2.3+m.ph)*.07;
    if(this.lent) this.att=(this.att||0)+dt; else { const d2=dt+(this.att||0); this.att=0; if(this.M.perso) this.humain(m,d2,wd,fz,T); else this.bete(m,d2,wd,T); }
    if(this.hit>0){ rx-=this.hit*.18; } if(D.stoop) rx+=0; if(m.dashT>0){ rx+=.25; } if(m.st&&m.st.etourdi) rz=Math.sin(T*9)*.05;
    this.g.position.set(this.x,y,this.y); this.g.rotation.set(rx,this.ry,rz,'YXZ');
    u.uEmi.value=(D.ember?.8+.35*Math.sin(T*7+m.ph):1)+(wd>=0?wd*1.6:0); const st=m.st||{}; if(!D.ghost) u.uRim.value.setRGB(...(st.brulure?[1.6,.5,.08]:st.poison?[.25,.9,.1]:st.etourdi?[.8,.7,.2]:m.boss?[.42,.2,.07]:m.pact?[.5,.06,.05]:m.vm?[.17,.15,.2]:[.09,.1,.17]));
    if(this.seg) this.anneaux(dt,T,m.fx||0,m.fy||1); }
  humain(m,dt,wd,fz,T){ const D=this.D,a=D.a,bouge=this.v>.25, nom=bouge?a[1]:a[0]; if(D.v===0){ if(wd>=0||this.stk<.6){ const u=wd>=0?wd*.42:.42+this.stk/.6*.5; poser(this.me,'garde',0,null,'attaque',u*1.15,ex(16,dt)); } else if(!this._fige){ poser(this.me,'garde',0,null,null,0,1); } this._fige=wd<0&&this.stk>1; return; }
    const cad=nom==='course'?this.v/(4*this.s):nom==='errance'?1.1+this.v*.5:this.v/(1.25*this.s); if(!fz) this.ph=(this.ph||m.ph||0)+dt*(bouge?Math.min(2.3,cad)*(D.v||1)*.8:1);
    let haut=D.haut||null,th=T,oh=null; if(wd>=0){ if(D.wind==='arc'){ haut='arc'; } else if(D.cast||D.scream||m.beh==='summon'||m.beh==='bomber'){ haut='attaque'; th=.40*wd*1.15; } else { haut='attaque'; th=.42*wd*1.15; } } else if(this.stk<.5){ haut='attaque'; th=(.42+this.stk/.5*.56)*1.15; }
    poser(this.me,nom,this.ph,{ampleur:D.big?.8:1},haut,th,ex(haut==='attaque'?30:15,dt),oh); if(D.stoop){ const B=this.me.userData.os; B.colonne.rotateX(D.stoop); B.cou.rotateX(-D.stoop*.8); } if(D.scream&&wd>=0) this.me.userData.os.tete.rotateX(-.5*wd); }
  bete(m,dt,wd,T){ const B=this.me.userData.os,f=this.D.f,c=(this.ph=(this.ph||m.ph||0)+dt*(2+this.v*(f==='rat'?7:4.6))),v=Math.min(1,this.v/2.5),s=Math.sin; const w=wd>=0?wd:0,l=this.stk<.25?1-this.stk/.25:0; const at=(b,...e)=>{ if(B[b]) B[b].rotation.set(...e); };
    if(f==='chien'){ at('ag',s(c)*.75*v-w*.5,0,0); at('ad',s(c+.5)*.75*v-w*.5,0,0); at('rg',s(c+3.1)*.8*v+w*.4,0,0); at('rd',s(c+3.6)*.8*v+w*.4,0,0); at('ag2',Math.max(0,-s(c+1))*.9*v+w*.7,0,0); at('ad2',Math.max(0,-s(c+1.5))*.9*v+w*.7,0,0); at('rg2',-Math.max(0,s(c+2))*.8*v-w*.6,0,0); at('rd2',-Math.max(0,s(c+2.5))*.8*v-w*.6,0,0); at('tete',.08*s(c*2)*v+w*.35-l*.5,s(T*.9+m.ph)*.25*(1-v),0); at('machoire',.12+w*.45+l*.6,0,0); at('queue',s(T*4)*.1,s(T*5+m.ph)*.35,0); B.corps.position.y=.5+.035*Math.abs(s(c))*v-w*.09+l*.1; B.corps.rotation.x=(s(c)*.07)*v+w*.12-l*.2; }
    else if(f==='bat'){ const q=s(T*19+m.ph)*.85; at('aile_g',0,0,q); at('aile_d',0,0,-q); }
    else if(f==='vase'){ const q=s(T*4+m.ph)*.07*(1+v), z=w*.35-l*.45; B.c.scale.set(1-q*.6+z*.25,1+q-z*.5+l*.35,1-q*.6+z*.25); B.b.scale.set(1+q*.4+z*.35,1,1+q*.4+z*.35); }
    else if(f==='spore'){ B.t.scale.set(1+w*.45,1+w*.6+.03*s(T*3+m.ph),1+w*.45); B.t.rotation.z=s(c)*.12*v; at('p1',s(c)*.5*v,0,0); at('p2',-s(c)*.5*v,0,0); B.c.rotation.z=s(c)*.1*v; }
    else if(f==='ver'){ for(let i=1;i<6;i++) at('s'+i,-s(c-i*.9)*.16*(.4+v),s(c*.6-i*.8)*.2,0); }
    else if(f==='worm'){ B.c.position.y=.5+.12*s(T*3)+w*.5-l*.3; B.c.rotation.x=-w*.55+l*.6; }
    else if(f==='rat'){ this.me.position.y=Math.abs(s(c))*.05*v; this.me.rotation.set(s(c*2)*.09*v-w*.3+l*.3,s(c)*.14*v,0); } }
  anneaux(dt,T,fx,fy){ let px=this.x,py=this.y; this.seg.forEach((s,i)=>{ const d0=.62*(1-.06*i); if(s.x===null){ s.x=px-fx*d0; s.y=py-fy*d0; } const dx=s.x-px,dy=s.y-py,d=Math.hypot(dx,dy)||1; s.x=px+dx/d*d0; s.y=py+dy/d*d0; s.me.position.set(s.x,.06*Math.sin(T*4-i*.9),s.y); s.me.rotation.y=Math.atan2(-dx,-dy); s.me.scale.setScalar(ECH*s.me.userData.sc*1.15); px=s.x; py=s.y; }); }
  frappe(){ this.stk=0; } touche(){ this.hit=1; }
  /* agonie : renvoie vrai quand le corps a disparu */
  mourir(dt,T){ if(!this.mort){ this.vx=this.dx; this.vy=this.dy; } this.mort+=dt; const q=this.mort,u=this.mat.userData.u,L=this.D.big?2.4:1.35; u.uFlash.value=Math.max(0,.7-q*6); this.x+=(this.vx||0)*dt; this.y+=(this.vy||0)*dt; this.vx*=Math.exp(-5*dt); this.vy*=Math.exp(-5*dt); u.uEmi.value=Math.max(0,1-q*2);
    const f=Math.min(1,q/.42),e=f*f*(3-2*f); if(this.M.perso&&!this.D.stone){ const B=this.me.userData.os; fab.animer(this.me,'errance',0); B.colonne.rotation.x-=.5*e; B.tete.rotation.x-=.5*e; B.bras_g.rotation.set(-.7*e,0,1.3*e); B.bras_d.rotation.set(-.4*e,0,-1.4*e); B.cuisse_g.rotation.x=-.5*e; B.jambe_g.rotation.x=.9*e; fondu(this.me,ex(14,dt)); }
    if(this.D.ghost){ this.g.position.y+=dt*.9; } else if(this.D.f==='vase'||this.D.f==='spore') this.g.scale.set(this.s*(1+e*.7),this.s*(1-e*.85),this.s*(1+e*.7)); else { this.g.rotation.x=-1.45*e; this.g.position.y=.08*e+(this.D.fly?this.D.fly*(1-e):0); }
    this.g.position.x=this.x; this.g.position.z=this.y; u.uDis.value=Math.max(0,Math.min(1.1,(q-L*.38)/(L*.62)*1.1)); if(this.seg) this.anneaux(dt,T,0,1); return q>=L; }
}
export class Heros extends Corps{
  constructor(){ super('hero',{rim:'#3a2a1c',noShadow:true,expo:.95}); this.wm=corpsMat({rim:'#000',expo:1}); this.pivot=new THREE.Group(); this.me.userData.os.main_d.add(this.pivot); this.wid=null; this.atk=9; this.dur=.3; this.cst=9; }
  armer(w){ const id=w?w.id:null; if(id!==this.wid){ this.wid=id; this.pivot.clear(); if(id){ const o=new THREE.Mesh(arme(id).geometry,this.wm); const h=new THREE.Group(); h.userData.fab='epee'; h.add(o); const os={main_d:this.pivot}; fab.equiper({userData:{os,perso:this.M.perso}},h,'main_d','porte'); this.arme=o; } } const r=w&&w.rar||0; this.wm.userData.u.uRim.value.set(['#000','#0e3326','#123a80','#4a1a86','#8a5206'][r]).multiplyScalar(r>2?2.2:1.4); }
  majH(P,dt,T,G){ if(this.x===null){ this.x=P.x; this.y=P.y; } const ox=this.x,oy=this.y,far=Math.hypot(P.x-ox,P.y-oy)>4,k=far?1:ex(30,dt); this.x+=(P.x-ox)*k; this.y+=(P.y-oy)*k; const sp=far?0:Math.hypot(this.x-ox,this.y-oy)/Math.max(dt,.001); this.v+=(sp-this.v)*ex(14,dt); const l=Math.hypot(P.fx,P.fy)||1; this.ry+=dA(this.ry,Math.atan2(P.fx/l,P.fy/l))*ex(18,dt); this.atk+=dt; this.cst+=dt;
    const run=this.v>.4, B=this.me.userData.os; this.ph=(this.ph||0)+dt*(run?Math.min(1.7,this.v/(4*this.s)*.95):1); const u=this.atk/this.dur; let haut=null,th=0; if(u<1){ haut='attaque'; th=(.30+.62*u)*1.15; } else if(this.cst<.34){ haut='attaque'; th=(.36+.5*this.cst/.34)*1.15; }
    poser(this.me,run?'course':'repos',this.ph,{ampleur:.85},haut||(run?null:null),th,ex(haut?34:16,dt)); B.bras_g.rotation.set(-.55+.05*Math.sin(T*3),.1,.95); B.avant_bras_g.rotation.set(-.85,0,.1); B.main_g.rotation.x=.35; for(const n of ['bras_g','avant_bras_g','main_g']) B[n].userData.q.copy(B[n].quaternion);
    let ry=this.ry,rx=0,gr=0; if(P._roll&&P.dashT>0){ const r=1-P.dashT/.24; rx=r*6.283; gr=.55*(1-.25*Math.sin(r*3.14)); } else if(P.swirlT>0){ ry+=(1-P.swirlT/.35)*6.283; } /* roulade autour du bassin, sinon le corps traverse le sol */ this.g.position.set(this.x-gr*Math.sin(rx)*Math.sin(ry),gr*(1-Math.cos(rx)),this.y-gr*Math.sin(rx)*Math.cos(ry)); this.g.rotation.set(rx,ry,0,'YXZ'); if(P.swirlT>0) P.swirlT-=dt;
    const U=this.mat.userData.u; this.coup=Math.max(0,(this.coup||0)-dt*4); U.uFlash.value=this.coup*.13; const inv=G.p.bf.some(b=>b.k==='invis'); U.uTint.value.setScalar(inv?.35:1); const sh=G.p.bf.find(b=>b.k==='shield'), rg=G.p.st.force||G.p.bf.some(b=>b.k==='dmg'); U.uRim.value.setRGB(...(sh?[.5,.9,1.4]:rg?[1.3,.4,.08]:inv?[.5,.3,1.1]:[.16,.17,.24])); }
}
