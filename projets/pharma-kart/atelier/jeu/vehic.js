// =====================================================================
//  VÉHICULES : volumes et habillages préparés par l'atelier (voir atelier/decor)
// =====================================================================
const uFlash={value:new THREE.Vector2()};
const matGyro=new THREE.ShaderMaterial({uniforms:{uF:uFlash},vertexShader:"attribute vec4 aT;varying float p;varying vec3 n,v;void main(){p=aT.a;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}",fragmentShader:"varying float p;varying vec3 n,v;uniform vec2 uF;void main(){float i=p<.5?uF.x:uF.y;float f=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(vec3(.015,.10,1.)*(.10+i*34.)+vec3(.35,.5,1.)*(i*5.+f*.12),1.);}"});
function construireAmbulance(accent){
  const g=new THREE.Group(), B=NUIT.obj, trouve=n=>B.h.m.find(m=>m.nom===n), ma=matAmbulance(accent), mu=matUni(false); const caisse=new THREE.Group(); g.add(caisse);
  for(const [n,m] of [["amb_coque",ma],["amb_det",mu],["amb_det_bleu",matGyro]]){ const o=mailleDe(B,trouve(n),m); o.layers.enable(C_REFLET); caisse.add(o); }
  g.userData.wheels=[]; g.userData.frontWheels=[]; const mr=trouve("roue");
  [B.h.RZ[0],B.h.RZ[1]].forEach((z,k)=>[-1,1].forEach(s=>{ const pv=new THREE.Group(); pv.position.set(s*B.h.voie,B.h.ry,z); const w=new THREE.Group(); const sc=new THREE.Group(); sc.scale.x=s; const o=mailleDe(B,mr,mu); o.layers.enable(C_REFLET); sc.add(o); w.add(sc); pv.add(w); g.add(pv); g.userData.wheels.push(w); if(k===0) g.userData.frontWheels.push(pv); }));
  g.userData.mats=[ma,mu]; g.userData.caisse=caisse; g.userData.gyro=1; g.userData.feux=true; return g;
}
// scooter, chariot, camion, fauteuil, civière : un seul corps habillé (planche veh_*), des roues, et selon le cas une fourche, un gyrophare ou une flamme
const matFlamme=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uT:uTemps,uP:{value:.4}},vertexShader:"attribute vec4 aT;varying float l;varying vec3 n,v;uniform float uT,uP;void main(){l=1.-position.z;vec3 p=position;p.xy=(p.xy-.19)*(1.+.12*sin(uT*47.+l*9.))+.19;vec4 q=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}",
  fragmentShader:"varying float l;varying vec3 n,v;uniform float uT,uP;void main(){float c=pow(abs(dot(normalize(n),normalize(v))),1.6);float f=smoothstep(1.,.05,l)*c;float a=.75+.25*sin(l*34.-uT*60.);vec3 k=mix(vec3(.10,.45,1.),vec3(.75,.92,1.),smoothstep(.45,.0,l)*c);gl_FragColor=vec4(k*f*a*(3.+uP*16.),1.);}"});
function construireVehicule(type,accent){
  const g=new THREE.Group(), B=NUIT.veh, J=B.h.info[type], trouve=n=>B.h.m.find(m=>m.nom===n), ma=matAmbulance(accent,"veh"), mu=matUni(false), caisse=new THREE.Group(); g.add(caisse);
  const pose=(o,ou)=>{ o.layers.enable(C_REFLET); ou.add(o); return o; }; pose(mailleDe(B,trouve("veh"+type),ma),caisse); const gy=trouve("veh"+type+"_gyro"); if(gy) pose(mailleDe(B,gy,matGyro),caisse);
  g.userData.wheels=[]; g.userData.frontWheels=[]; const mr=NUIT.obj.h.m.find(m=>m.nom==="roue");
  for(const [x,y,z,e,l,av] of J.roues){ const pv=new THREE.Group(); pv.position.set(x,y,z); const w=new THREE.Group(), sc=new THREE.Group(); sc.scale.set((x<0?-1:1)*l*e,e,e); pose(mailleDe(NUIT.obj,mr,mu),sc); w.add(sc); pv.add(w); g.add(pv); g.userData.wheels.push(w); if(av){ g.userData.frontWheels.push(pv); const f=trouve("veh"+type+"_fourche"); if(f) pose(mailleDe(B,f,ma),pv); } }
  const fl=trouve("veh"+type+"_flamme"); if(fl){ const f=new THREE.Group(); f.position.set(...J.tuyere); const m=matFlamme(), o=pose(mailleDe(B,fl,m),f); o.renderOrder=18; caisse.add(f); g.userData.flamme={f,m}; }
  g.userData.mats=[ma,mu]; g.userData.caisse=caisse; g.userData.gyro=gy?.3:0; g.userData.feux=true; return g;
}
// les modèles regardent vers +z : on les retourne dans le sens de la marche
function vehiculeNuit(type,accent){ const i=type===0?construireAmbulance(accent):construireVehicule(type,accent); i.rotation.y=Math.PI; const g=new THREE.Group(); g.add(i); g.userData=i.userData; return g; }
