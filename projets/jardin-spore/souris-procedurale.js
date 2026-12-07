import * as THREE from 'three/webgpu';
import { vertexColor, float } from 'three/tsl';
import { noise3, clamp, lerp, mix3, toLin, sstep } from './especes.js';

// Souris de secours (utilisée si assets/souris.glb ne charge pas). Petite souris des champs procédurale : corps, tête, oreilles, moustaches, quatre pattes en trot diagonal et queue
// articulée en neuf segments. Elle suit une boucle fermée dans le jardin (allées entre les carrés, derrière le bassin,
// autour du bosquet), avec des pauses où elle renifle ou regarde autour d'elle. Aucun fichier à télécharger.
const rgb=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
export function createProceduralMouse({route,groundHeight,night,size=1.6}){
  const fur=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.85}),skin=new THREE.MeshStandardNodeMaterial({color:'#e6a79f',roughness:.6}),
    dark=new THREE.MeshStandardNodeMaterial({color:'#0b0806',roughness:.15}),whisk=new THREE.MeshStandardNodeMaterial({color:'#ece8df',roughness:.5}),earIn=new THREE.MeshStandardNodeMaterial({color:'#d98a86',roughness:.7});
  fur.emissiveNode=vertexColor().mul(night.mul(.07).add(.01));skin.emissiveNode=float(0);
  const back=rgb('#86684a'),belly=rgb('#dccbb2');
  const furColor=g=>{const P=g.attributes.position,col=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),t=sstep(-.12,.12,y),m=.85+.3*noise3(x*18,y*18,z*18),c=mix3(belly,back,t);col[i*3]=toLin(c[0]*m);col[i*3+1]=toLin(c[1]*m);col[i*3+2]=toLin(c[2]*m)}g.setAttribute('color',new THREE.BufferAttribute(col,3))};
  const ell=(parent,mat,sx,sy,sz,x,y,z,seg=[14,10])=>{const g=new THREE.SphereGeometry(1,seg[0],seg[1]);g.scale(sx,sy,sz);if(mat===fur)furColor(g);const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);parent.add(m);return m};
  const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group();root.add(body);body.add(head);head.position.set(0,.45,.5);
  ell(body,fur,.27,.24,.52,0,.36,0,[18,12]);ell(body,fur,.22,.22,.3,0,.34,-.3);                         // corps + arrière-train
  ell(head,fur,.19,.17,.24,0,0,.12);ell(head,fur,.1,.09,.2,0,-.04,.36);ell(head,skin,.045,.04,.045,0,-.03,.55);   // tête, museau, truffe
  for(const sx of [-1,1]){ell(head,dark,.038,.038,.038,sx*.13,.06,.25,[10,8]);
    const ear=new THREE.Group();ear.position.set(sx*.15,.17,.02);ear.rotation.set(-.25,sx*.5,sx*.25);head.add(ear);ell(ear,fur,.12,.14,.025,0,.05,0,[12,8]);ell(ear,earIn,.085,.1,.02,0,.05,.018,[10,6]);ear.userData.side=sx;head.userData['ear'+(sx>0?'R':'L')]=ear;
    for(let i=0;i<3;i++){const w=new THREE.Mesh(new THREE.CylinderGeometry(.004,.0015,.26,3),whisk);w.rotation.set(Math.PI/2-.05*(i-1),0,-sx*(Math.PI/2)+sx*(i-1)*.22);w.position.set(sx*.1,-.03+(i-1)*.025,.42);head.add(w)}}
  const legs=[];  // [pivot, phase]
  for(const [sx,sz,ph,big] of [[-1,.3,0,0],[1,.3,Math.PI,0],[-1,-.32,Math.PI,1],[1,-.32,0,1]]){const piv=new THREE.Group();piv.position.set(sx*.2,.3,sz);body.add(piv);
    ell(piv,fur,big?.1:.075,big?.14:.1,big?.17:.12,0,-.02,0,[10,8]);const sh=new THREE.Mesh(new THREE.CylinderGeometry(.028,.034,.2,6),skin);sh.position.y=-.14;piv.add(sh);ell(piv,skin,.05,.03,.1,0,-.25,.04,[8,6]);piv.userData.ph=ph;legs.push(piv)}
  const tail=[];let parent=body;const tailRoot=new THREE.Group();tailRoot.position.set(0,.34,-.7);body.add(tailRoot);parent=tailRoot;
  for(let i=0;i<9;i++){const r0=.034*(1-i/10)+.006,r1=.034*(1-(i+1)/10)+.006,g=new THREE.CylinderGeometry(r1,r0,.15,6);g.rotateX(Math.PI/2);g.translate(0,0,-.075);const seg=new THREE.Group(),m=new THREE.Mesh(g,skin);seg.add(m);if(i)seg.position.z=-.15;parent.add(seg);tail.push(seg);parent=seg}
  root.scale.setScalar(size);
  const light=new THREE.PointLight('#ffe2b0',0,10,2);light.position.set(0,1.4,0);root.add(light);
  // trajet : boucle fermée lissée
  const curve=new THREE.CatmullRomCurve3(route.map(([x,z])=>new THREE.Vector3(x,0,z)),true,'centripetal'),L=curve.getLength();
  let s=0,speed=0,heading=0,state='run',timer=R(4,9),phase=0,sniff=0,look=0;
  function R(a,b){return a+Math.random()*(b-a)}
  const pos=new THREE.Vector3(),prev=new THREE.Vector3(),tan=new THREE.Vector3();
  function place(){curve.getPointAt(((s/L)%1+1)%1,pos);curve.getTangentAt(((s/L)%1+1)%1,tan);pos.y=groundHeight(pos.x,pos.z);root.position.copy(pos)}
  place();heading=Math.atan2(tan.x,tan.z);root.rotation.y=heading;
  return{group:root,position:pos,get heading(){return heading},
    update(dt,t){
      timer-=dt;if(timer<=0){if(state==='run'){state=Math.random()<.65?'sniff':'look';timer=R(1.6,3.6)}else{state='run';timer=R(5,11)}}
      const target=state==='run'?5.2:0;speed+=(target-speed)*Math.min(1,dt*(state==='run'?2.5:4));
      prev.copy(pos);s+=speed*dt;place();
      const want=Math.atan2(tan.x,tan.z);let d=want-heading;d=Math.atan2(Math.sin(d),Math.cos(d));heading+=d*Math.min(1,dt*7);root.rotation.y=heading;
      const m=clamp(speed/5.2,0,1);phase+=speed*dt*3.2;
      // trot diagonal
      for(const p of legs){const a=Math.sin(phase+p.userData.ph);p.rotation.x=a*.85*m;p.position.y=.3+Math.max(0,Math.cos(phase+p.userData.ph))*.04*m}
      body.position.y=Math.abs(Math.sin(phase))*.035*m;body.rotation.z=Math.sin(phase)*.05*m;body.rotation.x=Math.sin(phase*2)*.03*m;
      // queue : onde qui se propage
      tail.forEach((sg,i)=>{sg.rotation.y=Math.sin(t*(3+3*m)-i*.55)*(.12+.1*m)*(1+i*.15);sg.rotation.x=-.05+Math.sin(t*2-i*.4)*.05});
      // tête : renifle (balancement bas, museau qui frétille) ou regarde autour
      sniff+=((state==='sniff'?1:0)-sniff)*Math.min(1,dt*5);look+=((state==='look'?1:0)-look)*Math.min(1,dt*4);
      head.rotation.x=sniff*(.35+.12*Math.sin(t*9))-.06*m;head.rotation.y=look*Math.sin(t*1.3)*.9+Math.sin(t*.7)*.05;head.position.y=.45-sniff*.05;
      head.scale.setScalar(1+sniff*.012*Math.sin(t*28));
      const eL=head.userData.earL,eR=head.userData.earR;eL.rotation.z=-.25+Math.sin(t*2.1)*.06+Math.max(0,Math.sin(t*.8))*.05;eR.rotation.z=.25+Math.sin(t*1.7+1)*.06;
      light.intensity=night.value*9;
    }};
}
