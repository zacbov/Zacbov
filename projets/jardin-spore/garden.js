import * as THREE from 'three/webgpu';
import { color, float, positionLocal, positionWorld, uniform, time, vec2, vec3, sin, cos, texture, normalMap } from 'three/tsl';
import { randomSeed } from './random.js';
import { createSpeciesMushrooms } from './especes.js';
import { createHerbs } from './vegetal.js';
import { loadTreeGen } from './treegen-bridge.js';
import { BEDS, EXTRAS, ROUTE, GROUND } from './layout.js';
import { FICHES } from './fiches.js';
import { createMouse } from './souris.js';
import { bakeEnvironment } from './bake.js';
import { PJM } from './plantes-json.js';
import { Tree } from './eztree/index.js';   // EZ-Tree (MIT, Daniel Greenheck) : arbres procéduraux avec écorce et feuilles texturées
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { groundHeight, pondField, POND } from './terrain.js';

// Jardin des simples : 10 plantes générées (Fabrique), arbres et bassin, habillés avec les matériaux
// translucides (SSS) de Spore et éclairés par les mêmes lumières. 1 mètre réel = 9 unités de Spore (les champignons de Spore font ~10 unités par mètre : 1 unité ≈ 10 cm).
const S=9;
export async function createGarden(materials,onStep){
  globalThis.THREE=THREE;
  const step=async(p,l)=>{if(onStep)await onStep(p,l)};   // progression 0..1 + rend la main au navigateur
  const night=uniform(1),nf=night.mul(.85).add(.15),lamps=[];   // nuit=1 : lueur pleine ; jour : lueur réduite
  const fab=FAB.creer(THREE),D=installerPlantes(fab),group=new THREE.Group(),cache=new Map(),own=[];group.name='Jardin des simples';
  const skin=m=>{const f=m.userData.fabFamille,k=f+m.color.getHexString();if(cache.has(k))return cache.get(k);let r;
    if(f==='ecorce')r=new THREE.MeshStandardNodeMaterial({color:m.color,roughness:.86});
    else{const petal=f!=='feuillage',base=m.color.clone();
      r=new THREE.MeshSSSNodeMaterial({color:base,roughness:.55,side:THREE.DoubleSide});
      // La lumière traverse feuilles et pétales avec leur propre teinte (jaune-vert pour les feuilles).
      r.thicknessColorNode=color(base.clone().lerp(new THREE.Color(petal?'#ffffff':'#d9ec7a'),petal?.25:.4).multiplyScalar(petal?1.5:1.6));
      r.thicknessAttenuationNode=materials.sss.mul(.7);r.thicknessDistortionNode=float(.28);r.thicknessPowerNode=float(3);
      const hy=positionLocal.y.clamp(0,2);   // vent : oscillation croissante avec la hauteur
      r.positionNode=positionLocal.add(vec3(sin(time.mul(1.3).add(positionLocal.x.mul(4)).add(positionLocal.z.mul(3))),0,cos(time.mul(1.1).add(positionLocal.z.mul(4)))).mul(hy.mul(hy).mul(.012)));
      r.thicknessScaleNode=float(petal?1.6:1.2);r.thicknessAmbientNode=float(.06);r.specularIntensity=.25;
      // Lueur : les fleurs rayonnent de leur couleur, les feuilles brillent de plus en plus vers la pointe (comme les pieds de champignon).
      r.emissiveNode=petal?color(base.clone().multiplyScalar(.7)).mul(nf):color(base.clone().lerp(new THREE.Color('#9dffb0'),.35)).mul(positionLocal.y.mul(.5).clamp(0,1).mul(.22).add(.05)).mul(nf)}
    cache.set(k,r);own.push(r);return r};
  const dress=o=>{o.traverse(c=>{if(c.isMesh){c.material=skin(c.material);c.castShadow=c.receiveShadow=false}});return o};
  const where={};const rnd=randomSeed(171717),put=(o,x,z,s)=>{const c=o.clone();c.position.set(x,groundHeight(x,z),z);c.rotation.y=rnd()*6.283;c.scale.setScalar(s);group.add(c);const id=o.userData.pid;if(id)(where[id]||(where[id]=[])).push({pos:c.position,h:(o.userData.h0||2)*s});return c};
  // Herbacées : géométrie à couleurs par sommet (vegetal.js) ; le sycomore reste un objet Fabrique.
  const leafSSS=(m0)=>{const m=new THREE.MeshSSSNodeMaterial({map:m0.map,color:m0.color,alphaTest:m0.alphaTest,side:THREE.DoubleSide,roughness:.65});
    m.thicknessColorNode=color('#cfe86a');m.thicknessAttenuationNode=materials.sss.mul(.7);m.thicknessDistortionNode=float(.28);m.thicknessPowerNode=float(3);m.thicknessScaleNode=float(1.2);m.thicknessAmbientNode=float(.06);
    const hy=positionLocal.y.div(100).clamp(0,1);m.positionNode=positionLocal.add(vec3(sin(time.mul(1.1).add(positionLocal.y.mul(.15)).add(positionLocal.x.mul(.2))),float(0),cos(time.mul(.9).add(positionLocal.z.mul(.2)).add(positionLocal.y.mul(.1)))).mul(hy.mul(.9)));return m};
  // Arbres, arbustes… générés par TreeGen (lots actifs de treegen-bridge.js) ; ces plantes ne sont pas construites par vegetal.js, sauf repli si leur génération échoue.
  await step(0,'Arbres et arbustes');const tg=await loadTreeGen({leafSSS,own,onStep:(id,i,n)=>step(.3*i/n,'Arbres et arbustes : '+id)});
  await step(.3,'Plantes');const tpl=await createHerbs(night,materials.sss,own,(id,i,n)=>step(.3+.04*i/n,'Plantes : '+id),{skip:new Set(Object.keys(tg))});
  for(const [id,list] of Object.entries(tg))tpl[id]=list;
  await step(.34,'Champignons');const esp=await createSpeciesMushrooms(night,(id,i,n)=>step(.34+.06*i/n,'Champignons : '+id));own.push(...esp.materials);
  const MUSH=['amanita','coprinus','morchella','inocybe','ganoderma','lycoperdon'],SM=.22,SP=5.5;
  for(const k of MUSH)tpl[k]=[esp[k]];
  for(const id of Object.keys(tpl))tpl[id].forEach(o=>{o.userData.pid=id;o.userData.h0=new THREE.Box3().setFromObject(o).max.y});
  // Les plantes de Plantes.json plus hautes que 1,6 m (arbustes, lianes, grandes ombellifères) sont montrées en jeunes sujets : les carrés ne font que 12 unités de large.
  const tgH={};for(const [id,l] of Object.entries(tg))tgH[id]=l[0].userData.targetH;   // hauteurs des plantes générées par TreeGen
  const scaleOf=id=>MUSH.includes(id)?SM:SP*((tgH[id]??PJM[id]?.h)?Math.min(1,1.6/(tgH[id]??PJM[id].h)):1);
  // ---- Jardinet : carrés de culture (plan dans layout.js) bordés de planches, avec terre, panneau et plantes en deux rangs
  // (hautes au fond, basses devant). 1 m = SP unités pour les plantes, SM pour les champignons (en cm).
  const wood=new THREE.MeshStandardNodeMaterial({color:'#6a4a30',roughness:.85}),soil=new THREE.MeshStandardNodeMaterial({color:'#2a1a10',roughness:.97});own.push(wood,soil);
  const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);group.add(o);return o};
  const sign=(text,x,y,z)=>{const cv=document.createElement('canvas');cv.width=512;cv.height=160;const c=cv.getContext('2d');c.fillStyle='#8a6a48';c.fillRect(0,0,512,160);c.strokeStyle='#4a3220';c.lineWidth=10;c.strokeRect(5,5,502,150);c.fillStyle='#f4ead4';c.font='italic 44px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,82,480);
    const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardNodeMaterial({map:tx,roughness:.9});own.push(m);
    const p=new THREE.Mesh(new THREE.PlaneGeometry(4.8,1.5),m);p.position.set(x,y,z+.2);group.add(p);box(.25,y,.25,x-2,y/2,z,wood);box(.25,y,.25,x+2,y/2,z,wood)};
  for(const b of BEDS){
    const y0=Math.max(...[[-1,-1],[1,-1],[-1,1],[1,1]].map(([i,j])=>groundHeight(b.cx+i*b.w/2,b.cz+j*b.d/2)))+.1;
    box(b.w,.5,b.d,b.cx,y0-.2,b.cz,soil);
    for(const [w,d,x,z] of [[b.w+.6,.3,b.cx,b.cz-b.d/2-.15],[b.w+.6,.3,b.cx,b.cz+b.d/2+.15],[.3,b.d,b.cx-b.w/2-.15,b.cz],[.3,b.d,b.cx+b.w/2+.15,b.cz]])box(w,.9,d,x,y0,z,wood);
    const list=[];for(const [id,n] of b.items)for(let i=0;i<n;i++)list.push(id);
    const half=Math.ceil(list.length/2);
    [list.slice(0,half),list.slice(half)].forEach((r,ri)=>r.forEach((id,k)=>{const x=b.cx-b.w/2+(k+.5)*b.w/r.length+(rnd()-.5)*.4,z=b.cz+(ri?1:-1)*b.d*.22+(rnd()-.5)*.4,c=put(tpl[id][(rnd()*2)%tpl[id].length|0],x,z,scaleOf(id)*(.9+rnd()*.2));c.position.y=y0+.05}));
    sign(b.label,b.cx,2.6,b.cz+b.d/2+.8);
  }
  // Arbres & arbustes (haie), fougères & cryptogames (derrière le bassin), plantes de bordure (le long de l'allée), autres (entre les rangées)
  [['kalmia',-24],['noisetier',-14],['manioc',-4],['gelsemium',6],['piment',16]].forEach(([id,x])=>put(tpl[id][0],x,-28,SP*1.1));
  [[-8,-22],[8,-22],[0,-23.5]].forEach(([x,z])=>put(tpl.fougere[(rnd()*2)|0],x,z,SP));
  for(let k=0;k<5;k++){put(tpl.lycopode[(rnd()*2)|0],-3+k*1.5,-23.8+(rnd()-.5),SP);put(tpl.lichen[(rnd()*2)|0],-3.5+k*1.7,-20.6+(rnd()-.5)*.5,SP)}
  for(const side of [-1,1])['tribule','arabette','mercuriale','heliotrope'].forEach((id,j)=>{for(let k=0;k<3;k++)put(tpl[id][(rnd()*2)|0],side*(5.6+rnd()*.5),-8+(j*3+k)*1.35,SP*(.9+rnd()*.2))});
  [['rhubarbe',-10],['chardon',-17],['schisandra',10],['vanille',16]].forEach(([id,x])=>put(tpl[id][0],x,-10.5,SP));
  // Grands arbres en toile de fond (EZ-Tree : chênes, frênes, trembles), bien plus hauts que tout le reste.
  await step(.42,'Arbres');
  const ezTree=(preset,seed,h)=>{const t=new Tree();t.loadPreset(preset);t.options.seed=seed;t.generate();const b=t.branchesMesh.material;
    t.branchesMesh.material=new THREE.MeshStandardNodeMaterial({map:b.map,normalMap:b.normalMap,roughnessMap:b.roughnessMap,aoMap:b.aoMap,color:b.color,roughness:1});
    t.leavesMesh.material=leafSSS(t.leavesMesh.material);own.push(t.branchesMesh.material,t.leavesMesh.material);
    t.userData.k=h/Math.max(1,new THREE.Box3().setFromObject(t).max.y);return t};
  const ezs=[ezTree('Oak Large',11,62),ezTree('Ash Large',23,56),ezTree('Aspen Large',37,52),ezTree('Oak Medium',5,46)];
  [[-30,-12],[-28,6],[-22,-28],[-10,-31],[10,-31],[22,-28],[30,-10],[28,8]].forEach(([x,z],i)=>{if(pondField(x,z)<.8)return;const t=ezs[i%4];put(t,x,z,t.userData.k*(.85+rnd()*.3))});
  {const t=ezTree('Oak Medium',41,44);put(t,-31,-22,t.userData.k)}   // sycomore : chêne moyen d'EZ-Tree (pas de préréglage d'érable)
  // Les six champignons de la page « Spore · microscope » (unités en cm : 1 cm = SM unités), au pied des massifs et des arbres.
  const saule=tpl.saule[0];
  for(const [dx,dz] of [[-1.5,-.9],[.2,-1.5],[1.5,.7]]){const x=POND.x+dx*POND.rx,z=POND.z+dz*POND.rz;if(pondField(x,z)>.4)put(saule,x,z,S*.5)}
  const nen=tpl.nenuphar[0],mas=tpl.massette[0];
  for(let i=0,n=0;n<14&&i<400;i++){const x=POND.x+(rnd()*2-1)*POND.rx,z=POND.z+(rnd()*2-1)*POND.rz;if(pondField(x,z)>-.4)continue;n++;const c=nen.clone();(where.nenuphar||(where.nenuphar=[])).push({pos:c.position,h:1});c.position.set(x,-.09,z);c.rotation.y=rnd()*6.283;c.scale.setScalar(S*.55*(.8+rnd()*.5));group.add(c)}
  for(let i=0,n=0;n<26&&i<800;i++){const a=rnd()*6.283,x=POND.x+Math.cos(a)*POND.rx*1.12,z=POND.z+Math.sin(a)*POND.rz*1.12,d=pondField(x,z);if(d<.05||d>.5)continue;n++;put(tpl.massette[0],x,z,S*(.7+rnd()*.4))}
  // Rochers au bord du bassin et fleurs de prairie (modèles GLB de l'app EZ-Tree ; le décodeur Draco est téléchargé depuis gstatic).
  await step(.65,'Rochers et fleurs');
  const gl=new GLTFLoader(),dr=new DRACOLoader();dr.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');gl.setDRACOLoader(dr);
  const load=async f=>{try{const o=(await gl.loadAsync('./assets/'+f+'.glb')).scene;o.traverse(c=>{if(c.isMesh)own.push(c.material)});return o}catch(e){console.warn('GLB',f,e);return null}};
  const fit=(o,size)=>{const b=new THREE.Box3().setFromObject(o),s=size/Math.max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z);o.userData.k=s;o.userData.minY=b.min.y;return o};
  const rocks=(await Promise.all(['rock1','rock2','rock3'].map(load))).filter(Boolean).map(o=>fit(o,1));
  for(let i=0,n=0;rocks.length&&n<18&&i<800;i++){const a=rnd()*6.283,x=POND.x+Math.cos(a)*POND.rx*1.05,z=POND.z+Math.sin(a)*POND.rz*1.05,d=pondField(x,z);if(d<-.05||d>.35)continue;n++;
    const o=rocks[n%rocks.length],s=o.userData.k*(1.6+rnd()*3.4),c=put(o,x,z,s);c.position.y-=o.userData.minY*c.scale.x+.18*s}
  const fl=(await Promise.all(['flower_white','flower_blue','flower_yellow'].map(load))).filter(Boolean).map(o=>fit(o,3.2));
  for(const side of [-1,1])for(let k=0;fl.length&&k<7;k++){const o=fl[k%fl.length],x=side*(5.4+rnd()*.5),z=-9+k*2.8,c=put(o,x,z,o.userData.k*(.7+rnd()*.5));c.position.y-=o.userData.minY*c.scale.x}   // fleurs le long de l'allée
  await step(.95,'Lumières');
  for(let i=0,n=0;n<10&&i<400;i++){const a=rnd()*6.283,x=POND.x+Math.cos(a)*POND.rx*1.1,z=POND.z+Math.sin(a)*POND.rz*1.1,d=pondField(x,z);if(d<.05||d>.5)continue;n++;put(tpl.prele[0],x,z,SP*1.2)}
  for(const [dx,dz] of [[1.25,-.9],[-.2,-1.25],[1.3,.5]]){const x=POND.x+dx*POND.rx,z=POND.z+dz*POND.rz;if(pondField(x,z)>.05)put(tpl.roseau[(rnd()*2)|0],x,z,S*.7)}   // roseaux au bord du bassin
  // Quelques lumières colorées dans le massif, pour que les plantes ne restent pas dans le noir autour des champignons.
  [['#ffc58a',.9,8,5],['#7dffd4',3.6,9,4.5],['#8fb4ff',5.3,10,5.5],['#ffa0c8',2.4,9,4],['#ffc58a',2.1,14,5],['#7dffd4',4.3,14,4.5],['#8fb4ff',.2,14,5.5],['#ffa0c8',5.6,14,4]].forEach(([c,a,r,y])=>{const l=new THREE.PointLight(c,40,20,2);l.position.set(Math.cos(a)*r,y,Math.sin(a)*r);group.add(l);lamps.push(l)});
  // Eau : surface opaque et réfléchissante (un matériau transparent ne s'affichait pas avec le pipeline de Spore).
  const wm=new THREE.MeshStandardNodeMaterial({color:'#1c4f4c',roughness:.07,metalness:0,side:THREE.DoubleSide});wm.emissive=new THREE.Color('#06201e');
  wm.envMap=materials.ground.envMap;wm.envMapIntensity=1.6;
  const w=new THREE.Mesh(new THREE.CircleGeometry(1,64),wm);w.rotation.x=-Math.PI/2;w.position.set(POND.x,-.1,POND.z);w.scale.set(POND.rx*1.15,POND.rz*1.15,1);group.add(w);own.push(wm);
  // Données du menu : carrés puis zones hors carrés, avec les espèces et un centre pour la caméra.
  const zones=[...BEDS.map(b=>({label:b.label,plants:[...new Set(b.items.map(i=>i[0]))],center:new THREE.Vector3(b.cx,1.5,b.cz),size:b.w})),...EXTRAS.map(e=>({label:e.label,plants:e.items,center:new THREE.Vector3(e.at[0],1.5,e.at[1]),size:14}))];
  const mouse=await createMouse({route:ROUTE,groundHeight,night});group.add(mouse.group);
  // « Bake » de l'occlusion ambiante (bake.js) : une fois, avant le premier rendu. ?bake=0 pour comparer sans.
  if(new URLSearchParams(globalThis.location?.search||'').get('bake')!=='0'){await step(.98,'Bake de l’occlusion');bakeEnvironment(group,materials.ground,{GROUND,groundHeight})}
  await step(1,'Jardin prêt');
  return {group,materials:own,night,lamps,mouse,where,zones};
}
