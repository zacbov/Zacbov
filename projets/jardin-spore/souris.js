import * as THREE from 'three/webgpu';
import { vertexColor, float } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createProceduralMouse } from './souris-procedurale.js';

// Souris du jardin : l'extérieur du modèle « living mouse » de MouseBio_3D (peau, oreilles, vibrisses, pattes, griffes, queue,
// yeux ; sans les organes), réduit et rigé par scripts/build_souris.py dans assets/souris.glb. Le fichier ne contient que des
// maillages avec poids de peau ; le squelette (colonne, tête, oreilles, quatre pattes, queue en dix segments) est monté ici à
// partir de gltf.extras.bones et animé par le code : trot diagonal, queue ondulante, tête qui renifle ou regarde autour.
// Elle suit une boucle fermée dans le jardin (allées entre les carrés, derrière le bassin, autour du bosquet), avec des pauses.
// Si le fichier ne charge pas, la souris procédurale de secours (souris-procedurale.js) prend le relais.
export async function createMouse({route,groundHeight,night,size=1.6,url='./assets/souris.glb',model=null}){
  let gltf=model;   // `model` : glTF déjà chargé (tests)
  if(!gltf)try{gltf=await new GLTFLoader().loadAsync(url)}catch(e){console.warn('souris.glb',e);return createProceduralMouse({route,groundHeight,night,size})}

  const furMat=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.9});
  furMat.emissiveNode=vertexColor().xyz.mul(night.mul(.07).add(.012));
  const eyeMat=new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.06,metalness:0});eyeMat.emissiveNode=float(0);

  // squelette : repos sans rotation, positions locales = écart entre articulations
  const defs=gltf.parser.json.extras.bones,bones={},list=[];
  for(const b of defs){const bone=new THREE.Bone();bone.name=b.name;const par=b.parent&&defs.find(d=>d.name===b.parent);
    bone.position.set(...b.joint);if(par)bone.position.sub(new THREE.Vector3(...par.joint));bones[b.name]=bone;list.push(bone);if(b.parent)bones[b.parent].add(bone)}
  const rig=new THREE.Group(),root=new THREE.Group();
  rig.add(bones.root);root.add(rig);rig.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(list);
  gltf.scene.traverse(o=>{if(!o.isMesh)return;
    const g=o.geometry;g.computeVertexNormals();
    const m=new THREE.SkinnedMesh(g,o.name==='eyes'?eyeMat:furMat);m.name=o.name;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=false;
    rig.add(m);m.bind(skeleton,new THREE.Matrix4())});
  root.scale.setScalar(size);
  const light=new THREE.PointLight('#ffe2b0',0,10,2);light.position.set(0,1.4,0);root.add(light);
  const rest={};for(const n in bones)rest[n]=bones[n].position.clone();

  // trajet : boucle fermée lissée
  const curve=new THREE.CatmullRomCurve3(route.map(([x,z])=>new THREE.Vector3(x,0,z)),true,'centripetal'),L=curve.getLength();
  let s=0,speed=0,heading=0,state='run',timer=R(4,9),phase=0,sniff=0,look=0;
  function R(a,b){return a+Math.random()*(b-a)}
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const pos=new THREE.Vector3(),prev=new THREE.Vector3(),tan=new THREE.Vector3();
  function place(){curve.getPointAt(((s/L)%1+1)%1,pos);curve.getTangentAt(((s/L)%1+1)%1,tan);pos.y=groundHeight(pos.x,pos.z);root.position.copy(pos)}
  place();heading=Math.atan2(tan.x,tan.z);root.rotation.y=heading;
  const legs=[['legFL',0],['legFR',Math.PI],['legHL',Math.PI],['legHR',0]];
  return{group:root,position:pos,get heading(){return heading},
    update(dt,t){
      timer-=dt;if(timer<=0){if(state==='run'){state=Math.random()<.65?'sniff':'look';timer=R(1.6,3.6)}else{state='run';timer=R(5,11)}}
      const target=state==='run'?5.2:0;speed+=(target-speed)*Math.min(1,dt*(state==='run'?2.5:4));
      prev.copy(pos);s+=speed*dt;place();
      const want=Math.atan2(tan.x,tan.z);let d=want-heading;d=Math.atan2(Math.sin(d),Math.cos(d));heading+=d*Math.min(1,dt*7);root.rotation.y=heading;
      const m=clamp(speed/5.2,0,1);phase+=speed*dt*3.2;
      // trot diagonal : les pattes oscillent autour de l'épaule/de la hanche et se lèvent en avançant
      for(const [n,ph] of legs){const a=Math.sin(phase+ph),b=bones[n];b.rotation.x=a*.6*m;b.position.y=rest[n].y+Math.max(0,Math.cos(phase+ph))*.05*m}
      bones.root.position.y=rest.root.y+Math.abs(Math.sin(phase))*.025*m;bones.root.rotation.z=Math.sin(phase)*.04*m;bones.root.rotation.x=Math.sin(phase*2)*.02*m;
      // queue : onde qui se propage de la base vers la pointe
      for(let i=0;i<10;i++){const b=bones['tail'+i];b.rotation.y=Math.sin(t*(3+3*m)-i*.5)*(.05+.05*m)*(1+i*.12);b.rotation.x=-.02+Math.sin(t*2-i*.4)*.025}
      // tête : renifle (balancement bas, museau qui frétille) ou regarde autour
      sniff+=((state==='sniff'?1:0)-sniff)*Math.min(1,dt*5);look+=((state==='look'?1:0)-look)*Math.min(1,dt*4);
      const yaw=look*Math.sin(t*1.3)*.9+Math.sin(t*.7)*.05;
      bones.head.rotation.x=sniff*(.3+.1*Math.sin(t*9))-.05*m;bones.head.rotation.y=yaw;bones.chest.rotation.y=yaw*.22;bones.chest.rotation.x=sniff*.08;
      bones.head.scale.setScalar(1+sniff*.01*Math.sin(t*28));
      bones.earL.rotation.z=Math.sin(t*2.1)*.07+Math.max(0,Math.sin(t*.8))*.06;bones.earR.rotation.z=-Math.sin(t*1.7+1)*.07;
      light.intensity=night.value*9;
    }};
}
