/* Le donjon : murs en maçonnerie coupés du côté caméra, dallage, flaques, niches, torches.
   Tout est fusionné par secteur : trois appels de dessin par secteur visible. */
import * as THREE from 'three';
import {Fonte,SH,corpsMat} from './bake.js';
import {accessoire,modele} from './models.js';
import {MW,MH,WALL,RUBBLE,WATER,SPORE,BONES,ALTAR,STAIR,SHELF,BRAZIER,PILIER,TOMBE} from '../game/logic.js';
import {PITCH,YAW} from '../engine/config.js';
export const STYLE={
 'LA CRYPTE':{wall:{s:[0,10,6,1],a:'#6c675f',b:'#a89f90',m:'#46423e'},floor:{s:[1,6,5,1],a:'#5a5751',b:'#8d877c',m:'#34312e'},wet:.55,glow:null,torch:'#ff9a46',cold:'#8fa6cc',hemi:.25,fog:'#131a2c',grade:[1,1,1],cap:.42,
   niches:['cercueil','crane','bougie','statue','crane'],mur:['torche','torche','bougie']},
 'L\'OSSUAIRE':{wall:{s:[0,14,9,1],a:'#8f8668',b:'#c9bd97',m:'#5a5440'},floor:{s:[1,8,8,0],a:'#6f6a54',b:'#a39a7c',m:'#454030'},wet:.35,glow:null,torch:'#ffb560',cold:'#79b6b0',hemi:.30,fog:'#142a28',grade:[1.0,1.02,.97],cap:.4,
   niches:['crane','squelette','crane','bougie','cercueil'],mur:['torche','torche','bougie']},
 'LES FORGES NOIRES':{wall:{s:[0,8,4,1],a:'#5a4a46',b:'#8a6f64',m:'#2c2220'},floor:{s:[1,4,4,1],a:'#474341',b:'#716a65',m:'#241c1a'},wet:.1,glow:'#ff4a10',torch:'#ff7a30',cold:'#6a86c8',hemi:.26,fog:'#2c1410',grade:[1.01,1,.98],cap:.36,
   niches:['brasero','statue','gargouille','brasero'],mur:['torche','torche','gargouille']},
 'LE SANCTUM':{wall:{s:[0,6,3,1],a:'#4c4436',b:'#7f6d48',m:'#c29a48'},floor:{s:[1,4,4,0],a:'#2e2a28',b:'#5a5040',m:'#b08a3c'},wet:.75,glow:'#ffb020',torch:'#ffc46a',cold:'#8f7ae0',hemi:.28,fog:'#241a38',grade:[1.03,1.0,.96],cap:.4,
   niches:['statue','autel','statue','squelette'],mur:['torche','bougie','torche']},
};
const TILE=4, CH=13;
const rnd=(i,j,k=0)=>{ const s=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453; return s-Math.floor(s); };
class Buf{ constructor(){this.p=[];this.n=[];this.i=[];}
  quad(a,b,c,d,n){ const o=this.p.length/3; this.p.push(...a,...b,...c,...d); for(let k=0;k<4;k++) this.n.push(...n); this.i.push(o,o+1,o+2,o,o+2,o+3); }
  box(x0,y0,z0,x1,y1,z1){ this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]); this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1]); this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0]); this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]); this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0]); }
  geo(){ if(!this.i.length) return null; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3)); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g; } }
function surfMat(kind,U){
  const m=new THREE.MeshStandardMaterial({roughness:1,metalness:0,envMapIntensity:kind==='floor'?.9:.5});
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U,{uNoise:SH.noise,uTime:SH.time,tMap:U[kind+'Map'],tNrm:U[kind+'Nrm']});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position; vWN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vWP; varying vec3 vWN; uniform sampler2D tMap,tNrm,uNoise,uAO; uniform float uTime,uWet,uCap; uniform vec3 uHero,uGlow; uniform vec2 uCam; vec4 gC; vec4 gN; vec3 gT,gB,gW; float gPud,gAo;
      float bayer(vec2 p){ vec2 q=floor(mod(p,4.)); float a=mod(q.x+q.y*2.,4.); return fract((a*4.+mod(q.x*3.+q.y,4.))/16.+.03); }`)
     .replace('#include <map_fragment>',`
      gW=normalize(vWN); vec2 uv; 
      if(gW.y>.5){ uv=vWP.xz; gT=vec3(1,0,0); gB=vec3(0,0,1); } else if(abs(gW.x)>.5){ uv=vec2(-vWP.z*sign(gW.x),vWP.y); gT=vec3(0,0,-sign(gW.x)); gB=vec3(0,1,0); } else { uv=vec2(vWP.x*sign(gW.z),vWP.y); gT=vec3(sign(gW.z),0,0); gB=vec3(0,1,0); }
      gC=texture2D(tMap,uv/${TILE}.); gN=texture2D(tNrm,uv/${TILE}.); gC.rgb*=gC.rgb;
      float mac=texture2D(uNoise,uv*.043).r, mi=texture2D(uNoise,uv*.21).g; gC.rgb*=.62+.62*mac+.18*mi;
      gPud=0.; gAo=1.;
      #ifdef SOL
        gAo=texture2D(uAO,(vWP.xz)/${MW}.).r; float w=smoothstep(.80-uWet*.38,.86-uWet*.36,mac*.75+texture2D(uNoise,uv*.09+.4).b*.42)*(1.-gN.a*.35); gPud=w; gC.rgb*=mix(1.,.42,w);
        gC.rgb*=mix(.5,1.,smoothstep(.25,.9,gAo));
      #else
        if(gW.y>.5){ gC.rgb*=uCap; gC.a=.95; } else { gAo=mix(.38,1.,smoothstep(-.05,.6,vWP.y)); gC.rgb*=mix(vec3(.5,.52,.5),vec3(1.),smoothstep(0.,.55,vWP.y+mi*.35-.2)); float drip=smoothstep(.62,.8,texture2D(uNoise,vec2(uv.x*.5,uv.y*.05)).b); gC.rgb*=1.-.45*drip; gC.a=mix(gC.a,.35,drip*.7); }
        { vec2 q=vWP.xz-uHero.xz; float f=dot(q,uCam), l=abs(q.x*uCam.y-q.y*uCam.x); float cut=smoothstep(.1,.7,f)*(1.-smoothstep(2.6,4.2,f))*(1.-smoothstep(1.3,2.2,l))*smoothstep(.86,1.02,vWP.y); if(cut>bayer(gl_FragCoord.xy)*.98+.01) discard; }
      #endif
      diffuseColor.rgb*=gC.rgb;`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(clamp(gC.a,.2,1.),.07,gPud);')
     .replace('#include <normal_fragment_maps>',`{ vec3 t=gN.xyz*2.-1.; float far=smoothstep(26.,60.,length(vViewPosition)); t.xy*=mix(1.25,.5,far)*(1.-gPud*.93);
        #ifdef SOL
          t.xy+=gPud*(vec2(texture2D(uNoise,uv*.6+uTime*.02).g,texture2D(uNoise,uv*.6-uTime*.017).b)-.5)*.10;
        #endif
        vec3 wn=normalize(gT*t.x+gB*t.y+gW*max(t.z,.05)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`)
     .replace('#include <emissivemap_fragment>',`
        #ifdef SOL
          { float k=(1.-smoothstep(.05,.34,gN.a))*smoothstep(.56,.78,texture2D(uNoise,uv*.06+.2).b)*(.7+.3*sin(uTime*1.4+uv.x*2.+uv.y)); totalEmissiveRadiance+=uGlow*k*2.4; }
        #endif`)
     .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gAo; reflectedLight.directDiffuse*=mix(.55,1.,gAo); reflectedLight.indirectSpecular*=gAo;'); };
  if(kind==='floor') m.defines={...m.defines,SOL:''}; m.customProgramCacheKey=()=>'surf'+kind; return m;
}
function eauMat(U){ const m=new THREE.MeshStandardMaterial({color:'#0a2024',roughness:.05,metalness:0,transparent:true,opacity:.8,envMapIntensity:1.6});
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{uNoise:SH.noise,uTime:SH.time,uHero:U.uHero});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uHero;')
     .replace('#include <normal_fragment_maps>',`{ vec2 p=vWP.xz; vec2 a=vec2(texture2D(uNoise,p*.22+uTime*vec2(.021,.013)).g,texture2D(uNoise,p*.22-uTime*vec2(.017,.02)+.5).b)-.5; vec2 b=vec2(texture2D(uNoise,p*.6-uTime*.04).b,texture2D(uNoise,p*.6+uTime*.035).g)-.5;
       vec2 q=p-uHero.xz; float d=length(q); vec2 r=q/max(d,.01)*sin(d*16.-uTime*9.)*exp(-d*1.5)*.5; vec3 wn=normalize(vec3(a.x*.55+b.x*.3+r.x,1.,a.y*.55+b.y*.3+r.y)); normal=normalize((viewMatrix*vec4(wn,0.)).xyz); }`); };
  m.customProgramCacheKey=()=>'eau'; return m; }

export class Level{
  constructor(scene,bake){ this.scene=scene; this.bake=bake; this.root=new THREE.Group(); scene.add(this.root); this.tex={}; this.cur=null;
    this.U={uAO:{value:null},uWet:{value:.5},uCap:{value:.4},uHero:{value:new THREE.Vector3()},uGlow:{value:new THREE.Color(0)},uCam:{value:new THREE.Vector2(Math.sin(YAW),Math.cos(YAW))},wallMap:{value:null},wallNrm:{value:null},floorMap:{value:null},floorNrm:{value:null}};
    this.mW=surfMat('wall',this.U); this.mF=surfMat('floor',this.U); this.mE=eauMat(this.U); this.mP=corpsMat({}); this.mO=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}); this.lamps=[]; this.flames=[]; }
  style(st){ const S=STYLE[st.name]; if(!this.tex[st.name]) this.tex[st.name]={w:this.bake({...S.wall,seed:3}),f:this.bake({...S.floor,seed:9})}; const t=this.tex[st.name],U=this.U;
    U.wallMap.value=t.w.map; U.wallNrm.value=t.w.nrm; U.floorMap.value=t.f.map; U.floorNrm.value=t.f.nrm; U.uWet.value=S.wet; U.uCap.value=S.cap; U.uGlow.value.set(S.glow||'#000'); this.S=S; return S; }
  build(G){
    for(const c of [...this.root.children]){ c.geometry.dispose(); this.root.remove(c); } this.lamps=[]; this.flames=[];
    const S=this.style(G.st), m=G.map, at=(i,j)=>i<0||j<0||i>=MW||j>=MH?WALL:m[j*MW+i], open=(i,j)=>at(i,j)!==WALL;
    const H=new Float32Array(MW*MH), full=new Uint8Array(MW*MH);
    const inRoom=(i,j)=>G.rooms.some(R=>i>=R.x-1&&j>=R.y-1&&i<=R.x+R.w&&j<=R.y+R.h);
    for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){ if(open(i,j)) continue; const back=open(i+1,j)||open(i,j+1)||open(i+1,j+1), front=open(i-1,j)||open(i,j-1)||open(i-1,j-1), side=open(i+1,j-1)||open(i-1,j+1);
      if(!back&&!front&&!side) continue; full[j*MW+i]=1; const hi=inRoom(i,j)?2.15:1.75; H[j*MW+i]=front?(back?.8:.36):back?hi-(rnd(i,j)<.10?.16+.3*rnd(i,j,2):.05*rnd(i,j,1)):.36; }
    this.H=H; const ch={}; const sec=(i,j)=>{ const k=(i/CH|0)+','+(j/CH|0); return ch[k]||(ch[k]={w:new Buf(),f:new Buf(),e:new Buf(),o:new Buf(),p:new Fonte()}); };
    const Mx=new THREE.Matrix4(),q=new THREE.Quaternion(),eu=new THREE.Euler(0,0,0,'YXZ'),sv=new THREE.Vector3(),pv=new THREE.Vector3();
    const pose=(b,x,y,z,ry=0,s=1,rx=0,rz=0,t=1)=>{ eu.set(rx,ry,rz,'YXZ'); q.setFromEuler(eu); Array.isArray(s)?sv.set(...s):sv.setScalar(s); sec(clampi(x),clampi(z)).p.addBaked(b,Mx.compose(pv.set(x,y,z),q,sv),t); }; const clampi=v=>Math.max(0,Math.min(MW-1,v|0));
    const lampe=(x,y,z,c,i,r,fl=1)=>this.lamps.push({x,y,z,c:new THREE.Color(c),i,r,fl,ph:rnd(x,z)*9}), flamme=(x,y,z,s,c)=>this.flames.push({x,y,z,s,c:c||S.torch,ph:rnd(x,z)*9});
    let nT=0; const pris=new Set();
    for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){ const id=j*MW+i,t=m[id],C=sec(i,j);
      if(t!==WALL){ // --- sol
        if(t===STAIR){ this.escalier(C,i,j); lampe(i+.5,1.1,j+.5,S.torch,4.5,6); }
        else { const y=t===WATER?-.22:0; C.f.quad([i,y,j+1],[i+1,y,j+1],[i+1,y,j],[i,y,j],[0,1,0]);
          if(y<0) for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) if(at(i+dx,j+dz)!==WATER&&open(i+dx,j+dz)) this.face(C.w,i,j,dx,dz,y,0,true); 
          if(t===WATER) C.e.quad([i,-.06,j+1],[i+1,-.06,j+1],[i+1,-.06,j],[i,-.06,j],[0,1,0]); }
        if(t===SHELF){ C.o.box(i,0,j,i+1,2,j+1); for(const s of [1,-1]) pose(accessoire('bibliotheque',{graine:1+((id+(s>0?2:0))%4),largeur:1.25,hauteur:2.1,etat:.7}),i+.5+s*.2,0,j+.5,s*Math.PI/2,[.78,.62,.95]); }
        if(t===PILIER){ const e=.31,x=i+.5,z=j+.5,h=2.5; C.w.box(x-e-.1,0,z-e-.1,x+e+.1,.22,z+e+.1); C.w.box(x-e,.22,z-e,x+e,h-.3,z+e); C.w.box(x-e-.05,h-.3,z-e-.05,x+e+.05,h-.16,z+e+.05); C.w.box(x-e-.12,h-.16,z-e-.12,x+e+.12,h,z+e+.12); C.o.box(x-e,0,z-e,x+e,h,z+e); if(rnd(i,j)<.35){ for(let c=0;c<3;c++){ const a=c*1.3+.2; pose(accessoire('bougie',{allumee:false,graine:c}),x+Math.sin(a)*.5,0,z+Math.cos(a)*.5,0,[.8,.7+.4*rnd(i,j,c),.8]); flamme(x+Math.sin(a)*.5,.16+.09*rnd(i,j,c),z+Math.cos(a)*.5,.16,'#ffb45a'); } lampe(x+.6,.6,z+.6,'#ffa04a',1.8,3.4); } }
        if(t===TOMBE) pose(accessoire(rnd(i,j)<.6?'sarcophage':'pierre_tombale',{graine:1+id%4,etat:.7},pierre(S)),i+.5,0,j+.5,rnd(i,j)<.6?(rnd(i,j,2)<.5?0:Math.PI/2):YAW,rnd(i,j)<.6?[.8,.72,.46]:.95);
        if(t===ALTAR){ pose(accessoire('autel',{couleur:'#6d1512',etat:.7}),i+.5,0,j+.5,YAW,.72); lampe(i+.5,1.3,j+.5,'#ff4a2a',3.5,5); }
        if(t===BRAZIER){ const sc=G.sanct&&Math.abs(G.sanct.cx-i-.5)<.1&&Math.abs(G.sanct.cy-j-.5)<.1; pose(accessoire('brasero',{allume:false,etat:.6}),i+.5,0,j+.5,rnd(i,j)*6,sc?1.15:.85); flamme(i+.5,sc?1.05:.78,j+.5,sc?1.25:.9,sc?'#4ab8ff':S.torch); lampe(i+.5,sc?1.7:1.35,j+.5,sc?'#58b8ff':S.torch,sc?9:6,sc?9:7); }
        if(t===BONES){ if(rnd(i,j)<.62) pose(modele(['osEpars','osEpars2','osEpars3'][id%3]),i+.2+.6*rnd(i,j,3),-.03,j+.2+.6*rnd(i,j,4),rnd(i,j,5)*6,1+.5*rnd(i,j,6)); else if(rnd(i,j)<.9) pose(modele('craneBas'),i+.2+.6*rnd(i,j,3),0,j+.2+.6*rnd(i,j,4),rnd(i,j,5)*6,.8,0,rnd(i,j,8)*.8-.4); }
        if(t===RUBBLE) for(let k=0;k<4;k++) pose(accessoire('rocher',{graine:1+((id+k)%5),taille_m:.3},pierre(S)),i+rnd(i,j,k),-.02,j+rnd(i,j,k+9),rnd(i,j,k+20)*6,.35+.75*rnd(i,j,k+30));
        if(t===SPORE) for(let k=0;k<3;k++){ if(rnd(i,j,k+40)<.4) continue; pose(champ(),i+.15+.7*rnd(i,j,k),0,j+.15+.7*rnd(i,j,k+9),rnd(i,j,k+20)*6,.35+.6*rnd(i,j,k+30)); if(k===0&&rnd(i,j,77)<.12) lampe(i+.5,.5,j+.5,'#a8e04a',1.6,3.2,0); }
        if(t<3&&rnd(i,j,90)<.035) pose(rnd(i,j,91)<.6?modele('craneBas'):accessoire('rocher',{graine:1+id%4,taille_m:.3}),i+.5,0,j+.5,rnd(i,j,92)*6,rnd(i,j,91)<.6?1:.5);
        continue; }
      if(!full[id]) continue; const h=H[id]; C.o.box(i,0,j,i+1,2.3,j+1);
      // --- niche dans un mur haut dégagé d'un seul côté
      let niche=0; if(h>1.9&&inRoom(i,j)&&!pris.has(id-1)&&!pris.has(id-MW)&&at(i,j)===WALL){ const zO=open(i,j+1),xO=open(i+1,j); if(zO!==xO&&rnd(i,j,50)<.30) niche=zO?1:2; }
      const deco=niche?S.niches[(rnd(i,j,51)*S.niches.length)|0]:null; if(niche) pris.add(id);
      C.w.quad([i,h,j+1],[i+1,h,j+1],[i+1,h,j],[i,h,j],[0,1,0]);
      for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){ const ii=i+dx,jj=j+dz,n=open(ii,jj)?(at(ii,jj)===WATER?-.22:0):full[jj*MW+ii]?H[jj*MW+ii]:-2.4; if(n>=h) continue;
        if((niche===1&&dz===1)||(niche===2&&dx===1)) this.niche(C.w,i,j,niche,h); else this.face(C.w,i,j,dx,dz,n,h);
        if(open(ii,jj)&&h>1.2&&!niche){ // plinthe et corniche : le mur prend de l'épaisseur
          const a=.07,b0=dx?[dx>0?i+1:i-a,j]:[i,dz>0?j+1:j-a],b1=dx?[dx>0?i+1+a:i,j+1]:[i+1,dz>0?j+1+a:j]; C.w.box(b0[0],0,b0[1],b1[0],.17,b1[1]); C.w.box(b0[0],h-.2,b0[1],b1[0],h-.06,b1[1]); } }
      if(niche){ const ry=niche===1?0:Math.PI/2, x=niche===1?i+.5:i+.66, z=niche===1?j+.66:j+.5; this.decor(deco,x,.12,z,ry,pose,lampe,flamme,S,id); }
      else if(h>1.5&&(open(i,j+1)!==open(i+1,j))){ const zO=open(i,j+1); if((zO?i:j)%4===1&&rnd(i,j,60)<.72){ const k=S.mur[(rnd(i,j,61)*S.mur.length)|0], x=zO?i+.5:i+1.01, z=zO?j+1.01:j+.5, ry=zO?0:Math.PI/2; this.mural(k,x,z,ry,pose,lampe,flamme,S,id); } } }
    for(const k in ch){ const c=ch[k], put=(g,mat,cs,rs,ro)=>{ if(!g) return; const o=new THREE.Mesh(g,mat); o.castShadow=cs; o.receiveShadow=rs; o.renderOrder=ro||0; o.matrixAutoUpdate=false; this.root.add(o); return o; };
      put(c.f.geo(),this.mF,false,true); put(c.w.geo(),this.mW,false,true); put(c.e.geo(),this.mE,false,true,1); put(c.o.geo(),this.mO,true,false); if(c.p.i.length) put(c.p.fin(),this.mP,this.ombres!==false,true); }
    this.ao(G,open);
  }
  face(B,i,j,dx,dz,y0,y1,inv){ if(inv){ dx=-dx; dz=-dz; const x=dx<0?i+1:i,z=dz<0?j+1:j; if(dx) B.quad(...(dx<0?[[x,y0,j],[x,y0,j+1],[x,y1,j+1],[x,y1,j]]:[[x,y0,j+1],[x,y0,j],[x,y1,j],[x,y1,j+1]]),[dx,0,0]); else B.quad(...(dz<0?[[i+1,y0,z],[i,y0,z],[i,y1,z],[i+1,y1,z]]:[[i,y0,z],[i+1,y0,z],[i+1,y1,z],[i,y1,z]]),[0,0,dz]); return; }
    if(dx>0) B.quad([i+1,y0,j+1],[i+1,y0,j],[i+1,y1,j],[i+1,y1,j+1],[1,0,0]); else if(dx<0) B.quad([i,y0,j],[i,y0,j+1],[i,y1,j+1],[i,y1,j],[-1,0,0]); else if(dz>0) B.quad([i,y0,j+1],[i+1,y0,j+1],[i+1,y1,j+1],[i,y1,j+1],[0,0,1]); else B.quad([i+1,y0,j],[i,y0,j],[i,y1,j],[i+1,y1,j],[0,0,-1]); }
  niche(B,i,j,k,h){ // repère local : u le long du mur, d la profondeur ; on tourne pour l'axe x
    const T=(u,y,d)=>k===1?[i+u,y,j+1-d]:[i+1-d,y,j+1-u], N=(u,y,d)=>k===1?[u,y,-d]:[-d,y,-u]; const Q=(a,b,c,d,n)=>B.quad(T(...a),T(...b),T(...c),T(...d),N(...n)); const a=.13,b=.87,s=.12,t=1.52,p=.62;
    Q([0,0,0],[a,0,0],[a,h,0],[0,h,0],[0,0,-1]); Q([b,0,0],[1,0,0],[1,h,0],[b,h,0],[0,0,-1]); Q([a,0,0],[b,0,0],[b,s,0],[a,s,0],[0,0,-1]); Q([a,t,0],[b,t,0],[b,h,0],[a,h,0],[0,0,-1]);
    Q([a,s,p],[b,s,p],[b,t,p],[a,t,p],[0,0,-1]); Q([a,s,0],[a,s,p],[a,t,p],[a,t,0],[1,0,0]); Q([b,s,p],[b,s,0],[b,t,0],[b,t,p],[-1,0,0]); Q([a,s,0],[b,s,0],[b,s,p],[a,s,p],[0,1,0]); }
  escalier(C,i,j){ const n=6; for(let k=0;k<n;k++){ const y=-.2*k, x0=i+k/n, x1=i+(k+1)/n; C.w.quad([x0,y,j+1],[x1,y,j+1],[x1,y,j],[x0,y,j],[0,1,0]); if(k) C.w.quad([x0,y,j+1],[x0,y,j],[x0,y+.2,j],[x0,y+.2,j+1],[1,0,0]); }
    this.face(C.w,i,j,1,0,-1.3,0,true); this.face(C.w,i,j,0,1,-1.3,0,true); this.face(C.w,i,j,0,-1,-1.3,0,true);
    for(const [a,b,c,d] of [[-.1,-.1,1.1,0],[-.1,1,1.1,1.1],[1,0,1.1,1]]) C.w.box(i+a,0,j+b,i+c,.14,j+d); }
  decor(k,x,y,z,ry,pose,lampe,flamme,S,id){ const f=.34, sx=Math.sin(ry),cz=Math.cos(ry);
    if(k==='cercueil') pose(accessoire('cercueil',{graine:id%5,etat:.7}),x-sx*.12,y+.64,z-cz*.12,ry,.62,Math.PI/2);
    else if(k==='crane'){ for(let l=0;l<3;l++) for(let c=0;c<4;c++) if(rnd(id,l,c)>.12) pose(modele('craneBas'),x+cz*(-.26+.175*c)+(rnd(id,c,l)-.5)*.03,y+l*.19,z-sx*(-.26+.175*c),ry+(rnd(id,l,c+5)-.5)*.6,.95); }
    else if(k==='bougie'){ for(let c=0;c<5;c++){ const u=-.24+.12*c,s=.8+.7*rnd(id,c); pose(accessoire('bougie',{allumee:false,graine:c}),x+cz*u,y,z-sx*u+(rnd(id,c,3)-.5)*.1,0,[.8,s,.8]); flamme(x+cz*u,y+.2*s+.03,z-sx*u,.16,'#ffb45a'); } lampe(x+sx*.3,y+.5,z+cz*.3,'#ffa04a',2.6,4.2); }
    else if(k==='statue') pose(modele('statueFixe'),x,y,z,ry,.66);
    else if(k==='squelette') pose(modele('osFixe'),x,y-.02,z,ry,.68,.06);
    else if(k==='gargouille') pose(accessoire('gargouille',{etat:.7},pierre(S)),x,y,z,ry,.62);
    else if(k==='brasero'){ pose(accessoire('brasero',{allume:false}),x,y,z,0,.62); flamme(x,y+.55,z,.7,S.torch); lampe(x+sx*.35,y+.95,z+cz*.35,S.torch,5,6); }
    else if(k==='autel') pose(accessoire('chandelier',{allumee:false,branches:3}),x,y,z,ry,1.1); }
  mural(k,x,z,ry,pose,lampe,flamme,S,id){ const sx=Math.sin(ry),cz=Math.cos(ry);
    if(k==='torche'){ pose(accessoire('torche',{allumee:false}),x,.95,z,ry,.85); flamme(x+sx*.26,1.33,z+cz*.26,.5,S.torch); lampe(x+sx*.45,1.45,z+cz*.45,S.torch,5,6.5); }
    else if(k==='gargouille') pose(accessoire('gargouille',{etat:.7},pierre(S)),x+sx*.12,.95,z+cz*.12,ry,.55);
    else if(k==='crane2') for(let c=0;c<3;c++) pose(modele('craneBas'),x+sx*.05+cz*(c-1)*.2,1.0+.16*(c===1),z+cz*.05-sx*(c-1)*.2,ry,.95);
    else { for(let c=0;c<3;c++){ const u=(c-1)*.13,s=.7+.6*rnd(id,c); pose(accessoire('bougie',{allumee:false,graine:c}),x+cz*u+sx*.13,0,z-sx*u+cz*.13,0,[.9,s,.9]); flamme(x+cz*u+sx*.13,.2*s+.03,z-sx*u+cz*.13,.16,'#ffb45a'); } lampe(x+sx*.4,.55,z+cz*.4,'#ffa04a',2,3.6); } }
  ao(G,open){ const n=MW*4,d=new Uint8Array(n*n); for(let y=0;y<n;y++)for(let x=0;x<n;x++){ const u=(x+.5)/4,v=(y+.5)/4,i=u|0,j=v|0; if(!open(i,j)){ d[y*n+x]=60; continue; } let o=0; for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){ if((!a&&!b)||open(i+a,j+b)&&G.map[(j+b)*MW+i+a]!==SHELF) continue; const dx=Math.max(i+a-u,0,u-i-a-1),dz=Math.max(j+b-v,0,v-j-b-1); o=Math.max(o,1-Math.hypot(dx,dz)/.85)*1; } d[y*n+x]=255*(1-.72*Math.max(0,o)**1.5); }
    if(this.U.uAO.value) this.U.uAO.value.dispose(); const t=new THREE.DataTexture(d,n,n,THREE.RedFormat); t.magFilter=t.minFilter=THREE.LinearFilter; t.needsUpdate=true; this.U.uAO.value=t; }
}
const tc={}; function pierre(S){ const k=S.wall.b; return tc[k]||(tc[k]=(()=>{ const c=new THREE.Color(k); return a=>[c.r*.7,c.g*.7,c.b*.7]; })()); }
let _ch; function champ(){ return _ch||(_ch=modele('champignon')); }
